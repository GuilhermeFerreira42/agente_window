import { rotaDaSecao } from '../domain/configuracoesUnificadas'
import { getEditorTabsVisibleForSession } from '../domain/browserOwnership'
import { resolveActiveChatId } from '../domain/sessionState'
import type { IExplorerSearchModule } from '../modules/explorer-search'
import type { EditorTab, Session } from '../types'
import type { LayoutStateApi } from './layoutState'
import { fundirAbas, projetarAbasDoModulo } from './ponteAnexo'
import type { AcaoComEdicaoPendente } from './trocaDeSessao'
import type { ConfiguracoesUnificadasWiring } from './useConfiguracoesUnificadas'
import type { PainelMobile } from './useNavegacaoMobile'
import type { EntradaTroca } from './useTrocaDeSessao'
import { useWorkbenchHistory } from './useWorkbenchHistory'

interface PortasHistorico {
  sessions: readonly Session[]
  persistedActiveSession: Session
  activeChatBySession: Readonly<Record<string, string>>
  activeTabId?: string
  editorTabs: EditorTab[]
  explorerModule: IExplorerSearchModule | null | undefined
  config: Pick<ConfiguracoesUnificadasWiring, 'aberta' | 'rota' | 'abrir' | 'fechar'>
  layout: Pick<LayoutStateApi, 'state' | 'showView' | 'setSideBarVisible'>
  mobilePane: PainelMobile
  landingVisible: boolean
  newSessionLanding: boolean
  editorHidden: boolean
  podeComAviso: (acao: AcaoComEdicaoPendente) => boolean
  apresentarTrocaDeSessao: (entrada: EntradaTroca) => unknown
  activateChat: (sessionId: string, chatId: string) => void
  setNewSessionLanding: (aberta: boolean) => void
  closeCustomViewGrid: () => void
  activateEditorTab: (tab?: EditorTab) => void
  setEditorHidden: (oculto: boolean) => void
  setMobilePane: (pane: PainelMobile) => void
}

export function useHistoricoDeNavegacao(portas: PortasHistorico) {
  const {
    sessions, persistedActiveSession, activeChatBySession, activeTabId, editorTabs, explorerModule,
    config, layout, mobilePane, landingVisible, newSessionLanding, editorHidden, podeComAviso,
    apresentarTrocaDeSessao, activateChat, setNewSessionLanding, closeCustomViewGrid,
    activateEditorTab, setEditorHidden, setMobilePane,
  } = portas
  const abasDaSessao = (sessionId: string) => fundirAbas(
    getEditorTabsVisibleForSession(editorTabs, sessionId),
    explorerModule ? projetarAbasDoModulo(sessionId, explorerModule.attach.getTabs({ sessionId })) : [],
  )

  return useWorkbenchHistory({
    route: {
      sessionId: persistedActiveSession.id,
      chatId: resolveActiveChatId(persistedActiveSession, activeChatBySession),
      tabId: landingVisible ? undefined : activeTabId,
      modal: config.aberta,
      categoria: config.rota.categoria,
      section: config.rota.subsecao ?? 'visao',
      mobilePane,
      landing: newSessionLanding,
      editorHidden,
      sideBarView: layout.state.activeView,
      sideBarVisible: layout.state.sideBarVisible,
    },
    valid: route => sessions.some(session => session.id === route.sessionId) &&
      (!route.tabId || abasDaSessao(route.sessionId).some(tab => tab.id === route.tabId)),
    restore: route => {
      if (landingVisible && !podeComAviso('retorno-historico')) return
      apresentarTrocaDeSessao({ sessionId: route.sessionId, origem: 'historico' })
      activateChat(route.sessionId, route.chatId)
      setNewSessionLanding(route.landing)
      if (route.modal) config.abrir(rotaDaSecao(route.categoria === 'personalizacoes' ? route.section : route.categoria))
      else config.fechar()
      closeCustomViewGrid()
      activateEditorTab(abasDaSessao(route.sessionId).find(tab => tab.id === route.tabId))
      setEditorHidden(route.editorHidden)
      setMobilePane(route.mobilePane)
      layout.showView(route.sideBarView)
      layout.setSideBarVisible(route.sideBarVisible)
    },
  })
}
