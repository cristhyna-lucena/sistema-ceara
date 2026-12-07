const statusLabels={DRAFT:'Rascunho',SUBMITTED:'Enviada',IN_REVIEW:'Em análise',NEEDS_COMPLEMENT:'Aguardando complemento',APPROVED:'Aprovada · emissão pendente',REJECTED:'Não aprovada',ISSUED:'Emitida'};
const scanLabels={QUARANTINED:'Em verificação de segurança',CLEAN:'Arquivo conferido',INFECTED:'Arquivo bloqueado',ERROR:'Verificação indisponível'};
function assetError(asset,type){
 if(!type)return 'Escolha o tipo do documento.';
 if(!['application/pdf','image/jpeg','image/png'].includes(asset.mime)||!type.allowedMimes.includes(asset.mime))return 'Selecione um PDF, JPEG ou PNG permitido para este documento.';
 if(!Number.isFinite(asset.size)||asset.size<=0||asset.size>Math.min(type.maxBytes,20*1024*1024))return 'O arquivo está vazio ou excede o limite deste documento.';
 return '';
}
function canSend(app,types){return ['DRAFT','NEEDS_COMPLEMENT'].includes(app.status)&&app.sensitiveDataAvailable!==false&&types.filter(t=>t.required).every(t=>app.documents?.some(d=>d.documentTypeId===t.id))&&!!app.documents?.length&&app.documents.every(d=>d.scanStatus==='CLEAN');}
function createApplicationActions(client){return {
 create:(beneficiaryId,key)=>client.request('/applications',{method:'POST',body:{beneficiaryId},key}),
 async attach(applicationId,documentTypeId,fileId){
  const app=await client.request('/applications/'+applicationId);
  if(app.documents?.some(d=>d.documentTypeId===documentTypeId&&d.fileId===fileId))return app;
  try{await client.request('/applications/'+applicationId+'/documents',{method:'POST',body:{version:app.version,documentTypeId,fileId}});}
  catch(error){if(error.status!==409&&error.status!==0)throw error;const current=await client.request('/applications/'+applicationId);if(!current.documents?.some(d=>d.documentTypeId===documentTypeId&&d.fileId===fileId))throw error;return current;}
  return client.request('/applications/'+applicationId);
 },
 send:(app,key,response)=>client.request('/applications/'+app.id+(app.status==='NEEDS_COMPLEMENT'?'/complement':'/submit'),{method:'POST',key,body:{version:app.version,...(app.status==='NEEDS_COMPLEMENT'?{response:(response||'').trim()}:{})}}),
};}
module.exports={statusLabels,scanLabels,assetError,canSend,createApplicationActions};
