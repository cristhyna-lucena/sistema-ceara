const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const argon2=require('argon2');
module.exports=async function({db,root,actor,ownRoleId}){
 const request=(path,method='POST',body)=>fetch(root+path,{method,headers:{cookie:actor.cookie,'x-csrf-token':actor.csrf,origin:process.env.WEB_ORIGIN,'content-type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
 const code='ROLE_'+randomUUID().replaceAll('-','').toUpperCase();
 let response=await request('/admin/roles','POST',{code,name:'Perfil sintetico'});assert.equal(response.status,201);const source=await response.json();
 response=await request('/admin/roles/'+source.id+'/permissions','PUT',{grants:[{code:'roles.list',scope:'OWN'}]});assert.equal(response.status,200);
 response=await request('/admin/roles/'+source.id,'PATCH',{name:'Nome alterado sintetico'});assert.equal(response.status,200);assert.equal((await response.json()).name,'Nome alterado sintetico');
 response=await request('/admin/roles/'+source.id+'/clone','POST',{name:'Copia sintetica',code:code+'_C'});assert.equal(response.status,201);const copy=await response.json();assert.notEqual(copy.id,source.id);
 assert.equal(await db.userRole.count({where:{roleId:copy.id}}),0);
 const copied=await db.rolePermission.findMany({where:{roleId:copy.id},include:{permission:true}});assert.deepEqual(copied.map(p=>[p.permission.code,p.scope]),[['roles.list','OWN']]);
 assert.equal((await request('/admin/roles/'+source.id,'PATCH',{name:'  '})).status,422);
 assert.equal((await request('/admin/roles/'+source.id+'/clone','POST',{name:'Nao permitido',code:code+'_X',protected:true})).status,400);
 const protectedRole=await db.role.create({data:{code:'PROTECTED_'+randomUUID(),name:'Protegido sintetico',protected:true}});
 for(const id of [protectedRole.id,ownRoleId]){
  assert.equal((await request('/admin/roles/'+id,'PATCH',{name:'Tentativa proibida'})).status,403);
  assert.equal((await request('/admin/roles/'+id+'/deactivate')).status,403);
 }
 assert.equal((await request('/admin/roles/'+protectedRole.id+'/clone','POST',{name:'Tentativa proibida',code:code+'_P'})).status,403);
 const denied=await db.permission.create({data:{code:'applications.approve',resource:'applications',action:'approve',description:'Fixture nao delegavel'}});
 const stronger=await db.role.create({data:{code:'STRONGER_'+randomUUID(),name:'Fora da autoridade',permissions:{create:{permissionId:denied.id,scope:'MUNICIPAL'}}}});
 assert.equal((await request('/admin/roles/'+stronger.id,'PATCH',{name:'Nao permitido'})).status,403);
 assert.equal((await request('/admin/roles/'+stronger.id+'/deactivate')).status,403);
 assert.equal((await request('/admin/roles/'+stronger.id+'/clone','POST',{name:'Nao permitido',code:code+'_S'})).status,403);
 const password='Synthetic-'+randomUUID(),member=await db.user.create({data:{email:randomUUID()+'@example.test',name:'Membro sintetico',context:'INTERNAL',passwordHash:await argon2.hash(password),roles:{create:{roleId:source.id}}}});
 response=await fetch(root+'/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:member.email,password})});assert.equal(response.status,200);const cookie=response.headers.get('set-cookie').split(';')[0];
 assert.equal((await fetch(root+'/me',{headers:{cookie}})).status,200);
 assert.equal((await request('/admin/roles/'+source.id+'/deactivate')).status,201);
 assert.equal((await fetch(root+'/me',{headers:{cookie}})).status,401);
 assert.equal((await db.role.findUniqueOrThrow({where:{id:source.id}})).active,false);
 assert.equal((await request('/admin/roles/'+source.id+'/clone','POST',{name:'Inativo nao pode',code:code+'_I'})).status,403);
 assert.equal((await db.role.findUniqueOrThrow({where:{id:copy.id}})).active,true);
 console.log('Perfis: edicao, copia sem membros, limites de delegacao, protecao contra autoalteracao e revogacao por desativacao aprovados.');
};
