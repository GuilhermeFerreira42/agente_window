// R2 — criação de sessão: novo rascunho, abertura da sessão criada,
// pré-condições e a publicação do primeiro envio com o snapshot explícito.
import { describe, expect, it, vi } from 'vitest'
import { criarCriacaoDeSessao, type PortasCriacaoDeSessao } from './useCriacaoDeSessao'
import type { Session } from '../types'
import type { SnapshotPrimeiroEnvio } from '../domain/landingDraft'
import type { NewSessionViewState } from '../domain/newSessionViewState'
import type { TentativaConfirmada } from '../domain/primeiroEnvio'
import type { WorkspaceDescriptor } from '../services/sessions/sessionsClient'

const w = (path: string): WorkspaceDescriptor => ({ path, slug: 'slug', name: 'nome', isGit: true })
const novoEstadoLanding = (): NewSessionViewState => ({ defaultContainerId: 'changes', auxiliaryVisible: true })

const snapshotChat = (): SnapshotPrimeiroEnvio => Object.freeze({
  texto: 'mensagem', contexto: 'chat' as const, workspacePath: null, workspaceName: null,
  selecaoModelo: { tipo: 'auto' as const }, modo: 'agent' as const, permissao: 'manual' as const,
  geracao: 1, tentativaId: 't-1',
})
const snapshotWorkspace = (): SnapshotPrimeiroEnvio => Object.freeze({
  ...snapshotChat(), contexto: 'workspace' as const, workspacePath: '/ws/demo', workspaceName: 'demo',
})

const sessaoCriada = (id: string, contexto: 'chat' | 'workspace', workspacePath: string | null): Session => ({
  id, title: 'mensagem', provider: 'copilot', status: 'completed', updated: 'agora',
  section: 'today', createdSeq: 1, updatedSeq: 1, diffAdded: 0, diffRemoved: 0, branch: contexto === 'workspace' ? 'main' : '',
  workspace: workspacePath ? 'demo' : '', workspacePath: workspacePath ?? '', worktreePath: workspacePath ? `${workspacePath}/.wt` : undefined,
  chats: [{ id: `chat-${id}`, title: 'Chat', status: 'completed', messages: [] }], mainChatId: `chat-${id}`,
} as unknown as Session)

interface Mundo extends PortasCriacaoDeSessao {
  chamadas: string[]
  detalhes: { modelos: Array<[string, string]>; modos: Array<[string, string]>; permissoes: Array<[string, string]>; envios: Envios[]; espelhadas: Session[] }
}
type Envios = { texto: string; alvo: { sessionId: string; chatId: string }; opcoes?: Record<string, unknown> }

function mundo(sobre: Partial<PortasCriacaoDeSessao> = {}): Mundo {
  const chamadas: string[] = []
  const detalhes: Mundo['detalhes'] = { modelos: [], modos: [], permissoes: [], envios: [], espelhadas: [] }
  const base = {
    workspacePickerPending: () => false,
    workspaceChangePending: () => false,
    selectedWorkspace: () => w('/ws/demo'),
    newSessionState: () => novoEstadoLanding(),
    podeComAviso: () => true,
    notificar: (m: string) => { chamadas.push(`notificar:${m}`) },
    removerRecursosDoBoot: () => { chamadas.push('remover-boot') },
    aplicarAbaAuxiliar: (id: string) => { chamadas.push(`aux:${id}`) },
    espelharSessaoCriada: (sessao: Session) => { detalhes.espelhadas.push(sessao); chamadas.push(`espelhar:${sessao.id}`) },
    abrirSessao: (sessao: Session) => { chamadas.push(`abrir:${sessao.id}`) },
    definirLandingVisivel: (v: boolean) => { chamadas.push(`landing:${v}`) },
    definirPainelMobile: (pane: string) => { chamadas.push(`pane:${pane}`) },
    limparWorkspaceSelecionado: () => { chamadas.push('limpar-workspace') },
    definirContextoLanding: (ctx: string) => { chamadas.push(`contexto:${ctx}`) },
    definirRecursoAnteriorNoLayout: (id: string) => { chamadas.push(`recurso:${id}`) },
    definirModeloDoChat: (runKey: string, token: string) => { detalhes.modelos.push([runKey, token]) },
    definirModoDoChat: (runKey: string, modo: string) => { detalhes.modos.push([runKey, modo]) },
    definirPermissaoDoChat: (runKey: string, permissao: string) => { detalhes.permissoes.push([runKey, permissao]) },
    prepararAnexosDaLanding: vi.fn(async () => []),
    criarWorktree: async (caminhoRaiz: string, slug: string) => ({ repoRoot: caminhoRaiz, path: `${caminhoRaiz}/.wt`, slug, branch: 'main' }),
    persistirSessao: async (sessao: Session) => { chamadas.push(`persistir:${sessao.id}`) },
    enviarMensagem: async (texto: string, _anexos: unknown, alvo: { sessionId: string; chatId: string }, _selecao: unknown, opcoes?: Record<string, unknown>) => {
      detalhes.envios.push({ texto, alvo, opcoes })
      chamadas.push(`enviar:${alvo.sessionId}`)
      return 'ok'
    },
    navegacaoEnvio: { current: { assinatura: '', epoca: 7, landing: true } },
    ...sobre,
  } as unknown as Mundo
  base.chamadas = chamadas
  base.detalhes = detalhes
  return base
}

