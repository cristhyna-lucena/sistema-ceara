# Abertura de links no aplicativo instalado

A preparação local de Universal Links (iOS) e App Links (Android) está implementada e desligada por padrão. O esquema `ciptea-ibiapina` e a colagem manual de links no Expo Go permanecem disponíveis como antes. Expo Go não valida a associação de domínio de um aplicativo próprio.

Quando o gestor definir o domínio e os identificadores, configurar no ambiente do build:

| Variável | Conteúdo |
|---|---|
| `NATIVE_LINKS_ENABLED` | `true` para preparar a associação |
| `EXPO_PUBLIC_WEB_URL` | Origem HTTPS oficial do portal, sem caminho, credenciais, query ou fragmento |
| `IOS_TEAM_ID` | Team ID Apple de dez caracteres |
| `IOS_BUNDLE_IDENTIFIER` | Identificador iOS oficial |
| `ANDROID_PACKAGE` | Identificador Android oficial |
| `ANDROID_APP_SHA256` | SHA-256 do certificado de assinatura do app, em pares hexadecimais separados por dois-pontos; certificados adicionais separados por vírgula |

Team ID, identificadores e impressões do certificado são informações públicas de associação. Não fornecer senha Apple, arquivo `.p8`, keystore ou senha de assinatura por chat. A impressão Android precisa corresponder ao certificado que assina o aplicativo entregue ao usuário; no Google Play, conferir o certificado de assinatura da loja e a política de rotação.

`npm run prepare:native-links` gera arquivos revisáveis em `output/mobile/native-links/.well-known` e um registro com o domínio. Não publica no servidor, não compra domínio, não vincula EAS e não assina aplicativos. O modo `--synthetic` mantém ensaios separados em `native-links-synthetic`, que não devem ser publicados.

O build Expo recebe `ios.associatedDomains` e filtros Android com verificação automática, limitados aos três caminhos exatos:

- `/aceitar-convite-familia`
- `/redefinir-senha`
- `/confirmar-email`

O parser do app continua exigindo origem esperada e token válido no fragmento. Não aceita token em query, URL de outra origem ou convite administrativo. Tokens ficam em memória e não são incluídos nos arquivos de associação.

## Etapa no domínio e no aparelho

Depois de revisar os valores oficiais, servir `apple-app-site-association` e `assetlinks.json` na pasta HTTPS `/.well-known/` do portal, como JSON, com os nomes e conteúdo intactos. Conferir hospedagem, acesso sem autenticação, certificados, respostas e requisitos atuais das plataformas. Instalar um build próprio assinado com as associações e testar abertura de convite, redefinição e confirmação por e-mail. Conferir também link inválido/expirado/usado, conta conectada e retorno ao portal.

Essa etapa requer o domínio e as contas oficiais. Os ensaios locais validaram a configuração Expo e os arquivos com valores sintéticos; não comprovam verificação pelos servidores Apple/Google nem abertura num aparelho físico.

Referência de configuração: [Expo SDK 58](https://docs.expo.dev/versions/v58.0.0/config/app/).
