# CIPTEA Digital — Ibiapina/CE

Implementação da especificação `IBIAPINA_CIPTEA_PROJETO_V3_PERMISSOES (1).md`.

## Estado atual

Referência consolidada de 07/12/2026: comece pelo [guia de entrega ao gestor](docs/GUIA-DE-ENTREGA.md), com [roteiro de aceite](docs/ROTEIRO-DE-ACEITE.md), [decisões necessárias](docs/DECISOES-PARA-O-GESTOR.md) e [resultados dos testes](docs/RELATORIO-TESTES-ENTREGA.md). O código está preparado para transferência e homologação local. Publicação oficial, contas, assinaturas e aceite municipal continuam na etapa com o gestor. Os parágrafos datados abaixo descrevem a evolução do projeto.

Em 06/12/2026 foi entregue a [primeira etapa multiplataforma](docs/MULTIPLATAFORMA.md): contratos e transporte compartilhados, convite administrativo específico de famílias com ativação e aceites, e autenticação móvel com sessões separadas, rotação e detecção de reutilização. A Web já utiliza o transporte compartilhado. A migration de sessões móveis deve preceder o uso desta versão da API no ambiente de destino; não foi aplicada ao banco principal nesta etapa.

Na continuação foi criado o [aplicativo das famílias Expo/React Native](docs/APLICATIVO.md), com login, sessão protegida, beneficiários, criação/acompanhamento de solicitações, foto/documentos, resposta à complementação, carteiras com visualização e compartilhamento PDF/PNG e caixa de notificações com marcação de leitura. A cliente confirmou funcionamento até a caixa de notificações no iPhone. A estrutura de alertas push foi implementada e testada com provedor simulado, aguardando credenciais e build próprio para entrega real. Bundles iOS/Android e integração HTTP/armazenamento/antivírus validados, sem APK/AAB/IPA assinado ou publicação. Publicação e assinaturas serão tratadas com o gestor; entrega final Android prevista em .aab. Consulte o guia para gateway LAN, comandos e limitações da demonstração.

Fundação do backend em desenvolvimento. Não é uma entrega completa nem está autorizada para produção. O início com `NODE_ENV=production` é bloqueado até a conclusão da segurança, dos fluxos e da homologação.

Implementado: modelo relacional e migrations, catálogo granular de permissões, perfis iniciais, login com sessão opaca em cookie, logout, CSRF, bloqueio de tentativas, MFA TOTP com prevenção de replay, step-up, criptografia autenticada, gerenciamento inicial de concessões, atribuição de perfis e endpoints técnicos do SuperAdmin. A API acessa PostgreSQL real.

O backend também possui cadastro cidadão com termos versionados, confirmação de e-mail, recuperação de senha, beneficiários, vínculos verificados manualmente, rascunhos, anexação de documentos conferidos, protocolo idempotente, fila, complementação, rejeição, aprovação e criação transacional de carteira em preparação/job. Notificações internas e e-mail por outbox estão implementados; o SMTP local foi exercitado em integração real. Operações autenticadas e recusas deixam auditoria sem conteúdo de documentos, senhas ou tokens.

Arquivos têm endpoints de upload, consulta de estado e download autorizado, criptografia binária, validação de formato e worker para protocolo ClamAV. A integração real com armazenamento privado e antivírus foi exercitada localmente; os serviços do futuro ambiente oficial ainda precisam de homologação. Sem servidor configurado, uploads/downloads são bloqueados. Sem antivírus, não existe liberação automática da quarentena.

O portal Next.js está executável e conectado à API: página inicial, login/cadastro/recuperação, termos e privacidade, área cidadã com beneficiários, rascunhos, documentos, acompanhamento e notificações, fila administrativa, MFA e painel técnico com editor granular de perfis, revisão de diferenças, sessões e atividades. Menus usam permissões retornadas pelo servidor; a API permanece responsável pela autorização. Os layouts desktop/mobile foram conferidos em navegador real.

Em 01/12/2026 foram acrescentados convites de uso único, ativação/desativação/desbloqueio de contas, emissão privada PDF/PNG com QR, modelos versionados, fluxo de crachás e configuração explícita de quantitativo. O antivírus real e o armazenamento privado foram testados. A emissão automática permanece desativada sem a origem de verificação configurada e depende dos pré-requisitos municipais.

A recuperação de MFA por senha e código de emergência está implementada, sujeita à política municipal homologada; veja [o procedimento](docs/RECUPERACAO-MFA.md). A gestão de perfis também permite editar nome, copiar permissões sem membros e desativar com revogação de sessões, respeitando delegação e proteção contra autoalteração.

