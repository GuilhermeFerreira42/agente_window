// =============================================================================
// Bloqueio de homologação — "Histórico do terminal ao ocultar e reabrir"
// Build de PRODUÇÃO (server.mjs) + PTY real (pty-server). Cenário do dono:
//   (1) `echo <marcador>`; registrar saída e PID;
//   (2) ocultar o painel;
//   (3) reabrir; o MESMO PID continua ativo e a saída anterior segue visível,
//       sem reexecutar o comando.
// Tudo descartável (perfil tmp, porta 5233). REGRA DA CASA: `expect` obrigatório.
// Área protegida: spec fora de sessao_11*; nenhuma linha de produto alterada.
// =============================================================================
import { spawn, type ChildProcess } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { expect, test } from '@playwright/test'
import { shot } from './helpers'

const PORTA = 5233
const BASE = `http://127.0.0.1:${PORTA}`

let app: ChildProcess | undefined
let data: string

test.setTimeout(120_000)

test.beforeAll(async () => {
  data = mkdtempSync(join(tmpdir(), 'terminal-historico-'))
  app = spawn(process.execPath, [resolve('server.mjs')], {
    cwd: process.cwd(), stdio: 'ignore', env: {
      ...process.env, PORT: String(PORTA), HOST: '127.0.0.1', AGENTE_WINDOW_DATA_DIR: data, AGENTE_WINDOW_TEST_HOME: data,
      AGENTE_WINDOW_PROVIDERS_PATH: join(data, 'providers.json'), AGENTE_WINDOW_SETTINGS_PATH: join(data, 'settings.json'),
      AGENTE_WINDOW_PERSONALIZACOES_PATH: join(data, 'personalizacoes.json'), FS_TEST_ROOT: data,
    },
  })
  await expect.poll(async () => { try { return (await fetch(`${BASE}/health`)).status } catch { return 0 } }, { timeout: 60_000 }).toBe(200)
})

test.afterAll(async () => {
  if (app && app.exitCode === null) { const terminou = once(app, 'exit'); app.kill('SIGKILL'); await terminou }
  rmSync(data, { recursive: true, force: true })
})

test('produção: echo com marcador sobrevive a ocultar/reabrir o painel (PID e scrollback)', async ({ page }) => {
  await page.goto(BASE)
  await page.waitForSelector('.agent-sessions-workbench', { state: 'visible' })

  const alternar = page.getByRole('button', { name: 'Alternar terminal' })
  await alternar.click()
  const painel = page.locator('.terminal-panel')
  await expect(painel).toBeVisible({ timeout: 10_000 })
  await expect(painel).toHaveAttribute('data-pty-status', 'open', { timeout: 15_000 })
  const pidAntes = Number(await painel.getAttribute('data-pty-pid'))
  expect(Number.isInteger(pidAntes) && pidAntes > 0, `PID deve ser positivo: ${pidAntes}`).toBe(true)

  const marcador = `MARCADOR_${Date.now()}`
  const textarea = painel.locator('textarea.xterm-helper-textarea').first()
  await textarea.focus()
  await page.keyboard.type(`echo ${marcador}`)
  await page.keyboard.press('Enter')
  await expect(painel.locator('.xterm-rows')).toContainText(marcador, { timeout: 15_000 })
  await shot(page, 'terminal_historico_antes_ocultar')

  // Oculta
  await alternar.click()
  await expect(painel).not.toBeVisible({ timeout: 5_000 })

  // Reabre — nenhum comando novo é digitado
  await alternar.click()
  await expect(painel).toBeVisible({ timeout: 10_000 })
  const pidDepois = Number(await painel.getAttribute('data-pty-pid'))
  expect(pidDepois, 'o PID deve sobreviver a ocultar/reabrir').toBe(pidAntes)
  await expect(painel.locator('.xterm-rows')).toContainText(marcador, { timeout: 10_000 })
  await shot(page, 'terminal_historico_apos_reabrir')
})
