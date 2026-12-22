import type { ReactNode, TouchEventHandler } from 'react'

interface Props {
  isSinglePane: boolean
  customViewActive: boolean
  onTouchStart: TouchEventHandler<HTMLDivElement>
  onTouchEnd: TouchEventHandler<HTMLDivElement>
  children: ReactNode
}

export function WorkbenchShell({ isSinglePane, customViewActive, onTouchStart, onTouchEnd, children }: Props) {
  return (
    <div
      className={`app-frame agent-sessions-workbench${isSinglePane ? ' single-pane' : ''}${customViewActive ? ' custom-view-active' : ''}`}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {children}
    </div>
  )
}
