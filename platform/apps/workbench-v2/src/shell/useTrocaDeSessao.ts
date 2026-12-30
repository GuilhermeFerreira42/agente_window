// Apresentação da troca de sessão/conversa (T1 da "Continuação do saneamento").
// O coordenador de sessão (useSessionCoordinator) dono do estado; este hook dono
// dos EFEITOS DE APRESENTAÇÃO — dispensar landing/custom view, aba do editor,
// painel mobile e pilha de navegação. Nunca importa estado do App: as portas
// chegam injetadas e o hook só invoca.
import type { Dispatch, SetStateAction } from 'react'
import {
  dismissCustomViewOnBack,
  dismissCustomViewOnSessionOpen,
  restoredPartVisibility,
  type CustomViewState,
} from '../domain/customView'
import {
  navigateBack,
  pushLayer,
  resetForSessionSwitch,
  topLayer,
  type MobileLayer,
  type MobileNavigationStack,
} from '../domain/mobileNavigationStack'
import { avaliarAcaoComEdicaoPendente, type AcaoComEdicaoPendente } from './trocaDeSessao'

export type OrigemTroca = 'lista' | 'rota' | 'peer' | 'historico'

export interface PortaVisibilidade {
  /** Aplica a visibilidade das parts e a nova custom view (o App decide onde o quê vive). */
  aplicar(estado: CustomViewState, desejada: { editor: boolean; panel: boolean }): void
}

export interface PortasTrocaDeSessao {
  /** Está a landing visível? (os guardas e a dispensa dependem disso). */
  landingVisivel: boolean
  /** Sessão ativa corrente no momento da chamada (para não duplicar consenso). */
  sessaoAtivaId: string
  setNewSessionLanding: (value: boolean) => void
  removerRecursosDoBoot: () => void
  customView: CustomViewState
  aplicarVisibilidade: PortaVisibilidade['aplicar']
  // Coordenador (estado) — injetado, o hook nunca o cria.
  ativarSessao: (sessionId: string) => void
  ativarChat: (sessionId: string, chatId: string) => void
  /**
   * Reabre o chat se ele estiver fechado (opera no-op se já estiver aberto).
   * É idempotente: seguro chamar antes de ativarChat em qualquer troca.
   */
  reabrirChatNaSessao: (sessionId: string, chatId: string) => void
  marcarChatComoLido: (sessionId: string, chatId: string) => void
  // Efeitos de apresentação.
  ativarAbaDoEditor: (sessionId: string) => void
  setMobilePane: (pane: 'chat' | 'editor' | 'details') => void
  setNavStack: Dispatch<SetStateAction<MobileNavigationStack>>
  // Promoção passiva do grid (R-030): marca o recurso anterior, sem restaurar layout.
  definirRecursoAnterior?: (sessionId: string) => void
  // T2 — guarda da edição pendente.
  temEdicaoPendente: () => boolean
  notificar: (mensagem: string) => void
  ehTelefone: boolean
  navStack: MobileNavigationStack
}

export interface EntradaTroca {
  sessionId: string
  chatId?: string
  origem?: OrigemTroca
}

const acaoDe = (origem?: OrigemTroca): AcaoComEdicaoPendente => origem === 'historico' ? 'retorno-historico' : 'trocar-sessao'

/** Fábrica pura das ações de apresentação — testável sem React. O hook abaixo só a expõe com identidade fresca. */
export function criarTrocaDeSessao(p: PortasTrocaDeSessao) {
  const aplicarApresentacao = (sessionId: string): void => {
    p.ativarAbaDoEditor(sessionId)
    p.setMobilePane('chat')
  }

  /** Promoção passiva de uma vizinha no grid (R-030): nada de restaurar o layout dela. */
  const aplicarPromocaoDePeer = (sessionId: string): void => {
    p.definirRecursoAnterior?.(sessionId)
    aplicarApresentacao(sessionId)
  }

  /** Guarda de edição pendente (T1+T2). Retorna true se a troca pode prosseguir. */
  const acaoAutorizada = (acao: AcaoComEdicaoPendente): boolean => {
    const avaliacao = avaliarAcaoComEdicaoPendente(acao, { landingVisivel: p.landingVisivel }, { temEdicaoPendente: p.temEdicaoPendente })
    if (avaliacao.autorizado) return true
    p.notificar(avaliacao.aviso ?? '')
    return false
  }

  const apresentarTrocaDeSessao = (entrada: EntradaTroca): boolean => {
    const { sessionId, chatId, origem } = entrada
    if (!acaoAutorizada(acaoDe(origem))) return false
    if (p.landingVisivel) p.removerRecursosDoBoot()
    p.setNewSessionLanding(false)
    // (LAYOUT.md) Abrir uma sessão dispensa a custom view ativa e devolve as parts.
    if (p.customView.activeView !== null) {
      const desejada = restoredPartVisibility(p.customView)
      p.aplicarVisibilidade(dismissCustomViewOnSessionOpen(p.customView), desejada)
    }
    if (sessionId !== p.sessaoAtivaId) {
      // R-030: captura/restauração de layout por sessão flui do observable — aqui só publicamos.
      p.ativarSessao(sessionId)
      aplicarApresentacao(sessionId)
      // R-077: abrir outra sessão reseta as camadas de navegação.
      p.setNavStack(resetForSessionSwitch())
    }
    if (chatId) {
      // Reabre o chat se estiver fechado (no-op se já estiver aberto).
      p.reabrirChatNaSessao(sessionId, chatId)
      p.ativarChat(sessionId, chatId)
      p.marcarChatComoLido(sessionId, chatId)
    }
    return true
  }

  /** Camadas de navegação mobile (R-077): no phone, empilha a camada; fora dele, só troca o pane. */
  const apresentarCamadaMobile = (pane: 'editor' | 'details', layer: MobileLayer): void => {
    p.setMobilePane(pane)
    if (p.ehTelefone) p.setNavStack((atual) => pushLayer(atual, layer))
  }

  /** Back-navigation mobile: dispensa a camada do topo (e a custom view, se houver). true = tratou. */
  const tratarVoltaMobile = (): boolean => {
    const dismissed = dismissCustomViewOnBack(p.customView)
    if (dismissed.handled) {
      p.aplicarVisibilidade(dismissed.state, restoredPartVisibility(p.customView))
      return true
    }
    const resultado = navigateBack(p.navStack)
    if (resultado.exitedSession) return false
    p.setNavStack(resultado.stack)
    p.setMobilePane(topLayer(resultado.stack) ? 'details' : 'chat')
    return true
  }

  return {
    apresentarTrocaDeSessao,
    apresentarCamadaMobile,
    tratarVoltaMobile,
    aplicarPromocaoDePeer,
    aplicarApresentacao,
  }
}

/** Hook fino — expõe a fábrica sobre as portas do App; não cria nem guarda estado. */
export function useTrocaDeSessao(portas: PortasTrocaDeSessao) {
  return criarTrocaDeSessao(portas)
}
