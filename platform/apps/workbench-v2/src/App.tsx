import { WorkbenchMain } from './shell/WorkbenchMain'
import { WorkbenchShell } from './shell/WorkbenchShell'
import { useCallback, useMemo, useRef, useState } from 'react'
// FATIA-04 (4.4): módulo explorer-search via Barrel único — App NUNCA importa
// caminhos internos do módulo (fronteira LEGO, FT).
import { type WorkspaceUri } from './modules/explorer-search'
// FATIA-05 5.1 c1 — chassi (docs/24): Activity Bar à direita; views vêm do viewRegistry.
import { ExplorerView, SearchView, ScmView } from './shell/sideBar'
import { useLayoutState } from './shell/layoutState'
import { useTrocaDeSessao } from './shell/useTrocaDeSessao'
import { usePreferenciasPorChat } from './shell/usePreferenciasPorChat'
import { useTrocaDeWorkspace } from './shell/useTrocaDeWorkspace'
import { useExplorerDoWorkbench } from './shell/useExplorerDoWorkbench'
import { useTemaToast } from './shell/useTemaToast'
import { useMensagemAcoes } from './shell/useMensagemAcoes'
import { useFechamentoDeAba } from './shell/fechamentoDeAba'
import { useSincronizacaoDeLayoutDeSessao } from './shell/sincronizacaoDeLayoutDeSessao'
import { useAbasDoEditor } from './shell/useAbasDoEditor'
import { useEditorSurface } from './shell/EditorSurface'
import { useExclusaoDeSessao } from './shell/useExclusaoDeSessao'
import { useExclusaoDeChat } from './shell/useExclusaoDeChat'
import { SessionPersistenceError } from './services/sessions/sessionsClient'
import { criarGuardaDeEdicao, criarAcoesDaListaDeSessoes, criarNavegacaoDaListaDeSessoes, criarTrocaDeContextoDaLanding } from './shell/acoesDaListaDeSessoes'
import { viewsByIds, type ViewDescriptor } from './shell/viewRegistry'
import { ExplorerContextMenuHost } from './components/ExplorerContextMenuHost'
import { Info, X } from 'lucide-react'
import { initialProviders, searchResults as allSearchResults } from './data'
import { useSessionPersistence } from './services/sessions/useSessionPersistence'
import { useSessionCoordinator } from './services/sessions/useSessionCoordinator'
import { AvisosDasSessoes } from './services/sessions/AvisosDasSessoes'
import type { FonteEntreChats } from './domain/consultaEntreChats'
import { portaDialogos } from './shell/portaDialogos'
// FATIA 14 (RNF14-3): a tela de Personalizações é da CASA. O síndico só a
// renderiza — nenhum estado de personalização mora aqui.
import { PersonalizacoesView, type PersonalizationSection } from './bairros/2-inteligencia/casas/personalizacoes'
import { ConfiguracoesUnificadasHost } from './shell/ConfiguracoesUnificadasHost'
import { rotaDaSecao } from './domain/configuracoesUnificadas'
import type { SelecaoModelo } from './bairros/2-inteligencia/casas/conversa'
import { useCriacaoDeSessao } from './shell/useCriacaoDeSessao'
import { type DecisaoAprovacao, type MensagemSimples, type ModoAgir, type NivelPermissaoAgir } from './bairros/2-inteligencia/casas/agir'
import { useSuperficies } from './shell/useSuperficies'
import { type PedidoVisaoAgir } from './services/sessions/envioVisao'
import { type PedidoOriginaisAgir } from './services/sessions/reenvioOriginais'
import { useAprovacaoLocal } from './shell/useAprovacaoLocal'
import { useComandosDeExecucao } from './shell/useComandosDeExecucao'
import { useEpocaDeNavegacao } from './shell/useEpocaDeNavegacao'
import { useExecucaoDoWorkbench } from './shell/useExecucaoDoWorkbench'
import { useAtualizarEstadoConfirmado, useEstadoConfirmado } from './shell/useEstadoConfirmado'
import { prepararAnexosDaLanding } from './services/sessions/enviarComAnexos'
import { montarEnvio } from './services/sessions/montagemDeEnvio'
import type { DiffFile, Session } from './types'
import { completeChatRun } from './domain/sessionState'
import { resolveChatAtivoVisivel } from './domain/chatsCicloVida'
// FATIA 15 (D172 / RNF15-2): a IDENTIDADE da aba (de quem e', qual reusa, qual id
// nasce) sai do App. Fica no Bairro 1: e' politica de Workbench, sem IA.
// FATIA 15 Onda 2c-i (D148): a ponte que projeta as abas do módulo para a faixa
// central. É do bairro 1 (shell) — por aqui o App não desce abaixo do barrel.
import { useFaixaDeAbasNativas } from './shell/useFaixaDeAbasNativas'
import { criarComandosGrid, useNavegacaoMobile } from './shell/useNavegacaoMobile'
import { useHistoricoDeNavegacao } from './shell/useHistoricoDeNavegacao'

// FATIA 15 Onda 3 (D160): a fronteira shell↔módulo e a memória de abas saíram do App.
import { EditorCommandsSlot, ExplorerModuleSlot, ScmModuleSlot, SearchModuleSlot } from './shell/moduleSlots'
import { ACTIVE_SESSION_KEY } from './shell/persistenciaDeAbas'
import { partSizesForSession } from './domain/layoutPersistence'
import { useLayoutDoWorkbench } from './shell/useLayoutDoWorkbench'
import { useMenusDoWorkbench } from './shell/useMenusDoWorkbench'
import { usePreferenciasDeApresentacao } from './shell/usePreferenciasDeApresentacao'
import { useInvariantesDoWorkbench } from './shell/useInvariantesDoWorkbench'
// FATIA 15 Onda 3 (D161): as perguntas de ambiente e a regra do histórico do
// compositor saíram do App — elas são do DOMÍNIO, não do síndico. A regra do
// histórico estava duplicada aqui e no ChatInput; agora existe uma só.
import { timeLabel } from './domain/appRuntime'
import { useGestaoDeRascunhos } from './shell/useGestaoDeRascunhos'
import { ChatDaSessao } from './components/ChatDaSessao'

import { useLandingContext } from './hooks/useLandingContext'
import { useDestinoDoWorkbench } from './shell/useDestinoDoWorkbench'
import { useContextoDoEditorNoExplorer } from './shell/useContextoDoEditorNoExplorer'
import { SessionLanding } from './components/SessionLanding'
import { SessionSidebar } from './components/SessionSidebar'
import { SessionsPicker } from './components/SessionsPicker'
import { Titlebar } from './components/Titlebar'


const BOOT_SESSION_ID = 'draft-empty'
// 4.8-B3 (hotfix): o Browser NÃO abre por padrão — começar com uma aba Browser
// ativa escondia a barra auxiliar (regra Browser→aux bar oculta) e cobria o
// Explorer no boot. O estado "sem abas / sem browsers" já é válido (é o que
// resta ao fechar a aba). Novos browsers vêm de `createBrowser` (botão da UI).

