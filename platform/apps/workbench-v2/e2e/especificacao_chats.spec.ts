// =============================================================================
// Especificação de Observação — Fluxos de Chat (Agentes Window)
// Base: VS Code 1.150.0 (referência principal)
// Candidato: Agente Window (checkout agente-window-entrada-chats-interface)
//
// Fluxos cobertos:
//   1. Criar dois chats na mesma sessão
//   2. Alternar entre lateral e guias
//   3. Fechar a última guia e reabrir o mesmo chat pela lateral
//   4. Verificar histórico, rascunho e persistência após F5
//   5. Modos de atividade: Compacto / Detalhado / Conversa
//
// Dados descartáveis: perfil tmp, provider falso, sessão sintética.
// =============================================================================
import { spawn, type ChildProcess } from 'node:child_process'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { shot } from './helpers'
import { E2E_PROFILE_PATH, e2eProfileProof } from '../src/server/session-persistence/e2eProfile'

const PORTA = 5240
const STUB_PORTA = 5241
const BASE = `http://127.0.0.1:${PORTA}`
const STUB = `http://127.0.0.1:${STUB_PORTA}/v1`
const headers = { Origin: BASE, 'Sec-Fetch-Site': 'same-origin', 'Content-Type': 'application/json' }

let app: ChildProcess | undefined
let stub: ChildProcess | undefined
let data: string
const token = createHash('sha256').update(randomUUID()).digest('hex')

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
  data = mkdtempSync(join(tmpdir(), 'especificacao-chats-'))
  stub = spawn(process.execPath, [resolve('e2e/fixtures/provedorSseDoisChats.cjs'), String(STUB_PORTA)], { stdio: 'ignore' })
  await expect.poll(async () => { try { return (await fetch(`http://127.0.0.1:${STUB_PORTA}/healthz`)).status } catch { return 0 } }, { timeout: 15_000 }).toBe(200)
  app = spawn(process.execPath, [resolve('server.mjs')], {
    cwd: process.cwd(), stdio: 'ignore', env: {
      ...process.env, PORT: String(PORTA), HOST: '127.0.0.1', AGENTE_WINDOW_DATA_DIR: data, AGENTE_WINDOW_TEST_HOME: data,
      AGENTE_WINDOW_E2E_TOKEN: token, AGENTE_WINDOW_PROVIDERS_PATH: join(data, 'providers.json'),
      AGENTE_WINDOW_SETTINGS_PATH: join(data, 'settings.json'), AGENTE_WINDOW_PERSONALIZACOES_PATH: join(data, 'personalizacoes.json'),
      FS_TEST_ROOT: data, XDG_DATA_HOME: join(data, 'xdg'),
    },
  })
  await expect.poll(async () => { try { return (await fetch(`${BASE}/health`)).status } catch { return 0 } }, { timeout: 60_000 }).toBe(200)
  await atestarPerfil()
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

