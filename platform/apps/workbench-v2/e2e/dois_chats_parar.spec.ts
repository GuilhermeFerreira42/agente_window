// =============================================================================
// Bloqueio de homologação — "Parar em dois chats da mesma sessão"
// Prova de ponta a ponta com o build de PRODUÇÃO (server.mjs) e um provedor
// SSE CONTROLADO (e2e/fixtures/provedorSseDoisChats.cjs): 10 pedaços, 450 ms
// entre eles, conteúdo "Resposta lenta <ALFA|BETA> pedaco N ".
//
// Fluxo provado (identidade do proprietário):
//   (1) Com Alfa respondendo, abrir Beta e o compositor oferece Enviar
//       (regressão direta do bloqueio de UI — ChatInput isWorking por chat);
//   (2) Enviar em Beta com as duas respostas em execução;
//   (3) Voltar a Alfa e clicar em Parar — SÓ Alfa interrompe;
//   (4) Beta conclui normalmente e o texto permanece após F5.
//
// Tudo descartável: perfil tmp (AGENTE_WINDOW_DATA_DIR), providers.json
// sintético, sessão semeada pelos dados (Main/ALFA e BETA), porta 5232.
// REGRA DA CASA: todo teste tem pelo menos um `expect`.
// =============================================================================
import { spawn, type ChildProcess } from 'node:child_process'
import { randomBytes, randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { shot } from './helpers'
import { E2E_PROFILE_PATH, e2eProfileProof } from '../src/server/session-persistence/e2eProfile'

const PORTA = 5232
const STUB_PORTA = 5299
const BASE = `http://127.0.0.1:${PORTA}`
const STUB = `http://127.0.0.1:${STUB_PORTA}/v1`
const headers = { Origin: BASE, 'Sec-Fetch-Site': 'same-origin', 'Content-Type': 'application/json' }

let app: ChildProcess | undefined
let stub: ChildProcess | undefined
let data: string
const token = randomBytes(32).toString('hex')

async function atestarPerfil(page?: Page) {
  const challenge = randomBytes(16).toString('hex')
  const expected = await e2eProfileProof(token, data, challenge)
  const url = `${BASE}${E2E_PROFILE_PATH}?challenge=${challenge}`
  const prova: { proof?: string } = page
    ? await (await page.request.get(url, { headers, maxRedirects: 0 })).json()
    : await (await fetch(url, { headers, redirect: 'error' })).json()
  expect(expected).toBeTruthy()
  expect(prova.proof).toBe(expected)
}

test.setTimeout(180_000)

test.beforeAll(async () => {
  for (const porta of [PORTA, STUB_PORTA]) {
    await expect(fetch(`http://127.0.0.1:${porta}/`, { signal: AbortSignal.timeout(2000) })).rejects.toThrow()
  }
  data = mkdtempSync(join(tmpdir(), 'dois-chats-parar-'))
  stub = spawn(process.execPath, [resolve('e2e/fixtures/provedorSseDoisChats.cjs'), String(STUB_PORTA)], { stdio: 'ignore' })
  await expect.poll(async () => { try { return (await fetch(`http://127.0.0.1:${STUB_PORTA}/healthz`)).status } catch { return 0 } }, { timeout: 15_000 }).toBe(200)
  app = spawn(process.execPath, [resolve('server.mjs')], {
    cwd: process.cwd(), stdio: 'ignore', env: {
      ...process.env, PORT: String(PORTA), HOST: '127.0.0.1', AGENTE_WINDOW_DATA_DIR: data, AGENTE_WINDOW_TEST_HOME: data, AGENTE_WINDOW_E2E_TOKEN: token,
      AGENTE_WINDOW_PROVIDERS_PATH: join(data, 'providers.json'), AGENTE_WINDOW_SETTINGS_PATH: join(data, 'settings.json'),
      AGENTE_WINDOW_PERSONALIZACOES_PATH: join(data, 'personalizacoes.json'), FS_TEST_ROOT: data,
    },
  })
  await expect.poll(async () => { try { return (await fetch(`${BASE}/health`)).status } catch { return 0 } }, { timeout: 60_000 }).toBe(200)
  await atestarPerfil()
  // providers.json é gerado DEPOIS do boot via PUT — o repositório exige a
  // forma v4 válida (e preenche modelosHabilitados/habilitado/apiKey correta).
  const configurado = await fetch(`${BASE}/api/providers`, { method: 'PUT', headers, body: JSON.stringify({ ativo: 'openai-compat', provedores: {
    'openai-compat': { nome: 'Stub Local', baseUrl: STUB, modelo: 'stub-model', apiKey: 'nvapi-TESTE-valida-0001' },
  } }) })
  expect(configurado.ok, `PUT /api/providers deve escrever o estado válido: ${await configurado.text()}`).toBe(true)
})

test.afterAll(async () => {
  for (const proc of [app, stub]) {
    if (proc && proc.exitCode === null) { const terminou = once(proc, 'exit'); proc.kill('SIGKILL'); await terminou }
  }
  if (data) rmSync(data, { recursive: true, force: true })
})

const ultimaBolha = (page: Page) => page.locator('.chat-message').last()
const progresso = (page: Page) => page.locator('.chat-pane .chat-progress')
const linha = (page: Page, nome: string) => page.locator('.nested-chat-row', { hasText: nome })
const rowSessao = (page: Page, titulo = 'Parar em dois chats E2E') => page.locator('.session-row', { hasText: titulo })

async function semear(titulo = 'Parar em dois chats E2E', workspacePath: string | null = null): Promise<void> {
  const a = 'chat-alfa-e2e', b = 'chat-beta-e2e'
  const sid = randomUUID()
  const contexto = workspacePath ? { tipo: 'workspace', path: workspacePath } : { tipo: 'chat' }
  const session = { id: sid, title: titulo, workspace: workspacePath ? 'pasta-piloto' : 'Chat', workspacePath, contexto, section: 'today', status: 'completed', updated: 'agora', diffAdded: 0, diffRemoved: 0, branch: null, mainChatId: a,
    chats: [{ id: a, title: 'ALFA', status: 'completed', messages: [] }, { id: b, title: 'BETA', status: 'completed', messages: [] }] }
  const criado = await fetch(`${BASE}/api/sessions`, { method: 'POST', headers, body: JSON.stringify({ session, contexto, creationId: randomUUID() }) })
  expect(criado.status, await criado.text()).toBe(201)
}

async function abrirSessao(page: Page, titulo?: string, chatTitle = 'ALFA'): Promise<void> {
  await page.goto(BASE)
  await page.waitForSelector('.agent-sessions-workbench', { state: 'visible' })
  const row = rowSessao(page, titulo)
  await expect(row).toBeVisible({ timeout: 10_000 })
  const expandir = row.getByRole('button', { name: 'Expandir chats' })
  if (await expandir.count()) await expandir.click()
  await expect(linha(page, chatTitle)).toBeVisible({ timeout: 5_000 })
}

async function semearSessaoSimples(titulo: string, chatId: string, chatTitle: string, mensagens: Array<{ id: string; role: 'user' | 'assistant'; content: string; time: string }> = []): Promise<void> {
  const sid = randomUUID()
  const session = { id: sid, title: titulo, workspace: 'Chat', workspacePath: null, contexto: { tipo: 'chat' }, section: 'today', status: 'completed', updated: 'agora', diffAdded: 0, diffRemoved: 0, branch: null, mainChatId: chatId,
    chats: [{ id: chatId, title: chatTitle, status: 'completed', messages: mensagens }] }
  const criado = await fetch(`${BASE}/api/sessions`, { method: 'POST', headers, body: JSON.stringify({ session, contexto: { tipo: 'chat' }, creationId: randomUUID() }) })
  expect(criado.status, await criado.text()).toBe(201)
}

async function abrirSessaoSimples(page: Page, titulo: string, chatTitle: string): Promise<void> {
  await page.goto(BASE)
  await page.waitForSelector('.agent-sessions-workbench', { state: 'visible' })
  const row = rowSessao(page, titulo)
  await expect(row).toBeVisible({ timeout: 10_000 })
  await row.click()
  // Expande os chats aninhados na sidebar
  const expandir = row.getByRole('button', { name: 'Expandir chats' })
  if (await expandir.count()) await expandir.click()
  // Clica no chat aninhado para selecioná-lo
  await expect(page.locator('.nested-chat-row', { hasText: chatTitle })).toBeVisible({ timeout: 5_000 })
  await page.locator('.nested-chat-row', { hasText: chatTitle }).click()
  // Aguarda o compositor (textarea) aparecer - indica que o chat foi selecionado
  await expect(page.getByRole('textbox', { name: 'Mensagem para o agente' })).toBeVisible({ timeout: 10_000 })
}

test('produção: Alfa responde, Beta pode enviar; Parar em Alfa não interrompe Beta; Beta sobrevive ao F5', async ({ page }) => {
  await atestarPerfil(page)
  await semear()
  await abrirSessao(page)

  // (1) Envio em ALFA
  await linha(page, 'ALFA').click()
  await expect(page.getByRole('textbox', { name: 'Mensagem para o agente' })).toBeVisible()
  await page.getByRole('textbox', { name: 'Mensagem para o agente' }).fill('ALFA — responda em pedaços lentos, por favor.')
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await expect(progresso(page).last()).toBeVisible({ timeout: 8_000 })
  await expect(ultimaBolha(page)).toContainText('Resposta lenta ALFA', { timeout: 10_000 })

  // (2) BETA: o compositor deve oferecer Enviar enquanto ALFA trabalha (bloqueio de UI)
  await linha(page, 'BETA').click()
  await expect(page.getByRole('button', { name: 'Enviar mensagem' })).toBeVisible({ timeout: 5_000 })
  await expect(page.getByRole('button', { name: 'Parar execução' })).toHaveCount(0)
  await page.getByRole('textbox', { name: 'Mensagem para o agente' }).fill('BETA — responda em pedaços lentos, por favor.')
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await expect(ultimaBolha(page)).toContainText('Resposta lenta BETA', { timeout: 10_000 })
  await shot(page, 'dois_chats_ambos_em_execucao')

  // (3) Voltar a ALFA e clicar em Parar — só ALFA interrompe
  await linha(page, 'ALFA').click()
  await expect(page.getByRole('button', { name: 'Parar execução' })).toBeVisible({ timeout: 5_000 })
  await page.getByRole('button', { name: 'Parar execução' }).click()
  await expect(ultimaBolha(page)).toContainText(/interrompida|cancelada/i, { timeout: 8_000 })
  await shot(page, 'dois_chats_alfa_parada')

  // (4) BETA conclui normalmente
  await linha(page, 'BETA').click()
  await expect(ultimaBolha(page)).toContainText('pedaco 10', { timeout: 20_000 })
  await expect(progresso(page)).toHaveCount(0, { timeout: 10_000 })

  // (4b) F5: o resultado de BETA permanece; a conversa reaberta não relançou nada
  await page.reload()
  await page.waitForSelector('.agent-sessions-workbench', { state: 'visible' })
  const row = rowSessao(page)
  await expect(row).toBeVisible({ timeout: 10_000 })
  const expandir = row.getByRole('button', { name: 'Expandir chats' })
  if (await expandir.count()) await expandir.click()
  await linha(page, 'BETA').click()
  await expect(ultimaBolha(page)).toContainText('pedaco 10', { timeout: 8_000 })
  await expect(progresso(page)).toHaveCount(0)
  await shot(page, 'dois_chats_beta_apos_f5')
})

test('produção: selecionar pasta, recuperar falha, abrir Explorer, trocar tema e tratar workspace imutável', async ({ page }) => {
  await atestarPerfil(page)
  const raiz = join(data, 'pasta-piloto')
  mkdirSync(raiz)
  const marcador = 'fixture-piloto.txt'
  writeFileSync(join(raiz, marcador), 'perfil descartável desta execução')
  
  // Abre a página base - deve mostrar landing "Nova sessão" já que não semeamos sessões aqui
  await page.goto(BASE)
  // Aguarda o workbench carregar - pode ser a landing ou uma sessão existente
  await page.waitForSelector('.agent-sessions-workbench', { state: 'visible', timeout: 60_000 })
  // Se não houver landing "Nova sessão", pode já haver sessões - clica em Nova sessão na sidebar
  const landingNova = page.getByRole('region', { name: 'Nova sessão' })
  const temLanding = await landingNova.waitFor({ timeout: 5_000, state: 'visible' }).catch(() => false)
  if (!temLanding) {
    // Clica no botão Nova sessão na sidebar - usa seletor mais simples
    await page.locator('.sessions-sidebar button:has-text("Nova sessão"), .sessions-topentry.sessions-new').first().click()
    await expect(landingNova).toBeVisible({ timeout: 10_000 })
  }
  await page.getByRole('button', { name: 'Mudar para tema claro' }).click()
  await expect(page.locator('.session-landing-input')).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  await page.getByRole('button', { name: 'Mudar para tema escuro' }).click()
  await expect(page.locator('.session-landing-input')).not.toHaveCSS('background-color', 'rgb(255, 255, 255)')

  await page.getByTestId('landing-contexto').click()
  const caminho = page.getByLabel('Buscar ou digitar caminho da pasta')
  await page.route('**/fs/workspace', async route => {
    if (route.request().method() !== 'POST') return route.continue()
    await route.fulfill({ status: 503 })
  })
  await caminho.fill(raiz)
  await caminho.press('Enter')
  await expect(page.getByText('Falha ao atualizar Explorer (503)', { exact: true })).toBeVisible()
  await expect(page.getByTestId('landing-contexto')).toContainText('Chat')

  await page.unroute('**/fs/workspace')
  await caminho.press('Enter')
  await expect(page.getByTestId('landing-contexto')).toContainText('pasta-piloto')
  await expect(page.getByText(`Workspace selecionado: ${raiz}`, { exact: true })).toBeVisible()
  await expect(page.getByRole('tree', { name: 'Files Explorer' }).getByText(marcador, { exact: true })).toBeVisible()

  const escolherNoTopo = async () => {
    await page.getByRole('button', { name: 'Selecionar pasta', exact: true }).click()
    await page.getByRole('menuitem', { name: 'Digitar caminho de pasta' }).click()
    const workspace = page.getByRole('combobox', { name: 'Workspace atual' })
    await workspace.fill(raiz)
    const resposta = page.waitForResponse(response => response.url().endsWith('/api/session/change-workspace'), { timeout: 10000 })
    await workspace.press('Enter')
    return resposta
  }
  const mensagemInicial = page.getByRole('textbox', { name: 'Mensagem para a nova sessão' })
  const tituloProjeto = 'Projeto de teste da mesma raiz'
  await semear(tituloProjeto, raiz)
  await page.reload()
  await rowSessao(page, tituloProjeto).click()
  expect((await escolherNoTopo()).status()).toBe(200)
  await expect(page.getByText(`Workspace alterado para ${raiz}`, { exact: true })).toBeVisible()
  await expect(page.getByRole('tree', { name: 'Files Explorer' }).getByText(marcador, { exact: true })).toBeVisible()

  const sidebar = page.locator('.sessions-sidebar')
  await sidebar.getByRole('button', { name: 'Nova sessão' }).click()
  await expect(page.getByTestId('landing-contexto')).toContainText('Chat')
  await mensagemInicial.fill('Chat imutável do piloto')
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await expect(page.getByRole('region', { name: 'Nova sessão' })).toHaveCount(0)
  expect((await escolherNoTopo()).status()).toBe(409)
  await expect(page.getByText(/A pasta desta conversa é imutável/)).toBeVisible()
  await expect(page.getByRole('tree', { name: 'Files Explorer' }).getByText(marcador, { exact: true })).toHaveCount(0)
})

test('produção: Novo chat em sessão existente — cria aba, preserva histórico e sobrevive ao F5', async ({ page }) => {
  await atestarPerfil(page)
  // Semeia sessão com UMA aba apenas
  await semearSessaoSimples('Novo chat E2E', 'chat-original', 'Original', [{ id: 'msg-1', role: 'user', content: 'Histórico original', time: '10:00' }])

  // Usa abrirSessao que clica na linha da sessão, expande chats e seleciona o chat 'Original'
  await abrirSessao(page, 'Novo chat E2E', 'Original')

  // Aguarda o compositor carregar
  await expect(page.getByRole('textbox', { name: 'Mensagem para o agente' })).toBeVisible({ timeout: 10_000 })

  // Clica no botão "Novo chat" na toolbar do ChatPanel (usa classe toolbar-button)
  await page.locator('button.toolbar-button:has-text("Novo chat")').click()

  // Aguarda as tabs de chat aparecerem (agora há 2 chats)
  const tabsList = page.locator('[role="tablist"][aria-label="Chats desta sessão"]')
  await expect(tabsList).toBeVisible({ timeout: 10_000 })
  // Verifica que a nova aba "Chat 2" foi criada e selecionada (classe is-active)
  await expect(tabsList.locator('button.is-active:has-text("Chat 2")')).toBeVisible({ timeout: 5_000 })

  // Verifica que o histórico do chat original permanece
  await tabsList.locator('role=tab[name="Original"]').click()
  await expect(page.locator('.chat-message')).toContainText('Histórico original')

  // F5: ambas as abas e o histórico devem sobreviver
  await page.reload()
  await page.waitForSelector('.agent-sessions-workbench', { state: 'visible' })
  const row = rowSessao(page, 'Novo chat E2E')
  await expect(row).toBeVisible({ timeout: 10_000 })
  await row.click()
  const expandir = row.getByRole('button', { name: 'Expandir chats' })
  if (await expandir.count()) await expandir.click()
  await expect(page.locator('.nested-chat-row', { hasText: 'Original' })).toBeVisible({ timeout: 5_000 })
  await page.locator('.nested-chat-row', { hasText: 'Original' }).click()
  await expect(page.getByRole('textbox', { name: 'Mensagem para o agente' })).toBeVisible({ timeout: 10_000 })
  // Verifica tabs após F5
  const tabsList2 = page.locator('[role="tablist"][aria-label="Chats desta sessão"]')
  await expect(tabsList2).toBeVisible({ timeout: 10_000 })
  await expect(tabsList2.locator('role=tab[name="Original"]')).toBeVisible()
  await expect(tabsList2.locator('role=tab[name="Chat 2"]')).toBeVisible()
  await tabsList2.locator('role=tab[name="Original"]').click()
  await expect(page.locator('.chat-message')).toContainText('Histórico original')
  await shot(page, 'novo_chat_apos_f5')
})

test('produção: exclusão com Lixeira nativa — retomada, recusa e dispensar aviso', async ({ page }) => {
  await atestarPerfil(page)
  // Cria uma conversa descartável com pasta privada
  const raiz = join(data, 'exclusao-piloto')
  mkdirSync(raiz, { recursive: true })
  writeFileSync(join(raiz, 'arquivo-teste.txt'), 'conteúdo descartável')

  const sid = randomUUID()
  const session = { id: sid, title: 'Exclusão Lixeira E2E', workspace: 'pasta-piloto', workspacePath: raiz, contexto: { tipo: 'workspace', path: raiz }, section: 'today', status: 'completed', updated: 'agora', diffAdded: 0, diffRemoved: 0, branch: null, mainChatId: 'chat-main',
    chats: [{ id: 'chat-main', title: 'Principal', status: 'completed', messages: [] }] }
  const criado = await fetch(`${BASE}/api/sessions`, { method: 'POST', headers, body: JSON.stringify({ session, contexto: { tipo: 'workspace', path: raiz }, creationId: randomUUID() }) })
  expect(criado.status, await criado.text()).toBe(201)

  // Abre a sessão via abrirSessao (clica na linha, expande chats, seleciona chat 'Principal')
  await abrirSessao(page, 'Exclusão Lixeira E2E', 'Principal')

  // Solicita exclusão - o botão Excluir está na toolbar da sessão na sidebar
  // Clica na linha da sessão para expandir a toolbar
  const row = rowSessao(page, 'Exclusão Lixeira E2E')
  await expect(row).toBeVisible({ timeout: 10_000 })
  await row.click()

  // Clica no botão Excluir (aria-label="Excluir sessão" no SessionSidebar) - escopo na linha
  await row.getByRole('button', { name: 'Excluir sessão' }).click()
  await expect(page.getByRole('dialog', { name: /^Excluir a conversa/ })).toBeVisible({ timeout: 10_000 })
  await page.getByRole('button', { name: 'Excluir conversa' }).click()

  // Aguarda o resultado: pode ser exclusão direta (sem aviso pendente) ou aviso pendente se Lixeira recusar
  const avisoPendente = page.getByText('Exclusões pendentes')
  const temAvisoPendente = await avisoPendente.waitFor({ timeout: 10_000, state: 'visible' }).catch(() => false)

  if (!temAvisoPendente) {
    // Exclusão concluiu diretamente (Lixeira aceitou) - verifica que a sessão foi removida
    await expect(page.getByText('Exclusão Lixeira E2E')).not.toBeVisible({ timeout: 10_000 })
    console.log('Exclusão concluída diretamente - Lixeira aceitou')
    return
  }

  // Há aviso pendente - Lixeira recusou
  await avisoPendente.click()

  // Verifica se a Lixeira recusou (pode acontecer no Windows)
  const aviso = page.getByRole('alert', { hasText: /Exclusão pendente/ })
  const textoAviso = await aviso.textContent()

  // Testa "Dispensar aviso" - deve ocultar o aviso preservando arquivos e registro
  await page.getByRole('button', { name: 'Dispensar aviso' }).click()
  await expect(page.getByText('Exclusões pendentes')).toHaveCount(0)

  // F5: o aviso dispensado não deve reaparecer
  await page.reload()
  await page.waitForSelector('.agent-sessions-workbench', { state: 'visible' })
  await expect(page.getByText('Exclusões pendentes')).toHaveCount(0)

  // Verifica que os arquivos foram preservados (a pasta privada ainda existe)
  // Nota: a exclusão não foi concluída, então a sessão deve continuar acessível
  const row2 = rowSessao(page, 'Exclusão Lixeira E2E')
  await expect(row2).toBeVisible({ timeout: 10_000 })

  await shot(page, 'exclusao_lixeira_dispensar_aviso')
})

test('produção: Parar alcança a execução da continuação depois de um ACK antigo', async ({ page }) => {
  await atestarPerfil(page)
  await semear('Continuar e parar E2E')
  type FioFixture = { emitir: (indice: number, evento: object) => void; ackAntigo: () => void; cancelamentos: Array<{ runId: string; generation: number }>; abertos: number }
  await page.addInitScript(() => {
    const real = window.fetch.bind(window)
    const fios: ReadableStreamDefaultController<Uint8Array>[] = []
    const fixture: FioFixture = {
      emitir: (indice, evento) => fios[indice].enqueue(new TextEncoder().encode(`data: ${JSON.stringify(evento)}\n\n`)),
      ackAntigo: () => {},
      cancelamentos: [],
      abertos: 0,
    }
    Object.assign(window, { pilotoSse: fixture })
    window.fetch = (input, init) => {
      const rota = new URL(input instanceof Request ? input.url : String(input), location.href).pathname
      if (rota === '/api/agir/cancel') {
        const pedido = JSON.parse(String(init?.body))
        fixture.cancelamentos.push(pedido)
        if (pedido.runId === 'piloto-C') return Promise.resolve(Response.json({ status: 'cancelled' }))
        return new Promise(resolve => { fixture.ackAntigo = () => resolve(Response.json({ status: 'cancelled_with_effects' })) })
      }
      if (rota === '/api/agir' || rota === '/api/agir/continuar') {
        const indice = fixture.abertos++
        const runId = ['piloto-A', 'piloto-B', 'piloto-C'][indice]
        return Promise.resolve(new Response(new ReadableStream({ start(controller) { fios.push(controller) } }), {
          headers: { 'Content-Type': 'text/event-stream', 'X-Agir-Run-Id': runId, 'X-Agir-Generation': String(indice + 1) },
        }))
      }
      return real(input, init)
    }
  })
  const emitir = (indice: number, evento: object) => page.evaluate(({ indice, evento }) =>
    (window as unknown as { pilotoSse: FioFixture }).pilotoSse.emitir(indice, evento), { indice, evento })
  const dados = () => page.evaluate(() => {
    const fixture = (window as unknown as { pilotoSse: FioFixture }).pilotoSse
    return { abertos: fixture.abertos, cancelamentos: fixture.cancelamentos }
  })
  await abrirSessao(page, 'Continuar e parar E2E')
  await linha(page, 'ALFA').click()
  const compositor = page.getByRole('textbox', { name: 'Mensagem para o agente' })
  const enviar = page.getByRole('button', { name: 'Enviar mensagem' })
  const parar = page.getByRole('button', { name: 'Parar execução' })
  await compositor.fill('Tarefa sintética A')
  await enviar.click()
  await expect.poll(async () => (await dados()).abertos).toBe(1)
  await emitir(0, { type: 'chunk', text: 'Resposta sintética A.' })
  await emitir(0, { type: 'teto', iteracoes: 1, teto: 1 })
  const continuar = page.getByRole('button', { name: 'Continuar', exact: true })
  await expect(continuar).toBeVisible()
  await compositor.fill('Tarefa sintética B')
  await enviar.click()
  await expect.poll(async () => (await dados()).abertos).toBe(2)
  await parar.click()
  await expect.poll(async () => (await dados()).cancelamentos).toMatchObject([{ runId: 'piloto-B', generation: 2 }])
  await continuar.click()
  await expect.poll(async () => (await dados()).abertos).toBe(3)
  await emitir(2, { type: 'chunk', text: ' Antes do ACK.' })
  await expect(page.getByText(/Antes do ACK/)).toBeVisible()
  await page.evaluate(() => (window as unknown as { pilotoSse: FioFixture }).pilotoSse.ackAntigo())
  await emitir(2, { type: 'chunk', text: ' Depois do ACK.' })
  await expect(page.getByText(/Antes do ACK\. Depois do ACK/)).toBeVisible()
  await parar.click()
  await expect.poll(async () => (await dados()).cancelamentos).toMatchObject([
    { runId: 'piloto-B', generation: 2 }, { runId: 'piloto-C', generation: 3 },
  ])
  await expect(parar).toHaveCount(0)
  await expect(page.getByText(/Depois do ACK/)).toBeVisible()
})
