// ============================================================================
// useCriacaoDeSessao.test.ts — S7/R2: criação de sessão e primeiro envio pela
// tela inicial (landing). Cobre o que o domínio não cobre:
//   - o "+" global (handleNewSession): recusa e abertura;
//   - as pré-condições VISÍVEIS do envio (avisos e false);
//   - a abertura pós-criação (abrirSessaoCriada): seed, BOOT, espelho vivo,
//     época semeada ANTES do ACK do envio;
//   - falha e retentativa: UMA sessão e NENHUMA mensagem duplicada;
//   - contexto workspace: worktree pela porta do dono (slug do workspace),
//     sessão com repoRoot/slug da pasta escolhida;
//   - navegação mudou no meio: publicação nunca acontece; rascunho/anexos
//     preservados;
//   - preferências por chat gravadas com o token/par/modo/permissão do
//     snapshot (composer+F5 após admitido).
// O controlador de fases em si é do domínio (domain/primeiroEnvio) e tem
// testes próprios — aqui ele roda como está (executarPrimeiroEnvio real).
// ============================================================================
import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { Attachment, Session } from '../types'
import { construirSessaoChat, type TentativaConfirmada } from '../domain/primeiroEnvio'
import type { ModoAgir, NivelPermissaoAgir } from '../bairros/2-inteligencia/casas/agir/contract'
import type { PortasCriacaoDeSessao } from './useCriacaoDeSessao'
import { useCriacaoDeSessao } from './useCriacaoDeSessao'

const SNAPSHOT_BASE: {
  contexto: 'chat' | 'workspace'
  workspacePath: string | null
  workspaceName: string | null
  selecaoModelo: { tipo: 'auto' }
  modo: ModoAgir
  permissao: NivelPermissaoAgir
  geracao: number
  tentativaId: string
  anexos: Attachment[]
} = {
  contexto: 'chat',
  workspacePath: null,
  workspaceName: null,
  selecaoModelo: { tipo: 'auto' },
  modo: 'agent',
  permissao: 'manual',
  geracao: 1,
  tentativaId: 't-1',
  anexos: [],
}

function snapshot(texto: string, extra: Partial<typeof SNAPSHOT_BASE> = {}) {
  return Object.freeze({ ...SNAPSHOT_BASE, texto, ...extra })
}

function montar(overrides: Partial<PortasCriacaoDeSessao> = {}) {
  let sessoes: Session[] = []
  const sessionsRef = { current: [] as Session[] }
  const portas: PortasCriacaoDeSessao = {
    workspacePickerPending: false,
    workspaceChangePending: false,
    podeComAviso: vi.fn(() => true),
    selectedWorkspace: undefined,
    setSelectedWorkspace: vi.fn(),
    newSessionLanding: true,
    setNewSessionLanding: vi.fn(),
    setLandingContexto: vi.fn(),
    setMobilePane: vi.fn(),
    setAuxiliaryTab: vi.fn(),
    newSessionState: { auxiliaryVisible: true, defaultContainerId: 'changes' },
    get sessions() { return sessoes },
    activeSessionId: 's-ativ',
    sessionsRef,
    setSessions: vi.fn((u: Session[] | ((atual: Session[]) => Session[])) => {
      sessoes = typeof u === 'function' ? u(sessoes) : u
      sessionsRef.current = sessoes
    }),
    openCreatedSession: vi.fn(),
    removeSessionResources: vi.fn(),
    layoutSyncRef: { current: { setPreviousResource: vi.fn() } },
    navegacaoEnvio: { current: { assinatura: 'assinatura-anterior', epoca: 3, landing: true } },
    preferenciasPorChat: {
      definirModelo: vi.fn(),
      definirModo: vi.fn(),
      definirPermissao: vi.fn(),
    },
    createSessionWorktree: vi.fn(async () => ({
      repoRoot: '/repo/git', path: '/repo/.git/wt', slug: 'repo', branch: 'agente/repo',
    })),
    persistirSessao: vi.fn(async () => {}),
    prepararAnexos: vi.fn(async () => [{ id: 'att-1', name: 'nota.txt' } as Attachment]),
    enviar: vi.fn(async () => 'publicado' as const),
    notify: vi.fn(),
    ...overrides,
  }
  return { portas, sessionsRef, ...renderHook(() => useCriacaoDeSessao(portas)) }
}

