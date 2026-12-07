import { useCallback, useRef, useState } from 'react';
import { useFocusEffect, router } from 'expo-router';
import { ActivityIndicator, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { BeneficiarySummary } from '@ciptea/contracts';
import { Brand, Button, Card, colors, Message, styles } from '../../../components/ui';
import { useSession } from '../../../session/provider';
import { linkLabels } from '../../../features/beneficiaries/form';
export default function Beneficiaries(){
 const session=useSession(),[rows,setRows]=useState<BeneficiarySummary[]>([]),[loading,setLoading]=useState(true),[more,setMore]=useState(false),[error,setError]=useState(''),[page,setPage]=useState(1),[hasMore,setHasMore]=useState(false);
 const revision=useRef(0),busy=useRef(false);
 const has=(code:string)=>session.identity?.permissions.grants.some(g=>g.code===code&&g.scope==='OWN');
 const canList=has('beneficiaries.list'),canView=has('beneficiaries.view'),canCreate=has('beneficiaries.create');
 const query=useCallback((number:number)=>canList?session.client.request<BeneficiarySummary[]>('/beneficiaries?limit=20&page='+number):Promise.resolve([]),[session.client,canList]);
 useFocusEffect(useCallback(()=>{
  const expected=++revision.current;let active=true;
  query(1).then(value=>{if(active&&expected===revision.current){setRows(value);setPage(1);setHasMore(value.length===20);setError('');}}).catch(e=>{if(active&&expected===revision.current){setRows([]);setError(e.message);}}).finally(()=>{if(active&&expected===revision.current){setLoading(false);setMore(false);}});
  return()=>{active=false;revision.current++;};
 },[query]));
 async function load(next=1){if(busy.current)return;busy.current=true;const expected=++revision.current;setError('');if(next===1)setLoading(true);else setMore(true);
  try{const value=await query(next);if(expected===revision.current){setRows(previous=>next===1?value:[...previous,...value.filter(item=>!previous.some(p=>p.id===item.id))]);setPage(next);setHasMore(value.length===20);}}catch(e){if(expected===revision.current){setError((e as Error).message);setRows([]);}}finally{busy.current=false;if(expected===revision.current){setLoading(false);setMore(false);}}
 }
 return <SafeAreaView style={styles.screen} edges={['top','left','right']}><ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={loading} onRefresh={()=>load()} tintColor={colors.green}/>}>
  <Brand/><View style={{gap:10}}><Text style={styles.eyebrow}>SUA FAMÍLIA</Text><Text accessibilityRole="header" style={styles.title}>Beneficiários</Text><Text style={styles.body}>Cadastre você ou uma pessoa sob sua responsabilidade e acompanhe a conferência do vínculo.</Text></View>
  {canCreate&&<Button title="Cadastrar beneficiário" onPress={()=>router.push('/beneficiaries/new')}/>}
  {error?<><Message error>{error}</Message><Button title="Tentar novamente" secondary onPress={()=>load()}/></>:null}
  {!canList?<Message>Seu perfil não permite listar beneficiários.</Message>:loading?<ActivityIndicator color={colors.green} accessibilityLabel="Carregando beneficiários"/>:rows.length?rows.map(person=><Card key={person.id}><Text accessibilityRole="header" style={styles.heading}>{person.displayName}</Text>{person.links.map((link,index)=><Text key={index} style={styles.body}>{linkLabels[link.status]} · {link.kind==='SELF'?'Cadastro próprio':'Responsável'}</Text>)}{canView&&<Button title="Ver cadastro" secondary onPress={()=>router.push({pathname:'/beneficiaries/[id]',params:{id:person.id}})}/>}</Card>):!error?<Card><Text style={styles.heading}>Sua família começa aqui.</Text><Text style={styles.body}>Nenhum beneficiário disponível para esta conta. Um cadastro novo ficará aguardando conferência da equipe.</Text></Card>:null}
  {hasMore&&!error&&<Button title="Carregar mais" onPress={()=>load(page+1)} busy={more} secondary/>}
 </ScrollView></SafeAreaView>;
}
