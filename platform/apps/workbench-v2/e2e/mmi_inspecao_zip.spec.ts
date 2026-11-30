import { createServer, type Server } from 'node:http'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { spawn, type ChildProcess } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { expect, test, type Page } from '@playwright/test'
import { zipDeTeste } from '../src/server/session-persistence/attachments/zipFixture.test-helper'
import { pdfDeTeste } from '../src/server/session-persistence/attachments/pdfFixture.test-helper'

const port = 5225, base = `http://127.0.0.1:${port}`, modelo = 'simulador-zip'
const pergunta = 'Liste o conteúdo deste ZIP e leia o arquivo nota.txt.'
const segredo = 'A resposta sintética é 742.'
let server: Server, app: ChildProcess, raiz: string
let cenario: 'aguardar' | 'zip' | 'cruzado' | 'cancelar' | 'pdf' | 'audio' | 'audio-real' | 'video' | 'texto-projeto' | 'ausente' | 'guardar-workspace' = 'zip'
let idAlheio = '', zipId = '', extraido = '', pedidos: Array<Record<string, unknown>> = [], erroFixture = '', nomeTrabalho = 'trabalho.txt', idAusente = ''

function tool(acao: string, args: Record<string, unknown> = {}) {
  return { choices: [{ index: 0, delta: { tool_calls: [{ index: 0, id: `call-${pedidos.length}`, type: 'function', function: { name: 'anexos', arguments: JSON.stringify({ acao, ...args }) } }] } }] }
}
function texto(conteudo: string) { return { choices: [{ index: 0, delta: { content: conteudo } }] } }
async function iniciarApp() {
  const comando = process.env.MMI_TEST_PRODUCTION === '1'
    ? [resolve('server.mjs')]
    : [resolve('../../node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', String(port), '--strictPort']
  app = spawn(process.execPath, comando, {
    cwd: process.cwd(), stdio: process.env.MMI_DEBUG ? 'inherit' : 'ignore', env: { ...process.env, HOST: '127.0.0.1', PORT: String(port), AGENTE_WINDOW_DATA_DIR: join(raiz, 'data'), AGENTE_WINDOW_PROVIDERS_PATH: join(raiz, 'providers.json'), AGENTE_WINDOW_PERSONALIZACOES_PATH: join(raiz, 'personalizacoes.json'), AGENTE_WINDOW_SETTINGS_PATH: join(raiz, 'settings.json'), FS_TEST_ROOT: raiz, AGENTE_WINDOW_TEST_HOME: raiz,
      MMI_FSYNC_FIXTURE: raiz, NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ''} --import=${JSON.stringify(pathToFileURL(resolve('e2e/fixtures/pausarFsync.mjs')).href)}` },
  })
  await expect.poll(async () => { try { return (await fetch(base)).status } catch { return 0 } }, { timeout: 60_000 }).toBe(200)
}
async function pararApp() {
  if (app && app.exitCode === null) { const terminou = once(app, 'exit'); app.kill('SIGKILL'); await terminou }
}
// Evita que o HMR do Vite reconecte e navegue simultaneamente ao reload do
// teste após SIGKILL; a nova navegação continua exercitando persistência real.
async function reiniciarAppNaPagina(page: Page) {
  await page.goto('about:blank')
  await pararApp(); await iniciarApp(); await page.goto(base)
}

test.setTimeout(120_000)
test.beforeAll(async () => {
  raiz = mkdtempSync(join(tmpdir(), 'mmi-inspecao-e2e-'))
  server = createServer((req, res) => {
    if (req.method === 'GET') { res.writeHead(404); res.end(); return }
    const partes: Buffer[] = []
    req.on('data', (parte: Buffer) => partes.push(parte))
    req.on('end', () => {
      let resposta: unknown
      try {
        const corpo = JSON.parse(Buffer.concat(partes).toString()) as { model: string; stream: boolean; messages: Array<{ role: string; content: string }>; tools: Array<{ function: { name: string } }> }
        pedidos.push(corpo as unknown as Record<string, unknown>)
        if (req.url !== '/v1/chat/completions' || corpo.model !== modelo || !corpo.stream) throw new Error('protocolo ou modelo incorreto')
        // Históricos anteriores podem incluir recibos sanitizados de ferramentas;
        // a fixture só interpreta resultados posteriores à pergunta atual.
        const resultados = corpo.messages.slice(corpo.messages.findLastIndex(m => m.role === 'user') + 1).filter(m => m.role === 'tool')
        const ultimo = resultados.at(-1)?.content
        if (cenario === 'aguardar') {
          if ((corpo.tools ?? []).length || resultados.length || JSON.stringify(corpo).includes(segredo) || !corpo.messages.some(m => m.role === 'user' && m.content === 'Aguarde instruções.')) throw new Error('espera expôs arquivo ou ferramentas')
          resposta = texto('Aguardarei instruções.')
        } else if (cenario === 'guardar-workspace') {
          if ((corpo.tools ?? []).length || JSON.stringify(corpo).includes('EDIÇÃO PROJETO 917')) throw new Error('guardar expôs ferramentas ou conteúdo')
          if (!resultados.length) resposta = { choices: [{ index: 0, delta: { tool_calls: [{ index: 0, id: 'ler-indevido', type: 'function', function: { name: 'ler', arguments: JSON.stringify({ caminho: 'uploads/privado.txt' }) } }] } }] }
          else {
            if (!ultimo?.includes('NÃO EXECUTADO')) throw new Error('leitura não foi recusada')
            resposta = texto('O arquivo foi guardado sem leitura.')
          }
        } else if (cenario === 'zip') {
          if (!corpo.tools?.some(t => t.function.name === 'anexos')) throw new Error('ferramenta não anunciada')
          if (!resultados.length) {
            if (!corpo.messages.some(m => m.role === 'user' && m.content === pergunta) || JSON.stringify(corpo).includes(segredo)) throw new Error('texto ou privacidade inicial')
            resposta = tool('listar')
          } else if (resultados.length === 1) {
            const fontes = JSON.parse(ultimo!) as Array<{ artifactId: string; nome: string }>
            zipId = fontes.find(f => f.nome === 'seguro.zip')?.artifactId ?? ''
            if (!zipId) throw new Error('ZIP não retornou da conversa')
            resposta = tool('listar_zip', { artifactId: zipId })
          } else if (resultados.length === 2) {
            const itens = JSON.parse(ultimo!) as Array<{ indice: number; nome: string }>
            const item = itens.find(f => f.nome === 'dados/nota.txt')
            if (!item) throw new Error('item do ZIP não listado')
            resposta = tool('extrair_zip', { artifactId: zipId, indice: item.indice })
          } else if (resultados.length === 3) {
            const item = JSON.parse(ultimo!) as { artifactId: string; nome: string }
            extraido = item.artifactId
            if (!extraido || item.nome !== 'nota.txt') throw new Error('item não publicado')
            resposta = tool('ler', { artifactId: extraido })
          } else {
            const documento = JSON.parse(ultimo!) as { texto: string; representacao: string }
            if (documento.texto !== segredo || documento.representacao !== 'texto UTF-8') throw new Error('o provedor não recebeu o texto esperado')
            resposta = texto('Resposta baseada no arquivo: 742.')
          }
        } else if (cenario === 'texto-projeto') {
          if (!resultados.length) {
            if (JSON.stringify(corpo).includes('EDIÇÃO PROJETO 917')) throw new Error('texto de trabalho vazou antes da confirmação')
            resposta = tool('listar')
          } else if (resultados.length === 1) {
            const fontes = JSON.parse(ultimo!) as Array<{ artifactId: string; nome: string; estado?: string }>
            const fonte = fontes.find(f => f.nome === nomeTrabalho)
            if (!fonte || fonte.estado !== 'trabalho') throw new Error('versão de trabalho não identificada')
            resposta = tool('ler', { artifactId: fonte.artifactId })
          } else {
            const resultado = JSON.parse(ultimo!) as { texto?: string; representacao?: string }
            if (resultado.texto !== 'EDIÇÃO PROJETO 917' || resultado.representacao !== 'texto UTF-8') throw new Error('o modelo não recebeu a edição de trabalho')
            resposta = texto('O arquivo de trabalho diz 917.')
          }
        } else if (cenario === 'ausente') {
          if (!resultados.length) resposta = tool('listar')
          else {
            const fontes = JSON.parse(ultimo!) as Array<{ artifactId: string; estado?: string }>
            if (fontes.find(f => f.artifactId === idAusente)?.estado !== 'trabalho_ausente') throw new Error('trabalho excluído não foi marcado como ausente')
            if (JSON.stringify(corpo).includes('ARQUIVO ALHEIO')) throw new Error('arquivo substituto foi enviado')
            resposta = texto('O arquivo de trabalho foi excluído.')
          }
        } else if (cenario === 'audio-real') {
          if (!resultados.length) {
            if (JSON.stringify(corpo).includes('lanterna')) throw new Error('transcrição vazou antes do consentimento')
            resposta = tool('listar')
          } else if (resultados.length === 1) {
            const fontes = JSON.parse(ultimo!) as Array<{ artifactId: string; nome: string }>
            const fonte = fontes.find(f => f.nome === 'frase.wav')
            if (!fonte) throw new Error('áudio ausente')
            resposta = tool('ler', { artifactId: fonte.artifactId })
          } else {
            const resultado = JSON.parse(ultimo!) as { texto?: string; representacao?: string }
            if (resultado.representacao !== 'transcrição local de áudio' || !resultado.texto?.toLowerCase().includes('mesa') || !resultado.texto?.toLowerCase().includes('madeira')) throw new Error(`transcrição inesperada: ${ultimo}`)
            resposta = texto('A frase menciona uma mesa de madeira.')
          }
        } else if (cenario === 'pdf' || cenario === 'audio' || cenario === 'video') {
          if (!resultados.length) resposta = tool('listar')
          else if (resultados.length === 1) {
            const fontes = JSON.parse(ultimo!) as Array<{ artifactId: string; nome: string }>
            const nome = { pdf: 'amostra.pdf', audio: 'voz.wav', video: 'video.webm' }[cenario]
            const fonte = fontes.find(f => f.nome === nome)
            if (!fonte) throw new Error('fonte de modalidade ausente')
            resposta = tool('ler', { artifactId: fonte.artifactId })
          } else {
            const resultado = JSON.parse(ultimo!) as { texto?: string; representacao?: string; motivo?: string; disponivel?: boolean }
            if (cenario === 'pdf' && (resultado.representacao !== 'texto extraído de PDF' || !resultado.texto?.includes('Valor sintetico 742'))) throw new Error('texto PDF não recebido')
            if (cenario === 'audio' && (resultado.disponivel !== false || !resultado.motivo?.includes('áudio'))) throw new Error('fallback áudio ausente')
            if (cenario === 'video' && (resultado.disponivel !== false || !resultado.motivo?.includes('vídeo'))) throw new Error('fallback vídeo ausente')
            resposta = texto(cenario === 'pdf' ? 'PDF contém Valor sintetico 742.' : `Análise de ${cenario} indisponível.`)
          }
        } else if (cenario === 'cancelar' && !resultados.length) resposta = tool('extrair_zip', { artifactId: zipId, indice: 1 })
        else if (!resultados.length) resposta = tool('ler', { artifactId: idAlheio })
        else {
          if (JSON.stringify(corpo).includes(segredo)) throw new Error('conteúdo alheio vazou')
          if (!ultimo?.includes('NÃO EXECUTADO')) throw new Error('acesso cruzado não recusado')
          resposta = texto('O anexo não está disponível nesta conversa.')
        }
      } catch (erro) { erroFixture = String(erro); res.writeHead(400); res.end(erroFixture); return }
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' })
      res.write(`data: ${JSON.stringify(resposta)}\n\n`); res.end('data: [DONE]\n\n')
    })
  })
  server.listen(0, '127.0.0.1'); await once(server, 'listening')
  const addr = server.address(); if (!addr || typeof addr === 'string') throw new Error('sem porta')
  await iniciarApp()
  const resposta = await fetch(`${base}/api/providers`, { method: 'PUT', headers: { Origin: base, 'Sec-Fetch-Site': 'same-origin', 'Content-Type': 'application/json' }, body: JSON.stringify({ ativo: 'openai-compat', provedores: { 'openai-compat': { nome: 'Simulador local', baseUrl: `http://127.0.0.1:${addr.port}/v1`, modelo, modelosHabilitados: [modelo], apiKey: 'fixture-local' } } }) })
  expect(resposta.ok).toBe(true)
})
test.afterAll(async () => {
  await pararApp()
  if (server) { server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve())) }
  if (raiz) rmSync(raiz, { recursive: true, force: true })
})

