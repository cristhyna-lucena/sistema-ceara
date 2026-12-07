# Revisão de entrega — 7 de dezembro de 2026

Resultado: verificações locais aprovadas após correções e repetições. Este relatório documenta o alcance observado; não é aceite municipal, certificação integral de acessibilidade ou autorização de produção.

## Nova rodada completa solicitada pela cliente

Complemento após a rodada ampla: a cliente confirmou que já testou no celular e estava funcionando. Foram acrescentadas quatro simulações técnicas de interrupção de rede: upload sem repetição automática e tentativa explícita posterior; falha após refresh; logout offline; download interrompido. Corrigida orientação genérica na falha de upload após renovar a sessão; ENVIO-01 agora é consistente. Os **41 testes móveis**, tipos e lint passaram. Não houve mudança nos fluxos do servidor ou de emissão; os 15 conjuntos anteriores permanecem como evidência da rodada ampla, sem repetição desnecessária. O [resultado técnico local](RESULTADO-ACEITE-LOCAL.md) consolida os itens concluídos e os limites do retorno físico da cliente.

Em 07/12/2026 foram repetidos os 15 conjuntos de integração em sequência, todos aprovados: `output/entrega/suite-2026-12-07T20-40-33-282Z/resultados.json`. O consolidado `output/entrega/resultado-final.json` foi atualizado com essa rodada. Também passaram 22 testes unitários da API (duas suítes HTTP executadas separadamente), 37 testes móveis, tipos/lint e auditoria de dependências sem vulnerabilidades conhecidas. Novas exportações Hermes iOS/Android foram geradas a partir do snapshot sincronizado; não são versões assinadas.

O navegador repetiu convite/aceites/ativação, cidadão/rascunho, bloqueios, MFA/recuperação, administração/perfis, relatórios e leitura do XLSX, teclado e layouts. Foi acrescentado um ensaio de recuperação de senha de conta interna: solicitação pela tela, URL completa extraída do e-mail sintético, origem/porta corretas, token no fragmento removido da barra após leitura, troca efetiva, senha antiga/token reutilizado recusados, sessões revogadas e MFA ainda exigido no novo acesso. A primeira tentativa do ensaio parou por seletor exato incompatível com o texto de ajuda do campo; seletor corrigido e rodada repetida. A tentativa anterior foi preservada em `output/entrega/navegador-tentativa-seletor.log`; a conclusão está em `output/entrega/navegador-final.log`. Captura `output/web/password-reset-internal.png` inspecionada.

Foram conferidos 14 relatórios de axe dos estados/rotas exercitados nesta rodada, sem violações nas regras selecionadas, incluindo redefinição de senha. O arquivo separado de revisão de contraste dos números é uma evidência anterior e não foi contado como nova execução de axe. Permanecem os limites de avaliação automática e de uso físico descritos adiante.

O upload passou a usar um helper compartilhado que recebe `File` diretamente. Três regressões usam os serializadores instalados do Expo: preservação de nome acentuado/MIME/bytes, reprodução da rejeição do objeto URI antigo e recusa de arquivo ausente/vazio. Esse teste cobre a serialização efetiva além do transporte simulado. O envio no iPhone foi confirmado anteriormente pela cliente, não repetido fisicamente pelo agente nesta rodada.

Nota de execução: o PowerShell classificou a chamada com `*>` como retorno 1 ao converter a mensagem informativa de Prisma em erro nativo de stderr. O comportamento foi reproduzido com um processo mínimo que escreve em stderr e termina explicitamente com código 0. O log final contém a conclusão das verificações e a retomada da demonstração, sem falha de asserção. O utilitário passa a gravar também o código nativo do navegador e a retomada em JSON para futuras execuções, evitando depender do estado da redireção do shell.

A verificação de distribuição foi executada: perfil Android final em AAB correto; API HTTPS, identificadores oficiais e vínculo Expo/EAS permanecem ausentes. O retorno de bloqueio dessa verificação é esperado, não uma aprovação de distribuição. Nenhuma assinatura, publicação ou alteração de senha da cliente foi realizada.

## Resultado consolidado

