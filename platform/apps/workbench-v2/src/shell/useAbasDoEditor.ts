// ============================================================================
// shell/useAbasDoEditor.ts — S5/R7: dona das derivações e dos comandos das
// abas do editor central e da divisão. Extraída do síndico (`App.tsx`) SEM
// mudar comportamento:
//   projeção das abas do módulo fundida no derivado com as nativas;
//   seleção; reordenação; "Dividir editor" e "Abrir ao lado" (o gate continua
//   em ./divisaoDoEditor); "Abrir diff"/"Abrir browser"; as derivações do painel
//   lateral pertinentes às abas (sidePaneState, editorContentVisible,
//   tabBarVisible, chatCentered).
//
// NÃO confundir com:
//   ./useFaixaDeAbasNativas — dono do ESTADO das abas nativas e dos Browsers;
//   ./fechamentoDeAba      — dono do FECHAR (proteção de edição pendente, D148 §4);
//   ./abas.ts              — regra pura de coleção/sucessão;
//   ./divisaoDoEditor.ts   — predicado puro do gate de divisão.
//
// As portas são lidas no DISPARO das ações, nunca capturadas do render de boot
// (a sessão ativa, a visibilidade do editor e o módulo vêm por portas).
// ============================================================================
import { useMemo, type RefObject } from 'react'
import type { IExplorerSearchModule, WorkspaceUri } from '../modules/explorer-search'
import type { EditorTab } from '../types'
import { useProjecaoDeAbasDoModulo } from './projecaoDeAbasDoModulo'
import { fundirAbas } from './ponteAnexo'
import { resolverAbaVisivel } from './abas'
import { getEditorTabsVisibleForSession } from '../domain/browserOwnership'
import { motivoSemDivisao } from './divisaoDoEditor'
import type { AgentWorkbenchLayout } from '../domain/agentWorkbenchLayout'
import { isChatCentered, isEditorContentVisible, isTabBarVisible, resolveSidePaneState } from '../domain/sidePane'
import type { PedidoDeAba } from './identidadeDaAba'

/** O mesmo `Omit<PedidoDeAba, 'type'>` da faixa nativa. */
export type OpcoesAba = Omit<PedidoDeAba, 'type'>

export interface PortasAbasDoEditor {
  // faixa nativa — o App escolhe o dono (`useFaixaDeAbasNativas`) e injeta o estado bruto
  readonly editorTabs: EditorTab[]
  readonly activeTabId: string | undefined
  readonly activateEditorTab: (tab: EditorTab | undefined) => void
  readonly openNativeTab: (type: EditorTab['type'], options: OpcoesAba, sessionId: string) => void
  readonly reorderNativeTabs: (fromId: string, toId: string) => void
  readonly createBrowser: (sessionId: string) => void
  // módulo explorer-search (derivação lê do render; as ações leem o ref vivo)
  readonly explorerModule: IExplorerSearchModule | null
  readonly explorerModuleRef: RefObject<IExplorerSearchModule | null>
  readonly moduloAbasVersao: number
  // contexto do disparo
  readonly activeSessionId: string
  readonly isSinglePane: boolean
  readonly agentLayout: AgentWorkbenchLayout
  // pares que a seleção de aba alimenta
  readonly setAuxiliaryTab: (view: 'changes' | 'files') => void
  readonly editorHidden: boolean
  readonly auxiliaryVisible: boolean
  readonly notify: (mensagem: string) => void
  readonly revealEditor: () => void
  readonly trocarParaSessao: (sessionId: string) => void
}

