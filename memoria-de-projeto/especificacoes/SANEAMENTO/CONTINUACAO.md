# SPEC revisada — Continuação do saneamento do App.tsx

Para o diagnóstico e o planejamento de S0–S12, consulte o [plano integral do saneamento do síndico](PLANO_SANEAMENTO_SINDICO.md). A missão vigente do primeiro bloco está vinculada no [índice da memória](../../COMECE_AQUI.md).

> **12/12/2026.** Para o piloto P1–P3 consulte o [estado atual](../../ESTADO_ATUAL.md) e a [missão](https://github.com/GuilhermeFerreira42/agente_window/blob/retomada/saneamento-p1-p3/GOAL.md).

> **Histórico de 10/12/2026.** T1–T12 estão integradas e o aceite funcional do saneamento foi confirmado para `arena@51e0d8b`. Este arquivo preserva a spec e os checkpoints dessa entrega. Use o [estado vigente](../../ESTADO_ATUAL.md) para o aceite e a [spec canônica da próxima rodada](https://github.com/GuilhermeFerreira42/agente_window/blob/arena/docs/06%20-%20PROXIMAS%20FASES%20E%20DIVIDAS.md#spec-da-próxima-rodada-de-saneamento-do-apptsx) para a continuação futura.

O [inventário de responsabilidades remanescentes R1–R15](INVENTARIO-APPTSX.md) detalha a avaliação posterior às duas entregas da nova spec e fica vinculado para consulta; ele não é uma fila automática.

**Histórico da implantação:** o [apêndice de progresso](#progresso-do-saneamento) parte do checkpoint parcial publicado em `arena@6af0dd3` e registra a conclusão posterior de T10–T12.

**Plano original revisado em 07/12/2026.** As fichas a seguir preservam a análise de `arena@f6edc17`, quando o App tinha 2.821 linhas físicas. O checkpoint posterior tem 2.465. Localize os símbolos no checkout atual antes de editar e use o apêndice para identificar o que já foi feito.

## 0. Base, escopo e fora de escopo

- **Base analisada:** branch `arena` @ commit `f6edc17` (`docs: registra homologação do CRUD no Chat`),
  clone `~/workspace/agente_window-arena`; memória em
  `~/workspace/agente_window-memoria-de-projeto` @ `48da858`.
- **Data da análise:** 07/12/2026. `App.tsx` medido com **2821 linhas**
  (`platform/apps/workbench-v2/src/App.tsx`).
- **Spec original:** `memoria-de-projeto/especificacoes/SANEAMENTO/ESPECIFICACAO.md`
  (51 linhas, 04/12/2026, "Aguardando execução"), texto idêntico à seção
  "Especificação executável do saneamento arquitetural" em
  `docs/06 - PROXIMAS FASES E DIVIDAS.md`, linhas 22–72 (verificado por diff após
  normalizar os marcadores de título; só muda a profundidade dos títulos).
- **Contexto recente:** Agir 4001 concluído (`3e14796`); CRUD no Chat homologado pelo
  proprietário em 07/12/2026 (`76c7931`, aceite em `f6edc17`); fix D121 (`44ca60e`) —
  em Manual, criar/escrever pedem cartão. Saneamento: aceite pendente naquela data;
  em 10/12/2026 o aceite funcional foi confirmado para `arena@51e0d8b`. MM-I pausada;
  MM-O/E1/push/merge sem autorização.

### Referências de execução

A [spec original](ESPECIFICACAO.md) define os quatro recortes e os critérios. O canônico 06 aponta para esta continuação. A ausência de `CONTINUACAO.md` no clone analisado inicialmente ocorreu porque o rascunho anterior ainda estava local. A versão publicada e esta revisão substituem aquele rascunho.

Use as seções vigentes dos canônicos. As notas antigas que colocavam a MM-I antes do saneamento descrevem uma prioridade anterior. O CRUD do Chat foi homologado em 07/12. O fix D121 é `44ca60e` e o isolamento do preview é `3e14796`.

### Escopo

Continuar a extração do `App.tsx` nos quatro recortes da spec original:

1. Seleção e recuperação de sessões.
2. Criação e arquivamento.
3. Abas e painéis.
4. Ciclo de execução da conversa.

### Fora desta tarefa (não mexer, não propor mudança)

- CRUD já homologado no Chat privado; aprovações (incluindo D121 corrigido); formatos
  de persistência; isolamento entre conversas; Workbench utilizável com IA desligada.
- Terminal no Chat; execução de comandos pelo agente no Chat; escrita fora da pasta
  privada; MM-I; MM-O; voz; multiagente; E1–E6.
- Exclusão/Lixeira: conservar a implementação atual; só regressão em conversa
  descartável, com o mecanismo de teste existente, se a spec original mandar.
- Terminal humano (sessões PTY) é INTOCÁVEL — `src/components/terminal/**`,
  `vite-plugin-pty.ts`, `singlePort.ts`, `platform/services/pty-server/**`, specs
  `e2e/sessao_11*` ("zero linhas, nem 'só CSS'"). Só o ciclo de montagem/visibilidade
  do painel pode ser citado.

### Regras duras que limitam o trabalho (canônicos)

- `App.tsx` só **wiring aditivo** via barrel único (`src/shell/index.ts`,
  `modules/explorer-search/index.ts`); `index.ts`/`contract.ts` do módulo apenas
  aditivos; `ui/**` só montagem; **módulo nunca importa do shell** (`01` §F, linha 119;
  `04` regra 3). Meta de composição fina: Síndico ≈ 200 linhas (D68–D70); dívida
  declarada: `App.tsx` = 2889 linhas físicas em `7ac8260` (`04` linha 25) — a medição
  de 2877 linhas na auditoria do `06` (linha 333) é outra fotografia.
- **Intocáveis:** `modules/explorer-search/{core,server}/**` (única exceção já concedida:
  `server/git` aditivo, `POST /git/log`, 5.6); `EditorArea.tsx` (até 5.7); `legacy/`
  removida, não restaurar; nada em `position: fixed`; sem cor hardcoded (só tokens
  `--vscode-*`); zero `any` em porta de serviço; `.env` proibido; npm (não pnpm/yarn).
- **D98:** investigação técnica em `explorer-search/{core,server}` sem validação
  documental prévia é autorizada, mas **mudança permanente continua exigindo SPEC
  quantitativa e aprovação explícita** — a D98 não é passe livre para o saneamento
  mexer no core/server do Explorer.
- **D140 (autonomia supervisionada, 04/11/2026, vigente):** autoriza o executor a
  decidir/implementar detalhes técnicos internos sem aprovação individual, **mas**
  DP-03, DP-06 e E-1..E-5 não são automaticamente aprovados; a restrição histórica da
  D129 sobre `agir/contract.ts`, `App.tsx` e `vizinho.ts` deixa de ser proibição
  absoluta **apenas nas modificações pontuais tecnicamente indispensáveis** ao escopo
  de uma fatia, comprovadas por SPEC e testes; áreas congeladas continuam norma, com
  exceção pontual para corrigir teste/contrato/integração realmente necessária;
  **não aproveitar para refatoração de preferência**. Não delegados: mudar os 90%/10%
  de referência ao VS Code 1.135, o desenho Monolito Modular/Condomínio, Bairro 1 sem
  IA, limites de segurança, chaves/segredos, ações destrutivas em dados reais,
  push/publicação/deploy e **homologação final**. **Push não autorizado** (só
  commits/checkpoints locais).
- **Proibido em geral:** iniciar fatia nova empurrando dívidas; resetar sessão, apagar
  arquivos do usuário, restaurar `legacy/`; ação irreversível sem ordem explícita;
  inventar sucesso de build/teste; criar helper paralelo escondido para fazer teste
  passar; criar décimo canônico ou arquivo novo em `docs/` (são 9, nunca aumentar).
  Spec-Driven mandatório: nenhuma linha de código sem SPEC com objetivos, arquivos,
  critérios testáveis e o que NÃO fazer.

---

## 1. Resumo do que já está resolvido (verificado no código @ f6edc17)

> Critério aplicado: se o App apenas conecta a interface ao módulo (wiring), está
> RESOLVIDO e não vira tarefa. Só os resíduos listados na seção 2 viram tarefas.

### Recorte 1 — Seleção e recuperação de sessões: RESOLVIDO no núcleo

O estado de sessões **não mora mais no `App.tsx`**. O dono é o hook
`useSessionCoordinator` (`src/services/sessions/useSessionCoordinator.ts`, 295 linhas),
instanciado em `App.tsx:152-172`. O App só desestrutura o que o hook devolve.

| Decisão | Dono verificado |
|---|---|
| Catálogo, sessão ativa, chat ativo por sessão, sessões visíveis (grid) | `useSessionCoordinator.ts:52-72` (`sessions`, `activeSessionId`, `activeChatBySession`, `visibleSessionIds`, com `sessionsRef` espelhado) |
| Seleção persistida | `markSelectionPersisted` (`useSessionCoordinator.ts:206-212`), chave `ACTIVE_SESSION_KEY = 'workbench.sessions.active.v1'` (`src/shell/persistenciaDeAbas.ts:24`), efeito em `useSessionCoordinator.ts:214-216` |
| Troca de sessão (estado) | `activateSession` (`useSessionCoordinator.ts:91-101`): incrementa `selectionEpoch`, colapsa o grid, limpa `unread` |
| Chat aninhado | `activateChat` (`useSessionCoordinator.ts:104-108`) |
| Peers/grid | `activatePeerSession` (`useSessionCoordinator.ts:125-134`), `closeCoordinatorVisibleSession` (`useSessionCoordinator.ts:144-167`) |
| Arquivar/des arquivar (decisão) | `toggleSessionArchived` (`useSessionCoordinator.ts:122-129`) → `toggleArchivedSession` (`src/domain/sessionsManagement.ts:42-50`, pura) |
| Hidratação/recuperação (F5) | Efeito em `useSessionCoordinator.ts:230-280`; `loadPersistedSessions` (`src/services/sessions/sessionWriteQueue.ts:136-160`); `restoreUnsavedSessions` + `mergeHydratedSessions` (`src/services/sessions/sessionRecovery.ts:115-139,159-165`); `sanarCartoesAposF5` aplicado na linha 212 |
| Política de seleção na hidratação | `resolvePartialHydrationSelection` (`useSessionCoordinator.ts:15-32`) e `resolveHydratedSessionSelection` (`useSessionCoordinator.ts:34-46`), puras e testáveis |
| Proteção contra resposta atrasada | `selectionEpoch` (`useSessionCoordinator.ts:79`): a hidratação só aplica a seleção resolvida se `selectionEpoch.current === epochAtStart`; `AbortController` + `flushSync` no merge |
| Erro de carga | `hydrationError` (`useSessionCoordinator.ts:75`, linhas 271-276), `hydrationPartial` (linhas 76-77, `SessaoIndisponivel[]`); retry via `retryHydration` (linhas 224-226) |
| Recuperação de cópia local | `recoverSession` (`useSessionCoordinator.ts:182-194`) → `mergeRecoveredSessions` (`sessionRecovery.ts:154-157`) |
| Persistência / fila única de gravação | `useSessionPersistence` (`src/services/sessions/useSessionPersistence.ts:21-184`): autosave com debounce de 150 ms (linhas 72-107), `pagehide` (88-99), `retry`/`reload`/`recover` (109-176), `confirmarSalvamento` (69-71), `registrarFalhaDeEnvio` (177-183); fila em `src/services/sessions/sessionWriteQueue.ts` (214 linhas): `persistSession` (99-113), `drain` (96-115), `send` com validação de ACK (66-79), `classify` held/uncertain (80-83), `retrySessionPersistence` (180-206), `forgetSessionPersistence` (208-214), `withSessionDeletion` (29-48) |
| Lista de sessões (ordenação/filtros) | `src/domain/sessionsList.ts` — `buildSessionsList` (linha 167), `placeSession` (78), `sessionMatchesFilters` (87); consumido por `src/components/SessionSidebar.tsx:503` |
| Saneamento de cartões após F5 | `sanarCartoesDeSessao` / `sanarCartoesAposF5` (`src/services/agir/sanar.ts`, FATIA 10 C4): cartões `aguardando`/`aguardando_continuacao` viram `expirado`; aplicado no caminho principal de hidratação (`useSessionCoordinator.ts:212`); teste em `src/services/agir/sanar.test.ts`. **Correção a um achado preliminar desta análise: a expiração NÃO é só preguiçosa — ela acontece no load.** |

Resíduo no App (vira tarefa T1/T2, seção 2): `selectSession` (`App.tsx:797-827`) como
wrapper com guardas e efeitos de apresentação; `markNestedChatRead` (`App.tsx:879`).

### Recorte 2 — Criação e arquivamento: RESOLVIDO no núcleo

| Decisão | Dono verificado |
|---|---|
| Primeiro envio (fases validar → criar → persistir → publicar → admitida) | `executarPrimeiroEnvio` (`src/domain/primeiroEnvio.ts:129-202`, `FasePrimeiroEnvio` na linha 17); construção em `construirSessaoChat`/`construirSessaoWorkspace` (linhas 78, 98) |
| Confirmação da publicação (ACK antes do efeito remoto) | `executarPrimeiroEnvio` só admite após `persistir` (ACK da fila) e `publicar` (ACK via `esperarPublicacao`); `handleSend` aceita `esperarPublicacao` (`App.tsx:2025-2026`); `enviarMensagemComAnexos` publica com persistência durável antes do run (`App.tsx:1456`, `services/sessions/enviarComAnexos.ts:127,155,216`) |
| Tentativa/rascunho da landing | `useLandingTentativa` (`src/hooks/useLandingSubmission.ts:59-67`, lock `inFlight` + identidade `confirmada` sobrevivem a remount — C2-RV05); `useLandingSubmission` (linha 70, `EntradaSubmitLanding` linhas 26-36); `useLandingContext` (`src/hooks/useLandingContext.ts:12`); rascunho em `src/domain/landingDraft.ts` (`rascunhoInicial`) |
| Gestão de sessões/drafts/providers | `src/domain/sessionsManagement.ts` — `createManagementState`, `registerProvider`/`resolveProvider`, `selectProviderForNewSession`, `openDraft`/`commitDraft`/`discardDraft`/`hasPendingDraft` (linhas 78-175); `mergeCreatedSession` (linha 66) |
| Abertura da sessão criada | `openCreatedSession` (coordenador, linhas 113-121) |

No App restam wiring e efeitos de UI: `handleNewSession` (`App.tsx:1304-1313`, não cria
sessão nenhuma — só guardas, `setLandingContexto('chat')`, `setNewSessionLanding(true)`),
`handleLandingSubmit` (`App.tsx:1411-1463`, valida pré-condições visíveis e delega),
`abrirSessaoCriada` (`App.tsx:1397-1410`, semeia layout e efeitos), `handleToggleArchived`
(`App.tsx:1465-1480`, delega a decisão; só limpa recursos de UI ao arquivar a ativa).
Vira tarefa T12.

**Exclusão — preservar como está (spec original).** `handleDelete` (`App.tsx:1510-1540`) →
`excluirConversa` (`src/domain/exclusaoConversa.ts:78`, portas
confirmar/começar/solicitarRemocao/cancelarExecucoes/concluir/falhar) →
`removePersistedSession` (`sessionsClient.ts`, via `withSessionDeletion` da fila) →
`concluirExclusaoLocal` (`App.tsx:1541-1573`); retomada em `retomarLimpezaExclusao`
(`App.tsx:1576-1589`); estado de UI `excluindo`/`falhasExclusao` (`App.tsx:171-172`).
Regressão existente: `e2e/excluir_fatia12.spec.ts` (só em conversa descartável).

### Recorte 3 — Abas e painéis: RESOLVIDO no núcleo, com camada fina de coordenação no App

| Decisão | Dono verificado |
|---|---|
| Máquina de abas pura (abrir/fechar/promover/marcar edição, estado do painel, CannotClose) | `src/shell/abas.ts` (321 linhas): `resolverAbaVisivel:116`, `abaFechavel:144`, `fecharAba:172`, `abrirAba:213`, `marcarEdicao:259`, `resolverEstadoDoPainel:301` |
| Abas nativas + BrowserViews + navegação do browser | Hook `useFaixaDeAbasNativas` (`src/shell/useFaixaDeAbasNativas.ts:24`, 219 linhas) |
| Identidade/dono da aba, reuso, sucessora | `src/shell/identidadeDaAba.ts`: `sessaoDonaDaAba:58`, `montarAba:107` |
| Layout persistido | `src/shell/layoutState.ts`: `loadLayoutState:62`, `saveLayoutState:88`, `useLayoutState:119` (chave `workbench.layoutState.v1`) |
| Snapshot/restauração das abas do módulo por sessão | `src/shell/persistenciaDeAbas.ts`: `snapshotAttachTabs:36`, `restoreAttachTabs:55` |
| Layout por sessão (regra de captura/restaura) | `createLayoutSync` (`src/domain/sessionLayoutSync.ts:73`); instalado uma vez em `App.tsx:660-700` |
| Painéis de configurações | `usePaineisConfiguracoes` (`src/shell/usePaineisConfiguracoes.tsx:62`) |
| Histórico de navegação | `useWorkbenchHistory` (`src/shell/useWorkbenchHistory.ts:4`), usado em `App.tsx:2501` |
| Atalhos | `useWorkbenchShortcuts` (`src/shell/useWorkbenchShortcuts.ts:5`), usado em `App.tsx:2396` |
| Abas/grupos/dirty/split do Explorer | Módulo `modules/explorer-search/`, contrato em `modules/explorer-search/contract.ts`: `AttachTab.dirty:143`, `getTabs:165`, `requestCloseTab:175`, `split:197`, `unsplit:204`, `mountCodeEditor:303`, `mountChanges:320`; eventos `editor.dirtyChanged:56`, `editor.splitChanged:48`; criação em `createExplorerSearchModule` (`modules/explorer-search/index.ts:91`, instanciado em `App.tsx:283`) |

Resta no App uma camada fina de coordenação (viram tarefas T3–T6): roteamento do
fechamento + guarda CannotClose (`closeEditorTab`, `App.tsx:1269`); guarda dirty na troca
de sessão (`editorFilesSaved`, `App.tsx:789-795`); gates de split/abrir-ao-lado
(`App.tsx:1066-1110`); projeção das abas do módulo na faixa central
(`abasProjetadasDoModulo` `App.tsx:618`, `visibleEditorTabs` `App.tsx:628`, slots
`App.tsx:637,643`, `setSessionContext` `App.tsx:581-583`); instalação do layout sync
(`App.tsx:660-711`); booleanos de visibilidade de painéis e do terminal
(`terminalVisible` `App.tsx:216`, `editorHidden` `App.tsx:501`, efeito de persistência
`App.tsx:749-752`, render `App.tsx:2739-2761`).

**Terminal humano:** nenhuma decisão sobre PTY/sessão vive no App — só o booleano de
visibilidade e a chave de montagem por sessão (`App.tsx:2753-2761`; comentário D60 em
`App.tsx:2750-2752`: a chave permanece estável para não desmontar PTYs já abertos).
Nada a propor aqui além da visibilidade (T6).

### Recorte 4 — Ciclo de execução da conversa: PARCIALMENTE extraído; o App ainda é o montador do run

| Decisão | Dono verificado |
|---|---|
| Envio (mensagem + anexos, publicação durável antes do run) | `enviarMensagemComAnexos` (`src/services/sessions/enviarComAnexos.ts`), via `portasEnvioApp`; `handleSend` (`App.tsx:2020-2064`) é só wiring + guardas |
| Parar (cancelamento por chat de origem) | `pararExecucoes` (`src/services/sessions/pararExecucoes.ts`); `handleStop` (`App.tsx:2066-2070`) é uma linha que delega. Sem `chatId` → todos os chats da sessão (prefixo `${sessionId}:`); com `chatId` → só aquele chat |
| Transporte SSE, identidade da execução | Casa Agir, cliente: `enviarAgir`/`continuarAgir` (`src/bairros/2-inteligencia/casas/agir/ui/client/api.ts:265,282`), `abrirFio` (`api.ts:186`); `runId` + `generation` lidos dos headers `x-agir-run-id` / `x-agir-generation` (`api.ts:254-258`); `cancelarNoServidor` (`api.ts:204-242`, espera identidade até 5 s, `POST /api/agir/cancel`) |
| Preparação do run (modo/permissão) | `prepararExecucaoAgir` (`src/bairros/2-inteligencia/casas/agir/ui/client/preparacao.ts:32`) |
| Permissões revalidadas no servidor | `lerPermissaoEfetiva` (`src/bairros/2-inteligencia/casas/agir/server/rotas.ts:318`); D121 revisado (`44ca60e`) em `rotas.ts:1379-1381` (Agent/Edit dispensam `criar`/`escrever` **apenas em allow-all**); validação do endpoint de seleção em `rotas.ts:1967-1993`. **Fora de escopo de mudança.** |
| Retomar anexos | `retomarAnexos` (`src/services/sessions/retomarAnexos.ts`); `handleRetomarOriginais` (`App.tsx:2071-2084`) delega |

Ainda moram no App (viram tarefas T7–T11): montagem do run (`iniciarAgirReal`,
`App.tsx:1849-1945`); ouvintes e proteção anti-run-obsoleto (`criarOuvintesAgir`,
`App.tsx:1675-1848`, `usoPorChat` `App.tsx:470`, `agirAtivas` `App.tsx:521`,
`ordemCartao` `App.tsx:523`); `handleApprove` + timers (`App.tsx:1589-1622`,
`pendingResponseTimers` `App.tsx:525`, `completeChatRun` `App.tsx:944`); guardas de
`handleSend` e `handleRegenerate` (`App.tsx:2086-2160`, `regeneracoesPendentes`); decisões
de cartão (`decidirFerramenta` `App.tsx:1928`, `decidirAguardarComando` `App.tsx:1952`,
`decidirContinuar` `App.tsx:1986-2015`).

### O que a spec original já entregou tecnicamente (sem aceite humano)

Segundo `docs/03` e `docs/09` (não re-verificado nesta análise; ver seção 5):

- Revisão técnica inicial (04/12, branch `saneamento-arquitetural-2026-12-04`, base
  `6adc907`/`a165e8d`): E1–E4 executadas; 115 testes focados verdes; streaming 5/5;
  browser Windows 5199 com criação/F5/troca A→B→A/arquivamento passando.
- Revisão ampliada (04/12, HEAD `a165e8d`): Vitest completo 2796 passaram / 55 falharam /
  81 skipped; focados 30/30; Playwright 5199 inconclusivo 15/15 (seed não criou a lista).
- Reteste final (05/12, commit publicado `dd58b2b`): Playwright 5299 **15/15**
  (`sessao_01`, `sessao_02`, `sessao_04`); Vitest focado 61/61; Vitest completo 2798
  passaram / 56 falharam / 81 skipped (falhas classificadas como
  incompatibilidades/legados Windows/POSIX, `/bin/sh`, URI file:, fronteiras Lego,
  DEV/legados — não contadas como verdes).
- Revisão 2 (05/12, sobre `3715841`): P0 (seed Playwright) e P1 (Git landing/projeto/Chat,
  hidratação em `flushSync`, Parar por origem) fechados; Playwright 5311 15/15; Vitest
  focado 50/50; `/api/ports` 200.
- **A branch `saneamento-arquitetural-2026-12-04` não existe mais como ref neste
  clone** (nem local, nem em `origin` — `git branch -a` só lista `arena`; `git
  ls-remote --heads origin` não retorna a branch), **mas o conteúdo dela JÁ ESTÁ
  na `arena`**: verificado por `git merge-base --is-ancestor dd58b2b arena` e
  `a165e8d arena` — ambos os commits são ancestrais de `arena@f6edc17`, sem commit
  de merge no histórico (entrada por fast-forward ou rebase). O `dd58b2b` criou
  `useSessionCoordinator.ts` e cortou 146 linhas do `App.tsx`; esse código está
  presente em `f6edc17`. As extrações dessa rodada já estão integradas à arena.
  As fichas abaixo tratam dos resíduos e a homologação integrada continua pendente.

---

## 2. Tarefas restantes, em ordem

> As fichas mantêm as referências T1–T12 do diagnóstico. Execute T1/T2 como um único checkpoint. Siga com T3–T5. T6 é uma verificação de fronteira e só gera alteração se houver regra real no App. Execute T7/T8 como uma sequência coesa, com um único dono do registro, e integre T11 ao mesmo dono. T9 preserva o fluxo local de UI, separado dos cartões reais. T10 depende do coordenador de T7/T8. T12 fecha o recorte de criação e arquivamento.

### T1 — Extrair a apresentação da troca de sessão (`selectSession`)

- **Origem e destino.** Origem: `App.tsx:797-827` (`selectSession`), `App.tsx:879`
  (`markNestedChatRead`), `App.tsx:854-858` (`openSessionBeside`) e `App.tsx:868-885`
  (`closeVisibleSession`). Regra ainda no App: orquestração de apresentação ao trocar
  de sessão — descartar recursos do boot, fechar a landing, dispensar custom view,
  restaurar visibilidade de partes, ativar a aba do editor da sessão, `setMobilePane('chat')`,
  resetar a pilha de navegação (`resetForSessionSwitch`), marcar chat aninhado como lido.
  A decisão de estado já foi extraída: `activateSession` (`useSessionCoordinator.ts:91-101`),
  `activateChat` (`useSessionCoordinator.ts:104-108`), `activatePeerSession`
  (`useSessionCoordinator.ts:125-134`), `closeCoordinatorVisibleSession`
  (`useSessionCoordinator.ts:144-167`). Módulo que deve recebê-la: novo hook de
  apresentação em `src/shell/` (ex.: `useTrocaDeSessao`, vizinho de
  `useWorkbenchHistory.ts` e `useWorkbenchShortcuts.ts`), que recebe o coordenador e os
  efeitos de layout como portas injetadas — nunca importa estado do App. Interface que
  o App vai usar: `apresentarTrocaDeSessao({ sessionId, chatId?, origem })`, que executa
  guardas de UI, chama o coordenador e aplica os efeitos de apresentação; o App fica
  com `onSelectSession={apresentarTrocaDeSessao}` na `SessionSidebar` (`App.tsx:2590`),
  na lista mobile (`App.tsx:2815`) e na restauração de rota (`App.tsx:2507`).
- **Mudança exata.** Mover para o hook: (a) guarda de edição não salva via `editorFilesSaved`
  (o corpo da guarda vai para T2; aqui o hook só a consulta); (b) descarte de recursos do
  boot (`removeSessionResources(BOOT_SESSION_ID)`); (c) fechamento da landing e dispensa
  da custom view; (d) ativação da aba do editor (`activateEditorTab(preferredEditorTabForSession(...))`);
  (e) `setMobilePane('chat')` e reset da pilha de navegação, incluindo `openMobileLayer`
  (`App.tsx:829`) e Escape-como-back (`App.tsx:1245-1252`) como comportamento do hook.
  Permanece como composição no App: a renderização (sidebar, lista mobile, rota) e a
  injeção das portas (coordenador, layout, editor). Comportamentos a preservar: a troca
  é barrada com aviso quando há edição não salva e a landing está visível (`App.tsx:798`);
  trocar de sessão não restaura layout salvo da vizinha ao fechar um peer (R-030,
  promoção passiva em `App.tsx:868-885`); `markNestedChatRead` continua marcando o chat
  como lido sem colapsar o grid.
- **Prova.** Testes existentes: `src/__tests__/sessionRecovery.test.ts` (restauração da
  última ativa, fallback, A preservada com hidratação parcial atrasada, resposta stale
  ignorada, perfil vazio); `e2e/sessao_01_sessions_core.spec.ts` T3 (sessão ativa persiste
  após F5); `src/__tests__/sessionsList.test.ts`. **Lacuna específica:** nenhum teste
  unitário testa `selectSession` do App em si (grep por `selectSession` em `*.test.*`
  retorna zero) — a cobertura é indireta (hook + e2e). Incluir nesta tarefa um teste
  novo no nível do hook (troca com edição suja barrada; troca limpa aplica aba do editor
  + mobile + nav stack; fechar peer promove a vizinha sem restaurar layout — R-030).
  Comandos: `npm run typecheck`, `npm exec -- vitest run src/__tests__/sessionRecovery.test.ts src/__tests__/sessionsList.test.ts`, depois Playwright
  `sessao_01_sessions_core` no runner isolado (seção 4). Entrada: perfil descartável com
  sessões A (Chat privado) e B (projeto). Resultado esperado: typecheck 0; focados verdes;
  e2e T3 verde; o novo teste verde.
- **Ordem e conclusão.** Primeira tarefa; sem dependências. Critério para commit local e
  avançar: `selectSession` no App reduzido a uma chamada ao hook; `git diff --name-only`
  sem intocáveis; typecheck 0 + focados verdes. Parar se: a extração exigir mudar o
  comportamento visível da troca (ex.: ordem das abas, visibilidade de painéis) sem
  decisão do proprietário — nesse caso registrar e devolver para revisão. Reverter:
  `git revert <commit>` (um commit só para esta tarefa).

### T2 — Guarda de edição pendente, no mesmo checkpoint de T1

- **Origem e destino.** Origem: `App.tsx:789-795` (`editorFilesSaved` — lê
  `explorerModule.attach.getTabs(...).some(tab => tab.dirty)` e barra `selectSession` com
  aviso em `App.tsx:797`). Regra ainda no App: "aba suja impede a troca de sessão".
  O estado dirty mora no módulo (`modules/explorer-search/contract.ts:143`
  `AttachTab.dirty`, evento `editor.dirtyChanged:56`); a **decisão de barrar** mora no App.
  Destino: a mesma fronteira de navegação do shell usada em T1. A entrada informa a ação e consulta os grupos e abas do Explorer pela API pública. Não crie um helper no domínio para encapsular apenas um booleano. O App apresenta o aviso e preserva as condições específicas de cada ação.
- **Mudança exata.** Mover a regra (não a leitura): o App continua lendo o dirty do módulo
  e exibindo o aviso; a decisão "bloqueia / não bloqueia / qual motivo" sai do App.
  Permanece como composição no App: a chamada em `selectSession`/T1 e o aviso visível.
  Comportamentos a preservar: só barra quando a landing está visível e há edição não salva
  (`App.tsx:798`); a guarda NÃO se aplica ao fechamento de aba nativa suja (o dirty de aba
  nativa é exibido como ponto na faixa via `editor.dirtyChanged`, `App.tsx:303-306` — não
  inventar guarda nova ali); o diálogo Salvar/Não Salvar/Cancelar do fechamento de aba do
  módulo continua no CenterCodeEditor (não verificado nesta análise; não tocar).
- **Prova.** Testes existentes: `src/__tests__/faixaDeAbasProtecao.test.tsx` (browser tabs,
  restore após F5, chaves de storage); `src/shell/abas.test.ts`; `src/modules/explorer-search/__tests__/editorService.test.ts`.
  **Lacuna:** não há teste nominal "troca de sessão barrada com aba suja" — incluir teste
  unitário da função pura (suja → bloqueia com motivo; limpa → libera) e um teste no nível
  do hook T1 (troca barrada). Comandos: `npm run typecheck`,
  `npm exec -- vitest run src/__tests__/faixaDeAbasProtecao.test.tsx src/shell/abas.test.ts`.
  Resultado esperado: typecheck 0; focados verdes; novo teste verde.
- **Ordem e conclusão.** No mesmo checkpoint de T1. Critério para commit e avançar:
  nenhuma leitura de `tab.dirty` para decisão dentro do `App.tsx`; a decisão vive na função
  pura testada. Parar se: a extração exigir expor dirty do módulo por canal novo fora do
  contrato público (`contract.ts`) — nesse caso propor a extensão do contrato na revisão,
  não improvisar. Reverter: `git revert <commit>`.

**Casos obrigatórios adicionais.** Conferir todos os chamadores de `editorFilesSaved`: nova sessão, escolha e troca de pasta, primeiro envio, alteração do contexto da landing e retorno pelo histórico. Na troca de sessão pela lista ou histórico, preservar a condição de landing visível. Em nova sessão ou primeiro envio, manter as guardas próprias. A prova usa edição pendente em mais de um grupo e verifica que nenhuma aba é descartada.

### T3 — Extrair o roteamento do fechamento de aba (`closeEditorTab`)

- **Origem e destino.** Origem: `App.tsx:1269-1302` (`closeEditorTab`). Regra ainda no App:
  rotear o pedido por tipo de aba — abas do módulo → `attach.requestCloseTab`
  (`modules/explorer-search/contract.ts:175`, nunca `setEditorTabs` direto); abas nativas
  → hook do shell após a guarda `isTabCloseable` (R-081, `App.tsx:1297-1300`); sem corpo
  central montado, o pedido vira `console.warn` e **nada é descartado** (`App.tsx:1284-1291`,
  comportamento deliberado D148 §4/D147 §5). Módulo que deve recebê-la: `src/shell/`
  (ex.: `useFechamentoDeAba` ou extensão de `shell/abas.ts`), recebendo como portas o
  `attach` do módulo e o hook de abas nativas. Interface que o App vai usar:
  `fecharAba(id)` única, usada em todos os pontos que hoje chamam `closeEditorTab`.
- **Mudança exata.** Mover o roteamento e as guardas; o App fica com a chamada e com a
  renderização do aviso. Permanece como composição no App: a ligação do comando aos
  botões/menus. Comportamentos a preservar: o diálogo Salvar/Não Salvar/Cancelar continua
  no CenterCodeEditor; a guarda CannotClose (R-081) continua barrando o fechamento de aba
  nativa não-fechável; sem corpo central montado, nada é descartado e só há `console.warn`.
  Não mudar a máquina de abas (`shell/abas.ts`) — só o roteador.
- **Prova.** Testes existentes: `src/shell/abas.test.ts` (31 casos, sucessão MRU D144 §3.1),
  `src/shell/identidadeDaAba.test.ts` (22 casos), `src/__tests__/faixaDeAbasProtecao.test.tsx`,
  `src/shell/persistenciaNativas.test.ts`. **Lacuna:** verificar se há teste do caminho
  "sem corpo central montado → warn, nada descartado" — se não houver, incluir um teste
  nesse nível (o arquivo do diálogo não foi verificado nesta análise; confirmar antes).
  Comandos: `npm run typecheck`,
  `npm exec -- vitest run src/shell/abas.test.ts src/shell/identidadeDaAba.test.ts src/__tests__/faixaDeAbasProtecao.test.tsx`.
  Resultado esperado: typecheck 0; focados verdes.
- **Ordem e conclusão.** Independente de T1/T2 (mesma área, pode ser feita em paralelo por
  outra pessoa; commit separado). Critério para commit e avançar: `closeEditorTab` some do
  App (ou vira alias de uma linha ao shell, a declarar na revisão). Parar se: o roteamento
  exigir tocar na máquina de abas ou no diálogo do CenterCodeEditor. Reverter:
  `git revert <commit>`.

### T4 — Extrair os gates de split/abrir-ao-lado e a projeção de abas

- **Origem e destino.** Origem: `App.tsx:1066` (`motivoSemDivisao`), `App.tsx:1075`
  (`handleSplitEditor`), `App.tsx:1103` (`handleOpenToSide`), `App.tsx:1133`
  (`openEditorTab`), `App.tsx:1142` (`handleExplorerFileOpened`), `App.tsx:1166`
  (`openBrowser`), `App.tsx:1176` (`openSearch`), `App.tsx:1180` (`openDiff`), e a projeção
  `abasProjetadasDoModulo` (`App.tsx:618`) + `visibleEditorTabs` (`App.tsx:628`) + slots
  `codeEditorSlot`/`changesSlot` (`App.tsx:637,643`) + `setSessionContext` (`App.tsx:581-583`)
  + invalidação por eventos do módulo (`App.tsx:295-306`). Regra ainda no App: o gate
  (single-pane, módulo sem split) e a tradução id → uri; a fusão das abas do módulo com as
  nativas na faixa central. O mecanismo é do módulo (`attach.split`/`duplicateToSide`/`moveTab`,
  `contract.ts:197,204`). Módulo que deve recebê-la: `src/shell/` — um predicado de gate
  (ex.: `podeDividir({ singlePane, moduloTemSplit })`) e um hook de projeção (ex.:
  `useAbasVisiveis`, que funde abas do módulo + nativas e expõe os slots), com o App
  injetando single-pane e capacidades do módulo. Interface que o App vai usar:
  `podeDividir(...)` para habilitar/desabilitar os comandos e `abasVisiveis`/`slots` para
  renderizar.
- **Mudança exata.** Mover a avaliação do gate e a fusão; o App fica com os comandos
  (chamar `attach.split` etc. via portas) e a renderização. Comportamentos a preservar:
  semântica de split/duplicate/move do módulo; invalidação da projeção por
  `editor.dirtyChanged`/`editor.splitChanged`; `setSessionContext` por sessão ativa.
  Não tocar no `EditorArea.tsx` (intocável até 5.7) nem no core/server do Explorer (D98).
- **Prova.** Testes existentes: `src/modules/explorer-search/__tests__/editorService.test.ts` (21),
  `editorServiceViews.test.ts` (11), `editorServiceDiff.test.ts` (6), `centerSaveRouting.test.tsx` (12),
  `src/shell/viewLayout.test.ts` (5), `e2e/sessao_04_layout_controller.spec.ts`.
  Comandos: `npm run typecheck`,
  `npm exec -- vitest run src/modules/explorer-search/__tests__/editorService.test.ts src/modules/explorer-search/__tests__/editorServiceViews.test.ts src/shell/viewLayout.test.ts`.
  Resultado esperado: typecheck 0; focados verdes; `sessao_04` verde no runner isolado.
- **Ordem e conclusão.** Depois de T3 (mesma área; reutiliza o roteamento de abas). Critério
  para commit e avançar: as decisões de capacidade e a fusão têm dono claro no shell. Predicados de exibição e ligações de comandos podem ficar no App. Parar se: a fusão exigir estado novo compartilhado entre módulo e shell fora
  dos contratos públicos. Reverter: `git revert <commit>`.

### T5 — Extrair a instalação da sincronização de layout por sessão

- **Origem e destino.** Origem: `App.tsx:657` (`sessionLayouts` + `liveLayoutRef`) e
  `App.tsx:660-711` (instalação de `createLayoutSync` com `captureOutgoing`/`restoreIncoming`/
  `clearVisibleSessionState`, publicação via observables, `autorun`). A regra de
  captura/restaura **já** vive em `createLayoutSync` (`src/domain/sessionLayoutSync.ts:73`,
  `LayoutSyncHandle` com `setPreviousResource` e `dispose`); o que resta no App é a
  instalação/orquestração e o `setPreviousResource` em trocas passivas (criação/exclusão
  de sessão — `App.tsx:811`, `App.tsx:868-885`). Módulo que deve recebê-la: hook em
  `src/shell/` (ex.: `useSincronizacaoLayoutSessao`), que instala o sync uma vez, expõe o
  handle e o dispose; o App injeta inputs/efeitos como hoje. Interface que o App vai usar:
  `layoutSync.handle` (para `setPreviousResource` nas trocas passivas) — nada mais.
- **Mudança exata.** Mover a instalação e o ciclo de vida para o hook; o App fica com a
  injeção de inputs/efeitos e o uso do handle nas trocas passivas. Comportamentos a
  preservar: criar/excluir sessão **não** restaura layout salvo (o `setPreviousResource`
  antes da atualização do observable faz o autorun ver `previous === active` e não aplicar
  restore); troca de sessão restaura o layout salvo da sessão; dispose correto.
  Não tocar em `shell/layoutState.ts` (persistência) além do necessário.
- **Prova.** Testes existentes: `src/__tests__/sessionLayoutSync.test.ts` (capture/restore por
  sessão, multi-sessão, dispose), `src/__tests__/sessionLayout.test.ts`,
  `src/__tests__/layoutPersistence.test.ts`, `e2e/sessao_04_layout_controller.spec.ts`.
  Comandos: `npm run typecheck`,
  `npm exec -- vitest run src/__tests__/sessionLayoutSync.test.ts src/__tests__/sessionLayout.test.ts`.
  Resultado esperado: typecheck 0; focados verdes; `sessao_04` verde.
- **Ordem e conclusão.** Independente de T1–T4. Critério para commit e avançar: nenhuma
  chamada a `createLayoutSync` no App; o hook é o único instalador. Parar se: a extração
  mudar quando o restore acontece (ex.: restore passando a ocorrer na criação de sessão).
  Reverter: `git revert <commit>`.

### T6 — Conferir a fronteira de visibilidade e preservar o terminal

- **Origem e destino.** Origem: `App.tsx:216` (`terminalVisible`), `App.tsx:501`
  (`editorHidden`), `sidebarVisible`/`auxiliaryVisible` via `useLayoutState`
  (`App.tsx:221-239`), efeito de persistência (`App.tsx:749-752`, `saveLayoutState`),
  `handleToggleEditorHidden` (`App.tsx:1227`), `revealEditor` (`App.tsx:1233`), render do
  Views Panel e do terminal (`App.tsx:2739-2761`). Regra ainda no App: os booleanos de
  visibilidade e sua persistência. Módulo que deve recebê-la: `src/shell/layoutState.ts`
  (que já é dono do layout persistido) — estender com visibilidade de painéis — ou um
  hook `usePaineisVisiveis` em `src/shell/`. Interface que o App vai usar:
  `paineis = { terminalVisible, editorHidden, sidebarVisible, auxiliaryVisible, alternar(...) }`;
  o App fica com a renderização e a ligação aos botões.
- **Mudança exata.** Preserve booleanos locais de apresentação, a chave de montagem e o render do TerminalPanel. Extraia apenas decisões de persistência ou sincronização de visibilidade que ainda estejam duplicadas ou sem dono. Nesse caso, estenda o dono já existente no shell. Confira que ocultar e reabrir conserva sessão e histórico, que excluir a sessão ativa mantém seu efeito de visibilidade e que abrir terminal por Changes continua funcionando. PTY, componentes do terminal e seu ciclo de vida ficam intactos.
- **Prova.** Testes existentes: `src/shell/viewLayout.test.ts`,
  `src/__tests__/mobileLayout.test.ts`, `e2e/sessao_04_layout_controller.spec.ts`,
  `e2e/sessao_03_layout.spec.ts`. **Lacuna:** confirmar se há teste de que alternar a
  visibilidade não remonta o `TerminalPanel` (estabilidade da chave D60) — se não houver,
  incluir um teste nesse nível. Comandos: `npm run typecheck`,
  `npm exec -- vitest run src/shell/viewLayout.test.ts src/__tests__/mobileLayout.test.ts`.
  Resultado esperado: typecheck 0; focados verdes; `sessao_03`/`sessao_04` verdes.
- **Ordem e conclusão.** Independente de T1–T5. Critério para commit e avançar: prova de preservação da montagem e um dono claro para preferências persistidas. Se os booleanos restantes forem apenas composição, encerre a ficha com a evidência, sem mudar o código. Parar se: qualquer
  mudança tocar o componente do terminal ou o ciclo de vida das PTYs. Reverter:
  `git revert <commit>`.

### T7 — Extrair a montagem do run (`iniciarAgirReal`)

**Pré-condição para começar T7/T8.** Escreva e rode na base, antes de extrair o
registro ou os ouvintes, um teste determinístico pela interface do Workbench com
transporte simulado e controlável. Inicie A, substitua por B na **mesma sessão e no
mesmo chat** e, somente depois de B estar registrada, entregue um evento final
tardio de A. Parametrize o caso para conclusão, erro e teto. Confira que o evento
de A preserva o controle e a resposta de B e que **Parar** ainda cancela B. Mantenha
a mesma asserção de comportamento antes e depois da extração.

Registre o resultado da base. Se falhar, mantenha a reprodução e corrija a falha
em um commit separado, com o teste passando, antes de migrar a montagem e os
ouvintes. Se passar, registre a prova e use o teste como regressão durante a
refatoração.

- **Origem e destino.** Origem: `App.tsx:1849-1945` (`iniciarAgirReal`) + estado
  `agirAtivas: Map<runKey, ControleAgir>` (`App.tsx:521`) + `runKey = ${sessionId}:${chatId}`
  e `fluxo = ${sessionId}:${chatId}:${responseId}` (`App.tsx:1876`). Regra ainda no App:
  montar o run — resolver modo/permissão (`App.tsx:1866-1874`, default `'manual'`),
  abortar o run anterior em voo (`App.tsx:1863`), `prepararExecucaoAgir`
  (`src/bairros/2-inteligencia/casas/agir/ui/client/preparacao.ts:32`), proxy `ControleAgir`
  com cancelamento-antes-do-início (`App.tsx:1885-1900`). O transporte já está fora:
  `enviarAgir`/`continuarAgir` (`api.ts:265,282`), `abrirFio` (`api.ts:186`), identidade
  via headers (`api.ts:254-258`). Módulo que deve recebê-la: novo serviço em
  `src/services/sessions/` (ex.: `execucaoDeConversa.ts`), seguindo o precedente de
  `pararExecucoes.ts` e `retomarAnexos.ts` — a execução é por sessão/chat, não da casa
  Agir (que é transporte; ver decisão D-C). Interface que o App vai usar:
  `executarConversa({ sessionId, chatId, texto, modelo, modo, permissao, portas })`,
  onde `portas` injeta o que hoje é App-local (aplicar chunk/mensagem na sessão, medir
  contexto, registrar checkpoint) no mesmo padrão de portas de `primeiroEnvio.ts`;
  registra e possui o controle. O App recebe comandos e projeções, incluindo o necessário para renderizar a execução.
- **Mudança exata.** Mover a montagem (runKey/fluxo, resolução de modo/permissão, abortar
  run anterior, proxy de cancelamento) para o serviço; os ouvintes vão para T8.
  Permanece como composição no App: chamar `executarConversa` a partir de `handleSend`/
  `handleRegenerate` e receber estados para a interface. O App não mantém um segundo registro. Comportamentos a preservar:
  `runKey`/`fluxo` como chaves de identidade (o servidor emite `runId`/`generation` nos
  headers e a casa Agir guarda; o App só transporta — `App.tsx:1946,1972`); abortar o run
  anterior do mesmo runKey antes de iniciar o novo; modo/permissão resolvidos como hoje
  (default `'manual'`); **D121 e permissões no servidor intocados**; o primeiro envio
  continua com ACK de publicação antes do efeito remoto (`esperarPublicacao`).
- **Prova.** Testes existentes: `src/__tests__/chatStreamingFatia09.test.tsx`,
  `src/bairros/2-inteligencia/casas/agir/__tests__/agir.test.ts` (loop `rodarAgir`),
  `src/bairros/2-inteligencia/casas/agir/__tests__/rotas.test.ts`,
  `src/services/sessions/pararExecucoes.test.ts`. **Lacuna específica:** o cenário "resultado
  de A chega enquanto B está aberta e aparece uma única vez em A, inclusive após F5" não
  tem teste nominal localizado — incluir um teste novo nesse nível (serviço + guardas de
  contexto), com provedor simulado controlável para atrasar a resposta. Comandos:
  `npm run typecheck`,
  `npm exec -- vitest run src/__tests__/chatStreamingFatia09.test.tsx src/bairros/2-inteligencia/casas/agir/__tests__/agir.test.ts src/services/sessions/pararExecucoes.test.ts`,
  depois Playwright `conversa_fatia09` + `agir_fatia10` no runner isolado.
  Resultado esperado: typecheck 0; focados verdes; e2e verdes; novo teste verde.
- **Ordem e conclusão.** Depois de T1/T2. T7/T8 usam o mesmo dono durante e depois da extração. É a maior tarefa; se
  ficar grande demais para um commit, dividir em dois commits (montagem, depois portas)
  e registrar na revisão. Critério para commit e avançar: `iniciarAgirReal` some do App;
  o serviço é o único montador de run; o novo teste de A→B existe e passa. Parar se: a
  extração exigir mudar a identidade do run (`runKey`/`fluxo`) ou o contrato de envio da
  MM-I. Reverter: `git revert <commit>` (ou os dois commits da série, em ordem inversa).

**Contrato obrigatório do registro.** O coordenador cliente em `services/sessions/execucaoDeConversa.ts` vive pela instância do Workbench e possui um único mapa de controles. Registra o controle antes da preparação assíncrona. Iniciar, Parar, Continuar, a resposta aos cartões e a limpeza de sessão consultam o mesmo registro por portas explícitas. Mantenha cancelamento antes de abrir o transporte, ACK antes de efeito remoto e revalidação no servidor. A identidade local diferencia tentativas no mesmo chat. A identidade emitida pelo servidor continua sendo a usada para cancelar e autorizar ferramentas.

### T8 — Extrair ouvintes e proteção anti-run-obsoleto

- **Origem e destino.** Origem: `App.tsx:1675-1848` (`criarOuvintesAgir`: `onChunk`,
  `onContextUsage`, `onMemoryStatus`, `onCheckpointInvalido`, `onVisionAccepted`,
  `onVisaoResultado`, `onMediadosResultado`, `onOriginaisResultado`), `usoPorChat`
  (`App.tsx:470`, `Symbol()` de execução por runKey como guarda anti-obsoleto,
  `App.tsx:1679-1685`), `mexerFerramentas` (`App.tsx:1642`) e `mexerContinuar`
  (`App.tsx:1660`, ambos `updateSession`), `ordemCartao` (`App.tsx:523`).
  Módulo que deve recebê-la: o mesmo serviço de T7 (`services/sessions/execucaoDeConversa.ts`)
  ou um hook vizinho, recebendo como portas as aplicações na sessão. Interface que o App
  vai usar: o serviço anexa os ouvintes ao run e devolve as atualizações via portas; o App
  não conhece `Symbol()` nem `ordemCartao`.
- **Mudança exata.** Mover ouvintes + guarda de obsolescência + ordenação de cartões; o App
  fica com a renderização dos cartões e do uso de contexto (`usoPorChat` como leitura vira
  projeção do serviço). Comportamentos a preservar: run obsoleto não escreve na sessão
  errada (guarda por `Symbol()`); ordem dos cartões preservada; eventos de visão/mediados/
  originais/checkpoint continuam chegando; contratos de envio da MM-I preservados.
- **Prova.** Testes existentes: `chatStreamingFatia09.test.tsx` (§3.2/§3.9 bolha e modelo
  efetivo, §3.7 fio sem `done`, §3.4 Parar com parcial),
  `src/bairros/2-inteligencia/casas/agir/__tests__/autorizacaoMultimodal.test.ts`,
  `src/services/sessions/envioVisaoReenvio.test.ts`, `retomarAnexos.test.ts`.
  **Lacuna:** reproduzir primeiro na base a substituição no mesmo chat. A guarda por símbolo hoje protege a medição de contexto. Os eventos de final, erro e teto removem a entrada pela chave do chat. Isso é um risco verificado por leitura, ainda sem reprodução automatizada.
  Comandos: `npm run typecheck`,
  `npm exec -- vitest run src/__tests__/chatStreamingFatia09.test.tsx src/bairros/2-inteligencia/casas/agir/__tests__/autorizacaoMultimodal.test.ts`.
  Resultado esperado: typecheck 0; focados verdes.
- **Ordem e conclusão.** Depois de T7 (mesmo serviço). Critério para commit e avançar:
  `criarOuvintesAgir`/`mexerFerramentas`/`mexerContinuar` fora do App; o teste de descarte
  de run obsoleto passa. Parar se: a extração mudar a ordem ou o conteúdo dos cartões.
  Reverter: `git revert <commit>`.

**Prova de concorrência que bloqueia o avanço.** Reexecute o teste de substituição
exigido antes de T7. Cubra também chunks e eventos de mídia atrasados, cancelamento
enquanto se prepara o transporte e dois chats distintos com troca de seleção.
Rode os focados da ficha e registre o resultado na matriz.

### T9 — Preservar o fluxo local de aprovação e seus timers (`handleApprove`)

- **Origem e destino.** Origem: `App.tsx:1589-1622` (`handleApprove`) + `pendingResponseTimers`
  (`App.tsx:525`) + `completeChatRun` (`App.tsx:944`). Regra ainda no App: aprovar é
  local — limpa o `approval` da sessão/chat, marca `working`, `setApproved(true)` por
  1800 ms, agenda `completeChatRun` após 4600 ms. **Não chama o servidor.** Esse fluxo local não é o caminho real dos botões Permitir e Negar para ferramentas. Módulo que
  deve recebê-la: o serviço de execução de T7 (máquina de estados aprovar → concluir) ou
  um hook `useAprovacaoExecucao` em `src/services/sessions/`. Interface que o App vai usar:
  `aprovarExecucao({ sessionId, chatId })`; o App fica com `onApprove` ligado no Chat
  (`App.tsx:2303`) e na lista de sessões (`App.tsx:2607`).
- **Mudança exata.** Mantenha o sinal visual de aprovação e seu timer de 1800 ms no dono da apresentação. Só mova o timer de conclusão de 4600 ms e a transição local se estiverem misturados com a posse do ciclo de execução. Preserve a defesa contra timer duplicado, os alvos por sessão/chat e os pontos de limpeza já existentes, incluindo Parar, arquivar e excluir. Trocar a conversa visível não deve ganhar uma nova regra de limpeza. O fluxo local continua separado de T11.
- **Prova.** Testes existentes: `src/__tests__/App.test.tsx` (70 casos, inclui aprovar ação,
  Parar, regenerar); `src/__tests__/appRuntime.test.ts`. **Lacuna:** teste unitário dedicado
  aos timers (aprovar → working → concluído após 4600 ms; aprovar duas vezes não duplica
  o timer) — incluir com timers falsos do Vitest. Comandos: `npm run typecheck`,
  `npm exec -- vitest run src/__tests__/App.test.tsx`. Resultado esperado: typecheck 0;
  App.test.tsx verde; novo teste verde.
- **Ordem e conclusão.** Depois de T7 (usa o serviço de execução). Critério para commit e
  avançar: separação do fluxo local e dos cartões do servidor comprovada, com timers testados. Um handler de ligação pode ficar no App. Parar se: a extração mudar os
  tempos ou passar a chamar o servidor no aprovar. Reverter: `git revert <commit>`.

### T10 — Extrair guardas de envio e regeneração (`handleSend`, `handleRegenerate`)

- **Origem e destino.** Origem: `App.tsx:2020-2064` (`handleSend`) e `App.tsx:2086-2160`
  (`handleRegenerate`, com `regeneracoesPendentes: Set<runKey>`). Regra ainda no App:
  guardas de contexto inline — barra envio se `excluindo` ou `persistence.possuiPendencia`,
  época de navegação (`navegacaoEnvio`, `App.tsx:600-606`), sessão/chat ativos, modelo/modo,
  ausência de run ativa (`contextoOriginais`/`contextoAntesPublicar`, `App.tsx:2045-2061`);
  na regeneração, assinatura de contexto + `contextoAtual()`, diálogo de confirmação para
  reenvio mediado. O envio em si já está fora (`enviarComAnexos`). Módulo que deve recebê-la:
  função pura em `src/domain/` (ex.: `podeEnviar({ excluindo, temPendencia, epoca, ... })`)
  para as guardas de `handleSend`, e o serviço de execução de T7 para a regeneração.
  Interface que o App vai usar: `podeEnviar(...)` antes de delegar a `enviarComAnexos`;
  `regenerar({ chatId, messageId })` no serviço.
- **Mudança exata.** Mover as guardas para a função pura + serviço; o App fica com a
  chamada e a renderização do diálogo de confirmação. Comportamentos a preservar:
  `esperarPublicacao` (ACK antes do run); assinatura de contexto na regeneração; diálogo
  de confirmação do reenvio mediado; origem e contexto válidos em cada fronteira assíncrona. A troca durante a confirmação invalida a tentativa. Após iniciar a regeneração, trocar de conversa conserva o resultado na origem.
- **Prova.** Testes existentes: `src/__tests__/c3aSend.test.tsx`, `src/__tests__/chatStreamingFatia09.test.tsx`,
  `src/__tests__/App.test.tsx` (regenerar/feedback). **Lacuna:** dois testes separados. Com confirmação ainda pendente, trocar de sessão ou chat e aceitar tarde: nenhum transporte começa, nenhuma resposta é alterada e a tarefa anterior fica preservada. Após iniciar a regeneração em A, abrir B e concluir A: só A recebe o resultado e mantém a projeção após F5. Use anexo sintético com recibo para cobrir o reenvio mediado. Comandos: `npm run typecheck`,
  `npm exec -- vitest run src/__tests__/c3aSend.test.tsx src/__tests__/chatStreamingFatia09.test.tsx`.
  Resultado esperado: typecheck 0; focados verdes; novo teste verde.
- **Ordem e conclusão.** Depois de T7/T9. Critério para commit e avançar: nenhuma guarda de
  envio inline no App; regeneração delegada. Parar se: a extração mudar quando o envio é
  barrado ou a conversa-alvo da regeneração. Reverter: `git revert <commit>`.

**Contrato.** A aplicação deve ler o contexto atual após cada espera assíncrona. Preserve época de navegação, conversa, modelo, modo, histórico e destino. O App pode exibir o diálogo. O coordenador decide a validade do aceite e registra a execução quando admitida.

### T11 — Extrair as decisões de cartão (`decidirFerramenta`, `decidirAguardarComando`, `decidirContinuar`)

- **Origem e destino.** Origem: `App.tsx:1928-1950` (`decidirFerramenta`), `App.tsx:1952`
  (`decidirAguardarComando`), `App.tsx:1986-2015` (`decidirContinuar`). Regra ainda no App:
  marcar `executando`, chamar `responderAprovacao` (`api.ts:311`, `POST /api/agir/aprovar`
  com identidade), marcar `expirado` quando a resposta é `false` ou o fluxo morreu (409);
  `decidirContinuar` reabre via `continuarAgir` no **mesmo fluxo**. Destino: o coordenador de T7/T8. A Casa Agir conserva os métodos de transporte e a validação do servidor. O App fica com `onDecidirFerramenta`/`onDecidirAguardarComando`/`onDecidirContinuar`
  como wiring. Interface que o App vai usar: `decidirCartao({ sessionId, chatId, messageId, ferramentaId, decisao })`.
- **Mudança exata.** O coordenador atualiza o cartão e chama o cliente. O App conecta os
  callbacks. A resposta booleana `false` expira o cartão de ferramenta ou espera. Na
  retomada, o evento com código `fluxo` aciona `aoFluxoMorto` e expira o cartão de
  continuação. Continuar reabre o transporte e registra o novo controle local para
  a mesma bolha e chave de fluxo. Preserve a validação de permissões no servidor.
- **Prova.** Testes existentes: `src/bairros/2-inteligencia/casas/agir/__tests__/rotas.test.ts`
  (92 casos, inclui F5-A e Fatia 11), `chatExecucao.test.ts` (4 casos),
  `src/__tests__/App.test.tsx` (aprovar ação). Comandos: `npm run typecheck`,
  `npm exec -- vitest run src/bairros/2-inteligencia/casas/agir/__tests__/rotas.test.ts src/bairros/2-inteligencia/casas/agir/__tests__/chatExecucao.test.ts`.
  Resultado esperado: typecheck 0; focados verdes.
- **Ordem e conclusão.** Depois de T7/T8, usando o mesmo registro.
  Critério para commit e avançar: as três decisões no coordenador, com testes de retorno
  falso e de fluxo expirado. Parar se: a extração mudar o fluxo reutilizado no continuar
  ou a semântica do expirar. Reverter: `git revert <commit>`.

**Prova adicional.** Use o mesmo registro de T7/T8 e verifique aprovação e recusa com a identidade correta, retorno `false` e retomada em fluxo expirado. Distingua falha de `responderAprovacao` ou `responderAguardarComando` (retorno booleano) do código `fluxo` recebido pelo ouvinte da retomada. O botão de decisão local de T9 não participa destes testes.

### T12 — Fechar criação e arquivamento; excluir só como regressão

- **Origem e destino.** Origem: `handleNewSession` (`App.tsx:1304-1313`),
  `handleLandingSubmit` (`App.tsx:1411-1463`, pré-condições de UI),
  `abrirSessaoCriada` (`App.tsx:1397-1410`, efeitos de layout),
  `handleToggleArchived` (`App.tsx:1465-1480`, limpeza de recursos ao arquivar a ativa),
  `handleDelete` (`App.tsx:1510-1540`), `concluirExclusaoLocal` (`App.tsx:1541-1573`),
  `retomarLimpezaExclusao` (`App.tsx:1576-1589`), estado de UI `excluindo`/`falhasExclusao`
  (`App.tsx:171-172`). As decisões já estão extraídas (seção 1, recorte 2); o resíduo é
  (a) pré-condições visíveis da landing e (b) limpeza de recursos de UI
  (`clearPendingTimersForSession`, `removeSessionResources`, `setTerminalVisible(false)`).
  Destino: as pré-condições de envio vão para `useLandingSubmission`
  (`src/hooks/useLandingSubmission.ts`) e o coordenador de sessões mantém as transições. A limpeza de recursos conserva os donos já definidos: shell para abas e layout, coordenador de T7 para execução e timers. O App compõe essas chamadas sem duplicar regra.
- **Mudança exata.** Mover pré-condições e limpeza; o App fica com a renderização da landing
  e dos avisos. **Exclusão: nenhuma mudança na lógica de exclusão** — só a limpeza de
  recursos ao redor dela; a spec original manda conservar a implementação atual e qualquer
  mudança futura de Lixeira requer escopo próprio. Comportamentos a preservar: sessão só
  existe no primeiro envio; erro em publicar preserva a identidade para retry; arquivar a
  sessão ativa limpa timers/recursos e resolve a aba visível; exclusão usa o mecanismo
  atual com ACK e revisão confirmada.
- **Prova.** Testes existentes: `src/__tests__/c2PrimeiroEnvio.test.tsx` (T06 ordem
  validar→criar→persistir→publicar; erro em publicar preserva identidade; T04 um clique =
  uma tentativa), `src/__tests__/sessionsManagement.test.ts`,
  `src/__tests__/SessionLanding.test.tsx`, `e2e/sessao_01_sessions_core.spec.ts` T2,
  `e2e/excluir_fatia12.spec.ts` (regressão de exclusão — **só em conversa descartável**).
  **Lacunas:** (a) sem teste dedicado ao lock de tentativa da landing sob remount
  (cobertura indireta em `c2PrimeiroEnvio.test.tsx` T04); (b) sem cenário e2e de
  arquivar/des arquivar + F5 com histórico e anexo (cobertura unitária em
  `sessionsManagement.test.ts:124`). Incluir os dois. Comandos: `npm run typecheck`,
  `npm exec -- vitest run src/__tests__/c2PrimeiroEnvio.test.tsx src/__tests__/sessionsManagement.test.ts src/__tests__/SessionLanding.test.tsx`,
  depois Playwright `sessao_01` + `excluir_fatia12` no runner isolado.
  Resultado esperado: typecheck 0; focados verdes; e2e verdes; novos testes verdes.
- **Ordem e conclusão.** Última tarefa, por tocar código adjacente à exclusão. Critério para
  commit e avançar: pré-condições e limpeza fora do App; regressão de exclusão verde em
  conversa descartável; exclusões pendentes reais do proprietário intocadas. Parar se:
  qualquer mudança tocar a lógica de exclusão/Lixeira ou dados reais. Reverter:
  `git revert <commit>`.

---

## 3. Decisões fechadas na revisão

- **Base.** O commit `dd58b2b` é ancestral de `f6edc17`. Continue na branch `arena` ou descendente compatível. Revalide os símbolos se a base tiver avançado.
- **Composição.** O App pode montar a interface, mostrar avisos, injetar portas e manter predicados visuais. A prova é a tabela de responsabilidades antes/depois e os testes do comportamento. Nenhum teste deve usar contagem de linhas, banir condicionais ou exigir que um único wrapper de interface desapareça.
- **Registro.** O coordenador cliente de execução em `services/sessions/` é dono dos controles. A Casa Agir conserva transporte e validação. T7, T8 e T11 usam essa mesma fronteira.
- **F5.** Cartões pendentes já expiram na hidratação principal. Para sessão persistida em `working` sem execução recuperável, faça teste de caracterização no caminho principal antes de abrir tarefa. Se reproduzir falha, descreva a fronteira e o efeito antes de propor correção. A função que saneia cópias locais não deve ser aplicada indiscriminadamente ao histórico persistido.

## 4. Bateria integrada para homologação no Windows (roteiro manual)

> Separar o que é teste automatizado (seção 5) do que é homologação humana. Rodar no
> Windows real, perfil de teste descartável, pasta descartável com dois arquivos de texto,
> um Chat privado e uma conversa de projeto, provedor `meu-pool-4001` no perfil de teste.
> **Porta 5174 e perfil do proprietário fora da bateria** (spec original).
> Servidor de preview isolado em porta dedicada. Use um simulador controlável para concorrência, confirmação demorada ou falha de conexão. O provedor real é uma prova complementar, com perfil e arquivos sintéticos autorizados.

### Parte A — Os quatro passos do saneamento (docs/08, roteiro vigente)

1. **Trocar de conversa e recarregar.** Escrever "mensagem A" no Chat privado e
   "mensagem B" no projeto; alternar, deixar B aberta, F5 — B continua aberta com sua
   mensagem e sua pasta no Explorer; voltar para A e conferir o histórico de A.
2. **Arquivar e trazer de volta.** Anexar um arquivo de teste em B; arquivar B,
   encontrá-la em **Arquivadas**, desarquivar, F5 — B volta à lista com mensagens e anexo.
3. **Abas e terminal.** Abrir os dois arquivos, alternar as abas, editar um arquivo;
   tentar fechar sua última aba sem salvar — o editor deve proteger a edição pendente;
   ocultar e reabrir o terminal e conferir se sessão e histórico voltaram.
4. **Botão Parar.** Com um provedor no perfil de teste, iniciar uma resposta em dois chats
   da mesma sessão; apertar **Parar** em um — só esse chat é interrompido e o outro conclui.

Fecho: se os quatro passarem, registrar **"Homologo os quatro passos"**; se algo falhar,
anotar o número do passo e o que apareceu; sem provedor, registrar os passos 1–3 e manter
o 4 pendente.

### Parte B — Provas de concorrência e execução (Entrega 4, manual)

5. **Resultado atrasado entre conversas.** Em A, iniciar uma tarefa sintética com resultado
   atrasado; mudar para B, enviar outra mensagem; soltar o resultado de A com B aberta —
   marcador, cartões e resultado de A aparecem **uma única vez** no histórico de A,
   inclusive após F5. Repetir com dois chats na mesma sessão.
6. **Cancelamento seletivo.** Rodada com execução pendente em cada chat; interromper uma —
   conferir o alvo do cancelamento e a conclusão da outra.
7. **Manual e Permitir tudo.** Manual com aprovação, negativa, expiração e decisão tardia;
   Permitir tudo escolhido na landing para uma leitura elegível; verificar a decisão
   efetiva no servidor. Em Manual, criar/escrever pedem cartão (D121 corrigido, `44ca60e`).
8. **Queda e reinício durante execução.** Queda de conexão, F5 e reinício durante execução,
   com os estados de recuperação já previstos; interrupção técnica aparece com seu motivo.
9. **Cartões após F5.** Deixar um cartão `aguardando` pendente e apertar F5 — o cartão deve
   aparecer como `expirado`, nunca clicável (FATIA 10 C4, `services/agir/sanar.ts`).
10. **Mensagem simples, imagem com recibo e regeneração** na conversa correta.

### Parte C — Regressão de exclusão (só em conversa descartável)

11. Excluir uma conversa descartável com o Explorer aberto e conferir o item na Lixeira e a
    preservação da vizinha. **Exclusões pendentes reais do proprietário intocadas.**

### Parte D — Abas e painéis com IA desligada (Entrega 3, manual)

12. Com a IA desligada: abrir dois arquivos, fixar uma aba, alternar, dividir o editor,
    modificar arquivo em área descartável e tentar fechar a última vista com edição
    pendente — a proteção existente deve funcionar. Ocultar/reabrir painel, trocar de
    conversa e voltar; conferir conteúdo de cada aba e restauração de preferências conforme
    a linha de base, inclusive após F5. Navegação em janela estreita; alternar a
    visibilidade do terminal preservando a sessão do terminal.

---

## 5. Testes: executados nesta etapa × mandados pela SPEC

### 5.1 EFETIVAMENTE EXECUTADOS por esta análise (resultado real)

| Verificação | Comando / método | Resultado real |
|---|---|---|
| Diff spec original × docs/06 | `diff` após normalizar marcadores de título | Idênticos; só muda a profundidade dos títulos |
| Existência de `CONTINUACAO.md` | busca nos clones do agente original e conferência posterior do Codex | Ausente nos clones daquele agente. O rascunho existia localmente e foi publicado depois. |
| `sanarCartoesAposF5` no caminho de hidratação | leitura de `useSessionCoordinator.ts:200-245` e `services/agir/sanar.ts` | Aplicado na linha 212; cartões `aguardando` → `expirado`; teste em `services/agir/sanar.test.ts` |
| Linhas-chave do App e símbolos citados | grep em `App.tsx` e módulos | Confirmados (ex.: `selectSession:797`, `iniciarAgirReal:1849`, `closeEditorTab:1269`, `createLayoutSync` em `domain/sessionLayoutSync.ts:73`) |
| `npm run typecheck` | `cd platform/apps/workbench-v2 && npm run typecheck` | **Não executou o `tsc`**: bloqueado no `pretypecheck` — Node 24.22.1 nesta VM vs 26.13.0 exigido (`platform/runtime.json`); erro em ~1,1 s |
| Suites Vitest focadas | tentativa de execução | **Não executadas**: `node_modules/` não existe em `platform/apps/workbench-v2/`; nada foi instalado (fora do escopo de somente-leitura) |

**Análise original:** a VM do outro agente não concluiu testes automatizados.

**Revisão do Codex:** na base `f6edc17`, 31/31 testes passaram no Windows com Node 26.13.0 nas suítes `sessionRecovery`, `sessionLayoutSync`, `pararExecucoes`, `sanar` e `chatStreamingFatia09`. O streaming reportou avisos da fixture de canvas e da descoberta de raiz. Esta prova cobre a base. As novas regressões e a homologação integrada permanecem pendentes.

### 5.2 Mandados pela SPEC (não executados nesta etapa — para o Nemotron)

**Por entrega (spec original, "Como executar e julgar os testes"):**

| Entrega | Vitest (focado) | Playwright |
|---|---|---|
| E1 | `sessionState.test.ts`, `sessionsList.test.ts`, `sessionRecovery.test.ts`, `useSessionPersistenceConfirmacao.test.tsx` | `sessao_01_sessions_core.spec.ts`, `sessao_02_sessions_list.spec.ts` |
| E2 | + `sessionsManagement.test.ts`, `SessionLanding.test.tsx` | `sessao_01` |
| E3 | `sessionLayoutSync.test.ts`, `faixaDeAbasProtecao.test.tsx`, `mobileLayout.test.ts` | `sessao_04_layout_controller.spec.ts` |
| E4 | `chatStreamingFatia09.test.tsx`, `pararExecucoes.test.ts`, `chatExecucao.test.ts`, `autorizacaoMultimodal.test.ts` | `conversa_fatia09.spec.ts`, `agir_fatia10.spec.ts` |

**Critérios adicionais.** Os testes de comportamento novos estão nas fichas da seção 2.
A tabela de responsabilidades, a inspeção do diff e os testes dos contratos comprovam a
extração. Não use um teste que procure palavras ou condicione o aceite à contagem de linhas.

**Ao final de cada entrega:** suíte unitária completa no ambiente isolado, comparando
falhas/skips nominalmente com a base; `npm run typecheck` (0 erros), `npm run build`,
lint dos arquivos alterados (`npm exec -- eslint <arquivos>`); Playwright no runner
isolado com `playwright.config.ts` configurada para o mesmo servidor descartável e
isolamento provado pelo desafio do perfil antes de registrar fixtures; build antes
dos E2E, em sequência; repetir na versão
integrada os quatro fluxos, recuperação de dados antigos e verificações de
isolamento/permissões.

**Placares citados em `docs/09` (não medidos aqui):** reteste final 05/12 — Playwright
15/15 em 5299, Vitest focado 61/61, Vitest completo 2798 passaram / 56 falharam / 81
skipped; revisão 2 — Playwright 5311 15/15, Vitest focado 50/50; Agir (regressão 05/12) —
204 aprovados de 209 (5 falhos de fixtures Fatia 13 com `/bin/sh`, preexistentes na base
`c82127b`).

### Comandos por ambiente

- **Windows, build e Vitest:** na raiz do repositório, use `.\iniciar.cmd build`. No diretório do Workbench com o runtime oficial ativo, use `npm run typecheck`, `npm exec -- eslint <arquivos>` e `npm test -- <arquivos-de-teste>`. O checkout Windows da revisão já tinha Node 26.13.0 e npm 11.20.0.
- **Windows, preview de produção:** `.\platform\scripts\preview-isolado.ps1 -Port 5386` executa a suíte `e2e/agir_producao.spec.ts`. O lançador atual fixa essa suíte. A opção `-Grep` só filtra casos dela. Para as suítes de sessão e layout, prepare o runner de Windows seguindo o canônico 09: servidor separado em loopback, perfil descartável, o mesmo `AGENTE_WINDOW_DATA_DIR` e token de prova `AGENTE_WINDOW_E2E_TOKEN` em ambos os processos, `PLAYWRIGHT_BASE_URL` apontando para a porta dedicada e prova do perfil antes do primeiro POST. No diretório do Workbench rode `npm exec -- playwright test e2e/sessao_01_sessions_core.spec.ts e2e/sessao_02_sessions_list.spec.ts e2e/sessao_04_layout_controller.spec.ts --workers=1`. Registre comando efetivo, porta e prova do perfil.
- **Linux:** use `platform/scripts/e2e-isolado.sh` conforme 09. `agir_fatia10.spec.ts` contém caminho POSIX fixo e cabeçalho Origin na porta de uso diário. `conversa_fatia09.spec.ts` exige fixture de provedor. Verifique cada contrato antes de incluir essas suítes. Sem adaptação comprovada, use as provas portáveis para o mesmo comportamento e registre a suíte legada fora da rodada. Jamais aponte uma suíte de escrita ou exclusão para a porta 5174 ou o perfil do proprietário.

## 6. Regras de execução para o Nemotron

1. **Base primeiro:** a ancestralidade de `dd58b2b` em `arena@f6edc17` foi confirmada. Registrar branch/SHA/alterações
   locais/SO/runtime de `platform/runtime.json`; obter linha de base no mesmo ambiente dos
   retestes, com perfil sintético (conversa privada A, projeto B, marcadores distintos).
2. **Portas/diretórios descartáveis; porta 5174 e perfil do proprietário fora da bateria.**
3. **Um commit por tarefa** (ou série pequena agrupada), com rollback registrado
   (`git revert <commit>`); registrar como reverter em checkout descartável e quais
   regressões repetir.
4. **Typecheck 0 + testes verdes a cada tarefa** (focados da ficha, depois a suíte completa
   comparada nominalmente com a base); lint dos arquivos alterados.
5. **Sem push/merge sem autorização expressa do proprietário.** Commits/checkpoints locais
   após verificar `git status`/autoria/perímetro (`git diff --name-only` não pode listar
   os intocáveis). Publicação e merge dependem de autorização.
6. **Preservar:** comportamento visível e formatos de dados; cada estado mutável com um
   único dono; servidor responsável por autorização e persistência; Workbench utilizável
   com IA desligada; CRUD homologado no Chat; D121; isolamento entre conversas.
7. **Parar o trabalho afetado** se a solução exigir mudança de comportamento visível sem
   decisão do proprietário, redução de uma proteção, operação em dados reais, ação
   irreversível ou dependência indispensável comprovadamente indisponível.
8. **Ao concluir cada entrega:** atualizar `docs/03`, `docs/07`, `docs/08`, `docs/09` e a
   memória do projeto (`COMECE_AQUI`/`ESTADO_ATUAL`); devolver SHA base e final, cada commit
   e seu rollback, tabela de responsabilidades antes/depois e matriz por entrega e por SO
   (cenário, esperado/obtido, comando, perfil/fixture, caminho de teste/trace/log
   sanitizado), identificando toda falha e skip.
9. **Status técnico completo exige** as quatro entregas, com as fichas atendidas por mudança ou evidência de que a fronteira já está correta, regressão integrada
   e evidência no Windows na mesma revisão. **Homologação humana vem depois da revisão
   do Codex** (roteiro da seção 4).
10. **Não aproveitar para refatoração de preferência** (D140): só o que as fichas mandam.

---

## 7. Devolução para revisão

Registre o checkpoint, a tabela de responsáveis, o resultado e as limitações de cada ficha. A homologação no Windows continua com o proprietário depois da revisão do Codex.

---

<a id="progresso-do-saneamento"></a>

## Apêndice — progresso controlado por commits (checkpoint de 07/12)

A execução e os testes descritos nesta seção ocorreram localmente no Linux com Node 26, antes da publicação. Depois, o checkpoint `6af0dd3` chegou à branch `arena` e o apêndice `0bfdf18` chegou à branch `memoria-de-projeto`. A publicação não registra merge ou homologação. Progresso sobre a base `cff0192`:

| Tarefa | Commit | Status |
|---|---|---|
| T1/T2 | `0b8fa28` | Extraída a apresentação da troca de sessão + guarda de edição pendente (aviso preservado byte a byte; bloqueios por contexto preservados). |
| T3 | `3b6113c` | Roteador de fecha-aba no shell (`fechamentoDeAba.ts`), com guarda CannotClose e D148 §4 preservados; teste novo do caminho "sem corpo central → warn, nada descartado". |
| T4 | `82f046e`, `5bfcf7f` | Projeção das abas do módulo (`projecaoDeAbasDoModulo.ts`) e gate de split/abrir-ao-lado (`divisaoDoEditor.ts`). |
| T5 | `09364bc` | Instalação do R-030 no shell (`sincronizacaoDeLayoutDeSessao.ts`) com dispose e espelho React→observable. |
| T6 | (sem mudança de código) | Encerrada por evidência: booleanos de visibilidade são composição local; persistência segue no domínio (`workbench.sessions.layout.v1`); montagem do TerminalPanel intocada. |
| T7 | `25234db` | Coordenador cliente do run em `services/sessions/execucaoDeConversa.ts` (registro único, registro antes da preparação, abortar o anterior). Pré-condição (teste A→B) executada na base e após a extração: 3/3. |
| T8 | `a2582ab` | Ouvintes + anti-obsoleto (`Symbol()`), ordem de cartões e mexedores no mesmo serviço; `usoPorChat` virou projeção da interface (`UsoPorChatDeRun`). |
| T9 | `50ff1e4` | Timer de conclusão local da aprovação (4600 ms) no serviço (`aprovacaoDeExecucao.ts`); sinal visual de 1800 ms fica na apresentação; teste com timers falsos (4/4). |
| T10 (parcial) | `2ba91f5` | Guardas de envio puras em `domain/envioGuardas.ts` (`podeEnviar`, `contextoAntesPublicarBate`, `contextoOriginaisBate`); diálogo de confirmação e `handleRegenerate` continuam no App. |
| T10 (final) | `afef82f` | Diálogo de confirmação e orquestração do `handleRegenerate` no serviço (`services/sessions/regeneracaoDeConversa.ts`); `regeneracaoTrocaConversa.test.tsx` verde (2 cenários separados). |
| T11 | `1bdbebb` | `decidirFerramenta`, `decidirAguardarComando`, `decidirContinuar` no coordenador de execução (mesmo registro de T7/T8); App só wiring; `false` do cliente ⇒ cartão expira; código `fluxo` no ouvinte expira continuação; Continuar reabre o MESMO fluxo e registra o controle na mesma runKey; `decidirCartao.test.ts` 8/8. |
| T12 | `0b72a45` | Pré-condições visíveis da landing avaliadas no hook (`useLandingSubmission`, port `preCondicoes`; fatos/avisos no App); limpeza de recursos de UI no coordenador T7 (`chaveDaSessao`, `limparTimersDoChat`/`limparTimersDaSessao`) + composição no App (`descartarRecursosDaSessao`); exclusão/Lixeira intactas; `landingTentativaRemonte.test.tsx` 2/2; `limpezaTimers.test.ts` 3/3. |
| Ajuste de suíte | `577708b` | Suíte completa revelou contrato estático (`e2eIsolationSafety.test.ts`) esperando o helper inline no App; asserção reaponta para o coordenador; zero mudança de comportamento. |

Baselines preservados: App.test.tsx tem **uma** falha pré-existente ("cancela o request da sessão mesmo após trocar para outro nested chat"), reproduzida nominalmente na base `cff0192` e classificada como pré-existente; lint do App.tsx = 18E+1W ≤ base (18E+2W); typecheck só o erro pré-existente `bairros/2-inteligencia/casas/agir/__tests__/rotas.test.ts:1371` (reproduzido na base). Nenhum intouchável foi tocado (`EditorArea.tsx`, PTY, `modules/explorer-search/{core,server}/**`, `position: fixed`, tokens, `.env`). `App.tsx`: 2821 → **2465 linhas físicas**.

Pendências de método: (1) a falha pré-existente de App.test.tsx merece registro no roteiro de revisão do Codex (já reproduzida na base); (2) rebuild seguro: `npm run build` e Playwright não foram executados nesta rodada (Linux sem perfil Windows descartável); (3) `git revert` não foi ensaiado — o método de rollback registrado é `git revert <commit>` pela ordem inversa dos commits.


### Publicação autorizada em 07/12/2026

O proprietário autorizou e o executor realizou, em 07/12/2026:

- **Push da branch `arena`** para `github.com/GuilhermeFerreira42/agente_window`: `0065f8d..6af0dd3` (12 commits: `0b8fa28`, `3b6113c`, `82f046e`, `5bfcf7f`, `09364bc`, `e7c0d7d`, `25234db`, `a2582ab`, `50ff1e4`, `2ba91f5`, `6af0dd3` — mais o `cff0192` anterior à rodada).
- **Push da branch `memoria-de-projeto`** (a memória, mesmo repositório): `400102a..0bfdf18`.

Nenhuma outra branch foi tocada; nenhum merge foi feito. Homologação humana, build/Playwright no Windows e qualquer merge continuam dependentes de autorização expressa do proprietário.
### Checkpoint 07/12/2026 — segunda rodada (T10 final, T11, T12) — push autorizado

Execução local no Linux com Node 26/`npx26`. Base `fc8f5ec`; quatro commits: `afef82f` (T10 final),
`1bdbebb` (T11), `0b72a45` (T12), `577708b` (ajuste do contrato estático da suíte completa).
Push autorizado pelo proprietário em 07/12/2026 ("faz o commit e sobe pro GitHub as duas branches
atualizadas; avaliação com o Codex no Windows") — `arena` (`fc8f5ec..577708b`) e
`memoria-de-projeto` (este checkpoint). Nenhuma outra branch foi tocada; nenhum merge foi feito.

Verificação medida nesta rodada: typecheck 0 erros novos (único erro pré-existente
`rotas.test.ts(1371)` TS2339); suíte completa (286 arquivos): **2.930 passed · 83 skipped · 9 failed
— todas pré-existentes e reproduzidas** (`rotas.test.ts` 5; `App.test.tsx` 1 nestedChat;
`performance.test.tsx` 1 — literal `1800` vs `APROVACAO_LOCAL_SINAL_MS` desde T9, ver `git log -S`;
`frontier.test.ts` FT-01 — `fechamentoDeAba.ts` importa `modules/explorer-search/contract` em vez
do barrel desde T3, correção de 2 linhas type-only preparada e **não aplicada** por regra de
escopo; `metadadosPlano.test.ts` 1 — multimodal/ledger, determinístico, independente da fatia).
Lint App.tsx = 18E+1W ≤ base (18E+2W). `services/sessions` 133/133; focados C-2/C-3a/landing/
cartões todos verdes. Intoucháveis intocados (PTY; `modules/explorer-search/{core,server}`;
`EditorArea.tsx`; `position: fixed`; tokens; `.env`; exclusão/Lixeira só ao redor da limpeza).

Pendências registradas: (1) `e2e/sessao_arquivar_f5.spec.ts` (lacuna b da T12) **não executado** —
sem navegador Playwright no Linux; executar no runner do proprietário com `sessao_01` e
`excluir_fatia12`; (2) homologação integrada no Windows (build + Playwright + roteiro §4) —
proprietário; (3) FIX-1 (`performance.test.tsx`, 1 linha) e FIX-2 (`frontier.test.ts` FT-01,
2 linhas) preparados, não aplicados — aguardam autorização; (4) fixture de
`regeneracaoTrocaConversa.test.tsx` corrigida em `0b72a45` (`'enviado' → 'envio-possivel'`);
(5) rollback = `git revert` na ordem inversa (`577708b` → `0b72a45` → `1bdbebb` → `afef82f`);
(6) `saneamento-fatia.html` (painel visual do progresso da fatia) publicado junto deste
checkpoint nesta pasta.

### Checkpoint 2026-12-06 — validação T1–T12 pós-Codex (revisão `8e13ea9`, LOCAL, sem push)

Base conferida antes do início: `origin/arena` permanece em `577708b` (nenhuma revisão nova do
remoto; Codex conferiu o `577708b`). Máquina do executor = Linux (Debian 12, Node 26/`npx26`),
não Windows. Base da validação = `577708b`; commit desta rodada = `8e13ea9`
("fix(saneamento): os três problemas reproduzidos no Windows", arena, **não pushado**).

Correções autorizadas nesta rodada (os três problemas reproduzidos no Windows):
1. `limpezaTimers.test.ts` — mock `limparTimer` tipado (`vi.fn<(timer:number)=>void>`).
2. `performance.test.tsx` — contrato P7.6 deixa de exigir o literal 1800 no App; exige
   `approvalTimer.current = window.setTimeout(() => setApproved(false), APROVACAO_LOCAL_SINAL_MS)`
   e `window.clearTimeout(...)` no App, com `export const APROVACAO_LOCAL_SINAL_MS = 1800`
   no serviço `services/sessions/aprovacaoDeExecucao.ts` (T9).
3. `fechamentoDeAba.ts` + `fechamentoDeAba.test.ts` — `WorkspaceUri` importado do barrel
   público `modules/explorer-search` (FT-01/`frontier.test.ts` volta a passar).

Repetição medida: testes afetados 25/25 (limpezaTimers 3, performance 5, frontier 7,
fechamentoDeAba 7, e2eIsolationSafety 3). Typecheck repetido: único erro é o pré-existente
`rotas.test.ts(1371,117)` TS2339; `rotas.test.ts` continua **byte-idêntico** à base
`fc8f5ec` (diff vazio) — comparação registrada, erro antigo persiste. Bateria completa na
revisão corrigida `8e13ea9`: **2.933 passed · 83 skipped · 7 failed** (286 arquivos);
as 7 falhas são todas pré-existentes e foram **reproduzidas idênticas na base `577708b`**
(re-executado: App nestedChat 1; metadadosPlano mp4 1; rotas.test.ts 5 — todos timeout 20s).
Nenhum caso novo/redressado; 2 defeitos da rodada anterior (performance 1800, frontier FT-01)
ficaram verdes. Rollback = `git revert 8e13ea9`.

Bloqueios desta rodada (registrados, não contornados):
(1) `npm run build` falha no `tsc -b` com o MESMO erro pré-existente `rotas.test.ts(1371)`
    (tsconfig.app.json inclui os testes) — build de produção NÃO gerado; correção mínima de
    1–3 linhas **aguarda autorização do proprietário** (não aplicada; arquivo fora do escopo
    dos três problemas); alternativa = mudança de config de build (também não autorizada).
(2) Homologação no Windows (passos F5/arquivar+anexo/abas+edição pendente/dois chats com Parar)
    e regressão de exclusão com o cenário "Lixeira nativa do Windows" de `mmi_producao.spec.ts`
    (`test.skip(process.platform !== 'win32')`) — **não executáveis nesta máquina Linux**;
    exigem o Windows do proprietário (ou runner Windows autorizado). AR01 e Sessão 01 (que
    passaram antes dos ajustes) ainda NÃO foram repetidos — dependem do mesmo cenário Windows.
(3) Push de `8e13ea9` (arena) e desta atualização (memoria-de-projeto) — **não autorizados**
    nesta mensagem; aguardam o proprietário.

Evidências: `validacao-2026-12-06/evidencia-bateria-2026-12-06.md` (typecheck, 25/25, bateria,
comparação base×corrigido, método de reprodução das 7 falhas).
Próximo passo: decisão do proprietário sobre (1)–(3) → repetir AR01/Sessão 01 e os quatro
passos no Windows → entrega do release candidate para o aceite.

### Checkpoint 2026-12-07 — build de produção destravado e autorizado (revisão `arena` `34749cf`)

Decisões do proprietário (mensagem 2026-12-07): **1a** — corrigir o erro pré-existente
`rotas.test.ts(1371,117)` TS2339 com a mínima tipagem (preservar asserções e lógica);
**2c** — o Codex repete o Playwright no Windows com a revisão publicada (Lixeira nativa +
dois chats com Parar), depois o proprietário faz a homologação pela interface;
**3a** — publicar as duas branches (sem merge) depois do build passar; **4a** — as sete falhas
pré-existentes registradas em separado (ver `validacao-2026-12-06/falhas-preexistentes-nas-bases.md`);
se alguma aparecer na homologação, devolver cenário e evidência antes de considerar a versão pronta.

Medido na revisão final: fix `34749cf` (type-only, runtime idêntico) → **typecheck 0 erros** →
`rotas.test.ts` re-executado (133 passed; 5 timeouts pré-existentes, nada novo) →
**`npm run build` exit 0** (vite build ✓ 42.66s, 3170 módulos; dist 14M; backend.mjs 979.8kb).
Revisão anterior de validação: `8e13ea9` (as três correções do Windows) + `34749cf` (este fix).
Publicação desta rodada: branch `arena` e branch `memoria-de-projeto`, sem merge;
nenhuma outra branch; nenhum merge de qualquer tipo.

Evidências: `validacao-2026-12-06/evidencia-bateria-2026-12-06.md` (bateria completa, 7 pré-existentes),
`validacao-2026-12-06/falhas-preexistentes-nas-bases.md` (registro separado das sete, base × corrigido),
`validacao-2026-12-06/evidencia-build-e-fix.md` (build verde e fix).

Pendências (para o Codex/proprietário no Windows): repetir AR01 e Sessão 01; Playwright Windows
(Lixeira nativa `win32` em `mmi_producao.spec.ts`; `sessao_arquivar_f5.spec.ts`; dois chats com Parar;
ante passo do "F5 após trocar conversa"; arquivar com mensagem+anexo/restaurar/F5;
alternar abas/proteção de edição pendente/reabrir terminal); entregar RC apenas após esses passos.
Se alguma das sete falhas aparecer na interface durante a homologação, PARAR e devolver
cenário+evidência antes do aceite.

### Checkpoint 2026-12-08 — validação Linux dos dois bloqueios + evidência nominal (revisão `arena` `b43476b`; spec B fortalecido em `5ae9741`/`7bcddc2`, locais)

Resultado honesto: a rodada **não encerra** os dois bloqueios; a validação do Windows fica pendente.

- **A (dois chats com Parar)**: cenário A de produção passou no Linux (Alfa interrompido só nessa aba; Beta concluiu; Beta sobreviveu ao F5). Erros de caminho corrigidos: stub SSE (`res.on('close')`) e seed `providers.json` v4 via `PUT /api/providers`.
- **B (histórico do terminal)**: spec fortalecido (marcador só na saída; PID antes/depois; mesma linha de saída exigida) — **passed** com o bridge publicado. O spec não distingue as variantes de bridge; a base `34749cf` passa também. **Causa não demonstrada.** Custo medido do hunk do bridge `28f178a`: **20 testes unitários quebrados** (jsdom/xterm `matchMedia`), A/B confirmado (20/20 passam na base). Decisão sobre a área protegida: proprietário (ver evidência).
- Regressões verificadas no Linux: typecheck 0; build de produção OK; focados 108/108 (13 skipped); Sessão 01 5/5 (inclui T3); AR01 passou; suíte completa: 6 pré-existentes pelo nome (rotas 5 + metadadosPlano 1) + 20 do bridge + 1 spec nova (corrigida, contrato 7/7).
- `arena` está publicada em `b43476b` (merge fast-forward, sem force); `5ae9741`/`7bcddc2` e os docs `03`/`09` locais aguardam autorização de push. Memória publicada em `968e939`; este checkpoint e `validacao-2026-12-08/evidencia-linux-2026-12-08.md` são locais.
- Ordem Windows sugerida e comparação do bridge: ver `validacao-2026-12-08/evidencia-linux-2026-12-08.md` e `docs/09` ("Repetir no Windows"). `preview-isolado.ps1` não substitui esses comandos.
- Se alguma das falhas pré-existentes ou os 20 vermelhos aparecerem na interface, PARAR e devolver cenário+evidência antes do aceite.

### Checkpoint 2026-12-08 (revisão final) — revisão para homologação (`arena` `cdcffec`→`eee0cea`, locais até autorização)

O proprietário autorizou reverter o hunk do bridge de `28f178a` (`eaf63f8`, comportamento da base `34749cf`) mantendo `ChatInput.tsx:270` (Parar por chat). Cenário B fortalecido para exigir a **linha completa do marcador** (`8950294`). Medições Linux desta revisão: typecheck 0; build de produção OK; 5 suítes+contrato 27/27 (6 arquivos); focados 108/108; **A passou**; **B 3/3 rodadas** (PID idêntico antes/depois; sem reexecução); **Sessão 01 5/5 (inclui T3)**; **AR01 passou**; **edição pendente pela interface (T12 de `sessao_14_editor_anexo`) NÃO executável no Linux** (`explorer-view` indisponível com perfil descartável — primeiro erro registrado; unitários complementares: `fechamentoDeAba` 7/7); **Lixeira nativa win32-only, pendente**. Windows (Codex): marcador reapareceu com o mesmo PID em três rodadas por variante; **causa do sumiço original continua sem confirmação**. Docs `03`/`09` atualizados (`eee0cea`); memória local até nova autorização. Homologação é do proprietário, pela interface, no Windows.

Evidências: `validacao-2026-12-08/evidencia-revisao-final-linux-2026-12-08.md` (esta revisão) e `validacao-2026-12-08/evidencia-linux-2026-12-08.md` (rodada anterior, histórico).

### Checkpoint 2026-12-10 — Aceite funcional publicado (`arena` `51e0d8b`)

Guilherme confirmou o aceite funcional do saneamento após testar o Agente Window no Windows. A revisão de referência é `51e0d8b`: ela preserva a base `eee0cea` e corrige a prova de edição pendente para abrir o arquivo pela interface normal (clique na árvore do Explorer), removendo o helper global de teste do `App.tsx`. A rodada Linux/Arena de 10/12/2026 passou 3/3 nos cenários Cancelar/ESC, Não Salvar e Salvar/Enter, sem provedor simulado; ela é evidência técnica complementar e não substitui o aceite humano no Windows. Vídeos e traces ficaram fora do Git. As evidências anteriores permanecem com os SHAs de cada rodada; não foram reescritas.

**Próximo passo explícito.** A [spec publicada no canônico 06](https://github.com/GuilhermeFerreira42/agente_window/blob/arena/docs/06%20-%20PROXIMAS%20FASES%20E%20DIVIDAS.md#spec-da-próxima-rodada-de-saneamento-do-apptsx) já define a extração da projeção do histórico e a investigação de Parar/Continuar. A execução não começa sem a instrução de retomada do proprietário. O encapsulamento do registro será detalhado depois do resultado da investigação. O [inventário R1–R15](INVENTARIO-APPTSX.md) fica para consulta. A MM-I segue pausada com aceite em aberto; MM-O aguarda decisão posterior; preservam-se o código do produto, a MM-I e a MM-O como estavam.

Evidências de apoio: `validacao-2026-12-08/evidencia-revisao-final-linux-2026-12-08.md` (revisão `eee0cea`/Linux) e o registro de homologação `08` na branch `arena` (aceite `51e0d8b`/Windows).
