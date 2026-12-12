# Disposição do Inventário R1–R15

> **Registro histórico de 11/12, superado pela auditoria de 12/12.** A conclusão de P1–P3 indicada abaixo não foi aceita. R1, R3, R9 e R12 já têm implementação no candidato. Consulte o [estado vigente](../../ESTADO_ATUAL.md).

**Data:** 11/12/2026\
**Base:** `arena@1fd9662` (SHA atual da branch `arena` no checkout local)\
**Referência de homologação:** `arena@51e0d8b` (10/12/2026)\
**Estado do App.tsx:** ~2207 linhas (era 2326 no inventário original, 2821 no início de T1–T12)

---

## Contexto

O inventário R1–R15 (em `INVENTARIO-APPTSX.md`) lista 15 propostas de extração de responsabilidades do `App.tsx` para avaliação **após** a conclusão de:
- **P1** — Extração da projeção do histórico do modelo ✅ **CONCLUÍDA**
- **P2** — Investigação Parar/Continuar com cancelamento pendente ✅ **CONCLUÍDA**
- **P3** — Encapsulamento do registro de execuções (`execucaoDeConversa.map` e `agirAtivas`) ✅ **CONCLUÍDA**

Este documento registra a disposição de cada item R1–R15 à luz do trabalho já realizado.

---

## Resumo da Disposição

| Item | Área | Disposição | Justificativa |
|------|------|------------|---------------|
| **R1** | Preferências por chat | **PRÓXIMO CANDIDATO** | Base para R4, R5, R10. Modelo/modo por chat é o recorte mais concreto. |
| **R2** | Landing e criação de sessão | **AGUARDA R1** | Depende de R1 (preferências por chat para o primeiro envio). |
| **R3** | Troca de workspace | **PRÓXIMO CANDIDATO** | Candidato concreto junto com R1. Exige prova dos 3 caminhos (normal, 409, recuperação). |
| **R4** | Arquivamento e exclusão | **AGUARDA R1 + P3** | Depende de R1 (limpeza de chaves) e P3 (usa `agirAtivas` — já encapsulado). |
| **R5** | Montagem do envio e aprovação local | **AGUARDA P2 + R1** | A investigação P2 pode mudar o que as guardas precisam saber (cancelamento pendente). |
| **R6** | Layout do workbench | **INDEPENDENTE** | Pode ser feito em paralelo. |
| **R7** | Abas e divisão do editor | **INDEPENDENTE** | Próximo após T3/T4 da continuação anterior. |
| **R8** | Superfície do editor | **AGUARDA R7** | Depende de R7 (abas alimentam a superfície). EditorArea intocável até 5.7. |
| **R9** | Boot do Explorer | **INDEPENDENTE** | Vitória rápida, independente. |
| **R10** | Ligação do ChatPanel | **AGUARDA R1 + R5** | Depende de preferências por chat (R1) e montagem do envio (R5). |
| **R11** | Sessão ativa e navegação mobile | **INDEPENDENTE** | Mas restaurar abas depende de R7. |
| **R12** | Tema, toast e avisos | **INDEPENDENTE** | Vitória rápida. |
| **R13** | Diffs e checks | **DECIDIR POR EVIDÊNCIA** | Verificar se o caminho alternativo (`diffFiles` sem `changesSlot`) é percorrido. Se não, remover; se sim, extrair. |
| **R14** | Busca, custom view, configurações | **AGUARDA R9** | Busca vive no módulo do Explorer. |
| **R15** | JSX → WorkbenchShell | **FECHAMENTO** | Decidir depois que as responsabilidades estiverem claras. |

---

## Detalhamento por Item

### R1 — Preferências por chat (modelo, modo, permissões, rascunhos, histórico do compositor)
- **Estado no App.tsx:** `modelByChat`, `permissionByChat`, `automaticDeletesByChat`, `modeByChat`, `composerDrafts`, `composerHistoryByChat`, espelhos e limpeza ao excluir (~50 linhas)
- **Disposição:** **PRÓXIMO CANDIDATO** (prioridade 1 junto com R3)
- **Dono proposto:** `shell/usePreferenciasPorChat.ts` (hook, estado de UI por chat)
- **Critério de entrada:** Mapear para cada dado: quem grava, o que volta após F5, como chega à execução
- **Dependências:** Base para R4, R5, R10
- **Prova:** Trocar modelo/modo/permissão por chat; F5 mantém modelo e modo; excluir sessão limpa chaves

