const test=require('node:test'),assert=require('node:assert/strict');
const {allowedRoute}=require('../../../scripts/mobile-demo-gateway.cjs');
test('notification gateway exposes listing and read only, with UUID validation',()=>{
 const id='11111111-2222-4333-8444-555555555555';
 assert.equal(allowedRoute('GET','/notifications'),true);
 assert.equal(allowedRoute('PATCH','/notifications/'+id+'/read'),true);
 for(const [method,path] of [['PATCH','/notifications/invalid/read'],['POST','/notifications'],['POST','/notifications/send'],['DELETE','/notifications/'+id],['GET','/notifications/'+id],['PATCH','/notifications/'+id]])assert.equal(allowedRoute(method,path),false);
});
