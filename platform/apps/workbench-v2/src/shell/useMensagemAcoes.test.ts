import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useMensagemAcoes } from './useMensagemAcoes'
import type { ChatMessage, NestedChat, Session } from '../types'

function criarMensagem(id: string, role: ChatMessage['role'], content: string): ChatMessage {
  return { id, role, content, time: '09:00' }
}

function criarSessao(id: string, pergunta: string, resposta: string): Session {
  const chat: NestedChat = {
    id: 'chat-local',
    title: 'Chat local',
    status: 'completed',
    messages: [
      criarMensagem('pergunta', 'user', pergunta),
      criarMensagem('resposta', 'assistant', resposta),
    ],
  }
  return {
    id,
    title: `Sessão ${id}`,
    workspace: 'workspace',
    workspacePath: '/tmp/workspace',
    section: 'today',
    status: 'completed',
    updated: 'antes',
    diffAdded: 0,
    diffRemoved: 0,
    branch: 'main',
    chats: [chat],
    mainChatId: 'chat-local',
  }
}

const writeText = vi.fn<(texto: string) => Promise<void>>()
let descritorClipboard: PropertyDescriptor | undefined

beforeEach(() => {
  descritorClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
  writeText.mockReset()
  writeText.mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText },
  })
})

afterEach(() => {
  if (descritorClipboard) Object.defineProperty(navigator, 'clipboard', descritorClipboard)
  else Reflect.deleteProperty(navigator, 'clipboard')
})

describe('useMensagemAcoes — feedback e relato', () => {
  it.each([
    ['up', 'Feedback útil registrado'],
    ['down', 'Feedback não útil registrado'],
  ] as const)('feedback (%s) usa atualização funcional sobre a sessão mais recente e preserva mudança concorrente', (vote, aviso) => {
    let estado = [criarSessao('sA', 'Pergunta A', 'Resposta A'), criarSessao('sB', 'Pergunta B', 'Resposta B')]
    const atualizarSessao = vi.fn((sessionId: string, atualizar: (session: Session) => Session) => {
      estado = estado.map((session) => session.id === sessionId ? atualizar(session) : session)
    })
    const outraSessao = estado[0]
    const notify = vi.fn()
    const { result } = renderHook(() => useMensagemAcoes({ sessions: estado, atualizarSessao, notify }))

    // Mudança concorrente chega ao estado depois do render, sem o hook re-renderizar.
    const mensagemConcorrente = criarMensagem('msg-concorrente', 'assistant', 'Chegou depois')
    estado = estado.map((session) => session.id === 'sB'
      ? {
          ...session,
          title: 'Título concorrente',
          chats: session.chats.map((chat) => chat.id === 'chat-local'
            ? { ...chat, messages: [...chat.messages, mensagemConcorrente] }
            : chat),
        }
      : session)

    act(() => result.current.feedback('sB', 'chat-local', 'resposta', vote))

    expect(atualizarSessao).toHaveBeenCalledTimes(1)
    expect(atualizarSessao.mock.calls[0]?.[0]).toBe('sB')
    expect(atualizarSessao.mock.calls[0]?.[1]).toEqual(expect.any(Function))
    const sessaoAtualizada = estado[1]!
    expect(sessaoAtualizada.title).toBe('Título concorrente')
    expect(sessaoAtualizada.chats[0]?.messages.map((m) => m.id)).toEqual(['pergunta', 'resposta', 'msg-concorrente'])
    expect(sessaoAtualizada.chats[0]?.messages[1]).toMatchObject({ id: 'resposta', vote })
    expect(sessaoAtualizada.chats[0]?.messages[2]).toEqual(mensagemConcorrente)
    expect(sessaoAtualizada.updated).toBe('agora')
    expect(estado[0]).toBe(outraSessao)
    expect(notify).toHaveBeenCalledTimes(1)
    expect(notify).toHaveBeenCalledWith(aviso)
  })

  it('reportar usa atualização funcional sobre a sessão mais recente e preserva mudança concorrente', () => {
    let estado = [criarSessao('sA', 'Pergunta A', 'Resposta A'), criarSessao('sB', 'Pergunta B', 'Resposta B')]
    const atualizarSessao = vi.fn((sessionId: string, atualizar: (session: Session) => Session) => {
      estado = estado.map((session) => session.id === sessionId ? atualizar(session) : session)
    })
    const notify = vi.fn()
    const { result } = renderHook(() => useMensagemAcoes({ sessions: estado, atualizarSessao, notify }))

    const mensagemConcorrente = criarMensagem('msg-concorrente', 'user', 'Mensagem nova')
    estado = estado.map((session) => session.id === 'sA'
      ? {
          ...session,
          chats: session.chats.map((chat) => chat.id === 'chat-local'
            ? { ...chat, messages: [...chat.messages, mensagemConcorrente] }
            : chat),
        }
      : session)

    act(() => result.current.reportar('sA', 'chat-local', 'resposta'))

    expect(atualizarSessao).toHaveBeenCalledTimes(1)
    expect(atualizarSessao.mock.calls[0]?.[0]).toBe('sA')
    const sessaoAtualizada = estado[0]!
    expect(sessaoAtualizada.chats[0]?.messages.map((m) => m.id)).toEqual(['pergunta', 'resposta', 'msg-concorrente'])
    expect(sessaoAtualizada.chats[0]?.messages[1]).toMatchObject({ id: 'resposta', reported: true })
    expect(sessaoAtualizada.chats[0]?.messages[2]).toEqual(mensagemConcorrente)
    expect(sessaoAtualizada.updated).toBe('agora')
    expect(estado[1]?.chats[0]?.messages[1]?.reported).toBeUndefined()
    expect(notify).toHaveBeenCalledTimes(1)
    expect(notify).toHaveBeenCalledWith('Relato marcado nesta conversa (sem análise automática)')
  })
})

