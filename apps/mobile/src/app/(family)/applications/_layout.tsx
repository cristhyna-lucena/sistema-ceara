import {Stack} from 'expo-router';
import {colors} from '../../../components/ui';
export default function Layout(){return <Stack screenOptions={{headerTintColor:colors.green,headerStyle:{backgroundColor:colors.background},headerShadowVisible:false,headerBackButtonDisplayMode:'minimal',contentStyle:{backgroundColor:colors.background}}}><Stack.Screen name="index" options={{headerShown:false}}/><Stack.Screen name="new" options={{title:'Nova solicitação'}}/><Stack.Screen name="[id]" options={{title:'Minha solicitação'}}/></Stack>;}