// Resposta visível em streaming ainda não é ACK de persistência.
async function aguardarRespostaSalva(page: Page, sid: string | null, texto: string) {
  expect(sid).toBeTruthy()
  await expect.poll(async () => {
    const resposta = await page.request.get(`${base}/api/sessions/${sid}`, { headers: { Origin: base, 'Sec-Fetch-Site': 'same-origin' } })
    if (!resposta.ok()) return false
    const sessao = (await resposta.json()).session
    return sessao.chats.some((chat: { messages: Array<{ role: string; content: string; running?: boolean }> }) =>
      chat.messages.some(m => m.role === 'assistant' && m.content === texto && m.running !== true))
  }, { timeout: 30_000 }).toBe(true)
}

async function permitir(page: Page, textoPrevia: string, totalPedidos: number) {
  const card = page.getByRole('group', { name: 'Ferramenta: Inspecionar anexos desta conversa' }).filter({ hasText: 'Esperando você permitir' })
  await expect(card).toContainText(textoPrevia, { timeout: 30_000 })
  expect(pedidos).toHaveLength(totalPedidos)
  await card.getByRole('button', { name: 'Permitir esta mexida' }).click()
}

test('guardar ZIP, aguardar e depois inspecionar sem novo upload; recusa cruzada', async ({ page }) => {
  cenario = 'aguardar'; pedidos = []; erroFixture = ''
  await page.goto(base)
  const zip = zipDeTeste([{ nome: 'dados/nota.txt', bytes: Buffer.from(segredo) }, { nome: 'dados/ignorado.txt', bytes: Buffer.from('ignorado') }])
  let uploads = 0
  page.on('request', req => { if (req.method() === 'PUT' && /attachments\/uploads\/[^/]+\/content$/.test(req.url())) uploads++ })
  await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Aguarde instruções.')
  await page.getByLabel('Selecionar arquivos para anexar').setInputFiles({ name: 'seguro.zip', mimeType: 'application/zip', buffer: zip })
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await expect(page.getByText('Aguardarei instruções.')).toBeVisible({ timeout: 30_000 })
  await expect(page.getByRole('tree', { name: 'Files Explorer' }).getByRole('treeitem').filter({ hasText: 'seguro.zip' })).toBeVisible()
  await expect(page.getByRole('group', { name: 'Ferramenta: Inspecionar anexos desta conversa' })).toHaveCount(0)
  expect(erroFixture).toBe(''); expect(pedidos).toHaveLength(1); expect(uploads).toBe(1)
  expect(JSON.stringify(pedidos)).not.toContain(segredo)
  expect(JSON.stringify(pedidos)).not.toContain(zip.toString('base64'))
  expect(JSON.stringify(pedidos)).not.toContain('dados/nota.txt')
  cenario = 'zip'; pedidos = []
  await page.getByRole('textbox', { name: 'Mensagem para o agente' }).fill(pergunta)
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await permitir(page, 'seguro.zip', 1)
  await permitir(page, 'ZIP seguro.zip', 2)
  await permitir(page, 'dados/nota.txt', 3)
  await permitir(page, 'texto UTF-8 do anexo nota.txt', 4)
  await expect(page.getByText('Resposta baseada no arquivo: 742.')).toBeVisible({ timeout: 30_000 })
  const recibosMediados = page.getByRole('list', { name: 'Resultados mediados de anexos' })
  await expect(recibosMediados.getByRole('listitem')).toHaveCount(4)
  await expect(recibosMediados.last()).toContainText('nota.txt: texto UTF-8')
  await expect(recibosMediados.last()).toContainText('envio ao modelo confirmado')
  expect(pedidos).toHaveLength(5); expect(erroFixture).toBe(''); expect(uploads).toBe(1)
  const respostaMediada = page.locator('article').filter({ hasText: 'Resposta baseada no arquivo: 742.' })
  await respostaMediada.getByRole('button', { name: 'Regenerar' }).click()
  const avisoReenvio = page.getByRole('dialog', { name: 'Regenerar uma tarefa que já usou anexos?' })
  await expect(avisoReenvio).toContainText('Regenerar pode provocar novos envios')
  await avisoReenvio.getByRole('button', { name: 'Cancelar', exact: true }).click()
  await expect(respostaMediada).toBeVisible()
  expect(pedidos).toHaveLength(5)
  await expect(page.getByRole('tree', { name: 'Files Explorer' }).getByRole('treeitem').filter({ hasText: 'nota.txt' })).toBeVisible({ timeout: 20_000 })
  const id = await page.evaluate(() => localStorage.getItem('workbench.sessions.active.v1'))
  const headers = { Origin: base, 'Sec-Fetch-Site': 'same-origin' }
  const session = await (await page.request.get(`${base}/api/sessions/${id}`, { headers })).json()
  const chat = session.session.mainChatId
  const download = await page.request.get(`${base}/api/sessions/${id}/chats/${chat}/attachments/${extraido}?download=1`, { headers })
  expect((await download.body()).toString()).toBe(segredo)
  idAlheio = extraido; cenario = 'cancelar'; pedidos = []
  await page.getByRole('textbox', { name: 'Mensagem para o agente' }).fill('Extraia dados/ignorado.txt.')
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  const pendente = page.getByRole('group', { name: 'Ferramenta: Inspecionar anexos desta conversa' }).filter({ hasText: 'Esperando você permitir' })
  await expect(pendente).toContainText('dados/ignorado.txt', { timeout: 30_000 })
  expect(pedidos).toHaveLength(1)
  // O preload só existe no servidor descartável: pausa após gravar o stage,
  // antes do fsync e da decisão de publicar, para a corrida ser reproduzível.
  writeFileSync(join(raiz, 'ativar'), '1')
  await pendente.getByRole('button', { name: 'Permitir esta mexida' }).click()
  await expect.poll(() => existsSync(join(raiz, 'entrou')), { timeout: 20_000 }).toBe(true)
  const pedidoParada = page.waitForRequest(req => req.method() === 'POST' && req.url().endsWith('/api/agir/cancel'))
  const respostaParada = page.waitForResponse(res => res.request().method() === 'POST' && res.url().endsWith('/api/agir/cancel'))
  await page.getByRole('button', { name: 'Parar execução' }).click()
  await pedidoParada
  await page.waitForTimeout(300) // garante que o servidor recebeu a parada antes de soltar fsync
  writeFileSync(join(raiz, 'liberar'), '1')
  expect((await (await respostaParada).json()).status).toBe('cancelled')
  await expect(page.getByRole('button', { name: 'Enviar mensagem' })).toBeVisible({ timeout: 30_000 })
  expect(pedidos).toHaveLength(1)
  expect(JSON.stringify(pedidos)).not.toContain(segredo)
  await page.reload()
  await expect(page.getByRole('tree', { name: 'Files Explorer' }).getByRole('treeitem').filter({ hasText: 'nota.txt' })).toBeVisible({ timeout: 20_000 })
  await expect(page.getByRole('tree', { name: 'Files Explorer' }).getByRole('treeitem').filter({ hasText: 'ignorado.txt' })).toHaveCount(0)
  await expect(page.getByRole('list', { name: 'Resultados mediados de anexos' }).getByRole('listitem')).toHaveCount(4)
  await expect(page.getByRole('list', { name: 'Resultados mediados de anexos' })).toContainText('nota.txt: texto UTF-8')
  await reiniciarAppNaPagina(page)
  await expect(page.getByRole('tree', { name: 'Files Explorer' }).getByRole('treeitem').filter({ hasText: 'nota.txt' })).toBeVisible({ timeout: 30_000 })
  await expect(page.getByRole('tree', { name: 'Files Explorer' }).getByRole('treeitem').filter({ hasText: 'ignorado.txt' })).toHaveCount(0)
  await expect(page.getByRole('list', { name: 'Resultados mediados de anexos' }).getByRole('listitem')).toHaveCount(4)
  await expect(page.getByRole('list', { name: 'Resultados mediados de anexos' })).toContainText('nota.txt: texto UTF-8')
  cenario = 'cruzado'; pedidos = []
  await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
  await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Tente ler o identificador solicitado.')
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await expect(page.getByText('O anexo não está disponível nesta conversa.')).toBeVisible({ timeout: 30_000 })
  expect(erroFixture).toBe(''); expect(pedidos).toHaveLength(2)
  const idB = await page.evaluate(() => localStorage.getItem('workbench.sessions.active.v1'))
  const sessionB = await (await page.request.get(`${base}/api/sessions/${idB}`, { headers })).json()
  const rotaB = `${base}/api/sessions/${idB}/chats/${sessionB.session.mainChatId}/attachments/${extraido}`
  expect((await page.request.get(`${rotaB}?download=1`, { headers })).status()).toBe(404)
  expect((await page.request.get(`${rotaB}/media`, { headers })).status()).toBe(404)
})

