# Inventário do que falta no App.tsx para o Síndico ficar magrinho

**Natureza:** inventário para revisão. Nada foi mudado no produto, nenhum commit, nenhum push, nada enviado à Arena ou ao Nemotron.
**Base:** `arena@3d6480d`, `platform/apps/workbench-v2/src/App.tsx` com **2326 linhas** (medido por `wc -l`).
**Método:** leitura completa do `App.tsx` (linhas 1–2326) nesta sessão, mais a lista dos módulos já existentes em `shell/`, `services/sessions/` e `domain/`.
**Meta do projeto:** Síndico com ~200 linhas, só cola (doc 04, decisão D68, 2026-10-14). Critério de aceite: **decisões de produto e estados de domínio têm donos explícitos**. O App pode compor a tela e manter estado puramente visual. A contagem de linhas é indicador secundário.

**Revisão por leitura (2026-12-08):** quatro ajustes incorporados neste documento (R1, R3, R13, R15) e a sequência publicada confirmada — ver "Sequência confirmada" ao final. A spec publicada e o estado de homologação seguem como estão: nada muda na spec da próxima rodada nem na homologação de `eee0cea`.

## A resposta curta

**Há duas entregas especificadas (P1–P2), uma etapa de encapsulamento a detalhar (P3) e 15 propostas para avaliar (R1–R15).**

- P2 é uma investigação. Pode concluir com um teste que confirme o comportamento atual. P3 depende de uma ficha própria depois de P2.
- A próxima rodada especificada extrai uma regra pura (projeção do histórico) e investiga Parar/Continuar. O registro de execuções terá detalhamento posterior. Os demais recortes abaixo são propostas.
- O `return` atual tem cerca de 300 linhas. Considere esse tamanho ao avaliar a legibilidade da composição no fechamento.

## O que já foi feito e o que já está planejado

**Feito (T1–T12):** o App saiu de 2821 para 2326 linhas. Saíram: troca de sessão (T1), guarda de edição pendente (T2), roteador de fecha-aba (T3), split/abrir-ao-lado e projeção de abas (T4), sincronização de layout (T5), ouvintes/anti-obsoleto (T7), coordenador do run (T8), timer de aprovação (T9), guardas (T10), decisões de cartão (T11), landing e limpeza de recursos (T12).

**Planejado (doc 06, spec da próxima rodada — aguarda homologação de `eee0cea` + instrução de retomada):**

- **P1 — Projeção do histórico:** `montarHistorico` (1533–1537) vira `projetarHistoricoDoModelo` em `src/domain/historicoDoModelo.ts`, reusado por `enviarComAnexos.ts`, `regeneracaoDeConversa.ts` e `retomarAnexos.ts`. ~10 linhas.
- **P2 — Investigação Parar/Continuar:** só provas e harness, sem mudar comportamento do produto. Não extrai código.
- **P3 — Portão (encapsulamento do registro):** detalhar a retirada de `execucaoDeConversa.map` e do alias `agirAtivas` (534) do App. O `handleDelete` (1435–1439) e o `handleRetomarOriginais`/`handleSend` leem `agirAtivas.current` hoje.

## O que fica no App por definição (cola aceita)

Mesmo magrinho, o Síndico continua sendo a composição. Fica:

- Os imports dos componentes e hooks que ele compõe (~60–80 linhas depois do enxugamento).
- As chamadas dos hooks donos (`useSessionCoordinator`, `useSessionPersistence`) e as fábricas de serviço com injeção de portas (`criarExecucaoDeConversa` 517–532, `criarRegeneracaoDeConversa` 1641–1662).
- As delegações de uma linha: `decidirFerramenta`/`decidirAguardarComando`/`decidirContinuar` (1563–1568), `handleRegenerate` (1664–1666), `handleStop` (1621–1624), `iniciarAgirReal` (1543–1561).
- Os ajudantes finos: `updateSession` (842–844), `markNestedChatRead` (745–749), `completeChatRun` (855–861).
- Os valores derivados que só a tela calcula (`hasSessions`, `landingVisible`, `activeSession`, `activeChatId`, `chatKey`, `selectedModel`, `selectedMode`).
- No fim, um único elemento JSX: `<WorkbenchShell ... />` com as superfícies já montadas.

