import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import type { User, Permissions } from '@ciptea/contracts';
import { createSessionClient, SessionError, validateApiUrl } from './client';

type Identity = { user: User; permissions: Permissions };
type Client = ReturnType<typeof createSessionClient>;
type Session = {
  identity: Identity | null; loading: boolean; privateScreen: boolean; notice: string; configurationError: string;
  login(email: string,password: string): Promise<void>; logout(): Promise<void>; refresh(): Promise<void>; client: Client;
};
const Context = createContext<Session | null>(null);
const key = 'ciptea.family.refresh.v1';
let baseUrl = '', configurationError = '';
try { baseUrl = validateApiUrl(process.env.EXPO_PUBLIC_API_URL || '',__DEV__); }
catch(error) { configurationError = (error as Error).message; }
if (Platform.OS === 'web') configurationError = 'Este aplicativo é destinado ao iPhone e Android. Use o portal para acessar pelo navegador.';

export function SessionProvider({children}:{children:ReactNode}) {
  const [identity,setIdentity] = useState<Identity | null>(null), [loading,setLoading] = useState(!configurationError);
  const [privateScreen,setPrivateScreen] = useState(AppState.currentState !== 'active'), [notice,setNotice] = useState('');
  const revision = useRef(0), identityRef = useRef<Identity | null>(null);
  const [client] = useState(() => createSessionClient({baseUrl,store:{
    get:()=>SecureStore.getItemAsync(key),
    set:value=>SecureStore.setItemAsync(key,value,{keychainAccessible:SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY}),
    remove:()=>SecureStore.deleteItemAsync(key),
  },onSessionLost:()=>{identityRef.current=null;setIdentity(null);}}));
  const readIdentity = useCallback(async () => {
    const [user,permissions] = await Promise.all([client.request<User>('/me'),client.request<Permissions>('/me/permissions')]);
    if (user.context !== 'CITIZEN' || permissions.assisted || permissions.grants.some(g=>g.scope!=='OWN')) {
      await client.logout(); throw new SessionError('Use uma conta de família para acessar este aplicativo.',403);
    }
    return {user,permissions};
  },[client]);
  const refresh = useCallback(async () => {
    const expected=revision.current;
    const data=await readIdentity();
    if(expected===revision.current){identityRef.current=data;setIdentity(data);setNotice('');}
  },[readIdentity]);
  useEffect(()=>{
    let active=true;
    if(configurationError)return;
    (async()=>{
      try { if(await client.restore()){const data=await readIdentity();if(active){identityRef.current=data;setIdentity(data);}} }
      catch(error){if(active)setNotice((error as Error).message);}
      finally{if(active)setLoading(false);}
    })();
    return()=>{active=false;};
  },[client,readIdentity]);
  useEffect(()=>{
    const subscription=AppState.addEventListener('change',state=>{
      setPrivateScreen(state!=='active');
      if(state==='active'&&identityRef.current){
        setLoading(true);refresh().catch(error=>setNotice((error as Error).message)).finally(()=>setLoading(false));
      }
    });return()=>subscription.remove();
  },[refresh]);
  async function login(email:string,password:string){
    const expected=++revision.current;setNotice('');
    await client.login(email,password);
    try{const data=await readIdentity();if(expected===revision.current){identityRef.current=data;setIdentity(data);}}
    catch(error){await client.clear();throw error;}
  }
  async function logout(){revision.current++;identityRef.current=null;setIdentity(null);setNotice('');try{await client.logout();}catch(error){setNotice((error as Error).message);}}
  return <Context.Provider value={{identity,loading,privateScreen,notice,configurationError,client,login,logout,refresh}}>{children}</Context.Provider>;
}
export function useSession(){const value=useContext(Context);if(!value)throw new Error('Sessão indisponível.');return value;}
