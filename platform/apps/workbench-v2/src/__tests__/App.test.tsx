import type * as SessionsClientModule from '../services/sessions/sessionsClient'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../App'
import { testSessions } from './fixtures/sessions'
import * as sessionsClient from '../services/sessions/sessionsClient'
import { SIDEBAR_WIDTH_DEFAULT } from '../domain/layoutPersistence'

vi.mock('../services/sessions/sessionsClient', async (importOriginal) => ({
  ...await importOriginal<typeof SessionsClientModule>(),
  SessionPersistenceError: class SessionPersistenceError extends Error {},
  loadPersistedSessions: vi.fn(async () => ({ sessions: (await import('./fixtures/sessions')).testSessions, unavailable: [], state: 'ok' as const })),
  persistSession: vi.fn(async () => undefined),
  pickSessionWorkspace: vi.fn(async () => undefined),
  createSessionWorktree: vi.fn(async () => ({ slug: 'workspace-local', path: null, branch: null, repoRoot: '/repo' })),
  removePersistedSession: vi.fn(async () => undefined),
}))

// FATIA-05 5.1 c1: a Activity Bar (à direita) também expõe `role="tab"` com nome "Search (Ctrl+Shift+F)",
// como no VS Code. As asserções sobre a ABA DO EDITOR ficam escopadas ao tablist do editor (só seletor).
const editorTab = (name: string | RegExp) => within(document.querySelector('.editor-tabs') as HTMLElement).getByRole('tab', { name })

// O layout é persistido em localStorage (visibilidade global + estado por
// sessão). Cada teste começa com um estado limpo para não herdar layout de
// outro — importante agora que a visibilidade da barra auxiliar é por sessão.
let streamsAgirAbertos: Set<ReadableStreamDefaultController<Uint8Array>>

/**
 * U-2 — o produto NÃO usa mais pop-up nativo: a confirmação de exclusão é um
 * diálogo da aplicação (`conversa-delete-confirm`). Os casos que antes só
 * clicavam em "Excluir sessão" agora aceitam explicitamente, como o dono faria.
 */
async function aceitarDialogoExclusao(user: ReturnType<typeof userEvent.setup>, rotulo = 'Excluir conversa') {
  const dialogo = await screen.findByRole('dialog', { name: /^Excluir a conversa/ })
  await user.click(within(dialogo).getByRole('button', { name: rotulo }))
}

const fetchOriginal = globalThis.fetch.bind(globalThis)
const consoleWarnOriginal = console.warn.bind(console)

/**
 * Fallback dos mocks de `fetch` deste arquivo. Apenas a rota de boot do
 * Explorer (`/api/explorer/<id>/<workspace>/fs/root`) recebe 404 determinístico
 * para evitar o aviso esperado; qualquer outra rota relativa não mockada
 * continua delegando para `fetchOriginal`, preservando semântica anterior.
 * URLs absolutas sempre seguem para o fetch real.
 */
function fetchNaoMockado(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const url = String(input)
  // Só a rota relativa observada de boot do Explorer: /api/explorer/<id>/<workspace>/fs/root
  if (!/^[a-z][a-z0-9+.-]*:/i.test(url) && /^\/api\/explorer\/[^/]+\/[^/]+\/fs\/root$/.test(url)) {
    return Promise.resolve(new Response(JSON.stringify({ code: 'not_found', message: `Rota sem mock no teste: ${url}` }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    }))
  }
  return fetchOriginal(input, init)
}

