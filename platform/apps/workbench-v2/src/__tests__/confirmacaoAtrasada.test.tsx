// ============================================================================
// P2 — Parar/Continuar com confirmação pendente: testes de integração via UI
// Executa cenários reais pela interface (App) com rede simulada controlável.
// ============================================================================
import { render, screen, waitFor, fireEvent, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi, afterEach } from 'vitest'
import App from '../App'
import type { Session } from '../types'
import { resumeSessionPersistence } from '../services/sessions/sessionWriteQueue'

// Mock TerminalPanel para evitar xterm em jsdom (canvas.getContext não implementado)
// Segue o padrão de App.test.tsx: captura props mas não monta o componente real.
vi.mock('../components/TerminalPanel', () => ({
  TerminalPanel: (props: { visible: boolean; sessionId: string; workspace?: string | null }) => {
    return null
  },
}))

// Helpers de fixture
let fios: ReadableStreamDefaultController<Uint8Array>[] = []
let sessoesSalvas = new Map<string, Session>()
let sessoesSalvasSnapshot: Session[] = []
let fetchMock: ReturnType<typeof vi.fn>

const originalFetch = globalThis.fetch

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

function criarSessaoTeste(overrides: Partial<Session> = {}): Session {
  return {
    id: 'sessao-teste',
    title: 'Sessão Teste',
    workspace: 'sessions',
    workspacePath: '~/dev/sessions',
    section: 'today',
    status: 'completed',
    updated: '32 min',
    diffAdded: 96,
    diffRemoved: 12,
    branch: 'single-pane',
    provider: 'local',
    createdSeq: 50,
    updatedSeq: 52,
    mainChatId: 'chat-1',
    chats: [
      { id: 'chat-1', title: 'Chat Principal', status: 'completed', messages: [] },
    ],
    ...overrides,
  }
}

beforeEach(() => {
  window.localStorage.clear()
  fios = []
  sessoesSalvas = new Map()
  const sessao = criarSessaoTeste()
  const salva = { ...structuredClone(sessao), persistenceRevision: 1 }
  sessoesSalvas.set(salva.id, salva)
  resumeSessionPersistence(salva)
  sessoesSalvasSnapshot = [...sessoesSalvas.values()]

  fetchMock = vi.fn()
  globalThis.fetch = fetchMock
})

afterEach(() => {
  globalThis.fetch = originalFetch
  fetchMock.mockReset()
})

async function renderizarESelecionarSessao(): Promise<void> {
  const user = userEvent.setup()
  render(<App initialSessionSnapshot={sessoesSalvasSnapshot} />)
  // Aguarda hidratação
  await waitFor(() => expect(screen.getByRole('textbox', { name: 'Mensagem para o agente' })).toBeInTheDocument(), { timeout: 5000 })
  // Seleciona explicitamente a sessão de teste (pelo título) para ativar refs de navegação
  const linha = Array.from(document.querySelectorAll<HTMLElement>('.session-row .session-title-text'))
    .find((element) => element.textContent === 'Sessão Teste')
    ?.closest<HTMLElement>('.session-row')
  if (linha) await user.click(linha)
  await waitFor(() => expect(screen.getByRole('textbox', { name: 'Mensagem para o agente' })).toBeInTheDocument(), { timeout: 3000 })
}

async function enviarMensagem(user: ReturnType<typeof userEvent.setup>, texto: string): Promise<void> {
  const textbox = screen.getByRole('textbox', { name: 'Mensagem para o agente' })
  // userEvent.type funciona corretamente para componentes controlados em jsdom (como em App.test.tsx)
  await user.type(textbox, texto)
  // Aguarda o botão "Enviar mensagem" ficar habilitado (indica que o estado hasSendableContent mudou)
  await waitFor(() => expect(screen.getByRole('button', { name: 'Enviar mensagem' })).not.toBeDisabled(), { timeout: 5000 })
  // Clica no botão "Enviar mensagem" (form submit via button click)
  await user.click(screen.getByRole('button', { name: 'Enviar mensagem' }))
  // Aguarda o botão Parar execução aparecer (pode demorar um pouco devido a operações assíncronas)
  await waitFor(() => expect(screen.getByRole('button', { name: 'Parar execução' })).toBeInTheDocument(), { timeout: 15000 })
}

