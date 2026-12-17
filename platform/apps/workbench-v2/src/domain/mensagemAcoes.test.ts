import { describe, expect, it } from 'vitest'
import { registrarFeedback, relatarMensagem } from './mensagemAcoes'
import type { ChatMessage, NestedChat, Session } from '../types'

function criarMensagem(id: string, role: ChatMessage['role'], content: string): ChatMessage {
  return { id, role, content, time: '09:00' }
}

function criarSessao(): Session {
  const chatA: NestedChat = {
    id: 'chat-a',
    title: 'Chat A',
    status: 'completed',
    messages: [
      criarMensagem('msg-1', 'user', 'Pergunta'),
      { ...criarMensagem('msg-2', 'assistant', 'Resposta'), model: 'modelo-a' },
    ],
  }
  const chatB: NestedChat = {
    id: 'chat-b',
    title: 'Chat B',
    status: 'completed',
    messages: [criarMensagem('msg-1', 'assistant', 'Outra resposta')],
  }
  return {
    id: 's1',
    title: 'Sessão',
    workspace: 'workspace',
    workspacePath: '/tmp/workspace',
    section: 'today',
    status: 'completed',
    updated: 'antes',
    diffAdded: 0,
    diffRemoved: 0,
    branch: 'main',
    chats: [chatA, chatB],
    mainChatId: 'chat-a',
  }
}

describe('registrarFeedback', () => {
  it('atualiza apenas a mensagem alvo sem mutar a sessão original', () => {
    const original = criarSessao()
    const atualizado = registrarFeedback(original, 'chat-b', 'msg-1', 'down')

    expect(atualizado).not.toBe(original)
    expect(atualizado.updated).toBe('agora')
    expect(atualizado.chats[1]?.messages[0]).toMatchObject({ id: 'msg-1', vote: 'down' })
    expect(atualizado.chats[1]?.messages[0]?.content).toBe('Outra resposta')
    expect(atualizado.chats[0]).toBe(original.chats[0])
    expect(original.chats[1]?.messages[0]?.vote).toBeUndefined()
  })

  it('preserva alterações concorrentes já presentes na sessão recebida', () => {
    const original = criarSessao()
    const concorrente: Session = {
      ...original,
      title: 'Título concorrente',
      chats: original.chats.map((chat) => chat.id === 'chat-b'
        ? { ...chat, messages: [...chat.messages, criarMensagem('msg-concorrente', 'assistant', 'Chegou depois')] }
        : chat),
    }
    const atualizado = registrarFeedback(concorrente, 'chat-b', 'msg-1', 'up')

    expect(atualizado.title).toBe('Título concorrente')
    expect(atualizado.chats[1]?.messages.map((mensagem) => mensagem.id)).toEqual(['msg-1', 'msg-concorrente'])
    expect(atualizado.chats[1]?.messages[0]?.vote).toBe('up')
    expect(atualizado.chats[1]?.messages[1]).toBe(concorrente.chats[1]?.messages[1])
  })

  it('devolve a mesma sessão quando chat ou mensagem não existem', () => {
    const original = criarSessao()
    expect(registrarFeedback(original, 'chat-ausente', 'msg-1', 'up')).toBe(original)
    expect(registrarFeedback(original, 'chat-a', 'msg-ausente', 'up')).toBe(original)
  })
})

describe('relatarMensagem', () => {
  it('marca apenas a mensagem alvo como relatada sem mutar a original', () => {
    const original = registrarFeedback(criarSessao(), 'chat-b', 'msg-1', 'down')
    const atualizado = relatarMensagem(original, 'chat-b', 'msg-1')

    expect(atualizado).not.toBe(original)
    expect(atualizado.updated).toBe('agora')
    expect(atualizado.chats[1]?.messages[0]).toMatchObject({ id: 'msg-1', reported: true, vote: 'down' })
    expect(atualizado.chats[0]).toBe(original.chats[0])
    expect(original.chats[1]?.messages[0]?.reported).toBeUndefined()
  })

  it('preserva alterações concorrentes já presentes na sessão recebida', () => {
    const original = criarSessao()
    const concorrente: Session = {
      ...original,
      chats: original.chats.map((chat) => chat.id === 'chat-a'
        ? { ...chat, messages: [...chat.messages, criarMensagem('msg-concorrente', 'assistant', 'Chegou depois')] }
        : chat),
    }
    const atualizado = relatarMensagem(concorrente, 'chat-a', 'msg-2')

    expect(atualizado.chats[0]?.messages.map((mensagem) => mensagem.id)).toEqual(['msg-1', 'msg-2', 'msg-concorrente'])
    expect(atualizado.chats[0]?.messages[1]).toMatchObject({ id: 'msg-2', reported: true })
    expect(atualizado.chats[1]).toBe(concorrente.chats[1])
  })

  it('devolve a mesma sessão quando chat ou mensagem não existem', () => {
    const original = criarSessao()
    expect(relatarMensagem(original, 'chat-ausente', 'msg-1')).toBe(original)
    expect(relatarMensagem(original, 'chat-a', 'msg-ausente')).toBe(original)
  })
})
