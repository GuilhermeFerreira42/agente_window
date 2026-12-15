# Plano de saneamento do síndico (`App.tsx`)

**Natureza:** diagnóstico e plano. Nada foi implementado, publicado, integrado ou aceito.
**Estado do piloto:** não homologado. A validação técnica e o vídeo C são evidências para revisão. O aceite humano continua pendente.

## 0. Base analisada e limites da leitura

| Item | Valor |
|---|---|
| Branch | `retomada/saneamento-p1-p3` |
| SHA analisado | `590038944e265daa807905c18e3bb2647734f91d` (`5900389`, igual à referência; HEAD; árvore limpa) |
| Arquivo | `platform/apps/workbench-v2/src/App.tsx` |
| Memória do projeto | branch `memoria-de-projeto`, `ebf9e76787d576859eae9810e48ff5ebf74bf931` |

**O que li:** `AGENTS.md` do piloto e da memória; `COMECE_AQUI.md` da memória inteiro; `ESTADO_ATUAL.md` (só as entradas de 12 a 14/12, cerca de 9 KB de 111 KB); `especificacoes/SANEAMENTO/ESPECIFICACAO.md` e `INVENTARIO-APPTSX.md` inteiros; `R1-R15-DISPOSITION.md` (início e fim); do piloto, `docs/01` (abertura) e buscas por "síndico/App.tsx" em `03`–`06` e `08`; e o `App.tsx` por faixas (declarações inteiras, blocos de criação, exclusão, envio, Parar, `renderChatFor` e parte do JSX).

**O que não fiz:** não rodei typecheck, build, Vitest nem Playwright. Os nomes de testes citados vêm de leitura dos arquivos, não de execução. Não li `CONTINUACAO.md` (87 KB) nem `docs/09` por completo. Onde isso pesa, aponto como premissa a confirmar.

**Divergência documental (regra "o código manda"):** `R1-R15-DISPOSITION.md` ainda lista R1, R3, R9 e R12 como candidatos ou pendentes. O código já tem os hooks de R1, R3, R9 e R12 parcial (seção 1.2). O `INVENTARIO-APPTSX.md` cita linhas de 2326, que não valem mais. Este plano usa só as linhas de `5900389`.

---

## 1. Diagnóstico atual

### 1.1 Contagem

| Medida | Valor |
|---|---|
| `wc -l App.tsx` | **2182** |
| Linhas em branco | 115 |
| Linhas só de comentário | 418 |
| Linhas de código (aprox.) | **1650** |
| Corpo do componente `App` | 152–2182 |
| `return` (JSX) | 1881–2182 (302 linhas) |
| Hooks no arquivo | 14 `useEffect`, 33 `useState`, 26 `useRef` (ocorrências) |

Trajetória: 2821 no início de T1–T12, 2326 no inventário de 08/12, 2182 agora. O arquivo está muito comentado, então a contagem bruta exagera o código real.

### 1.2 O que já saiu (confirmado no código)

| Item | Dono atual | Situação |
|---|---|---|
| P1 projeção do histórico | `domain/historicoDoModelo.ts` | feito; `montarHistorico` não existe mais no App |
| P3 registro de execuções | `services/sessions/execucaoDeConversa.ts` (`temExecucao`, `cancelarTodasDaSessao`, `obterControlesDaSessao`, `removerExecucao`) | feito; `agirAtivas` não existe mais |
| R1 preferências por chat | `shell/usePreferenciasPorChat.ts` | feito, com resíduos (ver P-3 e P-4) |
| R3 troca de workspace | `shell/useTrocaDeWorkspace.ts` | feito, mas o App o alimenta por setters (ver P-1) |
| R9 boot do Explorer | `shell/useExplorerBoot.ts` | feito; ficam no App o menu de contexto, `scmBadge`, as refs e `renderShellView` |
| R12 tema e toast | `shell/useTemaToast.ts` | **parcial**: tema, toast e `notify` saíram; copiar, feedback e relatar ficaram |
| T1–T12 | `useSessionCoordinator`, `useTrocaDeSessao`, `useFechamentoDeAba`, `useSincronizacaoDeLayoutDeSessao`, `execucaoDeConversa` etc. | feitos |
| R2, R4, R5, R6, R7, R8, R10, R11, R13, R14, R15 | ainda no App | pendentes |

### 1.3 Responsabilidades que ainda estão no `App.tsx`

Legenda da coluna **Natureza**: **UI** = só compõe a interface ou guarda estado puramente visual. **Produto** = toma decisão de produto ou aplica regra. **Estado** = controla estado de domínio. **Efeito** = executa efeito (timer, listener, I/O).

