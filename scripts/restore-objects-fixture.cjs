// Synthetic DB metadata + encrypted object + original-key recovery. No real keys exported.
const assert=require('node:assert/strict'),{randomUUID,randomBytes,createHash}=require('node:crypto');
const {PrismaClient}=require('@prisma/client'),{PrismaPg}=require('@prisma/adapter-pg');
const {S3Client,GetObjectCommand,PutObjectCommand,ListObjectsV2Command,DeleteObjectsCommand,DeleteBucketCommand}=require('@aws-sdk/client-s3');
module.exports=async(connection,suffix)=>{
 const {PrivateStorage}=require('../apps/api/dist/src/storage'),{encrypt,decrypt}=require('../apps/api/dist/src/crypto');
 const key=randomBytes(32).toString('hex'),previous=process.env.DATA_ENCRYPTION_KEY,bucket=process.env.S3_BUCKET;
 const names=['ciptea-restore-source-'+suffix,'ciptea-restore-target-'+suffix];names.forEach(n=>assert.match(n,/^ciptea-restore-(source|target)-[a-f0-9]{12}$/));
 process.env.DATA_ENCRYPTION_KEY=key;process.env.S3_BUCKET=names[0];const source=new PrivateStorage();process.env.S3_BUCKET=names[1];const target=new PrivateStorage();process.env.S3_BUCKET=bucket;
 const s3=new S3Client({endpoint:process.env.S3_ENDPOINT,region:process.env.S3_REGION,forcePathStyle:true,credentials:{accessKeyId:process.env.S3_ACCESS_KEY,secretAccessKey:process.env.S3_SECRET_KEY},requestChecksumCalculation:'WHEN_REQUIRED',responseChecksumValidation:'WHEN_REQUIRED'});
 const db=new PrismaClient({adapter:new PrismaPg({connectionString:connection})}),id=randomUUID(),object='quarantine/restore-'+id,bytes=Buffer.from('Arquivo sintetico exclusivo para ensaio de recuperacao '+randomUUID()),digest=data=>createHash('sha256').update(data).digest('hex');
 async function dispose(){for(const name of names){try{const r=await s3.send(new ListObjectsV2Command({Bucket:name}));if(r.Contents?.length)await s3.send(new DeleteObjectsCommand({Bucket:name,Delete:{Objects:r.Contents.map(o=>({Key:o.Key}))}}));await s3.send(new DeleteBucketCommand({Bucket:name}));}catch(e){if(e?.$metadata?.httpStatusCode!==404)throw e;}}source.onModuleDestroy();target.onModuleDestroy();s3.destroy();if(previous===undefined)delete process.env.DATA_ENCRYPTION_KEY;else process.env.DATA_ENCRYPTION_KEY=previous;}
 try{
  await source.onModuleInit();await target.onModuleInit();const user=await db.user.create({data:{email:randomUUID()+'@example.test',name:'Recuperacao sintetica',context:'CITIZEN',passwordHash:'NO_LOGIN_SYNTHETIC_FIXTURE'}});
  await source.put(object,bytes,'file:'+id);await db.file.create({data:{id,uploadedBy:user.id,storageKey:object,originalNameEncrypted:encrypt('amostra-recuperacao.txt','file:'+id+':name'),mime:'application/octet-stream',sizeBytes:BigInt(bytes.length),sha256:digest(bytes),scanStatus:'QUARANTINED'}});
  const raw=Buffer.from(await (await s3.send(new GetObjectCommand({Bucket:names[0],Key:object}))).Body.transformToByteArray());assert.ok(!raw.includes(bytes));
  return {dispose,async verify(restored){
   const row=(await restored.query('SELECT storage_key,original_name_encrypted,sha256,size_bytes,scan_status FROM files WHERE id=$1',[id])).rows[0];assert.ok(row);assert.equal(row.storage_key,object);assert.equal(row.scan_status,'QUARANTINED');
   await s3.send(new PutObjectCommand({Bucket:names[1],Key:row.storage_key,Body:raw,ContentType:'application/octet-stream'}));
   const recovered=await target.get(row.storage_key,'file:'+id);assert.equal(digest(recovered),row.sha256);assert.equal(recovered.length,Number(row.size_bytes));assert.equal(decrypt(row.original_name_encrypted,'file:'+id+':name'),'amostra-recuperacao.txt');
   process.env.DATA_ENCRYPTION_KEY=randomBytes(32).toString('hex');try{await assert.rejects(()=>target.get(row.storage_key,'file:'+id));}finally{process.env.DATA_ENCRYPTION_KEY=key;}
   const anonymous=await fetch(process.env.S3_ENDPOINT.replace(/\/$/,'')+'/'+names[1]+'/'+row.storage_key,{signal:AbortSignal.timeout(5000)});await anonymous.arrayBuffer();assert.ok([401,403].includes(anonymous.status));
   console.log('Restauracao conjunta: metadados, objeto cifrado copiado, integridade, chave original e privacidade aprovados.');
  }};
 }catch(e){await dispose();throw e;}finally{await db.$disconnect();}
};
