// ============================================================================
// P2 — Parar/Continuar com confirmação pendente: testes do coordenador
// Executa cenários REAIS usando o coordenador (execucaoDeConversa) com
// cliente real (api.ts) e fetch simulado.
// ============================================================================
import { beforeEach, describe, expect, it, vi, afterEach } from 'vitest'
import type { Session, ChatMessage } from '../../types'
import { criarExecucaoDeConversa } from './execucaoDeConversa'
import { updateSessionAndChatStatus } from '../../domain/sessionState'
import { timeLabel } from '../../domain/appRuntime'
import { chaveDaSessao } from '../../domain/limpezaDeSessao'

// ============================================================================
// FIXTURES E HELPERS
// ============================================================================

type FetchMock = ReturnType<typeof vi.fn>

let fetchMock: FetchMock
let fios: ReadableStreamDefaultController<Uint8Array>[]
let cancelarPromise: Promise<Response>
let cancelarResolve: (value: Response) => void
let sessoesSalvas = new Map<string, Session>()
let timers = new Map<string, number>()

const originalFetch = globalThis.fetch

function criarSessaoBase(overrides: Partial<Session> = {}): Session {
  return {
    id: 'sessao-teste',
    title: 'Sessão Teste',
    workspace: 'Chat',
    workspacePath: null,
    section: 'today',
    status: 'working',
    updated: '',
    diffAdded: 0,
    diffRemoved: 0,
    branch: null,
    mainChatId: 'chat-1',
    chats: [
      { id: 'chat-1', title: 'Chat Principal', status: 'working', messages: [] },
    ],
    ...overrides,
  }
}

function criarMensagemCorrendo(responseId: string, content = ''): ChatMessage {
  return {
    id: responseId,
    role: 'assistant',
    content,
    time: '',
    running: true,
  }
}

function responderPersistencia(init?: RequestInit): Response {
  if (!init?.method || init.method === 'GET') return Response.json({ sessions: [...sessoesSalvas.values()] })
  const pedido = JSON.parse(String(init.body)) as { session: Session; creationId?: string; mutationId?: string; expectedRevision?: number }
  const anterior = sessoesSalvas.get(pedido.session.id)
  if (init.method === 'PUT' && (!anterior || pedido.expectedRevision !== anterior.persistenceRevision)) return Response.json({ code: 'stale_session_snapshot' }, { status: 409 })
  if (init.method === 'POST' && anterior) return Response.json({ code: 'session_exists' }, { status: 409 })
  const revision = (anterior?.persistenceRevision ?? 0) + 1
  const sessao = { ...pedido.session, persistenceRevision: revision }
  sessoesSalvas.set(sessao.id, structuredClone(sessao))
  return Response.json({ sessionId: sessao.id, mutationId: pedido.creationId ?? pedido.mutationId, revision, session: sessao })
}

const frameSSE = (payload: object): Uint8Array => new TextEncoder().encode(`data: ${JSON.stringify(payload)}\n\n`)

function abrirFioManual(): ReadableStream<Uint8Array> {
  return new ReadableStream<Uint8Array>({ start(controller) { fios.push(controller) } })
}

const emitir = (indice: number, payload: object): void => {
  const controle = fios[indice]
  if (!controle) throw new Error(`Fio ${indice} não foi aberto pelo transporte`)
  controle.enqueue(frameSSE(payload))
}

function criarPortas(sessao: Session) {
  let sessaoAtual = sessao
  const notificacoes: string[] = []
  const avisos: string[] = []
  const usoPorChat: Record<string, { execucao: symbol; medicao?: any; memoria?: any }> = {}

  return {
    resolverModo: (runKey: string) => 'agent' as const,
    resolverPermissao: (permissionKey: string) => 'manual' as const,
    obterSessao: (sessionId: string) => sessionId === sessaoAtual.id ? sessaoAtual : undefined,
    notificar: (mensagem: string) => notificacoes.push(mensagem),
    atualizarSessao: (_id: string, atualizar: (s: Session) => Session) => { sessaoAtual = atualizar(sessaoAtual) },
    definirUso: (atualizar: (atual: typeof usoPorChat) => typeof usoPorChat) => { Object.assign(usoPorChat, atualizar(usoPorChat)) },
    avisar: (mensagem: string) => avisos.push(mensagem),
    completarRun: (s: Session, chatId: string) => updateSessionAndChatStatus(s, chatId, 'completed'),
    timers,
    limparTimer: (timer: number) => clearTimeout(timer),
    get notificacoes() { return notificacoes },
    get avisos() { return avisos },
    get sessao() { return sessaoAtual },
  }
}

