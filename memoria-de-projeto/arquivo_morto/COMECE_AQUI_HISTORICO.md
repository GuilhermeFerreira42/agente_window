## Retomada — MM-I pronta para homologação, 30/11/2026

Leia o primeiro bloco de [ESTADO_ATUAL.md](../ESTADO_ATUAL.md) e abra o checkout local `agente_window` preservando a árvore de trabalho. A próxima ação é a rodada manual do proprietário. [Roteiro de homologação no Windows](../../agente_window/docs/VALIDACAO_MM-I_WINDOWS.md)

## Histórico — MM-I e ajustes de ditado, 26/11/2026

O Parakeet passou no teste manual. A conversa deixou abertas as melhorias de feedback visual de gravação e transcrição e a duplicação no reconhecimento do navegador. As notas abaixo preservam o contexto das retomadas anteriores.

## Retomada — especificação C-3b preparada, 19/11/2026

Enviar `../especificacoes/C-3b_PACOTE_ARENA_2026-11-19.zip` ou pasta `../especificacoes/C-3b/` inteira; começar em `00_LEIA_PRIMEIRO.md`. Código e canônicos permanecem na base 069dc3f, C-3b não implementada. SPEC candidata pronta para execução autorizada da Arena; verificações do pacote não são testes futuros passados. Detalhes no estado vigente. A fotografia canônica anterior dizendo “por especificar” precede esta preparação externa, não deve ser confundida com implementação.

## Roadmap consolidado publicado — 19/11/2026

Commit 069dc3f enviado e remoto conferido na branch 0f2e5de2-agente-window, árvore limpa. A atualização documental concorrente da Arena 330960d foi preservada; somente nosso commit local ainda não publicado foi reaplicado sobre ela, sem force push nem merge na base. Tabela integral no topo de 06, entrada em 01, ponto atual em 03, nota em 05 e histórico em 07. Código e 08 intactos nesta rodada, sem testes de implementação (só documentação). C-3b não iniciada. Registros de publicação pendente abaixo são históricos.

## Retomada — roadmap completo agora dentro do repositório, 19/11/2026

A sequência vigente é o topo de `agente_window/docs/06 - PROXIMAS FASES E DIVIDAS.md`, apontado pelo 01; 03 indica C-3a homologada e C-3b por especificar. Não usar só numeração antiga 13–20 ou ordens antigas de execução. Memória externa preserva detalhes/evidências, sem ser necessária para descobrir as microfatias. Atualização documental e push autorizados; sem início de outra fatia. Detalhes no estado vigente.

## Publicação do aceite C-3a — 19/11/2026

Registro de homologação comitado e enviado a pedido do proprietário: cc7a6b4 na branch 0f2e5de2-agente-window. Sem merge ou início da C-3b. Pacote executável C-3b ainda não preparado; existe apenas alinhamento em ../especificacoes/C-3a/08_FRONTEIRA_C3B.md. Próxima preparação depende de instrução do proprietário. Registro anterior de alterações locais abaixo é histórico.

## Retomada — C-3a homologada, 19/11/2026

Leia o estado vigente em ESTADO_ATUAL e os canônicos 03/08/09. Proprietário homologou após pull da usabilidade, HEAD a49cc6c. Aceite e limites registrados; sem novo teste automatizado, alteração de código, commit/push/merge ou início da C-3b. Alterações documentais locais aguardam instrução de publicação. Registros abaixo são históricos.

## Retomada — C-3a 8af269e pronta para homologação, 19/11/2026

Leia `testes/validacao-c3a-8af269e-2026-11-19/PARECER_FINAL_C3A.md` e `ROTEIRO_HOMOLOGACAO.md`. U4 e gates Windows passaram; nenhum bloqueio encontrado no recorte. Aceite humano ainda pendente. Sem código/canônicos/commit/push/merge pelo revisor; C-3b não iniciada. Detalhes em ESTADO_ATUAL e RESULTADO_WINDOWS.json.

## Retomada — b5cb48d: gatesWindows verdes, falta U4, 19/11/2026

