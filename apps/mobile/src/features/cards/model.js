const cardLabels={PREPARING:'Em preparação',GENERATING:'Em emissão',ACTIVE:'Emitida',REVOKED:'Revogada',REPLACED:'Substituída',EXPIRED:'Vencida',UNAVAILABLE:'Validade em conferência'};
function municipalDay(date=new Date()){const parts=new Intl.DateTimeFormat('en',{timeZone:'America/Fortaleza',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date);return ['year','month','day'].map(type=>parts.find(p=>p.type===type).value).join('-');}
function cardState(card,today=municipalDay()){if(card.status!=='ACTIVE')return card.status;const day=card.validUntil?.slice(0,10);if(!day||!/^\d{4}-\d{2}-\d{2}$/.test(day))return 'UNAVAILABLE';return day<today?'EXPIRED':'ACTIVE';}
function canExport(grants,kind){return ['cards.share',kind==='pdf'?'cards.download_pdf':'cards.download_image'].every(code=>grants.some(g=>g.code===code&&g.scope==='OWN'));}
function validateArtifact(data,kind){
 const bytes=data.bytes,mime=kind==='pdf'?'application/pdf':'image/png';
 if(data.mime!==mime||bytes.length<12||bytes.length>20*1024*1024)throw Error('O arquivo recebido não corresponde à carteira solicitada.');
 if(kind==='pdf'){
  if(![37,80,68,70,45].every((b,i)=>bytes[i]===b)||!new TextDecoder().decode(bytes.slice(-1024)).includes('%%EOF'))throw Error('PDF da carteira inválido.');
 }else if(![137,80,78,71,13,10,26,10].every((b,i)=>bytes[i]===b)||![73,69,78,68].every((b,i)=>bytes[bytes.length-8+i]===b))throw Error('Imagem da carteira inválida.');
 return data;
}
module.exports={cardLabels,municipalDay,cardState,canExport,validateArtifact};
