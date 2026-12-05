import { useCallback, useEffect, useRef, useState } from 'react'
import type { Session } from '../../types'
import { sanarCartoesAposF5 } from '../agir/sanar'
import { loadPersistedSessions, type SessaoIndisponivel } from './sessionsClient'
import { descartarRecuperacoesExcluidas, mergeHydratedSessions, mergeRecoveredSessions, restoreUnsavedSessions } from './sessionRecovery'
import { mergeCreatedSession, toggleArchivedSession } from '../../domain/sessionsManagement'

export interface SessionCoordinatorOptions {
  initialSessionSnapshot?: Session[]
  activeSessionKey: string
  bootSessionId: string
}

export function resolvePartialHydrationSelection(
  localSessions: readonly Session[],
  serverSessions: readonly Session[],
  unavailable: readonly SessaoIndisponivel[],
  preferredSessionId: string,
  savedSessionId: string | null,
  bootSessionId: string,
): { activeSessionId: string; visibleSessionIds: string[] } {
  const unavailableIds = new Set(unavailable.map((item) => item.sessionId))
  const localStillPresent = localSessions.filter((session) => unavailableIds.has(session.id) || serverSessions.some((server) => server.id === session.id))
  const candidates = localStillPresent.length ? localStillPresent : [...localSessions, ...serverSessions]
  const preferred = candidates.find((session) => session.id === preferredSessionId)
  const saved = candidates.find((session) => session.id === savedSessionId)
  const first = preferred ?? saved ?? candidates[0]
  return first
    ? { activeSessionId: first.id, visibleSessionIds: [first.id] }
    : { activeSessionId: bootSessionId, visibleSessionIds: [] }
}

export function resolveHydratedSessionSelection(
  sessions: readonly Session[],
  savedActiveSessionId: string | null,
  bootSessionId: string,
): { activeSessionId: string; visibleSessionIds: string[] } {
  const selected = savedActiveSessionId
    ? sessions.find((session) => session.id === savedActiveSessionId)
    : undefined
  const first = selected ?? sessions[0]
  return first
    ? { activeSessionId: first.id, visibleSessionIds: [first.id] }
    : { activeSessionId: bootSessionId, visibleSessionIds: [] }
}

