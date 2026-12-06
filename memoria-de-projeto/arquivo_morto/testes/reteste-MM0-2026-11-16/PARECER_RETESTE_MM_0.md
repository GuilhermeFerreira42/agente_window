# Reteste independente MM-0 — Windows — 16/11/2026

Revisão: `d1dd69d0eb96dff27a232c503de5b805448c92cc`, branch `0f2e5de2-agente-window`. Pull solicitado pelo proprietário; remoto e HEAD local coincidem. Correção funcional em `671173a`; documentação em `d1dd69d`. Base anterior à MM-0: `775e4a6`. Parecer anterior sobre `47c9a77` preservado na pasta irmã `validacao-MM0-2026-11-16`.

## Correções verificadas

| Achado anterior | Evidência no código atual | Resultado independente |
|---|---|---|
| A1 — limite sem medida e limite perdido no pool | `capacidades.ts:298–330`, `:395–413`: medidas obrigatórias para limites declarados; composição conservadora | Sondas originais 1–2 passam; testes novos preservam positivo de teto mínimo 10/20 e recusam assimetria com/sem medida |
| A2 — duplicação escondia negativo | `capacidades.ts:268–313`: filtro de todas as entradas, agregação das evidências e mínimo por medida | Sonda original 7 passa; ambas as ordens e tetos conflitantes cobertos |
| A3 — avaliador direto contornava pool | `capacidades.ts:247`: identidade com pool exige compositor | Sonda original 3 passa; negativos para pool vazio e preenchido |
| A4 — herança validava dados | `contrato.ts:334–338`: protótipo Object.prototype ou null | Sondas originais 4–5 passam; identidade herdada e metadado opcional herdado recusados |
| A5 — identidade legada substituída por hash | `mensagens.ts:142`: messageId preservado; só partId derivado | Sonda original 6 passa; T03/T21 verificam identidade e projeção textual |
| A6 — teste de fronteira quebrava no Windows | `__tests__/integracao.test.ts:106–109`: relative/isAbsolute/sep | T01/T24 passam no Windows sem condicional que dispense o sistema |

Os arquivos referidos acima são relativos a `platform/apps/workbench-v2/src/domain/multimodal/`. Conferência do diff: correções limitadas ao domínio e seus testes, além dos quatro canônicos atualizados pela Arena. Nenhuma alteração funcional nova em App.tsx, endpoints ou persistência. Não há ativação multimodal na UI; os contratos não provam suporte remoto a mídia.

## Método e resultados já concluídos

- Windows, Node canônico 26.13.0, dependências nativas reais do projeto; SQLite em memória validado antes dos testes. Sem alias ou bypass.
- Perfis sintéticos curtos externos ao repositório, caminhos de configuração e HOME de teste isolados, credenciais de ambiente filtradas. Nenhum dado pessoal usado como fixture.
- Foco completo: **99 aprovados, zero falhas**, cinco arquivos (`foco-completo.json`). O runner v1.1 original seleciona explicitamente quatro arquivos e produziu 92/92; o quinto foi incluído na execução adicional pelo diretório inteiro.
- Sete sondas originais externas, preservadas do parecer anterior: **7/7 aprovadas**, sem depender da cópia incorporada pela Arena (`sondas-originais.json`).
- Regressão de onze arquivos: **183 aprovados / 8 falhas / 13 pulados (204)**. As oito falhas de fronteira têm exatamente os mesmos nomes da execução anterior da base 775e4a6 no Windows; `comparacao-regressao.json` registra delta zero. Exclusão T13 passa com perfil curto.
- Typecheck, build e lint do escopo: **exit 0** (`gates/`). O OOM de build relatado em Debian não ocorreu aqui.

## Consolidação da ampla e conclusão

**Parecer: MM-0 aprovada tecnicamente para homologação, com ressalva de instabilidade do gate amplo. Os seis achados anteriores estão encerrados nos cenários verificados.** Não foi identificado novo defeito funcional da MM-0 nesta revisão. O gate completo não ficou literalmente verde e seu resultado bruto é preservado abaixo.

