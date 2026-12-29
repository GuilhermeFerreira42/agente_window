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

  // Marcador que aparece SÓ na saída, nunca na linha digitada: o comando
  // expande `${ZZZ_UNSET_VAR}` (variável inexistente) que o shell resolve para
  // vazio, então a saída é `MARCADOR_<sufixo>` enquanto a linha digitada
  // contém `MARCA${ZZZ_UNSET_VAR}DOR_<sufixo>` — nunca o marcador contíguo.
  // Funciona em bash/sh e em PowerShell (string expansível com variável
  // inexistente → vazia nas duas). Assim, `.xterm-rows` só contém o marcador
  // contíguo por causa da SAÍDA do comando, não do eco do comando digitado.
  const sufixo = String(Date.now())
  const marcador = `MARCADOR_${sufixo}`
  const comando = `echo "MARCA${'${ZZZ_UNSET_VAR}'}DOR_${sufixo}"`
  // Linha COMPLETA do marcador: exige uma linha cujo conteúdo recortado seja
  // exatamente o marcador — toContainText capturaria linha parcial (wrap) ou
  // fragmento do eco digitado.
  const waitForLinhaCompleta = async (timeout: number) => {
    let linha: string | undefined
    await expect.poll(async () => {
      const linhas = (await painel.locator('.xterm-rows').innerText()).split('\n').map(l => l.trim())
      linha = linhas.find(l => l === marcador)
      return linha ?? null
    }, { timeout }).toBe(marcador)
    return linha as string
  }
  const textarea = painel.locator('textarea.xterm-helper-textarea').first()
  await textarea.focus()
  await page.keyboard.type(comando)
  await page.keyboard.press('Enter')
  const saidaAntes = await waitForLinhaCompleta(15_000)
  await test.info().attach('evidencia-terminal-antes', {
    body: Buffer.from(JSON.stringify({ pidAntes, comando, marcador, saidaAntes }, null, 2)),
    contentType: 'application/json',
  })
  expect(saidaAntes, 'a linha distinta da saída deve estar visível antes de ocultar').toBeTruthy()
  await shot(page, 'terminal_historico_antes_ocultar')

  // Oculta
  await alternar.click()
  await expect(painel).not.toBeVisible({ timeout: 5_000 })

  // Reabre — nenhum comando novo é digitado
  await alternar.click()
  await expect(painel).toBeVisible({ timeout: 10_000 })
  const pidDepois = Number(await painel.getAttribute('data-pty-pid'))
  expect(pidDepois, 'o PID deve sobreviver a ocultar/reabrir').toBe(pidAntes)
  const saidaDepois = await waitForLinhaCompleta(10_000)
  await test.info().attach('evidencia-terminal-depois', {
    body: Buffer.from(JSON.stringify({ pidAntes, pidDepois, marcador, saidaDepois }, null, 2)),
    contentType: 'application/json',
  })
  expect(saidaDepois, 'a linha distinta da saída deve sobreviver a ocultar/reabrir').toBe(saidaAntes)
  await shot(page, 'terminal_historico_apos_reabrir')
})
