# Marco de cadastro e solicitações

## Implementação

- Cadastro público condicionado aos documentos legais vigentes; e-mail confirmado antes do acesso cidadão.
- Recuperação por token único; troca de senha revoga sessões e acessos assistidos existentes.
- Outbox SMTP transacional: destinatário/corpo cifrados, jobs apenas com IDs, lease, tentativas e erro sanitizado. A entrega é pelo menos uma vez; falha depois de aceite SMTP pode causar repetição. Message-ID estável ajuda a identificar duplicatas.
- Cadastro de beneficiário com versão otimista, dados cifrados, CPF por HMAC e vínculo pendente. Sem busca pública por CPF.
- Atualização da prova do vínculo ainda pendente pela mesma operação de solicitação de vínculo. Provas anteriores continuam armazenadas; decisões e substituições são auditadas.
- Verificação, rejeição e revogação de vínculos por operador interno com MFA/step-up e autorização municipal explícita.
- Rascunhos acessíveis apenas conforme escopo; acesso provisório limitado aos dados recém-cadastrados pelo próprio solicitante, enquanto não há vínculo verificado de terceiros.
- Fila filtrada no banco antes de paginação, assunção por operador, pedido de complementação, resposta, rejeição e aprovação.
- Protocolo gerado por sequência PostgreSQL, ano America/Fortaleza, idempotência e transações com bloqueio do pedido.
- Snapshot imutável de cada envio e preservação dos documentos anteriores. Alterações do cadastro não reescrevem o histórico submetido.
- Aprovação cria uma carteira em preparação e um job, sem declarar emissão ou validade pública antes dos arquivos.
- Notificações internas e e-mail com conteúdo mínimo; push ainda pendente.
- Auditoria de requisições autenticadas, recusas e atos de negócio. Senhas, tokens e conteúdo clínico não integram o registro genérico HTTP.

## Endpoints acrescentados

| Grupo | Operações |
|---|---|
| Conta | `POST /auth/register`, `/auth/verify-email`, `/auth/forgot-password`, `/auth/reset-password` |
| Documentos legais | `GET /legal/current`, `POST /legal/acceptances`, `POST /admin/legal` |
| Beneficiário | `GET/POST /beneficiaries`, `GET/PATCH /beneficiaries/:id`, `POST /beneficiaries/:id/links` |
| Vínculo | `POST /admin/links/:id/verify`, `/reject`, `/revoke` |
| Arquivos | `POST /files`, `GET /files/:id`, `GET /files/:id/download` |
| Tipos documentais | `GET /document-types`, `POST /admin/document-types`, `PATCH /admin/document-types/:id` |
| Rascunho | `GET/POST /applications`, `GET/PATCH /applications/:id`, `POST /applications/:id/documents` |
| Envio/histórico | `POST /applications/:id/submit`, `/complement`, `GET /applications/:id/history` |
| Análise | `GET /admin/applications`, `GET /admin/applications/:id`, `POST /:id/assign`, `/request-complement`, `/approve`, `/reject` |
| Configuração | `GET/PATCH /admin/settings` para a regra de emissão |
| Notificações | `GET /notifications`, `PATCH /notifications/:id/read` |

Todos os caminhos usam prefixo `/api/v1`. Exemplos agrupados representam rotas independentes. O PATCH do rascunho usa `version` e `beneficiaryVersion` para atualizar o snapshot a partir do cadastro autorizado, sem permitir identidade arbitrária no pedido. Operações de análise exigem sessão interna com MFA e reautenticação recente. A finalidade é exigida nas consultas internas de conteúdo sensível.

## Testes e limites

Os testes de integração usam `ciptea_test`, dados sintéticos e SMTP Mailpit real. Cobrem isolamento entre cidadãos, contexto interno/cidadão, escopo atribuído, vínculo pendente/revogado, campos proibidos, anexos de outro usuário, arquivos em quarentena, concorrência/idempotência, complementação, rejeição, mudança de regra e criação única de carteira/job.

Metadados sintéticos `CLEAN` isolam o teste das regras de análise. Não existe endpoint de produção para marcar um arquivo como limpo. Somente o worker de varredura poderá fazê-lo após resposta explícita do antivírus. A varredura do motor real e o armazenamento externo continuam sem homologação, enquanto a decisão de infraestrutura estiver pendente.

Testes unitários do protocolo clamd usam um servidor exclusivo do teste para validar framing, resposta fragmentada, recusa de erros e integridade do conteúdo transmitido. Eles não representam detecção real de malware. Testes binários detectam corrupção e troca do identificador do arquivo na criptografia autenticada.

## Não habilitar em produção

Faltam norma municipal, textos legais aprovados, campos finais, modelo gráfico, designações/perfis internos, fornecedores autorizados, infraestrutura de armazenamento/antivírus, emissão, push e demais entregas previstas. O modo de produção continua bloqueado no código. Não há seed com termos fictícios, validade municipal presumida ou usuários de demonstração no banco principal. O frontend web inicial está implementado e testado com a API; o aplicativo ainda está pendente.
