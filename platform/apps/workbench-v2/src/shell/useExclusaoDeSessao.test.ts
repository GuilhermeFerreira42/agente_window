import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { EditorTab, Session } from '../types'
import type { PedidoDialogo } from '../domain/dialogoConfirmacao'
import {
  useExclusaoDeSessao,
  type EstadoCancelamentoDeExecucao,
  type OpcoesRemocaoPersistida,
  type PortasExclusaoDeSessao,
} from './useExclusaoDeSessao'

const sessao = (id: string, title: string, extra: Partial<Session> = {}): Session =>
  ({ id, title, ...extra } as Session)

function montar(overrides: Partial<PortasExclusaoDeSessao> = {}) {
  let atuais: Session[] = [
    sessao('s1', 'Ajustar layout', { persistenceRevision: 7 }),
    sessao('s2', 'Replicar a janela', { customGroup: 'Estudo' }),
  ]
  const portas: PortasExclusaoDeSessao = {
    sessions: atuais,
    getSessions: () => atuais,
    updateSession: vi.fn(),
    toggleSessionArchived: vi.fn(() => ({ archived: true })),
    activeSessionId: 's1',
    activeTabId: 'tab-s1',
    setActiveTabId: vi.fn(),
    setTerminalVisible: vi.fn(),
    notify: vi.fn(),
    limparTimersDaSessao: vi.fn(() => 0),
    removerRecursosDaSessao: vi.fn(() => ({ editorTabs: [] as EditorTab[] })),
    confirmar: vi.fn(async (_pedido: PedidoDialogo) => true),
    removerPersistida: vi.fn(async (_id: string, _opcoes: OpcoesRemocaoPersistida) => 'concluido' as const),
    cancelarTodasDaSessao: vi.fn(async (_id: string) => [] as Array<{ estado: EstadoCancelamentoDeExecucao }>),
    codigoDoErro: vi.fn(() => undefined),
    mensagemSaveIncerta: vi.fn(() => undefined),
    removerRecuperacao: vi.fn(),
    descartarRascunho: vi.fn(),
    removerSessao: vi.fn(() => undefined),
    esquecerSessao: vi.fn(),
    limparPreferenciasDaSessao: vi.fn(),
    limparEstadoLocalDaSessao: vi.fn(),
    abaPreferidaDaSessao: vi.fn(() => undefined),
    ativarAbaDoEditor: vi.fn(),
    definirRecursoAnterior: vi.fn(),
    removerPendenciaDeCarregamento: vi.fn(),
    ...overrides,
  }
  return { portas, atualizarSessoes: (proximas: Session[]) => { atuais = proximas }, ...renderHook(() => useExclusaoDeSessao(portas)) }
}

