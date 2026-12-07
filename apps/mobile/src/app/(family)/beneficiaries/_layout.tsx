import { Stack } from 'expo-router';
import { colors } from '../../../components/ui';
export default function Layout(){return <Stack screenOptions={{headerTintColor:colors.green,headerStyle:{backgroundColor:colors.background},headerBackButtonDisplayMode:'minimal',headerShadowVisible:false,contentStyle:{backgroundColor:colors.background}}}>
 <Stack.Screen name="index" options={{headerShown:false}}/>
 <Stack.Screen name="new" options={{title:'Novo beneficiário',gestureEnabled:false}}/>
 <Stack.Screen name="[id]" options={{title:'Beneficiário'}}/>
 <Stack.Screen name="edit" options={{title:'Editar beneficiário',gestureEnabled:false}}/>
 </Stack>;}
