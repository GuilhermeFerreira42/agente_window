import { spawn, type ChildProcess } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { appendFileSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { expect, test } from '@playwright/test'

// Provas e limites são sintéticos: interceptamos plano, proposta e SSE.
// Upload e persistência de tarefa/anexos usam o servidor de produção real.
const port = 5239, base = `http://127.0.0.1:${port}`
const headers = { Origin: base, 'Sec-Fetch-Site': 'same-origin' }
let app: ChildProcess, data: string

test.setTimeout(120_000)
test.beforeAll(async () => {
  data = mkdtempSync(join(tmpdir(), 'mmi-envio-prod-'))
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

test('landing e chat: tarefa é publicada antes da confirmação de originais', async ({ page, request }) => {
  const propostas: Array<Record<string, unknown>> = [], runs: Array<Record<string, unknown>> = []
  await page.route('**/api/agir/plano-anexos', async route => {
    const pedido = route.request().postDataJSON() as { itens: Array<{ id: string; formato: string }> }
    await route.fulfill({ status: 200, json: { itens: pedido.itens.map(i => i.formato === 'pdf'
      ? { id: i.id, estado: 'comprovado', representacao: 'original', motivo: 'rota-comprovada', destino: 'deploy-sintetico' }
      : { id: i.id, estado: 'desconhecido', representacao: 'indisponivel', motivo: 'rota-nao-comprovada' }) } })
  })
  await page.route('**/api/agir/plano-publicado', async route => {
    const pedido = route.request().postDataJSON() as { sessionId: string; chatId: string; itens: Array<{ messageId: string; artifactId: string }> }
    const salva = await request.get(`${base}/api/sessions/${pedido.sessionId}`, { headers })
    expect(salva.ok()).toBe(true)
    const { session } = await salva.json()
    const chat = session.chats.find((c: { id: string }) => c.id === pedido.chatId)
    const itens = pedido.itens.map(i => {
      const mensagem = chat.messages.find((m: { id: string }) => m.id === i.messageId)
      const anexo = mensagem.attachments.find((a: { artifactId: string }) => a.artifactId === i.artifactId)
      const fonte = { id: i.artifactId, messageId: i.messageId }
      return anexo.name.endsWith('.pdf')
        ? { ...fonte, estado: 'comprovado', representacao: 'original', destino: 'deploy-sintetico' }
        : { ...fonte, estado: 'desconhecido', representacao: 'indisponivel' }
    })
    await route.fulfill({ status: 200, json: { itens } })
  })
  await page.route('**/api/agir/proposta-originais', async route => {
    const pedido = route.request().postDataJSON() as { sessionId: string; chatId: string; tarefaMessageId: string; texto: string; itens: Array<{ messageId: string; artifactId: string }> }
    const resposta = await request.get(`${base}/api/sessions/${pedido.sessionId}`, { headers })
    expect(resposta.ok()).toBe(true)
    const sessao = (await resposta.json()).session
    const chat = sessao.chats.find((c: { id: string }) => c.id === pedido.chatId)
    const tarefa = chat.messages.find((m: { id: string }) => m.id === pedido.tarefaMessageId)
    expect(tarefa.content).toBe(pedido.texto)
    expect(pedido.itens).toEqual([{ messageId: tarefa.id, artifactId: tarefa.attachments.find((a: { name: string }) => a.name.endsWith('.pdf')).artifactId }])
    const anexo = tarefa.attachments.find((a: { artifactId: string }) => a.artifactId === pedido.itens[0].artifactId)
    propostas.push(pedido as unknown as Record<string, unknown>)
    await route.fulfill({ status: 200, json: { proposta: `proposta-${propostas.length}`, texto: pedido.texto, providerId: 'simulado', modelId: 'modelo', destino: 'deploy-sintetico', itens: [
      { nome: anexo.name, bytes: anexo.bytes, formato: 'pdf', representacao: 'original', perdas: [], observacoes: [] },
    ] } })
  })
  await page.route('**/api/agir', async route => {
    runs.push(route.request().postDataJSON() as Record<string, unknown>)
    const sse = `data: ${JSON.stringify({ type: 'chunk', text: 'Resposta sintética.' })}\n\ndata: ${JSON.stringify({ type: 'done', model: 'modelo' })}\n\n`
    await route.fulfill({ status: 200, headers: { 'content-type': 'text/event-stream', 'x-agir-run-id': `run-${runs.length}`, 'x-agir-generation': '1' }, body: sse })
  })
  await page.goto(base)
  await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Analise o primeiro PDF.')
  await page.getByLabel('Selecionar arquivos para anexar').setInputFiles({ name: 'primeiro.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\nfixture\n%%EOF') })
  await page.getByRole('checkbox', { name: 'Usar anexos nesta mensagem' }).check()
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  const dialogo = page.getByRole('dialog', { name: 'Enviar os arquivos originais ao modelo?' })
  await expect(dialogo).toContainText('primeiro.pdf')
  await expect(dialogo).toContainText('já foram guardados')
  expect(runs).toHaveLength(0)
  await dialogo.getByRole('button', { name: 'Enviar originais' }).click()
  await expect(page.getByText('Resposta sintética.')).toBeVisible()
  expect(runs[0].originais).toEqual({ proposta: 'proposta-1' })
  expect(runs[0].somenteTexto).toBeUndefined()

  await page.getByRole('textbox', { name: 'Mensagem para o agente' }).fill('Analise o segundo PDF.')
  await page.locator('.chat-input-container input[type="file"]').first().setInputFiles([
    { name: 'guardado.txt', mimeType: 'text/plain', buffer: Buffer.from('Arquivo que só deve ser guardado.') },
    { name: 'guardada.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aX8AAAAASUVORK5CYII=', 'base64') },
    { name: 'segundo.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\nsegundo\n%%EOF') },
  ])
  await page.getByRole('checkbox', { name: 'Usar anexos nesta mensagem' }).check()
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await expect(dialogo).toContainText('segundo.pdf')
  await expect(dialogo).toContainText('Arquivos que ficarão apenas armazenados neste envio: guardado.txt, guardada.png.')
  expect(runs).toHaveLength(1)
  await dialogo.getByRole('button', { name: 'Cancelar' }).click()
  await expect(page.getByText('Analise o segundo PDF.')).toBeVisible()
  await expect(page.getByText('Mensagem e anexos guardados; nenhum conteúdo foi enviado ao modelo.')).toBeVisible()
  expect(runs).toHaveLength(1)
  await page.reload()
  await expect(page.getByText('Analise o segundo PDF.')).toBeVisible({ timeout: 30_000 })
  await expect(page.getByRole('list', { name: 'Anexos enviados' }).getByText('segundo.pdf')).toBeVisible()
  const retomar = page.getByRole('button', { name: 'Tentar arquivos salvos' })
  await expect(retomar).toBeVisible()
  await retomar.click()
  const reenvio = page.getByRole('dialog', { name: 'Reenviar os arquivos originais ao modelo?' })
  await expect(reenvio).toContainText('segundo.pdf')
  await expect(reenvio).toContainText('Arquivos que ficarão apenas armazenados neste envio: guardado.txt, guardada.png.')
  await reenvio.getByRole('button', { name: 'Cancelar' }).click()
  expect(runs).toHaveLength(1)
  await retomar.click()
  await expect(reenvio).toContainText('segundo.pdf')
  await reenvio.getByRole('button', { name: 'Reenviar originais' }).click()
  await expect.poll(() => runs.length).toBe(2)
  expect(runs[1].originais).toEqual({ proposta: 'proposta-4' })
  expect(propostas[3].tarefaMessageId).toBe(propostas[1].tarefaMessageId)
  await expect(page.getByText('Analise o segundo PDF.')).toHaveCount(1)
  await expect(page.getByText('Resposta sintética.')).toHaveCount(2)
  await expect(page.getByRole('button', { name: 'Tentar arquivos salvos' })).toHaveCount(0)
  await page.getByRole('textbox', { name: 'Mensagem para o agente' }).fill('Analise o terceiro PDF.')
  await page.locator('.chat-input-container input[type="file"]').first().setInputFiles([
    { name: 'terceiro.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\nterceiro\n%%EOF') },
    { name: 'para-inspecionar.txt', mimeType: 'text/plain', buffer: Buffer.from('Inspecionar somente com confirmação.') },
  ])
  await page.getByRole('checkbox', { name: 'Usar anexos nesta mensagem' }).check()
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await expect(dialogo).toContainText('terceiro.pdf')
  expect(runs).toHaveLength(2)
  await dialogo.getByRole('button', { name: 'Tentar ferramenta de anexos' }).click()
  await expect.poll(() => runs.length).toBe(3)
  expect(runs[2].originais).toBeUndefined()
  expect(runs[2].somenteFerramentaAnexos).toBe(true)
  expect(runs[2].somenteTexto).toBeUndefined()
  expect(propostas).toHaveLength(5)
})