| ID | Responsabilidade | Símbolos e linhas | Natureza |
|---|---|---|---|
| R2 | Criar conversa a partir da landing e abrir a sessão criada | `handleNewSession` 1132, `abrirSessaoCriada` 1144, `preCondicoesPrimeiroEnvio` 1163, `handleLandingSubmit` 1176 (a porta `publicar` grava modelo, modo, permissão e época antes de chamar `handleSend`), `useFusaoAnexos` 1159, `rascunhoLanding` 194, `newSessionState` 428 | Produto + Estado + Efeito |
| R4 | Arquivar, agrupar e excluir (com exclusão pendente e retomada) | `excluindo`/`falhasExclusao` 179–180, `handleToggleArchived` 1227, `handleAssignGroup`/`handleRemoveGroup` 1243–1247, `limparExcluindo`/`marcarExcluindo`/`falhaDeExclusao` 1254–1259, `handleDelete` 1271, `concluirExclusaoLocal` 1297, `retomarLimpezaExclusao` 1331, `descartarRecursosDaSessao` 1222 | Produto + Estado + Efeito |
| R5 | Montar o envio, guardas, aprovação local, Parar, retomar originais, regenerar | `navegacaoEnvio` 521–526 (a época muda **durante o render**), `hydrationView` 187, `activeChatRef` 186, `sessionsRef` 181, `handleSend` 1408 (monta `portasEnvioApp` com `contextoOriginais` e `contextoAntesPublicar`), `handleApprove` 1345 + `approved`/`approvalTimer`, `iniciarAgirReal`/`decidir*` 1385–1407, `handleStop` 1465, `handleRetomarOriginais` 1475, `criarRegeneracaoDeConversa` 1491, `usoPorChat` 397, `regeneracoesPendentes` 396, `completeChatRun` 814 | Produto + Estado + Efeito |
| R6 | Layout: visibilidade, larguras, tamanhos por sessão, persistência, resize | estados 235–243 e 423–425, `liveLayoutRef` 350, efeito de persistência ~636, `startSidebarResize` 756, `resetSidebarWidth` 777, `handleToggleSidebar` 830, `ResizeObserver` 853, `handlePanelLayout` 877, `resetPartSizes` 886, `handleToggleEditorHidden` 1074, `revealEditor` 1078 | Estado + Efeito |
| R7 | Abas do editor e divisão | `abasProjetadasDoModulo` 527, `visibleEditorTabs` 530, derivações 544–574, `selectEditorTab` 782, `handleReorderEditorTabs` 810, `motivoDaDivisao` 914, `handleSplitEditor` 918, `handleOpenToSide` 951, `openEditorTab` 984, `openBrowser` 1011, `openDiff` 1026 | Produto + Estado |
| R8 | Superfície do editor e atalhos | `searchEditorFocus` 1753, `executeEditorCommand` 1754, `editorSurface` 1778, `renderEditor` 1832, efeito de atalhos ~1087 (possível sobreposição com `useWorkbenchShortcuts`, já importado; ver P-7) | UI + Efeito |
| R10 | Ligação do `ChatPanel` | `renderChatFor` 1615 (inclui `onCreateChat`, `onChangePermission`, `onChangeAutomaticDeletes`, `onAbrirFonteHistorica`, `onEstadoCompactacao`), `renderChat` 1694, `fonteHistorica` 189 | Produto + UI |
| R11 | Sessão ativa, mobile e histórico do navegador | `draftSession` 481, `activeSession`/`activeChatId` 498–499, `mobilePane`/`navStack`/`isSinglePane`/`isPhone` 399–405, efeito de resize 625, `handleMobileBack` 728, `openSessionBeside` 732, `closeVisibleSession` 740, `showSessionPicker` 824, `handleTouchStart/End` 1836–1841, `navigation` 1862 | Estado + Efeito |
| R12 (resto) | Ações de mensagem | `copyText` 664, `handleMessageCopy` 1515, `handleCopyAll` 1519, `handleCopyFinalResponse` 1526, `handleFeedback` 1534 e `handleReport` 1546 (gravam `vote`/`reported` na mensagem) | Produto (feedback e relatar) + Efeito (área de transferência) |
| R13 | Diffs e checks | `diffFilesBySession` 383, `selectedDiffFileBySession` 384, `checksExpandedBySession` 364, `expandedFoldersBySession` 365, `acceptDiff`… 1558–1614 (`rerunChecks`, `openCheck` e `preparePullRequest` só avisam; `mergeChanges` esvazia uma lista que nasce vazia) | Estado (vestigial) |
| R14 | Busca, custom view, configurações | `searchQuery` 366, `searchFocusRequest` 367–368, `customView` 327 + persistência ~600, `closeCustomViewGrid` 1040, `customizationsSurface*` 1057–1073, efeitos de rota legada ~603–618, `config`/`openProviders`/`openConfig` 332–349 | Estado + Efeito |
| R15 | O `return` e o grid de sessões | `return` 1881–2182, `gridSessions` 1720, `renderSessionsPartGrid` 1724, `renderShellView` 371 | UI (com handlers inline em `SessionSidebar`, por exemplo `onManageHistoryAccess`) |
| Resíduos | Efeitos soltos e invariantes | menus de contexto (mousedown) 295–326, `assertWorkbenchInvariants` ~650, limpeza de timers ~643, `agentLayout` 409 (lê `localStorage`), `management` 415 | Efeito |

