// Read-only readiness report. Never loads private .env files or prints variable values.
const fs=require('node:fs'),path=require('node:path');
function releaseChecks(env,eas){
 let secure=false;try{const url=new URL(env.EXPO_PUBLIC_API_URL);secure=url.protocol==='https:'&&!url.username&&!url.password&&!url.search&&!url.hash&&!['localhost','127.0.0.1','::1'].includes(url.hostname);}catch{}
 const identifier=value=>!!value&&/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*){2,}$/i.test(value)&&!/(^|\.)(dev|test|example)(\.|$)/i.test(value);
 return [
  ['API HTTPS configurada (alcance e homologacao verificados separadamente)',secure],
  ['Identificador Android oficial',identifier(env.ANDROID_PACKAGE)],
  ['Identificador iOS oficial',identifier(env.IOS_BUNDLE_IDENTIFIER)],
  ['Projeto Expo/EAS vinculado',/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(env.EXPO_PROJECT_ID||'')],
  ['Perfil Android final em AAB',eas.build?.production?.android?.buildType==='app-bundle'],
 ];
}
if(require.main===module){
 const root=path.resolve(__dirname,'..'),eas=JSON.parse(fs.readFileSync(path.join(root,'apps/mobile/eas.json'),'utf8'));
 const checks=releaseChecks(process.env,eas),ready=checks.every(([,ok])=>ok);
 const report={status:ready?'CONFIGURACAO_PRESENTE_HOMOLOGACAO_PENDENTE':'CONFIGURACAO_PENDENTE',checks:checks.map(([item,ok])=>({item,ok})),manual:['API atualmente bloqueia modo production ate homologacao municipal.','Assinatura Apple Developer e provisionamento iOS serao tratados pela cliente com o gestor.','Estrutura de push implementada; configuracao FCM/APNs/Expo e validacao real em build proprio pendentes.','Identidade visual oficial, acessibilidade e testes fisicos finais pendentes.'],signedBuildGenerated:false,published:false};
 fs.mkdirSync(path.join(root,'output/mobile'),{recursive:true});fs.writeFileSync(path.join(root,'output/mobile/distribution-readiness.json'),JSON.stringify(report,null,2));
 for(const {item,ok} of report.checks)console.log((ok?'OK: ':'PENDENTE: ')+item);
 console.log('Relatorio: output/mobile/distribution-readiness.json. Nao executa build, upload ou publicacao.');
 if(!ready)process.exitCode=1;
}
module.exports={releaseChecks};