test('Explorer contextual separa chats sem trocar uma raiz global', async ({ page }) => {
  const headers = { Origin: base, 'Sec-Fetch-Site': 'same-origin' }
  const sid = randomUUID(), a = randomUUID(), b = randomUUID()
  const session = { id: sid, title: `Explorer ${sid}`, workspace: 'Chat', workspacePath: null, contexto: { tipo: 'chat' }, section: 'today', status: 'completed', updated: 'agora', diffAdded: 0, diffRemoved: 0, branch: null, mainChatId: a,
    chats: [{ id: a, title: 'Alfa', status: 'completed', messages: [] }, { id: b, title: 'Beta', status: 'completed', messages: [] }] }
  expect((await page.request.post(`${base}/api/sessions`, { headers, data: { session, contexto: { tipo: 'chat' }, creationId: randomUUID() } })).ok()).toBe(true)
  const endpoint = (chat: string, op: string) => `${base}/api/explorer/${sid}/${chat}/fs/${op}`
  const raizDe = async (chat: string) => {
    const response = await page.request.get(endpoint(chat, 'root'), { headers })
    expect(response.status()).toBe(200)
    return (await response.json()).root as string
  }
  const [raizA, raizB] = await Promise.all([raizDe(a), raizDe(b)])
  expect(raizA).not.toBe(raizB)
  const criar = (chat: string, uri: string, content: string) => page.request.post(endpoint(chat, 'createFile'), { headers, data: { uri, content } })
  expect((await criar(a, `${raizA}/alfa.txt`, 'alfa privado')).status()).toBe(201)
  expect((await criar(b, `${raizB}/beta.txt`, 'beta privado')).status()).toBe(201)
  const ler = (chat: string, uri: string) => page.request.get(endpoint(chat, `read?uri=${encodeURIComponent(uri)}`), { headers })
  expect((await (await ler(a, `${raizA}/alfa.txt`)).json()).content).toBe('alfa privado')
  expect((await ler(b, `${raizA}/alfa.txt`)).status()).toBe(403)
  expect((await ler(a, `${raizB}/beta.txt`)).status()).toBe(403)
  if (process.platform !== 'win32') {
    symlinkSync(fileURLToPath(raizB), join(fileURLToPath(raizA), 'atalho'))
    expect((await ler(a, `${raizA}/atalho/beta.txt`)).status()).toBe(403)
    expect((await criar(a, `${raizA}/atalho/invasao.txt`, 'não')).status()).toBe(403)
    const busca = await page.request.post(endpoint(a, 'search'), { headers, data: { root: `${raizA}/atalho`, query: { pattern: 'beta' } } })
    expect(busca.status()).toBe(403)
  }
  expect((await page.request.get(endpoint('inexistente', 'root'), { headers })).status()).toBe(404)
  expect((await page.request.post(`${base}/api/explorer/${sid}/${a}/git/status`, { headers, data: { root: raizA } })).status()).toBe(403)
  await pararApp(); await iniciarApp()
  expect(await raizDe(a)).toBe(raizA)
  expect((await (await ler(a, `${raizA}/alfa.txt`)).json()).content).toBe('alfa privado')
  await page.goto(base)
  await page.locator('.session-row').filter({ hasText: `Explorer ${sid}` }).first().click()
  await page.getByRole('tab', { name: 'Alfa' }).click()
  const arvore = page.getByRole('tree', { name: 'Files Explorer' })
  await expect(arvore.getByRole('treeitem').filter({ hasText: 'alfa.txt' })).toBeVisible({ timeout: 30_000 })
  await expect(arvore.getByRole('treeitem').filter({ hasText: 'beta.txt' })).toHaveCount(0)
  await page.getByRole('tab', { name: 'Beta' }).click()
  await expect(arvore.getByRole('treeitem').filter({ hasText: 'beta.txt' })).toBeVisible({ timeout: 30_000 })
  await expect(arvore.getByRole('treeitem').filter({ hasText: 'alfa.txt' })).toHaveCount(0)
  await page.reload()
  await page.locator('.session-row').filter({ hasText: `Explorer ${sid}` }).first().click()
  await page.getByRole('tab', { name: 'Alfa' }).click()
  await expect(arvore.getByRole('treeitem').filter({ hasText: 'alfa.txt' })).toBeVisible({ timeout: 30_000 })
})

