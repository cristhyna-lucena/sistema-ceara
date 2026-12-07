import {useCallback,useRef,useState} from 'react';
import {router,useFocusEffect} from 'expo-router';
import {randomUUID} from 'expo-crypto';
import {ActivityIndicator,ScrollView,Text} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import type {BeneficiarySummary} from '@ciptea/contracts';
import {Button,Card,colors,Message,styles} from '../../../components/ui';
import {useSession} from '../../../session/provider';
import {createApplicationActions} from '../../../features/applications/model';
export default function NewApplication(){
 const session=useSession(),[people,setPeople]=useState<BeneficiarySummary[]>([]),[loading,setLoading]=useState(true),[busy,setBusy]=useState(''),[error,setError]=useState(''),[page,setPage]=useState(1),[more,setMore]=useState(false),commands=useRef(new Map<string,string>()),working=useRef(false);
 const permitted=['applications.create','beneficiaries.list','beneficiaries.view_sensitive'].every(code=>session.identity?.permissions.grants.some(g=>g.code===code&&g.scope==='OWN'));
 const query=useCallback((number:number)=>permitted?session.client.request<BeneficiarySummary[]>('/beneficiaries?limit=20&page='+number):Promise.resolve([]),[session.client,permitted]);
 useFocusEffect(useCallback(()=>{let active=true;query(1).then(value=>{if(active){setPeople(value);setPage(1);setMore(value.length===20);setError('');}}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[query]));
 async function load(){setLoading(true);try{const value=await query(page+1);setPeople(old=>[...old,...value]);setPage(page+1);setMore(value.length===20);}catch(e){setError((e as Error).message);}finally{setLoading(false);}}
 async function create(person:BeneficiarySummary){if(working.current)return;working.current=true;setBusy(person.id);setError('');try{let key=commands.current.get(person.id);if(!key){key=randomUUID();commands.current.set(person.id,key);}const result=await createApplicationActions(session.client).create(person.id,key);router.replace({pathname:'/applications/[id]',params:{id:result.id}});}catch(e){setError((e as Error).message);}finally{working.current=false;setBusy('');}}
 return <SafeAreaView style={styles.screen} edges={['left','right']}><ScrollView contentContainerStyle={styles.content}><Text style={styles.heading}>Para quem é o pedido?</Text><Text style={styles.body}>Os dados do cadastro serão copiados para um rascunho. O envio depende da conferência do vínculo e dos documentos.</Text>{error?<Message error>{error}</Message>:null}{!permitted?<Message>Seu perfil não permite iniciar este pedido.</Message>:<>{people.map(person=><Card key={person.id}><Text style={styles.heading}>{person.displayName}</Text><Button title="Criar rascunho" busy={busy===person.id} disabled={!!busy||loading} onPress={()=>create(person)}/></Card>)}{loading&&<ActivityIndicator color={colors.green}/>} {!loading&&!people.length&&<Button title="Cadastrar beneficiário" onPress={()=>router.replace('/beneficiaries/new')}/>}{more&&<Button title="Carregar mais beneficiários" secondary busy={loading} onPress={load}/>}</>}</ScrollView></SafeAreaView>;
}
