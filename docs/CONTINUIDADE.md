# Repositório tornado público por solicitação da cliente — 07/12/2026

A cliente indicou o gestor `JEFERSON-ASSIS`. A API recusou convite com leitura em repositório privado pessoal; nenhum convite foi registrado. Após esclarecimento, a cliente instruiu “deixe publico”. Alterada somente a visibilidade do repositório `cristhyna-lucena/sistema-ceara` para public. API e README consultados anonimamente com HTTP 200. Gestor pode consultar/baixar sem convite; não foi concedida edição. Guia de entrega atualizado. Permanecem fora do Git banco, anexos, .env, runtime e chaves. Publicar o código no GitHub não publica a aplicação em produção.

# Código enviado ao GitHub — 07/12/2026

A cliente autorizou enviar ao Git e indicou a conta Cristhyna Lucena. Git Credential Manager confirmou `cristhyna-lucena`; autenticação utilizada em memória sem imprimir/persistir tokens. Criado repositório privado `https://github.com/cristhyna-lucena/sistema-ceara`, remoto origin, branch main. Commit inicial `7c8109a` com os 294 arquivos iguais ao pacote revisado; push confirmado por SHA remoto/local. Banco, documentos, runtime, .env e chaves ignorados e não versionados. Guia recebeu o endereço de clone. Acesso do gestor ainda depende do username dele; pergunta enviada à cliente. Nenhum colaborador adicionado por suposição. GitHub armazena o código, não substitui hospedagem nem backup dos dados.

# Nova bateria completa executada pelo agente — 07/12/2026

Complemento final: a cliente esclareceu que já testou no celular e estava funcionando. Registrar a confirmação funcional sem exigir repetição; não presumir que todos os cenários de leitor de tela, assinatura e push foram discriminados. Acrescentados quatro testes de falha de rede (upload sem repetição automática, falha após renovação, logout offline e download interrompido). Um deles detectou mensagem genérica no retry após refresh; unificada a orientação ENVIO-01 para multipart nas duas tentativas. Todos os 41 testes móveis passaram; tipos/lint conferidos. Snapshot atualizado. Criado `RESULTADO-ACEITE-LOCAL.md` como registro preenchido de resultados técnicos e limites, mantendo roteiro formal para aceite do gestor.

A cliente pediu que o agente realize os testes e informe o resultado. Passaram os 15 conjuntos sequenciais de `test:delivery`, rodada `suite-2026-12-07T20-40-33-282Z`, 22 unitários API, 37 móveis, tipos/lint, audit sem alertas e exportações Hermes iOS/Android em `output/mobile/qa-export-1796676700705`. Acrescentados helper `upload-form.js/.d.ts` e três regressões com serializadores reais do Expo; helper mantém File direto já confirmado no iPhone. Fontes sincronizadas no snapshot ativo.

Criados `password-recovery-browser-fixture.cjs` e `check-browser-preserving-demo.cjs`. O primeiro testa reset de conta interna sintética pelo link gerado, origem/porta/token, revogação, senha antiga/replay recusados e MFA mantido. A primeira execução falhou no seletor exato do campo com ajuda; corrigido para prefixo e repetida. O segundo verifica PIDs/comandos e pausa somente serviços salvos para liberar portas, com retomada sem seed/migration/concessões. Teste amplo do navegador passou com recuperação nova, família, rascunho, MFA, administração/perfis, relatórios/XLSX e layouts. Logs anterior e final preservados, captura do reset inspecionada. Relatório atualizado. Readiness de distribuição recusa configurações oficiais ausentes e confirma AAB; não publicar/desbloquear produção.

# Correção de upload físico — 07/12/2026

Confirmação posterior da cliente: “Agora deu certo.” Upload do comprovante no iPhone confirmado após envio direto de File. Os 34 testes móveis, tipos e lint também passaram nesta revisão. Esta confirmação cobre o envio reportado, não todos os cenários físicos do roteiro. Regenerar o pacote com esta revisão antes do encaminhamento.

Retorno posterior: a cliente ainda viu a mensagem antiga. Upload alterado para anexar diretamente `File`, conforme o exemplo do SDK, evitando conversão intermediária para Blob/FileReader. Mensagem de falha multipart diferenciada com ENVIO-01; gateway registra somente bytes/status/tempo ou aborto, sem nomes, cabeçalhos, IDs ou conteúdo. Runtime sincronizado, gateway próprio verificado antes de reiniciar e health 200; bundle iOS conferido com File direto e nova mensagem. Tipos e lint passaram. Não considerar upload físico resolvido até novo ensaio da cliente. Pacotes anteriores a esta alteração são históricos e devem ser substituídos após confirmação e nova geração.

A cliente reportou mensagem de conexão no comprovante do beneficiário ao enviar PNG de cerca de 2,3 MB. Safari alcançava o gateway e o bundle tinha a origem correta. Identificada incompatibilidade entre a referência legada `{uri,name,type}` do upload e o serializador do fetch global do Expo SDK 58. `DocumentUpload` agora confere existência do arquivo e envia Blob obtido de `File.slice`, com MIME e nome explícitos. Correção comum a comprovantes e anexos de solicitações; não relaxa validações do servidor. Serializador instalado do Expo reproduziu rejeição do formato antigo e aceitou Blob com nome acentuado. 34 testes móveis, tipos e lint aprovados. Fonte sincronizada no snapshot ativo fora do OneDrive. Ainda depende de confirmação do envio no iPhone; não registrar teste físico como aprovado antes do retorno da cliente. Documentação consultada: https://docs.expo.dev/versions/v58.0.0/sdk/filesystem/#uploading-files-using-expofetch . Regenerar pacote após esta correção; pacote anterior permanece histórico.

# Organização da entrega ao gestor — 07/12/2026

Preparados `GUIA-DE-ENTREGA.md`, `ROTEIRO-DE-ACEITE.md` e `DECISOES-PARA-O-GESTOR.md`, com navegação a partir do README e TRANSFERENCIA. Separados resultados locais, aceite municipal e publicação oficial. Checklist preenchível não equivale a aprovação. Corrigidas no README referências antigas a armazenamento/antivírus e funções já implementadas. Pacote de código deve ser regenerado e ter integridade e inclusão destes documentos conferidas. Nenhum envio externo autorizado nesta etapa; a cliente quer preparar tudo antes de encaminhar com o gestor. Contas, dados e serviços da demonstração preservados.

# Complemento — jornada completa e links nativos — 07/12/2026

A cliente autorizou continuar as pendências e pediu que o agente execute. Foi concluído `npm run test:portal-flow`: jornada completa no Edge com família, operador de vínculos e analista distintos; login/TOTP reais dos operadores; cadastro, comprovante privado/ClamAV, verificação do vínculo com finalidade, rascunho, foto/laudo, protocolo, complemento e reenvio com protocolo preservado, aprovação, emissão real PDF/PNG, downloads pela família, aviso e autenticidade pública sem nome. Banco/bucket aleatórios descartados. Nenhuma regra ou conta da demonstração foi alterada. Capturas `output/web/fluxo-portal-complemento.png`, `fluxo-portal-carteira.png` e `fluxo-portal-verificacao.png` geradas; as duas últimas inspecionadas. As telas de análise e carteira emitida tiveram axe sem violações. O conjunto foi incorporado a `test:delivery`, que agora tem 15 etapas. `output/entrega/resultado-final.json` inclui esse resultado observado; os 14 anteriores não foram repetidos indiscriminadamente.

Preparados Universal Links/App Links, opt-in e desabilitados: `apps/mobile/src/release/native-links.js/.d.ts`, integração no `app.config.ts` e `scripts/prepare-native-links.cjs`. Validam origem HTTPS sem query/fragmento/caminho/credenciais/porta, Team ID, identificadores sem marcador de teste e SHA-256 de certificado Android. Configuram somente três caminhos exatos de convite da família, redefinição e confirmação; não registram administração. O parser existente continua exigindo token no fragmento e ação explícita do usuário. CLI gera associações públicas localmente, sem publicar. O modo `--synthetic` foi validado e separa arquivos de ensaio em `output/mobile/native-links-synthetic`; não existem associações oficiais preparadas. Os dados sintéticos não devem ser publicados. Ver `docs/LINKS-NATIVOS.md` e `docs/ACEITE-PORTAL-COMPLETO.md`.

Validação: 34 testes móveis aprovados, tipos e lint sem avisos após corrigir notação de arrays no `.d.ts`. A configuração Expo de produção foi avaliada com valores sintéticos e filtros Android de caminho exato; arquivos Apple/Android gerados/validados localmente. Nenhuma chamada de associação de domínio, conta EAS, assinatura ou publicação foi realizada. Sem alteração de dependências ou migrations. Os arquivos da configuração opcional foram sincronizados no snapshot móvel fora do OneDrive; desenvolvimento mantém a opção desligada e Metro ativo (sessão 61429 histórica, conferir antes de retomar). Manifesto confirmou ausência de domínio associado na demonstração. Portal/API/Metro responderam 200. Corrigidos também rótulos de renovação/segunda via que continham interrogações no painel de análise e gerado novo build pelo `refresh-demo-web.cjs`.

Atualizados relatório de testes, revisão administrativa, guia do aplicativo e exemplo de configuração. Restam execução física e etapas oficiais que exigem acesso ao aparelho, domínio/HTTPS, contas/credenciais/identificadores do gestor e homologação municipal. Não remover o bloqueio de production nem inventar essas aprovações. O agente pode executar a parte técnica quando esses acessos existirem, mas o ambiente atual não controla um iPhone físico. A publicação e assinaturas continuam na etapa com o gestor conforme preferência anterior.

---

# Estado para continuidade — revisão final para entrega — 07/12/2026

A cliente pediu testar tudo e corrigir o necessário para entrega. A rodada local foi concluída com 14 conjuntos integrados aprovados considerando as últimas execuções, 22 testes unitários da API, 31 do aplicativo, tipos/lint móveis e build Web/API aprovados. O portal compilado foi exercitado no Edge (família/termos/ativação, cidadão, rascunho/bloqueios, MFA/recuperação, perfis, teclado, relatórios/XLSX, desktop/mobile). Onze estados/rotas passaram pelas regras automáticas de acessibilidade selecionadas; itens inconclusivos e limites estão no relatório, sem certificação integral.

Consultar `docs/RELATORIO-TESTES-ENTREGA.md` para resultados, correções e pendências. `output/entrega/resultado-final.json` consolida 14/14; os logs das tentativas anteriores permanecem em `suite-*`. Não apagar falhas para representar todas as tentativas como aprovadas. A repetição direcionada de usuários/MFA corrigiu os dois resultados pendentes da última bateria. O teste visual do comprovante passou após preparar o MFA do operador depois do fluxo do cidadão. O teste de limite de recuperação foi corrigido para não depender da mesma janela de minuto, sem afrouxar a regra da API. Um runner foi interrompido para evitar sobreposição com o navegador amplo; seu banco sintético foi conferido e removido, sem tocar nos bancos reais.

Implementada manutenção de usuários existentes: consulta mínima, edição de nome, atribuição de perfis internos com confirmação, versão de autorização esperada e revogação de sessões; proteção de contas próprias/protegidas e autoridade de delegação mantidas. Não converter contexto cidadão nem ampliar acessos da cliente. Corrigidos rótulos acessíveis de seleção/confirmação e contraste da página inicial. Ícones padrão do Expo foram substituídos na configuração ativa por PNG/SVG da marca branca/verde já usada no sistema. Arte oficial/impressão permanece para homologação.