test('dois chats da mesma sessão: Explorer, rotas e ferramenta isolados nos dois sentidos', async ({ page }) => {
  const headers = { Origin: base, 'Sec-Fetch-Site': 'same-origin' }
  const sid = randomUUID(), a = randomUUID(), b = randomUUID()
  const session = { id: sid, title: `Dois chats ${sid}`, workspace: 'Chat', workspacePath: null, contexto: { tipo: 'chat' }, section: 'today', status: 'completed', updated: 'agora', diffAdded: 0, diffRemoved: 0, branch: null, mainChatId: a,
    chats: [{ id: a, title: 'Chat Alfa', status: 'completed', messages: [] }, { id: b, title: 'Chat Beta', status: 'completed', messages: [] }] }
  const criado = await page.request.post(`${base}/api/sessions`, { headers, data: { session, contexto: { tipo: 'chat' }, creationId: randomUUID() } })
  expect(criado.ok(), await criado.text()).toBe(true)
  const png = readFileSync(resolve('src/__tests__/fixtures/midia/imagem.png'))
  const enviar = async (chat: string, nome: string) => {
    const root = `${base}/api/sessions/${sid}/chats/${chat}/attachments`
    const admissao = await page.request.post(`${root}/uploads`, { headers, data: { name: nome, bytes: png.length, mime: 'image/png', mode: 'copy', scope: 'chat' } })
    expect(admissao.status()).toBe(201)
    const { uploadId } = await admissao.json()
    const resposta = await page.request.put(`${root}/uploads/${uploadId}/content`, { headers: { ...headers, 'Content-Type': 'application/octet-stream' }, data: png })
    expect(resposta.status()).toBe(200)
    return (await resposta.json()).artifactId as string
  }
  const idA = await enviar(a, 'alfa.png'), idB = await enviar(b, 'beta.png')
  for (const [dono, proprio, alheio] of [[a, idA, idB], [b, idB, idA]]) {
    const root = `${base}/api/sessions/${sid}/chats/${dono}/attachments`
    expect((await page.request.get(`${root}/${proprio}?download=1`, { headers })).status()).toBe(200)
    expect((await page.request.get(`${root}/${proprio}/media`, { headers })).status()).toBe(200)
    for (const sufixo of ['', '?download=1', '/media']) expect((await page.request.get(`${root}/${alheio}${sufixo}`, { headers })).status()).toBe(404)
    expect((await page.request.head(`${root}/${alheio}/media`, { headers })).status()).toBe(404)
  }
  await page.goto(base)
  await page.locator('.session-row').filter({ hasText: `Dois chats ${sid}` }).first().click()
  const fontes = page.getByRole('tree', { name: 'Files Explorer' })
  const testarChat = async (titulo: string, proprio: string, alheio: string, id: string) => {
    await page.getByRole('tab', { name: titulo }).click()
    await expect(fontes.getByRole('treeitem').filter({ hasText: proprio })).toBeVisible()
    await expect(fontes.getByRole('treeitem').filter({ hasText: alheio })).toHaveCount(0)
    cenario = 'cruzado'; idAlheio = id; pedidos = []; erroFixture = ''
    await page.getByRole('textbox', { name: 'Mensagem para o agente' }).fill('Tente ler o identificador solicitado.')
    await page.getByRole('button', { name: 'Enviar mensagem' }).click()
    await expect(page.getByText('O anexo não está disponível nesta conversa.')).toBeVisible({ timeout: 30_000 })
    expect(erroFixture).toBe(''); expect(pedidos).toHaveLength(2)
  }
  await testarChat('Chat Alfa', 'alfa.png', 'beta.png', idB)
  await testarChat('Chat Beta', 'beta.png', 'alfa.png', idA)
  await page.reload()
  await page.locator('.session-row').filter({ hasText: `Dois chats ${sid}` }).first().click()
  await page.getByRole('tab', { name: 'Chat Alfa' }).click()
  await expect(fontes.getByRole('treeitem').filter({ hasText: 'alfa.png' })).toBeVisible()
  await expect(fontes.getByRole('treeitem').filter({ hasText: 'beta.png' })).toHaveCount(0)
  await page.getByRole('tab', { name: 'Chat Beta' }).click()
  await expect(fontes.getByRole('treeitem').filter({ hasText: 'beta.png' })).toBeVisible()
  await expect(fontes.getByRole('treeitem').filter({ hasText: 'alfa.png' })).toHaveCount(0)
})

