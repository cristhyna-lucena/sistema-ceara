import {useCallback,useState} from 'react';
import {router,useFocusEffect} from 'expo-router';
import {ActivityIndicator,RefreshControl,ScrollView,Text} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import type {ApplicationSummary} from '@ciptea/contracts';
import {Brand,Button,Card,colors,Message,styles} from '../../../components/ui';
import {useSession} from '../../../session/provider';
import {statusLabels} from '../../../features/applications/model';
export default function Applications(){
 const session=useSession(),[rows,setRows]=useState<ApplicationSummary[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[page,setPage]=useState(1),[more,setMore]=useState(false);
 const has=(code:string)=>session.identity?.permissions.grants.some(g=>g.code===code&&g.scope==='OWN');
 const canList=has('applications.list'),canView=has('applications.view'),canCreate=has('applications.create');
 const query=useCallback((number:number)=>canList?session.client.request<ApplicationSummary[]>('/applications?limit=20&page='+number):Promise.resolve([]),[session.client,canList]);
 useFocusEffect(useCallback(()=>{let active=true;query(1).then(value=>{if(active){setRows(value);setPage(1);setMore(value.length===20);setError('');}}).catch(e=>{if(active){setRows([]);setError(e.message);}}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[query]));
 async function load(next=1){if(loading)return;setLoading(true);setError('');try{const value=await query(next);setRows(old=>next===1?value:[...old,...value.filter(item=>!old.some(o=>o.id===item.id))]);setPage(next);setMore(value.length===20);}catch(e){setError((e as Error).message);setRows([]);}finally{setLoading(false);}}
 return <SafeAreaView style={styles.screen} edges={['top','left','right']}><ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={loading} onRefresh={()=>load()} tintColor={colors.green}/>}><Brand/><Text accessibilityRole="header" style={styles.title}>Solicitações</Text>{canCreate&&<Button title="Nova solicitação" onPress={()=>router.push('/applications/new')}/>}
  {error?<><Message error>{error}</Message><Button title="Tentar novamente" secondary onPress={()=>load()}/></>:null}
  {!canList?<Message>Seu perfil não permite listar solicitações.</Message>:loading&&!rows.length?<ActivityIndicator color={colors.green}/>:rows.map(row=><Card key={row.id}><Text style={styles.heading}>{row.protocol||'Pedido em rascunho'}</Text><Text style={styles.body}>{statusLabels[row.status]}</Text>{canView&&<Button title="Acompanhar pedido" secondary onPress={()=>router.push({pathname:'/applications/[id]',params:{id:row.id}})}/>}</Card>)}
  {canList&&!loading&&!error&&!rows.length&&<Message>Você ainda não tem solicitações disponíveis. Cadastre um beneficiário para começar.</Message>}
  {more&&<Button title="Carregar mais" busy={loading} secondary onPress={()=>load(page+1)}/>}
 </ScrollView></SafeAreaView>;
}