## O inventário — 15 tarefas novas (R1–R15)

Cada tarefa: uma responsabilidade, um dono proposto, a prova no Windows. As linhas foram conferidas por leitura nesta sessão; a contagem é ordem de grandeza (o arquivo é muito comentado, e comentários e linhas em branco viajam junto com o código).

### R1 — Preferências por chat (modelo, modo, permissões, rascunhos, histórico do compositor)
- **O que é:** `modelByChat` (425–434) e sua persistência em localStorage (435–437), `permissionByChat` (438), `automaticDeletesByChat` (439), `modeByChat` (440–451) e persistência (452–454), `composerDrafts` (460), `composerHistoryByChat` (462), os espelhos `escolhaModeloAtual`/`escolhaModoAtual` (455–456) e `modeByChatRef`/`permissionByChatRef` (513–515), e a limpeza das chaves ao excluir sessão (em `concluirExclusaoLocal`, ~1469–1474). ~50 linhas de estado.
- **Recorte (revisão 2026-12-08):** modelo, modo, permissões e rascunhos compartilham o chat como referência, mas têm regras diferentes. **Começar pelo recorte de modelo e modo.** Antes de juntar os demais (permissões, rascunhos, histórico do compositor, uso), o plano precisa mostrar, para cada dado: **quem grava**, **o que volta após F5** e **como o valor chega à execução**.
- **Dono proposto:** novo hook `shell/usePreferenciasPorChat.ts`. É estado de UI por chat; o serviço de execução só lê via portas.
- **Prova:** trocar modelo/modo/permissão por chat; F5 mantém modelo e modo; excluir a sessão limpa as chaves.
- **Base para:** R4, R5, R10.

### R2 — Landing e criação de sessão (primeiro envio)
- **O que é:** `rascunhoLanding` (189), `tentativaLanding` (190), `newSessionState` (495), `handleNewSession` (1206–1215), `abrirSessaoCriada` (1296–1310), `useFusaoAnexos` (1312), `preCondicoesPrimeiroEnvio` (1316–1327), `handleLandingSubmit` (1328–1376). ~90 linhas.
- **Nota:** a T12 já tirou a avaliação das pré-condições (hook `useLandingSubmission`) e a limpeza de recursos. O que fica aqui é a **orquestração**: montar as portas, semear a época de navegação, publicar o primeiro envio.
- **Dono proposto:** novo hook `shell/useCriacaoDeSessao.ts`, usando o `domain/primeiroEnvio.ts` que já existe.
- **Prova:** criar sessão Chat e Workspace; primeiro envio; F5 no meio do primeiro envio (C-3a).

### R3 — Troca de workspace
- **O que é:** flags `workspacePickerPending`/`workspaceChangePending`/`workspaceNativePickerAvailable` (191–193), `handlePickWorkspace` (1217–1230), `handleChangeActiveWorkspace` (1232–1283), `handleBrowseActiveWorkspace` (1285–1294). ~80 linhas. Inclui a compensação: se a persistência já mudou antes de o Explorer falhar, restaura a pasta anterior.
- **Candidata concreta (revisão 2026-12-08):** o App ainda coordena a gravação da sessão, a mudança de pasta e a tentativa de restaurar a anterior se ocorrer uma falha. A ficha precisa provar os três caminhos: **o caminho normal**, **a recusa de troca numa conversa cuja pasta é imutável** (409) e **a recuperação após falha**.
- **Dono proposto:** novo hook `shell/useTrocaDeWorkspace.ts`.
- **Prova:** trocar pasta na landing e na sessão ativa; erro 409 (pasta imutável) orienta a criar outra conversa; falha no meio restaura a pasta anterior.