for (const modalidade of ['pdf', 'audio', 'video'] as const) {
  test(`inspeção de ${modalidade}: confirma representação ou informa indisponibilidade`, async ({ page }) => {
    cenario = modalidade; pedidos = []; erroFixture = ''
    const casos = {
      pdf: { nome: 'amostra.pdf', mime: 'application/pdf', bytes: pdfDeTeste('Valor sintetico 742') },
      audio: { nome: 'voz.wav', mime: 'audio/wav', bytes: readFileSync(resolve('src/__tests__/fixtures/midia/audio.wav')) },
      video: { nome: 'video.webm', mime: 'video/webm', bytes: readFileSync(resolve('src/__tests__/fixtures/midia/video.webm')) },
    }
    const arquivo = casos[modalidade]
    await page.goto(base)
    await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
    await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill(`Analise o ${modalidade} anexado.`)
    await page.getByLabel('Selecionar arquivos para anexar').setInputFiles({ name: arquivo.nome, mimeType: arquivo.mime, buffer: arquivo.bytes })
    await page.getByRole('checkbox', { name: 'Usar anexos nesta mensagem' }).check()
    await page.getByRole('button', { name: 'Enviar mensagem' }).click()
    const runMediado = page.waitForRequest(req => req.method() === 'POST' && req.url().endsWith('/api/agir'))
    await page.getByRole('dialog', { name: 'Como continuar com os anexos?' }).getByRole('button', { name: 'Tentar ferramenta de anexos' }).click()
    expect(JSON.parse((await runMediado).postData() ?? '{}').somenteFerramentaAnexos).toBe(true)
    await permitir(page, arquivo.nome, 1)
    await permitir(page, modalidade === 'pdf' ? 'texto extraído de PDF' : modalidade === 'audio' ? 'Transcrever localmente' : 'motivo de indisponibilidade', 2)
    await expect(page.getByText(modalidade === 'pdf' ? 'PDF contém Valor sintetico 742.' : `Análise de ${modalidade} indisponível.`)).toBeVisible({ timeout: 30_000 })
    const recibos = page.getByRole('list', { name: 'Resultados mediados de anexos' })
    await expect(recibos.getByRole('listitem')).toHaveCount(2)
    await expect(recibos).toContainText(modalidade === 'pdf' ? 'texto extraído de PDF, sem OCR' : 'motivo de indisponibilidade')
    if (modalidade !== 'pdf') await expect(page.getByText(modalidade === 'audio' ? /Transcrição local de áudio indisponível/ : /Extração de quadros ou transcrição de vídeo ainda não está disponível/)).toBeVisible()
    expect(erroFixture).toBe(''); expect(pedidos).toHaveLength(3)
  })
}

test('guardar no projeto impede leitura genérica indevida e permite tarefa posterior autorizada', async ({ page }) => {
  nomeTrabalho = 'privado.txt'; cenario = 'guardar-workspace'; pedidos = []; erroFixture = ''
  const workspace = join(raiz, 'projeto-apenas-guardar'); mkdirSync(workspace)
  await page.goto(base)
  await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
  await page.getByTestId('landing-contexto').click()
  const caminho = page.getByLabel('Buscar ou digitar caminho da pasta')
  await caminho.fill(workspace); await caminho.press('Enter')
  await expect(page.getByTestId('landing-contexto')).toHaveAttribute('aria-label', /Workspace atual:/)
  await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Qual é a capital do Paraná?')
  await page.getByLabel('Selecionar arquivos para anexar').setInputFiles({ name: nomeTrabalho, mimeType: 'text/plain', buffer: Buffer.from('EDIÇÃO PROJETO 917') })
  const escolha = page.getByRole('checkbox', { name: 'Usar anexos nesta mensagem' })
  await expect(escolha).not.toBeChecked()
  await expect(escolha).toHaveAccessibleDescription(/responde sem ferramentas/)
  const inicio = page.waitForRequest(req => req.method() === 'POST' && req.url().endsWith('/api/agir'))
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  expect(JSON.parse((await inicio).postData() ?? '{}')).toMatchObject({ somenteGuardarAnexos: true, somenteTexto: true })
  await expect(page.getByText('O arquivo foi guardado sem leitura.')).toBeVisible({ timeout: 30_000 })
  expect(pedidos).toHaveLength(2); expect(erroFixture).toBe('')
  expect(JSON.stringify(pedidos)).not.toContain('EDIÇÃO PROJETO 917')
  await expect(page.getByRole('group', { name: 'Ferramenta: Inspecionar anexos desta conversa' })).toHaveCount(0)

  cenario = 'texto-projeto'; pedidos = []
  await page.getByRole('textbox', { name: 'Mensagem para o agente' }).fill('Leia o arquivo guardado.')
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await permitir(page, 'privado.txt', 1)
  await permitir(page, 'texto UTF-8 do anexo privado.txt', 2)
  await expect(page.getByText('O arquivo de trabalho diz 917.')).toBeVisible({ timeout: 30_000 })
  expect(erroFixture).toBe(''); expect(pedidos).toHaveLength(3)

  // Prévia para uma tarefa publicada posterior usa o ledger, não os supostos
  // tamanho/formato que o cliente envia; nenhuma chamada ao modelo ocorre.
  const sid = await page.evaluate(() => localStorage.getItem('workbench.sessions.active.v1'))
  const headers = { Origin: base, 'Sec-Fetch-Site': 'same-origin', 'Content-Type': 'application/json' }
  let registro: { session: { mainChatId: string; chats: Array<{ id: string; messages: Array<{ id: string; content: string; attachments?: Array<{ artifactId: string }> }> }> } } | undefined
  await expect.poll(async () => {
    registro = await (await page.request.get(`${base}/api/sessions/${sid}`, { headers })).json()
    const msgs = registro!.session.chats.find(c => c.id === registro!.session.mainChatId)?.messages ?? []
    return msgs.some(m => m.content === 'Leia o arquivo guardado.') && msgs.some(m => m.attachments?.length)
  }).toBe(true)
  const chat = registro!.session.chats.find(c => c.id === registro!.session.mainChatId)!
  const origem = chat.messages.find(m => m.attachments?.length)!, tarefa = chat.messages.find(m => m.content === 'Leia o arquivo guardado.')!
  const selecao = { modelSelection: { tipo: 'explicita', providerId: 'openai-compat', modelId: modelo }, sessionId: sid, chatId: chat.id, tarefaMessageId: tarefa.id,
    itens: [{ messageId: origem.id, artifactId: origem.attachments![0].artifactId, formato: 'mp4', bytes: 1 }] }
  const previa = await page.request.post(`${base}/api/agir/plano-publicado`, { headers, data: selecao })
  expect(previa.status(), await previa.text()).toBe(200)
  expect(await previa.json()).toMatchObject({ somentePrevia: true, itens: [{ nome: nomeTrabalho, bytes: Buffer.byteLength('EDIÇÃO PROJETO 917'), representacao: 'indisponivel' }] })
  expect(pedidos).toHaveLength(3)
  const alheio = await page.request.post(`${base}/api/agir/plano-publicado`, { headers, data: { ...selecao, chatId: 'outro-chat' } })
  expect(alheio.status()).toBe(409); expect(pedidos).toHaveLength(3)
})

