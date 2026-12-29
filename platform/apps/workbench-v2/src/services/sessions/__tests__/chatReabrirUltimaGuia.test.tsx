import { describe, expect, it } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import type { Session } from '../../../types'
import { useSessionCoordinator } from '../useSessionCoordinator'

const makeSession = (chatIds: string[], mainChatId = chatIds[0], closedChatIds?: string[]): Session => ({
  id: 'sess-1',
  title: 'Sessão',
  workspace: 'w',
  workspacePath: '/tmp/w',
  section: 'today',
  status: 'completed',
  updated: 'agora',
  diffAdded: 0,
  diffRemoved: 0,
  branch: 'main',
  chats: chatIds.map((id) => ({
    id,
    title: `Chat ${id}`,
    status: 'completed' as const,
    messages: id === 'chat-1' ? [{ id: 'msg-1', role: 'user' as const, content: 'olá', time: '12:00' }] : [],
  })),
  mainChatId,
  ...(closedChatIds ? { closedChatIds } : {}),
})

describe('fechar última guia e reabrir pela lateral', () => {
  it('restaura histórico e rascunho após fechar última guia e selecionar chat fechado', () => {
    const sessao = makeSession(['chat-1'], 'chat-1')
    const { result } = renderHook(() =>
      useSessionCoordinator({
        initialSessionSnapshot: [sessao],
        activeSessionKey: 'workbench.activeSession',
        bootSessionId: 'boot',
      })
    )

    // Estado inicial: chat-1 está aberto e visível
    const visiveisInicial = result.current.sessions[0].chats.filter(
      (c) => !(sessao.closedChatIds ?? []).includes(c.id)
    )
    expect(visiveisInicial.map((c) => c.id)).toEqual(['chat-1'])
    expect(result.current.sessions[0].chats.find((c) => c.id === 'chat-1')?.messages).toHaveLength(1)

    act(() => {
      result.current.fecharChatNaSessao('sess-1', 'chat-1')
    })

    // Após fechar, não há chats visíveis
    const sessaoFechada = result.current.sessions.find((s) => s.id === 'sess-1')!
    const visiveisAposFechar = sessaoFechada.chats.filter(
      (c) => !(sessaoFechada.closedChatIds ?? []).includes(c.id)
    )
    expect(visiveisAposFechar.length).toBe(0)

    // Seleciona o chat fechado pela lateral (reabrir)
    act(() => {
      result.current.reabrirChatNaSessao('sess-1', 'chat-1')
    })

    // O chat é reaberto com a mesma identidade e mensagens preservadas
    const sessaoReaberta = result.current.sessions.find((s) => s.id === 'sess-1')!
    const visiveisAposReabrir = sessaoReaberta.chats.filter(
      (c) => !(sessaoReaberta.closedChatIds ?? []).includes(c.id)
    )
    expect(visiveisAposReabrir.map((c) => c.id)).toEqual(['chat-1'])

    // Histórico preservado: mesma mensagem
    const chatReaberto = sessaoReaberta.chats.find((c) => c.id === 'chat-1')
    expect(chatReaberto?.messages).toHaveLength(1)
    expect(chatReaberto?.messages?.[0].content).toBe('olá')

    // Seleção ativa é o chat reaberto
    expect(result.current.activeChatBySession['sess-1']).toBe('chat-1')
  })
})
