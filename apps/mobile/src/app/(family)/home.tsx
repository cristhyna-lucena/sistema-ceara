import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useSession } from '../../session/provider';
import { Brand, Button, Card, colors, Message, styles } from '../../components/ui';
type Application={id:string;protocol:string|null;status:string};
const labels:Record<string,string>={DRAFT:'Rascunho',SUBMITTED:'Enviada',IN_REVIEW:'Em análise',NEEDS_COMPLEMENT:'Aguardando complemento',APPROVED:'Aprovada · emissão pendente',REJECTED:'Não aprovada',ISSUED:'Emitida'};
export default function Home(){
 const session=useSession(),[rows,setRows]=useState<Application[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const canList=session.identity?.permissions.grants.some(g=>g.code==='applications.list'&&g.scope==='OWN');
 const query=useCallback(()=>canList?session.client.request<Application[]>('/applications?limit=5'):Promise.resolve([]),[canList,session.client]);
 const load=useCallback(async()=>{
  setLoading(true);setError('');setRows([]);
  try{setRows(await query());}catch(e){setError((e as Error).message);}finally{setLoading(false);}
 },[query]);
 useEffect(()=>{let active=true;query().then(value=>{if(active)setRows(value);}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[query]);
 return <SafeAreaView style={styles.screen} edges={['top','left','right']}><ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.green}/>}>
  <Brand/><View style={{gap:10}}><Text style={styles.eyebrow}>SEU ESPAÇO DE ACOMPANHAMENTO</Text><Text accessibilityRole="header" style={styles.title}>Olá, {session.identity?.user.name.split(' ')[0]}.</Text><Text style={styles.body}>Acompanhe os primeiros passos da sua família, com segurança.</Text></View>
  {session.notice?<Message>{session.notice}</Message>:null}
  {session.identity?.permissions.grants.some(g=>g.code==='notifications.list'&&g.scope==='OWN')&&<Button title="Minhas notificações" secondary onPress={()=>router.push('/notifications')}/>}
  <Card style={{backgroundColor:colors.pale}}><Text style={styles.heading}>Uma carteirinha.{ '\n' }Um caminho de cuidado.</Text><Text style={styles.body}>Sua conta é a mesma no aplicativo e no portal. Os pedidos autorizados aparecem aqui.</Text></Card>
  {session.identity?.permissions.grants.some(g=>['beneficiaries.list','beneficiaries.create'].includes(g.code)&&g.scope==='OWN')&&<Button title="Meus beneficiários" onPress={()=>router.push('/beneficiaries')}/>}
  <Text accessibilityRole="header" style={styles.heading}>Solicitações recentes</Text>
  {error?<><Message error>{error}</Message><Button title="Tentar novamente" onPress={load} secondary/></>:loading?<ActivityIndicator accessibilityLabel="Buscando solicitações" color={colors.green}/>:!canList?<Message>Seu perfil ainda não permite consultar solicitações. Procure a equipe de atendimento.</Message>:rows.length?rows.map(row=><Card key={row.id}><Text style={styles.heading}>{row.protocol||'Pedido em rascunho'}</Text><Text style={styles.body}>{labels[row.status]||'Em acompanhamento'}</Text>{session.identity?.permissions.grants.some(g=>g.code==='applications.view'&&g.scope==='OWN')&&<Button title="Acompanhar pedido" secondary onPress={()=>router.push({pathname:'/applications/[id]',params:{id:row.id}})}/>}</Card>):<Card><Text style={styles.heading}>Seu primeiro pedido começa pelo cadastro.</Text><Text style={styles.body}>Cadastre a pessoa beneficiária e abra a aba Solicitações para criar o pedido e organizar os documentos.</Text></Card>}
  <Text style={styles.small}>Cadastre beneficiários, organize os documentos e acompanhe seus pedidos pelo aplicativo.</Text>
 </ScrollView></SafeAreaView>;
}
