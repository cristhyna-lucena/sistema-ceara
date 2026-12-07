# CIPTEA Digital — Município de Ibiapina/CE

**Especificação de implementação — versão 3.0 simplificada — RBAC granular e SuperAdmin**  
Pregão Eletrônico 019/2026 – SEDUC. Sistema exclusivo da Prefeitura Municipal de Ibiapina, Ceará. Este documento substitui a arquitetura multi-tenant anteriormente proposta. Deve orientar a implementação real, não apenas a criação de telas.

## 1. Escopo e fontes

Entregar um portal web responsivo (cidadão e administração), um aplicativo para Android e iOS, uma API e um banco relacional. A finalidade é receber solicitações, conferir documentos, emitir carteiras CIPTEA digitais verificáveis e controlar o fornecimento de crachás físicos. Manter o sistema por 12 meses e implantar em até 30 dias corridos da ordem de serviço, incluindo parametrização, migração e capacitação inicial (TR item 5). O ETP itens 5, 7 e 8.1 detalha as funções. Os PDFs originais e eventuais retificações prevalecem sobre este documento.

**Obrigatório:** funcionalidades e entregas descritas no ETP/TR. **Proposto:** arquitetura, tabelas, endpoints e decisões de implementação abaixo. **Validar:** campos legais da carteira, modelo gráfico, documentos exigidos, prazo de validade, regras de renovação e bloqueio, SLA, canais e dados legados com a Prefeitura. Não inventar regras municipais.

Não implementar multi-tenant, cobrança, IA, chatbot, prontuário clínico, microsserviços, Kubernetes, cadastro de municípios. Implementar RBAC granular configurável conforme seção 3. Não criar aplicativo administrativo separado. O nome e identidade visual são exclusivos de Ibiapina.

## 2. Arquitetura

- API: NestJS, TypeScript, REST JSON, Swagger/OpenAPI, DTOs com class-validator, Prisma ORM.
- Web: Next.js App Router, TypeScript, Tailwind CSS, um único projeto com áreas `/cidadao`, `/admin`, `/superadmin` e `/verificar`.
- Mobile: React Native + Expo, uma base para Android e iOS, Expo Router, SecureStore, notificações push; builds e publicação oficiais.
- PostgreSQL: um banco, schema public, migrations versionadas, UUIDs, datas UTC, exibição America/Fortaleza.
- MinIO: bucket privado para fotos, laudos, PDFs e imagens; arquivos fora do banco.
- Redis opcional: rate limiting distribuído e BullMQ caso necessário; para escala inicial usar tabela de jobs PostgreSQL, com retries e worker no mesmo projeto NestJS. Não usar ambos sem necessidade.
- Docker Compose, HTTPS via Traefik ou Nginx, ambiente de homologação isolado, CI/CD, backups externos criptografados.

```mermaid
flowchart TD
 W[Next.js cidadão e admin] --> A[NestJS REST API]
 M[Expo Android e iOS] --> A
 V[Verificação pública Next.js] --> A
 A --> P[(PostgreSQL)]
 A --> S[(MinIO privado)]
 A --> J[Worker PDF, imagem e notificações]
 J --> P
 J --> S
 J --> N[Push e e-mail]
```

```text
ciptea-ibiapina/
  apps/
    api/src/
      modules/auth/
      modules/users/
      modules/access-control/
      modules/impersonation/
      modules/beneficiaries/
      modules/applications/
      modules/files/
      modules/cards/
      modules/badges/
      modules/notifications/
      modules/reports/
      modules/audit/
      modules/settings/
      modules/jobs/
      common/
      main.ts
    api/prisma/schema.prisma
    api/prisma/migrations/
    api/prisma/seed.ts
    web/src/app/(public)/
    web/src/app/cidadao/
    web/src/app/admin/
    web/src/components/
    web/src/lib/
    mobile/app/
    mobile/src/components/
    mobile/src/services/
  packages/contracts/     # tipos gerados a partir do OpenAPI
  docs/                   # manuais, normativo, evidências, PDFs da licitação
  infra/compose.yml
  .env.example
  README.md
```

## 3. Perfis, autorização granular e SuperAdmin

Requisito adicional do proprietário do projeto: controle de cada funcionalidade e ação, criação de usuários com níveis configuráveis, painel SuperAdmin e acesso assistido. Não é apresentado como obrigação expressa do edital. Manter RBAC simples, com escopo por registro e sem multi-tenant.

### 3.1 Perfis iniciais

| Perfil | Escopo padrão |
|---|---|
| SUPERADMIN | Administração técnica, perfis, permissões, sessões e auditoria; acesso a dados pessoais condicionado à finalidade autorizada |
| ADMIN | Administração municipal e delegação dentro de sua competência |
| SECRETARY | Gestão de usuários municipais e relatórios, sem elevar privilégios |
| APPROVER | Análise e decisões de servidores formalmente designados |
| ATTENDANT | Atendimento, cadastro assistido e conferência, sem aprovação por padrão |
| CITIZEN | Somente registros próprios ou de beneficiários com vínculo autorizado |
| Personalizado | Perfil criado pelo gestor autorizado, com ações e escopos selecionados |

Um usuário pode receber vários perfis compatíveis. O perfil SuperAdmin é protegido, não pode ser atribuído por administrador municipal ou por autoedição. Ações técnicas não conferem competência administrativa para aprovar CIPTEA. Contas internas e cidadãs devem ter contextos separados, sem elevação implícita. Não utilizar enum fixo em users.role como fonte de autorização.