test('PDF e imagem do mesmo lote usam uma única confirmação e uma única execução', async ({ page, request }) => {
  await page.route('**/api/agir/plano-anexos', async route => {
    const { itens } = route.request().postDataJSON() as { itens: { id: string; formato: string }[] }
    await route.fulfill({ json: { itens: itens.map(item => ({ id: item.id, estado: 'comprovado', destino: 'deploy-sintetico',
      representacao: item.formato === 'pdf' ? 'original' : 'imagem-preparada' })) } })
  })
  await page.route('**/api/agir/proposta-originais', async route => {
    const pedido = route.request().postDataJSON()
    const salva = await request.get(`${base}/api/sessions/${pedido.sessionId}`, { headers })
    expect(salva.ok()).toBe(true)
    const { session } = await salva.json()
    const tarefa = session.chats[0].messages.find((m: { id: string }) => m.id === pedido.tarefaMessageId)
    expect(tarefa.attachments).toHaveLength(2)
    expect(pedido.itens.map((i: { artifactId: string }) => i.artifactId)).toEqual(tarefa.attachments.map((a: { artifactId: string }) => a.artifactId))
    await route.fulfill({ json: { proposta: 'lote-sintetico', texto: pedido.texto, destino: 'deploy-sintetico', providerId: 'simulador', modelId: 'modelo',
      itens: [
        { nome: 'lote.pdf', bytes: 18, formato: 'pdf', representacao: 'original', perdas: [], observacoes: [] },
        { nome: 'lote.png', bytes: 68, formato: 'png', representacao: 'imagem-preparada', perdas: ['imagem-pode-ser-convertida-ou-reduzida'], observacoes: [] },
      ],
    } })
  })
  const runs: unknown[] = []
  await page.route('**/api/agir', async route => {
    runs.push(route.request().postDataJSON())
    await route.fulfill({ headers: { 'content-type': 'text/event-stream', 'x-agir-run-id': 'run-lote', 'x-agir-generation': '1' },
      body: 'data: {"type":"chunk","text":"Resposta do lote."}\n\ndata: {"type":"done","model":"modelo"}\n\n' })
  })
  await page.goto(base)
  await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
  await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Compare os dois arquivos.')
  await page.getByLabel('Selecionar arquivos para anexar').setInputFiles([
    { name: 'lote.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\nA\n%%EOF') },
    { name: 'lote.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+j1ioAAAAASUVORK5CYII=', 'base64') },
  ])
  await page.getByRole('checkbox', { name: 'Usar anexos nesta mensagem' }).check()
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  const dialogo = page.getByRole('dialog', { name: 'Enviar o lote de originais e imagens ao modelo?' })
  await expect(dialogo).toContainText('lote.pdf')
  await expect(dialogo).toContainText('imagem PNG a partir do original')
  await expect(dialogo).toContainText('Os limites de imagem aplicados são locais.')
  expect(runs).toHaveLength(0)
  await dialogo.getByRole('button', { name: 'Enviar lote' }).click()
  await expect(page.getByText('Resposta do lote.')).toBeVisible()
  expect(runs).toHaveLength(1)
  expect(runs[0]).toMatchObject({ originais: { proposta: 'lote-sintetico' } })
  expect(runs[0]).not.toHaveProperty('vision')
})

