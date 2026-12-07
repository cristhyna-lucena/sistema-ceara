// Restart only the verified saved demo API and its optional LAN gateway; keep sessions/DB/keys.
const fs=require('node:fs'),{spawn,execFileSync}=require('node:child_process');
const file='output/demo-web/runtime.json';
function inspect(port){const command=`$l=Get-NetTCPConnection -LocalPort ${port} -State Listen -ErrorAction SilentlyContinue; if($l){Get-CimInstance Win32_Process -Filter ('ProcessId = '+$l.OwningProcess) | Select-Object ProcessId,CommandLine | ConvertTo-Json -Compress}; exit 0`;const value=execFileSync('powershell.exe',['-NoProfile','-Command',command],{encoding:'utf8',windowsHide:true}).trim();return value?JSON.parse(value):null;}
function stop(pid){execFileSync('powershell.exe',['-NoProfile','-Command','Stop-Process -Id '+Number(pid)+' -ErrorAction Stop'],{windowsHide:true});}
function start(args,env,log){const fd=fs.openSync(log,'a');const child=spawn(process.execPath,args,{cwd:process.cwd(),env,windowsHide:true,detached:true,stdio:['ignore',fd,fd]});fs.closeSync(fd);child.unref();return child.pid;}
async function ready(url){for(let i=0;i<100;i++){try{if((await fetch(url,{signal:AbortSignal.timeout(1500)})).ok)return;}catch{}await new Promise(resolve=>setTimeout(resolve,250));}throw Error('Servico nao iniciou. Consulte os logs da demonstracao.');}
async function main(){
 const runtime=JSON.parse(fs.readFileSync(file,'utf8')),url=new URL(runtime.env.DATABASE_URL);
 if(!/^ciptea_demo_web_[a-f0-9]{12}$/.test(runtime.database)||url.pathname!=='/'+runtime.database||!['localhost','127.0.0.1'].includes(url.hostname))throw Error('Banco fora da demonstracao salva.');
 const api=inspect(3301),gateway=inspect(3311);let gatewayState;
 if(api&&(api.ProcessId!==runtime.apiPid||!api.CommandLine.includes('apps/api/dist/src/main.js')))throw Error('API inesperada; processos preservados.');
 if(gateway){gatewayState=JSON.parse(fs.readFileSync('output/mobile/gateway.json','utf8'));if(gateway.ProcessId!==gatewayState.pid||!gateway.CommandLine.includes('scripts/mobile-demo-gateway.cjs'))throw Error('Gateway inesperado; processos preservados.');}
 if(gateway)stop(gateway.ProcessId);if(api)stop(api.ProcessId);
 const env={...process.env,...runtime.env,NODE_ENV:'test',PORT:'3301',WEB_ORIGIN:'http://localhost:3300',CARD_VERIFICATION_ORIGIN:'',S3_ENDPOINT:runtime.env.S3_ENDPOINT||'',CLAMD_HOST:runtime.env.CLAMD_HOST||''};
 runtime.apiPid=start(['apps/api/dist/src/main.js'],env,'output/demo-web/api.log');fs.writeFileSync(file,JSON.stringify(runtime,null,2),{mode:0o600});
 await ready('http://127.0.0.1:3301/api/v1/health/ready');
 if(gateway){start(['scripts/mobile-demo-gateway.cjs'],{...process.env,MOBILE_LAN_HOST:gatewayState.host},'output/mobile/gateway.log');await ready(gatewayState.api+'/health/ready');}
 console.log('API e gateway salvos atualizados. Banco, chaves, contas e sessoes preservados; sem migration ou seed.');
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