Em 03/12/2026 foi implementado o [acesso assistido de suporte](docs/ACESSO-ASSISTIDO.md): sessão web separada de até 15 minutos, consulta reduzida e mascarada de solicitações, política formal com operadores/titulares autorizados, auditoria e notificação interna. Não foi ativado no banco principal. A visão de suporte não reproduz todas as telas do cidadão.

Também em 03/12/2026 foram implementados [relatórios operacionais](docs/RELATORIOS.md) de solicitações, carteiras, crachás e auditoria, com filtros, totais, paginação e exportação XLSX. Os alcances das permissões são intersectados; nome do beneficiário exige autorização adicional. Nenhuma concessão municipal foi ativada automaticamente.

A revisão atual inclui conferência de vínculos, renovação/segunda via e manutenção administrativa, com alcance descrito em [REVISAO-ADMINISTRATIVA.md](docs/REVISAO-ADMINISTRATIVA.md). Permanecem pendentes a homologação municipal e do destino, eventual migração dos dados reais, testes físicos completos, builds assinados Android/iOS, entrega real de push e operação oficial. Aprovação de pedido não significa emissão concluída. Consulte [transferência e limitações](docs/TRANSFERENCIA.md) para continuar em outro computador; o código não constitui entrega integral homologada.

## Executar localmente

Pré-requisitos: Node.js 24, npm, Docker Desktop com engine Linux ativo.

1. Copie `.env.example` para `.env`, caso não exista. Configure senhas locais independentes e aleatórias. A senha em `DATABASE_URL` deve corresponder a `POSTGRES_PASSWORD` e estar codificada para URL quando necessário.
2. Gere duas chaves independentes com `node -e "process.stdout.write(require('crypto').randomBytes(32).toString('hex'))"`. Configure `DATA_ENCRYPTION_KEY` e `LOOKUP_HMAC_KEY`. Não publique essas chaves. O arquivo `.env` é ignorado pelo Git.
3. Execute os comandos abaixo na raiz.

```powershell
npm ci
docker compose --env-file .env -f infra/compose.yml up -d postgres mailpit
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev:api
```

Em outro terminal, execute `npm run dev:web` e abra `http://localhost:3000`. Para verificar a compilação do portal, use `npm run build:web`.

PostgreSQL local: `localhost:55432`. A porta alternativa evita interferir com bancos existentes na porta 5432. API: `http://localhost:3001/api/v1`. OpenAPI de desenvolvimento: `http://localhost:3001/docs`. O comando de desenvolvimento compila antes de iniciar; após editar TypeScript, execute novamente o build para atualizar o código observado pelo Node.

Mailpit captura e-mails de desenvolvimento em `http://localhost:8025`, com SMTP local na porta 1025. Ele não entrega mensagens à Internet e não deve receber dados reais. A API usa as variáveis `SMTP_*`; os corpos e destinatários do outbox são cifrados e os jobs carregam apenas IDs.

O Compose é para desenvolvimento e não representa alta disponibilidade de produção. Conforme decisão atual do proprietário por uma opção gratuita, o armazenamento usa Garage compatível com S3, sem licença comercial. Execute `npm run storage:init` e consulte [a configuração de armazenamento](docs/ARMAZENAMENTO.md). As credenciais permanecem no `.env` local. Conexões remotas exigem TLS; a aplicação verifica a privacidade antes de liberar arquivos. Execute `npm run build` e `node scripts/storage-smoke.cjs` para verificar a integração real.

## Bootstrap administrativo

O seed não cria senha padrão. Para criar a primeira conta técnica, configure temporariamente `BOOTSTRAP_EMAIL` e `BOOTSTRAP_PASSWORD` com uma senha aleatória de pelo menos 16 caracteres e execute `npm run db:seed`. Remova essas variáveis depois. O bootstrap recusa alterar contas existentes.

O SuperAdmin recebe concessões técnicas explícitas; não recebe aprovação de CIPTEA nem leitura de laudos. CITIZEN recebe somente ações próprias previstas na especificação. Perfis municipais internos permanecem sem concessões até aprovação da matriz e das designações. A atribuição do perfil protegido não é exposta pela API. Mudanças de concessões pelo seed invalidam sessões afetadas.

## Autenticação e MFA

1. `POST /api/v1/auth/login`, com `email` e `password`, estabelece cookie HttpOnly e retorna `csrfToken`.
2. Nas operações autenticadas de escrita, envie o cookie, o cabeçalho `Origin` igual a `WEB_ORIGIN` e `X-CSRF-Token`.
3. `POST /api/v1/auth/mfa/enroll`, com a senha atual, devolve uma URI de provisionamento para aplicativo autenticador. O segredo fica cifrado no banco. Não registre a resposta em logs.
4. `POST /api/v1/auth/step-up`, com `password` e `code`, ativa/verifica o segundo fator e autoriza operações privilegiadas por cinco minutos.
5. `POST /api/v1/auth/mfa/verify` verifica um código sem conceder step-up. Um código já usado não pode ser repetido.