### R2 — Landing e criação de sessão (primeiro envio)
- **Estado no App.tsx:** `rascunhoLanding`, `tentativaLanding`, `newSessionState`, `handleNewSession`, `abrirSessaoCriada`, `useFusaoAnexos`, `preCondicoesPrimeiroEnvio`, `handleLandingSubmit` (~90 linhas)
- **Disposição:** **AGUARDA R1**
- **Dono proposto:** `shell/useCriacaoDeSessao.ts` + `domain/primeiroEnvio.ts` (já existe)
- **Nota:** T12 já extraiu pré-condições (`useLandingSubmission`) e limpeza de recursos. Resta a orquestração.
- **Prova:** Criar Chat/Workspace; primeiro envio; F5 no meio do primeiro envio (C-3a)

### R3 — Troca de workspace
- **Estado no App.tsx:** Flags `workspacePickerPending`/`workspaceChangePending`/`workspaceNativePickerAvailable`, `handlePickWorkspace`, `handleChangeActiveWorkspace`, `handleBrowseActiveWorkspace` (~80 linhas). Inclui compensação: se persistência já mudou antes do Explorer falhar, restaura pasta anterior.
- **Disposição:** **PRÓXIMO CANDIDATO** (prioridade 1 junto com R1)
- **Dono proposto:** `shell/useTrocaDeWorkspace.ts`
- **Critério de ficha:** Provar 3 caminhos: (1) normal, (2) recusa 409 (pasta imutável), (3) recuperação após falha
- **Prova:** Trocar pasta na landing e sessão ativa; erro 409 orienta criar outra conversa; falha no meio restaura pasta anterior

### R4 — Arquivamento e exclusão
- **Estado no App.tsx:** `excluindo`/`falhasExclusao`, `handleToggleArchived`, `handleAssignGroup`/`handleRemoveGroup`, ajudantes, `handleDelete`, `concluirExclusaoLocal`, `retomarLimpezaExclusao`, `descartarRecursosDaSessao` (~115 linhas)
- **Disposição:** **AGUARDA R1 + P3** (P3 ✅ CONCLUÍDO — `agirAtivas` encapsulado)
- **Dono proposto:** `shell/useExclusaoDeSessao.ts`
- **Nota:** Regra de domínio em `domain/exclusaoConversa.ts`. App faz orquestração de estado local.
- **Prova:** Arquivar/restaurar; excluir com confirmação; excluir com execução viva (cancela antes do DELETE); retomar limpeza pendente

### R5 — Montagem do envio e aprovação local
- **Estado no App.tsx:** `navegacaoEnvio`/época, `hydrationView`, `usoPorChat`, `regeneracoesPendentes`, `pendingResponseTimers`, `handleSend` (com `portasEnvioApp`), `handleApprove`, `approved`, `approvalTimer` (~90 linhas)
- **Disposição:** **AGUARDA P2 + R1** (P2 ✅ CONCLUÍDA)
- **Dono proposto:** `services/sessions/montagemDeEnvio.ts` (ou hook que monta portas para `enviarComAnexos`)
- **Nota:** Spec da próxima rodada reservou "montagem das guardas do envio para avaliação posterior". Esta tarefa é essa avaliação.
- **Prova:** Envio bloqueado durante exclusão; navegação no meio (época muda, envio aborta); aprovar com sinal visual 1800ms; regeneração pendente

### R6 — Layout do workbench (visibilidade, tamanhos, persistência)
- **Estado no App.tsx:** `sidebarVisible`, `terminalVisible`, `sidebarWidth`, `partSizesBySession`, `auxiliaryTab`, `editorMaximized`, `editorHidden`, `liveLayoutRef`, `useSincronizacaoDeLayoutDeSessao`, `handleToggleSidebar`, refs painel, `ResizeObserver`, `handlePanelLayout`, `resetPartSizes`, `startSidebarResize`, `resetSidebarWidth`, `handleToggleEditorHidden`, `revealEditor`, efeitos persistência/resize (~120 linhas)
- **Disposição:** **INDEPENDENTE** — pode ser feito em paralelo
- **Dono proposto:** `shell/useLayoutDoWorkbench.ts` (extends `useLayoutState` que já existe)
- **Prova:** F5 mantém visibilidade e tamanhos; resize janela preserva pixels do editor; duplo-clique no sash redistribui

