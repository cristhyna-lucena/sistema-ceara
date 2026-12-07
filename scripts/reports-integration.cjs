const assert=require('node:assert/strict');
const {randomUUID,randomBytes}=require('node:crypto');
const {spawnSync}=require('node:child_process');
const {Client}=require('pg');
const argon2=require('argon2');
require('dotenv').config({quiet:true});
const original=process.env.DATABASE_URL,url=new URL(original);
assert.ok(['localhost','127.0.0.1'].includes(url.hostname));
const name='ciptea_test_reports_'+randomBytes(6).toString('hex');url.pathname='/'+name;
process.env.DATABASE_URL=url.toString();process.env.NODE_ENV='test';process.env.WEB_ORIGIN='http://localhost:3300';
delete process.env.CLAMD_HOST;delete process.env.CARD_VERIFICATION_ORIGIN;
process.env.S3_ENDPOINT='';
const {createApp}=require('../apps/api/dist/src/main');
const {Database}=require('../apps/api/dist/src/database');
const {encrypt,decrypt,lookup}=require('../apps/api/dist/src/crypto');
const {hotp,newTotpSecret}=require('../apps/api/dist/src/totp');
async function main(){
 const admin=new Client({connectionString:original});await admin.connect();let created=false,app;
 try{
  await admin.query('CREATE DATABASE "'+name+'"');created=true;
  const migration=spawnSync(process.execPath,['node_modules/prisma/build/index.js','migrate','deploy','--config','apps/api/prisma.config.ts'],{env:process.env,encoding:'utf8',windowsHide:true});assert.equal(migration.status,0,migration.stderr);
  app=await createApp();await app.listen(0,'127.0.0.1');const db=app.get(Database),root=await app.getUrl()+'/api/v1';

  const ExcelJS=require('exceljs'),role=await db.role.create({data:{code:'REPORT_TEST',name:'Relatorios sinteticos'}});
  async function grant(code,scope='MUNICIPAL'){
   const [resource,action]=code.split('.');const p=await db.permission.upsert({where:{code},create:{code,resource,action,description:code},update:{}});
   await db.rolePermission.upsert({where:{roleId_permissionId_scope:{roleId:role.id,permissionId:p.id,scope}},create:{roleId:role.id,permissionId:p.id,scope},update:{}});
  }
  await grant('reports.view','ASSIGNED');await grant('applications.list');
  const password=randomBytes(24).toString('hex');
  const actor=await db.user.create({data:{email:randomUUID()+'@example.test',name:'Analista sintetico',context:'INTERNAL',passwordHash:await argon2.hash(password),roles:{create:{roleId:role.id}}}});
  const citizen=await db.user.create({data:{email:randomUUID()+'@example.test',name:'Cidadao sintetico',context:'CITIZEN',passwordHash:await argon2.hash(randomUUID())}});
  const login=await fetch(root+'/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:actor.email,password})});assert.equal(login.status,200);
  const cookie=login.headers.get('set-cookie').split(';')[0],csrf=(await login.json()).csrfToken;
  const request=(path,body,csrfValue=csrf)=>fetch(root+path,{method:'POST',headers:{cookie,'content-type':'application/json','x-csrf-token':csrfValue,origin:process.env.WEB_ORIGIN},body:JSON.stringify(body)});
  const filter={kind:'applications',purpose:'Finalidade sintetica exclusiva de relatorios'};
  assert.equal((await request('/admin/reports/query',filter)).status,403,'MFA required');
  let response=await request('/auth/mfa/enroll',{password});assert.equal(response.status,201);const secret=new URL((await response.json()).provisionUri).searchParams.get('secret');
  assert.equal((await request('/auth/step-up',{password,code:hotp(secret,Math.floor(Date.now()/30000))})).status,201);
  async function draft(assignedTo,name,createdAt){const id=randomUUID();await db.beneficiary.create({data:{id,createdBy:citizen.id,fullNameEncrypted:encrypt(name,`beneficiary:${id}:name`),birthDateEncrypted:encrypt('2000-01-01',`beneficiary:${id}:birth`),cpfEncrypted:encrypt('00123456789',`beneficiary:${id}:cpf`)}});return db.application.create({data:{beneficiaryId:id,requesterId:citizen.id,assignedTo,createdAt:new Date(createdAt),formSnapshotEncrypted:encrypt('SIGILO-SINTETICO','test')}});}
  const own=await draft(actor.id,'=HYPERLINK("https://example.test")','2026-12-01T03:00:00Z');
  const other=await draft(null,'Pessoa fora da competencia','2026-12-02T03:00:00Z');
  assert.equal((await request('/admin/reports/query',{...filter,purpose:'   '})).status,400);
  assert.equal((await request('/admin/reports/query',{...filter,status:'ACTIVE'})).status,400);
  assert.equal((await request('/admin/reports/query',{...filter,from:'2026-02-30'})).status,400);
  assert.equal((await request('/admin/reports/query',filter,'wrong')).status,403);
  response=await request('/admin/reports/query',{...filter,limit:1});assert.equal(response.status,201);let result=await response.json();assert.equal(result.total,1);assert.equal(result.rows[0][0],own.id);assert.equal(result.groups[0].count,1);assert.ok(!JSON.stringify(result).includes('SIGILO-SINTETICO'));assert.ok(!JSON.stringify(result).includes('00123456789'));assert.ok(!result.columns.includes('Beneficiário'));
  assert.equal((await request('/admin/reports/export.xlsx',filter)).status,403,'Export independent from view');
  await grant('reports.export_xlsx');
  response=await request('/admin/reports/export.xlsx',filter);assert.equal(response.status,201);assert.match(response.headers.get('content-type'),/spreadsheetml/);assert.match(response.headers.get('cache-control'),/no-store/);
  const getExport=await fetch(root+'/admin/reports/export.xlsx?kind=applications&purpose='+encodeURIComponent(filter.purpose),{headers:{cookie}});assert.equal(getExport.status,200,'GET contract remains supported');await getExport.arrayBuffer();
  let book=new ExcelJS.Workbook();await book.xlsx.load(Buffer.from(await response.arrayBuffer()));assert.equal(book.getWorksheet('Relatório').rowCount,2);assert.ok(book.getWorksheet('Relatório').autoFilter);
  assert.equal((await request('/admin/reports/export.xlsx',{...filter,sensitive:'true'})).status,403,'Sensitive export independent');
  await grant('reports.export_sensitive');await grant('beneficiaries.view_sensitive','ASSIGNED');
  response=await request('/admin/reports/export.xlsx',{...filter,sensitive:'true'});assert.equal(response.status,201);book=new ExcelJS.Workbook();await book.xlsx.load(Buffer.from(await response.arrayBuffer()));const nameCell=book.getWorksheet('Relatório').getCell(2,7);assert.equal(nameCell.type,ExcelJS.ValueType.String);assert.match(nameCell.value,/^'=HYPERLINK/);
  await grant('reports.view');
  result=await(await request('/admin/reports/query',{...filter,limit:1})).json();assert.equal(result.total,2);assert.equal(result.rows.length,1);assert.equal(result.groups.reduce((sum,g)=>sum+g.count,0),2);
  result=await(await request('/admin/reports/query',{...filter,from:'2026-12-01',to:'2026-12-01'})).json();assert.equal(result.total,1);assert.equal(result.rows[0][0],own.id);
  result=await(await request('/admin/reports/query',{...filter,operatorId:actor.id,sensitive:'true'})).json();assert.equal(result.total,1);
  const template=await db.cardTemplate.create({data:{version:1,layout:{},active:false}});
  async function card(application,number){return db.card.create({data:{beneficiaryId:application.beneficiaryId,applicationId:application.id,templateId:template.id,number,version:1,snapshotEncrypted:encrypt('SIGILO-CARTEIRA','test'),verificationTokenHash:randomUUID(),verificationTokenEncrypted:encrypt(randomUUID(),'test'),issuedAt:new Date('2026-12-01T12:00:00Z')}});}
  const card1=await card(own,'001'),card2=await card(other,'002');
  assert.equal((await request('/admin/reports/query',{...filter,kind:'cards'})).status,403,'Card permission required');
  await grant('cards.list','ASSIGNED');
  result=await(await request('/admin/reports/query',{...filter,kind:'cards'})).json();assert.equal(result.total,1);assert.equal(result.rows[0][0],card1.id);assert.ok(!JSON.stringify(result).includes('verificationToken'));
  await db.badge.create({data:{cardId:card1.id,requestedBy:actor.id}});await db.badge.create({data:{cardId:card2.id,requestedBy:actor.id}});
  await grant('badges.list');
  result=await(await request('/admin/reports/query',{...filter,kind:'badges'})).json();assert.equal(result.total,2);
  assert.equal((await request('/admin/reports/export.xlsx',{...filter,kind:'badges'})).status,403,'Badge export independent');await grant('badges.export');assert.equal((await request('/admin/reports/export.xlsx',{...filter,kind:'badges'})).status,201);
  await grant('audit.list','OWN');
  await db.auditEvent.create({data:{actorId:citizen.id,action:'synthetic.report',result:'DENIED',correlationId:randomUUID(),metadata:{secret:'DO-NOT-EXPORT'}}});
  await db.auditEvent.create({data:{actorId:actor.id,action:'synthetic.report',result:'SUCCESS',correlationId:randomUUID(),metadata:{secret:'DO-NOT-EXPORT'}}});
  result=await(await request('/admin/reports/query',{...filter,kind:'audit',action:'synthetic.report'})).json();assert.equal(result.total,1);assert.ok(!JSON.stringify(result).includes('DO-NOT-EXPORT'));
  assert.equal((await request('/admin/reports/export.xlsx',{...filter,kind:'audit'})).status,403);await grant('audit.export','OWN');assert.equal((await request('/admin/reports/export.xlsx',{...filter,kind:'audit'})).status,201);
  const events=await db.auditEvent.findMany({where:{actorId:actor.id,action:'reports.export_xlsx'}});assert.ok(events.length>=2);assert.ok(events.every(e=>e.metadata.purposeEncrypted));assert.ok(!JSON.stringify(events).includes(filter.purpose));
  const blockedCookie=cookie+'; ciptea_assisted=present';
  assert.equal((await fetch(root+'/admin/reports/export.xlsx',{method:'POST',headers:{cookie:blockedCookie,'content-type':'application/json','x-csrf-token':csrf,origin:process.env.WEB_ORIGIN},body:JSON.stringify(filter)})).status,403);
  // The limit must reject instead of silently returning an incomplete workbook.
  await db.application.createMany({data:Array.from({length:10000},()=>({beneficiaryId:own.beneficiaryId,requesterId:citizen.id}))});
  assert.equal((await request('/admin/reports/export.xlsx',filter)).status,422);
  await db.authSession.updateMany({where:{userId:actor.id},data:{revokedAt:new Date()}});
  assert.equal((await request('/admin/reports/query',filter)).status,401);
  console.log('Relatorios: MFA, CSRF, escopos, filtros, totais, dados minimos, Excel real, formula injetada, auditoria cifrada, limite e revogacao aprovados.');
 }finally{if(app)await app.close();if(created)await admin.query('DROP DATABASE "'+name+'" WITH (FORCE)');await admin.end();}
}
main().catch(error=>{console.error('Relatorios falharam:',error.stack);process.exitCode=1;});

