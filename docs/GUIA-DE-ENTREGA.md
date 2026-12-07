# Guia de entrega ao gestor

Referência: 7 de dezembro de 2026. Estado: **homologação local, não publicado**.

Código-fonte: [repositório público no GitHub](https://github.com/cristhyna-lucena/sistema-ceara), branch `main`, conforme autorização da cliente. O gestor pode consultar e baixar o código pelo link, sem convite. Para obter uma cópia: `git clone https://github.com/cristhyna-lucena/sistema-ceara.git`. A visibilidade pública não concede permissão de edição. Seguir este guia para configurar o ambiente; o GitHub não hospeda a API nem transfere os dados da demonstração.

Este material está preparado para avaliação do gestor e transferência técnica. O aceite municipal, a implantação oficial e as assinaturas dos aplicativos constituem a próxima etapa. A API mantém o bloqueio de produção; não remover esse bloqueio apenas para colocar o sistema no ar.

## Por onde começar

1. Ler este guia e o [relatório de testes](RELATORIO-TESTES-ENTREGA.md).
   O [resultado técnico local](RESULTADO-ACEITE-LOCAL.md) separa verificações concluídas, retorno da cliente no celular e condições externas ainda abertas.
2. Designar o responsável técnico e preencher as [decisões do gestor](DECISOES-PARA-O-GESTOR.md).
3. Receber o arquivo `sistema-ceara-*.tar.gz` e seu arquivo `.sha256`, conferindo a integridade antes de extrair.
4. Preparar uma instalação isolada de homologação seguindo [TRANSFERENCIA.md](TRANSFERENCIA.md), sem dados pessoais reais.
5. Executar e registrar o [roteiro de aceite](ROTEIRO-DE-ACEITE.md). Registrar pendências, responsáveis e evidências antes da aprovação.

## O que está incluído

- Código do portal Web, API e aplicativo de famílias Android/iOS, contratos compartilhados, migrations e dependências fixadas no lockfile.
- Fluxos de conta e recuperação, beneficiários, vínculos, documentos privados com antivírus, solicitações e complemento, análise, emissão PDF/PNG, consulta pública de autenticidade e notificações.
- Administração com permissões por alcance, MFA, manutenção de usuários/perfis, relatórios, regras, documentos, modelos e textos legais versionados. A disponibilidade de cada ação depende de concessão explícita.
- Scripts de testes, infraestrutura de desenvolvimento e documentação de operação. Consulte a [revisão administrativa](REVISAO-ADMINISTRATIVA.md) para o alcance de cada módulo e o [dicionário de dados](DICIONARIO-DADOS.md).

O pacote não contém banco, documentos enviados, senhas, chaves, volumes, dependências instaladas, logs de teste ou aplicativos assinados. A demonstração atual e suas contas não são transferidas pelo arquivo de código. Não há senha administrativa padrão.

## Evidências existentes

O relatório registra 22 testes unitários da API, 41 do aplicativo, 15 conjuntos de integração, compilação Web/API, verificação de tipos/lint móvel e restauração conjunta sintética. A jornada do portal foi exercitada com família, conferente e analista distintos: complemento, aprovação, geração e download privado PDF/PNG e autenticidade pública. Veja [a descrição da jornada](ACEITE-PORTAL-COMPLETO.md).

As evidências são locais e têm limites descritos no relatório. Os scripts acompanham o código; os arquivos de `output/` permanecem na estação de origem e não integram o pacote. A verificação automática de acessibilidade não substitui avaliação manual e uso com tecnologias assistivas.

## Conferência do pacote no Windows

Na pasta que recebeu os dois arquivos, substitua o nome abaixo pelo nome exato do pacote recebido:

```powershell
$pacoteEntrega = '.\sistema-ceara-AAAA-MM-DDTHH-MM-SS-SSSZ.tar.gz'
$hashEsperado = ((Get-Content -LiteralPath ($pacoteEntrega + '.sha256') -Raw).Trim() -split '\s+')[0]
$hashRecebido = (Get-FileHash -LiteralPath $pacoteEntrega -Algorithm SHA256).Hash
if ($hashRecebido -ine $hashEsperado) { throw 'Integridade divergente. Não extrair este pacote.' }
```

Extrair em uma pasta nova, preferencialmente fora do OneDrive. O `MANIFEST.json` interno relaciona os arquivos e seus hashes. O checksum detecta divergência do arquivo recebido; obter ambos os arquivos pelo canal de entrega acordado.

A instalação exige Node.js 24 e Docker com Compose. Os comandos, configuração de ambiente, bootstrap administrativo e cuidados com armazenamento estão no [guia técnico de transferência](TRANSFERENCIA.md) e no [README](../README.md). Não executar seed ou inicialização de armazenamento sobre dados existentes sem planejamento. Não copiar o endereço LAN desta demonstração para a instalação de destino.

## Condições para publicação posterior

| Etapa | Condição de conclusão |
|---|---|
| Homologação municipal | Regras, validade, documentos, arte, textos, permissões e operadores aprovados e registrados |
| Ambiente oficial | Domínio/HTTPS, hospedagem, banco, armazenamento privado, antivírus e SMTP configurados e ensaiados |
| Operação | Responsáveis, monitoramento, retenção e restauração de banco + objetos + chaves definidos e testados no destino |
| Android | Identificador, conta responsável e assinatura definidos; gerar e validar o **AAB** final |
| iOS | Conta Apple Developer e identificador definidos; build assinado e distribuição de teste aprovados |
| Alertas e links | Credenciais de push e domínio oficiais configurados; testes reais em aparelhos e associação dos links |
| Liberação | Roteiro de aceite registrado e revisão técnica dos bloqueios/configurações de produção concluída |

O teste atual no Expo Go e as exportações Hermes não equivalem a AAB/IPA assinado. Push foi testado com provedor simulado. Links nativos estão preparados e desabilitados até configuração oficial; consulte [LINKS-NATIVOS.md](LINKS-NATIVOS.md).

## Dados e responsabilidade pela entrega

Uma migração de dados exige transporte protegido e separado do banco, objetos privados e chaves originais. O ensaio sintético de restauração não é um backup dos dados atuais. Não enviar `.env`, senhas, laudos ou chaves junto com o código ou por chat.

Este guia organiza a entrega; não representa aprovação em nome do gestor. O envio externo não foi realizado. A etapa seguinte é encaminhar o pacote e este guia pelo canal combinado, para avaliação e designação dos responsáveis.
