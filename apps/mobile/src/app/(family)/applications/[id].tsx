import {useCallback,useRef,useState} from 'react';
import {router,useFocusEffect,useLocalSearchParams,usePreventRemove} from 'expo-router';
import {randomUUID} from 'expo-crypto';
import {ActivityIndicator,Alert,KeyboardAvoidingView,Platform,Pressable,RefreshControl,ScrollView,Text,TextInput,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import type {ApplicationDetail,ApplicationHistory,BeneficiaryDetail,DocumentType,LegalVersion} from '@ciptea/contracts';
import {Button,Card,colors,Message,styles} from '../../../components/ui';
import {useSession} from '../../../session/provider';
import {canSend,createApplicationActions,scanLabels,statusLabels} from '../../../features/applications/model';
import {ApplicationUpload} from '../../../features/applications/upload';
import { legalText } from '../../../lib/legal-text';
export default function Application(){
 const {id}=useLocalSearchParams<{id:string}>(),session=useSession();
 const [app,setApp]=useState<ApplicationDetail|null>(null),[types,setTypes]=useState<DocumentType[]>([]),[history,setHistory]=useState<ApplicationHistory[]>([]),[legal,setLegal]=useState<LegalVersion[]>([]),[accepted,setAccepted]=useState<string[]>([]),[expanded,setExpanded]=useState('');
 const [loading,setLoading]=useState(true),[error,setError]=useState(''),[notice,setNotice]=useState(''),[response,setResponse]=useState(''),[busy,setBusy]=useState(false),[uploadBusy,setUploadBusy]=useState(false);
 const working=useRef(false),commands=useRef(new Map<string,string>());
 const grants=session.identity?.permissions.grants;
 const has=useCallback((code:string)=>!!grants?.some(g=>g.code===code&&g.scope==='OWN'),[grants]);
 const editable=!!app&&['DRAFT','NEEDS_COMPLEMENT'].includes(app.status),poll=!!app?.documents?.some(d=>d.scanStatus==='QUARANTINED');
 const query=useCallback(async()=>{
  if(!has('applications.view')||!/^\w{8}(-\w{4}){3}-\w{12}$/.test(id||''))throw Error('Pedido não disponível para este acesso.');
  const [detail,documents,events,versions]=await Promise.all([session.client.request<ApplicationDetail>('/applications/'+id),has('document_types.list')?session.client.request<DocumentType[]>('/document-types'):Promise.resolve([]),has('applications.history')?session.client.request<ApplicationHistory[]>('/applications/'+id+'/history'):Promise.resolve([]),session.client.request<LegalVersion[]>('/legal/current')]);
  return {detail,documents,events,versions};
 },[id,has,session.client]);
 const apply=useCallback((data:Awaited<ReturnType<typeof query>>)=>{setApp(data.detail);setTypes(data.documents);setHistory(data.events);setLegal(data.versions);},[]);
 useFocusEffect(useCallback(()=>{let active=true;const fetchCurrent=()=>query().then(data=>{if(active){apply(data);setError('');}}).catch(e=>{if(active){if([401,403,404].includes(e.status))setApp(null);setError(e.message);}}).finally(()=>{if(active)setLoading(false);});void fetchCurrent();const timer=poll?setInterval(()=>{void fetchCurrent();},5000):undefined;return()=>{active=false;if(timer)clearInterval(timer);};},[query,apply,poll]));
 async function refresh(){setLoading(true);try{apply(await query());setError('');}catch(e){setApp(null);setError((e as Error).message);}finally{setLoading(false);}}
 usePreventRemove((!!response.trim()||busy)&&!!session.identity,({repeat})=>{if(working.current){Alert.alert('Enviando','Aguarde a conclusão.');return;}Alert.alert('Sair da resposta?','O texto ainda não enviado será descartado.',[{text:'Continuar',style:'cancel'},{text:'Descartar',style:'destructive',onPress:()=>{setResponse('');repeat();}}]);});
 async function send(){
  if(!app||working.current||uploadBusy)return;
  if(app.status==='NEEDS_COMPLEMENT'&&!response.trim()){setError('Escreva a resposta solicitada pela equipe.');return;}
  if(legal.length!==2||legal.some(v=>!accepted.includes(v.id))){setError('Leia e confirme os termos e a privacidade vigentes.');return;}
  working.current=true;setBusy(true);setError('');setNotice('');
  try{
   await session.client.request('/legal/acceptances',{method:'POST',body:{legalVersionIds:legal.map(v=>v.id)}});
   const signature=JSON.stringify({id:app.id,status:app.status,version:app.version,response:response.trim()});let key=commands.current.get(signature);if(!key){key=randomUUID();commands.current.set(signature,key);}
   const result=await createApplicationActions(session.client).send(app,key,response);setResponse('');commands.current.clear();await refresh();setNotice('Pedido enviado. Protocolo: '+(result.protocol||'em processamento')+'.');
  }catch(e){setError((e as Error).message);}finally{working.current=false;setBusy(false);}
 }
 async function sync(){if(!app||working.current||uploadBusy)return;working.current=true;setBusy(true);setError('');try{const person=await session.client.request<BeneficiaryDetail>('/beneficiaries/'+app.beneficiaryId);await session.client.request('/applications/'+id,{method:'PATCH',body:{version:app.version,beneficiaryVersion:person.version}});await refresh();setNotice('Dados do rascunho atualizados a partir do cadastro autorizado.');}catch(e){setError((e as Error).message);}finally{working.current=false;setBusy(false);}}
 const allowSend=app?.status==='DRAFT'?has('applications.submit'):has('applications.respond_complement');
 return <SafeAreaView style={styles.screen} edges={['left','right']}><KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':'height'} keyboardVerticalOffset={95}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={loading} onRefresh={refresh} tintColor={colors.green}/>}>
  {error?<><Message error>{error}</Message><Button title="Atualizar pedido" secondary onPress={refresh} disabled={busy||uploadBusy}/></>:null}{notice?<Message>{notice}</Message>:null}
  {loading&&!app?<ActivityIndicator accessibilityLabel="Carregando solicitação" color={colors.green}/>:!has('applications.view')?<Message>Seu perfil não permite consultar este pedido.</Message>:app?<>
   <Text accessibilityRole="header" style={styles.title}>{app.protocol||'Organize seu pedido'}</Text>{app.requestKind&&app.requestKind!=='FIRST'&&<Message>{app.requestKind==='RENEW'?'Solicitação de renovação':'Solicitação de segunda via'}</Message>}<Message>{statusLabels[app.status]}</Message>
   {app.sensitiveDataAvailable===false?<Message>Os detalhes pessoais não estão disponíveis para seu perfil.</Message>:<>
    {app.form&&<Card><Text style={styles.heading}>{app.form.fullName||'Pessoa beneficiária'}</Text>{app.form.birthDate&&<Text style={styles.body}>Nascimento: {app.form.birthDate.split('-').reverse().join('/')}</Text>}<Text style={styles.small}>Dados copiados do cadastro. A equipe verifica identidade, vínculo e documentação antes de concluir a análise.</Text>{app.status==='DRAFT'&&has('applications.edit')&&has('beneficiaries.view')&&<Button title="Atualizar dados do cadastro" secondary onPress={sync} busy={busy} disabled={uploadBusy}/>}</Card>}
    {app.complements?.map(item=><Card key={item.id}><Text style={styles.heading}>Orientações da equipe</Text><Text style={styles.body}>{item.instructions}</Text>{item.items.map((value,index)=><Text key={index} style={styles.body}>• {value}</Text>)}</Card>)}
    <Text accessibilityRole="header" style={styles.heading}>Documentos anexados</Text>
    {app.documents?.length?app.documents.map(document=><Card key={document.documentTypeId}><Text style={styles.heading}>{document.label}</Text><Text style={styles.body}>{scanLabels[document.scanStatus]}</Text><Text style={styles.small}>{document.mime} · {(document.sizeBytes/1024).toFixed(0)} KB</Text></Card>):<Message>Nenhum documento foi anexado a este pedido.</Message>}
    {poll&&<Text style={styles.small}>A verificação é atualizada automaticamente enquanto esta tela estiver aberta.</Text>}
    {editable&&has('applications.edit')&&has('files.upload')&&has('document_types.list')&&<ApplicationUpload applicationId={id} types={types} onChanged={refresh} onBusy={setUploadBusy}/>}
    {editable&&allowSend&&has('legal.accept')&&<Card><Text accessibilityRole="header" style={styles.heading}>{app.status==='NEEDS_COMPLEMENT'?'Responder à complementação':'Enviar para análise'}</Text>
     {app.status==='NEEDS_COMPLEMENT'&&<View><Text style={styles.label}>Sua resposta</Text><TextInput accessibilityLabel="Sua resposta à equipe" style={[styles.input,{minHeight:110,textAlignVertical:'top'}]} multiline maxLength={3000} value={response} onChangeText={setResponse} editable={!busy&&!uploadBusy}/></View>}
     {legal.map(version=><View key={version.id}><Pressable accessibilityRole="button" onPress={()=>setExpanded(expanded===version.id?'':version.id)}><Text style={styles.link}>Ler {version.kind==='TERMS'?'termo de adesão':'política de privacidade'} · versão {version.version}</Text></Pressable>{expanded===version.id&&<Text selectable style={styles.small}>{legalText(version)}</Text>}<Pressable accessibilityRole="checkbox" accessibilityState={{checked:accepted.includes(version.id),disabled:busy||uploadBusy}} disabled={busy||uploadBusy} onPress={()=>setAccepted(old=>old.includes(version.id)?old.filter(v=>v!==version.id):[...old,version.id])} style={[styles.input,{marginTop:10}]}><Text style={styles.body}>{accepted.includes(version.id)?'☑':'☐'} {version.kind==='TERMS'?'Li e aceito o termo de adesão.':'Li e estou ciente da política de privacidade.'}</Text></Pressable></View>)}
     {legal.length!==2&&<Message>Os termos vigentes ainda não foram publicados.</Message>}
     {!canSend(app,types)&&<Message>Anexe os documentos exigidos e aguarde a verificação de segurança. O envio também depende da conferência do vínculo e das regras municipais.</Message>}
     <Button title={app.status==='NEEDS_COMPLEMENT'?'Enviar resposta e documentos':'Enviar solicitação'} onPress={send} busy={busy} disabled={uploadBusy||!canSend(app,types)||legal.length!==2||legal.some(v=>!accepted.includes(v.id))}/>
    </Card>}
   </>}
   {!!history.length&&<Card><Text accessibilityRole="header" style={styles.heading}>Histórico</Text>{history.map(event=><View key={event.id}><Text style={styles.small}>{new Date(event.occurredAt).toLocaleString('pt-BR',{timeZone:'America/Fortaleza'})}</Text><Text style={styles.body}>{statusLabels[event.toStatus]||'Atualização do pedido'}</Text>{event.reason&&<Text style={styles.body}>{event.reason}</Text>}</View>)}</Card>}
   <Button title="Ver todas as solicitações" secondary onPress={()=>router.replace('/applications')} disabled={busy||uploadBusy}/>
  </>:null}
 </ScrollView></KeyboardAvoidingView></SafeAreaView>;
}
