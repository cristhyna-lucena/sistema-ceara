import {useCallback,useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {router,useFocusEffect,usePreventRemove} from 'expo-router';
import {Alert,KeyboardAvoidingView,Platform,Pressable,ScrollView,Text,TextInput} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {getLink,parseAccessLink,rememberLink,subscribe} from '../features/access-links';
import {useSession} from '../session/provider';
import {Brand,Button,Card,Message,styles} from '../components/ui';
import { legalText } from '../lib/legal-text';
type Legal={id:string;kind:string;content:string;version:number};
export default function AccessLink(){
 const session=useSession(),link=useSyncExternalStore(subscribe,getLink,getLink),[pasted,setPasted]=useState(''),[password,setPassword]=useState(''),[confirmation,setConfirmation]=useState(''),[legal,setLegal]=useState<Legal[]>([]),[accepted,setAccepted]=useState<string[]>([]),[error,setError]=useState(''),[busy,setBusy]=useState(false),[success,setSuccess]=useState('');
 const working=useRef(false);
 usePreventRemove(busy,()=>Alert.alert('Aguarde','A operação de acesso ainda está em andamento.'));
 const held=useRef(link);useEffect(()=>{held.current=link;},[link]);
 useFocusEffect(useCallback(()=>()=>{if(getLink()===held.current)rememberLink(null);},[]));
 // Incoming credentials must discard passwords/acceptances belonging to the previous link.
 // eslint-disable-next-line react-hooks/set-state-in-effect
 useEffect(()=>{setPassword('');setConfirmation('');setAccepted([]);setError('');if(link)setSuccess('');setLegal([]);let active=true;if(link?.mode==='invite')session.client.publicRequest<Legal[]>('/legal/current').then(value=>{if(active)setLegal(value);}).catch(e=>{if(active)setError(e.message);});return()=>{active=false;};},[link,session.client]);
 function leave(){rememberLink(null);setPasted('');setPassword('');setConfirmation('');router.replace(session.identity?'/home':'/');}
 function read(){const value=parseAccessLink(pasted,{webUrl:process.env.EXPO_PUBLIC_WEB_URL||(__DEV__?'http://localhost:3300':undefined),development:__DEV__});setPasted('');if(!value){setError('Link inválido. Copie o endereço completo recebido por e-mail, incluindo a parte após #token=.');return;}rememberLink(value);}
 async function submit(){
  if(working.current||!link||session.identity)return;
  if(link.mode!=='verify'&&(password.length<12||password.length>128||password!==confirmation)){setError('Use uma senha de 12 a 128 caracteres e repita a mesma senha na confirmação.');return;}
  if(link.mode==='invite'&&(legal.length!==2||accepted.length!==2)){setError('Leia e confirme os termos e a privacidade vigentes.');return;}
  working.current=true;setBusy(true);setError('');
  try{const path=link.mode==='invite'?'/auth/accept-family-invite':link.mode==='reset'?'/auth/reset-password':'/auth/verify-email';await session.client.publicRequest(path,{token:link.token,...(link.mode!=='verify'?{password}:{}),...(link.mode==='invite'?{legalVersionIds:accepted}:{})});if(getLink()!==link)return;setPassword('');setConfirmation('');rememberLink(null);setSuccess(link.mode==='verify'?'E-mail confirmado. Você já pode entrar na sua conta.':link.mode==='invite'?'Conta ativada. Entre com seu e-mail e sua senha.':'Senha atualizada. Entre novamente com a nova senha.');}
  catch(e){const failure=e as Error&{status?:number};setError([401,403].includes(failure.status||0)?'Este link é inválido, expirou ou já foi utilizado. Solicite novas instruções.':failure.message);}
  finally{working.current=false;setBusy(false);}
 }
 return <SafeAreaView style={styles.screen}><KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':'height'}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}><Brand/><Text accessibilityRole="header" style={styles.title}>{link?.mode==='invite'?'Ativar conta de família':link?.mode==='reset'?'Definir nova senha':link?.mode==='verify'?'Confirmar e-mail':'Abrir link de acesso'}</Text>{error?<Message error>{error}</Message>:null}{success?<><Message>{success}</Message><Button title="Ir para o acesso" onPress={leave}/></>:session.identity?<><Message>Para usar um link de ativação ou recuperação, saia da conta atual. Nenhuma conta será trocada automaticamente.</Message><Button title="Sair para continuar" onPress={()=>session.logout()}/></>:!link?<><Text style={styles.body}>Cole o link completo recebido por e-mail. O endereço é usado apenas para concluir seu acesso.</Text><TextInput accessibilityLabel="Link completo recebido por e-mail" style={styles.input} value={pasted} onChangeText={setPasted} secureTextEntry autoCapitalize="none" autoCorrect={false} maxLength={2048}/><Button title="Continuar com o link" onPress={read}/><Button title="Solicitar recuperação de senha" secondary onPress={()=>{rememberLink(null);router.replace('/recover-access');}}/></>:<>
 {link.mode!=='verify'&&<Card><Text style={styles.label}>Nova senha</Text><TextInput accessibilityLabel="Nova senha" style={styles.input} value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoCorrect={false} maxLength={128} editable={!busy} textContentType="newPassword"/><Text style={styles.label}>Confirmar nova senha</Text><TextInput accessibilityLabel="Confirmar nova senha" style={styles.input} value={confirmation} onChangeText={setConfirmation} secureTextEntry autoCapitalize="none" autoCorrect={false} maxLength={128} editable={!busy}/><Text style={styles.small}>Use pelo menos 12 caracteres. A redefinição encerra os acessos anteriores da conta.</Text></Card>}
 {link.mode==='invite'&&legal.map(item=><Card key={item.id}><Text style={styles.heading}>{item.kind==='TERMS'?'Termo de adesão':'Política de privacidade'}</Text><Text style={styles.body}>{legalText(item)}</Text><Pressable accessibilityRole="checkbox" accessibilityState={{checked:accepted.includes(item.id),disabled:busy}} disabled={busy} onPress={()=>setAccepted(old=>old.includes(item.id)?old.filter(id=>id!==item.id):[...old,item.id])}><Text style={styles.link}>{accepted.includes(item.id)?'☑':'☐'} {item.kind==='TERMS'?'Li e aceito o termo de adesão.':'Li e tomei ciência da política de privacidade.'}</Text></Pressable></Card>)}
 <Button title={link.mode==='verify'?'Confirmar meu e-mail':link.mode==='invite'?'Ativar minha conta':'Salvar nova senha'} busy={busy} onPress={()=>submit()}/>
 </>}<Button title="Voltar" secondary disabled={busy} onPress={leave}/></ScrollView></KeyboardAvoidingView></SafeAreaView>;
}