Leia `testes/reteste-c3a-b5cb48d-2026-11-19/PARECER_B5CB48D.md` e RESULTADO.json. Foco204/204, anexos+borda85/85,E2E10/10, oito sondas anteriores e13v2 verdes. U4 reproduz duplicação no retry quando falha o registro inicial de newId antes de copiar. Correção localizada pendente; semcommit/push/aceite/códigoalterado pelo revisor. ZIP/mensagem paraArena no materialexterno; detalhes em ESTADO_ATUAL.

## Retomada — revisão bb96389 concluída, 18/11/2026

Leia `testes/reteste-c3a-bb96389-2026-11-18/PARECER_BB96389.md` e RESULTADO.json. Pull feito, código intacto após pull; foco202/202, anexos+borda81/81,E2E10/10Windows, cinco sondas antigas verdes. Ainda dois bloqueios de dados U1/U3 e PUT/W3 não fechado (U2). Template13v2 corrigido pelo revisor fora do produto:13/13. Semcommit/push/merge/aceite. Pacote/mensagem paraArena disponíveis; detalhes em ESTADO_ATUAL.

## Retomada — reentrega C-3a 554f400 revisada, 18/11/2026

Leia `testes/reteste-c3a-2026-11-18/PARECER_REENTREGA_C3A.md` e RESULTADO.json. Pull executado, código intacto após pull, semcommit/push.19 regressões+7bordas verdes; focoWindows177pass/2fail+storesemcoleta;5 novasreproduções de dados/concorrrência. E2E completafalhou E05, depoisparciais passaram; não tratar como10/10 único. Próximaação é corrigir mesmaC3a se donoautorizar, semC3b/merge/aceite automático. ZIPe mensagem paraArena no materialexterno; detalhesem ESTADO_ATUAL.

## Retomada — C-3a analisada e reprovada em df86f6d, 18/11/2026

Leia `testes/revisao-c3a-2026-11-18/PARECER_C3A.md` e `RESULTADO.json` antes de continuar. Foco Windows189/5/0 de194;13 sondas externas reproduziram bloqueios. Código/canônicos intactos, sem commit/push. Há mensagem pronta e runner de sondas portátil para Arena corrigir a mesma C-3a; não homologar/mergar/iniciar C-3b antes de reentrega validada. Detalhes no estado vigente de ESTADO_ATUAL.

## Retomada — pacote C-3a pronto para envio, 18/11/2026

Começar por `../especificacoes/C-3a/00_LEIA_PRIMEIRO.md`. ZIP `../especificacoes/C-3a_PACOTE_ARENA_2026-11-18.zip` reúne SPEC/contratos, 36 critérios, 10 jornadas, validação Debian/Windows e instruções de execução/homologação. Apenas preparação autorizada/executada; código e canônicos intactos na base 3a78ca0. Sem implementação C-3a, commit/push ou novo aceite humano. C-3b só alinhada nas fronteiras. Evidência de integridade e verificações no próprio pacote; detalhes no registro vigente de ESTADO_ATUAL. Próxima ação depende da autorização do dono para a Arena implementar exclusivamente C-3a.

## Retomada — C-2 tecnicamente encerrada, documentação publicada em3a78ca0 (17/11/2026)

Código até24bfd55 e consolidação documental3a78ca0 no GitHub, mesma branch, sem merge. Árvore limpa. Pedidos da rodada atendidos; aguardar aceite final do dono. Não iniciar próxima fatia automaticamente nem atribuir homologação de memória/dívida C1. Últimos gates e evidências em ESTADO_ATUAL e correcoes/autocomplete-pastas-2026-11-17/.

## Retomada — autocomplete publicado em 24bfd55 (17/11/2026)

Caminho da landing lista subpastas e permite explorar por clique/teclado; Usar pasta confirma. App intocado. 141 testes aprovados/13 pulados, E2E17+6, tipos/build/lint0. Ver ESTADO_ATUAL e correcoes/autocomplete-pastas-2026-11-17/. Sem merge/aceite/próxima fase.

## Retomada — cinco ajustes publicados em 0c08ed4 (17/11/2026)

