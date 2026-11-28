// Checkpoint PARCIAL: exercita o fallback sem visão existente, NÃO a entrega
// MMI-01/02. O simulador escuta somente loopback e não acessa provedor real.
import { spawn, type ChildProcess } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { expect, test } from '@playwright/test'
import { PNG } from 'pngjs'
import jpeg from 'jpeg-js'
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

test('fallback desconhecido: cancelar preserva os dois rascunhos; aceitar envia só texto e arquivo sobrevive a F5', async ({ page }) => {
  const runs: string[] = []
  page.on('request', req => { if (req.method() === 'POST' && req.url().endsWith('/api/agir')) runs.push(req.postData() ?? '') })
  const png = new PNG({ width: 1, height: 1 }); png.data = Buffer.from([255, 0, 0, 255])
  await page.goto(base)
  await page.locator('.agent-sessions-workbench').waitFor()
  const landing = page.getByRole('textbox', { name: 'Mensagem para a nova sessão' })
  await landing.fill(texto)
  await page.getByLabel('Selecionar arquivos para anexar').setInputFiles({ name: 'sintetica.png', mimeType: 'image/png', buffer: PNG.sync.write(png) })
  await page.getByRole('checkbox', { name: 'Usar anexos nesta mensagem' }).check()
  const chamadasAntesLanding = provedor.requisicoes.length
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  const dialogo = page.getByRole('dialog', { name: 'Verificar se o modelo aceita imagens?' })
  await expect(dialogo).toContainText(modelo)
  await dialogo.getByRole('button', { name: 'Cancelar', exact: true }).click()
  await expect(landing).toHaveValue(texto)
  await expect(page.getByRole('group', { name: /sintetica\.png/ })).toBeVisible()
  expect(provedor.registros).toHaveLength(0)
  expect(provedor.requisicoes).toHaveLength(chamadasAntesLanding)

  const respostaSalva = page.waitForResponse(res => res.url().endsWith('/api/sessions') && res.request().method() === 'PUT' && res.ok() && (res.request().postData() ?? '').includes('sintetica.png') && (res.request().postData() ?? '').includes('Resposta simulada.'), { timeout: 30_000 })
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await dialogo.getByRole('button', { name: 'Continuar com o texto' }).click()
  await expect(page.getByText('Resposta simulada.', { exact: false }).first()).toBeVisible({ timeout: 30_000 })
  await respostaSalva
  expect(runs).toHaveLength(1)
  expect(JSON.parse(runs[0])).toMatchObject({ somenteGuardarAnexos: true, somenteTexto: true })
  expect(provedor.registros).toEqual([{ caminho: '/v1/chat/completions', modelo, texto, imagens: [], valido: true }])
  await expect(page.getByRole('list', { name: 'Anexos enviados' }).getByText('sintetica.png')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('list', { name: 'Anexos enviados' }).getByText('sintetica.png')).toBeVisible({ timeout: 30_000 })
  expect(provedor.registros).toHaveLength(1)

  const jpg = jpeg.encode({ width: 1, height: 1, data: Buffer.from([0, 0, 255, 255]) }, 80).data
  const chat = page.getByRole('textbox', { name: 'Mensagem para o agente' })
  await chat.fill('Outra pergunta preservada.')
  await page.locator('.chat-input-container input[type="file"]').first().setInputFiles({ name: 'azul.jpg', mimeType: 'image/jpeg', buffer: jpg })
  await page.getByRole('checkbox', { name: 'Usar anexos nesta mensagem' }).check()
  const chamadasAntesChat = provedor.requisicoes.length
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await expect(dialogo).toContainText(modelo)
  await dialogo.getByRole('button', { name: 'Cancelar', exact: true }).click()
  await expect(chat).toHaveValue('Outra pergunta preservada.')
  await expect(page.getByRole('group', { name: /azul\.jpg/ })).toBeVisible()
  expect(provedor.registros).toHaveLength(1)
  expect(provedor.requisicoes).toHaveLength(chamadasAntesChat)
  await chat.fill(texto)
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await dialogo.getByRole('button', { name: 'Continuar com o texto' }).click()
  await expect(page.getByText('Resposta simulada.', { exact: false })).toHaveCount(2, { timeout: 30_000 })
  expect(runs).toHaveLength(2)
  expect(JSON.parse(runs[1])).toMatchObject({ somenteGuardarAnexos: true, somenteTexto: true })
  expect(provedor.registros.at(-1)).toMatchObject({ texto, imagens: [], valido: true })
})