test('PDF e quadro de MP4 compartilham confirmação e indicam a representação enviada', async ({ page, request }) => {
  const video = readFileSync(resolve('e2e/fixtures/quadro-h264-sintetico.mp4'))
  let tarefaId = '', fontes: Array<{ messageId: string; artifactId: string; formato: string }> = []
  await page.route('**/api/agir/plano-anexos', async route => {
    const { itens } = route.request().postDataJSON() as { itens: { id: string; formato: string }[] }
    await route.fulfill({ json: { itens: itens.map(item => ({ id: item.id, estado: 'comprovado', destino: 'deploy-sintetico',
      representacao: item.formato === 'pdf' ? 'original' : 'quadro' })) } })
  })
  await page.route('**/api/agir/proposta-originais', async route => {
    const pedido = route.request().postDataJSON()
    const salva = await request.get(`${base}/api/sessions/${pedido.sessionId}`, { headers })
    expect(salva.ok()).toBe(true)
    const tarefa = (await salva.json()).session.chats[0].messages.find((m: { id: string }) => m.id === pedido.tarefaMessageId)
    expect(tarefa.attachments).toHaveLength(2)
    tarefaId = pedido.tarefaMessageId
    fontes = pedido.itens.map((item: { messageId: string; artifactId: string }, indice: number) => ({ ...item, formato: indice ? 'quadro' : 'pdf' }))
    await route.fulfill({ json: { proposta: 'lote-quadro', texto: pedido.texto, destino: 'deploy-sintetico', providerId: 'simulador', modelId: 'modelo', itens: [
      { nome: 'lote.pdf', bytes: 18, formato: 'pdf', representacao: 'original', perdas: [], observacoes: [] },
      { nome: 'video.mp4', bytes: video.length, formato: 'mp4', representacao: 'quadro', perdas: ['trechos-nao-amostrados', 'audio-nao-avaliado'], observacoes: [] },
    ] } })
  })
  const runs: unknown[] = []
  await page.route('**/api/agir', async route => {
    runs.push(route.request().postDataJSON())
    const evento = (estado: string) => ({ type: 'originais_resultado', runId: 'run-quadro', tarefaMessageId: tarefaId, estado, destino: { providerId: 'simulador', modelId: 'modelo' }, fontes })
    await route.fulfill({ headers: { 'content-type': 'text/event-stream', 'x-agir-run-id': 'run-quadro', 'x-agir-generation': '1' },
      body: `data: ${JSON.stringify(evento('envio-possivel'))}\n\ndata: ${JSON.stringify(evento('concluido'))}\n\ndata: {"type":"chunk","text":"Resposta do lote."}\n\ndata: {"type":"done","model":"modelo"}\n\n` })
  })
  await page.goto(base)
  await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
  await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Compare os dois arquivos.')
  await page.getByLabel('Selecionar arquivos para anexar').setInputFiles([
    { name: 'lote.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\nA\n%%EOF') },
    { name: 'video.mp4', mimeType: 'video/mp4', buffer: video },
  ])
  await page.getByRole('checkbox', { name: 'Usar anexos nesta mensagem' }).check()
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  const dialogo = page.getByRole('dialog', { name: 'Enviar o lote de originais e imagens ao modelo?' })
  await expect(dialogo).toContainText('lote.pdf')
  await expect(dialogo).toContainText('quadro selecionado próximo à metade')
  await expect(dialogo).toContainText('sem áudio ou vídeo completo')
  expect(runs).toHaveLength(0)
  await dialogo.getByRole('button', { name: 'Enviar lote' }).click()
  await expect(page.getByText('Resposta do lote.')).toBeVisible()
  expect(runs).toHaveLength(1)
  expect(runs[0]).toMatchObject({ originais: { proposta: 'lote-quadro' } })
  await expect(page.getByRole('list', { name: 'Resultados do lote de anexos' })).toContainText('video.mp4 (quadro próximo à metade, sem áudio)')
})

test('WAV original e texto de PDF no lote pedem confirmação explícita e distinguem recibos', async ({ page, request }) => {
  const wav = readFileSync(resolve('e2e/fixtures/frase-lanterna.wav'))
  let propostas = 0, tarefaId = '', fontes: Array<{ messageId: string; artifactId: string; formato: string }> = []
  await page.route('**/api/agir/plano-anexos', async route => {
    const { itens } = route.request().postDataJSON() as { itens: { id: string; formato: string }[] }
    await route.fulfill({ json: { itens: itens.map(item => ({ id: item.id, estado: 'comprovado', destino: 'deploy-sintetico',
      representacao: item.formato === 'wav' ? 'original' : 'texto-pdf' })) } })
  })
  await page.route('**/api/agir/plano-publicado', async route => {
    const pedido = route.request().postDataJSON()
    const salva = await request.get(`${base}/api/sessions/${pedido.sessionId}`, { headers })
    expect(salva.ok()).toBe(true)
    const chat = (await salva.json()).session.chats.find((c: { id: string }) => c.id === pedido.chatId)
    const itens = pedido.itens.map((item: { artifactId: string; messageId: string }) => {
      const mensagem = chat.messages.find((m: { id: string }) => m.id === item.messageId)
      const anexo = mensagem.attachments.find((a: { artifactId: string }) => a.artifactId === item.artifactId)
      return { id: item.artifactId, messageId: item.messageId, estado: 'comprovado', destino: 'deploy-sintetico', representacao: anexo.name.endsWith('.wav') ? 'original' : 'texto-pdf' }
    })
    await route.fulfill({ json: { itens } })
  })
  await page.route('**/api/agir/proposta-originais', async route => {
    const pedido = route.request().postDataJSON()
    const salva = await request.get(`${base}/api/sessions/${pedido.sessionId}`, { headers })
    expect(salva.ok()).toBe(true)
    const tarefa = (await salva.json()).session.chats[0].messages.find((m: { id: string }) => m.id === pedido.tarefaMessageId)
    expect(tarefa.attachments).toHaveLength(2)
    tarefaId = pedido.tarefaMessageId
    fontes = pedido.itens.map((item: { messageId: string; artifactId: string }, indice: number) => ({ ...item, formato: indice ? 'texto-pdf' : 'wav' }))
    propostas++
    await route.fulfill({ json: { proposta: `lote-texto-${propostas}`, texto: pedido.texto, destino: 'deploy-sintetico', providerId: 'simulador', modelId: 'modelo', itens: [
      { nome: 'voz.wav', bytes: wav.length, formato: 'wav', representacao: 'original', perdas: [], observacoes: [] },
      { nome: 'texto.pdf', bytes: 18, formato: 'pdf', representacao: 'texto-pdf', perdas: ['conteudo-visual-nao-avaliado', 'ocr-indisponivel'], observacoes: [] },
    ] } })
  })
  const runs: unknown[] = []
  await page.route('**/api/agir', async route => {
    runs.push(route.request().postDataJSON())
    const evento = (estado: string) => ({ type: 'originais_resultado', runId: 'run-texto', tarefaMessageId: tarefaId, estado, destino: { providerId: 'simulador', modelId: 'modelo' }, fontes })
    await route.fulfill({ headers: { 'content-type': 'text/event-stream', 'x-agir-run-id': 'run-texto', 'x-agir-generation': '1' },
      body: `data: ${JSON.stringify(evento('envio-possivel'))}\n\ndata: ${JSON.stringify(evento('concluido'))}\n\ndata: {"type":"chunk","text":"Resposta do lote textual."}\n\ndata: {"type":"done","model":"modelo"}\n\n` })
  })
  await page.goto(base)
  await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
  await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Compare os dois arquivos.')
  await page.getByLabel('Selecionar arquivos para anexar').setInputFiles([
    { name: 'voz.wav', mimeType: 'audio/wav', buffer: wav },
    { name: 'texto.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\nA\n%%EOF') },
  ])
  await page.getByRole('checkbox', { name: 'Usar anexos nesta mensagem' }).check()
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  const dialogo = page.getByRole('dialog', { name: 'Enviar o lote de anexos ao modelo?' })
  await expect(dialogo).toContainText('texto extraído localmente do PDF')
  await expect(dialogo).toContainText('sem OCR')
  await expect(dialogo).toContainText('original não será enviado')
  await expect(dialogo).toContainText('limites de texto aplicados são locais')
  expect(runs).toHaveLength(0)
  await dialogo.getByRole('button', { name: 'Cancelar' }).click()
  await expect(page.getByText('Mensagem e anexos guardados; nenhum conteúdo foi enviado ao modelo.')).toBeVisible()
  expect(runs).toHaveLength(0)
  await page.reload()
  const retomar = page.getByRole('button', { name: 'Tentar arquivos salvos' })
  await expect(retomar).toBeVisible()
  await retomar.click()
  await expect(dialogo).toContainText('texto extraído localmente do PDF')
  expect(propostas).toBe(2)
  expect(runs).toHaveLength(0)
  await dialogo.getByRole('button', { name: 'Enviar lote' }).click()
  await expect(page.getByText('Resposta do lote textual.')).toBeVisible()
  expect(runs).toHaveLength(1)
  expect(runs[0]).toMatchObject({ originais: { proposta: 'lote-texto-2' } })
  await expect(page.getByRole('list', { name: 'Resultados do lote de anexos' })).toContainText('texto.pdf (texto extraído de PDF, sem OCR ou conteúdo visual)')
})

