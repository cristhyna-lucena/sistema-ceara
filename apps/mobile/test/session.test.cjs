const test=require('node:test');
const assert=require('node:assert/strict');
const {createSessionClient,validateApiUrl}=require('../src/session/client');
const baseUrl='https://api.example.test/api/v1';
const credentials=(n,expires=Date.now()+900000)=>({tokenType:'Bearer',accessToken:'ma_'+String(n).repeat(43),refreshToken:'mr_'+String(n).repeat(43),accessExpiresAt:new Date(expires).toISOString(),sessionExpiresAt:new Date(Date.now()+86400000).toISOString()});
function fixture(fetch,initial=null){let value=initial;const store={get:async()=>value,set:async raw=>{value=raw;},remove:async()=>{value=null;}};let lost=0;return {client:createSessionClient({baseUrl,store,fetch,onSessionLost:()=>lost++}),stored:()=>value,lost:()=>lost};}
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json'}});
test('only refresh credential is persisted; access/password stay out of storage and logout revokes device',async()=>{
 const calls=[],a=credentials(1);const f=fixture(async(url,options)=>{calls.push({url,options});return url.endsWith('/login')?json(a):json({ok:true});});
 await f.client.login(' Family@Example.test ','private-password');
 const saved=f.stored();assert.ok(saved.includes(a.refreshToken));assert.ok(!saved.includes(a.accessToken));assert.ok(!saved.includes('private-password'));
 await f.client.request('/me');assert.equal(calls[1].options.headers.Authorization,'Bearer '+a.accessToken);assert.equal(calls[1].options.credentials,'omit');assert.equal(calls[1].options.headers.Origin,undefined);
 await f.client.logout();assert.equal(f.stored(),null);assert.ok(calls.at(-1).url.endsWith('/auth/logout'));await assert.rejects(()=>f.client.request('/me'),/Entre/);
});
test('parallel 401 responses share one refresh; rotated token is durable before retry',async()=>{
 const a=credentials(1),b=credentials(2);let rotations=0;let f;
 f=fixture(async(url,options)=>{
  if(url.endsWith('/login'))return json(a);
  if(url.endsWith('/refresh')){rotations++;await new Promise(r=>setTimeout(r,15));assert.equal(f.stored(),null);return json(b);}
  if(options.headers.Authorization==='Bearer '+a.accessToken)return json({},401);
  assert.ok(f.stored().includes(b.refreshToken));return json({ok:true});
 });
 await f.client.login('a@example.test','password');
 const results=await Promise.all([f.client.request('/me'),f.client.request('/me/permissions'),f.client.request('/applications')]);
 assert.equal(rotations,1);assert.ok(results.every(r=>r.ok));
});
test('restore rotates once, binds the credential to API origin and rejects expired storage',async()=>{
 const a=credentials(1),b=credentials(2);let rotations=0;
 const saved=JSON.stringify({version:1,baseUrl,refreshToken:a.refreshToken,sessionExpiresAt:a.sessionExpiresAt});
 const f=fixture(async()=>{rotations++;return json(b);},saved);assert.equal(await f.client.restore(),true);assert.equal(rotations,1);assert.ok(f.stored().includes(b.refreshToken));
 const other=fixture(async()=>{throw Error('Must not send credential');},saved.replace(baseUrl,'https://another.test/api/v1'));assert.equal(await other.client.restore(),false);assert.equal(other.stored(),null);
 const expired=fixture(async()=>{throw Error('Must not send credential');},JSON.stringify({version:1,baseUrl,refreshToken:a.refreshToken,sessionExpiresAt:new Date(0).toISOString()}));assert.equal(await expired.client.restore(),false);
});
test('ambiguous refresh network failure clears local credential and never replays it',async()=>{
 let rotations=0;const a=credentials(1);const f=fixture(async url=>{if(url.endsWith('/login'))return json(a);if(url.endsWith('/refresh')){rotations++;throw Error('Connection lost after rotation');}return json({},401);});
 await f.client.login('a@example.test','password');await assert.rejects(()=>f.client.request('/me'),/novamente/);assert.equal(f.stored(),null);await assert.rejects(()=>f.client.request('/me'));assert.equal(rotations,1);
});
test('logout racing refresh does not restore a signed-out session',async()=>{
 const a=credentials(1),b=credentials(2);let release,started;const waiting=new Promise(r=>started=r);
 const f=fixture(async url=>{if(url.endsWith('/login'))return json(a);if(url.endsWith('/refresh')){started();await new Promise(r=>release=r);return json(b);}if(url.endsWith('/logout'))return json({success:true});return json({},401);});
 await f.client.login('a@example.test','password');const request=f.client.request('/me').catch(()=>{});await waiting;const logout=f.client.logout();release();await Promise.all([request,logout]);assert.equal(f.stored(),null);await assert.rejects(()=>f.client.request('/me'));
});
test('secure storage failure never yields a usable local session',async()=>{
 const client=createSessionClient({baseUrl,store:{get:async()=>null,remove:async()=>{},set:async()=>{throw Error('Keychain unavailable');}},fetch:async()=>json(credentials(1))});await assert.rejects(()=>client.login('a@example.test','password'));await assert.rejects(()=>client.request('/me'));
});
test('production requires HTTPS; development HTTP restricted to private hosts',()=>{
 assert.equal(validateApiUrl(baseUrl),baseUrl);
 assert.equal(validateApiUrl('http://192.168.1.20:3311/api/v1',true),'http://192.168.1.20:3311/api/v1');
 for(const url of ['http://public.test/api/v1','https://user:pass@api.test/api/v1','https://api.test/api/v1?token=secret','https://api.test/api/v1#secret','https://api.test/other'])assert.throws(()=>validateApiUrl(url,true));
 assert.throws(()=>validateApiUrl('http://192.168.1.20/api/v1',false));
});
test('logout still revokes server session if secure deletion fails',async()=>{
 let fail=false,revoked=false;
 const client=createSessionClient({baseUrl,store:{get:async()=>null,set:async()=>{},remove:async()=>{if(fail)throw Error('Keychain deletion failed');}},fetch:async url=>{if(url.endsWith('/login'))return json(credentials(1));revoked=true;return json({success:true});}});
 await client.login('a@example.test','password');fail=true;await assert.rejects(()=>client.logout(),/remoção/);assert.equal(revoked,true);await assert.rejects(()=>client.request('/me'));
});
test('multipart preserva FormData e boundary automatico, inclusive apos renovar sessao',async()=>{
 const data=new FormData();data.append('documentTypeId','type');data.append('file',new Blob(['documento'],{type:'application/pdf'}),'test.pdf');let uploads=0;
 const f=fixture(async(url,options)=>{if(url.endsWith('/login'))return json(credentials(1));if(url.endsWith('/refresh'))return json(credentials(2));uploads++;assert.equal(options.body,data);assert.equal(options.headers['Content-Type'],undefined);assert.match(options.headers.Authorization,/Bearer ma_/);return uploads===1?json({},401):json({id:'file'});});
 await f.client.login('a@example.test','password');assert.equal((await f.client.request('/files',{method:'POST',multipart:true,body:data})).id,'file');assert.equal(uploads,2);
});