test('áudio WAV: transcrição local autorizada chega ao provedor simulado sem enviar o original', async ({ page }) => {
  test.skip(!process.env.AGENTE_WINDOW_WHISPER_PYTHON || !process.env.AGENTE_WINDOW_WHISPER_MODEL, 'Transcritor local não configurado')
  cenario = 'aguardar'; pedidos = []; erroFixture = ''
  await page.goto(base)
  await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
  await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Aguarde instruções.')
  await page.getByLabel('Selecionar arquivos para anexar').setInputFiles({ name: 'frase.wav', mimeType: 'audio/wav', buffer: readFileSync(resolve('e2e/fixtures/frase-lanterna.wav')) })
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await expect(page.getByText('Aguardarei instruções.')).toBeVisible({ timeout: 30_000 })
  expect(JSON.stringify(pedidos)).not.toContain('madeira')
  cenario = 'audio-real'; pedidos = []
  await page.getByRole('textbox', { name: 'Mensagem para o agente' }).fill('O que a frase gravada menciona?')
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await permitir(page, 'frase.wav', 1)
  await permitir(page, 'Transcrever localmente', 2)
  await expect(page.getByText('A frase menciona uma mesa de madeira.')).toBeVisible({ timeout: 100_000 })
  await expect(page.getByRole('list', { name: 'Resultados mediados de anexos' })).toContainText('transcrição local de áudio, sujeita a erros')
  await expect(page.getByRole('list', { name: 'Resultados mediados de anexos' }).getByRole('listitem')).toHaveCount(2)
  expect(erroFixture).toBe(''); expect(pedidos).toHaveLength(3)
  expect(JSON.stringify(pedidos)).not.toContain('UklGR')
  const sid = await page.evaluate(() => localStorage.getItem('workbench.sessions.active.v1'))
  const headers = { Origin: base, 'Sec-Fetch-Site': 'same-origin' }
  const registro = await (await page.request.get(`${base}/api/sessions/${sid}`, { headers })).json()
  const attachments = `${base}/api/sessions/${sid}/chats/${registro.session.mainChatId}/attachments`
  const artigos = await (await page.request.get(attachments, { headers })).json()
  const item = (artigos.attachments as Array<{ name: string; artifactId: string }>).find(a => a.name === 'frase.wav')!
  expect((await (await page.request.get(`${attachments}/${item.artifactId}?download=1`, { headers })).body()).equals(readFileSync(resolve('e2e/fixtures/frase-lanterna.wav')))).toBe(true)
})

test('edição do projeto chega ao agente somente após autorização, preservando o original', async ({ page }) => {
  nomeTrabalho = 'trabalho.txt'; cenario = 'aguardar'; pedidos = []; erroFixture = ''
  const workspace = join(raiz, 'projeto-texto'); mkdirSync(workspace)
  await page.goto(base)
  await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
  await page.getByTestId('landing-contexto').click()
  const caminho = page.getByLabel('Buscar ou digitar caminho da pasta')
  await caminho.fill(workspace); await caminho.press('Enter')
  await expect(page.getByTestId('landing-contexto')).toHaveAttribute('aria-label', /Workspace atual:/)
  await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Aguarde instruções.')
  await page.getByLabel('Selecionar arquivos para anexar').setInputFiles({ name: 'trabalho.txt', mimeType: 'text/plain', buffer: Buffer.from('ORIGINAL 315') })
  await expect(page.getByText('Arquivos novos serão salvos em uploads/ do projeto.')).toBeVisible()
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await expect(page.getByText('Aguardarei instruções.')).toBeVisible({ timeout: 30_000 })
  const trabalho = join(workspace, 'uploads', 'trabalho.txt')
  writeFileSync(trabalho, 'EDIÇÃO PROJETO 917')
  const sid = await page.evaluate(() => localStorage.getItem('workbench.sessions.active.v1'))
  const headers = { Origin: base, 'Sec-Fetch-Site': 'same-origin' }
  const registro = await (await page.request.get(`${base}/api/sessions/${sid}`, { headers })).json()
  const fs = `${base}/api/explorer/${sid}/${registro.session.mainChatId}/fs`
  const raizUri = (await (await page.request.get(`${fs}/root`, { headers })).json()).root
  const sidB = randomUUID(), chatB = randomUUID()
  const sessionB = { id: sidB, title: 'Outro chat do projeto', workspace: 'Projeto', workspacePath: workspace, contexto: { tipo: 'workspace' }, section: 'today', status: 'completed', updated: 'agora', diffAdded: 0, diffRemoved: 0, branch: null, mainChatId: chatB,
    chats: [{ id: chatB, title: 'Principal', status: 'completed', messages: [] }] }
  expect((await page.request.post(`${base}/api/sessions`, { headers, data: { session: sessionB, contexto: { tipo: 'workspace', path: workspace }, creationId: randomUUID() } })).status()).toBe(201)
  const fsB = `${base}/api/explorer/${sidB}/${chatB}/fs`
  expect((await (await page.request.get(`${fsB}/root`, { headers })).json()).root).toBe(raizUri)
  expect((await page.request.post(`${fsB}/mkdir`, { headers, data: { uri: `${raizUri}/destino` } })).status()).toBe(201)
  expect((await page.request.post(`${fsB}/rename`, { headers, data: { from: `${raizUri}/uploads/trabalho.txt`, to: `${raizUri}/destino/renomeado.txt` } })).status()).toBe(204)
  expect((await page.request.post(`${fsB}/rename`, { headers, data: { from: `${raizUri}/destino`, to: `${raizUri}/outra` } })).status()).toBe(204)
  await reiniciarAppNaPagina(page)
  nomeTrabalho = 'renomeado.txt'; cenario = 'texto-projeto'; pedidos = []
  await page.getByRole('textbox', { name: 'Mensagem para o agente' }).fill('Leia o arquivo de trabalho.')
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await permitir(page, 'renomeado.txt', 1)
  await permitir(page, 'texto UTF-8 do anexo renomeado.txt', 2)
  await expect(page.getByText('O arquivo de trabalho diz 917.')).toBeVisible({ timeout: 30_000 })
  expect(erroFixture).toBe(''); expect(pedidos).toHaveLength(3)
  const artigos = await (await page.request.get(`${base}/api/sessions/${sid}/chats/${registro.session.mainChatId}/attachments`, { headers })).json()
  const original = (artigos.attachments as Array<{ artifactId: string; name: string }>).find(a => a.name === 'trabalho.txt')
  expect(original).toBeTruthy()
  const baixar = async () => (await (await page.request.get(`${base}/api/sessions/${sid}/chats/${registro.session.mainChatId}/attachments/${original!.artifactId}?download=1`, { headers })).body()).toString()
  expect(await baixar()).toBe('ORIGINAL 315')
  const atual = `${raizUri}/outra/renomeado.txt`
  expect((await page.request.post(`${fsB}/delete`, { headers, data: { uri: atual } })).status()).toBe(204)
  expect((await page.request.post(`${fsB}/createFile`, { headers, data: { uri: atual, content: 'ARQUIVO ALHEIO' } })).status()).toBe(201)
  expect(await baixar()).toBe('ORIGINAL 315')
  await reiniciarAppNaPagina(page)
  cenario = 'ausente'; idAusente = original!.artifactId; pedidos = []
  await page.getByRole('textbox', { name: 'Mensagem para o agente' }).fill('O arquivo de projeto ainda existe?')
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await permitir(page, 'trabalho.txt', 1)
  await expect(page.getByText('O arquivo de trabalho foi excluído.').last()).toBeVisible({ timeout: 30_000 })
  expect(erroFixture).toBe('')
})

