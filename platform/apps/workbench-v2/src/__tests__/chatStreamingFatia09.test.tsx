// ============================================================================
// FATIA 09 — ligação da conversa NO APP (SPEC §3, conquista 3: C3).
// Prova o que a tela faz quando a conversa é REAL:
//   §3.2  a resposta cresce em pedaços (bolha acompanha o fio);
//   §3.4  Parar derruba o fio e PRESERVA o texto parcial;
//   §3.7  fio que termina sem "done" vira erro honesto (sem bolha vazia);
//   §3.9  o rodapé da bolha rotula o modelo EFETIVO (chegou no "done").
// ============================================================================
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { testSessions } from './fixtures/sessions'
import type { Session } from '../types'
import { resumeSessionPersistence } from '../services/sessions/sessionWriteQueue'

let controladorFio: ReadableStreamDefaultController<Uint8Array> | null = null
let sessoesSalvas = new Map<string, Session>()
let efeitos: Array<{ tipo: 'ack' | 'agir'; sessao?: Session }> = []
let ackInvalido = false
let tentativas: Session[] = []

/** Fixture da fronteira HTTP: a fila de persistência real valida o ACK e CAS. */
function responderPersistencia(init?: RequestInit): Response {
  if (!init?.method || init.method === 'GET') return Response.json({ sessions: [...sessoesSalvas.values()] })
  const pedido = JSON.parse(String(init.body)) as { session: Session; creationId?: string; mutationId?: string; expectedRevision?: number }
  const anterior = sessoesSalvas.get(pedido.session.id)
  if (init.method === 'PUT' && (!anterior || pedido.expectedRevision !== anterior.persistenceRevision)) return Response.json({ code: 'stale_session_snapshot' }, { status: 409 })
  if (init.method === 'POST' && anterior) return Response.json({ code: 'session_exists' }, { status: 409 })
  const revision = (anterior?.persistenceRevision ?? 0) + 1
  const sessao = { ...pedido.session, persistenceRevision: revision }
  tentativas.push(structuredClone(sessao))
  sessoesSalvas.set(sessao.id, structuredClone(sessao))
  if (ackInvalido) return new Response(null, { status: 204 })
  efeitos.push({ tipo: 'ack', sessao: structuredClone(sessao) })
  return Response.json({ sessionId: sessao.id, mutationId: pedido.creationId ?? pedido.mutationId, revision, session: sessao })
}