test('edição externa durante a escolha bloqueia publicação sem enviar ao modelo', async ({ page, request }) => {
  const sid = randomUUID(), chat = randomUUID(), nome = `Concorrência ${sid}`
  const session = { id: sid, title: nome, workspace: 'Chat', workspacePath: null, contexto: { tipo: 'chat' }, section: 'today', status: 'completed',
    updated: 'agora', diffAdded: 0, diffRemoved: 0, branch: null, mainChatId: chat,
    chats: [{ id: chat, title: 'Principal', status: 'completed', messages: [{ id: 'anterior', role: 'user', content: 'Pedido anterior.', time: '10:00' }] }] }
  const criacao = await request.post(`${base}/api/sessions`, { headers, data: { session, contexto: { tipo: 'chat' }, creationId: randomUUID() } })
  expect(criacao.status()).toBe(201)
  const runs: unknown[] = []
  await page.route('**/api/agir/plano-anexos', route => route.fulfill({ status: 200, json: { itens: [{ id: 'item-0', estado: 'desconhecido', representacao: 'indisponivel', motivo: 'rota-nao-comprovada' }] } }))
  await page.route('**/api/agir', async route => { runs.push(route.request().postDataJSON()); await route.abort() })
  await page.goto(base)
  await page.locator('.session-row').filter({ hasText: nome }).first().click()
  await page.getByRole('textbox', { name: 'Mensagem para o agente' }).fill('Tarefa que não pode sobrescrever.')
  await page.locator('.chat-input-container input[type="file"]').first().setInputFiles({ name: 'conflito.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\nconflito\n%%EOF') })
  await page.getByRole('checkbox', { name: 'Usar anexos nesta mensagem' }).check()
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  const escolha = page.getByRole('dialog', { name: 'Como continuar com os anexos?' })
  await expect(escolha).toBeVisible()
  // Outra janela grava uma mudança com a revisão atual. A fila local da
  // primeira janela não pode usá-la como se tivesse sido confirmada pelo dono.
  const leitura = await request.get(`${base}/api/sessions/${sid}`, { headers })
  const remota = (await leitura.json()).session
  const mutada = { ...remota, title: `${nome} alterada externamente` }
  const escrita = await request.put(`${base}/api/sessions`, { headers, data: { session: mutada, expectedRevision: remota.persistenceRevision, mutationId: randomUUID() } })
  expect(escrita.status(), await escrita.text()).toBe(200)
  await escolha.getByRole('button', { name: 'Continuar com o texto' }).click()
  await expect(page.getByRole('textbox', { name: 'Mensagem para o agente' })).toHaveValue('Tarefa que não pode sobrescrever.')
  await expect(page.getByRole('group', { name: 'Arquivos anexados' }).getByText('conflito.pdf')).toBeVisible()
  expect(runs).toHaveLength(0)
  const final = (await (await request.get(`${base}/api/sessions/${sid}`, { headers })).json()).session
  expect(final.title).toBe(`${nome} alterada externamente`)
  expect(final.chats[0].messages.map((m: { content: string }) => m.content)).not.toContain('Tarefa que não pode sobrescrever.')
})

test('retomar original indisponível pode tentar somente a ferramenta, sem novo upload ou autorização implícita', async ({ page }) => {
  const runs: Record<string, unknown>[] = []
  let disponibilizarProposta = true
  await page.route('**/api/agir/plano-anexos', async route => {
    const pedido = route.request().postDataJSON() as { itens: Array<{ id: string }> }
    await route.fulfill({ status: 200, json: { itens: pedido.itens.map(i => ({ id: i.id, estado: 'comprovado', representacao: 'original', destino: 'deploy-sintetico' })) } })
  })
  let liberarPlano!: () => void
  let atrasarPlano = true, planoRecebido = false
  const barreiraPlano = new Promise<void>(resolve => { liberarPlano = resolve })
  await page.route('**/api/agir/plano-publicado', async route => {
    if (atrasarPlano) { planoRecebido = true; await barreiraPlano }
    await route.fulfill({ status: 503 })
  })
  await page.route('**/api/agir/proposta-originais', async route => {
    const pedido = route.request().postDataJSON() as { texto: string }
    if (!disponibilizarProposta) return route.fulfill({ status: 409 })
    await route.fulfill({ status: 200, json: { proposta: 'proposta-sintetica', texto: pedido.texto, providerId: 'p', modelId: 'm', destino: 'deploy-sintetico', itens: [
      { nome: 'retomar.pdf', bytes: 22, formato: 'pdf', representacao: 'original', perdas: [], observacoes: [] },
    ] } })
  })
  await page.route('**/api/agir', async route => {
    runs.push(route.request().postDataJSON() as Record<string, unknown>)
    await route.fulfill({ status: 200, headers: { 'content-type': 'text/event-stream', 'x-agir-run-id': 'run-mediado', 'x-agir-generation': '1' },
      body: `data: ${JSON.stringify({ type: 'chunk', text: 'Simulação de tentativa mediada.' })}\n\ndata: ${JSON.stringify({ type: 'done', model: 'm' })}\n\n` })
  })
  await page.goto(base)
  await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
  await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Tente analisar o PDF guardado.')
  await page.getByLabel('Selecionar arquivos para anexar').setInputFiles({ name: 'retomar.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\nfixture\n%%EOF') })
  await page.getByRole('checkbox', { name: 'Usar anexos nesta mensagem' }).check()
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  const dialogo = page.getByRole('dialog', { name: 'Enviar os arquivos originais ao modelo?' })
  await dialogo.getByRole('button', { name: 'Cancelar', exact: true }).click()
  await expect(page.getByRole('region', { name: 'Chat da sessão' }).getByText('Tente analisar o PDF guardado.')).toBeVisible()
  expect(runs).toHaveLength(0)
  await page.reload()
  disponibilizarProposta = false
  await page.getByRole('button', { name: 'Tentar arquivos salvos' }).click()
  await expect.poll(() => planoRecebido).toBe(true)
  await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
  await expect(page.getByRole('textbox', { name: 'Mensagem para a nova sessão' })).toBeVisible()
  // Voltar antes de a rede responder também não reativa a decisão antiga.
  await page.locator('.session-row').filter({ hasText: 'Tente analisar o PDF guardado.' }).first().click()
  const respostaAntiga = page.waitForResponse(res => res.url().endsWith('/api/agir/plano-publicado'))
  atrasarPlano = false; liberarPlano()
  expect((await respostaAntiga).status()).toBe(503)
  await expect(page.getByRole('dialog', { name: 'Não foi possível preparar o reenvio dos originais' })).toHaveCount(0)
  expect(runs).toHaveLength(0)
  await page.getByRole('button', { name: 'Tentar arquivos salvos' }).click()
  const indisponivel = page.getByRole('dialog', { name: 'Não foi possível preparar o reenvio dos originais' })
  await expect(indisponivel).toContainText('confirmação de cada leitura ou envio')
  await indisponivel.getByRole('button', { name: 'Tentar ferramenta de anexos' }).click()
  await expect(page.getByText('Simulação de tentativa mediada.')).toBeVisible()
  expect(runs).toHaveLength(1)
  expect(runs[0]).toMatchObject({ somenteFerramentaAnexos: true })
  expect(runs[0].originais).toBeUndefined()
  expect(runs[0].vision).toBeUndefined()
  await expect(page.getByRole('region', { name: 'Chat da sessão' }).getByText('Tente analisar o PDF guardado.')).toHaveCount(1)
})