### R4 — Arquivamento e exclusão
- **O que é:** `excluindo`/`falhasExclusao` (174–175), `handleToggleArchived` (1385–1396), `handleAssignGroup`/`handleRemoveGroup` (1399–1405), ajudantes `limpar/marcar/falha` (1407–1419), `handleDelete` (1422–1450), `concluirExclusaoLocal` (1452–1484), `retomarLimpezaExclusao` (1486–1498), `descartarRecursosDaSessao` (1380–1383). ~115 linhas.
- **Nota:** a regra já mora em `domain/exclusaoConversa.ts`; aqui sai a orquestração do estado local (marcar excluindo, limpar falhas, promover a vizinha, limpar as chaves por chat).
- **Dono proposto:** novo hook `shell/useExclusaoDeSessao.ts`.
- **Prova:** arquivar/restaurar; excluir com confirmação; excluir com execução viva (cancela antes do DELETE); retomar limpeza pendente.
- **Depende de:** R1 (limpeza das chaves) e P3 (usa `agirAtivas`).

### R5 — Montagem do envio e aprovação local
- **O que é:** `navegacaoEnvio` e a época (597–601), `hydrationView` (182–183), `usoPorChat` (461), `regeneracoesPendentes` (459), `pendingResponseTimers` (510), `handleSend` (1570–1619) com a montagem de `portasEnvioApp` (1588–1618), `handleApprove` (1500–1531), `approved` (463), `approvalTimer` (538). ~90 linhas.
- **Nota:** a spec da próxima rodada reserva explicitamente "a montagem das guardas do envio para avaliação posterior". **Esta tarefa é essa avaliação.** As guardas (`podeEnviar`, `contextoAntesPublicarBate`, `contextoOriginaisBate`) já são do domínio; o que está no App é a **montagem** delas com o estado vivo (época, hidratação, execução em voo).
- **Dono proposto:** novo `services/sessions/montagemDeEnvio.ts` (ou o hook que monta as portas para `enviarComAnexos`).
- **Prova:** enviar bloqueado durante exclusão; enviar com navegação no meio (época muda, envio aborta); aprovar com sinal visual de 1800 ms; regeneração pendente.
- **Depende de:** P2 (a investigação pode mudar o que as guardas precisam saber) e P1 (o histórico é uma das portas).

### R6 — Layout do workbench (visibilidade, tamanhos, persistência)
- **O que é:** `sidebarVisible` (209), `terminalVisible` (213), `sidebarWidth` (214), `partSizesBySession` (215), `auxiliaryTab` (217), `editorMaximized` (490), `editorHidden` (492), `liveLayoutRef` (388, 644), `useSincronizacaoDeLayoutDeSessao` (647–655), `handleToggleSidebar` (868–878), refs do painel (881–883), `ResizeObserver` (885–906), `handlePanelLayout` (908–915), `resetPartSizes` (917–923), `startSidebarResize` (805–820), `resetSidebarWidth` (824–827), `handleToggleEditorHidden` (1082–1084), `revealEditor` (1086–1089), efeito de persistência do layout (694–699), efeito de resize (682–691). ~120 linhas.
- **Nota:** `useLayoutState` já existe no shell; aqui vai o estado por sessão, os sash e a persistência.
- **Dono proposto:** novo hook `shell/useLayoutDoWorkbench.ts`.
- **Prova:** F5 mantém visibilidade e tamanhos; resize da janela preserva os pixels do editor; duplo-clique no sash redistribui.