### 1.4 Pontos de atenção encontrados na leitura

Estes itens guiam a ordem e as provas. Todos são observações de leitura, ainda sem teste que os reproduza.

- **P-1. Injeção por setters a cada render.** As linhas 662 e 684–690 chamam `setNotificar`, `setPodeComAviso`, `setSessaoAtiva`, `setTemSessoes`, `setLandingVisivel`, `setWorkspaceSelecionadoHook`, `setLandingContextoHook` e `setAtualizarSessaoNoEstado` durante o render para alimentar `useTrocaDeWorkspace`. O hook depende de closures reescritas a cada render. Um contrato por portas explícitas (objeto de portas estável) torna a dependência visível e testável.
- **P-2. Efeito colateral no render.** `navegacaoEnvio.current` é reatribuído no corpo do componente (523–525). Essa "época de navegação" decide se um envio, uma regeneração ou uma retomada ainda vale. É decisão de produto e hoje depende da ordem de renderização.
- **P-3. `execucaoDeConversa` criado com `useMemo(..., [])`** (440). As portas capturam `notify` e `updateSession` da primeira renderização. Hoje funciona se esses valores são estáveis. A extração precisa tornar essa estabilidade explícita (`useRef` das portas ou funções estáveis) e testá-la.
- **P-4. Regras duplicadas.** A chave de permissão `` `${chat}:${worktreePath ?? workspacePath ?? null}` `` é montada em `handleLandingSubmit` (~1209) e em `renderChatFor` (1618). A guarda `podeEnviar({ excluindo, temPendencia })` aparece em `handleSend` (1419) e em `onCreateChat` (1643). O App também lê `preferenciasPorChat._modelByChatMap()` e `_modeByChatMap()` (API com prefixo `_`) para espelhar em refs (391–394).
- **P-5. Três espelhos de estado lidos pelas guardas:** `sessionsRef`, `activeChatRef` e `hydrationView`, mais a época. As guardas de `domain/envioGuardas.ts` já são puras. O que está no App é a montagem delas com o estado vivo.
- **P-6. `concluirExclusaoLocal` (1297) faz uma limpeza ampla:** recuperação, rascunho, promoção de vizinha, recursos, layout, chaves por chat, quatro mapas de diff, aba ativa, terminal. Cada item tem dono diferente, e o App é o único lugar que conhece a lista inteira.
- **P-7. Possível sobreposição de atalhos.** O efeito de teclado (1087–1111) trata Esc no mobile, Ctrl+Shift+F e Alt+E, e `useWorkbenchShortcuts` também é importado pelo App. Não li o hook por dentro: confirmar se os dois registram o mesmo atalho antes de mexer.
- **P-8. R13 é vestigial.** `EditorArea.tsx:710` renderiza `DiffView` com `diffFiles` só quando `!changesSlot`. O App passa `activeDiffFiles` (1788) e usa `MobileDiffView` quando a lista não é vazia (2038). A lista nasce vazia e nada a preenche (142–143). Falta a prova de que o ramo sem `changesSlot` nunca roda (decisão D-B do inventário).

---

## 2. Destino de cada responsabilidade

Princípio: um dono por estado mutável. A tela observa uma projeção e envia comandos. Priorizo módulos que já existem (`shell/`, `services/sessions/`, `domain/`, `useSessionCoordinator`, `execucaoDeConversa`). Criar arquivo novo só onde não há dono.

### 2.1 O que sai