test('primeiro envio: sair e voltar durante proposta não revive confirmação antiga', async ({ page }) => {
  let recebida = false, liberar!: () => void
  const barreira = new Promise<void>(resolve => { liberar = resolve })
  const runs: unknown[] = []
  await page.route('**/api/agir/plano-anexos', async route => {
    const pedido = route.request().postDataJSON() as { itens: Array<{ id: string }> }
    await route.fulfill({ status: 200, json: { itens: pedido.itens.map(i => ({ id: i.id, estado: 'comprovado', representacao: 'original', destino: 'deploy' })) } })
  })
  await page.route('**/api/agir/proposta-originais', async route => {
    const pedido = route.request().postDataJSON() as { texto: string }
    recebida = true
    await barreira
    await route.fulfill({ status: 200, json: { proposta: 'proposta-sintetica', texto: pedido.texto, providerId: 'p', modelId: 'm', destino: 'deploy', itens: [
      { nome: 'primeiro.pdf', bytes: 22, formato: 'pdf', representacao: 'original', perdas: [], observacoes: [] },
    ] } })
  })
  await page.route('**/api/agir', async route => { runs.push(route.request().postDataJSON()); await route.abort() })
  await page.goto(base)
  await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
  await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Tarefa inicial protegida.')
  await page.getByLabel('Selecionar arquivos para anexar').setInputFiles({ name: 'primeiro.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\nfixture\n%%EOF') })
  await page.getByRole('checkbox', { name: 'Usar anexos nesta mensagem' }).check()
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await expect.poll(() => recebida).toBe(true)
  await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
  await expect(page.getByRole('textbox', { name: 'Mensagem para a nova sessão' })).toBeVisible()
  await page.locator('.session-row').filter({ hasText: 'Tarefa inicial protegida.' }).first().click()
  const resposta = page.waitForResponse(res => res.url().endsWith('/api/agir/proposta-originais'))
  liberar()
  expect((await resposta).status()).toBe(200)
  await expect(page.getByRole('dialog', { name: 'Enviar os arquivos originais ao modelo?' })).toHaveCount(0)
  expect(runs).toHaveLength(0)
  await expect(page.getByRole('region', { name: 'Chat da sessão' }).getByText('Tarefa inicial protegida.')).toHaveCount(1)
})

test('landing: prévia atrasada não cria sessão depois de sair e voltar', async ({ page, request }) => {
  const sid = randomUUID(), chat = randomUUID(), nome = `Destino ${sid}`
  const session = { id: sid, title: nome, workspace: 'Chat', workspacePath: null, contexto: { tipo: 'chat' }, section: 'today', status: 'completed',
    updated: 'agora', diffAdded: 0, diffRemoved: 0, branch: null, mainChatId: chat,
    chats: [{ id: chat, title: 'Principal', status: 'completed', messages: [] }] }
  expect((await request.post(`${base}/api/sessions`, { headers, data: { session, contexto: { tipo: 'chat' }, creationId: randomUUID() } })).status()).toBe(201)
  let atrasar = false, recebida = false, liberar!: () => void
  const barreira = new Promise<void>(resolve => { liberar = resolve })
  const runs: unknown[] = []
  await page.route('**/api/agir/plano-anexos', async route => {
    const pedido = route.request().postDataJSON() as { itens: Array<{ id: string }> }
    if (atrasar) { recebida = true; await barreira }
    await route.fulfill({ status: 200, json: { itens: pedido.itens.map(i => ({ id: i.id, estado: 'comprovado', representacao: 'original', motivo: 'rota-comprovada', destino: 'deploy' })) } }).catch(() => {})
  })
  await page.route('**/api/agir', async route => { runs.push(route.request().postDataJSON()); await route.abort() })
  await page.goto(base)
  await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
  const caixa = page.getByRole('textbox', { name: 'Mensagem para a nova sessão' })
  await caixa.fill('Prévia inicial pendente.')
  await page.getByLabel('Selecionar arquivos para anexar').setInputFiles({ name: 'pendente.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\nfixture\n%%EOF') })
  await page.getByRole('checkbox', { name: 'Usar anexos nesta mensagem' }).check()
  await expect(page.getByText('Original previsto; sujeito à confirmação e à validação da tarefa e da rota')).toBeVisible()
  atrasar = true
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await expect.poll(() => recebida).toBe(true)
  await page.locator('.session-row').filter({ hasText: nome }).first().click()
  await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
  await expect(caixa).toHaveValue('Prévia inicial pendente.')
  const resposta = page.waitForResponse(res => res.url().endsWith('/api/agir/plano-anexos'))
  atrasar = false; liberar()
  await resposta
  await expect(page.getByRole('button', { name: 'Enviar mensagem' })).toBeEnabled()
  await expect(caixa).toHaveValue('Prévia inicial pendente.')
  await expect(page.locator('.session-row').filter({ hasText: 'Prévia inicial pendente.' })).toHaveCount(0)
  expect(runs).toHaveLength(0)
})

