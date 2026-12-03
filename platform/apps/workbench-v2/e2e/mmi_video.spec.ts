import { spawn, spawnSync, type ChildProcess } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createServer, type Server } from 'node:http'
import { once } from 'node:events'
import { closeSync, ftruncateSync, mkdirSync, mkdtempSync, openSync, readFileSync, rmSync, statSync, writeFileSync, writeSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { expect, test } from '@playwright/test'
import sharp from 'sharp'
import { lerDigitos } from './fixtures/lerDigitosSonda'

const porta = 5226, base = `http://127.0.0.1:${porta}`, modelo = 'visao-simulada'
const video = readFileSync(resolve('e2e/fixtures/quadro-vermelho.mp4'))
const videoH264 = readFileSync(resolve('e2e/fixtures/quadro-h264-sintetico.mp4'))
const modeloCaminho = 'video-caminho-simulado', destinoCaminho = 'destino-video-caminho'
const perguntaZoom = 'O que aparece em 0:02,1 nesse vídeo?'
let sondas = 0
let panoramaLimite = false
let raiz: string, app: ChildProcess, provedor: Server, endpoint = '', chamadas = 0, quadros = 0, erro = '', modo: 'direto' | 'posterior' | 'incompativel' | 'leu-video' | 'caminho' = 'direto'
test.setTimeout(120_000)
test.beforeAll(async () => {
  raiz = mkdtempSync(join(tmpdir(), 'mmi-video-e2e-'))
  provedor = createServer((req, res) => {
    if (req.method === 'GET') {
      if (modo === 'caminho' && req.url === '/model/info') {
        res.writeHead(200, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ data: [{ model_name: modeloCaminho, model_info: { supports_vision: true, supports_video_input: false } }] }))
      } else { res.writeHead(404); res.end() }
      return
    }
    const partes: Buffer[] = []
    req.on('data', (parte: Buffer) => partes.push(parte))
    req.on('end', () => { void (async () => {
      chamadas++
      try {
        const raw = Buffer.concat(partes).toString()
        const corpo = JSON.parse(raw) as { model: string; stream: boolean; messages: Array<{ role: string; content: unknown }> }
        const modeloEsperado = modo === 'caminho' ? [modeloCaminho, destinoCaminho] : [modo === 'incompativel' ? 'modelo-sem-visao' : modelo]
        if (req.url !== '/v1/chat/completions' || !modeloEsperado.includes(corpo.model) || !corpo.stream || (raw.includes(video.toString('base64')) || raw.includes(videoH264.toString('base64')))) throw new Error('rota, modelo ou vídeo original')
        const mensagem = corpo.messages.findLast(m => m.role === 'user')
        const sse = (delta: unknown) => {
          res.writeHead(200, { 'Content-Type': 'text/event-stream', ...(modo === 'caminho' && { 'x-litellm-model-id': destinoCaminho }) })
          res.end(`data: ${JSON.stringify({ choices: [{ index: 0, delta, finish_reason: 'stop' }] })}\n\ndata: [DONE]\n\n`)
        }
        if (modo !== 'direto' && typeof mensagem?.content === 'string') {
          const resultados = corpo.messages.slice(corpo.messages.findLastIndex(m => m.role === 'user') + 1).filter(m => m.role === 'tool')
          if (mensagem.content === 'Aguarde instruções.') { sse({ content: 'Aguardarei instruções.' }); return }
          if (modo === 'caminho' && mensagem.content === perguntaZoom && resultados.length) {
            if (!String(resultados.at(-1)?.content).includes('Retângulo no instante inspecionado.')) throw new Error('releitura ausente')
            sse({ content: 'Detalhe do segundo turno confirmado.' }); return
          }
          if (mensagem.content !== 'Qual detalhe aparece no vídeo guardado?') throw new Error('pergunta inesperada')
          if (modo === 'caminho') {
            if (!resultados.length) {
              sse({ tool_calls: [{ index: 0, id: 'ler-video', type: 'function', function: {
                name: 'ler', arguments: JSON.stringify({ caminho: 'já existente.mp4' }),
              } }] })
              return
            }
            const analise = String(resultados.at(-1)?.content)
            if (analise.includes('excede o limite local de 384 MiB')) { sse({ content: 'O vídeo excede o limite local.' }); return }
            if (analise.includes('Panorama parcial com quadros e horários') && analise.includes('Cenas amostradas.')) {
              sse({ content: panoramaLimite ? 'O panorama é parcial; o detalhe pode estar em outro trecho não analisado.' : 'Vídeo grande analisado por amostras.' }); return
            }
            if (analise.includes('NÃO EXECUTADO')) { sse({ content: 'Operação negada.' }); return }
            if (!analise.includes('retângulo vermelho') || !analise.includes('sem áudio')) throw new Error('resultado por caminho incorreto: ' + analise)
            sse({ content: 'No quadro selecionado próximo à metade há um retângulo vermelho.' }); return
          }
          const acao = (nome: string, args: Record<string, unknown> = {}) => sse({ tool_calls: [{ index: 0, id: `call-${chamadas}`, type: 'function', function: { name: 'anexos', arguments: JSON.stringify({ acao: nome, ...args }) } }] })
          if (!resultados.length) { acao('listar'); return }
          if (String(resultados.at(-1)?.content).includes('NÃO EXECUTADO')) { sse({ content: 'Operação negada.' }); return }
          if (resultados.length === 1) {
            const fontes = JSON.parse(String(resultados[0].content)) as Array<{ artifactId: string; nome: string }>
            const item = fontes.find(f => f.nome === 'guardado.mp4')
            if (!item) throw new Error('vídeo salvo não listado')
            acao(modo === 'leu-video' ? 'ler' : 'analisar_video', { artifactId: item.artifactId }); return
          }
          if (modo === 'leu-video' && resultados.length === 2) {
            const leitura = JSON.parse(String(resultados.at(-1)?.content)) as { disponivel?: boolean; motivo?: string }
            if (leitura.disponivel !== false || !leitura.motivo?.includes('analisar_video')) throw new Error('ler não indicou a ação de vídeo')
            const fontes = JSON.parse(String(resultados[0].content)) as Array<{ artifactId: string; nome: string }>
            const item = fontes.find(f => f.nome === 'guardado.mp4'); if (!item) throw new Error('fonte ausente')
            acao('analisar_video', { artifactId: item.artifactId }); return
          }
          const analise = JSON.parse(String(resultados.at(-1)?.content)) as { representacao?: string; texto?: string; disponivel?: boolean; motivo?: string }
          if (modo === 'incompativel') {
            if (analise.disponivel !== false || !analise.motivo?.includes('não foi comprovado')) throw new Error('fallback de destino não comprovado ausente')
            sse({ content: 'A visão deste destino não foi comprovada.' }); return
          }
          if (analise.representacao !== 'análise visual de quadro selecionado próximo à metade' || !analise.texto?.includes('retângulo vermelho')) throw new Error('análise visual não chegou à ferramenta')
          sse({ content: 'No quadro selecionado próximo à metade há um retângulo vermelho.' }); return
        }
        if (modo === 'incompativel') throw new Error('quadro enviado ao destino não comprovado')
        if (!Array.isArray(mensagem?.content)) throw new Error('faltou quadro')
        const conteudo = mensagem.content as Array<{ type: string; text?: string; image_url?: { url: string } }>
        if (modo === 'caminho' && conteudo[0]?.text?.includes('cinco dígitos')) {
          const imagem = Buffer.from(conteudo[1]?.image_url?.url.split(',')[1] ?? '', 'base64')
          const resposta = lerDigitos(imagem)
          if (!/^\d{5}$/.test(resposta)) throw new Error('sonda de imagem inválida')
          sondas++
          sse({ content: resposta }); return
        }
        if (modo === 'caminho' && (corpo.model !== destinoCaminho || req.headers['x-litellm-num-retries'] !== '0')) throw new Error('quadro sem fixação da rota')
        const pergunta = modo === 'direto' ? 'Qual detalhe aparece no quadro selecionado?' : 'Qual detalhe aparece no vídeo guardado?'
        if (modo === 'caminho' && conteudo[0]?.text === pergunta && conteudo.some(parte => parte.text?.includes('"representacao":"amostras-video"'))) {
          const partesImagem = conteudo.filter(parte => parte.type === 'image_url')
          const painel = await sharp(Buffer.from(partesImagem[0]?.image_url?.url.split(',')[1] ?? '', 'base64')).metadata()
          expect(partesImagem).toHaveLength(1)
          expect([painel.width, painel.height]).toEqual([768, 864])
          if (panoramaLimite) {
            const quadro = await sharp(Buffer.from(partesImagem[0].image_url!.url.split(',')[1], 'base64')).removeAlpha().raw().toBuffer({ resolveWithObject: true })
            for (const y of [128, 416, 704]) for (const x of [128, 384, 640]) {
              const i = (y * quadro.info.width + x) * quadro.info.channels
              if (quadro.data[i + 2] < 180 || quadro.data[i] > 40) throw new Error('Quadro amostrado não é azul')
            }
          }
          quadros++
          sse({ content: 'Cenas amostradas.' }); return
        }
        if (modo === 'caminho' && conteudo[0]?.text === perguntaZoom) {
          const partesImagem = conteudo.filter(parte => parte.type === 'image_url')
          expect(partesImagem).toHaveLength(1)
          const png = Buffer.from(partesImagem[0].image_url!.url.split(',')[1], 'base64')
          const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true })
          expect([info.width, info.height]).toEqual([160, 120])
          expect(data[(60 * info.width + 80) * info.channels]).toBeGreaterThan(180)
          expect(conteudo.some(parte => parte.text?.includes('Quadro em 2.'))).toBe(true)
          quadros++
          sse({ content: 'Retângulo no instante inspecionado.' }); return
        }
        if (conteudo.length !== 2 || conteudo[0].text !== pergunta || conteudo[1].type !== 'image_url') throw new Error('conteúdo inválido')
        const dataUrl = conteudo[1].image_url?.url ?? ''
        if (!dataUrl.startsWith('data:image/png;base64,')) throw new Error('quadro não é PNG')
        const quadro = Buffer.from(dataUrl.slice('data:image/png;base64,'.length), 'base64')
        const decoded = await sharp(quadro).removeAlpha().raw().toBuffer({ resolveWithObject: true })
        const { data, info } = decoded
        if (info.width !== 160 || info.height !== 120 || info.channels !== 3) throw new Error('dimensões')
        const pixel = (x: number, y: number) => [...data.subarray((y * info.width + x) * 3, (y * info.width + x) * 3 + 3)]
        if (pixel(80, 60)[0] < 180 || pixel(80, 60)[2] > 50 || pixel(5, 5)[2] < 130) throw new Error('detalhe visual incorreto')
        quadros++
        res.writeHead(200, { 'Content-Type': 'text/event-stream', ...(modo === 'caminho' && { 'x-litellm-model-id': destinoCaminho }) })
        res.write(`data: ${JSON.stringify({ choices: [{ index: 0, delta: { content: 'O quadro selecionado próximo à metade tem um retângulo vermelho.' }, finish_reason: 'stop' }] })}\n\n`)
        res.end('data: [DONE]\n\n')
      } catch (e) { erro = String(e); res.writeHead(400); res.end(erro) }
    })() })
  })
  provedor.listen(0, '127.0.0.1'); await once(provedor, 'listening')
  const addr = provedor.address(); if (!addr || typeof addr === 'string') throw new Error('sem porta')
  endpoint = `http://127.0.0.1:${addr.port}/v1`
  await iniciarApp()
  const r = await fetch(`${base}/api/providers`, { method: 'PUT', headers: { Origin: base, 'Sec-Fetch-Site': 'same-origin', 'Content-Type': 'application/json' }, body: JSON.stringify({ ativo: 'openai-compat', provedores: { 'openai-compat': { nome: 'Simulador local', baseUrl: endpoint, modelo, modelosHabilitados: [modelo], apiKey: 'fixture-local' } } }) })
  expect(r.ok).toBe(true)
})
async function iniciarApp() {
  const comando = process.env.MMI_TEST_PRODUCTION === '1'
    ? [resolve('server.mjs')]
    : [resolve('../../node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', String(porta), '--strictPort']
  app = spawn(process.execPath, comando, {
    cwd: process.cwd(), stdio: 'ignore', env: { ...process.env, HOST: '127.0.0.1', PORT: String(porta), AGENTE_WINDOW_DATA_DIR: join(raiz, 'data'), AGENTE_WINDOW_PROVIDERS_PATH: join(raiz, 'providers.json'), AGENTE_WINDOW_PERSONALIZACOES_PATH: join(raiz, 'personalizacoes.json'), AGENTE_WINDOW_SETTINGS_PATH: join(raiz, 'settings.json'), FS_TEST_ROOT: raiz, AGENTE_WINDOW_TEST_HOME: raiz, AGENTE_WINDOW_VISION_FIXTURE_URL: endpoint, AGENTE_WINDOW_VISION_FIXTURE_MODEL: modelo },
  })
  await expect.poll(async () => { try { return (await fetch(base)).status } catch { return 0 } }, { timeout: 60_000 }).toBe(200)
}
test.afterAll(async () => {
  if (app && app.exitCode === null) { const fim = once(app, 'exit'); app.kill('SIGKILL'); await fim }
  if (provedor) { provedor.closeAllConnections(); await new Promise<void>(ok => provedor.close(() => ok())) }
  if (raiz) rmSync(raiz, { recursive: true, force: true })
})

for (const [codec, bytes] of [['MPEG-4', video], ['H.264', videoH264]] as const) test(`${codec}: quadro somente após autorização, recusa preserva vídeo e F5`, async ({ page }) => {
  test.skip(!process.env.AGENTE_WINDOW_VIDEO_PYTHON, 'Decodificador local não configurado')
  modo = 'posterior'; erro = ''
  const inicioQuadros = quadros
  await page.goto(base)
  await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
  await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Aguarde instruções.')
  await page.getByLabel('Selecionar arquivos para anexar').setInputFiles({ name: 'guardado.mp4', mimeType: 'video/mp4', buffer: bytes })
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await expect(page.getByText('Aguardarei instruções.')).toBeVisible({ timeout: 30_000 })
  const pergunta = page.getByRole('textbox', { name: 'Mensagem para o agente' })
  await pergunta.fill('Qual detalhe aparece no vídeo guardado?')
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  const card = page.getByRole('group', { name: 'Ferramenta: Inspecionar anexos desta conversa' }).filter({ hasText: 'Esperando você permitir' })
  await expect(card).toContainText('guardado.mp4', { timeout: 30_000 })
  await card.getByRole('button', { name: 'Negar esta mexida' }).click()
  await expect(page.getByText('Operação negada.')).toBeVisible({ timeout: 30_000 }); expect(quadros).toBe(inicioQuadros)
  await pergunta.fill('Qual detalhe aparece no vídeo guardado?')
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await expect(card).toContainText('guardado.mp4', { timeout: 30_000 })
  await card.getByRole('button', { name: 'Permitir esta mexida' }).click()
  await expect(card.filter({ hasText: 'Abrir localmente' })).toBeVisible({ timeout: 30_000 })
  expect(quadros).toBe(inicioQuadros)
  await card.getByRole('button', { name: 'Permitir esta mexida' }).click()
  await expect(card).toContainText('quadro selecionado próximo à metade', { timeout: 30_000 })
  await expect(card).toContainText('os limites do destino não foram comprovados')
  expect(quadros).toBe(inicioQuadros)
  await card.getByRole('button', { name: 'Permitir esta mexida' }).click()
  await expect(page.getByText('No quadro selecionado próximo à metade há um retângulo vermelho.')).toBeVisible({ timeout: 45_000 })
  expect(quadros).toBe(inicioQuadros + 1); expect(erro).toBe('')
  await page.reload()
  await expect(page.getByRole('list', { name: 'Resultados mediados de anexos' }).last()).toContainText('um quadro próximo à metade, sem áudio')
  const sid = await page.evaluate(() => localStorage.getItem('workbench.sessions.active.v1'))
  const headers = { Origin: base, 'Sec-Fetch-Site': 'same-origin' }
  const sessao = await (await page.request.get(`${base}/api/sessions/${sid}`, { headers })).json()
  const anexos = `${base}/api/sessions/${sid}/chats/${sessao.session.mainChatId}/attachments`
  const lista = await (await page.request.get(anexos, { headers })).json()
  const item = lista.attachments.find((a: { name: string }) => a.name === 'guardado.mp4')
  expect(item).toBeTruthy()
  expect((await (await page.request.get(`${anexos}/${item.artifactId}?download=1`, { headers })).body()).equals(bytes)).toBe(true)
})

test('vídeo guardado: ferramenta usa trabalho após nova tarefa, sem novo upload', async ({ page }) => {
  test.skip(!process.env.AGENTE_WINDOW_VIDEO_PYTHON, 'Decodificador local não configurado')
  modo = 'posterior'; erro = ''
  const inicioQuadros = quadros
  await page.goto(base)
  await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
  await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Aguarde instruções.')
  await page.getByLabel('Selecionar arquivos para anexar').setInputFiles({ name: 'guardado.mp4', mimeType: 'video/mp4', buffer: video })
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await expect(page.getByText('Aguardarei instruções.')).toBeVisible({ timeout: 30_000 })
  expect(quadros).toBe(inicioQuadros)
  const sid = await page.evaluate(() => localStorage.getItem('workbench.sessions.active.v1'))
  const headers = { Origin: base, 'Sec-Fetch-Site': 'same-origin' }
  const sessao = await (await page.request.get(`${base}/api/sessions/${sid}`, { headers })).json()
  const anexos = `${base}/api/sessions/${sid}/chats/${sessao.session.mainChatId}/attachments`
  const antes = await (await page.request.get(anexos, { headers })).json()
  expect(antes.attachments).toHaveLength(1)
  await page.getByRole('textbox', { name: 'Mensagem para o agente' }).fill('Qual detalhe aparece no vídeo guardado?')
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  const card = page.getByRole('group', { name: 'Ferramenta: Inspecionar anexos desta conversa' }).filter({ hasText: 'Esperando você permitir' })
  await expect(card).toContainText('guardado.mp4', { timeout: 30_000 })
  await card.getByRole('button', { name: 'Permitir esta mexida' }).click()
  await expect(card.filter({ hasText: 'Abrir localmente' })).toBeVisible({ timeout: 30_000 })
  expect(quadros).toBe(inicioQuadros)
  await card.getByRole('button', { name: 'Permitir esta mexida' }).click()
  await expect(card).toContainText('quadro selecionado próximo à metade', { timeout: 30_000 })
  await expect(card).toContainText('Destino de visão comprovado')
  await expect(card).toContainText('os limites do destino não foram comprovados')
  expect(quadros).toBe(inicioQuadros)
  await card.getByRole('button', { name: 'Permitir esta mexida' }).click()
  await expect(page.getByText('No quadro selecionado próximo à metade há um retângulo vermelho.')).toBeVisible({ timeout: 45_000 })
  await expect(page.getByText('Foi analisado um quadro selecionado próximo à metade; trechos não amostrados e áudio não foram analisados. O vídeo completo não foi enviado.')).toBeVisible()
  const recibos = page.getByRole('list', { name: 'Resultados mediados de anexos' })
  await expect(recibos.getByRole('listitem')).toHaveCount(3)
  await expect(recibos).toContainText('um quadro próximo à metade, sem áudio; não representa o vídeo inteiro')
  await expect(recibos).toContainText('texto da análise de um quadro próximo à metade, sem áudio')
  await page.reload()
  await expect(page.getByRole('list', { name: 'Resultados mediados de anexos' }).getByRole('listitem')).toHaveCount(3)
  expect(erro).toBe(''); expect(quadros).toBe(inicioQuadros + 1)
  const depois = await (await page.request.get(anexos, { headers })).json()
  expect(depois.attachments).toHaveLength(1)
  expect(depois.attachments[0].artifactId).toBe(antes.attachments[0].artifactId)
  expect((await (await page.request.get(`${anexos}/${antes.attachments[0].artifactId}?download=1`, { headers })).body()).equals(video)).toBe(true)
})

test('ler MP4 orienta ação de quadro separada e nova autorização, sem enviar vídeo', async ({ page }) => {
  test.skip(!process.env.AGENTE_WINDOW_VIDEO_PYTHON, 'Decodificador local não configurado')
  modo = 'leu-video'; erro = ''; const inicioQuadros = quadros
  await page.goto(base)
  await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
  await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Aguarde instruções.')
  await page.getByLabel('Selecionar arquivos para anexar').setInputFiles({ name: 'guardado.mp4', mimeType: 'video/mp4', buffer: video })
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await expect(page.getByText('Aguardarei instruções.')).toBeVisible({ timeout: 30_000 })
  await page.getByRole('textbox', { name: 'Mensagem para o agente' }).fill('Qual detalhe aparece no vídeo guardado?')
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  const card = page.getByRole('group', { name: 'Ferramenta: Inspecionar anexos desta conversa' }).filter({ hasText: 'Esperando você permitir' })
  await expect(card).toContainText('guardado.mp4', { timeout: 30_000 })
  await card.getByRole('button', { name: 'Permitir esta mexida' }).click()
  await expect(card.filter({ hasText: 'Abrir localmente' })).toBeVisible({ timeout: 30_000 })
  await card.getByRole('button', { name: 'Permitir esta mexida' }).click()
  await expect(card).toContainText('texto UTF-8', { timeout: 30_000 })
  await card.getByRole('button', { name: 'Permitir esta mexida' }).click()
  await expect(card.filter({ hasText: 'Abrir localmente' })).toBeVisible({ timeout: 30_000 })
  expect(quadros).toBe(inicioQuadros)
  await card.getByRole('button', { name: 'Permitir esta mexida' }).click()
  await expect(card).toContainText('quadro selecionado próximo à metade', { timeout: 30_000 })
  expect(quadros).toBe(inicioQuadros)
  await card.getByRole('button', { name: 'Permitir esta mexida' }).click()
  await expect(page.getByText('No quadro selecionado próximo à metade há um retângulo vermelho.')).toBeVisible({ timeout: 45_000 })
  expect(quadros).toBe(inicioQuadros + 1); expect(erro).toBe('')
  await page.reload()
  await expect(page.getByRole('list', { name: 'Resultados mediados de anexos' }).last()).toContainText('um quadro próximo à metade, sem áudio')
})

test('projeto: vídeo anexado anteriormente é listado e analisado sem novo upload', async ({ page }) => {
  test.skip(!process.env.AGENTE_WINDOW_VIDEO_PYTHON, 'Decodificador local não configurado')
  modo = 'posterior'; erro = ''; const inicioQuadros = quadros
  const projeto = join(raiz, 'projeto-video'); mkdirSync(projeto, { recursive: true })
  await page.goto(base)
  await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
  await page.getByTestId('landing-contexto').click()
  const caminho = page.getByLabel('Buscar ou digitar caminho da pasta')
  await caminho.fill(projeto); await caminho.press('Enter')
  await expect(page.getByTestId('landing-contexto')).toHaveAttribute('aria-label', /Workspace atual:/)
  await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Aguarde instruções.')
  await page.getByLabel('Selecionar arquivos para anexar').setInputFiles({ name: 'guardado.mp4', mimeType: 'video/mp4', buffer: video })
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await expect(page.getByText('Aguardarei instruções.')).toBeVisible({ timeout: 30_000 })
  await page.getByRole('treeitem', { name: 'uploads' }).click()
  await expect(page.getByRole('treeitem').filter({ hasText: 'guardado.mp4' })).toBeVisible()
  await page.getByRole('textbox', { name: 'Mensagem para o agente' }).fill('Qual detalhe aparece no vídeo guardado?')
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  const card = page.getByRole('group', { name: 'Ferramenta: Inspecionar anexos desta conversa' }).filter({ hasText: 'Esperando você permitir' })
  await expect(card).toContainText('guardado.mp4', { timeout: 30_000 })
  await card.getByRole('button', { name: 'Permitir esta mexida' }).click()
  await expect(card.filter({ hasText: 'Abrir localmente' })).toBeVisible({ timeout: 30_000 })
  expect(quadros).toBe(inicioQuadros)
  await card.getByRole('button', { name: 'Permitir esta mexida' }).click()
  await expect(card).toContainText('quadro selecionado próximo à metade', { timeout: 30_000 })
  expect(quadros).toBe(inicioQuadros)
  await card.getByRole('button', { name: 'Permitir esta mexida' }).click()
  await expect(page.getByText('No quadro selecionado próximo à metade há um retângulo vermelho.')).toBeVisible({ timeout: 45_000 })
  expect(quadros).toBe(inicioQuadros + 1); expect(erro).toBe('')
  await page.reload()
  await expect(page.getByRole('list', { name: 'Resultados mediados de anexos' }).last()).toContainText('um quadro próximo à metade, sem áudio')
})

test('destino sem prova de visão recebe apenas motivo de indisponibilidade', async ({ page }) => {
  modo = 'incompativel'; erro = ''
  const inicioQuadros = quadros
  const novoModelo = 'modelo-sem-visao'
  const config = await page.request.put(`${base}/api/providers`, { headers: { Origin: base, 'Sec-Fetch-Site': 'same-origin' }, data: { ativo: 'openai-compat', provedores: { 'openai-compat': { nome: 'Simulador local', baseUrl: endpoint, modelo: novoModelo, modelosHabilitados: [novoModelo], apiKey: 'fixture-local' } } } })
  expect(config.ok()).toBe(true)
  await page.goto(base)
  await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
  await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Aguarde instruções.')
  await page.getByLabel('Selecionar arquivos para anexar').setInputFiles({ name: 'guardado.mp4', mimeType: 'video/mp4', buffer: video })
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await expect(page.getByText('Aguardarei instruções.')).toBeVisible({ timeout: 30_000 })
  await page.getByRole('textbox', { name: 'Mensagem para o agente' }).fill('Qual detalhe aparece no vídeo guardado?')
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  const card = page.getByRole('group', { name: 'Ferramenta: Inspecionar anexos desta conversa' }).filter({ hasText: 'Esperando você permitir' })
  await expect(card).toContainText('guardado.mp4', { timeout: 30_000 })
  await card.getByRole('button', { name: 'Permitir esta mexida' }).click()
  await expect(card).toContainText('Abrir localmente', { timeout: 30_000 })
  await card.getByRole('button', { name: 'Permitir esta mexida' }).click()
  await expect(card).toContainText('destino de visão não foi comprovado', { timeout: 30_000 })
  await card.getByRole('button', { name: 'Permitir esta mexida' }).click()
  await expect(page.getByText('A visão deste destino não foi comprovada.')).toBeVisible({ timeout: 30_000 })
  expect(erro).toBe(''); expect(quadros).toBe(inicioQuadros)
})



for (const contexto of ['chat', 'projeto', 'projeto-grande'] as const) {
  test(`${contexto}: analisa MP4 por caminho sem upload ou entrada no catálogo`, async ({ page }) => {
    test.skip(!process.env.AGENTE_WINDOW_VIDEO_PYTHON, 'Decodificador local não configurado')
    modo = 'caminho'; erro = ''
    const config = await page.request.put(`${base}/api/providers`, { headers: { Origin: base, 'Sec-Fetch-Site': 'same-origin' }, data: {
      ativo: 'openai-compat', provedores: { 'openai-compat': { nome: 'Simulador local', baseUrl: endpoint, modelo: modeloCaminho, modelosHabilitados: [modeloCaminho], apiKey: 'fixture-local' } },
    } })
    expect(config.ok()).toBe(true)
    const antes = quadros
    const projeto = join(raiz, 'projeto-caminho')
    mkdirSync(projeto, { recursive: true })
    let uploads = 0
    page.on('request', req => { if (req.method() === 'PUT' && /attachments\/uploads\/[^/]+\/content$/.test(req.url())) uploads++ })
    await page.goto(base)
    await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
    if (contexto !== 'chat') {
      await page.getByTestId('landing-contexto').click()
      const caminho = page.getByLabel('Buscar ou digitar caminho da pasta')
      await caminho.fill(projeto); await caminho.press('Enter')
      await expect(page.getByTestId('landing-contexto')).toHaveAttribute('aria-label', /Workspace atual:/)
    }
    if (contexto === 'projeto-grande') {
      await page.getByRole('button', { name: /Permissão: Permissões manuais/ }).click()
      await page.getByRole('menuitemradio', { name: /^Permitir tudo/ }).click()
      await page.getByRole('button', { name: 'Ativar Permitir tudo' }).click()
    }
    await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Aguarde instruções.')
    await page.getByRole('button', { name: 'Enviar mensagem' }).click()
    await expect(page.getByText('Aguardarei instruções.')).toBeVisible({ timeout: 30_000 })
    const sid = (await page.evaluate(() => localStorage.getItem('workbench.sessions.active.v1')))!
    const headers = { Origin: base, 'Sec-Fetch-Site': 'same-origin' }
    const sessao = await (await page.request.get(`${base}/api/sessions/${sid}`, { headers })).json()
    const cid = sessao.session.mainChatId as string
    const chave = (v: string) => createHash('sha256').update(v).digest('hex')
    const pasta = contexto !== 'chat' ? projeto : join(raiz, 'data', 'workspaces', 'chats', chave(sid), chave(cid))
    mkdirSync(pasta, { recursive: true })
    const arquivo = join(pasta, 'já existente.mp4')
    writeFileSync(arquivo, video)
    const pergunta = page.getByRole('textbox', { name: 'Mensagem para o agente' })
    const card = page.getByRole('group', { name: 'Ferramenta: Ler arquivo' }).filter({ hasText: 'Esperando você permitir' })
    if (contexto === 'projeto-grande') {
      const preencher = (tamanho: number) => {
        const fd = openSync(arquivo, 'r+')
        try {
          const caixa = Buffer.alloc(8)
          caixa.writeUInt32BE(tamanho - video.length)
          caixa.write('free', 4)
          writeSync(fd, caixa, 0, caixa.length, video.length)
          ftruncateSync(fd, tamanho)
        } finally { closeSync(fd) }
      }
      preencher(65 * 1048576)
      let cartoes = 0
      page.on('request', req => { if (req.method() === 'POST' && req.url().endsWith('/api/agir/aprovar')) cartoes++ })
      await pergunta.fill('Qual detalhe aparece no vídeo guardado?')
      await page.getByRole('button', { name: 'Enviar mensagem' }).click()
      await expect(page.getByText('Vídeo grande analisado por amostras.')).toBeVisible({ timeout: 45_000 })
      expect(erro).toBe('')
      expect(quadros).toBe(antes + 1)
      // A escolha na landing deve valer na primeira leitura, sem cartão.
      expect(cartoes).toBe(0)
      await expect(card).toHaveCount(0)
      expect(statSync(arquivo).size).toBe(65 * 1048576)
      expect(uploads).toBe(0)
      await page.reload()
      await expect(page.getByRole('list', { name: 'Resultados mediados de anexos' }).last()).toContainText('amostras de vídeo com horários')
      // Reiniciar o servidor preserva a referência e a fonte, sem repetir o caminho.
      const encerrado = once(app, 'exit'); app.kill('SIGKILL'); await encerrado
      await iniciarApp(); await page.reload()
      await expect(page.getByRole('list', { name: 'Resultados mediados de anexos' }).last()).toContainText('amostras de vídeo com horários')
      await pergunta.fill(perguntaZoom)
      await page.getByRole('button', { name: 'Enviar mensagem' }).click()
      const confirmado = page.getByText('Detalhe do segundo turno confirmado.')
      const permitir = card.getByRole('button', { name: 'Permitir esta mexida' })
      for (let etapa = 0; etapa < 2; etapa++) {
        await expect(confirmado.or(permitir).first()).toBeVisible({ timeout: 35_000 })
        if (await confirmado.isVisible()) break
        await permitir.click()
      }
      await expect(confirmado).toBeVisible({ timeout: 45_000 })
      expect(quadros).toBe(antes + 2)
      const reciboZoom = page.getByRole('list', { name: 'Resultados mediados de anexos' }).last()
      await expect(reciboZoom).toContainText(/Horários efetivos dos quadros: 0:02\.\d{3}/)
      await page.reload()
      await expect(page.getByRole('list', { name: 'Resultados mediados de anexos' }).last()).toContainText(/Horários efetivos dos quadros: 0:02\.\d{3}/)
      preencher(385 * 1048576)
      await pergunta.fill('Qual detalhe aparece no vídeo guardado?')
      await page.getByRole('button', { name: 'Enviar mensagem' }).click()
      await expect(page.getByText('O vídeo excede o limite local.')).toBeVisible({ timeout: 30_000 })
      await expect(page.getByText('Negado por você')).toHaveCount(0)
      await expect(card).toHaveCount(0)
      expect(cartoes).toBeLessThanOrEqual(2)
      expect(quadros).toBe(antes + 2)
      await page.reload()
      await expect(page.getByRole('list', { name: 'Resultados mediados de anexos' }).last()).toContainText('amostras de vídeo com horários')
      return
    }
    for (const acao of ['recusar-abertura', 'recusar-quadro', 'substituir', 'aceitar'] as const) {
      await pergunta.fill('Qual detalhe aparece no vídeo guardado?')
      await page.getByRole('button', { name: 'Enviar mensagem' }).click()
      await expect(card).toContainText('Abrir localmente o MP4', { timeout: 30_000 })
      const sondasAntes = sondas
      const abertura = page.waitForRequest(req => req.method() === 'POST' && req.url().endsWith('/api/agir/aprovar'))
      await card.getByRole('button', { name: acao === 'recusar-abertura' ? 'Negar esta mexida' : 'Permitir esta mexida' }).click()
      if (acao === 'recusar-abertura') {
        await expect(page.getByText('Operação negada.').last()).toBeVisible({ timeout: 30_000 })
        expect(sondas).toBe(sondasAntes)
        expect(quadros).toBe(antes)
        continue
      }
      await expect(card).toContainText('Extrair um quadro próximo à metade', { timeout: 30_000 })
      await expect(card).toContainText('O áudio e o vídeo inteiro ficam locais')
      if (acao === 'recusar-quadro') {
        const primeiraAprovacao = (await abertura).postDataJSON()
        const repeticao = await page.request.post(`${base}/api/agir/aprovar`, { headers, data: primeiraAprovacao })
        expect(repeticao.status()).toBe(409)
        expect((await repeticao.json()).code).toBe('approval_expired')
      }
      expect(quadros).toBe(antes)
      if (acao === 'substituir') writeFileSync(arquivo, videoH264)
      await card.getByRole('button', { name: acao === 'recusar-quadro' ? 'Negar esta mexida' : 'Permitir esta mexida' }).click()
      if (acao !== 'aceitar') {
        await expect(page.getByText('Operação negada.', { exact: true })).toHaveCount(acao === 'recusar-quadro' ? 2 : 3, { timeout: 30_000 })
        expect(quadros).toBe(antes)
        if (acao === 'substituir') writeFileSync(arquivo, video)
      }
    }
    await expect(page.getByText('No quadro selecionado próximo à metade há um retângulo vermelho.')).toBeVisible({ timeout: 45_000 })
    expect(erro).toBe('')
    expect(quadros).toBe(antes + 1)
    expect(uploads).toBe(0)
    expect(readFileSync(arquivo).equals(video)).toBe(true)
    const catalogo = await (await page.request.get(`${base}/api/sessions/${sid}/chats/${cid}/attachments`, { headers })).json()
    expect(catalogo.attachments).toEqual([])
    await page.reload()
    await expect(page.getByRole('list', { name: 'Resultados mediados de anexos' }).last()).toContainText('um quadro próximo à metade, sem áudio')
  })
}


test('sem horário: detalhe fora do panorama não é apresentado como visto', async ({ page }) => {
  test.skip(!process.env.AGENTE_WINDOW_VIDEO_PYTHON || !process.env.AGENTE_WINDOW_WHISPER_MODEL, 'Requer motores locais para vídeo')
  modo = 'caminho'; panoramaLimite = true; erro = ''
  const antes = quadros, projeto = join(raiz, 'projeto-sem-horario'), arquivo = join(projeto, 'já existente.mp4')
  mkdirSync(projeto, { recursive: true })
  const programa = `import av,numpy as np,sys
saida=av.open(sys.argv[1],mode='w',format='mp4')
s=saida.add_stream('mpeg4',rate=1); s.width=160; s.height=120; s.pix_fmt='yuv420p'
for t in range(90):
    a=np.zeros((120,160,3),dtype=np.uint8); a[:,:,0 if t == 73 else 2]=255
    f=av.VideoFrame.from_ndarray(a,format='rgb24')
    for pacote in s.encode(f): saida.mux(pacote)
for pacote in s.encode(): saida.mux(pacote)
saida.close()`
  const gerado = spawnSync(process.env.AGENTE_WINDOW_VIDEO_PYTHON!, ['-I', '-c', programa, arquivo], { encoding: 'utf8', timeout: 30_000 })
  expect(gerado.status, gerado.stderr).toBe(0)
  const tamanhoOriginal = statSync(arquivo).size, fd = openSync(arquivo, 'r+')
  try {
    const caixa = Buffer.alloc(8); caixa.writeUInt32BE(65 * 1048576 - tamanhoOriginal); caixa.write('free', 4)
    writeSync(fd, caixa, 0, caixa.length, tamanhoOriginal); ftruncateSync(fd, 65 * 1048576)
  } finally { closeSync(fd) }
  try {
    const headers = { Origin: base, 'Sec-Fetch-Site': 'same-origin' }
    const config = await page.request.put(`${base}/api/providers`, { headers, data: { ativo: 'openai-compat', provedores: { 'openai-compat': { nome: 'Simulador local', baseUrl: endpoint, modelo: modeloCaminho, modelosHabilitados: [modeloCaminho], apiKey: 'fixture-local' } } } })
    expect(config.ok()).toBe(true)
    await page.goto(base); await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
    await page.getByTestId('landing-contexto').click()
    const pasta = page.getByLabel('Buscar ou digitar caminho da pasta'); await pasta.fill(projeto); await pasta.press('Enter')
    await expect(page.getByTestId('landing-contexto')).toHaveAttribute('aria-label', /Workspace atual:/)
    await page.getByRole('button', { name: /Permissão: Permissões manuais/ }).click()
    await page.getByRole('menuitemradio', { name: /^Permitir tudo/ }).click(); await page.getByRole('button', { name: 'Ativar Permitir tudo' }).click()
    await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Aguarde instruções.')
    await page.getByRole('button', { name: 'Enviar mensagem' }).click(); await expect(page.getByText('Aguardarei instruções.')).toBeVisible()
    await page.getByRole('textbox', { name: 'Mensagem para o agente' }).fill('Qual detalhe aparece no vídeo guardado?')
    await page.getByRole('button', { name: 'Enviar mensagem' }).click()
    await expect(page.getByText('O panorama é parcial; o detalhe pode estar em outro trecho não analisado.')).toBeVisible({ timeout: 45_000 })
    expect(quadros).toBe(antes + 1); expect(erro).toBe('')
  } finally { panoramaLimite = false }
})

test('Windows e LiteLLM real: releitura visual a 1:13 sem repetir o caminho', async ({ page }) => {
  const configuracao = process.env.MMI_REAL_PROVIDERS_PATH
  const fixture = process.env.MMI_REAL_VIDEO_PATH
  test.skip(process.platform !== 'win32' || !configuracao || !fixture || !process.env.AGENTE_WINDOW_VIDEO_PYTHON,
    'Informe configuração local do provedor 4001 e o MP4 sintético para habilitar o teste real')
  const dados = JSON.parse(readFileSync(configuracao!, 'utf8')) as { provedores: Record<string, { baseUrl: string; modelo: string }> }
  const id = 'openai-compat-4001'
  const destino = dados.provedores[id]
  expect(new URL(destino.baseUrl).port).toBe('4001')
  expect(destino.modelo).toBe('meu-pool-4001')
  const config = await page.request.put(base + '/api/providers', {
    headers: { Origin: base, 'Sec-Fetch-Site': 'same-origin' },
    data: { ativo: id, provedores: { [id]: destino } },
  })
  expect(config.ok()).toBe(true)
  const projeto = join(raiz, 'projeto-real')
  mkdirSync(projeto)
  const arquivo = join(projeto, 'amostra.mp4')
  writeFileSync(arquivo, readFileSync(fixture!))
  await page.goto(base)
  await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
  await page.getByTestId('landing-contexto').click()
  const caminho = page.getByLabel('Buscar ou digitar caminho da pasta')
  await caminho.fill(projeto)
  await caminho.press('Enter')
  await expect(page.getByTestId('landing-contexto')).toHaveAttribute('aria-label', /Workspace atual:/)
  await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill(arquivo)
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  const recibos = page.getByRole('list', { name: 'Resultados mediados de anexos' })
  const pronto = recibos.last().getByText(/resposta recebida/i).first()
  const permitir = page.getByRole('group', { name: 'Ferramenta: Ler arquivo' }).filter({ hasText: 'Esperando você permitir' })
    .getByRole('button', { name: 'Permitir esta mexida' })
  for (let etapa = 0; etapa < 2; etapa++) {
    await expect(pronto.or(permitir).first()).toBeVisible({ timeout: 30_000 })
    if (await pronto.isVisible()) break
    await permitir.click()
  }
  await expect(recibos.last()).toContainText('resposta recebida', { timeout: 45_000 })
  await expect(page.getByRole('button', { name: 'Regenerar' }).last()).toBeVisible({ timeout: 45_000 })
  await expect(page.getByRole('textbox', { name: 'Mensagem para o agente' })).toBeEditable()
  const fim = once(app, 'exit')
  app.kill('SIGKILL')
  await fim
  await iniciarApp()
  await page.reload()
  const segundoTurno = 'Qual é a cor predominante em 1:13 nesse vídeo?'
  await expect(recibos.last()).toContainText('resposta recebida')
  await page.getByRole('textbox', { name: 'Mensagem para o agente' }).fill(segundoTurno)
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await expect(page.getByRole('article').getByText(segundoTurno, { exact: true })).toBeVisible({ timeout: 15_000 })
  const resposta = page.getByText(/vermelh/i).last()
  for (let etapa = 0; etapa < 2; etapa++) {
    await expect(resposta.or(permitir).first()).toBeVisible({ timeout: 45_000 })
    if (await resposta.isVisible()) break
    await permitir.click()
  }
  await expect(resposta).toBeVisible({ timeout: 80_000 })
  await expect(page.getByText(/Inspeção direcionada do vídeo a partir de 73 s/).last()).toBeVisible()
  await expect(recibos).toHaveCount(2)
  await expect(recibos.last()).toContainText('resposta recebida')
})
