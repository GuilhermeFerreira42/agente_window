import { describe, expect, it, vi } from 'vitest'
import type { ControleAgir } from '../../bairros/2-inteligencia/casas/agir'
import type { Session } from '../../types'
import { pararExecucoes, type RegistroExecucoes } from './pararExecucoes'

/** Adapta um Map ao contrato estreito do registro (o coordenador faz o mesmo via API de intenção). */
const comoRegistro = (map: Map<string, ControleAgir>): RegistroExecucoes => ({
  entradas: (prefixo) => [...map.entries()].filter(([chave]) => chave.startsWith(prefixo)),
  removerSeDono: (chave, dono) => {
    if (map.get(chave) !== dono) return false
    map.delete(chave)
    return true
  },
})

const controle = (estado: Awaited<ReturnType<ControleAgir['abortar']>>): ControleAgir => ({ identidade: () => null, abortar: vi.fn(async () => estado) })
function montar() {
  let sessao: Session = { id: 's', title: 'Teste', workspace: 'Chat', workspacePath: null, section: 'today', status: 'working', updated: '', diffAdded: 0, diffRemoved: 0, branch: null, mainChatId: 'a', chats: [
    { id: 'a', title: 'A', status: 'working', messages: [{ id: 'ra', role: 'assistant', content: 'parcial', time: '', running: true, ferramentas: [{ id: 'f', ferramenta: 'ler', alvo: 'a', status: 'aguardando' }] }] },
    { id: 'b', title: 'B', status: 'working', messages: [{ id: 'rb', role: 'assistant', content: '', time: '', running: true }] },
  ] }
  const limpar = vi.fn(), notificar = vi.fn(), ativas = new Map<string, ControleAgir>()
  const portas = { ativas: comoRegistro(ativas), atualizar: (_id: string, atualizar: (s: Session) => Session) => { sessao = atualizar(sessao) }, limparTemporizadores: limpar, tempo: () => 'agora', notificar }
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
      ativas: comoRegistro(c.ativas),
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

describe('parada com identidade (correção pós-P2)', () => {
  const bolha = (id: string, running: boolean, conteudo = 'parcial'): Session['chats'][number]['messages'][number] =>
    ({ id, role: 'assistant', content: conteudo, time: '', running })

  function mundoDois() {
    // Chat com DUAS bolhas running: B (a execução pedida para parar) e C (que nasceu depois).
    let sessao: Session = { id: 's', title: 'Teste', workspace: 'Chat', workspacePath: null, section: 'today', status: 'working', updated: '', diffAdded: 0, diffRemoved: 0, branch: null, mainChatId: 'a', chats: [
      { id: 'a', title: 'A', status: 'working', messages: [bolha('resp-B', true, 'parcial de B'), bolha('resp-C', true, 'parcial de C')] },
    ] }
    const ativas = new Map<string, ControleAgir>()
    const controleC = controle('cancelled')
    // Execução C substitui a chave DURANTE o pending de B (decidirContinuar faz map.set
    // logo após abortar B): a troca acontece enquanto o pedido de parada está no ar.
    const controleB: ControleAgir = { identidade: () => null, abortar: vi.fn(async () => { ativas.set('s:a', controleC); return 'cancelled' as const }) }
    ativas.set('s:a', controleB)
    const portas = {
      ativas: comoRegistro(ativas),
      atualizar: (_id: string, atualizar: (s: Session) => Session) => { sessao = atualizar(sessao) },
      limparTemporizadores: vi.fn(),
      tempo: () => 'agora',
      notificar: vi.fn(),
      // Snapshot do pedido: SOMENTE resp-B estava correndo quando a parada foi pedida.
      emVoo: (_id: string, _chat: string) => ['resp-B'],
    }
    return { portas, controleB, controleC, mapa: ativas, get sessao() { return sessao } }

  }

  it('ACK de B não apaga do registro o controle de C', async () => {
    const m = mundoDois()
    await pararExecucoes('s', m.portas)
    expect(m.mapa.get('s:a')).toBe(m.controleC)
  })

  it('ACK de B encerra SOMENTE a bolha de B; C segue running e o chat/sessão continuam working', async () => {
    const m = mundoDois()
    await pararExecucoes('s', m.portas)
    const chat = m.sessao.chats[0]
    expect(chat.messages.find((item) => item.id === 'resp-B')).toMatchObject({ running: false, cancelled: true })
    expect(chat.messages.find((item) => item.id === 'resp-C')).toMatchObject({ running: true, content: 'parcial de C' })
    expect(chat.status).toBe('working')
    expect(m.sessao.status).toBe('working')
    expect(m.portas.limparTemporizadores).not.toHaveBeenCalled()
  })

  it('efeitos de B não tocam a bolha de C; bolha de B recebe o carimbo', async () => {
    let sessao: Session = { id: 's', title: 'Teste', workspace: 'Chat', workspacePath: null, section: 'today', status: 'working', updated: '', diffAdded: 0, diffRemoved: 0, branch: null, mainChatId: 'a', chats: [
      { id: 'a', title: 'A', status: 'working', messages: [bolha('resp-B', true, 'parcial de B'), bolha('resp-C', true, 'parcial de C')] },
    ] }
    const ativas = new Map<string, ControleAgir>([['s:a', controle('cancelled_with_effects')]])
    const limpar = vi.fn()
    await pararExecucoes('s', {
      ativas: comoRegistro(ativas),
      atualizar: (_id, atualizar) => { sessao = atualizar(sessao) },
      limparTemporizadores: limpar,
      tempo: () => 'agora',
      notificar: vi.fn(),
      emVoo: () => ['resp-B'],
    })
    const bolhas = sessao.chats[0].messages
    expect(bolhas[0].content).toContain('Execução interrompida; alterações podem ter sido concluídas')
    expect(bolhas[1].content).toBe('parcial de C')
    expect(bolhas[1].running).toBe(true)
    expect(limpar).not.toHaveBeenCalled()
  })

  it('quando NADA sobra rodando, o chat conclui e o timer é limpo (comportamento T-flow preservado)', async () => {
    let sessao: Session = { id: 's', title: 'Teste', workspace: 'Chat', workspacePath: null, section: 'today', status: 'working', updated: '', diffAdded: 0, diffRemoved: 0, branch: null, mainChatId: 'a', chats: [
      { id: 'a', title: 'A', status: 'working', messages: [bolha('resp-B', true, 'parcial de B')] },
    ] }
    const ativas = new Map<string, ControleAgir>([['s:a', controle('cancelled')]])
    const limpar = vi.fn()
    await pararExecucoes('s', {
      ativas: comoRegistro(ativas),
      atualizar: (_id, atualizar) => { sessao = atualizar(sessao) },
      limparTemporizadores: limpar,
      tempo: () => 'agora',
      notificar: vi.fn(),
      emVoo: () => ['resp-B'],
    })
    expect(sessao.chats[0].status).toBe('completed')
    expect(sessao.status).toBe('completed')
    expect(limpar).toHaveBeenCalledWith('s', 'a')
    expect(ativas.size).toBe(0)
  })
})
