import { describe, expect, it, vi } from 'vitest'
import { excluirChat, pedidoDeExclusaoDoChat, chaveDeExclusaoChat, type PortasExclusaoChat } from './exclusaoChat'

function portas(overrides: Partial<PortasExclusaoChat> = {}): PortasExclusaoChat & {
  confirmar: ReturnType<typeof vi.fn>
  solicitarRemocao: ReturnType<typeof vi.fn>
  cancelarExecucoes: ReturnType<typeof vi.fn>
  concluir: ReturnType<typeof vi.fn>
  falhar: ReturnType<typeof vi.fn>
  comecar: ReturnType<typeof vi.fn>
} {
  const confirmar = vi.fn(async () => true)
  const solicitarRemocao = vi.fn(async () => 'concluido' as const)
  const cancelarExecucoes = vi.fn(async () => [] as Array<'cancelled'>)
  const concluir = vi.fn()
  const falhar = vi.fn()
  const comecar = vi.fn()
  return {
    confirmar, solicitarRemocao, cancelarExecucoes, concluir, falhar, comecar,
    ...overrides,
  } as PortasExclusaoChat & ReturnType<typeof portas>
}

const alvo = { sessionId: 's1', chatId: 'c2', titulo: 'Pesquisa', persistenciaRevisao: 7 }

describe('excluirChat — fluxo de exclusão individual', () => {
  it('cancelamento na confirmação não marca, não cancela execução e não pede remoção', async () => {
    const p = portas({ confirmar: vi.fn(async () => false) })
    expect(await excluirChat(alvo, p)).toBe('cancelada')
    expect(p.comecar).not.toHaveBeenCalled()
    expect(p.cancelarExecucoes).not.toHaveBeenCalled()
    expect(p.solicitarRemocao).not.toHaveBeenCalled()
  })

  it('execução não-terminal do alvo aborta com falha honesta; nada é removido', async () => {
    const p = portas({ cancelarExecucoes: vi.fn(async () => ['pending' as const]) })
    expect(await excluirChat(alvo, p)).toBe('falhou')
    expect(p.comecar).toHaveBeenCalledTimes(1)
    expect(p.solicitarRemocao).not.toHaveBeenCalled()
    expect(p.concluir).not.toHaveBeenCalled()
    expect(p.falhar).toHaveBeenCalledTimes(1)
  })

  it('execução terminal do alvo segue para a remoção e conclui', async () => {
    const p = portas({ cancelarExecucoes: vi.fn(async () => ['cancelled' as const]) })
    expect(await excluirChat(alvo, p)).toBe('excluida')
    expect(p.solicitarRemocao).toHaveBeenCalledWith({ expectedRevision: 7 })
    expect(p.concluir).toHaveBeenCalledTimes(1)
  })

  it('limpeza_pendente nunca vira sucesso: fica pendente e nada conclui', async () => {
    const p = portas({ solicitarRemocao: vi.fn(async () => 'limpeza_pendente' as const) })
    expect(await excluirChat(alvo, p)).toBe('limpeza_pendente')
    expect(p.concluir).not.toHaveBeenCalled()
    expect(p.falhar).toHaveBeenCalledTimes(1)
  })

  it('erro do servidor vira falha honesta; nada conclui', async () => {
    const p = portas({ solicitarRemocao: vi.fn(async () => { throw new Error('explodiu') }) })
    expect(await excluirChat(alvo, p)).toBe('falhou')
    expect(p.concluir).not.toHaveBeenCalled()
    expect(p.falhar).toHaveBeenCalledTimes(1)
  })

  it('pedido de confirmação nomeia o alvo e a consequência, sem caminhos', () => {
    const pedido = pedidoDeExclusaoDoChat('Pesquisa')
    const serializado = JSON.stringify(pedido)
    expect(serializado).toContain('Pesquisa')
    expect(serializado).not.toContain('/')
    expect(pedido.botoes.some((b) => b.id === 'confirmar' && b.rotulo.includes('Excluir'))).toBe(true)
  })

  it('chaveDeExclusaoChat é estável por sessão+chat', () => {
    expect(chaveDeExclusaoChat('s', 'c')).toBe('s:c')
  })
})