Tema claro, caminho atual, limpeza do Explorer em Chat, F5 na landing e visibilidade preservada em Nova sessão corrigidos. 135 testes aprovados/13 pulados, E2E16+6, tipos/build exit0 e lint sem novas mensagens. App diminuiu duas linhas. Ver ESTADO_ATUAL e correcoes/correcao-estado-landing-2026-11-17/. Sem merge, aceite ou avanço automático.

## Retomada — ajuste33541c1 publicado (17/11/2026)

Menus para baixo e composer expansível corrigidos.36 testes/15 cenários C2/tipos-build-lint0; App intacto. Ver ESTADO_ATUAL e correcoes/correcao-crescimento-menus-2026-11-17/. Sem merge/aceite/próxima fatia.

## Retomada — menusChat publicados em4246623 (17/11/2026)

Todos os acionadores abrem em Chat, opções incompatíveis continuam restritas. Foco36/E2E14/tipos-build-lint0, sem App/backend alterados. Ver ESTADO_ATUAL e correcoes/correcao-menus-chat-2026-11-17/. Sem merge/aceite/avanço automático.

## Retomada — landing publicada, 17/11/2026

Entrega deda81d na branch de trabalho, sem merge. Menu único de contexto + barra real Agente/Interativo/Planejar/permissões, App intacto. 130/13/0 testes, E2E14+6, tipos/build/lint0. + mantido na C-3 por decisão expressa. Ver ESTADO_ATUAL e correcoes/ajuste-landing-2026-11-17/. Aguardar avaliação do dono, sem próxima fatia automática.

## Retomada — 17/11/2026: ajuste da landing

Menu único Chat/pasta, histórico existente, caminho manual no menu e sem dicas implementados localmente. 128 testes/13 pulados + E2E C2 13/13 e C1 6/6; tipos/build/lint0. App intocado, sem commit/push/aceite. Ver ESTADO_ATUAL e correcoes/ajuste-landing-2026-11-17/. Aguardar inspeção do proprietário.

# Memória operacional unificada — comece aqui

Atualizado em 13/11/2026. Esta pasta é o contexto de trabalho dos agentes construtores, **fora do produto e dos nove canônicos**. Não é o programa de memória entre chats M1–M8/MC1 e não concede homologação a ele.

**Estado principal atual:** [ESTADO_ATUAL.md](../ESTADO_ATUAL.md). Leia-o antes de seguir qualquer “próxima ação” dos registros antigos.

Autoridade do projeto: `C:/Users/Usuario/Desktop/arena/agente_window/docs/01 - COMECE AQUI.md` e os nove canônicos indicados ali. Confira Git/HEAD e instruções do repositório na retomada; uma nota operacional não sobrepõe a solicitação atual do proprietário.

**Retomada C-1, 16/11:** [reteste Windows em 50386ad](testes/reteste-c1-2026-11-16/PARECER_RETESTE_C_1.md): correções anteriores verificadas, ressalvas de envio durante carregamento e responsabilidade do App. Consulte o estado principal antes de avançar.

**Retomada mais recente C-1, rodada 2:** [parecer em 7ac8260](testes/reteste-c1-rodada2-2026-11-16/PARECER_RODADA2_C_1.md): não encerrar; perda de texto em falha com novo rascunho e comparação JSON do runner Windows pendentes.

**Último estado C-1:** [correção autorizada Codex, 16/11](correcoes/correcao-c1-2026-11-16/ENTREGA_CORRECAO_C_1.md): R2-1/R2-2 resolvidos, 91 testes + 6 integrados Windows, build/lint passam. Fontes e cinco canônicos modificados localmente, sem commit. Homologação C-1 pendente.

**Estado mais recente:** C-1 homologada e publicada em **775e4a6**, branch 0f2e5de2-agente-window, árvore limpa. Dívida C1-EXCLUSAO-01 aceita para ajuste futuro; sem merge/MM-0. Leia ESTADO_ATUAL.md.

**Frente mais recente — pesquisa MM-O, 16/11:** [material corrigido](../investigacao/fatia_MM-0/RELATORIO_FINAL_INVESTIGACAO_MM_O.md) e [auditoria independente](../investigacao/auditoria-MM-O-2026-11-16/PARECER_AUDITORIA_MM_O.md). Pronto com ressalvas para levantar especificações; MM-0 não iniciada. Código/canônicos intactos em 775e4a6. Leia ../ESTADO_ATUAL.md antes das entradas históricas.

