'use client';
import {useEffect} from 'react';
import type {BeneficiaryDetail} from '@ciptea/contracts';
import {createEvidenceActions} from '@ciptea/api-client';
import {api} from '../lib/api';
import {useResource} from '../lib/resource';
import {useSession} from './session';
import {Message} from './ui';
import {Upload} from './upload';
const labels:Record<string,string>={CLEAN:'Verificação de segurança concluída',QUARANTINED:'Em verificação de segurança',INFECTED:'Arquivo bloqueado',ERROR:'Verificação indisponível'};
export function LinkEvidence({person,onChanged}:{person:BeneficiaryDetail;onChanged():void}){
 const session=useSession(),link=person.links?.[0],fileId=link?.evidenceFileId,canView=session.has('files.view');
 const file=useResource<{id:string;scanStatus:string}>('/files/'+fileId,!!fileId&&canView),actions=createEvidenceActions<BeneficiaryDetail>({request:api});
 useEffect(()=>{if(file.data?.scanStatus!=='QUARANTINED')return;const timer=setInterval(()=>file.reload(),5000);return()=>clearInterval(timer);},[file.data?.scanStatus,fileId]);
 if(!link)return null;
 return <><section className="card"><h2>Comprovante do vínculo</h2><p>{fileId?'Há um comprovante anexado.':'Anexe o comprovante indicado pela equipe para conferência de sua identidade e vínculo.'}</p>{file.error&&<Message error>{file.error}</Message>}{fileId&&canView&&<Message>{file.data?.id===fileId?labels[file.data.scanStatus]:'Consultando a verificação de segurança do arquivo.'}</Message>}<p>A verificação do arquivo não aprova o vínculo. A decisão será registrada pela equipe autorizada.</p><button className="text-button" onClick={onChanged}>Atualizar conferência</button></section>
 {link.status==='PENDING'&&['links.create','files.upload','document_types.list'].every(session.has)?<Upload label={fileId?'Atualizar comprovante do vínculo':'Enviar comprovante do vínculo'} onUploaded={async file=>{await actions.attach(person.id,link.kind,file.id);onChanged();}}/>:link.status==='PENDING'?<Message>Seu perfil não permite enviar este comprovante. Procure a equipe de atendimento.</Message>:<Message>Alterações no comprovante de um vínculo já decidido precisam de atendimento da equipe responsável.</Message>}
 </>;
}
