# Ensaio integrado do portal

`npm run test:portal-flow` cria banco PostgreSQL e bucket S3 locais aleatórios e descartáveis e abre o Edge isolado na porta 3360. Nenhuma conta, regra ou dado da demonstração da cliente é alterado.

O ensaio usa uma família, um operador de vínculos e um analista com concessões distintas. As contas já estão verificadas e com aceites sintéticos preparados; o cadastro/convite da conta é coberto pelos testes anteriores. Os operadores passam pelo login e confirmação TOTP reais na interface, sem marcar MFA diretamente no banco.

Fluxo aprovado:

1. Família cadastra beneficiário e envia comprovante pelo portal.
2. O arquivo privado é conferido pelo ClamAV; a verificação do arquivo não aprova o vínculo.
3. Operador consulta com finalidade e registra a verificação do vínculo.
4. Família cria rascunho, envia foto e laudo, aguarda a conferência e submete o pedido.
5. Analista assume o pedido e pede complemento do laudo.
6. Família substitui o documento e responde pela interface; o protocolo é preservado e uma nova versão é registrada.
7. Analista assume novamente e aprova; há uma carteira e uma tarefa de emissão.
8. O worker gera PDF e PNG reais a partir da foto e do modelo sintético, usando armazenamento privado e antivírus.
9. Família baixa os dois arquivos. O teste verifica estrutura PDF, dimensões da imagem e um aviso de emissão.
10. Um contexto público separado consulta a autenticidade e não recebe o nome do beneficiário.

As telas de análise e da carteira emitida passaram pelas regras automáticas de acessibilidade configuradas. Capturas ficam em `output/web/fluxo-portal-*.png`. O modelo contém indicação explícita de amostra sem validade.

Esse ensaio complementa os 14 conjuntos anteriores. Não substitui aprovação municipal das regras/arte, impressão oficial, leitura de QR pela câmera ou teste físico do aplicativo. Não executar simultaneamente outro teste que utilize a porta 3360.