**Pacote mais recente — SPEC MM-0 para Arena:** [leitura inicial](../especificacoes/MM-0/00_LEIA_PRIMEIRO.md), pasta ../especificacoes/MM-0 e ZIP irmão. Contratos/gates preparados; implementação não iniciada. A pesquisa MM-O é apoio, não a pasta de execução.

**Revisão mais recente — MM-0 em47c9a77:** [parecer Windows](testes/validacao-MM0-2026-11-16/PARECER_MM_0.md). Ainda reprovada para homologação:falhas do núcleo e1teste novo de portabilidade. Build/types/lint passam. Runner operacional corrigido pelo Codex, pacotev1.1 com errata. Código do produto intacto.

## Frente atual — replanejamento, persistência, centro e Configurações

Pedido novo do proprietário em 13/11: extensibilidade **adiada e preservada**. Ordem atual: persistência → centro funcional → Configurações unificadas → discussão futura ainda não definida → eventual E1–E6. Sem implementação autorizada nesta rodada.

[Entrega revisada A–H e leitura inicial](../replanejamento-2026-11-13/00_LEIA_PRIMEIRO.md) · [Decisões aprovadas e formalização futura](../replanejamento-2026-11-13/G_DECISOES_E_FORMALIZACAO.md) · [Manifesto](../replanejamento-2026-11-13/MANIFESTO_REPLANEJAMENTO.json).

**Revisão G1/G2 concluída:** G1 aprovada com condições; G2 anterior substituída pela direção multimodal universal/progressiva aprovada. [H — contratos, pesquisa de capacidades e matriz](../replanejamento-2026-11-13/H_SPEC_MULTIMODAL_E_CAPACIDADES.md). Aceitar bytes não significa interpretar; adapters e saídas são entregas separadas do storage. Não iniciar P-A/adapters/extensibilidade, nem editar canônicos. A autorização atual foi somente revisar as SPECs; aguardar aprovação de implementação. Estado detalhado em `../ESTADO_ATUAL.md`; revisão anterior preservada em `replanejamento-2026-11-13/historico-pre-aprovacao-G1-G2/`.

## Frente anterior — especificação E1, preservada e adiada

1. [Confronto das duas E0](../COMPARACAO_E0_COMPLEMENTAR.md): C01–C28, disposições e justificativas.
2. [Especificação técnica candidata E1](../ESPECIFICACAO_E1_CANDIDATA.md): contratos, sequência, testes e escolhas A1–A5 para avaliação.
3. [Manifesto de integridade E1](../MANIFESTO_E1.json): base, fontes adicionais, hashes e verificações desta rodada.

**Parada da frente anterior:** não implementar E1 ou avançar E2 por inferência. A autorização de 12/11 foi comparar/especificar; a unificação operacional foi autorizada separadamente e concluída. A frente atual é a investigação de 13/11 acima. Estados/entradas da entrega E1 foram preservados em `ESTADO_E1_ENTREGA_2026-11-12.md` e `COMECE_AQUI_E1_ENTREGA_2026-11-12.md`; manifests anteriores são retratos datados, não validações dos arquivos de estado que continuam evoluindo.

## Investigação e contexto anterior

- [Nossa E0](../RELATORIO_E0_EXTENSIBILIDADE_AGENT_WINDOW.md), [índice de evidências](../EVIDENCIAS_E0.md), [manifesto](../MANIFESTO_E0.json).
- [Relatório complementar fornecido](../RELATORIO_INVESTIGACAO_E0.md), preservado como fonte, sem autoridade de aprovação.
- [Estado histórico E0](../ESTADO_E0.md): registra a etapa anterior; seu “aguardar E0” foi sucedido pelo pedido atual de especificação E1, sem autorizar implementação.
- [Arena Operacional preservada](../arena-operacional): histórico de desenvolvimento, provas, painéis, perfis de teste, checkpoints e recuperação. [Estrutura do dashboard](../arena-operacional/ESTRUTURA-DASHBOARD.md), [diário histórico](../arena-operacional/EXECUCAO_AUTONOMA.md), [referência visual oficial 1.135](../arena-operacional/referencia-1.135/RELATORIO.md).
- [Consolidação operacional](../CONSOLIDACAO_OPERACIONAL.md): localização, compatibilidade de caminhos, inventário e verificações.

