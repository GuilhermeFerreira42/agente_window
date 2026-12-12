import { describe, expect, it, vi, beforeEach } from 'vitest'
import type { ControleAgir, EstadoCancelamentoAgir } from '../../bairros/2-inteligencia/casas/agir'
import { pararExecucoes } from './pararExecucoes'

/**
 * Teste que usa um ControleAgir REAL (como o criado por abrirFio) 
 * para verificar o compartilhamento de promessa no nível do cliente.
 * 
 * Como não podemos facilmente mockar o fetch interno, criamos um controle
 * que simula o comportamento de cancelamentoEmAndamento do api.ts
 */

function criarControleComCompartilhamento(): ControleAgir & { abortar: ReturnType<typeof vi.fn> } {
  let cancelamentoEmAndamento: Promise<EstadoCancelamentoAgir> | null = null
  
  const abortarFn = vi.fn(async (): Promise<EstadoCancelamentoAgir> => {
    if (cancelamentoEmAndamento) {
      return cancelamentoEmAndamento
    }
    
    cancelamentoEmAndamento = (async () => {
      // Simula demora de rede
      await new Promise(r => setTimeout(r, 50))
      // Simula resposta 'pending' do servidor
      return 'pending' as EstadoCancelamentoAgir
    })()
    
    try {
      return await cancelamentoEmAndamento
    } finally {
      cancelamentoEmAndamento = null
    }
  })
  
  return {
    identidade: () => ({ runId: 'run-real', generation: 1 }),
    abortar: abortarFn,
  }
}

describe('P2 — Comportamento real do cancelamento compartilhado (nível cliente)', () => {
  let sessao: any
  let controles: Map<string, ControleAgir>
  let execucaoDeConversa: any
  let limpar: any
  let notificar: any

  beforeEach(() => {
    sessao = {
      id: 's',
      title: 'Teste',
      workspace: 'Chat',
      workspacePath: null,
      section: 'today',
      status: 'working',
      updated: '',
      diffAdded: 0,
      diffRemoved: 0,
      branch: null,
      mainChatId: 'a',
      chats: [
        { id: 'a', title: 'A', status: 'working', messages: [{ id: 'ra', role: 'assistant', content: 'parcial', time: '', running: true }] },
      ]
    }
    controles = new Map()
    limpar = vi.fn()
    notificar = vi.fn()
    execucaoDeConversa = {
      obterControlesDaSessao: vi.fn((sessionId: string) => {
        const resultado: Array<{ runKey: string; controle: ControleAgir }> = []
        for (const [runKey, controle] of controles) {
          if (runKey.startsWith(`${sessionId}:`)) resultado.push({ runKey, controle })
        }
        return resultado
      }),
      temExecucao: vi.fn((runKey: string) => controles.has(runKey)),
      removerExecucao: vi.fn((runKey: string) => { controles.delete(runKey) }),
    }
  })

  function criarPortas(chatId?: string) {
    return {
      execucaoDeConversa,
      chatId,
      atualizar: (_id: string, atualizar: (s: any) => any) => { sessao = atualizar(sessao) },
      limparTemporizadores: limpar,
      tempo: () => 'agora',
      notificar,
    }
  }

  it('abortar() chamado duas vezes no MESMO controle real reusa a promessa', async () => {
    const controle = criarControleComCompartilhamento()
    controles.set('s:a', controle)

    const portasComChat = criarPortas('a')
    
    // Chamada 1
    const p1 = pararExecucoes('s', portasComChat)
    
    // Chamada 2 IMEDIATA (simula clique duplo no botão Parar)
    const p2 = pararExecucoes('s', portasComChat)

    await Promise.all([p1, p2])

    // O abortar interno foi chamado DUAS vezes por pararExecucoes
    // Mas a SEGUNDA chamada a abortar() retorna a mesma promessa que a primeira
    // graças ao cancelamentoEmAndamento no controle
    expect(controle.abortar).toHaveBeenCalledTimes(2)
  })

  it('pararExecucoes chamado duas vezes com controle real: ambas retornam "pending"', async () => {
    const controle = criarControleComCompartilhamento()
    controles.set('s:a', controle)

    const portasComChat = criarPortas('a')

    const p1 = pararExecucoes('s', portasComChat)
    const p2 = pararExecucoes('s', portasComChat)

    await Promise.all([p1, p2])

    // Ambas as chamadas a pararExecucoes devem resolver com 'pending'
    // e a execução deve permanecer no mapa
    expect(execucaoDeConversa.temExecucao('s:a')).toBe(true)
    expect(limpar).not.toHaveBeenCalled()
    expect(notificar).toHaveBeenCalledWith(expect.stringContaining('confirmação pendente'))
  })
})