test('binary downloads rotate expired access and reject invalid content',async()=>{
 const a=credentials(1),b=credentials(2);let mode='pdf',rotations=0;
 const f=fixture(async(url,options)=>{if(url.endsWith('/login'))return json(a);if(url.endsWith('/refresh')){rotations++;return json(b);}if(options.headers.Authorization==='Bearer '+a.accessToken)return json({},401);return mode==='pdf'?new Response('%PDF-1.7 test %%EOF',{headers:{'content-type':'application/pdf'}}):json({unexpected:true});});
 await f.client.login('a@example.test','password');const data=await f.client.binary('/cards/example/share/pdf');assert.equal(data.mime,'application/pdf');assert.equal(rotations,1);mode='json';await assert.rejects(()=>f.client.binary('/cards/example/share/pdf'),/grande demais/);
});
test('logout while binary body is pending never releases the artifact',async()=>{
 let release,started;const waiting=new Promise(r=>started=r);
 const f=fixture(async url=>{if(url.endsWith('/login'))return json(credentials(1));if(url.endsWith('/logout'))return json({ok:true});return {ok:true,headers:new Headers({'content-type':'image/png'}),arrayBuffer:async()=>{started();return new Promise(r=>release=()=>r(new Uint8Array([1,2,3]).buffer));}};});
 await f.client.login('a@example.test','password');const download=f.client.binary('/cards/example/image');const rejected=assert.rejects(()=>download,/alterada/);await waiting;await f.client.logout();release();await rejected;
});