beforeEach(() => {
  window.localStorage.clear()
  // U-2: nenhum fluxo migrado pode chamar pop-up nativo. O spy existe para
  // FALHAR se alguém reintroduzir um; os testes de recusa usam o diálogo.
  vi.spyOn(window, 'confirm').mockImplementation(() => {
    throw new Error('window.confirm não deve ser usado: use o diálogo interno da aplicação (U-2)')
  })
  // Sem servidor de FS no harness, o boot do Explorer sempre falha ao
  // descobrir a raiz; silencia só esse aviso esperado para não poluir o stderr.
  vi.spyOn(console, 'warn').mockImplementation((...args: unknown[]) => {
    if (typeof args[0] === 'string' && args[0].startsWith('[explorer-search] boot:')) return
    consoleWarnOriginal(...args)
  })
  streamsAgirAbertos = new Set()
  vi.spyOn(globalThis, 'fetch').mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    if (url === '/api/agir/instruction') return Promise.resolve(new Response(JSON.stringify({token:'human-fixture'}),{status:200,headers:{'Content-Type':'application/json'}}))
    if (url === '/api/providers') return Promise.resolve(new Response(JSON.stringify({ provedores: [], ativo: null, storage: 'fixture', catalogo: [
      { providerId: 'openai', modelId: 'gpt-5-mini', label: 'OpenAI — GPT-5 mini', protocol: 'openai-chat' },
      { providerId: 'openai', modelId: 'gpt-5', label: 'OpenAI — GPT-5', protocol: 'openai-chat' },
    ] }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
    if (url === '/api/agir/mode' || url === '/api/agir/permission') return Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
    if (url.endsWith('/api/agir/cancel')) {
      for (const stream of streamsAgirAbertos) {
        try { stream.close() } catch { /* stream já encerrado */ }
      }
      return Promise.resolve(new Response(JSON.stringify({ status: 'cancelled' }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
    }
    if (url === '/api/agir') {
      const fio = new ReadableStream<Uint8Array>({ start(controller) { streamsAgirAbertos.add(controller) } })
      return Promise.resolve(new Response(fio, {
        status: 200,
        headers: { 'Content-Type': 'text/event-stream', 'X-Agir-Run-Id': 'run-test', 'X-Agir-Generation': '1' },
      }))
    }
    return fetchNaoMockado(input, init)
  })
})

/** Fio SSE de teste no MESMO formato do servidor (frames `data:` + JSON). */
function responderChatComSSE(
  textos: string[],
  fecharCom: 'done' | 'sem-done' = 'done',
  atrasoMs = 25,
  aoReceberPedido?: (corpo: Record<string, unknown>) => void,
): void {
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    if (url === '/api/agir/instruction') return new Response(JSON.stringify({token:'human-fixture'}),{status:200,headers:{'Content-Type':'application/json'}})
    if (url === '/api/providers') return new Response(JSON.stringify({ provedores: [], ativo: null, storage: 'fixture', catalogo: [
      { providerId: 'openai', modelId: 'gpt-5-mini', label: 'OpenAI — GPT-5 mini', protocol: 'openai-chat' },
      { providerId: 'openai', modelId: 'gpt-5', label: 'OpenAI — GPT-5', protocol: 'openai-chat' },
    ] }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    if (url === '/api/agir/mode' || url === '/api/agir/permission') return Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
    if (url.endsWith('/api/agir/cancel')) {
      for (const stream of streamsAgirAbertos) {
        try { stream.close() } catch { /* stream já encerrado */ }
      }
      return new Response(JSON.stringify({ status: 'cancelled' }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    }
    if (url !== '/api/agir') throw new Error('fetch inesperado no teste')
    if (typeof init?.body === 'string') aoReceberPedido?.(JSON.parse(init.body) as Record<string, unknown>)
    const codificar = new TextEncoder()
    const pedacos = textos.map((texto) => codificar.encode(`data: ${JSON.stringify({ type: 'chunk', text: texto })}\n\n`))
    if (fecharCom === 'done') pedacos.push(codificar.encode(`data: ${JSON.stringify({ type: 'done', model: 'stub-model' })}\n\n`))
    const fio = new ReadableStream<Uint8Array>({
      start(controller) {
        streamsAgirAbertos.add(controller)
        // Atraso entre frames: o fio é ASSÍNCRONO como o do servidor, e o teste
        // consegue observar o estado "em andamento" antes do fim.
        let indice = 0
        const passo = () => {
          if (indice >= pedacos.length) { streamsAgirAbertos.delete(controller); controller.close(); return }
          controller.enqueue(pedacos[indice])
          indice += 1
          setTimeout(passo, atrasoMs)
        }
        setTimeout(passo, atrasoMs)
      },
    })
    return new Response(fio, { status: 200, headers: { 'Content-Type': 'text/event-stream', 'X-Agir-Run-Id': 'run-test', 'X-Agir-Generation': '1' } })
  })
}

const terminalPropsCapturadas = vi.hoisted(() => [] as Array<{ visible: boolean; sessionId: string; workspace?: string | null }>)
vi.mock('../components/TerminalPanel', () => ({
  // Continua sem montar o xterm em jsdom; as props ficam capturadas para os
  // testes de contrato C-1/F4 (o que o App ENTREGA ao terminal).
  TerminalPanel: (props: { visible: boolean; sessionId: string; workspace?: string | null }) => {
    terminalPropsCapturadas.push(props)
    return null
  },
}))

function sessionRow(title: string): HTMLElement {
  const titleElement = Array.from(document.querySelectorAll<HTMLElement>('.session-row .session-title-text'))
    .find((element) => element.textContent === title)
  const row = titleElement?.closest<HTMLElement>('.session-row')
  if (!row) throw new Error(`Session row not found: ${title}`)
  return row
}

function browserEditorTab(): HTMLElement | null {
  return document.querySelector<HTMLElement>('.editor-tab[role="tab"]')
}

// O botão "Novo Browser" foi removido; um novo browser agora é criado pelo
// menu do "+" do editor (Adicionar aba do editor → Browser).
async function createBrowserTab(user: ReturnType<typeof userEvent.setup>): Promise<void> {
  await user.click(screen.getByRole('button', { name: 'Adicionar aba do editor' }))
  await user.click(screen.getByRole('menuitem', { name: 'Browser' }))
}

// 4.8-B3: o Browser não abre mais no boot. Os fluxos abaixo foram homologados
// com uma aba Browser inicial — recriamos esse ponto de partida pelo botão do
// cabeçalho ("Abrir navegador no editor"), que é o caminho real do usuário.
async function openInitialBrowser(user: ReturnType<typeof userEvent.setup>): Promise<void> {
  await user.click(screen.getByRole('button', { name: 'Abrir navegador no editor' }))
  expect(browserEditorTab()).toBeInTheDocument()
}

// jsdom não implementa DataTransfer; este mock cobre o que o DnD do app usa.
function createDataTransfer() {
  const store = new Map<string, string>()
  return {
    data: store,
    dropEffect: 'none',
    effectAllowed: 'all',
    get types() { return Array.from(store.keys()) },
    setData(type: string, value: string) { store.set(type, value) },
    getData(type: string) { return store.get(type) ?? '' },
  }
}

function nestedChat(title: string): HTMLElement {
  const element = Array.from(document.querySelectorAll<HTMLElement>('.nested-chat-title'))
    .find((candidate) => candidate.textContent === title)
  if (!element) throw new Error(`Nested chat not found: ${title}`)
  return element
}

describe('App session flows', () => {
  it('aplica unread, pin/unpin e rename no estado real da sidebar', async () => {
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)

    const waitingRow = sessionRow('Revisar alterações do workbench')
    expect(waitingRow).toHaveClass('is-unread')
    await user.click(waitingRow)
    expect(sessionRow('Revisar alterações do workbench')).toHaveClass('is-selected')
    expect(sessionRow('Revisar alterações do workbench')).not.toHaveClass('is-unread')

    const layoutRow = sessionRow('Ajustar layout single-pane')
    await user.click(within(layoutRow).getByRole('button', { name: 'Fixar' }))
    const pinnedHeader = screen.getByRole('button', { name: /Fixadas/ })
    expect(pinnedHeader).toHaveAttribute('aria-expanded', 'false')
    await user.click(pinnedHeader)
    const pinnedRow = sessionRow('Ajustar layout single-pane')
    expect(pinnedRow).toHaveClass('is-pinned')
    await user.click(within(pinnedRow).getByRole('button', { name: 'Desafixar' }))
    expect(sessionRow('Ajustar layout single-pane')).not.toHaveClass('is-pinned')

    const renameRow = sessionRow('Ajustar layout single-pane')
    await user.click(within(renameRow).getByRole('button', { name: 'Renomear sessão' }))
    const renameInput = within(renameRow).getByRole('textbox', { name: 'Renomear sessão' })
    await user.clear(renameInput)
    await user.type(renameInput, 'Layout renomeado')
    await user.keyboard('{Enter}')
    expect(sessionRow('Layout renomeado')).toBeInTheDocument()
  })

  it('aprova uma ação e atualiza o status da sessão sem depender só da aparência', async () => {
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)

    const waitingRow = sessionRow('Revisar alterações do workbench')
    await user.click(within(waitingRow).getByRole('button', { name: 'Permitir' }))

    expect(screen.getByText('Ação aprovada')).toBeInTheDocument()
    expect(sessionRow('Revisar alterações do workbench')).toHaveClass('is-working')
    expect(within(sessionRow('Revisar alterações do workbench')).queryByRole('button', { name: 'Permitir' })).not.toBeInTheDocument()
  })

  it('arquiva e restaura, destrói Browser da sessão e faz fallback ao excluir a sessão ativa', async () => {
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)
    await openInitialBrowser(user)

    expect(browserEditorTab()).toBeInTheDocument()
    const activeRow = sessionRow('Replicar a Janela de Agentes')
    await user.click(within(activeRow).getByRole('button', { name: 'Arquivar' }))

    expect(browserEditorTab()).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Arquivadas/ }))
    const archivedRow = sessionRow('Replicar a Janela de Agentes')
    expect(archivedRow).toHaveClass('is-archived')
    await user.click(within(archivedRow).getByRole('button', { name: 'Restaurar' }))

    const restoredRow = sessionRow('Replicar a Janela de Agentes')
    expect(restoredRow).not.toHaveClass('is-archived')
    expect(browserEditorTab()).not.toBeInTheDocument()

    await user.click(within(restoredRow).getByRole('button', { name: 'Excluir sessão' }))
    await aceitarDialogoExclusao(user)
    expect(() => sessionRow('Replicar a Janela de Agentes')).toThrow('Session row not found')
    expect(sessionRow('Revisar alterações do workbench')).toHaveAttribute('aria-current', 'true')
  })

  it('conecta regenerar e feedback ao estado persistido da mensagem', async () => {
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)

    const responseText = screen.getByText(/A composição visual está pronta para revisão/)
    const responseRow = responseText.closest<HTMLElement>('.chat-message')
    if (!responseRow) throw new Error('Assistant message row not found')

    await user.click(within(responseRow).getByRole('button', { name: 'Útil' }))
    expect(within(responseRow).getByRole('button', { name: 'Útil' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('Feedback útil registrado')).toBeInTheDocument()

    await user.click(within(responseRow).getByRole('button', { name: 'Copiar' }))
    expect(screen.getByText('Mensagem copiada')).toBeInTheDocument()
    const codeResponseRow = screen.getByText(/Entendido\. Vou manter/).closest<HTMLElement>('.chat-message')
    if (!codeResponseRow) throw new Error('Code response row not found')
    await user.click(within(codeResponseRow).getByRole('button', { name: 'Copiar código' }))
    expect(screen.getByText('Código copiado')).toBeInTheDocument()
    await user.click(within(responseRow).getByRole('button', { name: 'Relatar problema' }))
    expect(screen.getByText('Relato marcado nesta conversa (sem análise automática)')).toBeInTheDocument()
    expect(within(responseRow).getByRole('button', { name: 'Relatar problema' })).toHaveAttribute('aria-pressed', 'true')

    await user.click(within(responseRow).getByRole('button', { name: 'Mais ações' }))
    await user.click(screen.getByRole('menuitem', { name: 'Copiar tudo' }))
    expect(screen.getByText('Todas as mensagens copiadas')).toBeInTheDocument()
    await user.click(within(responseRow).getByRole('button', { name: 'Mais ações' }))
    await user.click(screen.getByRole('menuitem', { name: 'Copiar resposta final' }))
    expect(screen.getByText('Resposta final copiada')).toBeInTheDocument()

    // FATIA 09: regenerar agora fala COM O SERVIDOR — o fio SSE de teste
    // substitui o antigo texto fixo de 1 s.
    responderChatComSSE(['Nova tentativa em **pedaços**, direto do provedor.'])
    await user.click(within(responseRow).getByRole('button', { name: 'Regenerar' }))
    // O toast "Regenerando resposta" é intermediário (depende do tempo do fio);
    // o que importa é o RESULTADO: conteúdo novinho + aviso de conclusão.
    await waitFor(() => expect(screen.getByText(/Nova tentativa em/)).toBeInTheDocument(), { timeout: 5000 })
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Resposta regenerada'), { timeout: 2000 })
    // O done carrega o modelo EFETIVO do provedor (SPEC §3.9).
    expect(within(responseRow).getByText(/· stub-model/)).toBeInTheDocument()
  })

  it('interrompe uma resposta em andamento e não deixa o timer concluir depois', async () => {
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)

    await user.click(sessionRow('Ajustar layout single-pane'))
    const input = screen.getByRole('textbox', { name: 'Mensagem para o agente' })
    await user.type(input, 'interromper esta execução')
    await user.click(screen.getByRole('button', { name: 'Enviar mensagem' }))
    expect(screen.getByText('Trabalhando')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Parar execução' }))
    expect(screen.getByText(/Execução interrompida antes da resposta/)).toBeInTheDocument()
    expect(screen.queryByText('Trabalhando')).not.toBeInTheDocument()

    await new Promise((resolve) => window.setTimeout(resolve, 1100))
    expect(screen.queryByText(/Estou trabalhando em/)).not.toBeInTheDocument()
  })

  it('Parar aborta a seleção de modo pendente e não inicia a execução', async () => {
    const user = userEvent.setup()
    const fallback = vi.mocked(globalThis.fetch).getMockImplementation()
    let signal: AbortSignal | undefined
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
      if (String(input) === '/api/agir/mode') {
        signal = init?.signal ?? undefined
        return new Promise<Response>((_resolve, reject) => {
          const abortar = () => reject(new DOMException('Aborted', 'AbortError'))
          if (signal?.aborted) abortar()
          else signal?.addEventListener('abort', abortar, { once: true })
        })
      }
      return fallback ? fallback(input, init) : Promise.resolve(new Response(null, { status: 204 }))
    })
    render(<App initialSessionSnapshot={testSessions} />)

    await user.click(sessionRow('Ajustar layout single-pane'))
    await user.type(screen.getByRole('textbox', { name: 'Mensagem para o agente' }), 'parar antes do início')
    await user.click(screen.getByRole('button', { name: 'Enviar mensagem' }))
    await waitFor(() => expect(signal).toBeDefined())
    await user.click(screen.getByRole('button', { name: 'Parar execução' }))

    expect(signal?.aborted).toBe(true)
    expect(fetchSpy.mock.calls.some(([input]) => String(input) === '/api/agir')).toBe(false)
    expect(screen.getByText(/Execução interrompida antes da resposta/)).toBeInTheDocument()
  })

  it('avisa quando Parar interrompe o run mas uma mutação já foi confirmada', async () => {
    const user = userEvent.setup()
    const fallback = vi.mocked(globalThis.fetch).getMockImplementation()
    let sse: ReadableStreamDefaultController<Uint8Array> | undefined
    const encoder = new TextEncoder()
    const frame = (event: unknown) => encoder.encode(`data: ${JSON.stringify(event)}\\n\\n`)
    vi.spyOn(globalThis, 'fetch').mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url === '/api/agir/mode') return Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200 }))
      if (url === '/api/agir') {
        const body = new ReadableStream<Uint8Array>({ start(controller) {
          sse = controller
          controller.enqueue(frame({ type: 'tool', pedido: { id: 'commit-1', ferramenta: 'criar', argumentos: { caminho: 'fixture.txt', conteudo: 'feito' } } }))
        } })
        return Promise.resolve(new Response(body, { status: 200, headers: {
          'Content-Type': 'text/event-stream', 'X-Agir-Run-Id': 'run-commit', 'X-Agir-Generation': '1',
        } }))
      }
      if (url === '/api/agir/cancel') {
        sse?.enqueue(frame({ type: 'tool_result', id: 'commit-1', ferramenta: 'criar', ok: true, resumo: 'Arquivo criado.' }))
        sse?.close()
        return Promise.resolve(new Response(JSON.stringify({ status: 'cancelled_with_effects' }), { status: 200 }))
      }
      return fallback ? fallback(input, init) : Promise.resolve(new Response(null, { status: 204 }))
    })
    render(<App initialSessionSnapshot={testSessions} />)

    await user.click(sessionRow('Ajustar layout single-pane'))
    await user.type(screen.getByRole('textbox', { name: 'Mensagem para o agente' }), 'pare após a criação')
    await user.click(screen.getByRole('button', { name: 'Enviar mensagem' }))
    await screen.findByText('Trabalhando')
    await user.click(screen.getByRole('button', { name: 'Parar execução' }))

    expect(screen.getAllByText(/alterações podem ter sido concluídas/).length).toBeGreaterThan(0)
    expect(screen.queryByText(/interrompida antes da resposta/)).not.toBeInTheDocument()
  })

  it('cancela o request do chat ativo apenas; outro chat pode enviar enquanto um trabalha', async () => {
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)

    await user.click(sessionRow('Ajustar layout single-pane'))
    const layoutRow = sessionRow('Ajustar layout single-pane')
    await user.click(within(layoutRow).getByRole('button', { name: 'Expandir chats' }))
    const input = screen.getByRole('textbox', { name: 'Mensagem para o agente' })
    await user.type(input, 'cancelar depois de trocar de chat')
    await user.click(screen.getByRole('button', { name: 'Enviar mensagem' }))
    expect(screen.getByText('Trabalhando')).toBeInTheDocument()

      // Troca para outro chat — o botão deve voltar a "Enviar mensagem"
    await user.click(nestedChat('Cenários de transição'))
      expect(screen.getByRole('button', { name: 'Enviar mensagem' })).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Parar execução' })).not.toBeInTheDocument()

      // Volta para o chat que estava trabalhando — "Parar execução" reaparece
      await user.click(nestedChat('Estratégia de layout'))
    expect(screen.getByRole('button', { name: 'Parar execução' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Parar execução' }))

    expect(screen.queryByText('Trabalhando')).not.toBeInTheDocument()
    expect(screen.getByText(/Execução interrompida antes da resposta/)).toBeInTheDocument()

    await new Promise((resolve) => window.setTimeout(resolve, 1100))
    expect(screen.queryByText(/Estou trabalhando em/)).not.toBeInTheDocument()
  })

  it('Novo chat cria uma aba vazia na mesma sessão e persiste pelo autosave', async () => {
    vi.mocked(sessionsClient.persistSession).mockClear()
    const base = testSessions.find(sessao => sessao.chats.length === 1)!
    const montagem = render(<App initialSessionSnapshot={[base]} />)
    // C-CHATS — a faixa sempre aparece: fechar/reabrir valem também para o único chat.
    expect(screen.getByRole('tablist', { name: 'Chats desta sessão' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Novo chat' }))
    expect(screen.getByRole('tab', { name: 'Chat 2', selected: true })).toBeInTheDocument()
    const salvo = () => vi.mocked(sessionsClient.persistSession).mock.calls
      .map(([sessao]) => sessao).find(sessao => sessao.id === base.id && sessao.chats.length === 2)
    await waitFor(() => expect(salvo()).toBeDefined())
    expect(salvo()?.chats[0]).toEqual(base.chats[0])
    expect(salvo()?.chats[1]).toMatchObject({ title: 'Chat 2', status: 'completed', messages: [] })
    montagem.unmount()
    render(<App initialSessionSnapshot={[salvo()!]} />)
    expect(screen.getByRole('tab', { name: 'Chat 2' })).toBeInTheDocument()
  })

  it('persiste o modo selecionado por sessão sem cruzar ao trocar de sessão', async () => {
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)

    await user.click(screen.getByRole('button', { name: 'Agente' }))
    await user.click(screen.getByRole('button', { name: /Editar/ }))
    expect(screen.getByRole('button', { name: 'Editar' })).toBeInTheDocument()

    await user.click(nestedChat('Ajustes de UI'))
    expect(screen.getByRole('button', { name: 'Agente' })).toBeInTheDocument()
    await user.click(nestedChat('Implementação principal'))
    expect(screen.getByRole('button', { name: 'Editar' })).toBeInTheDocument()

    await user.click(sessionRow('Revisar alterações do workbench'))
    expect(screen.getByRole('button', { name: 'Agente' })).toBeInTheDocument()

    await user.click(sessionRow('Replicar a Janela de Agentes'))
    expect(screen.getByRole('button', { name: 'Editar' })).toBeInTheDocument()

    await user.click(sessionRow('Ajustar layout single-pane'))
    await user.click(screen.getByRole('button', { name: 'Agente' }))
    await user.click(screen.getByRole('button', { name: /Editar/ }))
    let payload: Record<string, unknown> | undefined
    responderChatComSSE(['modo serializado'], 'done', 5, (body) => { payload = body })
    await user.type(screen.getByRole('textbox', { name: 'Mensagem para o agente' }), 'verificar modo')
    await user.click(screen.getByRole('button', { name: 'Enviar mensagem' }))
    await waitFor(() => expect(payload?.mode).toBe('edit'))
  })

  it('restaura Perguntar após recarga da página sem promover para Agente', async () => {
    const user = userEvent.setup()
    const primeiraMontagem = render(<App initialSessionSnapshot={testSessions} />)
    await user.click(sessionRow('Ajustar layout single-pane'))
    await user.click(screen.getByRole('button', { name: 'Agente' }))
    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}')
    expect(screen.getByRole('button', { name: 'Perguntar' })).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem('agente-window:mode-by-chat:v1') ?? '{}')).toMatchObject({ 's3:s3-main': 'ask' })

    primeiraMontagem.unmount()
    render(<App initialSessionSnapshot={testSessions} />)
    await user.click(sessionRow('Ajustar layout single-pane'))
    expect(screen.getByRole('button', { name: 'Perguntar' })).toBeInTheDocument()

    let payload: Record<string, unknown> | undefined
    responderChatComSSE(['modo restaurado'], 'done', 5, (body) => { payload = body })
    await user.type(screen.getByRole('textbox', { name: 'Mensagem para o agente' }), 'confirmar Perguntar restaurado')
    await user.click(screen.getByRole('button', { name: 'Enviar mensagem' }))
    await waitFor(() => expect(payload?.mode).toBe('ask'))
  })

  it('persiste a preferência exata por sessão e nested chat e transmite o par no envio', async () => {
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)

    await user.click(screen.getByRole('button', { name: 'Auto' }))
    await user.click(await screen.findByRole('button', { name: /OpenAI — GPT-5 mini/ }))
    expect(screen.getByRole('button', { name: 'OpenAI — GPT-5 mini' })).toBeInTheDocument()

    await user.click(nestedChat('Ajustes de UI'))
    expect(screen.getByRole('button', { name: 'Auto' })).toBeInTheDocument()
    await user.click(nestedChat('Implementação principal'))
    expect(screen.getByRole('button', { name: 'OpenAI — GPT-5 mini' })).toBeInTheDocument()

    await user.click(sessionRow('Revisar alterações do workbench'))
    expect(screen.getByRole('button', { name: 'Auto' })).toBeInTheDocument()
    await user.click(sessionRow('Replicar a Janela de Agentes'))
    expect(screen.getByRole('button', { name: 'OpenAI — GPT-5 mini' })).toBeInTheDocument()

    await user.click(sessionRow('Ajustar layout single-pane'))
    await user.click(screen.getByRole('button', { name: 'Auto' }))
    await user.click(await screen.findByRole('button', { name: /^OpenAI — GPT-5 openai-chat/ }))
    const input = screen.getByRole('textbox', { name: 'Mensagem para o agente' })
    await user.type(input, 'usar o modelo selecionado')
    let payload: Record<string, unknown> | undefined
    responderChatComSSE(['modelo exato'], 'done', 5, (body) => { payload = body })
    await user.click(screen.getByRole('button', { name: 'Enviar mensagem' }))
    await waitFor(() => expect(payload?.modelSelection).toEqual({ tipo: 'explicita', providerId: 'openai', modelId: 'gpt-5' }))
  })

  it('R1 — recarrega o par modelo e modo, reinicia permissões e descarta o rascunho', async () => {
    const primeira = render(<App initialSessionSnapshot={testSessions} />)
    fireEvent.click(sessionRow('Ajustar layout single-pane'))
    fireEvent.click(screen.getByRole('button', { name: 'Auto' }))
    fireEvent.click(await screen.findByRole('button', { name: /^OpenAI — GPT-5 openai-chat/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Agente' }))
    fireEvent.click(screen.getByRole('button', { name: /Editar/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Permissões manuais' }))
    fireEvent.click(screen.getByRole('menuitemradio', { name: /^Permitir tudo/ }))
    const permissao = await screen.findByRole('dialog', { name: 'Ativar “Permitir tudo” nesta conversa?' })
    fireEvent.click(within(permissao).getByRole('button', { name: 'Ativar Permitir tudo' }))
    expect(await screen.findByRole('button', { name: 'Permitir tudo ativo' })).toBeInTheDocument()
    await userEvent.type(screen.getByRole('textbox', { name: 'Mensagem para o agente' }), 'rasc')

    primeira.unmount()
    render(<App initialSessionSnapshot={testSessions} />)
    fireEvent.click(sessionRow('Ajustar layout single-pane'))
    expect(await screen.findByRole('button', { name: 'OpenAI — GPT-5' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Editar' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Permissões manuais' })).toBeInTheDocument()
    const compositor = screen.getByRole('textbox', { name: 'Mensagem para o agente' })
    expect(compositor).not.toHaveTextContent('rasc')
    let payload: Record<string, unknown> | undefined
    responderChatComSSE(['par restaurado'], 'done', 5, (body) => { payload = body })
    await userEvent.type(compositor, 'x')
    fireEvent.click(screen.getByRole('button', { name: 'Enviar mensagem' }))
    await waitFor(() => expect(payload).toMatchObject({
      modelSelection: { tipo: 'explicita', providerId: 'openai', modelId: 'gpt-5' }, mode: 'edit',
    }))
  })

  it('C3A-T23 — anexo sem texto publica a mensagem com chip salvo e NÃO inicia run (R10)', async () => {
    // Fronteira de transporte mockada AQUI (a prova de armazenamento real é o
    // E2E c3a_anexos); o fluxo do produto — admitir → PUT binário → publicar —
    // roda inteiro com o servidor do App simulado nesta fronteira.
    const user = userEvent.setup()
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      const metodo = (init?.method ?? 'GET').toUpperCase()
      if (url.includes('/attachments/uploads') && metodo === 'POST') {
        return new Response(JSON.stringify({
          uploadId: '11111111-1111-4111-8111-111111111111',
          artifactId: '11111111-1111-4111-8111-111111111111',
          name: 'app.ts', bytes: 8, sha256: null, state: 'admitido', mode: 'copy', scope: 'chat', errorCode: null,
        }), { status: 201, headers: { 'Content-Type': 'application/json' } })
      }
      if (url.includes('/content') && metodo === 'PUT') {
        return new Response(JSON.stringify({
          uploadId: '11111111-1111-4111-8111-111111111111',
          artifactId: '11111111-1111-4111-8111-111111111111',
          name: 'app.ts', bytes: 8, sha256: 'a'.repeat(64), state: 'pronto', mode: 'copy', scope: 'chat', errorCode: null,
        }), { status: 200, headers: { 'Content-Type': 'application/json' } })
      }
      if (url.endsWith('/attachments') && metodo === 'GET') {
        return new Response(JSON.stringify({ attachments: [], uploads: [] }), { status: 200, headers: { 'Content-Type': 'application/json' } })
      }
      if (url === '/api/sessions' || url.startsWith('/api/sessions/')) {
        // Publicação da mensagem (CAS) — devolve a própria sessão enviada.
        const corpo = init?.body ? JSON.parse(String(init.body)) : null
        if (corpo?.session) {
          return new Response(JSON.stringify({ session: { ...corpo.session, persistenceRevision: (corpo.session.persistenceRevision ?? 0) + 1 }, mutationId: corpo.mutationId ?? null, revision: (corpo.session.persistenceRevision ?? 0) + 1 }), { status: 200, headers: { 'Content-Type': 'application/json' } })
        }
        return new Response(JSON.stringify({ sessions: [] }), { status: 200, headers: { 'Content-Type': 'application/json' } })
      }
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    })
    const { container } = render(<App initialSessionSnapshot={testSessions} />)

    await user.click(sessionRow('Ajustar layout single-pane'))
    await user.click(screen.getByRole('button', { name: 'Agente' }))
    await user.click(screen.getByRole('button', { name: /Editar/ }))
    const fileInput = container.querySelector('input[type="file"]')
    if (!(fileInput instanceof HTMLInputElement)) throw new Error('File input not found')

    await user.upload(fileInput, new File(['conteúdo'], 'app.ts', { type: 'text/typescript' }))
    expect(screen.getByRole('group', { name: /app\.ts, arquivo local/ })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Enviar mensagem' }))

    // Publicação com chips: sem texto sintético "Arquivos anexados" (T23) e
    // SEM bubble "Trabalhando" — anexo sem texto nunca dispara run.
    expect(await screen.findByRole('list', { name: 'Anexos enviados' })).toBeInTheDocument()
    expect(screen.getByRole('listitem', { name: /app\.ts, arquivo local/ })).toBeInTheDocument()
    expect(screen.queryByText(/Arquivos anexados/)).not.toBeInTheDocument()
    expect(screen.getByText('· Editar')).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: /app\.ts, arquivo local/ })).not.toBeInTheDocument()
    expect(screen.queryByText('Trabalhando')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Parar execução' })).not.toBeInTheDocument()
  })

  it('preserva o anexo do rascunho ao alternar a superfície mobile', async () => {
    const user = userEvent.setup()
    const originalWidth = window.innerWidth
    const originalTouch = Object.getOwnPropertyDescriptor(window.navigator, 'maxTouchPoints')
    const originalMatchMedia = window.matchMedia
    // O single-pane agora é gated por plataforma móvel (toque/SO), não só pela
    // largura — mockamos um ambiente móvel para exercitar as dock tabs.
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 640 })
    Object.defineProperty(window.navigator, 'maxTouchPoints', { configurable: true, value: 5 })
    window.matchMedia = ((query: string) => ({
      matches: query.includes('coarse'),
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia

    try {
      const { container } = render(<App initialSessionSnapshot={testSessions} />)
      const fileInput = container.querySelector('input[type="file"]')
      if (!(fileInput instanceof HTMLInputElement)) throw new Error('File input not found')

      await user.upload(fileInput, new File(['rascunho'], 'rascunho.md', { type: 'text/markdown' }))
      expect(screen.getByRole('group', { name: /rascunho\.md, arquivo local/ })).toBeInTheDocument()

      await user.click(screen.getByRole('button', { name: /^Editor/ }))
      expect(screen.queryByRole('group', { name: /rascunho\.md, arquivo local/ })).not.toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: /^Chat$/ }))

      expect(screen.getByRole('group', { name: /rascunho\.md, arquivo local/ })).toBeInTheDocument()
    } finally {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalWidth })
      if (originalTouch) Object.defineProperty(window.navigator, 'maxTouchPoints', originalTouch)
      window.matchMedia = originalMatchMedia
    }
  })

  // R-077: no phone, abrir uma superfície mobile empilha uma camada na
  // MobileNavigationStack; a back-navigation (botão Voltar / Escape) dispensa a
  // camada do topo e retorna ao chat quando esvazia.
  it('empilha e dispensa camadas de navegação mobile (back-navigation) no phone (R-077)', async () => {
    const user = userEvent.setup()
    const originalWidth = window.innerWidth
    const originalTouch = Object.getOwnPropertyDescriptor(window.navigator, 'maxTouchPoints')
    const originalMatchMedia = window.matchMedia
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 600 })
    Object.defineProperty(window.navigator, 'maxTouchPoints', { configurable: true, value: 5 })
    window.matchMedia = ((query: string) => ({
      matches: query.includes('coarse'),
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia

    try {
      render(<App initialSessionSnapshot={testSessions} />)

      // Sem camadas, não há botão Voltar.
      expect(screen.queryByRole('button', { name: 'Voltar navegação' })).not.toBeInTheDocument()

      // Abrir "Editor" empilha uma camada full-screen → surge o botão Voltar.
      await user.click(screen.getByRole('button', { name: /^Editor/ }))
      const back = await screen.findByRole('button', { name: 'Voltar navegação' })
      expect(back).toBeInTheDocument()

      // Voltar dispensa a camada do topo e retorna ao chat (pilha vazia).
      await user.click(back)
      expect(screen.queryByRole('button', { name: 'Voltar navegação' })).not.toBeInTheDocument()
      expect(screen.getByRole('button', { name: /^Chat$/ })).toHaveClass('is-active')
    } finally {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalWidth })
      if (originalTouch) Object.defineProperty(window.navigator, 'maxTouchPoints', originalTouch)
      window.matchMedia = originalMatchMedia
    }
  })

  it('mantém histórico do composer isolado por sessão e nested chat', async () => {
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)

    await user.click(sessionRow('Ajustar layout single-pane'))
    const input = screen.getByRole('textbox', { name: 'Mensagem para o agente' })
    await user.type(input, 'consulta histórica da sessão s3')
    await user.click(screen.getByRole('button', { name: 'Enviar mensagem' }))
    await user.click(screen.getByRole('button', { name: 'Parar execução' }))

    const layoutRow = sessionRow('Ajustar layout single-pane')
    await user.click(within(layoutRow).getByRole('button', { name: 'Expandir chats' }))
    await user.click(nestedChat('Cenários de transição'))
    const isolatedInput = screen.getByRole('textbox', { name: 'Mensagem para o agente' })
    isolatedInput.focus()
    await user.keyboard('{ArrowUp}')
    expect(isolatedInput).toHaveValue('')

    await user.click(nestedChat('Estratégia de layout'))
    const mainInput = screen.getByRole('textbox', { name: 'Mensagem para o agente' })
    mainInput.focus()
    await user.keyboard('{ArrowUp}')
    expect(mainInput).toHaveValue('consulta histórica da sessão s3')
  })

  it('propaga Ctrl+Enter do composer para o request real da sessão', async () => {
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)

    await user.click(sessionRow('Ajustar layout single-pane'))
    const input = screen.getByRole('textbox', { name: 'Mensagem para o agente' })
    expect(screen.getByRole('button', { name: 'Enviar mensagem' })).toBeDisabled()

    await user.type(input, 'enviar pelo composer')
    await user.keyboard('{Control>}{Enter}{/Control}')

    expect(screen.getByText('enviar pelo composer')).toBeInTheDocument()
    expect(screen.getByText('Trabalhando')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Parar execução' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Parar execução' }))
  })

  it('preserva seleção de chat e oculta/mostra Browser conforme ownership da sessão', async () => {
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)
    await openInitialBrowser(user)

    const nestedUiChat = Array.from(document.querySelectorAll<HTMLElement>('.nested-chat-title'))
      .find((element) => element.textContent === 'Ajustes de UI')
    if (!nestedUiChat) throw new Error('Nested UI chat not found')
    await user.click(nestedUiChat)
    expect(screen.getByRole('tab', { name: /Ajustes de UI/ })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByText('Ajustei os tokens de spacing e as guias de árvore.')).toBeInTheDocument()

    await user.click(sessionRow('Revisar alterações do workbench'))
    expect(browserEditorTab()).not.toBeInTheDocument()
    await user.click(sessionRow('Replicar a Janela de Agentes'))
    expect(browserEditorTab()).toBeInTheDocument()
  })

  it('cria, seleciona, navega, recarrega, reporta erro e fecha múltiplas abas Browser no Editor', async () => {
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)
    await openInitialBrowser(user)

    const editorTabs = () => Array.from(document.querySelectorAll<HTMLElement>('.editor-tab[role="tab"]'))
    const browserFrame = () => screen.getByTitle(/Browser https:\/\//) as HTMLIFrameElement
    const browserTabTitles = () => editorTabs().map((tab) => tab.querySelector('.editor-tab-title')?.textContent)

    expect(editorTabs()).toHaveLength(1)
    // B3: o browser é criado por clique (assíncrono) — em jsdom o `load` do
    // iframe srcdoc pode já ter disparado; o ciclo loading→ready é provado abaixo.
    expect(screen.getByText(/^(Carregando|Pronto)$/)).toBeInTheDocument()
    await createBrowserTab(user)
    await createBrowserTab(user)
    expect(editorTabs()).toHaveLength(3)
    expect(browserTabTitles()).toEqual(['Browser', 'Browser 2', 'Browser 3'])

    const secondTab = editorTabs().find((tab) => tab.querySelector('.editor-tab-title')?.textContent === 'Browser 2')
    if (!secondTab) throw new Error('Second Browser tab not found')
    await user.click(secondTab)
    expect(secondTab).toHaveAttribute('aria-selected', 'true')

    const initialFrame = browserFrame()
    fireEvent.load(initialFrame)
    expect(screen.getByText('Pronto')).toBeInTheDocument()

    const address = screen.getByRole('textbox', { name: 'Endereço' })
    await user.clear(address)
    await user.type(address, 'example.test/next')
    await user.keyboard('{Enter}')
    expect(address).toHaveValue('https://example.test/next')
    expect(screen.getByRole('button', { name: 'Voltar' })).not.toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Voltar' }))
    expect(screen.getByRole('textbox', { name: 'Endereço' })).toHaveValue('https://agents.local/sessions/s1')
    expect(screen.getByRole('button', { name: 'Avançar' })).not.toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Avançar' }))
    expect(screen.getByRole('textbox', { name: 'Endereço' })).toHaveValue('https://example.test/next')

    const frameBeforeReload = browserFrame()
    await user.click(screen.getByRole('button', { name: 'Recarregar' }))
    await waitFor(() => expect(browserFrame()).not.toBe(frameBeforeReload))

    const invalidAddress = screen.getByRole('textbox', { name: 'Endereço' })
    await user.clear(invalidAddress)
    await user.type(invalidAddress, 'https://')
    await user.keyboard('{Enter}')
    expect(screen.getByText('Falha')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Verifique o endereço')
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    fireEvent.load(browserFrame())
    expect(screen.getByText('Pronto')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '375' }))
    expect(browserFrame().parentElement).toHaveClass('is-mobile')
    await user.click(screen.getByRole('button', { name: '768' }))
    expect(browserFrame().parentElement).toHaveClass('is-tablet')
    await user.click(screen.getByRole('button', { name: 'Desk' }))
    expect(browserFrame().parentElement).not.toHaveClass('is-tablet')
    expect(browserFrame().parentElement).not.toHaveClass('is-mobile')

    const closeTab = async (title: string) => {
      const tab = editorTabs().find((candidate) => candidate.querySelector('.editor-tab-title')?.textContent === title)
      if (!tab) throw new Error(`Browser tab not found: ${title}`)
      const close = tab.querySelector<HTMLElement>('.editor-tab-close')
      if (!close) throw new Error(`Close button not found: ${title}`)
      await user.click(close)
    }

    await closeTab('Browser 2')
    expect(browserTabTitles()).toEqual(['Browser', 'Browser 3'])
    await closeTab('Browser 3')
    await closeTab('Browser')
    expect(editorTabs()).toHaveLength(0)
    expect(screen.queryByRole('textbox', { name: 'Endereço' })).not.toBeInTheDocument()
    // Windows/jsdom: instrumentado até os últimos fechamentos antes de 20 s.
    // Este caso percorre dezenas de interações; mantém todas as expectativas.
  }, 60_000)

  it('seleciona a próxima aba correta ao fechar e expõe o tabpanel ativo', async () => {
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)
    await openInitialBrowser(user)

    const editorTabs = () => Array.from(document.querySelectorAll<HTMLElement>('.editor-tab[role="tab"]'))
    const tabByTitle = (title: string) => editorTabs().find((tab) => tab.querySelector('.editor-tab-title')?.textContent === title)
    const close = async (title: string) => {
      const tab = tabByTitle(title)
      if (!tab) throw new Error(`Editor tab not found: ${title}`)
      const closeButton = within(tab).getByRole('button', { name: `Fechar ${title}` })
      await user.click(closeButton)
    }

    await createBrowserTab(user)
    await createBrowserTab(user)
    const browserTwo = tabByTitle('Browser 2')
    if (!browserTwo) throw new Error('Browser 2 tab not found')
    await user.click(browserTwo)
    expect(browserTwo).toHaveAttribute('aria-selected', 'true')
    expect(within(screen.getByRole('region', { name: 'Área principal do editor' })).getByRole('tabpanel')).toHaveAttribute('aria-labelledby', browserTwo.id)

    await close('Browser 2')
    expect(tabByTitle('Browser 3')).toHaveAttribute('aria-selected', 'true')
    await close('Browser 3')
    expect(tabByTitle('Browser')).toHaveAttribute('aria-selected', 'true')
    await close('Browser')
    // CAT-A1/A2: ao fechar a última aba, a área do editor desaparece — não fica
    // mais um editor vazio fixo em 50%. 5.7 fix (homologação 2026-10-01): a barra
    // "Detalhes" não nasce aberta, então o chat centraliza direto (CAT-H5).
    expect(screen.queryByTestId('editor-empty-state')).not.toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Área principal do editor' })).not.toBeInTheDocument()
    expect(document.querySelector('.desktop-surface-group.chat-centered')).not.toBeNull()
    // 5.8-c1 (RF-P-05): não há mais coluna "Detalhes" nem toggle — o estado "detail-only" deixou de existir.
    expect(screen.queryByRole('button', { name: 'Alternar barra auxiliar' })).not.toBeInTheDocument()
  })

  it('direciona cópia, feedback e denúncia ao painel B com a sessão A ativa no grid', async () => {
    const user = userEvent.setup()
    const clipboard = vi.spyOn(navigator.clipboard, 'writeText')
    const prompt = 'Pergunta da sessão B'
    const final = 'Resposta da sessão B\n\n```ts\nconst primeiro = 1\n```\n\n```ts\nconst segundo = 2\n```'
    const chatId = 'chat-local'
    const snapshots = testSessions.slice(0, 2).map((session, index) => ({
      ...session,
      mainChatId: chatId,
      chats: [{
        ...session.chats[0],
        id: chatId,
        messages: [
          { ...session.chats[0].messages[0], id: 'pergunta', content: index === 0 ? 'Pergunta da sessão A' : prompt },
          { ...session.chats[0].messages[1], id: 'resposta', content: index === 0 ? 'Resposta da sessão A' : final },
        ],
      }],
    }))
    render(<App initialSessionSnapshot={snapshots} />)

    fireEvent.contextMenu(sessionRow(snapshots[1].title))
    await user.click(screen.getByRole('menuitem', { name: 'Abrir ao lado' }))
    const panelA = screen.getByRole('group', { name: `Sessão ${snapshots[0].title}` })
    const panelB = screen.getByRole('group', { name: `Sessão ${snapshots[1].title}` })
    fireEvent.mouseDown(panelA)
    await waitFor(() => expect(panelA).toHaveAttribute('aria-current', 'true'))

    // A ativação por teclado no painel B não aciona o mousedown que seleciona esse painel.
    const press = async (element: HTMLElement) => {
      element.focus()
      await user.keyboard('{Enter}')
      expect(panelA).toHaveAttribute('aria-current', 'true')
      expect(panelB).not.toHaveAttribute('aria-current')
    }
    const b = within(panelB)
    await press(b.getAllByRole('button', { name: 'Copiar código' })[1])
    expect(clipboard.mock.calls).toEqual([['const segundo = 2']])
    expect(screen.getByRole('status')).toHaveTextContent('Código copiado')

    await press(b.getAllByRole('button', { name: 'Copiar' })[1])
    expect(clipboard.mock.calls).toEqual([['const segundo = 2'], [final]])
    expect(screen.getByRole('status')).toHaveTextContent('Mensagem copiada')

    await press(b.getByRole('button', { name: 'Mais ações' }))
    await press(b.getByRole('menuitem', { name: 'Copiar tudo' }))
    expect(clipboard.mock.calls).toEqual([['const segundo = 2'], [final], [`${prompt}\n\n${final}`]])
    expect(screen.getByRole('status')).toHaveTextContent('Todas as mensagens copiadas')

    await press(b.getByRole('button', { name: 'Mais ações' }))
    await press(b.getByRole('menuitem', { name: 'Copiar resposta final' }))
    expect(clipboard.mock.calls).toEqual([['const segundo = 2'], [final], [`${prompt}\n\n${final}`], [final]])
    expect(screen.getByRole('status')).toHaveTextContent('Resposta final copiada')

    await press(b.getByRole('button', { name: 'Útil' }))
    expect(b.getByRole('button', { name: 'Útil' })).toHaveAttribute('aria-pressed', 'true')
    expect(b.getByRole('button', { name: 'Não útil' })).toHaveAttribute('aria-pressed', 'false')
    expect(within(panelA).getByRole('button', { name: 'Útil' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('status')).toHaveTextContent('Feedback útil registrado')

    await press(b.getByRole('button', { name: 'Não útil' }))
    expect(b.getByRole('button', { name: 'Não útil' })).toHaveAttribute('aria-pressed', 'true')
    expect(b.getByRole('button', { name: 'Útil' })).toHaveAttribute('aria-pressed', 'false')
    expect(within(panelA).getByRole('button', { name: 'Não útil' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('status')).toHaveTextContent('Feedback não útil registrado')

    await press(b.getByRole('button', { name: 'Relatar problema' }))
    expect(b.getByRole('button', { name: 'Relatar problema' })).toHaveAttribute('aria-pressed', 'true')
    expect(within(panelA).getByRole('button', { name: 'Relatar problema' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('status')).toHaveTextContent('Relato marcado nesta conversa (sem análise automática)')
  })

  // 5.2 moveu a busca para a Side Bar; a aba "Search" do editor foi
  // removida de propósito. Estes testes interagiam com a busca demo
  // (maquete pré-4.6), nunca vista pelo usuário. Destino: D2.60, junto
  // dos 2 skips do c3. Cobertura equivalente: E2E sessao_13_search
  // (14/14) + sessao_13_search_backend (6/6) + sessao_14 T9/T15 +
  // sessao_15 T6–T9 (nova, RF-06).
  it.skip('navega pelas tabs por teclado e cria Files, Search e Changes no menu de nova aba', async () => {
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)
    await openInitialBrowser(user)

    await createBrowserTab(user)
    const browserTwo = Array.from(document.querySelectorAll<HTMLElement>('.editor-tab[role="tab"]')).find((tab) => tab.querySelector('.editor-tab-title')?.textContent === 'Browser 2')
    if (!browserTwo) throw new Error('Browser 2 tab not found')
    browserTwo.focus()
    await user.keyboard('{Home}')
    expect(screen.getByRole('tab', { name: 'Browser' })).toHaveAttribute('aria-selected', 'true')
    await user.keyboard('{End}')
    expect(screen.getByRole('tab', { name: 'Browser 2' })).toHaveAttribute('aria-selected', 'true')

    const editorPane = screen.getByRole('region', { name: 'Área principal do editor' })
    const addTab = screen.getByRole('button', { name: 'Adicionar aba do editor' })
    await user.click(addTab)
    expect(screen.getByRole('menu', { name: 'Novas abas do editor' })).toBeInTheDocument()
    // FATIA 15 Onda 3 (D169): "Files" e "Search" SAÍRAM do menu "+".
    //  • Files abria uma aba com "Conteúdo indisponível — workspace" (placeholder,
    //    medido no browser): nunca foi um arquivo. Caminho real = Explorer.
    //  • Search não abria superfície nenhuma: `openSearch` ativa a view `search`
    //    da Side Bar desde a 5.2.
    // A asserção abaixo virou o CONTRÁRIO do que era: prova que os itens não
    // existem mais, em vez de sumir com a cobertura sem registro.
    await user.click(addTab)
    expect(screen.queryByRole('menuitem', { name: 'Files' })).not.toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Search' })).not.toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Changes' })).not.toBeInTheDocument()
    await user.keyboard('{Escape}')

    await user.click(screen.getByRole('button', { name: 'Abrir alterações no editor' }))
    expect(within(editorPane).getByRole('tab', { name: 'Branch Changes' })).toHaveAttribute('aria-selected', 'true')
  })

  // 5.2 moveu a busca para a Side Bar; a aba "Search" do editor foi
  // removida de propósito. Estes testes interagiam com a busca demo
  // (maquete pré-4.6), nunca vista pelo usuário. Destino: D2.60, junto
  // dos 2 skips do c3. Cobertura equivalente: E2E sessao_13_search
  // (14/14) + sessao_13_search_backend (6/6) + sessao_14 T9/T15 +
  // sessao_15 T6–T9 (nova, RF-06).
  it.skip('restaura a tab ativa própria da sessão sem remover Search ou arquivos compartilhados', async () => {
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)

    await user.click(screen.getByRole('button', { name: 'Abrir alterações no editor' }))
    expect(screen.getByRole('tab', { name: 'Branch Changes' })).toHaveAttribute('aria-selected', 'true')
    await user.click(screen.getByRole('button', { name: 'Abrir busca no editor' }))
    expect(editorTab('Search')).toHaveAttribute('aria-selected', 'true')
    await user.click(screen.getByRole('tab', { name: 'Branch Changes' }))
    expect(screen.getByRole('tab', { name: 'Branch Changes' })).toHaveAttribute('aria-selected', 'true')

    await user.click(sessionRow('Revisar alterações do workbench'))
    expect(screen.queryByRole('tab', { name: 'Branch Changes' })).not.toBeInTheDocument()
    expect(editorTab('Search')).toHaveAttribute('aria-selected', 'true')

    await user.click(sessionRow('Replicar a Janela de Agentes'))
    expect(screen.getByRole('tab', { name: 'Branch Changes' })).toHaveAttribute('aria-selected', 'true')
    expect(editorTab('Search')).toBeInTheDocument()
  })

  it('preserva Browser por sessão e remove todos os browsers ao arquivar ou excluir', async () => { 
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)
    await openInitialBrowser(user)

    const editorTabs = () => Array.from(document.querySelectorAll<HTMLElement>('.editor-tab[role="tab"]'))
    await createBrowserTab(user)
    await user.click(sessionRow('Revisar alterações do workbench'))
    expect(editorTabs()).toHaveLength(0)

    await user.click(screen.getByRole('button', { name: 'Abrir navegador no editor' }))
    expect(editorTabs()).toHaveLength(1)
    expect(editorTabs()[0]).toHaveAttribute('data-session-id', 's2')
    expect(editorTabs()[0]).toHaveAttribute('data-browser-id')
    expect(screen.getByRole('textbox', { name: 'Endereço' })).toHaveValue('https://agents.local/sessions/s2')

    await user.click(sessionRow('Replicar a Janela de Agentes'))
    expect(editorTabs()).toHaveLength(2)
    expect(editorTabs().every((tab) => tab.dataset.sessionId === 's1')).toBe(true)
    const s1SecondTab = editorTabs().find((tab) => tab.querySelector('.editor-tab-title')?.textContent === 'Browser 2')
    if (!s1SecondTab) throw new Error('Second session Browser tab not found')
    await user.click(s1SecondTab)
    const s1Address = screen.getByRole('textbox', { name: 'Endereço' })
    await user.clear(s1Address)
    await user.type(s1Address, 's1-private.test')
    await user.keyboard('{Enter}')
    expect(s1Address).toHaveValue('https://s1-private.test/')
    await user.click(screen.getByRole('button', { name: '375' }))
    expect(screen.getByTitle(/Browser https:\/\//).parentElement).toHaveClass('is-mobile')

    await user.click(sessionRow('Revisar alterações do workbench'))
    expect(editorTabs()).toHaveLength(1)
    expect(screen.getByRole('textbox', { name: 'Endereço' })).toHaveValue('https://agents.local/sessions/s2')

    await user.click(sessionRow('Replicar a Janela de Agentes'))
    expect(editorTabs()).toHaveLength(2)
    expect(screen.getByRole('textbox', { name: 'Endereço' })).toHaveValue('https://s1-private.test/')
    expect(screen.getByTitle(/Browser https:\/\//).parentElement).toHaveClass('is-mobile')
    const restoredBrowserTab = editorTabs().find((tab) => tab.querySelector('.editor-tab-title')?.textContent === 'Browser 2')
    expect(restoredBrowserTab).toHaveAttribute('aria-selected', 'true')

    await user.click(within(sessionRow('Replicar a Janela de Agentes')).getByRole('button', { name: 'Arquivar' }))
    expect(editorTabs()).toHaveLength(0)
    await user.click(sessionRow('Revisar alterações do workbench'))
    expect(editorTabs()).toHaveLength(1)

    await user.click(within(sessionRow('Revisar alterações do workbench')).getByRole('button', { name: 'Excluir sessão' }))
    await aceitarDialogoExclusao(user)
    expect(editorTabs()).toHaveLength(0)
    expect(screen.queryByRole('textbox', { name: 'Endereço' })).not.toBeInTheDocument()
    expect(screen.queryByText('Revisar alterações do workbench')).not.toBeInTheDocument()
  })

  // 5.2 moveu a busca para a Side Bar; a aba "Search" do editor foi
  // removida de propósito. Estes testes interagiam com a busca demo
  // (maquete pré-4.6), nunca vista pelo usuário. Destino: D2.60, junto
  // dos 2 skips do c3. Cobertura equivalente: E2E sessao_13_search
  // (14/14) + sessao_13_search_backend (6/6) + sessao_14 T9/T15 +
  // sessao_15 T6–T9 (nova, RF-06).
  it.skip('abre Search no Editor com foco, filtra, conta, destaca, mostra vazio e abre arquivo', async () => {
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)
    await openInitialBrowser(user)

    await user.click(screen.getByRole('button', { name: 'Abrir busca no editor' }))
    const searchInput = screen.getByRole('textbox', { name: 'Pesquisar no workspace' })
    expect(searchInput).toHaveFocus()
    expect(editorTab(/Search/)).toHaveAttribute('aria-selected', 'true')
    expect(document.querySelector('.auxiliary-bar .search-view')).toBeNull()
    expect(screen.getByText('1 resultado')).toBeInTheDocument()
    expect(document.querySelector('.search-result-line mark')).toHaveTextContent('menubar')

    await user.clear(searchInput)
    await user.type(searchInput, 'active session')
    expect(screen.getByText('1 resultado')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /sessionBrowserView\.ts, linha 58/ })).toBeInTheDocument()
    expect(document.querySelector('.search-result-line mark')).toHaveTextContent('active session')

    await user.clear(searchInput)
    await user.type(searchInput, 'sessionBrowserView')
    expect(screen.getByText('1 resultado')).toBeInTheDocument()
    expect(document.querySelector('.search-result-meta mark')).toHaveTextContent('sessionBrowserView')

    await user.clear(searchInput)
    await user.type(searchInput, 'term-that-does-not-exist')
    expect(screen.getByText('0 resultados')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Nenhum resultado')

    await user.clear(searchInput)
    await user.type(searchInput, 'menubar')
    const resultButton = document.querySelector<HTMLButtonElement>('.search-result')
    if (!resultButton) throw new Error('Search result button not found')
    await user.click(resultButton)

    const fileTab = screen.getByRole('tab', { name: /titlebarPart\.ts/ })
    expect(fileTab).toHaveAttribute('aria-selected', 'true')
    expect(screen.queryByRole('textbox', { name: 'Pesquisar no workspace' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Abrir alterações no editor' }))
    expect(screen.getByRole('tab', { name: /Branch Changes/ })).toHaveAttribute('aria-selected', 'true')
    const browserTab = document.querySelector<HTMLElement>('.editor-tab[role="tab"][data-browser-id]')
    if (!browserTab) throw new Error('Browser editor tab not found after opening Search result')
    await user.click(browserTab)
    expect(screen.getByRole('textbox', { name: 'Endereço' })).toBeInTheDocument()

    await user.click(editorTab(/Search/))
    expect(screen.getByRole('textbox', { name: 'Pesquisar no workspace' })).toHaveValue('menubar')
  })

  // FATIA-05 5.3 (decisão A do usuário, 2026-09-30 — D2.60): a maquete "Changes N" (initialDiffFiles/buildProjectDiffFiles,
  // ChangesDetails, Branch Changes com dados simulados) foi REMOVIDA de vez (docs/24 §4 5.3, RF-05). Este teste exercitava
  // só a maquete do shell (não o motor Git real — coberto por sessao_14b/14c/14d + spec 15 T10–T15). Lógica intacta, pulado.
  it.skip('abre Branch Changes como aba do Editor, lista arquivos, seleciona o diff e preserva a seleção por sessão', async () => {
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)
    await openInitialBrowser(user)

    await user.click(screen.getByRole('button', { name: 'Abrir alterações no editor' }))
    const diffTab = screen.getByRole('tab', { name: /Branch Changes/ })
    expect(diffTab).toHaveAttribute('aria-selected', 'true')
    expect(diffTab).toHaveAttribute('data-session-id', 's1')
    expect(document.querySelector('.auxiliary-bar .diff-view')).toBeNull()
    expect(screen.getByText('4 arquivos')).toBeInTheDocument()
    expect(screen.getByText('src/browser/parts/titlebarPart.ts')).toBeInTheDocument()
    expect(screen.getByText('Original')).toBeInTheDocument()
    expect(screen.getByText('Modificado')).toBeInTheDocument()
    expect(document.querySelector('.diff-selected-editor[data-selected-diff-id="diff-1"]')).toBeInTheDocument()

    const secondFileHeader = screen.getByRole('button', { name: 'Selecionar src/contrib/sessions/browser/media/sessionsList.css' })
    await user.click(secondFileHeader)
    expect(secondFileHeader).toHaveAttribute('aria-pressed', 'true')
    expect(document.querySelector('.diff-entry[data-diff-file-id="diff-1"]')).not.toHaveClass('is-active')
    expect(document.querySelector('.diff-selected-editor[data-selected-diff-id="diff-2"]')).toBeInTheDocument()

    const thirdFileHeader = screen.getByRole('button', { name: 'Selecionar src/contrib/browserView/browser/sessionBrowserView.ts' })
    thirdFileHeader.focus()
    fireEvent.keyDown(thirdFileHeader, { key: ' ', code: 'Space' })
    expect(screen.getByRole('button', { name: 'Selecionar src/contrib/browserView/browser/sessionBrowserView.ts' })).toHaveAttribute('aria-pressed', 'true')
    expect(document.querySelector('.diff-selected-editor[data-selected-diff-id="diff-3"]')).toBeInTheDocument()

    const browserTab = document.querySelector<HTMLElement>('.editor-tab[role="tab"][data-browser-id]')
    if (!browserTab) throw new Error('Browser editor tab not found')
    await user.click(browserTab)
    await user.click(screen.getByRole('tab', { name: /Branch Changes/ }))
    expect(document.querySelector('.diff-selected-editor[data-selected-diff-id="diff-3"]')).toBeInTheDocument()

    await user.click(sessionRow('Revisar alterações do workbench'))
    expect(screen.queryByRole('tab', { name: /Branch Changes/ })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Abrir alterações no editor' }))
    const secondSessionDiffTab = screen.getByRole('tab', { name: /Branch Changes/ })
    expect(secondSessionDiffTab).toHaveAttribute('data-session-id', 's2')
    expect(document.querySelector('.diff-selected-editor[data-selected-diff-id="diff-1"]')).toBeInTheDocument()

    await user.click(sessionRow('Replicar a Janela de Agentes'))
    const restoredDiffTab = screen.getByRole('tab', { name: /Branch Changes/ })
    await user.click(restoredDiffTab)
    expect(restoredDiffTab).toHaveAttribute('data-session-id', 's1')
    expect(document.querySelector('.diff-selected-editor[data-selected-diff-id="diff-3"]')).toBeInTheDocument()
  })

  // FATIA-05 5.3 (decisão A do usuário, 2026-09-30 — D2.60): a maquete "Changes N" (initialDiffFiles/buildProjectDiffFiles,
  // ChangesDetails, Branch Changes com dados simulados) foi REMOVIDA de vez (docs/24 §4 5.3, RF-05). Este teste exercitava
  // só a maquete do shell (não o motor Git real — coberto por sessao_14b/14c/14d + spec 15 T10–T15). Lógica intacta, pulado.
  it.skip('executa as ações de Diff por arquivo e em lote com feedback observável e isolamento por sessão', async () => {
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)

    await user.click(screen.getByRole('button', { name: 'Abrir alterações no editor' }))

    const entry = (id: string): HTMLElement => {
      const element = document.querySelector<HTMLElement>(`.diff-entry[data-diff-file-id="${id}"]`)
      if (!element) throw new Error(`Diff entry not found: ${id}`)
      return element
    }

    const first = entry('diff-1')
    const viewed = within(first).getByRole('button', { name: 'Viewed' })
    await user.click(viewed)
    expect(viewed).toHaveAttribute('aria-pressed', 'true')
    expect(first).toHaveClass('is-viewed')
    expect(first.querySelector('.diff-code-preview')).toBeNull()
    expect(screen.getByText('Arquivo marcado como Viewed')).toBeInTheDocument()

    await user.click(viewed)
    expect(viewed).toHaveAttribute('aria-pressed', 'false')
    expect(first.querySelector('.diff-code-preview')).toBeInTheDocument()
    expect(screen.getByText('Arquivo reaberto para revisão')).toBeInTheDocument()

    await user.click(within(first).getByRole('button', { name: 'Aceitar src/browser/parts/titlebarPart.ts' }))
    expect(within(first).getByText('Aceito')).toBeInTheDocument()
    expect(screen.getByText('Alteração aceita')).toBeInTheDocument()

    await user.click(within(first).getByRole('button', { name: 'Reverter src/browser/parts/titlebarPart.ts' }))
    expect(within(first).getByText('Revertido')).toBeInTheDocument()
    expect(screen.getByText('Alteração revertida')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Aceitar tudo' }))
    expect(document.querySelectorAll('.diff-resolution.accepted')).toHaveLength(4)
    expect(screen.getByText('Todas as alterações foram aceitas')).toBeInTheDocument()
    const toolbarStats = document.querySelector('.diff-toolbar-stats')
    expect(toolbarStats).toHaveTextContent('+0')
    expect(toolbarStats).toHaveTextContent('−0')

    await user.click(screen.getByRole('button', { name: 'Reverter tudo' }))
    expect(document.querySelectorAll('.diff-resolution.reverted')).toHaveLength(4)
    expect(screen.getByText('Todas as alterações foram revertidas')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Commit' }))
    expect(screen.getByText('Commit preparado para a sessão')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Criar PR' }))
    expect(screen.getByText('Pull request preparado')).toBeInTheDocument()

    await user.click(sessionRow('Revisar alterações do workbench'))
    await user.click(screen.getByRole('button', { name: 'Abrir alterações no editor' }))
    expect(document.querySelectorAll('.diff-resolution.pending')).toHaveLength(4)

    await user.click(sessionRow('Replicar a Janela de Agentes'))
    await user.click(screen.getByRole('button', { name: 'Abrir alterações no editor' }))
    expect(document.querySelectorAll('.diff-resolution.reverted')).toHaveLength(4)
  })

  // c3 da FATIA-05 removeu a aba "Files" da barra auxiliar (a árvore
  // migrou para a Side Bar). Este teste clicava na maquete "Workspace
  // Files", já aposentada na FATIA-04. Destino junto com D2.54 (docs/05).
  // Cobertura equivalente: E2E sessao_15_activity_bar T5 + sessao_12_explorer.
  it.skip('audita Changes, Files e Checks da barra auxiliar com ações reais e isolamento por sessão', async () => {
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)

    // A aba padrão é Browser, que oculta o detalhe transitoriamente (R-044).
    // Ativa a aba Changes do editor para revelar o painel de detalhes.
    await user.click(screen.getByRole('button', { name: 'Abrir alterações no editor' }))
    const auxiliary = () => screen.getByRole('complementary', { name: 'Barra auxiliar' })
    expect(auxiliary()).toBeInTheDocument()

    await user.click(within(auxiliary()).getByRole('tab', { name: /Files/ }))
    expect(screen.getByText('Workspace Files')).toBeInTheDocument()
    const browserFolder = screen.getByRole('button', { name: 'Recolher pasta browser' })
    await user.click(browserFolder)
    expect(browserFolder).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('button', { name: 'Abrir arquivo parts/titlebarPart.ts' })).not.toBeInTheDocument()

    // (E4) A visibilidade da barra auxiliar e o container ativo (Changes/Files)
    // são estado por sessão: ao trocar para a s2 — nunca aberta — o detalhe
    // volta ao padrão (oculto). Reabrimos o detalhe para auditar a s2.
    await user.click(sessionRow('Revisar alterações do workbench'))
    expect(screen.queryByRole('complementary', { name: 'Barra auxiliar' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Abrir alterações no editor' }))
    await user.click(within(auxiliary()).getByRole('tab', { name: /Files/ }))
    // A pasta browser da s2 continua expandida — isolada da s1.
    expect(screen.getByRole('button', { name: 'Recolher pasta browser' })).toBeInTheDocument()

    // Ao voltar para a s1, o estado capturado é restaurado (detalhe visível,
    // aba Files) e a pasta browser continua recolhida.
    await user.click(sessionRow('Replicar a Janela de Agentes'))
    expect(auxiliary()).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Expandir pasta browser' })).toHaveAttribute('aria-expanded', 'false')
    await user.click(screen.getByRole('button', { name: 'Expandir pasta browser' }))
    await user.click(screen.getByRole('button', { name: 'Abrir arquivo parts/titlebarPart.ts' }))
    expect(screen.getByRole('tab', { name: /titlebarPart\.ts/ })).toHaveAttribute('aria-selected', 'true')

    await user.click(within(auxiliary()).getByRole('tab', { name: /Changes/ }))
    const checksHeader = screen.getByRole('button', { name: 'Alternar Checks' })
    expect(checksHeader).toHaveAttribute('aria-expanded', 'true')
    await user.click(checksHeader)
    expect(checksHeader).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByText('Typecheck')).not.toBeInTheDocument()

    // Isolamento de Checks por sessão: a s2 restaura seu detalhe (aba Files);
    // trocamos para Changes e confirmamos que seus Checks seguem expandidos.
    await user.click(sessionRow('Revisar alterações do workbench'))
    await user.click(within(auxiliary()).getByRole('tab', { name: /Changes/ }))
    expect(screen.getByRole('button', { name: 'Alternar Checks' })).toHaveAttribute('aria-expanded', 'true')
    // De volta à s1: detalhe restaurado na aba Changes e Checks ainda recolhidos.
    await user.click(sessionRow('Replicar a Janela de Agentes'))
    expect(screen.getByRole('button', { name: 'Alternar Checks' })).toHaveAttribute('aria-expanded', 'false')
    await user.click(screen.getByRole('button', { name: 'Alternar Checks' }))

    await user.click(screen.getByRole('button', { name: 'Executar novamente' }))
    expect(screen.getByRole('status')).toHaveTextContent('Checks executados novamente (mock)')
    await user.click(screen.getByRole('button', { name: 'Abrir Accessibility no GitHub' }))
    expect(screen.getByRole('status')).toHaveTextContent('Accessibility aberto no GitHub (mock)')

    await user.click(screen.getByRole('button', { name: 'Revisar' }))
    expect(screen.getByRole('tab', { name: /Branch Changes/ })).toHaveAttribute('aria-selected', 'true')
    await user.click(screen.getByRole('button', { name: 'Abrir diff src/browser/parts/titlebarPart.ts' }))
    expect(document.querySelector('.diff-selected-editor[data-selected-diff-id="diff-1"]')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Preparar PR' }))
    expect(screen.getByRole('status')).toHaveTextContent('Pull request preparado')

    await user.click(screen.getByRole('button', { name: 'Fechar barra auxiliar' }))
    expect(screen.queryByRole('complementary', { name: 'Barra auxiliar' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Alternar barra auxiliar' }))
    expect(auxiliary()).toBeInTheDocument()
  })

  // FATIA-05 5.3 (decisão A do usuário, 2026-09-30 — D2.60): a maquete "Changes N" (initialDiffFiles/buildProjectDiffFiles,
  // ChangesDetails, Branch Changes com dados simulados) foi REMOVIDA de vez (docs/24 §4 5.3, RF-05). Este teste exercitava
  // só a maquete do shell (não o motor Git real — coberto por sessao_14b/14c/14d + spec 15 T10–T15). Lógica intacta, pulado.
  it.skip('build the project → changes view (package.json/build.ts/index.ts) + Merge + Abrir terminal (R-060/R-063)', async () => {
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)

    // Envia "build the project" no chat de uma sessão com composer visível.
    await user.click(sessionRow('Ajustar layout single-pane'))
    const input = screen.getByRole('textbox', { name: 'Mensagem para o agente' })
    await user.type(input, 'build the project')
    await user.click(screen.getByRole('button', { name: 'Enviar mensagem' }))

    // Após a resposta, o changeset de build aparece na changes view.
    await user.click(await screen.findByRole('button', { name: 'Abrir alterações no editor' }))
    const auxiliary = () => screen.getByRole('complementary', { name: 'Barra auxiliar' })
    await user.click(within(auxiliary()).getByRole('tab', { name: /Changes/ }))

    await waitFor(() => {
      expect(within(auxiliary()).getByRole('button', { name: 'Abrir diff package.json' })).toBeInTheDocument()
    })
    expect(within(auxiliary()).getByRole('button', { name: 'Abrir diff build.ts' })).toBeInTheDocument()
    expect(within(auxiliary()).getByRole('button', { name: 'Abrir diff src/index.ts' })).toBeInTheDocument()

    // index.ts abre no diff editor.
    await user.click(within(auxiliary()).getByRole('button', { name: 'Abrir diff src/index.ts' }))
    expect(document.querySelector('.diff-selected-editor[data-selected-diff-id="build-index-ts"]')).toBeInTheDocument()

    // "Abrir terminal" torna o terminal visível (toast de confirmação).
    await user.click(within(auxiliary()).getByRole('button', { name: 'Abrir terminal' }))
    expect(await screen.findByText('Terminal aberto')).toBeInTheDocument()

    // Merge mescla as alterações e esvazia a changes view.
    await user.click(within(auxiliary()).getByRole('button', { name: 'Merge' }))
    expect(await screen.findByText(/mesclado/)).toBeInTheDocument()
    await waitFor(() => {
      expect(within(auxiliary()).queryByRole('button', { name: 'Abrir diff build.ts' })).not.toBeInTheDocument()
    })
  })

  it('mostra empty state coerente quando a sessão não possui alterações', async () => {
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)

    await user.click(screen.getByRole('button', { name: 'Abrir alterações no editor' }))

    expect(screen.getByTestId('diff-empty-state')).toHaveTextContent('Sem alterações pendentes')
    expect(screen.getByTestId('diff-empty-state')).toHaveTextContent('Esta sessão não possui arquivos alterados')
    expect(screen.queryByText('4 arquivos')).not.toBeInTheDocument()
  })

  // FATIA-05 5.3 (decisão A do usuário, 2026-09-30 — D2.60): a maquete "Changes N" (initialDiffFiles/buildProjectDiffFiles,
  // ChangesDetails, Branch Changes com dados simulados) foi REMOVIDA de vez (docs/24 §4 5.3, RF-05). Este teste exercitava
  // só a maquete do shell (não o motor Git real — coberto por sessao_14b/14c/14d + spec 15 T10–T15). Lógica intacta, pulado.
  it.skip('mantém Branch Changes no Editor quando o layout entra em single-pane', async () => {
    const user = userEvent.setup()
    const originalWidth = window.innerWidth
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 760 })

    try {
      render(<App initialSessionSnapshot={testSessions} />)
      await user.click(screen.getByRole('button', { name: 'Abrir alterações no editor' }))

      expect(document.querySelector('.editor-pane .diff-view')).toBeInTheDocument()
      expect(document.querySelector('.auxiliary-bar .diff-view')).toBeNull()
      expect(document.querySelector('.mobile-dock-tabs .dock-tab.is-active')).toHaveTextContent('Editor')
    } finally {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalWidth })
    }
  })

  // E15 (SINGLE_PANE_SCENARIOS.md / R-039): no single-pane o Main Editor tem
  // exatamente 1 group — split/grid ficam desabilitados via serviço de layout.
  it('bloqueia dividir editor no layout single-pane (um único grupo)', async () => {
    const user = userEvent.setup()
    const originalWidth = window.innerWidth
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 720 })
    const originalTouch = Object.getOwnPropertyDescriptor(window.navigator, 'maxTouchPoints')
    const originalMatchMedia = window.matchMedia
    Object.defineProperty(window.navigator, 'maxTouchPoints', { configurable: true, value: 5 })
    window.matchMedia = ((query: string) => ({
      matches: query.includes('coarse'),
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia

    try {
      render(<App initialSessionSnapshot={testSessions} />)
      // Abre o navegador (a toolbar do editor com "Dividir editor" aparece).
      await user.click(screen.getAllByRole('button', { name: 'Abrir navegador no editor' })[0])
      await user.click(screen.getByRole('button', { name: 'Dividir editor' }))
      const toast = await screen.findByRole('status')
      expect(toast).toHaveTextContent('Divisão indisponível')
      // Nenhuma aba extra "Files (divisão)" foi criada.
      expect(screen.queryByText('Files (divisão)')).not.toBeInTheDocument()
    } finally {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalWidth })
      if (originalTouch) Object.defineProperty(window.navigator, 'maxTouchPoints', originalTouch)
      window.matchMedia = originalMatchMedia
    }
  })

  // E15 (MOBILE_DIFF_EDITORS.md / R-049): em single-pane, a aba de Detalhes
  // apresenta a revisão de diff full-screen unificada (MobileDiffView).
  // FATIA-05 5.3 (decisão A do usuário, 2026-09-30 — D2.60): a maquete "Changes N" (initialDiffFiles/buildProjectDiffFiles,
  // ChangesDetails, Branch Changes com dados simulados) foi REMOVIDA de vez (docs/24 §4 5.3, RF-05). Este teste exercitava
  // só a maquete do shell (não o motor Git real — coberto por sessao_14b/14c/14d + spec 15 T10–T15). Lógica intacta, pulado.
  it.skip('mostra o diff unificado full-screen na aba Detalhes em single-pane', async () => {
    const user = userEvent.setup()
    const originalWidth = window.innerWidth
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 560 })
    const originalTouch = Object.getOwnPropertyDescriptor(window.navigator, 'maxTouchPoints')
    const originalMatchMedia = window.matchMedia
    Object.defineProperty(window.navigator, 'maxTouchPoints', { configurable: true, value: 5 })
    window.matchMedia = ((query: string) => ({
      matches: query.includes('coarse'),
      media: query,
      onchange: null,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia

    try {
      render(<App initialSessionSnapshot={testSessions} />)
      // A sessão ativa (s1) tem arquivos alterados. Vai para a aba Detalhes.
      await user.click(screen.getByRole('button', { name: /Detalhes/ }))
      const overlay = screen.getByRole('dialog', { name: 'Revisão de alterações' })
      expect(overlay).toBeInTheDocument()
      // Diff unificado: há linhas adicionadas e/ou removidas renderizadas.
      expect(overlay.querySelector('.mobile-diff-line.is-added, .mobile-diff-line.is-removed')).not.toBeNull()

      // Navegação entre arquivos irmãos (contador avança).
      expect(within(overlay).getByLabelText(/Arquivo 1 de/)).toBeInTheDocument()
      await user.click(within(overlay).getByRole('button', { name: 'Próximo arquivo' }))
      expect(within(overlay).getByLabelText(/Arquivo 2 de/)).toBeInTheDocument()
    } finally {
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalWidth })
      if (originalTouch) Object.defineProperty(window.navigator, 'maxTouchPoints', originalTouch)
      window.matchMedia = originalMatchMedia
    }
  })

  // R-076 (LEIA-ME §5): navegação por teclado com setas move o foco entre as
  // linhas de sessão (roving focus), sem wrap.
  it('navega entre sessões com as setas do teclado', () => {
    render(<App initialSessionSnapshot={testSessions} />)
    const rows = Array.from(document.querySelectorAll<HTMLElement>('.session-row[data-session-nav="true"]'))
    expect(rows.length).toBeGreaterThan(1)

    rows[0].focus()
    expect(document.activeElement).toBe(rows[0])

    fireEvent.keyDown(rows[0], { key: 'ArrowDown' })
    expect(document.activeElement).toBe(rows[1])

    fireEvent.keyDown(rows[1], { key: 'ArrowUp' })
    expect(document.activeElement).toBe(rows[0])

    // Sem wrap: ArrowUp no primeiro mantém o foco no primeiro.
    fireEvent.keyDown(rows[0], { key: 'ArrowUp' })
    expect(document.activeElement).toBe(rows[0])

    // End vai para a última linha.
    fireEvent.keyDown(rows[0], { key: 'End' })
    expect(document.activeElement).toBe(rows[rows.length - 1])
  })

  // E14 (R-022/R-026/R-027/R-028): o Sessions Part grid mostra várias sessões
  // lado a lado quando o usuário abre uma "ao lado"; fechar volta ao single.
  it('abre e fecha uma sessão peer no Sessions Part grid', async () => {
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)

    // Sem grid inicialmente (uma única sessão visível).
    expect(document.querySelector('.sessions-part-grid')).toBeNull()

    // Abre a 2ª sessão "ao lado" pelo menu de contexto de outra linha.
    const rows = Array.from(document.querySelectorAll<HTMLElement>('.session-row'))
    expect(rows.length).toBeGreaterThan(1)
    fireEvent.contextMenu(rows[1])
    await user.click(screen.getByRole('menuitem', { name: 'Abrir ao lado' }))

    // Agora o grid tem 2 leaves.
    const grid = document.querySelector('.sessions-part-grid') as HTMLElement
    expect(grid).not.toBeNull()
    expect(grid.querySelectorAll('.sessions-part-leaf')).toHaveLength(2)

    // Fecha um peer → volta ao arranjo single (sem grid).
    const closeButtons = within(grid).getAllByRole('button', { name: /Fechar sessão .* do grid/ })
    await user.click(closeButtons[0])
    expect(document.querySelector('.sessions-part-grid')).toBeNull()
  })

  // 5.2 moveu a busca para a Side Bar; a aba "Search" do editor foi
  // removida de propósito. Estes testes interagiam com a busca demo
  // (maquete pré-4.6), nunca vista pelo usuário. Destino: D2.60, junto
  // dos 2 skips do c3. Cobertura equivalente: E2E sessao_13_search
  // (14/14) + sessao_13_search_backend (6/6) + sessao_14 T9/T15 +
  // sessao_15 T6–T9 (nova, RF-06).
  it.skip('abre Search pelo atalho Ctrl ou Cmd mais Shift mais F', async () => {
    render(<App initialSessionSnapshot={testSessions} />)

    fireEvent.keyDown(window, { key: 'f', ctrlKey: true, shiftKey: true })
    expect(screen.getByRole('textbox', { name: 'Pesquisar no workspace' })).toHaveFocus()
    expect(editorTab(/Search/)).toHaveAttribute('aria-selected', 'true')
  })

  it('alterna sidebar e terminal pela titlebar (sem botão de barra auxiliar — 5.8-c1)', async () => {
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)

    const workbench = document.querySelector('.workbench') ?? document.body

    // Sidebar começa visível; alterna e verifica o efeito real no layout.
    const sidebarToggle = screen.getByRole('button', { name: 'Alternar lista de sessões' })
    expect(sidebarToggle).toHaveClass('is-active')
    // A barra de sessões está de fato visível (sem is-hidden).
    expect(document.querySelector('.sessions-sidebar')).not.toHaveClass('is-hidden')
    await user.click(sidebarToggle)
    expect(screen.getByRole('button', { name: 'Alternar lista de sessões' })).not.toHaveClass('is-active')
    // ...e agora ela some de fato do layout (bug corrigido: o toggle recolhe a barra).
    expect(document.querySelector('.sessions-sidebar')).toHaveClass('is-hidden')
    // Reexibe para não afetar o restante do teste.
    await user.click(screen.getByRole('button', { name: 'Alternar lista de sessões' }))
    expect(document.querySelector('.sessions-sidebar')).not.toHaveClass('is-hidden')

    // 5.8-c1 (RF-P-05): o botão "Alternar barra auxiliar" não existe mais.
    expect(screen.queryByRole('button', { name: 'Alternar barra auxiliar' })).not.toBeInTheDocument()

    // Terminal: alternar liga o estado is-active.
    const terminalToggle = screen.getByRole('button', { name: 'Alternar terminal' })
    const terminalWasActive = terminalToggle.classList.contains('is-active')
    await user.click(terminalToggle)
    expect(screen.getByRole('button', { name: 'Alternar terminal' }).classList.contains('is-active')).toBe(!terminalWasActive)

    expect(workbench).toBeTruthy()
  })

  it('cria nova sessão pela titlebar e fecha o aviso (toast)', async () => {
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)

    const newSessionButtons = screen.getAllByRole('button', { name: 'Nova sessão' })
    await user.click(newSessionButtons[0])

    // O + GLOBAL abre o SessionLanding e só cria a sessão no primeiro envio.
    expect(screen.getByRole('region', { name: 'Nova sessão' })).toBeInTheDocument()
    const toast = await screen.findByRole('status')
    expect(toast).toHaveTextContent('Nova sessão pronta para escolher contexto')

    await user.click(within(toast).getByRole('button', { name: 'Fechar aviso' }))
    await waitFor(() => {
      expect(screen.queryByText('Nova sessão pronta para escolher contexto')).not.toBeInTheDocument()
    })
  })

  // R-003: uma nova sessão nasce como DRAFT ("Nova sessão") e só entra no
  // catálogo commitado no primeiro envio, quando o título passa a ser derivado
  // do texto enviado (SESSIONS.md §Drafts / §New session).
  it('commita o draft de nova sessão no primeiro envio e deriva o título', async () => {
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)

    const newSessionButtons = screen.getAllByRole('button', { name: 'Nova sessão' })
    await user.click(newSessionButtons[0])

    // Antes do primeiro envio não há sessão fictícia na lista: há somente o landing.
    expect(screen.queryByText('Nova sessão', { selector: '.session-title-text' })).not.toBeInTheDocument()

    // Primeiro envio cria worktree, sessão e deriva o título do texto.
    const input = screen.getByRole('textbox', { name: 'Mensagem para a nova sessão' })
    await user.type(input, 'implementar o fluxo de rascunho de sessão')
    await user.click(screen.getByRole('button', { name: 'Enviar mensagem' }))

    await waitFor(() => {
      expect(sessionRow('implementar o fluxo de rascunho de sessão')).toBeTruthy()
    })
    // 06.4b: o primeiro envio desmonta o Empty State e revela o histórico
    // flexível da sessão, já contendo a mensagem que iniciou a conversa.
    await waitFor(() => {
      expect(screen.queryByRole('region', { name: 'Nova sessão' })).not.toBeInTheDocument()
      expect(
        screen.getAllByText('implementar o fluxo de rascunho de sessão')
          .some((node) => node.closest('.chat-message.is-request')),
      ).toBe(true)
    })
    // O título antigo do draft não sobra na lista.
    expect(screen.queryByText('Nova sessão', { selector: '.session-title-text' })).not.toBeInTheDocument()
  })

  it('o pill do Command Center abre o seletor flutuante de sessões (não cria sessão)', async () => {
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)

    await user.click(screen.getByRole('button', { name: 'Mostrar sessões' }))

    // Abre o quick-pick flutuante e foca o campo de busca; não cria sessão.
    const dialog = screen.getByRole('dialog', { name: 'Buscar sessões' })
    await waitFor(() => expect(within(dialog).getByRole('combobox')).toHaveFocus())
    expect(screen.queryByText('Nova sessão criada')).not.toBeInTheDocument()
  })

  it('filtra, navega por teclado e abre uma sessão pelo seletor flutuante (E9)', async () => {
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)

    await user.click(screen.getByRole('button', { name: 'Mostrar sessões' }))
    const dialog = screen.getByRole('dialog', { name: 'Buscar sessões' })
    const input = within(dialog).getByRole('combobox')
    await user.type(input, 'single-pane')

    // Só a sessão correspondente sobra como opção (além do New Session).
    const options = within(dialog).getAllByRole('option')
    expect(options.some((o) => o.textContent?.includes('Ajustar layout single-pane'))).toBe(true)

    // Enter abre a opção ativa; o seletor fecha e a sessão vira ativa.
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    fireEvent.keyDown(input, { key: 'Enter' })
    expect(screen.queryByRole('dialog', { name: 'Buscar sessões' })).not.toBeInTheDocument()
  })

  // FATIA-05 5.3 (decisão A do usuário, 2026-09-30 — D2.60): a maquete "Changes N" (initialDiffFiles/buildProjectDiffFiles,
  // ChangesDetails, Branch Changes com dados simulados) foi REMOVIDA de vez (docs/24 §4 5.3, RF-05). Este teste exercitava
  // só a maquete do shell (não o motor Git real — coberto por sessao_14b/14c/14d + spec 15 T10–T15). Lógica intacta, pulado.
  it.skip('a Changes pill do cabeçalho abre o diff e revela o editor (E10/R-083)', async () => {
    window.localStorage.clear()
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)
    await openInitialBrowser(user)

    // Oculta o editor (detail-only) para provar que a pill o revela de novo.
    await user.click(screen.getByRole('button', { name: 'Recolher editor' }))
    expect(screen.getByTestId('editor-hidden-content')).toBeInTheDocument()

    // A pill do cabeçalho do chat abre a aba de diff e revela o editor.
    const headerPill = document.querySelector<HTMLButtonElement>('.chat-pane-header .changes-pill')
    if (!headerPill) throw new Error('Changes pill do cabeçalho não encontrada')
    await user.click(headerPill)
    expect(screen.getByRole('tab', { name: /Branch Changes/ })).toHaveAttribute('aria-selected', 'true')
    expect(document.querySelector('.editor-pane .diff-view')).toBeInTheDocument()
    expect(screen.queryByTestId('editor-hidden-content')).not.toBeInTheDocument()
  })

  it('cria uma nova sessão pela ação New Session do seletor flutuante (E9)', async () => {
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)

    await user.click(screen.getByRole('button', { name: 'Mostrar sessões' }))
    const dialog = screen.getByRole('dialog', { name: 'Buscar sessões' })
    await user.click(within(dialog).getByRole('option', { name: /New Session/ }))
    expect(screen.getByRole('region', { name: 'Nova sessão' })).toBeInTheDocument()
    expect(screen.getByText('Nova sessão pronta para escolher contexto')).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: 'Buscar sessões' })).not.toBeInTheDocument()
  })

  it('abre o menu da conta e dispara uma ação real', async () => {
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)

    await user.click(screen.getByRole('button', { name: 'Conta' }))
    await user.click(screen.getByRole('menuitem', { name: 'Perfil' }))

    const toast = await screen.findByRole('status')
    expect(toast).toHaveTextContent('Perfil aberto')
  })

  it('abre Provedores pelo menu da conta na área principal', async () => {
    const user = userEvent.setup()
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      if (String(input) === '/api/providers') return new Response(JSON.stringify({
        provedores: [],
        ativo: null,
        storage: 'fixture',
      }), { status: 200, headers: { 'Content-Type': 'application/json' } })
      return new Response('{}', { status: 404 })
    })
    render(<App initialSessionSnapshot={testSessions} />)

    await user.click(screen.getByRole('button', { name: 'Conta' }))
    await user.click(screen.getByRole('menuitem', { name: 'Provedores' }))

    // U-1 R09: Provedores deixou de ser aba do editor e passou a ser a
    // categoria "Provedores e modelos" do modal unificado. A prova agora é a
    // moldura correta + o conteúdo real da Casa, e a AUSÊNCIA da aba antiga.
    const dialogo = await screen.findByRole('dialog', { name: 'Configurações' })
    expect(dialogo).toHaveAttribute('data-modo', 'expandido')
    expect(
      within(dialogo).getByRole('button', { name: 'Provedores e modelos' }),
    ).toHaveAttribute('aria-current', 'page')
    expect(screen.queryByRole('tab', { name: 'Provedores' }), 'nada de aba legada').not.toBeInTheDocument()
    // FATIA 08 preservada: a lista de provedores continua vindo da Casa.
    expect(await within(dialogo).findByRole('button', { name: 'OpenAI' })).toBeInTheDocument()
  })

  it('maximiza e restaura a área do editor', async () => {
    const user = userEvent.setup()
    const { container } = render(<App initialSessionSnapshot={testSessions} />)

    // Abre uma superfície de editor para o toolbar aparecer.
    await user.click(screen.getAllByRole('button', { name: 'Abrir navegador no editor' })[0])
    await user.click(screen.getByRole('button', { name: 'Maximizar editor' }))
    expect(container.querySelector('.desktop-surface-group.editor-maximized')).not.toBeNull()

    await user.click(screen.getByRole('button', { name: 'Restaurar editor' }))
    expect(container.querySelector('.desktop-surface-group.editor-maximized')).toBeNull()
  })

  // FATIA 15 Onda 3 (D169). Este teste se chamava "divide o editor abrindo uma
  // segunda superfície de arquivos" e provava só que existia um toast dizendo
  // "Editor dividido" — nunca que houvesse divisão. O handler, na época, abria
  // uma ABA FALSA (`Files (divisão)`, `path: 'workspace/split'`): o toast era
  // verdadeiro e o resultado, mentira.
  //
  // Aqui o módulo Explorer/Busca não está montado (jsdom sem os deps reais), logo
  // o shell não tem `attach.split`. O contrato exige FALHA VISÍVEL — nunca aba
  // falsa. A prova da divisão de verdade é no browser (dois `.monaco-editor`
  // vivos, abas independentes) e está registrada no diário; um teste de jsdom não
  // consegue medir geometria nem modelo do Monaco.
  it('não finge divisão de editor: sem módulo com split, avisa em vez de abrir aba falsa', async () => {
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)

    await user.click(screen.getAllByRole('button', { name: 'Abrir navegador no editor' })[0])
    await user.click(screen.getByRole('button', { name: 'Dividir editor' }))

    const toast = await screen.findByRole('status')
    expect(toast).toHaveTextContent('não oferece split')
    // e, sobretudo: nenhuma aba inventada.
    expect(screen.queryByRole('tab', { name: /Files \(divisão\)/ })).not.toBeInTheDocument()
  })

  it('D181: oculta a coluna inteira e restaura as abas preservadas', async () => {
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)
    await openInitialBrowser(user)

    // A sessão inicial já tem uma aba Browser aberta.
    expect(document.querySelector('.editor-tabs')).not.toBeNull()

    await user.click(screen.getByRole('button', { name: 'Recolher editor' }))
    // A árvore preserva as abas; o usuário não vê a coluna recolhida.
    expect(document.querySelector('.editor-tabs')).not.toBeNull()
    expect(screen.getByTestId('editor-hidden-content')).not.toBeVisible()
    expect(document.querySelector('.editor-pane')).not.toBeVisible()

    // O botão da toolbar (o primeiro) alterna de volta para "Mostrar editor".
    await user.click(screen.getAllByRole('button', { name: 'Mostrar editor' })[0])
    expect(screen.queryByTestId('editor-hidden-content')).not.toBeInTheDocument()
  })

  // R-040: o DockedAuxiliaryBarController fecha as abas NÃO-acopladas ao entrar
  // em Detail-only (mantém Changes/Files acopladas), capturando as restauráveis
  // (Browser) e restaurando-as ao mostrar o editor de novo.
  it('D181: ocultar preserva Browser e Changes sem remover seus recursos', async () => {
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)
    await openInitialBrowser(user)

    // Abre a aba acoplada Changes (docked) além da Browser inicial.
    await user.click(screen.getByRole('button', { name: 'Abrir alterações no editor' }))
    expect(screen.getByRole('tab', { name: /Branch Changes/ })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Browser' })).toBeInTheDocument()

    // Hide Editor → Detail-only: a Browser (não-acoplada) é fechada, a Changes fica.
    await user.click(screen.getByRole('button', { name: 'Recolher editor' }))
    expect(screen.queryByRole('tab', { name: 'Browser' })).not.toBeInTheDocument()
    expect(Array.from(document.querySelectorAll('.editor-tab-title')).map(tab => tab.textContent)).toEqual(expect.arrayContaining(['Browser', 'Branch Changes']))
    expect(document.querySelector('.editor-pane')).not.toBeVisible()

    // Show Editor → a Browser capturada é restaurada.
    await user.click(screen.getAllByRole('button', { name: 'Mostrar editor' })[0])
    expect(screen.getByRole('tab', { name: 'Browser' })).toBeInTheDocument()
  })

  it('persiste a visibilidade do terminal entre reloads (remontagem)', async () => {
    const user = userEvent.setup()
    window.localStorage.clear()
    const first = render(<App initialSessionSnapshot={testSessions} />)

    // Liga o terminal (parte oculto por padrão) e desmonta (simula fechar a aba).
    const terminalToggle = screen.getByRole('button', { name: 'Alternar terminal' })
    if (!terminalToggle.classList.contains('is-active')) await user.click(terminalToggle)
    expect(screen.getByRole('button', { name: 'Alternar terminal' })).toHaveClass('is-active')
    first.unmount()

    // Nova montagem (reload) restaura o terminal ligado a partir do storage.
    render(<App initialSessionSnapshot={testSessions} />)
    expect(screen.getByRole('button', { name: 'Alternar terminal' })).toHaveClass('is-active')
    window.localStorage.clear()
  })

  it('redistribui os tamanhos com duplo-clique no sash', async () => {
    render(<App initialSessionSnapshot={testSessions} />)
    await openInitialBrowser(userEvent.setup())

    // A sessão inicial tem editor visível → o sash existe.
    const handle = document.querySelector('.panel-resize-handle') as HTMLElement | null
    expect(handle).not.toBeNull()
    fireEvent.doubleClick(handle as HTMLElement)

    const toast = await screen.findByRole('status')
    expect(toast).toHaveTextContent('redistribuídos igualmente')
  })

  // R-082: os tamanhos do split por sessão são persistidos (Sizing.Distribute)
  // no storage, sobrevivendo a um reload (flicker-free: lido de uma vez no boot).
  it('persiste os tamanhos do split por sessão no storage', async () => {
    window.localStorage.clear()
    render(<App initialSessionSnapshot={testSessions} />)
    await openInitialBrowser(userEvent.setup())

    const handle = document.querySelector('.panel-resize-handle') as HTMLElement | null
    expect(handle).not.toBeNull()
    fireEvent.doubleClick(handle as HTMLElement)
    await screen.findByRole('status')

    // O estado persistido contém os tamanhos por sessão (mapa partSizesBySession).
    const raw = window.localStorage.getItem('workbench.sessions.layout.v1')
    expect(raw).toBeTruthy()
    const parsed = JSON.parse(raw as string)
    expect(parsed.partSizesBySession).toBeTruthy()
    const anySizes = Object.values(parsed.partSizesBySession)[0] as number[]
    expect(Array.isArray(anySizes)).toBe(true)
    expect(anySizes).toEqual([50, 50])
  })

  // R-071: duplo-clique no sash da barra de sessões restaura a largura padrão.
  it('restaura a largura da barra de sessões com duplo-clique no sash', async () => {
    // Parte de uma largura persistida diferente do padrão (360px).
    window.localStorage.setItem(
      'workbench.sessions.layout.v1',
      JSON.stringify({ shell: { sidebarVisible: true, auxiliaryVisible: true, terminalVisible: false, editorHidden: false, sidebarWidth: 360 }, partSizesBySession: {} }),
    )
    render(<App initialSessionSnapshot={testSessions} />)

    const body = document.querySelector('.workbench-body') as HTMLElement
    const handle = document.querySelector('.sidebar-resize-handle') as HTMLElement | null
    expect(handle).not.toBeNull()
    expect(body.style.getPropertyValue('--sidebar-width')).toBe('360px')

    // Duplo-clique restaura o padrão (270px — fidelidade ao mockup) e avisa.
    fireEvent.doubleClick(handle as HTMLElement)
    expect(body.style.getPropertyValue('--sidebar-width')).toBe(`${SIDEBAR_WIDTH_DEFAULT}px`)
    const toast = await screen.findByRole('status')
    expect(toast).toHaveTextContent('Largura da barra de sessões restaurada')
  })

  it('exclui até a última sessão, cai na tela inicial e recria uma sessão ao enviar', async () => {
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)

    // Expande todas as seções colapsadas para que todos os botões de excluir fiquem acessíveis.
    for (const label of [/Fixadas/, /Semana passada/, /Anteriores/, /Arquivadas/]) {
      const header = screen.queryByRole('button', { name: label })
      if (header && header.getAttribute('aria-expanded') === 'false') {
        await user.click(header)
      }
    }

    // Exclui todas as sessões visíveis, uma a uma.
    let guard = 0
    let deleteButtons = screen.queryAllByRole('button', { name: 'Excluir sessão' })
    while (deleteButtons.length > 0 && guard < 20) {
      await user.click(deleteButtons[0])
      // Cada exclusão pede o diálogo do alvo (U-2) antes de qualquer remoção.
      const dialogo = await screen.findByRole('dialog', { name: /^Excluir a conversa/ })
      await user.click(within(dialogo).getByRole('button', { name: 'Excluir conversa' }))
      guard += 1
      deleteButtons = screen.queryAllByRole('button', { name: 'Excluir sessão' })
    }

    // Sem sessões → tela inicial (landing) centralizada.
    expect(screen.getByRole('region', { name: 'Nova sessão' })).toBeInTheDocument()
    const landingInput = screen.getByRole('textbox', { name: 'Mensagem para a nova sessão' })
    expect(landingInput).toBeInTheDocument()

    // Enviar a primeira mensagem recria uma sessão com título derivado do texto.
    await user.type(landingInput, 'começar do zero')
    await user.click(screen.getByRole('button', { name: 'Enviar mensagem' }))

    await waitFor(() => expect(screen.queryByRole('region', { name: 'Nova sessão' })).not.toBeInTheDocument())
    expect(sessionRow('começar do zero')).toBeInTheDocument()
  })

  // E5 (R-066/R-086): a landing centralizada é uma condição do painel central,
  // não uma tela separada — as colunas laterais permanecem montadas.
  it('mantém a lista de sessões (esquerda) visível na tela inicial vazia', async () => {
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)

    for (const label of [/Fixadas/, /Semana passada/, /Anteriores/, /Arquivadas/]) {
      const header = screen.queryByRole('button', { name: label })
      if (header && header.getAttribute('aria-expanded') === 'false') {
        await user.click(header)
      }
    }

    let guard = 0
    let deleteButtons = screen.queryAllByRole('button', { name: 'Excluir sessão' })
    while (deleteButtons.length > 0 && guard < 20) {
      await user.click(deleteButtons[0])
      // Cada exclusão pede o diálogo do alvo (U-2) antes de qualquer remoção.
      const dialogo = await screen.findByRole('dialog', { name: /^Excluir a conversa/ })
      await user.click(within(dialogo).getByRole('button', { name: 'Excluir conversa' }))
      guard += 1
      deleteButtons = screen.queryAllByRole('button', { name: 'Excluir sessão' })
    }

    // Sem sessões: input centralizado presente E o shell lateral permanece.
    expect(screen.getByRole('region', { name: 'Nova sessão' })).toBeInTheDocument()
    // A barra de sessões (esquerda) continua montada — não foi substituída por
    // uma tela cheia. A titlebar completa (com toggles) também permanece.
    expect(document.querySelector('.sessions-sidebar')).toBeTruthy()
    expect(screen.getByRole('complementary', { name: 'Lista de sessões' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Alternar lista de sessões' })).toBeInTheDocument()
    // Não sobra o ramo antigo de tela cheia.
    expect(document.querySelector('.app-frame.is-empty-landing')).toBeNull()
  })

  // ── Onda 2 / E1 — menu de contexto (botão direito) ──────────────────────────
  it('abre menu de contexto na linha de sessão com as ações esperadas', async () => {
    render(<App initialSessionSnapshot={testSessions} />)

    fireEvent.contextMenu(sessionRow('Replicar a Janela de Agentes'))

    const menu = screen.getByRole('menu')
    expect(menu).toBeInTheDocument()
    expect(within(menu).getByRole('menuitem', { name: 'Abrir sessão' })).toBeInTheDocument()
    expect(within(menu).getByRole('menuitem', { name: 'Abrir ao lado' })).toBeInTheDocument()
    expect(within(menu).getByRole('menuitem', { name: /Renomear/ })).toBeInTheDocument()
    expect(within(menu).getByRole('menuitem', { name: /Excluir/ })).toBeInTheDocument()

    // Escape fecha o menu.
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('abre menu de contexto numa aba do editor com Fechar/Dividir', async () => {
    render(<App initialSessionSnapshot={testSessions} />)
    await openInitialBrowser(userEvent.setup())

    const tab = browserEditorTab()
    if (!tab) throw new Error('Editor tab not found')
    fireEvent.contextMenu(tab)

    const menu = screen.getByRole('menu')
    expect(within(menu).getByRole('menuitem', { name: /Fechar aba/ })).toBeInTheDocument()
    expect(within(menu).getByRole('menuitem', { name: /Dividir editor/ })).toBeInTheDocument()
  })

  it('abre menu de contexto num chat aninhado da lista de sessões', async () => {
    render(<App initialSessionSnapshot={testSessions} />)

    const chat = nestedChat('Ajustes de UI').closest<HTMLElement>('.nested-chat-row')
    if (!chat) throw new Error('Nested chat row not found')
    fireEvent.contextMenu(chat)

    const menu = screen.getByRole('menu')
    expect(within(menu).getByRole('menuitem', { name: /Abrir chat/ })).toBeInTheDocument()
    expect(within(menu).getByRole('menuitem', { name: /Revisar alterações/ })).toBeInTheDocument()
  })

  // ── Onda 3 / E3 — drag & drop ───────────────────────────────────────────────
  it('reordena sessões da mesma seção por drag & drop', async () => {
    window.localStorage.clear()
    render(<App initialSessionSnapshot={testSessions} />)

    // Duas sessões do mesmo workspace/seção (grupo de reordenação válido).
    const a = 'Revisar alterações do workbench'
    const b = 'Ajustar layout single-pane'
    const order = () => Array.from(document.querySelectorAll<HTMLElement>('.session-row .session-title-text')).map((el) => el.textContent)
    const before = order()
    expect(before.indexOf(a)).toBeLessThan(before.indexOf(b))

    const dt = createDataTransfer()
    fireEvent.dragStart(sessionRow(a), { dataTransfer: dt })
    fireEvent.dragOver(sessionRow(b), { dataTransfer: dt })
    fireEvent.drop(sessionRow(b), { dataTransfer: dt })

    const after = order()
    // 'a' agora aparece depois de 'b' — houve reordenação dentro do grupo.
    expect(after.indexOf(a)).toBeGreaterThan(after.indexOf(b))
  })

  // c3 da FATIA-05 removeu a aba "Files" da barra auxiliar (a árvore
  // migrou para a Side Bar). Este teste clicava na maquete "Workspace
  // Files", já aposentada na FATIA-04. Destino junto com D2.54 (docs/05).
  // Cobertura equivalente: E2E sessao_15_activity_bar T5 + sessao_12_explorer.
  it.skip('anexa ao chat um arquivo arrastado da árvore do workspace', async () => {
    window.localStorage.clear()
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)

    // A aba padrão é Browser (detalhe oculto, R-044). Ativa Changes para revelar
    // a barra de detalhes e então abre a aba Files para expor a árvore de arquivos.
    await user.click(screen.getByRole('button', { name: 'Abrir alterações no editor' }))
    await user.click(screen.getByRole('tab', { name: /Files/ }))
    const fileRow = document.querySelector<HTMLElement>('.file-tree-file')
    if (!fileRow) throw new Error('File tree row not found')
    const filePath = fileRow.getAttribute('title')!
    const container = document.querySelector<HTMLElement>('.chat-input-container')
    if (!container) throw new Error('Chat input container not found')

    const dt = createDataTransfer()
    fireEvent.dragStart(fileRow, { dataTransfer: dt })
    fireEvent.dragOver(container, { dataTransfer: dt })
    fireEvent.drop(container, { dataTransfer: dt })

    const chips = screen.getByRole('group', { name: 'Arquivos anexados' })
    expect(within(chips).getByText(filePath.split('/').pop()!)).toBeInTheDocument()
  })

  it('reordena abas do editor da mesma sessão por drag & drop', async () => {
    window.localStorage.clear()
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)
    await openInitialBrowser(user)

    // Cria uma 2ª aba Browser para ter o que reordenar.
    await createBrowserTab(user)
    const tabs = () => Array.from(document.querySelectorAll<HTMLElement>('.editor-tab[role="tab"]'))
    const titlesBefore = tabs().map((tab) => tab.querySelector('.editor-tab-title')?.textContent)
    expect(tabs().length).toBeGreaterThanOrEqual(2)

    const dt = createDataTransfer()
    fireEvent.dragStart(tabs()[0], { dataTransfer: dt })
    fireEvent.dragOver(tabs()[1], { dataTransfer: dt })
    fireEvent.drop(tabs()[1], { dataTransfer: dt })

    const titlesAfter = tabs().map((tab) => tab.querySelector('.editor-tab-title')?.textContent)
    expect(titlesAfter[0]).toBe(titlesBefore[1])
    expect(titlesAfter[1]).toBe(titlesBefore[0])
  })

  // ── Onda 2 / E2 — atalhos de teclado + ações "gated" ────────────────────────
  it('oculta e reexibe o editor pelo atalho Alt+Cmd+E', async () => {
    window.localStorage.clear()
    render(<App initialSessionSnapshot={testSessions} />)
    await openInitialBrowser(userEvent.setup())

    // Editor visível inicialmente.
    expect(screen.queryByTestId('editor-hidden-content')).not.toBeInTheDocument()

    fireEvent.keyDown(window, { key: 'e', metaKey: true, altKey: true })
    expect(screen.getByTestId('editor-hidden-content')).toBeInTheDocument()

    fireEvent.keyDown(window, { key: 'e', metaKey: true, altKey: true })
    expect(screen.queryByTestId('editor-hidden-content')).not.toBeInTheDocument()
  })

  // FATIA-05 5.3 (decisão A do usuário, 2026-09-30 — D2.60): a maquete "Changes N" (initialDiffFiles/buildProjectDiffFiles,
  // ChangesDetails, Branch Changes com dados simulados) foi REMOVIDA de vez (docs/24 §4 5.3, RF-05). Este teste exercitava
  // só a maquete do shell (não o motor Git real — coberto por sessao_14b/14c/14d + spec 15 T10–T15). Lógica intacta, pulado.
  it.skip('Toggle Details (Alt+Cmd+L) alterna o detalhe numa aba de diff', async () => {
    window.localStorage.clear()
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)

    // Abre a aba de diff (Changes) a partir do painel de chat.
    await user.click(screen.getByRole('button', { name: 'Revisar alterações' }))
    expect(document.querySelector('.diff-view')).toBeInTheDocument()

    // Com aba de diff ativa, o atalho oculta o detalhe (auxiliary bar).
    expect(document.querySelector('.auxiliary-bar')).toBeInTheDocument()
    fireEvent.keyDown(window, { key: 'l', metaKey: true, altKey: true })
    expect(document.querySelector('.auxiliary-bar')).not.toBeInTheDocument()

    // E o atalho volta a exibir.
    fireEvent.keyDown(window, { key: 'l', metaKey: true, altKey: true })
    expect(document.querySelector('.auxiliary-bar')).toBeInTheDocument()
  })

  // FATIA 14 (SPEC 2H): a superfície de Personalizações deixou de ser o mock E16
  // e passou a carregar dados REAIS do servidor. O que este teste prova é a
  // LIGAÇÃO através do síndico: o menu abre a view da casa, a view busca
  // /api/personalizacoes, e a v1 mostra exatamente as três seções da SPEC — sem o
  // seletor de harness e sem os cinco cartões que ficam para as fatias 17+.
  //
  // Substitui o teste anterior, que exercitava harness/enablement/plugins do mock.
  // Aquela asserção não foi afrouxada: o comportamento deixou de existir na tela,
  // porque a SPEC 2H limita a v1 a Visão geral + Habilidades + Ferramentas. Os
  // módulos de domínio (aiCustomizations, agentPlugins), a view antiga e os testes
  // próprios de todos eles continuam intactos para as fatias 17+.
  it('abre Personalizações, carrega dados reais do servidor e mostra as três seções da v1', async () => {
    const user = userEvent.setup()
    const chamadas: string[] = []
    // Sem servidor neste teste: o fetch é falso e devolve uma visão central com
    // uma skill real e uma ferramenta DESLIGADA, para provar que a tela mostra o
    // que o servidor mandou — e não um conjunto fixo de mock.
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      chamadas.push(String(url))
      if (String(url).startsWith('/api/personalizacoes')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            skills: [{
              id: 'usuario:commit', nome: 'commit', descricao: 'Padroniza commits.',
              origem: 'usuario', pasta: '/p/commit', arquivo: '/p/commit/SKILL.md',
              estado: 'ok', corpo: 'Corpo da skill.', ligada: true,
            }],
            ferramentas: [
              { id: 'ler', titulo: 'Ler arquivo', descricao: 'Lê um arquivo.', grupo: 'leitura', ligada: true },
              { id: 'excluir', titulo: 'Excluir', descricao: 'Apaga um arquivo.', grupo: 'destrutiva', ligada: false },
            ],
            estado: { skillsDesligadas: [], ferramentasDesligadas: ['excluir'] },
            raizProjeto: '/home/dono/projeto',
          }),
        }
      }
      return { ok: false, status: 404, json: async () => ({}) }
    }))

    try {
      render(<App initialSessionSnapshot={testSessions} />)
      await openInitialBrowser(user)

      await user.click(screen.getByRole('button', { name: 'Adicionar aba do editor' }))
      // RNF14-4 / SPEC 2H (a) + U-1: o rótulo visível segue "Personalizações",
      // mas agora abre a CATEGORIA no modal unificado (nunca uma 2ª moldura).
      await user.click(screen.getByRole('menuitem', { name: 'Personalizações' }))

      const dialogo = await screen.findByRole('dialog', { name: 'Configurações' })
      expect(within(dialogo).getByRole('button', { name: 'Personalizações' }))
        .toHaveAttribute('aria-current', 'page')
      expect(chamadas.some((url) => url.startsWith('/api/personalizacoes'))).toBe(true)

      // v1 = Visão geral + Habilidades + Ferramentas na navegação COMUM (U-1 R02):
      // uma única coluna de navegação, sem a nav interna da tela antiga.
      const subnav = within(dialogo).getByRole('group', { name: 'Seções de Personalizações' })
      expect(within(subnav).getByRole('button', { name: 'Visão geral' })).toBeInTheDocument()
      expect(within(subnav).getByRole('button', { name: 'Habilidades' })).toBeInTheDocument()
      expect(within(subnav).getByRole('button', { name: 'Ferramentas' })).toBeInTheDocument()
      expect(
        dialogo.querySelectorAll('.personalizations-navigation'),
        'a tela não desenha a sua própria navegação',
      ).toHaveLength(0)
      const surface = within(dialogo).getByRole('region', { name: 'Visão geral' })
      for (const ausente of ['Configurar Hooks', 'Adicionar servidor MCP', 'Instructions', 'Prompts']) {
        expect(within(surface).queryByText(ausente), ausente).not.toBeInTheDocument()
      }
      expect(within(surface).queryByRole('combobox', { name: 'Selecionar harness' })).not.toBeInTheDocument()

      // Os dados vêm do servidor: a skill real aparece, e a ferramenta que o
      // servidor disse estar desligada oferece "Ligar" enquanto a ligada oferece
      // "Desligar". Um mock fixo não passaria nestas duas linhas.
      expect(within(surface).getByText('/commit')).toBeInTheDocument()
      expect(within(surface).getByText('Padroniza commits.')).toBeInTheDocument()
      // A troca de seção agora acontece pela navegação COMUM do modal (U-1 R02),
      // e continua mostrando os dados que o servidor devolveu.
      await user.click(within(subnav).getByRole('button', { name: 'Ferramentas' }))
      expect(within(surface).getByRole('button', { name: 'Ligar Excluir' })).toBeVisible()
      expect(within(surface).getByRole('button', { name: 'Desligar Ler arquivo' })).toBeInTheDocument()
    } finally {
      // Sem isto, um fetch falso vazaria para os testes seguintes do arquivo.
      vi.unstubAllGlobals()
    }
  })

})

