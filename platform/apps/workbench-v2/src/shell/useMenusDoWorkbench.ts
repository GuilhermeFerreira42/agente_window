import { useEffect, useState } from 'react'
import type { ExplorerContextMenuState } from '../components/ExplorerContextMenuHost'
import { activityBarPositionFromMenuId, buildActivityBarMenuItems } from './activityBar'
import { createShellCommandRegistry } from '../domain/shellCommandRegistry'
import type { LayoutStateApi } from './layoutState'

export function useMenusDoWorkbench(layout: Pick<LayoutStateApi, 'state' | 'setActivityBarPosition'>) {
  const [explorerContextMenu, setExplorerContextMenu] = useState<ExplorerContextMenuState | null>(null)
  const [activityBarMenu, setActivityBarMenu] = useState<ExplorerContextMenuState | null>(null)
  const [explorerMenusRef] = useState(() => ({ current: createShellCommandRegistry() }))
  const aberto = Boolean(explorerContextMenu || activityBarMenu)

  useEffect(() => {
    if (!aberto) return
    const fecharFora = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest('[data-explorer-context-menu]')) return
      setExplorerContextMenu(null)
      setActivityBarMenu(null)
    }
    window.addEventListener('mousedown', fecharFora)
    return () => window.removeEventListener('mousedown', fecharFora)
  }, [aberto])

  return {
    explorerMenusRef, explorerContextMenu, setExplorerContextMenu, activityBarMenu,
    abrirMenuActivityBar(x: number, y: number) {
      setExplorerContextMenu(null)
      setActivityBarMenu({ x, y, items: buildActivityBarMenuItems(layout.state.activityBarPosition) })
    },
    fecharMenuActivityBar: () => setActivityBarMenu(null),
    executarMenuActivityBar(id: string) {
      const posicao = activityBarPositionFromMenuId(id)
      if (posicao) layout.setActivityBarPosition(posicao)
    },
  }
}