test('landing: upload terminado após navegação conserva identidade e retry sem reenviar bytes', async ({ page, request }) => {
  const sid = randomUUID(), chat = randomUUID(), nome = `Destino upload ${sid}`
  const session = { id: sid, title: nome, workspace: 'Chat', workspacePath: null, contexto: { tipo: 'chat' }, section: 'today', status: 'completed',
    updated: 'agora', diffAdded: 0, diffRemoved: 0, branch: null, mainChatId: chat,
    chats: [{ id: chat, title: 'Principal', status: 'completed', messages: [] }] }
  expect((await request.post(`${base}/api/sessions`, { headers, data: { session, contexto: { tipo: 'chat' }, creationId: randomUUID() } })).status()).toBe(201)
  let recebida = false, liberar!: () => void, uploads = 0
  const barreira = new Promise<void>(resolve => { liberar = resolve })
  const criacoes: string[] = [], runs: unknown[] = []
  await page.route('**/api/sessions', async route => {
    if (route.request().method() === 'POST') criacoes.push((route.request().postDataJSON() as { session: { id: string } }).session.id)
    await route.continue()
  })
  await page.route('**/attachments/uploads/*/content', async route => {
    uploads++
    const response = await route.fetch()
    recebida = true; await barreira
    await route.fulfill({ response })
  })
  await page.route('**/api/agir', async route => {
    runs.push(route.request().postDataJSON())
    await route.fulfill({ status: 200, headers: { 'content-type': 'text/event-stream', 'x-agir-run-id': 'retry', 'x-agir-generation': '1' }, body: 'data: {"type":"done","model":"simulado"}\n\n' })
  })
  await page.goto(base)
  await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
  const caixa = page.getByRole('textbox', { name: 'Mensagem para a nova sessão' })
  await caixa.fill('Upload interrompido pela navegação.')
  await page.getByLabel('Selecionar arquivos para anexar').setInputFiles({ name: 'salvo.txt', mimeType: 'text/plain', buffer: Buffer.from('arquivo guardado') })
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await expect.poll(() => recebida).toBe(true)
  expect(criacoes).toHaveLength(1)
  await page.locator('.session-row').filter({ hasText: nome }).first().click()
  await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
  const resposta = page.waitForResponse(res => res.url().includes('/content') && res.request().method() === 'PUT')
  liberar(); await resposta
  await expect(page.getByRole('button', { name: 'Enviar mensagem' })).toBeEnabled()
  await expect(caixa).toHaveValue('Upload interrompido pela navegação.')
  expect(runs).toHaveLength(0)
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await expect.poll(() => runs.length).toBe(1)
  expect(criacoes).toHaveLength(1)
  expect(uploads).toBe(1)
  await expect(page.getByRole('region', { name: 'Chat da sessão' }).getByText('Upload interrompido pela navegação.')).toHaveCount(1)
  const salva = await request.get(`${base}/api/sessions/${criacoes[0]}`, { headers })
  const body = (await salva.json()).session
  const mensagem = body.chats[0].messages.find((m: { content: string }) => m.content === 'Upload interrompido pela navegação.')
  expect(mensagem.attachments[0]).toMatchObject({ name: 'salvo.txt', estado: 'pronto' })
})

test('landing: ACK atrasado preserva identidade para retry após navegação', async ({ page, request }) => {
  const sid = randomUUID(), chat = randomUUID(), nome = `Destino ACK ${sid}`
  const session = { id: sid, title: nome, workspace: 'Chat', workspacePath: null, contexto: { tipo: 'chat' }, section: 'today', status: 'completed',
    updated: 'agora', diffAdded: 0, diffRemoved: 0, branch: null, mainChatId: chat,
    chats: [{ id: chat, title: 'Principal', status: 'completed', messages: [] }] }
  expect((await request.post(`${base}/api/sessions`, { headers, data: { session, contexto: { tipo: 'chat' }, creationId: randomUUID() } })).status()).toBe(201)
  let recebida = false, liberar!: () => void
  const barreira = new Promise<void>(resolve => { liberar = resolve })
  const criacoes: string[] = [], runs: unknown[] = []
  await page.route('**/api/sessions', async route => {
    if (route.request().method() !== 'POST') { await route.continue(); return }
    criacoes.push((route.request().postDataJSON() as { session: { id: string } }).session.id)
    const response = await route.fetch()
    recebida = true; await barreira
    await route.fulfill({ response })
  })
  await page.route('**/api/agir', async route => {
    runs.push(route.request().postDataJSON())
    await route.fulfill({ status: 200, headers: { 'content-type': 'text/event-stream', 'x-agir-run-id': 'retry', 'x-agir-generation': '1' }, body: 'data: {"type":"done","model":"simulado"}\n\n' })
  })
  await page.goto(base)
  await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
  const caixa = page.getByRole('textbox', { name: 'Mensagem para a nova sessão' })
  await caixa.fill('ACK atrasado inicial.')
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await expect.poll(() => recebida).toBe(true)
  await page.locator('.session-row').filter({ hasText: nome }).first().click()
  await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
  const resposta = page.waitForResponse(res => res.url().endsWith('/api/sessions') && res.request().method() === 'POST')
  liberar(); await resposta
  await expect(page.getByRole('button', { name: 'Enviar mensagem' })).toBeEnabled()
  await expect(caixa).toHaveValue('ACK atrasado inicial.')
  expect(runs).toHaveLength(0)
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await expect.poll(() => runs.length).toBe(1)
  expect(criacoes).toHaveLength(1)
  await expect(page.getByRole('region', { name: 'Chat da sessão' }).getByText('ACK atrasado inicial.')).toHaveCount(1)
  const salva = await request.get(`${base}/api/sessions/${criacoes[0]}`, { headers })
  expect((await salva.json()).session.chats[0].messages.filter((m: { content: string }) => m.content === 'ACK atrasado inicial.')).toHaveLength(1)
})

