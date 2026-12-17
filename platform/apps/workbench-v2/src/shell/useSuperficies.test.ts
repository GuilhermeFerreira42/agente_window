import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { closeCustomView, loadCustomViewState, saveCustomViewState } from '../domain/customView'
import { useSuperficies } from './useSuperficies'

type Portas = Parameters<typeof useSuperficies>[0]
const desejada = { sessionsPart: true, editor: false, auxiliaryBar: false, panel: true }

function montar(overrides: Partial<Portas> = {}) {
  const portas: Portas = {
    allSearchResults: [
      { path: 'src/menu.ts', line: 1, content: 'menubar', match: 'menubar' },
      { path: 'src/painel.ts', line: 2, content: 'painel', match: 'painel' },
    ],
    layout: { state: { sideBarVisible: false, activeView: 'explorer' }, showView: vi.fn() },
    rotasLegadas: [],
    setTerminalVisible: vi.fn(),
    setEditorHidden: vi.fn(),
    ...overrides,
  }
  return { portas, ...renderHook(useSuperficies, { initialProps: portas }) }
}

beforeEach(() => window.localStorage.clear())

describe('useSuperficies', () => {
  it('solicita foco ao abrir a busca e a cada novo acionamento do atalho', () => {
    const { portas, result, rerender } = montar()
    act(() => result.current.openSearch())
    expect(portas.layout.showView).toHaveBeenCalledWith('search')
    expect(result.current.searchFocusRequest).toBe(1)

    rerender({ ...portas, layout: { ...portas.layout, state: { sideBarVisible: true, activeView: 'search' } } })
    expect(result.current.searchFocusRequest).toBe(2)
    act(() => result.current.openSearch())
    expect(result.current.searchFocusRequest).toBe(3)
    expect(portas.layout.showView).toHaveBeenCalledTimes(2)
  })

  it('mantém o termo e filtra os resultados entregues ao editor', () => {
    const { result } = montar()
    expect(result.current.filteredSearchResults.map(r => r.path)).toEqual(['src/menu.ts'])
    act(() => result.current.setSearchQuery(' PAINEL '))
    expect(result.current.searchQuery).toBe(' PAINEL ')
    expect(result.current.filteredSearchResults.map(r => r.path)).toEqual(['src/painel.ts'])
  })

  it('reabre a vista persistida e devolve a visibilidade desejada ao fechar', () => {
    saveCustomViewState({ activeView: 'test', desiredVisibility: desejada })
    const { portas, result } = montar()
    expect(result.current.customViewActive).toBe(true)
    expect(result.current.customView.desiredVisibility).toEqual(desejada)
    act(() => result.current.closeCustomViewGrid())
    expect(result.current.customViewActive).toBe(false)
    expect(portas.setTerminalVisible).toHaveBeenCalledTimes(1)
    expect(portas.setTerminalVisible).toHaveBeenCalledWith(true)
    expect(portas.setEditorHidden).toHaveBeenCalledTimes(1)
    expect(portas.setEditorHidden).toHaveBeenCalledWith(true)
    expect(loadCustomViewState()).toEqual({ activeView: null, desiredVisibility: desejada })
  })

  it('restaura a visibilidade pedida pelo dono da navegação', () => {
    saveCustomViewState({ activeView: 'automations', desiredVisibility: desejada })
    const { portas, result } = montar()
    act(() => result.current.aplicarVisibilidade(closeCustomView(result.current.customView), desejada))
    expect(result.current.customViewActive).toBe(false)
    expect(portas.setTerminalVisible).toHaveBeenCalledWith(desejada.panel)
    expect(portas.setEditorHidden).toHaveBeenCalledWith(!desejada.editor)
  })

  it.each([
    ['openConfig', 'geral'],
    ['openProviders', 'provedores'],
    ['openCustomizations', 'personalizacoes'],
  ] as const)('abre a categoria certa por %s', (acao, categoria) => {
    const { result } = montar()
    act(() => result.current[acao]())
    expect(result.current.config.aberta).toBe(true)
    expect(result.current.config.rota.categoria).toBe(categoria)
  })

  it('abre a rota da aba legada ativa sem usar a rota em segundo plano', () => {
    const { result } = montar({ rotasLegadas: [
      { ativa: false, rota: { categoria: 'geral' } },
      { ativa: true, rota: { categoria: 'provedores' } },
    ] })
    expect(result.current.config.aberta).toBe(true)
    expect(result.current.config.rota.categoria).toBe('provedores')
  })

  it('mantém o modal fechado quando só há uma aba legada em segundo plano', () => {
    const { result } = montar({ rotasLegadas: [{ ativa: false, rota: { categoria: 'provedores' } }] })
    expect(result.current.config.aberta).toBe(false)
  })

  it('migra a vista antiga para Personalizações e restaura o layout', () => {
    saveCustomViewState({ activeView: 'aiCustomizations', desiredVisibility: desejada })
    const { portas, result } = montar()
    expect(result.current.customViewActive).toBe(false)
    expect(loadCustomViewState().activeView).toBeNull()
    expect(result.current.config.rota).toEqual({ categoria: 'personalizacoes', subsecao: 'visao' })
    expect(result.current.config.aberta).toBe(true)
    expect(portas.setTerminalVisible).toHaveBeenCalledWith(true)
    expect(portas.setEditorHidden).toHaveBeenCalledWith(true)
  })
})