| Verificação | Resultado |
|---|---|
| Testes unitários da API/contratos | 22 aprovados; duas suítes HTTP são executadas separadamente |
| Testes do aplicativo | 41 aprovados, incluindo associação de domínio, três regressões de serialização de upload no Expo real e quatro cenários de falha de rede |
| Tipos e lint do aplicativo | Aprovados |
| Compilação da API e build Web | Aprovados |
| Conjuntos de integração | 15 conjuntos aprovados novamente em uma rodada sequencial, incluindo jornada completa do portal com três perfis |
| Portal compilado no Edge | Convite de família, termos, ativação, cidadão, rascunho, bloqueios, MFA, recuperação, perfis, relatórios/XLSX, teclado e tamanhos desktop/celular aprovados |
| Dependências | `npm audit`: zero vulnerabilidades conhecidas; árvore `npm ls --all` consistente; lockfile validado por instalação nova com `npm ci --ignore-scripts` fora do OneDrive e por dry-run |
| Acessibilidade automática | Nenhuma violação nas regras WCAG A/AA selecionadas nos 14 estados/rotas da rodada |
| Aplicativo empacotado | Exportações Hermes para iOS e Android concluídas; não são AAB/IPA assinados |
| Restauração conjunta | PostgreSQL, migrations, triggers, metadados, objeto cifrado, integridade, chave original e negação de leitura anônima aprovados em ambientes descartáveis |

Os 14 conjuntos cobrem usuários, HTTP geral, antivírus, recuperação MFA, suporte assistido, relatórios, sessões/famílias no app, solicitações/comprovantes, conferência de vínculos, documentos/regras de emissão, modelos/textos legais, operação de carteiras, emissão real e restauração. Incluem escopos, CSRF, reautenticação, concorrência, replay, isolamento entre contas, quarentena, histórico e revogação. Arquivos reais de teste foram enviados ao Garage privado e conferidos pelo ClamAV nos testes de anexos; PDF/PNG de carteiras sintéticas foram gerados no ensaio de emissão.

Complemento posterior: `test:portal-flow` passou pela jornada completa nas telas, incluindo TOTP real dos operadores, comprovante, análise, complemento, aprovação, geração privada real e downloads PDF/PNG pela família. Ver `ACEITE-PORTAL-COMPLETO.md`. Foram adicionadas configurações condicionais de Universal/App Links e geração local de associações públicas, testadas com dados sintéticos. Não houve publicação ou validação de domínio oficial; ver `LINKS-NATIVOS.md`.

## Correções realizadas

- Confirmação física posterior da cliente: envio do comprovante no iPhone funcionou após a alteração final para anexar diretamente `File` no multipart. Os 34 testes móveis, tipos e lint passaram novamente. Essa confirmação substitui a pendência do envio específico descrita abaixo; os demais cenários físicos continuam sujeitos ao roteiro de aceite.

- Após relato físico de falha no comprovante, substituída referência legada de arquivo por Blob real no multipart, compatível com o fetch do Expo SDK 58. O serializador instalado reproduziu a rejeição antiga e aceitou o formato corrigido com nome acentuado. Tipos, lint e os 34 testes móveis passaram novamente. Confirmação física do envio no iPhone permanece pendente.

- Manutenção de usuários: consulta sem segredos, edição de nome e substituição explícita de perfis para contas internas existentes, com concessões próprias, proteção de contas próprias/protegidas, limite de delegação e revogação de sessões. Alterações desatualizadas são recusadas. O contexto cidadão não é convertido em contexto interno.
- Campo de seleção de perfil e confirmação de permissões receberam identificação acessível explícita. A manutenção desloca o foco para a seção aberta.
- Corrigido contraste de um texto da página inicial que apresentava razão 4,49:1 para texto pequeno. Os números grandes da jornada foram conferidos separadamente: razão 4,38:1, superior ao mínimo de 3:1 aplicável a esse tamanho.
- Dependências indiretas foram ajustadas com versões fixadas: `minimatch` 11.0.10 no fingerprint, `glob` 14.0.6 nos utilitários de arquivo do ExcelJS e `unzipper` 0.12.5. O fingerprint foi declarado também como ferramenta de desenvolvimento para aplicar a substituição de forma consistente no workspace. Não foi feito downgrade do SDK Expo nem `audit fix --force`. Escrita/leitura normal e em fluxo de XLSX foram conferidas após o ajuste.
- A compilação Web pode usar uma pasta nova, restrita a `.next/build-*` ou `.next/qa-*`, evitando limpar pastas bloqueadas no OneDrive. `refresh-demo-web.cjs` compila antes de trocar somente o servidor verificado e registra a pasta no runtime privado. Builds anteriores são preservados. A retomada entende essa pasta.
- O Metro foi preparado em snapshot novo fora da pasta sincronizada, instalado pelo lockfile, após identificar `EINVAL/readlink` em dependências marcadas como reparse points pelo OneDrive. Os arquivos-fonte originais permanecem no workspace; o snapshot de execução não recebe futuras alterações automaticamente. Os scripts `prepare-mobile-runtime.cjs` e `start-mobile-runtime.cjs` reproduzem a preparação/início sem copiar configuração privada do servidor.
- O teste do comprovante renova a preparação do MFA do operador sintético após o fluxo do cidadão, e verifica a resposta HTTP antes de esperar o detalhe. O teste de limite da recuperação deixou de depender de todas as chamadas ocorrerem no mesmo minuto. A regra real de segurança não foi relaxada.
- O ícone padrão do Expo foi substituído, na configuração usada, pela marca branca/verde já existente no portal e app. Foram gerados PNG opaco de 1024 px, primeiro plano adaptativo e ícone do portal a partir de SVG; não foi criada uma identidade municipal nova.
- O pacote agora confere também possíveis valores de segredos locais conhecidos nos arquivos incluídos. `.env`, runtime, banco, chaves, anexos e resultados locais continuam fora do pacote.
- Gerado `DICIONARIO-DADOS.md` a partir dos 33 modelos Prisma, sem valores de dados.

