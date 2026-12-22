import { useMemo, useRef } from 'react'
import { resolveActiveChatId } from '../domain/sessionState'
import type { Session } from '../types'

interface PortasDestino {
  sessions: Session[]
  activeSessionId: string
  activeChatBySession: Record<string, string>
  hasSessions: boolean
  landingVisible: boolean
  bootSessionId: string
}

export function useDestinoDoWorkbench({
  sessions, activeSessionId, activeChatBySession, hasSessions, landingVisible, bootSessionId,
}: PortasDestino) {
  const draftSession = useMemo<Session>(() => ({
    id: bootSessionId,
    title: 'Nova sessão',
    workspace: 'workspace-local',
    workspacePath: '~/workspace-local',
    section: 'today',
    status: 'completed',
    updated: 'agora',
    diffAdded: 0,
    diffRemoved: 0,
    branch: 'main',
    chats: [{ id: `${bootSessionId}-main`, title: 'Novo chat', status: 'completed', messages: [] }],
    mainChatId: `${bootSessionId}-main`,
  }), [bootSessionId])
  const persistedActiveSession = hasSessions
    ? sessions.find(session => session.id === activeSessionId) ?? sessions[0]
    : draftSession
  const activeSession = landingVisible ? draftSession : persistedActiveSession
  const activeChatId = resolveActiveChatId(activeSession, activeChatBySession)
  const sessionOrdinals = useRef(new Map<string, number>())
  // Identificação visual do terminal, estável mesmo quando a lista é reordenada.
  const id = persistedActiveSession.id
  if (!sessionOrdinals.current.has(id)) sessionOrdinals.current.set(id, sessionOrdinals.current.size + 1)
  return { activeSession, persistedActiveSession, activeChatId, activeSessionLabel: `session-${sessionOrdinals.current.get(id)}` }
}
