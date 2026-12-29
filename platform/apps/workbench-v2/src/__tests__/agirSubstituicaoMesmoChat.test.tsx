// ============================================================================
// Substituição no MESMO chat — a execução antiga (A) foi substituída pela
// continuação (B) depois de um teto; um evento FINAL tardio de A não pode
// remover o controle de B do registro nem sobrescrever a resposta de B.
// Parar continua cancelando B.
// ============================================================================
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { testSessions } from './fixtures/sessions'
import type { Session } from '../types'
import { resumeSessionPersistence } from '../services/sessions/sessionWriteQueue'

let fios: ReadableStreamDefaultController<Uint8Array>[] = []
let sessoesSalvas = new Map<string, Session>()
let sessoesSalvasSnapshot: Session[] = []

/** Fixture da fronteira HTTP: a fila de persistência real valida o ACK e CAS. */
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

const frameSSE = (payload: object): Uint8Array =>
  new TextEncoder().encode(`data: ${JSON.stringify(payload)}\n\n`)

function abrirFioManual(): ReadableStream<Uint8Array> {
  return new ReadableStream<Uint8Array>({
    start(controller) { fios.push(controller) },
  })
}

const emitir = (indice: number, payload: object): void => {
  const controle = fios[indice]
  if (!controle) throw new Error(`Fio ${indice} não foi aberto pelo transporte`)
  controle.enqueue(frameSSE(payload))
}

beforeEach(() => {
  window.localStorage.clear()
  fios = []
  sessoesSalvas = new Map()
  for (const sessao of testSessions) {
    const salva = { ...structuredClone(sessao), persistenceRevision: 1 }
    sessoesSalvas.set(sessao.id, salva)
    resumeSessionPersistence(salva)
  }
  sessoesSalvasSnapshot = [...sessoesSalvas.values()]
  vi.spyOn(globalThis, 'fetch').mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    if (url === '/api/agir/instruction') return Promise.resolve(new Response(JSON.stringify({ token: 'human-fixture' }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
    if (url === '/api/agir/mode' || url === '/api/agir/permission') return Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
    if (url === '/fs/workspace') return Promise.resolve(new Response(null, { status: 404 }))
    if (url.startsWith('/api/sessions/checkpoint')) return Promise.resolve(new Response(null, { status: 404 }))
    if (url.startsWith('/api/explorer/')) return Promise.resolve(new Response(null, { status: 404 }))
    if (url === '/api/sessions') return Promise.resolve(responderPersistencia(init))
    if (url === '/api/agir/cancel') {
      try { fios.at(-1)?.close() } catch { /* fio já terminou */ }
      return Promise.resolve(new Response(JSON.stringify({ status: 'cancelled' }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
    }
    if (url === '/api/agir') {
      // Run A — o transporte fica aberto até o teste empurrar frames.
      return Promise.resolve(new Response(abrirFioManual(), { status: 200, headers: { 'Content-Type': 'text/event-stream', 'X-Agir-Run-Id': 'run-A-fixture', 'X-Agir-Generation': '1' } }))
    }
    if (url === '/api/agir/continuar') {
      // Run B — a continuação no mesmo fluxo, mesma bolha.
      return Promise.resolve(new Response(abrirFioManual(), { status: 200, headers: { 'Content-Type': 'text/event-stream', 'X-Agir-Run-Id': 'run-B-fixture', 'X-Agir-Generation': '2' } }))
    }
    throw new Error(`fetch inesperado no teste: ${url}`)
  })
})

async function renderizarESSelecionarS3(): Promise<void> {
  render(<App initialSessionSnapshot={sessoesSalvasSnapshot} />)
  const linha = Array.from(document.querySelectorAll<HTMLElement>('.session-row .session-title-text'))
    .find((element) => element.textContent === 'Ajustar layout single-pane')
    ?.closest<HTMLElement>('.session-row')
  if (!linha) throw new Error('Linha da sessão de teste não encontrada')
  await userEvent.setup().click(linha)
}

describe('A substituída por B no mesmo chat (transporte controlável)', () => {
  it.each([
    { eventoA: { type: 'done', model: 'stub-A' }, rotuloA: 'conclusão' },
    { eventoA: { type: 'error', code: 'resposta', message: 'falha tardia simulada de A' }, rotuloA: 'erro' },
    { eventoA: { type: 'teto', iteracoes: 2, teto: 2 }, rotuloA: 'teto' },
  ])('$rotuloA tardio de A não remove B nem sobrescreve a resposta de B (Parar ainda cancela B)', async ({ eventoA }) => {
    const user = userEvent.setup()
    await renderizarESSelecionarS3()
    await user.type(screen.getByRole('textbox', { name: 'Mensagem para o agente' }), 'Tarefa A')
    await user.click(screen.getByRole('button', { name: 'Enviar mensagem' }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Parar execução' })).toBeInTheDocument(), { timeout: 4000 })
    expect(fios).toHaveLength(1) // A registrada

    // A entrega um pedaço e atinge o TETO — B nasce depois da pausa.
    emitir(0, { type: 'chunk', text: 'resposta de A para retomar' })
    emitir(0, { type: 'teto', iteracoes: 1, teto: 1 })
    await waitFor(() => expect(document.querySelector('.chat-continue-card button[aria-label="Continuar"]')).not.toBeNull(), { timeout: 4000 })
    await user.click(document.querySelector<HTMLElement>('.chat-continue-card button[aria-label="Continuar"]')!)

    // B abriu no mesmo chat / mesma bolha.
    await waitFor(() => expect(fios).toHaveLength(2), { timeout: 4000 })
    emitir(1, { type: 'chunk', text: ' — continuação de B.' })
    await waitFor(() => expect(screen.getByText(/continuação de B/)).toBeInTheDocument(), { timeout: 3000 })

    // Somente AGORA o evento FINAL de A chega.
    emitir(0, eventoA as { type: string })

    // B preserva a resposta...
    await new Promise((resolve) => setTimeout(resolve, 700))
    expect(screen.queryByText(/falha tardia simulada de A/)).toBeNull()
    expect(screen.getByText(/continuação de B/)).toBeInTheDocument()
    // ...e continua em voo (bolha ainda correndo, Parar visível).
    expect(screen.getByRole('button', { name: 'Parar execução' })).toBeInTheDocument()
    // A bolha não deve constar concluída nem com erro de A.
    expect(screen.queryByText('Trabalhando')).not.toBeNull()

    // Parar deve cancelar B (e não um fantasma de A).
    await user.click(screen.getByRole('button', { name: 'Parar execução' }))
    const chamadas = vi.mocked(globalThis.fetch).mock.calls
    const cancelamento = chamadas.find(([url]) => String(url) === '/api/agir/cancel')
    expect(cancelamento, 'Parar precisa acionar /api/agir/cancel').toBeTruthy()
    const corpo = JSON.parse(String((cancelamento?.[1] as RequestInit).body)) as { runId?: string; generation?: number }
    expect(corpo).toMatchObject({ runId: 'run-B-fixture', generation: 2 })
  }, 45000)
})