test('landing: tarefa textual publicada após troca de contexto não inicia run antigo', async ({ page, request }) => {
  const sid = randomUUID(), chat = randomUUID(), nome = `Destino tarefa ${sid}`
  const session = { id: sid, title: nome, workspace: 'Chat', workspacePath: null, contexto: { tipo: 'chat' }, section: 'today', status: 'completed',
    updated: 'agora', diffAdded: 0, diffRemoved: 0, branch: null, mainChatId: chat,
    chats: [{ id: chat, title: 'Principal', status: 'completed', messages: [] }] }
  expect((await request.post(`${base}/api/sessions`, { headers, data: { session, contexto: { tipo: 'chat' }, creationId: randomUUID() } })).status()).toBe(201)
  let recebida = false, liberar!: () => void, criada = ''
  const barreira = new Promise<void>(resolve => { liberar = resolve })
  const runs: unknown[] = []
  await page.route('**/api/sessions', async route => {
    const metodo = route.request().method()
    if (metodo === 'POST') criada = (route.request().postDataJSON() as { session: { id: string } }).session.id
    if (metodo !== 'PUT' || !(route.request().postDataJSON() as { session: { chats: Array<{ messages: Array<{ content: string }> }> } }).session.chats.some(c => c.messages.some(m => m.content === 'Tarefa textual com ACK atrasado.'))) { await route.continue(); return }
    const response = await route.fetch()
    recebida = true; await barreira
    await route.fulfill({ response })
  })
  await page.route('**/api/agir', async route => { runs.push(route.request().postDataJSON()); await route.abort() })
  await page.goto(base)
  await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
  await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Tarefa textual com ACK atrasado.')
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await expect.poll(() => recebida).toBe(true)
  await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
  await page.locator('.session-row').filter({ hasText: 'Tarefa textual com ACK atrasado.' }).first().click()
  const resposta = page.waitForResponse(res => res.url().endsWith('/api/sessions') && res.request().method() === 'PUT')
  liberar(); await resposta
  await expect(page.getByText('Mensagem guardada. A conversa mudou antes da execução; nenhum conteúdo foi enviado ao modelo.')).toBeVisible()
  expect(runs).toHaveLength(0)
  const salva = await request.get(`${base}/api/sessions/${criada}`, { headers })
  expect((await salva.json()).session.chats[0].messages.filter((m: { content: string }) => m.content === 'Tarefa textual com ACK atrasado.')).toHaveLength(1)
})

test('chat: prévia atrasada não abre decisão nem transfere após sair e voltar', async ({ page, request }) => {
  const sid = randomUUID(), chat = randomUUID(), nome = `Chat prévia ${sid}`
  const session = { id: sid, title: nome, workspace: 'Chat', workspacePath: null, contexto: { tipo: 'chat' }, section: 'today', status: 'completed',
    updated: 'agora', diffAdded: 0, diffRemoved: 0, branch: null, mainChatId: chat,
    chats: [{ id: chat, title: 'Principal', status: 'completed', messages: [] }] }
  expect((await request.post(`${base}/api/sessions`, { headers, data: { session, contexto: { tipo: 'chat' }, creationId: randomUUID() } })).status()).toBe(201)
  let atrasar = false, recebida = false, liberar!: () => void, uploads = 0
  const barreira = new Promise<void>(resolve => { liberar = resolve })
  const runs: unknown[] = []
  await page.route('**/api/agir/plano-anexos', async route => {
    const pedido = route.request().postDataJSON() as { itens: Array<{ id: string }> }
    if (atrasar) { recebida = true; await barreira }
    await route.fulfill({ status: 200, json: { itens: pedido.itens.map(i => ({ id: i.id, estado: 'comprovado', representacao: 'original', motivo: 'rota-comprovada', destino: 'deploy' })) } }).catch(() => {})
  })
  await page.route('**/attachments/uploads', async route => { uploads++; await route.continue() })
  await page.route('**/api/agir', async route => { runs.push(route.request().postDataJSON()); await route.abort() })
  await page.goto(base)
  await page.locator('.session-row').filter({ hasText: nome }).first().click()
  const caixa = page.getByRole('textbox', { name: 'Mensagem para o agente' })
  await caixa.fill('Prévia pendente no chat.')
  await page.locator('.chat-input-container input[type="file"]').first().setInputFiles({ name: 'arquivo.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\nfixture\n%%EOF') })
  await page.getByRole('checkbox', { name: 'Usar anexos nesta mensagem' }).check()
  await expect(page.getByText('Original previsto; sujeito à confirmação e à validação da tarefa e da rota')).toBeVisible()
  atrasar = true
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await expect.poll(() => recebida).toBe(true)
  await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
  await page.locator('.session-row').filter({ hasText: nome }).first().click()
  const resposta = page.waitForResponse(res => res.url().endsWith('/api/agir/plano-anexos'))
  atrasar = false; liberar(); await resposta
  await expect(page.getByText('A conversa mudou durante a escolha. O rascunho foi preservado; nada foi enviado ao modelo.')).toBeVisible()
  await expect(caixa).toHaveValue('Prévia pendente no chat.')
  expect(uploads).toBe(0)
  expect(runs).toHaveLength(0)
})

