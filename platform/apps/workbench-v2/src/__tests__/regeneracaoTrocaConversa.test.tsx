// ============================================================================
// T10 (final) — regeneração × troca de conversa (SPEC §T10, "Lacuna"):
//   1. com a confirmação de reenvio AINDA PENDENTE, trocar de sessão e aceitar
//      tarde: nenhum transporte começa, nenhuma resposta é alterada, a tarefa
//      anterior preservada.
//   2. iniciada a regeneração em A, abrir B e concluir A: só A recebe o
//      resultado — e A mantém a projeção inclusive após F5 (remonte).
// Tarefa sintética com anexo local e recibo mediado (“anexo sintético com
// recibo” — cobre o reenvio mediado).
// ============================================================================
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import type { ChatMessage, Session } from '../types'
import { resumeSessionPersistence } from '../services/sessions/sessionWriteQueue'

const { confirmar, pedir, pedirTexto, avisar } = vi.hoisted(() => ({
  confirmar: vi.fn(), pedir: vi.fn(), pedirTexto: vi.fn(), avisar: vi.fn(),
}))
vi.mock('../shell/portaDialogos', () => ({
  portaDialogos: () => ({ confirmar, pedir, avisar, pedirTexto, aberto: () => false, dispose: () => undefined }),
}))

const anexoSynth = {
  id: 'a-synth', artifactId: 'art-synth-1', name: 'contrato.pdf', kind: 'local' as const,
  bytes: 2048, estado: 'pronto' as const, envioModelo: 'enviado' as const, modalidade: 'arquivo' as const,
}

const tarefaMediada: ChatMessage = {
  id: 'reg-u1',
  role: 'user',
  content: 'Leia o contrato anexo e resuma os prazos.',
  time: '10:00',
  attachments: [anexoSynth],
  resultadosMediados: [{
    runId: 'run-med-1',
    tentativaId: 'tent-1',
    estado: 'envio-possivel',
    destino: { providerId: 'openai', modelId: 'gpt-5' },
    representacoes: [{ acao: 'ler', artifactId: 'art-synth-1', nome: 'contrato.pdf', representacao: 'texto-pdf' }],
  }],
}
const respostaOriginal: ChatMessage = {
  id: 'reg-a1', role: 'assistant', content: 'Resposta original a ser regenerada.', time: '10:01', model: 'GPT-5',
}
const sessaoA: Session = {
  id: 'regA', title: 'Revisar anexo sintético', workspace: 'contrato', workspacePath: '~/dev/contrato',
  section: 'today', createdSeq: 90, updatedSeq: 90, provider: 'copilot', status: 'completed', updated: 'agora',
  diffAdded: 0, diffRemoved: 0, branch: 'contrato',
  chats: [{ id: 'regA-main', title: 'Contrato', status: 'completed', messages: [
    { id: 'reg-contexto', role: 'assistant', content: '  Contexto da origem.  ', time: '09:59' },
    tarefaMediada,
    respostaOriginal,
    { id: 'reg-posterior', role: 'user', content: 'Mensagem posterior ao alvo.', time: '10:02' },
  ] }],
  mainChatId: 'regA-main',
}
const sessaoB: Session = {
  id: 'regB', title: 'Anotar ideias rápidas', workspace: 'notas', workspacePath: '~/dev/notas',
  section: 'today', createdSeq: 80, updatedSeq: 80, provider: 'local', status: 'completed', updated: 'agora',
  diffAdded: 0, diffRemoved: 0, branch: 'notas',
  chats: [{ id: 'regB-main', title: 'Ideias', status: 'completed', messages: [
    { id: 'regB-u1', role: 'user', content: 'Anotar as ideias desta reunião.', time: '09:00' },
    { id: 'regB-a1', role: 'assistant', content: 'Ideias anotadas na conversa.', time: '09:01', model: 'GPT-5 mini' },
  ] }],
  mainChatId: 'regB-main',
}
const fixturesDeRegeneracao = [sessaoA, sessaoB]

let historicos: unknown[]
let fios: Array<ReadableStreamDefaultController<Uint8Array>> = []
let sessoesSalvas = new Map<string, Session>()
let snapshot: Session[] = []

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