| ID | Destino | Por que é o dono certo | Contrato a preservar |
|---|---|---|---|
| R13 | **Remoção** (se a prova S1 confirmar). Passar `diffFiles={[]}` constante ao `EditorArea` | Nenhuma fonte preenche o estado; os handlers só avisam. O `EditorArea` fica intocado (regra "até a 5.7") | A prop `diffFiles` e os handlers do `EditorArea` continuam aceitos. Nenhum aviso "(mock)" passa a aparecer ou sumir em caminho alcançável |
| R12 resto | `domain/acoesDeMensagem.ts` (funções puras `registrarVoto`, `marcarRelatada`) + `shell/useAcoesDeMensagem.ts` (copiar, feedback, relatar) | Regra pura de mutação de mensagem no domínio; efeito de área de transferência e aviso no shell. Segue o padrão de `useTemaToast` | Mesmos textos de aviso; `vote` e `reported` gravados na mensagem certa do chat certo; `updated: 'agora'` mantido |
| R14 | `shell/useSuperficies.ts` (busca, custom view, modal de configurações) usando `useConfiguracoesUnificadas` e `domain/customView.ts` | Hoje o estado da busca e da custom view vive solto, com persistência no App. A busca alimenta o módulo do Explorer (R9 pronto) | Ctrl+Shift+F foca a busca; custom view abre e fecha restaurando visibilidade; modal abre na categoria certa; rota legada abre a configuração certa no boot |
| R6 | `shell/useLayoutDoWorkbench.ts`, apoiado em `domain/layoutPersistence.ts`, `shell/layoutState.ts` e `sincronizacaoDeLayoutDeSessao` | Estado, persistência e resize são uma só preocupação; o hook de sincronização por sessão já existe | Mesma chave e formato de `saveLayoutState`/`loadLayoutState`; F5 mantém visibilidade e tamanhos; resize preserva pixels do editor |
| R7 (+R8) | `shell/useAbasDoEditor.ts` (selecionar, reordenar, dividir, abrir ao lado, abrir diff e browser) e `shell/EditorSurface.tsx` (montagem do `EditorArea` e atalhos) | `useFaixaDeAbasNativas`, `useFechamentoDeAba`, `divisaoDoEditor` e `ponteAnexo` já são do shell. Falta o hook que une os comandos | Regras de `abas.ts` e `divisaoDoEditor.ts` intactas; proteção de edição pendente ao fechar a última vista; Explorer e terminal não remontam sem necessidade |
| R4 | `shell/useExclusaoDeSessao.ts`, usando `domain/exclusaoConversa.ts` (regra) e `execucaoDeConversa.cancelarTodasDaSessao` (P3) | A regra já é do domínio. O App só orquestra estado local e limpeza. R1 e P3 já estão prontos, então as dependências existem | Confirmação com alvo e consequência; `excluindo` suspende autosave e envio; falha fica visível e retomável; "Retomar exclusão" conclui após remover a causa; recusa e dispensa preservam origem e registro pendente; nunca sucesso silencioso |
| R2 | `shell/useCriacaoDeSessao.ts`, usando `domain/primeiroEnvio.ts` e `hooks/useLandingSubmission` | O domínio e a pré-condição já existem. Falta a orquestração (portas, época, publicação) | Uma sessão e uma primeira mensagem por envio; texto recuperável em falha; sem duplicar histórico; modelo, modo e permissão escolhidos chegam ao envio; F5 no meio do primeiro envio |
| R5 | `services/sessions/montagemDeEnvio.ts` (portas e guardas do envio e da retomada) e extensão de `execucaoDeConversa` para aprovação local e Parar. A época (`navegacaoEnvio`) passa a ser dona única dentro de `useSessionCoordinator` ou de um `shell/useEpocaDeNavegacao.ts` | A decisão "este envio ainda vale?" é regra de sessão. Hoje depende de render | Contratos de `enviarComAnexos`, `retomarAnexos`, `regeneracaoDeConversa` e `pararExecucoes` intactos; guardas de `envioGuardas.ts` inalteradas; Parar atinge só o chat alvo; 1800 ms do sinal de aprovação |
| R10 | `components/ChatDaSessao.tsx` (monta o `ChatPanel` a partir de portas) | Depende de R1 (feito) e R5. Aqui entram a chave de permissão única (P-4) e a guarda de criar chat | Props do `ChatPanel` inalteradas; "Novo chat" respeita `podeEnviar`; permissão e exclusão automática por chat; fonte histórica entre chats |
| R11 | `shell/useNavegacaoMobile.ts` (e a sessão ativa derivada) + `useWorkbenchHistory` já existente | Navegação mobile e histórico do navegador são a mesma máquina de estados (`mobileNavigationStack`) | Voltar, dock de abas, swipe; voltar e avançar do navegador restauram sessão, chat e aba |
| R15 | `shell/WorkbenchShell.tsx`, **só no fim**, recebendo superfícies já montadas | Mover o JSX antes de mover as decisões reduz linhas sem mudar quem decide (D-D do inventário) | Renderização idêntica; nenhum estado de domínio dentro do shell de apresentação |
| Resíduos | `useMenusDeContexto` (shell) para os dois menus; `assertWorkbenchInvariants` e a limpeza de timers para o hook que cada um protege | Cada efeito vai para o dono do recurso | Menus fecham no mousedown fora; invariantes seguem no modo de desenvolvimento |

