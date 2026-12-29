// ============================================================================
// P2 (Entrega 2, item 4) — prova ISOLADA do coordenador sobre o registro.
// A jornada de UI está em src/__tests__/pararContinuarInvestigacao.test.tsx;
// aqui delimitamos a proteção interna: A é substituída por B na MESMA runKey
// (iniciar aborta A antes de registrar B) e, ainda assim, os ouvintes de A —
// ao serem invocados diretamente — apagam o controle de B do registro e
// aplicam os efeitos de conclusão sobre o estado do chat.
//
// IMPORTANTE: estas asserções DOCUMENTAM o comportamento atual (evidência).
// Elas não emitem juízo sobre o que o produto deveria fazer; a decisão e a
// correção ficam em ficha própria, com as provas da base preservadas.
// ============================================================================
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { criarExecucaoDeConversa } from './execucaoDeConversa'
import type { Session } from '../../types'
import { updateSessionAndChatStatus } from '../../domain/sessionState'
import type { IdentidadeExecucaoAgir, OuvintesAgir, ControleAgir } from '../../bairros/2-inteligencia/casas/agir'

const { prepararExecucaoAgir, enviarAgir } = vi.hoisted(() => ({
  prepararExecucaoAgir: vi.fn(),
  enviarAgir: vi.fn(),
}))
vi.mock('../../bairros/2-inteligencia/casas/agir', async (importOriginal) => {
  const original = await importOriginal<Record<string, unknown>>()
  return { ...original, prepararExecucaoAgir, enviarAgir }
})

const flush = async (): Promise<void> => { for (let i = 0; i < 8; i += 1) await Promise.resolve() }

function sessaoBase(): Session {
  return {
    id: 's', title: 'Sessão', workspace: 'w', workspacePath: '~/dev/w',
    section: 'today', createdSeq: 10, updatedSeq: 10, provider: 'local',
    status: 'working', updated: 'agora', diffAdded: 0, diffRemoved: 0, branch: 'b',
    chats: [{
      id: 'c', title: 'Chat', status: 'working',
      messages: [
        { id: 'resp-A', role: 'assistant', content: 'parcial de A', time: '10:00', running: true, inicioEm: 1 },
        { id: 'resp-B', role: 'assistant', content: '', time: '10:01', running: true, inicioEm: 2 },
      ],
    }],
    mainChatId: 'c',
  }
}

interface Mundo {
  registro: ReturnType<typeof criarExecucaoDeConversa>
  sessoes: Map<string, Session>
  ouvintesDe: (nome: 'A' | 'B') => OuvintesAgir
  timers: Map<string, number>
  limparTimer: ReturnType<typeof vi.fn>
}

function mundo(): Mundo {
  const sessoes = new Map<string, Session>([['s', structuredClone(sessaoBase())]])
  const porExecucao: Record<string, { ouvintes: OuvintesAgir; controle: ControleAgir }> = {}
  let ordem = 0
  prepararExecucaoAgir.mockReset()
  enviarAgir.mockReset()
  prepararExecucaoAgir.mockImplementation(async () => ({ instructionToken: 'tok', modoEfetivo: 'agent' }))
  enviarAgir.mockImplementation((_entrada: unknown, ouvintes: OuvintesAgir) => {
    ordem += 1
    const nome = ordem === 1 ? 'A' : 'B'
    const identidade: IdentidadeExecucaoAgir = { runId: `run-${nome}-fixture`, generation: nome === 'A' ? 1 : 2 }
    const controle: ControleAgir = { identidade: () => identidade, abortar: vi.fn(async () => 'cancelled' as const) }
    porExecucao[nome] = { ouvintes, controle }
    return controle
  })
  const timers = new Map<string, number>([['s:c', 99]])
  const limparTimer = vi.fn<(timer: number) => void>(() => undefined)
  const portas = {
    resolverModo: () => 'agent' as const,
    resolverPermissao: () => 'manual' as const,
    obterSessao: (sessionId: string) => sessoes.get(sessionId),
    notificar: () => undefined,
    atualizarSessao: (sessionId: string, atualizar: (sessao: Session) => Session) => {
      const alvo = sessoes.get(sessionId)
      if (alvo) sessoes.set(sessionId, atualizar(structuredClone(alvo)))
    },
    definirUso: () => undefined,
    avisar: () => undefined,
    completarRun: (sessao: Session, chatId: string) => {
      const next = updateSessionAndChatStatus(sessao, chatId, 'completed')
      return next.chats.some((chat) => chat.status === 'working') ? { ...next, status: 'working' as const } : next
    },
    recarregarExplorador: () => undefined,
    timers,
    limparTimer,
  }
  const registro = criarExecucaoDeConversa(portas)
  return {
    registro,
    sessoes,
    ouvintesDe: (nome) => porExecucao[nome].ouvintes,
    timers,
    limparTimer,
  }
}

