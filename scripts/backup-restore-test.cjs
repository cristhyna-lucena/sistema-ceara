// Exercises pg_dump/pg_restore using disposable synthetic databases only.
const assert = require('node:assert/strict');
const { randomBytes, randomUUID, createHash } = require('node:crypto');
const { spawnSync } = require('node:child_process');
const { Client } = require('pg');
require('dotenv').config({quiet:true});
async function main() {
 const origin=process.env.DATABASE_URL,url=new URL(origin);
 assert.ok(['127.0.0.1','localhost'].includes(url.hostname));
 const suffix=randomBytes(6).toString('hex'),source='ciptea_restore_source_'+suffix,target='ciptea_restore_target_'+suffix;
 const compose=['compose','--env-file','.env','-f','infra/compose.yml','-f','infra/storage.compose.yml','-f','infra/antivirus.compose.yml'];
 const info=spawnSync('docker',[...compose,'ps','-q','postgres'],{encoding:'utf8',windowsHide:true});assert.equal(info.status,0);const container=info.stdout.trim();assert.match(container,/^[a-f0-9]{12,64}$/);
 const admin=new Client({connectionString:origin});await admin.connect();let sourceMade=false,targetMade=false,fixture,objects;
 try {
  await admin.query('CREATE DATABASE "'+source+'"');sourceMade=true;await admin.query('CREATE DATABASE "'+target+'"');targetMade=true;
  url.pathname='/'+source;const env={...process.env,DATABASE_URL:url.toString()};
  const migration=spawnSync(process.execPath,['node_modules/prisma/build/index.js','migrate','deploy','--config','apps/api/prisma.config.ts'],{env,encoding:'utf8',windowsHide:true});assert.equal(migration.status,0,'Migration failed');
  fixture=new Client({connectionString:url.toString()});await fixture.connect();
  const id=randomUUID(),proof=randomBytes(32).toString('hex');
  await fixture.query('INSERT INTO settings(id,key,value,updated_at) VALUES($1,$2,$3,now())',[id,'restore.synthetic.proof',JSON.stringify({proof})]);
  objects=await require('./restore-objects-fixture.cjs')(url.toString(),suffix);
  const before=await fixture.query('SELECT migration_name, checksum FROM _prisma_migrations ORDER BY migration_name');await fixture.end();fixture=undefined;
  const dump=spawnSync('docker',['exec',container,'pg_dump','-U',process.env.POSTGRES_USER,'--format=custom','--no-owner','--no-acl',source],{maxBuffer:64*1024*1024,windowsHide:true});assert.equal(dump.status,0,'Synthetic dump failed');assert.ok(dump.stdout.length>100);
  const digest=createHash('sha256').update(dump.stdout).digest('hex');
  const restore=spawnSync('docker',['exec','-i',container,'pg_restore','-U',process.env.POSTGRES_USER,'--no-owner','--no-acl','--exit-on-error','-d',target],{input:dump.stdout,maxBuffer:1024*1024,windowsHide:true});assert.equal(restore.status,0,'Synthetic restore failed');
  url.pathname='/'+target;const restored=new Client({connectionString:url.toString()});await restored.connect();
  try {
   assert.deepEqual((await restored.query('SELECT value FROM settings WHERE id=$1',[id])).rows,[{value:{proof}}]);
   assert.deepEqual((await restored.query('SELECT migration_name, checksum FROM _prisma_migrations ORDER BY migration_name')).rows,before.rows);
   await objects.verify(restored);
   assert.ok((await restored.query("SELECT tgname FROM pg_trigger WHERE NOT tgisinternal")).rowCount>0,'Database protections restored');
  } finally {await restored.end();}
  console.log('Backup/restauracao PostgreSQL aprovados: esquema completo, migrations, protecoes e dado sintetico conferidos. SHA-256 do dump sintetico: '+digest);
 } finally {
  if(fixture)await fixture.end();
  if(objects)await objects.dispose();
  if(sourceMade)await admin.query('DROP DATABASE "'+source+'" WITH (FORCE)');
  if(targetMade)await admin.query('DROP DATABASE "'+target+'" WITH (FORCE)');
  await admin.end();
 }
}
main().catch(error=>{console.error('Teste de restauracao falhou:',error.message);process.exitCode=1;});