test('sem escolha de uso, landing e chat guardam anexos e enviam só texto sem diálogo', async ({ page }) => {
  const png = new PNG({ width: 1, height: 1 }); png.data = Buffer.from([30, 180, 90, 255])
  const binario = PNG.sync.write(png), pedidos: Array<{ url: string; corpo: string }> = []
  page.on('request', req => { if (req.method() === 'POST' && /\/api\/agir(?:\/vision|\/plano-anexos)?$/.test(req.url())) pedidos.push({ url: req.url(), corpo: req.postData() ?? '' }) })
  await page.goto(base)
  await page.locator('.agent-sessions-workbench').waitFor()
  await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
  await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill(texto)
  await page.getByLabel('Selecionar arquivos para anexar').setInputFiles({ name: 'guardado.png', mimeType: 'image/png', buffer: binario })
  await expect(page.getByRole('checkbox', { name: 'Usar anexos nesta mensagem' })).not.toBeChecked()
  const respostaSalva = page.waitForResponse(res => res.url().endsWith('/api/sessions') && res.request().method() === 'PUT' && res.ok() && (res.request().postData() ?? '').includes('guardado.png') && (res.request().postData() ?? '').includes('Resposta simulada.'), { timeout: 30_000 })
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await expect(page.getByText('Resposta simulada.', { exact: false }).first()).toBeVisible({ timeout: 30_000 })
  await respostaSalva
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(provedor.registros.at(-1)).toMatchObject({ texto, imagens: [], valido: true })
  expect(pedidos.filter(p => p.url.endsWith('/api/agir'))).toHaveLength(1)
  expect(JSON.parse(pedidos.find(p => p.url.endsWith('/api/agir'))!.corpo)).toMatchObject({ somenteGuardarAnexos: true, somenteTexto: true })
  expect(pedidos.every(p => !p.url.endsWith('/vision') && !p.url.endsWith('/plano-anexos'))).toBe(true)
  await page.reload()
  await expect(page.getByRole('list', { name: 'Anexos enviados' }).getByText('guardado.png')).toBeVisible({ timeout: 30_000 })
  await page.getByRole('textbox', { name: 'Mensagem para o agente' }).fill(texto)
  await page.locator('.chat-input-container input[type="file"]').first().setInputFiles({ name: 'guardado-chat.png', mimeType: 'image/png', buffer: binario })
  await expect(page.getByRole('checkbox', { name: 'Usar anexos nesta mensagem' })).not.toBeChecked()
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await expect(page.getByText('Resposta simulada.', { exact: false })).toHaveCount(2, { timeout: 30_000 })
  expect(provedor.registros.at(-1)).toMatchObject({ texto, imagens: [], valido: true })
  const runs = pedidos.filter(p => p.url.endsWith('/api/agir'))
  expect(runs).toHaveLength(2)
  expect(JSON.parse(runs[1].corpo)).toMatchObject({ somenteGuardarAnexos: true, somenteTexto: true })
  expect(pedidos.every(p => !p.url.endsWith('/vision') && !p.url.endsWith('/plano-anexos'))).toBe(true)
  expect(JSON.stringify(pedidos)).not.toContain(binario.toString('base64'))

  // Regenerar não deve interpretar os anexos apenas guardados como nova intenção.
  const respostaChat = page.getByText('Resposta simulada.', { exact: false }).last().locator('xpath=ancestor::*[contains(concat(" ", normalize-space(@class), " "), " chat-message ")][1]')
  await respostaChat.getByRole('button', { name: 'Regenerar' }).click()
  await expect.poll(() => pedidos.filter(p => p.url.endsWith('/api/agir')).length, { timeout: 30_000 }).toBe(3)
  expect(JSON.parse(pedidos.filter(p => p.url.endsWith('/api/agir'))[2].corpo)).toMatchObject({ somenteGuardarAnexos: true, somenteTexto: true })
  expect(pedidos.every(p => !p.url.endsWith('/vision') && !p.url.endsWith('/plano-anexos'))).toBe(true)
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('alternativa indisponível: continuar só com texto restringe ferramenta na landing e no chat', async ({ page }) => {
  const runs: string[] = []
  page.on('request', req => { if (req.method() === 'POST' && req.url().endsWith('/api/agir')) runs.push(req.postData() ?? '') })
  await page.goto(base)
  await page.locator('.agent-sessions-workbench').waitFor()
  await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
  await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill(texto)
  await page.getByLabel('Selecionar arquivos para anexar').setInputFiles({ name: 'apenas-guardar.txt', mimeType: 'text/plain', buffer: Buffer.from('conteúdo privado sintético') })
  await page.getByRole('checkbox', { name: 'Usar anexos nesta mensagem' }).check()
  const salva = page.waitForResponse(res => res.url().endsWith('/api/sessions') && res.request().method() === 'PUT' && res.ok() && (res.request().postData() ?? '').includes('apenas-guardar.txt') && (res.request().postData() ?? '').includes('Resposta simulada.'), { timeout: 30_000 })
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  let escolha = page.getByRole('dialog', { name: 'Como continuar com os anexos?' })
  await expect(escolha).toContainText('cada leitura ou envio de conteúdo exige confirmação separada')
  await escolha.getByRole('button', { name: 'Continuar com o texto' }).click()
  await expect(page.getByText('Resposta simulada.', { exact: false }).first()).toBeVisible({ timeout: 30_000 })
  await salva
  expect(runs).toHaveLength(1)
  expect(JSON.parse(runs[0])).toMatchObject({ somenteGuardarAnexos: true, somenteTexto: true })
  await page.reload()
  await expect(page.getByRole('list', { name: 'Anexos enviados' }).getByText('apenas-guardar.txt')).toBeVisible({ timeout: 30_000 })
  await page.getByRole('textbox', { name: 'Mensagem para o agente' }).fill(texto)
  await page.locator('.chat-input-container input[type="file"]').first().setInputFiles({ name: 'somente-chat.txt', mimeType: 'text/plain', buffer: Buffer.from('outro conteúdo privado sintético') })
  await page.getByRole('checkbox', { name: 'Usar anexos nesta mensagem' }).check()
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  escolha = page.getByRole('dialog', { name: 'Como continuar com os anexos?' })
  await escolha.getByRole('button', { name: 'Continuar com o texto' }).click()
  await expect(page.getByText('Resposta simulada.', { exact: false })).toHaveCount(2, { timeout: 30_000 })
  expect(runs).toHaveLength(2)
  expect(JSON.parse(runs[1])).toMatchObject({ somenteGuardarAnexos: true, somenteTexto: true })
  expect(runs.join('')).not.toContain('conteúdo privado sintético')
  expect(provedor.registros.at(-1)).toMatchObject({ texto, imagens: [], valido: true })
})
