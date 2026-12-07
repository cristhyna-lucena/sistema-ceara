const assert=require('node:assert/strict'),{randomUUID,randomBytes}=require('node:crypto'),argon2=require('argon2');
module.exports=async({db,root})=>{
 const {encrypt}=require('../apps/api/dist/src/crypto');
 const password=randomBytes(24).toString('hex'),role=await db.role.create({data:{code:'LINK_REVIEW_TEST',name:'Conferencia sintetica'}});
 for(const code of ['links.list','links.view','links.verify','links.reject','links.revoke','beneficiaries.view_sensitive','users.view']){const [resource,action]=code.split('.');const p=await db.permission.findUniqueOrThrow({where:{code}});await db.rolePermission.create({data:{roleId:role.id,permissionId:p.id,scope:'MUNICIPAL'}});}
 const reviewer=await db.user.create({data:{email:randomUUID()+'@example.test',name:'Revisor sintetico',context:'INTERNAL',emailVerifiedAt:new Date(),passwordHash:await argon2.hash(password),roles:{create:{roleId:role.id}}}}),citizenRole=await db.role.findUniqueOrThrow({where:{code:'CITIZEN'}}),citizen=await db.user.create({data:{email:randomUUID()+'@example.test',name:'Solicitante sintetico',context:'CITIZEN',emailVerifiedAt:new Date(),passwordHash:await argon2.hash(password),roles:{create:{roleId:citizenRole.id}}}});
 const login=await fetch(root+'/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:reviewer.email,password})}),cookie=login.headers.get('set-cookie').split(';')[0],csrf=(await login.json()).csrfToken;
 const call=(path,body,method=body?'POST':'GET')=>fetch(root+path,{method,headers:{cookie,origin:process.env.WEB_ORIGIN,'x-csrf-token':csrf,'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
 const id=randomUUID();await db.beneficiary.create({data:{id,createdBy:citizen.id,fullNameEncrypted:encrypt('Beneficiario sintetico da fila',`beneficiary:${id}:name`),birthDateEncrypted:encrypt('2010-01-01',`beneficiary:${id}:birth`)}});
 const link=await db.beneficiaryLink.create({data:{beneficiaryId:id,userId:citizen.id,kind:'RESPONSIBLE'}}),url='/admin/links/'+link.id,purpose='Conferencia sintetica de identidade e vinculo';
 let response=await call('/admin/links?limit=100');assert.equal(response.status,200);let list=await response.json();assert.ok(list.some(r=>r.id===link.id));assert.ok(!JSON.stringify(list).includes('Beneficiario sintetico da fila'));assert.ok(!JSON.stringify(list).includes(citizen.email));
 assert.equal((await call(url+'?purpose='+encodeURIComponent(purpose))).status,403,'step-up required for sensitive detail');
 await db.authSession.updateMany({where:{userId:reviewer.id},data:{mfaVerifiedAt:new Date(),stepUpAt:new Date()}});
 assert.equal((await call(url)).status,400,'purpose required');response=await call(url+'?purpose='+encodeURIComponent(purpose));assert.equal(response.status,200);assert.equal((await response.json()).beneficiary.fullName,'Beneficiario sintetico da fila');
 const reason='Justificativa sintetica e privada de conferencia';
 assert.equal((await call(url+'/verify',{reason})).status,422,'proof required');assert.equal((await call(url+'/reject',{reason:'          '})).status,422);
 const fileId=randomUUID();await db.file.create({data:{id:fileId,uploadedBy:citizen.id,storageKey:'synthetic-not-a-real-file/'+fileId,originalNameEncrypted:encrypt('comprovante-sintetico.pdf',`file:${fileId}:name`),mime:'application/pdf',sizeBytes:100n,sha256:'0'.repeat(64),scanStatus:'QUARANTINED'}});await db.beneficiaryLink.update({where:{id:link.id},data:{evidenceFileId:fileId}});
 assert.equal((await call(url+'/verify',{reason})).status,422,'quarantine required');await db.file.update({where:{id:fileId},data:{scanStatus:'CLEAN'}});
 assert.equal((await call(url+'/verify',{reason,evidenceFileId:randomUUID(),kind:'RESPONSIBLE'})).status,409,'stale proof cannot be approved');
 const concurrent=await Promise.all([call(url+'/verify',{reason,evidenceFileId:fileId,kind:'RESPONSIBLE'}),call(url+'/verify',{reason,evidenceFileId:fileId,kind:'RESPONSIBLE'})]);assert.deepEqual(concurrent.map(r=>r.status).sort(),[201,409]);
 assert.equal(await db.notification.count({where:{userId:citizen.id,type:'LINK_VERIFIED'}}),1);
 response=await call(url+'?purpose='+encodeURIComponent(purpose));assert.equal((await response.json()).decisionReason,reason);
 assert.equal((await call(url+'/revoke',{reason})).status,201);assert.equal((await call('/admin/links/'+randomUUID()+'/revoke',{reason})).status,404);
 const permission=await db.permission.findUniqueOrThrow({where:{code:'links.list'}});await db.rolePermission.updateMany({where:{roleId:role.id,permissionId:permission.id},data:{scope:'ASSIGNED'}});assert.equal((await call('/admin/links')).status,403,'municipal scope required');
 const mobile=await fetch(root+'/auth/mobile/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:citizen.email,password})}),credentials=await mobile.json();assert.equal((await fetch(root+'/admin/links',{headers:{authorization:'Bearer '+credentials.accessToken}})).status,403);
 assert.ok(!JSON.stringify(await db.auditEvent.findMany()).includes(reason));
 if(process.env.LINK_REVIEW_BROWSER==='1'){
  await db.rolePermission.updateMany({where:{roleId:role.id,permissionId:permission.id},data:{scope:'MUNICIPAL'}});
  await db.beneficiaryLink.update({where:{id:link.id},data:{status:'PENDING',verifiedAt:null,revokedAt:null,decisionReasonEncrypted:null}});
  await require('./link-review-browser-fixture.cjs')({db,root,cookie,csrf,reviewerId:reviewer.id,linkId:link.id});
 }
 console.log('Fila de vinculos: minimizacao, finalidade, MFA, prova/quarentena, concorrencia, justificativa, notificacao e escopos aprovados.');
};
