import {useEffect,useRef,useState} from 'react';
import {router,usePreventRemove} from 'expo-router';
import {Alert,Text,TextInput} from 'react-native';
import {randomUUID} from 'expo-crypto';
import {useSession} from '../../session/provider';
import {Button,Card,Message,styles} from '../../components/ui';
export function LifecycleRequest({id}:{id:string}){
 const session=useSession(),[options,setOptions]=useState({renew:false,reissue:false}),[kind,setKind]=useState<'renew'|'reissue'|null>(null),[reason,setReason]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[created,setCreated]=useState('');
 const working=useRef(false),command=useRef<{body:string;key:string}|null>(null);
 useEffect(()=>{let active=true;session.client.request<typeof options>('/cards/'+id+'/lifecycle-options').then(value=>{if(active)setOptions(value);}).catch(()=>{});return()=>{active=false;};},[id,session.client]);
 usePreventRemove(busy&&!!session.identity,()=>Alert.alert('Aguarde','A solicitação está sendo preparada.'));
 async function submit(){if(working.current||!kind)return;if(reason.trim().length<10){setError('Descreva o motivo com pelo menos 10 caracteres.');return;}const body=JSON.stringify({reason:reason.trim()});if(command.current?.body!==kind+body)command.current={body:kind+body,key:randomUUID()};working.current=true;setBusy(true);setError('');try{const result=await session.client.request<{id:string}>('/cards/'+id+'/'+kind,{method:'POST',body:JSON.parse(body),key:command.current.key});setCreated(result.id);setReason('');setKind(null);}catch(e){setError((e as Error).message);}finally{working.current=false;setBusy(false);}}
 if(created)return <Card><Message>Rascunho criado. Anexe os documentos e envie para análise. A carteira atual será substituída somente após a nova emissão.</Message><Button title="Continuar solicitação" onPress={()=>router.push({pathname:'/applications/[id]',params:{id:created}})}/></Card>;
 if(!options.renew&&!options.reissue)return null;
 return <Card><Text style={styles.heading}>Renovação e segunda via</Text><Text style={styles.small}>A solicitação exige documentos e análise da equipe. Não emite uma carteira automaticamente.</Text>{error?<Message error>{error}</Message>:null}{kind?<><Text style={styles.label}>{kind==='renew'?'Motivo da renovação':'Motivo da segunda via'}</Text><TextInput accessibilityLabel="Motivo da solicitação" style={styles.input} value={reason} onChangeText={setReason} multiline maxLength={1000} editable={!busy}/><Button title="Criar solicitação" busy={busy} onPress={()=>submit()}/><Button title="Cancelar" secondary disabled={busy} onPress={()=>{setKind(null);setReason('');setError('');}}/></>:<>{options.renew&&<Button title="Solicitar renovação" secondary onPress={()=>setKind('renew')}/>} {options.reissue&&<Button title="Solicitar segunda via" secondary onPress={()=>setKind('reissue')}/>}</>}</Card>;
}