Dependências: nove alertas moderados iniciais foram resolvidos. O fingerprint 0.22.0 foi declarado como ferramenta de desenvolvimento para aplicar a substituição de minimatch por 11.0.10 no workspace; ExcelJS usa glob 14.0.6 nos archiver-utils e unzipper 0.12.5. `npm audit` final: zero; `npm ls --all`: consistente; escrita/leitura normal e em fluxo de XLSX aprovadas. Instalação nova pelo lockfile concluída no snapshot local. Não executar `audit fix --force` nem downgrade de Expo para seguir sugestões automáticas antigas. Aviso de depreciação pg/Prisma permanece documentado e não implica falha na configuração atual.

Recuperação: `test:restore` agora restaura em conjunto schema/dados sintéticos, metadados de arquivo, objeto cifrado e chave original, conferindo hash e acesso anônimo negado. Isso não é backup do banco real nem ensaio do ambiente de produção. Gerado `docs/DICIONARIO-DADOS.md` com 33 modelos. O pacote de código também verifica possíveis segredos locais conhecidos e continua excluindo `.env`, runtime, banco, anexos, chaves e resultados.

Disponibilidade final: portal `http://localhost:3300`, API `127.0.0.1:3301`, gateway privado `192.168.1.7:3311/api/v1` e Metro `8081`. Contas, chaves e banco salvos da demonstração preservados, sem regra homologada ou concessão nova. `refresh-demo-web.cjs` compila em `.next/build-*` novo antes de substituir o servidor verificado; registra `webBuildDir` no runtime e preserva saídas anteriores. `resume-demo-web.cjs` respeita esse diretório. O OneDrive bloqueou remoção de diretórios gerados; a revisão automática também rejeitou uma tentativa de remover diretórios vazios. Foi usada nova pasta de build sem insistir na exclusão.

**Metro atual roda fora do OneDrive**: o watcher da instalação original passou a falhar com `EINVAL/readlink` em reparse points de dependências após as atualizações. O snapshot foi criado por `scripts/prepare-mobile-runtime.cjs`, fora da sincronização, sem `.env`/chaves de servidor, com `npm ci --ignore-scripts` (1.228 pacotes). Local privado registrado em `output/mobile/local-runtime.json`; iniciar com `node scripts/start-mobile-runtime.cjs`. A fonte original continua neste workspace; futuras edições exigem preparar novo snapshot. O processo mantido ativo pertence à sessão 61429 neste turno, mas conferir processos/portas e não confiar em PID/sessão histórica ao retomar. Manifesto iOS com o ícone novo e bundle completo retornaram HTTP 200; evidência em `output/mobile/validacao-final-metro.json` (6.301.110 bytes). Exportações Hermes iOS/Android em `output/mobile/entrega-ios` e `entrega-android`. Não são builds assinados.

Etapas externas/manuais: teste físico final de anexos/galeria/leitor de tela/compartilhamento e arte impressa; dados/textos/regras/matriz oficiais; domínio/HTTPS, identificadores, EAS, Apple Developer, FCM/APNs, push real, Universal/App Links, assinatura e publicação com gestor. Android final continua AAB. A API mantém bloqueio de production e o Compose é local. Não declarar pronto para produção, backup externo confirmado ou todo comportamento possível testado. A próxima conversa deve partir deste estado, evitando repetir desenvolvimento/testes já aprovados sem uma mudança ou problema novo.

---

# Complemento de disponibilidade — 07/12/2026

Após o primeiro reinício do Metro, o crawler falhou em readlink sobre apps/web/.next/dev/types/cache-life.d.ts (artefato Next/OneDrive). Foi acrescentado apps/mobile/metro.config.js estendendo expo/metro-config e excluindo somente árvores geradas .next, api/dist, output e tmp. Configuração mantém src e packages/api-client visíveis; validado por resolução e lint. Metro anterior encerrado pelo próprio canal, retomado com --clear. Manifesto iOS e bundle completo responderam HTTP 200. Portal3300, API3301 e gateway192.168.1.7:3311 responderam HTTP 200. Gateway e Metro mantidos ativos para teste. Arquivo temporário do portal não foi apagado nem houve alteração de banco para corrigir Metro. Regenerar pacote após esse ajuste; o pacote anterior não continha a configuração nova.

---

# Continuidade — envio do comprovante de vínculo — 07/12/2026

Cliente autorizou completar o comprovante de vínculo. A inspeção encontrou envio básico já existente no portal; ele foi completado, e o fluxo foi acrescentado ao app. Native Beneficiários/detalhe agora mostra Comprovante do vínculo, situação do arquivo, envio/atualização PENDING e atualização da conferência. Seletor/galeria reutilizados via DocumentUpload extraído do ApplicationUpload, com limites/tipos do servidor, retenção do ID após upload e limpeza best-effort dos próprios arquivos de cache. Vínculos já decididos ficam sem formulário de alteração. Mensagens antigas que orientavam enviar tudo pelo portal foram corrigidas.

Portal recebeu LinkEvidence com estado/consulta periódica do arquivo e formulário condicionado às permissões. Upload compartilhado valida tipo/tamanho, bloqueia duplo envio e guarda upload conhecido para repetir só anexação. Ação compartilhada createEvidenceActions em packages/api-client reconcilia resposta perdida por GET do vínculo, não reanexa arquivo já associado e não sobrescreve tipo alterado em outra operação. Tokens/dados de tentativa não são persistidos. Falha antes de receber ID ainda pode deixar arquivo privado órfão; não declarar exactly-once ou descarte remoto automático.

Segurança: API checkEvidence trava o arquivo FOR SHARE durante a decisão. Verificação positiva agora exige evidenceFileId e kind correspondentes à prova consultada pelo operador; UI administrativa e testes atualizados. Prova/tipo desatualizados retornam 409, quarentena continua 422, aprovação não acontece pelo antivírus. Gateway permite somente POST /beneficiaries/:uuid/links para família, sem rotas administrativas. Nenhuma migration, regra homologada, concessão ou vínculo da cliente foi alterado.

Validação: 31 testes móveis; lint/typecheck mobile, typecheck e build Web; bundles iOS/Android em output/mobile/link-evidence-export. test:mobile-applications ampliado passou com HTTP real/Garage cifrado/ClamAV, substituição pendente, prova de outra conta, arquivo/tipo desatualizados, decisão autorizada e bloqueio após verificação. LINK_EVIDENCE_BROWSER=1 passou no Edge: cidadão envia PDF sintético, acompanha quarentena/CLEAN, operador baixa bytes exatos do arquivo privado, decide e cidadão vê vínculo verificado sem formulário. Captura output/web/comprovante-vinculo-cidadao.png inspecionada, além das capturas da conferência. Teste em DB/bucket descartáveis, removidos no finally; nenhuma aprovação feita no demo da cliente. Seletor/galeria nativos ainda aguardam teste físico.

Tentativas: primeira repetição de test:integration falhou no schema engine sem detalhe; repetição sequencial passou (24 resultados). Uma repetição da integração de upload tentou usar documentos ainda não conferidos. Harness passou a aguardar scan CLEAN e respeitar retries do worker, sem forçar status; teste completo subsequente com UI passou. Aviso de depreciação pg sobre query concorrente apareceu no harness; não impediu a conclusão e deve ser revisado separadamente. Não declarar todas as tentativas como aprovadas.

Disponibilidade: build Web novo gerado com API_INTERNAL_URL loopback3301. resume-demo-web retomou DB/contas/chaves salvos em localhost3300 e API3301, mantendo emissao desligada. O script foi corrigido para invalidar sessão do DEMO_MANAGER somente se suas concessões realmente mudarem. Sem seed/concessão administrativa nova. Gateway retomado em 192.168.1.7:3311 e Metro iniciado em 8081 para Expo Go. Sem publicação/assinatura. Principal .env/DB preservados.

Próximo: telas administrativas de documentos exigidos, regras gerais de emissão, modelos e textos legais, seguindo docs/REVISAO-ADMINISTRATIVA.md. Publicação e contas oficiais ficam com cliente/gestor ao final. Não considerar sistema inteiro concluído.

---

# Continuidade — revisão administrativa e fila de vínculos — 07/12/2026

Cliente autorizou iniciar a revisão administrativa após confirmar recuperação de acesso e a etapa anterior de renovação/segunda via. Criado docs/REVISAO-ADMINISTRATIVA.md comparando API, portal e requisitos, com lacunas concretas: comprovante de vínculo pelo cidadão, telas de documentos/regras/modelos/textos legais, operação de carteira/retry/revogação, manutenção de contas, portabilidade integral e homologação final. Não apresentar o sistema inteiro como pronto; publicação, assinaturas e contas oficiais continuam com cliente/gestor ao final.

Implementada fila /admin/vinculos no portal e GET /admin/links (IDs/situação/tipo/data, sem nomes/email), GET /admin/links/:id com finalidade obrigatória, MFA/step-up e concessões links.view + beneficiaries.view_sensitive + users.view MUNICIPAL. Lista exige links.list MUNICIPAL. Download permanece no endpoint privado de arquivos e respectivas permissões. Portal oferece filtro/paginação, consulta com finalidade, comprovante/estado de segurança, decisão autorizada, justificativa e confirmação humana. Interface apenas mostra as ações permitidas; servidor continua decidindo autorização/transição/prova.

Decisões existentes mantidas; corrigidos retorno 404 para vínculo inexistente/beneficiário arquivado e justificativa em branco. Aviso genérico ao titular é criado atomicamente com decisão. Não há verificação automática, concessão em seed, aprovação de políticas ou alteração de vínculo da cliente. Sem migration. Fila acessível somente a perfis autorizados, não se deve conceder poderes municipais à conta da cliente só para exibir o menu.

Validação: build API e typecheck Web passaram. scripts/link-review-fixture.cjs cobre minimização, finalidade, step-up, escopo municipal, comprovante ausente/quarentena, decisão concorrente, motivo cifrado, aviso único, 404 e bloqueio cidadão/mobile. Novo test:link-review executa em DB local aleatório descartável. LINK_REVIEW_BROWSER=1 inclui Edge headless isolado na porta 3360: fila, finalidade antes de PII, detalhe, formulário e decisão persistida; capturas desktop/mobile em output/web inspecionadas. Não equivale a dispositivo físico ou auditoria completa de acessibilidade. Comprovante da fixture é só metadado sintético, não simula arquivo real no banco da cliente.

Tentativas: primeiro teste encontrou Docker desligado. Docker Desktop iniciado em background e retomados somente containers CIPTEA postgres/mailpit/garage; nenhum volume apagado nem containers de outros projetos encerrados. Banco ficou saudável. Primeira tentativa visual encontrou Chromium não instalado; usa Edge existente. Segunda detectou locator/rótulo do seletor, corrigido com aria-label explícito. Teste específico final passou. Regressões de família anteriores passaram até o ponto de entrada visual; o runner completo com visual falhou nessas tentativas e não deve ser declarado aprovado integralmente. Teste específico final removeu seu DB e servidor de teste. Nenhum serviço externo acionado. Next dev gerou apps/web/AGENTS.md; instruções lidas e doc local Next consultada.

