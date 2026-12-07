import {useEffect,useState} from 'react';
import {Platform,Text} from 'react-native';
import Constants from 'expo-constants';
import {router} from 'expo-router';
import {useSession} from '../session/provider';
import {Button,Card,Message,styles} from '../components/ui';
const isGo=Constants.executionEnvironment==='storeClient';
type Native=typeof import('expo-notifications');
function native():Native{
 if(isGo)throw Error('Os alertas remotos serão testados na versão própria instalada.');
 // Load only in a standalone/development build: Expo Go does not provide remote push.
 // eslint-disable-next-line @typescript-eslint/no-require-imports
 return require('expo-notifications') as Native;
}
const project=()=>Constants.expoConfig?.extra?.eas?.projectId as string|undefined;
async function register(client:ReturnType<typeof useSession>['client'],ask:boolean){
 const n=native(),projectId=project();if(!projectId)throw Error('Alertas aguardam configuração do ambiente.');
 if(Platform.OS==='android')await n.setNotificationChannelAsync('account-updates',{name:'Atualizações da conta',importance:n.AndroidImportance.DEFAULT});
 let permission=await n.getPermissionsAsync();if(!permission.granted&&ask)permission=await n.requestPermissionsAsync();
 if(!permission.granted){await client.request('/mobile/push',{method:'DELETE'});throw Error('Permita notificações nos ajustes do aparelho para receber alertas.');}
 const token=(await n.getExpoPushTokenAsync({projectId})).data;
 await client.request('/mobile/push',{method:'POST',body:{token,projectId,platform:Platform.OS==='ios'?'IOS':'ANDROID',refresh:!ask}});
}
export function PushObserver(){
 const session=useSession();
 useEffect(()=>{
  if(isGo||!session.identity)return;
  const n=native();let active=true;
  // Only navigate to the authenticated inbox; never execute URLs received in a push.
  const open=()=>{if(active){n.clearLastNotificationResponse();router.push('/notifications');}};
  const tap=n.addNotificationResponseReceivedListener(open);
  if(n.getLastNotificationResponse())open();
  n.setNotificationHandler({handleNotification:async()=>({shouldPlaySound:false,shouldSetBadge:false,shouldShowBanner:false,shouldShowList:false})});
  const rotation=n.addPushTokenListener(()=>{if(active)void session.client.request<{registered:boolean}>('/mobile/push').then(status=>status.registered?register(session.client,false):undefined).catch(()=>{});});
  // Reconcile on login and foreground identity refresh, without asking permission automatically.
  void session.client.request<{registered:boolean}>('/mobile/push').then(status=>active&&status.registered?register(session.client,false):undefined).catch(()=>{});
  return()=>{active=false;tap.remove();rotation.remove();};
 },[session.identity,session.client]);
 return null;
}
export function PushSettings(){
 const session=useSession(),[registered,setRegistered]=useState(false),[configured,setConfigured]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 useEffect(()=>{let active=true;if(!isGo)session.client.request<{registered:boolean;configured:boolean}>('/mobile/push').then(value=>{if(active){setRegistered(value.registered);setConfigured(value.configured);}}).catch(e=>{if(active)setError(e.message);});return()=>{active=false;};},[session.client]);
 async function change(){if(busy)return;setBusy(true);setError('');try{if(registered){await session.client.request('/mobile/push',{method:'DELETE'});setRegistered(false);}else{await register(session.client,true);setRegistered(true);}}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
 return <Card><Text style={styles.heading}>Alertas no celular</Text><Text style={styles.body}>{isGo?'Os avisos continuam disponíveis em Minhas notificações. Os alertas com o aplicativo fechado serão ativados na versão própria instalada.':registered?'Alertas ativados para esta sessão neste aparelho.':'Receba um aviso quando houver atualizações. Os detalhes ficam dentro da sua conta.'}</Text>{error?<Message error>{error}</Message>:null}{!isGo&&(configured||registered)?<Button title={registered?'Desativar alertas neste aparelho':'Ativar alertas neste aparelho'} busy={busy} secondary onPress={()=>change()}/>:!isGo?<Message>Os alertas aguardam configuração do ambiente.</Message>:null}</Card>;
}