describe('P-B hidratação parcial (SPEC §4)', () => {
  it('mostra o banner parcial distinto do erro total e mantém as conversas saudáveis na lista', async () => {
    const { loadPersistedSessions } = await import('../services/sessions/sessionsClient')
    vi.mocked(loadPersistedSessions).mockResolvedValueOnce({
      sessions: testSessions,
      unavailable: [{ sessionId: 'conversa-quebrada', code: 'transcript_missing' }],
      state: 'partial',
    })
    render(<App />)
    // diagnóstico parcial visível e explícito (indisponível ≠ vazia)
    await screen.findByText(/Não foi possível carregar uma conversa salva/)
    expect(screen.getByText(/não é uma conversa vazia ou inexistente/)).toBeInTheDocument()
    // as conversas saudáveis seguem listadas — indisponível não esvazia a lista
    expect(await screen.findByText('Replicar a Janela de Agentes')).toBeInTheDocument()
    // distinto do estado de falha total
    expect(screen.queryByText(/a lista do servidor está indisponível/)).not.toBeInTheDocument()
  })

  it('oferece retomada explícita de uma exclusão pendente após recarregar', async () => {
    const { loadPersistedSessions, removePersistedSession } = await import('../services/sessions/sessionsClient')
    vi.mocked(loadPersistedSessions).mockResolvedValueOnce({
      sessions: testSessions,
      unavailable: [{ sessionId: 'pendente-anexos', code: 'session_cleanup_pending', titulo: 'Anexo pendente', deletionRevision: 3 }],
      state: 'partial',
    })
    const requests = vi.mocked(removePersistedSession)
    requests.mockClear()
    requests.mockResolvedValueOnce('concluido')
    render(<App />)
    await userEvent.click(await screen.findByText('Exclusões pendentes (1)'))
    const retomar = await screen.findByRole('button', { name: 'Retomar exclusão' })
    expect(requests).not.toHaveBeenCalled()
    expect(screen.queryByText(/Não foi possível carregar uma conversa salva/)).not.toBeInTheDocument()
    await userEvent.click(retomar)
    expect(requests).toHaveBeenCalledWith('pendente-anexos', { expectedRevision: 3, resumeCleanup: true })
    await waitFor(() => expect(screen.queryByText(/Exclusão pendente: Anexo pendente/)).not.toBeInTheDocument())
    expect(screen.getByText('Replicar a Janela de Agentes')).toBeInTheDocument()
  })

  // H5 — abertura SEM cache local: cada item indisponível aparece por título
  // (quando o servidor envia) ou por identidade — nunca como conversa vazia.
  it('H5: identifica cada conversa indisponível por título ou identidade, sem cache local', async () => {
    const { loadPersistedSessions } = await import('../services/sessions/sessionsClient')
    vi.mocked(loadPersistedSessions).mockResolvedValueOnce({
      sessions: testSessions,
      unavailable: [
        { sessionId: 'conversa-xyz', code: 'transcript_missing', titulo: 'Conversa com problema' },
        { sessionId: 'outra-sem-titulo', code: 'session_publication_pending' },
      ],
      state: 'partial',
    })
    render(<App />)
    const banner = await screen.findByRole('alert')
    expect(banner).toHaveTextContent('Não foi possível carregar 2 conversas salvas.')
    // título identifica a primeira; sem título, a própria identidade identifica a segunda
    expect(banner).toHaveTextContent('Conversa com problema')
    expect(banner).toHaveTextContent('outra-sem-titulo')
    // a lista NÃO recebe uma conversa vazia para o item indisponível
    expect(screen.queryByText('conversa-xyz')).not.toBeInTheDocument()
    expect(screen.getByText('Replicar a Janela de Agentes')).toBeInTheDocument()
  })

  // H5 — retentativa no fluxo existente + retorno após recuperação no servidor.
  it('H5: retentativa remove o banner e restaura a conversa recuperada no servidor', async () => {
    const { loadPersistedSessions } = await import('../services/sessions/sessionsClient')
    const user = userEvent.setup()
    vi.mocked(loadPersistedSessions).mockResolvedValueOnce({
      sessions: testSessions,
      unavailable: [{ sessionId: 'conversa-recuperavel', code: 'transcript_missing', titulo: 'Conversa recuperável' }],
      state: 'partial',
    })
    render(<App />)
    await screen.findByText(/Não foi possível carregar uma conversa salva/)
    expect(screen.getByText('Conversa recuperável')).toBeInTheDocument()

    // Retentativa (botão do fluxo existente) → servidor já reconciliou → retorno íntegro.
    vi.mocked(loadPersistedSessions).mockResolvedValueOnce({
      sessions: [...testSessions, { ...testSessions[0], id: 'conversa-recuperavel', title: 'Conversa recuperável' }],
      unavailable: [],
      state: 'ok',
    })
    await user.click(screen.getByRole('button', { name: 'Tentar carregar conversas novamente' }))
    await screen.findByText('Conversa recuperável')
    expect(screen.queryByText(/Não foi possível carregar/)).not.toBeInTheDocument()
    expect(screen.getByText('Replicar a Janela de Agentes')).toBeInTheDocument()
  })

  // H5 — edições locais: a cópia de recuperação local sobrevive à hidratação
  // parcial e vira a conversa ativa com o conteúdo editado visível.
  it('H5: preserva edições locais durante a hidratação parcial', async () => {
    const { loadPersistedSessions } = await import('../services/sessions/sessionsClient')
    const local: typeof testSessions[number] = {
      ...testSessions[0],
      id: 'local-edições-1',
      title: 'Rascunho local',
      chats: testSessions[0].chats.map((chat, index) => index === 0
        ? { ...chat, messages: [{ ...chat.messages[0], content: 'rascunho local editado' }] }
        : chat),
    }
    window.localStorage.setItem('workbench.sessions.unsaved.v1', JSON.stringify([
      { session: local, message: 'A conversa possui alterações locais não salvas.', kind: 'local' },
    ]))
    vi.mocked(loadPersistedSessions).mockResolvedValueOnce({
      sessions: [],
      unavailable: [{ sessionId: 'outra-indisponivel', code: 'session_publication_pending', titulo: 'Outra conversa' }],
      state: 'partial',
    })
    render(<App />)
    // a edição local está visível (a cópia local foi restaurada, não apagada)
    expect(await screen.findByText('Rascunho local')).toBeInTheDocument()
    expect(await screen.findByText('rascunho local editado')).toBeInTheDocument()
    // e o banner continua identificando a indisponível do servidor
    await screen.findByText(/Não foi possível carregar uma conversa salva/)
    expect(screen.getByText('Outra conversa')).toBeInTheDocument()
  })
})

