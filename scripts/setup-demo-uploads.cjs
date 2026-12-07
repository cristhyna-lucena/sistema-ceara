// Storage and document types only in the saved synthetic demonstration. Never touches principal .env/DB.
const fs=require('node:fs');const {spawnSync}=require('node:child_process');
const {PrismaClient}=require('@prisma/client');const {PrismaPg}=require('@prisma/adapter-pg');
const file='output/demo-web/runtime.json';
function garage(args){const r=spawnSync('docker',['exec','ciptea-ibiapina-garage-1','/garage',...args],{encoding:'utf8',windowsHide:true});if(r.status!==0)throw Error('Operacao no Garage de demonstracao falhou. Credenciais nao foram exibidas.');return r.stdout;}
async function main(){
 const runtime=JSON.parse(fs.readFileSync(file,'utf8')),url=new URL(runtime.env.DATABASE_URL);
 if(!/^ciptea_demo_web_[a-f0-9]{12}$/.test(runtime.database)||url.pathname!=='/'+runtime.database||!['localhost','127.0.0.1'].includes(url.hostname))throw Error('Demonstracao local salva obrigatoria.');
 const bucket='ciptea-demo-files-'+runtime.database.slice(-12);
 if(runtime.env.S3_BUCKET!==bucket||!runtime.env.S3_ACCESS_KEY||!runtime.env.S3_SECRET_KEY){
  const output=garage(['key','create','demo-mobile-'+runtime.database.slice(-12)]);
  const access=/Key ID:\s*(\S+)/i.exec(output)?.[1],secret=/Secret key:\s*(\S+)/i.exec(output)?.[1];
  if(!access||!secret){fs.writeFileSync('output/demo-web/storage-bootstrap.private',output,{mode:0o600});throw Error('Confira formato do retorno privado do Garage; nenhuma chave foi exibida.');}
  Object.assign(runtime.env,{S3_BUCKET:bucket,S3_ACCESS_KEY:access,S3_SECRET_KEY:secret});fs.writeFileSync(file,JSON.stringify(runtime,null,2),{mode:0o600});
 }
 const buckets=garage(['bucket','list']);if(!buckets.includes(bucket))garage(['bucket','create',bucket]);
 garage(['bucket','allow','--read','--write','--owner','--key',runtime.env.S3_ACCESS_KEY,bucket]);
 Object.assign(runtime.env,{S3_PROVIDER:'garage',S3_ENDPOINT:'http://127.0.0.1:3900',S3_REGION:'garage',CLAMD_HOST:'127.0.0.1',CLAMD_PORT:'33310',CARD_VERIFICATION_ORIGIN:''});
 fs.writeFileSync(file,JSON.stringify(runtime,null,2),{mode:0o600});
 const db=new PrismaClient({adapter:new PrismaPg({connectionString:runtime.env.DATABASE_URL})});
 try{
  for(const type of [{code:'DEMO_PHOTO',label:'Foto — DEMONSTRAÇÃO SINTÉTICA',allowedMimes:['image/jpeg','image/png']},{code:'DEMO_DOCUMENT',label:'Documento — DEMONSTRAÇÃO SINTÉTICA',allowedMimes:['application/pdf','image/jpeg','image/png']}]){
   await db.documentType.upsert({where:{code:type.code},create:{...type,required:false,maxBytes:5*1024*1024,active:true},update:{}});
  }
 }finally{await db.$disconnect();}
 console.log('Storage privado e tipos SINTETICOS configurados somente na demonstracao. Reinicie sua API usando as variaveis salvas. Regras municipais e vinculos nao foram aprovados.');
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
