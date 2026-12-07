import { test } from 'node:test';
import assert from 'node:assert/strict';
import { signAssisted, verifyAssisted, AssistedClaims } from '../src/assisted-token';
import { supportAllowed } from '../src/assisted';
import { PolicyGuard, Require } from '../src/security';
import { Reflector } from '@nestjs/core';
process.env.LOOKUP_HMAC_KEY='ab'.repeat(32);
const claims:AssistedClaims={sub:'target',actor_id:'actor',impersonation_id:'support',sid:'parent',jti:'unique',aud:'ciptea-assisted-web',exp:Math.floor(Date.now()/1000)+60};
test('credencial assistida rejeita adulteração, audiência errada e expiração',()=>{
 const raw=signAssisted(claims);assert.deepEqual(verifyAssisted(raw),claims);
 assert.throws(()=>verifyAssisted(raw+'a'));
 assert.throws(()=>verifyAssisted(signAssisted({...claims,exp:1})));
 assert.throws(()=>verifyAssisted(signAssisted({...claims,aud:'mobile' as any})));
 assert.throws(()=>verifyAssisted('x'.repeat(3000)));
});
test('suporte exige política formal, operador e titular expressamente abrangidos',()=>{
 const p={approved:true,reference:'Autorização sintética',retentionDays:30,operatorIds:['actor'],targetIds:['target']};
 assert.equal(supportAllowed(p,'actor','target'),true);
 for(const v of [null,{}, {...p,approved:false},{...p,retentionDays:0},{...p,reference:' '},{...p,operatorIds:[]},{...p,targetIds:[]}])assert.equal(supportAllowed(v,'actor','target'),false);
});
test('cookie assistido bloqueia alterações, arquivos, exportação e rotas ordinárias antes de executar o controlador',async()=>{
 class Route { handler(){} }
 Require()(Route.prototype,'handler',Object.getOwnPropertyDescriptor(Route.prototype,'handler')!);
 const guard=new PolicyGuard(new Reflector(),{} as any);
 for(const [method,path] of [['POST','/api/v1/admin/applications/a/approve'],['POST','/api/v1/auth/step-up'],['GET','/api/v1/files/a/download'],['GET','/api/v1/admin/export'],['GET','/api/v1/beneficiaries']]){
  const req={method,path,cookies:{ciptea_assisted:'present'}};
  const ctx={getHandler:()=>Route.prototype.handler,getClass:()=>Route,switchToHttp:()=>({getRequest:()=>req})};
  await assert.rejects(()=>guard.canActivate(ctx as any),/somente consulta de suporte/);
 }
});
