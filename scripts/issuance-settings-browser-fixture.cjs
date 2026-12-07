const assert=require('node:assert/strict'),fs=require('node:fs'),{spawn,execFileSync}=require('node:child_process'),{chromium}=require('@playwright/test');
module.exports=async({db,root,cookie,csrf,reviewerId, })=>{
 const origin='http://127.0.0.1:3360',previous=process.env.WEB_ORIGIN;let server,browser;
 try{
  try{await fetch(origin,{signal:AbortSignal.timeout(1000)});throw Error('Porta 3360 ocupada; servidor existente preservado.');}catch(e){if(e.message.includes('ocupada'))throw e;}
  fs.mkdirSync('output/web',{recursive:true});const log=fs.openSync('output/web/issuance-settings-browser.log','w');
  process.env.WEB_ORIGIN=origin;
  server=spawn(process.execPath,[require.resolve('next/dist/bin/next'),'dev','apps/web','--hostname','127.0.0.1','--port','3360'],{windowsHide:true,env:{...process.env,NODE_ENV:'development',API_INTERNAL_URL:root.replace(/\/api\/v1$/,'')},stdio:['ignore',log,log]});fs.closeSync(log);
  let ready=false;for(let i=0;i<90;i++){try{if((await fetch(origin+'/login',{signal:AbortSignal.timeout(1500)})).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,500));}assert.ok(ready,'Portal de teste deve iniciar');
  await db.authSession.updateMany({where:{userId:reviewerId},data:{mfaVerifiedAt:new Date(),stepUpAt:new Date()}});
  browser=await chromium.launch({headless:true,channel:'msedge'});const context=await browser.newContext({viewport:{width:1366,height:1000}});
  const token=cookie.slice(cookie.indexOf('=')+1);await context.addCookies([{name:'ciptea_session',value:token,url:origin,httpOnly:true,sameSite:'Lax'}]);await context.addInitScript(value=>sessionStorage.setItem('csrf',value),csrf);
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(origin+'/admin/configuracoes/documentos',{waitUntil:'networkidle',timeout:90000});
  await page.getByRole('heading',{name:'Documentos exigidos',exact:true}).waitFor();await page.getByRole('button',{name:'Cadastrar documento'}).click();
  await page.getByLabel('Código',{exact:true}).fill('BROWSER_PDF');await page.getByLabel('Nome',{exact:true}).fill('Documento de ensaio visual');await page.getByLabel('Limite em bytes',{exact:false}).fill('1048576');await page.getByLabel('PDF',{exact:true}).check();await page.getByRole('button',{name:'Salvar documento'}).click();await page.getByText('Documento salvo.',{exact:true}).waitFor();
  await page.screenshot({path:'output/web/documentos-exigidos-desktop.png',fullPage:true});assert.ok(await db.documentType.findUnique({where:{code:'BROWSER_PDF'}}));
  await page.goto(origin+'/admin/configuracoes/emissao',{waitUntil:'networkidle',timeout:90000});await page.getByRole('heading',{name:'Regras de emissão',exact:true}).waitFor();await page.getByLabel('Referência da regra municipal',{exact:true}).fill('Ensaio visual sem homologacao');await page.getByRole('button',{name:'Salvar regra de emissão'}).click();await page.getByText('Regra registrada.',{exact:true}).waitFor();assert.equal((await db.setting.findUnique({where:{key:'issuance.policy'}})).value.approved,false);
  await page.screenshot({path:'output/web/regras-emissao-desktop.png',fullPage:true});await page.setViewportSize({width:390,height:844});await page.screenshot({path:'output/web/regras-emissao-mobile.png',fullPage:true});
  await require('./accessibility-check.cjs')(page,'regras-emissao');assert.deepEqual(errors,[]);
  console.log('Navegador: cadastro de documento, regra sem homologacao e capturas desktop/mobile aprovados.');
 }finally{if(browser)await browser.close();if(server?.pid&&server.exitCode===null){try{execFileSync('taskkill',['/PID',String(server.pid),'/T','/F'],{windowsHide:true,stdio:'ignore'});}catch{}}process.env.WEB_ORIGIN=previous;}
};