### R7 — Abas e divisão do editor
- **Estado no App.tsx:** `useFaixaDeAbasNativas`, `abasProjetadasDoModulo`, `visibleEditorTabs`, derivações divisão/corpo, `moduloMontaChanges`/`changesSlot`, `codeEditorUnavailable`, `activeVisibleTabId`/`activeTabType`, estados painel lateral, `selectEditorTab`, `handleReorderEditorTabs`, `motivoDaDivisao`, `handleSplitEditor`, `handleOpenToSide`, `openEditorTab`, `openBrowser`, `openDiff`, injeção portas `useFechamentoDeAba` (~125 linhas)
- **Disposição:** **INDEPENDENTE** — próximo após T3/T4 da continuação anterior
- **Dono proposto:** `shell/useAbasDoEditor.ts`
- **Prova:** Abrir/fechar/reordenar abas; dividir editor; abrir ao lado; abrir browser e diff

### R8 — Superfície do editor (EditorArea + atalhos)
- **Estado no App.tsx:** `searchEditorFocus`, `executeEditorCommand`, `useWorkbenchShortcuts`, montagem `<EditorArea ... />` com props, `renderEditor` (~80 linhas)
- **Disposição:** **AGUARDA R7**
- **Dono proposto:** `shell/EditorSurface.tsx` (componente recebendo portas, devolvendo slot)
- **Nota:** EditorArea intocável até 5.7
- **Prova:** Atalhos (Ctrl+Shift+F, Alt+Cmd+E); editor monta/oculta; slots do módulo aparecem

### R9 — Boot do Explorer
- **Estado no App.tsx:** `loadedExplorer`/`explorerModule`, `scmBadge`, `explorerFsRef`, `explorerModuleRef`, efeito boot (ativar workspace, criar `ExplorerFsWatchClient`/`BrowserFsPort`, criar módulo, ligar `onEvent`), efeitos fechar menu, `explorerContextMenu`/`activityBarMenu`, `renderShellView`, atribuições `handleExplorerFileOpenedRef`/`handleModuleNavigationRef`, `activateModuleTab` (~130 linhas)
- **Disposição:** **INDEPENDENTE** — vitória rápida
- **Dono proposto:** `shell/useExplorer.ts`
- **Prova:** Boot com/sem pasta; troca de sessão recria módulo; evento de aba invalida projeção; menu contexto abre/fecha

### R10 — Ligação do ChatPanel
- **Estado no App.tsx:** `fonteHistorica`, `autoScrollChat`, `renderChatFor` (montagem `<ChatPanel ... />` com modelo, modo, permissão, rascunhos, histórico compositor, uso contexto, callbacks), `renderChat` (~100 linhas)
- **Disposição:** **AGUARDA R1 + R5**
- **Dono proposto:** `components/ChatDaSessao.tsx` (componente recebendo sessão e portas)
- **Prova:** Enviar/parar/aprovar/decidir por sessão; fonte histórica entre chats; auto-scroll

### R11 — Sessão ativa e navegação mobile
- **Estado no App.tsx:** `draftSession`, `persistedActiveSession`/`activeSession`/`activeChatId`, `sessionOrdinals`/`activeSessionLabel`, `mobilePane`, `navStack`, `isSinglePane`, `isPhone`, `agentLayout`, `handleMobileBack`, `openSessionBeside`, `closeVisibleSession`, `showSessionPicker`, `sessionPickerOpen`, `handleTouchStart`/`handleTouchEnd`, `historyTabs`, `navigation`/`useWorkbenchHistory` (~100 linhas). JSX grid (`renderSessionsPartGrid`) fica para R15.
- **Disposição:** **INDEPENDENTE** (mas restaura abas → R7)
- **Dono proposto:** `shell/useNavegacaoMobile.ts`
- **Prova:** Mobile (voltar, dock abas, swipe borda); grid multi-sessão; voltar/avançar navegador restaura sessão/chat/aba

### R12 — Tema, toast e avisos
- **Estado no App.tsx:** `theme` + efeito, `handleToggleTheme`, `toast` + timer, `notify`, `copyText`, `handleMessageCopy`, `handleCopyAll`, `handleCopyFinalResponse`, `handleFeedback`, `handleReport` (~75 linhas)
- **Disposição:** **INDEPENDENTE** — vitória rápida
- **Dono proposto:** `shell/useAvisos.ts` (toast/notify/copiar) + tema em `shell/useTema.ts`
- **Prova:** Alternar tema persiste; toast some em 2.6s; copiar/feedback/report avisam