### 3.2 Catálogo de permissões obrigatório

Cada código corresponde a uma autorização independente. Expandir cada lista de ações abaixo em códigos `recurso.acao` no seed; por exemplo `applications.approve`. Todo botão, menu, tela, endpoint, exportação, download, ação em lote e job iniciado por usuário deve possuir código explícito e testes. Não utilizar curingas para operações sensíveis.

| Recurso | Ações independentes |
|---|---|
| dashboard | view, statistics |
| users | list, view, create, edit, activate, deactivate, invite, reset_password, unlock, assign_roles, revoke_sessions |
| roles | list, view, create, edit, clone, deactivate, assign_permissions |
| permissions | list, view |
| beneficiaries | list, view, create, edit, archive, view_sensitive |
| links | list, view, create, verify, reject, revoke |
| files | upload, view, download, replace, archive, view_sensitive |
| document_types | list, view, create, edit, deactivate |
| applications | list, view, create, edit, submit, assign, review, approve, reject, request_complement, respond_complement, history |
| cards | list, view, issue, retry, download_pdf, download_image, share, renew, reissue, revoke |
| card_templates | list, view, create, edit, publish |
| badges | list, view, create, produce, mark_ready, deliver, cancel, export |
| notifications | list, view, mark_read, send, retry |
| devices | list, register, revoke |
| reports | view, export_xlsx, export_sensitive |
| audit | list, view, export |
| legal | view, create, publish, accept |
| settings | view, edit |
| jobs | list, view, retry |
| sessions | list, view, revoke |
| support | view, manage |
| impersonation | start, end, history |

Escopos por atribuição de permissão: OWN (titular ou vínculo verificado), ASSIGNED (registro atribuído), MUNICIPAL (registros autorizados do município). Escopo nunca dispensa restrição de finalidade, acesso a dados sensíveis ou estado da entidade. Operações públicas (login, cadastro, recuperação, QR) usam políticas públicas próprias e rate limit; não são autorizadas por RBAC de conta autenticada. Catálogo é controlado por migrations/seed, não criado arbitrariamente pelo navegador.

### 3.3 Cadastro de usuários e editor de permissões

Tela Usuários: busca por nome/e-mail, status, perfis, último acesso, último evento, criação, edição, convite, bloqueio/desbloqueio, desativação, redefinição de senha via token e revogação de sessões. Não exibir senhas, hashes ou tokens. Tela Perfis: criar, clonar, editar, desativar e consultar usuários vinculados; agrupar permissões por módulo, marcar ações individualmente e selecionar escopo; mostrar resumo das permissões efetivas de cada usuário. Seleção global por módulo somente dentro do conjunto delegável. Exibir confirmação e diferenças antes de salvar. Alterações são transacionais e auditadas, com autor, data e diferença de permissões. Não excluir perfis associados sem transferência explícita. Impedir desativação do último SuperAdmin ativo e bloquear autoelevação, delegação acima da própria autoridade e alterações de perfis protegidos. Reautenticar e exigir MFA para mudanças privilegiadas.

### 3.4 Implementação NestJS e Next.js

Criar `AccessControlModule`, `PermissionsService`, `PermissionGuard`, `ScopePolicyService`, decorator `@RequirePermissions(...)` e política pública explícita. Guard global autentica e nega por padrão endpoints sem política declarada. Services verificam escopo, vínculo, finalidade, estado e autoridade novamente nas operações sensíveis; consultas filtradas no SQL/Prisma antes de paginação. Não confiar em role, escopo ou actor enviados pelo cliente. União das permissões concedidas pelos perfis ativos; ausência de concessão = negar. Escopo mais abrangente somente quando legitimamente concedido; restrições de negócio prevalecem. Mudanças incrementam `authz_version` e invalidam sessões/cache afetados imediatamente; não confiar em permissões antigas do JWT. No Next.js e app, `/me/permissions` controla menus, rotas e botões; esconder ação não substitui guard da API. Testar acesso direto à URL e HTTP. Operações de leitura, exportação e arquivos devem aplicar a mesma política de escopo.

### 3.5 Painel SuperAdmin

Área `/superadmin` separada, acessível apenas ao perfil protegido com MFA. Dashboard com usuários ativos/inativos/bloqueados, sessões ativas, último login, ações registradas, solicitações por operador e eventos recentes. Filtros por usuário, período, módulo, ação, resultado e entidade. Timeline de atividades reais registradas na API (login/logout, consultas sensíveis, alterações, análises, decisões, downloads, exportações e mudanças de permissão). Não capturar teclas, tela ao vivo, senhas ou conteúdo privado desnecessário. Mostrar data, IP conforme política de retenção, agente, dispositivo, resultado e identificador de correlação; mascarar dados sensíveis. Acesso a laudos ou dados de crianças requer finalidade e autorização específica. Exportação de auditoria auditada.

### 3.6 Acesso assistido (impersonação segura)