### R7 — Abas e divisão do editor
- **O que é:** `useFaixaDeAbasNativas` (545–550), `abasProjetadasDoModulo` (604), `visibleEditorTabs` (607–610), derivações de divisão e corpo central (612–618), `moduloMontaChanges`/`changesSlot` (622–624), `codeEditorUnavailable` (625–627), `activeVisibleTabId`/`activeTabType` (630–631), `sidePaneInputs`/`sidePaneState`/`editorContentVisible`/`tabBarVisible`/`chatCentered` (633–637), `selectEditorTab` (829–840), `handleReorderEditorTabs` (848–853), `motivoDaDivisao` (928–930), `handleSplitEditor` (932–949), `handleOpenToSide` (968–995), `openEditorTab` (999–1000), `openBrowser` (1022), `openDiff` (1037–1047). A injeção de portas do `useFechamentoDeAba` (1127–1136) viaja junto — o hook já vive no shell. ~125 linhas.
- **Dono proposto:** novo hook `shell/useAbasDoEditor.ts`.
- **Prova:** abrir/fechar/reordenar abas; dividir o editor; abrir ao lado; abrir browser e diff.

### R8 — Superfície do editor (EditorArea + atalhos)
- **O que é:** `searchEditorFocus` (1896), `executeEditorCommand` (1898–1900), `useWorkbenchShortcuts` (1901–1920), `editorSurface` — a montagem do `<EditorArea ... />` com todas as props (1922–1975), `renderEditor` (1976). ~80 linhas.
- **Dono proposto:** novo componente `shell/EditorSurface.tsx` (ou `components/EditorSurface.tsx`), que recebe as portas e devolve o slot.
- **Prova:** atalhos (Ctrl+Shift+F, Alt+Cmd+E, etc.); editor monta/oculta; slots do módulo aparecem.
- **Depende de:** R7 (as abas alimentam a superfície).

### R9 — Boot do Explorer
- **O que é:** `loadedExplorer`/`explorerModule` (239–241), `scmBadge` (243), `explorerFsRef` (244–247), `explorerModuleRef` (537), o efeito de boot do módulo (256–324: ativar workspace, criar `ExplorerFsWatchClient` e `BrowserFsPort`, criar o módulo, ligar `onEvent`), os efeitos de fechar menu (326–347), `explorerContextMenu`/`activityBarMenu` (253–255), `renderShellView` (409–419), as atribuições de `handleExplorerFileOpenedRef`/`handleModuleNavigationRef` (1011–1020), `activateModuleTab` (541–544). ~130 linhas.
- **Dono proposto:** novo hook `shell/useExplorer.ts`.
- **Prova:** boot com e sem pasta; troca de sessão recria o módulo; evento de aba invalida a projeção; menu de contexto abre e fecha.

### R10 — Ligação do ChatPanel
- **O que é:** `fonteHistorica` (184), `autoScrollChat` (1025–1028), `renderChatFor` (1768–1836) — a montagem do `<ChatPanel ... />` com modelo, modo, permissão, rascunhos, histórico do compositor, uso de contexto e todos os callbacks — e `renderChat` (1838–1861). ~100 linhas.
- **Dono proposto:** novo componente `components/ChatDaSessao.tsx`, recebendo a sessão e as portas.
- **Prova:** enviar/parar/aprovar/decidir por sessão; fonte histórica entre chats; auto-scroll.
- **Depende de:** R1 (preferências por chat) e R5 (envio, aprovação, decisões).

### R11 — Sessão ativa e navegação mobile
- **O que é:** `draftSession` (558–572), `persistedActiveSession`/`activeSession`/`activeChatId` (573–576), `sessionOrdinals`/`activeSessionLabel` (584–589), `mobilePane` (465), `navStack` (470), `isSinglePane` (471), `isPhone` (472), `agentLayout` (477–480), `handleMobileBack` (777), `openSessionBeside` (781–785), `closeVisibleSession` (789–802), `showSessionPicker` (864–866), `sessionPickerOpen` (491), `handleTouchStart`/`handleTouchEnd` (1980–2003), `historyTabs` (2005), `navigation`/`useWorkbenchHistory` (2006–2023). ~100 linhas.
- **Nota:** o JSX do grid multi-sessão (`renderSessionsPartGrid`, 1868–1895) fica para a R15; aqui vai a lógica (abrir ao lado, fechar peer, promover vizinha).
- **Dono proposto:** novo hook `shell/useNavegacaoMobile.ts` (a lógica de grid pode ir junto ou para o hook de abas R7 — decisão do implementador).
- **Prova:** mobile (voltar, dock de abas, swipe na borda); grid multi-sessão; voltar/avançar do navegador restaura sessão, chat e aba.

