> Estado atual em 07/12/2026: 41 testes móveis aprovados, lint/tipos aprovados e auditoria sem vulnerabilidades conhecidas. Upload direto de File no Expo confirmado pela cliente no iPhone e coberto por regressões do serializador real, com cenários adicionais de falha de rede. A cliente confirmou também funcionamento no celular. Os marcos abaixo registram evolução histórica. Configuração opcional de Universal/App Links preparada e testada; consultar LINKS-NATIVOS.md e RELATORIO-TESTES-ENTREGA.md.

# Aplicativo das famílias — primeira versão — 06/12/2026

## Entrega e limites

Aplicativo nativo React Native 0.88.1 / Expo SDK 58, em `apps/mobile`, usando Expo Router e o mesmo backend/banco do portal. Não usa WebView. Nesta versão: login cidadão, sessão segura, abas Início, Beneficiários, Solicitações e Minha conta, cadastro/listagem/detalhe de beneficiários, rascunhos de pedido, foto/documentos, envio, complementação e histórico. Atualização manual e consulta de verificação de segurança dos anexos. A senha não é persistida. Formulários com teclados apropriados, Safe Area e áreas de toque acessíveis.

Inclui também a aba Carteiras, com lista paginada, detalhe, imagem autenticada e opção de salvar/compartilhar PDF ou PNG pela janela do aparelho. A exportação exige as permissões próprias de compartilhamento e download do formato; a API revalida vínculo, situação, validade municipal, arquivo limpo e integridade. Arquivos temporários têm nomes aleatórios e limpeza best-effort após uso ou saída da tela. Não há carteira offline. A janela do sistema não confirma que o destinatário recebeu ou salvou o arquivo.

Renovação e segunda via foram implementadas como solicitações em rascunho, com motivo cifrado no histórico e passagem pelo fluxo normal de documentos, termos, envio e análise. Botões no portal/app dependem de vínculo verificado, permissões OWN `cards.renew`/`cards.reissue` (além de criar solicitações e consultar dados) e regra homologada. As permissões existentes não foram ampliadas automaticamente. Administração dispõe de “Renovação e segunda via” para registrar referência, autorização e janela de antecedência. Sem `cards.lifecycle.approved`, ambas ficam desativadas. Não houve homologação fictícia no banco da cliente.

A segunda via implementada preserva a validade de origem; renovação usa a validade da regra de emissão. Essas condições precisam estar abrangidas pela aprovação municipal antes de ativar. Uma solicitação aberta por origem, idempotência, versão/número preservados e vínculo da carteira anterior. A carteira vigente permanece até publicação atômica da nova; falha do worker não a invalida. Após sucesso, versão antiga fica REPLACED e seu QR informa substituição. Mudança de regra após envio exige nova conferência; retirada de homologação bloqueia emissão. A regra/hash aprovada deve permanecer compatível para retentar um job, sem editar snapshots históricos. Índices de carteira ativa/preparação continuam vigentes. Migration `202612060003_card_lifecycle` aplicada somente à demonstração/testes, não ao banco principal.

No Início, “Minhas notificações” abre os avisos da conta em uma tela própria na pilha autenticada, com paginação, atualização manual, situação lida/não lida e acesso à solicitação quando autorizado. A tela fica fora das abas: no SDK 58, abas ocultas redirecionam para uma aba visível e impediam essa abertura. Marcar como lida atualiza também o portal; repetir a ação preserva a primeira data de leitura. A leitura não é automática ao abrir a lista. Sem armazenamento persistente dos avisos no aparelho.

A estrutura de push foi implementada: opção explícita em Minha conta, registro de aparelho vinculado à sessão móvel, token cifrado, fila deduplicada, repetição com espera e consulta de recibos. Novos envios são bloqueados após saída, revogação/expiração da sessão ou perda de permissão. Uma atualização automática de token não desfaz a desativação explícita. O payload é genérico e o toque abre somente a caixa autenticada de notificações; nenhum nome, CPF, diagnóstico ou URL recebido do provedor é executado. Um aviso já aceito pelo provedor pode chegar após a saída; não é possível recolhê-lo. Recibo ACCEPTED significa aceitação pelo serviço de push, não leitura nem entrega comprovada no aparelho.

