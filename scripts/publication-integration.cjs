// Isolated template/legal publication test. No migration/seed against the principal database.
const assert=require('node:assert/strict'),{randomBytes}=require('node:crypto'),{spawnSync}=require('node:child_process'),{Client}=require('pg');
require('dotenv').config({quiet:true});
const original=process.env.DATABASE_URL,url=new URL(original);assert.ok(['localhost','127.0.0.1'].includes(url.hostname));
const name='ciptea_test_publication_'+randomBytes(6).toString('hex');url.pathname='/'+name;
Object.assign(process.env,{DATABASE_URL:url.toString(),NODE_ENV:'test',WEB_ORIGIN:'http://localhost:3300'});
delete process.env.CLAMD_HOST;delete process.env.CARD_VERIFICATION_ORIGIN;delete process.env.EXPO_PUSH_ENABLED;
const {createApp}=require('../apps/api/dist/src/main'),{Database}=require('../apps/api/dist/src/database');
async function main(){
 const admin=new Client({connectionString:original,connectionTimeoutMillis:10000});await admin.connect();let created=false,app;
 try{
  await admin.query('CREATE DATABASE "'+name+'"');created=true;
  for(const args of [['node_modules/prisma/build/index.js','migrate','deploy','--config','apps/api/prisma.config.ts'],['apps/api/dist/prisma/seed.js']]){const result=spawnSync(process.execPath,args,{env:{...process.env,BOOTSTRAP_EMAIL:'',BOOTSTRAP_PASSWORD:''},encoding:'utf8',windowsHide:true});assert.equal(result.status,0,result.stderr||result.stdout);}
  app=await createApp();await app.listen(0,'127.0.0.1');await require('./publication-fixture.cjs')({db:app.get(Database),app,root:await app.getUrl()+'/api/v1'});
 }finally{if(app)await app.close();if(created)await admin.query('DROP DATABASE "'+name+'" WITH (FORCE)');await admin.end();}
}
main().catch(e=>{console.error('Publicacao de modelos/textos falhou:',e.message);process.exitCode=1;});