test('fonte anterior exige seleção e confirmação novas após F5, sem novo upload', async ({ page, request }) => {
  let sid = '', uploads = 0, planoReal = true, atrasarPlano = false, planoRecebido = false
  let liberarPlano!: () => void
  const barreiraPlano = new Promise<void>(resolve => { liberarPlano = resolve })
  const reciboFonte: { evento?: Record<string, unknown> } = {}
  const planos: Record<string, unknown>[] = [], propostas: Record<string, unknown>[] = [], runs: Record<string, unknown>[] = []
  await page.route('**/attachments/uploads', async route => { uploads++; await route.continue() })
  await page.route('**/api/sessions', async route => {
    if (route.request().method() === 'POST') sid = route.request().postDataJSON().session.id
    await route.continue()
  })
  await page.route('**/api/agir/plano-publicado', async route => {
    const pedido = route.request().postDataJSON() as Record<string, unknown>; planos.push(pedido)
    if (planoReal) { await route.continue(); return }
    if (atrasarPlano) { planoRecebido = true; await barreiraPlano }
    const itens = pedido.itens as Array<{ messageId: string; artifactId: string }>
    await route.fulfill({ status: 200, json: { itens: itens.map(i => ({ id: i.artifactId, messageId: i.messageId, estado: 'comprovado', representacao: 'original', destino: 'sintetico' })) } })
  })
  await page.route('**/api/agir/proposta-originais', async route => {
    const pedido = route.request().postDataJSON() as Record<string, unknown>; propostas.push(pedido)
    await route.fulfill({ status: 200, json: { proposta: 'proposta-sintetica', texto: pedido.texto, providerId: 'simulado', modelId: 'modelo', destino: 'sintetico', itens: [
      { nome: 'anterior.pdf', bytes: 22, formato: 'pdf', representacao: 'original', perdas: [], observacoes: [] },
    ] } })
  })
  await page.route('**/api/agir', async route => {
    runs.push(route.request().postDataJSON() as Record<string, unknown>)
    const recibos = runs.length === 2 && reciboFonte.evento ? ['envio-possivel', 'concluido'].map(estado => `data: ${JSON.stringify({ ...reciboFonte.evento, estado })}\n\n`).join('') : ''
    await route.fulfill({ status: 200, headers: { 'content-type': 'text/event-stream', 'x-agir-run-id': `run-anterior-${runs.length}`, 'x-agir-generation': '1' },
      body: `${recibos}data: ${JSON.stringify({ type: 'chunk', text: 'Resposta simulada.' })}\n\ndata: ${JSON.stringify({ type: 'done', model: 'modelo' })}\n\n` })
  })
  await page.goto(base)
  await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
  await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Aguarde instruções.')
  await page.getByLabel('Selecionar arquivos para anexar').setInputFiles({ name: 'anterior.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\nfixture\n%%EOF') })
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await expect(page.getByText('Resposta simulada.')).toBeVisible()
  await expect.poll(() => sid.length).toBeGreaterThan(0)
  // Criar a condição de tarefa publicada sem resposta; upload/ledger são reais.
  await expect.poll(async () => {
    const r = await request.get(`${base}/api/sessions/${sid}`, { headers }); const s = (await r.json()).session
    return s.chats[0].messages.some((m: { role: string; content: string }) => m.role === 'assistant' && m.content === 'Resposta simulada.')
  }).toBe(true)
  const leitura = await request.get(`${base}/api/sessions/${sid}`, { headers }); const sessao = (await leitura.json()).session
  const conversa = sessao.chats[0], origem = conversa.messages.find((m: { role: string }) => m.role === 'user')
  const arquivo = origem.attachments[0].artifactId, tarefa = randomUUID(), texto = 'Analise o PDF anterior.'
  reciboFonte.evento = { type: 'originais_resultado', runId: 'run-anterior-2', tarefaMessageId: tarefa, destino: { providerId: 'simulado', modelId: 'modelo' }, fontes: [{ messageId: origem.id, artifactId: arquivo, formato: 'pdf' }] }
  conversa.messages.push({ id: tarefa, role: 'user', content: texto, time: '10:00' })
  const gravada = await request.put(`${base}/api/sessions`, { headers, data: { session: sessao, expectedRevision: sessao.persistenceRevision, mutationId: randomUUID() } })
  expect(gravada.status(), await gravada.text()).toBe(200)
  await page.reload()
  const retomar = page.getByRole('button', { name: 'Tentar arquivos salvos' })
  await expect(retomar).toBeVisible({ timeout: 30_000 })
  await retomar.click()
  let selecionar = page.getByRole('dialog', { name: 'Qual arquivo anterior você quer tentar?' })
  await expect(selecionar).toContainText('A seleção não autoriza')
  await selecionar.getByRole('button', { name: 'Cancelar' }).click()
  expect(planos).toHaveLength(0); expect(propostas).toHaveLength(0); expect(runs).toHaveLength(1)
  await retomar.click()
  const respostaPlanoReal = page.waitForResponse(res => res.url().endsWith('/api/agir/plano-publicado'))
  await selecionar.getByRole('button', { name: /anterior\.pdf/ }).click()
  const plano = await respostaPlanoReal
  expect(plano.status()).toBe(409)
  expect((await plano.json()).code).toBe('selection_unavailable')
  const indisponivel = page.getByRole('dialog', { name: 'Não foi possível preparar o reenvio dos originais' })
  await expect(indisponivel).toBeVisible()
  expect(planos[0]).toMatchObject({ sessionId: sid, chatId: conversa.id, tarefaMessageId: tarefa, itens: [{ messageId: origem.id, artifactId: arquivo }] })
  expect(propostas).toHaveLength(0); expect(runs).toHaveLength(1)
  await indisponivel.getByRole('button', { name: 'Cancelar' }).click()
  planoReal = false; atrasarPlano = true
  await retomar.click()
  await selecionar.getByRole('button', { name: /anterior\.pdf/ }).click()
  await expect.poll(() => planoRecebido).toBe(true)
  await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
  await page.locator('.session-row').filter({ hasText: 'Aguarde instruções.' }).first().click()
  const respostaAtrasada = page.waitForResponse(res => res.url().endsWith('/api/agir/plano-publicado'))
  atrasarPlano = false; liberarPlano(); await respostaAtrasada
  await expect(page.getByRole('dialog', { name: 'Reenviar os arquivos originais ao modelo?' })).toHaveCount(0)
  expect(propostas).toHaveLength(0); expect(runs).toHaveLength(1)
  await retomar.click()
  selecionar = page.getByRole('dialog', { name: 'Qual arquivo anterior você quer tentar?' })
  await selecionar.getByRole('button', { name: /anterior\.pdf/ }).click()
  const confirmar = page.getByRole('dialog', { name: 'Reenviar os arquivos originais ao modelo?' })
  await expect(confirmar).toContainText('pode ter enviado')
  expect(propostas[0]).toMatchObject({ sessionId: sid, chatId: conversa.id, tarefaMessageId: tarefa, texto, itens: [{ messageId: origem.id, artifactId: arquivo }] })
  expect(runs).toHaveLength(1)
  await confirmar.getByRole('button', { name: 'Cancelar' }).click()
  await retomar.click()
  await selecionar.getByRole('button', { name: /anterior\.pdf/ }).click()
  await confirmar.getByRole('button', { name: 'Reenviar originais' }).click()
  await expect.poll(() => runs.length).toBe(2)
  expect(runs[1].originais).toEqual({ proposta: 'proposta-sintetica' })
  expect(uploads).toBe(1)
  await expect(page.getByText(texto, { exact: true })).toHaveCount(1)
  const chipOrigem = page.locator(`[data-message-id="${origem.id}"]`)
  await expect(chipOrigem).toContainText('Há tentativa em outra mensagem')
  // O SSE acima é simulado; o transcript também é uma fixture explícita para
  // testar apenas a projeção durável após reload, sem alegar envio real.
  const detalhes = { tarefaMessageId: tarefa, textoHash: createHash('sha256').update(texto).digest('hex'), destinoHash: 'a'.repeat(64),
    fontes: [{ messageId: origem.id, artifactId: arquivo, sha256: origem.attachments[0].sha256, formato: 'pdf' }] }
  await expect.poll(async () => {
    const resposta = await request.get(`${base}/api/sessions/${sid}`, { headers }); const atual = (await resposta.json()).session
    return atual.chats[0].messages.some((m: { role: string; content: string }) => m.role === 'assistant' && m.content === 'Resposta simulada.')
  }).toBe(true)
  for (const [i, estado] of ['envio-possivel', 'concluido'].entries()) appendFileSync(join(data, 'projects', sessao.slug, `${sid}.jsonl`), `${JSON.stringify({ type: 'agir_event', chatId: conversa.id, uuid: `run-anterior-2:${i + 1}`, timestamp: Date.now(), sequence: i + 1,
    message: { version: 1, runId: 'run-anterior-2', escopo: 'fixture', alvo: { providerId: 'simulado', modelId: 'modelo' }, evento: { tipo: 'originais', estado, detalhes } } })}\n`)
  await page.reload()
  await expect(page.locator(`[data-message-id="${origem.id}"]`)).toContainText('Há tentativa em outra mensagem', { timeout: 30_000 })
  await expect(page.locator(`[data-message-id="${tarefa}"]`).getByRole('list', { name: 'Resultados de anexos originais' })).toContainText('original enviado ao modelo')
})