test('public recovery transport never sends bearer/cookies or rotates the session on invalid link',async()=>{
 const calls=[];const f=fixture(async(url,options)=>{calls.push({url,options});if(url.endsWith('/login'))return json(credentials(1));return json({},401);});
 await f.client.login('a@example.test','password');await assert.rejects(()=>f.client.publicRequest('/auth/reset-password',{token:'a'.repeat(43),password:'new-password-long'}),e=>e.status===401);
 assert.equal(calls[1].options.headers.Authorization,undefined);assert.equal(calls[1].options.credentials,'omit');assert.equal(calls.length,2);assert.ok(f.stored());await assert.rejects(()=>f.client.publicRequest('/admin/users'));
});

test('upload com rede interrompida nao repete envio sozinho e permite nova tentativa explicita',async()=>{
 let uploads=0;const form=new FormData();form.append('documentTypeId','synthetic');
 const f=fixture(async(url,options)=>{if(url.endsWith('/login'))return json(credentials(1));if(url.endsWith('/files')){uploads++;assert.equal(options.body,form);assert.equal(options.credentials,'omit');if(uploads===1)throw new TypeError('Network request failed');return json({id:'file-synthetic'});}return json({ok:true});});
 await f.client.login('a@example.test','password');
 await assert.rejects(()=>f.client.request('/files',{method:'POST',multipart:true,body:form}),/ENVIO-01/);
 assert.equal(uploads,1);assert.ok(f.stored());
 assert.equal((await f.client.request('/files',{method:'POST',multipart:true,body:form})).id,'file-synthetic');assert.equal(uploads,2);
});

test('falha de upload depois de renovar a sessao preserva diagnostico e nao repete outra vez',async()=>{
 let uploads=0,rotations=0;const f=fixture(async url=>{if(url.endsWith('/login'))return json(credentials(1));if(url.endsWith('/refresh')){rotations++;return json(credentials(2));}uploads++;if(uploads===1)return json({},401);throw new TypeError('Network request failed');});
 await f.client.login('a@example.test','password');
 await assert.rejects(()=>f.client.request('/files',{method:'POST',multipart:true,body:new FormData()}),/ENVIO-01/);
 assert.equal(rotations,1);assert.equal(uploads,2);assert.ok(f.stored().includes(credentials(2).refreshToken));
});

test('sair sem rede remove a credencial local e informa ausencia de confirmacao no servidor',async()=>{
 const f=fixture(async url=>{if(url.endsWith('/login'))return json(credentials(1));throw new TypeError('Offline');});
 await f.client.login('a@example.test','password');await assert.rejects(()=>f.client.logout(),/Você saiu deste aparelho/);
 assert.equal(f.stored(),null);await assert.rejects(()=>f.client.request('/me'),/Entre para continuar/);assert.equal(await f.client.restore(),false);
});

test('download interrompido nao entrega arquivo parcial e pode ser repetido explicitamente',async()=>{
 let downloads=0;const f=fixture(async url=>{if(url.endsWith('/login'))return json(credentials(1));downloads++;if(downloads===1)return {ok:true,headers:new Headers({'content-type':'application/pdf'}),arrayBuffer:async()=>{throw new TypeError('Connection lost while reading body');}};return new Response(new TextEncoder().encode('%PDF-1.7 synthetic\n%%EOF'),{headers:{'content-type':'application/pdf'}});});
 await f.client.login('a@example.test','password');await assert.rejects(()=>f.client.binary('/cards/synthetic/pdf'),/Connection lost/);assert.equal(downloads,1);
 const result=await f.client.binary('/cards/synthetic/pdf');assert.equal(result.mime,'application/pdf');assert.ok(result.bytes.length);assert.equal(downloads,2);
});
