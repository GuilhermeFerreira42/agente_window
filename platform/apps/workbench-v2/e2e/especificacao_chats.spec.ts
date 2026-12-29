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

test('Cria chat, troca a apresentação e reabre a última guia com histórico e rascunho', async ({ page }) => {
  await atestarPerfil(page)
  const sid = randomUUID()
  const session = {
    id: sid,
    title: 'Sessão Especificação',
    workspace: 'Chat',
    workspacePath: null,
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
    ],
  }

  const criado = await fetch(`${BASE}/api/sessions`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ session, contexto: { tipo: 'chat' }, creationId: randomUUID() }),
  })
  expect(criado.status, await criado.text()).toBe(201)
  await page.goto(BASE)

  const row = page.locator('.session-row').filter({ hasText: 'Sessão Especificação' })
  const lateralAlfa = page.locator('.nested-chat-row').filter({ hasText: 'Alfa' })
  const guiaAlfa = page.getByRole('tab', { name: 'Alfa', exact: true })
  const guiaDois = page.getByRole('tab', { name: 'Chat 2', exact: true })
  const historico = page.getByText('Mensagem Alfa inicial', { exact: true })
  const compositor = page.getByRole('textbox', { name: 'Mensagem para o agente' })
  const maisAcoes = page.getByRole('button', { name: 'Mais ações do chat' })

  await row.click()
  await expect(historico).toBeVisible()
  await page.getByRole('button', { name: 'Novo chat', exact: true }).click()
  await expect(guiaDois).toHaveAttribute('aria-selected', 'true')
  await expect(historico).toBeHidden()
  await guiaAlfa.click()
  await expect(historico).toBeVisible()
  await compositor.fill('Rascunho Alfa')

  await maisAcoes.click()
  await page.getByRole('menuitem', { name: 'Único', exact: true }).click()
  await expect(page.getByRole('tablist', { name: 'Chats desta sessão' })).toBeHidden()
  await expect(historico).toBeVisible()
  await maisAcoes.click()
  await page.getByRole('menuitem', { name: 'Múltiplos', exact: true }).click()
  await expect(guiaAlfa).toHaveAttribute('aria-selected', 'true')

  await page.getByRole('button', { name: 'Fechar chat Chat 2', exact: true }).click()
  await page.getByRole('button', { name: 'Fechar chat Alfa', exact: true }).click()
  await expect(page.getByText('Todos os chats desta sessão estão fechados')).toBeVisible()

  const expandir = row.getByRole('button', { name: 'Expandir chats' })
  if (await expandir.isVisible()) await expandir.click()
  await lateralAlfa.click()
  await expect(guiaAlfa).toHaveAttribute('aria-selected', 'true')
  await expect(historico).toBeVisible()
  await expect(compositor).toHaveValue('Rascunho Alfa')

  await expect.poll(async () => {
    const resposta = await page.request.get(`${BASE}/api/sessions/${sid}`, { headers })
    if (!resposta.ok()) return false
    const { session: salva } = await resposta.json() as {
      session?: { chats?: { id: string; title: string }[]; closedChatIds?: string[] }
    }
    const segundoChat = salva?.chats?.find((chat) => chat.title === 'Chat 2')
    return Boolean(segundoChat && salva?.closedChatIds?.includes(segundoChat.id)
      && !salva.closedChatIds.includes('chat-alfa'))
  }).toBe(true)
  await page.reload()
  await row.click()
  await expect(guiaAlfa).toHaveAttribute('aria-selected', 'true')
  await expect(historico).toBeVisible()
  await expect(compositor).toHaveValue('Rascunho Alfa')
  await expect(page.getByText('Conversa não salva: Sessão Especificação')).toBeHidden()
  await shot(page, 'especificacao_apos_f5')
})

test('Especificação: modos de atividade Compacto/Detalhado/Conversa', async ({ page }) => {
  await atestarPerfil(page)

  const sid = randomUUID()
  const session = {
    id: sid,
    title: 'Sessão Atividade',
    workspace: 'Chat',
    workspacePath: null,
    contexto: { tipo: 'chat' },
    section: 'today',
    status: 'completed',
    updated: 'agora',
    diffAdded: 0,
    diffRemoved: 0,
    branch: null,
    mainChatId: 'chat-atividade',
    chats: [{
      id: 'chat-atividade', title: 'Atividade', status: 'completed', messages: [
        { id: 'm1', role: 'user', content: 'Mensagem de teste atividade', time: '10:00' },
        {
          id: 'm2', role: 'assistant', content: 'Comandos concluídos.', time: '10:01',
          ferramentas: [
            { id: 'f1', ferramenta: 'executar', alvo: 'echo ALFA', status: 'ok', ordem: 1 },
            { id: 'f2', ferramenta: 'executar', alvo: 'echo BETA', status: 'ok', ordem: 2 },
            { id: 'f3', ferramenta: 'executar', alvo: 'echo GAMMA', status: 'aguardando', ordem: 3 },
          ],
        },
      ],
    }],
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
  await expect(page.getByText('Mensagem de teste atividade', { exact: true })).toBeVisible()
  const resumo = page.getByText('Executou 2 comandos', { exact: true })
  const comandos = page.getByRole('group', { name: 'Ferramenta: Executar comando', exact: true })
    .filter({ hasText: 'Feito' })
  const aprovacaoExpirada = page.getByText('Aprovação expirada ou não confirmada; confira a execução')

  // Abrir menu Mais Ações e selecionar modos
  const maisAcoes = page.locator('.toolbar-button[title="Mais ações do chat"]')
  await expect(maisAcoes).toBeVisible()
  await maisAcoes.click()

  const menu = page.locator('.chat-mais-acoes-menu')
  await expect(menu).toBeVisible()

  // Testar Modo Compacto
  await page.locator('.chat-mais-acoes-item', { hasText: 'Compacto' }).click()
  await expect(page.locator('[data-modo-atividade="compacto"]')).toBeVisible()
  await expect(resumo).toBeVisible()
  await expect(comandos).toHaveCount(0)
  await expect(aprovacaoExpirada).toBeVisible()
  await resumo.click()
  await expect(comandos).toHaveCount(2)
  await expect(comandos.first()).toBeVisible()
  await expect(comandos.last()).toBeVisible()
  await shot(page, 'especificacao_comandos_expandidos')

  // Testar Modo Detalhado
  await maisAcoes.click()
  await expect(page.locator('.chat-mais-acoes-menu')).toBeVisible()
  await page.locator('.chat-mais-acoes-item', { hasText: 'Detalhado' }).click()
  await expect(page.locator('[data-modo-atividade="detalhado"]')).toBeVisible()
  await expect(resumo).toHaveCount(0)
  await expect(comandos).toHaveCount(2)
  await expect(comandos.first()).toBeVisible()
  await expect(comandos.last()).toBeVisible()

  // Testar Modo Conversa
  await maisAcoes.click()
  await expect(page.locator('.chat-mais-acoes-menu')).toBeVisible()
  await page.locator('.chat-mais-acoes-item', { hasText: 'Conversa' }).click()
  await expect(page.locator('[data-modo-atividade="conversa"]')).toBeVisible()
  await expect(resumo).toBeVisible()
  await expect(comandos).toHaveCount(0)
  await expect(aprovacaoExpirada).toBeVisible()

  await shot(page, 'especificacao_modos_atividade')
})