const entrada = (snap: ReturnType<typeof snapshot>, extra: Record<string, unknown> = {}) => ({
  snapshot: snap,
  contextoAtual: undefined,
  escolhaVisao: undefined,
  confirmada: null,
  aoConfirmar: vi.fn(),
  aoEncerrar: vi.fn(),
  ...extra,
})

describe('useCriacaoDeSessao — "+ Nova sessão" global', () => {
  it('recusa com a pasta ainda escolhendo-se e não toca em navegação', () => {
    const { portas, result } = montar({ workspacePickerPending: true })
    act(() => { result.current.handleNewSession() })
    expect(portas.removeSessionResources).not.toHaveBeenCalled()
    expect(portas.setNewSessionLanding).not.toHaveBeenCalled()
    expect(portas.notify).not.toHaveBeenCalled()
  })

  it('recusa com a pasta em validação e não toca em navegação', () => {
    const { portas, result } = montar({ workspaceChangePending: true })
    act(() => { result.current.handleNewSession() })
    expect(portas.setNewSessionLanding).not.toHaveBeenCalled()
    expect(portas.notify).not.toHaveBeenCalled()
  })

  it('recusa quando podeComAviso bloqueia (edição pendente etc.)', () => {
    const podeComAviso = vi.fn(() => false)
    const { portas, result } = montar({ podeComAviso })
    act(() => { result.current.handleNewSession() })
    expect(podeComAviso).toHaveBeenCalledWith('nova-sessao')
    expect(portas.setNewSessionLanding).not.toHaveBeenCalled()
  })

  it('abre a landing validada: BOOT limpo, contexto Chat, landing visível, painel Chat', () => {
    const { portas, result } = montar()
    act(() => { result.current.handleNewSession() })
    expect(portas.removeSessionResources).toHaveBeenCalledWith('draft-empty')
    expect(portas.setLandingContexto).toHaveBeenCalledWith('chat')
    expect(portas.setNewSessionLanding).toHaveBeenCalledWith(true)
    expect(portas.setMobilePane).toHaveBeenCalledWith('chat')
    expect(portas.notify).toHaveBeenCalledWith('Nova sessão pronta para escolher contexto')
  })
})

describe('useCriacaoDeSessao — pré-condições visíveis (T12)', () => {
  it('pasta sendo escolhida: recusa VISÍVEL, sem começar tentativa', () => {
    const { portas, result } = montar({ workspacePickerPending: true })
    let r: boolean | undefined
    act(() => { r = result.current.preCondicoesPrimeiroEnvio('chat') })
    expect(r).toBe(false)
    expect(portas.notify).toHaveBeenCalledWith('A pasta ainda está sendo escolhida; envie a mensagem de novo.')
  })

  it('pasta em validação: recusa VISÍVEL, sem começar tentativa', () => {
    const { portas, result } = montar({ workspaceChangePending: true })
    let r: boolean | undefined
    act(() => { r = result.current.preCondicoesPrimeiroEnvio('workspace') })
    expect(r).toBe(false)
    expect(portas.notify).toHaveBeenCalledWith('A pasta ainda está sendo validada; envie a mensagem de novo.')
  })

  it('podeComAviso devolve falso: recusa sem aviso duplicado do dono dos fatos', () => {
    const podeComAvisoDeportas = vi.fn(() => false)
    const { portas, result } = montar({ podeComAviso: podeComAvisoDeportas })
    let r: boolean | undefined
    act(() => { r = result.current.preCondicoesPrimeiroEnvio('chat') })
    expect(r).toBe(false)
    expect(portas.notify).not.toHaveBeenCalled()
    expect(podeComAvisoDeportas).toHaveBeenCalledWith('primeiro-envio')
  })

  it('workspace sem pasta escolhida: recusa com aviso (sem fallback workspace-local)', () => {
    const { portas, result } = montar()
    let r: boolean | undefined
    act(() => { r = result.current.preCondicoesPrimeiroEnvio('workspace') })
    expect(r).toBe(false)
    expect(portas.notify).toHaveBeenCalledWith('Escolha uma pasta real do disco para começar uma conversa workspace.')
  })

  it('chat: aceita', () => {
    const { result } = montar()
    expect(result.current.preCondicoesPrimeiroEnvio('chat')).toBe(true)
  })

  it('workspace com pasta: aceita', () => {
    const { result } = montar({ selectedWorkspace: { path: '/repo/a', slug: 'a', name: 'a', isGit: true } })
    expect(result.current.preCondicoesPrimeiroEnvio('workspace')).toBe(true)
  })
})