describe('useMensagemAcoes — cópia e toasts', () => {
  it('copiarMensagem só avisa (ChatPanel já escreveu no clipboard)', () => {
    const sessions = [criarSessao('sA', 'Pergunta A', 'Resposta A')]
    const notify = vi.fn()
    const { result } = renderHook(() => useMensagemAcoes({ sessions, atualizarSessao: vi.fn(), notify }))

    act(() => result.current.copiarMensagem('chat-local', 'resposta', 'code'))
    expect(notify).toHaveBeenLastCalledWith('Código copiado')
    expect(writeText).not.toHaveBeenCalled()

    act(() => result.current.copiarMensagem('chat-local', 'resposta', 'message'))
    expect(notify).toHaveBeenLastCalledWith('Mensagem copiada')
    expect(writeText).not.toHaveBeenCalled()
  })

  it('copiarTodas e copiarRespostaFinal miram a sessão informada mesmo com ids iguais entre sessões', async () => {
    const sessions = [
      criarSessao('sA', 'Pergunta A', 'Resposta A'),
      criarSessao('sB', 'Pergunta B', 'Resposta B'),
    ]
    const notify = vi.fn()
    const { result } = renderHook(() => useMensagemAcoes({ sessions, atualizarSessao: vi.fn(), notify }))

    await act(async () => {
      await result.current.copiarTodas('sB', 'chat-local')
    })
    expect(writeText).toHaveBeenLastCalledWith('Pergunta B\n\nResposta B')
    expect(notify).toHaveBeenLastCalledWith('Todas as mensagens copiadas')

    await act(async () => {
      await result.current.copiarRespostaFinal('sA', 'chat-local', 'resposta')
    })
    expect(writeText).toHaveBeenLastCalledWith('Resposta A')
    expect(notify).toHaveBeenLastCalledWith('Resposta final copiada')
  })

  it('copiarTodas ignora mensagens vazias e não copia/avisa quando sessão ou chat não existem', async () => {
    const base = criarSessao('sA', 'Pergunta A', 'Resposta A')
    const sessions: Session[] = [{
      ...base,
      chats: [{ ...base.chats[0]!, messages: [...base.chats[0]!.messages, criarMensagem('vazia', 'assistant', '')] }],
    }]
    const notify = vi.fn()
    const { result } = renderHook(() => useMensagemAcoes({ sessions, atualizarSessao: vi.fn(), notify }))

    await act(async () => {
      await result.current.copiarTodas('sA', 'chat-local')
    })
    expect(writeText).toHaveBeenLastCalledWith('Pergunta A\n\nResposta A')
    writeText.mockClear()
    notify.mockClear()

    await act(async () => {
      await result.current.copiarTodas('s-ausente', 'chat-local')
      await result.current.copiarTodas('sA', 'chat-ausente')
    })
    expect(writeText).not.toHaveBeenCalled()
    expect(notify).not.toHaveBeenCalled()
  })

  it('copiarRespostaFinal só copia mensagem assistant existente e avisa mesmo se o clipboard falhar', async () => {
    const sessions = [criarSessao('sA', 'Pergunta A', 'Resposta A')]
    const notify = vi.fn()
    const { result } = renderHook(() => useMensagemAcoes({ sessions, atualizarSessao: vi.fn(), notify }))

    await act(async () => {
      await result.current.copiarRespostaFinal('sA', 'chat-local', 'pergunta')
      await result.current.copiarRespostaFinal('sA', 'chat-local', 'ausente')
      await result.current.copiarRespostaFinal('s-ausente', 'chat-local', 'resposta')
    })
    expect(writeText).not.toHaveBeenCalled()
    expect(notify).not.toHaveBeenCalled()

    writeText.mockRejectedValueOnce(new Error('clipboard negado'))
    await act(async () => {
      await result.current.copiarRespostaFinal('sA', 'chat-local', 'resposta')
    })
    expect(writeText).toHaveBeenCalledWith('Resposta A')
    expect(notify).toHaveBeenCalledWith('Resposta final copiada')
  })
})