Atender à intenção de informar o e-mail do usuário e usar a própria credencial SuperAdmin para visualizar a experiência dele, sem senha mestra universal na tela de login e sem conhecer ou alterar a senha do usuário. O SuperAdmin entra primeiro em sua própria conta, com MFA; no painel busca o e-mail, escolhe `Acessar como usuário`, informa motivo/ticket, confirma sua própria senha e segundo fator (step-up). Backend valida `impersonation.start`, conta ativa, autorização formal para suporte, escopo e finalidade; bloqueia acesso a outros SuperAdmins, contas protegidas, sessões aninhadas e alvos fora da competência. Nunca implementar login normal com e-mail de terceiro + senha administrativa.

Criar sessão assistida curta (15 minutos, sem refresh), vinculada à sessão original e com identificador próprio. Token assinado contém `sub` do alvo, `actor_id` do SuperAdmin, `impersonation_id`, `aud` específico, expiração e identificador de sessão; validar registro ativo no servidor em toda requisição. Usar cookie separado HttpOnly/Secure, proteção CSRF e contexto separado em web; preservar sessão original sem expor credenciais. O usuário efetivo determina a visão e escopo; nunca combinar privilégios do alvo com os do SuperAdmin. A sessão assistida é somente leitura por padrão, com dados sensíveis mascarados e sem downloads/exportações; nenhuma aprovação, rejeição, emissão, revogação, mudança de senha, perfil, aceite legal, alteração de dados ou envio de notificações. Para executar atos administrativos, retornar à conta própria e usar competência autorizada. Não registrar atos como se fossem do cidadão.

Exibir banner permanente: `Acesso assistido: [usuário] — somente leitura — Encerrar acesso`. Botão encerra sessão, revoga token imediatamente e retorna ao painel próprio. Expiração, logout, bloqueio do alvo, revogação da sessão original ou perda de permissão encerram acesso. Auditar início, consultas, recusas, término, motivo e duração com actor e alvo distintos; notificar o titular sobre acesso assistido conforme política municipal aprovada. Registrar tentativas negadas sem segredos. Não permitir acesso assistido móvel nesta versão; painel web atende suporte. Não usar conta real de cidadão para demonstrações ou testes. A Prefeitura deve homologar política, finalidade, responsáveis e retenção antes da ativação em produção.

## 4. Fluxos de negócio

### 4.1 Cadastro e autenticação
1. Cidadão cadastra nome, e-mail, senha e dados de contato; confirma e-mail, aceita termo de adesão e toma ciência da política de privacidade, ambos versionados.
2. Conta interna é criada/convidada pelo secretário ou administrador. Senha nunca enviada em texto puro.
3. Cinco falhas consecutivas bloqueiam novas tentativas; duração proposta de 15 minutos, configurável e sujeita à validação. Resetar contador após sucesso. Aplicar limites por IP e identificador, recuperação por token de uso único, sem revelar existência da conta.
4. Sessão web por cookie HttpOnly/Secure/SameSite, proteção CSRF; mobile access token curto e refresh token rotativo em SecureStore. Revogar sessões ao desativar conta ou trocar senha.

### 4.2 Beneficiário e responsável
Cidadão seleciona se a carteira é para si ou para pessoa sob sua responsabilidade. Informa dados do beneficiário, endereço, foto e documentos exigidos. Um responsável pode ter vários beneficiários; um beneficiário pode ter mais de um responsável autorizado. Não permitir vinculação somente por CPF conhecido: validar a identidade e prova do vínculo antes de expor registros existentes. Solicitações podem ser iniciadas com vínculo pendente, mas acesso a dados preexistentes exige autorização. Dados mínimos e documentos definidos pela Prefeitura; campos da carteira devem obedecer à legislação aplicável.

### 4.3 Solicitação

```mermaid
stateDiagram-v2
 [*] --> DRAFT
 DRAFT --> SUBMITTED
 SUBMITTED --> IN_REVIEW
 IN_REVIEW --> NEEDS_COMPLEMENT
 NEEDS_COMPLEMENT --> SUBMITTED
 IN_REVIEW --> APPROVED
 IN_REVIEW --> REJECTED
 APPROVED --> ISSUED
```

- Rascunho: salvar parcialmente; cidadão pode editar.
- Envio: validar obrigatoriedade, arquivos íntegros, aceite legal, identidade e vínculo; gerar protocolo único (ex.: IBI-2026-000001), congelar versão submetida, registrar histórico e notificar.
- Análise: fila por data/status; servidor assume atendimento, confere foto, documentos e dados; aprovar ou rejeitar com justificativa, ou indicar precisamente campos/documentos a complementar.
- Complementação: cidadão recebe notificação, visualiza pendências e envia nova versão; preservar arquivos e histórico anteriores; retornar à fila.
- Aprovação: decisão registrada com responsável e data; criar carteira e job de emissão na mesma transação. Não marcar como emitida antes de arquivos estarem disponíveis.
- Rejeição: motivo visível ao cidadão; novo pedido ou recurso somente conforme regra municipal. Não alterar decisões silenciosamente.
- Emissão: worker gera PDF e PNG com layout aprovado, foto, dados legais e QR Code. Repetição do job não cria segunda carteira. Em caso de falha, manter aprovação e permitir retry administrativo.
- Renovação, segunda via e revogação: mecanismos técnicos disponíveis, regras e elegibilidade validadas antes de habilitar. Preservar versões anteriores e invalidar QR de versão substituída/revogada conforme regra aprovada.

