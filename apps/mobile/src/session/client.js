const { createApiTransport } = require('@ciptea/api-client');

class SessionError extends Error {
  constructor(message, status = 0) { super(message); this.name = 'SessionError'; this.status = status; }
}
function validateApiUrl(value, development = false) {
  let url;
  try { url = new URL(value); } catch { throw new SessionError('O endereço do serviço ainda não foi configurado.'); }
  const local = /^(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(url.hostname);
  if ((url.protocol !== 'https:' && !(development && local && url.protocol === 'http:')) || url.username || url.password || url.search || url.hash || url.pathname.replace(/\/$/,'') !== '/api/v1') throw new SessionError('Use o endereço HTTPS do serviço. HTTP é permitido somente na rede local de desenvolvimento.');
  return url.toString().replace(/\/$/,'');
}
function createSessionClient({ baseUrl, store, fetch: fetcher = globalThis.fetch, onSessionLost = () => {}, now = Date.now }) {
  let credentials = null, generation = 0, renewing = null, storageWork = Promise.resolve();
  const storage = operation => { const job = storageWork.then(operation); storageWork = job.catch(() => {}); return job; };
  const timedFetch = async (url,options,timeoutMs=15000) => {
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),timeoutMs);
    try { return await fetcher(url,{...options,signal:controller.signal}); } finally { clearTimeout(timeout); }
  };
  const transport = createApiTransport({ baseUrl, fetch: timedFetch, credentials: 'omit' });
  async function responseData(response) {
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message = response.status === 401 ? 'Acesso não confirmado. Confira seus dados ou entre novamente.' : response.status === 429 ? 'Muitas tentativas. Aguarde um pouco e tente novamente.' : response.status >= 500 ? 'Serviço indisponível. Tente novamente mais tarde.' : typeof data.message === 'string' ? data.message : 'Não foi possível concluir. Confira os dados informados.';
      throw new SessionError(message,response.status);
    }
    return data;
  }
  function validate(data) {
    if (data.tokenType !== 'Bearer' || !/^ma_[A-Za-z0-9_-]{43}$/.test(data.accessToken) || !/^mr_[A-Za-z0-9_-]{43}$/.test(data.refreshToken) || !Number.isFinite(Date.parse(data.accessExpiresAt)) || Date.parse(data.accessExpiresAt) <= now() || !Number.isFinite(Date.parse(data.sessionExpiresAt)) || Date.parse(data.sessionExpiresAt) < Date.parse(data.accessExpiresAt)) throw new SessionError('Resposta de acesso inválida. Entre novamente.');
    return data;
  }
  async function clear() {
    generation++; credentials = null; onSessionLost();
    await storage(() => store.remove());
  }
  async function persist(data, expected) {
    if (generation !== expected) throw new SessionError('Operação de acesso cancelada.');
    await storage(async () => {
      if (generation !== expected) throw new SessionError('Operação de acesso cancelada.');
      await store.set(JSON.stringify({ version:1, baseUrl, refreshToken:data.refreshToken, sessionExpiresAt:data.sessionExpiresAt }));
    });
    if (generation !== expected) throw new SessionError('Operação de acesso cancelada.');
    credentials = data;
  }
  async function renew(saved) {
    if (renewing) return renewing;
    const expected = generation;
    const current = saved || credentials;
    renewing = (async () => {
      try {
        if (!current?.refreshToken) throw new SessionError('Entre para continuar.',401);
        // Consume locally before sending. A lost response must never replay a rotated token.
        await storage(() => store.remove());
        if (generation !== expected) throw new SessionError('Operação de acesso cancelada.');
        const data = validate(await responseData(await transport('/auth/mobile/refresh',{method:'POST',body:{refreshToken:current.refreshToken}})));
        await persist(data,expected); return data;
      } catch(error) {
        if (generation === expected) await clear();
        if (error instanceof SessionError) throw error;
        throw new SessionError('Não foi possível renovar o acesso. Conecte-se à internet e entre novamente.');
      }
    })().finally(() => { renewing = null; });
    return renewing;
  }
  async function authorizedResponse(path, options) {
    if (!credentials) throw new SessionError('Entre para continuar.',401);
    if (Date.parse(credentials.accessExpiresAt) <= now()+15_000) await renew();
    const expected = generation, sent = credentials.accessToken;
    const connectionError=()=>new SessionError(options?.multipart
      ? 'Não foi possível transmitir o arquivo. Selecione-o novamente e tente enviar. Se continuar, informe à equipe o código ENVIO-01.'
      : 'Sem conexão com o serviço. Confira a internet e tente novamente.');
    const send = accessToken => createApiTransport({baseUrl,fetch:(url,init)=>timedFetch(url,init,options?.multipart?120000:15000),credentials:'omit',headers:()=>({Authorization:'Bearer '+accessToken})})(path,options);
    let response;
    try { response = await send(sent); } catch { throw connectionError(); }
    if (generation !== expected) throw new SessionError('Sessão alterada.');
    if (response.status === 401) {
      if (credentials?.accessToken === sent) await renew();
      if (!credentials || generation !== expected) throw new SessionError('Entre novamente.',401);
      try { response = await send(credentials.accessToken); } catch { throw connectionError(); }
      if (response.status === 401) { await clear(); throw new SessionError('Sua sessão terminou. Entre novamente.',401); }
    }
    if(!response.ok)await responseData(response);
    if (generation !== expected) throw new SessionError('Sessão alterada.');
    return {response,expected};
  }
  async function request(path,options){
    const {response,expected}=await authorizedResponse(path,options);
    const data=await responseData(response);
    if(generation!==expected)throw new SessionError('Sessão alterada.');
    return data;
  }
  async function binary(path){
    const {response,expected}=await authorizedResponse(path,{method:'GET'});
    const mime=(response.headers.get('content-type')||'').split(';')[0].trim().toLowerCase(),declared=Number(response.headers.get('content-length'));
    if(!['application/pdf','image/png'].includes(mime)||declared>20*1024*1024)throw new SessionError('Arquivo da carteira inválido ou grande demais.');
    const bytes=new Uint8Array(await response.arrayBuffer());
    if(generation!==expected)throw new SessionError('Sessão alterada.');
    if(!bytes.length||bytes.length>20*1024*1024)throw new SessionError('Arquivo da carteira inválido ou grande demais.');
    return {bytes,mime};
  }
  return {
    request,
    async publicRequest(path,body){
      const allowed={'/legal/current':'GET','/auth/forgot-password':'POST','/auth/reset-password':'POST','/auth/verify-email':'POST','/auth/accept-family-invite':'POST'};
      if(!allowed[path])throw new SessionError('Operação pública não permitida.');
      return responseData(await transport(path,{method:allowed[path],...(body===undefined?{}:{body})}));
    },
    binary,
    async login(email,password) {
      await clear(); const expected = generation;
      try {
        const data = validate(await responseData(await transport('/auth/mobile/login',{method:'POST',body:{email:email.trim().toLowerCase(),password}})));
        await persist(data,expected);
      } catch(error) {
        if (generation === expected) await clear();
        if (error instanceof SessionError) throw error;
        throw new SessionError('Não foi possível entrar. Confira sua conexão.');
      }
    },
    async restore() {
      let raw;
      try { raw = await storage(() => store.get()); } catch { throw new SessionError('Não foi possível acessar o armazenamento seguro do aparelho.'); }
      if (!raw) return false;
      let saved;
      try { saved=JSON.parse(raw); } catch { await clear(); return false; }
      if (saved.version!==1 || saved.baseUrl!==baseUrl || !/^mr_[A-Za-z0-9_-]{43}$/.test(saved.refreshToken) || !Number.isFinite(Date.parse(saved.sessionExpiresAt)) || Date.parse(saved.sessionExpiresAt)<=now()) { await clear(); return false; }
      await renew(saved); return true;
    },
    async logout() {
      // Invalidate UI immediately; then revoke that device's session using the latest access.
      const pending=renewing || (credentials && Date.parse(credentials.accessExpiresAt)<=now()+1000 ? renew() : null); let access=credentials?.accessToken,renewalFailed=false;
      if (pending) { try { access=(await pending).accessToken; } catch { renewalFailed=true;access=null; } }
      let localRemovalFailed=false;
      try { await clear(); } catch { localRemovalFailed=true; }
      if (renewalFailed) throw new SessionError('Você saiu deste aparelho. Sem conexão para confirmar o encerramento no servidor; use a gestão de sessões para revogar o acesso.');
      if (!access) return;
      try {
        const send=createApiTransport({baseUrl,fetch:timedFetch,credentials:'omit',headers:()=>({Authorization:'Bearer '+access})});
        const response=await send('/auth/logout',{method:'POST'});
        if (!response.ok && response.status!==401) throw new Error();
      } catch { throw new SessionError('Você saiu deste aparelho. Não foi possível confirmar o encerramento no servidor; use a gestão de sessões para revogar o acesso.'); }
      if(localRemovalFailed)throw new SessionError('A sessão foi encerrada no servidor, mas o aparelho não confirmou a remoção da credencial local.');
    },
    clear,
  };
}
module.exports = { createSessionClient, SessionError, validateApiUrl };
