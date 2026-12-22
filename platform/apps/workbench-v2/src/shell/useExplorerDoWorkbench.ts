import { useRef, useState } from 'react'
import type { BrowserFsPort, WorkspaceUri } from '../modules/explorer-search'
import { useExplorerBoot } from './useExplorerBoot'

type PortasDoBoot = Parameters<typeof useExplorerBoot>[0]
type EstadoLocal = 'explorerFsRef' | 'setScmBadge' | 'setModuloAbasVersao' | 'handleExplorerFileOpenedRef' | 'handleModuleNavigationRef'

export function useExplorerDoWorkbench(portas: Omit<PortasDoBoot, EstadoLocal>) {
  const [moduloAbasVersao, setModuloAbasVersao] = useState(0)
  const [scmBadge, setScmBadge] = useState(0)
  const explorerFsRef = useRef<BrowserFsPort | null>(null)
  const handleExplorerFileOpenedRef = useRef<(uri: WorkspaceUri) => void>()
  const handleModuleNavigationRef = useRef<(sessionId: string, uri: WorkspaceUri) => void>()
  const boot = useExplorerBoot({
    ...portas, explorerFsRef, setScmBadge, setModuloAbasVersao,
    handleExplorerFileOpenedRef, handleModuleNavigationRef,
  })
  return { ...boot, moduloAbasVersao, scmBadge, handleExplorerFileOpenedRef, handleModuleNavigationRef }
}