describe('novaSessao (botão +)', () => {
  it('abre a landing com contexto chat, remove os recursos do boot e avisa', () => {
    const m = mundo()
    criarCriacaoDeSessao(m).novaSessao()
    expect(m.chamadas).toEqual(['remover-boot', 'contexto:chat', 'landing:true', 'pane:chat', 'notificar:Nova sessão pronta para escolher contexto'])
  })

  it('não abre com o seletor de pasta em voo; não abre se a guarda pedir', () => {
    const m1 = mundo({ workspacePickerPending: () => true })
    criarCriacaoDeSessao(m1).novaSessao()
    expect(m1.chamadas).toEqual([])
    const m2 = mundo({ podeComAviso: () => false })
    criarCriacaoDeSessao(m2).novaSessao()
    expect(m2.chamadas).toEqual([])
  })
})

describe('abrirSessaoCriada', () => {
  it('semeia layout, espelha antes de abrir, limpa landing/workspace e registra o recurso', () => {
    const m = mundo()
    const sessao = sessaoCriada('nova-1', 'workspace', '/ws/demo')
    criarCriacaoDeSessao(m).abrirSessaoCriada(sessao)
    expect(m.chamadas).toEqual(['aux:changes', 'remover-boot', 'espelhar:nova-1', 'abrir:nova-1', 'landing:false', 'limpar-workspace', 'contexto:chat', 'recurso:nova-1', 'pane:chat'])
  })
})

describe('preCondicoesEnvio', () => {
  it('recusa visível com o picker em voo; com troca em voo; pela guarda; sem pasta no workspace', () => {
    const m1 = mundo({ workspacePickerPending: () => true })
    expect(criarCriacaoDeSessao(m1).preCondicoesEnvio('workspace')).toBe(false)
    expect(m1.chamadas).toEqual(['notificar:A pasta ainda está sendo escolhida; envie a mensagem de novo.'])

    const m2 = mundo({ workspaceChangePending: () => true })
    expect(criarCriacaoDeSessao(m2).preCondicoesEnvio('workspace')).toBe(false)
    expect(m2.chamadas).toEqual(['notificar:A pasta ainda está sendo validada; envie a mensagem de novo.'])

    const m3 = mundo({ podeComAviso: () => false })
    expect(criarCriacaoDeSessao(m3).preCondicoesEnvio('chat')).toBe(false)
    expect(m3.chamadas).toEqual([])

    const m4 = mundo({ selectedWorkspace: () => undefined })
    expect(criarCriacaoDeSessao(m4).preCondicoesEnvio('workspace')).toBe(false)
    expect(m4.chamadas).toEqual(['notificar:Escolha uma pasta real do disco para começar uma conversa workspace.'])

    expect(criarCriacaoDeSessao(mundo()).preCondicoesEnvio('workspace')).toBe(true)
    expect(criarCriacaoDeSessao(mundo()).preCondicoesEnvio('chat')).toBe(true)
  })
})

