import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type * as React from 'react'
import { useLayoutDoWorkbench, type PortasLayoutDoWorkbench } from './useLayoutDoWorkbench'
import { LAYOUT_STORAGE_KEY, SIDEBAR_WIDTH_DEFAULT, SIDEBAR_WIDTH_MAX, SIDEBAR_WIDTH_MIN, loadLayoutState } from '../domain/layoutPersistence'

const SIDEBAR_SNAPSHOT = { sidebarVisible: false, auxiliaryVisible: false, terminalVisible: true, editorHidden: true, sidebarWidth: 321, centerEditorMaximized: true }

function portas(overrides: Partial<PortasLayoutDoWorkbench> = {}): PortasLayoutDoWorkbench {
  return {
    notify: vi.fn(),
    getActiveSessionId: () => 's1',
    getEditorContentVisible: () => true,
    ...overrides,
  }
}

function montar(p: PortasLayoutDoWorkbench = portas()) {
  return renderHook(useLayoutDoWorkbench, { initialProps: p })
}

const seed = (state: unknown) => {
  window.localStorage.setItem(LAYOUT_STORAGE_KEY, JSON.stringify(state))
}

beforeEach(() => window.localStorage.clear())

describe('useLayoutDoWorkbench (S4/R6) — seeding e persistência', () => {
  it('nasce com o layout persistido do perfil (recarregar não perde visibilidade nem tamanhos)', () => {
    seed({ shell: SIDEBAR_SNAPSHOT, partSizesBySession: { s1: [30, 70], s2: [60, 40] } })
    const { result } = montar()
    expect(result.current.sidebarVisible).toBe(false)
    expect(result.current.terminalVisible).toBe(true)
    expect(result.current.editorHidden).toBe(true)
    expect(result.current.sidebarWidth).toBe(321)
    expect(result.current.editorMaximized).toBe(true)
    expect(result.current.partSizesBySession).toEqual({ s1: [30, 70], s2: [60, 40] })
  })

  it('persiste a cada mudança no MESMO contrato (workbench.sessions.layout.v1)', () => {
    seed({ shell: { ...SIDEBAR_SNAPSHOT, sidebarWidth: SIDEBAR_WIDTH_DEFAULT }, partSizesBySession: {} })
    const { result } = montar()
    act(() => result.current.setSidebarVisible(true))
    act(() => result.current.setTerminalVisible(false))
    act(() => result.current.setEditorMaximized(false))
    act(() => result.current.setEditorHidden(false))
    const saved = loadLayoutState()
    expect(saved.shell).toEqual({ ...SIDEBAR_SNAPSHOT, sidebarVisible: true, terminalVisible: false, editorHidden: false, centerEditorMaximized: false, sidebarWidth: SIDEBAR_WIDTH_DEFAULT })
  })
})

describe('useLayoutDoWorkbench (S4/R6) — sidebar', () => {
  it('arrastar o sash ajusta a largura dentro do limite e grava', () => {
    seed({ shell: { ...SIDEBAR_SNAPSHOT, sidebarWidth: SIDEBAR_WIDTH_MIN + 10 }, partSizesBySession: {} })
    const { result } = montar()
    act(() => {
      result.current.startSidebarResize({ clientX: 1000, preventDefault: () => undefined } as unknown as React.PointerEvent<HTMLDivElement>)
    })
    act(() => { window.dispatchEvent(new MouseEvent('pointermove', { clientX: 10000 })) })
    expect(result.current.sidebarWidth).toBe(SIDEBAR_WIDTH_MAX)
    act(() => { window.dispatchEvent(new MouseEvent('pointermove', { clientX: -10000 })) })
    expect(result.current.sidebarWidth).toBe(SIDEBAR_WIDTH_MIN)
    act(() => { window.dispatchEvent(new MouseEvent('pointerup')) })
    expect(window.localStorage.getItem(LAYOUT_STORAGE_KEY)).toContain(`"sidebarWidth":${SIDEBAR_WIDTH_MIN}`)
  })

  it('duplo-clique restaura a largura padrão e avisa', () => {
    seed({ shell: { ...SIDEBAR_SNAPSHOT, sidebarWidth: 321 }, partSizesBySession: {} })
    const p = portas()
    const { result } = montar(p)
    act(() => result.current.resetSidebarWidth())
    expect(result.current.sidebarWidth).toBe(SIDEBAR_WIDTH_DEFAULT)
    expect(p.notify).toHaveBeenCalledWith('Largura da barra de sessões restaurada')
  })

  it('colapsar a sidebar com editor visível enviesa o split ([38, 62]); com editor sem conteúdo, não', () => {
    window.localStorage.clear()
    seed({ shell: { ...SIDEBAR_SNAPSHOT, sidebarVisible: true }, partSizesBySession: {} })
    const comEditor = montar(portas({ getEditorContentVisible: () => true, getActiveSessionId: () => 'sB' }))
    act(() => comEditor.result.current.handleToggleSidebar())
    expect(comEditor.result.current.sidebarVisible).toBe(false)
    expect(comEditor.result.current.partSizesBySession).toEqual({ sB: [38, 62] })

    window.localStorage.clear()
    seed({ shell: { ...SIDEBAR_SNAPSHOT, sidebarVisible: true }, partSizesBySession: {} })
    const semEditor = montar(portas({ getEditorContentVisible: () => false, getActiveSessionId: () => 'sA' }))
    act(() => semEditor.result.current.handleToggleSidebar())
    expect(semEditor.result.current.sidebarVisible).toBe(false)
    expect(semEditor.result.current.partSizesBySession).toEqual({})
  })
})

describe('useLayoutDoWorkbench (S4/R6) — split chat|editor', () => {
  it('persiste os tamanhos por sessão e ignora atualização-noop (< 0,5 p.p.)', () => {
    seed({ shell: { ...SIDEBAR_SNAPSHOT }, partSizesBySession: { s1: [50, 50] } })
    const { result } = montar()
    act(() => result.current.handlePanelLayout([49.7, 50.3]))
    expect(result.current.partSizesBySession).toEqual({ s1: [50, 50] })
    act(() => result.current.handlePanelLayout([30, 70]))
    expect(result.current.partSizesBySession).toEqual({ s1: [30, 70] })
    expect(window.localStorage.getItem(LAYOUT_STORAGE_KEY)).toContain('"s1":[30,70]')
  })

  it('duplo-clique no sash redistribui em [50, 50] e avisa (sem PanelGroup no jsdom)', () => {
    seed({ shell: { ...SIDEBAR_SNAPSHOT }, partSizesBySession: { s1: [30, 70] } })
    const p = portas()
    const { result } = montar(p)
    act(() => result.current.resetPartSizes())
    expect(result.current.partSizesBySession).toEqual({ s1: [50, 50] })
    expect(p.notify).toHaveBeenCalledWith('Tamanhos do painel redistribuídos igualmente')
  })
})

describe('useLayoutDoWorkbench (S4/R6) — editor', () => {
  it('revela/oculta o editor e mantém o contrato de persistência', () => {
    seed({ shell: { ...SIDEBAR_SNAPSHOT, editorHidden: true }, partSizesBySession: {} })
    const { result } = montar()
    act(() => result.current.revealEditor())
    expect(result.current.editorHidden).toBe(false)
    act(() => result.current.handleToggleEditorHidden())
    expect(result.current.editorHidden).toBe(true)
    act(() => result.current.handleToggleEditorHidden())
    expect(result.current.editorHidden).toBe(false)
    const saved = loadLayoutState()
    expect(saved.shell.editorHidden).toBe(false)
  })
})
