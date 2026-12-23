// ============================================================================
// shell/useLayoutDoWorkbench.ts — S4/R6: dona única do layout do workbench.
//
// Extraída do síndico (`App.tsx`) SEM mudar comportamento:
//   visibilidade (sidebar / terminal / editor) · largura da sidebar ·
//   tamanhos do split chat|editor POR SESSÃO (`partSizesBySession`) ·
//   persistência (`workbench.sessions.layout.v1`) · redimensionamento
//   (sash da sidebar e faixa chat|editor, preservando os PIXELS do editor).
//
// NÃO confundir com `shell/layoutState.ts` (useLayoutState): aquele é o estado
// do CHASSI (views da Side Bar, largura animável, editorMaximized da coluna
// anexa). Este é o layout do arranjo clássico/legado de sessões.
// ============================================================================
import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import type { ImperativePanelGroupHandle } from 'react-resizable-panels'
import { clampSidebarWidth, loadLayoutState, saveLayoutState, SIDEBAR_WIDTH_DEFAULT } from '../domain/layoutPersistence'

export interface PortasLayoutDoWorkbench {
  /** Aviso efêmero (mesmo canal do App). */
  readonly notify: (mensagem: string) => void
  /** Sessão ativa AGORA — lida ao disparar handlers, nunca capturada do boot. */
  readonly getActiveSessionId: () => string
  /** Existe superfície de editor AGORA? (Enviesar o split quando esconder a sidebar.) */
  readonly getEditorContentVisible: () => boolean
}

/**
 * Dona do estado de layout do workbench. O hook persiste sozinho a cada
 * mudança (mesmo formato/`saveLayoutState` de sempre) e instala o
 * `ResizeObserver` que preserva a largura em pixels do editor quando a janela
 * muda de tamanho.
 *
 * Ports via `portasRef`: handlers lidos a partir de eventos de ponteiro/teclado
 * veem sempre o valor atual, sem recriação de listeners.
 */
