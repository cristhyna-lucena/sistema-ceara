# Roteiro de aceite de homologação

Referência: 7 de dezembro de 2026. Preenchimento pelo responsável pela homologação. Nenhum item abaixo está automaticamente aceito por ter passado em teste local.

Usar ambiente isolado, dados fictícios e contas distintas de família, conferente, analista e administração, com concessões aprovadas para o ensaio. Não ampliar contas existentes para facilitar o teste. Preparar armazenamento privado e antivírus; emissão requer regras/modelo aprovados para esse ambiente e origem de verificação de homologação. Amostras não têm validade municipal.

Identificação da rodada: versão/hash do pacote: __________; ambiente: __________; data: __________; executor: __________; aprovador: __________.

Registrar por linha: **OK, falhou, bloqueado ou não aplicável**, evidência e responsável. “Não aplicável” precisa de justificativa e decisão de escopo. Um bloqueio externo não deve ser registrado como aprovado.

| Nº | Ação | Resultado esperado | Resultado / evidência / responsável |
|---|---|---|---|
| 1 | Conferir checksum e instalar em estação isolada | Pacote íntegro, migrations aplicadas, serviços saudáveis e segredos próprios do ambiente | Pendente |
| 2 | Convidar família, abrir link completo, definir senha e aceitar textos | Conta ativada; link inválido/expirado recusado; versões de aceite preservadas | Pendente |
| 3 | Entrar, sair, recuperar senha e confirmar e-mail | Acesso correto; mensagens no provedor de homologação; sessão encerrada após saída | Pendente |
| 4 | Cadastrar beneficiário e anexar comprovante | Validação de campos; arquivo privado; estado de conferência visível | Pendente |
| 5 | Conferente entrar com MFA e revisar vínculo com finalidade | Somente operador autorizado consulta a prova e registra decisão auditável | Pendente |
| 6 | Família criar rascunho, foto/documentos e enviar | Rascunho preservado; pendências impedem envio; protocolo único após envio válido | Pendente |
| 7 | Analista solicitar complemento; família corrigir e reenviar | Histórico e versões preservados, mesmo protocolo, pedido volta à análise | Pendente |
| 8 | Analista aprovar; acompanhar emissão | Aprovação registrada; carteira só disponível após geração bem-sucedida | Pendente |
| 9 | Família abrir/baixar PDF e PNG; consultar QR sem login | Arte legível, dados corretos, acesso privado; consulta pública sem exposição indevida | Pendente |
| 10 | Exercitar renovação, segunda via e revogação autorizadas | Regras explícitas respeitadas; histórico e estado de autenticidade coerentes | Pendente |
| 11 | Usar segunda família e operador sem concessão | Dados de outra família e ações administrativas indevidas recusados pela API | Pendente |
| 12 | Revisar usuários/perfis, documentos, regras, modelos e textos | Revisão explícita, versões e auditoria; proteção contra autoalteração/edição desatualizada | Pendente |
| 13 | Consultar relatórios e exportar XLSX com finalidade | Filtros/totais coerentes; escopos e autorização adicional de nomes respeitados | Pendente |
| 14 | Ensaiar suporte assistido e recuperação MFA conforme política | Escopo/tempo limitados, auditoria e procedimentos sem bypass | Pendente |
| 15 | Executar suítes técnicas e restauração em ambiente descartável | Resultados registrados; banco, objetos e chave original recuperados em conjunto | Pendente |
| 16 | Testar teclado, zoom, leitor de tela e tamanhos de tela | Navegação, rótulos, mensagens e foco utilizáveis; problemas registrados | Pendente |

## Aparelhos e versão assinada

| Ação em aparelho físico | Resultado esperado | Resultado / evidência / responsável |
|---|---|---|
| iPhone e Android: login, reabertura, expiração e logout | Sessão e dados protegidos; telas e mensagens utilizáveis | Pendente |
| Câmera/galeria, permissão negada, upload e rede interrompida | Recuperação clara, sem envio duplicado ou perda silenciosa | Pendente |
| PDF/PNG e compartilhamento | Arquivo correto, sem URL pública permanente de documento privado | Pendente |
| VoiceOver/TalkBack e tamanho de texto | Fluxo principal acessível no aparelho | Pendente |
| Build próprio, push aceito/negado e conta desconectada | Entrega real e preferências/sessão respeitadas, sem conteúdo sensível indevido | Pendente — exige credenciais/build |
| Convite, confirmação e recuperação por domínio oficial | Associação Apple/Android validada; destino e token corretos | Pendente — exige domínio/build |
| Instalação do AAB pela distribuição de teste e build iOS assinado | Instalação, atualização e fluxo principal aprovados | Pendente — exige contas/assinaturas |

O relatório de testes existente está em [RELATORIO-TESTES-ENTREGA.md](RELATORIO-TESTES-ENTREGA.md). O ensaio automatizado da jornada está em [ACEITE-PORTAL-COMPLETO.md](ACEITE-PORTAL-COMPLETO.md). Para repetição técnica, seguir os pré-requisitos de [TRANSFERENCIA.md](TRANSFERENCIA.md); reservar as portas e não encerrar outros projetos.

## Registro final

Pendências e severidade: __________. Responsável e prazo de cada correção: __________. Repetições necessárias: __________. Decisão do gestor (aceito para homologação / correções necessárias / autorizado para próxima etapa): __________. Nome, data e referência do registro formal: __________.

O aceite desta rodada não libera produção automaticamente. A implantação oficial exige as condições do [guia de entrega](GUIA-DE-ENTREGA.md).