describe('useCriacaoDeSessao — primeiro envio em Chat', () => {
  it('cria UMA sessão, publica no chat main e grava modelo/modo/permissão do snapshot', async () => {
    const { portas, result, sessionsRef } = montar()
    const snap = snapshot('Olá, preciso de ajuda')

    let ok: boolean | undefined
    await act(async () => { ok = await result.current.handleLandingSubmit(entrada(snap)) })

    expect(ok).toBe(true)
    expect(portas.persistirSessao).toHaveBeenCalledTimes(1)
    const criada = (portas.persistirSessao as ReturnType<typeof vi.fn>).mock.calls[0][0] as Session
    expect(criada.contexto).toEqual({ tipo: 'chat' })
    expect(criada.workspacePath).toBeNull()
    expect(criada.mainChatId).toBe(`${criada.id}-main`)
    expect(portas.createSessionWorktree).not.toHaveBeenCalled()
    expect(portas.prepararAnexos).toHaveBeenCalledWith(expect.objectContaining({
      sessionId: criada.id, chatId: criada.mainChatId, workspaceRoot: null, escolhaJaFeita: true,
    }))
    // abrirSessaoCriada: seed, BOOT, espelho vivo antes do ACK, abertura, época
    expect(portas.setAuxiliaryTab).toHaveBeenCalledWith('changes')
    expect(portas.removeSessionResources).toHaveBeenCalledWith('draft-empty')
    expect(sessionsRef.current[0]?.id).toBe(criada.id)
    expect(portas.openCreatedSession).toHaveBeenCalledTimes(1)
    expect(portas.openCreatedSession).toHaveBeenCalledWith(criada)
    expect(portas.setNewSessionLanding).toHaveBeenCalledWith(false)
    expect(portas.setSelectedWorkspace).toHaveBeenCalledWith(undefined)
    expect(portas.setLandingContexto).toHaveBeenCalledWith('chat')
    expect(portas.layoutSyncRef.current?.setPreviousResource).toHaveBeenCalledWith(criada.id)
    expect(portas.setMobilePane).toHaveBeenCalledWith('chat')
    expect(portas.navegacaoEnvio.current.epoca).toBe(4)
    expect(portas.navegacaoEnvio.current.assinatura).toContain(criada.id)
    // Preferências por chat: par/modo/permissão do snapshot, chave do destino
    const runKey = `${criada.id}:${criada.mainChatId}`
    expect(portas.preferenciasPorChat.definirModelo).toHaveBeenCalledWith(runKey, 'Auto')
    expect(portas.preferenciasPorChat.definirModo).toHaveBeenCalledWith(runKey, 'agent')
    expect(portas.preferenciasPorChat.definirPermissao).toHaveBeenCalledWith(`${runKey}:null`, 'manual')
    // Envio: texto, anexos preparados, destino explícito, publicação DURÁVEL
    expect(portas.enviar).toHaveBeenCalledTimes(1)
    const args = (portas.enviar as ReturnType<typeof vi.fn>).mock.calls[0]
    expect(args[0]).toBe('Olá, preciso de ajuda')
    expect(args[1]).toHaveLength(1)
    expect(args[2]).toEqual({ sessionId: criada.id, chatId: criada.mainChatId })
    expect(args[3]).toEqual({ tipo: 'auto' })
    expect(args[4]).toEqual(expect.objectContaining({ modo: 'agent', permissao: 'manual', sessao: criada, esperarPublicacao: true, escolhaJaFeita: true }))
  })

  it('retentativa da MESMA geração reusa a identidade confirmada: sem nova sessão nem nova mensagem', async () => {
    const { portas, result, sessionsRef } = montar()
    const snap = snapshot('Olá de novo', { geracao: 7, tentativaId: 't-7' })

    const confirmada: TentativaConfirmada = {
      geracao: 7, tentativaId: 't-7',
      sessao: construirSessaoChat('s-existente', 'Olá de novo'),
      chatId: 's-existente-main', contexto: 'chat', workspacePathSolicitado: null,
    }

    let ok: boolean | undefined
    await act(async () => { ok = await result.current.handleLandingSubmit(entrada(snap, { confirmada })) })

    expect(ok).toBe(true)
    expect(portas.persistirSessao).not.toHaveBeenCalled()
    expect(portas.createSessionWorktree).not.toHaveBeenCalled()
    const args = (portas.enviar as ReturnType<typeof vi.fn>).mock.calls[0]
    expect(args[2]).toEqual({ sessionId: 's-existente', chatId: 's-existente-main' })
    expect(portas.openCreatedSession).toHaveBeenCalledTimes(1)
    expect(sessionsRef.current[0]?.id).toBe('s-existente')
  })

  it('falha na transferência de anexos preserva o rascunho: retentativa não duplica a sessão', async () => {
    const prepararAnexos = vi.fn()
      .mockRejectedValueOnce(new Error('Envio cancelado; o rascunho foi preservado.'))
      .mockResolvedValue([])
    const { portas, result } = montar({ prepararAnexos })
    const snap = snapshot('Com anexo', { geracao: 3, tentativaId: 't-3' })

    let ok1: boolean | undefined
    await act(async () => { ok1 = await result.current.handleLandingSubmit(entrada(snap)) })
    expect(ok1).toBe(false)
    expect(portas.notify).toHaveBeenCalledWith('Envio cancelado; o rascunho foi preservado.')
    expect(portas.persistirSessao).toHaveBeenCalledTimes(1)
    const criada = (portas.persistirSessao as ReturnType<typeof vi.fn>).mock.calls[0][0] as Session
    expect(portas.openCreatedSession).not.toHaveBeenCalled()
    expect(portas.enviar).not.toHaveBeenCalled()

    // Retentativa com a identidade confirmada devolvida pela falha (mesma geração)
    const confirmada: TentativaConfirmada = {
      geracao: 3, tentativaId: 't-3', sessao: criada,
      chatId: criada.mainChatId, contexto: 'chat', workspacePathSolicitado: null,
    }
    let ok2: boolean | undefined
    await act(async () => { ok2 = await result.current.handleLandingSubmit(entrada(snap, { confirmada })) })
    expect(ok2).toBe(true)
    expect(portas.persistirSessao).toHaveBeenCalledTimes(1) // sem criar outra sessão
    expect(portas.enviar).toHaveBeenCalledTimes(1)
    expect(portas.openCreatedSession).toHaveBeenCalledTimes(1)
    expect(portas.openCreatedSession).toHaveBeenCalledWith(criada)
  })

  it('enviar devolve "abortado": nada é publicado, o rascunho permanece (retorno false)', async () => {
    const { portas, result } = montar({ enviar: vi.fn(async () => 'abortado' as const) })
    const snap = snapshot('Ainda não')
    let ok: boolean | undefined
    await act(async () => { ok = await result.current.handleLandingSubmit(entrada(snap)) })
    expect(ok).toBe(false)
    expect(portas.notify).toHaveBeenCalledWith('O envio não foi concluído; o rascunho foi preservado.')
  })
})