describe('publicarPrimeiroEnvio', () => {
  const confirmada: TentativaConfirmada = { geracao: 1, tentativaId: 't-1', sessao: sessaoCriada('id', 'chat', null), chatId: 'chat-id', contexto: 'chat', workspacePathSolicitado: null }

  it('contexto chat: não cria worktree; registra modelo/modo/permissão e publica com o snapshot', async () => {
    const m = mundo({ selectedWorkspace: () => undefined })
    const envios = criarCriacaoDeSessao(m)
    const resultado = await envios.publicarPrimeiroEnvio({
      snapshot: snapshotChat(),
      confirmada: null,
      aoConfirmar: vi.fn(),
      aoEncerrar: vi.fn(),
    })
    expect(resultado).toBe(true)
    const ordem = m.chamadas
    expect(ordem).toContain('persistir:' + m.detalhes.espelhadas[0]?.id)
    expect(ordem.some((c) => c.startsWith('enviar:'))).toBe(true)
    // modelo/modo/permissão gravados por runKey com o token decodificado ('Auto').
    const sessao = m.detalhes.espelhadas[0]!
    expect(m.detalhes.modelos).toEqual([[`${sessao.id}:${sessao.mainChatId}`, 'Auto']])
    expect(m.detalhes.modos).toEqual([[`${sessao.id}:${sessao.mainChatId}`, 'agent']])
    expect(m.detalhes.permissoes).toHaveLength(1)
    expect(m.detalhes.permissoes[0]![0]).toMatch(new RegExp(`^${sessao.id}:${sessao.mainChatId}:`))
    expect(m.detalhes.permissoes[0]![1]).toBe('manual')
    expect(m.navegacaoEnvio.current).toMatchObject({ epoca: 8, landing: false })
    expect(m.detalhes.envios[0]!.opcoes).toMatchObject({ esperarPublicacao: true, escolhaJaFeita: true, escolhaVisao: undefined })
    void confirmada
  })

  it('contexto workspace com a raiz escolhida: worktree usa o SLUG da seleção, não a pasta', async () => {
    const criado: string[] = []
    const m = mundo({
      selectedWorkspace: () => w('/ws/demo'),
      criarWorktree: async (caminhoRaiz, slug) => { criado.push(slug); return { repoRoot: caminhoRaiz, path: `${caminhoRaiz}/.wt`, slug, branch: 'main' } },
    })
    const resultado = await criarCriacaoDeSessao(m).publicarPrimeiroEnvio({
      snapshot: snapshotWorkspace(),
      confirmada: null,
      aoConfirmar: vi.fn(),
      aoEncerrar: vi.fn(),
    })
    expect(resultado).toBe(true)
    expect(criado).toEqual(['slug'])
  })

  it('navegação mudou antes de publicar: nada é enviado ao modelo', async () => {
    const m = mundo()
    const resultado = await criarCriacaoDeSessao(m).publicarPrimeiroEnvio({
      snapshot: snapshotChat(),
      confirmada: null,
      aoConfirmar: vi.fn(),
      aoEncerrar: vi.fn(),
      contextoAtual: () => false,
    })
    expect(resultado).toBe(false)
    expect(m.detalhes.envios).toEqual([])
    expect(m.detalhes.espelhadas).toEqual([])
  })

  it('envio abortado: o rascunho NÃO é dado como concluído (motivo notificado)', async () => {
    const m = mundo({ enviarMensagem: async () => 'abortado' })
    const resultado = await criarCriacaoDeSessao(m).publicarPrimeiroEnvio({
      snapshot: snapshotChat(),
      confirmada: null,
      aoConfirmar: vi.fn(),
      aoEncerrar: vi.fn(),
    })
    expect(resultado).toBe(false)
    expect(m.chamadas.some((c) => c.startsWith('notificar:'))).toBe(true)
  })
})
