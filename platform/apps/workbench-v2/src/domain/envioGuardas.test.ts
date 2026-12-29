// T10 — guardas puras de envio e contexto.
import { describe, expect, it } from 'vitest'
import { podeEnviar, contextoAntesPublicarBate, contextoOriginaisBate, type EntradaContextoDeEnvio, type EntradaContextoOriginais } from './envioGuardas'
import type { Session } from '../types'

const base: EntradaContextoDeEnvio = {
  landing: false, epocaEnvio: 7, epocaAtual: 7, sessaoAtivaHidratacao: 's', sessaoAlvo: 's',
  chatAtivoAtual: 'c', chatAlvo: 'c', modeloEscolhido: 'Auto', modeloEsperado: 'Auto',
  modoEscolhido: 'agent', modoEsperado: 'agent', temExecucaoEmVoo: false,
}

describe('podeEnviar (T10)', () => {
  it('libera quando não há exclusão nem pendência', () => expect(podeEnviar({ excluindo: false, temPendencia: false })).toEqual({ ok: true }))
  it('barra excluído com aviso honesto', () => expect(podeEnviar({ excluindo: true, temPendencia: false })).toMatchObject({ ok: false, motivo: 'excluindo' }))
  it('barra pendência com aviso honesto', () => expect(podeEnviar({ excluindo: false, temPendencia: true })).toMatchObject({ ok: false, motivo: 'pendencia' }))
})
describe('contextoAntesPublicarBate (T10)', () => {
  it('bate no cenário feliz', () => expect(contextoAntesPublicarBate(base)).toBe(true))
  it.each([
    ['landing visível', { landing: true }],
    ['época mudou', { epocaAtual: 8 }],
    ['sessão ativa outra', { sessaoAtivaHidratacao: 'outra' }],
    ['chat ativo outro', { chatAtivoAtual: 'outro' }],
    ['modelo mudou', { modeloEscolhido: 'Outro' }],
    ['modo mudou', { modoEscolhido: 'edit' }],
    ['execução em voo', { temExecucaoEmVoo: true }],
  ])('não bate: %s', (_nome, mut) => expect(contextoAntesPublicarBate({ ...base, ...mut })).toBe(false))
})
describe('contextoOriginaisBate (T10)', () => {
  const publicada: Session = {
    id: 's', title: 't', workspace: 'w', workspacePath: '/p', worktreePath: '/w', section: 'today', status: 'completed',
    updated: 'agora', diffAdded: 0, diffRemoved: 0, branch: 'main',
    chats: [{ id: 'c', title: 'c', status: 'completed', messages: [{ id: 'm', role: 'user', content: 'x', time: 't' }] }],
    mainChatId: 'c',
  }
  const baseOriginais: EntradaContextoOriginais = { ...base, sessaoAtual: { ...publicada, chats: publicada.chats.map((chat) => ({ ...chat, messages: chat.messages.map((m) => ({ ...m })) })) }, sessaoPublicada: publicada }
  it('bate quando o histórico/workspace/contexto coincidem', () => expect(contextoOriginaisBate(baseOriginais)).toBe(true))
  it('não bate se a mensagem foi alterada antes da publicação', () => {
    const atual = { ...publicada, chats: [{ ...publicada.chats[0]!, messages: [{ ...publicada.chats[0]!.messages[0]!, content: 'outra' }] }] }
    expect(contextoOriginaisBate({ ...baseOriginais, sessaoAtual: atual })).toBe(false)
  })
  it('não bate se o workspace mudou', () => {
    const atual = { ...publicada, workspacePath: '/outro' }
    expect(contextoOriginaisBate({ ...baseOriginais, sessaoAtual: atual })).toBe(false)
  })
})