### 4.4 QR Code e carteira
QR contém URL HTTPS com token aleatório de alta entropia, sem CPF, laudo ou informações clínicas na URL. Portal público sem login informa autenticidade, situação (válida, expirada, revogada ou não encontrada) e apenas dados autorizados no layout e política de privacidade. Não oferecer busca pública por CPF/nome. Aplicar rate limit e noindex; mascarar informações quando apropriado. PDF e PNG privados, acessíveis ao titular/responsável autorizado, download e compartilhamento no web e mobile. Snapshot imutável dos dados emitidos. A identidade visual, campos obrigatórios, assinatura e validade exigem homologação municipal; não confundir QR com assinatura digital ICP-Brasil.

### 4.5 Crachás físicos
Após aprovação e emissão, equipe registra pedido sob demanda. Estados: REQUESTED → IN_PRODUCTION → READY → DELIVERED; CANCELLED antes da entrega, com justificativa. Foto, nome e QR, PVC ou similar resistente e cordão. Arte e diagramação incluídas. Controlar 50 unidades estimadas, sem produzir automaticamente todas; contabilizar entregas efetivas para faturamento. Impedir duplicidade de pedido e ultrapassagem do quantitativo autorizado sem formalização. Registrar data, operador e recebimento; exportar lista de produção mínima, sem laudos.

### 4.6 Notificações e suporte
Notificar envio, complementação, decisão, emissão e disponibilização de crachá; push em ambos os sistemas operacionais, caixa de notificações e e-mail quando configurado. Conteúdo na tela bloqueada não deve revelar diagnóstico ou dados sensíveis. Suporte humano por e-mail e telefone, contatos visíveis nas telas; manter registro operacional de ocorrências e resolução. Não é obrigatório construir sistema próprio de help desk: ferramenta existente pode ser usada.

## 5. Telas e navegação

| Área | Telas |
|---|---|
| Pública web | Página inicial, login, cadastro, recuperação de senha, termo de adesão, privacidade, contatos, verificação QR |
| Cidadão web e app | Início, perfil, meus beneficiários, cadastro/edição, nova solicitação em etapas, anexos, protocolos e timeline, complementação, minhas carteiras, visualizar/baixar/compartilhar PDF e imagem, notificações, ajuda, sair |
| SuperAdmin web | Dashboard, usuários, permissões efetivas, editor de perfis, sessões, timeline de atividade, histórico e acesso assistido somente leitura |
| Administração web | Dashboard por perfil, fila de solicitações, detalhes com foto/anexos, checklist, decisão, complemento, carteira emitida, reemissão/revogação autorizadas, crachás, registro de entrega, usuários internos, exportações Excel, auditoria, configurações e termos |

App: navegação inferior Início / Solicitações / Carteirinhas / Perfil; notificações acessíveis no topo. Botão principal “Solicitar carteirinha”. Interface em português, responsiva, contraste, leitores de tela, teclado, foco visível, rótulos, erros textuais, acessibilidade e-MAG/WCAG. Evitar animações desnecessárias. Não exigir que usuário utilize smartphone: portal web oferece os fluxos equivalentes.

## 6. PostgreSQL — modelagem e relacionamentos

Modelo relacional simples, sem `tenant_id`. PK UUID, FK com RESTRICT para histórico, índices nas FK e status. `created_at` e `updated_at` nas entidades mutáveis; timestamps UTC. Campos CPF e dados sensíveis cifrados quando armazenados; hash HMAC separado para busca/duplicidade, chaves fora do banco. Não guardar arquivos binários no PostgreSQL. `JSONB` apenas para snapshots e configurações estruturadas, não para substituir entidades.