### 2.2 O que fica no síndico, e por quê

Fica o que só a composição sabe:

1. Imports dos módulos que ele compõe.
2. As chamadas dos hooks donos, na ordem de dependência, e as fábricas que recebem portas.
3. Valores derivados que só a tela calcula (`hasSessions`, `landingVisible`, `activeSession`, `chatKey`).
4. Delegações de uma linha (por exemplo `handleStop = (...) => parar(...)`).
5. Um único elemento de composição (`WorkbenchShell`) ou o JSX equivalente, sem lógica inline.

Não fica: efeito próprio (`addEventListener`, `setTimeout`), leitura direta de `localStorage`, regra de negócio, mapa de estado por sessão ou chat, nem montagem de guardas.

---

## 3. Ordem de execução

### 3.0 Pré-condições (decisões do proprietário)

- **D-1. Onde executar.** Recomendo **não** misturar as fatias no piloto antes do aceite. Cada alteração muda o SHA e invalida a evidência Windows pendente em `5900389`. Sugestão: um branch `saneamento/sindico` criado a partir do SHA que o proprietário homologar, ou, se ele preferir adiantar, a partir de `5900389` com rótulo explícito "não homologado". A decisão é dele.
- **D-2. Perfil e portas.** As provas usam perfil descartável (HMAC comprovado, como em 13 e 14/12) e portas reservadas. A 5174 e o perfil real ficam fora.
- **D-3. Um commit por fatia, com rollback** por `git revert <sha>` em checkout descartável.

### 3.1 S0 — Linha de base e catraca (sem mudar comportamento)

- **Entrega:** relatório da linha de base e um teste de fronteira do síndico (`src/__tests__/sindicoFronteira.test.ts`) que lê o texto de `App.tsx` e registra os orçamentos atuais, para cair a cada fatia. Mede: linhas totais e de código, contagem de `useState`/`useRef`/`useEffect`, ocorrências de `addEventListener`, `setTimeout`, `localStorage`, `fetch`, imports de `sessionsClient`. Falha se qualquer contagem **subir**.
- **Arquivos:** novo teste; script de medição opcional.
- **Conclusão:** typecheck, build, matriz oficial (216/203/0/13), suíte completa com o perfil canônico (3079/3036/1/42, com a falha `fatia07 DEBT-06` já conhecida) e Playwright 7/7 em três execuções, todos no SHA de partida.
- **Prova de que preserva:** nenhuma linha de produto muda.

### 3.2 Fatias

Cada fatia é um commit isolado. Todas rodam typecheck, build, ESLint focal nos arquivos alterados, os testes listados e a matriz oficial. A coluna "Win" marca fatias que exigem repetição no Windows (seção 4.3).

