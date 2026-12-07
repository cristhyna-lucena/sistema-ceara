import { createApiTransport } from '@ciptea/api-client';
export type { Grant, User } from '@ciptea/contracts';
export class ApiError extends Error { constructor(public status: number, message: string) { super(message); } }
function csrf() {
 const cookie = document.cookie.split('; ').find(c => c.startsWith('ciptea_csrf='));
 return cookie ? decodeURIComponent(cookie.substring('ciptea_csrf='.length)) : sessionStorage.getItem('csrf') || '';
}
const transport = createApiTransport({baseUrl:'/api/v1',credentials:'include',headers: (method): Record<string,string> => !['GET','HEAD'].includes(method) ? { 'X-CSRF-Token': csrf() } : {}});
export async function api<T = any>(path: string, options: { method?: string; body?: unknown; key?: string } = {}): Promise<T> {
 const method = options.method || 'GET'; const multipart = options.body instanceof FormData;
 const response = await transport(path, {...options,method,multipart});
 const data = await response.json().catch(() => ({}));
 if (!response.ok) {
  if (response.status === 401 && data.message === 'Unauthorized') window.dispatchEvent(new Event('ciptea:session-expired'));
  const text = response.status === 503 || response.status === 502 ? 'Serviço temporariamente indisponível. Tente novamente mais tarde.' : response.status === 400 || Array.isArray(data.message) ? 'Revise os campos informados.' : data.message === 'Unauthorized' ? 'Sua sessão terminou. Entre novamente.' : data.message === 'Not Found' ? 'Registro não encontrado ou fora do seu acesso.' : data.message || 'Não foi possível concluir a operação.';
  throw new ApiError(response.status, text);
 }
 return data;
}
export const statusLabels: Record<string, string> = { DRAFT: 'Rascunho', SUBMITTED: 'Enviada', IN_REVIEW: 'Em análise', NEEDS_COMPLEMENT: 'Aguardando complemento', APPROVED: 'Aprovada · emissão pendente', REJECTED: 'Não aprovada', ISSUED: 'Emitida', PENDING: 'Aguardando conferência', VERIFIED: 'Vínculo verificado', REVOKED: 'Vínculo revogado', CLEAN: 'Conferido', QUARANTINED: 'Em verificação', INFECTED: 'Arquivo bloqueado', ERROR: 'Verificação indisponível' };
export function date(value?: string | null) { return value ? new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Fortaleza' }).format(new Date(value)) : '—'; }
export function commandKey(action: string, id: string, version: number) {
 const key = `command:${action}:${id}:${version}`; let value = sessionStorage.getItem(key);
 if (!value) { value = crypto.randomUUID(); sessionStorage.setItem(key, value); } return value;
}