Referências dos alertas de dependências corrigidos: [glob](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) e [minimatch](https://github.com/advisories/GHSA-c859-jr93-m5j4).

## Evidências e reprodução

`output/entrega/resultado-final.json` consolida a última execução de cada conjunto e preserva referências às tentativas anteriores. Os logs individuais ficam nas pastas `output/entrega/suite-*`; uma primeira falha não foi apagada nem classificada como sucesso. A execução interrompida para evitar sobreposição de bancos não é considerada aprovada; seu banco sintético foi identificado e removido depois de conferir conteúdo e ausência de conexões.

`output/acessibilidade` contém os resultados de axe e os itens não conclusivos. Há verificações automáticas inconclusivas de contraste em setas decorativas, pseudo-elementos, SVG e links parcialmente fora da área rolável do menu móvel. Isso não é uma violação confirmada, mas tampouco equivale a certificação manual. A marca da página, os números grandes e as capturas sintéticas foram inspecionados; a arte municipal final exige validação própria.

Com a infraestrutura local iniciada e dependências instaladas:

```powershell
npm test
npm run test:mobile
npm run typecheck:mobile
npm run lint:mobile
npm run test:delivery
```

`test:delivery` executa sequencialmente os conjuntos de integração e suas interfaces. Não executar outro ensaio que use `ciptea_test` ou a porta de navegador 3360 ao mesmo tempo. Para repetir somente conjuntos corrigidos, usar `DELIVERY_ONLY=usuarios,mfa`, por exemplo. O teste amplo `npm run test:browser` usa 3300/3301 e deve ser executado com a demonstração pausada, apontando `NEXT_BUILD_DIR` para uma pasta de QA nova e `TEST_BROWSER_CHANNEL=msedge` quando for usar o Edge instalado.

O aviso de depreciação de consultas concorrentes do `pg` aparece em caminhos internos do adaptador Prisma durante alguns ensaios. Não causou perda de teste na configuração atual. A atualização futura para `pg` 9 deve ser validada junto ao adaptador; não foi ocultado o aviso ou alterada a biblioteca instalada manualmente.

## Limites da entrega local

1. O teste físico final no iPhone/Android continua necessário, especialmente seletor/galeria, anexos, acessibilidade com leitor de tela, retorno de links, exportação e impressão da arte oficial. Viewport de navegador e bundle Hermes não substituem esse aceite.
2. Push real, Universal Links/App Links, identificadores oficiais, HTTPS, credenciais, assinatura iOS/Android e publicação dependem da etapa com a cliente e o gestor. O perfil final Android permanece em AAB. Nenhum build assinado, upload ou publicação foi executado.
3. Textos legais, matriz de competências, vínculos, regras de emissão/renovação, arte, quantitativos e procedimentos precisam da homologação municipal. Os testes usam regras e contas sintéticas e não aprovam a demonstração da cliente.
4. A API mantém o bloqueio para `NODE_ENV=production`. O Compose continua sendo ambiente local. Monitoramento, TLS, recuperação no ambiente de destino, retenção e metas de recuperação exigem definição e ensaio de operação.
5. O teste de recuperação é sintético e conjunto, não um backup dos dados reais. O pacote de código não transfere banco, objetos ou chaves. O código foi posteriormente versionado e enviado ao repositório `cristhyna-lucena/sistema-ceara`, branch `main`, tornado público por instrução da cliente; isso não representa backup do banco, anexos ou chaves. Não há confirmação de backup externo desses dados reais.

O portal local, a API, o gateway restrito de família e o Metro são retomados ao final, preservando o banco, as contas, as chaves e as permissões da demonstração.
