const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const argon2=require('argon2');
const {decrypt}=require('../apps/api/dist/src/crypto');
module.exports=async({db,browser,password})=>{
 const role=await db.role.create({data:{code:'FAMILY_UI_'+randomUUID().replaceAll('-',''),name:'Gestao de familias sintetica'}});
 for(const code of ['users.list','users.invite_family']){
  const permission=await db.permission.findUniqueOrThrow({where:{code}});
  await db.rolePermission.create({data:{roleId:role.id,permissionId:permission.id,scope:'MUNICIPAL'}});
 }
 const manager=await db.user.create({data:{email:randomUUID()+'@example.test',name:'Gestao de familias sintetica',context:'INTERNAL',emailVerifiedAt:new Date(),passwordHash:await argon2.hash(password),roles:{create:{roleId:role.id}}}});
 for(const kind of ['TERMS','PRIVACY']){
  if(!await db.legalVersion.findFirst({where:{kind,publishedAt:{lte:new Date()}}}))await db.legalVersion.create({data:{kind,version:1,content:'TEXTO SINTETICO EXCLUSIVO DE TESTE SEM VALIDADE MUNICIPAL',sha256:require('node:crypto').createHash('sha256').update(kind).digest('hex'),publishedAt:new Date()}});
 }
 const context=await browser.newContext({viewport:{width:1440,height:1000}}),page=await context.newPage();
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 try{
  await page.goto('http://localhost:3300/login');
  await page.getByLabel('E-mail',{exact:true}).fill(manager.email);await page.getByLabel('Senha',{exact:true}).fill(password);
  await page.getByRole('button',{name:'Entrar na minha conta'}).click();await page.waitForURL('**/admin');
  // Existing browser suite exercises real TOTP. This fixture starts after its verified-session boundary.
  await db.authSession.updateMany({where:{userId:manager.id},data:{mfaVerifiedAt:new Date(),stepUpAt:new Date()}});
  await page.goto('http://localhost:3300/admin/usuarios');
  const form=page.locator('form').filter({has:page.getByRole('heading',{name:'Convidar família',exact:true})});
  await form.waitFor();const email=randomUUID()+'@example.test';
  await form.getByLabel('Nome completo').fill('Familia teste navegador');await form.getByLabel('E-mail').fill(email);
  await form.getByRole('button',{name:'Enviar convite para a família'}).click();
  await page.getByText('Convite da família agendado.',{exact:false}).waitFor();
  await page.screenshot({path:'output/web/family-invite-desktop.png',fullPage:true});
  await page.setViewportSize({width:390,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.screenshot({path:'output/web/family-invite-mobile.png',fullPage:true});
  const target=await db.user.findUniqueOrThrow({where:{email}}),mail=await db.outboundEmail.findFirstOrThrow({where:{subject:'Convite para a área da família'},orderBy:{createdAt:'desc'}});
  const token=/#token=([A-Za-z0-9_-]{43})/.exec(decrypt(mail.bodyEncrypted,`mail:${mail.id}:body`))[1];
  await context.clearCookies();await page.goto('http://localhost:3300/aceitar-convite-familia#token='+token);
  await page.getByRole('heading',{name:'Ative sua conta de família.'}).waitFor();await page.getByLabel(/^Senha/).fill(password);
  await page.waitForFunction(()=>location.hash==='');
  const checks=page.locator('input[type=checkbox]');assert.equal(await checks.count(),2);for(const checkbox of await checks.all())await checkbox.check();
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.screenshot({path:'output/web/family-activation-mobile.png',fullPage:true});
  await page.getByRole('button',{name:'Ativar minha conta',exact:true}).click();await page.getByText('Conta ativada. Entre com seu e-mail e sua senha.',{exact:false}).waitFor();
  assert.equal(await db.legalAcceptance.count({where:{userId:target.id}}),2);
  await page.getByRole('link',{name:'Ir para o acesso'}).click();
  await page.getByLabel('E-mail',{exact:true}).fill(email);await page.getByLabel('Senha',{exact:true}).fill(password);await page.getByRole('button',{name:'Entrar na minha conta'}).click();
  await page.waitForURL('**/cidadao');await page.getByRole('heading',{name:'Olá, Familia.'}).waitFor();
  assert.equal(await db.user.count({where:{email}}),1);assert.deepEqual(errors,[]);
  await require('./password-recovery-browser-fixture.cjs')({db,page,context,user:manager,password});
  await db.rateLimit.deleteMany(); // Isolate synthetic scenarios sharing one browser test IP.
  console.log('Navegador: convite administrativo de familia, aceite dos termos, ativacao, login cidadao e layouts desktop/mobile aprovados.');
 }finally{await context.close();}
};
