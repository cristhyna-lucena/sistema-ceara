import 'reflect-metadata';
import '../src/config';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import * as argon2 from 'argon2';
import { Database } from '../src/database';
import { createApp } from '../src/main';
import { hotp } from '../src/totp';
import { decrypt, encrypt } from '../src/crypto';
import { MailWorker } from '../src/mail';
test('integração HTTP com PostgreSQL real', {skip:process.env.RUN_INTEGRATION!=='1'}, async t=>{
 const app=await createApp(); await app.listen(0,'127.0.0.1');
 const db=app.get(Database);const url=await app.getUrl();const root=url+'/api/v1';
 const suffix=randomUUID();const password='Test-only-'+randomUUID();
 const admin=await db.user.create({data:{name:'Teste administrador',email:`admin-${suffix}@example.test`,context:'INTERNAL',passwordHash:await argon2.hash(password)}});
 const target=await db.user.create({data:{name:'Teste operador',email:`target-${suffix}@example.test`,context:'INTERNAL',passwordHash:await argon2.hash(password)}});
 const role=await db.role.create({data:{code:'TEST_'+suffix,name:'Perfil de teste'}});
 const codes=['roles.list','roles.create','roles.assign_permissions','users.assign_roles','users.list','permissions.list'];
 for(const code of codes){const [resource,action]=code.split('.');const p=await db.permission.upsert({where:{code},create:{code,resource,action,description:code},update:{}});await db.rolePermission.create({data:{roleId:role.id,permissionId:p.id,scope:'MUNICIPAL'}});}
 await db.userRole.create({data:{userId:admin.id,roleId:role.id}});
 let cookie='',csrf='';
 const request=(path:string,method='GET',body?:unknown,auth=true)=>fetch(root+path,{method,headers:{...(body?{'content-type':'application/json'}:{}),...(auth?{cookie,'x-csrf-token':csrf,origin:'http://localhost:3000'}:{})},body:body?JSON.stringify(body):undefined});
 try{
 await t.test('saúde e isolamento sem sessão',async()=>{
  assert.equal((await request('/health/ready')).status,200);
  assert.equal((await request('/me')).status,401);
 });
 await t.test('login não aceita campos extras, não expõe hash e entrega cookie HttpOnly',async()=>{
  assert.equal((await request('/auth/login','POST',{email:admin.email,password,role:'SUPERADMIN'},false)).status,400);
  const response=await request('/auth/login','POST',{email:admin.email,password},false);assert.equal(response.status,200);
  const setCookie=response.headers.get('set-cookie')!;assert.match(setCookie,/HttpOnly/i);cookie=setCookie.split(';')[0];csrf=(await response.json()).csrfToken;
  const me=await (await request('/me')).json();assert.equal(me.id,admin.id);assert.equal(me.passwordHash,undefined);
 });
 await t.test('CSRF exigido e acesso administrativo só com senha (sem autenticador, conforme ETP)',async()=>{
  assert.equal((await fetch(root+'/auth/logout',{method:'POST',headers:{cookie}})).status,403);
  assert.equal((await request('/admin/roles')).status,200);
 });
 await t.test('MFA enrolamento, step-up e prevenção de replay',async()=>{
  const response=await request('/auth/mfa/enroll','POST',{password});assert.equal(response.status,201);
  const secret=new URL((await response.json()).provisionUri).searchParams.get('secret')!;
  const code=hotp(secret,Math.floor(Date.now()/30000));
  assert.equal((await request('/auth/step-up','POST',{password,code})).status,201);
  assert.equal((await request('/auth/mfa/verify','POST',{code})).status,401);
  assert.equal((await request('/admin/roles')).status,200);
 });
 await t.test('perfil próprio e delegação acima da autoridade são negados',async()=>{
  assert.equal((await request(`/admin/roles/${role.id}/permissions`,'PUT',{grants:[]})).status,403);
  assert.equal((await request(`/admin/users/${admin.id}/roles`,'PUT',{roleIds:[]})).status,403);
  const newRole=await db.role.create({data:{code:'EMPTY_'+suffix,name:'Perfil vazio'}});
  const response=await request(`/admin/roles/${newRole.id}/permissions`,'PUT',{grants:[{code:'applications.approve',scope:'MUNICIPAL'}]});assert.equal(response.status,403);
 });
 await t.test('constraints e histórico imutável são aplicados pelo banco',async()=>{
  await assert.rejects(()=>db.userRole.create({data:{userId:admin.id,roleId:role.id}}));
  const event=await db.auditEvent.findFirstOrThrow({where:{actorId:admin.id}});
  await assert.rejects(()=>db.auditEvent.update({where:{id:event.id},data:{result:'ALTERED'}}));
 });
 await t.test('revogação por versão afeta a próxima requisição',async()=>{
  await db.user.update({where:{id:admin.id},data:{authzVersion:{increment:1}}});
  assert.equal((await request('/me')).status,401);
 });
 await t.test('cinco erros concorrentes bloqueiam a conta mesmo com senha correta',async()=>{
  await db.rateLimit.deleteMany({});
  const responses=await Promise.all(Array.from({length:5},()=>request('/auth/login','POST',{email:target.email,password:'senha-incorreta'},false)));
  assert.ok(responses.every(r=>r.status===401));
  const state=await db.user.findUniqueOrThrow({where:{id:target.id}});assert.ok(state.lockedUntil!>new Date());
  assert.equal((await request('/auth/login','POST',{email:target.email,password},false)).status,401);
 });
 }finally{await app.close();}
});

