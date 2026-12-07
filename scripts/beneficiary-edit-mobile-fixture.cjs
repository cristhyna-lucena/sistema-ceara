const assert=require('node:assert/strict');
module.exports=async({db,native,detail,request,otherHeaders})=>{
 const {editForm,beneficiaryEditInput}=require('../apps/mobile/src/features/beneficiaries/form');
 const path='/beneficiaries/'+detail.id;
 const input=beneficiaryEditInput({...editForm(detail),fullName:'Nome corrigido de teste',phone:'85988887777',city:'Ibiapina',socialName:'Nome social sintetico'},detail);
 assert.deepEqual(input.errors,{});await native.request(path,{method:'PATCH',body:input.body});
 let current=await native.request(path);assert.equal(current.fullName,input.body.fullName);assert.equal(current.phone,'85988887777');assert.equal(current.version,detail.version+1);assert.equal(current.links[0].status,'PENDING');
 await assert.rejects(()=>native.request(path,{method:'PATCH',body:input.body}),e=>e.status===409);
 assert.equal((await request(path,{version:current.version,phone:'Outra conta'},otherHeaders,'PATCH')).status,404);
 const clear=beneficiaryEditInput({...editForm(current),phone:'',socialName:'',city:'',state:'',postalCode:''},current);await native.request(path,{method:'PATCH',body:clear.body});
 current=await native.request(path);assert.equal(current.phone,'');assert.equal(current.socialName,'');assert.deepEqual(current.address,{});
 await db.beneficiaryLink.update({where:{id:current.links[0].id},data:{status:'VERIFIED',verifiedAt:new Date()}});
 await assert.rejects(()=>native.request(path,{method:'PATCH',body:{version:current.version,fullName:'Outra identidade'}}),e=>e.status===422);
 await native.request(path,{method:'PATCH',body:{version:current.version,phone:'85999999999'}});current=await native.request(path);assert.equal(current.phone,'85999999999');
 const role=await db.role.findUniqueOrThrow({where:{code:'CITIZEN'}}),permission=await db.permission.findUniqueOrThrow({where:{code:'beneficiaries.edit'}});
 await db.rolePermission.deleteMany({where:{roleId:role.id,permissionId:permission.id}});await assert.rejects(()=>native.request(path,{method:'PATCH',body:{version:current.version,phone:'85988888888'}}),e=>e.status===403);
 await db.rolePermission.create({data:{roleId:role.id,permissionId:permission.id,scope:'OWN'}});
 console.log('Edicao mobile: dados pendentes, limpeza opcional, versao/conflito, isolamento, identidade verificada e permissao aprovados.');
};
