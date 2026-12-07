# Acompanhamento administrativo das carteiras

O portal `/admin/carteiras` usa sessão interna, MFA recente e permissões por ação. A listagem exige `cards.list`; mostra número, versão, situação, processamento e validade, sem nomes, CPF, laudos, tokens de verificação ou conteúdo interno das tarefas. Os filtros são situação da carteira e número exato, com paginação estável.

O detalhe exige `cards.view` e finalidade de pelo menos dez caracteres úteis. Essa consulta é auditada e mostra protocolo, datas, situação do processamento e quantidade de tentativas do ciclo atual. Não retorna o snapshot cifrado, os dados pessoais do beneficiário, as justificativas privadas, o payload da tarefa ou o erro interno. A rota é `GET /admin/cards/:id/operations`; ela não ocupa a rota de configuração de renovação e segunda via.

As ações obedecem ao alcance específico de cada concessão. Um operador pode consultar uma carteira com escopo municipal e ter somente ações sobre solicitações atribuídas a ele. A tela recebe as ações permitidas da API; os comandos e downloads verificam novamente as próprias concessões. O acesso por conta cidadã ou token móvel não libera a área administrativa.

## Repetição de emissão

É necessário `cards.retry` sobre a carteira, situação `PREPARING` e tarefa `ISSUE_CARD` com tentativas encerradas (`FAILED`). São exigidas justificativa útil e confirmação na interface. A operação não duplica tarefas em andamento: a tarefa existente é reagendada, as tentativas do ciclo voltam a zero e a auditoria guarda a justificativa cifrada.

O reagendamento respeita os bloqueios do worker: arte, fotografia, vínculo, política homologada e demais condições continuam sendo verificadas durante a emissão. Agendar não atesta emissão concluída. Se o processamento automático estiver desabilitado no ambiente, a tela informa isso e o comando não o habilita. Na demonstração salva, a origem oficial de verificação e as regras municipais continuam sem habilitação automática.

## Revogação

É necessário `cards.revoke` sobre a carteira, justificativa útil, confirmação na interface e situação `PREPARING`, `GENERATING` ou `ACTIVE`. A interface envia a situação que o operador conferiu; uma mudança de situação causa conflito e exige nova consulta. Clientes anteriores que omitem esse parâmetro continuam sujeitos às verificações atuais da API.

A revogação marca a carteira como `REVOKED`, gera um aviso genérico ao solicitante e registra justificativa cifrada. Uma tarefa de emissão pendente/em andamento é encerrada como `FAILED` com motivo técnico `CARD_REVOKED`, invalidando a lease do worker. O worker não pode confirmar artefatos depois dessa invalidação. As travas seguem a ordem tarefa → carteira, compartilhada com o worker e a recuperação de falhas.

A revogação altera a verificação pública e bloqueia novos downloads pelos endpoints de carteira. Arquivos já baixados não são apagados de dispositivos externos. Não existe desfazer da revogação nesta tela, e uma carteira revogada não pode ser reagendada pelo comando de retry.

## Downloads

PDF e imagem seguem os endpoints existentes e as concessões próprias `cards.download_pdf` e `cards.download_image`, dentro do alcance autorizado. São exigidos carteira ativa, arquivo conferido e finalidade administrativa útil. O download é auditado; nenhum endereço público do armazenamento é fornecido ao navegador.

## Repetição da validação

```powershell
npm run test:card-operations
$env:CARD_OPERATIONS_BROWSER='1'
npm run test:card-operations
Remove-Item Env:CARD_OPERATIONS_BROWSER
```

O teste cria e elimina um banco PostgreSQL local aleatório, com usuários, carteiras e estados da fila exclusivamente sintéticos. Exercita finalidade, MFA, minimização, escopos separados, tentativas simultâneas, revogação única, aviso, QR revogado, download bloqueado e invalidação de processamento. O teste opcional no Edge percorre as confirmações e os comandos reais da interface. O ensaio não emite uma carteira oficial, não testa impressão e não substitui o teste de renderização/armazenamento/antivírus em `npm run test:cards`.
