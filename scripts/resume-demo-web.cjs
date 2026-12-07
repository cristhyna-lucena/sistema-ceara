// Resume the saved synthetic demonstration, preserving its database, accounts and keys.
const {readFileSync,writeFileSync,existsSync,openSync,closeSync}=require('node:fs');
const {spawn,spawnSync}=require('node:child_process');
const path=require('node:path'),net=require('node:net');
const {PrismaClient}=require('@prisma/client');
const {PrismaPg}=require('@prisma/adapter-pg');
const root=path.resolve(__dirname,'..'),output=path.join(root,'output','demo-web'),file=path.join(output,'runtime.json');
async function free(port){await new Promise((resolve,reject)=>{const server=net.createServer();server.once('error',()=>reject(Error('Porta '+port+' ocupada. Nenhum processo foi encerrado.')));server.listen(port,'127.0.0.1',()=>server.close(resolve));});}
async function ready(url){for(let i=0;i<60;i++){try{if((await fetch(url,{signal:AbortSignal.timeout(2000)})).ok)return;}catch{}await new Promise(resolve=>setTimeout(resolve,500));}throw Error('Demonstracao nao iniciou. Consulte os logs locais.');}
async function main(){
 await free(3300);await free(3301);
 if(!existsSync(file))throw Error('Demonstracao salva e build web sao obrigatorios.');
 const runtime=JSON.parse(readFileSync(file,'utf8')),url=new URL(runtime.env.DATABASE_URL);
 const buildDirectory=runtime.webBuildDir||'.next';
 if(buildDirectory!=='.next'&&!/^\.next\/(build|qa)-[a-z0-9-]+$/.test(buildDirectory))throw Error('Build salvo fora da area permitida.');
 if(!existsSync(path.join(root,'apps','web',buildDirectory,'BUILD_ID')))throw Error('Build salvo nao encontrado.');
 if(!/^ciptea_demo_web_[a-f0-9]{12}$/.test(runtime.database)||url.pathname!=='/'+runtime.database||!['127.0.0.1','localhost'].includes(url.hostname))throw Error('Banco fora da demonstracao local.');
 if(!runtime.env.DATA_ENCRYPTION_KEY||!runtime.env.LOOKUP_HMAC_KEY)throw Error('Chaves originais da demonstracao ausentes.');
 const env={...process.env,...runtime.env,NODE_ENV:'test',PORT:'3301',WEB_ORIGIN:'http://localhost:3300',API_INTERNAL_URL:'http://127.0.0.1:3301',NEXT_BUILD_DIR:buildDirectory,S3_ENDPOINT:runtime.env.S3_ENDPOINT||'',CLAMD_HOST:runtime.env.CLAMD_HOST||'',CARD_VERIFICATION_ORIGIN:'',SMTP_HOST:'127.0.0.1',SMTP_PORT:'1025',BOOTSTRAP_EMAIL:'',BOOTSTRAP_PASSWORD:''};
 for(const args of [['node_modules/prisma/build/index.js','migrate','deploy','--config','apps/api/prisma.config.ts'],['apps/api/dist/prisma/seed.js']]){
  const result=spawnSync(process.execPath,args,{cwd:root,env,encoding:'utf8',windowsHide:true});if(result.status!==0)throw Error('Atualizacao da demonstracao falhou. Banco principal preservado.');
 }
 const db=new PrismaClient({adapter:new PrismaPg({connectionString:env.DATABASE_URL})});
 try{
  const role=await db.role.findUniqueOrThrow({where:{code:'DEMO_MANAGER'}});
  if(role.protected)throw Error('Perfil sintetico inesperado.');
  // Explicit fixture permissions only; no municipal grants in the principal DB.
  let grantsChanged=false;
  for(const code of ['users.list','users.invite_family']){
   const permission=await db.permission.findUniqueOrThrow({where:{code}});
   const existing=await db.rolePermission.findUnique({where:{roleId_permissionId_scope:{roleId:role.id,permissionId:permission.id,scope:'MUNICIPAL'}}});
   if(!existing){await db.rolePermission.create({data:{roleId:role.id,permissionId:permission.id,scope:'MUNICIPAL'}});grantsChanged=true;}
  }
  if(grantsChanged){const members=await db.userRole.findMany({where:{roleId:role.id,revokedAt:null},select:{userId:true}});
  const ids=members.map(m=>m.userId);
  await db.$transaction([
   db.user.updateMany({where:{id:{in:ids}},data:{authzVersion:{increment:1}}}),
   db.authSession.updateMany({where:{userId:{in:ids},revokedAt:null},data:{revokedAt:new Date()}}),
  ]);
  }
 }finally{await db.$disconnect();}
 const children=[];
 function start(args,childEnv,label){const fd=openSync(path.join(output,label+'.log'),'a');const child=spawn(process.execPath,args,{cwd:root,env:childEnv,stdio:['ignore',fd,fd],windowsHide:true,detached:true});closeSync(fd);child.unref();children.push(child);return child.pid;}
 try{
  runtime.apiPid=start(['apps/api/dist/src/main.js'],env,'api');await ready('http://127.0.0.1:3301/api/v1/health/ready');
  runtime.webPid=start(['node_modules/next/dist/bin/next','start','apps/web','--hostname','127.0.0.1','--port','3300'],{...env,NODE_ENV:'production'},'web');
  await ready('http://localhost:3300/api/v1/health/ready');
  runtime.resumedAt=new Date().toISOString();writeFileSync(file,JSON.stringify(runtime,null,2));
  console.log('Demonstracao preservada e disponivel em http://localhost:3300. Credenciais mantidas no arquivo privado existente.');
 }catch(error){for(const child of children)child.kill();throw error;}
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