Essa é a autenticação web. Tokens móveis rotativos ainda estão pendentes. Recuperação de fator com senha e código de emergência exige política homologada; casos sem código dependem de procedimento municipal formal. A duração de bloqueio de quinze minutos é a proposta do documento e continua sujeita à validação municipal.

## Fluxo de solicitações

O cadastro público só funciona quando termos e privacidade reais estiverem publicados e SMTP configurado. Não há textos jurídicos fictícios no seed. O cidadão confirma o e-mail antes do login. Tokens de confirmação/reset são de uso único, guardados como hash; os links usam fragmento de URL para evitar colocar o token nos registros de requisições HTTP.

Beneficiários novos podem ter rascunhos enquanto o vínculo está pendente. Isso não libera registros preexistentes de terceiros. O cadastro usa CPF cifrado e HMAC para duplicidade. Correções de identidade já verificada aguardam definição do procedimento municipal; endereço e contato não alteram snapshots emitidos/submetidos.

Envio exige vínculo verificado, aceite das versões vigentes, documentos com estado `CLEAN` e regra municipal homologada. `PATCH /admin/settings` recebe a configuração `issuance.policy`: aprovação, referência normativa, tipo da foto, template, obrigatoriedade de CPF, campos, validade e segregação de decisão. Não há regra habilitada por padrão. Essa configuração técnica não substitui aprovação formal pela Prefeitura.

Envio, resposta a complementação e decisões exigem `Idempotency-Key` UUID e `version`. As versões enviadas e seus documentos são imutáveis. Complementação mantém o protocolo e preserva os arquivos anteriores. A aprovação exige operador atribuído e cria carteira `PREPARING` mais job `ISSUE_CARD`, na mesma transação. O worker usa o snapshot aprovado, gera PDF/PNG, verifica os arquivos no ClamAV e só conclui a emissão após confirmar novamente os pré-requisitos. Regras alteradas após o envio exigem nova conferência.

Mais detalhes e limites de teste: [docs/FLUXO_BACKEND.md](docs/FLUXO_BACKEND.md).

## Verificação

```powershell
npm run test
npm run test:integration
npm audit
```

Para o teste em navegador, depois dos builds de API/web e da integração, execute `npm run test:browser`. Ele utiliza Chrome instalado, portas locais 3000/3001 livres e somente o banco `ciptea_test`; inicia e encerra os próprios servidores. Usuários/perfis sintéticos são criados apenas nesse banco. As capturas ficam em `output/web/`. O teste cobre login, cookie HttpOnly, cadastro de beneficiário, rascunho, bloqueio de envio, MFA e alteração granular com confirmação no SuperAdmin, além de teclado e ausência de transbordamento nos layouts móveis.

Os testes de integração criam e migram exclusivamente o banco local `ciptea_test`; recusam hosts remotos. Usam dados sintéticos próprios e deixam o histórico para inspeção. Não executam limpeza do banco principal. A compilação deve preceder a integração, como ocorre em `npm run test`.

Os testes cobrem criptografia de campos/arquivos, vetores HOTP, replay TOTP, autorização por escopo, ausência de política, CSRF, delegação, invalidação de sessão, constraints, imutabilidade, bloqueio de erros concorrentes, cadastro, SMTP, recuperação e fluxo de solicitações. O protocolo clamd é exercitado com servidor de protocolo exclusivo de teste; isso não constitui homologação do motor antivírus. Os testes do fluxo usam metadados sintéticos de documentos conferidos no banco isolado; não atestam armazenamento externo ou emissão. Não substituem a matriz completa de aceite.

## Banco e segurança

Use credenciais distintas para migrations e aplicação em produção. O usuário local do Compose é exclusivo de desenvolvimento. Os gatilhos de histórico são uma proteção adicional; a conta da aplicação em produção não poderá ser superusuária, dona das tabelas ou ter capacidade de desabilitar gatilhos.

As migrations complementam o Prisma com índices únicos parciais, sequência de protocolo e histórico imutável. Dados pessoais de beneficiários e snapshots foram modelados para armazenamento cifrado. Os respectivos serviços ainda serão implementados.

Decisões e pendências: [docs/DECISOES.md](docs/DECISOES.md). Edital, ETP e TR foram recebidos e confrontados em [docs/RASTREABILIDADE.md](docs/RASTREABILIDADE.md). Eventuais retificações, contrato assinado e norma municipal de emissão ainda precisam ser confirmados.

Prisma foi configurado conforme a [documentação oficial de atualização para a versão 7](https://www.prisma.io/docs/guides/upgrade-prisma-orm/v7), com configuração de datasource separada e adaptador PostgreSQL.
