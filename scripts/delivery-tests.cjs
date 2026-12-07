// Serial integration checks: no shared ports/Prisma migrations overlap.
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process');
const root=path.resolve(__dirname,'..'),out=path.join(root,'output','entrega','suite-'+new Date().toISOString().replace(/[:.]/g,'-'));
const stages=[
 ['usuarios','users-integration.cjs',{USERS_BROWSER:'1'}],['http','integration.cjs',{}],['antivirus','antivirus-integration.cjs',{}],
 ['mfa','mfa-recovery-integration.cjs',{}],['suporte','assisted-integration.cjs',{}],
 ['relatorios','reports-integration.cjs',{}],['familia-mobile','family-mobile-integration.cjs',{}],
 ['comprovantes-mobile','mobile-applications-integration.cjs',{LINK_EVIDENCE_BROWSER:'1'}],
 ['vinculos','link-review-integration.cjs',{LINK_REVIEW_BROWSER:'1'}],
 ['documentos-emissao','issuance-settings-integration.cjs',{SETTINGS_BROWSER:'1'}],
 ['modelos-legais','publication-integration.cjs',{PUBLICATION_BROWSER:'1'}],
 ['operacao-carteiras','card-operations-integration.cjs',{CARD_OPERATIONS_BROWSER:'1'}],
 ['jornada-portal','portal-flow-integration.cjs',{}],['emissao-real','cards-integration.cjs',{}],['restauracao','backup-restore-test.cjs',{}],
];
async function main(){fs.mkdirSync(out,{recursive:true});const results=[];
 const only=process.env.DELIVERY_ONLY?.split(',').filter(Boolean);if(only?.some(name=>!stages.some(stage=>stage[0]===name)))throw Error('Etapa de teste desconhecida.');
 for(const [name,script,env] of stages.filter(stage=>!only||only.includes(stage[0]))){
  console.log('INICIANDO '+name);const started=new Date(),log=fs.openSync(path.join(out,name+'.log'),'w');
  const code=await new Promise((resolve,reject)=>{const child=spawn(process.execPath,[path.join(root,'scripts',script)],{cwd:root,env:{...process.env,...env},stdio:['ignore',log,log],windowsHide:true});child.once('error',reject);child.once('exit',resolve);}).finally(()=>fs.closeSync(log));
  results.push({name,script,startedAt:started.toISOString(),durationSeconds:Math.round((Date.now()-started)/1000),exitCode:code,passed:code===0});
  fs.writeFileSync(path.join(out,'resultados.json'),JSON.stringify({status:'EM_EXECUCAO',results},null,2));console.log((code===0?'APROVADO ':'FALHOU ')+name);
 }
 const passed=results.every(r=>r.passed);fs.writeFileSync(path.join(out,'resultados.json'),JSON.stringify({status:passed?'APROVADO':'CORRECAO_NECESSARIA',results},null,2));console.log('RELATORIO '+path.join(out,'resultados.json'));if(!passed)process.exitCode=1;
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
