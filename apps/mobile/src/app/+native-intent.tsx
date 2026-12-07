import {parseAccessLink,rememberLink} from '../features/access-links';
export function redirectSystemPath({path}:{path:string;initial:boolean}){
 try{
  const link=parseAccessLink(path,{webUrl:process.env.EXPO_PUBLIC_WEB_URL||(__DEV__?'http://localhost:3300':undefined),development:__DEV__});
  if(link){rememberLink(link);return '/access-link';}
  if(/aceitar-convite-familia|redefinir-senha|confirmar-email|[#?]token=/.test(path)){rememberLink(null);return '/access-link';}
  return path;
 }catch{return '/access-link';}
}
