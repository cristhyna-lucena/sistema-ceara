import type { ConfigContext, ExpoConfig } from 'expo/config';
import {nativeLinks} from './src/release/native-links';
import { validateApiUrl } from './src/session/client';
export default ({ config }: ConfigContext): ExpoConfig => {
  const variant=process.env.APP_VARIANT||'development';
  const production=variant==='production';
  const api=process.env.EXPO_PUBLIC_API_URL;
  const links=nativeLinks(process.env);
  if(api)validateApiUrl(api,variant==='development');
  if(production){
    if(!api?.startsWith('https://')||!process.env.IOS_BUNDLE_IDENTIFIER||!process.env.ANDROID_PACKAGE)throw new Error('Produção requer API HTTPS e identificadores oficiais iOS/Android.');
  }
  return {
    ...config,name:production?'CIPTEA Ibiapina':'CIPTEA Ibiapina · Teste',slug:'ciptea-ibiapina',version:'0.1.0',scheme:'ciptea-ibiapina',
    platforms:['ios','android'],orientation:'default',userInterfaceStyle:'light',
    ios:{...config.ios,...(links?{associatedDomains:links.associatedDomains}:{}),supportsTablet:true,bundleIdentifier:process.env.IOS_BUNDLE_IDENTIFIER||'br.ibiapina.ciptea.dev',infoPlist:{NSLocalNetworkUsageDescription:'Conectar ao ambiente local de testes da CIPTEA.',NSAppTransportSecurity:variant==='development'?{NSAllowsLocalNetworking:true,NSAllowsArbitraryLoads:true}:{NSAllowsArbitraryLoads:false}}},
    android:{...config.android,...(links?{intentFilters:links.intentFilters}:{}),package:process.env.ANDROID_PACKAGE||'br.ibiapina.ciptea.dev',...(process.env.GOOGLE_SERVICES_FILE?{googleServicesFile:process.env.GOOGLE_SERVICES_FILE}:{}),permissions:[],blockedPermissions:['android.permission.RECORD_AUDIO','android.permission.CAMERA','android.permission.READ_EXTERNAL_STORAGE','android.permission.WRITE_EXTERNAL_STORAGE'],predictiveBackGestureEnabled:true},
    plugins:['expo-router','expo-secure-store',['expo-notifications',{color:'#17684f'}],['expo-sharing',{ios:{enabled:false},android:{enabled:false}}],['expo-image-picker',{photosPermission:'Escolha uma foto para anexar ao seu pedido CIPTEA.',cameraPermission:false,microphonePermission:false}]],
    extra:{variant,...(process.env.EXPO_PROJECT_ID?{eas:{projectId:process.env.EXPO_PROJECT_ID}}:{})},
  };
};