beforeEach(() => {
  window.localStorage.clear()
  fios = []
  historicos = []
  confirmar.mockReset()
  pedir.mockReset()
  sessoesSalvas = new Map()
  for (const sessao of fixturesDeRegeneracao) {
    const salva = { ...structuredClone(sessao), persistenceRevision: 1 }
    sessoesSalvas.set(sessao.id, salva)
    resumeSessionPersistence(salva)
  }
  snapshot = [...sessoesSalvas.values()]
  vi.spyOn(globalThis, 'fetch').mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    if (url === '/api/agir/instruction') return Promise.resolve(new Response(JSON.stringify({ token: 'human-fixture' }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
    if (url === '/api/agir/mode' || url === '/api/agir/permission') return Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
    if (url === '/fs/workspace') return Promise.resolve(new Response(null, { status: 404 }))
    if (url.startsWith('/api/sessions/checkpoint')) return Promise.resolve(new Response(null, { status: 404 }))
    if (url.startsWith('/api/explorer/')) return Promise.resolve(new Response(null, { status: 404 }))
    if (url === '/api/sessions') return Promise.resolve(responderPersistencia(init))
    if (url === '/api/agir/cancel') {
      try { fios.at(-1)?.close() } catch { /* fio já encerrado */ }
      return Promise.resolve(new Response(JSON.stringify({ status: 'cancelled' }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
    }
    if (url === '/api/agir') {
      historicos.push(JSON.parse(String(init?.body)).messages)
      // Transporte manual: o teste empurra os frames.
      return Promise.resolve(new Response(new ReadableStream<Uint8Array>({ start(controller) { fios.push(controller) } }), {
        status: 200,
        headers: { 'Content-Type': 'text/event-stream', 'X-Agir-Run-Id': 'run-regen-fixture', 'X-Agir-Generation': '1' },
      }))
    }
    throw new Error(`fetch inesperado no teste: ${url}`)
  })
})

function sessionRow(title: string): HTMLElement {
  const titleElement = Array.from(document.querySelectorAll<HTMLElement>('.session-row .session-title-text'))
    .find((element) => element.textContent === title)
  if (!titleElement) throw new Error(`Session row not found: ${title}`)
  const row = titleElement.closest<HTMLElement>('.session-row')
  if (!row) throw new Error(`Session row not found: ${title}`)
  return row
}

function linhaDaMensagem(trecho: RegExp): HTMLElement {
  const elemento = screen.getByText(trecho)
  const linha = elemento.closest<HTMLElement>('.chat-message')
  if (!linha) throw new Error('Linha da mensagem não encontrada')
  return linha
}

describe('T10 (final) — regeneração × troca de conversa', () => {
  it('troca durante a confirmação invalida o aceite tardio: nada começa, nada muda', async () => {
    let resolverDialog: ((valor: boolean) => void) | undefined
    confirmar.mockImplementation(() => new Promise<boolean>((resolve) => { resolverDialog = resolve }))
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={snapshot} />)
    await user.click(sessionRow('Revisar anexo sintético'))

    const linha = linhaDaMensagem(/Resposta original a ser regenerada\./u)
    await user.click(within(linha).getByRole('button', { name: 'Regenerar' }))
    // O diálogo está pendente — confirmar ainda não foi respondido.
    await waitFor(() => expect(confirmar).toHaveBeenCalledTimes(1))
    expect(confirmar.mock.calls[0][0].testId).toBe('confirmar-reenvio-mediado')

    // Trocar de conversa ENQUANTO o diálogo espera.
    await user.click(sessionRow('Anotar ideias rápidas'))
    expect(screen.getByText('Ideias anotadas na conversa.')).toBeInTheDocument()

    // Aceitar tarde, já com B aberta e A fora de foco.
    resolverDialog?.(true)
    await new Promise((resolve) => window.setTimeout(resolve, 100))

    // Nenhum transporte começou; nenhuma resposta foi alterada.
    expect(fios).toHaveLength(0)
    expect(screen.queryByText('Regenerando resposta')).toBeNull()
    expect(sessoesSalvas.get('regA')?.chats[0].messages.find((m) => m.id === 'reg-a1')?.content)
      .toBe('Resposta original a ser regenerada.')

    // Voltar para A: o histórico e a resposta anterior continuam intactos.
    await user.click(sessionRow('Revisar anexo sintético'))
    expect(screen.getByText('Resposta original a ser regenerada.')).toBeInTheDocument()
  })

  it('iniciada em A, concluir com B aberta: só A recebe o resultado, inclusive após F5', async () => {
    confirmar.mockResolvedValue(true)
    const user = userEvent.setup()
    const { unmount } = render(<App initialSessionSnapshot={snapshot} />)
    await user.click(sessionRow('Revisar anexo sintético'))

    const linha = linhaDaMensagem(/Resposta original a ser regenerada\./u)
    await user.click(within(linha).getByRole('button', { name: 'Regenerar' }))
    await waitFor(() => expect(fios).toHaveLength(1))
    expect(historicos).toEqual([[
      { id: 'reg-contexto', role: 'assistant', content: '  Contexto da origem.  ' },
      { id: tarefaMediada.id, role: tarefaMediada.role, content: tarefaMediada.content },
    ]])

    // Com o fio aberto, abrir B.
    await user.click(sessionRow('Anotar ideias rápidas'))
    expect(screen.getByText('Ideias anotadas na conversa.')).toBeInTheDocument()

    // Concluir A (conteúdo atrasado chega pelo fio).
    fios[0]!.enqueue(frameSSE({ type: 'chunk', text: 'Regenerada em pedaços pelo provedor.' }))
    fios[0]!.enqueue(frameSSE({ type: 'done', model: 'stub-model' }))
    fios[0]!.close()

    // B permanece exatamente como estava — não recebe o resultado de A.
    await new Promise((resolve) => window.setTimeout(resolve, 100))
    expect(screen.queryByText(/Regenerada em pedaços/u)).toBeNull()
    expect(sessoesSalvas.get('regB')?.chats[0].messages.find((m) => m.id === 'regB-a1')?.content)
      .toBe('Ideias anotadas na conversa.')

    // Persistência real (ACK) carrega o resultado de A.
    await waitFor(() => {
      expect(sessoesSalvas.get('regA')?.chats[0].messages.find((m) => m.id === 'reg-a1')?.content)
        .toContain('Regenerada em pedaços')
    })

    // Voltar para A: o resultado está lá, o rodapé traz o modelo efetivo.
    await user.click(sessionRow('Revisar anexo sintético'))
    expect(screen.getByText('Regenerada em pedaços pelo provedor.')).toBeInTheDocument()

    // F5: remontar a tela a partir do que foi persistido — a projeção de A sobrevive.
    unmount()
    render(<App initialSessionSnapshot={[...sessoesSalvas.values()]} />)
    await user.click(sessionRow('Revisar anexo sintético'))
    expect(screen.getByText('Regenerada em pedaços pelo provedor.')).toBeInTheDocument()
  })
})
