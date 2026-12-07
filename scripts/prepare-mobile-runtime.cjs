// Prepare a fresh development runtime outside OneDrive. Never copies private server env/keys.
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os'),{spawnSync}=require('node:child_process');
async function main(){
 const root=path.resolve(__dirname,'..'),destination=path.join(os.homedir(),'.codex','local-runtimes','ciptea-mobile-'+Date.now());
 if(destination.toLowerCase().includes('onedrive'))throw Error('Runtime precisa ficar fora do OneDrive.');await fs.mkdir(destination,{recursive:true});
 async function copy(relative){const source=path.join(root,relative),target=path.join(destination,relative),info=await fs.lstat(source);if(info.isSymbolicLink())throw Error('Link nao permitido no snapshot.');if(info.isDirectory()){await fs.mkdir(target,{recursive:true});for(const name of await fs.readdir(source)){if(['node_modules','.expo','.next','dist','output','tmp','.git','credentials.json','google-services.json','GoogleService-Info.plist'].includes(name)||name.startsWith('.env')||/\.(log|tsbuildinfo|pem|key|p8|p12|pfx|jks|keystore|mobileprovision)$/i.test(name))continue;await copy(path.join(relative,name));}}else if(info.isFile()){await fs.mkdir(path.dirname(target),{recursive:true});await fs.copyFile(source,target);}}
 for(const item of ['package.json','package-lock.json','packages','apps/mobile','apps/api/package.json','apps/web/package.json'])await copy(item);
 const gateway=JSON.parse(await fs.readFile(path.join(root,'output/mobile/gateway.json'),'utf8')),api=new URL(gateway.api);if(api.protocol!=='http:'||!/^192\.168\.|^10\.|^172\.(1[6-9]|2\d|3[01])\./.test(api.hostname))throw Error('Gateway local privado obrigatorio.');
 await fs.writeFile(path.join(destination,'apps/mobile/.env.local'),'APP_VARIANT=development\nEXPO_PUBLIC_API_URL='+api.toString()+'\n');
 const result=spawnSync(process.execPath,[path.join(path.dirname(process.execPath),'node_modules/npm/bin/npm-cli.js'),'ci','--ignore-scripts','--no-audit','--no-fund'],{cwd:destination,env:process.env,windowsHide:true,stdio:'inherit'});if(result.status!==0)throw Error('Instalacao do runtime falhou; fonte original preservada.');
 await fs.writeFile(path.join(root,'output/mobile/local-runtime.json'),JSON.stringify({directory:destination,source:root,createdAt:new Date().toISOString(),host:api.hostname},null,2));console.log('Runtime local preparado. Fonte original preservada; sem .env de servidor, banco ou chaves.');
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