describe('useCriacaoDeSessao — primeiro envio em workspace', () => {
  it('cria worktree pela porta do dono (repoRoot/slug) e a sessão aponta para a pasta', async () => {
    const selectedWorkspace = { path: '/home/user/projeto', slug: 'projeto', name: 'projeto', isGit: true }
    const { portas, result } = montar({ selectedWorkspace })
    const snap = snapshot('Organizar o projeto', { contexto: 'workspace', workspacePath: '/home/user/projeto', workspaceName: 'projeto' })

    let ok: boolean | undefined
    await act(async () => { ok = await result.current.handleLandingSubmit(entrada(snap)) })

    expect(ok).toBe(true)
    expect(portas.createSessionWorktree).toHaveBeenCalledTimes(1)
    expect(portas.createSessionWorktree).toHaveBeenCalledWith('/home/user/projeto', 'projeto', expect.any(String))
    const criada = (portas.persistirSessao as ReturnType<typeof vi.fn>).mock.calls[0][0] as Session
    expect(criada.workspacePath).toBe('/repo/git')
    expect(criada.worktreePath).toBe('/repo/.git/wt')
    expect(criada.slug).toBe('repo')
    expect(criada.workspace).toBe('repo')
    expect(criada.contexto).toEqual({ tipo: 'workspace' })
    const runKey = `${criada.id}:${criada.mainChatId}`
    expect(portas.preferenciasPorChat.definirPermissao).toHaveBeenCalledWith(`${runKey}:/repo/.git/wt`, 'manual')
    expect(portas.prepararAnexos).toHaveBeenCalledWith(expect.objectContaining({ workspaceRoot: '/home/user/projeto' }))
  })

  it('subpasta sem selectedWorkspace correspondente usa o slug da raiz (fallback de slug do síndico)', async () => {
    const { portas, result } = montar({ selectedWorkspace: { path: '/outro', slug: 'outro', name: 'outro', isGit: true } })
    const snap = snapshot('Na subpasta', { contexto: 'workspace', workspacePath: '/repo/a/b', workspaceName: 'b' })
    let ok: boolean | undefined
    await act(async () => { ok = await result.current.handleLandingSubmit(entrada(snap)) })
    expect(ok).toBe(true)
    expect(portas.createSessionWorktree).toHaveBeenCalledWith('/repo/a/b', 'b', expect.any(String))
  })
})