describe('useExclusaoDeSessao — exclusão (R4)', () => {
  it('confirma alvo e consequência antes de qualquer efeito; recusa não marca nem remove', async () => {
    const confirmar = vi.fn(async (_pedido: PedidoDialogo) => false)
    const { portas, result } = montar({ confirmar })

    await act(async () => { await result.current.handleDelete('s1') })

    expect(confirmar).toHaveBeenCalledTimes(1)
    const pedido = confirmar.mock.calls[0][0]
    expect(pedido.mensagem).toContain('Ajustar layout')
    expect(pedido.detalhe).toContain('outras conversas e edições ficam intactas')
    expect(result.current.excluindo.size).toBe(0)
    expect(result.current.falhasExclusao.size).toBe(0)
    expect(portas.cancelarTodasDaSessao).not.toHaveBeenCalled()
    expect(portas.removerPersistida).not.toHaveBeenCalled()
    expect(portas.removerSessao).not.toHaveBeenCalled()
  })

  it('marca `excluindo` após o aceite, cancela execuções ANTES do DELETE e só então conclui', async () => {
    const eventos: string[] = []
    let liberarCancelamento!: () => void
    const cancelarTodasDaSessao = vi.fn(() => new Promise<Array<{ estado: EstadoCancelamentoDeExecucao }>>((resolve) => {
      eventos.push('cancelar')
      liberarCancelamento = () => resolve([{ estado: 'cancelled' }])
    }))
    const removerPersistida = vi.fn(async (_id: string, _opcoes: OpcoesRemocaoPersistida) => {
      eventos.push('remover')
      return 'concluido' as const
    })
    const tabsRestantes = [sessao('s2', 'Replicar a janela')] as unknown as EditorTab[]
    const removerRecursosDaSessao = vi.fn(() => ({ editorTabs: tabsRestantes }))
    const { portas, result } = montar({
      cancelarTodasDaSessao, removerPersistida, removerRecursosDaSessao,
    })

    let promessa!: Promise<void>
    await act(async () => {
      promessa = result.current.handleDelete('s1')
      await Promise.resolve()
    })
    expect(result.current.excluindo.has('s1')).toBe(true)
    expect(removerPersistida).not.toHaveBeenCalled()

    await act(async () => {
      liberarCancelamento()
      await promessa
    })

    expect(eventos).toEqual(['cancelar', 'remover'])
    expect(removerPersistida).toHaveBeenCalledWith('s1', { expectedRevision: 7 })
    expect(portas.removerRecuperacao).toHaveBeenCalledWith('s1')
    expect(portas.descartarRascunho).toHaveBeenCalledWith('s1')
    expect(portas.removerSessao).toHaveBeenCalledWith('s1')
    expect(portas.limparTimersDaSessao).toHaveBeenCalledWith('s1')
    expect(removerRecursosDaSessao).toHaveBeenCalledWith('s1')
    expect(portas.esquecerSessao).toHaveBeenCalledWith('s1')
    expect(portas.limparPreferenciasDaSessao).toHaveBeenCalledWith('s1')
    expect(portas.limparEstadoLocalDaSessao).toHaveBeenCalledWith('s1')
    expect(result.current.excluindo.size).toBe(0)
    expect(result.current.falhasExclusao.size).toBe(0)
    expect(portas.notify).toHaveBeenCalledWith('Sessão excluída')
  })

  it('abort pendente mantém o controle, falha SEM remover e deixa o alvo visível/retomável', async () => {
    const removerPersistida = vi.fn(async () => 'concluido' as const)
    const { portas, result } = montar({
      cancelarTodasDaSessao: vi.fn(async () => [{ estado: 'pending' as const }]),
      removerPersistida,
    })

    await act(async () => { await result.current.handleDelete('s1') })

    expect(removerPersistida).not.toHaveBeenCalled()
    expect(portas.removerSessao).not.toHaveBeenCalled()
    expect(portas.descartarRascunho).not.toHaveBeenCalled()
    expect(result.current.excluindo.size).toBe(0)
    expect(result.current.falhasExclusao.get('s1')?.mensagem).toContain('execução desta conversa ainda não terminou')
    expect(portas.notify).toHaveBeenCalledWith(expect.stringContaining('execução desta conversa ainda não terminou'))
  })

  it('falha de remoção fica visível e retomável; nova tentativa limpa a falha e exclui', async () => {
    let tentativas = 0
    const removerPersistida = vi.fn(async () => {
      tentativas += 1
      if (tentativas === 1) throw new Error('falha injetada')
      return 'concluido' as const
    })
    const confirmar = vi.fn(async (_pedido: PedidoDialogo) => true)
    const { portas, result } = montar({ removerPersistida, confirmar })

    await act(async () => { await result.current.handleDelete('s1') })
    expect(result.current.excluindo.size).toBe(0)
    expect(result.current.falhasExclusao.get('s1')?.mensagem).toBe('falha injetada')
    expect(portas.notify).toHaveBeenCalledWith('falha injetada')
    expect(portas.removerSessao).not.toHaveBeenCalled()

    await act(async () => { await result.current.handleDelete('s1') })
    expect(confirmar).toHaveBeenCalledTimes(2)
    expect(result.current.falhasExclusao.size).toBe(0)
    expect(portas.removerSessao).toHaveBeenCalledWith('s1')
    expect(portas.notify).toHaveBeenCalledWith('Sessão excluída')
  })

  it('worktree sujo exige confirmação própria; recusar mantém tudo, confirmar força', async () => {
    const erroSujo = Object.assign(new Error('worktree sujo'), { code: 'worktree_dirty' })
    let aceitarDescarte = false
    const confirmar = vi.fn(async (pedido: PedidoDialogo) =>
      pedido.testId === 'conversa-delete-worktree-confirm' ? aceitarDescarte : true)
    const codigoDoErro = vi.fn((erro: unknown) => (erro as { code?: string }).code)
    const removerPersistida = vi.fn(async (_id: string, opcoes: OpcoesRemocaoPersistida) => {
      if (!opcoes.force) throw erroSujo
      return 'concluido' as const
    })
    const { portas, result } = montar({ confirmar, codigoDoErro, removerPersistida })

    await act(async () => { await result.current.handleDelete('s1') })

    expect(confirmar).toHaveBeenCalledTimes(2)
    expect(confirmar.mock.calls[1][0].mensagem).toContain('descartar as alterações locais')
    expect(removerPersistida).toHaveBeenCalledTimes(1)
    expect(portas.removerSessao).not.toHaveBeenCalled()
    expect(result.current.excluindo.size).toBe(0)

    aceitarDescarte = true
    await act(async () => { await result.current.handleDelete('s1') })
    expect(removerPersistida.mock.calls[2][1]).toMatchObject({ force: true, expectedRevision: 7 })
    expect(portas.removerSessao).toHaveBeenCalledWith('s1')
  })

  it('limpeza pendente nunca vira sucesso; retomada usa resumeCleanup e conclui preservando recuperação', async () => {
    const removerPersistida = vi.fn()
      .mockResolvedValueOnce('limpeza_pendente' as const)
      .mockResolvedValueOnce('concluido' as const)
    const { portas, result } = montar({ removerPersistida })

    await act(async () => { await result.current.handleDelete('s1') })
    expect(portas.removerSessao).not.toHaveBeenCalled()
    expect(result.current.excluindo.size).toBe(0)
    expect(result.current.falhasExclusao.get('s1')?.mensagem).toContain('limpeza ainda não concluiu')

    await act(async () => { await result.current.retomarLimpezaExclusao('s1', 7) })
    expect(removerPersistida).toHaveBeenLastCalledWith('s1', { expectedRevision: 7, resumeCleanup: true })
    expect(result.current.excluindo.size).toBe(0)
    expect(result.current.falhasExclusao.size).toBe(0)
    expect(portas.removerRecuperacao).not.toHaveBeenCalled()
    expect(portas.removerSessao).toHaveBeenCalledWith('s1')
    expect(portas.removerPendenciaDeCarregamento).toHaveBeenCalledWith('s1')
    expect(portas.notify).toHaveBeenCalledWith('Sessão excluída')
  })

  it('retomada que continua pendente falha de novo sem limpar o registro', async () => {
    const removerPersistida = vi.fn(async () => 'limpeza_pendente' as const)
    const { portas, result } = montar({ removerPersistida })

    await act(async () => { await result.current.retomarLimpezaExclusao('s1', 7) })

    expect(result.current.falhasExclusao.get('s1')?.mensagem).toBe('A limpeza dos anexos continua pendente.')
    expect(result.current.excluindo.size).toBe(0)
    expect(portas.removerSessao).not.toHaveBeenCalled()
    expect(portas.removerPendenciaDeCarregamento).not.toHaveBeenCalled()
  })

  it('erro session_save_uncertain apenas avisa e não vira falha de exclusão', async () => {
    const erro = Object.assign(new Error('gravação incerta'), { code: 'session_save_uncertain' })
    const removerPersistida = vi.fn(async () => { throw erro })
    const { portas, result } = montar({
      removerPersistida,
      mensagemSaveIncerta: (e) => (e as { code?: string }).code === 'session_save_uncertain' ? (e as Error).message : undefined,
    })

    await act(async () => { await result.current.handleDelete('s1') })

    expect(result.current.excluindo.size).toBe(0)
    expect(result.current.falhasExclusao.size).toBe(0)
    expect(portas.notify).toHaveBeenCalledWith('gravação incerta')
    expect(portas.removerSessao).not.toHaveBeenCalled()
  })

  it('falha ao limpar storage local não impede a exclusão nem esconde o aviso', async () => {
    const removerRecuperacao = vi.fn(() => { throw new Error('storage indisponível') })
    const { portas, result } = montar({ removerRecuperacao })

    await act(async () => { await result.current.handleDelete('s1') })

    expect(portas.removerSessao).toHaveBeenCalledWith('s1')
    expect(portas.notify).toHaveBeenCalledWith('Sessão excluída; não foi possível limpar a cópia de recuperação no navegador.')
  })

  it('ao excluir a sessão ativa promove a vizinha e ao excluir a última cai na landing', async () => {
    const tabs = [{ id: 'tab-s2', sessionId: 's2' }] as EditorTab[]
    const removerSessao = vi.fn(() => 's2')
    const tabPreferida = { id: 'tab-s2', sessionId: 's2' } as EditorTab
    const abaPreferidaDaSessao = vi.fn(() => tabPreferida as EditorTab | undefined)
    const { portas, result } = montar({
      removerSessao,
      abaPreferidaDaSessao,
      removerRecursosDaSessao: vi.fn(() => ({ editorTabs: tabs })),
    })
    await act(async () => { await result.current.handleDelete('s1') })
    expect(abaPreferidaDaSessao).toHaveBeenCalledWith(tabs, 's2')
    expect(portas.ativarAbaDoEditor).toHaveBeenCalledWith(tabPreferida)
    expect(portas.setTerminalVisible).toHaveBeenCalledWith(false)
    expect(portas.definirRecursoAnterior).toHaveBeenCalledWith('s2')

    removerSessao.mockReturnValueOnce('')
    abaPreferidaDaSessao.mockClear()
    await act(async () => { await result.current.handleDelete('s1') })
    expect(abaPreferidaDaSessao).not.toHaveBeenCalled()
    expect(portas.ativarAbaDoEditor).toHaveBeenLastCalledWith(undefined)
    expect(portas.definirRecursoAnterior).toHaveBeenLastCalledWith(undefined)
  })
})

