# Armazenamento gratuito

A decisão atual do responsável é usar MinIO gratuito ou outra solução gratuita. O projeto passa a integrar Garage, compatível com S3 e distribuído sob AGPLv3, sem licença comercial de armazenamento. Essa decisão substitui a proposta anterior de AIStor comercial. Infraestrutura, operação e backup continuam exigindo recursos.

Fontes oficiais: [versões](https://garagehq.deuxfleurs.fr/_releases.html), [configuração](https://garagehq.deuxfleurs.fr/documentation/reference-manual/configuration/), [compatibilidade S3](https://garagehq.deuxfleurs.fr/documentation/reference-manual/s3-compatibility/).

## Ambiente local

Execute `npm run storage:init`. O comando preserva as chaves existentes, gera credenciais locais ausentes no `.env` ignorado pelo Git e cria buckets separados para desenvolvimento e testes. A API S3 é exposta somente em `127.0.0.1:3900`. O Compose fixa Garage 2.6.0 por digest. Não há endpoint de website nem administração HTTP configurados.

Os documentos são criptografados pela aplicação antes do envio. O backend verifica ausência de website público, ACL e negação de leitura anônima antes de habilitar o armazenamento. O Garage não implementa políticas de bucket S3; a integração usa permissões próprias por chave e bucket. O SDK AWS é apenas cliente do protocolo e não ativa serviços Amazon.

O ambiente local usa um único nó para desenvolvimento. Produção exige arquitetura própria, TLS, gestão de chaves, backups restaurados em teste e ao menos três nós separados para a tolerância a falhas descrita na documentação oficial. Não considerar esse Compose uma implantação de alta disponibilidade.

Validação local executada com `npm run build` e `node scripts/storage-smoke.cjs`: gravação e leitura reais, envelope criptografado sem conteúdo em claro, rejeição de contexto incorreto, bloqueio de leitura anônima e remoção do objeto sintético ao final. Garage 2.6 retorna HTTP 204 para website não configurado; o backend trata essa resposta explicitamente.

Arquivos continuam em quarentena até resultado explícito de um antivírus real. O funcionamento do armazenamento não substitui a homologação do ClamAV nem autoriza emissão de documentos reais.
