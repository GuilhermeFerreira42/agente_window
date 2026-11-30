import { spawn, type ChildProcess } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { appendFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { expect, test } from '@playwright/test'

// Só testa UI/protocolo: recibo, proposta e resposta de Agir são sintéticos;
// nenhuma prova de limites ou transmissão real é produzida aqui.
const port = 5238, base = `http://127.0.0.1:${port}`
const headers = { Origin: base, 'Sec-Fetch-Site': 'same-origin' }
let app: ChildProcess, data: string

test.setTimeout(120_000)
test.beforeAll(async () => {
  data = mkdtempSync(join(tmpdir(), 'mmi-reenvio-prod-'))
  app = spawn(process.execPath, [resolve('server.mjs')], { cwd: process.cwd(), stdio: 'ignore', env: {
    ...process.env, PORT: String(port), HOST: '127.0.0.1', AGENTE_WINDOW_DATA_DIR: data, AGENTE_WINDOW_TEST_HOME: data,
    AGENTE_WINDOW_PROVIDERS_PATH: join(data, 'providers.json'), AGENTE_WINDOW_SETTINGS_PATH: join(data, 'settings.json'),
    AGENTE_WINDOW_PERSONALIZACOES_PATH: join(data, 'personalizacoes.json'), FS_TEST_ROOT: data,
  } })
  await expect.poll(async () => { try { return (await fetch(`${base}/health`)).status } catch { return 0 } }, { timeout: 60_000 }).toBe(200)
})
test.afterAll(async () => {
  if (app && app.exitCode === null) { const terminou = once(app, 'exit'); app.kill('SIGTERM'); await terminou }
  if (data) rmSync(data, { recursive: true, force: true })
})

test('regenerar exige confirmação nova para recibo incerto e preserva a resposta ao cancelar', async ({ page, request }) => {
  const sid = randomUUID(), chat = randomUUID(), tarefa = randomUUID(), origem = randomUUID(), arquivo = randomUUID(), slug = `reenvio-${sid}`
  const texto = 'Analise o arquivo anterior.'
  const session = { id: sid, slug, title: `Reenvio ${sid}`, workspace: 'Chat', workspacePath: null, contexto: { tipo: 'chat' }, section: 'today', status: 'completed', updated: 'agora', diffAdded: 0, diffRemoved: 0, branch: null, mainChatId: chat,
    chats: [{ id: chat, title: 'Principal', status: 'completed', messages: [
      { id: origem, role: 'user', content: 'Arquivo guardado.', time: '09:00' },
      { id: tarefa, role: 'user', content: texto, time: '10:00' },
      { id: 'resposta', role: 'assistant', content: 'Resposta anterior preservada.', time: '10:01' },
    ] }] }
  const criado = await request.post(`${base}/api/sessions`, { headers, data: { session, contexto: { tipo: 'chat' }, creationId: randomUUID() } })
  expect(criado.status(), await criado.text()).toBe(201)
  const detalhes = { tarefaMessageId: tarefa, textoHash: createHash('sha256').update(texto).digest('hex'), destinoHash: 'a'.repeat(64), fontes: [{ messageId: origem, artifactId: arquivo, sha256: 'b'.repeat(64), formato: 'mp4', audioVideo: 'nao-comprovado' }] }
  appendFileSync(join(data, 'projects', slug, `${sid}.jsonl`), `${JSON.stringify({ type: 'agir_event', chatId: chat, uuid: 'run-incerto:1', timestamp: Date.now(), sequence: 1,
    message: { version: 1, runId: 'run-incerto', escopo: 'fixture', alvo: { providerId: 'p', modelId: 'm' }, evento: { tipo: 'originais', estado: 'envio-possivel', detalhes } } })}\n`)
  const propostas: unknown[] = [], runs: Record<string, unknown>[] = []
  let disponivel = true
  await page.route('**/api/agir/proposta-originais', async route => {
    propostas.push(route.request().postDataJSON())
    if (!disponivel) { await route.fulfill({ status: 409, json: { message: 'Plano indisponível' } }); return }
    await route.fulfill({ status: 200, json: { proposta: 'proposta-sintetica', texto, providerId: 'p', modelId: 'm', destino: 'deployment-sintetico', itens: [
      { nome: 'filme.mp4', bytes: 1200, formato: 'mp4', representacao: 'original', perdas: [], observacoes: ['A compreensão da faixa de áudio não foi comprovada.'] },
    ] } })
  })
  await page.route('**/api/agir', async route => {
    runs.push(route.request().postDataJSON() as Record<string, unknown>)
    const sse = `data: ${JSON.stringify({ type: 'chunk', text: 'Nova resposta sintética.' })}\n\ndata: ${JSON.stringify({ type: 'done', model: 'm' })}\n\n`
    await route.fulfill({ status: 200, headers: { 'content-type': 'text/event-stream', 'x-agir-run-id': 'run-novo', 'x-agir-generation': '1' }, body: sse })
  })
  await page.goto(base)
  await page.locator('.session-row').filter({ hasText: `Reenvio ${sid}` }).first().click()
  const resposta = page.locator('article').filter({ hasText: 'Resposta anterior preservada.' })
  await expect(resposta).toBeVisible()
  await resposta.getByRole('button', { name: 'Regenerar' }).click()
  const dialogo = page.getByRole('dialog', { name: 'Reenviar os arquivos originais ao modelo?' })
  await expect(dialogo).toContainText('o conteúdo pode ter sido transmitido')
  await expect(dialogo).toContainText('deployment-sintetico')
  await expect(dialogo).toContainText('representação: original')
  await expect(dialogo).toContainText('compreensão da faixa de áudio não foi comprovada')
  await dialogo.getByRole('button', { name: 'Cancelar' }).click()
  await expect(resposta).toBeVisible()
  expect(runs).toHaveLength(0)
  disponivel = false
  await resposta.getByRole('button', { name: 'Regenerar' }).click()
  const indisponivel = page.getByRole('dialog', { name: 'Não foi possível preparar o reenvio dos originais' })
  await expect(indisponivel).toContainText('Nenhum arquivo será enviado')
  await indisponivel.getByRole('button', { name: 'Cancelar' }).click()
  await expect(resposta).toBeVisible()
  expect(runs).toHaveLength(0)
  await resposta.getByRole('button', { name: 'Regenerar' }).click()
  await indisponivel.getByRole('button', { name: 'Continuar com o texto' }).click()
  await expect(page.getByText('Nova resposta sintética.')).toBeVisible()
  expect(runs).toHaveLength(1)
  expect(runs[0].originais).toBeUndefined()
  expect(runs[0].somenteTexto).toBe(true)
  expect(runs[0].somenteGuardarAnexos).toBe(true)
  disponivel = true
  const respostaNova = page.locator('article').filter({ hasText: 'Nova resposta sintética.' })
  await respostaNova.getByRole('button', { name: 'Regenerar' }).click()
  await dialogo.getByRole('button', { name: 'Reenviar originais' }).click()
  await expect.poll(() => runs.length).toBe(2)
  await expect(page.getByText('Nova resposta sintética.')).toBeVisible()
  expect(propostas).toHaveLength(4)
  expect(propostas[3]).toMatchObject({ sessionId: sid, chatId: chat, tarefaMessageId: tarefa, texto, itens: [{ messageId: origem, artifactId: arquivo }] })
  expect(runs[1].originais).toEqual({ proposta: 'proposta-sintetica' })
  expect(runs[1].vision).toBeUndefined()
  expect(runs[1].somenteTexto).toBeUndefined()
})

test('recibo de fonte anterior retoma tarefa sem anexo próprio após F5 com nova confirmação', async ({ page, request }) => {
  const sid = randomUUID(), chat = randomUUID(), tarefa = randomUUID(), origem = randomUUID(), arquivo = randomUUID(), slug = `retomada-recibo-${sid}`
  const texto = 'Analise o arquivo anterior.'
  const session = { id: sid, slug, title: `Recibo anterior ${sid}`, workspace: 'Chat', workspacePath: null, contexto: { tipo: 'chat' }, section: 'today', status: 'completed', updated: 'agora', diffAdded: 0, diffRemoved: 0, branch: null, mainChatId: chat,
    chats: [{ id: chat, title: 'Principal', status: 'completed', messages: [
      { id: origem, role: 'user', content: 'Arquivo guardado.', time: '09:00' },
      { id: tarefa, role: 'user', content: texto, time: '10:00' },
    ] }] }
  const criado = await request.post(`${base}/api/sessions`, { headers, data: { session, contexto: { tipo: 'chat' }, creationId: randomUUID() } })
  expect(criado.status(), await criado.text()).toBe(201)
  const detalhes = { tarefaMessageId: tarefa, textoHash: createHash('sha256').update(texto).digest('hex'), destinoHash: 'a'.repeat(64), fontes: [{ messageId: origem, artifactId: arquivo, sha256: 'b'.repeat(64), formato: 'pdf' }] }
  appendFileSync(join(data, 'projects', slug, `${sid}.jsonl`), `${JSON.stringify({ type: 'agir_event', chatId: chat, uuid: 'run-incerto:1', timestamp: Date.now(), sequence: 1,
    message: { version: 1, runId: 'run-incerto', escopo: 'fixture', alvo: { providerId: 'p', modelId: 'm' }, evento: { tipo: 'originais', estado: 'envio-possivel', detalhes } } })}\n`)
  const propostas: Record<string, unknown>[] = [], runs: Record<string, unknown>[] = []
  await page.route('**/api/agir/proposta-originais', async route => {
    const pedido = route.request().postDataJSON() as Record<string, unknown>; propostas.push(pedido)
    await route.fulfill({ status: 200, json: { proposta: 'nova-proposta', texto, providerId: 'p', modelId: 'm', destino: 'sintetico', itens: [
      { nome: 'arquivo.pdf', bytes: 22, formato: 'pdf', representacao: 'original', perdas: [], observacoes: [] },
    ] } })
  })
  await page.route('**/api/agir', async route => {
    runs.push(route.request().postDataJSON() as Record<string, unknown>)
    await route.fulfill({ status: 200, headers: { 'content-type': 'text/event-stream', 'x-agir-run-id': 'run-novo', 'x-agir-generation': '1' },
      body: `data: ${JSON.stringify({ type: 'chunk', text: 'Resposta simulada.' })}\n\ndata: ${JSON.stringify({ type: 'done', model: 'm' })}\n\n` })
  })
  await page.goto(base)
  await page.locator('.session-row').filter({ hasText: session.title }).first().click()
  await page.reload()
  const retomar = page.getByRole('button', { name: 'Tentar arquivos salvos' })
  await expect(retomar).toBeVisible({ timeout: 30_000 })
  await retomar.click()
  const confirmacao = page.getByRole('dialog', { name: 'Reenviar os arquivos originais ao modelo?' })
  await expect(confirmacao).toContainText('pode ter sido transmitido')
  expect(propostas[0]).toMatchObject({ sessionId: sid, chatId: chat, tarefaMessageId: tarefa, texto, itens: [{ messageId: origem, artifactId: arquivo }] })
  expect(runs).toHaveLength(0)
  await confirmacao.getByRole('button', { name: 'Cancelar' }).click()
  await retomar.click()
  await confirmacao.getByRole('button', { name: 'Reenviar originais' }).click()
  await expect.poll(() => runs.length).toBe(1)
  expect(runs[0].originais).toEqual({ proposta: 'nova-proposta' })
  await expect(page.getByText(texto, { exact: true })).toHaveCount(1)
})