beforeEach(() => {
  window.localStorage.clear()
  controladorFio = null
  sessoesSalvas = new Map()
  efeitos = []
  tentativas = []
  ackInvalido = false
  for (const sessao of testSessions) {
    const salva = { ...structuredClone(sessao), persistenceRevision: 1 }
    sessoesSalvas.set(sessao.id, salva)
    resumeSessionPersistence(salva)
  }
  // A rota de cancelamento é separada do endpoint SSE e confirma o ACK F3.
  vi.spyOn(globalThis, 'fetch').mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    if (url === '/api/agir/instruction') return Promise.resolve(new Response(JSON.stringify({token:'human-fixture'}),{status:200,headers:{'Content-Type':'application/json'}}))
    if (url === '/api/agir/mode' || url === '/api/agir/permission') {
      return Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
    }
    if (url === '/fs/workspace') return Promise.resolve(new Response(null, { status: 404 }))
    if (url === '/api/sessions') return Promise.resolve(responderPersistencia(init))
    if (url === '/api/agir/cancel') {
      try { controladorFio?.close() } catch { /* fio já terminou */ }
      return Promise.resolve(new Response(JSON.stringify({ status: 'cancelled' }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
    }
    if (url === '/api/agir') {
      return new Promise<Response>((_resolve, reject) => {
        const sinal = init?.signal
        const abortar = () => reject(new DOMException('Aborted', 'AbortError'))
        if (sinal?.aborted) abortar()
        else sinal?.addEventListener('abort', abortar)
      })
    }
    throw new Error(`fetch inesperado no teste: ${url}`)
  })
})

/** Fio SSE de teste no MESMO formato do servidor (frames `data:` + JSON). */
function responderChatComSSE(textos: string[], fecharCom: 'done' | 'sem-done' | 'aberto' | 'teto' = 'done', atrasoMs = 40): void {
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    if (url === '/api/agir/continuar') return new Response(JSON.stringify({code:'fluxo',message:'A pausa expirou no servidor.'}),{status:409,headers:{'Content-Type':'application/json'}})
    if (url === '/api/agir/instruction') return new Response(JSON.stringify({token:'human-fixture'}),{status:200,headers:{'Content-Type':'application/json'}})
    if (url === '/api/agir/mode' || url === '/api/agir/permission') return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    if (url === '/fs/workspace') return new Response(null, { status: 404 })
    if (url === '/api/sessions') return responderPersistencia(init)
    if (url === '/api/agir/cancel') {
      try { controladorFio?.close() } catch { /* fio já terminou */ }
      return new Response(JSON.stringify({ status: 'cancelled' }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    }
    if (url !== '/api/agir') throw new Error(`fetch inesperado no teste: ${url}`)
    efeitos.push({ tipo: 'agir', sessao: structuredClone(sessoesSalvas.get('s3')) })
    const codificar = new TextEncoder()
    const pedacos = textos.map((texto) => codificar.encode(`data: ${JSON.stringify({ type: 'chunk', text: texto })}\n\n`))
    if (fecharCom === 'done') pedacos.push(codificar.encode(`data: ${JSON.stringify({ type: 'done', model: 'stub-model' })}\n\n`))
    if (fecharCom === 'teto') pedacos.push(codificar.encode(`data: ${JSON.stringify({type:'teto',iteracoes:1,teto:1})}\n\n`))
    const fio = new ReadableStream<Uint8Array>({
      start(controller) {
        controladorFio = controller
        let indice = 0
        const passo = () => {
          if (indice >= pedacos.length) {
            if (fecharCom !== 'aberto') controller.close()
            return // 'aberto': o fio continua vivo até o Parar abortar (como no provedor lento)
          }
          controller.enqueue(pedacos[indice])
          indice += 1
          setTimeout(passo, atrasoMs)
        }
        setTimeout(passo, atrasoMs)
      },
    })
    return new Response(fio, { status: 200, headers: {
      'Content-Type': 'text/event-stream',
      'X-Agir-Run-Id': 'run-fatia09-test',
      'X-Agir-Generation': '1',
    } })
  })
}

async function enviarMensagem(texto: string, invalidarAck = false): Promise<void> {
  const user = userEvent.setup()
  render(<App initialSessionSnapshot={testSessions} />)
  // A fixture s1 nasce 'working' (estado antigo preservado); o fluxo de envio
  // roda na s3 'Ajustar layout single-pane' — mesma escolha do App.test.
  const linha = Array.from(document.querySelectorAll<HTMLElement>('.session-row .session-title-text'))
    .find((element) => element.textContent === 'Ajustar layout single-pane')
    ?.closest<HTMLElement>('.session-row')
  if (!linha) throw new Error('Linha da sessão de teste não encontrada')
  await user.click(linha)
  await user.type(screen.getByRole('textbox', { name: 'Mensagem para o agente' }), texto)
  ackInvalido = invalidarAck
  await user.click(screen.getByRole('button', { name: 'Enviar mensagem' }))
}

describe('FATIA 09 — conversa REAL no App (SPEC §3)', () => {
  it('retomada expirada encerra Trabalhando, marca o cartão e permite novo envio',async()=>{
    responderChatComSSE(['Pausa após efeito registrado.'],'teto',20)
    await enviarMensagem('tarefa controlada')
    // Em jsdom, calcular o nome acessível de todos os botões a cada tentativa
    // fica caro com as folhas de estilo do workbench e pode atrasar o React.
    // Espera pelo cartão de forma barata e valida sua semântica uma única vez.
    await waitFor(() => expect(document.querySelector('.chat-continue-card button[aria-label="Continuar"]')).not.toBeNull(), { timeout: 4000 })
    const cartao = document.querySelector<HTMLElement>('.chat-continue-card')!
    expect(cartao).toHaveAttribute('role', 'group')
    await userEvent.setup().click(within(cartao).getByRole('button', { name: 'Continuar' }))
    await waitFor(() => expect(document.querySelector('button[aria-label="Parar execução"]')).toBeNull(), { timeout: 2000 })
    expect(screen.getByText('A pausa expirou no servidor.')).toBeInTheDocument()
    expect(screen.queryByText('Trabalhando')).not.toBeInTheDocument()
  }, 45000)
  it('ACK inválido bloqueia o run e mantém a tarefa para recuperação', async () => {
    responderChatComSSE(['Nunca deve chegar.'])
    await enviarMensagem('não enviar sem confirmação', true)
    await waitFor(() => expect(screen.getByText(/Não foi possível confirmar a gravação/)).toBeInTheDocument())
    expect(tentativas.some(sessao => sessao.chats.some(chat => chat.messages.some(m => m.role === 'user' && m.content === 'não enviar sem confirmação')))).toBe(true)
    expect(efeitos.some(efeito => efeito.tipo === 'agir')).toBe(false)
    expect(screen.getByText('não enviar sem confirmação')).toBeInTheDocument()
    expect(screen.queryByText('Nunca deve chegar.')).not.toBeInTheDocument()
  }, 45000)
  it('§3.2/§3.9: a bolha cresce em pedaços e o rodapé rotula o modelo efetivo', async () => {
    responderChatComSSE(['Parcial um. ', 'Parcial dois.'], 'done', 80)
    await enviarMensagem('pergunta em pedaços')
    await waitFor(() => expect(efeitos.some(efeito => efeito.tipo === 'agir')).toBe(true))
    const indiceRun = efeitos.findIndex(efeito => efeito.tipo === 'agir')
    expect(efeitos.slice(0, indiceRun).some(efeito => efeito.tipo === 'ack' && efeito.sessao?.chats.some(chat => chat.messages.some(m => m.role === 'user' && m.content === 'pergunta em pedaços')))).toBe(true)
    expect(efeitos[indiceRun].sessao?.chats.some(chat => chat.messages.some(m => m.role === 'user' && m.content === 'pergunta em pedaços'))).toBe(true)

    // Primeiro pedaço chega ANTES do fim: dá para ler enquanto roda (§3.2).
    await waitFor(() => {
      expect(screen.getByText(/Parcial um/)).toBeInTheDocument()
      expect(screen.getByText('Trabalhando')).toBeInTheDocument()
    }, { timeout: 2000 })

    await waitFor(() => {
      expect(screen.getByText(/Parcial um\. Parcial dois\./)).toBeInTheDocument()
      expect(screen.queryByText('Trabalhando')).not.toBeInTheDocument()
    }, { timeout: 3000 })
    // O "done" carrega o modelo que RESpondeu de verdade (§3.9).
    expect(screen.getByText(/· stub-model/)).toBeInTheDocument()
    // Nunca sobra texto fixo do mock antigo.
    expect(screen.queryByText(/Estou trabalhando em/)).not.toBeInTheDocument()
  })

  it('§3.7: fio que termina sem "done" vira erro honesto — sem bolha vazia nem texto falso', async () => {
    responderChatComSSE(['Meio caminho'], 'sem-done', 30)
    await enviarMensagem('resposta incompleta')

    await waitFor(() => {
      expect(screen.getByText(/terminou antes da confirmação final/)).toBeInTheDocument()
      expect(screen.getByText(/operações podem já ter ocorrido/)).toBeInTheDocument()
    }, { timeout: 3000 })
    expect(screen.queryByText(/Estou trabalhando em/)).not.toBeInTheDocument()
    expect(screen.queryByText('Trabalhando')).not.toBeInTheDocument()
  })

  it('§3.4: Parar no meio do fio preserva o texto parcial (só bolha vazia ganha o placeholder)', async () => {
    // 1 pedaço em ~150 ms e o fio FICA ABERTO — é o provedor lento; o Parar
    // derruba a conexão (sem corrida com um "done" futuro).
    responderChatComSSE(['Primeiro pedaço da resposta.'], 'aberto', 150)
    await enviarMensagem('interrompa no meio')

    await waitFor(() => expect(screen.getByText(/Primeiro pedaço da resposta/)).toBeInTheDocument(), { timeout: 2000 })
    await userEvent.setup().click(screen.getByRole('button', { name: 'Parar execução' }))

    await waitFor(() => {
      expect(screen.queryByText('Trabalhando')).not.toBeInTheDocument()
      expect(screen.getByText(/Cancelada/)).toBeInTheDocument()
    }, { timeout: 2000 })
    // O parcial FICOU (não virou placeholder nem erro).
    expect(screen.getByText(/Primeiro pedaço da resposta/)).toBeInTheDocument()
    expect(screen.queryByText(/Execução interrompida antes da resposta/)).not.toBeInTheDocument()

    // O "done" tardio não deve mais mexer na bolha (a corrida foi abortada).
    await new Promise((resolve) => setTimeout(resolve, 1200))
    expect(screen.getByText(/Primeiro pedaço da resposta/)).toBeInTheDocument()
    expect(screen.queryByText(/· stub-model/)).not.toBeInTheDocument()
  }, 45000)
})
