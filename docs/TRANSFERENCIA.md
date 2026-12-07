# Transferência do Sistema Ceará — CIPTEA Ibiapina

Para organizar a avaliação do gestor, começar pelo [guia de entrega](GUIA-DE-ENTREGA.md), preencher as [decisões necessárias](DECISOES-PARA-O-GESTOR.md) e registrar o [roteiro de aceite](ROTEIRO-DE-ACEITE.md). Este documento detalha a transferência técnica.

Estado: desenvolvimento e homologação local. Não publicado. A publicação será feita em outro computador, conforme orientação de 01/12/2026. Este pacote não representa aceite municipal nem liberação para produção.

A revisão administrativa de 07/12/2026 está em `REVISAO-ADMINISTRATIVA.md`. A rodada final, correções, resultados e limites estão em `RELATORIO-TESTES-ENTREGA.md`. O dicionário dos 33 modelos está em `DICIONARIO-DADOS.md`.

## Pacote de código

Executar `npm run package:transfer` na raiz. O arquivo é criado em `output/transferencia`, acompanhado de SHA-256. O script extrai o próprio pacote em uma pasta temporária e confere os hashes de todos os arquivos do manifesto. Inclui código, migrations, lockfile, documentação e `.env.example`. Não inclui `.env`, credenciais locais, banco, volumes Docker, documentos enviados, node_modules, builds ou resultados de testes.

No outro computador, conferir o SHA-256 antes de extrair. Instalar Node.js 24 e Docker com Compose. Instalar as dependências com `npm ci`, gerar o Prisma com `npm run db:generate` e preparar um `.env` a partir de `.env.example`, usando configurações específicas daquele ambiente. Não reutilizar senhas de demonstração ou chaves de CI.

O pacote de código sozinho não transfere os dados existentes. Para migrar dados reais, a equipe responsável precisa transportar separadamente e com proteção: dump PostgreSQL, objetos privados do armazenamento e suas configurações, chaves de criptografia/HMAC e demais segredos. As chaves existentes precisam acompanhar os dados criptografados; gerar outras chaves não recupera os documentos antigos. Não enviar segredos por chat nem incluí-los no pacote de código.

## Homologação no computador de destino

Para uma instalação local nova, após configurar o ambiente:

```powershell
npm ci
npm run db:generate
npm run antivirus:up
npm run storage:init
npm run db:migrate
npm run db:seed
npm test
npm run test:integration
npm run test:mfa-recovery
npm run test:antivirus
npm run test:cards
npm run test:restore
npm run test:browser
npm run test:delivery
npm run test:mobile
npm run typecheck:mobile
npm run lint:mobile
```

`storage:init` é uma ferramenta de infraestrutura local; consultar `ARMAZENAMENTO.md` antes de usá-la com volumes já existentes. Não executar inicialização ou seed indiscriminadamente sobre uma instalação de produção. Os scripts de integração recusam bancos remotos e usam bancos de teste; eles não homologam serviços do futuro ambiente de produção. O teste de navegador usa portas 3300/3301 e faz seu próprio build; não encerra a loja ou outros processos existentes. Seu build incorpora a URL interna de teste; fazer novo build do frontend com `API_INTERNAL_URL` correto antes de qualquer implantação.

O renderizador precisa de fonte compatível com DejaVu Sans/Arial no sistema operacional. Conferir a imagem/PDF renderizado no destino e a leitura do QR Code. Os documentos em `output/cards-test` são amostras sintéticas sem validade.

## Configuração e impedimentos de publicação