export function useSessionCoordinator(options: SessionCoordinatorOptions) {
  const initialSnapshot = useRef(options.initialSessionSnapshot ?? [])
  const initialFirst = initialSnapshot.current[0]
  const [sessions, setSessions] = useState<Session[]>(initialSnapshot.current)
  const [sessionsHydrated, setSessionsHydrated] = useState(Boolean(options.initialSessionSnapshot))
  const [activeSessionId, setActiveSessionIdState] = useState(
    initialFirst?.id ?? window.localStorage.getItem(options.activeSessionKey) ?? options.bootSessionId,
  )
  const [visibleSessionIds, setVisibleSessionIds] = useState<string[]>(initialFirst ? [initialFirst.id] : [])
  const sessionsRef = useRef(initialSnapshot.current)
  const [activeChatBySession, setActiveChatBySession] = useState<Record<string, string>>(() =>
    Object.fromEntries(initialSnapshot.current.map((session) => [session.id, session.mainChatId])),
  )
  const [hydrationError, setHydrationError] = useState<string>()
  const [hydrationPartial, setHydrationPartial] = useState<SessaoIndisponivel[]>()
  const [hydrationAttempt, setHydrationAttempt] = useState(0)
  const selectionEpoch = useRef(0)
  const activeSessionIdRef = useRef(activeSessionId)
  activeSessionIdRef.current = activeSessionId
  const visibleSessionIdsRef = useRef(visibleSessionIds)
  visibleSessionIdsRef.current = visibleSessionIds

  const setActiveSessionId = useCallback((id: string) => {
    selectionEpoch.current += 1
    setActiveSessionIdState(id)
  }, [])

  const activateSession = useCallback((id: string) => {
    selectionEpoch.current += 1
    setActiveSessionIdState(id)
    setVisibleSessionIds((current) => (current.includes(id) ? current : [id]))
    setSessions((current) => current.map((session) => session.id === id ? { ...session, unread: false } : session))
  }, [])

  const activateChat = useCallback((sessionId: string, chatId: string) => {
    setActiveChatBySession((current) => ({ ...current, [sessionId]: chatId }))
  }, [])

  const openCreatedSession = useCallback((created: Session) => {
    selectionEpoch.current += 1
    setSessions((current) => mergeCreatedSession(current, created))
    setActiveSessionIdState(created.id)
    setVisibleSessionIds([created.id])
    setActiveChatBySession((current) => ({ ...current, [created.id]: created.mainChatId }))
  }, [])

  const toggleSessionArchived = useCallback((sessionId: string) => {
    let transition: ReturnType<typeof toggleArchivedSession>['transition'] | undefined
    setSessions((current) => current.map((session) => {
      if (session.id !== sessionId) return session
      const result = toggleArchivedSession(session)
      transition = result.transition
      return result.session
    }))
    return transition
  }, [])

  const activatePeerSession = useCallback((id: string) => {
    selectionEpoch.current += 1
    setActiveSessionIdState(id)
    setVisibleSessionIds((current) => (current.includes(id) ? current : [...current, id]))
    setSessions((current) => current.map((session) => session.id === id ? { ...session, unread: false } : session))
  }, [])

  const closeVisibleSession = useCallback((sessionId: string) => {
    const current = visibleSessionIdsRef.current
    if (!current.includes(sessionId) || current.length <= 1) return undefined
    const index = current.indexOf(sessionId)
    const next = current.filter((candidate) => candidate !== sessionId)
    visibleSessionIdsRef.current = next
    setVisibleSessionIds(next)
    if (activeSessionIdRef.current === sessionId) {
      const neighbor = next[Math.max(0, index - 1)]
      activeSessionIdRef.current = neighbor
      setActiveSessionIdState(neighbor)
      setSessions((sessions) => sessions.map((session) => session.id === neighbor ? { ...session, unread: false } : session))
      return neighbor
    }
    return undefined
  }, [])

  const removeSession = useCallback((sessionId: string) => {
    setSessions((sessions) => {
      const remaining = sessions.filter((session) => session.id !== sessionId)
      if (activeSessionIdRef.current === sessionId) {
        const promoted = remaining[0]?.id ?? ''
        activeSessionIdRef.current = promoted
        setActiveSessionIdState(promoted)
        setVisibleSessionIds(promoted ? [promoted] : [])
      }
      setActiveChatBySession((current) => {
        const next = { ...current }
        delete next[sessionId]
        return next
      })
      return remaining
    })
  }, [])

  const recoverSession = useCallback((copy: Session, source: Session, savedSource: Session | undefined) => {
    setSessions((current) => mergeRecoveredSessions(current, copy, source, savedSource))
    setActiveSessionIdState(copy.id)
    setVisibleSessionIds([copy.id])
    setActiveChatBySession((current) => ({ ...current, [copy.id]: copy.mainChatId }))
  }, [])

  const markSelectionPersisted = useCallback(() => {
    try {
      window.localStorage.setItem(options.activeSessionKey, activeSessionId)
    } catch {
      // Seleção local não pode invalidar gravação ou cópia confirmada.
    }
  }, [activeSessionId, options.activeSessionKey])

  useEffect(() => {
    markSelectionPersisted()
  }, [markSelectionPersisted])

  const retryHydration = useCallback(() => {
    setHydrationAttempt((current) => current + 1)
  }, [])

  useEffect(() => {
    if (options.initialSessionSnapshot) return
    const epochAtStart = selectionEpoch.current
    const controller = new AbortController()
    setHydrationError(undefined)
    void loadPersistedSessions(controller.signal)
      .then(async (resultado) => {
        if (controller.signal.aborted) return
        await descartarRecuperacoesExcluidas(resultado.sessions)
        if (controller.signal.aborted) return
        const sanadas = sanarCartoesAposF5(restoreUnsavedSessions(resultado.sessions))
        let mergedSessions: Session[] = []
        setSessions((current) => {
          mergedSessions = mergeHydratedSessions(current, sanadas)
          sessionsRef.current = mergedSessions
          setActiveChatBySession((chatSelection) => Object.fromEntries(mergedSessions.map((session) => [session.id,
            session.chats.some((chat) => chat.id === chatSelection[session.id]) ? chatSelection[session.id] : session.mainChatId])))
          return mergedSessions
        })
        setHydrationPartial(resultado.unavailable.length ? resultado.unavailable : undefined)
        if (selectionEpoch.current === epochAtStart) {
          let saved: string | null = null
          try { saved = window.localStorage.getItem(options.activeSessionKey) } catch { /* local storage optional */ }
          const preferred = activeSessionIdRef.current
          const mergedForSelection = sessionsRef.current
          const resolvedSelection = resolvePartialHydrationSelection(
            mergedForSelection,
            sanadas,
            resultado.unavailable,
            preferred,
            saved,
            options.bootSessionId,
          )
          const active = mergedForSelection.find((session) => session.id === resolvedSelection.activeSessionId)
          if (active) {
            setActiveSessionIdState(active.id)
            setVisibleSessionIds((current) => {
              const visible = current.filter((id) => mergedForSelection.some((session) => session.id === id))
              return visible.length ? visible : [active.id]
            })
          } else {
            setActiveSessionIdState(options.bootSessionId)
            setVisibleSessionIds([])
          }
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setHydrationPartial(undefined)
          setHydrationError('Não foi possível carregar as conversas salvas. As conversas locais foram preservadas; a lista do servidor está indisponível.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setSessionsHydrated(true)
      })
    return () => controller.abort()
  }, [hydrationAttempt, options.activeSessionKey, options.bootSessionId, options.initialSessionSnapshot])

  return {
    sessions,
    setSessions,
    sessionsHydrated,
    activeSessionId,
    setActiveSessionId,
    visibleSessionIds,
    setVisibleSessionIds,
    activeChatBySession,
    setActiveChatBySession,
    activationEpoch: selectionEpoch,
    activateSession,
    activateChat,
    activatePeerSession,
    recoverSession,
    closeVisibleSession,
    removeSession,
    openCreatedSession,
    toggleSessionArchived,
    hydrationError,
    hydrationPartial,
    setHydrationPartial,
    retryHydration,
  }
}