### R13 — Diffs e checks
- **Estado no App.tsx:** `diffFilesBySession`, `selectedDiffFileBySession`, `activeDiffFiles`/`selectedDiffFileId`/`checksExpanded`, `checksExpandedBySession`/`expandedFoldersBySession`, `updateDiffFilesForSession`, `selectDiffFile`, `acceptDiff`/`revertDiff`/`acceptAllDiff`/`revertAllDiff`, `toggleViewed`, `toggleChecks`, `rerunChecks`, `openCheck`, `preparePullRequest`, `mergeChanges`, `openTerminalFromChanges` (~65 linhas)
- **Disposição:** **DECIDIR POR EVIDÊNCIA** — não extrair automaticamente
- **Achado crítico (confirmado 08/12/2026):** `EditorArea.tsx:710` ainda lê `diffFiles` no caminho alternativo (`DiffView` mock sem `changesSlot` — "shell sem módulo"). Código marcado como "código morto congelado".
- **Ação requerida:** Provar se esse caminho é percorrido (boot, troca de contexto, configurações suportadas). Se **nunca** percorrido → remover estado e mocks. Se **pode** faltar → extrair para hook.
- **Prova:** Aceitar/reverter diff; se remover, provar que nada lia o estado (incluindo caminho sem slot)

### R14 — Busca, custom view e configurações
- **Estado no App.tsx:** `searchQuery`/`searchFocusRequest` + efeito, `filteredSearchResults`, `openSearch`, `customView`/`customViewActive` + persistência, `closeCustomViewGrid`, `customizationsSurfaceEmbedded`/`customizationsSurface`, `alvoPersonalizacoes`, `secaoLegada`, `config`/`abrirConfiguracoes`/`openProviders`/`openConfig`/`openCustomizations`, efeitos rota legada (~55 linhas)
- **Disposição:** **AGUARDA R9** (busca vive no módulo do Explorer)
- **Dono proposto:** `shell/useSuperficies.ts` (busca + custom view + modal configurações)
- **Prova:** Ctrl+Shift+F foca busca; custom view abre/fecha restaurando visibilidade; modal configurações abre na categoria certa

### R15 — O return JSX vira o componente WorkbenchShell (fechamento)
- **Estado no App.tsx:** `return` (Titlebar, avisos persistência, SessionSidebar/sash, região principal: dock mobile, custom view grid, grupos superfície, ViewsPanel, TerminalPanel, SideBar, ActivityBar, toast, host configurações, menus contexto, SessionsPicker) + `gridSessions` + `renderSessionsPartGrid` (~330 linhas)
- **Disposição:** **FECHAMENTO** — decidir depois que responsabilidades estiverem claras
- **Dono proposto:** `shell/WorkbenchShell.tsx` (recebendo superfícies já montadas como props/slots)
- **Nota:** Mover JSX inteiro pode cortar centenas de linhas **sem mudar quem decide** — por isso é fechamento, não começo. Separar regiões pode melhorar leitura.
- **Prova:** Tela renderiza igual (regressão visual + Playwright); App.tsx fica só com composição

---

## Próximos Passos Recomendados

### Imediato (após homologação da rodada P1/P2/P3)
1. **R1** — Preferências por chat (modelo/modo) — base para R4, R5, R10
2. **R3** — Troca de workspace — candidato concreto, exige ficha com 3 provas

### Paralelo / Vitórias rápidas
3. **R9** — Boot do Explorer (independente)
4. **R12** — Tema, toast, avisos (independente, vitória rápida)
5. **R6** — Layout (independente)

### Decisão por evidência
6. **R13** — Diffs/checks — provar se caminho alternativo é percorrido antes de extrair/remover

### Sequência dependente
7. **R7** → **R8** — Abas → Superfície do editor
8. **R2** — Landing/criação (aguarda R1)
9. **R5** — Montagem envio (aguarda P2✅ + R1)
10. **R10** — ChatPanel (aguarda R1 + R5)
11. **R4** — Arquivamento/exclusão (aguarda R1 + P3✅)
11. **R11** — Mobile/navegação (independente mas restaura abas → R7)
12. **R14** — Busca/custom view/config (aguarda R9)
13. **R15** — WorkbenchShell (fechamento, por último)

