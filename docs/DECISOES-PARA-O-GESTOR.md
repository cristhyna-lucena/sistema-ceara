# Decisões e acessos para a etapa oficial

Referência: 7 de dezembro de 2026. Lista para preenchimento pelo gestor e equipe responsável. Nenhuma aprovação ou contratação é presumida. Detalhes de parametrização estão em [DECISOES.md](DECISOES.md).

| Decisão ou informação | Registro esperado | Situação |
|---|---|---|
| Responsáveis pelo sistema | Gestor, responsável técnico, atendimento e substitutos; canal de incidentes | A definir |
| Escopo e aceite | Módulos incluídos, aprovador, ambiente e roteiro assinado | A definir |
| Competências e acessos | Matriz de perfis, alcances, operadores designados e política MFA/recuperação/suporte | A aprovar |
| Regras municipais | Documentos obrigatórios, critérios, validade, renovação, segunda via e quantitativos de crachás | A aprovar |
| Arte e conteúdo | Modelo/medidas, campos, fotos, QR, marca, textos legais e versões | A aprovar |
| Dados e privacidade | Responsáveis, finalidades, retenção/descarte e procedimento de atendimento às solicitações | A aprovar |
| Hospedagem | Provedor, região, capacidade, custos, titularidade e equipe que operará os serviços | A definir |
| Domínio e HTTPS | Domínios Web/API/verificação, DNS e certificados; acesso técnico delegado | A fornecer |
| E-mail | Remetente institucional, SMTP e configuração do domínio; entrega real ensaiada | A fornecer |
| Banco e arquivos | PostgreSQL, armazenamento privado, antivírus, proteção de chaves e acesso restrito | A definir |
| Continuidade | Frequência/retenção de backups, metas de perda e tempo de recuperação, monitoramento e restauração ensaiada | A aprovar e testar |
| Dados existentes | Decisão entre instalação nova e migração; transporte separado de banco/objetos/chaves se aplicável | A definir |
| Expo | Conta/projeto da organização e equipe autorizada | A confirmar |
| Android | Conta responsável de distribuição, identificador definitivo e gestão da assinatura; entrega final em AAB | A fornecer |
| iOS | Apple Developer, equipe/Team ID, identificador definitivo e distribuição de teste | A fornecer |
| Push e links | Credenciais dos provedores, certificados/assinaturas e associações públicas do domínio | A configurar e testar |
| Publicação | Aprovação da homologação, janela de implantação, retorno em caso de falha e responsável pela liberação | A aprovar |

Para cada linha, registrar responsável, data, referência da decisão e pendências. Os valores não devem ser inventados pela equipe de desenvolvimento. A concessão de permissões e a ativação de regras exigem decisão explícita.

Compartilhar identificadores públicos e decisões no registro de entrega. Senhas, `.env`, chaves de criptografia, certificados privados, keystores e credenciais de serviços devem ficar no mecanismo seguro de segredos do ambiente, com acesso restrito. Não incluí-los no pacote de código ou em mensagens.

Depois das decisões, a equipe técnica prepara o ambiente oficial, configura builds e executa o [roteiro de aceite](ROTEIRO-DE-ACEITE.md). Os testes físicos e de serviços oficiais permanecem pendentes até serem executados e registrados. A publicação e as assinaturas serão realizadas na etapa com o gestor.