describe('P-C — exclusão idempotente na UI (SPEC §6, P-T07/P-T08/P-T10)', () => {
  beforeEach(async () => {
    // Isola os mocks de DELETE entre testes (nenhum once pendente vaza).
    const { removePersistedSession } = await import('../services/sessions/sessionsClient')
    vi.mocked(removePersistedSession).mockReset()
    vi.mocked(removePersistedSession).mockImplementation(async () => 'concluido' as const)
  })
  afterEach(() => {
    // Nenhum spy (ex.: Storage.setItem injetado) vaza para o teste seguinte.
    vi.restoreAllMocks()
  })
  it('confirma alvo+consequência, mostra `excluindo`, suspende envio e só remove após confirmação', async () => {
    const user = userEvent.setup()
    const { removePersistedSession } = await import('../services/sessions/sessionsClient')
    let liberar!: () => void
    vi.mocked(removePersistedSession).mockImplementationOnce(() => new Promise<'concluido'>((resolve) => { liberar = () => resolve('concluido') }))
    render(<App initialSessionSnapshot={testSessions} />)
    // Sessão concluída é ativada primeiro: o composer fica em modo de ENVIO
    // (sessão em working mostraria 'Parar execução' no mesmo botão).
    await user.click(sessionRow('Ajustar layout single-pane'))
    await user.click(within(sessionRow('Ajustar layout single-pane')).getByRole('button', { name: 'Excluir sessão' }))
    // U-2 — confirmação em diálogo INTERNO, antes da solicitação: nomeia o
    // alvo, a consequência e começa no botão seguro (Cancelar).
    const dialogo = await screen.findByRole('dialog', { name: /^Excluir a conversa “Ajustar layout single-pane”/ })
    expect(dialogo).toHaveTextContent('outras conversas e edições ficam intactas')
    expect(dialogo).not.toHaveTextContent('window')
    expect(within(dialogo).getByRole('button', { name: 'Cancelar' })).toHaveFocus()
    expect(vi.mocked(removePersistedSession)).not.toHaveBeenCalled()
    // Nada acontece antes da escolha: nem "excluindo", nem remoção.
    expect(screen.queryByText(/Excluindo conversa: Ajustar layout single-pane/)).not.toBeInTheDocument()
    await user.click(within(dialogo).getByRole('button', { name: 'Excluir conversa' }))
    // Estado visível; a conversa NÃO sai da lista como sucesso antes da confirmação.
    expect(await screen.findByText('Excluindo conversas (1)')).toBeVisible()
    expect(screen.getByText('Ajustar layout single-pane')).toBeInTheDocument()
    // Envio de mensagens fica suspenso neste alvo durante a exclusão.
    await user.type(screen.getByRole('textbox', { name: 'Mensagem para o agente' }), 'mensagem durante exclusão')
    await user.click(screen.getByRole('button', { name: 'Enviar mensagem' }))
    expect(await screen.findByText(/envio de mensagens suspenso/)).toBeInTheDocument()
    liberar()
    expect(await screen.findByText('Sessão excluída')).toBeInTheDocument()
    expect(() => sessionRow('Ajustar layout single-pane')).toThrow('Session row not found')
    expect(vi.mocked(removePersistedSession)).toHaveBeenCalledTimes(1)
    expect(vi.mocked(removePersistedSession).mock.calls[0][1]).toMatchObject({ expectedRevision: expect.any(Number) })
  })

  it('falha de exclusão fica visível e retomável — nunca vira sucesso silencioso (P-T10)', async () => {
    const user = userEvent.setup()
    const { removePersistedSession } = await import('../services/sessions/sessionsClient')
    vi.mocked(removePersistedSession).mockImplementationOnce(() => Promise.reject(new Error('Não foi possível concluir a exclusão (falha injetada).')))
    render(<App initialSessionSnapshot={testSessions} />)
    await user.click(within(sessionRow('Revisar alterações do workbench')).getByRole('button', { name: 'Excluir sessão' }))
    await aceitarDialogoExclusao(user)
    await user.click(await screen.findByText('Avisos de exclusão (1)'))
    expect(await screen.findByText(/Exclusão não concluída: Revisar alterações do workbench/)).toBeInTheDocument()
    expect(screen.getByText('Revisar alterações do workbench')).toBeInTheDocument()
    expect(screen.getAllByText('Não foi possível concluir a exclusão (falha injetada).').length).toBeGreaterThan(0)
    // Retomada do MESMO alvo depois da falha — e o pedido de confirmação se
    // repete (nenhum DELETE sem escolha explícita, nem na retentativa).
    await user.click(screen.getByRole('button', { name: 'Tentar excluir novamente' }))
    await aceitarDialogoExclusao(user)
    expect(await screen.findByText('Sessão excluída')).toBeInTheDocument()
    expect(() => sessionRow('Revisar alterações do workbench')).toThrow('Session row not found')
    expect(vi.mocked(removePersistedSession).mock.calls.length).toBeGreaterThanOrEqual(2)
  })

  it('abort do run que não termina (pending) falha SEM remover: controle mantido e `excluindo`→`falha_exclusao` (PC-R1)', async () => {
    const user = userEvent.setup()
    const { removePersistedSession } = await import('../services/sessions/sessionsClient')
    render(<App initialSessionSnapshot={testSessions} />)
    // Run VIVO no mesmo alvo que será excluído: o stream padrão nunca encerra
    // e o controle fica registrado em `agirAtivas`.
    const anterior = vi.mocked(globalThis.fetch).getMockImplementation()!
    let postsAgir = 0
    const cancels: string[] = []
    let liberarCancel!: () => void
    vi.spyOn(globalThis, 'fetch').mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url === '/api/agir') postsAgir += 1
      if (url.endsWith('/api/agir/cancel')) {
        // O servidor RECEBE o cancelamento, mas o run nunca chega a estado
        // terminal — é o cenário pending/erro do achado PC-R1.
        cancels.push(url)
        return new Promise<Response>((resolve) => {
          liberarCancel = () => resolve(new Response(JSON.stringify({ status: 'pending' }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
        })
      }
      return anterior(input, init)
    })
    await user.click(sessionRow('Revisar alterações do workbench'))
    await user.type(screen.getByRole('textbox', { name: 'Mensagem para o agente' }), 'rodando enquanto exclui')
    await user.click(screen.getByRole('button', { name: 'Enviar mensagem' }))
    await screen.findByRole('button', { name: 'Parar execução' })
    // POST /api/agir disparou ⇒ controle real publicou identidade para o cancel.
    await waitFor(() => expect(postsAgir).toBeGreaterThanOrEqual(1))
    await user.click(within(sessionRow('Revisar alterações do workbench')).getByRole('button', { name: 'Excluir sessão' }))
    await aceitarDialogoExclusao(user)
    // A tentativa fica visível EnQuanto o abort não termina…
    await user.click(await screen.findByText('Excluindo conversas (1)'))
    expect(await screen.findByText(/Excluindo conversa: Revisar alterações do workbench/)).toBeInTheDocument()
    liberarCancel()
    // …e vira FALHA honesta e retomável no MESMO alvo: sem run parado, nada é removido.
    expect(await screen.findByText(/Exclusão não concluída: Revisar alterações do workbench/)).toBeInTheDocument()
    expect(screen.queryByText(/Excluindo conversa: Revisar alterações do workbench/)).not.toBeInTheDocument()
    expect(screen.getByText('Revisar alterações do workbench')).toBeInTheDocument()
    expect(vi.mocked(removePersistedSession)).not.toHaveBeenCalled()
    expect(cancels.length).toBeGreaterThanOrEqual(1)
    // Controle MANTIDO em `agirAtivas`: a retomada ainda enxerga o run vivo e
    // falha de novo em vez de partir para o DELETE às cegas.
    await user.click(screen.getByRole('button', { name: 'Tentar excluir novamente' }))
    await aceitarDialogoExclusao(user)
    expect(await screen.findByText(/Excluindo conversa: Revisar alterações do workbench/)).toBeInTheDocument()
    liberarCancel()
    expect(await screen.findByText(/Exclusão não concluída: Revisar alterações do workbench/)).toBeInTheDocument()
    expect(vi.mocked(removePersistedSession)).not.toHaveBeenCalled()
    expect(cancels.length).toBeGreaterThanOrEqual(2)
    expect(screen.getByText('Revisar alterações do workbench')).toBeInTheDocument()
  })

  it('edição de OUTRA conversa durante a exclusão não é perdida (atualização funcional, SPEC §6)', async () => {
    const user = userEvent.setup()
    const { removePersistedSession } = await import('../services/sessions/sessionsClient')
    let liberar!: () => void
    vi.mocked(removePersistedSession).mockImplementationOnce(() => new Promise<'concluido'>((resolve) => { liberar = () => resolve('concluido') }))
    render(<App initialSessionSnapshot={testSessions} />)
    await user.click(within(sessionRow('Revisar alterações do workbench')).getByRole('button', { name: 'Excluir sessão' }))
    await aceitarDialogoExclusao(user)
    await user.click(await screen.findByText('Excluindo conversas (1)'))
    expect(await screen.findByText('Excluindo conversa: Revisar alterações do workbench')).toBeInTheDocument()
    // Enquanto a exclusão espera, o DONO arquiva outra conversa (muda o estado).
    await user.click(within(sessionRow('Replicar a Janela de Agentes')).getByRole('button', { name: 'Arquivar' }))
    liberar()
    expect(await screen.findByText('Sessão excluída')).toBeInTheDocument()
    // A edição concorrente sobrevive à remoção (sem array capturado pré-await):
    // a conversa arquivada continua arquivada após a exclusão concluir.
    await user.click(screen.getByRole('button', { name: /Arquivadas/ }))
    expect(sessionRow('Replicar a Janela de Agentes')).toHaveClass('is-archived')
    expect(() => sessionRow('Revisar alterações do workbench')).toThrow('Session row not found')
  })

  it('falha de storage local não impede a exclusão nem esconde o aviso (SPEC §5)', async () => {
    const user = userEvent.setup()
    const { storeSessionRecovery } = await import('../services/sessions/sessionRecovery')
    const alvo = testSessions.find((sessao) => sessao.title === 'Revisar alterações do workbench')!
    storeSessionRecovery({ session: alvo, message: 'fixture', kind: 'unavailable' })
    // removeSessionRecovery persiste via setItem; a falha só é injetada depois
    // do hidratar (nenhuma outra gravação local é vítima da injeção).
    const setItemOriginal = Storage.prototype.setItem
    let storageQuebrado = false
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation((key, value) => {
      if (storageQuebrado) throw new Error('storage indisponível')
      setItemOriginal.call(localStorage, String(key), String(value))
    })
    render(<App initialSessionSnapshot={testSessions} />)
    await screen.findByText('Revisar alterações do workbench')
    storageQuebrado = true
    await user.click(within(sessionRow('Revisar alterações do workbench')).getByRole('button', { name: 'Excluir sessão' }))
    await aceitarDialogoExclusao(user)
    expect(await screen.findByText(/Sessão excluída; não foi possível limpar a cópia de recuperação/)).toBeInTheDocument()
    expect(() => sessionRow('Revisar alterações do workbench')).toThrow('Session row not found')
  })

  it('recusar descarte do worktree libera a sessão para nova tentativa', async () => {
    const user = userEvent.setup()
    const { removePersistedSession, SessionPersistenceError } = await import('../services/sessions/sessionsClient')
    const sujo = new SessionPersistenceError('worktree sujo', 409)
    ;(sujo as { code?: string }).code = 'worktree_dirty'
    vi.mocked(removePersistedSession).mockImplementationOnce(() => Promise.reject(sujo))
    render(<App initialSessionSnapshot={testSessions} />)
    const titulo = 'Revisar alterações do workbench'
    await user.click(within(sessionRow(titulo)).getByRole('button', { name: 'Excluir sessão' }))
    await aceitarDialogoExclusao(user)
    const descarte = await screen.findByRole('dialog', { name: /descartar as alterações locais/ })
    await user.click(within(descarte).getByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(within(sessionRow(titulo)).getByRole('button', { name: 'Excluir sessão' })).toBeEnabled())
    expect(vi.mocked(removePersistedSession)).toHaveBeenCalledTimes(1)
    await user.click(within(sessionRow(titulo)).getByRole('button', { name: 'Excluir sessão' }))
    await aceitarDialogoExclusao(user)
    await screen.findByText('Sessão excluída')
    expect(vi.mocked(removePersistedSession)).toHaveBeenCalledTimes(2)
  })

  it('worktree sujo: recusa, confirmação específica de descarte e force explícito (P-T08)', async () => {
    const user = userEvent.setup()
    const { removePersistedSession, SessionPersistenceError } = await import('../services/sessions/sessionsClient')
    const sujo = new SessionPersistenceError('worktree sujo', 409)
    ;(sujo as { code?: string }).code = 'worktree_dirty'
    vi.mocked(removePersistedSession).mockImplementationOnce(() => Promise.reject(sujo))
    render(<App initialSessionSnapshot={testSessions} />)
    await user.click(within(sessionRow('Revisar alterações do workbench')).getByRole('button', { name: 'Excluir sessão' }))
    await aceitarDialogoExclusao(user)
    // fluxo: recusa do servidor → confirmação ESPECÍFICA de descarte → force
    // (nunca force implícito). O segundo pedido é outro diálogo, com o risco
    // das alterações locais escrito por extenso.
    const descarte = await screen.findByRole('dialog', { name: /descartar as alterações locais/ })
    expect(descarte).toHaveTextContent('alterações locais')
    await user.click(within(descarte).getByRole('button', { name: 'Excluir e descartar' }))
    await waitFor(() => expect(vi.mocked(removePersistedSession).mock.calls.length).toBeGreaterThanOrEqual(2))
    expect(vi.mocked(removePersistedSession).mock.calls[1][1]).toMatchObject({ force: true, expectedRevision: expect.any(Number) })
    await screen.findByText('Sessão excluída')
    expect(() => sessionRow('Revisar alterações do workbench')).toThrow('Session row not found')
  })
})