- `CARD_VERIFICATION_ORIGIN` vazio mantém o worker automático de emissão desligado. Para ativá-lo, configurar a origem HTTPS definitiva, regras municipais aprovadas, modelo homologado e demais pré-requisitos. Não usar localhost nos QR Codes reais.
- Modelos preservam versões; a aprovação congela a versão que será utilizada. O backend recusa sobreposição entre campos, foto, cabeçalho e QR. A inspeção visual do modelo oficial continua necessária.
- Crachás exigem política explícita com quantidade e regra de segunda via; não existe quantitativo municipal inventado como padrão.
- Contas, matriz de competências, textos legais, critérios de emissão, validade, fornecedores, SLA/RPO/RTO e retenção dependem de aprovação municipal, conforme `DECISOES.md`.
- A recuperação de MFA por senha e código de emergência está implementada, com ativação condicionada à política homologada. Veja `RECUPERACAO-MFA.md`. Sem código válido, é necessário procedimento municipal formal; não existe bypass administrativo.
- Perfis possuem edição de nome, cópia de permissões sem membros e desativação com revogação de sessões. A cópia exige autoridade sobre todas as permissões; o sistema bloqueia alteração do próprio perfil e de perfis protegidos.
- Acesso assistido e relatórios/exportações possuem implementação e testes locais; consultar os respectivos guias. Renovação/segunda via e aplicativo Android/iOS com estrutura de push também foram implementados. Renovação/segunda via dependem de regras e concessões explícitas; entrega real de push depende de credenciais e build próprio. Interfaces nativas mais recentes e ambiente de destino ainda exigem homologação. Não considerar todo o catálogo administrativo concluído sem revisão de escopo.
- A API mantém bloqueio explícito para `NODE_ENV=production`. É necessário concluir os itens pendentes e preparar TLS, operação, monitoramento, backups e restauração de banco/objetos/chaves antes de substituir esse bloqueio por validações do ambiente final.

## Alcance dos testes de backup

`npm run test:restore` cria dois bancos e buckets locais descartáveis, aplica migrations, insere metadados e objeto sintéticos, executa `pg_dump`/`pg_restore` e restaura o objeto cifrado. Confere migrations, triggers, metadados, bytes, hash, nome cifrado, uso da chave original e bloqueio de acesso anônimo. Não produz backup do banco principal nem mede recuperação no futuro ambiente de produção. A equipe deve definir e ensaiar a operação com os volumes, credenciais, chaves e metas reais de recuperação.

## Execução local no OneDrive

Na estação que já possui a demonstração salva, `node scripts/check-browser-preserving-demo.cjs` confere os processos das portas reservadas, pausa somente os serviços identificados, executa o ensaio amplo do navegador com Edge e build novo e retoma a demonstração no bloco de finalização, sem seed/migrations ou alteração de concessões no banco salvo. Esse utilitário depende do runtime privado existente e não é o procedimento de instalação em estação nova. Não executar simultaneamente os outros testes de integração. O Metro é preservado; portal/gateway ficam indisponíveis durante o ensaio.

Em Windows, o OneDrive pode marcar arquivos gerados/dependências como reparse points que impedem a limpeza do build e a leitura pelo Metro. `node scripts/refresh-demo-web.cjs` gera um build Web novo antes de substituir somente o servidor da demonstração salvo e verificado. O diretório é registrado no runtime privado; builds anteriores são preservados. `NEXT_BUILD_DIR` aceita somente `.next`, `.next/build-*` ou `.next/qa-*`.

Para testar o app sem depender dos arquivos sincronizados, `node scripts/prepare-mobile-runtime.cjs` prepara snapshot de execução em uma pasta local nova, fora do OneDrive. Copia fontes, manifests e somente configuração pública de desenvolvimento, instala pelo lockfile sem scripts de instalação e registra o caminho em `output/mobile/local-runtime.json`. Não copia `.env` do servidor, runtime da API, banco, anexos ou chaves. O snapshot não recebe futuras edições automaticamente; preparar outro após mudanças. Em uma estação nova, preferir uma pasta de trabalho fora de sincronizadores e instalar normalmente conforme o guia. Esses caminhos privados locais não integram o pacote de transferência.

Após preparar, `node scripts/start-mobile-runtime.cjs` inicia o Metro do snapshot na porta 8081. O gateway original de família deve estar iniciado. O script preserva um processo existente se a porta estiver ocupada; não encerra serviços de outros projetos.

## Operação segura

Não apagar volumes Docker, `.env`, backups ou chaves existentes. Não usar `docker compose down -v`. Não confiar em PIDs históricos; conferir processos e portas antes de iniciar serviços. O Compose atual é de desenvolvimento local. Publicar um frontend compilado não conclui a implantação segura da API e das dependências.
