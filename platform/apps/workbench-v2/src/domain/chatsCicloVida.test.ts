import { describe, expect, it } from 'vitest'
import type { NestedChat, Session } from '../types'
import {
  capacidadesDoChat,
  chatsFechados,
  chatsVisiveis,
  chatEstaFechado,
  fecharChat,
  fechadosDaSessao,
  proximoChatVisivel,
  reabrirChat,
  removerChatLocal,
  resolveChatAtivoVisivel,
  todosOsChatsFechados,
} from './chatsCicloVida'

const chat = (id: string): NestedChat => ({ id, title: `Chat ${id}`, status: 'completed', messages: [] })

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
  chats: chatIds.map(chat),
  mainChatId,
  ...(closedChatIds ? { closedChatIds } : {}),
})

describe('chatsCicloVida', () => {
  it('legado sem closedChatIds: todos os chats abertos e seleção pelo pedido (senão principal)', () => {
    const s = makeSession(['a', 'b'])
    expect(chatsVisiveis(s).map(c => c.id)).toEqual(['a', 'b'])
    expect(todosOsChatsFechados(s)).toBe(false)
    expect(resolveChatAtivoVisivel(s, { 'sess-1': 'b' })).toBe('b')
    expect(resolveChatAtivoVisivel(s, {})).toBe('a')
    expect(resolveChatAtivoVisivel(s, { 'sess-1': 'chat-excluido' })).toBe('a')
  })

  it('fechar é idempotente e preserva dados/execução/rascunho do chat fechado', () => {
    const s = makeSession(['a', 'b', 'c'])
    const fechada = fecharChat(s, 'b')
    expect(fechada.closedChatIds).toEqual(['b'])
    expect(chatEstaFechado(fechada, 'b')).toBe(true)
    expect(chatsVisiveis(fechada).map(c => c.id)).toEqual(['a', 'c'])
    // dados intactos: o chat continua na lista, com mensagens/status originais
    expect(fechada.chats.find(c => c.id === 'b')).toEqual(s.chats[1])
    // idempotente
    expect(fecharChat(fechada, 'b')).toBe(fechada)
  })

  it('reabrir restaura a MESMA identidade e nada é recriado', () => {
    const s = fecharChat(makeSession(['a', 'b']), 'b')
    const reaberta = reabrirChat(s, 'b')
    expect(reaberta.chats).toEqual(s.chats)
    expect(chatsVisiveis(reaberta).map(c => c.id)).toEqual(['a', 'b'])
    expect(reabrirChat(reaberta, 'b')).toBe(reaberta)
  })

  it('proximoChatVisivel prefere o seguinte aberto; senão o anterior; senão o primeiro aberto; senão undefined', () => {
    const comB = fecharChat(makeSession(['a', 'b', 'c']), 'a')
    expect(proximoChatVisivel(comB, 'a')).toBe('b')
    expect(proximoChatVisivel(comB, 'c')).toBe('b')
    const fechadosAB = fecharChat(fecharChat(makeSession(['a', 'b']), 'a'), 'b')
    expect(proximoChatVisivel(fechadosAB, 'a')).toBeUndefined()
    // fechado não é candidato: fechar 'b' some da seleção de 'a' mesmo aberto? — não: 'b' fechado é inelegível
    const s = fecharChat(makeSession(['a', 'b', 'c']), 'c')
    expect(proximoChatVisivel(s, 'b')).toBe('a')
  })

  it('capacidades: principal nunca excluível individualmente; fechado não fecha de novo; motivo honesto', () => {
    const s = makeSession(['a', 'b'], 'a')
    expect(capacidadesDoChat(s, 'a').podeExcluir).toBe(false)
    expect(capacidadesDoChat(s, 'a').motivoExclusao).toContain('principal')
    expect(capacidadesDoChat(s, 'b').podeExcluir).toBe(true)
    expect(capacidadesDoChat(s, 'b').motivoExclusao).toBe('')
    const fechada = fecharChat(s, 'b')
    expect(capacidadesDoChat(fechada, 'b').podeFechar).toBe(false)
  })

  it('resolverChatAtivoVisivel ignora pedido fechado/excluído e cai no primeiro aberto; vazio ⇒ undefined', () => {
    const s = fecharChat(makeSession(['a', 'b']), 'a')
    expect(resolveChatAtivoVisivel(s, { 'sess-1': 'a' })).toBe('b')
    const vazia = fecharChat(fecharChat(makeSession(['a', 'b']), 'a'), 'b')
    expect(todosOsChatsFechados(vazia)).toBe(true)
    expect(resolveChatAtivoVisivel(vazia, {})).toBeUndefined()
  })

  it('removerChatLocal tira da lista e das marcas de fechado, sem tocar nos vizinhos', () => {
    const s = fecharChat(makeSession(['a', 'b', 'c']), 'b')
    const removida = removerChatLocal(s, 'b')
    expect(removida.chats.map(c => c.id)).toEqual(['a', 'c'])
    expect(fechadosDaSessao(removida)).toEqual([])
    expect(removida.closedChatIds).toBeUndefined()
    // removendo um fechado, as outras marcas permanecem
    const s2 = fecharChat(fecharChat(makeSession(['a', 'b', 'c']), 'b'), 'c')
    const r2 = removerChatLocal(s2, 'b')
    expect(r2.closedChatIds).toEqual(['c'])
  })

  it('chatsFechados devolve os fechados na ordem da sessão', () => {
    const s = fecharChat(fecharChat(makeSession(['a', 'b', 'c']), 'c'), 'a')
    expect(chatsFechados(s).map(c => c.id)).toEqual(['a', 'c'])
  })

  it('fechadosDaSessao filtra identidades órfãs (chat já removido da lista)', () => {
    const s = makeSession(['a', 'b'], 'a', ['b', 'fantasma'])
    expect(fechadosDaSessao(s)).toEqual(['b'])
  })
})
