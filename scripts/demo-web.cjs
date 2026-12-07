// Local synthetic demonstration. Never seeds or migrates the principal database.
const {randomBytes,randomUUID,createHash}=require('node:crypto');
const {spawn,spawnSync}=require('node:child_process');
const {mkdirSync,openSync,closeSync,writeFileSync,existsSync}=require('node:fs');
const path=require('node:path');
const net=require('node:net');
const {Client}=require('pg');
const {PrismaClient}=require('@prisma/client');
const {PrismaPg}=require('@prisma/adapter-pg');
const argon2=require('argon2');
require('dotenv').config({quiet:true});
const root=path.resolve(__dirname,'..'),output=path.join(root,'output','demo-web');
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function free(port){await new Promise((resolve,reject)=>{const server=net.createServer();server.once('error',()=>reject(new Error(`Porta ${port} ocupada; nenhum serviço existente foi encerrado.`)));server.listen(port,'127.0.0.1',()=>server.close(resolve));});}
async function ready(url){for(let i=0;i<60;i++){try{const response=await fetch(url,{signal:AbortSignal.timeout(2000)});if(response.ok)return;}catch{}await delay(500);}throw Error('Serviço local não iniciou. Consulte os logs de demonstração.');}
async function main(){
 await free(3300);await free(3301);
 if(!existsSync(path.join(root,'apps','web','.next','BUILD_ID')))throw Error('Compile o portal antes de iniciar a demonstração.');
 const original=process.env.DATABASE_URL,url=new URL(original);
 if(!['localhost','127.0.0.1'].includes(url.hostname))throw Error('Demonstração limitada ao PostgreSQL local.');
 const database='ciptea_demo_web_'+randomBytes(6).toString('hex');url.pathname='/'+database;
 const env={...process.env,DATABASE_URL:url.toString(),NODE_ENV:'development',PORT:'3301',WEB_ORIGIN:'http://localhost:3300',API_INTERNAL_URL:'http://127.0.0.1:3301',DATA_ENCRYPTION_KEY:randomBytes(32).toString('hex'),LOOKUP_HMAC_KEY:randomBytes(32).toString('hex'),S3_ENDPOINT:'',CLAMD_HOST:'',CARD_VERIFICATION_ORIGIN:'',BOOTSTRAP_EMAIL:'',BOOTSTRAP_PASSWORD:'',SMTP_HOST:'127.0.0.1',SMTP_PORT:'1025',SMTP_FROM:'demo@example.test'};
 const admin=new Client({connectionString:original});await admin.connect();try{await admin.query('CREATE DATABASE "'+database+'"');}finally{await admin.end();}
 for(const args of [['node_modules/prisma/build/index.js','migrate','deploy','--config','apps/api/prisma.config.ts'],['apps/api/dist/prisma/seed.js']]){
  const result=spawnSync(process.execPath,args,{cwd:root,env,encoding:'utf8',windowsHide:true});if(result.status!==0)throw Error('Preparação do banco de demonstração falhou. Banco principal preservado.');
 }
 Object.assign(process.env,env);
 const {encrypt}=require('../apps/api/dist/src/crypto');
 const db=new PrismaClient({adapter:new PrismaPg({connectionString:env.DATABASE_URL})});
 const accounts=[];
 try{
  const business=await db.role.create({data:{code:'DEMO_MANAGER',name:'Gestão — DEMONSTRAÇÃO SINTÉTICA'}});
  const resources=['applications','beneficiaries','links','cards','badges','reports','audit','document_types','notifications','files','settings','legal','card_templates'];
  for(const p of await db.permission.findMany())if(resources.includes(p.resource))await db.rolePermission.create({data:{roleId:business.id,permissionId:p.id,scope:'MUNICIPAL'}});
  for(const [email,name,roleCode] of [['cidadao@demo.test','Cidadão DEMONSTRAÇÃO','CITIZEN'],['gestor@demo.test','Gestor DEMONSTRAÇÃO','DEMO_MANAGER'],['tecnico@demo.test','Técnico DEMONSTRAÇÃO','SUPERADMIN']]){
   const password='Demo!'+randomBytes(12).toString('base64url'),role=await db.role.findUniqueOrThrow({where:{code:roleCode}});
   const user=await db.user.create({data:{email,name,context:roleCode==='CITIZEN'?'CITIZEN':'INTERNAL',emailVerifiedAt:new Date(),passwordHash:await argon2.hash(password),roles:{create:{roleId:role.id}}}});
   accounts.push({email,password,id:user.id});
  }
  const [citizen,manager,technical]=accounts;
  for(const kind of ['TERMS','PRIVACY']){
   const content='DEMONSTRAÇÃO LOCAL — TEXTO SINTÉTICO SEM VALIDADE JURÍDICA. Este ambiente é exclusivo de testes com dados fictícios. Não representa termos ou política homologados pelo Município.';
   const legal=await db.legalVersion.create({data:{kind,version:1,content,sha256:createHash('sha256').update(content).digest('hex'),publishedAt:new Date()}});
   await db.legalAcceptance.create({data:{userId:citizen.id,legalVersionId:legal.id}});
  }
  for(const [index,status] of ['DRAFT','SUBMITTED','IN_REVIEW'].entries()){
   const id=randomUUID(),applicationId=randomUUID(),fullName='Pessoa Fictícia de Teste '+(index+1);
   await db.beneficiary.create({data:{id,createdBy:citizen.id,fullNameEncrypted:encrypt(fullName,`beneficiary:${id}:name`),birthDateEncrypted:encrypt('2000-01-01',`beneficiary:${id}:birth`),links:{create:{userId:citizen.id,kind:'SELF',status:'VERIFIED',verifiedBy:manager.id,verifiedAt:new Date()}}}});
   const form={fullName,birthDate:'2000-01-01',cpf:null,socialName:null,address:null,phone:null};
   await db.application.create({data:{id:applicationId,beneficiaryId:id,requesterId:citizen.id,status,assignedTo:status==='IN_REVIEW'?manager.id:null,protocol:status==='DRAFT'?null:'DEMO-2026-00'+(index+1),submittedAt:status==='DRAFT'?null:new Date(),submissionNumber:status==='DRAFT'?0:1,formSnapshotEncrypted:encrypt(JSON.stringify(form),`application:${applicationId}:form`)}});
   if(status!=='DRAFT')await db.applicationVersion.create({data:{applicationId,version:1,snapshotEncrypted:encrypt(JSON.stringify(form),`application:${applicationId}:version:1`)}});
  }
  await db.setting.create({data:{key:'impersonation.policy',value:{approved:true,reference:'FIXTURE SINTÉTICA EXCLUSIVA DA DEMONSTRAÇÃO LOCAL — SEM VALOR MUNICIPAL',retentionDays:1,operatorIds:[technical.id],targetIds:[citizen.id]}}});
  await db.notification.create({data:{userId:citizen.id,type:'DEMO',title:'Ambiente de demonstração',body:'Esta conta e todos os registros foram criados exclusivamente para testes locais com dados fictícios.'}});
 }finally{await db.$disconnect();}
 mkdirSync(output,{recursive:true});
 const children=[];
 function start(args,childEnv,label,cwd=root){
  const log=openSync(path.join(output,label+'.log'),'a');
  const child=spawn(process.execPath,args,{cwd,env:childEnv,stdio:['ignore',log,log],windowsHide:true,detached:true});closeSync(log);child.unref();children.push(child);return child.pid;
 }
 const savedEnv=Object.fromEntries(['DATABASE_URL','NODE_ENV','PORT','WEB_ORIGIN','API_INTERNAL_URL','DATA_ENCRYPTION_KEY','LOOKUP_HMAC_KEY','S3_ENDPOINT','CLAMD_HOST','CARD_VERIFICATION_ORIGIN','SMTP_HOST','SMTP_PORT','SMTP_FROM'].map(key=>[key,env[key]]));
 const runtime={database,env:savedEnv,accounts,createdAt:new Date().toISOString(),url:'http://localhost:3300'};
 writeFileSync(path.join(output,'runtime.json'),JSON.stringify(runtime,null,2));
 try{
  runtime.apiPid=start(['apps/api/dist/src/main.js'],env,'api');await ready('http://127.0.0.1:3301/api/v1/health/ready');
  runtime.webPid=start(['node_modules/next/dist/bin/next','start','apps/web','--hostname','127.0.0.1','--port','3300'],{...env,NODE_ENV:'production'},'web');
  await ready(runtime.url);await ready(runtime.url+'/api/v1/health/ready');
  writeFileSync(path.join(output,'runtime.json'),JSON.stringify(runtime,null,2));
  console.log(JSON.stringify({url:runtime.url,database,accounts,apiPid:runtime.apiPid,webPid:runtime.webPid}));
 }catch(error){for(const child of children)child.kill();throw error;}
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