Próximo: fechar anexo de comprovante de vínculo pelo cidadão e completar parametrização de documentos/regras/modelos/legais. API/demo/Metro não foram retomados como serviço nesta etapa; só infraestrutura Docker e servidores temporários de teste foram iniciados. Não dizer que nova tela está ativa no build antigo do demo: rebuild/retomada ainda necessários quando for disponibilizada à cliente. Pacote de código atualizado via package:transfer; banco/chaves/anexos ficam fora.

---

# Continuidade — renovação e segunda via — 06/12/2026

Cliente confirmou que recuperação de acesso já funciona e autorizou continuar. Implementado ciclo técnico de renovação/segunda via: novo rascunho vinculado à carteira de origem, motivo cifrado no histórico, idempotência UUID v4, uma solicitação aberta por origem, fluxo normal de documentos/termos/envio/análise, emissão de nova versão com mesmo número/previousCardId. Carteira anterior só fica REPLACED na mesma transação que publica nova ACTIVE; falhas preservam a anterior. QR antigo informa substituição. Segunda via preserva validade; renovação usa validade de emissão. Essas condições técnicas precisam estar abrangidas pela aprovação municipal antes de ativar.

Novo CardLifecycleController: GET options próprio, POST renew/reissue, GET/PATCH admin/cards/lifecycle-policy com MFA/step-up e settings MUNICIPAL. Configuração desligada por padrão; referência, autorização e janela explícitas. Permissões OWN cards.renew/reissue + applications.create + beneficiaries.view_sensitive necessárias; não houve seed/concessão automática. Portal ganhou configuração/menu e botões condicionais; app ganhou formulário com motivo e encaminhamento ao rascunho. Tipo do pedido aparece na análise e no app. Gateway só amplia rotas específicas, nunca admin/revogação.

Application ganhou sourceCardId/requestKind com check e índice parcial de solicitação aberta; migration 202612060003_card_lifecycle aplicada somente ao runtime demo e bancos de teste, principal preservado. Regras são revalidadas em envio, aprovação e emissão; hash da regra em snapshot impede emissão silenciosa sob regra alterada. Beneficiário/vínculo e regra travados no pedido; origem travada na troca final. Auditoria inclui substituição. Sem alteração de regras ou carteira da cliente. API/gateway reiniciados com runtime salvo; origem de emissão segue vazia e política lifecycle não aprovada no demo.

Validação: test:cards passou em DB/bucket descartáveis com Garage/ClamAV e emissão real PDF/PNG, incluindo regra ausente, janela, pedidos concorrentes/replay, conteúdo diferente, pedido duplicado, análise completa, falha preservando origem, validade da segunda via, renovação com validade nova, versões 1/2/3, uma ACTIVE e QR REPLACED. test:family-mobile passou em regressão; 27 testes mobile aprovados, typecheck/lint mobile e typecheck Web passaram; bundles iOS/Android em output/mobile/card-lifecycle-export. Interface ainda não testada no aparelho nem navegador nesta etapa; não confundir testes HTTP/bundles com validação visual.

TRANSFERENCIA.md teve lista histórica de módulos corrigida. Próximo: revisão do escopo administrativo e fluxo completo, acabamento/acessibilidade e documentação consolidada de entrega. Contas oficiais, assinaturas, hospedagem e publicação serão com cliente/gestor ao final; AAB segue perfil final, sem build assinado/publicação. Não marcar sistema inteiro pronto para produção.

---

# Continuidade — ativação e recuperação no aplicativo — 06/12/2026

Cliente confirmou edição de beneficiários no iPhone e autorizou continuar. Implementadas telas recover-access e access-link, botões no login, transporte público restrito sem Bearer/cookies, parser de links e +native-intent. Aceita convite de família, reset de senha e confirmação de email. Exige senha confirmada e leitura/aceite explícito dos documentos vigentes no convite; operação só por botão. Conta conectada precisa sair explicitamente para usar link. Token em fragmento extraído para memória, nunca em parâmetro de rota/persistência; descarta na saída. Rejeita query token, origem web diferente, convite interno e token malformado. Não consome token automaticamente ao abrir.

