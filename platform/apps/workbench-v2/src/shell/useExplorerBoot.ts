// Explorer boot (R9 do saneamento).
// Extrai do App.tsx: criação do módulo explorer-search, descoberta de raiz,
// registro de listeners, limpeza no unmount. O hook devolve o módulo ativo
// (ou null) e a ref para acesso direto onde necessário.

import { useEffect, useRef, useState } from 'react'
import { BrowserFsPort, createExplorerSearchModule, ExplorerFsWatchClient, type IExplorerSearchModule, type WorkspaceUri } from '../modules/explorer-search'
import { snapshotAttachTabs, restoreAttachTabs } from './persistenciaDeAbas'
import { resolveExplorerGitBaseUrl } from '../domain/sessionsManagement'
import { renderDocumentMarkdown } from './renderDocumentMarkdown'
import type { Session } from '../types'

interface ExplorerBootPortas {
  /** Se o explorer deve estar ativo. */
  explorerEnabled: boolean
  /** Caminho do workspace no landing. */
  explorerWorkspacePath: string | undefined
  /** Contexto da API explorer (ex: /api/explorer/sessionId/chatId). */
  explorerContext: string
  /** Se o landing está visível. */
  landingVisible: boolean
  /** Sessão ativa para o gitBaseUrl (pode ser undefined no landing). */
  explorerSession: Session | undefined
  /** Contexto do landing (para gitBaseUrl). */
  landingContexto: string
  /** Workspace selecionado no landing (para gitBaseUrl). */
  selectedWorkspace: { path: string } | undefined
  /** Ref para o registro de comandos do shell. */
  explorerMenusRef: React.MutableRefObject<ReturnType<typeof import('../domain/shellCommandRegistry').createShellCommandRegistry>>
  /** Setter para o menu de contexto do explorer. */
  setExplorerContextMenu: (input: import('../components/ExplorerContextMenuHost').ExplorerContextMenuState | null) => void
  /** Setter para o badge do SCM. */
  setScmBadge: (count: number) => void
  /** Ref para a porta de arquivos do browser. */
  explorerFsRef: React.MutableRefObject<BrowserFsPort | null>
  /** Ref para handler de arquivo aberto. */
  handleExplorerFileOpenedRef: React.MutableRefObject<((uri: WorkspaceUri) => void | undefined) | undefined>
  /** Ref para handler de navegação do módulo. */
  handleModuleNavigationRef: React.MutableRefObject<((sessionId: string, uri: WorkspaceUri) => void | undefined) | undefined>
  /** Função para bump a versão das abas do módulo. */
  setModuloAbasVersao: (updater: (v: number) => number) => void
}

interface ExplorerBootEstado {
  /** Módulo explorer ativo (null se não corresponde ao contexto atual). */
  explorerModule: IExplorerSearchModule | null
  /** Ref para o módulo explorer (criada internamente). */
  explorerModuleRef: React.MutableRefObject<IExplorerSearchModule | null>
}

