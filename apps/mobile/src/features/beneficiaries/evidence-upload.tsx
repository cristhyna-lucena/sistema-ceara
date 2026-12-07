import {useCallback,useEffect,useState} from 'react';
import {useFocusEffect} from 'expo-router';
import {Text} from 'react-native';
import type {BeneficiaryDetail,DocumentType,ScanStatus} from '@ciptea/contracts';
import {useSession} from '../../session/provider';
import {Button,Card,Message,styles} from '../../components/ui';
import {DocumentUpload} from '../applications/upload';
import {scanLabels} from '../applications/model';
import {createEvidenceActions} from './evidence';
export function EvidenceUpload({person,onChanged}:{person:BeneficiaryDetail;onChanged():Promise<void>}){
 const session=useSession(),[types,setTypes]=useState<DocumentType[]>([]),[error,setError]=useState(''),[file,setFile]=useState<{id:string;scanStatus:ScanStatus}|null>(null),[busy,setBusy]=useState(false);
 const has=(code:string)=>session.identity?.permissions.grants.some(g=>g.code===code&&g.scope==='OWN'),link=person.links?.[0],fileId=link?.evidenceFileId,canUpload=has('links.create')&&has('files.upload')&&has('document_types.list');
 useEffect(()=>{let active=true;if(canUpload)session.client.request<DocumentType[]>('/document-types').then(value=>{if(active)setTypes(value);}).catch(e=>{if(active)setError(e.message);});return()=>{active=false;};},[session.client,canUpload]);
 const canView=has('files.view');
 useFocusEffect(useCallback(()=>{let active=true,timer:ReturnType<typeof setTimeout>|undefined;async function poll(){if(!fileId||!canView)return;try{const value=await session.client.request<{id:string;scanStatus:ScanStatus}>('/files/'+fileId);if(active){setFile(value);if(value.scanStatus==='QUARANTINED')timer=setTimeout(poll,5000);}}catch(e){if(active)setError((e as Error).message);}}void poll();return()=>{active=false;if(timer)clearTimeout(timer);};},[fileId,canView,session.client]));
 if(!link)return null;
 return <><Card><Text accessibilityRole="header" style={styles.heading}>Comprovante do vínculo</Text>{error?<Message error>{error}</Message>:null}<Text style={styles.body}>{fileId?'Há um comprovante anexado.':'Anexe o documento que comprova sua identidade e o vínculo com esta pessoa.'}</Text>{fileId&&canView&&<Message>{file?.id===fileId?scanLabels[file.scanStatus]:'Consultando a verificação de segurança do arquivo.'}</Message>}<Text style={styles.small}>A verificação do arquivo não aprova o vínculo. A equipe fará a conferência dos documentos.</Text><Button title="Atualizar conferência" secondary disabled={busy} onPress={()=>onChanged()}/></Card>
 {link.status==='PENDING'&&canUpload?<DocumentUpload heading={fileId?'Atualizar comprovante do vínculo':'Enviar comprovante do vínculo'} description="Selecione o tipo indicado pela equipe e anexe o comprovante. O vínculo continua aguardando conferência." types={types} onBusy={setBusy} onChanged={onChanged} attach={(_typeId,id)=>createEvidenceActions(session.client).attach(person.id,link.kind,id)}/>:link.status==='PENDING'?<Message>Seu perfil não permite enviar o comprovante. Procure a equipe de atendimento.</Message>:<Message>Alterações no comprovante de um vínculo já decidido precisam de atendimento da equipe responsável.</Message>}
 </>;
}