| Tabela | Campos principais (além de id e timestamps) | Relações e restrições |
|---|---|---|
| users | name text, email text, password_hash text, authz_version int default 1, active bool, failed_attempts int, locked_until timestamp, email_verified_at timestamp, phone text | email normalizado UNIQUE; desativar sem apagar histórico |
| auth_sessions | user_id uuid, refresh_hash text, expires_at timestamp, revoked_at timestamp, last_seen_at timestamp, ip text nullable, user_agent text nullable, mfa_verified_at timestamp nullable | usuário 1:N; hash UNIQUE |
| roles | code text, name text, description text, active bool, protected bool, created_by uuid nullable | code UNIQUE; criador FK users |
| permissions | code text, resource text, action text, description text, sensitive bool | code UNIQUE; seed controlado |
| user_roles | user_id uuid, role_id uuid, granted_by uuid nullable, granted_at timestamp, revoked_at timestamp nullable | N:N; índice único parcial para vínculo ativo; FK users/roles |
| role_permissions | role_id uuid, permission_id uuid, scope enum OWN/ASSIGNED/MUNICIPAL, granted_by uuid nullable | UNIQUE role/permission/scope; FK roles/permissions/users |
| mfa_credentials | user_id uuid, secret_encrypted text, enabled_at timestamp, revoked_at timestamp nullable | FK users; segredo cifrado; nunca retornar via API |
| impersonation_sessions | actor_id uuid, target_id uuid, parent_session_id uuid, reason text, ticket_ref text nullable, token_jti_hash text, started_at timestamp, expires_at timestamp, ended_at timestamp nullable, end_reason text nullable | FK users duas vezes e auth_sessions; actor != target; token hash UNIQUE; somente uma sessão ativa por operador |
| auth_tokens | user_id uuid, kind enum, token_hash text, expires_at timestamp, used_at timestamp | verificação e recuperação; hash UNIQUE |
| beneficiaries | full_name text, social_name text nullable, birth_date date, cpf_hash text nullable, cpf_encrypted text nullable, address jsonb, contact jsonb | CPF hash UNIQUE quando informado; campos legais a validar |
| beneficiary_links | beneficiary_id uuid, user_id uuid, kind enum SELF/RESPONSIBLE, status enum PENDING/VERIFIED/REJECTED, evidence_file_id uuid nullable, verified_by uuid nullable | N:N usuários/beneficiários; UNIQUE par |
| files | uploaded_by uuid, storage_key text, original_name text, mime text, size_bytes bigint, sha256 text, scan_status enum | storage_key UNIQUE; arquivo privado |
| document_types | code text, label text, required bool, active bool, allowed_mimes text[], max_bytes bigint | code UNIQUE; configuração municipal |
| applications | beneficiary_id uuid, requester_id uuid, assigned_to uuid nullable, protocol text nullable, status enum, version int, submitted_at timestamp, form_snapshot jsonb | beneficiário 1:N, solicitante 1:N; protocolo UNIQUE |
| application_documents | application_id uuid, document_type_id uuid, file_id uuid, version int, review_status enum, note text nullable | solicitação 1:N; UNIQUE application/type/version; foto é tipo de documento |
| application_events | application_id uuid, actor_id uuid, action text, from_status enum nullable, to_status enum nullable, reason text nullable, occurred_at timestamp | histórico append-only; decisões e mudanças de estado |
| complement_requests | application_id uuid, reviewer_id uuid, instructions text, status enum OPEN/ANSWERED/CLOSED, response text nullable, responded_at timestamp nullable | solicitação 1:N; somente uma aberta por vez |
| legal_versions | kind enum TERMS/PRIVACY, version int, content text, sha256 text, published_at timestamp | UNIQUE kind/version; conteúdo imutável |
| legal_acceptances | user_id uuid, legal_version_id uuid, accepted_at timestamp | UNIQUE user/version; ciência não substitui base legal LGPD |
| card_templates | version int, layout jsonb, active bool, asset_file_id uuid nullable | versão UNIQUE; modelo aprovado |
| cards | beneficiary_id uuid, application_id uuid, number text, version int, status enum GENERATING/ACTIVE/REVOKED/REPLACED, issued_at timestamp nullable, valid_until date nullable, template_id uuid, snapshot jsonb, pdf_file_id uuid nullable, image_file_id uuid nullable, verification_token_hash text, previous_card_id uuid nullable | aplicação UNIQUE; number/version UNIQUE; token hash UNIQUE; uma versão vigente por beneficiário |
| badges | card_id uuid, status enum, requested_by uuid, requested_at timestamp, delivered_by uuid nullable, delivered_at timestamp nullable, receipt_file_id uuid nullable, cancellation_reason text nullable | carteira 1:N; controlar pedido ativo e limite contratual |
| device_tokens | user_id uuid, platform enum ANDROID/IOS, token_encrypted text, token_hash text, revoked_at timestamp nullable | usuário 1:N; hash UNIQUE |
| notifications | user_id uuid, type text, title text, body text, application_id uuid nullable, read_at timestamp nullable | usuário 1:N; sem diagnóstico no push |
| jobs | kind enum, dedupe_key text, payload jsonb, status enum, attempts int, next_run_at timestamp, lease_until timestamp nullable, last_error text nullable | dedupe_key UNIQUE; payload com IDs, sem laudos |
| audit_events | actor_id uuid nullable, effective_user_id uuid nullable, impersonation_id uuid nullable, action text, entity_type text, entity_id uuid nullable, result text, correlation_id text, occurred_at timestamp, metadata jsonb | append-only; FK users e impersonation_sessions; index actor, effective_user, entity e data; sem segredos ou conteúdo clínico |
| settings | key text, value jsonb, updated_by uuid | key UNIQUE; identidade, contatos, regras e limites aprovados |

### 6.1 Diagrama ER

```mermaid
erDiagram
 USERS ||--o{ USER_ROLES : recebe
 ROLES ||--o{ USER_ROLES : vincula
 ROLES ||--o{ ROLE_PERMISSIONS : concede
 PERMISSIONS ||--o{ ROLE_PERMISSIONS : define
 USERS ||--o{ MFA_CREDENTIALS : protege
 USERS ||--o{ IMPERSONATION_SESSIONS : operador
 USERS ||--o{ IMPERSONATION_SESSIONS : alvo
 AUTH_SESSIONS ||--o{ IMPERSONATION_SESSIONS : origina
 IMPERSONATION_SESSIONS o|--o{ AUDIT_EVENTS : rastreia
 USERS ||--o{ AUTH_SESSIONS : possui
 USERS ||--o{ AUTH_TOKENS : solicita
 USERS ||--o{ BENEFICIARY_LINKS : vincula
 BENEFICIARIES ||--o{ BENEFICIARY_LINKS : recebe
 BENEFICIARIES ||--o{ APPLICATIONS : possui
 USERS ||--o{ APPLICATIONS : solicita
 APPLICATIONS ||--o{ APPLICATION_DOCUMENTS : inclui
 DOCUMENT_TYPES ||--o{ APPLICATION_DOCUMENTS : classifica
 FILES ||--o{ APPLICATION_DOCUMENTS : armazena
 APPLICATIONS ||--o{ APPLICATION_EVENTS : registra
 APPLICATIONS ||--o{ COMPLEMENT_REQUESTS : recebe
 APPLICATIONS ||--o| CARDS : origina
 BENEFICIARIES ||--o{ CARDS : possui
 CARD_TEMPLATES ||--o{ CARDS : define
 CARDS ||--o{ BADGES : origina
 USERS ||--o{ DEVICE_TOKENS : possui
 USERS ||--o{ NOTIFICATIONS : recebe
 USERS ||--o{ LEGAL_ACCEPTANCES : aceita
 LEGAL_VERSIONS ||--o{ LEGAL_ACCEPTANCES : registra
 USERS ||--o{ AUDIT_EVENTS : executa
```

