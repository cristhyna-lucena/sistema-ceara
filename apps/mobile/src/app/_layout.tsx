import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SessionProvider, useSession } from '../session/provider';
import { Brand, colors, Message, styles } from '../components/ui';
import {PushObserver} from '../features/push';
function Navigation(){
 const session=useSession();
 if(session.configurationError)return <View style={styles.center}><Brand/><Text style={styles.heading}>Conexão em preparação</Text><Message>{session.configurationError}</Message><Text style={styles.body}>O endereço de teste será configurado antes de abrir o aplicativo no seu aparelho.</Text></View>;
 const covered=session.loading||session.privateScreen;
 return <View style={{flex:1}}><View style={{flex:1,opacity:covered?0:1}} pointerEvents={covered?'none':'auto'} accessibilityElementsHidden={covered} importantForAccessibility={covered?'no-hide-descendants':'auto'}><Stack screenOptions={{headerShown:false}}>
  <Stack.Protected guard={!session.identity}><Stack.Screen name="index"/></Stack.Protected>
  <Stack.Screen name="access-link"/><Stack.Screen name="recover-access"/>
  <Stack.Protected guard={!!session.identity}><Stack.Screen name="(family)"/><Stack.Screen name="notifications"/></Stack.Protected>
 </Stack></View>{covered&&<View style={[styles.center,{position:'absolute',top:0,right:0,bottom:0,left:0}]}><Brand/>{session.loading&&<ActivityIndicator accessibilityLabel="Conferindo seu acesso" color={colors.green}/>}</View>}</View>;
}
export default function Layout(){return <SafeAreaProvider><SessionProvider><StatusBar style="dark"/><Navigation/><PushObserver/></SessionProvider></SafeAreaProvider>;}