O worker permanece desligado por padrão. O gestor configurará `EXPO_PUSH_ENABLED=true`, `EXPO_PUSH_PROJECT_ID` e o segredo de servidor `EXPO_PUSH_ACCESS_TOKEN`, além de APNs/FCM e do projeto EAS. O aplicativo usa `EXPO_PROJECT_ID`, os identificadores oficiais e, no Android, `GOOGLE_SERVICES_FILE` como variável de arquivo EAS. Nunca copiar o token de servidor para `EXPO_PUBLIC_*`. A migration `202612060002_push_delivery` foi aplicada somente à demonstração e a bancos de teste; o banco principal não foi migrado. Testes substituem o provedor e não enviam alertas externos. Expo Go não carrega o módulo remoto nem solicita permissão; o teste de entrega real requer build próprio e credenciais do gestor.

Ainda não inclui decisões administrativas móveis ou publicação. As funções administrativas continuam no portal. Publicação, contas oficiais e assinaturas serão tratadas pela cliente com seu gestor; ela informou ainda não possuir Apple Developer. Ícones de distribuição gerados pelo template são provisórios e precisam ser substituídos pela identidade oficial antes das lojas. Não declarar homologação de acessibilidade ou dispositivo físico com base apenas no bundle.

## Ativação e recuperação de acesso

O login oferece “Esqueci minha senha” e “Recebi um link de ativação ou recuperação”. A primeira opção solicita e-mail com resposta neutra; a segunda aceita o endereço completo do e-mail. Confirmação de e-mail, aceite de convite de família e redefinição usam as rotas públicas existentes, sem Bearer/cookies, sem renovação de sessão e sem armazenar senha/token. A ativação exige leitura dos termos e privacidade atuais e confirmação explícita; a nova senha exige confirmação. Usuário já conectado precisa sair explicitamente para usar um link. A operação só ocorre ao tocar no botão, nunca apenas ao abrir o endereço.

`+native-intent.tsx` reconhece as três ações em `ciptea-ibiapina://`, rotas nativas e URLs do portal de origem configurada. O token é extraído do fragmento para memória e não vira parâmetro de rota. A tela descarta o token ao sair; não usa armazenamento persistente nem lê a área de transferência automaticamente. Tokens em consulta, origens desconhecidas, ações administrativas e formato inválido são recusados. O servidor continua decidindo validade/uso único/tipo do token.

No Expo Go, copiar o link completo do e-mail e colar na tela. No aplicativo próprio, o portal oferece “Abrir no aplicativo instalado” com o esquema registrado. Abertura HTTPS direta por Universal Links/App Links ainda depende da associação do domínio oficial e do build final; não foi configurada nem testada. `EXPO_PUBLIC_WEB_URL` deve ser a origem oficial do portal para aceitar links colados HTTPS; em desenvolvimento o padrão é `http://localhost:3300`. O link é validado, não buscado pela rede. Emails permanecem apontando ao portal, preservando acesso no navegador. Nenhum convite interno é aceito pelo app de famílias.

Validação: 26 testes mobile, lint/typecheck mobile e typecheck Web; bundles iOS/Android. Integração com banco descartável cobre recuperação neutra, reset/revogação, senha nova, convite com termos, confirmação, expirados/uso único e ausência de segredos na auditoria. A UI e o disparo do sistema operacional ainda aguardam teste físico; não equivalem a homologação de Universal Links.

Para testar Carteiras, recarregue o aplicativo e entre novamente caso a sessão tenha sido encerrada pela atualização de permissões. Uma família sem carteira emitida verá a lista vazia. A demonstração não aprova vínculos nem emite documentos oficiais automaticamente. Download/compartilhamento foram testados com PDF/PNG sintéticos em banco e bucket isolados; a janela nativa ainda requer teste no aparelho.

Foram gerados bundles iOS e Android em `output/mobile-bundle` e `output/mobile-beneficiaries-bundle`; isso NÃO é APK, AAB ou IPA. A cliente criou conta Expo e concluiu o login do CLI pelo navegador; validou login, tela inicial e saída no iPhone pelo Expo Go. O módulo novo de beneficiários ainda precisa de validação física pela cliente. Não foram assinados nem enviados builds à nuvem/lojas. Apple Developer, certificados e identificadores oficiais ainda não foram configurados. A cliente confirmou que a entrega final Android deve ser Android App Bundle (.aab), como previsto no perfil production de eas.json; Expo Go é somente para desenvolvimento.

## Beneficiários

A aba Beneficiários apresenta lista paginada de 20 registros, atualização e consulta de detalhes conforme as permissões OWN retornadas pelo servidor. O cadastro oferece relação SELF/RESPONSIBLE, nome, data DD/MM/AAAA com separadores automáticos, CPF opcional conforme regra municipal, nome social, contato e endereço opcionais. Não se presume CPF obrigatório nem prova de vínculo. Vínculo nasce PENDING; confirmação municipal e envio de comprovantes continuam necessários.

