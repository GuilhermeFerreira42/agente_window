// ============================================================================
// T12 — limpeza dos timers de resposta pendentes (recorte do coordenador T7).
// A regra "qual chave pertence à sessão" é a de domain/limpezaDeSessao;
// aqui só a limpeza do mapa injetado (o App injeta window.clearTimeout).
// ============================================================================

import { describe, expect, it, vi } from 'vitest'
import { criarExecucaoDeConversa } from './execucaoDeConversa'
import type { Session } from '../../types'

function mundo(timersIniciais: Record<string, number>) {
  const timers = new Map<string, number>(Object.entries(timersIniciais))
  const limparTimer = vi.fn<(timer: number) => void>(() => undefined)
  const portas = {
    resolverModo: () => 'agent' as const,
    resolverPermissao: () => 'manual' as const,
    obterSessao: (): Session | undefined => undefined,
    notificar: () => undefined,
    atualizarSessao: () => undefined,
    definirUso: () => undefined,
    avisar: () => undefined,
    completarRun: (sessao: Session) => sessao,
    recarregarExplorador: () => undefined,
    timers,
    limparTimer,
  }
  const registro = criarExecucaoDeConversa(portas)
  return { registro, timers, limparTimer }
}

describe('T12 — limparTimersDaSessao / limparTimersDoChat', () => {
  it('limpa todas as chaves da sessão (incluindo a chave nua) e preserva as de outras sessões', () => {
    const { registro, timers, limparTimer } = mundo({
      's:c1': 11,
      's:c2': 12,
      s: 14,
      'outra:c': 13,
      's2:c': 15,
    })
    const limpos = registro.limparTimersDaSessao('s')
    expect(limpos).toBe(3)
    expect(limparTimer.mock.calls.map(([t]) => t).sort()).toEqual([11, 12, 14])
    expect([...timers.keys()].sort()).toEqual(['outra:c', 's2:c'])
  })

  it('limparTimersDoChat limpa só a chave `sessao:chat`', () => {
    const { registro, timers, limparTimer } = mundo({ 's:c1': 21, 's:c2': 22 })
    registro.limparTimersDoChat('s', 'c1')
    expect(limparTimer).toHaveBeenCalledTimes(1)
    expect(limparTimer).toHaveBeenCalledWith(21)
    expect([...timers.keys()]).toEqual(['s:c2'])
  })

  it('sessão sem timers: no-op limpo e retorno 0', () => {
    const { registro, timers, limparTimer } = mundo({ 'outra:c': 31 })
    expect(registro.limparTimersDaSessao('vazia')).toBe(0)
    expect(limparTimer).not.toHaveBeenCalled()
    expect([...timers.keys()]).toEqual(['outra:c'])
  })
})