### 6.2 Constraints e consistência

Prisma deve representar todas as FK explícitas, relações inversas e enums. Aplicar SQL nas migrations para índices parciais não representáveis pelo ORM. Exemplos (nomes devem corresponder aos `@@map` e `@map` do schema):

```sql
CREATE UNIQUE INDEX one_open_complement ON complement_requests(application_id) WHERE status = 'OPEN';
CREATE UNIQUE INDEX one_active_card ON cards(beneficiary_id) WHERE status IN ('GENERATING','ACTIVE');
CREATE UNIQUE INDEX active_user_role ON user_roles(user_id, role_id) WHERE revoked_at IS NULL;
CREATE UNIQUE INDEX active_impersonation_actor ON impersonation_sessions(actor_id) WHERE ended_at IS NULL;
ALTER TABLE impersonation_sessions ADD CONSTRAINT distinct_actor_target CHECK (actor_id <> target_id);
CREATE INDEX audit_actor_time ON audit_events(actor_id, occurred_at);
CREATE INDEX audit_effective_time ON audit_events(effective_user_id, occurred_at);
CREATE INDEX applications_queue ON applications(status, submitted_at);
CREATE INDEX audit_entity_time ON audit_events(entity_type, entity_id, occurred_at);
CREATE INDEX jobs_queue ON jobs(status, next_run_at);
```

Para renovação, preparar nova versão sem quebrar a carteira vigente, substituindo atomicamente na publicação; ajustar o índice/estado de preparação conforme estratégia aprovada. Não invalidar carteira existente em caso de falha do worker. Aprovação concorrente: transação com controle otimista `version`, criação idempotente de carteira/job e log. Protocolo por sequência PostgreSQL. Para crachás, travar configuração/contador em transação para impedir ultrapassagem concorrente. Encerrar sessões assistidas expiradas antes de abrir nova sessão sob lock do operador. Worker reclama jobs com `FOR UPDATE SKIP LOCKED`, lease e retry exponencial; tratar notificações duplicadas de provedor. Guardar token QR bruto somente cifrado ou recuperar da arte privada gerada, nunca nos logs; armazenar hash para consulta pública. Índices, restrições de status e migrações testados em PostgreSQL real. Auditoria imutável por permissões do banco, retenção conforme Prefeitura.

## 7. Contrato da API

Prefixo `/api/v1`, JSON, paginação `page/limit` com limite máximo, validação DTO, erros com `code`, `message`, `fieldErrors`, `requestId`. 401 sem sessão, 403 sem autorização, 409 conflito de estado, 422 regra de negócio, 429 limite de requisições. Toda rota interna exige autenticação e checagem granular de permissão, escopo e propriedade. Nunca aceitar role, requesterId, status de aprovação ou ID de operador enviados arbitrariamente pelo cidadão.

