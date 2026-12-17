// Nomes em português para códigos técnicos que aparecem na tela.

export const RESOURCE_LABELS: Record<string, string> = {
  dashboard: 'Painel', users: 'Usuários', roles: 'Perfis', permissions: 'Catálogo de permissões',
  beneficiaries: 'Beneficiários', links: 'Vínculos', files: 'Documentos', document_types: 'Tipos de documento',
  applications: 'Solicitações', cards: 'Carteiras', card_templates: 'Modelos de carteira', badges: 'Crachás',
  notifications: 'Notificações', devices: 'Dispositivos', reports: 'Relatórios', audit: 'Auditoria',
  legal: 'Termos e privacidade', settings: 'Configurações', jobs: 'Processamentos', sessions: 'Sessões',
  support: 'Suporte', impersonation: 'Acesso assistido', auth: 'Acesso', mfa: 'Autenticador',
};

export const ACTION_LABELS: Record<string, string> = {
  view: 'Consultar', list: 'Listar', statistics: 'Ver estatísticas', create: 'Cadastrar', edit: 'Editar',
  activate: 'Ativar', deactivate: 'Desativar', invite: 'Convidar', invite_family: 'Convidar família',
  reset_password: 'Redefinir senha', unlock: 'Desbloquear', assign_roles: 'Atribuir perfis',
  revoke_sessions: 'Encerrar sessões', clone: 'Copiar', assign_permissions: 'Definir permissões',
  archive: 'Arquivar', view_sensitive: 'Consultar dados sensíveis', verify: 'Confirmar', reject: 'Recusar',
  revoke: 'Revogar', upload: 'Enviar', download: 'Baixar', replace: 'Substituir', submit: 'Enviar para análise',
  assign: 'Assumir análise', review: 'Analisar', approve: 'Aprovar', request_complement: 'Pedir complemento',
  respond_complement: 'Responder complemento', history: 'Ver histórico', issue: 'Emitir', retry: 'Tentar de novo',
  download_pdf: 'Baixar PDF', download_image: 'Baixar imagem', share: 'Compartilhar', renew: 'Renovar',
  reissue: 'Emitir segunda via', produce: 'Enviar para produção', mark_ready: 'Marcar como pronto',
  deliver: 'Registrar entrega', cancel: 'Cancelar', export: 'Exportar', mark_read: 'Marcar como lida',
  send: 'Enviar', register: 'Registrar', publish: 'Publicar', accept: 'Aceitar', export_xlsx: 'Exportar planilha',
  export_sensitive: 'Exportar dados sensíveis', manage: 'Gerenciar', start: 'Iniciar', end: 'Encerrar',
  login: 'Entrada no sistema', logout: 'Saída do sistema', enroll: 'Configurar', reset: 'Redefinir',
};

export const SCOPE_LABELS: Record<string, string> = {
  OWN: 'Próprios / vínculo verificado', ASSIGNED: 'Atribuídos ao operador', MUNICIPAL: 'Todo o município',
};

export const ROLE_LABELS: Record<string, string> = {
  SUPERADMIN: 'Administrador técnico', ADMIN: 'Administrador municipal', SECRETARY: 'Secretaria',
  APPROVER: 'Aprovador', ATTENDANT: 'Atendente', CITIZEN: 'Cidadão',
};

const humanize = (text: string) => {
  const t = text.replaceAll('_', ' ');
  return t.charAt(0).toUpperCase() + t.slice(1);
};

/** Nome de um perfil: usa o nome cadastrado, ou o nome em português quando o nome é só o código. */
export function roleLabel(role: { code?: string; name?: string | null }): string {
  const name = role.name?.trim();
  if (name && name !== role.code) return name;
  return ROLE_LABELS[role.code ?? ''] ?? name ?? role.code ?? '';
}

/** "legal.publish" → "Termos e privacidade: Publicar". */
export function permissionLabel(code: string): string {
  const [resource, ...rest] = code.split('.');
  const action = rest.join('.');
  const r = RESOURCE_LABELS[resource] ?? humanize(resource);
  if (!action) return r;
  return `${r}: ${ACTION_LABELS[action] ?? humanize(action)}`;
}
