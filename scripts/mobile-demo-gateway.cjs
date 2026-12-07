// LAN-only adapter for the saved synthetic demo. No principal DB, keys or administrative routes.
const http=require('node:http');
const os=require('node:os');
const fs=require('node:fs');
const path=require('node:path');
const allowed=new Set(['POST /auth/mobile/login','POST /auth/forgot-password','POST /auth/reset-password','POST /auth/verify-email','POST /auth/accept-family-invite','POST /auth/mobile/refresh','POST /auth/logout','GET /me','GET /me/permissions','GET /applications','POST /applications','GET /beneficiaries','POST /beneficiaries','GET /cards','GET /notifications','GET /mobile/push','POST /mobile/push','DELETE /mobile/push','GET /document-types','POST /files','GET /legal/current','POST /legal/acceptances','GET /health/ready']);
const uuid='[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const allowedRoute=(method,pathname)=>allowed.has(method+' '+pathname)||(method==='POST'&&new RegExp('^/beneficiaries/'+uuid+'/links$','i').test(pathname))||(method==='POST'&&new RegExp('^/cards/'+uuid+'/(renew|reissue)$','i').test(pathname))||(method==='PATCH'&&new RegExp('^/notifications/'+uuid+'/read$','i').test(pathname))||(method==='GET'&&new RegExp('^/(beneficiaries|files|applications|cards)/'+uuid+'$','i').test(pathname))||(method==='GET'&&new RegExp('^/cards/'+uuid+'/(pdf|image|share/pdf|share/image|lifecycle-options)$','i').test(pathname))||(method==='GET'&&new RegExp('^/applications/'+uuid+'/history$','i').test(pathname))||(method==='POST'&&new RegExp('^/applications/'+uuid+'/(documents|submit|complement)$','i').test(pathname))||(method==='PATCH'&&new RegExp('^/(applications|beneficiaries)/'+uuid+'$','i').test(pathname));
const privateIp=ip=>/^(10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(ip);
const number=ip=>ip.split('.').reduce((value,part)=>(value*256+Number(part))>>>0,0);
async function main(){
 const runtime=JSON.parse(fs.readFileSync('output/demo-web/runtime.json','utf8'));
 if(!/^ciptea_demo_web_[a-f0-9]{12}$/.test(runtime.database)||new URL(runtime.env.DATABASE_URL).pathname!=='/'+runtime.database)throw Error('Somente demonstracao sintetica salva.');
 const addresses=Object.entries(os.networkInterfaces()).filter(([name])=>!/docker|vethernet|wsl|virtual|loopback/i.test(name)).flatMap(([,items])=>items||[]).filter(item=>item.family==='IPv4'&&!item.internal&&privateIp(item.address));
 const selected=process.env.MOBILE_LAN_HOST?addresses.find(item=>item.address===process.env.MOBILE_LAN_HOST):addresses.length===1?addresses[0]:null;
 if(!selected)throw Error('Defina MOBILE_LAN_HOST com o IP privado do Wi-Fi/Ethernet. Interfaces disponiveis: '+addresses.map(a=>a.address).join(', '));
 const health=await fetch('http://127.0.0.1:3301/api/v1/health/ready',{signal:AbortSignal.timeout(5000)});
 if(!health.ok)throw Error('Inicie a demonstracao web antes do teste movel.');
 // Confirm the listener is the saved demo process, not another API on the same port.
 const {execFileSync}=require('node:child_process');
 const probe=execFileSync('powershell.exe',['-NoProfile','-Command',"(Get-NetTCPConnection -LocalPort 3301 -State Listen -ErrorAction Stop).OwningProcess"],{encoding:'utf8',windowsHide:true}).trim();
 if(Number(probe)!==runtime.apiPid)throw Error('API nao corresponde ao processo salvo de demonstracao.');
 const server=http.createServer((req,res)=>{
  const remote=(req.socket.remoteAddress||'').replace(/^::ffff:/,'');
  if(!privateIp(remote)||(number(remote)&number(selected.netmask))!==(number(selected.address)&number(selected.netmask))){res.writeHead(403);res.end();return;}
  const url=new URL(req.url,'http://local.test'),prefix='/api/v1';
  if(req.headers.origin||req.headers.cookie||!url.pathname.startsWith(prefix+'/')||!allowedRoute(req.method,url.pathname.slice(prefix.length))){res.writeHead(403);res.end();return;}
  if(['POST /auth/mobile/login','POST /auth/mobile/refresh'].includes(req.method+' '+url.pathname.slice(prefix.length))&&req.headers.authorization){res.writeHead(403);res.end();return;}
  const upload=req.method==='POST'&&url.pathname==='/api/v1/files';
  // Diagnostics contain only transport metadata, never headers, names, IDs or file contents.
  if(upload){const started=Date.now();let received=0;req.on('data',chunk=>{received+=chunk.length;});req.on('aborted',()=>console.log(JSON.stringify({event:'upload-aborted',bytes:received})));res.on('finish',()=>console.log(JSON.stringify({event:'upload-finished',bytes:received,status:res.statusCode,durationMs:Date.now()-started})));}
  if(upload&&!/^multipart\/form-data;.*boundary=/i.test(req.headers['content-type']||'')){res.writeHead(415);res.end();return;}
  let size=0;const chunks=[];
  req.on('data',chunk=>{size+=chunk.length;if(size>(upload?21*1024*1024:16384)){res.writeHead(413);res.end();req.destroy();}else chunks.push(chunk);});
  req.on('end',()=>{
   if(res.writableEnded)return;
   const body=Buffer.concat(chunks),headers={'content-type':upload?req.headers['content-type']:'application/json','content-length':body.length};
   if(req.headers.authorization)headers.authorization=req.headers.authorization;
   if(req.headers['idempotency-key'])headers['idempotency-key']=req.headers['idempotency-key'];
   const upstream=http.request({hostname:'127.0.0.1',port:3301,path:url.pathname+url.search,method:req.method,headers,timeout:upload?120000:15000},reply=>{
    res.writeHead(reply.statusCode,{'content-type':reply.headers['content-type']||'application/json','cache-control':'no-store','x-content-type-options':'nosniff',...(reply.headers['content-length']?{'content-length':reply.headers['content-length']}:{}),...(reply.headers['content-disposition']?{'content-disposition':reply.headers['content-disposition']}:{} )});reply.pipe(res);
   });
   upstream.on('timeout',()=>upstream.destroy());upstream.on('error',()=>{if(!res.headersSent)res.writeHead(502);res.end();});upstream.end(body);
  });
 });
 server.requestTimeout=130000;server.headersTimeout=10000;
 server.on('error',error=>{console.error('Gateway movel nao iniciou:',error.code);process.exitCode=1;});
 server.listen(3311,selected.address,()=>{
  const api='http://'+selected.address+':3311/api/v1';
  // Public dev config only. Never copy runtime env or account credentials into mobile.
  fs.writeFileSync(path.join('apps','mobile','.env.local'),'EXPO_PUBLIC_API_URL='+api+'\nAPP_VARIANT=development\n');
  fs.mkdirSync('output/mobile',{recursive:true});
  fs.writeFileSync('output/mobile/gateway.json',JSON.stringify({pid:process.pid,host:selected.address,port:3311,api,startedAt:new Date().toISOString()},null,2));
  console.log('Gateway local de demonstracao: '+api+'\nUse apenas dados ficticios na rede privada. Nenhuma rota administrativa foi exposta.\nEm outro terminal: npm run dev:mobile:go');
 });
 for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(()=>process.exit(0)));
}
if(require.main===module)main().catch(error=>{console.error(error.message);process.exitCode=1;});
module.exports={allowed,allowedRoute,privateIp};