| # | Fatia | Depende de | Arquivos principais | Testes que provam a preservação | Win |
|---|---|---|---|---|---|
| **S1** | **R13: provar e remover diffs e checks mortos** | S0 | `App.tsx`; novo teste de prova | Teste novo: com `ExplorerModule` presente no boot, na troca de contexto e nas configurações suportadas, `changesSlot` existe sempre que o `EditorArea` monta uma aba `diff`; `centerFrontierApp`, `centerCorpoDoModulo`, `sessao_14c_diff_minimal.spec.ts`, `diff_sem_travar.spec.ts`, `App.test.tsx` | Não |
| **S2** | R12 resto: ações de mensagem | S0 | `domain/acoesDeMensagem.ts` (+ teste), `shell/useAcoesDeMensagem.ts` | Testes de unidade do domínio; `ChatPanel.test.tsx`; `App.test.tsx`; um teste do hook para copiar, feedback e relatar | Não |
| **S3** | R14: busca, custom view, configurações | S0 | `shell/useSuperficies.ts` (+ teste) | `sessao_13_search.spec.ts`, `sessao_10_custom_view_grid.spec.ts`, `u1_configuracoes_unificadas.spec.ts`, `customView` unit | Não |
| **S4** | R6: layout do workbench | S0 | `shell/useLayoutDoWorkbench.ts` (+ teste) | `sessao_03_layout.spec.ts`, `sessao_04_layout_controller.spec.ts`, `sessionLayoutSync.test.ts`, `mobileLayout.test.ts` | Parcial |
| **S5** | R7 e R8: abas, divisão e superfície do editor | S4 | `shell/useAbasDoEditor.ts`, `shell/EditorSurface.tsx` | `faixaDeAbasProtecao.test.tsx`, `abas.test.ts`, `divisaoDoEditor.test.ts`, `fechamentoDeAba.test.ts`, `edicao_pendente_editor_central.spec.ts`, `sessao_07_browser_editor.spec.ts`, `sessao_14_editor_anexo.spec.ts` | Parcial |
| **S6** | **R4: arquivamento e exclusão** | S0 (R1 e P3 já feitos) | `shell/useExclusaoDeSessao.ts` (+ teste) | Em `App.test.tsx`: "oferece retomada explícita de uma exclusão pendente após recarregar", "confirma alvo+consequência, mostra `excluindo`…", "falha de exclusão fica visível e retomável", "abort do run que não termina (pending)…", "edição de OUTRA conversa durante a exclusão…", "falha de storage local…", "exclui até a última sessão…", "arquiva e restaura…"; `limpezaTimers.test.ts`; e2e `excluir_fatia12.spec.ts`, `sessao_arquivar_f5.spec.ts`, `dois_chats_parar.spec.ts` | **Sim** |
| **S7** | R2: criação de sessão e primeiro envio | S6 | `shell/useCriacaoDeSessao.ts` (+ teste) | `SessionLanding.test.tsx`, `landingTentativaRemonte.test.tsx`, `landingContextState.test.tsx`, `App.test.tsx` (blocos "default é Chat", "enviar em Chat cria sessão sem raiz…", "1º envio em Chat…"), `c3a_anexos.spec.ts`, `c1_correcoes.spec.ts` | **Sim** |
| **S8** | R5: montagem do envio, época, aprovação e Parar | S7 | `services/sessions/montagemDeEnvio.ts`, ajustes em `execucaoDeConversa.ts`, época em dono único | `envioGuardas.test.ts`, `pararExecucoes*.test.ts`, `execucaoDeConversa.p2/p3.test.ts`, `aprovacaoDeExecucao.test.ts`, `p2StopContinue.integration.test.tsx`, `regeneracaoTrocaConversa.test.tsx`, `chatStreamingFatia09.test.tsx`, `confirmacaoAtrasada.test.tsx`, `dois_chats_parar.spec.ts`, `conversa_fatia09.spec.ts`, `agir_fatia10.spec.ts`, `teto_fatia11.spec.ts` | **Sim** |
| **S9** | R10: ligação do `ChatPanel` (inclui "Novo chat") | S8 | `components/ChatDaSessao.tsx` (+ teste) | `ChatPanel.test.tsx`, `App.test.tsx` ("Novo chat cria uma aba vazia na mesma sessão…", "persiste a preferência exata por sessão e nested chat…"), `consultaEntreChats.test.ts`, `mc1_entre_chats.spec.ts` | **Sim** |
| **S10** | R11: sessão ativa, mobile e histórico do navegador | S5 | `shell/useNavegacaoMobile.ts` (+ teste) | `useWorkbenchHistory.test.tsx`, `sessao_05_single_pane.spec.ts`, `sessao_06_mobile.spec.ts`, `c2SessaoLateral.test.tsx` | Parcial |
| **S11** | Resíduos (menus, invariantes, timers, `agentLayout`) | S3–S10 | hooks já criados | suíte focada das áreas tocadas | Não |
| **S12** | R15: `WorkbenchShell` | todas | `shell/WorkbenchShell.tsx` | Playwright completo da lista de 4.2; regressão visual se existir; teste de fronteira (4.1) | **Sim** |

**Dentro de cada fatia (padrão):** (1) escrever o teste que fixa o comportamento atual, se a cobertura não existir; (2) mover sem mudar; (3) rodar os testes; (4) baixar o orçamento da catraca de S0; (5) commit com mensagem, SHA anterior e comando de rollback registrados.

**Nota sobre S1 (primeira):** o inventário diz que `EditorArea` lê `diffFiles` só quando `changesSlot` falta. A prova de S1 tem duas saídas: ramo nunca percorrido, e então a remoção é segura; ou percorrido em algum cenário, e então S1 vira "extrair para hook" e muda de tamanho. O plano aceita as duas.

**Nota sobre S6 a S9:** são as fatias de risco real (exclusão, criação, envio, Parar, Novo chat). Ficam depois das fatias baratas para que o padrão, a catraca e o ambiente de provas já estejam estáveis. S6 vem antes de S7 porque a exclusão toca menos fluxos que o primeiro envio. S9 só depois de S8 para que a chave de permissão única e a guarda de `podeEnviar` já tenham dono.

