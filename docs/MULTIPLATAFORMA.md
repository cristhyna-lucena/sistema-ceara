# Primeira etapa multiplataforma — 06/12/2026

Registro da etapa inicial. A implementação posterior do aplicativo Expo está documentada em [APLICATIVO.md](APLICATIVO.md); os limites abaixo correspondem à entrega anterior à criação do workspace móvel.

## Escopo entregue

Esta etapa prepara a integração do aplicativo das famílias. Não contém ainda aplicativo Expo, armazenamento seguro no dispositivo, APK, AAB, IPA, push ou publicação nas lojas. O portal Next.js e a API NestJS permanecem, utilizando o PostgreSQL centralizado.

`@ciptea/contracts` contém tipos compartilhados de identidade, permissões, convites e credenciais. Nesta etapa são contratos explícitos, não geração automática integral do OpenAPI. DTOs de entrada implementam os contratos principais; validação e decisões continuam no servidor. `@ciptea/api-client` fornece transporte independente de DOM, com fetch e cabeçalhos injetados. O portal já utiliza esse transporte com seu adaptador de cookies/CSRF.

## Convites de famílias

- `POST /api/v1/admin/families/invite`: nome e e-mail; exige contexto interno, MFA, step-up e `users.invite_family` MUNICIPAL. Essa permissão não é concedida automaticamente a nenhum perfil municipal nem ao SuperAdmin.
- Conta nova: contexto CITIZEN, perfil fixo CITIZEN ativo com alcances OWN, senha aleatória desconhecida, convite cifrado no outbox e token de uso único com validade de 24 horas. O operador não escolhe senha ou perfis.
- Conta cidadã ainda não confirmada: preserva nome, senha, perfis e vínculos, invalida convite anterior e envia outro.
- Conta cidadã já confirmada: mantém dados e credenciais, envia instruções de login/recuperação; não cria outra conta nem redefine senha.
- Conta interna ou inativa: conflito, sem conversão de contexto ou reativação implícita.
- `POST /api/v1/auth/accept-family-invite`: token, senha própria e IDs das duas versões legais vigentes. A ativação confirma o e-mail, registra aceites, consome tokens anteriores e revoga sessões. Não verifica automaticamente vínculo com beneficiários.
- Interface: `/admin/usuarios`, formulário “Convidar família”; ativação em `/aceitar-convite-familia#token=...`. O fragmento é removido após leitura.
- Cadastro cidadão público e convites internos existentes foram preservados. A restrição a cadastro exclusivamente administrativo não foi ativada.

## Autenticação móvel

- `POST /api/v1/auth/mobile/login`: e-mail/senha; somente CITIZEN ativo com e-mail confirmado. Compartilha verificação Argon2, bloqueio após cinco erros e limites de tentativas com a infraestrutura existente.
- Retorno: `tokenType`, `accessToken`, `refreshToken`, `accessExpiresAt`, `sessionExpiresAt`. Nenhum cookie ou CSRF é emitido nesse fluxo.
- Operações usam `Authorization: Bearer <accessToken>`, sem Origin de navegador, cookies ou CSRF. Mistura de credenciais Web e mobile é recusada. A sessão Web continua exigindo seu cookie, CSRF e origem nas escritas.
- Acesso de 15 minutos; sessão absoluta de 30 dias como parâmetros técnicos desta implementação de desenvolvimento, ainda sujeitos à revisão antes de produção. Renovação não estende o prazo absoluto.
- `POST /api/v1/auth/mobile/refresh`: somente refreshToken, sem cookie/Authorization/Origin. Rotação serializada, tokens armazenados somente por SHA-256 e histórico de tokens consumidos. Reutilização revoga a sessão inteira, inclusive em renovação concorrente; o futuro adaptador móvel deve serializar renovações e persistir a nova credencial antes de novas chamadas.
- `GET /me` e `GET /me/permissions` funcionam para ambas as plataformas. Autorizações são consultadas no banco; mobile mantém apenas OWN e não entra em rotas administrativas, de suporte ou MFA administrativo.
- `POST /auth/logout` com Bearer encerra apenas aquela sessão; sessões de outros dispositivos permanecem. Revogação administrativa, troca de senha, desativação e mudanças de versão de autorização também bloqueiam credenciais móveis.
- Credenciais móveis não funcionam como cookie Web, nem cookies Web como Bearer. A renovação revalida conta e autorização sob lock; erros de reutilização persistem a revogação antes de responder.
- O futuro aplicativo deverá usar HTTPS, armazenamento seguro para refresh, acesso preferencialmente em memória e limpeza dos dados locais ao sair. Não implementar persistência de senha ou armazenamento de tokens em AsyncStorage.

## Banco e atualização

Migration aditiva `202612060001_mobile_sessions`: audience WEB por padrão, expiração de acesso móvel, constraint e tabela de histórico de refresh. Sessões existentes são classificadas WEB. Campo `refreshHash` antigo preservado por compatibilidade, sem ser usado pelo novo mecanismo.

Aplicar migration antes de iniciar esta versão da API no ambiente de destino. Nesta etapa não foi aplicada migration ou seed ao banco principal. Fixtures usam banco descartável ou banco de testes identificado. A demonstração salva pode ser atualizada pelo roteiro específico, com concessões exclusivamente sintéticas.

## Verificação e teste manual

```powershell
npm ci
npm run db:generate
npm test
npm run test:integration
npm run test:family-mobile
npm run typecheck -w @ciptea/web
npm run test:browser
```

O roteiro `test:family-mobile` cria e remove um banco PostgreSQL local aleatório, aplica migrations/seed somente nele e valida HTTP real. O teste de navegador inclui convite administrativo, ativação com termos, login cidadão e layouts desktop/mobile, além dos fluxos anteriores. `test:browser` usa o banco sintético `ciptea_test` e portas 3300/3301, que devem estar livres.

Para retomar a demonstração sintética existente, depois do build Web com `API_INTERNAL_URL=http://127.0.0.1:3301`:

```powershell
node scripts/resume-demo-web.cjs
```

O roteiro preserva o banco e as chaves de `output/demo-web/runtime.json`, verifica portas livres e atualiza somente o banco `ciptea_demo_web_*` salvo. Mantém contas e senhas; não publica serviços externos. Não executar `demo-web.cjs` como reiniciador: ele cria outro banco.

Teste manual: entrar com a conta de gestão sintética, confirmar o autenticador, abrir Usuários, convidar um e-mail fictício e abrir a mensagem no Mailpit local em `http://localhost:8025`. Definir senha e aceitar termos; entrar com a conta criada. Convidar novamente deve preservar a conta. Usar somente dados fictícios: SMTP local não entrega e-mails pela Internet. Não inserir dados pessoais reais no ambiente de demonstração.

## Próximas etapas

Criar aplicativo Expo com navegação nativa, adaptador de sessão/armazenamento seguro, fluxos das famílias, anexos, carteiras e compartilhamento. Depois: dispositivos/push, deep links, acessibilidade, testes físicos, EAS e distribuição. A API continua bloqueada para produção; normas, matriz e operação dependem de homologação municipal. Portabilidade integral de dados/anexos e renovação/segunda via continuam pendentes.