### R12 — Tema, toast e avisos
- **O que é:** `theme` (497–500) e efeito (501–504), `handleToggleTheme` (507–509), `toast` (464) e timer (717–721), `notify` (723), `copyText` (726–732), `handleMessageCopy` (1668–1670), `handleCopyAll` (1672–1677), `handleCopyFinalResponse` (1679–1685), `handleFeedback` (1687–1697), `handleReport` (1699–1709). ~75 linhas.
- **Dono proposto:** novo hook `shell/useAvisos.ts` (toast/notify/copiar) + tema junto ou em `shell/useTema.ts`.
- **Prova:** alternar tema persiste; toast some em 2,6 s; copiar, feedback e relatar avisam.

### R13 — Diffs e checks (decidir antes de extrair)
- **O que é:** `diffFilesBySession` (421), `selectedDiffFileBySession` (422), `activeDiffFiles`/`selectedDiffFileId`/`checksExpanded` (590–592), `checksExpandedBySession`/`expandedFoldersBySession` (402–403), `updateDiffFilesForSession` (1711–1716), `selectDiffFile` (1718–1720), `acceptDiff`/`revertDiff`/`acceptAllDiff`/`revertAllDiff` (1722–1725), `toggleViewed` (1726–1732), `toggleChecks` (1734–1736), `rerunChecks` (1738–1740), `openCheck` (1742–1744), `preparePullRequest` (1746–1748), `mergeChanges` (1752–1761), `openTerminalFromChanges` (1763–1766). ~65 linhas.
- **Atenção — possível encerramento por evidência, não extração:** o próprio código diz que `diffFilesBySession` "nasce e permanece vazio" desde a 5.3 e que o `EditorArea` é "intocável até a 5.7". E `rerunChecks`, `openCheck` e `preparePullRequest` são mocks — só mostram um aviso ("(mock)").
- **Confirmado na revisão 2026-12-08 (verificado no código):** o `EditorArea` ainda lê `diffFiles` num caminho alternativo — `EditorArea.tsx:710`, o `DiffView` mock, que só entra quando não há `changesSlot` (o módulo não oferece `mountChanges` — "shell sem módulo"). O próprio código marca esse trecho como "código morto congelado". **Falta provar se esse caminho ainda é usado** antes de decidir o que remover: se o slot do módulo está sempre presente na prática, o caminho alternativo nunca é percorrido e o estado pode sair; se ele pode faltar, a decisão muda.
- **Prova:** aceitar/reverter diff; se remover, provar que nada lia o estado — incluindo provar se o caminho sem slot é percorrido ou não.

### R14 — Busca, custom view e configurações
- **O que é:** `searchQuery` (404), `searchFocusRequest` (405) e efeito (406), `filteredSearchResults` (680), `openSearch` (1033–1036), `customView` (365), `customViewActive` (367) e persistência (658–660), `closeCustomViewGrid` (1051–1059), `customizationsSurfaceEmbedded`/`customizationsSurface` (1068–1074), `alvoPersonalizacoes` (1063), `secaoLegada` (1066), `config`/`abrirConfiguracoes`/`openProviders`/`openConfig`/`openCustomizations` (370–376), efeitos de rota legada (663–676). ~55 linhas.
- **Dono proposto:** novo hook `shell/useSuperficies.ts` (busca + custom view + modal de configurações). A parte de busca pode ir para a R9 se o implementador preferir — ela alimenta a view de busca do Explorer.
- **Prova:** Ctrl+Shift+F foca a busca; custom view abre e fecha restaurando a visibilidade; modal de configurações abre na categoria certa.
- **Depende de:** R9 (a busca vive no módulo do Explorer).