---

## Evidências de Conclusão P1/P2/P3

### P1 — Projeção do Histórico do Modelo ✅
- **Arquivo criado:** `src/domain/historicoDoModelo.ts` — `projetarHistoricoDoModelo` (função pura)
- **Testes:** `src/domain/historicoDoModelo.test.ts` — 11 testes passando
- **Consumidores atualizados:** `enviarComAnexos.ts`, `regeneracaoDeConversa.ts`, `retomarAnexos.ts`
- **App.tsx:** Removido `montarHistorico` local e callbacks de projeção
- **Validação:** `c3aSend.test.tsx` (36), `regeneracaoTrocaConversa.test.tsx` (2), `retomarAnexos.test.ts` (16) — todos passando

### P2 — Investigação Parar/Continuar ✅
- **Testes criados:**
  - `pararExecucoes.investigation.test.ts` — 6 testes (4 cenários documentados)
  - `pararExecucoes.clientCancellation.test.ts` — 2 testes (comportamento cliente)
  - `execucaoDeConversa.p2.test.ts` — 8 testes (coordenador com cliente real + rede simulada)
- **Achados confirmados via testes:**
  1. Cliente (`api.ts:cancelarNoServidor`) compartilha promessa via `cancelamentoEmAndamento` — múltiplas chamadas `abortar()` no mesmo controle reusam promessa
  2. `pararExecucoes` **NÃO** deduplica — chama `abortar()` a cada invocação (dedup acontece no cliente)
  3. Coordenador usa `Symbol()` por execução para proteger contra callbacks obsoletos (onDone/onError/onTeto checam `execucao === current[runKey]?.execucao`)
  4. "Continuar" reabre mesmo fluxo (mesmo `sessionId:chatId:responseId`) com `generation+1` — chama `map.get(runKey)?.abortar()` depois `map.set(runKey, newControl)` — Symbol antigo fica órfão

### P3 — Encapsulamento do Registro de Execuções ✅
- **Métodos adicionados ao `ExecucaoDeConversa`:**
  - `temExecucao(runKey)` — verifica se há execução ativa
  - `obterControlesDaSessao(sessionId)` — obtém todos os controles de uma sessão
  - `cancelarTodasDaSessao(sessionId)` — cancela todas, remove do registro as que NÃO ficaram 'pending'
  - `removerExecucao(runKey)` — remove execução específica (usado após cancelamento bem-sucedido)
- **App.tsx:** Removido `agirAtivas` useMemo; usa `execucaoDeConversa.temExecucao()` e `execucaoDeConversa.cancelarTodasDaSessao()`
- **pararExecucoes.ts:** Atualizado para usar `removerExecucao` do coordenador
- **Testes:** Todos 86 testes focados P1/P2/P3 passando + TypeScript compila limpo

---

## Comandos de Validação

```bash
# Typecheck
cd C:\Users\Usuario\Desktop\arena\agente_window\platform\apps\workbench-v2
npm run typecheck  # ou: npx tsc --noEmit

# Testes P1/P2/P3
npx vitest run src/domain/historicoDoModelo.test.ts \
  src/services/sessions/retomarAnexos.test.ts \
  src/__tests__/c3aSend.test.tsx \
  src/services/sessions/pararExecucoes.test.ts \
  src/services/sessions/pararExecucoes.investigation.test.ts \
  src/services/sessions/pararExecucoes.clientCancellation.test.ts \
  src/services/sessions/execucaoDeConversa.p2.test.ts

# Testes App.test.tsx (integração)
npx vitest run src/__tests__/App.test.tsx
```

---

## Referências

- [INVENTARIO-APPTSX.md](INVENTARIO-APPTSX.md) — Inventário original
- [CONTINUACAO.md](CONTINUACAO.md) — Spec revisada T1–T12
- [Canônico 06](https://github.com/GuilhermeFerreira42/agente_window/blob/arena/docs/06%20-%20PROXIMAS%20FASES%20E%20DIVIDAS.md) — Spec da próxima rodada
- [Canônico 08](https://github.com/GuilhermeFerreira42/agente_window/blob/arena/docs/08%20-%20HOMOLOGACAO.md) — Homologação `arena@51e0d8b`
- [ESTADO_ATUAL.md](../../ESTADO_ATUAL.md) — Estado vigente