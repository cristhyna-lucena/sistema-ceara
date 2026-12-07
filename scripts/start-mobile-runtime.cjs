const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),net=require('node:net'),{spawn}=require('node:child_process');
async function main(){
 const root=path.resolve(__dirname,'..'),state=JSON.parse(fs.readFileSync(path.join(root,'output/mobile/local-runtime.json'),'utf8')),base=path.join(os.homedir(),'.codex','local-runtimes')+path.sep,directory=path.resolve(state.directory);
 if(!directory.toLowerCase().startsWith(base.toLowerCase())||!/^ciptea-mobile-\d+$/.test(path.basename(directory))||path.resolve(state.source)!==root)throw Error('Runtime local inesperado.');
 await new Promise((resolve,reject)=>{const server=net.createServer();server.once('error',()=>reject(Error('Porta 8081 ocupada; processo existente preservado.')));server.listen(8081,'127.0.0.1',()=>server.close(resolve));});
 const child=spawn(process.execPath,[path.join(directory,'node_modules/expo/bin/cli'),'start','--go','--lan','--port','8081'],{cwd:path.join(directory,'apps/mobile'),env:{...process.env,REACT_NATIVE_PACKAGER_HOSTNAME:state.host},windowsHide:true,stdio:'inherit'});
 process.on('SIGINT',()=>child.kill('SIGINT'));process.on('SIGTERM',()=>child.kill('SIGTERM'));child.on('error',e=>{console.error(e.message);process.exitCode=1;});child.on('exit',code=>{process.exitCode=code||0;});
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
