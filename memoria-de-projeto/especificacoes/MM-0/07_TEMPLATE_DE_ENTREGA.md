# 07 — Modelo obrigatório de entrega MM-0

**MODELO EM BRANCO. Não é resultado executado.** Substituir os campos ao implementar; não copiar contagens antigas.

## Identificação

- Base/revisão testada/branch: A PREENCHER.
- Ambiente, Node/npm e nativos: A PREENCHER.
- Classificação: pronta para homologação / pronta para gate Windows / incompleta, com justificativa.
- Diff/arquivos/donos: A PREENCHER.

## Resultado funcional

Descrever contratos e funções efetivamente implementados, compatibilidade preservada e como Provedores/Conversa/Agir acessam a mesma definição. Dizer explicitamente o que continua futuro: uploads, storage, mídia na UI, codecs, geração, jobs e extensibilidade. Informar qualquer ajuste técnico em relação à SPEC e motivo.

## Rastreabilidade

| ID MM0-T | Arquivo e nome exato do teste/prova | Resultado | Log |
|---|---|---|---|
| T01–T26, uma linha por ID | A PREENCHER | A PREENCHER | A PREENCHER |

Um teste pode cobrir mais de um requisito, mas cada ID deve ter resultado demonstrável. Não substituir tabela por “todos verdes”.

## Gates e comparação

| Gate | Comando efetivamente executado | Resultado/exit code | Evidência |
|---|---|---|---|
| Foco novo | A PREENCHER | A PREENCHER | A PREENCHER |
| Regressão pertinente | A PREENCHER | A PREENCHER | A PREENCHER |
| Typecheck/build/lint | A PREENCHER | A PREENCHER | A PREENCHER |
| Baseline ampla | A PREENCHER | A PREENCHER | A PREENCHER |
| Ampla pós-mudança e diff nominal | A PREENCHER | A PREENCHER | A PREENCHER |
| Windows | A PREENCHER ou NÃO EXECUTADO | A PREENCHER | A PREENCHER |

Listar novas/resolvidas/preexistentes/skips nominalmente e causas verificadas. Falha de ambiente e hipótese ficam identificadas. Não usar resultado Linux como Windows. Logs sem tokens, conteúdo de conversas reais ou URLs assinadas.

## Autoauditoria

Descrever quais tentativas adversariais foram feitas, bugs internos encontrados/corrigidos e evidências. Se um cenário falhou, explicar antes/depois sem inventar que ausência de helper era defeito legado. Informar ausência de novos efeitos de rede/IO/configuração e revisão de fronteiras.

## Reprodução Windows e homologação humana

Fornecer comando único ou script que valide nomes/arquivos, prepare perfil isolado e retorne não zero se algum gate falhar. Esperados específicos da implementação e local dos logs. Roteiro humano textual de 05, com pendências reais. Não instalar framework externo nem abrir servidor de perfil pessoal.

## Estado de publicação e parada

Informar commits/push apenas se autorizados e realizados, com revisão remota confirmada; caso contrário, dizer alterações locais. Canônicos atualizados e memória externa apontados. **Sem homologação presumida, sem merge nem próxima fatia automática.**