---

## 4. Critérios para encerrar o saneamento

### 4.1 O síndico ficou restrito à composição e à ligação entre módulos

O critério principal é **onde ficam as responsabilidades**. As linhas são indicador secundário.

**Gates automáticos** (no teste `sindicoFronteira` de S0, apertados a cada fatia):

1. `App.tsx` não importa `sessionsClient` nem outro cliente de I/O (`persistSession`, `removePersistedSession`, `createSessionWorktree`, `changeSessionWorkspace`, `pickSessionWorkspace`, `validateSessionWorkspace`). Só os hooks donos importam.
2. `App.tsx` não contém `addEventListener`, `setTimeout`/`clearTimeout`, `localStorage`, `fetch`, `crypto.randomUUID` nem `navigator.clipboard`.
3. `App.tsx` não declara `useEffect` de domínio. Teto de efeitos: zero, ou no máximo os poucos de ligação que a revisão listar por nome.
4. `useState` e `useRef` ficam restritos a estado puramente visual listado em allowlist nominal. Nenhum mapa por sessão ou chat (`*BySession`, `*ByChat`) no App.
5. Nenhuma função de produto no corpo: nada de `handle*` com ramificação de regra. Só delegações de uma linha e derivações.
6. Ninguém reatribui `ref.current` no corpo do render (resolve P-2) e nenhum `set*()` imperativo é chamado no render (resolve P-1).
7. O mesmo teste roda sobre `shell/WorkbenchShell.tsx`: **o JSX movido não pode ganhar estado nem regra**. Isso impede que S12 apenas troque linhas de arquivo.
8. Fronteira do módulo: `App.tsx` continua importando o `explorer-search` só pelo barrel (o `frontier.test.ts` existente segue verde).

**Indicador de tamanho:** `App.tsx` por volta de 200 a 300 linhas, conforme a estimativa do inventário. Se ficar acima disso com os oito gates verdes, não reprova. Se ficar abaixo com algum gate vermelho, não passa.

**Revisão de autoria:** tabela final "responsabilidade → dono → teste" (a seção 2.1 preenchida com os SHAs reais), conferida pela revisão técnica.

### 4.2 Provas de regressão

- Typecheck, build e `build:fs-server` verdes; ESLint focal nos arquivos tocados (o lint integral do App tinha erros legados de símbolos não usados, segundo o estado de 05/12; confirmar a base antes de comparar).
- **Matriz oficial** 216/203/0/13 (ou o placar vigente na partida), comparada **por nome**, incluindo os 13 skips históricos.
- **Suíte completa** com o perfil canônico, comparada nominalmente com a base. A única falha conhecida é `fatia07 DEBT-06`. Qualquer falha nova reprova.
- **Playwright em produção, três execuções seguidas, sem falha:** os sete cenários do estado de 14/12 (conclusão, recusa e dispensa e retomada da exclusão; Novo chat pela interface; workspace, Explorer, tema, 503 e 409; Parar em dois chats; Parar após Continuar), mais `sessao_01`, `sessao_02`, `sessao_04`, `sessao_arquivar_f5`, `conversa_fatia09`, `agir_fatia10` e `dois_chats_parar`. Perfil descartável provado por marcador exclusivo lido pela página.
- **Reprodução com e sem a mudança:** para cada fatia, o mesmo teste verde antes e depois (ou o teste novo verde no commit anterior), registrado na tabela da fatia.
- **Mutação dirigida opcional:** reverter uma linha da regra movida e confirmar que o teste da fatia falha.

### 4.3 Cenários a repetir no Windows (mesmo SHA, perfil descartável)

Gate técnico: `pwsh -NoProfile -File ./verificar.ps1` com árvore limpa, esperando o placar vigente. Depois, roteiro humano nos quatro eixos:

