# Revisão administrativa para entrega — 07/12/2026

Revisão do código e dos fluxos previstos na especificação V3 e na rastreabilidade existente. O catálogo de permissões representa ações previstas; uma permissão cadastrada não comprova que haja endpoint, tela ou teste para a ação. Este documento não constitui aceite municipal nem liberação para produção.

## Situação funcional

| Área | Evidência atual | Pendência de desenvolvimento ou verificação |
|---|---|---|
| Autenticação, MFA e recuperação | API, portal e testes próprios; sessão móvel separada | Homologação das políticas e teste final de recuperação pelos operadores |
| Usuários e convites | Convites, ativação/bloqueio, consulta e edição de nome/atribuição de perfis de contas existentes, controle de concorrência e revogação de sessões; testes HTTP/Edge aprovados | Matriz oficial, operadores designados e aceite municipal |
| Perfis e permissões | API, editor, cópia, desativação, limites de delegação | Matriz e designações oficiais; verificar cada perfil no roteiro de aceite |
| Conferência de vínculos | Fila/detalhe administrativo e envio/atualização pelo cidadão no portal/app; teste completo do portal com arquivo privado e antivírus real | Conferir seletor nativo e experiência em aparelho físico; aprovação continua dependente de operador/procedimento autorizado |
| Documentos exigidos | Portal de cadastro, edição, consulta de inativos e desativação; revisão de concorrência e catálogo ativo para portal/app | Lista oficial e concessões dependem do Município |
| Regras de emissão | Portal de configuração, revisão de concorrência, validação de foto/modelo e bloqueio sem homologação | Referência, parâmetros e homologação formal dependem do Município |
| Modelos de carteira | Portal de preparação, prévia de posicionamento, arte opcional, novas versões e publicação separada; renderização PDF/PNG com testes | Homologar arte oficial e impressão; a prévia de posicionamento não equivale ao arquivo emitido |
| Solicitações e decisões | Jornada completa no Edge aprovada: família, vínculo/comprovante, documentos, protocolo, complemento, aprovação, emissão real, downloads e verificação pública, com perfis distintos | Aceite municipal e experiência física no aparelho; nenhuma regra oficial é homologada pelo ensaio |
| Emissão, falha e revogação | Portal de acompanhamento, finalidade auditada, repetição após falha e revogação com confirmação/justificativa cifrada; interrupção de tarefa após revogação | Aceite integrado com operadores e arte oficial; habilitação do processamento e parâmetros depende do Município |
| Renovação e segunda via | API, portal, app, regras condicionais e testes de troca atômica | Teste visual das telas novas; aprovação de regras e concessões, sem habilitação automática |
| Crachás | API e tela de reserva/produção/retirada/entrega/cancelamento, limite configurável | Arte, quantitativo aprovado e procedimento físico; não declarar produção física realizada |
| Relatórios e auditoria | Relatórios e XLSX; eventos de acesso/decisão; painel técnico | Conferir cobertura das ações administrativas restantes e filtros com os perfis do aceite |
| Termos e privacidade | Portal com histórico, preparação/revisão/confirmação de publicação e bloqueio de base desatualizada; páginas e aceite no portal/app | Textos oficiais e autorização de publicação dependem da equipe municipal |
| Notificações e push | Caixa interna e estrutura de registro/fila/recibos | Entrega real de push depende das credenciais e build; gestão operacional de falhas/reenvio deve ser revisada |
| Acesso assistido | Fluxo de suporte somente leitura, política, aviso e testes | Homologação da política e dos responsáveis |
| Entrega de dados e recuperação | Pacote com manifesto/hash e checagem de segredos; dicionário dos 33 modelos; restauração sintética conjunta de PostgreSQL/objetos cifrados/chave original aprovada | Transporte e recuperação no destino com volumes/chaves reais, política e metas oficiais; o pacote de código não transfere dados |

## Correção realizada nesta revisão

Foi adicionada a fila `GET /admin/links` com filtro de situação e paginação estável. A listagem retorna referências de registro, tipo, situação e data, sem nomes, e-mails ou documentos. O detalhe `GET /admin/links/:id` exige finalidade, reautenticação e concessões municipais de consulta do vínculo, dados sensíveis do beneficiário e usuário. A consulta é auditada. Download do comprovante continua usando a autorização própria de arquivos privados.

O portal oferece consulta, conferência e as ações permitidas ao operador. Verificação continua exigindo comprovante limpo e pertencente ao solicitante; rejeição/revogação mantêm os controles existentes. Justificativa somente com espaços é recusada, registro inexistente retorna 404 e uma decisão gera aviso genérico ao titular. Nenhuma aprovação automática, regra municipal ou concessão foi criada para as contas da demonstração.

## Como repetir a validação

`npm run test:link-review` faz o teste HTTP em banco PostgreSQL local aleatório e descartável, com dados sintéticos. Exige a infraestrutura local iniciada. Não migra nem altera o banco principal. O comprovante dessa fixture é metadado sintético para testar autorização e transição; não substitui os ensaios reais de upload/ClamAV existentes.

Para incluir o ensaio da interface em PowerShell:

```powershell
$env:LINK_REVIEW_BROWSER='1'
npm run test:link-review
Remove-Item Env:LINK_REVIEW_BROWSER
```

Esse ensaio usa Edge instalado, perfil isolado e porta 3360 livre. Inicia e encerra somente o servidor que criou. Percorre fila, finalidade, consulta e decisão; captura telas desktop e viewport móvel em `output/web`. Viewport móvel no navegador não equivale a teste físico no iPhone/Android. O ambiente e as contas de demonstração da cliente não são usados pelo ensaio.

## Ordem de conclusão

1. Validar o envio de comprovante no aparelho físico. O fluxo do portal até a decisão foi testado com dados sintéticos, Garage e ClamAV reais.
2. Validar com o Município os documentos, regras de emissão, modelos e textos legais disponíveis no portal. A conferência da arte final impressa permanece necessária.
3. Executar aceite municipal da manutenção de usuários e da operação de carteiras; seus ensaios automatizados locais estão aprovados.
4. Executar o fluxo de aceite com perfis separados, dados sintéticos, falhas e recuperação.
5. Concluir revisão visual/acessibilidade e consolidar manuais e pacote de entrega.

Hospedagem, domínio/HTTPS, credenciais, assinaturas e publicação ficam para a cliente e seu gestor na etapa final. A implementação local continua sem depender dessas contas. Android final em AAB; nenhum AAB/IPA assinado ou publicação é atestado por esta revisão.

## Evidência desta etapa

Build da API e typecheck Web aprovados. O teste específico de vínculos passou com banco descartável, incluindo a interface no Edge headless: fila, finalidade antes da leitura, seleção da decisão, justificativa, confirmação e registro no banco. Capturas geradas em `output/web/conferencia-vinculos-desktop.png` e `output/web/conferencia-vinculos-mobile.png` e inspecionadas. Isso não representa homologação integral de acessibilidade nem teste em celular físico.

A primeira tentativa encontrou a infraestrutura Docker desligada; o ambiente local foi iniciado sem apagar volumes. A tentativa de navegador encontrou o executável Chromium de teste ausente, sendo ajustada para o Edge instalado. O ensaio seguinte detectou ambiguidade no rótulo do seletor de decisão; foi acrescentado rótulo acessível explícito e o ensaio específico passou após a correção. Os testes não verificaram nem aprovaram vínculos da demonstração da cliente.
