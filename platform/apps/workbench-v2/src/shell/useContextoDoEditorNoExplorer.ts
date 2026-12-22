import { useEffect, useLayoutEffect } from 'react'
import type { IExplorerSearchModule, WorkspaceUri } from '../modules/explorer-search'

interface PortasExplorerEditor {
  explorerModule: IExplorerSearchModule | null | undefined
  sessionId: string
  setExplorerContextMenu: (value: null) => void
  revealEditor: () => void
  acceptModuleNavigation: (sessionId: string, uri: WorkspaceUri) => boolean
  handleExplorerFileOpenedRef: { current: ((uri: WorkspaceUri) => void) | undefined }
  handleModuleNavigationRef: { current: ((sessionId: string, uri: WorkspaceUri) => void) | undefined }
}

export function useContextoDoEditorNoExplorer({
  explorerModule, sessionId, setExplorerContextMenu, revealEditor, acceptModuleNavigation,
  handleExplorerFileOpenedRef, handleModuleNavigationRef,
}: PortasExplorerEditor) {
  useLayoutEffect(() => {
    handleExplorerFileOpenedRef.current = uri => {
      setExplorerContextMenu(null)
      revealEditor()
      void explorerModule?.attach.open({ uri, kind: 'code', sessionId, pinned: true })
      const active = explorerModule?.attach.getTabs({ sessionId }).find(tab => tab.active)
      if (active) acceptModuleNavigation(sessionId, active.uri)
    }
    handleModuleNavigationRef.current = (id, uri) => {
      if (acceptModuleNavigation(id, uri)) revealEditor()
    }
  }, [explorerModule, sessionId, setExplorerContextMenu, revealEditor, acceptModuleNavigation,
    handleExplorerFileOpenedRef, handleModuleNavigationRef])

  useEffect(() => {
    explorerModule?.attach.setSessionContext?.({ sessionId })
  }, [explorerModule, sessionId])
}
