// Real HTTP, Garage and ClamAV. Isolated random DB/bucket; no real data or issuance.
const assert=require('node:assert/strict'),{randomBytes,randomUUID,createHash}=require('node:crypto'),{spawnSync}=require('node:child_process');
const {Client}=require('pg'),argon2=require('argon2'),sharp=require('sharp');
const {S3Client,ListObjectsV2Command,DeleteObjectsCommand,DeleteBucketCommand}=require('@aws-sdk/client-s3');
require('dotenv').config({quiet:true});
const original=process.env.DATABASE_URL,url=new URL(original);assert.ok(['localhost','127.0.0.1'].includes(url.hostname));
const name='ciptea_test_mobileapp_'+randomBytes(6).toString('hex'),bucket=name.replaceAll('_','-');url.pathname='/'+name;
Object.assign(process.env,{DATABASE_URL:url.toString(),NODE_ENV:'test',WEB_ORIGIN:'http://localhost:3300',S3_BUCKET:bucket,CLAMD_HOST:'',CARD_VERIFICATION_ORIGIN:'',BOOTSTRAP_EMAIL:'',BOOTSTRAP_PASSWORD:''});
const {createApp}=require('../apps/api/dist/src/main'),{Database}=require('../apps/api/dist/src/database'),{FileScanWorker}=require('../apps/api/dist/src/files'),{hotp}=require('../apps/api/dist/src/totp');
const {createSessionClient}=require('../apps/mobile/src/session/client'),{createApplicationActions}=require('../apps/mobile/src/features/applications/model');
async function main(){
 const admin=new Client({connectionString:original});await admin.connect();let app,created=false;
 const s3=new S3Client({endpoint:process.env.S3_ENDPOINT,region:process.env.S3_REGION,forcePathStyle:true,credentials:{accessKeyId:process.env.S3_ACCESS_KEY,secretAccessKey:process.env.S3_SECRET_KEY},requestChecksumCalculation:'WHEN_REQUIRED',responseChecksumValidation:'WHEN_REQUIRED'});
 try{
  await admin.query('CREATE DATABASE "'+name+'"');created=true;
  for(const args of [['node_modules/prisma/build/index.js','migrate','deploy','--config','apps/api/prisma.config.ts'],['apps/api/dist/prisma/seed.js']]){const r=spawnSync(process.execPath,args,{env:process.env,encoding:'utf8',windowsHide:true});assert.equal(r.status,0,r.stderr||r.stdout);}
  app=await createApp();await app.listen(0,'127.0.0.1');const db=app.get(Database),worker=app.get(FileScanWorker),root=await app.getUrl()+'/api/v1';
  const password=randomBytes(24).toString('hex'),citizen=await db.role.findUniqueOrThrow({where:{code:'CITIZEN'}});
  async function family(){const row=await db.user.create({data:{name:'Familia FICTICIA de integracao',email:randomUUID()+'@example.test',context:'CITIZEN',emailVerifiedAt:new Date(),passwordHash:await argon2.hash(password),roles:{create:{roleId:citizen.id}}}});let saved=null;const client=createSessionClient({baseUrl:root,store:{get:async()=>saved,set:async v=>{saved=v;},remove:async()=>{saved=null;}}});await client.login(row.email,password);return {row,client};}
  const owner=await family(),outsider=await family(),actions=createApplicationActions(owner.client);
  const person=await owner.client.request('/beneficiaries',{method:'POST',body:{fullName:'Beneficiario FICTICIO de documentos',birthDate:'2014-03-15',kind:'RESPONSIBLE'},key:randomUUID()});
  const key=randomUUID(),drafts=await Promise.all([actions.create(person.id,key),actions.create(person.id,key)]);assert.equal(drafts[0].id,drafts[1].id);const id=drafts[0].id;
  const types=[];for(const [code,mime]of [['PHOTO','image/png'],['REPORT','application/pdf']])types.push(await db.documentType.create({data:{code,label:'Tipo SINTETICO '+code,required:true,allowedMimes:[mime],maxBytes:1000000n}}));
  const versions=[];for(const kind of ['TERMS','PRIVACY'])versions.push(await db.legalVersion.create({data:{kind,version:1,content:'TERMO SINTETICO EXCLUSIVO DE ENSAIO SEM VALIDADE MUNICIPAL',sha256:createHash('sha256').update(kind).digest('hex'),publishedAt:new Date()}}));
  await owner.client.request('/legal/acceptances',{method:'POST',body:{legalVersionIds:versions.map(v=>v.id)}});
  const uploaded=[];async function upload(type,bytes,filename){const form=new FormData();form.append('documentTypeId',type.id);form.append('file',new Blob([bytes],{type:type.allowedMimes[0]}),filename);const result=await owner.client.request('/files',{method:'POST',multipart:true,body:form});assert.equal(result.scanStatus,'QUARANTINED');uploaded.push(result.id);return result;}
  async function scan(ids){const deadline=Date.now()+90000;while(Date.now()<deadline){await worker.tick();const rows=await db.file.findMany({where:{id:{in:ids}},select:{scanStatus:true}});if(rows.length===ids.length&&rows.every(file=>file.scanStatus==='CLEAN'))return;if(rows.some(file=>['INFECTED','ERROR'].includes(file.scanStatus)))throw Error('Documento sintetico bloqueado ou falha de antivirus no ensaio.');await new Promise(resolve=>setTimeout(resolve,500));}throw Error('Antivirus nao concluiu o ensaio no prazo.');}
  const png=await sharp({create:{width:80,height:100,channels:3,background:'#17684f'}}).png().toBuffer();
  const photo=await upload(types[0],png,'foto.png'),pdf=await upload(types[1],Buffer.from('%PDF-1.4\nDocumento FICTICIO de integracao\n%%EOF\n'),'documento.pdf');
  await actions.attach(id,types[0].id,photo.id);await actions.attach(id,types[1].id,pdf.id);
  let detail=await owner.client.request('/applications/'+id);assert.equal(detail.documents.length,2);
  await assert.rejects(()=>actions.send(detail,randomUUID()),e=>e.status===422,'Policy absent blocks sending');
  const template=await db.cardTemplate.create({data:{version:1,active:true,layout:{fixture:'SINTETICO NAO EMITIR'}}});
  await db.setting.create({data:{key:'issuance.policy',value:{approved:true,reference:'REGRA SINTETICA EXCLUSIVA DE TESTE DESCARTAVEL',photoDocumentTypeId:types[0].id,templateId:template.id,cpfRequired:false,separationOfDuties:true,validityDays:365,requiredFields:['fullName','birthDate']}}});
  await assert.rejects(()=>actions.send(detail,randomUUID()),e=>e.status===422,'Pending link blocks sending');
  await db.beneficiaryLink.update({where:{id:person.linkId},data:{status:'VERIFIED',verifiedAt:new Date(),evidenceFileId:pdf.id}}); // Synthetic fixture, not a production verification procedure.
  await assert.rejects(()=>actions.send(detail,randomUUID()),e=>e.status===422,'Quarantine blocks sending');
  process.env.CLAMD_HOST='127.0.0.1';process.env.CLAMD_PORT='33310';await scan(uploaded);
  for(const fileId of uploaded)assert.equal((await owner.client.request('/files/'+fileId)).scanStatus,'CLEAN');
  detail=await owner.client.request('/applications/'+id);const sendKey=randomUUID();const sent=await Promise.all([actions.send(detail,sendKey),actions.send(detail,sendKey)]);assert.equal(sent[0].protocol,sent[1].protocol);assert.equal(sent[0].status,'SUBMITTED');assert.equal(await db.applicationVersion.count({where:{applicationId:id}}),1);
  await assert.rejects(()=>outsider.client.request('/applications/'+id),e=>e.status===404);await assert.rejects(()=>outsider.client.request('/files/'+pdf.id),e=>e.status===404);
  const role=await db.role.create({data:{code:'MOBILE_REVIEW_FIXTURE',name:'Analise SINTETICA'}});for(const code of ['applications.assign','applications.request_complement']){const p=await db.permission.findUniqueOrThrow({where:{code}});await db.rolePermission.create({data:{roleId:role.id,permissionId:p.id,scope:'MUNICIPAL'}});}
  const reviewer=await db.user.create({data:{name:'Revisor FICTICIO',email:randomUUID()+'@example.test',context:'INTERNAL',emailVerifiedAt:new Date(),passwordHash:await argon2.hash(password),roles:{create:{roleId:role.id}}}});
  const login=await fetch(root+'/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:reviewer.email,password})});assert.equal(login.status,200);const cookie=login.headers.get('set-cookie').split(';')[0],csrf=(await login.json()).csrfToken;
  const post=(path,body)=>fetch(root+path,{method:'POST',headers:{cookie,origin:process.env.WEB_ORIGIN,'x-csrf-token':csrf,'content-type':'application/json','idempotency-key':randomUUID()},body:JSON.stringify(body)});
  const enrolled=await post('/auth/mfa/enroll',{password});assert.equal(enrolled.status,201);const secret=new URL((await enrolled.json()).provisionUri).searchParams.get('secret');assert.equal((await post('/auth/step-up',{password,code:hotp(secret,Math.floor(Date.now()/30000))})).status,201);
  const assign=await post('/admin/applications/'+id+'/assign',{version:sent[0].version});assert.equal(assign.status,201);const assigned=await assign.json();
  const complement=await post('/admin/applications/'+id+'/request-complement',{version:assigned.version,instructions:'Envie novamente o documento de teste.',items:['REPORT']});assert.equal(complement.status,201);
  detail=await owner.client.request('/applications/'+id);assert.equal(detail.status,'NEEDS_COMPLEMENT');assert.equal(detail.complements.length,1);
  const replacement=await upload(types[1],Buffer.from('%PDF-1.4\nDocumento FICTICIO corrigido\n%%EOF\n'),'corrigido.pdf');await scan([replacement.id]);await actions.attach(id,types[1].id,replacement.id);
  detail=await owner.client.request('/applications/'+id);const replied=await actions.send(detail,randomUUID(),'Documento de teste corrigido e anexado.');assert.equal(replied.status,'SUBMITTED');assert.equal(replied.protocol,sent[0].protocol);assert.equal(await db.applicationVersion.count({where:{applicationId:id}}),2);
  const events=await owner.client.request('/applications/'+id+'/history');assert.ok(events.some(e=>e.toStatus==='NEEDS_COMPLEMENT'));assert.equal(await db.card.count(),0,'No card issuance in this test');
  await require('./evidence-upload-fixture.cjs')({db,root,owner,outsider,worker,scan,upload,types,reviewer,role,post,password,cookie,csrf});
  console.log('Solicitacoes mobile: rascunho idempotente, upload multipart real, Garage cifrado, ClamAV real, quarentena, vinculo, regras, termos, envio concorrente, isolamento, complemento com MFA e historico aprovados.');
 }finally{
  if(app)await app.close();
  try{const objects=await s3.send(new ListObjectsV2Command({Bucket:bucket}));if(objects.Contents?.length)await s3.send(new DeleteObjectsCommand({Bucket:bucket,Delete:{Objects:objects.Contents.map(o=>({Key:o.Key}))}}));await s3.send(new DeleteBucketCommand({Bucket:bucket}));}catch(e){if(e?.$metadata?.httpStatusCode!==404)console.error('Confira limpeza do bucket sintetico de teste.');}
  if(created)await admin.query('DROP DATABASE "'+name+'" WITH (FORCE)');await admin.end();s3.destroy();
 }
}
main().catch(error=>{console.error('Integracao mobile solicitacoes falhou:',error.message);console.error((error.stack||'').split('\n').filter(line=>line.trimStart().startsWith('at ')).join('\n'));process.exitCode=1;});