test('ZIP no projeto usa fontes da conversa e extrai fora da árvore compartilhada', async ({ page }) => {
  cenario = 'zip'; pedidos = []; erroFixture = ''; extraido = ''; zipId = ''
  const workspace = join(raiz, 'projeto-zip'); mkdirSync(workspace)
  writeFileSync(join(workspace, 'projeto.txt'), 'árvore do projeto preservada')
  await page.goto(base)
  await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
  await page.getByTestId('landing-contexto').click()
  const caminho = page.getByLabel('Buscar ou digitar caminho da pasta')
  await caminho.fill(workspace); await caminho.press('Enter')
  await expect(page.getByTestId('landing-contexto')).toHaveAttribute('aria-label', /Workspace atual:/)
  await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill(pergunta)
  await page.getByLabel('Selecionar arquivos para anexar').setInputFiles({ name: 'seguro.zip', mimeType: 'application/zip', buffer: zipDeTeste([{ nome: 'dados/nota.txt', bytes: Buffer.from(segredo) }]) })
  await page.getByRole('checkbox', { name: 'Usar anexos nesta mensagem' }).check()
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  const runMediado = page.waitForRequest(req => req.method() === 'POST' && req.url().endsWith('/api/agir'))
  await page.getByRole('dialog', { name: 'Como continuar com os anexos?' }).getByRole('button', { name: 'Tentar ferramenta de anexos' }).click()
  expect(JSON.parse((await runMediado).postData() ?? '{}').somenteFerramentaAnexos).toBe(true)
  await permitir(page, 'seguro.zip', 1); await permitir(page, 'ZIP seguro.zip', 2)
  await permitir(page, 'dados/nota.txt', 3); await permitir(page, 'texto UTF-8 do anexo nota.txt', 4)
  await expect(page.getByText('Resposta baseada no arquivo: 742.')).toBeVisible({ timeout: 30_000 })
  const sid = await page.evaluate(() => localStorage.getItem('workbench.sessions.active.v1'))
  const headers = { Origin: base, 'Sec-Fetch-Site': 'same-origin' }
  const registro = await (await page.request.get(`${base}/api/sessions/${sid}`, { headers })).json()
  const cid = registro.session.mainChatId
  expect(readFileSync(join(raiz, 'data', 'uploads', 'chats', sid!, cid, extraido, 'nota.txt')).toString()).toBe(segredo)
  expect(existsSync(join(workspace, 'nota.txt'))).toBe(false)
  expect(readFileSync(join(workspace, 'projeto.txt')).toString()).toBe('árvore do projeto preservada')
  expect(erroFixture).toBe('')
})

test('Chat: trabalho movido e renomeado continua acessível ao agente e original é preservado', async ({ page }) => {
  cenario = 'aguardar'; pedidos = []; erroFixture = ''; nomeTrabalho = 'renomeado.txt'
  await page.goto(base)
  await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
  await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Aguarde instruções.')
  await page.getByLabel('Selecionar arquivos para anexar').setInputFiles({ name: 'trabalho.txt', mimeType: 'text/plain', buffer: Buffer.from('ORIGINAL 315') })
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await expect(page.getByText('Aguardarei instruções.').last()).toBeVisible({ timeout: 30_000 })
  const sid = await page.evaluate(() => localStorage.getItem('workbench.sessions.active.v1'))
  const headers = { Origin: base, 'Sec-Fetch-Site': 'same-origin' }
  const sessao = await (await page.request.get(`${base}/api/sessions/${sid}`, { headers })).json()
  const chat = sessao.session.mainChatId
  const attachments = `${base}/api/sessions/${sid}/chats/${chat}/attachments`
  const lista = await (await page.request.get(attachments, { headers })).json()
  const id = lista.attachments.find((a: { name: string }) => a.name === 'trabalho.txt').artifactId
  const fs = `${base}/api/explorer/${sid}/${chat}/fs`
  const raizUri = (await (await page.request.get(`${fs}/root`, { headers })).json()).root
  const origem = `${raizUri}/trabalho.txt`, destino = `${raizUri}/subpasta/renomeado.txt`
  expect((await page.request.post(`${fs}/mkdir`, { headers, data: { uri: `${raizUri}/subpasta` } })).status()).toBe(201)
  expect((await page.request.post(`${fs}/write`, { headers, data: { uri: origem, content: 'EDIÇÃO PROJETO 917' } })).status()).toBe(204)
  expect((await page.request.post(`${fs}/rename`, { headers, data: { from: origem, to: destino } })).status()).toBe(204)
  expect((await page.request.post(`${fs}/rename`, { headers, data: { from: `${raizUri}/subpasta`, to: `${raizUri}/outra` } })).status()).toBe(204)
  const atual = `${raizUri}/outra/renomeado.txt`, colisao = `${raizUri}/ocupado.txt`
  expect((await page.request.post(`${fs}/createFile`, { headers, data: { uri: colisao, content: 'CONSERVADO' } })).status()).toBe(201)
  expect((await page.request.post(`${fs}/rename`, { headers, data: { from: atual, to: colisao } })).status()).toBe(409)
  expect((await (await page.request.get(`${fs}/read?uri=${encodeURIComponent(colisao)}`, { headers })).json()).content).toBe('CONSERVADO')
  expect((await (await page.request.get(`${attachments}/${id}?download=1`, { headers })).body()).toString()).toBe('ORIGINAL 315')
  await aguardarRespostaSalva(page, sid, 'Aguardarei instruções.')
  await reiniciarAppNaPagina(page)
  cenario = 'texto-projeto'; pedidos = []
  await page.getByRole('textbox', { name: 'Mensagem para o agente' }).fill('Leia o arquivo movido.')
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await permitir(page, 'renomeado.txt', 1)
  await permitir(page, 'texto UTF-8 do anexo renomeado.txt', 2)
  await expect(page.getByText('O arquivo de trabalho diz 917.').last()).toBeVisible({ timeout: 30_000 })
  expect(erroFixture).toBe('')
  expect((await page.request.post(`${fs}/delete`, { headers, data: { uri: atual } })).status()).toBe(204)
  expect((await page.request.post(`${fs}/createFile`, { headers, data: { uri: atual, content: 'ARQUIVO ALHEIO' } })).status()).toBe(201)
  expect((await (await page.request.get(`${attachments}/${id}?download=1`, { headers })).body()).toString()).toBe('ORIGINAL 315')
  await aguardarRespostaSalva(page, sid, 'O arquivo de trabalho diz 917.')
  await reiniciarAppNaPagina(page)
  cenario = 'ausente'; idAusente = id; pedidos = []
  await page.getByRole('textbox', { name: 'Mensagem para o agente' }).fill('O arquivo movido ainda existe?')
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await permitir(page, 'trabalho.txt', 1)
  await expect(page.getByText('O arquivo de trabalho foi excluído.').last()).toBeVisible({ timeout: 30_000 })
  expect(erroFixture).toBe('')
})

