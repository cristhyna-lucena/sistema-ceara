import { useCallback, useState } from 'react';
import { router,useFocusEffect, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { BeneficiaryDetail } from '@ciptea/contracts';
import { Button, Card, colors, Message, styles } from '../../../components/ui';
import { useSession } from '../../../session/provider';
import { linkLabels } from '../../../features/beneficiaries/form';
import {EvidenceUpload} from '../../../features/beneficiaries/evidence-upload';
export default function Detail(){
 const {id}=useLocalSearchParams<{id:string}>(),session=useSession(),[person,setPerson]=useState<BeneficiaryDetail|null>(null),[error,setError]=useState(''),[loading,setLoading]=useState(true);
 const canView=session.identity?.permissions.grants.some(g=>g.code==='beneficiaries.view'&&g.scope==='OWN');
 const query=useCallback(()=>canView&&/^[0-9a-f-]{36}$/i.test(id||'')?session.client.request<BeneficiaryDetail>('/beneficiaries/'+id):Promise.reject(new Error('Cadastro não disponível para este acesso.')),[id,canView,session.client]);
 useFocusEffect(useCallback(()=>{
  let active=true;
  const result=query();
  result.then(value=>{if(active){setPerson(value);setError('');}}).catch(e=>{if(active){setPerson(null);setError(e.message);}}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};
 },[query]));
 async function retry(){setLoading(true);try{setPerson(await query());setError('');}catch(e){setPerson(null);setError((e as Error).message);}finally{setLoading(false);}}
 return <SafeAreaView style={styles.screen} edges={['left','right']}><ScrollView contentContainerStyle={styles.content}>{loading?<ActivityIndicator accessibilityLabel="Carregando cadastro" color={colors.green}/>:error?<><Message error>{error}</Message><Button title="Tentar novamente" secondary onPress={retry}/></>:person?.sensitiveDataAvailable===false?<Message>Seu perfil não permite consultar os dados pessoais deste cadastro.</Message>:person?<>
  <Text accessibilityRole="header" style={styles.title}>{person.fullName}</Text>{person.links?.map(link=><Message key={link.id}>{linkLabels[link.status]}</Message>)}
  <Card>{[['Nascimento',person.birthDate?.split('-').reverse().join('/')],['Nome social',person.socialName],['CPF',person.cpf],['Contato',person.phone]].filter(([,value])=>value).map(([label,value])=><View key={label}><Text style={styles.small}>{label}</Text><Text selectable style={styles.body}>{value}</Text></View>)}</Card>
  {person.address&&<Card><Text style={styles.heading}>Endereço</Text><Text selectable style={styles.body}>{[person.address.street,person.address.number,person.address.district,person.address.city,person.address.state,person.address.postalCode,person.address.complement].filter(Boolean).join(' · ')}</Text></Card>}
  {session.identity?.permissions.grants.some(g=>g.code==='beneficiaries.edit'&&g.scope==='OWN')&&<Button title="Editar cadastro" onPress={()=>router.push({pathname:'/beneficiaries/edit',params:{id:person.id}})}/>}
  <EvidenceUpload person={person} onChanged={retry}/>
  <Text style={styles.small}>Correções de identidade já verificada exigem conferência da equipe. Envie o comprovante do vínculo nesta tela e os documentos do pedido pela aba Solicitações.</Text>
 </>:null}</ScrollView></SafeAreaView>;
}