export function useAbasDoEditor(portas: PortasAbasDoEditor) {
  const {
    editorTabs, activeTabId, activateEditorTab, openNativeTab, reorderNativeTabs, createBrowser,
    explorerModule, explorerModuleRef, moduloAbasVersao, activeSessionId, isSinglePane, agentLayout,
    setAuxiliaryTab, editorHidden, auxiliaryVisible, notify, revealEditor, trocarParaSessao,
  } = portas

  // FATIA 15 Onda 2c-i (D148 §1): as abas do módulo, projetadas para a sessão ativa.
  const abasProjetadasDoModulo = useProjecaoDeAbasDoModulo(explorerModule, activeSessionId, moduloAbasVersao)
  // A FUSÃO ACONTECE NO DERIVADO, NUNCA NO ESTADO: `editorTabs` continua dono só das
  // nativas, e a lista que o App usa para decidir passa a incluir as irmãs do módulo.
  const visibleEditorTabs = useMemo(
    () => fundirAbas(getEditorTabsVisibleForSession(editorTabs, activeSessionId), abasProjetadasDoModulo),
    [editorTabs, activeSessionId, abasProjetadasDoModulo],
  )
  // D148 §2/§4: o corpo capaz é fornecido enquanto a sessão tiver abas de ARQUIVO do
  // módulo — não só quando uma delas está ativa. Manter montado é o que dá atendente a
  // `requestCloseTab` de uma aba irmã (D147 §5); o EditorArea oculta com display:none
  // quando a aba ativa é outra, e isso é seguro porque o CodeEditorPane usa
  // automaticLayout. Se o módulo não oferece mountCodeEditor, o centro FALHA VISÍVEL.
  // D152 §2 (2c-ii): o corpo do centro é dono de DOIS tipos do módulo — `file` (Monaco
  // com gravação em disco) e `diff-arquivo` (diff read-only do Source Control). O corpo é
  // o MESMO: é ele que guarda os modelos do Monaco, e desmontá-lo ao trocar de tipo
  // perderia o estado que RF15-2 manda preservar. Por isso o slot monta quando QUALQUER
  // um dos dois existir, não só `file`.
  const moduloTemDivisao = !!explorerModule?.attach.isSplit?.({ sessionId: activeSessionId })
  const haAbasDoCorpoCentral = moduloTemDivisao || abasProjetadasDoModulo.some((tab) => tab.type === 'file' || tab.type === 'diff-arquivo')
  const moduloMontaCentro = !!explorerModule && typeof explorerModule.mountCodeEditor === 'function'
  // FATIA 15 Onda 3 (D166): a aba `Changes` do centro passa a mostrar o painel REAL
  // do módulo (ChangesPane → GitService), no lugar do `DiffView` de demonstração cujo
  // estado (`diffFilesBySession`) nasce e permanece vazio desde a 5.3.
  const moduloMontaChanges = !!explorerModule && typeof explorerModule.mountChanges === 'function'
  const codeEditorUnavailable = haAbasDoCorpoCentral && !moduloMontaCentro
    ? 'O módulo Explorer/Busca desta cópia não oferece mountCodeEditor: as abas de arquivo aparecem na faixa, mas ninguém pode gravar em disco a partir do centro. Editar e salvar (RF15-1) não está disponível.'
    : undefined
  // Tipo da aba ativa — usado para "gate" da ação Toggle Details (só faz sentido
  // em abas com painel de detalhes acoplado: Changes/Files, nunca Browser/Search).
  const activeVisibleTabId = resolverAbaVisivel(visibleEditorTabs, activeTabId)
  const activeTabType = visibleEditorTabs.find((tab) => tab.id === activeVisibleTabId)?.type
  // FATIA 07 (DEBT-09, 15/10): abas GLOBAIS (sem dono de sessão — ex.: Provedores)
  // também abrem o editor central na landing. Abas com dono continuam invisíveis
  // fora da sessão dona (regra do `getEditorTabsVisibleForSession`).
  const sidePaneInputs = { hasEditorTabs: visibleEditorTabs.length > 0 || moduloTemDivisao, editorHidden, auxVisible: auxiliaryVisible }
  const sidePaneState = resolveSidePaneState(sidePaneInputs)
  const editorContentVisible = isEditorContentVisible(sidePaneInputs)
  const tabBarVisible = isTabBarVisible(sidePaneInputs)
  const chatCentered = isChatCentered(sidePaneInputs)

  const selectEditorTab = (id: string) => {
    // Onda 2c-i: o clique pode cair numa aba de fronteira, que NÃO vive em
    // `editorTabs` — ela vem da projeção. Sem este ramo, clicar numa aba do módulo
    // na faixa central não faria nada (o find devolve undefined e o guard retorna).
    const projetada = abasProjetadasDoModulo.find((candidate) => candidate.id === id)
    if (projetada) {
      activateEditorTab(projetada)
      return
    }
    const tab = editorTabs.find((candidate) => candidate.id === id)
    if (!tab || (tab.sessionId && tab.sessionId !== activeSessionId)) return
    activateEditorTab(tab)
    // (R-069) Ao trocar a aba do editor, a barra auxiliar reflete o conteúdo
    // correspondente: Changes abre → aux mostra changes; Files abre → aux mostra files.
    if (tab.type === 'diff') setAuxiliaryTab('changes')
    if (tab.type === 'file') setAuxiliaryTab('files')
  }

  // (E3) Drag & drop de abas: a regra "só dentro da mesma sessão" mora na faixa
  // nativa (`reorderNativeTabs`); aqui só repassamos o pedido.
  const handleReorderEditorTabs = (fromId: string, toId: string) => {
    reorderNativeTabs(fromId, toId)
  }

  /**
   * D170-b — o gate do split vive no shell (./divisaoDoEditor). Duas ações
   * precisam dele ("Dividir editor" e "Abrir ao lado" sem divisão aberta). O
   * predicado é chamado com as portas correntes; devolve o MOTIVO da recusa, ou null.
   */
  const motivoDaDivisao = (): string | null => motivoSemDivisao({
    singlePane: isSinglePane, layout: agentLayout, moduloTemSplit: !!explorerModuleRef.current?.attach.split,
  })

  /**
   * FATIA 15 Onda 3 (D169) — "Dividir editor" DIVIDE de verdade.
   *
   * O gate E15 barra no single-pane; o mecanismo é do módulo (`attach.split` →
   * EditorService, que mantém dois grupos por sessão). Nenhum caminho cria aba
   * falsa ("Files (divisão)"). O passo é exatamente o do síndico, só deslocado.
   */
  const handleSplitEditor = () => {
    const motivo = motivoDaDivisao()
    if (motivo) {
      notify(motivo)
      return
    }
    // (E15/R-039) O gate do single-pane continua valendo — está em
    // `motivoDaDivisao` e NÃO foi afrouxado. (Relaxar o gate é decisão de
    // produto do dono — ver D169.)
    const attach = explorerModuleRef.current?.attach
    if (attach?.duplicateToSide) {
      const id = attach.duplicateToSide({ sessionId: activeSessionId })
      if (id) { revealEditor(); notify('Arquivo aberto nos dois painéis') }
      else notify('Abra um arquivo para dividir o editor')
      return
    }
    const id = attach?.split?.({ sessionId: activeSessionId }) ?? null
    if (id === null) notify('O editor já está dividido')
    else notify('Editor dividido: escolha um arquivo no Explorer para abrir do outro lado')
  }

  /**
   * D170-b — "Abrir ao lado" (menu da aba do centro).
   *
   * O menu pertence à aba clicada; o shell traduz id → uri → pedido ao módulo
   * (`EditorService.moveTab`, D169). Sem divisão aberta, o pedido CRIA o lado
   * (o que a dica do painel 2 promete e o VS Code faz); com o gate do
   * single-pane barrado, recusar é diferente de não fazer nada — aviso VISÍVEL.
   */
  const handleOpenToSide = (id: string) => {
    const projetada = abasProjetadasDoModulo.find((tab) => tab.id === id)
    const modulo = explorerModuleRef.current
    if (!projetada?.uri || !modulo?.attach.moveTab) {
      notify('Abrir ao lado: só abas de arquivo do módulo podem ser movidas para o outro lado')
      return
    }
    // Sem divisão, "abrir ao lado" CRIA o lado. É o que a dica do painel 2
    // promete ("…ou use «Abrir ao lado» na aba") e é o que o VS Code faz: a ação
    // entrega a aba do outro lado, não um aviso para dividir antes. O gate do
    // single-pane continua barrando — recusar é diferente de não fazer nada.
    const jaDividido = modulo.attach.isSplit?.({ sessionId: activeSessionId }) ?? false
    if (!jaDividido) {
      const motivo = motivoDaDivisao()
      if (motivo) { notify(motivo); return }
    }
    // O `if` acima já provou que a capacidade existe; o optional evita repetir a
    // checagem com dois módulos diferentes em escopo (`modulo` e o ref).
    if (!jaDividido) {
      modulo.attach.split?.({ sessionId: activeSessionId })
    }
    // O menu pertence à aba clicada. Ao fechar um menu, o foco de texto pode
    // voltar ao outro Monaco; isso não muda o dono da URI que vamos mover.
    const lado = modulo.attach.sideOf?.({ sessionId: activeSessionId, uri: projetada.uri as WorkspaceUri })
      ?? modulo.attach.focusSideOf?.({ sessionId: activeSessionId })
    const destino = lado === 'secundario' ? 'principal' : 'secundario'
    const moveu = modulo.attach.moveTab({ sessionId: activeSessionId, uri: projetada.uri as WorkspaceUri, to: destino })
    // A única recusa que sobra é a do serviço: não deixar um painel sem abas.
    if (!moveu) notify('Abrir ao lado: o painel de origem ficaria sem abas')
    else notify(destino === 'secundario' ? 'Aba aberta ao lado' : 'Aba movida para o painel principal')
  }

  // A politica de abertura/reuso e a mutacao da faixa sao do hook no shell.
  const openEditorTab = (type: EditorTab['type'], options: OpcoesAba) =>
    openNativeTab(type, options, activeSessionId)

  const openBrowser = () => createBrowser(activeSessionId)

  const openDiff = (sessionId: string = activeSessionId, _diffFileId?: string) => {
    if (sessionId !== activeSessionId) trocarParaSessao(sessionId)
    openEditorTab('diff', { title: 'Branch Changes', sessionId })
    setAuxiliaryTab('changes')
    // (E10/R-083) A Changes pill revela explicitamente o editor mesmo se o side
    // pane estava fechado ou em detail-only — nunca apenas ativa a aba.
    revealEditor()
  }

  return {
    // derivações consumidas pelo síndico e pela superfície
    abasProjetadasDoModulo,
    visibleEditorTabs,
    activeVisibleTabId,
    activeTabType,
    haAbasDoCorpoCentral,
    moduloTemDivisao,
    moduloMontaCentro,
    moduloMontaChanges,
    codeEditorUnavailable,
    sidePaneState,
    editorContentVisible,
    tabBarVisible,
    chatCentered,
    // comandos
    selectEditorTab,
    handleReorderEditorTabs,
    motivoDaDivisao,
    handleSplitEditor,
    handleOpenToSide,
    openEditorTab,
    openBrowser,
    openDiff,
  }
}
