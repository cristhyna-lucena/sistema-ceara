# Resultado técnico local para entrega

Referência: 7 de dezembro de 2026. Este registro reúne a execução técnica do agente e o retorno da cliente. Não substitui o aceite municipal do [roteiro de homologação](ROTEIRO-DE-ACEITE.md).

## Verificações concluídas

| Área | Resultado observado | Evidência/reprodução |
|---|---|---|
| Código e dependências | Pacote extraído e hashes conferidos; instalação nova pelo lockfile já verificada; sem segredos no pacote | `package:transfer`; [transferência](TRANSFERENCIA.md) |
| API | 22 testes unitários aprovados; duas suítes HTTP executadas separadamente | `npm test`; conjunto `http` |
| Aplicativo | 41 testes aprovados, tipos e lint aprovados | `test:mobile`, `typecheck:mobile`, `lint:mobile` |
| Integrações | 15 conjuntos aprovados em rodada sequencial | `output/entrega/resultado-final.json` |
| Conta e recuperação | Convite/aceites, ativação e login; reset interno pela URL real, revogação de sessões, recusa de senha antiga e replay; MFA preservado | `output/entrega/navegador-final.log` |
| Beneficiário e vínculo | Cadastro, comprovante privado, antivírus e conferência autorizada com finalidade | Conjuntos `comprovantes-mobile`, `vinculos` e `jornada-portal` |
| Solicitação | Rascunho, protocolo, complemento, reenvio e aprovação com histórico | `jornada-portal`; [ensaio completo](ACEITE-PORTAL-COMPLETO.md) |
| Carteiras | Geração e downloads PDF/PNG, consulta pública reduzida, renovação/segunda via/revogação e autorizações | `emissao-real`, `operacao-carteiras` |
| Administração | Usuários, escopos/perfis, regras, documentos, modelos, textos, relatórios/XLSX e suporte assistido | Suítes e [revisão administrativa](REVISAO-ADMINISTRATIVA.md) |
| Continuidade | Restauração de banco, objetos cifrados e chave original em ambientes descartáveis | `restauracao`; não é backup dos dados reais |
| Navegador e acessibilidade | Telas desktop/celular, teclado e 14 estados axe sem violações nas regras selecionadas | `output/acessibilidade`; não é certificação manual |
| Falhas de rede no app | Upload não repete sozinho; nova tentativa explícita funciona; erro após renovação mantém orientação; logout offline limpa credencial local; download interrompido não libera conteúdo parcial | Quatro cenários adicionais em `session.test.cjs`; simulação técnica, não desligamento físico do Wi-Fi |
| Celular da cliente | Cliente informou que testou e estava funcionando; envio de comprovante no iPhone confirmado após correção | Retorno na conversa; sem atribuir ao agente controle físico do aparelho |

Os cenários de seletor/galeria, leitor de tela, câmera de QR, instalação/atualização assinada e push não foram todos discriminados no retorno da cliente. O funcionamento informado é registrado como validação funcional da cliente; não como certificação de cada cenário físico do roteiro. Não foi solicitado que ela refizesse os testes já confirmados.

## Condições externas ainda abertas

| Item | Situação |
|---|---|
| Aceite municipal de regras, permissões, arte e textos | Depende de decisão do gestor |
| Hospedagem, domínio/HTTPS, SMTP e operação oficiais | Depende do ambiente de destino |
| Conta/projeto Expo e identificadores definitivos | Depende dos acessos da organização |
| AAB Android e build iOS assinados; instalação/atualização pela distribuição de teste | Depende de contas e assinatura; perfil Android em AAB já conferido |
| Push real e links associados ao domínio oficial | Exige credenciais, domínio e build próprio |
| Leitor de tela e demais cenários físicos não especificados | Sem evidência individual suficiente; não tratados como falha confirmada |

A parte técnica local executável neste ambiente foi concluída no alcance registrado no [relatório detalhado](RELATORIO-TESTES-ENTREGA.md). As condições externas não devem impedir o envio do material para avaliação do gestor, mas precisam ser resolvidas antes da liberação oficial. Nenhuma publicação ou envio externo foi realizado.