describe('P-C ressalva 15/11 — aviso e cópia da identidade excluída (PC-R2 UI)', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('clique após 410: ACK troca o aviso por confirmação, sobrevive a F5 e a retentativa não duplica', async () => {
    const user = userEvent.setup()
    const { MENSAGEM_EXCLUIDA_CONTEUDO_PRESERVADO, MENSAGEM_EXCLUIDA_COPIA_SALVA, storeSessionRecovery } = await import('../services/sessions/sessionRecovery')
    const excluida = { ...testSessions[0], id: crypto.randomUUID(), title: 'Origem excluída pc-ressalva', persistenceRevision: 1 }
    storeSessionRecovery({ session: excluida, message: 'fixture bruta que não pode vazar', kind: 'excluida' })

    // Fronteira real do contrato: origem GET → 410; cópia GET → 404 antes do
    // POST (cria+ACK) e 200+ack depois — é isso que impede duplicar na
    // retentativa pós-F5, mesmo sem memória de fila.
    const anterior = vi.mocked(globalThis.fetch).getMockImplementation()!
    const posts: Array<{ creationId: string; sessionId: string }> = []
    const copias = new Map<string, { session: typeof testSessions[number]; creationId: string }>()
    vi.spyOn(globalThis, 'fetch').mockImplementation((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      const metodo = init?.method ?? 'GET'
      if (metodo === 'POST' && url === '/api/sessions') {
        const corpo = JSON.parse(String(init?.body)) as { session: typeof testSessions[number]; creationId: string }
        posts.push({ creationId: corpo.creationId, sessionId: corpo.session.id })
        const salva = { ...corpo.session, persistenceRevision: 1 }
        copias.set(salva.id, { session: salva, creationId: corpo.creationId })
        return Promise.resolve(new Response(JSON.stringify({ sessionId: salva.id, mutationId: corpo.creationId, revision: 1, session: salva }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
      }
      if (metodo === 'GET' && url.startsWith('/api/sessions/')) {
        const id = decodeURIComponent(url.slice('/api/sessions/'.length))
        if (id === excluida.id) return Promise.resolve(new Response(JSON.stringify({ message: 'A conversa foi excluída.', code: 'session_deleted' }), { status: 410, headers: { 'Content-Type': 'application/json' } }))
        const criada = copias.get(id)
        if (criada) return Promise.resolve(new Response(JSON.stringify({ session: criada.session, ack: { creationId: criada.creationId, mutationId: criada.creationId, revision: 1 } }), { status: 200, headers: { 'Content-Type': 'application/json' } }))
        return Promise.resolve(new Response(JSON.stringify({ message: 'A conversa não existe.', code: 'session_not_found' }), { status: 404, headers: { 'Content-Type': 'application/json' } }))
      }
      return anterior(input, init)
    })

    const { unmount } = render(<App initialSessionSnapshot={testSessions} />)
    // Estado A (pré-cópia): projeção distingue conteúdo preservado — e a
    // mensagem bruta do armazenamento NUNCA aparece na UI.
    expect(await screen.findByText(MENSAGEM_EXCLUIDA_CONTEUDO_PRESERVADO)).toBeInTheDocument()
    expect(screen.getByText('Conversa excluída: Origem excluída pc-ressalva')).toBeInTheDocument()
    expect(screen.queryByText('fixture bruta que não pode vazar')).not.toBeInTheDocument()
    expect(screen.getAllByText('Conversa excluída: Origem excluída pc-ressalva')).toHaveLength(1)
    expect(screen.getAllByRole('button', { name: 'Salvar uma cópia separada' })).toHaveLength(1)
    expect(() => sessionRow('Origem excluída pc-ressalva')).toThrow('Session row not found')

    await user.click(screen.getByRole('button', { name: 'Salvar uma cópia separada' }))
    // Estado B (ACK): confirmação ESPECÍFICA substitui o aviso genérico; a
    // cópia entra na lista; a origem continua fora (bloqueada).
    expect(await screen.findByText(MENSAGEM_EXCLUIDA_COPIA_SALVA)).toBeInTheDocument()
    expect(screen.queryByText(MENSAGEM_EXCLUIDA_CONTEUDO_PRESERVADO)).not.toBeInTheDocument()
    expect(screen.getByText('Conversa excluída: Origem excluída pc-ressalva')).toBeInTheDocument()
    expect(() => sessionRow('Origem excluída pc-ressalva (cópia recuperada)')).not.toThrow()
    expect(() => sessionRow('Origem excluída pc-ressalva')).toThrow('Session row not found')
    expect(posts).toHaveLength(1)

    // F5: o RECIBO estruturado sobrevive — a confirmação não volta ao texto
    // genérico de "alterações locais não salvas". Isolamento do ruído: no boot
    // por snapshot (sem hidratação real) o autosave grava backups das fixtures;
    // aqui só a ORIGEM exclusa atravessa o F5, como no servidor (410).
    const CHAVE_RECOVERY = 'workbench.sessions.unsaved.v1'
    const guardadas = JSON.parse(window.localStorage.getItem(CHAVE_RECOVERY) ?? '[]') as Array<{ session: { id: string } }>
    window.localStorage.setItem(CHAVE_RECOVERY, JSON.stringify(guardadas.filter((item) => item.session.id === excluida.id)))
    unmount()
    render(<App initialSessionSnapshot={testSessions} />)
    expect(await screen.findByText(MENSAGEM_EXCLUIDA_COPIA_SALVA)).toBeInTheDocument()
    expect(screen.queryByText(MENSAGEM_EXCLUIDA_CONTEUDO_PRESERVADO)).not.toBeInTheDocument()
    expect(screen.getByText('Conversa excluída: Origem excluída pc-ressalva')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Salvar uma cópia separada' })).toHaveLength(1)

    // Retentativa pós-F5: GET+ack devolve a MESMA cópia → nenhum POST novo e
    // nenhuma duplicata na lista.
    await user.click(screen.getByRole('button', { name: 'Salvar uma cópia separada' }))
    expect(await screen.findByText(MENSAGEM_EXCLUIDA_COPIA_SALVA)).toBeInTheDocument()
    await waitFor(() => expect(posts).toHaveLength(1))
    const linhasDeCopia = () => Array.from(document.querySelectorAll('.session-title-text'))
      .filter((elemento) => elemento.textContent === 'Origem excluída pc-ressalva (cópia recuperada)')
    expect(linhasDeCopia()).toHaveLength(1)
    expect(() => sessionRow('Origem excluída pc-ressalva')).toThrow('Session row not found')
  })
})

// C-1 (SPEC C §2/§4) — landing: Chat é o DEFAULT e nasce sem worktree, sem
// /fs/workspace e sem Git; Pasta exige pasta escolhida (sem fallback
// 'workspace-local' escondido).
describe('C-T05 — landing Chat/Pasta (App)', () => {
  it('default é Chat: chip pressionado e NENHUM seletor de pasta visível', async () => {
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)
    await user.click(screen.getAllByRole('button', { name: 'Nova sessão' })[0])
    expect(screen.getByTestId('landing-contexto')).toHaveTextContent('Chat')
    expect(screen.getByTestId('landing-chat-chip')).toHaveTextContent('Chat')
    expect(screen.queryByRole('button', { name: /Workspace atual/ })).not.toBeInTheDocument()
  })

  it('enviar em Chat cria sessão sem raiz e NÃO chama createSessionWorktree', async () => {
    vi.mocked(sessionsClient.persistSession).mockClear()
    vi.mocked(sessionsClient.createSessionWorktree).mockClear()
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)
    await user.click(screen.getAllByRole('button', { name: 'Nova sessão' })[0])
    await user.type(screen.getByRole('textbox', { name: 'Mensagem para a nova sessão' }), 'conversa somente chat')
    await user.click(screen.getByRole('button', { name: 'Enviar mensagem' }))
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Nova sessão' })).not.toBeInTheDocument())
    expect(sessionRow('conversa somente chat')).toBeInTheDocument()
    expect(vi.mocked(sessionsClient.createSessionWorktree)).not.toHaveBeenCalled()
    const salva = vi.mocked(sessionsClient.persistSession).mock.calls
      .map(([sessao]) => sessao).find(sessao => sessao?.title === 'conversa somente chat')
    expect(salva?.contexto).toEqual({ tipo: 'chat' })
    expect(salva?.workspacePath).toBeNull()
  })

  it('caminho inválido não cria sessão e preserva o rascunho', async () => {
    vi.spyOn(sessionsClient, 'validateSessionWorkspace').mockRejectedValueOnce(new Error('Pasta inexistente'))
    vi.mocked(sessionsClient.createSessionWorktree).mockClear()
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)
    await user.click(screen.getAllByRole('button', { name: 'Nova sessão' })[0])
    await user.type(screen.getByRole('textbox', { name: 'Mensagem para a nova sessão' }), 'preciso escolher pasta')
    await user.click(screen.getByTestId('landing-contexto'))
    await user.type(screen.getByRole('textbox', { name: 'Buscar ou digitar caminho da pasta' }), '/inexistente{Enter}')
    expect(await screen.findByRole('alert')).toHaveTextContent('Pasta inexistente')
    expect(screen.getByRole('textbox', { name: 'Mensagem para a nova sessão' })).toHaveValue('preciso escolher pasta')
    expect(vi.mocked(sessionsClient.createSessionWorktree)).not.toHaveBeenCalled()
  })

  it('erro nativo do seletor: aviso honesto, rascunho preservado e nada criado', async () => {
    vi.mocked(sessionsClient.persistSession).mockClear()
    vi.mocked(sessionsClient.createSessionWorktree).mockClear()
    vi.mocked(sessionsClient.pickSessionWorkspace).mockRejectedValueOnce(new Error('native dialog failed'))
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)
    await user.click(screen.getAllByRole('button', { name: 'Nova sessão' })[0])
    await user.type(screen.getByRole('textbox', { name: 'Mensagem para a nova sessão' }), 'rascunho preservado')
    await user.click(screen.getByTestId('landing-contexto'))
    await user.click(screen.getByRole('button', { name: 'Abrir pasta…' }))
    // C-T05 — erro nativo: estado/foco preservados, sem fallback de raiz.
    expect((await screen.findAllByText(/Seletor nativo indisponível/)).length).toBeGreaterThan(0)
    expect(screen.getByRole('textbox', { name: 'Mensagem para a nova sessão' })).toHaveValue('rascunho preservado')
    expect(screen.getByRole('region', { name: 'Nova sessão' })).toBeInTheDocument()
    const titulos = vi.mocked(sessionsClient.persistSession).mock.calls.map((chamada) => chamada[0]?.title)
    expect(titulos).not.toContain('rascunho preservado')
    expect(vi.mocked(sessionsClient.createSessionWorktree)).not.toHaveBeenCalled()
    // O caminho manual fica disponível como saída honesta.
    expect(screen.getByRole('textbox', { name: 'Buscar ou digitar caminho da pasta' })).toBeInTheDocument()
  })
})


