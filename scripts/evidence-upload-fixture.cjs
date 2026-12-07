const assert=require('node:assert/strict'),{randomUUID}=require('node:crypto');
module.exports=async({db,root,owner,outsider,worker,scan,upload,types,reviewer,role,post,password,cookie,csrf})=>{
 const {createEvidenceActions}=require('../packages/api-client');
 const person=await owner.client.request('/beneficiaries',{method:'POST',body:{fullName:'Pessoa FICTICIA do comprovante',birthDate:'2010-02-03',kind:'RESPONSIBLE'},key:randomUUID()});
 const other=await outsider.client.request('/beneficiaries',{method:'POST',body:{fullName:'Outra pessoa FICTICIA',birthDate:'2011-02-03',kind:'SELF'},key:randomUUID()});
 const first=await upload(types[1],Buffer.from('%PDF-1.4\nCOMPROVANTE SINTETICO A\n%%EOF\n'),'comprovante-a.pdf'),actions=createEvidenceActions(owner.client);
 await assert.rejects(()=>outsider.client.request('/beneficiaries/'+other.id+'/links',{method:'POST',body:{kind:'SELF',evidenceFileId:first.id}}),e=>e.status===422);
 await assert.rejects(()=>createEvidenceActions(outsider.client).attach(person.id,'RESPONSIBLE',first.id),e=>e.status===404);
 let current=await actions.attach(person.id,'RESPONSIBLE',first.id);assert.equal(current.links[0].evidenceFileId,first.id);assert.equal(current.links[0].status,'PENDING');
 for(const code of ['links.list','links.view','links.verify','beneficiaries.view_sensitive','users.view']){const permission=await db.permission.findUniqueOrThrow({where:{code}});await db.rolePermission.create({data:{roleId:role.id,permissionId:permission.id,scope:'MUNICIPAL'}});}
 await db.authSession.updateMany({where:{userId:reviewer.id},data:{mfaVerifiedAt:new Date(),stepUpAt:new Date()}});
 const path='/admin/links/'+person.linkId+'/verify',reason='Conferencia SINTETICA do comprovante enviado';
 assert.equal((await post(path,{reason,evidenceFileId:first.id,kind:'RESPONSIBLE'})).status,422,'quarantine prevents verification');
 await scan([first.id]);assert.equal((await owner.client.request('/files/'+first.id)).scanStatus,'CLEAN');assert.equal((await owner.client.request('/beneficiaries/'+person.id)).links[0].status,'PENDING','antivirus never approves link');
 const second=await upload(types[1],Buffer.from('%PDF-1.4\nCOMPROVANTE SINTETICO B\n%%EOF\n'),'comprovante-b.pdf');current=await actions.attach(person.id,'RESPONSIBLE',second.id);await scan([second.id]);
 assert.equal((await owner.client.request('/files/'+second.id)).scanStatus,'CLEAN');assert.equal((await post(path,{reason,evidenceFileId:first.id,kind:'RESPONSIBLE'})).status,409,'stale proof cannot be approved');
 assert.equal((await post(path,{reason,evidenceFileId:second.id,kind:'SELF'})).status,409,'stale kind cannot be approved');
 assert.equal((await post(path,{reason,evidenceFileId:second.id,kind:'RESPONSIBLE'})).status,201);
 await assert.rejects(()=>actions.attach(person.id,'RESPONSIBLE',first.id),e=>e.status===409);assert.equal((await owner.client.request('/beneficiaries/'+person.id)).links[0].evidenceFileId,second.id);
 if(process.env.LINK_EVIDENCE_BROWSER==='1')await require('./evidence-upload-browser-fixture.cjs')({db,root,owner,password,worker,scan,types,reviewer,role,cookie,csrf});
 console.log('Comprovante: upload real cifrado, ClamAV, quarentena, substituicao pendente, isolamento, prova/tipo desatualizados e decisao autorizada aprovados.');
};