test('Especificação: dois chats na mesma sessão, alternar lateral e guias, fechar última e reabrir pela lateral', async ({ page }) => {
  await atestarPerfil(page)

  // ---- Criar sessão com dois chats ----
  const sid = randomUUID()
  const session = {
    id: sid,
    title: 'Sessão Especificação',
    workspace: 'workspace-teste',
    workspacePath: join(data, 'ws'),
    contexto: { tipo: 'chat' },
    section: 'today',
    status: 'completed',
    updated: 'agora',
    diffAdded: 0,
    diffRemoved: 0,
    branch: null,
    mainChatId: 'chat-alfa',
    chats: [
      { id: 'chat-alfa', title: 'Alfa', status: 'completed', messages: [{ id: 'm1', role: 'user', content: 'Mensagem Alfa inicial', time: '10:00' }] },
      { id: 'chat-beta', title: 'Beta', status: 'completed', messages: [{ id: 'm2', role: 'user', content: 'Mensagem Beta inicial', time: '10:01' }] },
    ],
  }

  const criado = await fetch(`${BASE}/api/sessions`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ session, contexto: { tipo: 'chat' }, creationId: randomUUID() }),
  })
  expect(criado.status, await criado.text()).toBe(201)

  // ---- Abrir a sessão na interface ----
  await page.goto(BASE)
  await page.waitForSelector('.agent-sessions-workbench', { state: 'visible', timeout: 60_000 })

  const row = page.locator('.session-row', { hasText: 'Sessão Especificação' })
  await expect(row).toBeVisible({ timeout: 10_000 })
  await row.click()

  const expandir = row.getByRole('button', { name: 'Expandir chats' })
  if ((await expandir.count()) > 0) await expandir.click()

  // ---- Verificar dois chats na lateral ----
  await expect(page.locator('.nested-chat-row', { hasText: 'Alfa' })).toBeVisible()
  await expect(page.locator('.nested-chat-row', { hasText: 'Beta' })).toBeVisible()

  // ---- Verificar que Alfa está selecionado por padrão ----
  await expect(page.locator('.nested-chat-row.is-selected', { hasText: 'Alfa' })).toBeVisible()

  // ---- Verificar conteúdo do chat Alfa no centro ----
  await expect(page.getByRole('textbox', { name: 'Mensagem para o agente' })).toBeVisible({ timeout: 10_000 })
  await expect(page.locator('.chat-message')).toContainText('Mensagem Alfa inicial')

  // ---- Alternar para Beta pela lateral ----
  await page.locator('.nested-chat-row', { hasText: 'Beta' }).click()
  await expect(page.getByRole('textbox', { name: 'Mensagem para o agente' })).toBeVisible({ timeout: 10_000 })
  await expect(page.locator('.chat-message')).toContainText('Mensagem Beta inicial')

  // ---- Alternar de volta para Alfa pela lateral ----
  await page.locator('.nested-chat-row', { hasText: 'Alfa' }).click()
  await expect(page.getByRole('textbox', { name: 'Mensagem para o agente' })).toBeVisible({ timeout: 10_000 })
  await expect(page.locator('.chat-message')).toContainText('Mensagem Alfa inicial')

  // ---- Alternar entre guias ----
  const guiaAlfa = page.locator('.chat-group-tab', { hasText: 'Alfa' })
  const guiaBeta = page.locator('.chat-group-tab', { hasText: 'Beta' })
  await expect(guiaAlfa).toBeVisible()
  await expect(guiaBeta).toBeVisible()

  await guiaBeta.click()
  await expect(page.locator('.chat-message')).toContainText('Mensagem Beta inicial')

  await guiaAlfa.click()
  await expect(page.locator('.chat-message')).toContainText('Mensagem Alfa inicial')

  // ---- Fechar a última guia (Beta) ----
  const fecharBeta = page.locator('.chat-group-tab-acao', { hasText: 'Fechar chat' }).last()
  await expect(fecharBeta).toBeVisible()
  await fecharBeta.click()

  // Verificar que a guia Beta foi fechada
  await expect(guiaBeta).toHaveCount(0)
  await expect(page.locator('.chat-message')).toContainText('Mensagem Alfa inicial')

  // ---- Reabrir Beta clicando na lateral ----
  const chatFechado = page.locator('.nested-chat-row', { hasText: 'Beta' })
  await expect(chatFechado).toBeVisible()
  await chatFechado.click()

  // Verificar que Beta foi reaberto com histórico
  await expect(page.getByRole('textbox', { name: 'Mensagem para o agente' })).toBeVisible({ timeout: 10_000 })
  await expect(page.locator('.chat-message')).toContainText('Mensagem Beta inicial')
  await expect(page.locator('.chat-group-tab.is-active', { hasText: 'Beta' })).toBeVisible()

  // ---- F5: verificar persistência ----
  await page.reload()
  await page.waitForSelector('.agent-sessions-workbench', { state: 'visible', timeout: 60_000 })

  const rowAposF5 = page.locator('.session-row', { hasText: 'Sessão Especificação' })
  await expect(rowAposF5).toBeVisible({ timeout: 10_000 })
  await rowAposF5.click()

  const expandirAposF5 = rowAposF5.getByRole('button', { name: 'Expandir chats' })
  if (await expandirAposF5.count()) await expandirAposF5.click()

  await expect(page.locator('.nested-chat-row', { hasText: 'Alfa' })).toBeVisible()
  await expect(page.locator('.nested-chat-row', { hasText: 'Beta' })).toBeVisible()

  await page.locator('.nested-chat-row', { hasText: 'Beta' }).click()
  await expect(page.locator('.chat-message')).toContainText('Mensagem Beta inicial')
  await expect(page.locator('.chat-group-tab.is-active', { hasText: 'Beta' })).toBeVisible()

  await shot(page, 'especificacao_apos_f5')
})

