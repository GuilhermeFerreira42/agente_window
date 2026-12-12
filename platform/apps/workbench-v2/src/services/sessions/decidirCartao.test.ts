// ============================================================================
// T11 — as decisões de cartão no coordenador (prova adicional da SPEC):
//   · aprovação/recusa com a identidade correta do registro de T7/T8;
//   · retorno `false` do cliente expira o cartão (ferramenta ou espera);
//   · código `fluxo` vindo do ouvinte da retomada expira o cartão de
//     continuação — distinto do retorno booleano dos transportes;
//   · continuar reabre o MESMO fluxo e registra o novo controle na MESMA
//     runKey; parar não toca em transporte.
// O botão de decisão local de T9 (azul "Ação aprovada") NÃO participa aqui.
// ============================================================================
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { criarExecucaoDeConversa } from './execucaoDeConversa'
import type { Session } from '../../types'
import type { IdentidadeExecucaoAgir, OuvintesAgir } from '../../bairros/2-inteligencia/casas/agir'

const { responderAprovacao, responderAguardarComando, continuarAgir } = vi.hoisted(() => ({
  responderAprovacao: vi.fn(),
  responderAguardarComando: vi.fn(),
  continuarAgir: vi.fn(),
}))
vi.mock('../../bairros/2-inteligencia/casas/agir', async (importOriginal) => {
  const original = await importOriginal<Record<string, unknown>>()
  return {
    ...original,
    responderAprovacao,
    responderAguardarComando,
    continuarAgir,
    // Transporte nunca é exercido por estes testes.
    enviarAgir: vi.fn(() => { throw new Error('enviarAgir não deve ser chamado aqui') }),
    prepararExecucaoAgir: vi.fn(() => { throw new Error('prepararExecucaoAgir não deve ser chamado aqui') }),
  }
})

const identidade: IdentidadeExecucaoAgir = { runId: 'run-1', generation: 3 }

function sessaoComCartao(): Session {
  return {
    id: 's', title: 'Sessão', workspace: 'w', workspacePath: '~/dev/w',
    section: 'today', createdSeq: 10, updatedSeq: 10, provider: 'copilot',
    status: 'completed', updated: 'agora', diffAdded: 0, diffRemoved: 0, branch: 'b',
    chats: [{
      id: 'c', title: 'Chat', status: 'needs-input',
      messages: [{
        id: 'm1', role: 'assistant', content: 'resposta com cartões', time: '10:00', running: false,
        ferramentas: [
          { id: 't-pendente', ferramenta: 'criar', alvo: 'nota.md', status: 'aguardando', ordem: 1 },
          { id: 't-espera', ferramenta: 'executar', alvo: 'npm test', status: 'aguardando_continuacao', ordem: 2 },
        ],
        continuar: [
          { id: 'cont-1', status: 'aguardando', iteracoes: 25, teto: 25, ordem: 3 },
        ],
      }],
    }],
    mainChatId: 'c',
  }
}

function mundo() {
  const sessoes = new Map<string, Session>([['s', structuredClone(sessaoComCartao())]])
  const mensagens: string[] = []
  const portas = {
    resolverModo: () => 'agent' as const,
    resolverPermissao: () => 'manual' as const,
    obterSessao: (sessionId: string) => sessoes.get(sessionId),
    notificar: (mensagem: string) => { mensagens.push(mensagem) },
    atualizarSessao: (sessionId: string, atualizar: (sessao: Session) => Session) => {
      const alvo = sessoes.get(sessionId)
      if (alvo) sessoes.set(sessionId, atualizar(structuredClone(alvo)))
    },
    definirUso: () => undefined,
    avisar: () => undefined,
    completarRun: (sessao: Session) => sessao,
    recarregarExplorador: () => undefined,
    timers: new Map<string, number>(),
    limparTimer: () => undefined,
  }
  const registro = criarExecucaoDeConversa(portas)
  return { registro, sessoes, mensagens }
}

function cartao(sessao: Session, id: string) {
  return sessao.chats[0]!.messages[0]!.ferramentas!.find((item) => item.id === id)!
}
function pausa(sessao: Session, id: string) {
  return sessao.chats[0]!.messages[0]!.continuar!.find((item) => item.id === id)!
}
function registrarControle(registro: ReturnType<typeof criarExecucaoDeConversa>, abortar = vi.fn(async () => 'cancelled' as const)) {
  const controle = { identidade: () => identidade as IdentidadeExecucaoAgir | null, abortar }
  registro.registrarControleParaTeste('s:c', controle)
  return { controle, abortar }
}

beforeEach(() => {
  responderAprovacao.mockReset()
  responderAguardarComando.mockReset()
  continuarAgir.mockReset()
})

