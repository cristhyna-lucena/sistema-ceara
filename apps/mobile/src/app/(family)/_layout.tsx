import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { colors, styles } from '../../components/ui';
import { useSession } from '../../session/provider';
export const unstable_settings={anchor:'home'};
export default function FamilyLayout(){const session=useSession();const people=session.identity?.permissions.grants.some(g=>['beneficiaries.list','beneficiaries.create'].includes(g.code)&&g.scope==='OWN');return <Tabs backBehavior="initialRoute" screenOptions={{headerShown:false,tabBarActiveTintColor:colors.green,tabBarInactiveTintColor:colors.muted,tabBarStyle:{backgroundColor:'#fff',borderTopColor:colors.line},tabBarLabelStyle:{fontSize:13}}}>
 <Tabs.Screen name="home" options={{title:'Início',tabBarIcon:({color})=><Text style={[styles.tabIcon,{color}]}>⌂</Text>}}/>
 <Tabs.Screen name="beneficiaries" options={{title:'Beneficiários',href:people?undefined:null,tabBarIcon:({color})=><Text style={[styles.tabIcon,{color}]}>♧</Text>}}/>
 <Tabs.Screen name="applications" options={{title:'Solicitações',href:session.identity?.permissions.grants.some(g=>['applications.list','applications.create'].includes(g.code)&&g.scope==='OWN')?undefined:null,tabBarIcon:({color})=><Text style={[styles.tabIcon,{color}]}>▤</Text>}}/>
 <Tabs.Screen name="cards" options={{title:'Carteiras',href:session.identity?.permissions.grants.some(g=>g.code==='cards.list'&&g.scope==='OWN')?undefined:null,tabBarIcon:({color})=><Text style={[styles.tabIcon,{color}]}>▣</Text>}}/>
 <Tabs.Screen name="account" options={{title:'Minha conta',tabBarIcon:({color})=><Text style={[styles.tabIcon,{color}]}>○</Text>}}/>
 </Tabs>;}
