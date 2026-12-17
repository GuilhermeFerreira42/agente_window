import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  closeCustomView, loadCustomViewState, restoredPartVisibility, saveCustomViewState,
  type CustomViewState, type PartVisibility,
} from '../domain/customView'
import { ROTA_PERSONALIZACOES } from '../domain/configuracoesUnificadas'
import { filterSearchResults } from '../domain/search'
import type { SearchResult } from '../types'
import type { LayoutState, LayoutStateApi } from './layoutState'
import type { RotaLegadaDrenada } from './persistenciaNativas'
import { useConfiguracoesUnificadas } from './useConfiguracoesUnificadas'

interface PortasSuperficies {
  allSearchResults: readonly SearchResult[]
  layout: Pick<LayoutStateApi, 'showView'> & {
    state: Pick<LayoutState, 'sideBarVisible' | 'activeView'>
  }
  rotasLegadas: readonly RotaLegadaDrenada[]
  setTerminalVisible: (visible: boolean) => void
  setEditorHidden: (hidden: boolean) => void
}

export function useSuperficies({
  allSearchResults, layout, rotasLegadas, setTerminalVisible, setEditorHidden,
}: PortasSuperficies) {
  const { showView, state: { sideBarVisible, activeView } } = layout
  const [searchQuery, setSearchQuery] = useState('menubar')
  const [searchFocusRequest, setSearchFocusRequest] = useState(0)
  const filteredSearchResults = useMemo(
    () => filterSearchResults(allSearchResults, searchQuery),
    [allSearchResults, searchQuery],
  )

  useEffect(() => {
    if (sideBarVisible && activeView === 'search') setSearchFocusRequest(value => value + 1)
  }, [sideBarVisible, activeView])

  const openSearch = useCallback(() => {
    setSearchFocusRequest(value => value + 1)
    showView('search')
  }, [showView])

  const [customView, setCustomView] = useState(loadCustomViewState)
  const customViewActive = customView.activeView !== null && customView.activeView !== 'aiCustomizations'

  useEffect(() => { saveCustomViewState(customView) }, [customView])

  const aplicarVisibilidade = useCallback((estado: CustomViewState, desejada: PartVisibility) => {
    setTerminalVisible(desejada.panel)
    setEditorHidden(!desejada.editor)
    setCustomView(estado)
  }, [setTerminalVisible, setEditorHidden])

  const closeCustomViewGrid = useCallback(() => {
    if (customView.activeView !== null) {
      aplicarVisibilidade(closeCustomView(customView), restoredPartVisibility(customView))
    }
  }, [aplicarVisibilidade, customView])

  const config = useConfiguracoesUnificadas()
  const abrirConfiguracoes = config.abrir
  const openProviders = useCallback(() => abrirConfiguracoes({ categoria: 'provedores' }), [abrirConfiguracoes])
  const openConfig = useCallback(() => abrirConfiguracoes({ categoria: 'geral' }), [abrirConfiguracoes])
  const openCustomizations = useCallback(() => abrirConfiguracoes(ROTA_PERSONALIZACOES), [abrirConfiguracoes])

  // No boot, só a aba legada que estava ativa pode abrir o modal.
  useEffect(() => {
    const rota = rotasLegadas.find(entrada => entrada.ativa)?.rota
    if (rota) abrirConfiguracoes(rota)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- snapshot das abas no boot
  }, [])

  // Personalizações deixou o grid ao migrar para o modal unificado.
  useEffect(() => {
    if (customView.activeView === 'aiCustomizations') {
      closeCustomViewGrid()
      openCustomizations()
    }
  }, [closeCustomViewGrid, customView.activeView, openCustomizations])

  return {
    searchQuery, setSearchQuery, searchFocusRequest, filteredSearchResults, openSearch,
    customView, customViewActive, closeCustomViewGrid, aplicarVisibilidade,
    config, abrirConfiguracoes, openProviders, openConfig, openCustomizations,
  }
}
