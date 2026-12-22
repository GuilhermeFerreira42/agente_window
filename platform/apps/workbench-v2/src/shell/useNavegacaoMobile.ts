import { useEffect, useRef, useState, type TouchEvent } from 'react'
import { detectTouch, isSinglePaneWidth } from '../domain/appRuntime'
import { isPhoneViewport } from '../domain/mobileLayout'
import { EMPTY_NAVIGATION_STACK, topLayer, type MobileNavigationStack } from '../domain/mobileNavigationStack'
import type { EntradaTroca } from './useTrocaDeSessao'

export type PainelMobile = 'chat' | 'editor' | 'details'

export function useNavegacaoMobile() {
  const [mobilePane, setMobilePane] = useState<PainelMobile>('chat')
  const [navStack, setNavStack] = useState<MobileNavigationStack>(EMPTY_NAVIGATION_STACK)
  const [isSinglePane, setIsSinglePane] = useState(() => typeof window !== 'undefined' && isSinglePaneWidth(window.innerWidth))
  const [isPhone, setIsPhone] = useState(() => typeof window !== 'undefined' && isPhoneViewport({ width: window.innerWidth, touch: detectTouch() }))
  const [sessionPickerOpen, setSessionPickerOpen] = useState(false)
  const toque = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => {
    const update = () => {
      setIsSinglePane(isSinglePaneWidth(window.innerWidth))
      setIsPhone(isPhoneViewport({ width: window.innerWidth, touch: detectTouch() }))
    }
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])

  function iniciarToque(event: TouchEvent) {
    toque.current = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null
  }

  function concluirToque(event: TouchEvent, visivel: boolean, definirVisivel: (value: boolean) => void) {
    const inicio = toque.current
    toque.current = null
    const fim = event.changedTouches[0]
    if (!inicio || !fim) return
    const deltaX = fim.clientX - inicio.x
    const deltaY = fim.clientY - inicio.y
    if (Math.abs(deltaY) > Math.abs(deltaX) || Math.abs(deltaX) < 40) return
    if (!visivel && deltaX > 0 && inicio.x < 30) definirVisivel(true)
    else if (visivel && deltaX < 0) definirVisivel(false)
  }

  return {
    mobilePane, setMobilePane, navStack, setNavStack, isSinglePane, isPhone, sessionPickerOpen,
    showSessionPicker: () => setSessionPickerOpen(true),
    closeSessionPicker: () => setSessionPickerOpen(false),
    showMobileChat: () => { setMobilePane('chat'); setNavStack(EMPTY_NAVIGATION_STACK) },
    temCamadaMobile: Boolean(topLayer(navStack)),
    iniciarToque, concluirToque,
  }
}

interface PortasGrid {
  activeSessionId: string
  visibleSessionIds: readonly string[]
  activatePeerSession: (id: string) => void
  closeCoordinatorVisibleSession: (id: string) => string | undefined
  apresentarTrocaDeSessao: (entrada: EntradaTroca) => unknown
  aplicarPromocaoDePeer: (id: string) => void
  notify: (mensagem: string) => void
}

export function criarComandosGrid(portas: PortasGrid) {
  return {
    openSessionBeside(id: string) {
      portas.activatePeerSession(id)
      if (id !== portas.activeSessionId) portas.apresentarTrocaDeSessao({ sessionId: id, origem: 'lista' })
      portas.notify('Sessão aberta ao lado no grid')
    },
    closeVisibleSession(id: string) {
      if (!portas.visibleSessionIds.includes(id) || portas.visibleSessionIds.length <= 1) return
      const vizinha = portas.closeCoordinatorVisibleSession(id)
      if (vizinha && vizinha !== portas.activeSessionId) portas.aplicarPromocaoDePeer(vizinha)
    },
  }
}