export function useLayoutDoWorkbench(portas: PortasLayoutDoWorkbench) {
  const portasRef = useRef(portas)
  portasRef.current = portas

  // Perfil descartável: a leitura acontece UMA vez, no primeiro render.
  const persistido = useRef(loadLayoutState())

  const [sidebarVisible, setSidebarVisible] = useState(persistido.current.shell.sidebarVisible)
  // FATIA-05 5.8-c1 (RF-P-05): a coluna "Detalhes" não existe mais → o estado do shell é
  // constante `false`. O campo `auxiliaryVisible` segue nos tipos/persistência só por
  // compatibilidade (D2.72: remover depois).
  const auxiliaryVisible = false
  const [terminalVisible, setTerminalVisible] = useState(persistido.current.shell.terminalVisible)
  const [sidebarWidth, setSidebarWidth] = useState(persistido.current.shell.sidebarWidth)
  const [partSizesBySession, setPartSizesBySession] = useState<Record<string, number[]>>(persistido.current.partSizesBySession)

  // D88 (17/10): o modo do editor CENTRAL é lembrado entre reloads. Nasce do último
  // valor persistido (padrão de fábrica = anexo) e é gravado no mesmo efeito do layout.
  const [editorMaximized, setEditorMaximized] = useState(persistido.current.shell.centerEditorMaximized)
  const [editorHidden, setEditorHidden] = useState(persistido.current.shell.editorHidden)

  // Persiste o layout entre reloads (visibilidade global + tamanhos por sessão).
  useEffect(() => {
    saveLayoutState({
      shell: { sidebarVisible, auxiliaryVisible, terminalVisible, editorHidden, sidebarWidth, centerEditorMaximized: editorMaximized },
      partSizesBySession,
    })
  }, [sidebarVisible, auxiliaryVisible, terminalVisible, editorHidden, sidebarWidth, editorMaximized, partSizesBySession])

  // (R-093 / LAYOUT.md) O grid do workbench é NÃO-proporcional: a Sessions Part
  // é a superfície flexível que absorve o resize da janela, enquanto Sidebar,
  // Editor e Auxiliary Bar preservam o tamanho estabelecido pelo usuário.
  //
  // react-resizable-panels trabalha em %, então ao mudar a largura do container
  // reconvertemos o split para manter os PIXELS do editor e jogar todo o delta
  // no chat.
  const panelGroupRef = useRef<ImperativePanelGroupHandle>(null)
  const surfaceGroupRef = useRef<HTMLDivElement | null>(null)
  const lastSurfaceWidth = useRef(0)

  useEffect(() => {
    const element = surfaceGroupRef.current
    if (!element || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? 0
      const previous = lastSurfaceWidth.current
      lastSurfaceWidth.current = width
      const group = panelGroupRef.current
      // 4.8-B3: sem PanelGroup (boot sem editor) a largura observada é só
      // baseline — não há editor cuja largura em px deva ser preservada.
      if (!group) { lastSurfaceWidth.current = 0; return }
      if (!previous || !width || Math.abs(width - previous) < 1) return
      const [chatPct, editorPct] = group.getLayout()
      if (typeof editorPct !== 'number') return
      const editorPx = (editorPct / 100) * previous
      const nextEditorPct = Math.min(66, Math.max(28, (editorPx / width) * 100))
      if (Math.abs(nextEditorPct - editorPct) < 0.1) return
      group.setLayout([100 - nextEditorPct, nextEditorPct])
      void chatPct
    })
    observer.observe(element)
    return () => observer.disconnect()
  })

  // Redimensionamento da barra de sessões via sash/arraste (V-12), com persistência.
  const startSidebarResize = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.preventDefault()
    const startX = event.clientX
    const startWidth = sidebarWidth
    const onMove = (moveEvent: PointerEvent) => {
      setSidebarWidth(clampSidebarWidth(startWidth + (moveEvent.clientX - startX)))
    }
    const onUp = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
  }

  // (R-071) Duplo-clique no sash da barra de sessões restaura a largura padrão
  // (paridade com o reset de sash do workbench: Sizing → largura default).
  const resetSidebarWidth = () => {
    setSidebarWidth(SIDEBAR_WIDTH_DEFAULT)
    portasRef.current.notify('Largura da barra de sessões restaurada')
  }

  // FATIA 07 (DEBT-06, opção C aprovada 15/10): no single-pane, colapsar a lista cede
  // a largura ao side pane (editor/detalhe), não ao chat.
  const handleToggleSidebar = () => {
    setSidebarVisible((current) => {
      const next = !current
      // CAT-B4: no single-pane, colapsar a lista de sessões cede a largura ao side
      // pane (editor/detalhe), não ao chat. Enviesamos o split em favor do editor.
      if (!next && portasRef.current.getEditorContentVisible()) {
        setPartSizesBySession((sizes) => ({ ...sizes, [portasRef.current.getActiveSessionId()]: [38, 62] }))
      }
      return next
    })
  }

  const handlePanelLayout = (sizes: number[]) => {
    // Persiste os tamanhos do split por sessão (Sizing.Distribute + partSizes).
    setPartSizesBySession((current) => {
      const existing = current[portasRef.current.getActiveSessionId()]
      if (existing && existing.length === sizes.length && existing.every((value, index) => Math.abs(value - sizes[index]) < 0.5)) return current
      return { ...current, [portasRef.current.getActiveSessionId()]: sizes }
    })
  }

  const resetPartSizes = () => {
    // Duplo-clique no sash redistribui igualmente (Sizing.Distribute).
    const layout = [50, 50]
    const group = panelGroupRef.current
    if (group?.getLayout().length === layout.length) group.setLayout(layout)
    handlePanelLayout(layout)
    portasRef.current.notify('Tamanhos do painel redistribuídos igualmente')
  }

  // Hide/Show Editor (⌥⌘E). Par mutuamente exclusivo editor/detalhe: ocultar o
  // editor cai em "detail-only" e, como o painel nunca pode ficar vazio, garante
  // que a barra auxiliar (detalhe) esteja visível como fallback.
  //
  // (R-040) O DockedAuxiliaryBarController governa a transição: entrar em
  // Detail-only FECHA as abas não-acopladas (mantém Changes/Files), CAPTURANDO
  // as restauráveis (Browser/Customizations) e DESCARTANDO as não-restauráveis
  // (Search untitled sujo). Mostrar o editor restaura as capturadas ao fim.
  // D181: ocultar é layout; todos os donos de abas/modelos permanecem vivos.
  const handleToggleEditorHidden = useCallback(() => setEditorHidden(current => !current), [])

  const revealEditor = () => {
    if (editorHidden) handleToggleEditorHidden()
    else setEditorHidden(false)
  }

  // S12-retomada (regra residual do síndico): a decisão "maximizar implica
  // revelar o editor oculto" mora no dono do layout. O síndico só passa o
  // handler ao chrome (`onToggleMaximize={handleToggleEditorMaximized}`).
  const handleToggleEditorMaximized = () => {
    if (!editorMaximized) revealEditor()
    setEditorMaximized((current) => !current)
  }

  return {
    // usado pelo síndico para espelhar o estado persistido (ex.: `partSizesForSession`)
    layoutPersistido: persistido,
    sidebarVisible,
    setSidebarVisible,
    terminalVisible,
    setTerminalVisible,
    sidebarWidth,
    partSizesBySession,
    editorMaximized,
    setEditorMaximized,
    editorHidden,
    setEditorHidden,
    panelGroupRef,
    surfaceGroupRef,
    startSidebarResize,
    resetSidebarWidth,
    handleToggleSidebar,
    handlePanelLayout,
    resetPartSizes,
    handleToggleEditorHidden,
    revealEditor,
    handleToggleEditorMaximized,
  }
}
