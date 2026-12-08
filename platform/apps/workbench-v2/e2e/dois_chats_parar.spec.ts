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
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { shot } from './helpers'

const PORTA = 5232
const STUB_PORTA = 5299
const BASE = `http://127.0.0.1:${PORTA}`
const STUB = `http://127.0.0.1:${STUB_PORTA}/v1`
const headers = { Origin: BASE, 'Sec-Fetch-Site': 'same-origin', 'Content-Type': 'application/json' }

let app: ChildProcess | undefined
let stub: ChildProcess | undefined
let data: string

test.setTimeout(180_000)

test.beforeAll(async () => {
  data = mkdtempSync(join(tmpdir(), 'dois-chats-parar-'))
  stub = spawn(process.execPath, [resolve('e2e/fixtures/provedorSseDoisChats.cjs'), String(STUB_PORTA)], { stdio: 'ignore' })
  await expect.poll(async () => { try { return (await fetch(`http://127.0.0.1:${STUB_PORTA}/healthz`)).status } catch { return 0 } }, { timeout: 15_000 }).toBe(200)
  app = spawn(process.execPath, [resolve('server.mjs')], {
    cwd: process.cwd(), stdio: 'ignore', env: {
      ...process.env, PORT: String(PORTA), HOST: '127.0.0.1', AGENTE_WINDOW_DATA_DIR: data, AGENTE_WINDOW_TEST_HOME: data,
      AGENTE_WINDOW_PROVIDERS_PATH: join(data, 'providers.json'), AGENTE_WINDOW_SETTINGS_PATH: join(data, 'settings.json'),
      AGENTE_WINDOW_PERSONALIZACOES_PATH: join(data, 'personalizacoes.json'), FS_TEST_ROOT: data,
    },
  })
  await expect.poll(async () => { try { return (await fetch(`${BASE}/health`)).status } catch { return 0 } }, { timeout: 60_000 }).toBe(200)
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
  rmSync(data, { recursive: true, force: true })
})

const ultimaBolha = (page: Page) => page.locator('.chat-message').last()
const progresso = (page: Page) => page.locator('.chat-pane .chat-progress')
const linha = (page: Page, nome: string) => page.locator('.nested-chat-row', { hasText: nome })
const rowSessao = (page: Page) => page.locator('.session-row', { hasText: 'Parar em dois chats E2E' })

async function semear(): Promise<void> {
  const a = 'chat-alfa-e2e', b = 'chat-beta-e2e'
  const sid = randomUUID()
  const session = { id: sid, title: 'Parar em dois chats E2E', workspace: 'Chat', workspacePath: null, contexto: { tipo: 'chat' }, section: 'today', status: 'completed', updated: 'agora', diffAdded: 0, diffRemoved: 0, branch: null, mainChatId: a,
    chats: [{ id: a, title: 'ALFA', status: 'completed', messages: [] }, { id: b, title: 'BETA', status: 'completed', messages: [] }] }
  const criado = await fetch(`${BASE}/api/sessions`, { method: 'POST', headers, body: JSON.stringify({ session, contexto: { tipo: 'chat' }, creationId: randomUUID() }) })
  expect(criado.status, await criado.text()).toBe(201)
}

async function abrirSessao(page: Page): Promise<void> {
  await page.goto(BASE)
  await page.waitForSelector('.agent-sessions-workbench', { state: 'visible' })
  const row = rowSessao(page)
  await expect(row).toBeVisible({ timeout: 10_000 })
  const expandir = row.getByRole('button', { name: 'Expandir chats' })
  if (await expandir.count()) await expandir.click()
  await expect(linha(page, 'ALFA')).toBeVisible({ timeout: 5_000 })
}

test('produção: Alfa responde, Beta pode enviar; Parar em Alfa não interrompe Beta; Beta sobrevive ao F5', async ({ page }) => {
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