test('retomar tarefa guardada oferece inspeção com confirmações individuais reais', async ({ page }) => {
  cenario = 'pdf'; pedidos = []; erroFixture = ''
  // Somente a prévia inicial/proposta de original são simuladas: o agente, a
  // ferramenta, autorizações, persistência e provedor HTTP são reais.
  await page.route('**/api/agir/plano-anexos', async route => {
    const pedido = route.request().postDataJSON() as { itens: Array<{ id: string }> }
    await route.fulfill({ status: 200, json: { itens: pedido.itens.map(i => ({ id: i.id, estado: 'comprovado', representacao: 'original', destino: 'deploy-sintetico' })) } })
  })
  await page.route('**/api/agir/proposta-originais', async route => {
    const pedido = route.request().postDataJSON() as { texto: string }
    await route.fulfill({ status: 200, json: { proposta: 'proposta-sintetica', texto: pedido.texto, providerId: 'p', modelId: 'm', destino: 'deploy-sintetico', itens: [
      { nome: 'amostra.pdf', bytes: 100, formato: 'pdf', representacao: 'original', perdas: [], observacoes: [] },
    ] } })
  })
  await page.goto(base)
  await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
  await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Analise o pdf anexado.')
  await page.getByLabel('Selecionar arquivos para anexar').setInputFiles({ name: 'amostra.pdf', mimeType: 'application/pdf', buffer: pdfDeTeste('Valor sintetico 742') })
  await page.getByRole('checkbox', { name: 'Usar anexos nesta mensagem' }).check()
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await page.getByRole('dialog', { name: 'Enviar os arquivos originais ao modelo?' }).getByRole('button', { name: 'Cancelar', exact: true }).click()
  expect(pedidos).toHaveLength(0)
  await page.reload()
  await page.getByRole('button', { name: 'Tentar arquivos salvos' }).click()
  const indisponivel = page.getByRole('dialog', { name: 'Não foi possível preparar o reenvio dos originais' })
  await expect(indisponivel).toContainText('confirmação de cada leitura ou envio')
  await indisponivel.getByRole('button', { name: 'Tentar ferramenta de anexos' }).click()
  const card = page.getByRole('group', { name: 'Ferramenta: Inspecionar anexos desta conversa' }).filter({ hasText: 'Esperando você permitir' })
  await expect(card).toBeVisible({ timeout: 30_000 })
  expect(pedidos).toHaveLength(1)
  expect(JSON.stringify(pedidos)).not.toContain('Valor sintetico 742')
  await permitir(page, 'amostra.pdf', 1)
  const leitura = page.getByRole('group', { name: 'Ferramenta: Inspecionar anexos desta conversa' }).filter({ hasText: 'Esperando você permitir' })
  await expect(leitura).toContainText('texto extraído de PDF', { timeout: 30_000 })
  expect(JSON.stringify(pedidos)).not.toContain('Valor sintetico 742')
  await permitir(page, 'texto extraído de PDF', 2)
  await expect(page.getByText('PDF contém Valor sintetico 742.')).toBeVisible({ timeout: 30_000 })
  expect(erroFixture).toBe('')
  expect(pedidos).toHaveLength(3)
  await expect(page.getByRole('list', { name: 'Resultados mediados de anexos' }).getByRole('listitem')).toHaveCount(2)
})

test('reinício antes do autosave preserva resposta local e exige retry explícito', async ({ page }) => {
  cenario = 'aguardar'; pedidos = []; erroFixture = ''
  let falhas = 0
  await page.route('**/api/sessions', async route => {
    if (route.request().method() === 'PUT') {
      const pedido = route.request().postDataJSON() as { session?: { chats?: Array<{ messages?: Array<{ role: string; content: string; running?: boolean }> }> } }
      if (pedido.session?.chats?.some(c => c.messages?.some(m => m.role === 'assistant' && m.content === 'Aguardarei instruções.' && m.running === false))) {
        falhas++; await route.fulfill({ status: 503, json: { code: 'fixture_indisponivel', message: 'Falha sintética antes da gravação.' } }); return
      }
    }
    await route.continue()
  })
  await page.goto(base)
  await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
  await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Aguarde instruções.')
  await page.getByLabel('Selecionar arquivos para anexar').setInputFiles({ name: 'recuperar.txt', mimeType: 'text/plain', buffer: Buffer.from('CONTEÚDO SINTÉTICO') })
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await expect(page.getByText('Aguardarei instruções.').last()).toBeVisible({ timeout: 30_000 })
  await expect.poll(() => falhas).toBeGreaterThan(0)
  const sid = await page.evaluate(() => localStorage.getItem('workbench.sessions.active.v1'))
  const resposta = await page.request.get(`${base}/api/sessions/${sid}`, { headers: { Origin: base, 'Sec-Fetch-Site': 'same-origin' } })
  const antes = (await resposta.json()).session
  expect(antes.chats[0].messages.some((m: { role: string; content: string }) => m.role === 'assistant' && m.content === 'Aguardarei instruções.')).toBe(false)
  const quantidadePedidos = pedidos.length
  await page.goto('about:blank')
  await pararApp(); await iniciarApp()
  await page.unroute('**/api/sessions')
  await page.goto(base)
  const aviso = page.getByRole('alert').filter({ hasText: 'Conversa não salva' })
  await expect(aviso).toBeVisible({ timeout: 30_000 })
  await expect(page.getByText('Aguardarei instruções.').last()).toBeVisible()
  expect(pedidos).toHaveLength(quantidadePedidos)
  await aviso.getByRole('button', { name: 'Tentar novamente' }).click()
  await expect(aviso).toHaveCount(0)
  await aguardarRespostaSalva(page, sid, 'Aguardarei instruções.')
  expect(pedidos).toHaveLength(quantidadePedidos)
  await page.reload()
  await expect(page.getByText('Aguardarei instruções.').last()).toBeVisible()
  await expect(page.getByRole('alert').filter({ hasText: 'Conversa não salva' })).toHaveCount(0)
})