Origem web configurada EXPO_PUBLIC_WEB_URL (padrão dev http://localhost:3300); esquema ciptea-ibiapina registrado. Web ganhou botão Abrir no aplicativo instalado, mantendo fluxo normal no navegador. No Expo Go, copiar endereço completo do email e colar na opção correspondente do login. Abertura HTTPS direta exige Universal Links/App Links e domínio/build oficiais, não configurados nem homologados. Não declarar teste físico do esquema ou de Universal Links com base em bundles.

Gateway liberou apenas rotas públicas específicas forgot/reset/verify/accept-family. Sem alteração de API, migrations ou seed. Runtime da demonstração reiniciado com contas/chaves preservadas; nenhum reset ou convite foi feito para a conta da cliente pelos testes. Email de recuperação é gerado somente quando ela solicitar pela UI.

Validação: 26 testes móveis, typecheck mobile e Web; bundles iOS/Android em output/mobile/access-links-export. test:family-mobile passou com fixture nova que usa transporte público real, resposta neutra, reset e revogação, login com nova senha, convite/termos, confirmação, expirado/uso único e auditoria sem segredos. Contas/email sintéticos em DB descartável, removido no final. Lint identificou regras de setState em effect (justificado descarte de credenciais ao mudar link) e ref durante render (movido para effect), corrigidos antes do check final.

Pendências seguintes: renovação/segunda via de carteira e revisão de escopo administrativo, testes finais do fluxo completo, identidade visual/acessibilidade e documentação consolidada de entrega. Publicação, assinaturas e configurações oficiais continuam com a cliente/gestor ao final. AAB configurado, nenhum build assinado/publicação. Produção continua bloqueada até homologação.

---

# Continuidade — edição de beneficiários no aplicativo — 06/12/2026

Cliente autorizou continuar a conclusão para entrega ao gestor. Implementada rota /beneficiaries/edit?id=... com botão Editar cadastro no detalhe. Carrega dados/versão, valida entradas, envia apenas diferenças via PATCH existente, permite limpar nome social/telefone/endereço, protege nome/nascimento/CPF verificados, alerta antes de descartar alterações e bloqueia saída durante envio. Conflito 409 preserva formulário até recarregar com confirmação, sem sobrescrever versão nova. Retirada de CPF exige atendimento, pois API atual não oferece remoção. Tipo/status de vínculo não são editáveis. Snapshots de pedidos enviados continuam preservados.

Nenhuma mudança no backend, schema, seed ou regras municipais. Gateway LAN passou a permitir PATCH /beneficiaries/:uuid; vínculo/administração/DELETE continuam bloqueados. API/gateway da demonstração reiniciados com runtime salvo, sem alterar contas/chaves/banco principal.

Validação: 24 testes móveis, lint sem avisos e typecheck aprovados; bundles Hermes iOS/Android em output/mobile/beneficiary-edit-export. test:family-mobile passou com fixture nova de edição, usando cliente mobile e DB temporário removido: edição pendente, limpeza opcional, versão/conflito, outra família, identidade verificada e permissão revogada, além de regressão de notificações/push/sessões. Não foram alterados dados da cliente pelos testes. Interface aguardando teste no iPhone: Reload, Beneficiários, abrir cadastro, Editar cadastro, alterar contato e salvar.

Publicação, contas oficiais e assinaturas continuam responsabilidade da cliente e gestor ao final; não impedir desenvolvimento local por esses itens. Próximos itens de implementação/revisão: links de ativação/recuperação, renovação/segunda via, revisão do escopo administrativo e testes finais integrados. Não declarar o sistema inteiro pronto para produção. Atualizar TRANSFERENCIA.md antes da entrega definitiva, pois contém pendências históricas já resolvidas.

---

# Continuidade — estrutura de alertas push — 06/12/2026

A cliente confirmou notificações no iPhone após correção da navegação. Autorizou continuar para alertas; informou não ter Apple Developer e esclareceu que publicação, contas oficiais e assinaturas serão realizadas com seu gestor. Não voltar a exigir esses itens para continuar implementação local. Expo CLI/EAS whoami confirmou conta autenticada, mas nenhum projeto foi criado/vinculado remotamente, nenhum build disparado e nenhuma publicação feita.

Implementado PushController /mobile/push GET/POST/DELETE, somente sessão MOBILE CITIZEN com notifications.list OWN, tokens cifrados e HMAC, registro atômico por sessão/token, comparação do projeto, atualização de token sem desfazer opt-out. Novo PushWorker desligado por padrão, descobre avisos transacionais não lidos recentes após registro, deduplica por aviso/aparelho, lease concorrente, backoff até 5 tentativas, tickets e recibos, cancelamento por sessão revogada/expirada/permissão perdida, desativação de token inválido. Payload genérico sem nomes/CPF/detalhes; recibo ACCEPTED não comprova leitura/entrega no aparelho. Provedor pode duplicar envio em falha ambígua e alerta já aceito pode chegar após logout, sempre genérico. Sem garantia exactly-once.

Schema DeviceToken ganhou sessão/projeto/registeredAt; PushDelivery nova tabela. Migration 202612060002_push_delivery aplicada SOMENTE ao DB demo salvo e a testes descartáveis; principal não alterado. Prisma Client gerado. API/gateway atualizados; gateway limita rotas push do próprio aparelho. Configurações de envio continuam desligadas, runtime privado sem credenciais Expo. Sem seed/permissão nova.

Expo Notifications instalado via expo install SDK58 e plugin configurado. PushSettings em Minha conta e PushObserver na raiz: Expo Go não carrega módulo remoto nem pede permissão; em build próprio usuário opta por ativar, canal Android, token por projectId, reconciliação em foreground/rotação, cancelamento se SO revogar permissão. Toque abre apenas /notifications autenticada, nunca URL do payload. app.config suporta GOOGLE_SERVICES_FILE. Native permission/APNs/FCM ainda aguardam build com credenciais do gestor.

Validação: 23 testes mobile, typecheck/lint sem avisos, Expo Doctor 20/20 e bundles Hermes ambos em output/mobile/push-export. test:family-mobile passou com nova fixture push (provedor inteiramente substituído, sem envio externo), inclusive token cifrado, concorrência, projeto incorreto, payload genérico, ticket/recibo, backoff, DeviceNotRegistered, desativação, bloqueio de refresh após opt-out e sessão revogada. DB de teste removido. Primeira integração identificou uso de queryRaw para advisory lock void; corrigido para executeRaw antes do teste final.

Preparação de distribuição: comando read-only check:mobile-release reporta API HTTPS, identificadores e projeto EAS pendentes, AAB configurado; retorno 1 é esperado sem env públicos. .gitignore e empacotador excluem credenciais nativas/Google de distribuição. Não confundir esses itens do gestor com pendências de implementação. Próximas pendências móveis incluem edição de beneficiários/deep links e acabamento/homologação; administração segue no portal. Produção da API permanece bloqueada até homologação formal.

---

# Correção de navegação das notificações — 06/12/2026

Cliente relatou que tocar em Minhas notificações não mudava a tela. Confirmado no código do Expo Router SDK58: href:null transforma a aba em hidden e useVisibleTabsWithRedirect redireciona o foco para a primeira aba visível. Movida a rota de (family)/notifications.tsx para app/notifications.tsx, registrada na Stack.Protected autenticada da raiz. Imports relativos ajustados; botão mantém /notifications, cinco abas principais preservadas. Sem mudanças de API/banco/permissões. Typecheck e lint passaram. A confirmação física da correção ainda depende da cliente após Reload.

---

# Continuidade — notificações no aplicativo — 06/12/2026

Cliente confirmou funcionamento de Carteiras no iPhone e autorizou continuar. Implementada caixa interna de notificações, acessível pelo botão “Minhas notificações” no Início. Rota oculta na barra para manter cinco abas. Lista paginada, pull-to-refresh, estados vazios/erro, aviso lido/não lido, marcação explícita e acesso à solicitação autorizado pela API. Permissões OWN existentes; sem novas concessões ou seed. Sem persistência dos avisos no aparelho. Não são alertas push.

API passou a ordenar notificações por createdAt/id para paginação estável e preservar readAt original ao repetir a marcação, inclusive concorrente. Acesso continua limitado ao userId autenticado. Contrato compartilhado adicionado. Gateway LAN libera somente GET /notifications e PATCH /notifications/:uuid/read; envio/administração continuam bloqueados. API e gateway da demonstração reiniciados com runtime salvo; principal .env/banco preservados.

Validação: 22 testes móveis, lint sem avisos, typecheck e bundles Hermes iOS/Android em output/mobile/notifications-export. Integração family-mobile passou em DB temporário, incluindo nova fixture de notificações para isolamento, paginação empatada, marcação concorrente/repetida e permissão revogada; banco removido. Nenhum aviso de teste foi inserido na conta da cliente. Caixa nativa ainda aguarda teste físico.

Push continua pendente: projeto EAS e identificadores oficiais, credenciais APNs/FCM, registro de aparelhos vinculado à sessão e revogação, fila com recibos/repetição e build próprio para homologação. Consulta à documentação SDK58 confirmou limitações do Expo Go; não instalar módulo nem pedir permissão sem esse fluxo. AAB Android final e iOS assinado ainda não gerados. Sem publicação externa.

---

# Continuidade — carteiras no aplicativo — 06/12/2026

Implementada aba Carteiras: lista paginada, detalhe, estado/validade em America/Fortaleza, imagem autenticada e janela nativa para salvar/compartilhar PDF ou PNG. Expo Sharing SDK58 configurado somente para saída, sem extensão de recebimento. Cache próprio com UUID e limpeza best-effort; não oferece carteira offline. Cada exportação busca novamente o arquivo autorizado; não reutiliza a imagem de visualização.

Novas rotas GET /cards/:id/share/pdf e /share/image exigem cards.share e download do formato, com interseção dos escopos. API revalida acesso, vínculo, validade, situação ACTIVE, arquivo CLEAN e integridade depois da leitura; audita preparação para compartilhar, sem afirmar entrega ao destinatário. Downloads históricos existentes permanecem com o comportamento anterior. CITIZEN recebe cards.share OWN no seed fonte; seed aplicado SOMENTE ao banco da demonstração salvo, bootstrap desabilitado, invalidando sessões afetadas normalmente. Banco principal e .env preservados. API/gateway da demonstração reiniciados com as chaves/contas salvas. Nenhuma carteira foi emitida para a família da cliente nem houve aprovação de seus vínculos.

Validação: 21 testes mobile, lint sem avisos, typecheck, Expo Doctor 20/20 e exportação Hermes para iOS/Android. test:cards passou com emissão real de PDF/PNG sintéticos, cliente mobile Bearer, compartilhamento de ambos formatos, MIME/assinaturas, falta de cards.share, acesso de outra família, validade e revogação, em DB/bucket isolados removidos pelo teste. Testes de sessão cobrem renovação para binários e logout durante leitura. npm test: 22 aprovados, 2 grupos omitidos. Interface e janela de compartilhamento aguardam teste físico. Distribuição assinada e AAB final continuam pendentes; nenhuma publicação.

Próximo teste: Reload no Expo Go, login novamente se solicitado, aba Carteiras. Sem emissão, lista vazia é esperada. Próximas etapas: notificações, acabamento/homologação e preparação da distribuição assinada, com API HTTPS e identificadores oficiais. Não chamar bundle JS de AAB/IPA.

---

# Continuidade — solicitações e documentos móveis — 06/12/2026

A cliente autorizou continuar após o módulo de beneficiários. Implementada aba Solicitações com lista paginada, criação de rascunho por beneficiário, snapshot, atualização cadastral do rascunho, foto/arquivos, anexação/substituição, verificação de segurança, termos/privacidade, envio, resposta à complementação e histórico. Contratos compartilhados acrescentados. Não implementados ainda edição de beneficiário, push, carteiras/download/compartilhamento ou decisões administrativas móveis.

Expo DocumentPicker/ImagePicker/FileSystem/ImageManipulator compatíveis com SDK 58 e Expo Go. Galeria converte localmente para JPEG; seletor aceita PDF/PNG/JPEG conforme tipo/tamanho do servidor. Sem captura por câmera/microfone. Multipart com URI, Bearer, boundary automático e timeout 120s. IDs de upload pendente são reutilizados para concluir anexação, com reconciliação de respostas perdidas. Cópias próprias no cache têm limpeza best-effort; não há persistência de rascunho pessoal nem política de descarte de arquivos órfãos já concluída.

POST /applications agora aceita Idempotency-Key opcional para rascunhos (lock/CommandReceipt existentes), preservando chamadas antigas da Web; sem migration. Envio/complementação mantêm idempotência/versionamento existentes. Nenhum relaxamento de vínculo, regras, termos ou antivírus. Banco principal/.env/chaves/matriz preservados.

Storage de demonstração foi habilitado após iniciar o Garage existente: `setup-demo-uploads.cjs` criou bucket/chave próprios, salvos somente no runtime privado, e dois tipos marcados DEMONSTRAÇÃO SINTÉTICA. ClamAV local real habilitado na API dessa demonstração. Não foram aprovadas regras ou vínculos da cliente, nem configurada origem de emissão. Demo permite rascunhos/anexos/consulta; finalizar envio pode continuar retornando falta de regra municipal/vínculo. Não contornar nem declarar pedido real concluído. A integração integral de envio/complementação usa exclusivamente fixture sintética em DB/bucket descartáveis.

Gateway ampliado para rotas específicas de família/solicitações/arquivos/termos, com multipart limitado a 21 MiB incluindo envelope e limites finais na API. Administração e downloads continuam bloqueados, mesma LAN privada. Novo `restart-demo-api.cjs` valida PID/comando e reinicia somente API/gateway com variáveis salvas; mantém banco, sessões, contas e chaves. `resume-demo-web.cjs` passou a preservar storage/antivírus configurados. Portal e Metro mantidos para teste.

Validação: 16 testes móveis; lint/typecheck mobile; Expo Doctor 20/20; bundles Hermes iOS/Android em output/mobile-applications-bundle. `test:mobile-applications` passou usando HTTP real, multipart, Garage cifrado, ClamAV real, regra/vínculo/quarentena/termos, criação/envio concorrentes, isolamento, revisão com TOTP real, complementação e histórico; nenhum card emitido. Banco/bucket aleatórios removidos pelo roteiro. Teste pela LAN na demonstração também passou com arquivo sintético real, scan CLEAN e bloqueio de envio por regra/vínculo preservado. `npm test`: 22 aprovados e 2 grupos omitidos, executados separadamente; `test:integration`: 24 resultados aprovados novamente. CI atualizado, sem execução remota confirmada. Interface/pickers ainda aguardam teste no iPhone da cliente.

Primeira consulta npm audit falhou por ECONNRESET; repetição passou no nível high e reportou os mesmos 9 alertas moderados de ExcelJS/glob e Expo/fingerprint/minimatch, sem altos/críticos. Não aplicar downgrade automático ou audit fix --force. Não houve criação de política municipal sintética no banco principal nem publicação externa. Produção continua bloqueada. Entrega Android final em .aab, conforme confirmação da cliente.

Próxima ação: cliente recarregar o Expo Go, abrir Solicitações > Nova solicitação, selecionar beneficiário e testar rascunho/foto/arquivo fictícios. Esperar verificação de segurança. Para vínculo ainda pendente, não prometer envio completo; procedimento municipal continua necessário. Depois considerar retorno e avançar em carteira/push conforme autorização. Publicação reservada ao outro computador. Pacote de transferência regenerar após este registro; credenciais/runtime/banco/anexos são separados do código.

---

# Continuidade — beneficiários no aplicativo — 06/12/2026 (histórico)

A cliente criou a conta Expo, autorizou o login do CLI no navegador e validou login, tela inicial e saída no iPhone pelo Expo Go. Depois autorizou implementar beneficiários no aplicativo. Confirmou explicitamente que a entrega final Android deve ser Android App Bundle (.aab); manter perfil production em eas.json com app-bundle e assinatura/versionamento. Expo Go e bundles JS são apenas desenvolvimento, não entrega final de loja.

Implementados lista paginada, cadastro e detalhe de beneficiários nas rotas /beneficiaries, /beneficiaries/new e /beneficiaries/:id do aplicativo, com permissão OWN. Nome/data/CPF opcional/nome social e contato/endereço opcionais; data DD/MM/AAAA com separadores automáticos e validação de calendário. Vínculo continua PENDING, sem aprovação automática ou acesso por CPF. Edição, documentos e criação de solicitações móveis ainda pendentes. Contratos correspondentes compartilhados em packages/contracts. Expo Crypto, incluído no Expo Go SDK 58, fornece UUID v4 das tentativas.

Acrescentada idempotência opcional ao POST /beneficiaries com CommandReceipt existente, lock por usuário/chave, HMAC do corpo e resposta mínima. Repetição concorrente retorna o mesmo registro, conteúdo diferente 409, e replay revalida autorização. Sem migration ou alteração de seed/matriz. Web sem cabeçalho preservada. Ajustada cobertura de privacidade para manter formulários em memória durante alternância de apps; não há persistência de rascunhos pessoais. Navegação alerta sobre descarte de formulário.

Validação: 11 testes móveis, lint e typecheck aprovados; test:family-mobile ampliado aprovado em banco descartável; npm test 22 aprovados e 2 grupos omitidos executados separadamente; test:integration 24 aprovados. Bundles iOS/Android em output/mobile-beneficiaries-bundle. Conferido cadastro sintético pelo gateway com repetição, consulta e visibilidade no portal, sem duplicação. Nova interface ainda precisa ser testada no iPhone da cliente; não declarar esse aceite antecipadamente. Erros iniciais de tipos ScrollView/navegação foram corrigidos conforme SDK 58. Reinício inicial do gateway encontrou EADDRINUSE e foi refeito após verificar as portas.

API da demonstração atualizada com as mesmas variáveis e contas, sem migration/seed; runtime.json registra novo PID. Gateway em 192.168.1.7:3311 ampliado apenas para lista/criação/detalhe UUID e cabeçalho de idempotência. Administração, cookies/Origin e edição permanecem bloqueados. Metro segue em 8081, projeto no Expo autenticado e acessível pelo mesmo QR em output/mobile/abrir-no-iphone.png. Conferir listeners/linhas de comando antes de reiniciar. Dados/chaves principais preservados. Ver docs/APLICATIVO.md para comandos e limites.

Próxima ação: cliente recarregar o projeto no Expo Go e testar Beneficiários > Cadastrar beneficiário com dados fictícios; depois avançar para solicitações/documentos conforme autorização. Publicação final continua reservada ao outro computador e depende de assinatura, contas e homologação. Atualizar pacote de transferência após esta seção; não copiar .env/runtime/credenciais para o pacote.

---

# Continuidade — aplicativo Expo inicial — 06/12/2026 (histórico)

A cliente validou acesso do gestor com autenticador e ativação/login de família no portal e autorizou iniciar o aplicativo iPhone/Android. Informou ainda não ter conta Expo. Esta seção prevalece sobre o histórico: agora existe `apps/mobile` com React Native 0.88.1, Expo SDK 58, Expo Router, SecureStore, login cidadão, abas Início/Minha conta e consulta das cinco solicitações recentes autorizadas. Sem WebView, sem persistência de senha/access token; somente refresh protegido e vinculado à API. Renovação serializada, restauração, logout e tratamento de falhas implementados no cliente compartilhado testável.

Não há ainda teste físico, build nativo assinado, APK/AAB/IPA ou publicação. Bundles Hermes para iOS/Android foram exportados em `output/mobile-bundle`; não equivalem a instaladores. Próximo passo para teste iPhone: cliente criar conta Expo, instalar Expo Go e autenticar Expo CLI/Go na mesma conta. Não pedir senha/token no chat. Development builds EAS dependem também da conta/projeto e da assinatura iOS. Nenhum serviço em nuvem foi contratado ou build enviado.

`docs/APLICATIVO.md` descreve escopo, limites, comandos e ambiente. `eas.json` contém development/preview/production; produção exige API HTTPS e identificadores oficiais. IDs `br.ibiapina.ciptea.dev` e imagens do template são provisórios. Aplicativo não solicita câmera/microfone/arquivos nesta etapa. Beneficiários, anexos, detalhes, push, carteiras e compartilhamento móveis continuam pendentes.

Novo `scripts/mobile-demo-gateway.cjs`: gateway LAN limitado ao banco/processo da demonstração salva, sem alterar o bind da API. Porta 3311 no IP privado da interface física; acesso restrito ao mesmo segmento, rotas móveis/identidade/lista de solicitações, sem administração/cookies/Origin. Gera apenas `.env.local` público de desenvolvimento em apps/mobile; não copia chaves nem credenciais do runtime. Gateway foi testado em 192.168.1.7, sujeito a mudança de IP e Firewall. Iniciar novamente somente para teste na rede privada; não publicar túneis ou encaminhar portas. O portal 3300 e a API loopback 3301 permanecem disponíveis.

Validações: oito testes do adaptador móvel aprovados; integração famílias/mobile aprovada novamente, agora usando também o cliente real do aplicativo para renovação paralela/restauração/logout no banco descartável; teste pelo gateway com login/consulta/logout na demonstração aprovado. Lint/typecheck mobile e Expo Doctor 20/20 aprovados; produção recusa HTTP e requer identificadores. API: 22 aprovados e 2 grupos omitidos pelo comando unitário; typecheck Web aprovado. Bundles exportados, sem execução em dispositivo. CI recebeu job móvel, sem execução remota confirmada.

Compatibilidade: React 19.3.1 unificado com o portal, dentro do peer ^19.3.0 de RN 0.88.1; exceção de patch explícita somente para React no expo.install.exclude (SDK recomenda 19.3.0). Duplicidade inicial de React foi removida. TypeScript móvel 6.0.3 isolado de API/Web 5.9.3. Ajustados tipos de TextInput, lint de efeitos e configuração de âncora das abas conforme SDK 58; uma consulta de schema Expo falhou por TLS e a repetição passou. Nenhum downgrade automático.

`npm audit` reporta nove alertas moderados: seis da árvore existente ExcelJS/glob e três de Expo/fingerprint/minimatch; nenhum alto/crítico. Não aplicar `audit fix --force`; revisão compatível pendente antes de produção. Banco principal, .env, chaves e contas da demonstração preservados. A publicação segue reservada ao outro computador; backup externo e commit inicial ainda sem confirmação.

---

# Continuidade — primeira etapa multiplataforma — 06/12/2026 (histórico)

Correção posterior durante o teste da cliente: convite completo colado na mesma página de ativação alterava apenas o fragmento, mas a tela só o lia na montagem e continuava indicando link ausente. `AuthPage` agora acompanha `hashchange`, valida formato, remove o fragmento preservando o estado do Next e mantém o segredo apenas em memória. Também removido o bloqueio de efeito que prejudicava recarregamento de documentos legais em Strict Mode. Build Next aprovado; `node scripts/auth-link-regression.cjs` passou em Chrome com abertura direta, mudança de fragmento na página já aberta, segundo link e fragmento inválido, sem consumir convites reais. Reiniciado somente o processo Web da demonstração após verificar PID e linha de comando; API, banco, contas e sessões preservados. A cliente já conseguiu configurar o MFA; o primeiro cadastro não confirmado havia ultrapassado a janela de 10 minutos. Não gerar códigos ou confirmar MFA no lugar da cliente.

A cliente aprovou iniciar a base compartilhada, cadastro de famílias e autenticação móvel, com teste posterior. Esta seção prevalece sobre os pontos de retomada históricos. Arquitetura recomendada: manter Next.js/NestJS/PostgreSQL e acrescentar Expo/React Native posteriormente; não converter o portal em WebView ou presumir aplicativo pronto.

Entregues contratos de acesso em `packages/contracts/index.d.ts`, transporte independente de DOM em `packages/api-client` e adoção no cliente Web; contratos ainda são explícitos, não geração integral automática do OpenAPI. Convite específico `users.invite_family` MUNICIPAL com MFA/step-up, sem atribuição automática aos perfis municipais ou SuperAdmin. Conta CITIZEN única por e-mail; conta confirmada preserva credenciais/dados, conta pendente recebe novo convite; conta interna/inativa não é convertida. Ativação própria com senha do titular e versões legais vigentes. Telas em Usuários e `/aceitar-convite-familia`. Cadastro público anterior preservado.

Autenticação `/auth/mobile/login` e `/auth/mobile/refresh`: somente famílias, Bearer separado de cookies Web, 15 minutos de acesso e 30 dias absolutos de sessão como parâmetros técnicos de desenvolvimento. Rotação serializada, histórico de hashes e revogação por reutilização. Nenhum segredo em auditoria ou armazenamento de sessão em texto. Conta, autorização e expiração revalidadas; logout, troca de senha, revogação e mudança de versão bloqueiam acesso/refresh. Alterações de CSRF não afrouxam a sessão Web. Aplicativo, SecureStore, adaptador de renovação no dispositivo, push, APK/AAB/IPA e lojas ainda NÃO implementados.

Migration aditiva `202612060001_mobile_sessions` criada e Prisma regenerado. Migration e seed aplicados somente a bancos sintéticos de testes e à demonstração existente, não ao banco principal. `.env`, chaves e dados principais preservados. A API continua bloqueada em produção. Consultar `MULTIPLATAFORMA.md` para endpoints, limites, comandos e próximos passos.

Validação: `npm test` 22 aprovados e 2 grupos omitidos, executados separadamente; `test:integration` 24 aprovados; `test:family-mobile` aprovado com banco local aleatório descartável, convite/aceite, unicidade, preservação, permissão/escopo, MFA, isolamento, operação cidadã real com Bearer, expiração, renovação, replay concorrente, logout por dispositivo e revogação. Typecheck Web, build Next e `test:browser` aprovados; navegador inclui convite/ativação/login da família e regressões anteriores. Capturas `output/web/family-invite-desktop.png` e `family-activation-mobile.png` inspecionadas visualmente. Recuperação MFA/perfis, acesso assistido e relatórios aprovados novamente em seus roteiros isolados. CI atualizado, sem execução remota confirmada.

Primeiras execuções encontraram erros nos fixtures (nome de campo de e-mail e filtro nulo em data não anulável), corrigidos antes das execuções finais. Typecheck identificou inferência de cabeçalhos vazios no adaptador Web, corrigida com tipo explícito. `npm audit` reporta agora 6 alertas moderados na árvore existente de ExcelJS/archiver/glob, nenhum alto/crítico; não foi aplicado downgrade sugerido nem `audit fix --force`. Rever a atualização compatível dessa árvore antes de produção. Roteiro de relatórios mantém aviso de depreciação pg já registrado, sem falha.

Docker Desktop estava desligado e foi iniciado, seguido apenas dos serviços PostgreSQL/Mailpit existentes deste projeto. Não apagar volumes nem encerrar serviços de outros projetos. Criado `scripts/resume-demo-web.cjs`: retoma exclusivamente banco `ciptea_demo_web_*` salvo, preserva contas/chaves, verifica portas e atualiza migration/seed somente nele. Permissões `users.list` e `users.invite_family` concedidas exclusivamente ao perfil sintético DEMO_MANAGER dessa demonstração. Banco original de demonstração e credenciais mantidos em `output/demo-web/runtime.json`, que continua privado e fora do pacote/Git. Não executar `demo-web.cjs` para reiniciar.

Demonstração retomada em `http://localhost:3300`, API 127.0.0.1:3301; login de gestão, concessão sintética, proxy e página de ativação conferidos. SMTP exclusivo Mailpit em `http://localhost:8025`; convites não chegam a e-mails externos. MFA permanece obrigatório. Processos locais estão mantidos para teste da cliente; verificar portas/linhas de comando ao retomar, sem confiar em PIDs antigos. Nenhuma publicação externa ou emissão real.

Próximo trabalho: considerar o retorno da cliente do teste Web e criar aplicativo Expo com login e área da família, adaptador seguro de sessão e renovação serializada. Portabilidade integral de dados/anexos, renovação/segunda via, telas administrativas restantes e homologação/implantação continuam pendentes. Publicação continua reservada ao outro computador. Git sem commit inicial e backup externo ainda sem confirmação; pacote de código não substitui banco/objetos/chaves.

---

# Encerramento solicitado — retomar em 04/12/2026 (histórico)

A cliente pediu deixar tudo salvo para continuar amanhã. Trabalho pausado por solicitação explícita. Projeto correto: Sistema Ceará / CIPTEA Ibiapina. Código e documentação persistidos neste workspace; relatórios e acesso assistido implementados e testados conforme registros abaixo. Não publicar nem ativar regras municipais reais nesta retomada sem as aprovações já previstas.

Ao retomar, ler este arquivo e conferir portas/processos e o estado do banco de demonstração. Preservar `output/demo-web/runtime.json`: contém as chaves e acessos do banco de demonstração existente. Não executar `scripts/demo-web.cjs` para reiniciar esse banco, pois ele cria outro ambiente. Se os serviços tiverem sido encerrados ou o computador reiniciado, relançar com as variáveis salvas do mesmo banco, após verificar as portas; não reutilizar PIDs antigos. A demonstração foi conferida com login das três contas e tela do cidadão/segurança administrativa no Chrome.

Ponto de retomada: primeiro considerar o retorno da cliente sobre o teste web. Próxima implementação prevista: portabilidade integral de dados e anexos; permanecem renovação/segunda via, demais telas administrativas, mobile/push e homologação/implantação final. Publicação segue reservada ao outro computador.

Criadas cópias locais PostgreSQL do banco principal e de demonstração em `output/encerramento/2026-12-03T22-26-51-484Z`, com manifesto SHA-256 e conferência dos dois catálogos de restauração. Incluída cópia privada das variáveis/chaves próprias da demonstração; `.env` principal permanece em sua localização original. Pacote de código regenerado após este registro, com extração e conferência SHA-256 pelo roteiro. Essas cópias locais não são backup externo nem incluem todos os objetos/chaves de produção; não presumir sincronização OneDrive. Manter `.env`, arquivos e volumes existentes. Serviços locais não foram encerrados por esta solicitação.

---

# Teste web local solicitado — 03/12/2026

A cliente pediu acesso para testar na web. Portal e API iniciados localmente em `http://localhost:3300` e `127.0.0.1:3301`, sem publicação na internet. Banco separado `ciptea_demo_web_55bfcf5af539`, com chaves próprias e registros exclusivamente sintéticos; banco principal e `.env` preservados.

Criado `scripts/demo-web.cjs`: verifica portas sem encerrar processos existentes, cria banco local de demonstração, aplica migrations/seed somente nele e inicia API/Next em processos ocultos com logs em `output/demo-web`. Exige build existente do portal, nas portas de teste 3300/3301; a conferência do proxy é feita antes de declarar disponibilidade. O script cria um novo banco a cada execução; não é um reiniciador do banco anterior. Não executar novamente enquanto as portas estiverem ocupadas.

Contas `cidadao@demo.test`, `gestor@demo.test` e `tecnico@demo.test`, com senhas aleatórias individuais entregues à cliente. Credenciais/chaves locais de demonstração ficam em `output/demo-web/runtime.json`, fora do pacote de código. Não copiar esse arquivo para documentação, Git ou pacote público. Nomes, versões legais e autorização assistida são marcados como sintéticos; não representam aprovação municipal. SuperAdmin mantém atribuições técnicas; conta de gestão separada demonstra operações de negócio e relatórios. Primeiro acesso administrativo continua exigindo configuração e confirmação do autenticador, sem bypass.

Storage e emissão real permanecem desativados na demonstração. Há três solicitações fictícias para navegação/fila/relatórios. SMTP aponta exclusivamente ao Mailpit local. Processos iniciados nesta sessão: API 9572 e web 8352; conferir listeners e linha de comando antes de qualquer ação futura, sem confiar em PIDs antigos. Encerrar o navegador de conferência não encerra os serviços disponibilizados à cliente.

---

# Continuidade — relatórios operacionais — 03/12/2026

A cliente autorizou nova continuação. Esta seção prevalece sobre o histórico abaixo. Foi implementado o módulo de relatórios operacionais, sem publicação e sem alterações de dados, política, matriz, seed ou migrations no banco principal.

## Entregue

- Tela `/admin/relatorios`: solicitações, carteiras, crachás e auditoria, com período municipal, situação, operador, ação da auditoria, totais por situação, paginação e download XLSX.
- `POST /admin/reports/query` e `POST/GET /admin/reports/export.xlsx`. Interface usa POST com CSRF para manter a finalidade fora da URL. Endpoints internos exigem MFA e step-up recente.
- Revalidação transacional de conta/sessão e interseção de todas as permissões exigidas, antes de contar/paginar. `reports.view` e `*.list` do recurso; exportação exige `reports.export_xlsx`, além de `audit.export`/`badges.export` quando aplicáveis. Mantida competência municipal da gestão de crachás.
- Nomes opcionais exigem `reports.export_sensitive` e `beneficiaries.view_sensitive` com respectivos alcances. Não são exportados CPF, nascimento, contato, endereço, laudos, fotos, anexos, QR ou metadados privados de auditoria. Não foram concedidas permissões de relatório automaticamente ao SuperAdmin ou a perfis municipais.
- Totais, agrupamentos e registros usam snapshot repetível. Exportação considera todas as páginas; acima de 10.000 registros exige refinar filtros, sem truncamento silencioso. Finalidade cifrada na auditoria; filtros, contagem e operador registrados sem conteúdo da planilha.
- XLSX real com cabeçalho, filtro, linha congelada e informações de geração. Textos mantidos como texto, sem fórmulas/links ativos gerados dos dados. ExcelJS 4.4.0 acrescentado à API e aos scripts da raiz, com uuid 11.1.1 por override. Lockfile atualizado; auditoria sem vulnerabilidades reportadas.
- Corrigida a união MUNICIPAL + ASSIGNED nos filtros reutilizados de solicitações e beneficiários: a concessão municipal não pode ser reduzida pela presença da atribuída. As permissões diferentes continuam intersectadas no relatório. Incluído teste específico e regressão dos fluxos existentes.
- Documentação em `RELATORIOS.md`, README e CI. CI remoto não executado/verificado nesta máquina. Sem migration nova para este módulo.

## Validação

- `npm test`: 21 aprovados e 2 grupos de integração omitidos pelo comando, executados separadamente.
- `npm run test:integration`: 24 resultados aprovados, incluindo regras de solicitações, vínculo, concorrência, SMTP e revogação.
- `npm run test:reports` e execução posterior do mesmo roteiro após build: banco local aleatório descartável, quatro relatórios, escopos, MFA/CSRF, filtros, totais, paginação, Excel lido por leitor tipado, proteção de fórmula, permissão de nomes, finalidade cifrada, bloqueio assistido, limite acima de 10.000 e revogação aprovados.
- `node scripts/assisted-integration.cjs`: aprovado após a inclusão do módulo; exportações seguem bloqueadas no suporte.
- `npm run test:browser`: fluxos anteriores e relatórios aprovados, com filtro do operador, total, download Excel e leitura do arquivo, além dos layouts desktop/mobile. Capturas `output/web/reports-desktop.png` e `reports-mobile.png` inspecionadas após o ajuste final da tabela móvel. Servidores temporários encerrados pelo roteiro.
- Build API e Next aprovados. `npm audit --audit-level=moderate`: nenhuma vulnerabilidade reportada.
- Durante o desenvolvimento, um nome local no fixture sombreou o nome do banco e foi corrigido. O teste de união de alcances encontrou a restrição indevida no código, corrigida conforme descrito acima. A primeira instalação trouxe uuid vulnerável; os overrides só passaram a ser aplicados após declarar a dependência de leitura dos scripts na raiz. Não foi feito downgrade automático de ExcelJS nem aplicado `audit fix --force`. Um roteiro emitiu aviso de depreciação de consultas do driver pg, sem falha; compatibilidade com uma futura versão principal exige revisão própria.

## Próximo trabalho

Portabilidade integral de dados/anexos em formato aberto, com dicionário, manifesto e ensaio de importação, ainda pendente. O Excel operacional não a substitui. Continuam renovação/segunda via, demais funções e configurações administrativas, aplicativo Android/iOS, tokens móveis/push e implantação/homologação final. Abertura manual no Microsoft Excel da Prefeitura, performance em volume real e aceite municipal continuam pendentes.

Produção bloqueada e publicação reservada ao outro computador. Não houve emissão real. Preservados banco principal, `.env`, chaves e volumes. Git segue sem commit inicial e não há confirmação de backup externo; pacote de código é separado de banco, anexos e credenciais. Regenerar o pacote após salvar este complemento.

---

# Continuidade — suporte assistido — 03/12/2026 (histórico)

A cliente autorizou continuar o Sistema Ceará. Esta seção prevalece sobre as pendências históricas abaixo. Não houve publicação nem emissão real, e o banco principal não recebeu seed, migration ou política de suporte.

## Implementado

- Acesso assistido em `/superadmin/assistido`, exclusivo do SuperAdmin protegido com concessão municipal explícita. Início com senha/TOTP próprios pelo step-up, e-mail do cidadão, finalidade e chamado opcional.
- Sessão assinada de audiência web, cookie HttpOnly separado e validade máxima de 15 minutos, sem refresh, vinculada à sessão original e revalidada no servidor. Lock por operador impede aberturas concorrentes. Datas de início e expiração são calculadas sobre o mesmo instante para respeitar a constraint do banco.
- Política formal `impersonation.policy`, configurável em `/admin/configuracoes/acesso-assistido`, com referência, retenção e IDs explícitos dos operadores e titulares abrangidos. Sem política, acesso bloqueado. Alterações encerram as sessões existentes. Nenhuma política fictícia foi criada no banco principal.
- Consulta reduzida de suporte: nome/e-mail mascarados e até 50 solicitações próprias, apenas se o alvo tiver a permissão OWN correspondente. Não reproduz todas as telas do cidadão. Não expõe documentos, CPF, snapshots, endereço ou dados clínicos.
- Bloqueio global das demais rotas enquanto o cookie assistido estiver presente: sem alterações, decisões, downloads, exportações ou união de privilégios. Banner, recarga da tela, consulta periódica e encerramento explícito. A sessão original é preservada.
- Encerramento continua possível após revogação da sessão original, mediante origem e CSRF vinculados. Respostas 401 removem o cookie assistido e finalizam o registro autenticado quando identificável. Logout encerra sessões filhas. A conta original continua sujeita a sua própria validade e revogação.
- Início gera notificação interna ao titular. Motivo/chamado cifrados; auditoria distingue operador e titular, inclusive nas recusas com credencial identificável. Histórico paginado sem segredos; encerramento explícito registra duração.
- Seed acrescenta `impersonation.start/end/history` ao perfil técnico protegido, sem conceder competências de análise/emissão. Seed agora serializa alterações com o lock de autorização e usa timeout explícito para a transação de preparação. Não foi executado no banco principal.
- Documentação em `ACESSO-ASSISTIDO.md`, README e teste `test:assisted`; CI atualizado, sem execução remota confirmada. Sem novas dependências ou migration.

## Validação final

- `npm test`: 18 aprovados; os dois grupos de integração omitidos pelo comando foram executados separadamente.
- `npm run test:integration`: 24 resultados aprovados, sem falhas.
- `node scripts/assisted-integration.cjs` após o build final: aprovado em banco local aleatório descartável. Inclui MFA real, política ausente, concorrência, assinatura adulterada, titularidade de solicitações, revalidação de permissões do cidadão, sigilo, CSRF, auditoria, notificação, bloqueio, expiração com remoção do cookie, troca de política, logout e saída após revogação.
- `npm run test:mfa-recovery`: recuperação de MFA e ciclo de perfis aprovados.
- `npm run test:browser`: build Next e Chrome aprovados, incluindo abertura assistida por senha/TOTP, consulta mascarada, recarga, encerramento e ausência de transbordamento móvel; fluxos anteriores preservados. Capturas `output/web/assisted-desktop.png` e `assisted-mobile.png` inspecionadas. Servidores temporários encerrados pelo roteiro.
- Durante a preparação, o primeiro teste de expiração tentou uma data incompatível com a constraint de duração; corrigido o fixture para deslocar início e expiração juntos. Uma execução de integração falhou no seed sem diagnóstico detalhado; após serialização e timeout explícito, a nova execução passou. Não foram apagados volumes ou dados principais para contornar falhas.

## Próximo trabalho

Continuam relatórios/exportações completos e portabilidade dos dados/anexos, renovação/segunda via, demais funções/telas administrativas e aplicativo Android/iOS com tokens móveis e push. Expandir a visão assistida somente conforme necessidade homologada, mantendo mascaramento e somente leitura. Retenção registrada não implementa descarte automático; guarda/descarte e canal de notificação precisam de aceite municipal.

Produção permanece bloqueada. Aprovações municipais, operação, acessibilidade completa, carga/HA, treinamento e implantação final continuam pendentes. Publicação reservada ao outro computador. Git segue sem commit inicial; pacote de código não equivale a backup de `.env`, banco, anexos ou chaves. Pacote de transferência deve ser regenerado após esta atualização.

---

# Encerramento solicitado — retomar amanhã (histórico)

A cliente pediu salvar tudo e continuar amanhã. Trabalho pausado por solicitação explícita. Projeto correto: **Sistema Ceará / CIPTEA Ibiapina**, não a loja. Ler este documento antes de retomar; o histórico abaixo registra implementação, testes, decisões e limites.

Código e documentação salvos no workspace `C:/Users/crist/OneDrive/Desktop/Sistema Ceará`. Há pacote de código em `output/transferencia`, com SHA-256 e conferência por extração. O pacote não contém `.env`, banco ou anexos; não equivale a backup integral nem confirma cópia externa. Banco principal, chaves, `.env` e volumes existentes não foram apagados ou substituídos. Nenhuma publicação foi realizada.

Ao retomar: conferir processos/portas e estado dos arquivos; não repetir serviços por PIDs antigos. Continuar os módulos pendentes descritos abaixo, começando por acesso assistido seguro conforme a especificação. Manter a publicação para o outro computador. Não ativar políticas municipais fictícias, migrar dados reais para testes ou declarar o projeto integralmente concluído. Nova migration e seed desta continuação foram aplicados apenas nos testes, não no banco principal. Os testes finais aprovados estão registrados abaixo; não é necessário repeti-los só para reler a continuidade.

---

# Complemento de continuidade — MFA e perfis — 01/12/2026

Última orientação: continuar o Sistema Ceará, sem publicar. Este complemento prevalece sobre as pendências históricas abaixo. Não trabalhar na loja.

## Entregue nesta continuação

- Recuperação do autenticador por senha atual e código de emergência próprio, de uso único. Códigos aleatórios de 192 bits, armazenados somente por HMAC; geração/rotação requer MFA confirmado e step-up recente. Não são enviados em e-mail nem registrados na auditoria.
- Política explícita em `mfa.recovery.policy`: aprovação, referência, quantidade e validade, sem valores municipais presumidos. API administrativa e tela `/admin/configuracoes/recuperacao`. Política ausente/desativada bloqueia geração e recuperação.
- Tela de geração/ocultação em Segurança da conta e recuperação pública em `/recuperar-autenticador`, com link no login. Sem senha e código válido não existe bypass administrativo. Casos sem código dependem de procedimento formal municipal.
- Recuperação encerra todas as sessões normais/assistidas, cancela fatores e tokens anteriores, incrementa a versão de autorização, notifica o titular e exige novo login/configuração de autenticador. Limites por IP e identificador; resposta uniforme para conta desconhecida, senha/código inválidos.
- Controlador de MFA revalida conta, sessão e senha sob lock: solicitação de cadastro iniciada antes da revogação não pode inserir outro fator depois dela.
- Perfis: PATCH de nome, cópia com permissões e sem membros e desativação com revogação das sessões dos membros. Negados perfis protegidos, autoalteração e concessões fora da autoridade do operador. Cópia exige permissões separadas para copiar, criar e definir permissões.
- Tela de perfis em `/admin/perfis`, com formulários de edição/cópia e confirmação de desativação. SuperAdmin mantém apenas permissões técnicas; seed acrescenta `roles.edit`, `roles.clone`, `roles.deactivate`, sem conceder aprovação de negócios ou consulta sensível.
- Revalidação transacional do controlador de acesso agora usa `checkedActor`, com lock da conta e concessões atuais.
- Nova migration aditiva `202612010001_mfa_recovery`, que acrescenta `MFA_RECOVERY` ao enum de tokens. Prisma regenerado. Banco principal NÃO foi migrado nem recebeu seed nesta continuação. Aplicar migration pelo procedimento de atualização do ambiente de destino antes de usar o recurso.

## Testes finais desta continuação

- `npm test`: 15 testes unitários aprovados; os 2 grupos de integração omitidos nesse comando foram executados separadamente.
- `npm run test:integration`: 24 resultados aprovados após os últimos ajustes de MFA e permissões, sem falhas.
- `npm run test:mfa-recovery`: banco único descartável; TOTP real, política, rotação, expiração, senha/titularidade, uso único concorrente, sigilo, limites, revogação integral e cadastro de MFA concorrente com revogação aprovados. O mesmo script executa `role-lifecycle-fixture.cjs`: edição/cópia, perfis protegidos, autoridade, autoalteração e encerramento de sessão por desativação aprovados.
- `npm run test:browser`: build Next e teste em Chrome aprovados; acrescentadas geração/ocultação de códigos, recuperação pela tela, edição/cópia/desativação de perfis. Mantidos os fluxos anteriores de cidadão, QR/convite/carteiras, MFA, SuperAdmin, permissões, teclado e desktop/mobile. Servidores de teste encerrados; portas 3300/3301 sem listeners ao final.
- `npm run test:restore`: restauração sintética aprovada com as 3 migrations, triggers e dado sintético conferidos. Não é backup do banco principal.
- Sem novas dependências. CI recebeu `test:mfa-recovery`; execução remota ainda não confirmada.
- Ocorreram bloqueio temporário EPERM no diretório gerado `.next` e ajuste do teste de concorrência (consultar `pg_stat_activity` fora da transação para evitar snapshot estatístico congelado). A nova execução passou; nenhum arquivo fonte, volume ou dado real foi apagado para contornar as falhas.

## Próximo trabalho e preservação

O sistema ainda não está concluído para produção. Continuam pendentes acesso assistido seguro, relatórios/exportações completos, renovação/segunda via, outras funções/telas administrativas, aplicativo Android/iOS, tokens móveis/push e homologação/implantação final. Política de recuperação, matriz, regras, artes e demais decisões municipais precisam de aprovação real; testes usam apenas fixtures sintéticos. Sem código de emergência válido, não implementar reset informal do fator.

Publicação segue reservada ao outro computador. Produção e emissão automática real permanecem bloqueadas/desativadas conforme o registro anterior. `.env`, banco principal e volumes existentes preservados. Documentação em `RECUPERACAO-MFA.md`, `TRANSFERENCIA.md` e README atualizados. Gerar pacote de transferência após salvar este complemento. Git ainda sem commit inicial; não presumir backup externo ou sincronização do OneDrive.

---

# Ponto de retomada — 01/12/2026

Projeto correto: Sistema Ceará / CIPTEA Ibiapina. Desconsiderar a loja. A cliente autorizou correções e testes, deixando a publicação para outro computador. Nada foi publicado e nenhuma carteira real foi emitida.

## Implementado nesta sessão

- ClamAV real em Compose separado, versão/digest fixados, porta local 33310 e assinaturas atualizadas. Testes com documento limpo, EICAR genuíno somente em memória/bucket de teste, quarentena, indisponibilidade, retentativa e bloqueio final.
- Worker de emissão PDF/PNG com snapshot congelado de modelo/foto/regras, QR efetivamente decodificado no teste, arquivos privados cifrados e análise no antivírus real antes de concluir a emissão. Revalida autorização e pré-requisitos na transação final. Concorrência e repetição não duplicam arquivos/notificações.
- Consulta pública POST /verification, token no fragmento do QR, sem CPF ou informações clínicas. Página /verificar. Área do cidadão com carteiras e downloads autorizados. Download genérico de File não contorna autorização/revogação da carteira.
- Modelos versionados com criação/publicação via API; validação de dimensões, campos permitidos e sobreposição de texto/foto/cabeçalho/QR. Não foi criado modelo municipal fictício no banco principal.
- Crachás: política explícita aprovada, quantitativo e segunda via configuráveis, reserva, produção, disponibilidade, entrega com comprovante próprio CLEAN e cancelamento. MFA, escopo municipal, idempotência e limite serializado. Tela /admin/crachas.
- Usuários: convite por token de uso único cifrado no outbox, aceitação com senha própria, edição de nome, ativação/desativação/desbloqueio e revogação de sessões. Nega autoalteração administrativa e contas/perfis protegidos. Tela /admin/usuarios e /aceitar-convite.
- Permissões OWN de carteiras acrescentadas ao seed do cidadão. Aplicadas no banco de TESTES pelo teste; não houve execução de seed ou alteração da matriz do banco principal.
- Workers de arquivos/emissão usam identificador exclusivo de lease para impedir que tentativa atrasada sobrescreva nova tentativa. Recuperação de última lease vencida registra FAILED e mantém bloqueio/preparação. Motivos novos de revogação/crachás ficam cifrados na auditoria.
- Scripts de teste de backup/restauração PostgreSQL sintético e empacotamento de código com manifesto SHA-256 e extração/conferência automática. Documentação em TRANSFERENCIA.md.

## Validação concluída

- API compilada; testes unitários: 15 aprovados e 2 grupos de integração omitidos nesse comando, executados separadamente.
- Integração HTTP anterior: 24 resultados aprovados, sem falhas.
- test:antivirus: ClamAV + Garage reais, incluindo worker atrasado e interrupção na última tentativa: aprovado.
- test:cards: banco e bucket únicos descartáveis, PDF/PNG reais, QR lido dos pixels, concorrência, idempotência, titularidade, expiração, revogação HTTP, modelos, crachás e convites: aprovado.
- test:browser: build Next concluído; cidadão, convite, consulta pública, carteiras, rascunho, bloqueios, MFA, SuperAdmin, edição granular, teclado e desktop/mobile: aprovado. Portas 3300/3301, sem interferir nos processos da loja em 3000/3001/3002. Servidores do teste encerrados pelo próprio script.
- test:restore: pg_dump/pg_restore com esquema completo, migrations, triggers e dado sintético: aprovado. Não é backup do banco principal nem ensaio completo de recuperação dos objetos/chaves.
- npm audit --audit-level=high: zero vulnerabilidades reportadas.
- PNG/PDF sintéticos renderizados e inspecionados visualmente em output/cards-test. Não são documentos válidos.
- CI recebeu testes de antivírus/carteiras, mas a execução remota do workflow não foi verificada.

Durante os testes foram corrigidos a ausência das permissões de carteiras no seed, o risco de worker atrasado e a recuperação da última lease. Houve ajustes nos roteiros de navegador (portas, espera pela hidratação e rótulo de senha) e no fixture SQL do teste de restauração antes dos resultados finais aprovados. Não ocultar tentativas iniciais que falharam nem confundir fixture com homologação real municipal.

## Limites e retomada

O projeto AINDA NÃO está concluído para produção. Permanecem acesso assistido seguro, recuperação de MFA, relatórios/exportações completos, renovação/segunda via, demais funções e telas administrativas do catálogo e aplicativo Android/iOS com push. Conferir especificação e RASTREABILIDADE antes de declarar entrega completa. Não há teste em aparelhos Android/iOS nem ensaio de carga/HA completo.

Também faltam definições/aprovações municipais em DECISOES.md: modelo oficial, validade/critérios, matriz/designações, textos legais, fornecedores e parâmetros operacionais. Não inventar dados. A API mantém bloqueio de NODE_ENV=production. CARD_VERIFICATION_ORIGIN não foi adicionado ao .env principal; vazio mantém emissão automática desativada.

.env, banco principal, backups e volumes existentes foram preservados. Novas dependências estão no lockfile. Git segue sem commit inicial; não há confirmação de backup externo/OneDrive. O pacote de código não contém .env, banco ou anexos. Dados reais e chaves precisam de transferência protegida separada. O teste de navegador incorpora API_INTERNAL_URL de teste no build; reconstruir com URL correta no destino. Não publicar nem emitir documentos reais sem homologação.

Próxima etapa: implementar e testar os módulos independentes restantes; homologar as decisões municipais e a implantação no computador de destino. Ler TRANSFERENCIA.md. Manter referências históricas abaixo.

---

# Ponto de retomada — 30/11/2026

O responsável solicitou salvar o trabalho para continuar amanhã. O código, documentação e configurações estão no projeto local. Este registro não contém credenciais. Não houve publicação em produção nem envio para repositório remoto.

## Decisões e fontes

- Especificação principal: `IBIAPINA_CIPTEA_PROJETO_V3_PERMISSOES (1).md`.
- Edital, termo de referência e ETP originais estão em `docs/fontes`; análise comparativa em `RASTREABILIDADE.md`.
- A autorização mais recente é usar MinIO gratuito ou outra solução gratuita. Garage 2.6.0 foi integrado e validado localmente, substituindo a proposta comercial AIStor. Veja `ARMAZENAMENTO.md`.
- Não presumir regras municipais ausentes, criar textos legais fictícios no banco principal ou emitir carteiras reais sem homologação.

## Estado implementado

- API NestJS, Prisma/PostgreSQL; frontend Next.js responsivo, com interfaces de cidadão, análise e SuperAdmin.
- Sessões opacas, cookies HttpOnly, CSRF, Argon2id, MFA TOTP, step-up, revogação de sessões, RBAC granular com escopos e proteção contra autoelevação.
- Cadastro e confirmação de e-mail, recuperação de senha, termos versionados, beneficiários e vínculos, solicitações, anexos, complementação, análise e aprovação transacional.
- Aprovação cria carteira em preparação e job; geração efetiva de carteira ainda não implementada.
- Auditoria, notificações e outbox SMTP; interface de permissões e sessões no SuperAdmin.
- Arquivos privados criptografados, quarentena e cliente ClamAV. Motor antivírus real ainda não homologado; não liberar arquivos artificialmente.
- Garage local saudável em 127.0.0.1:3900, PostgreSQL em 127.0.0.1:55432 e Mailpit em 127.0.0.1:8025, com volumes Docker persistentes.
- Credenciais locais em `.env`, ignorado pelo Git. Não imprimir, copiar para documentação nem substituir chaves existentes.
- Banco principal separado de `ciptea_test`. Testes usam somente dados sintéticos no banco de testes.

## Últimas verificações

- Build da API e build de produção do frontend concluídos.
- Testes de integração: 24 resultados aprovados, incluindo os dois agrupamentos do runner.
- Teste real Garage: gravação/leitura, envelope criptografado sem conteúdo em claro, rejeição de contexto incorreto, negação de acesso anônimo e remoção do objeto sintético.
- Teste de navegador aprovado: cidadão, rascunho, bloqueios, MFA, SuperAdmin, edição granular com confirmação, teclado e layouts desktop/mobile. Capturas em `output/web`.
- `npm audit --audit-level=high`: zero vulnerabilidades reportadas.
- CI atualizado para executar inicialização e teste do Garage; execução remota do workflow ainda não verificada.
- Os servidores web/API iniciados pelo teste de navegador foram encerrados pelo próprio script.

## Retomada sugerida

1. Ler este registro, README, DECISOES, FLUXO_BACKEND e ARMAZENAMENTO; conferir estado do repositório e dos serviços antes de alterar algo.
2. Homologar antivírus real com assinaturas atualizadas e testar o fluxo completo de upload, quarentena, análise e download autorizado usando Garage real.
3. Continuar módulos pendentes: emissão PDF/imagem e QR verificável, crachás físicos, acesso assistido seguro, demais funções administrativas/relatórios e aplicativo mobile, conforme a especificação e a ordem aprovada.
4. Solicitar as definições municipais necessárias antes de ativar regras dependentes: norma, critérios de emissão/validade, modelo oficial da carteira, matriz/designações, textos legais, SLA/RPO/RTO e fornecedores autorizados. Ver lista completa em DECISOES.md.
5. Preparar implantação com TLS, backup/restauração, gestão de segredos e disponibilidade; o Compose de desenvolvimento não atende sozinho à produção. A API mantém bloqueio explícito de NODE_ENV=production enquanto esses requisitos estão pendentes.

## Comandos úteis

```powershell
npm run infra:up
npm run storage:init
npm run build
node scripts/storage-smoke.cjs
npm run test:integration
npm run build:web
npm run test:browser
npm run dev:api
npm run dev:web
```

Não é necessário repetir todos os testes para apenas retomar a leitura; executar os pertinentes às próximas mudanças. Não há conta padrão ou senha administrativa criada para o banco principal. O bootstrap exige configuração explícita.

## Atualização de 7 de dezembro de 2026 — documentos e emissão

Concluídas as telas administrativas de documentos exigidos e regras gerais de emissão. Incluem consulta de inativos, desativação preservando histórico, permissões municipais por ação, MFA recente e revisão opaca contra sobrescrita de alterações. A foto utilizada por regra homologada não pode ser desativada nem perder os formatos de imagem. Nenhuma regra ou concessão da demonstração foi homologada/ampliada nesta etapa e não houve migração.

Teste específico em banco descartável aprovado, incluindo cadastro pelo Edge e gravação de regra sem homologação. Os 24 testes existentes de integração passaram; API compilada e build Web concluído. Capturas em `output/web/documentos-exigidos-desktop.png`, `regras-emissao-desktop.png` e `regras-emissao-mobile.png`. Detalhes e comando reproduzível em `docs/PARAMETRIZACAO-EMISSAO.md`.

Próximos itens: telas de modelos e publicação dos textos legais, operação administrativa de emissão/retry/revogação e ensaio de aceite completo. Teste físico do comprovante nativo e publicação/assinatura continuam pendentes. As contas de demonstração mantêm os acessos anteriores; não conceder privilégios para apenas mostrar os novos menus.

O OneDrive bloqueou a limpeza de uma pasta gerada pelo Next. Foram preservadas as saídas anteriores em `output/web/build-anterior-*` e gerado novo `.next`; não foram removidos dados, anexos, chaves ou volumes. A pasta `output` não entra no pacote de código nem no Metro.

## Atualização de 7 de dezembro de 2026 — modelos e textos legais

Concluídas as telas `/admin/configuracoes/modelos` e `/admin/configuracoes/textos`, com navegação por permissão. Modelos têm formulário de medidas/campos/cores, prévia de posicionamento, arte privada opcional, cópia para nova versão e publicação separada com confirmação. A prévia não substitui a emissão real nem atesta arte/impressão oficial. Não há alteração em modelos existentes pelo formulário.

Textos legais têm consulta de versões, edição em memória, prévia e confirmação antes da publicação imediata. A interface envia `baseVersion`; a API recusa base desatualizada e conteúdo igual ao mais recente, preservando histórico e aceites. HTML/scripts são exibidos como texto. O histórico administrativo exige `legal.view` municipal e MFA recente. Não foram publicados textos oficiais nem modificadas contas/regras da demonstração. Nenhuma migração nova foi necessária.

Validação: 22 testes unitários aprovados (duas suítes de integração ignoradas nesse comando e executadas separadamente); os 24 testes HTTP existentes passaram. A fixture específica de publicação passou em banco descartável, incluindo concorrência, permissões e histórico. No Edge, criação/publicação de modelo e revisão/confirmação/publicação de texto passaram; a página pública exibiu o texto sem executar script sintético. Capturas em `output/web/modelos-carteiras-desktop.png`, `textos-legais-desktop.png` e `textos-legais-mobile.png`, inspecionadas. A primeira execução da tela legal encontrou um rótulo não localizável pelo leitor de formulário; o campo recebeu rótulo acessível explícito e o ensaio seguinte passou.

Referência: `docs/MODELOS-E-TEXTOS-LEGAIS.md`; comando `npm run test:publication`, opcionalmente `PUBLICATION_BROWSER=1`. O teste de arte anexada com ClamAV real não foi repetido nesta etapa; a proteção da API contra arquivo ausente foi verificada e o fluxo de upload anterior permanece em uso.

Próxima etapa de implementação: acompanhamento administrativo de emissão, nova tentativa após falha e revogação de carteiras com justificativa e finalidade. Continuam pendentes o aceite completo com perfis separados, teste físico de comprovante no app, revisão visual/acessibilidade integral e fechamento dos manuais/entrega. Publicação externa, domínio/credenciais, assinaturas e AAB/IPA ficam na etapa com a cliente e o gestor.

## Atualização de 7 de dezembro de 2026 — operação administrativa de carteiras

Concluída a tela `/admin/carteiras`: filtros por situação/número exato, paginação, detalhe com finalidade, estado da tarefa, tentativas, downloads com concessão própria, repetição de emissão após falha e revogação com justificativa/confirmacão. Ao consultar, a tela desloca o foco para a finalidade. O detalhe fica em `GET /admin/cards/:id/operations`, preservando a rota existente de política de renovação/segunda via.

As consultas administrativas exigem sessão interna e MFA recente; o alcance de leitura e de cada ação é separado. Payload, erro interno, snapshot, token, nome e CPF não são expostos pelo novo detalhe. Nova tentativa exige carteira em preparação e tarefa de emissão falhada, com travas tarefa → carteira. Revogação passa a invalidar a tarefa pendente/em andamento e a lease, impedindo confirmação posterior de artefatos pelo worker. Justificativas em branco são recusadas, motivos continuam cifrados e a interface envia a situação que o operador conferiu. Não houve migration, alteração de permissões da demonstração ou habilitação de emissão oficial.

O teste específico em banco descartável passou, incluindo finalidade, MFA, minimização, escopos separados, chamadas concorrentes, um aviso por revogação, QR revogado, download bloqueado e interrupção de tarefa em andamento. O Edge percorreu consulta, confirmação/retry e confirmação/revogação. As capturas `output/web/carteiras-repetir-desktop.png`, `carteiras-revogadas-desktop.png` e `carteiras-revogadas-mobile.png` foram geradas e inspecionadas. Os 24 testes HTTP existentes passaram. `npm run test:cards` também passou para geração real PDF/PNG, renovação/segunda via, falhas, concorrência, privacidade, validade e QR, em banco/bucket isolados.

Detalhes e comando reproduzível: `docs/OPERACAO-CARTEIRAS.md`, `npm run test:card-operations`, opcionalmente `CARD_OPERATIONS_BROWSER=1`. A primeira montagem da fixture reutilizava beneficiário entre pedidos em preparação e foi recusada pela constraint existente; o teste foi ajustado para beneficiários distintos. O primeiro adaptador do navegador omitia os identificadores das carteiras ao chamar as ações de teste; corrigido, o ensaio passou. Nenhum desses ensaios alterou contas ou dados da demonstração da cliente.

Próximos itens: revisar cobertura da manutenção administrativa de usuários, executar aceite completo com perfis separados e concluir revisão visual/acessibilidade e manuais/entrega. Permanecem o teste físico do comprovante no app e as etapas finais com gestor (domínio/HTTPS, credenciais, assinatura, push real e publicação AAB/IPA).

## Persistência e limites

Arquivos estão salvos no disco e dados nos volumes Docker. O projeto possui Git inicializado, mas os arquivos ainda não têm commit; não existe confirmação de backup externo ou sincronização OneDrive. Não tratar este registro como backup independente. Não apagar volumes nem usar `docker compose down -v` ao encerrar o trabalho.
