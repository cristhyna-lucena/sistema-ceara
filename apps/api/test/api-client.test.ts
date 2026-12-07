import test from 'node:test';
import assert from 'node:assert/strict';
const {createApiTransport}=require('@ciptea/api-client');
test('transporte compartilhado preserva CSRF web e suporta bearer sem cookies',async()=>{
 const calls:any[]=[];
 const fetch=async(url:string,options:unknown)=>{calls.push({url,options});return new Response('{}');};
 const web=createApiTransport({baseUrl:'/api/v1',fetch,credentials:'include',headers:()=>({'X-CSRF-Token':'web-csrf'})});
 await web('/applications',{method:'POST',body:{version:2},key:'same-command'});
 assert.equal(calls[0].url,'/api/v1/applications');assert.equal(calls[0].options.credentials,'include');assert.equal(calls[0].options.headers['X-CSRF-Token'],'web-csrf');assert.equal(calls[0].options.headers['Idempotency-Key'],'same-command');assert.equal(calls[0].options.body,'{"version":2}');
 const mobile=createApiTransport({baseUrl:'https://api.example.test/api/v1/',fetch,headers:()=>({Authorization:'Bearer mobile-token'})});
 await mobile('/me');assert.equal(calls[1].url,'https://api.example.test/api/v1/me');assert.equal(calls[1].options.credentials,undefined);assert.equal(calls[1].options.headers.Authorization,'Bearer mobile-token');
 for(const path of ['https://other.test','//other.test','/../other','/me#secret'])await assert.rejects(()=>mobile(path));
});
