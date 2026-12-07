// Storage, CSRF, renewal and navigation belong to platform adapters.
function createApiTransport({ baseUrl, fetch: fetcher = globalThis.fetch, headers: getHeaders = () => ({}), credentials }) {
  if (typeof fetcher !== 'function') throw new Error('Fetch indisponível.');
  return async function request(path, { method = 'GET', body, multipart = false, key } = {}) {
    if (!/^\/(?!\/)/.test(path) || /[\\#]/.test(path) || path.split(/[/?]/).some(part => part === '..' || part === '.')) throw new Error('Caminho de API inválido.');
    const headers = { ...(body !== undefined && !multipart ? { 'Content-Type': 'application/json' } : {}), ...await getHeaders(method), ...(key ? { 'Idempotency-Key': key } : {}) };
    return fetcher(baseUrl.replace(/\/$/, '') + path, { method, headers, cache: 'no-store', ...(credentials ? { credentials } : {}), body: body === undefined ? undefined : multipart ? body : JSON.stringify(body) });
  };
}
function createEvidenceActions(client){return {
 async attach(beneficiaryId,kind,fileId){
  const matches=person=>person.links?.some(link=>link.kind===kind&&link.evidenceFileId===fileId&&['PENDING','VERIFIED'].includes(link.status));
  const current=await client.request('/beneficiaries/'+beneficiaryId);if(matches(current))return current;
  if(current.links?.some(link=>link.kind!==kind))throw Object.assign(new Error('O vínculo foi alterado. Atualize o cadastro antes de anexar o comprovante.'),{status:409});
  try{await client.request('/beneficiaries/'+beneficiaryId+'/links',{method:'POST',body:{kind,evidenceFileId:fileId}});}
  catch(error){if(error.status!==undefined&&![0,409].includes(error.status))throw error;const latest=await client.request('/beneficiaries/'+beneficiaryId);if(!matches(latest))throw error;return latest;}
  return client.request('/beneficiaries/'+beneficiaryId);
 }
};}
module.exports = { createApiTransport,createEvidenceActions };
