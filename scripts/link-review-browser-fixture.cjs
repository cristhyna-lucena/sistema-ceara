const assert=require('node:assert/strict'),fs=require('node:fs'),{spawn,execFileSync}=require('node:child_process'),{chromium}=require('@playwright/test');
module.exports=async({db,root,cookie,csrf,reviewerId,linkId,beneficiaryName='Beneficiario sintetico da fila',beforeReview,beforeDecision,afterReview})=>{
 const origin='http://127.0.0.1:3360',previous=process.env.WEB_ORIGIN;let server,browser;
 try{
  try{await fetch(origin,{signal:AbortSignal.timeout(1000)});throw Error('Porta 3360 ocupada; servidor existente preservado.');}catch(e){if(e.message.includes('ocupada'))throw e;}
  fs.mkdirSync('output/web',{recursive:true});const log=fs.openSync('output/web/link-review-browser.log','w');
  process.env.WEB_ORIGIN=origin;
  server=spawn(process.execPath,[require.resolve('next/dist/bin/next'),'dev','apps/web','--hostname','127.0.0.1','--port','3360'],{windowsHide:true,env:{...process.env,NODE_ENV:'development',API_INTERNAL_URL:root.replace(/\/api\/v1$/,'')},stdio:['ignore',log,log]});fs.closeSync(log);
  let ready=false;for(let i=0;i<90;i++){try{if((await fetch(origin+'/login',{signal:AbortSignal.timeout(1500)})).ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,500));}assert.ok(ready,'Portal de teste deve iniciar');
  browser=await chromium.launch({headless:true,channel:'msedge'});if(beforeReview)await beforeReview({browser,origin});await db.authSession.updateMany({where:{userId:reviewerId},data:{mfaVerifiedAt:new Date(),stepUpAt:new Date()}});const context=await browser.newContext({viewport:{width:1366,height:1000}});
  const token=cookie.slice(cookie.indexOf('=')+1);await context.addCookies([{name:'ciptea_session',value:token,url:origin,httpOnly:true,sameSite:'Lax'}]);await context.addInitScript(value=>sessionStorage.setItem('csrf',value),csrf);
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(origin+'/admin/vinculos',{waitUntil:'networkidle',timeout:90000});
  await page.getByRole('heading',{name:'Conferência de vínculos'}).waitFor();await page.getByRole('row').filter({hasText:linkId}).getByRole('button',{name:'Conferir vínculo'}).click();
  assert.equal(await page.getByText(beneficiaryName,{exact:true}).count(),0,'No personal data before purpose');
  await page.getByLabel('Finalidade',{exact:true}).fill('Conferencia sintetica do atendimento autorizado');const consulted=page.waitForResponse(r=>r.url().includes('/api/v1/admin/links/'+linkId+'?'));await page.getByRole('button',{name:'Consultar dados autorizados'}).click();const response=await consulted;assert.equal(response.status(),200,response.status()===200?'':await response.text());await page.getByText(beneficiaryName,{exact:true}).waitFor();if(beforeDecision)await beforeDecision(page);
  await page.getByLabel('Decisão',{exact:true}).selectOption('verify');await page.getByLabel('Justificativa',{exact:true}).fill('Comprovante sintetico conferido para ensaio da interface');await page.getByRole('checkbox',{name:'Conferi a identidade'}).check();
  await require('./accessibility-check.cjs')(page,'conferencia-vinculos');await page.screenshot({path:'output/web/conferencia-vinculos-desktop.png',fullPage:true});
  await page.getByRole('button',{name:'Registrar decisão'}).click();await page.getByText('Decisão registrada. O titular receberá um aviso na conta.').waitFor();assert.equal((await db.beneficiaryLink.findUniqueOrThrow({where:{id:linkId}})).status,'VERIFIED');
  await page.getByRole('row').filter({hasText:linkId}).waitFor({state:'detached'});await page.setViewportSize({width:390,height:844});await page.screenshot({path:'output/web/conferencia-vinculos-mobile.png',fullPage:true});assert.deepEqual(errors,[]);if(afterReview)await afterReview();
  console.log('Navegador: fila, finalidade, leitura, formulario, decisao e capturas desktop/mobile aprovados com dados sinteticos.');
 }finally{if(browser)await browser.close();if(server?.pid&&server.exitCode===null){try{execFileSync('taskkill',['/PID',String(server.pid),'/T','/F'],{windowsHide:true,stdio:'ignore'});}catch{}}process.env.WEB_ORIGIN=previous;}
};
