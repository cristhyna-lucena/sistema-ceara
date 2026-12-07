import { useEffect, useRef, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { usePreventRemove } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { File, Paths } from 'expo-file-system';
import type {DocumentType,UploadedDocument} from '@ciptea/contracts';
import {Button,Card,colors,Message,styles} from '../../components/ui';
import {useSession} from '../../session/provider';
import {assetError,createApplicationActions,type SelectedAsset} from './model';
import {createDocumentForm} from './upload-form';
type UploadProps={types:DocumentType[];onChanged():Promise<void>;onBusy(value:boolean):void;attach(typeId:string,fileId:string):Promise<unknown>;heading?:string;description?:string};
export function ApplicationUpload({applicationId,...props}:{applicationId:string;types:DocumentType[];onChanged():Promise<void>;onBusy(value:boolean):void}){const session=useSession();return <DocumentUpload {...props} attach={(typeId,fileId)=>createApplicationActions(session.client).attach(applicationId,typeId,fileId)}/>;}
export function DocumentUpload({types,onChanged,onBusy,attach,heading='Foto e documentos',description='Escolha o tipo cadastrado pela equipe e selecione o arquivo correspondente.'}:UploadProps){
 const session=useSession(),[chosen,setChosen]=useState(''),[asset,setAsset]=useState<SelectedAsset|null>(null),[pending,setPending]=useState<{fileId:string;typeId:string}|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[success,setSuccess]=useState('');
 const alive=useRef(true),owned=useRef(new Set<string>()),working=useRef(false);
 const type=types.find(t=>t.id===chosen);

 const cleanup=()=>{for(const uri of owned.current){try{if(uri.startsWith(Paths.cache.uri)){const file=new File(uri);if(file.exists)file.delete();}}catch{}}owned.current.clear();};
 useEffect(()=>{alive.current=true;const files=owned.current;return()=>{alive.current=false;for(const uri of files){try{if(uri.startsWith(Paths.cache.uri)){const file=new File(uri);if(file.exists)file.delete();}}catch{}}files.clear();};},[]);
 usePreventRemove(busy&&!!session.identity,()=>Alert.alert('Envio em andamento','Aguarde a conclusão antes de sair desta tela.'));
 async function choose(photo:boolean){
  if(working.current||pending)return;
  working.current=true;setBusy(true);onBusy(true);setError('');setSuccess('');
  try{
   if(!type)throw Error('Escolha o tipo do documento.');
   let selected:SelectedAsset;
   if(photo){
    if(!type.allowedMimes.includes('image/jpeg'))throw Error('Este documento não permite fotos em JPEG. Selecione um arquivo compatível.');
    const result=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],allowsMultipleSelection:false,quality:1});if(result.canceled)return;
    const original=result.assets[0];if(original.uri.startsWith(Paths.cache.uri))owned.current.add(original.uri);const context=ImageManipulator.manipulate(original.uri);
    const scale=Math.min(1,1800/Math.max(original.width,original.height));
    if(scale<1)context.resize({width:Math.round(original.width*scale),height:Math.round(original.height*scale)});
    const rendered=await context.renderAsync(),converted=await rendered.saveAsync({format:SaveFormat.JPEG,compress:.9});
    owned.current.add(converted.uri);const file=new File(converted.uri);
    selected={uri:converted.uri,name:'foto.jpg',mime:'image/jpeg',size:file.size};
   }else{
    const result=await DocumentPicker.getDocumentAsync({type:type.allowedMimes,multiple:false,copyToCacheDirectory:true});if(result.canceled)return;
    const picked=result.assets[0];owned.current.add(picked.uri);
    const extension=picked.name.split('.').pop()?.toLowerCase()||'',fallback:Record<string,string>={pdf:'application/pdf',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png'};
    selected={uri:picked.uri,name:picked.name,mime:picked.mimeType||fallback[extension]||'',size:picked.size??new File(picked.uri).size};
   }
   const invalid=assetError(selected,type);if(invalid)throw Error(invalid);
   if(alive.current)setAsset(selected);
  }catch(e){if(alive.current)setError((e as Error).message);}finally{working.current=false;if(alive.current){setBusy(false);onBusy(false);}else cleanup();}
 }
 async function upload(){
  if(working.current)return;working.current=true;setBusy(true);onBusy(true);setError('');setSuccess('');
  try{
   let next=pending;
   if(!next){
    if(!asset)throw Error('Selecione um arquivo ou uma foto.');const invalid=assetError(asset,type);if(invalid)throw Error(invalid);
    const file=new File(asset.uri);
    const form=createDocumentForm(file,type!.id);
    const uploaded=await session.client.request<UploadedDocument>('/files',{method:'POST',multipart:true,body:form});
    next={fileId:uploaded.id,typeId:type!.id};if(alive.current)setPending(next);
   }
   await attach(next.typeId,next.fileId);
   cleanup();if(alive.current){setAsset(null);setPending(null);setSuccess('Documento anexado. Aguarde a verificação de segurança antes de enviar o pedido.');await onChanged();}
  }catch(e){if(alive.current)setError((e as Error).message);}finally{working.current=false;if(alive.current){setBusy(false);onBusy(false);}else cleanup();}
 }
 return <Card><Text accessibilityRole="header" style={styles.heading}>{heading}</Text><Text style={styles.body}>{description}</Text>
  {error?<Message error>{error}</Message>:null}{success?<Message>{success}</Message>:null}
  {!types.length?<Message>A lista de documentos ainda não está disponível. Procure a equipe responsável.</Message>:<>
   <View style={{gap:10}}>{types.map(item=><Pressable key={item.id} accessibilityRole="radio" accessibilityState={{checked:item.id===chosen,disabled:busy||!!pending}} disabled={busy||!!pending} onPress={()=>{cleanup();setChosen(item.id);setAsset(null);setError('');}} style={[styles.input,{borderColor:chosen===item.id?colors.green:colors.line}]}><Text style={styles.body}>{chosen===item.id?'● ':'○ '}{item.label}{item.required?' · obrigatório':''}</Text></Pressable>)}</View>
   {type&&<Text style={styles.small}>Permitidos: {type.allowedMimes.join(', ')}. Limite: {(type.maxBytes/1024/1024).toFixed(1)} MB.</Text>}
   {type&&!pending&&<><Button title="Escolher arquivo" secondary disabled={busy} onPress={()=>choose(false)}/>{type.allowedMimes.includes('image/jpeg')&&<Button title="Escolher foto da galeria" secondary disabled={busy} onPress={()=>choose(true)}/>}</>}
   {asset&&<Text style={styles.body}>Selecionado: {asset.name} · {(asset.size/1024).toFixed(0)} KB</Text>}
   {(asset||pending)&&<Button title={pending?'Concluir anexação':'Enviar documento'} busy={busy} onPress={upload}/>}
   {pending&&<Button title="Selecionar outro documento" secondary disabled={busy} onPress={()=>{cleanup();setPending(null);setAsset(null);setError('');}}/>}
  </>}
 </Card>;
}