1. **Criação de chat.** (a) Pela landing, criar um chat privado e uma conversa de projeto; conferir uma sessão e uma primeira mensagem, pasta, modelo, modo e permissão escolhidos. (b) Em sessão aberta, **Novo chat** cria a segunda aba na mesma sessão; recarregar com F5 mantém as duas. (c) Envio repetido durante a criação não duplica histórico; falha de gravação seguida de nova tentativa preserva o texto. (d) Com exclusão ou pendência na sessão, o botão avisa e não cria. *Fatias: S7, S9.*
2. **Recuperação de conversa.** (a) Com A e B, alternar A → B → A durante carregamento atrasado; conferir título, histórico e raiz do Explorer. (b) F5 e reinício do servidor isolado com a mesma cópia do perfil; seleção conforme a política vigente. (c) Forçar falha ou carga parcial: o erro fica visível, o botão de nova tentativa funciona e a lista já salva sobrevive. (d) Aviso "Conversa não salva" aparece quando deve e some quando a recuperação conclui. (e) Perfil vazio e perfil da versão anterior. *Fatias: S6, S7, S9, S10.*
3. **Exclusão pendente.** (a) **Conclusão:** excluir conversa descartável; a pasta privada vai para a Lixeira nativa do Windows; origem esvaziada; registro limpo. (b) **Recusa da Lixeira:** a conversa fica como pendente, com origem e registro preservados; dispensar o aviso só oculta após dispensa ou F5. (c) **Retomada:** remover a causa controlada e usar "Retomar exclusão"; a exclusão conclui. (d) Edição em OUTRA conversa durante a exclusão não se perde. (e) Exclusões pendentes reais do proprietário ficam intocadas. *Fatia: S6 (e S12 na regressão final).*
4. **Interrupção de execuções.** (a) Parar em dois chats da mesma sessão: só o alvo para; o outro conclui. (b) Parar com execução pendente em cada chat, depois F5: nada duplica e o marcador aparece uma vez. (c) Parar após **Continuar**. (d) Mudar de A para B com resultado atrasado de A: o resultado cai em A uma vez, inclusive após F5. (e) Aprovação Manual (aprovar, negar, expirar, decisão tardia) e Permitir tudo na landing; sinal visual de 1800 ms. (f) Excluir sessão com execução viva: cancela antes do DELETE. *Fatias: S6, S8, S9.*

Cada repetição registra: SHA, comando, perfil, resultado esperado e obtido, e caminho do log ou vídeo.

### 4.4 Condição de saída

O saneamento do síndico encerra quando: (1) os oito gates de 4.1 passam; (2) a tabela responsabilidade → dono está preenchida e revisada; (3) as provas de 4.2 passam no SHA final, com comparação nominal; (4) o Windows de 4.3 repete no mesmo SHA; (5) o proprietário registra o aceite humano. **Este plano não registra aceite nem homologação.**

---

## 5. Riscos e decisões em aberto

| Item | Risco ou pergunta | Proposta |
|---|---|---|
| D-1 | Executar no piloto invalida a evidência Windows de `5900389` | Branch separado depois do aceite, ou rótulo "não homologado" (decisão do proprietário) |
| D-B | R13: caminho sem `changesSlot` pode existir | Prova de S1 decide entre remover e extrair |
| P-1 e P-2 | Injeção por setters e época no render dificultam a extração de R2, R4 e R5 | Tratar dentro de S7 e S8 (portas estáveis, época com dono único) |
| P-3 | `useMemo(..., [])` captura portas da primeira renderização | Teste de estabilidade em S8 antes de mover |
| P-7 | Possível atalho duplicado | Conferir em S5 antes de mexer |
| `useSessionCoordinator` | Já concentra criação, remoção e arquivamento no nível de dados (307 linhas). Se ganhar orquestração de UI, vira novo síndico | Manter só estado de sessões; orquestração fica nos hooks de `shell/` |
| Linha de base | Falha conhecida `fatia07 DEBT-06` | Registrar nominalmente; não corrigir dentro do saneamento |

---

## 6. Recomendação: qual fatia executar primeiro

**Primeiro S0 (sem código de produto), imediatamente seguido de S1.**

**S1 entrega:** retirar do `App.tsx` o estado e os handlers vestigiais de diffs e checks (`diffFilesBySession`, `selectedDiffFileBySession`, `checksExpandedBySession`, `expandedFoldersBySession` quando só alimentavam isso, e `updateDiffFilesForSession`, `selectDiffFile`, `acceptDiff`, `revertDiff`, `acceptAllDiff`, `revertAllDiff`, `toggleViewed`, `toggleChecks`, `rerunChecks`, `openCheck`, `preparePullRequest`, `mergeChanges`), cerca de 100 linhas, **precedido por um teste que prova que o caminho sem `changesSlot` não é percorrido**. O `EditorArea` fica intocado e recebe uma constante vazia.

**Por que ela primeiro:** é a de menor risco (estado que nasce e permanece vazio, avisos de mock), não toca em criação, exclusão, envio nem Parar, é independente das fatias com Windows obrigatório, e valida de uma vez o ambiente de provas, a catraca e o ritual de commit e rollback. Se a prova mostrar que o ramo é percorrido, a fatia vira extração para hook e o plano segue sem outras mudanças.

**Depois dela:** S2 e S3 (também sem Windows) e, só então, as fatias S6 a S9, que carregam os quatro cenários que o proprietário precisa repetir no Windows.