describe('decider cartão de ferramenta (T11)', () => {
  it('aprovar: marca executando e chama o cliente com a identidade do registro', async () => {
    responderAprovacao.mockResolvedValue(true)
    const { registro, sessoes } = mundo()
    registrarControle(registro)
    registro.decidirFerramenta('s', 'c', 'm1', 't-pendente', 'permitir')
    expect(responderAprovacao).toHaveBeenCalledWith('s', 's:c:m1', 't-pendente', 'permitir', identidade)
    expect(cartao(sessoes.get('s')!, 't-pendente').status).toBe('executando')
  })

  it('recusa: nega e chama o cliente com a identidade do registro', async () => {
    responderAprovacao.mockResolvedValue(true)
    const { registro } = mundo()
    registrarControle(registro)
    registro.decidirFerramenta('s', 'c', 'm1', 't-pendente', 'negar')
    expect(responderAprovacao).toHaveBeenCalledWith('s', 's:c:m1', 't-pendente', 'negar', identidade)
  })

  it('retorno false do cliente expira o cartão depois de marcado executando', async () => {
    responderAprovacao.mockResolvedValue(false)
    const { registro, sessoes } = mundo()
    registrarControle(registro)
    registro.decidirFerramenta('s', 'c', 'm1', 't-pendente', 'sessao')
    expect(cartao(sessoes.get('s')!, 't-pendente').status).toBe('executando')
    await vi.waitFor(() => expect(cartao(sessoes.get('s')!, 't-pendente').status).toBe('expirado'))
  })

  it('cartão que não está aguardando não reage (não chama o cliente)', () => {
    const { registro, sessoes } = mundo()
    sessoes.get('s')!.chats[0]!.messages[0]!.ferramentas![0]!.status = 'ok'
    registro.decidirFerramenta('s', 'c', 'm1', 't-pendente', 'permitir')
    expect(responderAprovacao).not.toHaveBeenCalled()
  })
})

describe('decider aguardar comando (T11)', () => {
  it('continuar: marca executando e chama o cliente com fluxo/identidade corretos', async () => {
    responderAguardarComando.mockResolvedValue(true)
    const { registro, sessoes } = mundo()
    registrarControle(registro)
    registro.decidirAguardarComando('s', 'c', 'm1', 't-espera', 'continuar')
    expect(responderAguardarComando).toHaveBeenCalledWith('s', 'c', 's:c:m1', 't-espera', 'continuar', identidade)
    await vi.waitFor(() => expect(cartao(sessoes.get('s')!, 't-espera').status).toBe('executando'))
  })

  it('retorno false do cliente expira o cartão com a resumo da expiração', async () => {
    responderAguardarComando.mockResolvedValue(false)
    const { registro, sessoes } = mundo()
    registrarControle(registro)
    registro.decidirAguardarComando('s', 'c', 'm1', 't-espera', 'parar')
    await vi.waitFor(() => expect(cartao(sessoes.get('s')!, 't-espera').status).toBe('expirado'))
    expect(cartao(sessoes.get('s')!, 't-espera').resumo).toBe('A espera do comando expirou; ele não foi retomado.')
  })
})

describe('decider continuar (T11)', () => {
  it('parar: marca parado e NÃO reabre transporte', () => {
    const { registro, sessoes } = mundo()
    registro.decidirContinuar('s', 'c', 'm1', 'cont-1', 'parar')
    expect(pausa(sessoes.get('s')!, 'cont-1').status).toBe('parado')
    expect(continuarAgir).not.toHaveBeenCalled()
  })

  it('continuar: marca continuado, aborta o controle atual, reabre o MESMO fluxo e registra o novo', () => {
    const controleB = { identidade: () => ({ runId: 'run-2', generation: 1 }), abortar: vi.fn(async () => 'cancelled' as const) }
    continuarAgir.mockReturnValue(controleB)
    const { registro, sessoes } = mundo()
    const { abortar } = registrarControle(registro)
    registro.decidirContinuar('s', 'c', 'm1', 'cont-1', 'continuar')
    expect(pausa(sessoes.get('s')!, 'cont-1').status).toBe('continuado')
    expect(abortar).toHaveBeenCalledTimes(1)
    expect(continuarAgir).toHaveBeenCalledTimes(1)
    const [chamadaSessionId, chamadaChatId, fluxo, ouvintes] = continuarAgir.mock.calls[0] as [string, string, string, OuvintesAgir]
    expect(chamadaSessionId).toBe('s')
    expect(chamadaChatId).toBe('c')
    expect(fluxo).toBe('s:c:m1')
    // O novo controle ocupa o mesmo registro (runKey) da bolha.
    // Usa a API pública para verificar
    expect(registro.obterControlesDaSessao('s').find(c => c.runKey === 's:c')?.controle).toBe(controleB)
    // A bolha volta a "working" e segue running.
    const chat = sessoes.get('s')!.chats[0]!
    expect(chat.status).toBe('working')
    expect(chat.messages[0]!.running).toBe(true)
    // Ouvintes de retomada: código `fluxo` (409) expira o cartão de continuação.
    ouvintes.onError('fluxo', 'A pausa expirou no servidor.')
    expect(pausa(sessoes.get('s')!, 'cont-1').status).toBe('expirado')
  })
})
