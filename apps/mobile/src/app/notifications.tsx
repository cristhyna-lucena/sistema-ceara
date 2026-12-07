import {useCallback,useRef,useState} from 'react';
import {router,useFocusEffect} from 'expo-router';
import {ActivityIndicator,RefreshControl,ScrollView,Text} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import type {NotificationSummary} from '@ciptea/contracts';
import {Brand,Button,Card,colors,Message,styles} from '../components/ui';
import {useSession} from '../session/provider';
export default function Notifications(){
 const session=useSession(),[rows,setRows]=useState<NotificationSummary[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[page,setPage]=useState(1),[more,setMore]=useState(false),[marking,setMarking]=useState('');
 const generation=useRef(0),working=useRef(false),reading=useRef(false);
 const has=(code:string)=>session.identity?.permissions.grants.some(g=>g.code===code&&g.scope==='OWN');
 const canList=has('notifications.list'),canRead=has('notifications.mark_read'),canOpen=has('applications.view');
 const query=useCallback((number:number)=>canList?session.client.request<NotificationSummary[]>('/notifications?limit=20&page='+number):Promise.resolve([]),[session.client,canList]);
 useFocusEffect(useCallback(()=>{const expected=++generation.current;setLoading(true);setError('');setRows([]);query(1).then(value=>{if(generation.current===expected){setRows(value);setPage(1);setMore(value.length===20);}}).catch(e=>{if(generation.current===expected)setError(e.message);}).finally(()=>{if(generation.current===expected)setLoading(false);});return()=>{generation.current++;};},[query]));
 async function load(next=1){if(working.current||loading)return;working.current=true;const expected=generation.current;setLoading(true);setError('');try{const value=await query(next);if(generation.current!==expected)return;setRows(old=>next===1?value:[...old,...value.filter(item=>!old.some(o=>o.id===item.id))]);setPage(next);setMore(value.length===20);}catch(e){if(generation.current===expected){setError((e as Error).message);setRows([]);}}finally{working.current=false;if(generation.current===expected)setLoading(false);}}
 async function mark(row:NotificationSummary){if(reading.current||!canRead)return;reading.current=true;const expected=generation.current;setMarking(row.id);setError('');try{await session.client.request('/notifications/'+row.id+'/read',{method:'PATCH'});if(generation.current===expected)setRows(old=>old.map(item=>item.id===row.id?{...item,readAt:item.readAt||new Date().toISOString()}:item));}catch(e){if(generation.current===expected)setError((e as Error).message);}finally{reading.current=false;setMarking('');}}
 return <SafeAreaView style={styles.screen} edges={['top','left','right']}><ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={loading} onRefresh={()=>load()} tintColor={colors.green}/>}><Brand/><Button title="Voltar ao início" secondary onPress={()=>router.replace('/home')}/><Text accessibilityRole="header" style={styles.title}>Notificações</Text><Text style={styles.body}>Acompanhe os avisos da sua conta. Puxe a tela para atualizar.</Text>
 {error?<><Message error>{error}</Message><Button title="Tentar novamente" secondary onPress={()=>load()}/></>:null}
 {!canList?<Message>Seu perfil não permite consultar notificações.</Message>:loading&&!rows.length?<ActivityIndicator accessibilityLabel="Buscando notificações" color={colors.green}/>:rows.map(row=><Card key={row.id}><Text style={styles.eyebrow}>{row.readAt?'LIDA':'NÃO LIDA'}</Text><Text style={styles.heading}>{row.title}</Text><Text style={styles.body}>{row.body}</Text><Text style={styles.small}>{new Date(row.createdAt).toLocaleString('pt-BR',{timeZone:'America/Fortaleza'})}</Text>{row.applicationId&&canOpen&&<Button title="Acompanhar solicitação" secondary onPress={()=>router.push({pathname:'/applications/[id]',params:{id:row.applicationId!}})}/>} {!row.readAt&&canRead&&<Button title="Marcar como lida" busy={marking===row.id} disabled={!!marking} secondary onPress={()=>mark(row)}/>}</Card>)}
 {canList&&!loading&&!error&&!rows.length&&<Message>Você ainda não tem notificações. Os avisos de acompanhamento aparecerão aqui.</Message>}{more&&<Button title="Carregar mais" busy={loading} secondary onPress={()=>load(page+1)}/>}
 </ScrollView></SafeAreaView>;
}
