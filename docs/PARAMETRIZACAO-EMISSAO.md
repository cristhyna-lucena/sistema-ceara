# Documentos e regras de emissão

As telas `/admin/configuracoes/documentos` e `/admin/configuracoes/emissao` exigem sessão interna, autenticação em dois fatores recente e concessões municipais. Não criam regras ou permissões automaticamente.

O catálogo permite cadastrar e editar código, nome, obrigatoriedade, formatos PDF/JPEG/PNG e tamanho máximo de 20 MiB. A desativação mantém o registro e os arquivos históricos; o catálogo usado pelo cidadão lista somente tipos ativos. A foto utilizada por uma regra homologada não pode ser desativada nem deixar de aceitar imagens antes da alteração ou suspensão dessa regra.

A regra de emissão registra referência formal, validade em dias, tipo de foto, modelo publicado, exigência de CPF, separação entre análise e aprovação e campos obrigatórios. Salvar sem homologação bloqueia a emissão. Nessa opção, a interface preserva os parâmetros anteriormente salvos e altera apenas a referência e a homologação. A equipe municipal deve confirmar os parâmetros antes de homologar. Publicação de modelos e textos legais terá telas próprias.

Consulta exige `document_types.list` ou `settings.view`. Alterações exigem as concessões específicas `document_types.create`, `document_types.edit`, `document_types.deactivate` ou `settings.edit`; a seleção de modelos exige `card_templates.list`. Falta de concessão não provoca ampliação automática do perfil.

As novas telas enviam uma revisão opaca do registro. A API recusa alterações desatualizadas com 409; o operador deve recarregar e conferir os valores antes de repetir. Clientes anteriores sem revisão continuam compatíveis no cadastro/edição e na regra; a desativação exige revisão. Não houve migração do banco.

## Validação local

`npm run test:issuance-settings` cria banco PostgreSQL local aleatório, aplica migrações e catálogo somente nele e exclui esse banco ao final. Exercita MFA, concessões, validação, revisão desatualizada, homologação e preservação de registros inativos. A fixture utiliza modelo sintético e não atesta uma arte de carteira imprimível.

Para incluir o navegador Edge instalado e a porta 3360 livre:

```powershell
$env:SETTINGS_BROWSER='1'
npm run test:issuance-settings
Remove-Item Env:SETTINGS_BROWSER
```

O ensaio cadastra um documento pelo portal e salva uma regra sem homologação. Capturas ficam em `output/web`; os dados e os perfis são descartáveis. Não usa as contas nem aprova as regras da demonstração da cliente.