// FATIA-05 5.3 (RF-05): a maquete "Changes N" (`initialDiffFiles`/`buildProjectDiffFiles`) foi removida.
// O estado `diffFilesBySession` foi removido (S1): o painel Changes real vem do módulo via changesSlot.
// O DiffView mock no EditorArea é fallback para shell-sem-módulo e recebe array vazio.


interface AppProps {
  /** Test-only dependency injection; production always hydrates from SQLite. */
  initialSessionSnapshot?: Session[]
}

export default function App({ initialSessionSnapshot }: AppProps = {}) {
  const sessionCoordinator = useSessionCoordinator({
    initialSessionSnapshot,
    activeSessionKey: ACTIVE_SESSION_KEY,
    bootSessionId: BOOT_SESSION_ID,
  })
  const {
    sessions, sessionsRef, setSessions, sessionsHydrated,
    activeSessionId,
    visibleSessionIds,
    activeChatBySession,
    hydrationError: sessionLoadError,
    hydrationPartial: sessionLoadPartial,
    setHydrationPartial: setSessionLoadPartial,
    retryHydration,
    activateSession,
    activateChat,
    recoverSession,
    activatePeerSession,
    closeVisibleSession: closeCoordinatorVisibleSession,
    removeSession,
    openCreatedSession,
    criarChatNaSessao,
    fecharChatNaSessao,
    reabrirChatNaSessao,
    limparSelecaoDoChat,
    toggleSessionArchived,
  } = sessionCoordinator
  // P-C §2 — identidades em exclusão (suspensão de autosaves/envio) e falhas
  // visíveis vivem em `shell/useExclusaoDeSessao.ts` (S6/R4).
  // O espelho vivo é o do coordenador: ele é atualizado de forma síncrona pelo
  // `setSessions` e não pode ser sobrescrito por um render intermediário com
  // uma lista antiga (o primeiro envio começa antes de o React materializar a
  // sessão recém-criada).
  // (E14/R-022/R-026) Sessions Part grid: ids das sessões visíveis lado a lado.
  // Por padrão só a sessão ativa é visível (arranjo single). Abrir uma sessão
  // "ao lado" anexa um peer; o grid renderiza uma view por sessão visível.
  const activeChatRef = useEstadoConfirmado(activeChatBySession)
  const hydrationView = useEstadoConfirmado({ sessions, activeSessionId })
  const [fonteHistorica, setFonteHistorica] = useState<FonteEntreChats>()
  const {
    newSessionLanding, setNewSessionLanding, selectedWorkspace, setSelectedWorkspace,
    landingContexto, setLandingContexto, rascunhoLanding, setRascunhoLanding,
    tentativaLanding, newSessionState,
  } = useLandingContext()

  // FATIA 07 (DEBT-06, opção C aprovada 15/10): na tela inicial (nenhuma sessão),
  // a pasta escolhida em "Usar esta pasta" já comanda o Explorer — o efeito de boot
  // abaixo reage a esta dependência, então a árvore troca na hora (sem mensagem no
  // chat e sem F5). Com sessão ativa, a pasta continua vindo da sessão (inalterado).
  const hasSessions = sessions.some((session) => !session.automation)
  const landingVisible = newSessionLanding || !hasSessions
  const editorSessionId = landingVisible ? BOOT_SESSION_ID : activeSessionId
  const explorerSession = sessions.find((session) => session.id === activeSessionId)
  const explorerChat = explorerSession ? resolveChatAtivoVisivel(explorerSession, activeChatBySession) : undefined
  const explorerWorkspacePath = landingVisible ? (landingContexto === 'workspace' ? selectedWorkspace?.path : undefined) : (explorerSession?.workspacePath ?? undefined)
  // Uma conversa usa portas próprias vinculadas ao dono persistido; somente a
  // landing sem conversa continua no seletor de pasta preexistente.
  const explorerContext = !landingVisible && explorerSession && explorerChat
    ? `/api/explorer/${encodeURIComponent(explorerSession.id)}/${encodeURIComponent(explorerChat)}` : ''
  const explorerEnabled = landingVisible ? !!explorerWorkspacePath : !!explorerContext
  // FATIA-05 5.8-c1 (RF-P-05): a coluna "Detalhes" não existe mais → o estado do shell é constante `false`.
  // O campo `auxiliaryVisible` continua nos tipos/persistência do domínio só por compatibilidade (D2.72: remover depois).
  const auxiliaryVisible = false

  const [auxiliaryTab, setAuxiliaryTab] = useState<'changes' | 'files'>('changes')
  // FATIA-05 5.1 c2 — estado do chassi (view ativa, Side Bar visível/largura) persistido em workbench.layoutState.v1.
  const layout = useLayoutState(explorerWorkspacePath)
  // FATIA-05 5.7 (D6): sessões cujo Editor Anexo tem abas (`editor.attachExpanded/attachCollapsed`).
  // A AuxiliaryBar fica montada enquanto o anexo tiver abas, independente da coluna "Detalhes"
  // (`auxiliaryVisible`) e do gate do Browser — senão o clique no Explorer cai em `pendingAttachOpen`
  // e só abre após F5 (bug do vídeo, docs/25 P20).
  // FATIA 15 Onda 3 (D164): `attachExpandedSessions` saiu. Ver comentário no handler de eventos.
  // FATIA 15 Onda 2c-i: versão das abas do módulo. A projeção é leitura pura de
  // `attach.getTabs`, que não é reativa; quem avisa que mudou é o onEvent do módulo,
  // então cada evento de aba bumpa esta versão e o useMemo que projeta recalcula.
  // Sem isto a faixa central não refletiria abrir/fechar/ativar feitos pelo módulo.
  const rightViews = useMemo(() => viewsByIds(layout.state.viewLayout.sideBar), [layout.state.viewLayout.sideBar])
  const panelViews = useMemo(() => viewsByIds(layout.state.viewLayout.panel), [layout.state.viewLayout.panel])
  const {
    explorerMenusRef, explorerContextMenu, setExplorerContextMenu, activityBarMenu,
    abrirMenuActivityBar, fecharMenuActivityBar, executarMenuActivityBar,
  } = useMenusDoWorkbench(layout)

  // R9 — Explorer boot (extraído para shell/useExplorerBoot.ts).
  const {
    explorerModule, explorerModuleRef, moduloAbasVersao, scmBadge,
    handleExplorerFileOpenedRef, handleModuleNavigationRef,
  } = useExplorerDoWorkbench({
    explorerEnabled, explorerWorkspacePath, explorerContext, landingVisible,
    explorerSession, landingContexto, selectedWorkspace, explorerMenusRef, setExplorerContextMenu,
  })
  // E4 — estado de layout por sessão: ao sair capturamos auxiliaryVisible +
  // activeViewContainerId; ao voltar restauramos. Working sets (abas/browser)
  // são preservados separadamente e nunca limpos ao alternar de sessão.

  // D171: o fluxo de "pasta real" via File System Access saiu daqui. Medido antes
  // de remover: `fileSystemEntries`, `fileSystemRootName` e `fileSystemLoading`
  // eram ESCRITOS e nunca lidos (1 ocorrência cada — a da própria declaração),
  // e `handlePickDirectory`/`handleClearDirectory` não tinham chamador nenhum.
  // Com `handleOpenFileHandle` fora na D159, o File System Access não tinha mais
  // caminho vivo: toda abertura de arquivo passa pelo módulo (attach.open), que
  // fala com o servidor. Manter 54 linhas de estado morto no App era lixo que o
  // próximo leitor tentaria interpretar. `domain/fileSystem.ts` FICA: é a base
  // que o seletor de workspace usa (`pickSessionWorkspace`).

  // FATIA 15 Onda 3 (D159): `handleOpenFileHandle` saiu daqui. Era o ÚNICO criador de aba
  // nativa COM `content` e estava ÓRFÃO desde a 4.7 (declaração sem nenhum chamador — D150 §4).
  // Toda abertura de arquivo passa pelo módulo (`attach.open`), que escreve/lê pelo servidor
  // em vez de usar File System Access. Com ele fora, o ramo do `<Editor>` antigo do
  // EditorArea fica comprovadamente inalcançável: nenhuma aba `file` do App carrega `content`.

  // R-030 — o gatilho observável por sessão vive no shell
  // (./shell/sincronizacaoDeLayoutDeSessao.ts). `liveLayoutRef` espelha o
  // estado renderizado da sessão que sai, para a captura lê-lo.
  // Espelho mutável do valor renderizado: lido pelas portas do layout no
  // disparo (updaters reexecutados durante a renderização não podem ler o
  // binding `const` `editorContentVisible`, declarado mais abaixo — TDZ).
  const editorContentVisibleRef = useRef(false)
  // FATIA 14: o estado de personalizações (harness ativo, enablement dos
  // built-ins, itens agregados e o pipeline de plugins R-065) SAIU do síndico e
  // foi para a casa Personalizações, que carrega dados REAIS do servidor em vez
  // do mock E16. RNF14-3: App.tsx não cresce — encolhe.
  //
  // O que NÃO foi apagado: os módulos de domínio aiCustomizations.ts,
  // aiCustomizationsData.ts, agentPlugins.ts, agentPluginsData.ts, a view
  // components/CustomizationsView.tsx e os testes de todos eles continuam
  // intactos. A SPEC 2H limita a v1 a Visão geral + Habilidades + Ferramentas;
  // D182 mostra categorias futuras apenas para informar indisponibilidade;
  // os serviços correspondentes continuam reservados às fatias futuras.
  // Auxiliary sections mirror the reference view state: collapse/expand is
  // remembered by session instead of leaking between independent workspaces.
  // Changes are resolved from the active session, matching the reference
  // SessionChangesEditor input instead of sharing accept/view state globally.
  // S1: diffFilesBySession removido — painel Changes real vem do módulo via changesSlot.
  // R1 — Preferências por chat (modelo, modo, permissão, auto-delete, rascunhos, histórico do compositor).
  // Extraído para shell/usePreferenciasPorChat.ts — o hook é dono do estado e da persistência.
  const preferenciasPorChat = usePreferenciasPorChat()

  // Refs para acessar os mapas internos do hook (modelo/modo por chat) em callbacks
  // que precisam da leitura mais recente sem depender de closures.
  const escolhaModeloAtual = useEstadoConfirmado(preferenciasPorChat._modelByChatMap())
  const escolhaModoAtual = useEstadoConfirmado(preferenciasPorChat._modeByChatMap())

  const {
    mobilePane, setMobilePane, navStack, setNavStack, isSinglePane, isPhone,
    sessionPickerOpen, showSessionPicker, closeSessionPicker, showMobileChat, temCamadaMobile,
    iniciarToque, concluirToque,
  } = useNavegacaoMobile()
  // ISessionsManagementService — registro de providers (ordem estável) usado
  // para resolver o provider dono de uma nova sessão (R-002).
  const { management, descartarRascunho } = useGestaoDeRascunhos(initialProviders)
  // D88: o modo do editor CENTRAL persistido e a visibilidade do editor agora
  // vivem em shell/useLayoutDoWorkbench.ts (S4/R6). A não confundir com
  // `layout.state.editorMaximized` (shell/layoutState.ts), que maximiza a coluna anexa.
  // (R-BUG/Val2) — Estado compartilhado de novas sessões (landing). Persiste no
  // localStorage e é herdado pela primeira sessão criada a partir da landing.
  // (R-BUG/Val2) Sincroniza o newSessionViewState com a preferência atual de
  // aux bar. Assim, quando o usuário for para a landing (excluir todas as
  // sessões), a próxima sessão criada herda a preferência deixada.
  const { theme, toast, handleToggleTheme, notify, limparToast } = useTemaToast()
  // S4/R6 — layout do workbench: visibilidade (sidebar/terminal/editor), largura
  // da barra, tamanhos do split por sessão, persistência e resize. Os handlers
  // leem a sessão ativa e o editorContentVisible no DISPARO (nunca no boot).
  const {
    layoutPersistido,
    sidebarVisible, setSidebarVisible, terminalVisible, setTerminalVisible, sidebarWidth,
    partSizesBySession,
    editorMaximized, editorHidden, setEditorHidden,
    panelGroupRef, surfaceGroupRef,
    startSidebarResize, resetSidebarWidth, handleToggleSidebar, handlePanelLayout, resetPartSizes,
    handleToggleEditorHidden, revealEditor, handleToggleEditorMaximized,
  } = useLayoutDoWorkbench({
    notify,
    getActiveSessionId: () => activeSessionId,
    getEditorContentVisible: () => editorContentVisibleRef.current,
  })
  const { agentLayout, autoScrollChat, setAutoScrollChat } = usePreferenciasDeApresentacao()
  const { execucaoDeConversa, usoPorChat, setUsoPorChat, pendingResponseTimers } = useExecucaoDoWorkbench({
    sessionsRef, preferenciasPorChat, notify,
    updateSession: (id, atualizar) => updateSession(id, atualizar),
    explorerModuleRef,
  })
  // Editor resources are keyed by an explicit monotonic sequence because
  // Date.now() alone can collide when the user creates tabs quickly.
  // D174: a faixa NATIVA tem um unico dono de estado/memoria no shell. O App
  // segue orquestrando recursos de browser e a porta do modulo (sem copia das abas).
  const activateModuleTab = useCallback((sessionId: string, uri: string) => {
    explorerModuleRef.current?.attach.activateTab?.({ sessionId, uri: uri as WorkspaceUri })
  }, [])
  const showActivatedEditor = useCallback(() => setMobilePane('editor'), [])
  const {
    editorTabs, activeTabId, setActiveTabId, browserViews,
    activeGlobalTabId,
    activateEditorTab, acceptModuleNavigation, preferredEditorTabForSession, rotasLegadas,
    openEditorTab: openNativeTab, createBrowser, closeNativeTab, removeSessionResources,
    reorderNativeTabs,
    navigateBrowser, browserBack, browserForward, reloadBrowser, setBrowserStatus, setBrowserViewport,
  } = useFaixaDeAbasNativas(activateModuleTab, showActivatedEditor, editorSessionId)

  const {
    searchQuery, setSearchQuery, searchFocusRequest, filteredSearchResults, openSearch,
    customView, customViewActive, closeCustomViewGrid, aplicarVisibilidade,
    config, abrirConfiguracoes, openProviders, openConfig, openCustomizations,
  } = useSuperficies({
    allSearchResults, layout, rotasLegadas, setTerminalVisible, setEditorHidden,
  })

  // 5.5: mesma fábrica de conteúdo para Side Bar e Views Panel — a view só muda de pai (mount 1× por host; ver ModuleSlots)
  const renderShellView = (view: ViewDescriptor) => (view.id === 'explorer'
    ? <ExplorerView slot={explorerModule ? <ExplorerModuleSlot module={explorerModule} /> : undefined}
        // C-1/B3 — o seletor de pasta é da LANDING (entrada de sessão nova);
        // dentro de uma sessão Chat não há o que abrir e o botão não aparece.
        onOpenFolder={!explorerEnabled && landingVisible ? () => void handlePickWorkspace() : undefined} />
    : view.id === 'search'
      ? <SearchView slot={explorerModule ? <SearchModuleSlot module={explorerModule} focusRequest={searchFocusRequest} /> : undefined} />
      : view.id === 'scm'
        ? <ScmView slot={explorerModule ? <ScmModuleSlot module={explorerModule} /> : undefined} />
        : null)
  // Estado inicial vazio (todas as sessões excluídas). Em vez de trocar por uma
  // tela cheia que esconde as laterais, mantemos o shell montado e usamos uma
  // sessão "rascunho" vazia como sessão ativa; a coluna central mostra o input
  // centralizado (landing) enquanto sidebar e barra auxiliar permanecem visíveis.
  // A landing depende da lista primária (visível ao usuário) estar vazia; runs de
  // automação ficam fora da lista e, portanto, não contam para "há sessões".
  const { activeSession, persistedActiveSession, activeChatId, activeSessionLabel } = useDestinoDoWorkbench({
    sessions, activeSessionId, activeChatBySession, hasSessions, landingVisible, bootSessionId: BOOT_SESSION_ID,
  })
  // S1: diffFilesBySession removido — array vazio para compatibilidade com EditorArea fallback.
  const activeDiffFiles: DiffFile[] = []
  const selectedDiffFileId: string | undefined = undefined
  const chatKey = `${activeSession.id}:${activeChatId}`
  const selectedModel = preferenciasPorChat.obterModelo(chatKey)
  const selectedMode = preferenciasPorChat.obterModo(chatKey) ?? 'agent'
  const navegacaoEnvio = useEpocaDeNavegacao(landingVisible, activeSessionId, activeChatId, selectedModel, selectedMode)
  // S5/R7 — abas do editor: projeção das abas do módulo, fusão no derivado,
  // seleção, reordenação, divisão, seleção de diff/browser e as derivações do
  // painel lateral pertinentes às abas (sidePaneState/editorContentVisible/…)
  // vivem em ./shell/useAbasDoEditor; a montagem e os atalhos vivem em
  // ./shell/EditorSurface (R8). O estado das abas nativas continua em
  // ./shell/useFaixaDeAbasNativas; o fechar, em ./shell/fechamentoDeAba.
  const {
    abasProjetadasDoModulo,
    visibleEditorTabs,
    haAbasDoCorpoCentral,
    moduloMontaCentro,
    moduloMontaChanges,
    moduloTemDivisao,
    codeEditorUnavailable,
    sidePaneState,
    editorContentVisible,
    tabBarVisible,
    chatCentered,
    selectEditorTab,
    handleReorderEditorTabs,
    handleSplitEditor,
    handleOpenToSide,
    openEditorTab,
    openBrowser,
    openDiff,
  } = useAbasDoEditor({
    editorTabs,
    activeTabId,
    activateEditorTab,
    openNativeTab,
    reorderNativeTabs,
    createBrowser,
    explorerModule,
    explorerModuleRef,
    moduloAbasVersao,
    activeSessionId,
    isSinglePane,
    agentLayout,
    setAuxiliaryTab,
    editorHidden,
    auxiliaryVisible,
    notify,
    revealEditor,
    trocarParaSessao: (sessaoId) => apresentarTrocaDeSessao({ sessionId: sessaoId, origem: 'lista' }),
  })
  useAtualizarEstadoConfirmado(editorContentVisibleRef, editorContentVisible)
  // (E7/R-044) O detalhe é transiente sob uma aba Browser enquanto o editor está
  // visível — some ao ativar Browser e retorna ao voltar p/ Changes/Files. Se o
  // editor for oculto com Browser ativo, o painel mostra o fallback Changes/Files.
  // FATIA 15 Onda 3 (D165): `layoutController` saiu. Ele existia para responder uma pergunta
  // só — "esta plataforma renderiza a coluna de detalhes?" — e quem a fazia era o gate de
  // render da coluna, removido na D156. Depois disso, `createLayoutController` era chamado a
  // cada mudança de `isSinglePane` e o resultado não era lido por ninguém.
  // O DOMÍNIO `domain/layoutController.ts` continua inteiro e testado (layoutController.test.ts):
  // o que saiu foi a instanciação sem consumidor no síndico, não a regra de plataforma.
  // R-030 — espelha o estado de layout RENDERIZADO da sessão ativa para o ref
  // que a captura (no autorun) lê ao sair da sessão. Atualizado a cada render:
  // enquanto a sessão não troca, este é o estado "ao vivo"; no instante da troca
  // ainda reflete a sessão que sai (a restauração da nova só ocorre no autorun).
  const liveLayoutRef = useEstadoConfirmado({ auxiliaryVisible, activeViewContainerId: auxiliaryTab })

  // R-030 — o hook instala e devolve o handle; o App só o usa nas trocas passivas.
  const { layoutSyncRef, esquecerSessao } = useSincronizacaoDeLayoutDeSessao({
    initialPreviousResource: BOOT_SESSION_ID,
    liveLayoutRef,
    onRestoreIncoming: (viewContainerId) => setAuxiliaryTab(viewContainerId),
    getSessaoAtivaId: () => activeSessionId,
    getSessoesVisiveis: () => visibleSessionIds,
    chaveDoEspelho: `${activeSessionId}|${visibleSessionIds.join(',')}`,
  })

  const activePartSizes = partSizesForSession({ shell: layoutPersistido.current.shell, partSizesBySession }, activeSession.id)
  const unreadCount = sessions.filter((session) => session.unread).length

  useInvariantesDoWorkbench({
    sessions, browserViews, editorTabs, sessaoAtiva: persistedActiveSession.id,
    activeChatBySession, bootSessionId: BOOT_SESSION_ID,
  })

  // T2 — a decisão da guarda sai do App; a leitura do dirty fica no shell via
  // API pública do módulo (temEdicaoPendenteNaSessao). Cada ação decide sozinha.
  const { temDirtyApp, podeComAviso } = criarGuardaDeEdicao(explorerModule, activeSession.id, landingVisible, notify)
  const { updateSession, markNestedChatRead, handleReorderSessions, alternarFixada, renomear, gerenciarAcessoAoHistorico, alternarLido, renomearChat } =
    criarAcoesDaListaDeSessoes(setSessions, notify)
  const mudarContextoDaLanding = criarTrocaDeContextoDaLanding(podeComAviso, setLandingContexto)

  const {
    workspacePickerPending, workspaceChangePending, workspaceNativePickerAvailable,
    handlePickWorkspace, handleChangeActiveWorkspace, handleBrowseActiveWorkspace,
  } = useTrocaDeWorkspace({
    notificar: notify, podeComAviso,
    sessaoAtiva: () => sessionsRef.current.find(sessao => sessao.id === activeSessionId),
    temSessoes: () => hasSessions,
    landingVisivel: () => landingVisible,
    setWorkspaceSelecionado: setSelectedWorkspace,
    setLandingContexto,
    atualizarSessaoNoEstado: (id, campos) => updateSession(id, sessao => ({ ...sessao, ...campos })),
  })

  // T1 — apresentação da troca de sessão: o síndico só injeta as portas; o
  // shell cuida dos efeitos (landing, custom view, aba do editor, mobile, nav).
  const { apresentarTrocaDeSessao, apresentarCamadaMobile, tratarVoltaMobile, aplicarPromocaoDePeer } = useTrocaDeSessao({
    landingVisivel: landingVisible,
    sessaoAtivaId: activeSessionId,
    setNewSessionLanding,
    removerRecursosDoBoot: () => removeSessionResources(BOOT_SESSION_ID),
    customView,
    aplicarVisibilidade,
    ativarSessao: activateSession,
    ativarChat: activateChat,
    reabrirChatNaSessao,
    marcarChatComoLido: markNestedChatRead,
    ativarAbaDoEditor: (sessionId) => activateEditorTab(preferredEditorTabForSession(editorTabs, sessionId, activeTabId)),
    setMobilePane,
    setNavStack,
    definirRecursoAnterior: (sessionId) => layoutSyncRef.current?.setPreviousResource(sessionId),
    temEdicaoPendente: temDirtyApp,
    notificar: notify,
    ehTelefone: isPhone,
    navStack,
  })

  // (R-077) Back-navigation mobile: o shell trata (o back dispensa a camada
  // do topo); o App só repassa a chamada.
  const handleMobileBack = tratarVoltaMobile

  const { openSessionBeside, closeVisibleSession } = criarComandosGrid({
    activeSessionId, visibleSessionIds, activatePeerSession, closeCoordinatorVisibleSession,
    apresentarTrocaDeSessao, aplicarPromocaoDePeer, notify,
  })

  // S6/R4 — arquivar, agrupar e excluir (estado local + limpeza orquestrada).
  const {
    excluindo, falhasExclusao,
    handleToggleArchived, handleAssignGroup, handleRemoveGroup, handleDelete, retomarLimpezaExclusao,
  } = useExclusaoDeSessao({
    sessions,
    getSessions: () => sessionsRef.current,
    updateSession,
    toggleSessionArchived,
    activeSessionId,
    activeTabId,
    setActiveTabId,
    setTerminalVisible,
    notify,
    limparTimersDaSessao: (id) => execucaoDeConversa.limparTimersDaSessao(id),
    removerRecursosDaSessao: removeSessionResources,
    confirmar: (pedido) => portaDialogos().confirmar(pedido),
    cancelarTodasDaSessao: execucaoDeConversa.cancelarTodasDaSessao,
    idDeCorrelacaoDoErro: (erro) => erro instanceof SessionPersistenceError ? erro.correlationId : undefined,
    descartarRascunho,
    removerSessao: removeSession,
    esquecerSessao,
    limparPreferenciasDaSessao: (id) => preferenciasPorChat.limparChavesDaSessao(id),
    abaPreferidaDaSessao: (tabs, id) => preferredEditorTabForSession(tabs, id, activeGlobalTabId.current),
    ativarAbaDoEditor: activateEditorTab,
    definirRecursoAnterior: (id) => layoutSyncRef.current?.setPreviousResource(id),
    removerPendenciaDeCarregamento: (id) => setSessionLoadPartial((current) => current?.filter(item => item.sessionId !== id)),
  })

  // C-CHATS — exclusão INDIVIDUAL de chat: a sessão fica viva; só o alvo sai.
  // A regra mora em domain/exclusaoChat; o estado local no hook irmão de
  // useExclusaoDeSessao (a suspensão de salvamento da SESSÃO não é reutilizada:
  // a sessão segue sendo salva normalmente durante a exclusão do chat).
  const {
    excluindoChats,
    handleDeleteChat,
    retomarExclusaoDeChat,
    falhasExclusaoChat,
  } = useExclusaoDeChat({
    getSessions: () => sessionsRef.current,
    updateSession,
    activateChat,
    limparSelecaoDoChat,
    confirmar: (pedido) => portaDialogos().confirmar(pedido),
    cancelExecuteDoChat: (id, chatId) => execucaoDeConversa.cancelarExecucoesDoChat(id, chatId),
    limparPreferenciasDoChat: (chatKey) => preferenciasPorChat.limparChavesDoChat(chatKey),
    limparTimersDoChat: (id, chatId) => execucaoDeConversa.limparTimersDoChat(id, chatId),
    notify,
    idDeCorrelacaoDoErro: (erro) => erro instanceof SessionPersistenceError ? erro.correlationId : undefined,
  })

  const persistence = useSessionPersistence(sessions, sessionsHydrated, (copy, source, savedSource) => {
    recoverSession(copy, source, savedSource)
  }, excluindo)

  useContextoDoEditorNoExplorer({
    explorerModule, sessionId: activeSession.id, setExplorerContextMenu, revealEditor,
    acceptModuleNavigation, handleExplorerFileOpenedRef, handleModuleNavigationRef,
  })

  // A identidade da conversa vai como parâmetro: é ela que permite ao servidor
  // resolver a raiz de projeto. O caminho NUNCA é enviado pela tela (F1/D113).
  const alvoPersonalizacoes = { sessionId: activeSession.id, chatId: activeChatId }

  // Seção viva = a ROTA do modal (uma fonte só); `serial` só reaplica o pedido.
  const secaoLegada = { section: (config.rota.subsecao ?? 'visao') as PersonalizationSection, serial: 0 }

  const customizationsSurfaceEmbedded = (
    <PersonalizacoesView embedded alvo={alvoPersonalizacoes} sectionRequest={secaoLegada} />
  )

  const customizationsSurface = (
    <PersonalizacoesView alvo={alvoPersonalizacoes} sectionRequest={secaoLegada} />
  )

  // Hide/Show Editor (⌥⌘E) — o estado do editor vive em shell/useLayoutDoWorkbench.ts (S4/R6); o síndico só invoca o hook.
  // Par mutuamente exclusivo editor/detalhe: ocultar o editor cai em "detail-only" e, como o
  // painel nunca pode ficar vazio, garante que a barra auxiliar (detalhe) esteja visível como fallback.
  //
  // (R-040) O DockedAuxiliaryBarController governa a transição: entrar em Detail-only FECHA
  // as abas não-acopladas (mantém Changes/Files), CAPTURANDO as restauráveis (Browser/
  // Customizations) e DESCARTANDO as não-restauráveis (Search untitled sujo). Mostrar o
  // editor restaura as capturadas ao fim.
  // D181: ocultar é layout; todos os donos de abas/modelos permanecem vivos.

  // Toggle Details (⌥⌘L). "Gated": só atua quando a aba ativa tem detalhe
  // acoplado (Changes/Files). Esconder o detalhe com o editor oculto revelaria um
  // painel vazio — nesse caso, revela o editor de volta.

  // T3 — o roteador de fecha-aba vive no shell (./fechamentoDeAba); o App só
  // injeta as portas (anexos do módulo, abas projetadas, estado do painel).
  const { fecharAba: closeEditorTab } = useFechamentoDeAba({
    editorTabs,
    abasProjetadas: abasProjetadasDoModulo,
    sidePaneState,
    haAbasDoCorpoCentral,
    moduloMontaCentro,
    requestCloseTab: explorerModuleRef.current?.attach.requestCloseTab?.bind(explorerModuleRef.current?.attach),
    closeNativeTab,
    sessaoAtivaId: activeSession.id,
  })

  // S7/R2 — criação de sessão e primeiro envio: o “+” global, a abertura
  // pós-criação, as pré-condições e o envio (controlador de fases no domínio)
  // vivem em ./shell/useCriacaoDeSessao; o App só conecta as portas (mesmo
  // padrão dos outros donos extraídos). A recuperação de rascunho/anexos em
  // falha e o chat de destino com modelo/modo/permissão do snapshot ficam
  // intactos — o fluxo C-2 não mudou de comportamento.
  const { handleNewSession, handleLandingSubmit, preCondicoesPrimeiroEnvio, capturarContextoDaLanding } = useCriacaoDeSessao({
    workspacePickerPending,
    workspaceChangePending,
    podeComAviso,
    selectedWorkspace,
    setSelectedWorkspace,
    newSessionLanding,
    setNewSessionLanding,
    setLandingContexto,
    setMobilePane,
    setAuxiliaryTab,
    newSessionState,
    sessions,
    activeSessionId,
    sessionsRef,
    setSessions,
    openCreatedSession,
    removeSessionResources,
    layoutSyncRef,
    navegacaoEnvio,
    preferenciasPorChat,
    prepararAnexos: prepararAnexosDaLanding,
    enviar: (texto, anexos, destino, selecao, opcoes) => handleSend(texto, anexos, destino, selecao, opcoes),
    notify,
  })

  const { approved, handleApprove } = useAprovacaoLocal({
    sessionsRef,
    atualizarSessao: updateSession,
    completarRun: completeChatRun,
    timers: pendingResponseTimers,
  })

  /**
   * FATIA 10 — liga o AGIR no chat: o mesmo lugar da FATIA 09, agora com
   * ferramentas de arquivo. O texto continua crescendo em pedaços e os
   * cartões (ler/criar/…) nascem, esperam o dono e mostram o resultado
   * presos à resposta (SPEC PARTE 2D §5). Parar continua silencioso.
   * FATIA 11: o teto pausa com o cartão "continuar?" (MESMO fluxo, orçamento
   * cheio) — o pedido novo e o "continuar" dividem os ouvintes.
   */
  const iniciarAgirReal = (
    sessionId: string,
    chatId: string,
    responseId: string,
    historico: MensagemSimples[],
    aoConcluir?: () => void,
    modelSelection: SelecaoModelo = { tipo: 'auto' },
    instrucaoHumana?: string,
    // C-2: snapshot explícito do 1º envio (modo/permissão/sessão persistidos); sem opções o chat é a fonte.
    opcoes?: { modo?: ModoAgir; permissao?: NivelPermissaoAgir; sessao?: Session; vision?: PedidoVisaoAgir; originais?: PedidoOriginaisAgir; somenteGuardarAnexos?: boolean; somenteTexto?: boolean; somenteFerramentaAnexos?: boolean },
  ): void => {
    // T7 — a montagem do run vive no serviço; o App só delega.
    execucaoDeConversa.iniciar({ sessionId, chatId, responseId, historico, aoConcluir, modelSelection, instrucaoHumana, opcoes })
  }

  // T11 — as decisões de cartão vivem no coordenador (execucaoDeConversa); o App só liga.
  const decidirFerramenta = (sessionId: string, chatId: string, messageId: string, ferramentaId: string, decisao: DecisaoAprovacao): void =>
    execucaoDeConversa.decidirFerramenta(sessionId, chatId, messageId, ferramentaId, decisao)
  const decidirAguardarComando = (sessionId: string, chatId: string, messageId: string, ferramentaId: string, decisao: 'continuar' | 'parar'): void =>
    execucaoDeConversa.decidirAguardarComando(sessionId, chatId, messageId, ferramentaId, decisao)
  const decidirContinuar = (sessionId: string, chatId: string, messageId: string, continuarId: string, decisao: 'continuar' | 'parar'): void =>
    execucaoDeConversa.decidirContinuar(sessionId, chatId, messageId, continuarId, decisao)

  const handleSend = montarEnvio({
    destinoAtivo: { sessionId: activeSession.id, chatId: activeChatId },
    navegacaoEnvio,
    sessionsRef,
    hydrationView,
    activeChatRef,
    modeloAtual: chave => escolhaModeloAtual.current[chave] ?? 'Auto',
    modoAtual: chave => escolhaModoAtual.current[chave] ?? 'agent',
    temExecucao: execucaoDeConversa.temExecucao,
    excluindo,
    possuiPendencia: persistence.possuiPendencia,
    registrarFalha: persistence.registrarFalhaDeEnvio,
    confirmarSalvamento: persistence.confirmarSalvamento,
    setSessions,
    preferenciasPorChat,
    management,
    notify,
    iniciarAgirReal,
    timeLabel,
    selectedMode,
  })

  const { handleStop, handleRetomarOriginais, handleRegenerate } = useComandosDeExecucao({
    sessaoId: activeSession.id,
    chatId: activeChatId,
    sessionsRef,
    navegacaoEnvio,
    hydrationView,
    activeChatRef,
    obterModelo: preferenciasPorChat.obterModelo,
    obterModo: preferenciasPorChat.obterModo,
    modeloAtual: chave => escolhaModeloAtual.current[chave] ?? 'Auto',
    modoAtual: chave => escolhaModoAtual.current[chave] ?? 'agent',
    execucao: execucaoDeConversa,
    excluindo,
    atualizarSessao: updateSession,
    iniciarRun: iniciarAgirReal,
    timers: pendingResponseTimers,
    tempo: timeLabel,
    notificar: notify,
  })

  // S2: ações de mensagem extraídas para shell/useMensagemAcoes (clipboard + toast)
  // e domain/mensagemAcoes (lógica pura de atualização).
  // notify vem do useTemaToast do App — evita segunda instância.
  const mensagemAcoes = useMensagemAcoes({
    sessions,
    atualizarSessao: updateSession,
    notify,
  })

  // S1: diffFilesBySession removido — handlers no-op para compatibilidade com EditorArea fallback.
  // O painel Changes real vem do módulo via changesSlot; estes só são usados no fallback DiffView (shell-sem-módulo).
  const selectDiffFile = (_id: string) => {}
  const acceptDiff = (_id: string) => {}
  const revertDiff = (_id: string) => {}
  const acceptAllDiff = () => {}
  const revertAllDiff = () => {}
  const toggleViewed = (_id: string) => {}
  const navegacaoDaLista = criarNavegacaoDaListaDeSessoes({
    getSessions: () => sessionsRef.current,
    abrir: (sessionId, chatId) => apresentarTrocaDeSessao({ sessionId, chatId, origem: 'lista' }),
    criarChat: criarChatNaSessao, excluindo, possuiPendencia: persistence.possuiPendencia, notificar: notify,
  })
  const renderChatFor = (session: Session) => (
    <ChatDaSessao
      session={session}
      abrirSessao={sessionId => apresentarTrocaDeSessao({ sessionId, origem: 'lista' })}
      {...{
        sessionsRef, activeChatBySession, fonteHistorica, setFonteHistorica, activateChat,
        markNestedChatRead, fecharChatNaSessao, reabrirChatNaSessao,
        onRenameChat: renomearChat,
        excluirChat: (id: string, chatId: string) => handleDeleteChat(id, chatId), excluindoChats,
        preferenciasPorChat, selectedMode,
        handleSend, handleStop, handleApprove, decidirFerramenta, decidirAguardarComando, decidirContinuar,
        autoScrollChat, usoPorChat, setUsoPorChat, mensagemAcoes, handleRegenerate, handleRetomarOriginais,
        openBrowser, openDiff,
      }}
    />
  )

  const renderChat = () => (
    landingVisible ? (
      // + GLOBAL abre sempre o landing. Na 06.2 a origem Git é o repositório
      // servido pelo Vite; outros repositórios entram na 06.3.
      <SessionLanding
        workspace={selectedWorkspace?.path ?? 'Nenhuma pasta aberta'}
        workspacePath={selectedWorkspace?.path ?? null} workspaceName={selectedWorkspace?.name ?? 'Nenhuma pasta aberta'}
        contexto={landingContexto} onChangeContexto={mudarContextoDaLanding} onSubmit={handleLandingSubmit}
        rascunhoControlado={rascunhoLanding} onChangeRascunho={setRascunhoLanding} tentativaControlada={tentativaLanding}
        capturarContexto={capturarContextoDaLanding}
        preCondicoesEnvio={preCondicoesPrimeiroEnvio}
        onPickWorkspace={() => void handlePickWorkspace()} workspacePickerPending={workspacePickerPending}
        isFileSystemSupported={workspaceNativePickerAvailable} onValidateWorkspacePath={handleChangeActiveWorkspace}
        onOpenProvedores={openProviders}
      />
    ) : (
      // (E14) Grid multi-sessão quando há peers visíveis (só fora do single-pane);
      // caso contrário, o chat único da sessão ativa.
      !isSinglePane && gridSessions.length > 1 ? renderSessionsPartGrid() : renderChatFor(activeSession)
    )
  )

  // (E14/R-022/R-026/R-027/R-028) Sessions Part grid: renderiza uma view por
  // sessão visível quando há mais de uma, dividindo a largura disponível
  // (não-proporcional: cada leaf começa igual). Clicar numa view a torna ativa;
  // um botão fecha o peer. Com uma única sessão visível, cai no render normal.
  const gridSessions = useMemo(
    () => visibleSessionIds.map((id) => sessions.find((session) => session.id === id)).filter((s): s is Session => Boolean(s)),
    [visibleSessionIds, sessions],
  )
  const renderSessionsPartGrid = () => (
    <div className="sessions-part-grid" role="group" aria-label="Sessões visíveis">
      {gridSessions.map((session) => (
        <div
          key={session.id}
          className={`sessions-part-leaf${session.id === activeSession.id ? ' is-active' : ''}`}
          role="group"
          aria-label={`Sessão ${session.title}`}
          aria-current={session.id === activeSession.id ? 'true' : undefined}
          onMouseDown={() => { if (session.id !== activeSessionId) apresentarTrocaDeSessao({ sessionId: session.id, origem: 'lista' }) }}
        >
          <div className="sessions-part-leaf-header">
            <span className="sessions-part-leaf-title">{session.title}</span>
            <button
              className="sessions-part-leaf-close"
              type="button"
              aria-label={`Fechar sessão ${session.title} do grid`}
              onMouseDown={(event) => event.stopPropagation()}
              onClick={(event) => { event.stopPropagation(); closeVisibleSession(session.id) }}
            >
              <X size={13} />
            </button>
          </div>
          <div className="sessions-part-leaf-body">{renderChatFor(session)}</div>
        </div>
      ))}
    </div>
  )

  // S5/R8 — superfície do editor: montagem do EditorArea (uma instância
  // estável) e os atalhos de comandos do workbench. O estado de foco da busca
  // do editor, o `executeEditorCommand` e o registro de comandos vivem em
  // ./shell/EditorSurface — o síndico recebe só o que ainda precisa:
  // `executeEditorCommand` (Titlebar/onFindFile) e o portal/slot.
  const { portal: editorSurfacePortal, slot: editorSurfaceSlot, executeEditorCommand } = useEditorSurface({
    activeSessionId: activeSession.id,
    tabs: editorTabs,
    activeTabId,
    browserViews,
    searchQuery,
    searchResults: filteredSearchResults,
    searchFocusRequest,
    diffFiles: activeDiffFiles,
    selectedDiffFileId,
    onSelectTab: selectEditorTab,
    onReorderTabs: handleReorderEditorTabs,
    onNewBrowser: openBrowser,
    onNewDiff: () => openDiff(activeSession.id),
    onNewCustomizations: openCustomizations,
    customizationsSurface,
    providersSurface: undefined,
    configSurface: undefined,
    onNavigateBrowser: navigateBrowser,
    onBrowserBack: browserBack,
    onBrowserForward: browserForward,
    onReloadBrowser: reloadBrowser,
    onBrowserStatus: setBrowserStatus,
    onChangeViewport: setBrowserViewport,
    onChangeSearchQuery: setSearchQuery,
    onSelectDiffFile: selectDiffFile,
    onAcceptDiff: acceptDiff,
    onRevertDiff: revertDiff,
    onAcceptAllDiff: acceptAllDiff,
    onRevertAllDiff: revertAllDiff,
    onToggleViewed: toggleViewed,
    onCommit: () => notify('Commit preparado para a sessão'),
    onCreatePr: () => notify('Pull request preparado'),
    editorMaximized,
    onToggleMaximize: handleToggleEditorMaximized,
    onSplit: handleSplitEditor,
    onOpenToSide: handleOpenToSide,
    editorContentVisible,
    sidePaneState,
    onToggleEditorHidden: handleToggleEditorHidden,
    theme,
    // derivações/montagem (R7/R8)
    abasProjetadasDoModulo,
    haAbasDoCorpoCentral,
    moduloMontaCentro,
    moduloMontaChanges,
    codeEditorUnavailable,
    explorerModule,
    explorerMenusRef,
    notify,
    openEditorTab,
    closeEditorTab,
    handleSplitEditor,
    revealEditor,
    toggleSideBar: layout.toggleSideBar,
    setTerminalVisible,
    openConfig,
    openSearch,
    handleToggleEditorHidden,
    handleMobileBack,
    isPhone,
  })

  const navigation = useHistoricoDeNavegacao({
    sessions, persistedActiveSession, activeChatBySession, activeTabId, editorTabs, explorerModule,
    config, layout, mobilePane, landingVisible, newSessionLanding, editorHidden, podeComAviso,
    apresentarTrocaDeSessao, activateChat, setNewSessionLanding, closeCustomViewGrid,
    activateEditorTab, setEditorHidden, setMobilePane,
  })

  return (
    <WorkbenchShell
      isSinglePane={isSinglePane}
      customViewActive={customViewActive}
      onTouchStart={iniciarToque}
      onTouchEnd={event => concluirToque(event, sidebarVisible, setSidebarVisible)}
    >
      <Titlebar
        activeSession={activeSession}
        unreadCount={unreadCount}
        sidebarVisible={sidebarVisible}
        terminalVisible={terminalVisible}
        approved={approved}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onToggleSidebar={handleToggleSidebar}
        onToggleTerminal={() => setTerminalVisible((current) => !current)}
        onOpenSearch={openSearch}
        onOpenBrowser={openBrowser}
        onOpenDiff={() => openDiff(activeSession.id)}
        onNewSession={handleNewSession}
        onShowSessions={showSessionPicker}
        workspacePath={landingVisible ? (selectedWorkspace?.path ?? '') : (activeSession.worktreePath ?? activeSession.workspacePath ?? '')}
        workspaceChangePending={workspaceChangePending || workspacePickerPending}
        onChangeWorkspace={handleChangeActiveWorkspace}
        onFindFile={() => executeEditorCommand('workbench.action.quickOpen')}
        navigation={navigation}
        onShowEditor={editorHidden && (visibleEditorTabs.length > 0 || moduloTemDivisao) ? revealEditor : undefined}
        onBrowseWorkspace={() => void handleBrowseActiveWorkspace()}
        onAccountAction={(action) => action === 'open-providers' ? openProviders() : action === 'open-config' ? openConfig() : notify(action)}
      />
      <AvisosDasSessoes
        {...{ sessions, excluindo, falhasExclusao, sessionLoadPartial, sessionLoadError,
          persistence, handleDelete, retomarLimpezaExclusao, retryHydration,
          onResumeChatDeletion: retomarExclusaoDeChat, retomandoChats: excluindoChats,
          falhasExclusaoChat, onRetryChatFresh: (id: string, chatId: string) => { void handleDeleteChat(id, chatId) } }}
      />
      {editorSurfacePortal}
      {explorerModule && <EditorCommandsSlot module={explorerModule} />}
      <div className="workbench-body" style={{ ['--sidebar-width' as string]: `${sidebarWidth}px` }}>
        <SessionSidebar
          sessions={sessions}
          visible={sidebarVisible}
          activeSessionId={activeSession.id}
          activeChatId={activeChatId}
          onSelectSession={navegacaoDaLista.abrirSessao}
          onCreateChat={navegacaoDaLista.criarChatNaSessao}
          onSelectChat={(sessionId, chatId) => { apresentarTrocaDeSessao({ sessionId, chatId, origem: 'lista' }) }}
          onNewSession={handleNewSession}
          onTogglePinned={alternarFixada}
          onToggleArchived={handleToggleArchived}
          onDelete={handleDelete}
          onRename={renomear}
          onToggleRead={alternarLido}
          onRenameChat={renomearChat}
          onManageHistoryAccess={gerenciarAcessoAoHistorico}
          onApprove={handleApprove}
          onOpenDiff={openDiff}
          onReorderSessions={handleReorderSessions}
          onAssignGroup={handleAssignGroup}
          onRemoveGroup={handleRemoveGroup}
          // U-1 R02/R05: seção de outra categoria vai para ela; nada inventado.
          onOpenPersonalizations={section => abrirConfiguracoes(rotaDaSecao(section))}
          onOpenBeside={isSinglePane ? undefined : openSessionBeside}
        />
        {sidebarVisible && (
          <div
            className="workbench-column-sash sidebar-resize-handle"
            role="separator"
            aria-orientation="vertical"
            aria-label="Redimensionar barra de sessões"
            title="Arraste para redimensionar (duplo-clique para restaurar)"
            onPointerDown={startSidebarResize}
            onDoubleClick={resetSidebarWidth}
          />
        )}
        <WorkbenchMain
          chat={renderChat()}
          editor={editorSurfaceSlot}
          customViewId={customView.activeView}
          mostrarEditorMobile={() => apresentarCamadaMobile('editor', { id: 'editor', kind: 'full-screen-editor', label: 'Editor' })}
          mostrarDetalhesMobile={() => apresentarCamadaMobile('details', { id: 'details', kind: 'drawer', label: 'Detalhes' })}
          numeroAbas={visibleEditorTabs.length}
          sessaoAtiva={activeSession.id}
          sessaoDoTerminal={persistedActiveSession.id}
          workspaceDoTerminal={!hasSessions && selectedWorkspace?.path ? selectedWorkspace.path : (persistedActiveSession.worktreePath ?? persistedActiveSession.workspacePath)}
          fecharTerminal={() => setTerminalVisible(false)}
          {...{
            layout, customizationsSurfaceEmbedded, closeCustomViewGrid, customViewActive, isSinglePane,
            isPhone, temCamadaMobile, mobilePane, handleMobileBack, showMobileChat, editorContentVisible,
            editorMaximized, sidePaneState, tabBarVisible, chatCentered, activePartSizes, panelViews, rightViews,
            renderShellView, terminalVisible, activeSessionLabel, scmBadge, abrirMenuActivityBar,
            panelGroupRef, surfaceGroupRef, handlePanelLayout, resetPartSizes,
          }}
        />
      </div>
      {toast && <div className="toast" role="status"><Info size={14} /><span>{toast}</span><button type="button" aria-label="Fechar aviso" title="Fechar aviso" onClick={limparToast}><X size={13} /></button></div>}
      {config.aberta && <ConfiguracoesUnificadasHost wiring={config} alvo={alvoPersonalizacoes} workspaceAtual={activeSession.workspacePath ?? undefined}
        tema={theme} onAlternarTema={handleToggleTheme} onConfigSalva={(salva) => setAutoScrollChat(salva.autoScroll)} onNovaSessaoComPasta={handleNewSession} />}
      {explorerContextMenu && (
        <ExplorerContextMenuHost
          state={explorerContextMenu}
          onClose={() => setExplorerContextMenu(null)}
          onExecute={explorerContextMenu.onExecute ?? ((id) => void explorerMenusRef.current.execute(id))}
        />
      )}
      {activityBarMenu && (
        <ExplorerContextMenuHost
          state={activityBarMenu}
          onClose={fecharMenuActivityBar}
          onExecute={executarMenuActivityBar}
        />
      )}
      <SessionsPicker
        open={sessionPickerOpen}
        sessions={sessions}
        activeSessionId={activeSession.id}
        onClose={closeSessionPicker}
        onSelectSession={(id) => apresentarTrocaDeSessao({ sessionId: id, origem: 'lista' })}
        onNewSession={handleNewSession}
      />
    </WorkbenchShell>
  )
}

