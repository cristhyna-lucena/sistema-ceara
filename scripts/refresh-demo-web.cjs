// Build in a fresh generated directory; OneDrive outputs are preserved, never deleted.
const fs=require('node:fs'),path=require('node:path'),{spawn,spawnSync,execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),file=path.join(root,'output/demo-web/runtime.json');
async function main(){
 const runtime=JSON.parse(fs.readFileSync(file,'utf8')),url=new URL(runtime.env.DATABASE_URL);
 if(!/^ciptea_demo_web_[a-f0-9]{12}$/.test(runtime.database)||url.pathname!=='/'+runtime.database||!['127.0.0.1','localhost'].includes(url.hostname))throw Error('Demonstracao salva inesperada.');
 const directory='.next/build-'+Date.now(),env={...process.env,NODE_ENV:'production',NEXT_BUILD_DIR:directory,API_INTERNAL_URL:'http://127.0.0.1:3301'};
 const build=spawnSync(process.execPath,[path.join(root,'node_modules/next/dist/bin/next'),'build',path.join(root,'apps/web')],{cwd:root,env,stdio:'inherit',windowsHide:true});if(build.status!==0)throw Error('Build falhou; servidor anterior preservado.');
 const result=execFileSync('powershell.exe',['-NoProfile','-Command',"$l=Get-NetTCPConnection -LocalPort 3300 -State Listen -ErrorAction SilentlyContinue;if($l){Get-CimInstance Win32_Process -Filter ('ProcessId = '+$l.OwningProcess)|Select-Object ProcessId,CommandLine|ConvertTo-Json -Compress}; exit 0"],{encoding:'utf8',windowsHide:true}).trim();
 if(result){const current=JSON.parse(result);if(current.ProcessId!==runtime.webPid||!current.CommandLine.includes('next'))throw Error('Servidor inesperado; processo preservado.');execFileSync('powershell.exe',['-NoProfile','-Command','Stop-Process -Id '+current.ProcessId],{windowsHide:true});}
 const fd=fs.openSync(path.join(root,'output/demo-web/web.log'),'a'),child=spawn(process.execPath,[path.join(root,'node_modules/next/dist/bin/next'),'start',path.join(root,'apps/web'),'--hostname','127.0.0.1','--port','3300'],{cwd:root,env,windowsHide:true,detached:true,stdio:['ignore',fd,fd]});fs.closeSync(fd);child.unref();runtime.webPid=child.pid;runtime.webBuildDir=directory;fs.writeFileSync(file,JSON.stringify(runtime,null,2));
 for(let i=0;i<60;i++){try{if((await fetch('http://localhost:3300/login',{signal:AbortSignal.timeout(1500)})).ok){console.log('Portal atualizado em http://localhost:3300; banco, contas e builds anteriores preservados.');return;}}catch{}await new Promise(resolve=>setTimeout(resolve,500));}throw Error('Consultar log da demonstracao.');
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