describe('useExclusaoDeSessao — arquivamento e grupos (R4)', () => {
  it('arquivar a sessão ativa descarta recursos e escolhe a aba visível restante', () => {
    const tabsRestantes = [{ id: 'tab-s1-restante', sessionId: 's1' }] as EditorTab[]
    const toggleSessionArchived = vi.fn(() => ({ archived: true }))
    const { portas, result } = montar({
      toggleSessionArchived,
      removerRecursosDaSessao: vi.fn(() => ({ editorTabs: tabsRestantes })),
    })

    act(() => { result.current.handleToggleArchived('s1') })

    expect(portas.limparTimersDaSessao).toHaveBeenCalledWith('s1')
    expect(portas.setActiveTabId).toHaveBeenCalledWith('tab-s1-restante')
    expect(portas.setTerminalVisible).toHaveBeenCalledWith(false)
    expect(portas.notify).toHaveBeenCalledWith('Sessão arquivada e browsers descartados')
  })

  it('arquivar sessão não ativa descarta recursos sem mexer na aba/terminal da ativa', () => {
    const { portas, result } = montar()
    act(() => { result.current.handleToggleArchived('s2') })
    expect(portas.limparTimersDaSessao).toHaveBeenCalledWith('s2')
    expect(portas.setActiveTabId).not.toHaveBeenCalled()
    expect(portas.setTerminalVisible).not.toHaveBeenCalled()
    expect(portas.notify).toHaveBeenCalledWith('Sessão arquivada e browsers descartados')
  })

  it('restaurar apenas avisa, sem descartar recursos', () => {
    const { portas, result } = montar({ toggleSessionArchived: vi.fn(() => ({ archived: false })) })
    act(() => { result.current.handleToggleArchived('s1') })
    expect(portas.limparTimersDaSessao).not.toHaveBeenCalled()
    expect(portas.notify).toHaveBeenCalledWith('Sessão restaurada')
  })

  it('atribui e remove grupo customizado usando o estado atual', () => {
    const { portas, result } = montar()
    act(() => { result.current.handleAssignGroup('s1', 'Trabalho') })
    expect(portas.updateSession).toHaveBeenCalledWith('s1', expect.any(Function))
    const atualizar = vi.mocked(portas.updateSession).mock.calls[0][1]
    expect(atualizar(sessao('s1', 'Ajustar layout')).customGroup).toBe('Trabalho')
    expect(portas.notify).toHaveBeenCalledWith('Sessão atribuída ao grupo "Trabalho"')

    act(() => { result.current.handleRemoveGroup('s2') })
    expect(portas.notify).toHaveBeenCalledWith('Sessão removida do grupo "Estudo"')
    const limpar = vi.mocked(portas.updateSession).mock.calls[1][1]
    expect(limpar(sessao('s2', 'Replicar a janela', { customGroup: 'Estudo' })).customGroup).toBeUndefined()
  })
})