async function clicarParar(user: ReturnType<typeof userEvent.setup>): Promise<void> {
  await user.click(screen.getByRole('button', { name: 'Parar execução' }))
}
describe('P2 — Cenário 2: Cartão Continuar anterior + Parar pendente', () => {
  let cancelarPromise: Promise<{ status: string }>
  let cancelarResolve: (value: { status: string }) => void
  beforeEach(() => {
    cancelarPromise = new Promise(resolve => { cancelarResolve = resolve })
    fetchMock.mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url === '/api/agir/instruction') return Promise.resolve(new Response(JSON.stringify({ token: 'human-fixture' }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
      if (url === '/api/agir/mode' || url === '/api/agir/permission') return Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
      if (url === '/fs/workspace') return Promise.resolve(new Response(null, { status: 404 }))
      if (url.startsWith('/api/sessions/checkpoint')) return Promise.resolve(new Response(null, { status: 404 }))
      if (url.startsWith('/api/explorer/')) return Promise.resolve(new Response(null, { status: 404 }))
      if (url === '/api/sessions') return Promise.resolve(responderPersistencia(init))
      if (url === '/api/agir/cancel') {
        const pedido = JSON.parse(String(init?.body))
        if (pedido.generation === 2) return Promise.resolve(Response.json({ status: 'cancelled' }))
        return cancelarPromise.then(status => new Response(JSON.stringify(status), { status: 200, headers: { 'Content-Type': 'application/json' } }))
      }
      if (url === '/api/agir') {
        return Promise.resolve(new Response(abrirFioManual(), { status: 200, headers: { 'Content-Type': 'text/event-stream', 'X-Agir-Run-Id': `run-${fios.length}-fixture`, 'X-Agir-Generation': '1' } }))
      }
      if (url === '/api/agir/continuar') {
        return Promise.resolve(new Response(abrirFioManual(), { status: 200, headers: { 'Content-Type': 'text/event-stream', 'X-Agir-Run-Id': `run-cont-${fios.length}-fixture`, 'X-Agir-Generation': '2' } }))
      }
      throw new Error(`fetch inesperado: ${url}`)
    })
  })

  it.each(['cancelled', 'cancelled_with_effects', 'pending'])('a continuação permanece ativa após resposta tardia %s', async (status) => {
    const user = userEvent.setup()
    await renderizarESelecionarSessao()

    // ============================================================================
    // FASE 1: Preparar resposta anterior com cartão Continuar (execução A)
    // ============================================================================
    await enviarMensagem(user, 'Tarefa inicial')
    emitir(0, { type: 'chunk', text: 'Resposta inicial longa...' })
    emitir(0, { type: 'teto', iteracoes: 1, teto: 1 })
    await waitFor(() => expect(document.querySelector('.chat-continue-card button[aria-label="Continuar"]')).not.toBeNull(), { timeout: 5000 })

    // ============================================================================
    // FASE 2: Iniciar execução B (nova mensagem) - mesma bolha/chat, NOVA identidade
    // ============================================================================
    const textboxFase2 = screen.getByRole('textbox', { name: 'Mensagem para o agente' })
    await user.type(textboxFase2, 'Tarefa B')
    await waitFor(() => expect(screen.getByRole('button', { name: 'Enviar mensagem' })).not.toBeDisabled(), { timeout: 5000 })
    await user.click(screen.getByRole('button', { name: 'Enviar mensagem' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Parar execução' })).toBeInTheDocument(), { timeout: 5000 })
    expect(fios).toHaveLength(2) // Run A (teto) + Run B

    // ============================================================================
    // FASE 3: Clicar Parar na execução B — fica PENDENTE
    // ============================================================================
    const pedidosDeParada = () => fetchMock.mock.calls
      .filter(([url]) => url === '/api/agir/cancel')
      .map(([, init]) => JSON.parse(String(init?.body)))
    await clicarParar(user)
    await waitFor(() => expect(pedidosDeParada()).toHaveLength(1))
    expect(pedidosDeParada()[0]).toMatchObject({ runId: 'run-2-fixture', generation: 1 })
    expect(fios).toHaveLength(2)
    await user.click(screen.getByRole('button', { name: /^Continuar$/ }))
    await waitFor(() => expect(fios).toHaveLength(3))
    emitir(2, { type: 'chunk', text: 'ANTES_ACK' })
    await screen.findByText(/ANTES_ACK/)

    await act(async () => { cancelarResolve({ status }); await cancelarPromise })
    expect(screen.getByRole('button', { name: 'Parar execução' })).toBeInTheDocument()
    emitir(2, { type: 'chunk', text: 'DEPOIS_ACK' })
    await screen.findByText(/ANTES_ACKDEPOIS_ACK/)
    expect(document.querySelector('.chat-continue-card')).toBeInTheDocument()

    await clicarParar(user)
    await waitFor(() => expect(pedidosDeParada()).toHaveLength(2))
    expect(pedidosDeParada()[1]).toMatchObject({ runId: 'run-cont-3-fixture', generation: 2 })
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Parar execução' })).not.toBeInTheDocument())
    expect(screen.getByText(/ANTES_ACKDEPOIS_ACK/)).toBeInTheDocument()
  }, 30000)
})
