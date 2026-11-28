import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type { Session } from '../../types'
import { resumeSessionPersistence } from './sessionsClient'
import { readSessionRecoveries, restoreUnsavedSessions, storeSessionRecovery } from './sessionRecovery'
import { useSessionPersistence } from './useSessionPersistence'

function sessao(): Session {
  const id = crypto.randomUUID()
  return { id, title: 'Teste', workspace: 'Chat', workspacePath: null, section: 'today', status: 'completed', updated: 'agora', diffAdded: 0, diffRemoved: 0, branch: null,
    persistenceRevision: 1, mainChatId: 'chat', chats: [{ id: 'chat', title: 'Chat', status: 'completed', messages: [{ id: 'tarefa', role: 'user', content: 'Primeira tarefa', time: '' }] }] }
}
afterEach(() => localStorage.clear())

describe('ACK explícito e recuperação local', () => {
  it('remove somente o backup transitório do snapshot comprovadamente salvo', () => {
    const s = sessao(); resumeSessionPersistence(s)
    const hook = renderHook(() => useSessionPersistence([s], false, () => undefined))
    storeSessionRecovery({ session: s, message: 'Gravação em andamento.' })
    expect(readSessionRecoveries()).toHaveLength(1)
    act(() => hook.result.current.confirmarSalvamento(s))
    expect(readSessionRecoveries()).toHaveLength(0)
  })
  it('preserva backup quando houve edição posterior ou a gravação ainda não foi confirmada', () => {
    const antiga = sessao(); resumeSessionPersistence(antiga)
    const nova = { ...antiga, title: 'Nova edição' }
    const hook = renderHook(() => useSessionPersistence([nova], false, () => undefined))
    storeSessionRecovery({ session: nova, message: 'Gravação em andamento.' })
    act(() => hook.result.current.confirmarSalvamento(antiga))
    expect(readSessionRecoveries()).toHaveLength(1)
    act(() => hook.result.current.confirmarSalvamento(nova))
    expect(readSessionRecoveries()).toHaveLength(1)
  })
  it('não descarta recuperação ou conflito que já exigia decisão humana', () => {
    const s = sessao(); resumeSessionPersistence(s)
    storeSessionRecovery({ session: s, message: 'Conflito anterior', kind: 'conflict' })
    const hook = renderHook(() => useSessionPersistence([s], false, () => undefined))
    act(() => hook.result.current.confirmarSalvamento(s))
    expect(readSessionRecoveries()).toHaveLength(1)
    expect(hook.result.current.issues).toHaveLength(1)
  })
  it('limpa após F5 uma cópia incerta que já consta na versão confirmada', () => {
    const s = sessao()
    storeSessionRecovery({ session: s, message: 'Gravação não confirmada.', kind: 'unavailable' })
    const restauradas = restoreUnsavedSessions([{ ...s, persistenceRevision: 2 }])
    const hook = renderHook(() => useSessionPersistence(restauradas, true, () => undefined))
    expect(readSessionRecoveries()).toHaveLength(0)
    expect(hook.result.current.issues).toHaveLength(0)
  })
})
