import { UnauthorizedException } from '@nestjs/common';
import { lookup } from './crypto';
import { safeEqual } from './security';
export type AssistedClaims = { sub:string; actor_id:string; impersonation_id:string; sid:string; jti:string; aud:'ciptea-assisted-web'; exp:number };
export function signAssisted(claims:AssistedClaims) {
 const body=Buffer.from(JSON.stringify(claims)).toString('base64url');
 return `${body}.${lookup(body,'assisted-signature-v1')}`;
}
export function verifyAssisted(raw:string, allowExpired=false):AssistedClaims {
 try {
  if(raw.length>2048)throw new Error();
  const [body,signature,...rest]=raw.split('.');
  if(rest.length||!body||!signature||!safeEqual(signature,lookup(body,'assisted-signature-v1')))throw new Error();
  const value=JSON.parse(Buffer.from(body,'base64url').toString());
  if(value.aud!=='ciptea-assisted-web'||!Number.isInteger(value.exp)||(!allowExpired&&value.exp<=Math.floor(Date.now()/1000))||!['sub','actor_id','impersonation_id','sid','jti'].every(k=>typeof value[k]==='string'&&value[k].length>0))throw new Error();
  return value;
 }catch {throw new UnauthorizedException('Acesso assistido inválido ou expirado.');}
}
