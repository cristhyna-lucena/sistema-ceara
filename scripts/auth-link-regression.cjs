// UI-only regression. Uses synthetic fragments, never submits an invitation.
const {chromium}=require('@playwright/test');
const assert=require('node:assert/strict');
async function main(){
 const browser=await chromium.launch({channel:process.env.TEST_BROWSER_CHANNEL||'chrome',headless:true});
 try{
  const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://localhost:3300/aceitar-convite-familia');
  await page.getByText('Este endereço não contém um link válido.',{exact:false}).waitFor();
  // Reproduce pasting a full invitation while the same page is already mounted.
  await page.evaluate(()=>{location.hash='token='+'A'.repeat(43);});
  await page.getByRole('button',{name:'Ativar minha conta',exact:true}).waitFor();
  assert.equal(await page.getByText('Este endereço não contém um link válido.',{exact:false}).count(),0);
  assert.equal(await page.evaluate(()=>location.hash),'');
  // A different invitation is read again, without keeping a token in history/storage.
  await page.evaluate(()=>{location.hash='token='+'B'.repeat(43);});
  await page.waitForFunction(()=>location.hash==='');
  await page.getByRole('button',{name:'Ativar minha conta',exact:true}).waitFor();
  await page.evaluate(()=>{location.hash='token=invalid';});
  await page.getByText('Este endereço não contém um link válido.',{exact:false}).waitFor();
  // Direct first load continues to work.
  await page.goto('http://localhost:3300/aceitar-convite-familia#token='+'C'.repeat(43));
  await page.getByRole('button',{name:'Ativar minha conta',exact:true}).waitFor();
  await page.waitForFunction(()=>location.hash==='');
  assert.deepEqual(errors,[]);
  console.log('Convites: abertura direta, alteracao de fragmento na mesma pagina, novo link e fragmento invalido aprovados. Nenhum convite foi consumido.');
 }finally{await browser.close();}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
