import {useState} from 'react';
import {router} from 'expo-router';
import {KeyboardAvoidingView,Platform,ScrollView,Text,TextInput} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useSession} from '../session/provider';
import {Brand,Button,Message,styles} from '../components/ui';
export default function Recover(){
 const session=useSession(),[email,setEmail]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[sent,setSent]=useState(false);
 async function send(){if(busy)return;if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())){setError('Informe seu e-mail.');return;}setBusy(true);setError('');try{await session.client.publicRequest('/auth/forgot-password',{email:email.trim().toLowerCase()});setSent(true);setEmail('');}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
 return <SafeAreaView style={styles.screen}><KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':'height'}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}><Brand/><Text style={styles.title}>Recuperar acesso</Text>{error?<Message error>{error}</Message>:null}{sent?<><Message>Se os dados permitirem, enviaremos as instruções por e-mail. Confira também a pasta de spam.</Message><Button title="Já recebi o link" onPress={()=>router.replace('/access-link')}/></>:<><Text style={styles.body}>Informe o e-mail da sua conta para solicitar um link de redefinição de senha.</Text><TextInput style={styles.input} accessibilityLabel="E-mail da conta" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} maxLength={254} editable={!busy}/><Button title="Enviar instruções" busy={busy} onPress={()=>send()}/></>}<Button title="Voltar" secondary disabled={busy} onPress={()=>router.replace(session.identity?'/home':'/')}/></ScrollView></KeyboardAvoidingView></SafeAreaView>;
}
