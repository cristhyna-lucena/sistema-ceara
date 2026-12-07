import {useCallback,useRef,useState} from 'react';
import {router,useFocusEffect,useLocalSearchParams,usePreventRemove} from 'expo-router';
import {ActivityIndicator,Alert,Keyboard,KeyboardAvoidingView,Platform,ScrollView,Text,TextInput,View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import type {BeneficiaryDetail} from '@ciptea/contracts';
import {Button,Card,colors,Message,styles} from '../../../components/ui';
import {useSession} from '../../../session/provider';
import {beneficiaryEditInput,blankForm,editForm,type BeneficiaryForm} from '../../../features/beneficiaries/form';
export default function Edit(){
 const {id}=useLocalSearchParams<{id:string}>(),session=useSession();
 const [person,setPerson]=useState<BeneficiaryDetail|null>(null),[form,setForm]=useState(blankForm),[baseline,setBaseline]=useState(blankForm),[errors,setErrors]=useState<Partial<Record<keyof BeneficiaryForm,string>>>({}),[error,setError]=useState(''),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[saved,setSaved]=useState(false),[conflict,setConflict]=useState(false);
 const sending=useRef(false),generation=useRef(0);
 const has=(code:string)=>session.identity?.permissions.grants.some(g=>g.code===code&&g.scope==='OWN');
 const allowed=has('beneficiaries.edit')&&has('beneficiaries.view')&&has('beneficiaries.view_sensitive');
 const dirty=JSON.stringify(form)!==JSON.stringify(baseline),locked=person?.links?.some(link=>link.status==='VERIFIED');
 const load=useCallback(async()=>{
  const expected=++generation.current;setLoading(true);setError('');
  try{if(!allowed||!id)throw Error('Seu perfil não permite editar este cadastro.');const value=await session.client.request<BeneficiaryDetail>('/beneficiaries/'+id);if(generation.current!==expected)return;if(value.sensitiveDataAvailable===false||!value.fullName||!value.birthDate)throw Error('Dados indisponíveis para edição.');const initial=editForm(value);setPerson(value);setForm(initial);setBaseline(initial);setConflict(false);setErrors({});}
  catch(e){if(generation.current===expected){setPerson(null);setError((e as Error).message);}}finally{if(generation.current===expected)setLoading(false);}
 },[allowed,id,session.client]);
 useFocusEffect(useCallback(()=>{void load();return()=>{generation.current++;};},[load]));
 usePreventRemove((dirty||busy)&&!saved&&!!session.identity,({repeat})=>{if(sending.current){Alert.alert('Salvando cadastro','Aguarde a conclusão antes de sair.');return;}Alert.alert('Sair da edição?','As alterações ainda não salvas serão descartadas.',[{text:'Continuar editando',style:'cancel'},{text:'Descartar',style:'destructive',onPress:()=>{setForm(baseline);repeat();}}]);});
 function update(key:keyof BeneficiaryForm,value:string){if(key==='birthDate'){const digits=value.replace(/\D/g,'').slice(0,8);value=digits.slice(0,2)+(digits.length>2?'/'+digits.slice(2,4):'')+(digits.length>4?'/'+digits.slice(4):'');}setForm(old=>({...old,[key]:value}));setErrors(old=>({...old,[key]:undefined}));setError('');}
 async function submit(){
  if(sending.current||!person||!allowed||conflict)return;const result=beneficiaryEditInput(form,person);setErrors(result.errors);setError('');if(Object.keys(result.errors).length){setError('Revise os campos destacados.');return;}if(!result.changed){setError('Nenhuma alteração para salvar.');return;}
  sending.current=true;setBusy(true);Keyboard.dismiss();const expected=generation.current;
  try{await session.client.request('/beneficiaries/'+id,{method:'PATCH',body:result.body});if(generation.current===expected)setSaved(true);}
  catch(e){if(generation.current===expected){const failure=e as Error&{status?:number};setConflict(failure.status===409);setError(failure.status===409?'Este cadastro foi atualizado em outra operação. Recarregue os dados antes de editar novamente.':failure.message);}}finally{sending.current=false;setBusy(false);}
 }
 const input=(key:Exclude<keyof BeneficiaryForm,'kind'>,label:string,maxLength=160,numeric=false)=>{const identity=!!locked&&['fullName','birthDate','cpf'].includes(key);return <View key={key}><Text style={styles.label}>{label}{identity?' (verificado)':''}</Text><TextInput accessibilityLabel={label} accessibilityHint={errors[key]} style={[styles.input,identity&&{backgroundColor:colors.pale},errors[key]&&{borderColor:colors.error}]} value={form[key]} editable={!busy&&!identity&&!conflict} onChangeText={value=>update(key,value)} maxLength={maxLength} autoCorrect={false} keyboardType={numeric?'number-pad':'default'} autoCapitalize={key==='state'?'characters':'words'}/>{errors[key]&&<Text accessibilityRole="alert" style={{color:colors.error}}>{errors[key]}</Text>}</View>;};
 if(saved)return <View style={styles.center}><Text accessibilityRole="header" style={styles.title}>Cadastro atualizado.</Text><Message>As alterações foram salvas. Pedidos já enviados mantêm os dados registrados na solicitação.</Message><Button title="Voltar ao cadastro" onPress={()=>router.back()}/></View>;
 return <SafeAreaView style={styles.screen} edges={['left','right']}><KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':'height'} keyboardVerticalOffset={95}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
 {loading?<ActivityIndicator accessibilityLabel="Carregando cadastro" color={colors.green}/>:null}{error?<Message error>{error}</Message>:null}{!loading&&!person?<Button title="Tentar novamente" secondary onPress={()=>load()}/>:null}
 {!loading&&person&&<><Text style={styles.body}>Atualize os dados necessários. O tipo e a situação do vínculo não são alterados por esta edição.</Text>{locked&&<Message>Nome, nascimento e CPF já verificados exigem correção pela equipe municipal. Contato e endereço podem ser atualizados.</Message>}
 <Card><Text style={styles.heading}>Identificação</Text>{input('fullName','Nome completo')}{input('birthDate','Nascimento — DD/MM/AAAA',10,true)}{input('cpf','CPF',14,true)}{input('socialName','Nome social, opcional')}</Card>
 <Card><Text style={styles.heading}>Contato e endereço</Text>{input('phone','Telefone',30)}{input('street','Logradouro')}{input('number','Número',30)}{input('district','Bairro',100)}{input('city','Cidade',100)}{input('state','UF',2)}{input('postalCode','CEP',9,true)}{input('complement','Complemento')}</Card>
 {conflict?<Button title="Recarregar cadastro" secondary onPress={()=>Alert.alert('Recarregar cadastro?','As alterações digitadas serão descartadas para carregar a versão atual.',[{text:'Continuar aqui',style:'cancel'},{text:'Recarregar',onPress:()=>load()}])}/>:<Button title="Salvar alterações" busy={busy} disabled={!dirty||!allowed} onPress={()=>submit()}/>}
 </>}
 </ScrollView></KeyboardAvoidingView></SafeAreaView>;
}