// Registro de chamadas com stub SSE — usado pelos testes B2/B3 (sem mock
// permissivo: cada URL é capturada; o que não é do teste segue o fallback comum).
function instalarFetchComRegistro(opcoes: { aoValidarWorkspace?: Promise<void>; responderWorkspace?: boolean } = {}): Array<{ url: string; corpo?: Record<string, unknown> }> {
  const chamadas: Array<{ url: string; corpo?: Record<string, unknown> }> = []
  const codificar = new TextEncoder()
  const frames = [
    codificar.encode(`data: ${JSON.stringify({ type: 'chunk', text: 'Resposta do modelo em Chat.' })}\n\n`),
    codificar.encode(`data: ${JSON.stringify({ type: 'done', model: 'stub-model' })}\n\n`),
  ]
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    let corpo: Record<string, unknown> | undefined
    if (typeof init?.body === 'string') {
      try { corpo = JSON.parse(init.body) as Record<string, unknown> } catch { /* não-JSON */ }
      chamadas.push({ url, corpo })
    } else { chamadas.push({ url }) }
    if (url === '/api/workspaces/validate') {
      // Gate determinístico da rodada 2: segura a validação até o teste liberar.
      if (opcoes.aoValidarWorkspace) await opcoes.aoValidarWorkspace
      const caminho = typeof corpo?.path === 'string' ? corpo.path : '/tmp/c1-rodada2'
      return new Response(JSON.stringify({ workspace: { path: caminho, slug: 'c1-rodada2', name: 'c1-rodada2', isGit: false } }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    }
    if (url === '/fs/workspace' && opcoes.responderWorkspace) return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    if (url === '/api/agir/mode' || url === '/api/agir/permission') return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    if (url === '/api/agir/instruction') return new Response(JSON.stringify({ token: 'human-fixture' }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    if (url === '/api/providers') return new Response(JSON.stringify({ provedores: [], ativo: null, storage: 'fixture', catalogo: [] }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    if (url === '/api/agir') {
      const fio = new ReadableStream<Uint8Array>({
        start(controller) {
          let indice = 0
          const passo = () => {
            if (indice >= frames.length) { controller.close(); return }
            controller.enqueue(frames[indice]); indice += 1; setTimeout(passo, 5)
          }
          setTimeout(passo, 5)
        },
      })
      return new Response(fio, { status: 200, headers: { 'Content-Type': 'text/event-stream', 'X-Agir-Run-Id': 'run-c1', 'X-Agir-Generation': '1' } })
    }
    return fetchNaoMockado(input, init)
  })
  return chamadas
}

// ============================================================================
// A primeira mensagem em Chat sincroniza modo e permissão. A instrução de
// pasta é própria de workspace.
// ============================================================================
describe('C-1/B2 — envio em Chat com permissão própria', () => {
  it('1º envio em Chat: sincroniza Manual e Agente e completa sem instrução de pasta', async () => {
    const chamadas = instalarFetchComRegistro()

    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)
    await user.click(screen.getAllByRole('button', { name: 'Nova sessão' })[0])
    await user.type(screen.getByRole('textbox', { name: 'Mensagem para a nova sessão' }), 'mensagem em Chat puro')
    await user.click(screen.getByRole('button', { name: 'Enviar mensagem' }))

    // O run completa e a resposta do modelo aparece (chegou ao fluxo).
    await waitFor(() => expect(screen.getByText('Resposta do modelo em Chat.')).toBeInTheDocument(), { timeout: 4000 })

    const urls = chamadas.map((chamada) => chamada.url)
    expect(chamadas.find((chamada) => chamada.url === '/api/agir/permission')?.corpo).toMatchObject({ permission: 'manual' })
    expect(urls).not.toContain('/api/agir/instruction')
    expect(urls).toContain('/api/agir/mode')
    expect(urls).toContain('/api/agir')
    const modo = chamadas.find((chamada) => chamada.url === '/api/agir/mode')
    expect(modo?.corpo).toMatchObject({ mode: 'agent' })
    const run = chamadas.find((chamada) => chamada.url === '/api/agir')
    expect(run?.corpo?.mode).toBe('agent')
    expect(run?.corpo?.instructionToken).toBeUndefined()
  })
})

// ============================================================================
// C-1/B3 (revisão Codex) — Explorer em sessão Chat: sem raiz implícita. O
// gating `explorerEnabled = !!explorerWorkspacePath` desliga o boot do módulo
// (nenhum /fs/workspace, nenhum discoverRoot) e a vista fica no estado vazio
// existente, sem o botão "Abrir pasta" (que é da landing).
// ============================================================================
describe('C-1/B3 — Explorer em sessão Chat', () => {
  it('sem workspace: zero chamadas /fs/*, vista vazia e sem "Abrir pasta"', async () => {
    const chamadas = instalarFetchComRegistro()
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)
    // A sessão fixture s1 (workspace) ativa o Explorer dela no boot — legítimo.
    // O que B3 proíbe é NOVA atividade de /fs ao entrar na sessão Chat.
    const marcas = chamadas.length
    await user.click(screen.getAllByRole('button', { name: 'Nova sessão' })[0])
    await user.type(screen.getByRole('textbox', { name: 'Mensagem para a nova sessão' }), 'sessão chat sem explorer')
    await user.click(screen.getByRole('button', { name: 'Enviar mensagem' }))
    await waitFor(() => expect(screen.getByText('Resposta do modelo em Chat.')).toBeInTheDocument(), { timeout: 4000 })

    // Nenhuma operação de filesystem DEPOIS de a sessão Chat ser criada —
    // nem ativação (/fs/workspace) nem descoberta de raiz (/fs/root) sobre a
    // raiz global implícita.
    const urlsFs = chamadas.slice(marcas).map((chamada) => chamada.url).filter((url) => url.startsWith('/fs/'))
    expect(urlsFs).toEqual([])

    // Vista Explorer (view padrão da Side Bar): estado vazio existente, sem
    // botão de abrir pasta dentro da sessão.
    expect(screen.getByText('Nenhuma pasta aberta.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Abrir pasta' })).not.toBeInTheDocument()
  })
})

// ============================================================================
// C-1/F4 (revisão Codex) — abrir o terminal dentro de uma sessão Chat: o
// painel fica indisponível e NENHUM `open` de PTY é emitido (sem shell
// implícito na raiz global). A sessão com pasta continua com o terminal
// normal (coberta pelos testes existentes de toggle em s1).
// ============================================================================
describe('C-1/F4 — terminal em sessão Chat', () => {
  it('Chat: o App entrega o terminal SEM raiz (nada de `\'\'`/caminho implícito) e o painel é aberto', async () => {
    terminalPropsCapturadas.length = 0
    instalarFetchComRegistro()
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)
    await user.click(screen.getAllByRole('button', { name: 'Nova sessão' })[0])
    await user.type(screen.getByRole('textbox', { name: 'Mensagem para a nova sessão' }), 'chat sem terminal com raiz')
    await user.click(screen.getByRole('button', { name: 'Enviar mensagem' }))
    await waitFor(() => expect(screen.getByText('Resposta do modelo em Chat.')).toBeInTheDocument(), { timeout: 4000 })

    const terminalToggle = screen.getByRole('button', { name: 'Alternar terminal' })
    if (!terminalToggle.classList.contains('is-active')) await user.click(terminalToggle)

    // O painel (mockado como null aqui) recebeu a prop `workspace` — em Chat
    // ela é SEM raiz (`null`, nunca `\'\'`, raiz global ou caminho artificial).
    // Quem prova que sem raiz não nasce shell é TerminalPanel.test (C-1/F4).
    const ultima = await waitFor(() => {
      const entrega = terminalPropsCapturadas.at(-1)
      expect(entrega).toBeDefined()
      return entrega!
    })
    expect(ultima.visible).toBe(true)
    expect(ultima.workspace).toBeNull()
  })
})

