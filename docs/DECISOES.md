# Decisões e pendências

## Autorização de execução

O proprietário aprovou o planejamento em conversa. A implementação foi iniciada pela fundação. Posteriormente foram recebidos o edital, o ETP e o Termo de Referência, arquivados em `docs/fontes` com hashes e contagem de páginas. Ainda não foram recebidos norma municipal de emissão, artes ou credenciais institucionais. A aprovação do planejamento não foi interpretada como aprovação desses conteúdos ausentes.

## Decisões técnicas iniciais

- Monorepo com API NestJS modular, web Next.js e mobile Expo previstos.
- PostgreSQL único, sem tenant e com timestamps UTC. A apresentação futura utilizará America/Fortaleza.
- Jobs em PostgreSQL; Redis não foi introduzido.
- Sessão web opaca e revogável, sem autorizações confiadas ao cliente.
- Contexto explícito INTERNAL/CITIZEN por conta. A troca entre contextos e a possibilidade de contas adicionais com o mesmo e-mail dependem de decisão antes dos cadastros públicos.
- Modelo inclui vínculo REVOKED, versões submetidas imutáveis e itens estruturados de complementação.
- Carteira em preparação poderá coexistir com a vigente. Índices limitam uma carteira vigente e uma preparação por beneficiário. A publicação futura exigirá substituição atômica.
- Endereço, contato e snapshots pessoais foram previstos como conteúdo cifrado, com busca por HMAC quando aplicável. Isso evita inserir dados pessoais em JSON sem proteção.
- MFA TOTP foi implementado para autenticação privilegiada. Recuperação de fator perdido requer procedimento aprovado; não existe bypass administrativo exposto.
- Concessões técnicas do SuperAdmin estão explícitas no seed. Perfis municipais permanecem sem concessões enquanto a matriz não for aprovada.
- Ações do cidadão previstas no documento são concedidas com OWN. Contas cidadãs não herdam concessões MUNICIPAL/ASSIGNED nem acesso às rotas internas, mesmo diante de associação inconsistente de perfis no banco.
- Rascunhos novos não liberam registros preexistentes. Após verificação, alterações de nome, nascimento ou CPF ficam bloqueadas até definição do procedimento de correção de identidade; não se presume que a prova anterior continua válida para outra identidade.

## Validações municipais pendentes

1. Confirmar versões finais, eventuais retificações, contrato assinado e ordem de serviço. Edital, ETP e TR recebidos e lidos; confronto registrado em `RASTREABILIDADE.md`.
2. Campos, documentos, obrigatoriedade de CPF, prova de identidade e vínculo.
3. Layout, assinatura, validade e dados públicos da carteira.
4. Renovação, segunda via, reemissão, revogação e recursos.
5. Quem pode analisar/aprovar e eventual segregação entre cadastro e decisão.
6. Matriz de permissões por perfil, compatibilidade entre perfis e delegação.
7. Termos e privacidade, bases legais, retenção, incidentes e titulares.
8. Política de acesso assistido, autorização formal, notificação e retenção.
9. Contagem contratual dos crachás: reserva, cancelamento, reposição e entrega.
10. SLA, RPO/RTO, hospedagem, localização e fornecedores autorizados.
11. Origem de dados legados, responsável por migração e aceite.
12. Domínio, identidade visual, e-mail, push, contas das lojas e suporte.

## Limites deste marco

Não emitir documentos reais. Não importar dados pessoais para testes. Não publicar a aplicação como pronta. A camada de dados antecipada não significa que seus fluxos estejam implementados. Acesso assistido, emissão e publicação dependem de implementação e testes próprios.

## Complementos após leitura das fontes

- Incluir entrega integral dos dados em formato aberto e estruturado, com anexos, dicionário, integridade, transporte seguro e apoio à transição; a exportação XLSX operacional não substitui essa entrega (ETP item 5, página 2).
- Registrar finalidade dos tratamentos e acessos aos dados pessoais conforme minuta, cláusula 9.10, página 17 do edital. Os eventos técnicos atuais não representam a futura auditoria completa de dados sensíveis.
- Validar fornecedores de infraestrutura e notificações diante da vedação de subcontratação na cláusula 4.1 e da referência a suboperação na cláusula 9.4 da minuta. Não presumir autorização apenas pelo uso de nuvem previsto no ETP.
- SLA, RPO/RTO e critérios objetivos de aceite não aparecem detalhados no TR recebido. Solicitar definição formal, sem inventar percentuais ou prazos de atendimento.

## Armazenamento — solução gratuita

A decisão mais recente do proprietário é usar MinIO gratuito ou outra solução gratuita. A proposta de licença comercial foi substituída por Garage 2.6.0, compatível com S3 e com licença AGPLv3, integrado em ambiente local. Consulte `ARMAZENAMENTO.md` para inicialização, limitações e requisitos de produção. Nenhuma licença comercial ou serviço externo foi contratado.

A interface de arquivos usa SDK S3, criptografia autenticada e verificação de acesso privado. O Compose padrão contém PostgreSQL e Mailpit; o arquivo separado de armazenamento inicializa Garage. A integração antivírus continua dependendo de homologação com um motor real e assinaturas atualizadas; sem isso, arquivos permanecem em quarentena.
