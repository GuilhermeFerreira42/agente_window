import { useCallback, useEffect, useRef, useState, type SetStateAction } from 'react'
import { flushSync } from 'react-dom'
import type { Session } from '../../types'
import { sanarCartoesAposF5 } from '../agir/sanar'
import { loadPersistedSessions, type SessaoIndisponivel } from './sessionsClient'
import { descartarRecuperacoesExcluidas, mergeHydratedSessions, mergeRecoveredSessions, restoreUnsavedSessions } from './sessionRecovery'
import { mergeCreatedSession, toggleArchivedSession } from '../../domain/sessionsManagement'
import { fecharChat, reabrirChat, proximoChatVisivel } from '../../domain/chatsCicloVida'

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
  // C-CHATS — uma exclusão de chat pendente NÃO torna a sessão indisponível:
  // ela carrega normalmente; só o chat fica pendente (aviso próprio).
  const unavailableIds = new Set(unavailable.filter((item) => item.code !== 'chat_cleanup_pending').map((item) => item.sessionId))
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
  const [sessions, renderSessions] = useState<Session[]>(initialSnapshot.current)
  const [sessionsHydrated, setSessionsHydrated] = useState(Boolean(options.initialSessionSnapshot))
  const [activeSessionId, setActiveSessionIdState] = useState(
    initialFirst?.id ?? window.localStorage.getItem(options.activeSessionKey) ?? options.bootSessionId,
  )
  const [visibleSessionIds, setVisibleSessionIds] = useState<string[]>(initialFirst ? [initialFirst.id] : [])
  const sessionsRef = useRef(initialSnapshot.current)
  const removedSessionIds = useRef(new Set<string>())
  // Event handlers and asynchronous replies share the latest catalog, even before React renders.
  const setSessions = useCallback((update: SetStateAction<Session[]>) => {
    const next = typeof update === 'function' ? update(sessionsRef.current) : update
    sessionsRef.current = next
    renderSessions(next)
  }, [])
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
  const activeChatBySessionRef = useRef(activeChatBySession)
  activeChatBySessionRef.current = activeChatBySession

  const setActiveSessionId = useCallback((id: string) => {
    selectionEpoch.current += 1
    activeSessionIdRef.current = id
    setActiveSessionIdState(id)
  }, [])

  const activateSession = useCallback((id: string) => {
    selectionEpoch.current += 1
    activeSessionIdRef.current = id
    setActiveSessionIdState(id)
    if (!visibleSessionIdsRef.current.includes(id)) {
      visibleSessionIdsRef.current = [id]
      setVisibleSessionIds([id])
    }
    setSessions((current) => current.map((session) => session.id === id ? { ...session, unread: false } : session))
  }, [setSessions])

  const activateChat = useCallback((sessionId: string, chatId: string) => {
    const next = { ...activeChatBySessionRef.current, [sessionId]: chatId }
    activeChatBySessionRef.current = next
    setActiveChatBySession(next)
  }, [])

  const criarChatNaSessao = useCallback((sessionId: string) => {
    const alvo = sessionsRef.current.find(session => session.id === sessionId)
    if (!alvo || alvo.isDraft || alvo.archived) return
    const id = crypto.randomUUID()
    setSessions(current => current.map(session => session.id === sessionId ? {
      ...session,
      chats: [...session.chats, { id, title: `Chat ${session.chats.length + 1}`, status: 'completed', messages: [] }],
    } : session))
    activateChat(sessionId, id)
  }, [activateChat, setSessions])

  const limparSelecaoDoChat = useCallback((sessionId: string) => {
    const next = { ...activeChatBySessionRef.current }
    delete next[sessionId]
    activeChatBySessionRef.current = next
    setActiveChatBySession(next)
  }, [])

  // C-CHATS — FECHAR oculta da faixa sem tocar em nada (mensagens, execução,
  // rascunho e preferências intactos); a seleção move para o vizinho aberto.
  const fecharChatNaSessao = useCallback((sessionId: string, chatId: string) => {
    const alvo = sessionsRef.current.find((session) => session.id === sessionId)
    if (!alvo || alvo.isDraft) return
    const fechada = fecharChat(alvo, chatId)
    setSessions((current) => current.map((session) => (session.id === sessionId ? fecharChat(session, chatId) : session)))
    const selecionado = activeChatBySessionRef.current[sessionId] ?? alvo.mainChatId
    if (selecionado === chatId) {
      const proximo = proximoChatVisivel(fechada, chatId)
      if (proximo) activateChat(sessionId, proximo)
      else limparSelecaoDoChat(sessionId)
    }
  }, [activateChat, limparSelecaoDoChat, setSessions])

  // C-CHATS — REABRIR restaura a MESMA identidade (nunca recria chat/ids).
  const reabrirChatNaSessao = useCallback((sessionId: string, chatId: string) => {
    const alvo = sessionsRef.current.find((session) => session.id === sessionId)
    if (!alvo || !alvo.chats.some((chat) => chat.id === chatId)) return
    setSessions((current) => current.map((session) => (session.id === sessionId ? reabrirChat(session, chatId) : session)))
    activateChat(sessionId, chatId)
  }, [activateChat, setSessions])

  const openCreatedSession = useCallback((created: Session) => {
    selectionEpoch.current += 1
    setSessions((current) => mergeCreatedSession(current, created))
    activeSessionIdRef.current = created.id
    visibleSessionIdsRef.current = [created.id]
    setActiveSessionIdState(created.id)
    setVisibleSessionIds([created.id])
    const nextChats = { ...activeChatBySessionRef.current, [created.id]: created.mainChatId }
    activeChatBySessionRef.current = nextChats
    setActiveChatBySession(nextChats)
  }, [setSessions])

  const toggleSessionArchived = useCallback((sessionId: string) => {
    const target = sessionsRef.current.find((session) => session.id === sessionId)
    if (!target) return undefined
    const result = toggleArchivedSession(target)
    setSessions((current) => current.map((session) => session.id === sessionId ? result.session : session))
    return result.transition
  }, [setSessions])

  const activatePeerSession = useCallback((id: string) => {
    selectionEpoch.current += 1
    activeSessionIdRef.current = id
    setActiveSessionIdState(id)
    if (!visibleSessionIdsRef.current.includes(id)) {
      visibleSessionIdsRef.current = [...visibleSessionIdsRef.current, id]
      setVisibleSessionIds(visibleSessionIdsRef.current)
    }
    setSessions((current) => current.map((session) => session.id === id ? { ...session, unread: false } : session))
  }, [setSessions])

  const closeVisibleSession = useCallback((sessionId: string) => {
    const current = visibleSessionIdsRef.current
    if (!current.includes(sessionId) || current.length <= 1) return undefined
    const index = current.indexOf(sessionId)
    const next = current.filter((candidate) => candidate !== sessionId)
    visibleSessionIdsRef.current = next
    setVisibleSessionIds(next)
    if (activeSessionIdRef.current === sessionId) {
      selectionEpoch.current += 1
      const neighbor = next[Math.max(0, index - 1)]
      activeSessionIdRef.current = neighbor
      setActiveSessionIdState(neighbor)
      setSessions((sessions) => sessions.map((session) => session.id === neighbor ? { ...session, unread: false } : session))
      return neighbor
    }
    return undefined
  }, [setSessions])

  const removeSession = useCallback((sessionId: string) => {
    removedSessionIds.current.add(sessionId)
    const remaining = sessionsRef.current.filter((session) => session.id !== sessionId)
    setSessions(remaining)
    const nextChats = { ...activeChatBySessionRef.current }
    delete nextChats[sessionId]
    activeChatBySessionRef.current = nextChats
    setActiveChatBySession(nextChats)

    const promoted = activeSessionIdRef.current === sessionId ? remaining[0]?.id ?? '' : undefined
    const visible = promoted === undefined
      ? visibleSessionIdsRef.current.filter((id) => id !== sessionId)
      : promoted ? [promoted] : []
    visibleSessionIdsRef.current = visible
    setVisibleSessionIds(visible)
    if (promoted !== undefined) {
      selectionEpoch.current += 1
      activeSessionIdRef.current = promoted
      setActiveSessionIdState(promoted)
    }
    return promoted
  }, [setSessions])

  const recoverSession = useCallback((copy: Session, source: Session, savedSource: Session | undefined) => {
    selectionEpoch.current += 1
    setSessions((current) => mergeRecoveredSessions(current, copy, source, savedSource))
    activeSessionIdRef.current = copy.id
    visibleSessionIdsRef.current = [copy.id]
    setActiveSessionIdState(copy.id)
    setVisibleSessionIds([copy.id])
    const nextChats = { ...activeChatBySessionRef.current, [copy.id]: copy.mainChatId }
    activeChatBySessionRef.current = nextChats
    setActiveChatBySession(nextChats)
  }, [setSessions])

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
          .filter((session) => !removedSessionIds.current.has(session.id))
        const mergedSessions = mergeHydratedSessions(sessionsRef.current, sanadas)

        let nextActiveSessionId = activeSessionIdRef.current
        let nextVisibleSessionIds = visibleSessionIdsRef.current
        let nextActiveChatBySession: Record<string, string> = {}
        if (selectionEpoch.current === epochAtStart) {
          let saved: string | null = null
          try { saved = window.localStorage.getItem(options.activeSessionKey) } catch { /* local storage optional */ }
          const resolvedSelection = resolvePartialHydrationSelection(
            mergedSessions,
            sanadas,
            resultado.unavailable,
            activeSessionIdRef.current,
            saved,
            options.bootSessionId,
          )
          nextActiveSessionId = resolvedSelection.activeSessionId
          nextVisibleSessionIds = nextVisibleSessionIds.filter((id) => mergedSessions.some((session) => session.id === id))
        } else {
          nextVisibleSessionIds = visibleSessionIdsRef.current.filter((id) => mergedSessions.some((session) => session.id === id))
          if (!mergedSessions.some((session) => session.id === nextActiveSessionId)) {
            nextActiveSessionId = mergedSessions[0]?.id ?? options.bootSessionId
          }
        }
        if (nextActiveSessionId !== options.bootSessionId && nextActiveSessionId &&
            !nextVisibleSessionIds.includes(nextActiveSessionId)) {
          nextVisibleSessionIds = [...nextVisibleSessionIds, nextActiveSessionId]
        }

        nextActiveChatBySession = Object.fromEntries(mergedSessions.map((session) => {
          const currentChatId = activeChatBySessionRef.current[session.id]
          return [session.id, session.chats.some((chat) => chat.id === currentChatId) ? currentChatId : session.mainChatId]
        }))

        flushSync(() => {
          setSessions(mergedSessions)
          setActiveSessionIdState(nextActiveSessionId)
          activeSessionIdRef.current = nextActiveSessionId
          setVisibleSessionIds(nextVisibleSessionIds)
          visibleSessionIdsRef.current = nextVisibleSessionIds
          activeChatBySessionRef.current = nextActiveChatBySession
          setActiveChatBySession(nextActiveChatBySession)
          setHydrationPartial(resultado.unavailable.length ? resultado.unavailable : undefined)
        })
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
  }, [hydrationAttempt, options.activeSessionKey, options.bootSessionId, options.initialSessionSnapshot, setSessions])

  return {
    sessions,
    sessionsRef,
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
    criarChatNaSessao,
    fecharChatNaSessao,
    reabrirChatNaSessao,
    limparSelecaoDoChat,
    toggleSessionArchived,
    hydrationError,
    hydrationPartial,
    setHydrationPartial,
    retryHydration,
  }
}