| Execução ampla Windows | Total | Aprovados | Falhas | Pulados |
|---|---:|---:|---:|---:|
| Base `775e4a6` | 1870 | 1797 | 42 | 31 |
| Atual `d1dd69d` | 1969 | 1894 | 44 | 31 |

Comparação nominal (`comparacao-ampla.json`): as mesmas **42 falhas** da base continuam; **duas ocorrências extras** na atual são timeouts de 20 segundos de `App.test.tsx`: “persiste o modo selecionado por sessão sem cruzar ao trocar de sessão” e “exclui até a última sessão, cai na tela inicial e recria uma sessão ao enviar”. Não são contadas como falhas antigas: não falharam na ampla da base.

Reteste dos dois casos atuais, sem aumentar timeout nem mudar teste/fixture/código, em um worker: **2/2 aprovados**, 79 testes não selecionados pelo filtro (`reteste-timeouts-app.json`), aproximadamente 19 segundos totais. Ambos também passaram na regressão de onze arquivos desta mesma rodada. `App.test.tsx` e seu teste não foram modificados pela MM-0. Isso sustenta classificá-los como **instabilidade de execução, sem regressão funcional reproduzida**, e não como bloqueadores comprovados da MM-0. A causa exata dos timeouts não foi isolada; carga/paralelismo é hipótese. As duas amplas tiveram período de execução sobreposto, embora usassem perfis distintos. Não declarar “zero falhas novas na ampla” nem substituir seus números brutos pelos do reteste.

O acréscimo de coleta é exatamente **99 testes** da MM-0; o foco completo desses testes passa integralmente. Não repetida a ampla depois do reteste dirigido, pois as duas falhas extras já têm resultado focal e não houve alteração adicional. A ressalva fica registrada para investigar/reproduzir o gate amplo com concorrência controlada se reaparecer; não exige alterar os contratos multimodais sem reprodução de defeito neles.

As 42 falhas comuns abrangem testes de shell/POSIX, caminhos e fronteiras no Windows, integração Git/worktree e as falhas visuais/editor já existentes; os nomes completos estão na comparação. Não equivalem às quatro falhas da execução Debian da Arena. Evidências brutas: `gates/ampla.json`, `gates/ampla.log`, `ampla-baseline.json`, `ampla-baseline.log`. O status do runner permanece exit 1 por detectar falhas; este parecer classifica cada diferença, sem mascarar o retorno.

Para continuidade: solicitar o aceite humano específico da MM-0, mantendo o escopo de contratos e sem alegar upload, geração ou players disponíveis. Merge e início da próxima fatia dependem de autorização própria.

## Limites

Não repetida a E2E C-1 nesta rodada: não houve alteração de UI/runtime na correção; o foco inclui fronteira e compatibilidade e a ampla cobre as rotas reais em testes de integração. Resultados E2E Debian são relatos da Arena, não execução Windows desta rodada. Nenhuma chamada a provedor real ou geração de mídia foi realizada. Não atribuir homologação humana à aprovação técnica.

Nenhuma correção no produto, atualização canônica, commit, push ou merge foi executada nesta revisão. O repositório permanece limpo em d1dd69d. Somente este parecer, scripts auxiliares, evidências e memória operacional externa foram escritos. A dívida C1-EXCLUSAO-01 e o programa M1–M8/MC1 continuam separados. Não iniciar a próxima fatia por consequência deste parecer.

Nota de infraestrutura: o wrapper externo da baseline precisou de `ErrorActionPreference=Continue` durante a captura de stderr de comandos nativos no PowerShell 5.1; tentativas interrompidas por essa configuração não foram tratadas como execução completa. Não houve bypass da implementação. O runner v1.1 foi executado por cópia externa, mais o foco pelo diretório inteiro para incluir a quinta suíte adicionada pela Arena.