O dashboard/status JSON antigo descreve suas frentes e datas históricas; não é um segundo estado atual da E1. Testes antigos não provam que a E1 foi executada. Scripts de restauração/validação são artefatos recuperados, não ordens para executá-los automaticamente. Há caminhos de máquinas/ambientes antigos; não os substituir em massa, pois também registram proveniência.

`e0-fontes/` ainda contém clones externos temporários da E0: descarte anterior rejeitado por revisão automática, sem contorno do bloqueio. Nenhum foi incorporado ao repositório do produto. Não executar seus inicializadores.

A skill operacional utilizada continua em `C:/Users/Usuario/Desktop/arena/SKILL(memoria-de-projeto).md`. Nesta etapa, a proibição explícita de alterar os canônicos/código mantém todos os registros novos fora do Git do produto.








**Último reteste MM-0 — d1dd69d, 16/11:** seis achados encerrados, foco Windows 99/99 + sondas externas 7/7, build/tipos/lint passam; apta à homologação com ressalva de dois timeouts da ampla que passaram no reteste. Leia [parecer atual](testes/reteste-MM0-2026-11-16/PARECER_RETESTE_MM_0.md) e ESTADO_ATUAL.md. Homologação/merge/próxima fatia não presumidos.

**Mais recente:** correção Google/LiteLLM sem ferramentas autorizada e concluída localmente; 140/140 + tipos/lint aprovados. Seis arquivos modificados sem commit. Leia ../ESTADO_ATUAL.md antes de pull ou publicação.

**Estado final mais recente:** MM-0 homologada pelo proprietário e publicada em b478587 (patch Google 055bbd4), árvore limpa, mesma branch, sem merge. C-2 tem base geral, mas falta consolidar pacote executável atualizado; não iniciada. Leia ESTADO_ATUAL.md.

**Pacote mais recente:** [C-2 — início](../especificacoes/C-2/00_LEIA_PRIMEIRO.md) e [ZIP para Arena](../especificacoes/C-2_PACOTE_ARENA_2026-11-16.zip) preparados sobre b478587, sem implementação. 35 arquivos íntegros; runner validado documentalmente, futuros gates não executados. Leia ESTADO_ATUAL.md.

**Pacote vigente C-2 v2:** [Leia primeiro](../especificacoes/C-2/00_LEIA_PRIMEIRO.md), [layout centro/lateral](../especificacoes/C-2/08_LAYOUT_CENTRO_E_SESSOES.md) e [ZIP v2](../especificacoes/C-2_PACOTE_ARENA_2026-11-16_v2.zip). This Computer retirado por confirmação; lateral incluída por pedido explícito. Substitui ZIP v1; 41 arquivos íntegros, sem implementação.

**Revisão mais recente — C-2 em 7b0292e (17/11):** [parecer independente](testes/revisao-C2-2026-11-17/PARECER_C_2.md), reprovada para homologação. Modelos/modos se perdem no handoff e chamada remota antecede mensagem durável, além de filtros/retentativa/teclado. Foco415 e E2E8+6 passam, cinco sondas negativas falham. Fontes intactos; leia ESTADO_ATUAL.md.

---

## Entradas de dezembro/2026 movidas em 28/12/2026 (saneamento documental)

> Blocos datados (04–06/12/2026) que viviam no `COMECE_AQUI.md`, preservados sem alteração de conteúdo. **Superados** pela integração da S12 à `arena` (24/12/2026): o piloto P1–P3 foi integrado como parte da S12; o “próximo passo S2 (17/12/2026)” e o piloto pré-homologado (14/12/2026) não são mais ações vigentes. Valem os canônicos do produto.

## 06/12/2026 — D121 bypass fix: permissões após F5 (CONCLUÍDO)

**Objetivo**: Restringir o bypass D121 (Agent/Edit dispensam prompts de criar/escrever) apenas ao modo `allow-all`. Em `manual`, criar/escrever devem mostrar cartão de aprovação. Excluir sempre pede cartão.