### R15 — O return JSX vira o componente WorkbenchShell (fechamento)
- **O que é:** o `return` (2025–2326, ~302 linhas) — Titlebar, avisos de persistência, SessionSidebar e sash, região principal (dock mobile, custom view grid, grupos de superfície, ViewsPanel, TerminalPanel), SideBar, ActivityBar, toast, host de configurações, menus de contexto, SessionsPicker — mais `gridSessions` (1864–1866) e `renderSessionsPartGrid` (1868–1895). ~330 linhas.
- **Decisão adiada (revisão 2026-12-08):** separar regiões da tela pode melhorar a leitura, mas isso se decide **depois que as responsabilidades estiverem mais claras**. Mover o JSX inteiro para um `WorkbenchShell` pode reduzir centenas de linhas do App **sem mudar quem toma as decisões** — por isso ele é o fechamento, não o começo. As 200–300 linhas são uma direção, sem servir de critério de aceite.
- **Dono proposto:** novo `shell/WorkbenchShell.tsx`, recebendo as superfícies já montadas (chat, editor, sidebar, titlebar, terminal, painéis) como props/slots.
- **Momento para decidir:** no fechamento, depois de revisar os donos dos blocos que permanecerem. A estimativa atual de linhas tem caráter indicativo.
- **Prova:** a tela renderiza igual (regressão visual + Playwright); o `App.tsx` fica só com a composição.

## A conta das linhas (estimativa honesta)

| Bloco | Linhas (ordem de grandeza) |
|---|---|
| R1 preferências por chat | ~50 |
| R2 landing e criação | ~90 |
| R3 troca de workspace | ~80 |
| R4 arquivamento e exclusão | ~115 |
| R5 montagem do envio | ~90 |
| R6 layout | ~120 |
| R7 abas e divisão | ~125 |
| R8 superfície do editor | ~80 |
| R9 boot do Explorer | ~130 |
| R10 ligação do ChatPanel | ~100 |
| R11 sessão ativa e mobile | ~100 |
| R12 tema, toast e avisos | ~75 |
| R13 diffs e checks | ~65 |
| R14 busca, custom view, configurações | ~55 |
| R15 JSX → WorkbenchShell | ~330 |
| P1 projeção do histórico | ~10 |
| P3 registro de execuções | ~5 |
| **Total que sai do App** | **~1620** |

O App tem 2326 linhas. As ~700 restantes na conta são comentários, linhas em branco, refs e valores derivados que viajam com cada tarefa, e a cola que fica por definição (imports, chamadas de hooks, fábricas de serviço, delegações de uma linha, o elemento de composição). **A estimativa realista para o App final é 200–300 linhas** — a meta de ~200 é direção, não teto rígido. O critério de aceite é que as decisões de produto tenham donos claros. A composição e o estado puramente visual podem permanecer no App.

## Ordem proposta e dependências para avaliação futura

1. **P1 e P2** após homologação e instrução de retomada. Detalhar **P3** a partir do resultado de P2.
2. **R1** (preferências por chat) — base para R4, R5 e R10.
3. **R9** (Explorer) e **R12** (tema/toast) — independentes, R12 é vitória rápida.
4. **R13** (diffs/checks) — decidir o vestigial primeiro; barato e independente.
5. **R2 + R3** (landing/criação e workspace) — o maior bloco de orquestração de sessão.
6. **R4** (arquivamento/exclusão) — depois de R1 e P3.
7. **R6** (layout) — independente.
8. **R7 + R8** (abas e superfície do editor) — R8 depois de R7.
9. **R5** (envio) — depois de P2 e R1.
10. **R10** (ChatPanel) — depois de R1 e R5.
11. **R11** (mobile/navegação) — independente, mas colocado aqui porque restaura abas (R7).
12. **R14** (busca/custom view/config) — depois de R9.
13. **R15** (JSX → WorkbenchShell) — por último.

Cada tarefa segue o padrão das T1–T12: commit isolado e reversível, prova no Windows, homologação do Guilherme depois da validação técnica.

## Decisões abertas

