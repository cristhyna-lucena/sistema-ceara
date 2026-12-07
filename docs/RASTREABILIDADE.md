# Confronto das fontes — CIPTEA Ibiapina

Foram lidos o edital (20 páginas), o Termo de Referência (6 páginas, incluindo mapa de risco) e o ETP (7 páginas), além da especificação V3. Os PDFs estão preservados em `fontes/`, com identificação e SHA-256 em `fontes/manifest.json`. A numeração abaixo corresponde às páginas físicas dos PDFs.

Esta é uma análise de requisitos para desenvolvimento. Não atesta regularidade jurídica do procedimento, adjudicação, assinatura contratual ou autorização municipal para emitir documentos.

## Requisitos e evidências previstas

| Requisito | Fonte | Tratamento no projeto / evidência de aceite |
|---|---|---|
| Portal e Android/iOS | ETP 5, p. 2; 7, p. 3; 8.1, p. 4 | Aplicações reais e links oficiais de publicação municipal |
| Cadastro, foto, documentos e análise | ETP 7 e 8.1, pp. 3–4 | Teste completo com versões, decisão e complemento |
| PDF, imagem, compartilhamento e QR público | ETP 8.1, p. 4 | Arte homologada e testes de emissão, download e autenticidade |
| Gestão de usuários pelo Secretário | ETP 8.1, p. 4 | Matriz aprovada e testes de delegação sem elevação indevida |
| Limite de cinco tentativas consecutivas | ETP 8.1, p. 4 | Base implementada e testada inclusive com tentativas concorrentes; duração de bloqueio ainda proposta |
| Auditoria completa | ETP 8.1, p. 4; edital, minuta 9.10, p. 17 | Base técnica implementada; auditoria de consultas, finalidade e fluxos de negócio ainda pendente |
| Termos, privacidade e Excel | ETP 8.1, p. 4 | Publicação versionada, aceites rastreáveis e XLSX com filtros e proteção contra fórmulas |
| Criptografia, acesso, backup e uso limitado | ETP 5, p. 2; edital, minuta 9, p. 17 | Base de criptografia implementada; integrações, políticas e operação ainda pendentes |
| Dados pertencem ao Município | ETP 5, p. 2 | Sem reutilização dos dados para outra finalidade |
| Entrega aberta e estruturada e apoio à transição | ETP 5, p. 2; edital, minuta 9.10.1, p. 17 | Pacote de dados e anexos, dicionário, manifesto de integridade e ensaio de exportação/importação; não se limita a XLSX |
| Acessibilidade e interface adequada | ETP 5, p. 2 | Verificação de teclado, leitores, contraste, foco e mensagens em web/mobile |
| Nuvem, alta disponibilidade, monitoramento e suporte | ETP 8.1, p. 4 | Plano operacional, failover e restauração verificados; SLA formal pendente |
| 50 crachás estimados sob demanda | ETP 8.1, p. 4; TR 3.1, p. 1 | PVC ou similar, foto/nome/QR, cordão, arte e comprovação de entregas efetivas |
| Treinamento presencial e manuais impressos | ETP 8.1, p. 4 | Treinamento no Município, gestor/aprovador/usuário final, listas e recibos |
| Normativo da plataforma | ETP 8.1, p. 4; 13–14, p. 6 | Preparação técnica subordinada à norma emitida/aprovada pela Administração |
| Implantação completa em 30 dias corridos | TR 5, p. 2 | Contagem desde recebimento da ordem de serviço; parametrização, migração e capacitação inicial incluídas |
| Vigência de 12 meses desde assinatura | TR 4, p. 2 | Distinguir vigência contratual, implantação e início de operação no cronograma |
| Sigilo, finalidade e suboperação | Edital, minuta 8.1.19 e 9, p. 17 | Políticas, registro de fornecedores, treinamento e retenção aprovada |
| Ocorrência anormal comunicada ao fiscal em 24 horas | Edital, minuta 8.1.9, p. 16 | Procedimento operacional de comunicação; não confundir com SLA de suporte ou prazo regulatório de incidente |
| Avaliação de infraestrutura e migração | TR mapa de risco, p. 6 | Inventário, ensaio, backup e reconciliação antes do corte |

RBAC granular por ação, perfis personalizados, SuperAdmin, MFA e acesso assistido são requisitos adicionais da V3. Não são apresentados como obrigações textualmente detalhadas nos documentos de contratação.

## Lacunas e divergências que precisam de confirmação

1. **Norma municipal:** o ETP 13–14 (p. 6) atribui à Administração confirmar/editar a regulamentação e definir requisitos, documentos e responsáveis. Os três arquivos não contêm essa norma nem definem validade, layout ou lista documental final.
2. **SLA e aceite:** o ETP 5 e 14 exige definições no TR; o TR recebido não fornece percentuais de disponibilidade, tempos por prioridade, RPO/RTO ou critérios técnicos detalhados de aceite. Não presumir valores.
3. **Subcontratação e suboperação:** a minuta 4.1 (edital p. 14) veda subcontratação do objeto, enquanto 9.4 e 9.7 (p. 17) tratam de suboperação e terceiros. É necessário esclarecimento formal sobre provedores, especialmente nuvem, e-mail e push; isso não é uma autorização implícita.
4. **Seção de obrigações do TR:** o item 6 (p. 2), conferido visualmente, anuncia obrigações mas não apresenta lista técnica antes do item 7. O detalhamento funcional permanece sobretudo no ETP e precisa integrar o aceite.
5. **Datas e versões:** o TR é datado de 30/07/2026 (p. 5); o ETP é de 29/09/2026 e menciona pesquisa finalizada em 03/09/2026. Confirmar que o conjunto recebido corresponde às versões finais e se houve retificações. Não concluir invalidade apenas por essa diferença.
6. **Modo de disputa:** a capa do edital registra aberto; o item 5.14 e o TR 7 registram aberto e fechado. É uma divergência procedimental, sem efeito sobre a arquitetura do produto; cabe confirmação no processo de contratação.
7. **Documentos contratuais finais:** o edital contém minuta com campos em branco, não contrato assinado. Data de início, ordem de serviço e eventuais exigências finais ainda não foram verificadas.

## Efeito sobre o desenvolvimento

A fundação pode continuar. Regras de emissão, dados públicos do QR, renovação, elegibilidade e acesso assistido em produção permanecem condicionados à validação municipal. Acrescentar portabilidade integral de dados e transição ao plano de entrega. A escolha de fornecedores de produção aguarda esclarecimento contratual. Nenhuma funcionalidade de licitação, faturamento ou cobrança é adicionada ao sistema por causa das cláusulas comerciais.
