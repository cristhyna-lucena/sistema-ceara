// Run the browser suite with its reserved ports, then restore verified demo processes.
// No migrations, seeds, grants, credentials or account changes in the saved demo.
const fs=require('node:fs'),path=require('node:path'),{spawn,execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),file=path.join(root,'output/demo-web/runtime.json');
function inspect(port){const value=execFileSync('powershell.exe',['-NoProfile','-Command',`$l=Get-NetTCPConnection -LocalPort ${port} -State Listen -ErrorAction SilentlyContinue; if($l){Get-CimInstance Win32_Process -Filter ('ProcessId = '+$l.OwningProcess) | Select-Object ProcessId,CommandLine | ConvertTo-Json -Compress}; exit 0`],{encoding:'utf8',windowsHide:true}).trim();return value?JSON.parse(value):null;}
const stop=pid=>execFileSync('powershell.exe',['-NoProfile','-Command','Stop-Process -Id '+Number(pid)+' -ErrorAction Stop'],{windowsHide:true});
async function released(port){for(let i=0;i<15;i++){if(!inspect(port))return;await new Promise(r=>setTimeout(r,400));}throw Error('Porta '+port+' ocupada; processos desconhecidos preservados');}
async function ready(url){for(let i=0;i<100;i++){try{if((await fetch(url,{signal:AbortSignal.timeout(1500)})).ok)return;}catch{}await new Promise(r=>setTimeout(r,400));}throw Error('Servico nao iniciou: '+new URL(url).origin);}
function start(args,env,log){const fd=fs.openSync(path.join(root,log),'a');try{const child=spawn(process.execPath,args,{cwd:root,env,detached:true,windowsHide:true,stdio:['ignore',fd,fd]});child.unref();return child.pid;}finally{fs.closeSync(fd);}}
async function main(){
 const runtime=JSON.parse(fs.readFileSync(file,'utf8')),db=new URL(runtime.env.DATABASE_URL),build=runtime.webBuildDir||'.next';
 if(!/^ciptea_demo_web_[a-f0-9]{12}$/.test(runtime.database)||db.pathname!=='/'+runtime.database||!['localhost','127.0.0.1'].includes(db.hostname))throw Error('Demo inesperada');
 if(build!=='.next'&&!/^\.next\/(build|qa)-[a-z0-9-]+$/.test(build))throw Error('Build inesperado');
 if(!fs.existsSync(path.join(root,'apps/web',build,'BUILD_ID')))throw Error('Build salvo ausente');
 const api=inspect(3301),web=inspect(3300),gateway=inspect(3311);
 if(!api||api.ProcessId!==runtime.apiPid||!api.CommandLine.includes('apps/api/dist/src/main.js'))throw Error('API inesperada; processos preservados');
 if(!web||web.ProcessId!==runtime.webPid||!web.CommandLine.includes('next')||!web.CommandLine.includes('3300'))throw Error('Portal inesperado; processos preservados');
 let g;if(gateway){g=JSON.parse(fs.readFileSync(path.join(root,'output/mobile/gateway.json'),'utf8'));if(gateway.ProcessId!==g.pid||!gateway.CommandLine.includes('scripts/mobile-demo-gateway.cjs'))throw Error('Gateway inesperado; processos preservados');}
 let pausedApi=false,pausedWeb=false,pausedGateway=false,browserExitCode=null;
 try{
  if(gateway){stop(gateway.ProcessId);pausedGateway=true;}stop(web.ProcessId);pausedWeb=true;stop(api.ProcessId);pausedApi=true;
  console.log('Somente servicos verificados da demonstracao pausados para o navegador.');
  const result=await new Promise((resolve,reject)=>{const child=spawn(process.execPath,['scripts/browser-smoke.cjs'],{cwd:root,env:{...process.env,NEXT_BUILD_DIR:'.next/qa-'+Date.now(),TEST_BROWSER_CHANNEL:'msedge'},windowsHide:true,stdio:'inherit'});child.once('error',reject);child.once('exit',resolve);});
  browserExitCode=result;if(result!==0)process.exitCode=1;
 }finally{
  const env={...process.env,...runtime.env,NODE_ENV:'test',PORT:'3301',WEB_ORIGIN:'http://localhost:3300',API_INTERNAL_URL:'http://127.0.0.1:3301',CARD_VERIFICATION_ORIGIN:'',BOOTSTRAP_EMAIL:'',BOOTSTRAP_PASSWORD:''};
  if(pausedApi){await released(3301);runtime.apiPid=start(['apps/api/dist/src/main.js'],env,'output/demo-web/api.log');fs.writeFileSync(file,JSON.stringify(runtime,null,2));await ready('http://127.0.0.1:3301/api/v1/health/ready');}
  if(pausedWeb){await released(3300);runtime.webPid=start(['node_modules/next/dist/bin/next','start','apps/web','--hostname','127.0.0.1','--port','3300'],{...env,NODE_ENV:'production',NEXT_BUILD_DIR:build},'output/demo-web/web.log');fs.writeFileSync(file,JSON.stringify(runtime,null,2));await ready('http://localhost:3300/api/v1/health/ready');}
  if(pausedGateway){await released(3311);start(['scripts/mobile-demo-gateway.cjs'],{...process.env,MOBILE_LAN_HOST:g.host},'output/mobile/gateway.log');await ready(g.api+'/health/ready');}
  console.log('Demonstracao retomada, com banco, contas, chaves e permissoes preservados.');
  fs.writeFileSync(path.join(root,'output/entrega/navegador-status.json'),JSON.stringify({completedAt:new Date().toISOString(),browserExitCode,restored:true},null,2));
 }
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
