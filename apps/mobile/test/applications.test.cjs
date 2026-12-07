const test=require('node:test'),assert=require('node:assert/strict');
const {assetError,canSend,createApplicationActions}=require('../src/features/applications/model');
test('arquivo e tamanho devem corresponder ao tipo; quarentena bloqueia envio',()=>{
 const type={id:'type',allowedMimes:['application/pdf'],maxBytes:100,required:true};
 assert.equal(assetError({mime:'application/pdf',size:90},type),'');
 assert.ok(assetError({mime:'image/jpeg',size:90},type));assert.ok(assetError({mime:'application/pdf',size:101},type));assert.ok(assetError({mime:'application/pdf',size:0},type));
 const app={status:'DRAFT',documents:[{documentTypeId:'type',scanStatus:'QUARANTINED'}]};assert.equal(canSend(app,[type]),false);app.documents[0].scanStatus='CLEAN';assert.equal(canSend(app,[type]),true);assert.equal(canSend({...app,sensitiveDataAvailable:false},[type]),false);assert.equal(canSend({...app,status:'SUBMITTED'},[type]),false);
});
test('anexacao nao reenvia arquivo e reconcilia resposta perdida pelo ID anexado',async()=>{
 let changed=false;const client={request:async(path,options)=>{if(options){changed=true;const error=Error('Rede interrompida');error.status=0;throw error;}return {version:1,documents:changed?[{documentTypeId:'type',fileId:'file'}]:[]};}};
 const result=await createApplicationActions(client).attach('app','type','file');assert.equal(result.documents[0].fileId,'file');
});
test('rascunho e complementacao usam endpoint, versao e chave corretos',async()=>{
 const calls=[],client={request:async(path,options)=>{calls.push({path,options});return {};}};const actions=createApplicationActions(client);
 await actions.create('person','create-key');await actions.send({id:'app',status:'DRAFT',version:2},'send-key');await actions.send({id:'app',status:'NEEDS_COMPLEMENT',version:4},'reply-key',' Resposta ');
 assert.equal(calls[0].options.key,'create-key');assert.equal(calls[1].path,'/applications/app/submit');assert.deepEqual(calls[2].options.body,{version:4,response:'Resposta'});assert.equal(calls[2].options.key,'reply-key');
});
test('gateway limita anexos a multipart e rotas de familia, sem downloads ou analise',()=>{
 const {allowedRoute}=require('../../../scripts/mobile-demo-gateway.cjs'),id='12345678-1234-4234-8234-123456789012';
 for(const [method,path]of[['POST','/files'],['GET','/document-types'],['GET','/files/'+id],['POST','/applications/'+id+'/documents'],['POST','/applications/'+id+'/complement'],['POST','/applications/'+id+'/submit'],['GET','/applications/'+id+'/history']])assert.equal(allowedRoute(method,path),true);
 for(const [method,path]of[['GET','/files/'+id+'/download'],['POST','/admin/applications/'+id+'/approve'],['GET','/admin/settings'],['POST','/files/'+id+'/scan']])assert.equal(allowedRoute(method,path),false);
});
