# Relatórios e exportação operacional

Implementação de 03/12/2026. Tela `/admin/relatorios`, contexto interno, MFA e reautenticação recente. Não concede permissões novas automaticamente aos perfis municipais ou ao SuperAdmin.

## Relatórios disponíveis

| Relatório | Dados mínimos | Data usada no período |
| --- | --- | --- |
| Solicitações | ID, protocolo, situação, cadastro, envio, operador responsável | Cadastro da solicitação |
| Carteiras | ID, número, situação, versão, emissão, validade | Emissão efetiva; preparações sem emissão ficam fora de um período informado |
| Crachás | ID, número da carteira, situação, solicitação, entrega | Solicitação do crachá |
| Auditoria | ID, data, operador real, usuário efetivo, ação, resultado, entidade, registro, correlação | Ocorrência do evento |

As situações das carteiras representam seu estado persistido. A validade é apresentada separadamente; `ACTIVE` não significa que a data de validade ainda não venceu. O relatório não substitui a consulta pública de autenticidade.

Filtros: datas inicial/final inclusivas no fuso America/Fortaleza, situação, operador por UUID e, na auditoria, ação exata. Nos relatórios de negócio, operador significa responsável atribuído à análise da solicitação vinculada, inclusive em carteiras/crachás. Na auditoria é o ator real do evento.

Datas impossíveis, intervalo invertido, situações incompatíveis e campos não reconhecidos são rejeitados. Sem período, todos os registros autorizados são considerados. A tela pagina em 20 registros; API aceita até 100. Totais por situação abrangem o filtro inteiro, antes da paginação. Contagem, agrupamento, dados e auditoria usam a mesma transação com snapshot repetível. Conta e sessão do solicitante permanecem travadas em modo compartilhado durante a operação.

## Permissões

Toda consulta exige `reports.view` e a permissão `*.list` do recurso correspondente. Exportar exige também `reports.export_xlsx`. Auditoria e crachás exigem respectivamente `audit.export` e `badges.export` na exportação; a gestão de crachás mantém a exigência municipal já existente.

Os alcances são intersectados para cada permissão exigida e aplicados no banco antes de contar/paginar. Uma exportação municipal não amplia uma consulta atribuída. Em solicitações/carteiras, OWN/ASSIGNED seguem os vínculos e atribuições já usados pelo sistema. Na auditoria, OWN restringe ao ator real e ASSIGNED isolado não libera eventos: não há uma atribuição de evento modelada. MUNICIPAL permite o conjunto municipal. A concessão municipal junto com uma atribuída mantém o alcance municipal dentro daquela mesma permissão; a interseção com as outras permissões permanece obrigatória.

Nome do beneficiário é opcional e exige, além das permissões acima, `reports.export_sensitive` e `beneficiaries.view_sensitive`, com seus alcances próprios. A condição também é aplicada à consulta em tela. Usa o cadastro atual autorizado, não o snapshot histórico da carteira. CPF, nascimento, endereço, contato, foto, laudos, anexos, tokens QR e conteúdo privado da auditoria não fazem parte destes relatórios. Auditoria não aceita a opção de nome adicional.

A interface usa `/me/permissions` para menus/botões; a API revalida a autorização. Contas cidadãs e sessões assistidas são bloqueadas. O catálogo já continha as permissões, portanto não há migration ou seed novo necessário para este módulo. A atribuição real continua dependendo da matriz municipal homologada.

## Excel e auditoria

`POST /api/v1/admin/reports/query` consulta os dados. `POST /api/v1/admin/reports/export.xlsx` exporta com os mesmos filtros no corpo e CSRF. `GET /api/v1/admin/reports/export.xlsx` também atende ao contrato da especificação, com filtros na query; a interface prefere POST para não colocar finalidade na URL. Todos exigem finalidade entre 10 e 250 caracteres; não incluir dados pessoais nela.

XLSX tem cabeçalho destacado, autofiltro, linha congelada e aba de informações com filtros, finalidade, horário e total. Textos são células de texto; caracteres iniciais de fórmula são neutralizados e não há fórmulas, links ativos ou macros gerados a partir dos dados. UUIDs e números de carteira preservam seu tipo textual. Datas são textos formatados para leitura no fuso municipal; a filtragem cronológica principal ocorre no sistema.

Exportação inclui todas as páginas, até 10.000 registros. Acima disso, retorna erro solicitando refinar os filtros, sem truncar silenciosamente. Arquivo gerado em memória, com resposta privada `no-store`; não é salvo no armazenamento de produção. Não há promessa de entrega ao dispositivo: a auditoria confirma geração autorizada, antes da resposta HTTP.

Consultas e exportações registram operador, filtros, total e quantidade retornada; finalidade é cifrada na auditoria. Exportações específicas usam `audit.export`/`badges.export`, e as demais `reports.export_xlsx`. Os eventos não carregam nomes, conteúdo de documentos ou planilha. Recusas são registradas pelo filtro global existente.

Este XLSX é operacional. A portabilidade integral exige um pacote separado com dados estruturados, anexos, dicionário, manifesto de integridade, transporte protegido e ensaio de importação; permanece pendente. Homologação municipal, abertura manual no Microsoft Excel da Prefeitura e avaliação de desempenho com volume real continuam necessárias.

## Verificação

- `npm test`: datas municipais, união de alcances e leitura tipada do XLSX com teste de fórmula injetada.
- `npm run test:reports`: banco local aleatório descartável; MFA/CSRF, escopos intersectados, paginação/totais, filtros, quatro recursos, dados mínimos, permissão sensível, Excel, auditoria cifrada, limite de 10.000 e revogação.
- `npm run test:browser`: consulta com filtro do operador, totais, download XLSX conferido por leitor tipado e layouts desktop/mobile, além dos fluxos anteriores.
- ExcelJS 4.4.0 com uuid 11.1.1 fixado por override. ExcelJS também é dependência de desenvolvimento da raiz para os scripts de leitura/verificação. A auditoria final de dependências não apontou vulnerabilidades; avisos de depreciação transitivos permanecem e não equivalem a homologação futura.
