const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const argon2 = require('argon2');
require('dotenv').config({ quiet: true });
const source = new URL(process.env.DATABASE_URL);
assert.ok(['localhost', '127.0.0.1'].includes(source.hostname), 'Somente banco local.');
source.pathname = '/ciptea_test';
process.env.DATABASE_URL = source.toString();
process.env.NODE_ENV = 'test';
process.env.WEB_ORIGIN = 'http://localhost:3000';
// O worker será chamado explicitamente, sem corrida com seu temporizador.
delete process.env.CLAMD_HOST;
const { createApp } = require('../apps/api/dist/src/main');
const { Database } = require('../apps/api/dist/src/database');
const { PrivateStorage } = require('../apps/api/dist/src/storage');
const { FileScanWorker } = require('../apps/api/dist/src/files');
const { scanBytes } = require('../apps/api/dist/src/antivirus');
const { encrypt } = require('../apps/api/dist/src/crypto');
const { createHash } = require('node:crypto');
const { S3Client, DeleteBucketCommand } = require('@aws-sdk/client-s3');

async function main() {
  const unique = randomUUID();
  process.env.S3_BUCKET = 'ciptea-antivirus-' + unique;
  const app = await createApp();
  let started = false;
  const files = [];
  const s3 = new S3Client({ endpoint: process.env.S3_ENDPOINT, region: process.env.S3_REGION, forcePathStyle: true,
    credentials: { accessKeyId: process.env.S3_ACCESS_KEY, secretAccessKey: process.env.S3_SECRET_KEY },
    requestChecksumCalculation: 'WHEN_REQUIRED', responseChecksumValidation: 'WHEN_REQUIRED' });
  try {
    await app.listen(0, '127.0.0.1'); started = true;
    const root = await app.getUrl() + '/api/v1';
    const db = app.get(Database), storage = app.get(PrivateStorage), worker = app.get(FileScanWorker);
    const password = 'Test-only-' + randomUUID();
    const role = await db.role.create({ data: { code: 'AV_' + unique, name: 'Teste real antivírus' } });
    for (const code of ['files.upload', 'files.view', 'files.download', 'files.view_sensitive']) {
      const [resource, action] = code.split('.');
      const permission = await db.permission.upsert({ where: { code }, create: { code, resource, action, description: code }, update: {} });
      await db.rolePermission.create({ data: { roleId: role.id, permissionId: permission.id, scope: 'OWN' } });
    }
    async function user() {
      const row = await db.user.create({ data: { name: 'Pessoa sintética AV', email: randomUUID() + '@example.test', context: 'CITIZEN', emailVerifiedAt: new Date(), passwordHash: await argon2.hash(password) } });
      await db.userRole.create({ data: { userId: row.id, roleId: role.id } });
      const response = await fetch(root + '/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: row.email, password }) });
      assert.equal(response.status, 200);
      return { id: row.id, cookie: response.headers.get('set-cookie').split(';')[0], csrf: (await response.json()).csrfToken };
    }
    const owner = await user(), outsider = await user();
    const type = await db.documentType.create({ data: { code: 'AV_' + unique, label: 'PDF sintético de teste', allowedMimes: ['application/pdf'], maxBytes: 100000n } });
    const headers = who => ({ cookie: who.cookie, origin: process.env.WEB_ORIGIN, 'x-csrf-token': who.csrf });
    async function upload(bytes) {
      const form = new FormData(); form.set('documentTypeId', type.id); form.set('file', new Blob([bytes], { type: 'application/pdf' }), 'teste-sintetico.pdf');
      const response = await fetch(root + '/files', { method: 'POST', headers: headers(owner), body: form });
      assert.equal(response.status, 201, JSON.stringify(await response.clone().json()));
      const result = await response.json(); files.push(result.id); assert.equal(result.scanStatus, 'QUARANTINED'); return result.id;
    }
    const download = (id, who = owner) => fetch(root + '/files/' + id + '/download', { headers: headers(who) });
    const clean = Buffer.from('%PDF-1.4\nDocumento sintetico sem dados pessoais\n%%EOF\n');
    // Assinatura EICAR oficial, construída apenas em memória e enviada ao banco/bucket de teste.
    const signature = ['X5O!P%@AP[4\\PZX54(P^)7CC)7}$', 'EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*'].join('');
    process.env.CLAMD_HOST = '127.0.0.1'; process.env.CLAMD_PORT = '33310';
    assert.equal(await scanBytes(clean), 'CLEAN');
    assert.equal(await scanBytes(Buffer.from(signature)), 'INFECTED');
    console.log('ClamAV real: documento limpo e assinatura EICAR reconhecidos.');
    const cleanId = await upload(clean);
    assert.equal((await download(cleanId)).status, 404);
    await worker.tick();
    assert.equal((await db.file.findUniqueOrThrow({ where: { id: cleanId } })).scanStatus, 'CLEAN');
    const allowed = await download(cleanId); assert.equal(allowed.status, 200); assert.deepEqual(Buffer.from(await allowed.arrayBuffer()), clean);
    assert.equal((await download(cleanId, outsider)).status, 404);
    assert.equal((await fetch(root + '/files/' + cleanId + '/download')).status, 401);
    console.log('Upload → Garage cifrado → quarentena → análise real → download autorizado: aprovado.');
    const rejectedForm = new FormData(); rejectedForm.set('documentTypeId', type.id); rejectedForm.set('file', new Blob([signature], { type: 'application/pdf' }), 'nao-e-pdf.pdf');
    assert.equal((await fetch(root + '/files', { method: 'POST', headers: headers(owner), body: rejectedForm })).status, 422);
    // A amostra EICAR é um arquivo de texto, não um PDF. O endpoint recusa o disfarce.
    // Inserimos a amostra genuína apenas na quarentena isolada para testar o caminho positivo do worker real.
    const infectedId = randomUUID(), infectedKey = 'quarantine/' + infectedId, infectedBytes = Buffer.from(signature);
    await storage.put(infectedKey, infectedBytes, 'file:' + infectedId); files.push(infectedId);
    await db.file.create({ data: { id: infectedId, uploadedBy: owner.id, storageKey: infectedKey, originalNameEncrypted: encrypt('amostra-eicar.txt', 'file:' + infectedId + ':name'), mime: 'text/plain', sizeBytes: BigInt(infectedBytes.length), sha256: createHash('sha256').update(infectedBytes).digest('hex') } });
    await db.job.create({ data: { kind: 'SCAN_FILE', dedupeKey: 'scan:' + infectedId, payload: { fileId: infectedId } } });
    await worker.tick();
    assert.equal((await db.file.findUniqueOrThrow({ where: { id: infectedId } })).scanStatus, 'INFECTED');
    assert.equal((await download(infectedId)).status, 404);
    console.log('Arquivo detectado permanece bloqueado.');
    const raceId=await upload(clean),originalGet=storage.get.bind(storage);
    let entered,release,intercepted=false;
    const waiting=new Promise(resolve=>{entered=resolve;}),gate=new Promise(resolve=>{release=resolve;});
    storage.get=async (...args)=>{
      if(!intercepted&&args[0]==='quarantine/'+raceId){intercepted=true;entered();await gate;throw Error('Falha atrasada sintetica de armazenamento');}
      return originalGet(...args);
    };
    const stale=worker.tick();await waiting;
    try {
      await db.job.update({where:{dedupeKey:'scan:'+raceId},data:{leaseUntil:new Date(0)}});
      await worker.tick();
      assert.equal((await db.file.findUniqueOrThrow({where:{id:raceId}})).scanStatus,'CLEAN');
    } finally {release();await stale;storage.get=originalGet;}
    assert.equal((await db.file.findUniqueOrThrow({where:{id:raceId}})).scanStatus,'CLEAN');
    assert.equal((await db.job.findUniqueOrThrow({where:{dedupeKey:'scan:'+raceId}})).status,'SUCCEEDED');
    console.log('Retentativa concorrente: worker atrasado nao sobrescreve a analise concluida.');
    const unavailableId = await upload(clean);
    process.env.CLAMD_PORT = '1';
    await worker.tick();
    assert.equal((await db.file.findUniqueOrThrow({ where: { id: unavailableId } })).scanStatus, 'QUARANTINED');
    assert.equal((await download(unavailableId)).status, 404);
    await db.job.update({ where: { dedupeKey: 'scan:' + unavailableId }, data: { attempts: 4, nextRunAt: new Date() } });
    await worker.tick();
    assert.equal((await db.file.findUniqueOrThrow({ where: { id: unavailableId } })).scanStatus, 'ERROR');
    assert.equal((await download(unavailableId)).status, 404);
    console.log('Antivírus indisponível: quarentena, retentativa e bloqueio final aprovados.');
    const interrupted=await upload(clean);
    await db.job.update({where:{dedupeKey:'scan:'+interrupted},data:{status:'RUNNING',attempts:5,leaseUntil:new Date(0)}});
    await worker.tick();
    assert.equal((await db.job.findUniqueOrThrow({where:{dedupeKey:'scan:'+interrupted}})).status,'FAILED');
    assert.equal((await db.file.findUniqueOrThrow({where:{id:interrupted}})).scanStatus,'ERROR');
    assert.equal((await download(interrupted)).status,404);
    console.log('Interrupcao na ultima tentativa: lease vencida finalizada sem liberar arquivo.');
  } finally {
    if (started) {
      const db = app.get(Database), storage = app.get(PrivateStorage);
      for (const id of files) {
        const file = await db.file.findUnique({ where: { id } });
        if (file) await storage.remove(file.storageKey);
      }
      await s3.send(new DeleteBucketCommand({ Bucket: process.env.S3_BUCKET })).catch(error => { if (error.name !== 'NoSuchBucket') throw error; });
    }
    s3.destroy(); await app.close();
  }
}
main().catch(error => { console.error('Integração real de antivírus falhou:', error.message); process.exitCode = 1; });
