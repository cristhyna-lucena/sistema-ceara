import { Alert, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSession } from '../../session/provider';
import { Brand, Button, Card, styles } from '../../components/ui';
import {PushSettings} from '../../features/push';
export default function Account(){const session=useSession();return <SafeAreaView style={styles.screen} edges={['top','left','right']}><ScrollView contentContainerStyle={styles.content}>
 <Brand/><Text accessibilityRole="header" style={styles.title}>Minha conta</Text>
 <Card><View style={{gap:6}}><Text style={styles.small}>Nome</Text><Text style={styles.heading}>{session.identity?.user.name}</Text></View><View style={{gap:6}}><Text style={styles.small}>E-mail</Text><Text selectable style={styles.body}>{session.identity?.user.email}</Text></View><Text style={styles.small}>Perfil: família / cidadão</Text></Card>
 <PushSettings/>
 <Text style={styles.body}>Ao sair, o acesso salvo será removido deste aparelho. Sua conta continua disponível no portal.</Text>
 <Button title="Sair da conta" secondary onPress={()=>Alert.alert('Sair da conta?','Você precisará entrar novamente neste aparelho.',[{text:'Continuar no aplicativo',style:'cancel'},{text:'Sair',style:'destructive',onPress:()=>{void session.logout();}}])}/>
 </ScrollView></SafeAreaView>;}