**Resultado**: **APROVADO** — correção cirúrgica na casa Agir, testes atualizados.

**Implementação** (branch `arena`):
- `rotas.ts:1376-1379`: bypass D121 agora exige `nivelPermissao === 'allow-all'` antes de auto-aprovar criar/escrever em Agent/Edit
- `rotas.ts`: adicionada função `resetTestState()` exportada para limpar estado global entre testes
- `rotas.test.ts`: testes F5-A atualizados para definir permissão explicitamente (`allow-all` ou `manual`)
- `rotas.test.ts`: novo teste "pede confirmação para criar em Manual" para Agent e Edit
- `rotas.test.ts`: afterEach chama `resetTestState()` para isolamento entre testes

**Evidências**:
- Typecheck OK
- F5-A tests: 10/10 passam (incluindo novos testes Manual)
- `chatExecucao.test.ts`: 7 testes passam
- `rotas.test.ts`: 129/134 passam (5 skipped, 5 pre-existing timeouts não relacionados ao D121)
- Build OK

**Commit**: `44ca60e` (branch `arena`) — `fix(agir): D121 bypass restrito a allow-all; testes F5-A atualizados`

---

## 06/12/2026 — CRUD do Agir na pasta privada do Chat (CONCLUÍDO)

**Objetivo**: Habilitar `criar`, `escrever` e `excluir` no modo Chat (sem pasta de trabalho selecionada), usando a pasta privada determinística da conversa.

**Resultado**: **APROVADO** — implementação vertical na casa Agir, sem alterar arquitetura.

**Implementação** (branch `arena`, commit `76c7931`):
- `rotas.ts`: anuncia `criar`/`escrever`/`excluir` no Chat quando há `raizChat` (modo agente)
- `rotas.ts`: estende validação de território para CRUD no Chat
  - `criar`/`escrever`/`excluir`: caminho externo **sempre recusado**
  - `ler`: mantém exceção de caminho absoluto informado na mensagem
- `chatExecucao.test.ts`: testes existentes preservados (sem `raizChat`)

**Não alterado**: `resolverContextoAgir` (Chat continua com `raiz: null`), `raizPrivadaChat`, banco, `executar` (bloqueado no Chat), áreas congeladas.

**Evidências**:
- Typecheck OK
- `chatExecucao.test.ts`: 7 testes passam (sem `raizChat` — comportamento C-1 preservado)
- `rotas.test.ts`: 137 testes passam (5 skipped)
- `agir.test.ts`: 32 testes passam
- Typecheck OK

**Commit**: `76c7931` (branch `arena`) — `feat(agir): CRUD no Chat com pasta privada (modo agente)`

**Atualização de 07/12**: o proprietário homologou o CRUD no Chat sem pasta. A jornada da skill é uma tarefa separada. Veja o estado atual.

---

## 05/12/2026 — Recuperação da ferramenta `criar`

## 05/12/2026 — Retomada do mapa com Nemotron e correção da skill para Windows

