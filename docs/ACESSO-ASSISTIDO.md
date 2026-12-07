# Acesso assistido de suporte

Implementação de 03/12/2026. Não ativada no banco principal e sem publicação.

## Fluxo

- Painel `/superadmin/assistido`, exclusivo de SuperAdmin protegido, contexto interno e concessão municipal `impersonation.start`.
- O operador confirma a própria senha e TOTP pelo step-up existente e informa e-mail, finalidade e chamado opcional. Não conhece ou altera a senha do cidadão.
- A política `impersonation.policy` precisa estar homologada, com referência formal, retenção em dias e listas explícitas de IDs dos operadores e cidadãos abrangidos. Configuração em `/admin/configuracoes/acesso-assistido`, com `settings.view/edit`, MFA e step-up. Alterar a política encerra os acessos existentes.
- Somente cidadãos ativos, com e-mail confirmado, sem bloqueio e sem perfil protegido podem ser alvo. Contas internas não são abrangidas por esta versão.
- Cookie separado `ciptea_assisted`, HttpOnly, SameSite Strict e Secure em produção. Credencial assinada com HMAC separado por finalidade, audiência exclusiva web e validade de até 15 minutos, sem renovação. O banco mantém apenas hash do identificador aleatório. A chave já existente `LOOKUP_HMAC_KEY` é usada com separação de domínio; nenhuma dependência foi adicionada.
- Vínculo obrigatório à sessão original. Consulta revalida conta, perfil, concessão, política, titular e registro ativo no servidor. Sessões concorrentes do mesmo operador são serializadas pelo lock da conta e pelo índice único existente.
- A tela oferece uma visão reduzida de suporte: nome/e-mail mascarados e até 50 solicitações próprias recentes, com protocolo e situação, apenas se o cidadão tiver `applications.list` OWN. Não reproduz todas as telas do cidadão. CPF, endereço, laudos, anexos, snapshots e conteúdo de notificações não são expostos.
- Com o cookie assistido presente, as rotas comuns são bloqueadas globalmente, incluindo escrita, downloads e exportações. Permanecem somente consulta assistida, identidade da sessão original e encerramento/logout. Não há união das permissões do operador com as do alvo.
- Banner permanente na tela de suporte, consulta periódica e recuperação do identificador após recarregar a mesma aba. Navegação interna com identificador assistido é redirecionada ao suporte. O servidor é responsável pelas restrições.
- Encerramento explícito revoga o registro e remove o cookie. A rota de limpeza permite sair mesmo após a revogação da sessão original, exigindo origem correta e CSRF vinculado à sessão de origem quando a credencial assinada está presente. Logout também encerra os registros filhos. Expiração invalida imediatamente o uso; registros expirados ainda abertos são finalizados antes de uma nova abertura.
- Início gera notificação interna ao titular na mesma transação. Motivo e chamado ficam cifrados. Início, consulta, recusa e término identificam operador e titular separadamente; término explícito registra duração. Histórico paginado não expõe motivo, chamado ou credenciais.

## Preparação do ambiente

O seed acrescenta somente `impersonation.start/end/history` ao perfil técnico protegido. Sua execução no ambiente principal continua sujeita ao procedimento de atualização e invalida sessões afetadas. Nenhuma política ou autorização de suporte é criada pelo seed. Não há migration nova para este módulo.

A retenção informada registra a decisão municipal; não agenda exclusão automática nem remove auditoria imutável. Guarda, descarte e homologação final continuam no plano operacional municipal. A notificação implementada é interna; o canal precisa ser aceito na política municipal antes da ativação.

## Verificação

`npm test` cobre assinatura, adulteração, audiência, expiração, política e bloqueio global de rotas. `npm run test:assisted` usa banco local com nome aleatório descartável, sem alterar o banco principal: MFA real, política, concorrência, mascaramento, isolamento, CSRF, auditoria, notificação, bloqueio do alvo, expiração e logout. `npm run test:browser` inclui abertura com senha/TOTP, consulta, recarga, encerramento e layouts desktop/mobile com contas sintéticas. A CI inclui o novo teste, sem confirmação de execução remota.
