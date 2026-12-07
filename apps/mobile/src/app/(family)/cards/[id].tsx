import {LifecycleRequest} from '../../../features/cards/lifecycle';
import {useCallback,useRef,useState} from 'react';
import {useFocusEffect,useLocalSearchParams,usePreventRemove} from 'expo-router';
import {ActivityIndicator,Image,ScrollView,Text} from 'react-native';
import {File} from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import type {CardSummary} from '@ciptea/contracts';
import {Button,Card,Message,styles} from '../../../components/ui';
import {useSession} from '../../../session/provider';
import {canExport,cardLabels,cardState} from '../../../features/cards/model';
import {temporaryArtifact,removeArtifact} from '../../../features/cards/files';
export default function Detail(){
 const {id}=useLocalSearchParams<{id:string}>(),session=useSession(),[card,setCard]=useState<CardSummary|null>(null),[preview,setPreview]=useState(''),[error,setError]=useState(''),[notice,setNotice]=useState(''),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false);
 const current=useRef(0),image=useRef<File|null>(null),locked=useRef(false);
 const grants=session.identity?.permissions.grants||[],has=(code:string)=>grants.some(g=>g.code===code&&g.scope==='OWN');
 usePreventRemove(busy&&!!session.identity,()=>setNotice('Aguarde a preparação do arquivo ou feche a janela de compartilhamento.'));
 useFocusEffect(useCallback(()=>{const generation=++current.current;setLoading(true);setError('');setCard(null);setPreview('');removeArtifact(image.current);image.current=null;
 session.client.request<CardSummary>('/cards/'+id).then(async value=>{if(current.current!==generation)return;setCard(value);if(cardState(value)==='ACTIVE'&&session.identity?.permissions.grants.some(g=>g.code==='cards.download_image'&&g.scope==='OWN')){
 const file=await temporaryArtifact(await session.client.binary('/cards/'+id+'/image'),'image');if(current.current!==generation){removeArtifact(file);return;}image.current=file;setPreview(file.uri);
 }}).catch(e=>{if(current.current===generation)setError(e.message);}).finally(()=>{if(current.current===generation)setLoading(false);});
 return()=>{current.current++;removeArtifact(image.current);image.current=null;};
 },[id,session.client,session.identity]));
 async function share(kind:'pdf'|'image'){
 if(locked.current)return;locked.current=true;setBusy(true);setError('');setNotice('');const generation=current.current;let file:File|null=null;
 try{if(!canExport(grants,kind))throw Error('Seu perfil não permite compartilhar este formato.');if(!await Sharing.isAvailableAsync())throw Error('O compartilhamento não está disponível neste aparelho.');
 const latest=await session.client.request<CardSummary>('/cards/'+id);if(current.current!==generation)return;setCard(latest);if(cardState(latest)!=='ACTIVE')throw Error('Esta carteira não está disponível para compartilhamento.');
 file=await temporaryArtifact(await session.client.binary('/cards/'+id+'/share/'+kind),kind);if(current.current!==generation)return;
 await Sharing.shareAsync(file.uri,{mimeType:kind==='pdf'?'application/pdf':'image/png',UTI:kind==='pdf'?'com.adobe.pdf':'public.png',dialogTitle:'Salvar ou compartilhar carteira'});
 }catch(e){if(current.current===generation)setError((e as Error).message);}finally{removeArtifact(file);locked.current=false;setBusy(false);}
 }
 return <ScrollView style={styles.screen} contentContainerStyle={styles.content}>{loading&&<ActivityIndicator/>}{error?<Message error>{error}</Message>:null}{notice?<Message>{notice}</Message>:null}{card&&<><Text accessibilityRole="header" style={styles.title}>Minha carteira</Text><Card><Text style={styles.heading}>{card.number}</Text><Text style={styles.body}>{cardLabels[cardState(card)]}</Text>{card.validUntil&&<Text style={styles.body}>Validade: {card.validUntil.slice(0,10).split('-').reverse().join('/')}</Text>}</Card>{preview&&cardState(card)==='ACTIVE'?<Image source={{uri:preview}} accessibilityLabel="Imagem da carteira emitida" style={{width:'100%',aspectRatio:1012/638}} resizeMode="contain"/>:null}{cardState(card)==='ACTIVE'?<><Text style={styles.small}>Escolha onde salvar ou com quem compartilhar. No iPhone, use “Salvar em Arquivos” na janela que será aberta.</Text>{(['pdf','image'] as const).map(kind=>canExport(grants,kind)&&<Button key={kind} title={'Salvar ou compartilhar '+(kind==='pdf'?'PDF':'imagem')} busy={busy} onPress={()=>share(kind)}/>)}</>:<Message>A visualização e o compartilhamento ficam disponíveis quando a carteira está emitida e dentro da validade.</Message>}<LifecycleRequest key={card.id} id={card.id}/>{!has('cards.view')&&<Message>Seu perfil não permite consultar esta carteira.</Message>}</>}</ScrollView>;
}