Dados preenchidos ficam apenas em memória. Ao alternar apps, uma cobertura de privacidade oculta a navegação sem desmontar o formulário. Voltar com dados não salvos pede confirmação; o app não oferece rascunho offline persistente. O módulo não pesquisa beneficiários por CPF nem libera registros de terceiros.

`POST /beneficiaries` aceita opcionalmente Idempotency-Key UUID v4, sem modificar o comportamento anterior da Web sem cabeçalho. Envios concorrentes com a mesma chave e conteúdo retornam o mesmo resultado; conteúdo diferente retorna 409. Cada operação revalida usuário, sessão e escopo, inclusive replay. Recibo em CommandReceipt contém somente IDs, resultado mínimo e HMAC do conteúdo, sem dados pessoais. Não houve migration. O cliente mantém a chave da tentativa em memória e reutiliza ao repetir após falha; isso não substitui conferência de identidade nem deduplicação geral por pessoa.

O detalhe agora oferece “Editar cadastro” para quem tem permissão OWN. A tela carrega dados e versão, envia somente campos alterados e avisa antes de descartar alterações. Contato, nome social e endereço podem ser limpos. Retirar CPF já informado exige atendimento; a tela não simula uma remoção que a API não oferece. Nome/nascimento/CPF com vínculo próprio verificado aparecem bloqueados, e a API revalida qualquer identidade já verificada. Não permite mudar vínculo por edição. Conflito 409 exige recarregamento explícito, preservando o texto até a confirmação; não sobrescreve versão nova. Solicitações já enviadas mantêm seus snapshots.

O gateway permite GET/POST /beneficiaries e GET/PATCH /beneficiaries/:uuid, encaminhando Idempotency-Key na criação. Administração e decisões de verificar/rejeitar/revogar vínculos continuam bloqueadas no gateway. API/gateway usam as mesmas contas/chaves/sessões; banco principal preservado. Edição foi testada com cliente mobile e DB descartável, incluindo permissões, outra família, conflito, limpeza e identidade verificada; interface ainda requer teste físico.

### Comprovante de identidade e vínculo

O detalhe de beneficiário agora mostra o comprovante e permite enviar/atualizar o arquivo enquanto o vínculo está PENDING, com permissões próprias de upload, tipos e criação de vínculo. Reutiliza o seletor de arquivos/galeria e limites definidos pela equipe, sem inventar uma lista municipal. Arquivo QUARANTINED é acompanhado por consulta periódica; CLEAN significa somente verificação de segurança concluída. Vínculo não é aprovado pelo antivírus. Vínculos decididos não são alterados por esse formulário.

O portal já tinha envio básico; passou a exibir o estado do comprovante e a reutilizar o ID de um upload conhecido ao repetir uma anexação que falhou. A ação compartilhada reconcilia resposta perdida consultando o vínculo atual; não repete associação já concluída nem sobrescreve tipo de vínculo alterado em outra operação. Dados de tentativa ficam só em memória. Falha antes de receber o ID do upload ainda pode deixar arquivo órfão no armazenamento privado; não há garantia de upload exactly-once nem descarte remoto automático.

A API trava o comprovante durante a conferência e a verificação positiva exige `evidenceFileId` e `kind` correspondentes ao arquivo/tipo consultados pelo operador. Se o cidadão trocar o comprovante antes da decisão, o operador precisa consultar e conferir novamente. O gateway permite POST /beneficiaries/:uuid/links, sem liberar verificação administrativa ao aplicativo.

Testes: fluxo real HTTP/Garage cifrado/ClamAV, isolamento, troca pendente, tipo/arquivo desatualizados, decisão e bloqueio de alteração após verificação. O portal foi exercitado no Edge com upload, download privado byte a byte, decisão e retorno ao cidadão. Native lint/typecheck e bundles iOS/Android passaram; seletor/galeria e navegação dessa tela ainda aguardam teste físico.

Para repetir o ensaio completo do portal em PowerShell, definir `LINK_EVIDENCE_BROWSER=1` e executar `npm run test:mobile-applications`; remover a variável após o teste. Requer infraestrutura local e Edge instalado, usa DB/bucket descartáveis e porta 3360 livre. A leitura CLEAN no harness espera o worker/antivírus de fato, sem alterar artificialmente o estado do arquivo.

