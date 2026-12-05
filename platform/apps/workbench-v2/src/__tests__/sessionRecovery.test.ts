import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { resolveHydratedSessionSelection, resolvePartialHydrationSelection, useSessionCoordinator } from '../services/sessions/useSessionCoordinator'

vi.mock('../services/sessions/sessionsClient', () => ({
  loadPersistedSessions: vi.fn(),
}))

import { loadPersistedSessions } from '../services/sessions/sessionsClient'
import type { Session } from '../types'

const sessions: Session[] = [
  {
    id: 'session-a', title: 'A', workspace: 'A', workspacePath: '/tmp/a', branch: null, status: 'completed',
    section: 'today', updated: 'agora', diffAdded: 0, diffRemoved: 0,
    chats: [{ id: 'chat-a', title: 'A', status: 'completed', messages: [] }], mainChatId: 'chat-a',
  },
  {
    id: 'session-b', title: 'B', workspace: 'B', workspacePath: '/tmp/b', branch: null, status: 'completed',
    section: 'today', updated: 'agora', diffAdded: 0, diffRemoved: 0,
    chats: [{ id: 'chat-b', title: 'B', status: 'completed', messages: [] }], mainChatId: 'chat-b',
  },
]

describe('session hydration selection', () => {
  it('restores the last active session from local storage', () => {
    expect(resolveHydratedSessionSelection(sessions, 'session-b', 'draft-empty')).toEqual({
      activeSessionId: 'session-b',
      visibleSessionIds: ['session-b'],
    })
  })

  it('falls back to the first saved session when the stored id no longer exists', () => {
    expect(resolveHydratedSessionSelection(sessions, 'removed', 'draft-empty')).toEqual({
      activeSessionId: 'session-a',
      visibleSessionIds: ['session-a'],
    })
  })

  it('preserves a locally selected A when A is unavailable and only B is returned', () => {
    expect(resolvePartialHydrationSelection(
      sessions,
      [sessions[1]],
      [{ sessionId: 'session-a', code: 'temporariamente_indisponivel' }],
      'session-a',
      'session-a',
      'draft-empty',
    )).toEqual({ activeSessionId: 'session-a', visibleSessionIds: ['session-a'] })
  })

  it('real hydration preserves A and its active chat when the delayed response is partial', async () => {
    const a = sessions[0]
    const b = { ...sessions[1], chats: [{ id: 'chat-b', title: 'B', status: 'completed' as const, messages: [] }] }
    let resolveHydration!: (value: { sessions: Session[]; unavailable: never[] }) => void
    vi.mocked(loadPersistedSessions).mockImplementation(() => new Promise((resolve) => { resolveHydration = resolve }) as never)

    const hook = renderHook(() => useSessionCoordinator({ activeSessionKey: 'active-test', bootSessionId: 'draft-empty' }))

    act(() => {
      hook.result.current.openCreatedSession(a)
      hook.result.current.activateChat(a.id, 'chat-a')
    })

    act(() => {
      resolveHydration({ sessions: [b], unavailable: [] })
    })

    await waitFor(() => expect(hook.result.current.sessionsHydrated).toBe(true))
    expect(hook.result.current.activeSessionId).toBe('session-a')
    expect(hook.result.current.activeChatBySession['session-a']).toBe('chat-a')
    expect(hook.result.current.visibleSessionIds).toContain('session-a')
  })

  it('keeps A and chat-a while a concurrent catalog update is queued', async () => {
    let resolveHydration!: (value: { sessions: Session[]; unavailable: Array<{ sessionId: string; code: string }> }) => void
    vi.mocked(loadPersistedSessions).mockImplementation(() => new Promise((resolve) => { resolveHydration = resolve }) as never)

    const hook = renderHook(() => useSessionCoordinator({ activeSessionKey: 'catalog-queue', bootSessionId: 'draft-empty' }))

    act(() => {
      hook.result.current.openCreatedSession(sessions[0])
      hook.result.current.activateChat('session-a', 'chat-a')
    })

    act(() => {
      resolveHydration({ sessions: [sessions[1]], unavailable: [{ sessionId: 'session-a', code: 'temporariamente_indisponivel' }] })
    })

    await waitFor(() => expect(hook.result.current.sessionsHydrated).toBe(true))
    expect(hook.result.current.activeSessionId).toBe('session-a')
    expect(hook.result.current.visibleSessionIds).toContain('session-a')
    expect(hook.result.current.activeChatBySession['session-a']).toBe('chat-a')
  })

  it('keeps the boot session and no visible sessions for an empty profile', () => {
    expect(resolveHydratedSessionSelection([], 'session-a', 'draft-empty')).toEqual({
      activeSessionId: 'draft-empty',
      visibleSessionIds: [],
    })
  })
})
