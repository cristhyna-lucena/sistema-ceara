const { mkdir, readdir, copyFile, readFile, writeFile, lstat } = require('node:fs/promises');
const path = require('node:path');
const { randomUUID, createHash } = require('node:crypto');
const { spawnSync } = require('node:child_process');
const assert = require('node:assert/strict');
async function main() {
 const root=path.resolve(__dirname,'..'),stage=path.join(root,'tmp','transfer-'+randomUUID()),output=path.join(root,'output','transferencia');
 await mkdir(stage,{recursive:true});await mkdir(output,{recursive:true});
 const skip=new Set(['node_modules','.git','.next','.expo','dist','tmp','output','coverage','secrets']);
 const localSecrets=[];
 for(const filename of ['.env','output/demo-web/runtime.json']){try{
  const values=filename.endsWith('.json')?JSON.parse(await readFile(path.join(root,filename),'utf8')):require('dotenv').parse(await readFile(path.join(root,filename)));
  function collect(object){for(const [key,value] of Object.entries(object||{})){if(value&&typeof value==='object')collect(value);else if(typeof value==='string'&&/password|secret|key|database_url/i.test(key)&&value.length>=12)localSecrets.push(value);}}collect(values);
 }catch(error){if(error.code!=='ENOENT')throw error;}}
 const manifest=[];
 async function include(relative) {
  const original=path.join(root,relative),info=await lstat(original);
  if(info.isSymbolicLink())throw Error('Link simbolico nao permitido no pacote.');
  if(info.isDirectory()) {for(const entry of await readdir(original)) if(!skip.has(entry)&&!['credentials.json','google-services.json','GoogleService-Info.plist'].includes(entry)&&(!entry.startsWith('.env')||entry==='.env.example')&&!/\.(log|tsbuildinfo|license|pem|key|pfx|p8|p12|jks|keystore|mobileprovision|bak|dump)$/i.test(entry))await include(path.join(relative,entry));return;}
  if(!info.isFile())return;
  const target=path.join(stage,relative);await mkdir(path.dirname(target),{recursive:true});await copyFile(original,target);
  const content=(await readFile(target)).toString('utf8');assert.ok(!localSecrets.some(secret=>content.includes(secret)),'Possivel segredo local no pacote: '+relative);
  manifest.push({path:relative.split(path.sep).join('/'),bytes:info.size,sha256:createHash('sha256').update(await readFile(target)).digest('hex')});
 }
 for(const entry of ['apps','packages','infra','scripts','docs','.github','package.json','package-lock.json','README.md','.gitignore','.env.example','IBIAPINA_CIPTEA_PROJETO_V3_PERMISSOES (1).md']) {
  try {await lstat(path.join(root,entry));}catch(error){if(error.code==='ENOENT')continue;throw error;}await include(entry);
 }
 manifest.sort((a,b)=>a.path.localeCompare(b.path));
 assert.ok(!manifest.some(f=>f.path.split('/').some(p=>p.startsWith('.env')&&p!=='.env.example')));
 await writeFile(path.join(stage,'MANIFEST.json'),JSON.stringify({createdAt:new Date().toISOString(),status:'HOMOLOGACAO_LOCAL_NAO_PUBLICADO',containsDatabase:false,containsCredentials:false,files:manifest},null,2));
 const filename='sistema-ceara-'+new Date().toISOString().replace(/[:.]/g,'-')+'.tar.gz',archive=path.join(output,filename);
 const packed=spawnSync('tar',['-czf',archive,'-C',stage,'.'],{encoding:'utf8',windowsHide:true});assert.equal(packed.status,0,'Falha ao criar pacote');
 const restored=path.join(root,'tmp','verify-transfer-'+randomUUID());await mkdir(restored);
 const extracted=spawnSync('tar',['-xzf',archive,'-C',restored],{encoding:'utf8',windowsHide:true});assert.equal(extracted.status,0,'Falha ao conferir pacote');
 for(const file of manifest)assert.equal(createHash('sha256').update(await readFile(path.join(restored,file.path))).digest('hex'),file.sha256,'Integridade: '+file.path);
 const sha256=createHash('sha256').update(await readFile(archive)).digest('hex');await writeFile(archive+'.sha256',sha256+'  '+filename+'\n');
 console.log('Pacote criado e extraido novamente: '+manifest.length+' arquivos com SHA-256 conferidos. Sem banco, anexos ou .env.\n'+archive);
}
main().catch(error=>{console.error('Empacotamento falhou:',error.message);process.exitCode=1;});