`metro.config.js` estende a configuração padrão do Expo e exclui artefatos gerados de Web/API, `output` e `tmp`. Essa exclusão corrige falha de `readlink` sobre tipos temporários do Next no Windows/OneDrive e mantém os pacotes compartilhados visíveis. Depois do ajuste, o manifesto e o bundle iOS do servidor de desenvolvimento responderam HTTP 200; isso não é build assinado.

## Solicitações, foto e documentos

A aba Solicitações oferece lista paginada, criação de rascunho por beneficiário autorizado, detalhe com snapshot, histórico e orientações, atualização do snapshot de rascunho a partir do cadastro, anexação/substituição de documentos, envio e resposta à complementação. Documentos exigidos vêm do backend, sem presumir lista municipal. Termos e privacidade são exibidos na versão vigente e exigem confirmação explícita antes de enviar. O backend continua validando aceites, vínculo verificado, regras homologadas, documentos obrigatórios/foto, versão e permissões.

Fotos podem ser selecionadas da galeria e convertidas localmente para JPEG, com dimensão máxima de 1800 pixels no maior lado. Não há captura por câmera nesta etapa. PDF/PNG/JPEG são selecionados pelo seletor do sistema; arquivos precisam respeitar MIME/tamanho do tipo. O backend confirma assinatura, extensão e conteúdo, cifra o objeto e mantém quarentena até ClamAV real. O app acompanha o estado a cada cinco segundos enquanto houver documento em quarentena. Arquivos bloqueados/erro não permitem concluir o envio.

Multipart usa FormData nativo com descritor URI e Bearer, sem definir manualmente Content-Type/boundary. Timeout de upload 120 segundos; demais chamadas 15 segundos. Cópias temporárias próprias no cache são removidas após anexação e ao desmontar a tela, sem apagar fotos/documentos originais. A limpeza é best-effort e não substitui política de retenção no servidor; uma resposta perdida de upload pode deixar arquivo não anexado que exige retenção/descarte futuro. Não persistir anexos ou rascunhos pessoais em AsyncStorage.

Depois de receber o ID do upload, o app reutiliza esse arquivo para concluir anexação e reconcilia conflito/resposta perdida consultando o anexo por ID; não reenvia o arquivo nesse caso. POST /applications aceita agora Idempotency-Key opcional para rascunhos, com lock/recibo existente e sem migration. Envio/complementação usam a idempotência e versões já existentes. UI não decide autorização ou liberação de quarentena.

Gateway LAN ampliado somente para lista/criação/detalhe/snapshot/documentos/envio/complemento/histórico de solicitações, GET document-types, POST files multipart, GET files/:uuid, termos e aceites. Upload bufferizado limitado a 21 MiB incluindo envelope, com limite de arquivo final de 20 MiB na API e limite específico de documento; JSON continua limitado a 16 KiB. Downloads, aprovação, verificação de vínculos e administração não foram expostos.

`scripts/setup-demo-uploads.cjs` prepara bucket e chave S3 próprios da demonstração, tipos marcados como SINTÉTICOS e ClamAV local. Credenciais ficam exclusivamente no runtime privado; .env e banco principais não são alterados. Não publica website/bucket nem aprova regras ou vínculos. `scripts/restart-demo-api.cjs` confere os processos salvos e reinicia apenas API/gateway, mantendo sessões e dados. `resume-demo-web.cjs` preserva a configuração de storage/antivírus salva.

Na demonstração atual é possível criar rascunho, anexar e acompanhar. **Finalizar envio continua bloqueado enquanto faltarem regras municipais/vínculo verificado**; não foram inventadas aprovações para a família da cliente. O teste integral de envio/complementação foi executado em banco/bucket aleatórios descartáveis, com fixture explícita SINTÉTICA, política, vínculo, termos e MFA de revisor, sem emitir carteiras. A interface nova ainda precisa de teste físico no iPhone/Android.

Validação: 16 testes móveis; lint/typecheck; Expo Doctor 20/20; bundles iOS/Android em output/mobile-applications-bundle. `npm run test:mobile-applications` usa HTTP real, Garage cifrado e ClamAV real, cobrindo rascunho concorrente, upload, bloqueio por regra/vínculo/quarentena, termos, envio idempotente, isolamento, complementação e histórico. Demo LAN também validada com arquivo real e bloqueios preservados. API com 22 unitários e 24 resultados de integração anteriores aprovados novamente. Sem CI remoto confirmado.

