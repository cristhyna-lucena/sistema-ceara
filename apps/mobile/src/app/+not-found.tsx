import { Link } from 'expo-router';
import { Text, View } from 'react-native';
import { styles } from '../components/ui';
export default function NotFound(){return <View style={styles.center}><Text style={styles.heading}>Tela não encontrada</Text><Link href="/" style={styles.link}>Voltar ao início</Link></View>;}
