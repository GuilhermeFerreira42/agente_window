import { describe, expect, it } from 'vitest'
import type { ChatMessage } from '../types'
import { projetarHistoricoDoModelo } from './historicoDoModelo'

const mensagem = (id: string, role: ChatMessage['role'], content: string, extra: Partial<ChatMessage> = {}): ChatMessage => ({
  id,
  role,
  content,
  time: 'agora',
  ...extra,
})

describe('projetarHistoricoDoModelo', () => {
  it('preserva ordem, ids, roles e conteúdo original — inclusive espaços', () => {
    const mensagens = [
      mensagem('u1', 'user', '  pergunta com espaços  '),
      mensagem('a1', 'assistant', ' resposta com espaços '),
      mensagem('u2', 'user', 'segunda'),
    ]
    expect(projetarHistoricoDoModelo(mensagens)).toEqual([
      { id: 'u1', role: 'user', content: '  pergunta com espaços  ' },
      { id: 'a1', role: 'assistant', content: ' resposta com espaços ' },
      { id: 'u2', role: 'user', content: 'segunda' },
    ])
  })

  it('exclui correntes, canceladas e com erro', () => {
    const mensagens = [
      mensagem('ok', 'user', 'mantém'),
      mensagem('running', 'assistant', 'em voo', { running: true }),
      mensagem('cancelled', 'assistant', 'cancelada', { cancelled: true }),
      mensagem('erro', 'assistant', 'falhou', { erro: true }),
    ]
    expect(projetarHistoricoDoModelo(mensagens).map((item) => item.id)).toEqual(['ok'])
  })

  it('exclui usuário vazio e assistente vazio sem ferramenta', () => {
    const mensagens = [
      mensagem('vazio-user', 'user', '   '),
      mensagem('vazio-assistant', 'assistant', '\n\t'),
    ]
    expect(projetarHistoricoDoModelo(mensagens)).toEqual([])
  })

  it('mantém assistente vazio com cartão de ferramenta, sem metadados do cartão', () => {
    const mensagens = [
      mensagem('assistant-card', 'assistant', '', {
        ferramentas: [{ id: 'tool-1', ferramenta: 'ler', alvo: 'a.txt', status: 'ok', ordem: 0 }],
      }),
    ]
    expect(projetarHistoricoDoModelo(mensagens)).toEqual([{ id: 'assistant-card', role: 'assistant', content: '' }])
  })

  it('trata whitespace como sem texto, mas exige ao menos um cartão', () => {
    const mensagens = [
      mensagem('assistant-card-whitespace', 'assistant', ' \n ', {
        ferramentas: [{ id: 'tool-1', ferramenta: 'listar', alvo: '.', status: 'ok' }],
      }),
      mensagem('assistant-no-card-whitespace', 'assistant', ' \n '),
    ]
    expect(projetarHistoricoDoModelo(mensagens)).toEqual([
      { id: 'assistant-card-whitespace', role: 'assistant', content: ' \n ' },
    ])
  })
})
