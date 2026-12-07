// T9 — o timer de conclusão local: aprovar agenda, duplicar não duplica, timer velho não conclui.
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { agendarConclusaoAprovacao, APROVACAO_LOCAL_CONCLUSAO_MS } from './aprovacaoDeExecucao'

function portasFake() {
  const timers = new Map<string, number>()
  const agendados: Array<{ fn: () => void; atraso: number; id: number }> = []
  let proximoId = 1
  const concluidos: string[] = []
  const portas = {
    timers,
    agendar: (fn: () => void, atrasoMs: number) => { const id = proximoId++; agendados.push({ fn, atraso: atrasoMs, id }); return id },
    limpar: vi.fn(),
    concluir: (runKey: string) => { concluidos.push(runKey) },
  }
  return { timers, agendados, portas, concluidos }
}

beforeEach(() => vi.restoreAllMocks())

describe('agendarConclusaoAprovacao (T9)', () => {
  it('agenda a conclusão com o atraso default de 4600 ms', () => {
    const { agendados, portas } = portasFake()
    agendarConclusaoAprovacao('s:c', portas)
    expect(agendados).toHaveLength(1)
    expect(agendados[0]?.atraso).toBe(APROVACAO_LOCAL_CONCLUSAO_MS)
  })
  it('aprova de novo → o timer anterior é cancelado e só um vence', () => {
    const { timers, agendados, portas, concluidos } = portasFake()
    agendarConclusaoAprovacao('s:c', portas)
    agendarConclusaoAprovacao('s:c', portas)
    expect(portas.limpar).toHaveBeenCalledTimes(1)
    expect(agendados).toHaveLength(2)
    // o vencido (primeiro) é ignorado; o segundo conclui
    agendados[0]!.fn()
    agendados[1]!.fn()
    expect(concluidos).toEqual(['s:c'])
  })
  it('runs distintos não se cancelam', () => {
    const { timers, agendados, portas, concluidos } = portasFake()
    agendarConclusaoAprovacao('s:a', portas)
    agendarConclusaoAprovacao('s:b', portas)
    expect(portas.limpar).not.toHaveBeenCalled()
    expect(timers.size).toBe(2)
    for (const item of agendados) item.fn()
    expect(concluidos.sort()).toEqual(['s:a', 's:b'])
  })
  it('conclusão remove o registro do runKey', () => {
    const { timers, agendados, portas } = portasFake()
    agendarConclusaoAprovacao('s:c', portas)
    agendados[0]!.fn()
    expect(timers.has('s:c')).toBe(false)
  })
})