| Método | Rota | Finalidade |
|---|---|---|
| POST | /auth/register, /auth/login, /auth/refresh, /auth/logout | Conta e sessão |
| POST | /auth/verify-email, /auth/forgot-password, /auth/reset-password | Tokens e recuperação |
| GET/PATCH | /me | Perfil |
| GET | /me/permissions | Permissões efetivas e escopos |
| GET/POST | /admin/roles | Listar/criar perfis |
| GET/PATCH | /admin/roles/:id | Detalhar/editar perfil |
| POST | /admin/roles/:id/clone, /admin/roles/:id/deactivate | Clonar/desativar perfil |
| PUT | /admin/roles/:id/permissions | Substituir concessões autorizadas |
| GET | /admin/permissions | Catálogo de ações |
| PUT | /admin/users/:id/roles | Atribuir perfis autorizados |
| POST | /admin/users/:id/invite, /admin/users/:id/unlock, /admin/users/:id/reset-password, /admin/users/:id/revoke-sessions | Operações independentes |
| GET | /superadmin/dashboard, /superadmin/users, /superadmin/users/:id/activity | Painel e timeline |
| GET | /superadmin/sessions, /superadmin/impersonations | Sessões e histórico assistido |
| POST | /auth/mfa/enroll, /auth/mfa/verify, /auth/step-up | MFA e reautenticação |
| POST | /superadmin/impersonations | Iniciar com e-mail, motivo, ticket opcional e prova step-up |
| POST | /superadmin/impersonations/:id/end | Revogar e retornar à sessão original |
| GET | /legal/current | Termos vigentes |
| POST | /legal/acceptances | Registrar aceite/ciência |
| GET/POST | /beneficiaries | Listar próprios e cadastrar |
| GET/PATCH | /beneficiaries/:id | Detalhes e edição autorizada |
| POST | /beneficiaries/:id/links | Solicitar vínculo |
| GET | /document-types | Requisitos ativos |
| POST | /files | Upload autenticado multipart |
| GET | /files/:id/download | Download autorizado e temporário |
| GET/POST | /applications | Listar próprios/criar rascunho |
| GET/PATCH | /applications/:id | Consultar/editar rascunho |
| POST | /applications/:id/documents | Associar arquivo autorizado |
| POST | /applications/:id/submit | Protocolar |
| POST | /applications/:id/complement | Responder pendência |
| GET | /applications/:id/history | Timeline |
| GET | /cards, /cards/:id | Carteiras próprias |
| GET | /cards/:id/pdf, /cards/:id/image | Download autenticado |
| GET | /public/verify/:token | Verificação pública mínima |
| GET/PATCH | /notifications, /notifications/:id/read | Caixa de notificações |
| POST/DELETE | /devices, /devices/:id | Registrar/remover token |
| GET | /admin/dashboard, /admin/applications | Indicadores e fila |
| GET | /admin/applications/:id | Detalhe de análise |
| POST | /admin/applications/:id/assign | Assumir análise |
| POST | /admin/applications/:id/approve | Aprovar |
| POST | /admin/applications/:id/reject | Rejeitar com motivo |
| POST | /admin/applications/:id/request-complement | Pedir complementação |
| POST | /admin/links/:id/verify | Conferir vínculo |
| GET | /admin/cards | Carteiras emitidas |
| POST | /admin/cards/:id/retry, /admin/cards/:id/revoke | Retry e revogação autorizada |
| GET/POST | /admin/badges | Listar e solicitar crachá |
| POST | /admin/badges/:id/transition | Atualizar produção/entrega |
| GET/POST | /admin/users | Gestão de usuários |
| PATCH | /admin/users/:id | Alterar perfil/status permitido |
| GET | /admin/reports/export.xlsx | Exportação por filtros |
| GET | /admin/audit | Auditoria paginada |
| GET/PATCH | /admin/settings | Configurações |
| POST | /admin/legal, /admin/card-templates | Publicar versões autorizadas |
| GET | /health/live, /health/ready | Saúde da aplicação, sem segredos |

Rotas agrupadas na tabela representam endpoints separados. Exemplo de submissão: `POST /applications/{id}/submit` com `version` e chave de idempotência, resposta com `id`, `protocol`, `status`, `submittedAt`. Aprovação recebe `version` e observação; rejeição exige `reason`; complemento exige instruções e referência aos documentos/campos. Não retornar laudos em listagens. Exportar XLSX com campos mínimos, filtros de data/status, proteção contra fórmula injetada, registro de quem exportou e finalidade.

## 8. Segurança, LGPD e disponibilidade

- Senhas Argon2id, TLS, secrets fora do Git, menor privilégio, CORS restrito, CSP, CSRF e rate limit. Proteção de cinco tentativas consecutivas, logs de autenticação sem senha ou token.
- Dados de saúde e de crianças são sensíveis; Prefeitura define bases legais, retenção, direitos, procedimento de incidentes e operadores. Não usar consentimento genérico como única base legal. Acesso somente por finalidade e vínculo autorizado; auditar consultas, downloads, decisões, exportações e configurações.
- Validar MIME real, tamanho, extensão, assinatura de arquivo, antivírus e quarentena; bloquear executáveis; URLs temporárias e bucket privado. Criptografia de dados e backups; não incluir CPF/laudo em logs, push, analytics ou QR.
- Backups periódicos PostgreSQL e MinIO, cópia fora do servidor principal; proposta inicial diária e teste mensal de restauração. Monitoramento contínuo de disponibilidade, espaço, filas e erros; alertas ao suporte humano. Validar RPO/RTO/SLA com Município, não presumir percentuais ausentes.
- Hospedagem em nuvem com alta disponibilidade exigida pelo ETP: produção com serviço redundante ou mecanismo comprovado de failover, não tratar uma VPS isolada como garantia de alta disponibilidade. Dimensionar com volume real; homologação pode usar Compose simples. Verificar requisitos contratuais de localização e subcontratação antes de escolher provedores.
- Aplicativos: permissões mínimas, armazenamento seguro de sessão, sem cópia persistente de documentos sensíveis por padrão; política de privacidade e exclusão/solicitação de exclusão conforme obrigação legal e regras de loja, sem apagar indevidamente registros públicos.

## 9. Implantação e entregas

1. Dias 1–4: confirmar layout, normativo, campos, documentos, perfis, SLA, dados legados e contas das lojas; preparar infraestrutura, repositório e migrations.
2. Dias 5–10: autenticação, usuários, beneficiários, vínculos, anexos, portal cidadão e app.
3. Dias 11–16: fila, análise, complemento, aprovação, histórico, notificações e telas administrativas.
4. Dias 17–21: emissão PDF/PNG, QR, crachás, relatórios, auditoria e configuração. Submeter builds às lojas o quanto antes; aprovação externa não é garantida em prazo fixo.
5. Dias 22–26: migração se houver dados; mapear origem/destino, deduplicar, executar ensaio, reconciliar totais e hashes, homologar sem dados reais em testes não autorizados. Testes, acessibilidade, segurança, restauração e correções.
6. Dias 27–30: treinamento presencial em Ibiapina, manuais impressos do Gestor da Pasta e Aprovador, treinamento Usuário Final, entrega do normativo validado, publicação Android/iOS com identidade municipal, homologação e início do suporte. Ajustar cronograma conforme ordem de serviço; iniciar publicação e logística antecipadamente.

