// Creates reviewable public association files locally. No hosting or store action.
const fs=require('node:fs'),path=require('node:path');
const {nativeLinks}=require('../apps/mobile/src/release/native-links');
try{
 const links=nativeLinks(process.env);if(!links)throw Error('NATIVE_LINKS_ENABLED=true e dados oficiais são necessários. Nenhum arquivo publicado.');
 const synthetic=process.argv.includes('--synthetic');
 const directory=path.join(__dirname,'../output/mobile',synthetic?'native-links-synthetic':'native-links','.well-known');fs.mkdirSync(directory,{recursive:true});
 fs.writeFileSync(path.join(directory,'apple-app-site-association'),JSON.stringify(links.apple,null,2));fs.writeFileSync(path.join(directory,'assetlinks.json'),JSON.stringify(links.android,null,2));
 fs.writeFileSync(path.join(directory,'../preparacao.json'),JSON.stringify({host:links.host,synthetic,generatedAt:new Date().toISOString(),published:false,signedBuildGenerated:false},null,2));
 console.log((synthetic?'ENSAIO SINTETICO: ':'')+'Arquivos públicos de associação preparados em output/mobile/native-links; não publicados.');
}catch(e){console.error(e.message);process.exitCode=1;}