- **D-A — Onde mora o estado por chat (R1)?** Recomendação: hook em `shell/` (é estado de UI; o serviço de execução só lê via portas). Alternativa: serviço em `services/sessions/`.
- **D-B — R13: remover ou extrair?** Confirmado na revisão 2026-12-08: o `EditorArea` ainda lê `diffFiles` no caminho alternativo (`EditorArea.tsx:710`, `DiffView` mock sem `changesSlot`). Recomendação atualizada: **provar primeiro se esse caminho é percorrido** (se o slot do módulo está sempre presente na prática); se nunca for percorrido, remover o estado e os mocks; se puder faltar, extrair para um hook.
- **D-C — A meta de ~200 linhas é teto ou direção?** Direção, sem servir de critério de aceite (revisão 2026-12-08). O aceite verifica a autoria das decisões de produto e a preservação dos fluxos. O JSX sozinho hoje tem cerca de 300 linhas, e o tamanho final é uma estimativa.
- **D-D — R15 de uma vez ou por região?** Decidir depois que as responsabilidades estiverem mais claras (revisão 2026-12-08). A recomendação anterior (de uma vez) fica registrada, mas a decisão é adiada: separar regiões pode melhorar a leitura, e mover o JSX inteiro pode cortar centenas de linhas sem mudar quem decide — por isso R15 é fechamento, não começo.
- **D-E — R5 junto com P2 ou depois?** Recomendação: depois, como tarefa própria. A investigação P2 pode mudar o que as guardas precisam saber (cancelamento pendente), e a montagem do envio é o que a spec da próxima rodada reservou para avaliação posterior.

## Fora do escopo deste inventário

- A ordem de extração dos módulos de longo prazo (doc 04, D68: Provedores → Chat → Agente → Editor + Personalizações → Terminal → Sessões + Command Center + Navegador) — é a direção dos módulos, não das tarefas do App; a maior parte já aconteceu nas fatias.
- A pauta futura do doc 06 (terminal interativo no Chat sem projeto, execução de comandos pelo agente, revisão da escrita fora da pasta privada) — não autorizada, não entra aqui.
- Permissões itens 2 e 3, MM-I/MM-O — frentes separadas, não entram neste inventário.

## Sequência confirmada (revisão 2026-12-08)

A sequência já publicada se mantém, sem aprovar todas as 15 propostas como tarefas obrigatórias agora — o inventário orienta o trabalho futuro:

1. **Homologação de `eee0cea` pelo Guilherme** — primeiro, como já publicado.
2. **Quando ele liberar a retomada:** extração do histórico (P1) e investigação de Parar/Continuar (P2).
3. **O resultado orienta o encapsulamento do registro (P3).**
4. **Depois disso,** usar este inventário para escolher a próxima entrega pequena. **Troca de pasta (R3) e o recorte de modelo/modo por chat (R1) são os candidatos mais concretos para detalhar.**

## Próximo passo

Depois da revisão do Guilherme: transformar as tarefas aprovadas numa SPEC executável no mesmo formato da SPEC T1–T12 (ficha por tarefa, com dono, fronteira, prova no Windows e rollback), uma tarefa por vez, após a reconferência da base depois da homologação das T1–T12. Os primeiros candidatos a detalhar são a troca de pasta (R3) e o recorte de modelo/modo por chat (R1).

### Notas da revisão para uma futura spec

- Preserve este documento como inventário. A ordem R1–R15 é uma hipótese de dependências, sujeita ao código e aos resultados de P1/P2. A homologação continua em `eee0cea`.
- Em R3 a restauração é uma tentativa de compensação quando a mudança já foi confirmada e a pasta anterior está disponível. A ficha deve observar o êxito e a falha dessa tentativa, preservar o erro original e mostrar quais caminhos são alcançáveis.
- Em R13 verifique a ausência de `changesSlot` também no boot, na troca de contexto e nas configurações suportadas antes de remover o caminho alternativo.
- Em R15 a forma final pode ser a composição atual ou uma divisão por regiões. A revisão mede as fronteiras e a preservação do comportamento.
