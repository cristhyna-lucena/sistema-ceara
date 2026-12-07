# Recuperação do autenticador

Implementada em 01/12/2026, com testes sintéticos. Não foi ativada no banco principal. A política precisa ser homologada pelo Município antes do uso real. A publicação continua pendente.

## Configuração

Um operador interno com MFA, confirmação recente e `settings.view`/`settings.edit` no escopo municipal pode acessar `/admin/configuracoes/recuperacao`. Deve informar referência do procedimento homologado, quantidade de códigos e validade em dias. O sistema não preenche nem aprova uma política por conta própria. Desabilitar a política bloqueia a geração e a utilização de códigos.

A migration `202612010001_mfa_recovery` acrescenta o tipo `MFA_RECOVERY` aos tokens. Aplicá-la no ambiente de destino pelo procedimento de atualização e backup da equipe responsável. Os testes aplicam migrations somente em bancos de teste; o banco principal local não foi migrado nesta etapa.

## Uso pelo titular

Após confirmar senha e TOTP, o usuário acessa Segurança da conta e gera seus códigos. A geração exige autenticador já confirmado, sessão válida e confirmação recente. Mostra os códigos uma única vez; guarda somente HMAC no banco. Gerar outro conjunto cancela o anterior. Não há consulta posterior dos segredos. O aviso por e-mail não inclui os códigos.

Em `/recuperar-autenticador`, o titular informa e-mail, senha atual e um código guardado. O código precisa pertencer à conta, estar válido e não ter sido consumido/cancelado. A conta deve estar ativa e fora de bloqueio. Há limites de tentativa por IP e identificador da conta. E-mail desconhecido, senha incorreta e código inválido recebem a mesma mensagem de recusa.

A recuperação aceita apenas uma solicitação concorrente, cancela o autenticador antigo, encerra sessões normais/assistidas e invalida todos os códigos e tokens antigos da conta. Notifica o titular e registra auditoria sem senha/código. Não cria sessão autenticada e não concede poderes administrativos: o usuário precisa entrar novamente e configurar outro autenticador.

Sem senha e código válido, não existe bypass administrativo ou recuperação somente por e-mail. O atendimento precisa seguir procedimento municipal formal; não foi inventado um fluxo manual de identificação de pessoas.

## Verificação

`npm run test:mfa-recovery` cria banco local descartável e testa TOTP real, política ausente/desativada, geração/rotação, sigilo em banco/e-mails/auditoria, senha incorreta, titularidade, expiração, uso único concorrente, limites, revogação e reentrada sem MFA confirmado. Também testa o ciclo de perfis de acesso: editar, copiar sem membros, desativar, delegação e perfis protegidos. O teste de navegador cobre geração, ocultação dos códigos e recuperação pela interface.

Os controladores de configuração/verificação do autenticador revalidam sessão e conta sob o bloqueio transacional. Uma operação iniciada antes da revogação não pode cadastrar outro fator usando a sessão antiga.
