const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
require('dotenv').config({ quiet: true });
const { S3Client, GetObjectCommand } = require('@aws-sdk/client-s3');
const { PrivateStorage } = require('../apps/api/dist/src/storage');
async function main() {
 const store = new PrivateStorage();
 const bucket = process.env.S3_BUCKET;
 assert.equal(process.env.S3_PROVIDER, 'garage');
 const id = randomUUID(); const key = `quarantine/storage-test-${id}`;
 const source = Buffer.from(`Documento sintetico de teste ${id}`);
 const client = new S3Client({ endpoint: process.env.S3_ENDPOINT, region: process.env.S3_REGION, forcePathStyle: true,
  credentials: { accessKeyId: process.env.S3_ACCESS_KEY, secretAccessKey: process.env.S3_SECRET_KEY },
  requestChecksumCalculation: 'WHEN_REQUIRED', responseChecksumValidation: 'WHEN_REQUIRED' });
 let written = false;
 try {
  await store.onModuleInit();
  await store.put(key, source, `test:${id}`); written = true;
  assert.deepEqual(await store.get(key, `test:${id}`), source);
  const raw = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
  const encrypted = Buffer.from(await raw.Body.transformToByteArray());
  assert.equal(encrypted.subarray(0, 4).toString(), 'CIP1');
  assert.equal(encrypted.includes(source), false);
  await assert.rejects(() => store.get(key, 'wrong-context'));
  const anonymous = await fetch(`${process.env.S3_ENDPOINT}/${bucket}/${key}`, { redirect: 'manual', signal: AbortSignal.timeout(5000) });
  await anonymous.arrayBuffer();
  assert.ok([401, 403].includes(anonymous.status));
  console.log('Garage: gravacao, leitura, criptografia, contexto autenticado e bloqueio anonimo verificados.');
 } finally {
  if (written) await store.remove(key);
  store.onModuleDestroy(); client.destroy();
 }
}
main().catch(error => { console.error('Teste de storage falhou:', error.name); process.exitCode = 1; });
