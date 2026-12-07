const assert=require('node:assert/strict');
const {randomUUID,randomBytes}=require('node:crypto');
const {spawnSync}=require('node:child_process');
const {Client}=require('pg');
const argon2=require('argon2');
require('dotenv').config({quiet:true});
const original=process.env.DATABASE_URL,url=new URL(original);
assert.ok(['localhost','127.0.0.1'].includes(url.hostname));
const name='ciptea_test_mfa_'+randomBytes(6).toString('hex');url.pathname='/'+name;
process.env.DATABASE_URL=url.toString();process.env.NODE_ENV='test';process.env.WEB_ORIGIN='http://localhost:3300';
delete process.env.CLAMD_HOST;delete process.env.CARD_VERIFICATION_ORIGIN;
const {createApp}=require('../apps/api/dist/src/main');
const {Database}=require('../apps/api/dist/src/database');
const {encrypt,decrypt,lookup}=require('../apps/api/dist/src/crypto');
const {hotp,newTotpSecret}=require('../apps/api/dist/src/totp');
async function main(){
 const admin=new Client({connectionString:original});await admin.connect();let created=false,app;
 try{
  await admin.query('CREATE DATABASE "'+name+'"');created=true;
  const migration=spawnSync(process.execPath,['node_modules/prisma/build/index.js','migrate','deploy','--config','apps/api/prisma.config.ts'],{env:process.env,encoding:'utf8',windowsHide:true});assert.equal(migration.status,0,migration.stderr);
  app=await createApp();await app.listen(0,'127.0.0.1');const db=app.get(Database),root=await app.getUrl()+'/api/v1';
  const role=await db.role.create({data:{code:'RECOVERY_TEST',name:'Sintetico de recuperacao'}});
  for(const code of ['settings.view','settings.edit','roles.list','roles.view','roles.create','roles.edit','roles.clone','roles.deactivate','roles.assign_permissions']){const [resource,action]=code.split('.');const p=await db.permission.create({data:{code,resource,action,description:code}});await db.rolePermission.create({data:{roleId:role.id,permissionId:p.id,scope:'MUNICIPAL'}});}
  async function person(){
   const password=randomBytes(24).toString('hex'),user=await db.user.create({data:{name:'Pessoa sintetica MFA',email:randomUUID()+'@example.test',context:'INTERNAL',emailVerifiedAt:new Date(),passwordHash:await argon2.hash(password),roles:{create:{roleId:role.id}}}});
   const login=await fetch(root+'/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:user.email,password})});assert.equal(login.status,200);
   const cookie=login.headers.get('set-cookie').split(';')[0],csrf=(await login.json()).csrfToken;
   const post=(path,body)=>fetch(root+path,{method:'POST',headers:{cookie,'content-type':'application/json','x-csrf-token':csrf,origin:process.env.WEB_ORIGIN},body:JSON.stringify(body)});
   const enroll=await post('/auth/mfa/enroll',{password});assert.equal(enroll.status,201);const secret=new URL((await enroll.json()).provisionUri).searchParams.get('secret');
   const step=await post('/auth/step-up',{password,code:hotp(secret,Math.floor(Date.now()/30000))});assert.equal(step.status,201);
   return {id:user.id,email:user.email,password,cookie,csrf,post};
  }
  const a=await person(),b=await person();
  await require('./role-lifecycle-fixture.cjs')({db,root,actor:a,ownRoleId:role.id});
  assert.equal((await a.post('/auth/mfa/recovery/codes')).status,422,'No invented municipal policy');
  assert.equal((await a.post('/admin/mfa-recovery-policy',{approved:true,reference:'Homologacao sintetica descartavel',count:4,validityDays:30})).status,201);
  const oldResponse=await a.post('/auth/mfa/recovery/codes');assert.equal(oldResponse.status,200);assert.match(oldResponse.headers.get('cache-control'),/no-store/);const old=(await oldResponse.json()).codes;
  const generated=await a.post('/auth/mfa/recovery/codes');assert.equal(generated.status,200);const {codes}=await generated.json();assert.equal(codes.length,4);assert.equal(new Set(codes).size,4);assert.ok(codes.every(c=>c.length===32));
  const stored=await db.authToken.findMany({where:{userId:a.id,kind:'MFA_RECOVERY'}});assert.equal(stored.filter(c=>!c.usedAt).length,4);assert.ok(!JSON.stringify(stored).includes(codes[0]));
  const mails=await db.outboundEmail.findMany();for(const mail of mails){const body=decrypt(mail.bodyEncrypted,`mail:${mail.id}:body`);assert.ok(!codes.some(c=>body.includes(c)));}
  const recover=(who,code,password=who.password)=>fetch(root+'/auth/mfa/recovery',{method:'POST',headers:{'content-type':'application/json',origin:process.env.WEB_ORIGIN},body:JSON.stringify({email:who.email,password,code})});
  assert.equal((await recover(a,old[0])).status,401,'Rotated code rejected');
  assert.equal((await recover(a,codes[0],'wrong-password')).status,401);
  assert.equal(await db.mfaCredential.count({where:{userId:a.id,revokedAt:null,enabledAt:{not:null}}}),1);
  assert.equal((await recover(b,codes[0])).status,401,'Code bound to owner');
  const bCodes=(await(await b.post('/auth/mfa/recovery/codes')).json()).codes;
  await db.authToken.update({where:{tokenHash:lookup(bCodes[0],'mfa-recovery')},data:{expiresAt:new Date(0)}});
  assert.equal((await recover(b,bCodes[0])).status,401,'Expired code rejected');
  assert.equal((await recover({...b,email:randomUUID()+'@example.test'},bCodes[1])).status,401,'Unknown account has same response');
  const reset=await db.authToken.create({data:{userId:a.id,kind:'RESET_PASSWORD',tokenHash:randomBytes(32).toString('hex'),expiresAt:new Date(Date.now()+600000)}});
  const assisted=await db.impersonationSession.create({data:{actorId:b.id,targetId:a.id,parentSessionId:(await db.authSession.findFirstOrThrow({where:{userId:b.id}})).id,reason:encrypt('Teste sintetico','test'),tokenJtiHash:randomBytes(32).toString('hex'),expiresAt:new Date(Date.now()+600000)}});
  const results=await Promise.all([recover(a,codes[0]),recover(a,codes[0])]);assert.deepEqual(results.map(r=>r.status).sort(),[200,401]);
  assert.equal(await db.mfaCredential.count({where:{userId:a.id,revokedAt:null}}),0);
  assert.equal(await db.authSession.count({where:{userId:a.id,revokedAt:null}}),0);
  assert.equal(await db.authToken.count({where:{userId:a.id,usedAt:null}}),0);
  assert.ok((await db.authToken.findUniqueOrThrow({where:{id:reset.id}})).usedAt);
  assert.equal((await db.impersonationSession.findUniqueOrThrow({where:{id:assisted.id}})).endReason,'MFA_RECOVERED');
  assert.equal((await fetch(root+'/me',{headers:{cookie:a.cookie}})).status,401);
  assert.equal((await recover(a,codes[1])).status,401,'All previous codes invalidated');
  // Seed only this synthetic account's current/next window, so minute rollover cannot make the assertion flaky.
  const rateMinute=Math.floor(Date.now()/60000);for(const minute of [rateMinute,rateMinute+1]){const key=lookup(`${a.email}:${minute}`,'mfa-recovery-limit');await db.rateLimit.upsert({where:{key},create:{key,count:5,expiresAt:new Date((minute+2)*60000)},update:{count:5}});}
  assert.equal((await recover(a,codes[1])).status,429,'Account attempt limit enforced');
  const relogin=await fetch(root+'/auth/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email:a.email,password:a.password})});assert.equal(relogin.status,200);
  const permissions=await(await fetch(root+'/me/permissions',{headers:{cookie:relogin.headers.get('set-cookie').split(';')[0]}})).json();assert.equal(permissions.mfaVerified,false);
  const audits=await db.auditEvent.findMany();assert.ok(!codes.some(c=>JSON.stringify(audits).includes(c)));assert.equal(audits.filter(e=>e.action==='mfa.recover'&&e.result==='SUCCESS').length,1);
  await b.post('/admin/mfa-recovery-policy',{approved:false,reference:'Homologacao sintetica descartavel',count:4,validityDays:30});assert.equal((await recover(b,bCodes[1])).status,422,'Revoked policy blocks recovery');
  const c=await person();let enrollment;
  await db.$transaction(async tx=>{
   await tx.$queryRaw`SELECT id FROM users WHERE id=${c.id}::uuid FOR UPDATE`;
   enrollment=c.post('/auth/mfa/enroll',{password:c.password});
   let waiting=false;
   for(let i=0;i<80;i++){
    const rows=await db.$queryRaw`SELECT count(*)::int AS count FROM pg_stat_activity WHERE datname=current_database() AND wait_event_type='Lock' AND query LIKE '%FROM users%FOR UPDATE%'`;
    if(rows[0].count>0){waiting=true;break;}await new Promise(resolve=>setTimeout(resolve,25));
   }
   assert.ok(waiting,'Enrollment reached locked account');
   await tx.authSession.updateMany({where:{userId:c.id},data:{revokedAt:new Date()}});
   await tx.user.update({where:{id:c.id},data:{authzVersion:{increment:1}}});
   await tx.mfaCredential.updateMany({where:{userId:c.id},data:{revokedAt:new Date()}});
  },{timeout:10000});
  assert.equal((await enrollment).status,401,'Request authenticated before revocation cannot enroll another factor');
  assert.equal(await db.mfaCredential.count({where:{userId:c.id,revokedAt:null}}),0);
  console.log('MFA: politica explicita, TOTP real, geracao/rotacao, sigilo, senha, titularidade, expiracao, uso unico concorrente, limites e revogacao integral aprovados.');
 }finally{if(app)await app.close();if(created)await admin.query('DROP DATABASE "'+name+'" WITH (FORCE)');await admin.end();}
}
main().catch(error=>{console.error('Recuperacao MFA falhou:',error.message);process.exitCode=1;});