Validação do módulo: 11 testes móveis aprovados, lint e TypeScript aprovados; integração famílias/mobile ampliada com criação concorrente, lista, detalhe, isolamento, escopo revogado e conflito de chave. API com 22 testes unitários aprovados e integração com 24 resultados aprovados. Cadastro sintético via gateway conferido também no portal; bundles iOS/Android de desenvolvimento exportados. Falha inicial de uso de tipos/assinatura de navegação SDK 58 corrigida antes dos checks finais. Primeiro reinício concorrente do gateway encontrou EADDRINUSE; após verificar processo/porta, a nova instância iniciou corretamente. Não equivale a teste físico do novo formulário.

## Sessão

`src/session/client.js` concentra o fluxo testável, sem dependência de UI. Usa `@ciptea/api-client` e as rotas móveis implementadas na etapa anterior. O adaptador nativo usa `expo-secure-store`, com refresh vinculado à URL da API e acessibilidade de Keychain WHEN_UNLOCKED_THIS_DEVICE_ONLY. Access token fica em memória; nome e e-mail não são persistidos por este app.

Renovações paralelas compartilham uma única operação. A credencial antiga é removida localmente antes da renovação e a nova é persistida antes de liberar novas chamadas. Falha ambígua de rede durante renovação exige novo login, evitando reapresentar token já consumido pelo servidor. Há timeout de 15 segundos. Logout limpa memória e armazenamento e revoga a sessão no backend, inclusive quando o token de acesso precisa de renovação. Falha de exclusão local ainda tenta a revogação remota; erros de confirmação são informados. Outras sessões/dispositivos não são encerrados.

O aplicativo consulta `/me` e `/me/permissions`; rejeita contexto interno, suporte e alcances diferentes de OWN. As permissões continuam sendo impostas pelo servidor. Ao retornar do segundo plano, revalida identidade/permissões. O conteúdo é ocultado quando o AppState fica inativo; comportamento no seletor de apps e acessibilidade precisam de teste físico.

## Dependências e compatibilidade

Instalação pelo npm da raiz, com `package-lock.json` único. Pacotes Expo resolvidos por `expo install` para SDK 58. API e Web mantêm TypeScript 5.9.3; o aplicativo usa TypeScript 6.0.3 no seu workspace.

React foi unificado em 19.3.1, já usado pelo portal e compatível com o peer `^19.3.0` do React Native 0.88.1. O template Expo indicava 19.3.0. `expo.install.exclude` contém somente `react` para registrar a exceção consciente de patch, preservando os demais checks de versões; não instalar React duplicado. Expo Doctor passou 20/20 após esse ajuste. Uma execução anterior teve falha TLS ao consultar o serviço externo do Expo; nova execução concluiu.

## Preparar teste no iPhone com Windows

1. Criar uma conta própria em https://expo.dev/signup e instalar Expo Go no iPhone.
2. Entrar no Expo Go com essa conta. No computador, executar `npx expo login` em `apps/mobile` e autenticar com a mesma conta. Não enviar senha/token de Expo pelo chat nem salvá-los no projeto.
3. Manter computador e iPhone na mesma rede Wi-Fi privada. Se o iPhone solicitar rede local, permitir para esse teste.
4. Iniciar a demonstração salva, se não estiver ativa. Nunca usar dados reais.
5. Na raiz, executar `npm run dev:mobile-api`. O gateway seleciona a interface privada e cria somente a configuração pública `apps/mobile/.env.local`.
6. Em outro terminal, executar `npm run dev:mobile:go` e escanear o QR com a câmera do iPhone. Expo Go serve para esta primeira validação; não é o artefato final de distribuição.
7. Entrar com a conta da família já ativada no portal, não a conta de gestor.

O gateway é limitado à demonstração `ciptea_demo_web_*`, confere o PID da API salva e escuta em IP privado, porta 3311, somente para o mesmo segmento de rede. Aceita as rotas da família descritas acima; bloqueia administração, downloads, cookies e Origin de navegador. Não altera o bind loopback da API principal. Usa HTTP local apenas com dados sintéticos, em desenvolvimento; produção exige HTTPS. A porta pode precisar de permissão do Firewall do Windows; não foi criada regra de firewall automaticamente. Não encaminhar portas do roteador nem publicar túnel externo. `localhost` no telefone aponta para o telefone.

Se houver mais de uma interface privada física, definir `MOBILE_LAN_HOST` com o IP correto antes de iniciar o gateway. Um túnel do Metro, sozinho, não resolve o acesso à API. Não deixar o gateway ativo fora do período de teste.

## Android

