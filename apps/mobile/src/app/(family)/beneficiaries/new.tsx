import { useRef, useState, type ComponentRef } from 'react';
import { router, usePreventRemove } from 'expo-router';
import { randomUUID } from 'expo-crypto';
import { Alert, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { CreatedBeneficiary } from '@ciptea/contracts';
import { Button, Card, colors, Message, styles } from '../../../components/ui';
import { useSession } from '../../../session/provider';
import { beneficiaryInput, blankForm, type BeneficiaryForm } from '../../../features/beneficiaries/form';
export default function NewBeneficiary(){
 const session=useSession(),[form,setForm]=useState(blankForm),[errors,setErrors]=useState<Partial<Record<keyof BeneficiaryForm,string>>>({}),[error,setError]=useState(''),[busy,setBusy]=useState(false),[optional,setOptional]=useState(false),[created,setCreated]=useState<CreatedBeneficiary|null>(null);
 const sending=useRef(false),command=useRef<{signature:string;key:string}|null>(null),scroll=useRef<ComponentRef<typeof ScrollView>>(null);
 const canCreate=session.identity?.permissions.grants.some(g=>g.code==='beneficiaries.create'&&g.scope==='OWN');
 const dirty=JSON.stringify(form)!==JSON.stringify(blankForm());
 usePreventRemove(dirty&&!created&&!!session.identity,({repeat})=>{if(sending.current){Alert.alert('Salvando cadastro','Aguarde a conclusão antes de sair.');return;}Alert.alert('Sair do cadastro?','Os dados ainda não salvos serão descartados.',[{text:'Continuar preenchendo',style:'cancel'},{text:'Descartar',style:'destructive',onPress:()=>{setForm(blankForm());repeat();}}]);});
 function update(key:keyof BeneficiaryForm,value:string){if(key==='birthDate'){const digits=value.replace(/\D/g,'').slice(0,8);value=digits.slice(0,2)+(digits.length>2?'/'+digits.slice(2,4):'')+(digits.length>4?'/'+digits.slice(4):'');}setForm(previous=>({...previous,[key]:value}));setErrors(previous=>({...previous,[key]:undefined}));setError('');}
 async function submit(){
  if(sending.current)return;const checked=beneficiaryInput(form);setErrors(checked.errors);setError('');
  if(Object.keys(checked.errors).length){setError('Revise os campos destacados antes de salvar.');if(Object.keys(checked.errors).some(key=>['phone','street','number','district','city','state','postalCode','complement'].includes(key)))setOptional(true);scroll.current?.scrollTo({y:0,animated:true});return;}
  const signature=JSON.stringify(checked.body);if(command.current?.signature!==signature)command.current={signature,key:randomUUID()};
  sending.current=true;setBusy(true);Keyboard.dismiss();
  try{const result=await session.client.request<CreatedBeneficiary>('/beneficiaries',{method:'POST',body:checked.body,key:command.current!.key});command.current=null;setCreated(result);setForm(blankForm());}
  catch(e){setError((e as Error).message);scroll.current?.scrollTo({y:0,animated:true});}finally{sending.current=false;setBusy(false);}
 }
 const input=(key:Exclude<keyof BeneficiaryForm,'kind'>,label:string,options:{maxLength?:number;keyboardType?:'default'|'number-pad'|'phone-pad';placeholder?:string;autoCapitalize?:'words'|'characters'|'none'}={})=><View key={key}><Text style={styles.label}>{label}</Text><TextInput accessibilityLabel={label} accessibilityHint={errors[key]} style={[styles.input,errors[key]&&{borderColor:colors.error}]} value={form[key]} onChangeText={value=>update(key,value)} editable={!busy} autoCorrect={false} maxLength={options.maxLength||160} keyboardType={options.keyboardType||'default'} placeholder={options.placeholder} autoCapitalize={options.autoCapitalize||'words'}/>{errors[key]&&<Text accessibilityRole="alert" style={{color:colors.error,marginTop:6}}>{errors[key]}</Text>}</View>;
 if(!canCreate)return <View style={styles.center}><Message>Seu perfil não permite cadastrar beneficiários.</Message></View>;
 if(created)return <View style={styles.center}><Text accessibilityRole="header" style={styles.title}>Cadastro salvo.</Text><Message>O vínculo está aguardando conferência da equipe. O cadastro não libera automaticamente documentos ou dados de outras pessoas.</Message><Button title="Ver beneficiários" onPress={()=>router.replace('/beneficiaries')}/></View>;
 return <SafeAreaView style={styles.screen} edges={['left','right']}><KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':'height'} keyboardVerticalOffset={95}><ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
  <Text style={styles.body}>Informe os dados da pessoa beneficiária. A equipe municipal conferirá sua identidade e o vínculo.</Text>{error&&<Message error>{error}</Message>}
  <Card><Text accessibilityRole="header" style={styles.heading}>Identificação</Text><View style={{gap:10}}><Text style={styles.label}>Este cadastro é para</Text>{([['SELF','Mim'],['RESPONSIBLE','Uma pessoa sob minha responsabilidade']] as const).map(([kind,label])=><Pressable key={kind} accessibilityRole="radio" accessibilityState={{checked:form.kind===kind,disabled:busy}} disabled={busy} onPress={()=>update('kind',kind)} style={[styles.input,{borderColor:form.kind===kind?colors.green:colors.line,backgroundColor:form.kind===kind?colors.pale:'#fff'}]}><Text style={styles.body}>{form.kind===kind?'● ':'○ '}{label}</Text></Pressable>)}</View>
  {input('fullName','Nome completo')}{input('birthDate','Data de nascimento',{placeholder:'DD/MM/AAAA',keyboardType:'number-pad',maxLength:10})}
  <Text style={styles.small}>Digite a data no formato dia/mês/ano, por exemplo 15/03/2014.</Text>{input('cpf','CPF, se exigido',{keyboardType:'number-pad',maxLength:14})}{input('socialName','Nome social, opcional')}
  </Card>
  <Button title={optional?'Ocultar contato e endereço':'Adicionar contato e endereço, opcionais'} secondary onPress={()=>setOptional(!optional)} disabled={busy}/>
  {optional&&<Card><Text accessibilityRole="header" style={styles.heading}>Contato e endereço</Text>{input('phone','Telefone de contato',{keyboardType:'phone-pad',maxLength:30})}{input('street','Logradouro')}{input('number','Número',{maxLength:30})}{input('district','Bairro',{maxLength:100})}{input('city','Cidade',{maxLength:100})}{input('state','UF',{maxLength:2,autoCapitalize:'characters'})}{input('postalCode','CEP',{maxLength:9,keyboardType:'number-pad'})}{input('complement','Complemento')}</Card>}
  <Button title="Salvar cadastro" busy={busy} onPress={submit}/><Text style={styles.small}>Depois de salvar, abra o cadastro para enviar o comprovante do vínculo. Os documentos do pedido ficam na aba Solicitações. Use somente dados fictícios neste ambiente de teste.</Text>
 </ScrollView></KeyboardAvoidingView></SafeAreaView>;
}