test('Especificação: modos de atividade Compacto/Detalhado/Conversa', async ({ page }) => {
  await atestarPerfil(page)

  const sid = randomUUID()
  const session = {
    id: sid,
    title: 'Sessão Atividade',
    workspace: 'workspace-teste',
    workspacePath: join(data, 'ws-atividade'),
    contexto: { tipo: 'chat' },
    section: 'today',
    status: 'completed',
    updated: 'agora',
    diffAdded: 0,
    diffRemoved: 0,
    branch: null,
    mainChatId: 'chat-atividade',
    chats: [{ id: 'chat-atividade', title: 'Atividade', status: 'completed', messages: [{ id: 'm1', role: 'user', content: 'Mensagem de teste atividade', time: '10:00' }] }],
  }

  const criado = await fetch(`${BASE}/api/sessions`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ session, contexto: { tipo: 'chat' }, creationId: randomUUID() }),
  })
  expect(criado.status, await criado.text()).toBe(201)

  await page.goto(BASE)
  await page.waitForSelector('.agent-sessions-workbench', { state: 'visible', timeout: 60_000 })

  const row = page.locator('.session-row', { hasText: 'Sessão Atividade' })
  await expect(row).toBeVisible({ timeout: 10_000 })
  await row.click()

  const expandir = row.getByRole('button', { name: 'Expandir chats' })
  if (await expandir.count()) await expandir.click()

  await expect(page.locator('.nested-chat-row', { hasText: 'Atividade' })).toBeVisible()
  await page.locator('.nested-chat-row', { hasText: 'Atividade' }).click()
  await expect(page.getByRole('textbox', { name: 'Mensagem para o agente' })).toBeVisible({ timeout: 10_000 })
  await expect(page.locator('.chat-message')).toContainText('Mensagem de teste atividade')

  // Abrir menu Mais Ações e selecionar modos
  const maisAcoes = page.locator('.toolbar-button[title="Mais ações do chat"]')
  await expect(maisAcoes).toBeVisible()
  await maisAcoes.click()

  const menu = page.locator('.chat-mais-acoes-menu')
  await expect(menu).toBeVisible()

  // Testar Modo Compacto
  await page.locator('.chat-mais-acoes-item', { hasText: 'Compacto' }).click()
  await expect(page.locator('[data-modo-atividade="compacto"]')).toBeVisible()

  // Testar Modo Detalhado
  await maisAcoes.click()
  await expect(page.locator('.chat-mais-acoes-menu')).toBeVisible()
  await page.locator('.chat-mais-acoes-item', { hasText: 'Detalhado' }).click()
  await expect(page.locator('[data-modo-atividade="detalhado"]')).toBeVisible()

  // Testar Modo Conversa
  await maisAcoes.click()
  await expect(page.locator('.chat-mais-acoes-menu')).toBeVisible()
  await page.locator('.chat-mais-acoes-item', { hasText: 'Conversa' }).click()
  await expect(page.locator('[data-modo-atividade="conversa"]')).toBeVisible()

  await shot(page, 'especificacao_modos_atividade')
})