O mesmo aplicativo pode ser aberto no Expo Go Android pela mesma rede. Emulador local exige Android Studio/SDK/JDK compatíveis; não foi encontrado SDK Android configurado nesta máquina durante esta etapa. APK de testes pode ser gerado por EAS após a configuração da conta/projeto. Validar também em aparelho Android físico antes de aceite.

## Development builds e distribuição

`app.config.ts` define plataformas nativas, configuração por variante e SecureStore. Galeria e arquivos são escolhidos por seletores do sistema; câmera e microfone continuam bloqueados. A descrição de acesso a fotos informa a finalidade CIPTEA. HTTP local é aceito somente no desenvolvimento; produção recusa HTTP e exige identificadores oficiais. A URL pública nunca deve conter segredos, usuário/senha ou token.

`eas.json`: development com dev client e distribuição interna; preview com APK Android; production com AAB Android e build iOS de loja. Preview e produção requerem API HTTPS disponível, não o HTTP local da demonstração. Identificadores `br.ibiapina.ciptea.dev` são exclusivamente provisórios de desenvolvimento.

Após criar a conta e vincular o projeto, em `apps/mobile`:

```powershell
npx eas-cli@latest login
npx eas-cli@latest init
npx eas-cli@latest build:configure
npx eas-cli@latest build --platform android --profile development
npx eas-cli@latest build --platform ios --profile development
npx eas-cli@latest build --platform android --profile preview
npx eas-cli@latest build --platform android --profile production
npx eas-cli@latest build --platform ios --profile production
```

Configurar as variáveis públicas da API e os identificadores nos ambientes EAS. `EXPO_PROJECT_ID` pode ser informado após a vinculação. iOS físico/IPA/TestFlight requer assinatura e provisionamento adequados; Windows usa compilação macOS em nuvem. Aprovar titularidade, fornecedores e possíveis custos antes de contratar serviços/publicar. Não incluir certificados, keystores, `.env` ou credenciais no pacote de código.

## Validação realizada

Na etapa de push, `test:family-mobile` inclui provedor substituído e banco descartável: tokens cifrados, registro concorrente, projeto incorreto, fila única, payload sem dados pessoais, ticket/recibo, repetição com espera, token inválido, desativação e sessão revogada. Nenhum envio externo foi realizado. Lint/typecheck, Expo Doctor 20/20 e bundles iOS/Android passaram. `npm run test:mobile` passou com 23 cenários. A entrega real APNs/FCM e a interface de permissão ainda aguardam configuração e build próprio.

`npm run check:mobile-release` gera `output/mobile/distribution-readiness.json` sem carregar `.env` nem imprimir valores. Retorna erro enquanto faltarem configurações públicas para distribuição. O relatório não comprova disponibilidade/homologação da API nem assinatura. Publicação e assinatura serão feitas pela cliente com o gestor; não bloqueiam a implementação local. O perfil final Android permanece `app-bundle`, e não houve build assinado ou publicação.

- `npm run test:mobile`: 16 cenários de sessão, beneficiários e solicitações, incluindo multipart, validação de arquivo, anexação, armazenamento, renovação paralela e falhas.
- `npm run test:family-mobile`: HTTP real em banco descartável, incluindo agora o próprio cliente do aplicativo para login, expiração forçada, renovação paralela, restauração e logout.
- Login, consulta e logout do cliente móvel pelo gateway LAN contra a demonstração salva; bloqueio de administração/Origin conferido.
- Lint, TypeScript mobile, Expo Doctor e exportação de bundles iOS/Android. Config de produção testada com HTTPS/identificadores sintéticos; HTTP recusado e permissões desnecessárias bloqueadas.
- Regressão da API e typecheck Web. O portal em 3300 e suas contas foram preservados.
- CI recebeu job móvel, sem confirmação de execução remota.

A revisao final corrigiu os nove alertas moderados das dependencias; npm audit passou a informar zero vulnerabilidades conhecidas. A compatibilidade foi conferida com testes, bundles e instalacao nova pelo lockfile. Detalhes no relatorio de entrega.

Comandos de verificação na raiz:

```powershell
npm ci
npm run typecheck:mobile
npm run lint:mobile
npm run test:mobile
npm run test:family-mobile
npm run test:mobile-applications
```

Em `apps/mobile`, `npx expo-doctor` e `npx expo export --platform ios --platform android --output-dir ../../output/mobile-bundle`. São verificações de código/configuração, não substituem teclado, VoiceOver, TalkBack, ciclo de vida, rede e SecureStore em aparelhos físicos.
