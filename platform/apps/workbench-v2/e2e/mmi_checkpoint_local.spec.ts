// Checkpoint PARCIAL: exercita o fallback sem visão existente, NÃO a entrega
// MMI-01/02. O simulador escuta somente loopback e não acessa provedor real.
import { spawn, type ChildProcess } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { expect, test } from '@playwright/test'
import { PNG } from 'pngjs'
import { criarProvedorVisaoLocal } from './fixtures/provedorVisaoLocal'

const porta = 5222
const base = `http://127.0.0.1:${porta}`
const texto = 'Pergunta para o simulador local.'
const modelo = 'modelo-local-fixo'
let processo: ChildProcess
let raiz: string
let provedor: Awaited<ReturnType<typeof criarProvedorVisaoLocal>>

test.setTimeout(120_000)
test.beforeAll(async () => {
  raiz = mkdtempSync(join(tmpdir(), 'mmi-local-e2e-'))
  provedor = await criarProvedorVisaoLocal({ texto, modelo, imagens: [] })
  const args = process.env.MMI_TEST_PRODUCTION === '1' ? [resolve('server.mjs')] : [resolve('../../node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', String(porta), '--strictPort']
  processo = spawn(process.execPath, args, {
    cwd: process.cwd(), stdio: 'ignore', env: { ...process.env, HOST: '127.0.0.1', PORT: String(porta), AGENTE_WINDOW_TEST_HOME: raiz, AGENTE_WINDOW_DATA_DIR: join(raiz, 'data'), AGENTE_WINDOW_PROVIDERS_PATH: join(raiz, 'providers.json'), AGENTE_WINDOW_PERSONALIZACOES_PATH: join(raiz, 'personalizacoes.json'), AGENTE_WINDOW_SETTINGS_PATH: join(raiz, 'settings.json'), FS_TEST_ROOT: raiz },
  })
  await expect.poll(async () => { try { return (await fetch(base)).status } catch { return 0 } }, { timeout: 60_000 }).toBe(200)
  const resposta = await fetch(`${base}/api/providers`, {
    method: 'PUT', headers: { Origin: base, 'Sec-Fetch-Site': 'same-origin', 'Content-Type': 'application/json' },
    body: JSON.stringify({ ativo: 'openai-compat', provedores: { 'openai-compat': { nome: 'Simulador local', baseUrl: provedor.baseUrl, modelo, modelosHabilitados: [modelo], apiKey: 'fixture-local' } } }),
  })
  expect(resposta.ok).toBe(true)
})
test.afterAll(async () => {
  if (processo && processo.exitCode === null) {
    const terminou = new Promise<void>(ok => processo.once('exit', () => ok()))
    processo.kill('SIGKILL'); await terminou
  }
  if (provedor) await provedor.fechar()
  if (raiz) rmSync(raiz, { recursive: true, force: true })
})

test('rota sem prova guarda anexos na landing e no chat, sem confirmação adicional', async ({ page }) => {
  const png = new PNG({ width: 1, height: 1 }); png.data = Buffer.from([30, 180, 90, 255])
  const binario = PNG.sync.write(png), pedidos: Array<{ url: string; corpo: string }> = []
  page.on('request', req => { if (req.method() === 'POST' && /\/api\/agir(?:\/vision|\/plano-anexos)?$/.test(req.url())) pedidos.push({ url: req.url(), corpo: req.postData() ?? '' }) })
  await page.goto(base)
  await page.locator('.agent-sessions-workbench').waitFor()
  await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
  await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill(texto)
  await page.getByLabel('Selecionar arquivos para anexar').setInputFiles({ name: 'guardado.png', mimeType: 'image/png', buffer: binario })
  const respostaSalva = page.waitForResponse(res => res.url().endsWith('/api/sessions') && res.request().method() === 'PUT' && res.ok() && (res.request().postData() ?? '').includes('guardado.png') && (res.request().postData() ?? '').includes('Resposta simulada.'), { timeout: 30_000 })
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await expect(page.getByText('Resposta simulada.', { exact: false }).first()).toBeVisible({ timeout: 30_000 })
  await respostaSalva
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(provedor.registros.at(-1)).toMatchObject({ texto, imagens: [], valido: true })
  expect(pedidos.filter(p => p.url.endsWith('/api/agir'))).toHaveLength(1)
  expect(JSON.parse(pedidos.find(p => p.url.endsWith('/api/agir'))!.corpo)).not.toHaveProperty('vision')
  expect(pedidos.filter(p => p.url.endsWith('/vision')).every(p => !JSON.parse(p.corpo).verificar)).toBe(true)
  await page.reload()
  await expect(page.getByRole('list', { name: 'Anexos enviados' }).getByText('guardado.png')).toBeVisible({ timeout: 30_000 })
  await page.getByRole('textbox', { name: 'Mensagem para o agente' }).fill(texto)
  await page.locator('.chat-input-container input[type="file"]').first().setInputFiles({ name: 'guardado-chat.png', mimeType: 'image/png', buffer: binario })
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await expect(page.getByText('Resposta simulada.', { exact: false })).toHaveCount(2, { timeout: 30_000 })
  expect(provedor.registros.at(-1)).toMatchObject({ texto, imagens: [], valido: true })
  const runs = pedidos.filter(p => p.url.endsWith('/api/agir'))
  expect(runs).toHaveLength(2)
  expect(JSON.parse(runs[1].corpo)).not.toHaveProperty('vision')
  expect(pedidos.filter(p => p.url.endsWith('/vision')).every(p => !JSON.parse(p.corpo).verificar)).toBe(true)
  expect(JSON.stringify(pedidos)).not.toContain(binario.toString('base64'))

  // Regenerar não deve interpretar os anexos apenas guardados como nova intenção.
  const respostaChat = page.getByText('Resposta simulada.', { exact: false }).last().locator('xpath=ancestor::*[contains(concat(" ", normalize-space(@class), " "), " chat-message ")][1]')
  await respostaChat.getByRole('button', { name: 'Regenerar' }).click()
  await expect.poll(() => pedidos.filter(p => p.url.endsWith('/api/agir')).length, { timeout: 30_000 }).toBe(3)
  expect(JSON.parse(pedidos.filter(p => p.url.endsWith('/api/agir'))[2].corpo)).toMatchObject({ somenteGuardarAnexos: true, somenteTexto: true })
  expect(pedidos.filter(p => p.url.endsWith('/vision')).every(p => !JSON.parse(p.corpo).verificar)).toBe(true)
  await expect(page.getByRole('dialog')).toHaveCount(0)
})
