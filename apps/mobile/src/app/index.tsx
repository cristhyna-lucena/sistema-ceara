import { useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSession } from '../session/provider';
import { Brand, Button, Card, Message, styles } from '../components/ui';
import {router} from 'expo-router';
export default function Login(){
 const session=useSession(),passwordRef=useRef<ComponentRef<typeof TextInput>>(null);
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[visible,setVisible]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function submit(){
  if(busy)return;
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())||!password){setError('Informe seu e-mail e sua senha.');return;}
  setBusy(true);setError('');
  try{await session.login(email,password);setPassword('');}catch(e){setError((e as Error).message);}finally{setBusy(false);}
 }
 return <SafeAreaView style={styles.screen}><KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':'height'}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content,{flexGrow:1,justifyContent:'center'}]}>
  <Brand/><View style={{gap:12,marginVertical:10}}><Text style={styles.eyebrow}>ÁREA DA FAMÍLIA</Text><Text accessibilityRole="header" style={styles.title}>Cuidado que{ '\n' }acompanha você.</Text><Text style={styles.body}>Acesse com a mesma conta do portal para acompanhar sua família.</Text></View>
  {session.notice?<Message>{session.notice}</Message>:null}
  <Card><Text accessibilityRole="header" style={styles.heading}>Entrar na minha conta</Text>{error?<Message error>{error}</Message>:null}
   <View><Text style={styles.label}>E-mail</Text><TextInput accessibilityLabel="E-mail" testID="login-email" style={styles.input} value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" textContentType="username" returnKeyType="next" onSubmitEditing={()=>passwordRef.current?.focus()} editable={!busy}/></View>
   <View><Text style={styles.label}>Senha</Text><TextInput ref={passwordRef} accessibilityLabel="Senha" testID="login-password" style={styles.input} value={password} onChangeText={setPassword} secureTextEntry={!visible} autoCapitalize="none" autoCorrect={false} autoComplete="current-password" textContentType="password" returnKeyType="go" onSubmitEditing={submit} editable={!busy}/><Pressable accessibilityRole="button" accessibilityLabel={visible?'Ocultar senha':'Mostrar senha'} onPress={()=>setVisible(!visible)}><Text style={styles.link}>{visible?'Ocultar senha':'Mostrar senha'}</Text></Pressable></View>
   <Button title="Entrar" onPress={submit} busy={busy}/>
  </Card>
  <Button title="Esqueci minha senha" secondary onPress={()=>router.push('/recover-access')}/><Button title="Recebi um link de ativação ou recuperação" secondary onPress={()=>router.push('/access-link')}/><Text style={styles.small}>Município de Ibiapina / CE · Acesso da família</Text>
 </ScrollView></KeyboardAvoidingView></SafeAreaView>;
}
