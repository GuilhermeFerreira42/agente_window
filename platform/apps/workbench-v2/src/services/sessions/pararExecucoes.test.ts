import { describe, expect, it, vi } from 'vitest'
import type { ControleAgir } from '../../bairros/2-inteligencia/casas/agir'
import type { Session } from '../../types'
import { pararExecucoes } from './pararExecucoes'

const controle = (estado: Awaited<ReturnType<ControleAgir['abortar']>>): ControleAgir => ({ identidade: () => null, abortar: vi.fn(async () => estado) })
function montar() {
  let sessao: Session = { id: 's', title: 'Teste', workspace: 'Chat', workspacePath: null, section: 'today', status: 'working', updated: '', diffAdded: 0, diffRemoved: 0, branch: null, mainChatId: 'a', chats: [
    { id: 'a', title: 'A', status: 'working', messages: [{ id: 'ra', role: 'assistant', content: 'parcial', time: '', running: true, ferramentas: [{ id: 'f', ferramenta: 'ler', alvo: 'a', status: 'aguardando' }] }] },
    { id: 'b', title: 'B', status: 'working', messages: [{ id: 'rb', role: 'assistant', content: '', time: '', running: true }] },
  ] }
  const limpar = vi.fn(), notificar = vi.fn(), ativas = new Map<string, ControleAgir>()
  const portas = { ativas, atualizar: (_id: string, atualizar: (s: Session) => Session) => { sessao = atualizar(sessao) }, limparTemporizadores: limpar, tempo: () => 'agora', notificar }
  return { ativas, limpar, notificar, executar: () => pararExecucoes('s', portas), get sessao() { return sessao } }
}

describe('parada de execuções', () => {
  it('sem corrida ativa não altera a sessão nem os temporizadores', async () => {
    const c = montar(); await c.executar()
    expect(c.sessao.status).toBe('working'); expect(c.limpar).not.toHaveBeenCalled(); expect(c.notificar).not.toHaveBeenCalled()
  })
  it('parar no chat ativo interrompe só esse chat na sessão', async () => {
    const c = montar(), alvo = controle('cancelled'), outroChat = controle('cancelled')
    c.ativas.set('s:a', alvo); c.ativas.set('s:b', outroChat)
    await pararExecucoes('s', {
      ativas: c.ativas,
      atualizar: (_id, atualizar) => { const atual = c.sessao; Object.assign(atual, atualizar(atual)) },
      limparTemporizadores: c.limpar,
      tempo: () => 'agora',
      notificar: c.notificar,
      chatId: 'a',
    })
    expect(alvo.abortar).toHaveBeenCalledOnce()
    expect(outroChat.abortar).not.toHaveBeenCalled()
    expect(c.ativas.has('s:a')).toBe(false)
    expect(c.ativas.has('s:b')).toBe(true)
    expect(c.limpar).toHaveBeenCalledWith('s', 'a')
    expect(c.limpar).not.toHaveBeenCalledWith('s', 'b')
  })
  it('ACK limpo mantém parcial, expira cartões e não afeta outra sessão', async () => {
    const c = montar(), alvo = controle('cancelled'), outra = controle('cancelled')
    c.ativas.set('s:a', alvo); c.ativas.set('outra:a', outra); await c.executar()
    const mensagem = c.sessao.chats[0].messages[0]
    expect(mensagem).toMatchObject({ content: 'parcial', running: false, cancelled: true, time: 'agora', ferramentas: [{ status: 'expirado' }] })
    expect(c.sessao.chats[1].messages[0].running).toBe(true)
    expect(c.ativas.has('s:a')).toBe(false); expect(outra.abortar).not.toHaveBeenCalled(); expect(c.ativas.has('outra:a')).toBe(true)
    expect(c.limpar).toHaveBeenCalledWith('s', 'a'); expect(c.notificar).toHaveBeenCalledWith('Execução interrompida')
  })
  it('efeitos confirmados preservam parcial e alertam; resposta vazia ganha placeholder no ACK limpo', async () => {
    const c = montar(); c.ativas.set('s:a', controle('cancelled_with_effects')); c.ativas.set('s:b', controle('cancelled')); await c.executar()
    expect(c.sessao.chats[0].messages[0].content).toContain('parcial\n\nExecução interrompida; alterações podem ter sido concluídas')
    expect(c.sessao.chats[1].messages[0].content).toContain('Execução interrompida antes da resposta')
    expect(c.notificar).toHaveBeenCalledWith(expect.stringContaining('alterações podem ter sido concluídas'))
    expect(c.limpar).toHaveBeenCalledWith('s', 'a'); expect(c.limpar).toHaveBeenCalledWith('s', 'b')
  })
  it('ACK pendente não encerra bolha nem limpa temporizadores mesmo com outro chat confirmado', async () => {
    const c = montar(); c.ativas.set('s:a', controle('pending')); c.ativas.set('s:b', controle('cancelled')); await c.executar()
    expect(c.ativas.has('s:a')).toBe(true); expect(c.ativas.has('s:b')).toBe(false)
    expect(c.sessao.chats[0].messages[0].running).toBe(true); expect(c.sessao.chats[1].messages[0].running).toBe(false)
    expect(c.limpar).not.toHaveBeenCalled(); expect(c.notificar).toHaveBeenCalledWith(expect.stringContaining('confirmação pendente'))
  })
  it('estado já terminal não inventa cancelamento', async () => {
    const c = montar(); c.ativas.set('s:a', controle('already_terminal')); await c.executar()
    expect(c.sessao.chats[0].messages[0].running).toBe(true); expect(c.ativas.has('s:a')).toBe(true)
    expect(c.limpar).not.toHaveBeenCalled(); expect(c.notificar).not.toHaveBeenCalled()
  })
})