async function registrarAeB(m: Mundo): Promise<void> {
  m.registro.iniciar({ sessionId: 's', chatId: 'c', responseId: 'resp-A', historico: [] })
  await flush()
  m.registro.iniciar({ sessionId: 's', chatId: 'c', responseId: 'resp-B', historico: [] })
  await flush()
  // iniciar registra um ENVOLTÓRIO (identidade delegada ao controle real de B).
  expect(m.registro.introspeccaoMapa().get('s:c')?.identidade()).toEqual({ runId: 'run-B-fixture', generation: 2 })
}

describe('P2 — item 4 (prova interna): ouvintes de A invocados depois de B registrada', () => {
  beforeEach(() => vi.clearAllMocks())

  it('onDone tardio de A: remove B do registro e conclui o chat/bolha de A sem tocar na bolha de B', async () => {
    const m = mundo()
    await registrarAeB(m)
    // A emitiu conteúdo enquanto B já estava registrada (prova isolada do ouvinte).
    m.ouvintesDe('A').onChunk('pedaço-exclusivo-A')
    expect(m.sessoes.get('s')!.chats[0].messages.find((item) => item.id === 'resp-A')!.content).toBe('pedaço-exclusivo-A')
    m.ouvintesDe('A').onDone('stub-A')

    // EVIDÊNCIA: o delete incondicional removeu o controle de B (C/B perdem o Parar).
    expect(m.registro.introspeccaoMapa().get('s:c')).toBeUndefined()
    const sessao = m.sessoes.get('s')!
    const chat = sessao.chats[0]
    const bolhaA = chat.messages.find((item) => item.id === 'resp-A')!
    const bolhaB = chat.messages.find((item) => item.id === 'resp-B')!
    expect(bolhaA).toMatchObject({ running: false, content: 'pedaço-exclusivo-A', model: 'stub-A' })
    // Efeitos de conclusão de A vazaram para o chat: status geral cai para completed…
    expect(chat.status).toBe('completed')
    expect(sessao.status).toBe('completed')
    // …mas a bolha de B não foi reescrita pelo listener de A.
    expect(bolhaB).toMatchObject({ running: true, content: '' })
    expect(m.limparTimer).not.toHaveBeenCalled()
    expect([...m.timers.keys()]).toEqual(['s:c'])
  })

  it('onError tardio de A: remove B do registro e carimba erro/efeitos na bolha de A', async () => {
    const m = mundo()
    await registrarAeB(m)
    m.ouvintesDe('A').onError('resposta', 'falha tardia simulada de A')

    expect(m.registro.introspeccaoMapa().get('s:c')).toBeUndefined()
    const chat = m.sessoes.get('s')!.chats[0]
    const bolhaA = chat.messages.find((item) => item.id === 'resp-A')!
    const bolhaB = chat.messages.find((item) => item.id === 'resp-B')!
    expect(bolhaA).toMatchObject({ running: false, erro: true, content: 'falha tardia simulada de A' })
    expect(chat.status).toBe('error')
    expect(bolhaB).toMatchObject({ running: true, content: '' })
  })

  it('onTeto tardio de A: remove B do registro e acrescenta cartão de continuação apenas à bolha de A', async () => {
    const m = mundo()
    await registrarAeB(m)
    m.ouvintesDe('A').onTeto(2, 2)

    expect(m.registro.introspeccaoMapa().get('s:c')).toBeUndefined()
    const chat = m.sessoes.get('s')!.chats[0]
    const bolhaA = chat.messages.find((item) => item.id === 'resp-A')!
    const bolhaB = chat.messages.find((item) => item.id === 'resp-B')!
    expect(bolhaA.continuar?.length).toBe(1)
    expect(bolhaA.continuar?.[0]).toMatchObject({ status: 'aguardando', iteracoes: 2, teto: 2 })
    expect(bolhaA.running).toBe(false)
    expect(bolhaB.continuar).toBeUndefined()
    expect(bolhaB.running).toBe(true)
  })

  it('voluntariado: os timers pendentes não são tocados pelos ouvintes — limparTimersDoChat é o único caminho', async () => {
    const m = mundo()
    await registrarAeB(m)
    m.ouvintesDe('A').onDone('stub-A')
    expect(m.timers.get('s:c')).toBe(99)
    // A limpeza do timer de RESPOSTA PENDENTE pertence a outro caminho (T12),
    // nunca ao ouvinte do fio.
    m.registro.limparTimersDoChat('s', 'c')
    expect(m.timers.has('s:c')).toBe(false)
    expect(m.limparTimer).toHaveBeenCalledWith(99)
  })
})
