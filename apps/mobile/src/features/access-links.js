const modes={'/aceitar-convite-familia':'invite','/redefinir-senha':'reset','/confirmar-email':'verify'};
function parseAccessLink(value,{webUrl,development=false}={}){
 try{
  if(typeof value!=='string'||value.length>2048||/[\r\n\\]/.test(value))return null;
  const raw=value.trim(),relative=raw.startsWith('/')&&!raw.startsWith('//');
  const url=new URL(raw,'ciptea-ibiapina://app');let pathname=url.pathname;
  if(url.username||url.password||url.search)return null;
  if(relative){/* Incoming native route, not a URL fetched from the network. */}
  else if(url.protocol==='ciptea-ibiapina:'){if(url.hostname&&url.hostname!=='app')pathname='/'+url.hostname+url.pathname;}
  else if(development&&url.protocol==='exp:'&&/^(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)$/.test(url.hostname)){pathname=pathname.replace(/^\/--\//,'/');}
  else{const expected=new URL(webUrl);if(url.origin!==expected.origin||url.protocol!=='https:'&&!(development&&url.protocol==='http:'))return null;}
  const mode=modes[pathname];if(!mode)return null;
  const fragment=new URLSearchParams(url.hash.slice(1)),token=fragment.get('token');
  if([...fragment.keys()].length!==1||!token||!/^[A-Za-z0-9_-]{43}$/.test(token))return null;
  return {mode,token};
 }catch{return null;}
}
let pending=null;const listeners=new Set();
function rememberLink(value){pending=value;listeners.forEach(listener=>listener());}
function getLink(){return pending;}
function subscribe(listener){listeners.add(listener);return()=>listeners.delete(listener);}
module.exports={parseAccessLink,rememberLink,getLink,subscribe};