A prova real pelo Playwright na pasta do print gerou inventário e HTML do núcleo de Layout, Agir, Sessões e Terminal. Após a correção de codificação na skill, o builder concluiu pelo aplicativo, o verificador passou 12/12 e a sequência offline de árvore, busca, detalhes, 2D e 3D passou. Os arquivos estão na pasta `saida-mapa/verificado` do workspace do print. O próximo passo é o proprietário repetir a jornada e registrar seu aceite. [Provas e escopo no canônico 09](https://github.com/GuilhermeFerreira42/agente_window/blob/arena/docs/09%20-%20TESTES%20E%20AMBIENTE.md).

## 05/12/2026 — Nemotron 4000 identificado; prova final não repetida

O Vite em 5174 serve `arena` no commit `c82127b`. O serviço em 4000 é LiteLLM: a resposta usa o alias `meu-pool`, que `/model/info` mapeia para `openai/nvidia/nemotron-3-ultra-550b-a55b` na API externa NVIDIA. A investigação só enviou sondas sintéticas; uma chamada curta incluiu os argumentos necessários, mas uma sonda maior ficou inconclusiva. Não repeti a jornada com o código do workspace por essa rota externa. Nenhuma correção de produto foi comprovada; a validação completa segue pendente. Detalhes e evidência em [`09 - TESTES E AMBIENTE`](https://github.com/GuilhermeFerreira42/agente_window/blob/arena/docs/09%20-%20TESTES%20E%20AMBIENTE.md).

## 05/12/2026 — Validação da skill de mapa bloqueada

Registro histórico: esta tentativa foi superada por uma rodada posterior, que concluiu a validação técnica do mapa nos cenários testados. O aceite humano e a cobertura exaustiva continuam pendentes.

A rodada no preview Windows do commit `c82127b` confirmou a skill ativa e tráfego para `meu-pool` na porta 4000, mas não concluiu a geração. A interface anunciou Nemotron Ultra como destino, sem identidade verificável por resposta; as chamadas `criar` omitiram `conteudo`. O produto recusou corretamente e não gravou arquivos. Não foi comprovada falha do produto nem feita alteração de código. Inventário, HTML e interação no navegador continuam pendentes; não confundir esta prova separada com os quatro passos da homologação do saneamento. Evidência detalhada em [`09 - TESTES E AMBIENTE`](https://github.com/GuilhermeFerreira42/agente_window/blob/arena/docs/09%20-%20TESTES%20E%20AMBIENTE.md).

## 05/12/2026 — Saneamento pronto para a homologação humana

A validação técnica da correção do catálogo e do isolamento do Playwright terminou no Windows. A correção está publicada em `arena` no commit `c82127b`. O próximo passo é fazer os quatro testes no perfil descartável e registrar o aceite. A MM-I continua pausada e a suíte ampla segue pendente. [Roteiro rápido de homologação](https://github.com/GuilhermeFerreira42/agente_window/blob/arena/docs/08%20-%20HOMOLOGACAO.md) · [Estado e evidências](../ESTADO_ATUAL.md)

## 05/12/2026 — Correção da revisão técnica 2

Os bloqueios P0/P1 foram corrigidos na branch `arena`: o seed Playwright exige perfil isolado e não lista nem exclui sessões; Git, hidratação e Parar passaram regressões dirigidas; `/api/ports` responde sem 404. Playwright seguro em 5311 passou 15/15 e Vitest focado passou 50/50. Evidência em `.cache/saneamento-review-20261205-revisao-2/provas-corrigido.log`. Windows/Nemotron e homologação humana permanecem pendentes.

## 05/12/2026 — Saneamento: revisão técnica ampliada

A branch `saneamento-arquitetural-2026-12-04` passou a 15/15 nos specs atualizados de sessões/lista/layout em perfil descartável na porta 5299. A recarga parcial preserva A e o chat ativo; o Git separa landing, projeto e Chat; Parar recebe sessão/chat/execução; arquivamento preserva anexos; exclusão conserva estados concorrentes. Build e typecheck passaram; testes focados passaram 61/61; Playwright passou 15/15. Lint focal passou nos arquivos corrigidos, enquanto o lint integral do App conserva erros legados de símbolos não usados. Vitest completo: 2798 passaram, 56 falharam, 81 skipped em 275 arquivos; falhas incluem Windows/POSIX, shell `/bin/sh`, URI file:, fronteiras Lego e testes DEV/legados. Windows/Nemotron e homologação humana permanecem pendentes; push, merge e MM-O aguardam autorização.

## 04/12/2026 — Saneamento em revisão técnica

Na branch `saneamento-arquitetural-2026-12-04`, em `a165e8d`, a recarga parcial preservou a sessão A e o chat ativo em teste real do coordenador. A parada passou a atingir somente o chat ativo, o Git do Chat privado foi fechado sem sucesso simulado e a landing passou a usar a rota `/git` da pasta escolhida. Build e typecheck passaram; os testes focados passaram (30 testes). Vitest completo: 2796 passaram, 55 falharam em bases Windows/legado e 81 ficaram skipped. Playwright em 5199 ficou inconclusivo: os 15 cenários legados da lista/layout expiraram no seed porque o perfil isolado não criou linhas de sessão. O Windows real, Nemotron e homologação humana continuam pendentes. Push, merge e MM-O aguardam autorização.

