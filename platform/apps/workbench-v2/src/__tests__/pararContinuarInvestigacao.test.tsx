// ============================================================================
// P2 (Entrega 2 da spec do saneamento) — investigação de Parar e Continuar
// com cancelamento pendente. SOMENTE provas: nenhum comportamento do produto
// é alterado aqui. Transporte SSE controlado; provider não é exercido.
//
// Nota de correção: a corrida aqui reproduzida foi CORRIGIDA (o ACK antigo
// não encerra mais a bolha/registro da execução nova C — a identidade da
// execução rege o efeito). Estas jornadas documentam o comportamento
// corrigido. A prova da base (comportamento anterior) está preservada em
// arena@f51c7ac e em saneamento-arquitetural-2026-12-10/reports/P2-*.md.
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
let cancelamentos: Array<{ resolve: (resposta: Response) => void; body: Record<string, unknown> }> = []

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

const liberarCancelamento = (indice: number, status: 'cancelled' | 'cancelled_with_effects' | 'already_terminal' | 'pending'): void => {
  const pedido = cancelamentos[indice]
  if (!pedido) throw new Error(`Cancelamento ${indice} não foi solicitado`)
  pedido.resolve(new Response(JSON.stringify({ status }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
}

function snapshotComCartaoAntigo(): Session[] {
  const base = structuredClone(testSessions)
  const s3 = base.find((sessao) => sessao.id === 's3')
  if (!s3) throw new Error('Fixture s3 não encontrada')
  const principal = s3.chats.find((chat) => chat.id === 's3-main')
  if (!principal) throw new Error('Chat principal de s3 não encontrado')
  principal.status = 'completed'
  principal.messages = [
    { id: 'p2-u1', role: 'user', content: 'Pergunta antiga', time: 'Ontem' },
    {
      id: 'p2-a1', role: 'assistant', content: 'Resposta longa antiga', time: 'Ontem', model: 'GPT-5 mini',
      continuar: [{ id: 'cont-p2', status: 'aguardando', iteracoes: 25, teto: 25, ordem: 1 }],
    },
  ]
  s3.status = 'completed'
  return base
}

beforeEach(() => {
  window.localStorage.clear()
  fios = []
  cancelamentos = []
  sessoesSalvas = new Map()
  for (const sessao of snapshotComCartaoAntigo()) {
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
      // Cancelamento SUSPENSO de propósito: o teste libera quando quiser.
      return new Promise<Response>((resolve) => {
        cancelamentos.push({ resolve, body: JSON.parse(String(init?.body)) as Record<string, unknown> })
      })
    }
    if (url === '/api/agir') {
      // Execução B — transporte fica aberto até o teste empurrar frames.
      return Promise.resolve(new Response(abrirFioManual(), { status: 200, headers: { 'Content-Type': 'text/event-stream', 'X-Agir-Run-Id': 'run-B-fixture', 'X-Agir-Generation': '2' } }))
    }
    if (url === '/api/agir/continuar') {
      // Execução C — continuação do cartão antigo no MESMO chat/bolha.
      return Promise.resolve(new Response(abrirFioManual(), { status: 200, headers: { 'Content-Type': 'text/event-stream', 'X-Agir-Run-Id': 'run-C-fixture', 'X-Agir-Generation': '3' } }))
    }
    throw new Error(`fetch inesperado no teste: ${url}`)
  })
})

async function renderizarES3(): Promise<void> {
  render(<App initialSessionSnapshot={sessoesSalvasSnapshot} />)
  const linha = Array.from(document.querySelectorAll<HTMLElement>('.session-row .session-title-text'))
    .find((element) => element.textContent === 'Ajustar layout single-pane')
    ?.closest<HTMLElement>('.session-row')
  if (!linha) throw new Error('Linha da sessão de teste não encontrada')
  await userEvent.setup().click(linha)
}

const esperarParar = async (): Promise<void> => {
  await waitFor(() => expect(screen.getByRole('button', { name: 'Parar execução' })).toBeInTheDocument(), { timeout: 5000 })
}

const cliqueContinuarDoCartaoAntigo = async (): Promise<void> => {
  const botao = document.querySelector<HTMLElement>('.chat-continue-card button[aria-label="Continuar"]')
  if (!botao) throw new Error('Cartão antigo "Continuar" não está disponível')
  await userEvent.setup().click(botao)
}

describe('P2 — item 1: compositor com Parar pendente', () => {
  it('com a resposta do servidor SUSPENSA, Enter e o botão não iniciam outra execução; depois de pending, nada muda e o rascunho fica', async () => {
    const user = userEvent.setup()
    await renderizarES3()
    const campo = screen.getByRole('textbox', { name: 'Mensagem para o agente' })
    await user.type(campo, 'Tarefa P2-1')
    const chamadasAntes = vi.mocked(globalThis.fetch).mock.calls.filter(([url]) => String(url) === '/api/agir').length
    await user.click(screen.getByRole('button', { name: 'Enviar mensagem' }))
    await esperarParar()
    expect(fios).toHaveLength(1)

    // Parar com a resposta do servidor suspensa (nada chega ainda).
    await user.click(screen.getByRole('button', { name: 'Parar execução' }))
    expect(cancelamentos).toHaveLength(1)
    expect(cancelamentos[0].body).toEqual(expect.objectContaining({
      sessionId: 's3', chatId: 's3-main', runId: 'run-B-fixture', generation: 2,
    }))

    // Enquanto o cancelamento está no ar, o compositor não pode enviar.
    await user.type(campo, ' rascunho pós-Parar{Enter}')
    expect((campo as HTMLTextAreaElement).value).toContain('rascunho pós-Parar')
    expect(vi.mocked(globalThis.fetch).mock.calls.filter(([url]) => String(url) === '/api/agir')).toHaveLength(chamadasAntes + 1)
    expect(screen.getByRole('button', { name: 'Parar execução' })).toBeInTheDocument()

    // O servidor responde "pending" (não cancelou agora): a pendência fica visível.
    liberarCancelamento(0, 'pending')
    expect(await screen.findByText(/confirmação pendente/i)).toBeInTheDocument()
    // Chat continua working; a bolha de B não é encerrada; o controle continua registrado.
    expect(screen.getByRole('button', { name: 'Parar execução' })).toBeInTheDocument()
    // Mesmo com o pending em tela, o compositor segue bloqueado.
    await user.type(campo, ' ainda mais{Enter}')
    expect(vi.mocked(globalThis.fetch).mock.calls.filter(([url]) => String(url) === '/api/agir')).toHaveLength(chamadasAntes + 1)
    expect((campo as HTMLTextAreaElement).value).toContain('ainda mais')
  }, 45000)
})

describe('P2 — item 2: Continuar no cartão antigo com Parar pendente', () => {
  it('controle: liberando o cancelamento de B ANTES do Continuar — C registra e Parar cancela C (corpo com identidade de C)', async () => {
    const user = userEvent.setup()
    await renderizarES3()
    await user.type(screen.getByRole('textbox', { name: 'Mensagem para o agente' }), 'Nova tarefa P2-2a')
    await user.click(screen.getByRole('button', { name: 'Enviar mensagem' }))
    await esperarParar()

    // B terminou por conta própria (frame final processado) antes de qualquer Parar.
    emitir(0, { type: 'done', model: 'stub-B' })
    await waitFor(() => expect(screen.getByRole('button', { name: 'Enviar mensagem' })).toBeInTheDocument(), { timeout: 5000 })

    // Cartão antigo continua acionável; C nasce limpa.
    await cliqueContinuarDoCartaoAntigo()
    await waitFor(() => expect(fios).toHaveLength(2), { timeout: 5000 })
    expect(cancelamentos).toHaveLength(0) // B terminou sozinho: nenhum cancelamento foi pedido

    emitir(1, { type: 'chunk', text: ' — trecho exclusivo de C na bolha antiga.' })
    expect(await screen.findByText(/trecho exclusivo de C/)).toBeInTheDocument()

    // Parar em C funciona e o corpo carrega a identidade de C.
    await esperarParar()
    await user.click(screen.getByRole('button', { name: 'Parar execução' }))
    expect(cancelamentos).toHaveLength(1)
    expect(cancelamentos[0].body).toEqual(expect.objectContaining({ runId: 'run-C-fixture', generation: 3 }))
    liberarCancelamento(0, 'cancelled')
  }, 45000)

  it('rodada cancelled: C registrada ANTES do ACK de B; o ACK conclui SOMENTE o que era de B e C sobrevive acionável', async () => {
    const user = userEvent.setup()
    await renderizarES3()
    const campo = screen.getByRole('textbox', { name: 'Mensagem para o agente' })
    await user.type(campo, 'Nova tarefa P2-2b')
    await user.click(screen.getByRole('button', { name: 'Enviar mensagem' }))
    await esperarParar()

    // Parar com ACK suspenso.
    await user.click(screen.getByRole('button', { name: 'Parar execução' }))
    expect(cancelamentos).toHaveLength(1)

    // Continuar no cartão antigo durante a pendência: C registra (mesma runKey).
    await cliqueContinuarDoCartaoAntigo()
    await waitFor(() => expect(fios).toHaveLength(2), { timeout: 5000 })
    expect(cancelamentos).toHaveLength(1) // abortar de C reutilizou a promessa em voo de B — uma única ida à rede

    // C começa a escrever na bolha antiga.
    emitir(1, { type: 'chunk', text: ' — primeiro trecho de C antes do ACK de B.' })
    expect(await screen.findByText(/primeiro trecho de C/)).toBeInTheDocument()

    // SERVIDOR RESPONDE ao Parar de B: cancelled.
    liberarCancelamento(0, 'cancelled')

    // O ACK conclui SOMENTE o que era de B; C segue viva e visível ao registro.
    expect(await screen.findByText('Execução interrompida antes da resposta. Envie uma nova mensagem para continuar.')).toBeInTheDocument()
    expect(screen.getByText(/primeiro trecho de C/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Parar execução' })).toBeInTheDocument()

    // C continua escrevendo na bolha antiga.
    emitir(1, { type: 'chunk', text: ' — segundo trecho de C que DEVE aparecer.' })
    expect(await screen.findByText(/segundo trecho de C/)).toBeInTheDocument()

    // Parar alcança C: novo cancelamento com a identidade de C.
    await user.click(screen.getByRole('button', { name: 'Parar execução' }))
    expect(cancelamentos).toHaveLength(2)
    expect(cancelamentos[1].body).toEqual(expect.objectContaining({ runId: 'run-C-fixture', generation: 3 }))
    liberarCancelamento(1, 'cancelled')
    await waitFor(() => expect(screen.getByRole('button', { name: 'Enviar mensagem' })).toBeInTheDocument(), { timeout: 5000 })
  }, 45000)

  it('rodada cancelled_with_effects: C registrada durante o pending; o ACK carimba efeitos SOMENTE na bolha de B; C segue acionável', async () => {
    const user = userEvent.setup()
    await renderizarES3()
    await user.type(screen.getByRole('textbox', { name: 'Mensagem para o agente' }), 'Nova tarefa P2-2c')
    await user.click(screen.getByRole('button', { name: 'Enviar mensagem' }))
    await esperarParar()
    await user.click(screen.getByRole('button', { name: 'Parar execução' }))
    expect(cancelamentos).toHaveLength(1)

    await cliqueContinuarDoCartaoAntigo()
    await waitFor(() => expect(fios).toHaveLength(2), { timeout: 5000 })
    emitir(1, { type: 'chunk', text: ' — trecho parcial de C com efeitos pendentes.' })
    expect(await screen.findByText(/trecho parcial de C/)).toBeInTheDocument()

    liberarCancelamento(0, 'cancelled_with_effects')
    // Alerta de efeitos chega para o dono…
    expect((await screen.findAllByText(/alterações podem ter sido concluídas/i)).length).toBeGreaterThan(0)
    // …os trechos seguintes de C APARECEM (a bolha de C não foi encerrada pelo ACK de B):
    emitir(1, { type: 'chunk', text: ' — C seguindo depois do ACK com efeitos.' })
    expect(await screen.findByText(/C seguindo depois do ACK/)).toBeInTheDocument()
    // O carimbo de efeitos foi para a bolha de B, não para a de C:
    const bolhaC = screen.getByText(/C seguindo depois do ACK/).closest('.message, [class*="message"]')
    expect(bolhaC?.textContent ?? '').not.toContain('alterações podem ter sido concluídas')
    // C segue viva e o registro a conhece.
    expect(screen.getByRole('button', { name: 'Parar execução' })).toBeInTheDocument()
    expect(cancelamentos).toHaveLength(1)
  }, 45000)
})

describe('P2 — item 3: cancelamento compartilhado (o cliente reutiliza a promessa em voo)', () => {
  it('clicar Parar duas vezes com o primeiro no ar produz UMA única chamada de rede com a identidade de B', async () => {
    const user = userEvent.setup()
    await renderizarES3()
    await user.type(screen.getByRole('textbox', { name: 'Mensagem para o agente' }), 'Tarefa P2-3')
    await user.click(screen.getByRole('button', { name: 'Enviar mensagem' }))
    await esperarParar()

    // Sair do campo e clicar Parar duas vezes (segundo clique chega enquanto o primeiro está no ar).
    await user.click(screen.getByRole('button', { name: 'Parar execução' }))
    await user.click(screen.getByRole('button', { name: 'Parar execução' }))
    expect(cancelamentos).toHaveLength(1)
    expect(cancelamentos[0].body).toEqual(expect.objectContaining({
      fluxo: expect.stringMatching(/^s3:s3-main:/),
      sessionId: 's3', chatId: 's3-main', runId: 'run-B-fixture', generation: 2,
    }))
    liberarCancelamento(0, 'cancelled')
  }, 45000)
})
