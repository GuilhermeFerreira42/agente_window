import { beforeEach, describe, expect, it } from 'vitest'
import { projetarHistoricoDoModelo } from './historicoDoModelo'
import type { ChatMessage } from '../types'

function msg(partial: Partial<ChatMessage>): ChatMessage {
  return {
    id: partial.id ?? `msg-${Math.random()}`,
    role: partial.role ?? 'user',
    content: partial.content ?? '',
    time: partial.time ?? '',
    running: partial.running ?? false,
    cancelled: partial.cancelled ?? false,
    erro: partial.erro ?? false,
    ferramentas: partial.ferramentas,
    model: partial.model,
    mode: partial.mode,
    vote: partial.vote,
    reported: partial.reported,
    iteracaoAtual: partial.iteracaoAtual,
    tetoAtual: partial.tetoAtual,
    inicioEm: partial.inicioEm,
    attachments: partial.attachments,
    multimodal: partial.multimodal,
    continuar: partial.continuar,
  }
}

describe('projetarHistoricoDoModelo — projeção pura do histórico para o transporte', () => {
  it('mantém ordem de entrada e preserva id, role, content', () => {
    const entrada = [
      msg({ id: '1', role: 'user', content: 'Olá' }),
      msg({ id: '2', role: 'assistant', content: 'Oi!' }),
      msg({ id: '3', role: 'user', content: 'Tudo bem?' }),
    ]
    const resultado = projetarHistoricoDoModelo(entrada)
    expect(resultado).toEqual([
      { id: '1', role: 'user', content: 'Olá' },
      { id: '2', role: 'assistant', content: 'Oi!' },
      { id: '3', role: 'user', content: 'Tudo bem?' },
    ])
  })

  it('preserva espaços no content', () => {
    const entrada = [msg({ id: '1', role: 'user', content: '  texto com espaços  ' })]
    const resultado = projetarHistoricoDoModelo(entrada)
    expect(resultado[0].content).toBe('  texto com espaços  ')
  })

  it('exclui mensagens running', () => {
    const entrada = [
      msg({ id: '1', role: 'user', content: 'Olá' }),
      msg({ id: '2', role: 'assistant', content: '', running: true }),
      msg({ id: '3', role: 'user', content: 'Tchau' }),
    ]
    const resultado = projetarHistoricoDoModelo(entrada)
    expect(resultado).toHaveLength(2)
    expect(resultado.map(r => r.id)).toEqual(['1', '3'])
  })

  it('exclui mensagens cancelled', () => {
    const entrada = [
      msg({ id: '1', role: 'user', content: 'Olá' }),
      msg({ id: '2', role: 'assistant', content: 'Parcial', cancelled: true }),
      msg({ id: '3', role: 'user', content: 'Tchau' }),
    ]
    const resultado = projetarHistoricoDoModelo(entrada)
    expect(resultado).toHaveLength(2)
    expect(resultado.map(r => r.id)).toEqual(['1', '3'])
  })

  it('exclui mensagens com erro', () => {
    const entrada = [
      msg({ id: '1', role: 'user', content: 'Olá' }),
      msg({ id: '2', role: 'assistant', content: 'Erro', erro: true }),
      msg({ id: '3', role: 'user', content: 'Tchau' }),
    ]
    const resultado = projetarHistoricoDoModelo(entrada)
    expect(resultado).toHaveLength(2)
    expect(resultado.map(r => r.id)).toEqual(['1', '3'])
  })

  it('exclui mensagem de usuário vazia (apenas whitespace)', () => {
    const entrada = [
      msg({ id: '1', role: 'user', content: 'Olá' }),
      msg({ id: '2', role: 'user', content: '   ' }),
      msg({ id: '3', role: 'user', content: 'Tchau' }),
    ]
    const resultado = projetarHistoricoDoModelo(entrada)
    expect(resultado).toHaveLength(2)
    expect(resultado.map(r => r.id)).toEqual(['1', '3'])
  })

  it('exclui mensagem de assistente vazia SEM ferramentas', () => {
    const entrada = [
      msg({ id: '1', role: 'user', content: 'Olá' }),
      msg({ id: '2', role: 'assistant', content: '' }),
      msg({ id: '3', role: 'user', content: 'Tchau' }),
    ]
    const resultado = projetarHistoricoDoModelo(entrada)
    expect(resultado).toHaveLength(2)
    expect(resultado.map(r => r.id)).toEqual(['1', '3'])
  })

  it('MANTÉM mensagem de assistente vazia COM ferramentas (exceção do cartão)', () => {
    const entrada = [
      msg({ id: '1', role: 'user', content: 'Olá' }),
      msg({ id: '2', role: 'assistant', content: '', ferramentas: [{ id: 'f1', ferramenta: 'ler', alvo: 'teste', status: 'ok', ordem: 0, allowSession: false }] }),
      msg({ id: '3', role: 'user', content: 'Tchau' }),
    ]
    const resultado = projetarHistoricoDoModelo(entrada)
    expect(resultado).toHaveLength(3)
    expect(resultado.map(r => r.id)).toEqual(['1', '2', '3'])
    expect(resultado[1].content).toBe('')
  })

  it('retorna array vazio para entrada vazia', () => {
    expect(projetarHistoricoDoModelo([])).toEqual([])
  })

  it('retorna array vazio quando todas as mensagens são excluídas', () => {
    const entrada = [
      msg({ id: '1', role: 'user', content: '   ' }),
      msg({ id: '2', role: 'assistant', content: '', running: true }),
      msg({ id: '3', role: 'assistant', content: 'Erro', erro: true }),
    ]
    expect(projetarHistoricoDoModelo(entrada)).toEqual([])
  })

  it('combina múltiplos cenários: running, cancelled, erro, whitespace, assistente com/sem ferramentas', () => {
    const entrada = [
      msg({ id: '1', role: 'user', content: 'Primeira' }),
      msg({ id: '2', role: 'assistant', content: '', running: true }),           // exclui
      msg({ id: '3', role: 'user', content: '   ' }),                           // exclui (whitespace)
      msg({ id: '4', role: 'assistant', content: 'Cancelada', cancelled: true }), // exclui
      msg({ id: '5', role: 'assistant', content: 'Erro', erro: true }),           // exclui
      msg({ id: '6', role: 'assistant', content: '', ferramentas: [{ id: 'f1', ferramenta: 'ler', alvo: 'teste', status: 'ok' }] }), // MANTÉM (cartão)
      msg({ id: '7', role: 'user', content: 'Última' }),
    ]
    const resultado = projetarHistoricoDoModelo(entrada)
    expect(resultado).toHaveLength(3)
    expect(resultado.map(r => r.id)).toEqual(['1', '6', '7'])
    expect(resultado[1].content).toBe('')
  })
})