const assert=require('node:assert/strict'),fs=require('node:fs'),{randomUUID}=require('node:crypto');
module.exports=async({db,root,owner,password,worker,scan,types,reviewer,role,cookie,csrf})=>{
 const name='Pessoa FICTICIA do envio pelo portal',person=await owner.client.request('/beneficiaries',{method:'POST',body:{fullName:name,birthDate:'2012-02-03',kind:'RESPONSIBLE'},key:randomUUID()});
 for(const code of ['files.download','files.view_sensitive']){const p=await db.permission.findUniqueOrThrow({where:{code}});await db.rolePermission.create({data:{roleId:role.id,permissionId:p.id,scope:'MUNICIPAL'}});}
 const bytes=Buffer.from('%PDF-1.4\nCOMPROVANTE SINTETICO DO PORTAL\n%%EOF\n');let citizenPage;const errors=[];
 await require('./link-review-browser-fixture.cjs')({db,root,cookie,csrf,reviewerId:reviewer.id,linkId:person.linkId,beneficiaryName:name,
  beforeReview:async({browser,origin})=>{
   const login=await fetch(root+'/auth/login',{method:'POST',headers:{'content-type':'application/json',origin},body:JSON.stringify({email:owner.row.email,password})});assert.equal(login.status,200);const value=login.headers.get('set-cookie').split(';')[0],credential=value.slice(value.indexOf('=')+1),token=(await login.json()).csrfToken;
   const context=await browser.newContext({viewport:{width:1280,height:1000}});await context.addCookies([{name:'ciptea_session',value:credential,url:origin,httpOnly:true,sameSite:'Lax'}]);await context.addInitScript(value=>sessionStorage.setItem('csrf',value),token);
   citizenPage=await context.newPage();citizenPage.on('pageerror',e=>errors.push(e.message));await citizenPage.goto(origin+'/cidadao/beneficiarios/'+person.id,{waitUntil:'networkidle',timeout:90000});
   await citizenPage.getByRole('heading',{name:'Enviar comprovante do vínculo',exact:true}).waitFor();await citizenPage.getByLabel('Tipo do documento',{exact:true}).selectOption(types[1].id);await citizenPage.locator('input[type="file"]').setInputFiles({name:'comprovante-ui.pdf',mimeType:'application/pdf',buffer:bytes});await citizenPage.getByRole('button',{name:'Enviar documento',exact:true}).click();
   await citizenPage.getByText('Há um comprovante anexado.',{exact:true}).waitFor();await citizenPage.getByText('Em verificação de segurança',{exact:true}).waitFor();const linked=await owner.client.request('/beneficiaries/'+person.id);await scan([linked.links[0].evidenceFileId]);await citizenPage.getByText('Verificação de segurança concluída',{exact:true}).waitFor();
   assert.equal((await db.beneficiaryLink.findUniqueOrThrow({where:{id:person.linkId}})).status,'PENDING');await citizenPage.screenshot({path:'output/web/comprovante-vinculo-cidadao.png',fullPage:true});
  },
  beforeDecision:async page=>{const waiting=page.waitForEvent('download');await page.getByRole('button',{name:'Baixar comprovante para conferência'}).click();const download=await waiting;assert.deepEqual(fs.readFileSync(await download.path()),bytes);},
  afterReview:async()=>{await citizenPage.getByRole('button',{name:'Atualizar conferência'}).click();await citizenPage.getByText(/vínculo verificado\./i).waitFor();assert.equal(await citizenPage.getByRole('button',{name:'Enviar documento',exact:true}).count(),0);assert.deepEqual(errors,[]);}
 });
 console.log('Portal: envio multipart, anexo do vinculo, estado antivirus, comprovante privado conferido, decisao e retorno ao cidadao aprovados.');
};
