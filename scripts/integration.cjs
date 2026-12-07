const {config}=require('dotenv');
const {Client}=require('pg');
const {spawnSync}=require('node:child_process');
config({quiet:true});
async function main(){
 const original=process.env.DATABASE_URL;if(!original)throw Error('Configure .env.');
 const url=new URL(original);if(!['localhost','127.0.0.1'].includes(url.hostname))throw Error('Integração limitada ao banco local.');
 const admin=new Client({connectionString:original});await admin.connect();
 const exists=await admin.query("SELECT 1 FROM pg_database WHERE datname='ciptea_test'");
 if(!exists.rowCount)await admin.query('CREATE DATABASE ciptea_test');await admin.end();
 url.pathname='/ciptea_test';
 const env={...process.env,DATABASE_URL:url.toString(),RUN_INTEGRATION:'1',NODE_ENV:'test',WEB_ORIGIN:'http://localhost:3000',S3_BUCKET:'ciptea-test-private'};
 const run=(args)=>{const p=spawnSync(process.execPath,args,{env,stdio:'inherit'});if(p.status!==0)throw Error('Verificação falhou.');};
 run(['node_modules/prisma/build/index.js','migrate','deploy','--config','apps/api/prisma.config.ts']);
 run(['apps/api/dist/prisma/seed.js']);
 run(['--test','apps/api/dist/test/integration.test.js']);
}
main().catch(()=>{console.error('Integração falhou. Confira os resultados acima e o PostgreSQL local.');process.exitCode=1;});