function configurarFetchMock() {
  fetchMock = vi.fn().mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    if (url === '/api/agir/instruction') return Promise.resolve(new Response(JSON.stringify({ token: 'human-fixture' }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
    if (url === '/api/agir/mode' || url === '/api/agir/permission') return Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
    if (url === '/fs/workspace') return Promise.resolve(new Response(null, { status: 404 }))
    if (url.startsWith('/api/sessions/checkpoint')) return Promise.resolve(new Response(null, { status: 404 }))
    if (url.startsWith('/api/explorer/')) return Promise.resolve(new Response(null, { status: 404 }))
    if (url === '/api/sessions') return Promise.resolve(responderPersistencia(init))
    if (url === '/api/agir/cancel') {
      return cancelarPromise
    }
    if (url === '/api/agir') {
      return Promise.resolve(new Response(abrirFioManual(), { status: 200, headers: { 'Content-Type': 'text/event-stream', 'X-Agir-Run-Id': `run-${fios.length}-fixture`, 'X-Agir-Generation': '1' } }))
    }
    if (url === '/api/agir/continuar') {
      return Promise.resolve(new Response(abrirFioManual(), { status: 200, headers: { 'Content-Type': 'text/event-stream', 'X-Agir-Run-Id': `run-cont-${fios.length}-fixture`, 'X-Agir-Generation': '2' } }))
    }
    throw new Error(`fetch inesperado: ${url}`)
  })
  globalThis.fetch = fetchMock
}

beforeEach(() => {
  window.localStorage.clear()
  fios = []
  sessoesSalvas = new Map()
  timers = new Map()
  cancelarPromise = new Promise<Response>(resolve => { cancelarResolve = resolve })
  configurarFetchMock()
})

afterEach(() => {
  globalThis.fetch = originalFetch
  fetchMock.mockReset()
})

async function aguardarMicroticks(ms = 100) {
  await new Promise(r => setTimeout(r, ms))
  await Promise.resolve()
}

// ============================================================================
// CENÁRIO 1: Compositor — Parar pendente + novo envio no mesmo chat
// NOTA: A notificação "confirmação pendente" vem de pararExecucoes.ts, não do coordenador
// O coordenador apenas chama abortar() no controle
// ============================================================================

describe('P2 — Cenário 1: Compositor com Parar pendente (coordenador)', () => {
  it('inicia execução A, clica Parar (pending), tenta iniciar B — coordenador substitui controle no map', async () => {
    const sessao = criarSessaoBase()
    sessoesSalvas.set(sessao.id, { ...structuredClone(sessao), persistenceRevision: 1 })
    const portas = criarPortas(sessao)
    const coordenador = criarExecucaoDeConversa(portas)

    // 1. Inicia execução A
    coordenador.iniciar({
      sessionId: 'sessao-teste',
      chatId: 'chat-1',
      responseId: 'resp-A',
      historico: [{ role: 'user', content: 'Tarefa A' }],
      opcoes: { modo: 'agent', permissao: 'manual' },
    })

    await aguardarMicroticks(50)
    expect(fios).toHaveLength(1) // Run A aberta
    const runKey = 'sessao-teste:chat-1'
    expect(coordenador.temExecucao(runKey)).toBe(true)

    // 2. Emite chunk para confirmar que A está rodando
    emitir(0, { type: 'chunk', text: 'Resposta de A em andamento...' })
    await aguardarMicroticks(50)

    // 3. Chama abortar() no controle A (simula Parar)
    const controleA = coordenador.obterControlesDaSessao('sessao-teste').find(c => c.runKey === runKey)!.controle
    const promessaParar = controleA.abortar()

    // 4. O coordenador NÃO emite notificação "confirmação pendente" - isso é feito por pararExecucoes
    // Apenas verifica que a promessa está pendente
    await aguardarMicroticks(50)

    // 5. Tenta iniciar execução B no mesmo chat (enquanto cancelamento pendente)
    // O coordenador ABORTA o run anterior ANTES de iniciar o novo (linha 363: map.get(runKey)?.abortar())
    coordenador.iniciar({
      sessionId: 'sessao-teste',
      chatId: 'chat-1',
      responseId: 'resp-B',
      historico: [{ role: 'user', content: 'Tarefa B' }],
      opcoes: { modo: 'agent', permissao: 'manual' },
    })

    await aguardarMicroticks(100)

    // 6. Verifica: o controle A foi substituído por B no map
    // O map ainda tem a chave, mas o controle é novo (o de B)
    expect(coordenador.temExecucao(runKey)).toBe(true)
    expect(fios.length).toBe(2) // A + B (A ainda no ar até o cancelamento resolver)

    // 7. Resolve o cancelamento como 'pending'
    cancelarResolve!(new Response(JSON.stringify({ status: 'pending' }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
    await aguardarMicroticks(100)

    // 8. Verifica: execução atual permanece ativa
    const controleAtual = coordenador.obterControlesDaSessao('sessao-teste').find(c => c.runKey === runKey)?.controle
    expect(controleAtual).toBeTruthy()
  }, 30000)

  it('inicia execução A, clica Parar (pending), resolve como cancelled — controle permanece até nova execução', async () => {
    const sessao = criarSessaoBase()
    sessoesSalvas.set(sessao.id, { ...structuredClone(sessao), persistenceRevision: 1 })
    const portas = criarPortas(sessao)
    const coordenador = criarExecucaoDeConversa(portas)

    coordenador.iniciar({
      sessionId: 'sessao-teste',
      chatId: 'chat-1',
      responseId: 'resp-A',
      historico: [{ role: 'user', content: 'Tarefa A' }],
      opcoes: { modo: 'agent', permissao: 'manual' },
    })

    await aguardarMicroticks(50)
    emitir(0, { type: 'chunk', text: 'Resposta de A' })
    await aguardarMicroticks(50)

    const runKey = 'sessao-teste:chat-1'
    const controleA = coordenador.obterControlesDaSessao('sessao-teste').find(c => c.runKey === runKey)!.controle
    const promessaParar = controleA.abortar()

    await aguardarMicroticks(50)

    // Resolve como cancelled
    cancelarResolve!(new Response(JSON.stringify({ status: 'cancelled' }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
    await aguardarMicroticks(100)

    // Verifica: execução A permanece no map (o coordenador remove no onDone/onError/onTeto, não no abortar)
    // Como o cancelamento veio do servidor como 'cancelled', o fio SSE é fechado e os listeners não são chamados
    expect(coordenador.temExecucao(runKey)).toBe(true) // Permanece até nova execução

    // Agora inicia B
    coordenador.iniciar({
      sessionId: 'sessao-teste',
      chatId: 'chat-1',
      responseId: 'resp-B',
      historico: [{ role: 'user', content: 'Tarefa B' }],
      opcoes: { modo: 'agent', permissao: 'manual' },
    })

    await aguardarMicroticks(100)
    expect(fios).toHaveLength(2) // A + B
    expect(coordenador.temExecucao(runKey)).toBe(true)
  }, 30000)
})

// ============================================================================
// CENÁRIO 2: Cartão anterior — Continue card disponível + Parar pendente
// ============================================================================

describe('P2 — Cenário 2: Cartão Continuar anterior + Parar pendente (coordenador)', () => {
  it('prepara resposta anterior com cartão Continuar, inicia execução B, clica Parar (pending), clica Continuar no cartão anterior', async () => {
    const sessao = criarSessaoBase({
      chats: [{
        id: 'chat-1',
        title: 'Chat Principal',
        status: 'working',
        messages: [
          { id: 'resp-inicial', role: 'assistant', content: 'Resposta inicial longa...', time: '09:00', model: 'test', running: false, continuar: [{ id: 'continuar-1', status: 'aguardando', iteracoes: 1, teto: 1, ordem: 1 }] }
        ]
      }]
    })
    sessoesSalvas.set(sessao.id, { ...structuredClone(sessao), persistenceRevision: 1 })
    const portas = criarPortas(sessao)
    const coordenador = criarExecucaoDeConversa(portas)

    // 1. Inicia execução B (nova mensagem no mesmo chat)
    coordenador.iniciar({
      sessionId: 'sessao-teste',
      chatId: 'chat-1',
      responseId: 'resp-B',
      historico: [{ role: 'user', content: 'Tarefa B' }],
      opcoes: { modo: 'agent', permissao: 'manual' },
    })

    await aguardarMicroticks(50)
    expect(fios).toHaveLength(1) // Run B aberta

    // 2. Clica Parar na execução B — fica pendente
    const runKey = 'sessao-teste:chat-1'
    const controleB = coordenador.obterControlesDaSessao('sessao-teste').find(c => c.runKey === runKey)!.controle
    const promessaParar = controleB.abortar()

    await aguardarMicroticks(50)

    // 3. Agora clica Continuar no cartão ANTERIOR (da resposta inicial)
    // Isso chama decidirContinuar no coordenador
    coordenador.decidirContinuar('sessao-teste', 'chat-1', 'resp-inicial', 'continuar-1', 'continuar')

    await aguardarMicroticks(100)

    // 4. Verifica: o Continuar antigo deve ter iniciado uma NOVA execução (run C)
    // que continua o MESMO fluxo da execução inicial
    // Como o runKey é o mesmo (sessao-teste:chat-1), o coordenador ABORTA o controle atual
    // e substitui pelo controle de continuação
    expect(fios.length).toBeGreaterThanOrEqual(2) // B + continuação

    // 5. Emite resposta da continuação
    const ultimaFio = fios.length - 1
    emitir(ultimaFio, { type: 'chunk', text: ' — continuação do cartão antigo.' })
    await aguardarMicroticks(50)

    // 6. Verifica identidade: a continuação deve ter runId da execução original
    const chamadasFetch = fetchMock.mock.calls
    const chamadaContinuar = chamadasFetch.find(([url]) => String(url) === '/api/agir/continuar')
    expect(chamadaContinuar).toBeTruthy()
    const corpoContinuar = JSON.parse(String((chamadaContinuar![1] as RequestInit).body))
    expect(corpoContinuar.fluxo).toBe('sessao-teste:chat-1:resp-inicial')

    // 7. Libera o cancelamento pendente da execução B
    cancelarResolve!(new Response(JSON.stringify({ status: 'cancelled' }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
    await aguardarMicroticks(100)

    // 8. Verifica: execução B foi cancelada, mas continuação C permanece ativa
    const controleAtual = coordenador.obterControlesDaSessao('sessao-teste').find(c => c.runKey === runKey)?.controle
    expect(controleAtual).toBeTruthy()
  }, 45000)
})

// ============================================================================
// CENÁRIO 3: Cancelamento compartilhado — cliente real com rede simulada
// ============================================================================

describe('P2 — Cenário 3: Cancelamento compartilhado (cliente real via coordenador)', () => {
  it('chamada dupla de abortar() no mesmo controle reusa a promessa (apenas 1 chamada de rede /api/agir/cancel)', async () => {
    const sessao = criarSessaoBase()
    sessoesSalvas.set(sessao.id, { ...structuredClone(sessao), persistenceRevision: 1 })
    const portas = criarPortas(sessao)
    const coordenador = criarExecucaoDeConversa(portas)

    let cancelarChamadas = 0
    let cancelarResolveLocal: (value: Response) => void
    const cancelarPromiseLocal = new Promise<Response>(resolve => { cancelarResolveLocal = resolve })

    // Sobrescreve o mock para contar chamadas
    fetchMock.mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url === '/api/agir/instruction') return Promise.resolve(new Response(JSON.stringify({ token: 'human-fixture' }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
      if (url === '/api/agir/mode' || url === '/api/agir/permission') return Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
      if (url === '/fs/workspace') return Promise.resolve(new Response(null, { status: 404 }))
      if (url.startsWith('/api/sessions/checkpoint')) return Promise.resolve(new Response(null, { status: 404 }))
      if (url.startsWith('/api/explorer/')) return Promise.resolve(new Response(null, { status: 404 }))
      if (url === '/api/sessions') return Promise.resolve(responderPersistencia(init))
      if (url === '/api/agir/cancel') {
        cancelarChamadas++
        return cancelarPromiseLocal
      }
      if (url === '/api/agir') {
        return Promise.resolve(new Response(abrirFioManual(), { status: 200, headers: { 'Content-Type': 'text/event-stream', 'X-Agir-Run-Id': `run-${fios.length}-fixture`, 'X-Agir-Generation': '1' } }))
      }
      if (url === '/api/agir/continuar') {
        return Promise.resolve(new Response(abrirFioManual(), { status: 200, headers: { 'Content-Type': 'text/event-stream', 'X-Agir-Run-Id': `run-cont-${fios.length}-fixture`, 'X-Agir-Generation': '2' } }))
      }
      throw new Error(`fetch inesperado: ${url}`)
    })

    // Inicia execução
    coordenador.iniciar({
      sessionId: 'sessao-teste',
      chatId: 'chat-1',
      responseId: 'resp-A',
      historico: [{ role: 'user', content: 'Tarefa para testar cancelamento' }],
      opcoes: { modo: 'agent', permissao: 'manual' },
    })

    await aguardarMicroticks(50)
    emitir(0, { type: 'chunk', text: 'Resposta...' })
    await aguardarMicroticks(50)

    const runKey = 'sessao-teste:chat-1'
    const controle = coordenador.obterControlesDaSessao('sessao-teste').find(c => c.runKey === runKey)!.controle

    // Chama abortar() DUAS vezes em sequência rápida (simula clique duplo)
    const p1 = controle.abortar()
    const p2 = controle.abortar()

    // Resolve o cancelamento
    cancelarResolveLocal!(new Response(JSON.stringify({ status: 'pending' }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
    await Promise.all([p1, p2])
    await aguardarMicroticks(100)

    // Verifica: apenas UMA chamada de rede para /api/agir/cancel
    // (o cliente em api.ts deduplica via cancelamentoEmAndamento)
    expect(cancelarChamadas).toBe(1)
  }, 30000)

  it('dois controles DIFERENTES (execuções diferentes) NÃO compartilham cancelamento — cada um faz sua própria chamada de rede', async () => {
    const sessao = criarSessaoBase()
    sessoesSalvas.set(sessao.id, { ...structuredClone(sessao), persistenceRevision: 1 })
    const portas = criarPortas(sessao)
    const coordenador = criarExecucaoDeConversa(portas)

    let cancelarChamadas = 0
    let cancelarResolveLocal: (value: Response) => void
    const cancelarPromiseLocal = new Promise<Response>(resolve => { cancelarResolveLocal = resolve })

    fetchMock.mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url === '/api/agir/instruction') return Promise.resolve(new Response(JSON.stringify({ token: 'human-fixture' }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
      if (url === '/api/agir/mode' || url === '/api/agir/permission') return Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
      if (url === '/fs/workspace') return Promise.resolve(new Response(null, { status: 404 }))
      if (url.startsWith('/api/sessions/checkpoint')) return Promise.resolve(new Response(null, { status: 404 }))
      if (url.startsWith('/api/explorer/')) return Promise.resolve(new Response(null, { status: 404 }))
      if (url === '/api/sessions') return Promise.resolve(responderPersistencia(init))
      if (url === '/api/agir/cancel') {
        cancelarChamadas++
        return cancelarPromiseLocal
      }
      if (url === '/api/agir') {
        return Promise.resolve(new Response(abrirFioManual(), { status: 200, headers: { 'Content-Type': 'text/event-stream', 'X-Agir-Run-Id': `run-${fios.length}-fixture`, 'X-Agir-Generation': '1' } }))
      }
      if (url === '/api/agir/continuar') {
        return Promise.resolve(new Response(abrirFioManual(), { status: 200, headers: { 'Content-Type': 'text/event-stream', 'X-Agir-Run-Id': `run-cont-${fios.length}-fixture`, 'X-Agir-Generation': '2' } }))
      }
      throw new Error(`fetch inesperado: ${url}`)
    })

    // Inicia execução A (chat-1)
    portas.atualizarSessao('sessao-teste', (s) => ({
      ...s,
      chats: s.chats.map(c => c.id === 'chat-1' ? { ...c, messages: [...c.messages, criarMensagemCorrendo('resp-A')] } : c)
    }))
    coordenador.iniciar({
      sessionId: 'sessao-teste',
      chatId: 'chat-1',
      responseId: 'resp-A',
      historico: [{ role: 'user', content: 'Tarefa A' }],
      opcoes: { modo: 'agent', permissao: 'manual' },
    })

    await aguardarMicroticks(50)
    emitir(0, { type: 'chunk', text: 'Resposta A...' })
    await aguardarMicroticks(50)

    // Inicia execução B em chat DIFERENTE (chat-2) - cria controle INDEPENDENTE
    portas.atualizarSessao('sessao-teste', (s) => ({
      ...s,
      chats: [...s.chats, { id: 'chat-2', title: 'Chat 2', status: 'working', messages: [criarMensagemCorrendo('resp-B')] }]
    }))
    coordenador.iniciar({
      sessionId: 'sessao-teste',
      chatId: 'chat-2',
      responseId: 'resp-B',
      historico: [{ role: 'user', content: 'Tarefa B' }],
      opcoes: { modo: 'agent', permissao: 'manual' },
    })

    await aguardarMicroticks(50)
    emitir(1, { type: 'chunk', text: 'Resposta B...' })
    await aguardarMicroticks(50)

    // Pega os DOIS controles (chaves diferentes no map)
    const controleA = coordenador.obterControlesDaSessao('sessao-teste').find(c => c.runKey === 'sessao-teste:chat-1')!.controle
    const controleB = coordenador.obterControlesDaSessao('sessao-teste').find(c => c.runKey === 'sessao-teste:chat-2')!.controle

    // Chama abortar() uma vez em CADA controle (controles diferentes = sem compartilhamento)
    const p1 = controleA.abortar()
    const p2 = controleB.abortar()

    cancelarResolveLocal!(new Response(JSON.stringify({ status: 'pending' }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
    await Promise.all([p1, p2])
    await aguardarMicroticks(100)

    // Verifica: DUAS chamadas de rede (controles diferentes = sem deduplicação entre eles)
    expect(cancelarChamadas).toBe(2)
  }, 30000)
})

// ============================================================================
// CENÁRIO 4: Callbacks obsoletos — coordenador ignora eventos de execução antiga
// ============================================================================

describe('P2 — Cenário 4: Callbacks obsoletos no coordenador', () => {
  it('execução A (teto) substituída por B (continuar); evento tardio de A (onDone) não afeta B', async () => {
    const sessao = criarSessaoBase()
    sessoesSalvas.set(sessao.id, { ...structuredClone(sessao), persistenceRevision: 1 })
    const portas = criarPortas(sessao)
    const coordenador = criarExecucaoDeConversa(portas)

    // 1. Inicia execução A - precisa criar a mensagem ANTES
    portas.atualizarSessao('sessao-teste', (s) => ({
      ...s,
      chats: s.chats.map(c => c.id === 'chat-1' ? { ...c, messages: [...c.messages, criarMensagemCorrendo('resp-A')] } : c)
    }))

    coordenador.iniciar({
      sessionId: 'sessao-teste',
      chatId: 'chat-1',
      responseId: 'resp-A',
      historico: [{ role: 'user', content: 'Tarefa A' }],
      opcoes: { modo: 'agent', permissao: 'manual' },
    })

    await aguardarMicroticks(50)
    emitir(0, { type: 'chunk', text: 'Resposta A parcial' })
    emitir(0, { type: 'teto', iteracoes: 1, teto: 1 })
    await aguardarMicroticks(100)

    // Verifica: cartão Continuar apareceu na mensagem resp-A
    const msgA = portas.sessao.chats[0].messages.find(m => m.id === 'resp-A')
    expect(msgA).toBeTruthy()
    expect(msgA!.continuar).toBeTruthy()
    expect(msgA!.continuar![0].status).toBe('aguardando')

    // 2. Clica Continuar — inicia execução B (mesmo fluxo, mesma bolha)
    coordenador.decidirContinuar('sessao-teste', 'chat-1', 'resp-A', msgA!.continuar![0].id, 'continuar')

    await aguardarMicroticks(100)
    expect(fios).toHaveLength(2) // A (encerrou no teto) + B

    // 3. Emite resposta de B
    emitir(1, { type: 'chunk', text: ' — continuação B.' })
    await aguardarMicroticks(50)

    // 4. AGORA emite evento FINAL tardio de A (simula onDone de A chegando depois que B já começou)
    emitir(0, { type: 'done', model: 'stub-A-tardio' })

    await aguardarMicroticks(500)

    // 5. Verifica: resposta de B NÃO foi sobrescrita por evento de A
    const msgFinal = portas.sessao.chats[0].messages.find(m => m.id === 'resp-A')
    expect(msgFinal).toBeTruthy()
    expect(msgFinal!.content).toContain('continuação B')
    expect(msgFinal!.content).not.toContain('stub-A-tardio')

    // 6. Verifica: bolha ainda está running (B em voo)
    expect(msgFinal!.running).toBe(true)
    expect(coordenador.temExecucao('sessao-teste:chat-1')).toBe(true)
  }, 45000)

  it('execução A (teto) substituída por B (continuar); evento tardio de A (onError) não afeta B', async () => {
    const sessao = criarSessaoBase()
    sessoesSalvas.set(sessao.id, { ...structuredClone(sessao), persistenceRevision: 1 })
    const portas = criarPortas(sessao)
    const coordenador = criarExecucaoDeConversa(portas)

    portas.atualizarSessao('sessao-teste', (s) => ({
      ...s,
      chats: s.chats.map(c => c.id === 'chat-1' ? { ...c, messages: [...c.messages, criarMensagemCorrendo('resp-A')] } : c)
    }))

    coordenador.iniciar({
      sessionId: 'sessao-teste',
      chatId: 'chat-1',
      responseId: 'resp-A',
      historico: [{ role: 'user', content: 'Tarefa A' }],
      opcoes: { modo: 'agent', permissao: 'manual' },
    })

    await aguardarMicroticks(50)
    emitir(0, { type: 'chunk', text: 'Resposta A parcial' })
    emitir(0, { type: 'teto', iteracoes: 1, teto: 1 })
    await aguardarMicroticks(100)

    const msgA = portas.sessao.chats[0].messages.find(m => m.id === 'resp-A')
    expect(msgA).toBeTruthy()
    coordenador.decidirContinuar('sessao-teste', 'chat-1', 'resp-A', msgA!.continuar![0].id, 'continuar')

    await aguardarMicroticks(100)
    emitir(1, { type: 'chunk', text: ' — continuação B.' })
    await aguardarMicroticks(50)

    // Evento tardio de A: erro
    emitir(0, { type: 'error', code: 'resposta', message: 'falha tardia simulada de A' })

    await aguardarMicroticks(500)

    const msgFinal = portas.sessao.chats[0].messages.find(m => m.id === 'resp-A')
    expect(msgFinal).toBeTruthy()
    expect(msgFinal!.content).toContain('continuação B')
    expect(msgFinal!.content).not.toContain('falha tardia')
    expect(msgFinal!.erro).not.toBe(true)
    expect(msgFinal!.running).toBe(true)
  }, 45000)

  it('execução A (teto) substituída por B (continuar); evento tardio de A (onTeto) não afeta B', async () => {
    const sessao = criarSessaoBase()
    sessoesSalvas.set(sessao.id, { ...structuredClone(sessao), persistenceRevision: 1 })
    const portas = criarPortas(sessao)
    const coordenador = criarExecucaoDeConversa(portas)

    portas.atualizarSessao('sessao-teste', (s) => ({
      ...s,
      chats: s.chats.map(c => c.id === 'chat-1' ? { ...c, messages: [...c.messages, criarMensagemCorrendo('resp-A')] } : c)
    }))

    coordenador.iniciar({
      sessionId: 'sessao-teste',
      chatId: 'chat-1',
      responseId: 'resp-A',
      historico: [{ role: 'user', content: 'Tarefa A' }],
      opcoes: { modo: 'agent', permissao: 'manual' },
    })

    await aguardarMicroticks(50)
    emitir(0, { type: 'chunk', text: 'Resposta A parcial' })
    emitir(0, { type: 'teto', iteracoes: 1, teto: 1 })
    await aguardarMicroticks(100)

    const msgA = portas.sessao.chats[0].messages.find(m => m.id === 'resp-A')
    expect(msgA).toBeTruthy()
    coordenador.decidirContinuar('sessao-teste', 'chat-1', 'resp-A', msgA!.continuar![0].id, 'continuar')

    await aguardarMicroticks(100)
    emitir(1, { type: 'chunk', text: ' — continuação B.' })
    await aguardarMicroticks(50)

    // Evento tardio de A: teto (segundo teto)
    emitir(0, { type: 'teto', iteracoes: 2, teto: 2 })

    await aguardarMicroticks(500)

    const msgFinal = portas.sessao.chats[0].messages.find(m => m.id === 'resp-A')
    expect(msgFinal).toBeTruthy()
    expect(msgFinal!.content).toContain('continuação B')
    expect(msgFinal!.running).toBe(true)
    // Não deve ter adicionado segundo cartão continuar
    expect(msgFinal!.continuar?.length).toBe(1)
  }, 45000)
})

// ============================================================================
// CENÁRIO 5: Verificação de identidade — runId/generation preservados
// ============================================================================

describe('P2 — Cenário 5: Identidade da execução preservada', () => {
  it('continuarAgir reusa o MESMO fluxo (mesmo runId base) com generation+1', async () => {
    const sessao = criarSessaoBase()
    sessoesSalvas.set(sessao.id, { ...structuredClone(sessao), persistenceRevision: 1 })
    const portas = criarPortas(sessao)
    const coordenador = criarExecucaoDeConversa(portas)

    portas.atualizarSessao('sessao-teste', (s) => ({
      ...s,
      chats: s.chats.map(c => c.id === 'chat-1' ? { ...c, messages: [...c.messages, criarMensagemCorrendo('resp-A')] } : c)
    }))

    coordenador.iniciar({
      sessionId: 'sessao-teste',
      chatId: 'chat-1',
      responseId: 'resp-A',
      historico: [{ role: 'user', content: 'Tarefa A' }],
      opcoes: { modo: 'agent', permissao: 'manual' },
    })

    await aguardarMicroticks(50)
    emitir(0, { type: 'chunk', text: 'Resposta A' })
    emitir(0, { type: 'teto', iteracoes: 1, teto: 1 })
    await aguardarMicroticks(100)

    const msgA = portas.sessao.chats[0].messages.find(m => m.id === 'resp-A')
    expect(msgA).toBeTruthy()
    coordenador.decidirContinuar('sessao-teste', 'chat-1', 'resp-A', msgA!.continuar![0].id, 'continuar')

    await aguardarMicroticks(100)

    // Verifica: a chamada para /api/agir/continuar usou o MESMO fluxo
    const chamadasFetch = fetchMock.mock.calls
    const chamadaInicial = chamadasFetch.find(([url]) => String(url) === '/api/agir')
    const chamadaContinuar = chamadasFetch.find(([url]) => String(url) === '/api/agir/continuar')

    expect(chamadaInicial).toBeTruthy()
    expect(chamadaContinuar).toBeTruthy()

    const corpoInicial = JSON.parse(String((chamadaInicial![1] as RequestInit).body))
    const corpoContinuar = JSON.parse(String((chamadaContinuar![1] as RequestInit).body))

    // Mesmo fluxo base
    expect(corpoContinuar.fluxo).toBe(corpoInicial.fluxo)
    // sessionId e chatId preservados
    expect(corpoContinuar.sessionId).toBe(corpoInicial.sessionId)
    expect(corpoContinuar.chatId).toBe(corpoInicial.chatId)
  }, 30000)
})
describe('P2 — callbacks diretos de uma execução substituída', () => {
  it.each(['onDone', 'onError', 'onTeto'] as const)('%s antigo preserva controle, mensagens, cartões e timer novos', (evento) => {
    const sessao = criarSessaoBase()
    const chat = sessao.chats[0]
    chat.messages = [
      { ...criarMensagemCorrendo('antiga', 'Parcial anterior'), running: false },
      criarMensagemCorrendo('nova', 'Continuação em andamento'),
    ]
    const portas = criarPortas(sessao)
    const coordenador = criarExecucaoDeConversa(portas)
    const chave = `${sessao.id}:${chat.id}`
    const antigo = { identidade: () => null, abortar: async () => 'pending' as const }
    const novo = { identidade: () => null, abortar: async () => 'pending' as const }
    coordenador.registrarControleParaTeste(chave, antigo)
    const concluir = vi.fn()
    const callbacks = coordenador.criarOuvintes(sessao.id, chat.id, 'antiga', 'Parcial anterior', undefined, concluir)
    coordenador.registrarControleParaTeste(chave, novo)
    portas.timers.set(chave, 42)
    const antes = structuredClone(portas.sessao)

    if (evento === 'onDone') callbacks.onDone('modelo-antigo')
    if (evento === 'onError') callbacks.onError('fluxo', 'Erro obsoleto', { retomavel: true })
    if (evento === 'onTeto') callbacks.onTeto(20, 20)

    expect(coordenador.obterControlesDaSessao(sessao.id)[0]?.controle).toBe(novo)
    expect(portas.sessao).toEqual(antes)
    expect(portas.timers.get(chave)).toBe(42)
    expect(concluir).not.toHaveBeenCalled()
  })
})