/** Fábrica pura do efeito de boot — testável sem React (exceto efeitos colaterais). */
function criarEfeitoBoot(portas: ExplorerBootPortas, explorerModuleRef: React.MutableRefObject<IExplorerSearchModule | null>) {
  const { explorerEnabled, explorerWorkspacePath, explorerContext, landingVisible, explorerSession, landingContexto, selectedWorkspace, explorerMenusRef, setExplorerContextMenu, setScmBadge, explorerFsRef, handleExplorerFileOpenedRef, handleModuleNavigationRef, setModuloAbasVersao } = portas

  let cancelled = false
  let mountedModule: IExplorerSearchModule | undefined
  let watchClient: ExplorerFsWatchClient | undefined

  const dispose = () => {
    cancelled = true
    if (explorerModuleRef.current === mountedModule) explorerModuleRef.current = null
    mountedModule?.dispose()
    watchClient?.dispose()
  }

  const executar = async () => {
    if (!explorerEnabled) {
      dispose()
      return
    }

    try {
      if (landingVisible && explorerWorkspacePath) {
        const response = await fetch('/fs/workspace', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ path: explorerWorkspacePath }),
        })
        if (!response.ok) throw new Error(`Falha ao ativar workspace no Explorer (${response.status})`)
      }
      if (cancelled) return

      const wsUrl = explorerContext
        ? `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}${explorerContext}/fs/watch`
        : undefined
      watchClient = new ExplorerFsWatchClient({ url: wsUrl })
      const fs = new BrowserFsPort({ watchClient, baseUrl: explorerContext })
      explorerFsRef.current = fs

      const root: WorkspaceUri = await fs.discoverRoot()
      if (cancelled) return

      const module = createExplorerSearchModule({
        renderMarkdown: renderDocumentMarkdown,
        fs,
        menus: explorerMenusRef.current,
        contextMenu: { open: (input) => setExplorerContextMenu(input) },
        workspaceRoot: root,
        gitBaseUrl: resolveExplorerGitBaseUrl({ landingVisible, landingHasWorkspace: !!selectedWorkspace && landingContexto === 'workspace', session: explorerSession, explorerContext }),
      })

      await module.explorer.openFolder({ uri: root })
      if (cancelled) { module.dispose(); return }

      module.onEvent((e) => {
        if (e.type === 'error') console.warn('[explorer-search]', e.code, e.message)
        const fileOpenedHandler = handleExplorerFileOpenedRef.current
        if (e.type === 'explorer.fileOpened' && fileOpenedHandler) fileOpenedHandler(e.uri)
        const navHandler = handleModuleNavigationRef.current
        if (e.type === 'editor.navigationRequested' && navHandler) navHandler(e.sessionId, e.uri)
        if (e.type === 'git.statusChanged') setScmBadge(e.isRepo ? e.count : 0)
        if (!landingVisible && (
          e.type === 'editor.splitChanged' ||
          e.type === 'editor.focusGroupChanged' ||
          e.type === 'editor.groupPromoted' ||
          e.type === 'editor.tabOpened' ||
          e.type === 'editor.tabClosed' ||
          e.type === 'editor.tabPinned' ||
          e.type === 'editor.activeChanged' ||
          e.type === 'editor.attachCollapsed' ||
          e.type === 'editor.presentationChanged'
        )) snapshotAttachTabs(module, e.sessionId)
        // Onda 2c-i: as abas do módulo passaram a aparecer também na faixa CENTRAL,
        // então os eventos que mudam abas precisam invalidar a projeção.
        if (
          e.type === 'editor.tabOpened' ||
          e.type === 'editor.tabClosed' ||
          e.type === 'editor.tabPinned' ||
          e.type === 'editor.activeChanged' ||
          e.type === 'editor.dirtyChanged' ||
          e.type === 'editor.splitChanged'
        ) setModuloAbasVersao((v) => v + 1)
      })

      if (!landingVisible) restoreAttachTabs(module)
      mountedModule = module
      explorerModuleRef.current = module
    } catch (err) {
      // Sem raiz configurada o Explorer fica vazio, mas NUNCA derruba o app.
      console.warn('[explorer-search] boot: raiz não descoberta', err)
    }
  }

  return { executar, dispose }
}

/**
 * Hook para gerenciar o boot do módulo explorer-search.
 * Encapsula a criação do módulo, descoberta de raiz, registro de listeners e limpeza.
 * O efeito roda quando as dependências (enabled, path, context, landingVisible) mudam.
 */
export function useExplorerBoot(portas: ExplorerBootPortas): ExplorerBootEstado {
  const [loadedExplorer, setLoadedExplorer] = useState<{ module: IExplorerSearchModule; path?: string; landing: boolean; context: string } | null>(null)
  const explorerModuleRef = useRef<IExplorerSearchModule | null>(null)

  const explorerModule = portas.explorerEnabled && loadedExplorer &&
    loadedExplorer.path === portas.explorerWorkspacePath &&
    loadedExplorer.landing === portas.landingVisible &&
    loadedExplorer.context === portas.explorerContext
    ? loadedExplorer.module
    : null

  const efeitoRef = useRef<ReturnType<typeof criarEfeitoBoot> | null>(null)

  useEffect(() => {
    // Limpa efeito anterior
    efeitoRef.current?.dispose()

    // Cria novo efeito
    const efeito = criarEfeitoBoot(portas, explorerModuleRef)
    efeitoRef.current = efeito

    // Executa
    efeito.executar()

    // Cleanup no unmount ou mudança de dependências
    return () => {
      efeito.dispose()
    }
  }, [portas.explorerEnabled, portas.explorerWorkspacePath, portas.explorerContext, portas.landingVisible, portas.explorerSession, portas.landingContexto, portas.selectedWorkspace])

  // Atualiza o estado loadedExplorer quando o módulo é criado
  // (feito via ref no efeito, mas precisamos sincronizar com React state)
  useEffect(() => {
    const modulo = explorerModuleRef.current
    if (modulo && loadedExplorer?.module !== modulo) {
      setLoadedExplorer({
        module: modulo,
        path: portas.explorerWorkspacePath,
        landing: portas.landingVisible,
        context: portas.explorerContext,
      })
    } else if (!modulo && loadedExplorer) {
      setLoadedExplorer(null)
    }
  }, [explorerModuleRef.current, portas.explorerWorkspacePath, portas.landingVisible, portas.explorerContext])

  return {
    explorerModule,
    explorerModuleRef,
  }
}