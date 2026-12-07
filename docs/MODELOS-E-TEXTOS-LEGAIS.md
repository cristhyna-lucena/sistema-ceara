# Modelos das carteiras e textos legais

## Modelos

O portal em `/admin/configuracoes/modelos` permite listar e consultar modelos, preparar uma nova versão e publicar uma versão ainda não publicada. Uma versão existente pode ser usada como base; não é alterada no lugar. As ações exigem sessão interna, MFA recente e as concessões municipais `card_templates.list`, `card_templates.create` e `card_templates.publish`, conforme a operação.

O formulário permite ajustar órgão emissor, título, cores, tamanho em pixels, largura de impressão, posições e dimensões de foto/QR e os campos admitidos pelo renderizador. A API recusa dimensões inválidas, dados não admitidos, campos duplicados e sobreposições. O nome completo é obrigatório no modelo. A consulta pública admite somente o número entre os campos configuráveis; nenhum CPF ou dado clínico é habilitado por esse controle.

A prévia SVG mostra o posicionamento com dados fictícios. Não é o arquivo emitido: não inclui arte de fundo, QR funcional nem simulação completa de fontes/quebras de texto. A arte opcional é enviada como arquivo privado PNG/JPEG pelo fluxo existente e exige tipo de documento compatível e concessões de arquivo. O modelo somente pode ser criado com arte conferida e acessível. O formulário permite consultar o estado da verificação e remover a arte da preparação; essa remoção não exclui o arquivo do armazenamento.

O cadastro cria versão sem publicação. A publicação exige confirmação explícita. Publicar não seleciona o modelo nas regras de emissão, não homologa regras e não modifica carteiras já existentes. A arte e a impressão devem ser conferidas em ensaio de emissão antes do uso oficial.

## Textos legais

O portal em `/admin/configuracoes/textos` permite consultar o histórico de termos de adesão e políticas de privacidade (`legal.view` municipal) e publicar nova versão (`legal.publish` municipal). A edição fica na memória do navegador até a publicação; não existe salvamento automático de rascunho.

O operador prepara texto simples, revisa a prévia e confirma autorização antes de publicar. O texto entra em vigor imediatamente e é exibido sem executar HTML ou scripts. A referência à versão usada como base impede sobrescrita silenciosa: duas publicações concorrentes com a mesma base produzem um sucesso e um conflito. Conteúdo igual à versão mais recente é recusado. Uma base desatualizada pode ser revista explicitamente, mantendo o texto em preparação. O histórico e os aceites anteriores permanecem vinculados às versões originais.

A API preserva compatibilidade com clientes anteriores que omitem `baseVersion`; a nova interface sempre a envia. Os textos oficiais devem ser fornecidos e aprovados pela equipe competente. Nenhum texto da demonstração foi substituído por esta implementação.

## Repetição dos testes

```powershell
npm run test:publication
$env:PUBLICATION_BROWSER='1'
npm run test:publication
Remove-Item Env:PUBLICATION_BROWSER
```

O comando cria e elimina banco PostgreSQL local aleatório. O ensaio de navegador usa Edge instalado, perfil separado e porta 3360 livre. Os testes usam textos/modelos exclusivamente sintéticos; não representam aprovação jurídica, homologação de arte ou publicação em serviço externo. O teste de modelo não substitui o teste real de renderização e impressão.