// ============================================================================
// Ressalva do reteste independente (16/11) — "tentativa de envio antecipado em
// Pasta": causa isolada no código como `SessionLanding.submit` limpava o campo
// sem handshake + `handleLandingSubmit` recusando EM SILENCIO com
// `workspaceChangePending` durante a validação da pasta. Garantia exigida:
// ACEITAR E CONCLUIR ou BLOQUEAR VISIVELMENTE MANTENDO O TEXTO. O gate abaixo
// é determinístico (o teste segura a resposta real da validação) — sem espera
// arbitrária.
// ============================================================================
describe('C-1/rodada2 — envio durante a validação da pasta', () => {
  it('com validação em voo: bloqueio visível com texto mantido; ao liberar, aceita e conclui', async () => {
    let liberarValidacao = () => {}
    const validacaoLiberada = new Promise<void>((liberar) => { liberarValidacao = liberar })
    const chamadas = instalarFetchComRegistro({ aoValidarWorkspace: validacaoLiberada, responderWorkspace: true })
    const user = userEvent.setup()
    render(<App initialSessionSnapshot={testSessions} />)
    await user.click(screen.getAllByRole('button', { name: 'Nova sessão' })[0])
    await user.click(screen.getByTestId('landing-contexto'))
    const campoCaminho = screen.getByLabelText('Buscar ou digitar caminho da pasta')
    await user.type(campoCaminho, '/tmp/c1-rodada2-ws')
    await user.type(campoCaminho, '{Enter}')

    // Enquanto a validação está SEGURADA pelo teste, o envio chega à landing.
    await user.type(screen.getByRole('textbox', { name: 'Mensagem para a nova sessão' }), 'envio durante validação')
    await user.click(screen.getByRole('button', { name: 'Enviar mensagem' }))

    // ★ Garantia: bloqueio VISÍVEL e texto MANTIDO (RED: sumia sem aviso).
    expect(await screen.findByText(/ainda está sendo validada/, {}, { timeout: 4000 })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Mensagem para a nova sessão' })).toHaveValue('envio durante validação')
    expect(vi.mocked(sessionsClient.createSessionWorktree)).not.toHaveBeenCalled()
    expect(chamadas.filter((c) => c.url === '/api/worktrees')).toEqual([])

    // Libera a validação → workspace selecionado → reenvio ACEITO E CONCLUÍDO.
    liberarValidacao()
    expect(await screen.findByText(/Workspace selecionado/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Enviar mensagem' }))
    await waitFor(() => expect(screen.getByText('Resposta do modelo em Chat.')).toBeInTheDocument(), { timeout: 6000 })
    expect(vi.mocked(sessionsClient.createSessionWorktree)).toHaveBeenCalledTimes(1)
  })
})