test('cadastro e ciclo de solicitação com regras sintéticas de homologação', { skip: process.env.RUN_INTEGRATION !== '1' }, async t => {
 const app = await createApp(); await app.listen(0, '127.0.0.1');
 const db = app.get(Database); const base = (await app.getUrl()) + '/api/v1';
 const suffix = randomUUID(); const password = 'Synthetic-test-' + randomUUID();
 const sessions = new Map<string, { cookie: string; csrf: string }>();
 const api = async (path: string, method = 'GET', body?: unknown, who?: string, key?: string) => {
  const session = who ? sessions.get(who) : undefined;
  return fetch(base + path, { method, headers: { origin: 'http://localhost:3000', ...(body ? { 'content-type': 'application/json' } : {}), ...(session ? { cookie: session.cookie, 'x-csrf-token': session.csrf } : {}), ...(key ? { 'idempotency-key': key } : {}) }, body: body ? JSON.stringify(body) : undefined });
 };
 const result = async (response: Response, expected = 201) => {
  const body = await response.json(); assert.equal(response.status, expected, JSON.stringify(body)); return body;
 };
 const email = (who: string) => `${who}-${suffix}@example.test`;
 const login = async (who: string, secret = password) => {
  const response = await api('/auth/login', 'POST', { email: email(who), password: secret });
  const body = await result(response, 200); sessions.set(who, { cookie: response.headers.get('set-cookie')!.split(';')[0], csrf: body.csrfToken });
 };
 const emailSecret = async (recipient: string, subject: string) => {
  const messages = await db.outboundEmail.findMany({ where: { subject }, orderBy: { createdAt: 'desc' } });
  const message = messages.find(m => decrypt(m.recipientEncrypted, `mail:${m.id}:recipient`) === recipient)!;
  assert.ok(message); const body = decrypt(message.bodyEncrypted, `mail:${message.id}:body`);
  return { message, secret: body.match(/token=([A-Za-z0-9_-]{43})/)![1] };
 };
 const fixtureFile = async (userId: string, mime = 'application/pdf', scanStatus: 'CLEAN' | 'QUARANTINED' = 'CLEAN') => {
  // Metadados de arquivo sintéticos isolam regras de negócio. Não atestam antivírus ou storage.
  return db.file.create({ data: { uploadedBy: userId, storageKey: 'test-only/' + randomUUID(), originalNameEncrypted: encrypt('documento-sintetico', 'fixture'), mime, sizeBytes: 100n, sha256: 'a'.repeat(64), scanStatus } });
 };
 let citizenId = '', otherId = '', reviewerId = '', beneficiaryId = '', linkId = '', applicationId = '', version = 1;
 let photoTypeId = '', proofTypeId = '', photoFileId = '', proofFileId = '', policy: any, lastSubmission: any, approvalKey = '';
 try {
  await db.rateLimit.deleteMany({});
  const legalIds: string[] = [];
  for (const kind of ['TERMS', 'PRIVACY'] as const) {
   const last = await db.legalVersion.findFirst({ where: { kind }, orderBy: { version: 'desc' } });
   const legal = await db.legalVersion.create({ data: { kind, version: (last?.version || 0) + 1, content: 'Documento SINTÉTICO de teste. Não é normativo municipal.', sha256: '0'.repeat(64), publishedAt: new Date() } }); legalIds.push(legal.id);
  }
  const reviewer = await db.user.create({ data: { name: 'Operador sintético', email: email('reviewer'), context: 'INTERNAL', emailVerifiedAt: new Date(), passwordHash: await argon2.hash(password) } }); reviewerId = reviewer.id;
  const role = await db.role.create({ data: { code: 'REVIEW_TEST_' + suffix, name: 'Competência sintética de homologação' } });
  const grants = ['applications.list','applications.view','applications.assign','applications.review','applications.approve','applications.reject','applications.request_complement','applications.history','beneficiaries.view','beneficiaries.view_sensitive','links.verify','links.reject','links.revoke'];
  for (const code of grants) { const permission = await db.permission.findUniqueOrThrow({ where: { code } }); await db.rolePermission.create({ data: { roleId: role.id, permissionId: permission.id, scope: 'MUNICIPAL' } }); }
  await db.userRole.create({ data: { userId: reviewerId, roleId: role.id } });
  await login('reviewer');
  // Conforme o ETP, o acesso é só por senha (com bloqueio após 5 tentativas): a sessão segue sem autenticador.
  await db.authSession.updateMany({ where: { userId: reviewerId }, data: { mfaVerifiedAt: null, stepUpAt: null } });

  await t.test('cadastro exige versões legais vigentes e não aceita perfil enviado pelo navegador', async () => {
   assert.equal((await api('/auth/register', 'POST', { name: 'Pessoa sintética', email: email('citizen'), password, legalVersionIds: [] })).status, 422);
   assert.equal((await api('/auth/register', 'POST', { name: 'Pessoa sintética', email: email('citizen'), password, legalVersionIds: legalIds, role: 'SUPERADMIN' })).status, 400);
   for (const who of ['citizen', 'other']) await result(await api('/auth/register', 'POST', { name: 'Pessoa sintética ' + who, email: email(who), password, legalVersionIds: legalIds }), 202);
   citizenId = (await db.user.findUniqueOrThrow({ where: { email: email('citizen') } })).id;
   otherId = (await db.user.findUniqueOrThrow({ where: { email: email('other') } })).id;
   const repeated = await result(await api('/auth/register', 'POST', { name: 'Duplicado sintético', email: email('citizen'), password, legalVersionIds: legalIds }), 202);
   assert.equal(repeated.message, 'Se os dados permitirem, enviaremos as instruções para o e-mail informado.');
   assert.equal(await db.user.count({ where: { email: email('citizen') } }), 1);
  });
  await t.test('e-mail é confirmado por token de uso único e a mensagem é cifrada no outbox', async () => {
   assert.equal((await api('/auth/login', 'POST', { email: email('citizen'), password })).status, 401);
   for (const who of ['citizen', 'other']) {
    const { secret, message } = await emailSecret(email(who), 'Confirme seu cadastro');
    assert.ok(!message.bodyEncrypted.includes(secret));
    await result(await api('/auth/verify-email', 'POST', { token: secret }), 200);
    assert.equal((await api('/auth/verify-email', 'POST', { token: secret })).status, 401);
    await login(who);
   }
  });
  await t.test('worker entrega mensagem real ao SMTP local sem expor token nos jobs', async () => {
   const { message } = await emailSecret(email('citizen'), 'Confirme seu cadastro');
   for (let attempt = 0; attempt < 8 && !(await db.outboundEmail.findUniqueOrThrow({ where: { id: message.id } })).sentAt; attempt++) await app.get(MailWorker).tick();
   assert.ok((await db.outboundEmail.findUniqueOrThrow({ where: { id: message.id } })).sentAt);
   const job = await db.job.findUniqueOrThrow({ where: { dedupeKey: `mail:${message.id}` } });
   assert.deepEqual(job.payload, { messageId: message.id });
   const inbox = await (await fetch('http://localhost:8025/api/v1/messages')).json();
   assert.ok(inbox.messages.some((mail: any) => mail.To.some((to: any) => to.Address === email('citizen'))));
  });
  await t.test('beneficiário e rascunho são privados e o vínculo nasce pendente', async () => {
   const proof = await fixtureFile(citizenId); proofFileId = proof.id;
   const created = await result(await api('/beneficiaries', 'POST', { fullName: 'Beneficiário sintético reservado', birthDate: '2015-05-10', kind: 'RESPONSIBLE', evidenceFileId: proof.id }, 'citizen'));
   beneficiaryId = created.id; linkId = created.linkId; assert.equal(created.linkStatus, 'PENDING');
   const stored = await db.beneficiary.findUniqueOrThrow({ where: { id: beneficiaryId } }); assert.ok(!stored.fullNameEncrypted.includes('Beneficiário'));
   const own = await result(await api(`/beneficiaries/${beneficiaryId}`, 'GET', undefined, 'citizen'), 200); assert.equal(own.fullName, 'Beneficiário sintético reservado');
   assert.equal((await api(`/beneficiaries/${beneficiaryId}`, 'GET', undefined, 'other')).status, 404);
   assert.deepEqual(await result(await api('/beneficiaries', 'GET', undefined, 'other'), 200), []);
   const draft = await result(await api('/applications', 'POST', { beneficiaryId }, 'citizen')); applicationId = draft.id; version = draft.version;
   assert.equal((await api(`/applications/${applicationId}`, 'GET', undefined, 'other')).status, 404);
   assert.equal((await api('/applications', 'POST', { beneficiaryId, requesterId: otherId }, 'citizen')).status, 400);
  });
  await t.test('envio bloqueia regras ausentes e vínculo pendente', async () => {
   await db.setting.upsert({ where: { key: 'issuance.policy' }, create: { key: 'issuance.policy', value: { approved: false } }, update: { value: { approved: false } } });
   assert.equal((await api(`/applications/${applicationId}/submit`, 'POST', { version }, 'citizen', randomUUID())).status, 422);
   const photoType = await db.documentType.create({ data: { code: 'PHOTO_TEST_' + suffix, label: 'Foto sintética', required: true, allowedMimes: ['image/png'], maxBytes: 10000n } }); photoTypeId = photoType.id;
   const proofType = await db.documentType.create({ data: { code: 'PROOF_TEST_' + suffix, label: 'Documento sintético', required: true, allowedMimes: ['application/pdf'], maxBytes: 10000n } }); proofTypeId = proofType.id;
   // Cada rodada usa somente os tipos desta fixture, sem inventar regras no seed da aplicação.
   await db.documentType.updateMany({ where: { id: { notIn: [photoTypeId, proofTypeId] } }, data: { active: false } });
   const template = await db.cardTemplate.create({ data: { version: (await db.cardTemplate.aggregate({ _max: { version: true } }))._max.version! + 1 || 1, active: true, layout: { synthetic: true } } });
   policy = { approved: true, reference: 'REGRA SINTÉTICA EXCLUSIVA DE TESTE', photoDocumentTypeId: photoTypeId, templateId: template.id, cpfRequired: false, separationOfDuties: true, validityDays: 100, requiredFields: ['fullName', 'birthDate'] };
   await db.setting.update({ where: { key: 'issuance.policy' }, data: { value: policy } });
   const denied = await result(await api(`/applications/${applicationId}/submit`, 'POST', { version }, 'citizen', randomUUID()), 422); assert.match(denied.message, /vínculo/i);
   await result(await api(`/admin/links/${linkId}/verify`, 'POST', { reason: 'Comprovação sintética conferida em teste isolado',evidenceFileId:proofFileId,kind:'RESPONSIBLE' }, 'reviewer'));
   assert.equal((await api(`/applications/${applicationId}/submit`, 'POST', { version }, 'citizen', randomUUID())).status, 422);
  });
  await t.test('anexos alheios são recusados e quarentena impede envio', async () => {
   const other = await fixtureFile(otherId); const quarantine = await fixtureFile(citizenId, 'application/pdf', 'QUARANTINED');
   assert.equal((await api(`/applications/${applicationId}/documents`, 'POST', { version, fileId: other.id, documentTypeId: proofTypeId }, 'citizen')).status, 422);
   const photo = await fixtureFile(citizenId, 'image/png'); photoFileId = photo.id;
   let attached = await result(await api(`/applications/${applicationId}/documents`, 'POST', { version, fileId: photoFileId, documentTypeId: photoTypeId }, 'citizen')); version = attached.version;
   attached = await result(await api(`/applications/${applicationId}/documents`, 'POST', { version, fileId: quarantine.id, documentTypeId: proofTypeId }, 'citizen')); version = attached.version;
   assert.equal((await api(`/applications/${applicationId}/submit`, 'POST', { version }, 'citizen', randomUUID())).status, 422);
   attached = await result(await api(`/applications/${applicationId}/documents`, 'POST', { version, fileId: proofFileId, documentTypeId: proofTypeId }, 'citizen')); version = attached.version;
  });
  await t.test('submissões concorrentes com a mesma chave geram um protocolo e uma versão', async () => {
   const key = randomUUID(); const body = { version };
   const replies = await Promise.all([api(`/applications/${applicationId}/submit`, 'POST', body, 'citizen', key), api(`/applications/${applicationId}/submit`, 'POST', body, 'citizen', key)]);
   const [first, second] = await Promise.all(replies.map(r => result(r))); assert.deepEqual(first, second);
   lastSubmission = first; version = first.version; assert.equal(first.status, 'SUBMITTED'); assert.match(first.protocol, /^IBI-\d{4}-\d{6,}$/);
   assert.equal(await db.applicationVersion.count({ where: { applicationId } }), 1);
   assert.equal((await api(`/applications/${applicationId}/submit`, 'POST', { version }, 'citizen', key)).status, 409);
   const frozen = await db.applicationDocument.findFirstOrThrow({ where: { applicationId, version: 1 } });
   await assert.rejects(() => db.applicationDocument.update({ where: { id: frozen.id }, data: { fileId: photoFileId } }));
  });
  await t.test('complementação preserva protocolo e documentos anteriores', async () => {
   const assigned = await result(await api(`/admin/applications/${applicationId}/assign`, 'POST', { version }, 'reviewer')); version = assigned.version;
   assert.equal((await api(`/admin/applications/${applicationId}`, 'GET', undefined, 'reviewer')).status, 422);
   const detail = await result(await api(`/admin/applications/${applicationId}?purpose=Analise%20sintetica%20autorizada`, 'GET', undefined, 'reviewer'), 200); assert.equal(detail.form.fullName, 'Beneficiário sintético reservado');
   const pending = await result(await api(`/admin/applications/${applicationId}/request-complement`, 'POST', { version, instructions: 'Atualize a foto sintética para o teste.', items: ['documents.' + photoTypeId] }, 'reviewer', randomUUID())); version = pending.version;
   const newPhoto = await fixtureFile(citizenId, 'image/png');
   const attached = await result(await api(`/applications/${applicationId}/documents`, 'POST', { version, fileId: newPhoto.id, documentTypeId: photoTypeId }, 'citizen')); version = attached.version;
   const submitted = await result(await api(`/applications/${applicationId}/complement`, 'POST', { version, response: 'Foto sintética atualizada conforme instruções.' }, 'citizen', randomUUID())); version = submitted.version;
   assert.equal(submitted.protocol, lastSubmission.protocol); assert.equal(submitted.submissionNumber, 2);
   assert.equal((await db.applicationDocument.findUniqueOrThrow({ where: { applicationId_documentTypeId_version: { applicationId, documentTypeId: photoTypeId, version: 1 } } })).fileId, photoFileId);
   assert.equal((await db.applicationDocument.findUniqueOrThrow({ where: { applicationId_documentTypeId_version: { applicationId, documentTypeId: photoTypeId, version: 2 } } })).fileId, newPhoto.id);
   assert.equal(await db.applicationVersion.count({ where: { applicationId } }), 2);
  });
  await t.test('aprovação concorrente cria uma carteira e um job, sem antecipar emissão', async () => {
   const assigned = await result(await api(`/admin/applications/${applicationId}/assign`, 'POST', { version }, 'reviewer')); version = assigned.version;
   const key1 = randomUUID(); const key2 = randomUUID(); const body = { version };
   const replies = await Promise.all([api(`/admin/applications/${applicationId}/approve`, 'POST', body, 'reviewer', key1), api(`/admin/applications/${applicationId}/approve`, 'POST', body, 'reviewer', key2)]);
   assert.deepEqual(replies.map(r => r.status).sort(), [201, 409]); approvalKey = replies[0].status === 201 ? key1 : key2;
   await result(await api(`/admin/applications/${applicationId}/approve`, 'POST', body, 'reviewer', approvalKey));
   const card = await db.card.findUniqueOrThrow({ where: { applicationId } }); assert.equal(card.status, 'PREPARING'); assert.equal(card.pdfFileId, null);
   assert.equal(await db.job.count({ where: { dedupeKey: `issue:${card.id}` } }), 1);
   assert.equal((await db.application.findUniqueOrThrow({ where: { id: applicationId } })).status, 'APPROVED');
   const history = await result(await api(`/applications/${applicationId}/history`, 'GET', undefined, 'citizen'), 200); assert.equal(history.filter((e: any) => e.action === 'applications.approve').length, 1);
  });
  await t.test('mudança de regra bloqueia aprovação e rejeição mantém motivo e histórico', async () => {
   const draft = await result(await api('/applications', 'POST', { beneficiaryId }, 'citizen')); let nextVersion = draft.version;
   for (const [fileId, documentTypeId] of [[photoFileId, photoTypeId], [proofFileId, proofTypeId]]) {
    nextVersion = (await result(await api(`/applications/${draft.id}/documents`, 'POST', { version: nextVersion, fileId, documentTypeId }, 'citizen'))).version;
   }
   nextVersion = (await result(await api(`/applications/${draft.id}/submit`, 'POST', { version: nextVersion }, 'citizen', randomUUID()))).version;
   nextVersion = (await result(await api(`/admin/applications/${draft.id}/assign`, 'POST', { version: nextVersion }, 'reviewer'))).version;
   await db.setting.update({ where: { key: 'issuance.policy' }, data: { value: { ...policy, approved: false } } });
   assert.equal((await api(`/admin/applications/${draft.id}/approve`, 'POST', { version: nextVersion }, 'reviewer', randomUUID())).status, 422);
   assert.equal(await db.card.count({ where: { applicationId: draft.id } }), 0);
   const reason = 'Motivo sintético de rejeição devidamente registrado.';
   const rejected = await result(await api(`/admin/applications/${draft.id}/reject`, 'POST', { version: nextVersion, reason }, 'reviewer', randomUUID())); assert.equal(rejected.status, 'REJECTED');
   const event = await db.applicationEvent.findFirstOrThrow({ where: { applicationId: draft.id, action: 'applications.reject' } }); assert.ok(!event.reasonEncrypted?.includes(reason));
   const history = await result(await api(`/applications/${draft.id}/history`, 'GET', undefined, 'citizen'), 200); assert.equal(history.find((e: any) => e.action === 'applications.reject').reason, reason);
   await db.setting.update({ where: { key: 'issuance.policy' }, data: { value: policy } });
  });
  await t.test('contexto cidadão não herda poderes municipais mesmo com atribuição inconsistente no banco', async () => {
   await db.userRole.create({ data: { userId: otherId, roleId: role.id } });
   await db.authSession.updateMany({ where: { userId: otherId }, data: { mfaVerifiedAt: new Date(), stepUpAt: new Date() } });
   assert.equal((await api(`/admin/applications/${applicationId}`, 'GET', undefined, 'other')).status, 403);
   assert.equal((await api(`/applications/${applicationId}`, 'GET', undefined, 'other')).status, 404);
   const rows = await result(await api('/applications', 'GET', undefined, 'other'), 200); assert.deepEqual(rows, []);
  });
  await t.test('escopo atribuído não permite consultar solicitações de outro operador', async () => {
   const limited = await db.user.create({ data: { name: 'Operador restrito sintético', email: email('limited'), context: 'INTERNAL', passwordHash: await argon2.hash(password) } });
   const restricted = await db.role.create({ data: { code: 'ASSIGNED_TEST_' + suffix, name: 'Escopo atribuído de teste' } });
   for (const code of ['applications.list', 'applications.view']) {
    const p = await db.permission.findUniqueOrThrow({ where: { code } }); await db.rolePermission.create({ data: { roleId: restricted.id, permissionId: p.id, scope: 'ASSIGNED' } });
   }
   await db.userRole.create({ data: { userId: limited.id, roleId: restricted.id } }); await login('limited');
   await db.authSession.updateMany({ where: { userId: limited.id }, data: { mfaVerifiedAt: new Date(), stepUpAt: new Date() } });
   assert.equal((await api(`/admin/applications/${applicationId}`, 'GET', undefined, 'limited')).status, 404);
   assert.deepEqual(await result(await api('/admin/applications', 'GET', undefined, 'limited'), 200), []);
  });
  await t.test('notificações e revogação de vínculo respeitam titularidade', async () => {
   const notifications = await result(await api('/notifications', 'GET', undefined, 'citizen'), 200); assert.ok(notifications.length > 0);
   assert.deepEqual(await result(await api('/notifications', 'GET', undefined, 'other'), 200), []);
   assert.equal((await api(`/notifications/${notifications[0].id}/read`, 'PATCH', {}, 'other')).status, 404);
   await result(await api(`/admin/links/${linkId}/revoke`, 'POST', { reason: 'Revogação sintética do vínculo para teste de isolamento' }, 'reviewer'));
   assert.equal((await api(`/beneficiaries/${beneficiaryId}`, 'GET', undefined, 'citizen')).status, 404);
   assert.equal((await api(`/applications/${applicationId}`, 'GET', undefined, 'citizen')).status, 404);
   assert.equal((await api(`/applications/${applicationId}/history`, 'GET', undefined, 'citizen')).status, 404);
  });
  await t.test('recuperação não enumera contas; reset revoga sessões e não reutiliza token', async () => {
   const known = await result(await api('/auth/forgot-password', 'POST', { email: email('citizen') }), 202);
   const unknown = await result(await api('/auth/forgot-password', 'POST', { email: email('unknown') }), 202); assert.deepEqual(known, unknown);
   const { secret } = await emailSecret(email('citizen'), 'Recuperação de acesso');
   const newPassword = 'New-synthetic-' + randomUUID();
   await result(await api('/auth/reset-password', 'POST', { token: secret, password: newPassword }), 200);
   assert.equal((await api('/me', 'GET', undefined, 'citizen')).status, 401);
   assert.equal((await api('/auth/reset-password', 'POST', { token: secret, password: newPassword })).status, 401);
   assert.equal((await api('/auth/login', 'POST', { email: email('citizen'), password })).status, 401);
   await login('citizen', newPassword);
  });
 } finally { await app.close(); }
});
