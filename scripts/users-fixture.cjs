const assert=require('node:assert/strict'),{randomUUID,randomBytes}=require('node:crypto'),argon2=require('argon2');
module.exports=async({db,root})=>{
 const role=await db.role.create({data:{code:'USERS_TEST',name:'Operador de contas sinteticas'}}),codes=['users.list','users.view','users.edit','users.assign_roles','roles.list','roles.view','roles.assign_permissions','permissions.list','cards.list'];
 for(const code of codes){const p=await db.permission.findUniqueOrThrow({where:{code}});await db.rolePermission.create({data:{roleId:role.id,permissionId:p.id,scope:'MUNICIPAL'}});}
 const simple=await db.role.create({data:{code:'USER_SIMPLE',name:'Perfil simples de ensaio'}}),high=await db.role.create({data:{code:'USER_HIGH',name:'Perfil fora da autoridade'}});
 const permission=await db.permission.findUniqueOrThrow({where:{code:'settings.edit'}});await db.rolePermission.create({data:{roleId:high.id,permissionId:permission.id,scope:'MUNICIPAL'}});
 const password=randomBytes(24).toString('hex'),passwordHash=await argon2.hash(password);
 async function user(name,roleId){return db.user.create({data:{name,email:randomUUID()+'@example.test',context:'INTERNAL',emailVerifiedAt:new Date(),passwordHash,roles:{create:{roleId}}}});}
 const operator=await user('Operador sintetico',role.id),target=await user('Conta de ensaio de manutencao',simple.id);
 async function login(who){const r=await fetch(root+'/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:who.email,password})});return{cookie:r.headers.get('set-cookie').split(';')[0],csrf:(await r.json()).csrfToken};}
 const {cookie,csrf}=await login(operator),targetSession=await login(target),call=(path,body,method=body?'POST':'GET')=>fetch(root+path,{method,headers:{cookie,origin:process.env.WEB_ORIGIN,'x-csrf-token':csrf,'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
 assert.equal((await call('/admin/users/'+target.id)).status,403);await db.authSession.updateMany({where:{userId:operator.id},data:{mfaVerifiedAt:new Date(),stepUpAt:new Date()}});
 let r=await call('/admin/users/'+target.id),detail=await r.json();assert.equal(r.status,200);assert.ok(!JSON.stringify(detail).includes('passwordHash'));assert.equal(detail.roles[0].id,simple.id);
 assert.equal((await call('/admin/users/'+target.id,{name:' '.repeat(3)},'PATCH')).status,422);
 assert.equal((await call('/admin/users/'+operator.id,{name:'Outra pessoa'},'PATCH')).status,403);
 assert.equal((await call('/admin/users/'+randomUUID(),{name:'Teste inexistente'},'PATCH')).status,404);
 assert.equal((await call('/admin/users/'+randomUUID()+'/roles',{roleIds:[]},'PUT')).status,404);
 assert.equal((await call('/admin/users/'+target.id,{name:'Conta revisada de ensaio',expectedAuthzVersion:detail.authzVersion},'PATCH')).status,200);
 assert.equal((await call('/admin/users/'+target.id,{name:'Texto desatualizado',expectedAuthzVersion:detail.authzVersion},'PATCH')).status,409);
 assert.equal((await fetch(root+'/me',{headers:{cookie:targetSession.cookie}})).status,401);
 assert.equal((await call('/admin/users/'+target.id+'/roles',{roleIds:[high.id]},'PUT')).status,403);
 detail=await (await call('/admin/users/'+target.id)).json();const concurrent=await Promise.all([call('/admin/users/'+target.id+'/roles',{roleIds:[simple.id],expectedAuthzVersion:detail.authzVersion},'PUT'),call('/admin/users/'+target.id+'/roles',{roleIds:[],expectedAuthzVersion:detail.authzVersion},'PUT')]);assert.deepEqual(concurrent.map(r=>r.status).sort(),[200,409]);
 if(process.env.USERS_BROWSER==='1')await require('./users-browser-fixture.cjs')({db,root,cookie,csrf,reviewerId:operator.id});
 await db.rolePermission.updateMany({where:{roleId:role.id},data:{scope:'ASSIGNED'}});assert.equal((await call('/admin/users/'+target.id)).status,403);
 console.log('Usuarios: MFA, dados minimos, autoedicao, autoridade, revisao concorrente, conta inexistente e revogacao de sessoes aprovados.');
};
