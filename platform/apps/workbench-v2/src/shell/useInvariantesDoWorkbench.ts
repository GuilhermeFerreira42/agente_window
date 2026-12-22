import { useEffect } from 'react'
import { assertWorkbenchInvariants } from '../domain/sessionState'

type Entradas = Parameters<typeof assertWorkbenchInvariants>

export function useInvariantesDoWorkbench({
  sessions, browserViews, editorTabs, sessaoAtiva, activeChatBySession, bootSessionId,
}: {
  sessions: Entradas[0]
  browserViews: Entradas[1]
  editorTabs: Entradas[2]
  sessaoAtiva: Entradas[3]
  activeChatBySession: Entradas[4]
  bootSessionId: string
}) {
  useEffect(() => {
    assertWorkbenchInvariants(
      sessions,
      browserViews.filter(view => view.sessionId !== bootSessionId),
      editorTabs.filter(tab => tab.sessionId !== bootSessionId),
      sessaoAtiva,
      activeChatBySession,
    )
  }, [sessions, browserViews, editorTabs, sessaoAtiva, activeChatBySession, bootSessionId])
}