Entregar 50 crachás físicos estimados sob demanda, com cordões, arte e registro de entrega. Não confundir módulo de crachás com fornecimento real. Manter 12 meses de hospedagem, correções, atualizações de segurança/compatibilidade, suporte e monitoramento. Normativo deve ser aprovado pela Prefeitura; não inventar ato legal.

## 10. Testes e aceite

| Cenário | Resultado esperado |
|---|---|
| Cinco senhas erradas | Bloqueio efetivo inclusive no app |
| Cidadão altera ID na URL | Não acessa dados de terceiros |
| Vínculo pendente | Não visualiza registros preexistentes de terceiro |
| Documento obrigatório ausente | Envio rejeitado com mensagem clara |
| Arquivo malicioso | Quarentena e bloqueio de download/uso |
| Envio repetido | Um protocolo, sem duplicidade |
| Complementação | Nova versão e histórico preservados |
| Aprovações concorrentes | Uma decisão e uma emissão |
| Rejeição | Justificativa registrada e comunicada |
| Job PDF falha e repete | Não duplica carteira; retry recupera |
| QR válido/inválido/revogado | Resultado correto sem divulgar laudo |
| PDF e imagem | Download e compartilhamento web e Android/iOS |
| Push Android/iOS | Recebimento real e navegação correta |
| Secretário cadastra aprovador | Permissões corretas, sem escalar administrador |
| Perfil personalizado concede leitura sem edição | Botão oculto e API de edição retorna 403 |
| Acesso por ID fora do escopo | Negado mesmo com permissão de módulo |
| Permissão removida durante sessão | Revogação efetiva na próxima requisição |
| Usuário tenta delegar ação que não possui | Negado e auditado |
| Endpoint sem política declarada | Negado por padrão |
| SuperAdmin inicia acesso assistido | MFA, motivo, sessão curta e banner obrigatórios |
| Senha SuperAdmin no login de terceiro | Negado |
| Sessão assistida tenta aprovar, exportar ou alterar senha | Negado e auditado |
| Sessão assistida termina ou expira | Token inválido; retorno seguro à conta própria |
| Auditoria de acesso assistido | Identifica operador real e usuário efetivo |
| Último SuperAdmin ativo | Não pode ser desativado sem substituição |
| Crachá entregue | Registro e controle do quantitativo efetivo |
| Exportação XLSX | Abre no Excel, filtros e auditoria |
| Aceite de termo novo | Versão registrada sem apagar aceites anteriores |
| Auditoria | Histórico de ações, consultas e decisões |
| Acessibilidade | Navegação teclado, leitor de tela e contraste |
| Backup restaurado | Dados, anexos e QR coerentes |
| Lojas | Links oficiais Android e iOS funcionais |
| Migração | Reconciliação e aceite municipal |

## 11. Rastreabilidade mínima

RBAC granular, perfis personalizados, painel SuperAdmin e acesso assistido são requisitos adicionais do projeto, com evidências de testes da seção 10; não atribuir esses detalhes ao edital.

| Fonte | Exigência | Evidência |
|---|---|---|
| ETP 8.1 | Portal responsivo e perfis | Teste web por perfil |
| ETP 5 e 8.1 | Android/iOS publicados e notificações | Links lojas e teste push |
| ETP 7 e 8.1 | Cadastro, documentos, foto, solicitação, análise | Teste ponta a ponta |
| ETP 8.1 | QR, PDF, imagem, compartilhamento | Arte homologada e teste QR |
| ETP 8.1 | Auditoria, gestão secretário, limite 5 tentativas | Testes de autorização e logs |
| ETP 8.1 | Termo, privacidade, Excel | Versões, aceite e XLSX |
| ETP 5 | Acessibilidade e proteção de dados | Checklist e testes |
| ETP 8.1 | 50 crachás sob demanda | Arte, comprovantes e controle |
| ETP 8.1 | Hospedagem HA, manutenção, suporte e backup | Evidências operacionais |
| ETP 8.1 | Treinamento presencial, manuais impressos, normativo | Lista presença e recibos |
| TR 4 e 5 | Vigência 12 meses e implantação em 30 dias | Cronograma, aceite e contrato |

## 12. Ordem de execução para agente programador

Implementar primeiro a fundação e schema Prisma completo com migrations e seed seguro; incluindo RBAC, seed de perfis, MFA e acesso assistido; depois API e testes de regras, portal Next.js, app Expo, geração de carteiras, operação e deploy. Cada módulo precisa de DTO, service, controller, guard, testes e telas reais quando aplicável. Entregar código integral, sem mocks em produção, sem TODO nos fluxos obrigatórios, sem segredos reais no repositório. Criar README com comandos de instalação, migration, seed, execução, build e deploy; `.env.example`; OpenAPI; testes unitários, integração PostgreSQL e E2E; evidências de homologação. Confirmar decisões pendentes antes de emitir carteira real. Não afirmar aderência integral até validar todos os requisitos com os documentos originais e executar os testes. Este é o modelo lógico e contrato de implementação, não um schema Prisma executável nem código pronto.