describe('useCriacaoDeSessao — navegação mudou no meio da publicação', () => {
  it('não adota a época de outra sessão durante a abertura da conversa', async () => {
    const { portas, result } = montar()
    const snap = snapshot('Preserva após abrir', { anexos: [{ id: 'a1', name: 'x.txt' } as Attachment] })
    vi.mocked(portas.preferenciasPorChat.definirPermissao).mockImplementation(() => {
      const atual = portas.navegacaoEnvio.current
      portas.navegacaoEnvio.current = { ...atual, assinatura: 'outra sessão', epoca: atual.epoca + 1 }
    })
    let ok: boolean | undefined
    await act(async () => { ok = await result.current.handleLandingSubmit(entrada(snap)) })
    expect(ok).toBe(false)
    expect(portas.prepararAnexos).toHaveBeenCalled()
    expect(portas.openCreatedSession).toHaveBeenCalled()
    expect(portas.enviar).not.toHaveBeenCalled()
    expect(portas.notify).toHaveBeenCalledWith(expect.stringContaining('rascunho e os anexos transferidos foram preservados'))
  })

  it('navegação já mudada ANTES: nada é criado nem publicado', async () => {
    const { portas, result } = montar()
    const snap = snapshot('Não vai')
    let ok: boolean | undefined
    await act(async () => { ok = await result.current.handleLandingSubmit(entrada(snap, { contextoAtual: () => false })) })
    expect(ok).toBe(false)
    expect(portas.createSessionWorktree).not.toHaveBeenCalled()
    expect(portas.persistirSessao).not.toHaveBeenCalled()
    expect(portas.enviar).not.toHaveBeenCalled()
  })

  it('navegação mudou DEPOIS da preparação: conversa não abre, envio não acontece, rascunho preservado', async () => {
    let chamadas = 0
    const { portas, result } = montar()
    const snap = snapshot('Preserva', { anexos: [{ id: 'a1', name: 'x.txt' } as Attachment] })
    let ok: boolean | undefined
    await act(async () => {
      ok = await result.current.handleLandingSubmit(entrada(snap, {
        contextoAtual: () => { chamadas += 1; return chamadas < 3 },
      }))
    })
    expect(ok).toBe(false)
    expect(portas.prepararAnexos).toHaveBeenCalled()
    expect(portas.openCreatedSession).not.toHaveBeenCalled()
    expect(portas.enviar).not.toHaveBeenCalled()
    const ultima = (portas.notify as ReturnType<typeof vi.fn>).mock.calls.at(-1)?.[0]
    expect(ultima).toContain('rascunho e os anexos transferidos foram preservados')
  })
})
