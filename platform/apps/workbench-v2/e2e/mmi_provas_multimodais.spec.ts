import { spawn, spawnSync, type ChildProcess } from 'node:child_process'
import { createServer, type Server } from 'node:http'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync, openSync, closeSync, fstatSync, ftruncateSync, writeSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { expect, test } from '@playwright/test'
import { PNG } from 'pngjs'
import jpeg from 'jpeg-js'
import { lerDigitos } from './fixtures/lerDigitosSonda'
import { pdfDeTeste } from '../src/server/session-persistence/attachments/pdfFixture.test-helper'

const port = 5232, base = `http://127.0.0.1:${port}`, modelo = 'sonda-sintetica'
const headers = { Origin: base, 'Sec-Fetch-Site': 'same-origin', 'Content-Type': 'application/json' }
let app: ChildProcess, provedor: Server, pasta: string, endpoint = '', chamadas = 0, todasChamadas = 0, ignorar = false, falha = ''
let anunciarCapacidades = false
let imagemFria: { sondas: number; real: number; bytes: Buffer; capacidade?: boolean; rejeitarPin?: boolean; vazamentos?: number } | undefined
let esperaSonda: { promessa: Promise<void>; recebeu: boolean } | undefined
let jpegPorCaminho: string | undefined
let audioPorCaminho: { caminho: string; bytes: Buffer; enviado: boolean; derivado?: boolean } | undefined
let mp3Derivado: Buffer | undefined
let loteComAmostras = false

test.setTimeout(120_000)
function lerAudio(bytes: Buffer): string {
  const janelas: boolean[] = []
  for (let inicio = 44; inicio < bytes.length; inicio += 8000) {
    let ativo = false
    for (let i = inicio; i < Math.min(inicio + 8000, bytes.length); i += 2) ativo ||= Math.abs(bytes.readInt16LE(i)) > 300
    janelas.push(ativo)
  }
  const grupos: number[] = []
  let quantidade = 0, silencio = 0
  for (const ativo of janelas) {
    if (ativo) { if (silencio > 4 && quantidade) { grupos.push(quantidade); quantidade = 0 }; quantidade++; silencio = 0 }
    else silencio++
  }
  if (quantidade) grupos.push(quantidade)
  return grupos.join(' ')
}
function lerPdf(bytes: Buffer): string {
  const texto = bytes.toString('ascii'), codigo = texto.match(/\((\d{5})\) Tj/)?.[1]
  if (!codigo || !texto.includes('/Count 2')) throw new Error('PDF sintético inválido')
  const cor = texto.includes('1 0 0 rg') ? 'vermelho' : texto.includes('0 1 0 rg') ? 'verde' : 'azul'
  return `${codigo} ${cor}`
}
function lerVideo(bytes: Buffer): string {
  const script = `import av,io,sys\nv=av.open(io.BytesIO(sys.stdin.buffer.read()),format='mov')\nf=list(v.decode(video=0))\na=f[0].to_ndarray(format='rgb24'); b=f[6].to_ndarray(format='rgb24')\nassert int(a[25,25,0]) < 20 and int(b[85,220,0]) > 230\nd=['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111','111001001001001','111101111101111','111101111001111']\nprint(''.join(str(d.index(''.join('1' if int(b[25+(i//3)*10,25+p*42+(i%3)*10,0]) < 128 else '0' for i in range(15)))) for p in range(5)))`
  const saida = spawnSync(process.env.AGENTE_WINDOW_VIDEO_PYTHON!, ['-I', '-c', script], { input: bytes, encoding: 'utf8' })
  if (saida.status !== 0) throw new Error(saida.stderr)
  return saida.stdout.trim()
}
async function iniciarApp() {
  app = spawn(process.execPath, [resolve('server.mjs')], { cwd: process.cwd(), stdio: 'ignore', env: { ...process.env, HOST: '127.0.0.1', PORT: String(port), AGENTE_WINDOW_TEST_HOME: pasta, AGENTE_WINDOW_DATA_DIR: join(pasta, 'data'), AGENTE_WINDOW_PROVIDERS_PATH: join(pasta, 'providers.json'), AGENTE_WINDOW_PERSONALIZACOES_PATH: join(pasta, 'personalizacoes.json'), AGENTE_WINDOW_SETTINGS_PATH: join(pasta, 'settings.json'), FS_TEST_ROOT: pasta, AGENTE_WINDOW_WHISPER_PYTHON: process.env.AGENTE_WINDOW_WHISPER_PYTHON ?? '', AGENTE_WINDOW_WHISPER_MODEL: process.env.AGENTE_WINDOW_WHISPER_MODEL ?? '' } })
  await expect.poll(async () => { try { return (await fetch(`${base}/health`)).status } catch { return 0 } }, { timeout: 60_000 }).toBe(200)
}
test.beforeAll(async () => {
  pasta = mkdtempSync(join(tmpdir(), 'mmi-provas-prod-'))
  provedor = createServer((req, res) => {
    todasChamadas++
    if (req.method === 'GET' && req.url === '/model/info' && anunciarCapacidades) {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ data: [{ model_name: modelo, model_info: {
        supports_audio_input: true, supports_video_input: false, ...(imagemFria && { supports_vision: imagemFria.capacidade ?? true }),
      } }] }))
      return
    }
    if (req.method !== 'POST') { res.writeHead(404); res.end(); return }
    const partes: Buffer[] = []
    req.on('data', b => partes.push(b))
    req.on('end', () => {
      try {
        const bruto = Buffer.concat(partes).toString('utf8')
        if (imagemFria && bruto.includes(imagemFria.bytes.toString('base64'))) imagemFria.vazamentos = (imagemFria.vazamentos ?? 0) + 1
        const corpo = JSON.parse(bruto)
        if (req.url !== '/v1/chat/completions' || !corpo.stream || ![modelo, 'deployment-fixo'].includes(corpo.model)) throw new Error('Rota inválida')
        chamadas++
        const ultima = corpo.messages.at(-1)
        const p = ultima.content
        if (loteComAmostras && Array.isArray(p) && p[0]?.text === 'Descreva cada uma das três mídias sintéticas.') {
          const imagens = p.filter((parte: { type: string }) => parte.type === 'image_url')
          const textos = p.filter((parte: { type: string }) => parte.type === 'text').slice(1)
          const quadro = PNG.sync.read(Buffer.from(imagens[1].image_url.url.split(',')[1], 'base64'))
          const pixel = (x: number, y: number, canal: number) => quadro.data[(y * quadro.width + x) * 4 + canal]
          if (corpo.model !== 'deployment-fixo' || !corpo.disable_fallbacks || imagens.length !== 2 || p.length !== 7 ||
              !p[1].text?.includes('"fonte":"imagem-lote.png","tipo":"imagem anexada"') || p[2].type !== 'image_url' ||
              !p[3].text?.includes('"fonte":"cenas-lote.mp4","tipo":"painel de quadros do vídeo"') || p[4].type !== 'image_url' ||
              quadro.width !== 768 || quadro.height !== 864 || pixel(128, 128, 0) < 200 || pixel(640, 704, 2) < 200 ||
              !textos.some((parte: { text: string }) => /fala-lote\.mp3.*madeira/iu.test(parte.text))) {
            throw new Error('Lote misto não recebeu as três fontes esperadas: ' + JSON.stringify({ modelo: corpo.model, fixado: corpo.disable_fallbacks,
              tipos: p.map((parte: { type: string }) => parte.type), dimensoes: [quadro.width, quadro.height],
              cores: [pixel(128, 128, 0), pixel(640, 704, 2)], transcricaoMp3: textos.some((parte: { text: string }) => /fala-lote\.mp3.*madeira/iu.test(parte.text)) }))
          }
          const amostras = textos.find((parte: { text: string }) => /Quadro 1.*Quadro 9/iu.test(parte.text))
          if (!amostras || !/Áudio de.*madeira/iu.test(amostras.text)) throw new Error(`Fala da amostra sintética ausente: ${amostras?.text ?? 'sem amostras'}`)
          res.writeHead(200, { 'Content-Type': 'text/event-stream', 'x-litellm-model-id': 'deployment-fixo' })
          res.end(`data: ${JSON.stringify({ choices: [{ delta: { content: 'Imagem, voz e cenas recebidas.' } }] })}\n\ndata: [DONE]\n\n`)
          return
        }
        if (jpegPorCaminho && typeof p === 'string' && p.includes('Analise o JPEG indicado.')) {
          res.writeHead(200, { 'Content-Type': 'text/event-stream' })
          res.end('data: ' + JSON.stringify({ choices: [{ delta: { tool_calls: [{ index: 0, id: 'ler-jpeg', type: 'function', function: { name: 'ler', arguments: JSON.stringify({ caminho: jpegPorCaminho }) } }] }, finish_reason: 'tool_calls' }] }) + '\n\ndata: [DONE]\n\n'); return
        }
        if (jpegPorCaminho && ultima.role === 'tool') {
          res.writeHead(200, { 'Content-Type': 'text/event-stream' })
          res.end('data: ' + JSON.stringify({ choices: [{ delta: { content: String(p).includes('Imagem vermelha recebida.') ? 'JPEG por caminho analisado.' : 'Falha no JPEG por caminho.' } }] }) + '\n\ndata: [DONE]\n\n'); return
        }
        if (imagemFria && Array.isArray(p) && p[1]?.type === 'image_url') {
          if (!corpo.disable_fallbacks || req.headers['x-litellm-num-retries'] !== '0') throw new Error('Visão sem pin')
          const imagem = Buffer.from(p[1].image_url.url.split(',')[1], 'base64')
          let texto: string
          if (p[0].text.includes('cinco dígitos')) {
            if (imagem.equals(imagemFria.bytes)) throw new Error('JPEG enviado como sonda')
            texto = lerDigitos(imagem); if (!/^\d{5}$/.test(texto)) throw new Error('sonda inválida')
            imagemFria.sondas++
            if (imagemFria.rejeitarPin && corpo.model === 'deployment-fixo') { res.writeHead(403); res.end('pin negado'); return }
          } else {
            imagemFria.real++
            if (imagemFria.sondas !== 2 || corpo.model !== 'deployment-fixo') throw new Error('JPEG antes de prova fixada')
            const raster = p[1].image_url.url.startsWith('data:image/jpeg;') ? jpeg.decode(imagem) : PNG.sync.read(imagem)
            if (raster.width !== 2 || raster.height !== 2 || raster.data[0] < 220 || raster.data[1] > 40 || (!jpegPorCaminho && !imagem.equals(imagemFria.bytes))) throw new Error('JPEG real divergente')
            texto = 'Imagem vermelha recebida.'
          }
          const responder = () => { res.writeHead(200, { 'Content-Type': 'text/event-stream', 'x-litellm-model-id': 'deployment-fixo' })
            res.end(`data: ${JSON.stringify({ choices: [{ delta: { content: texto } }] })}\n\ndata: [DONE]\n\n`) }
          if (esperaSonda && p[0].text.includes('cinco dígitos') && imagemFria.sondas === 1) { esperaSonda.recebeu = true; void esperaSonda.promessa.then(responder) }
          else responder()
          return
        }
        if (audioPorCaminho && typeof p === 'string' && p.includes('Analise o áudio indicado.')) {
          if (!corpo.tools?.some((t: { function: { name: string } }) => t.function.name === 'ler')) throw new Error('Ferramenta de leitura indisponível')
          res.writeHead(200, { 'Content-Type': 'text/event-stream' })
          const chamada = { index: 0, id: 'ler-audio-sintetico', type: 'function', function: { name: 'ler', arguments: JSON.stringify({ caminho: audioPorCaminho.caminho }) } }
          res.end('data: ' + JSON.stringify({ choices: [{ delta: { tool_calls: [chamada] }, finish_reason: 'tool_calls' }] }) + '\n\ndata: [DONE]\n\n')
          return
        }
        if (audioPorCaminho && ultima.role === 'tool') {
          if (audioPorCaminho.derivado && (corpo.model !== 'deployment-fixo' || !corpo.disable_fallbacks || req.headers['x-litellm-num-retries'] !== '0')) throw new Error('Continuação recebeu texto sem fixar a rota')
          res.writeHead(200, { 'Content-Type': 'text/event-stream', ...(audioPorCaminho.derivado && { 'x-litellm-model-id': 'deployment-fixo' }) })
          res.end('data: ' + JSON.stringify({ choices: [{ delta: { content: String(p).includes('Áudio do caminho recebido.') ? 'Análise pelo caminho concluída.' : 'Falha ao analisar pelo caminho.' } }] }) + '\n\ndata: [DONE]\n\n')
          return
        }
        if (audioPorCaminho && Array.isArray(p) && p[0]?.text.includes('Analise o áudio indicado.')) {
          const compativel = audioPorCaminho.derivado
            ? p[1]?.type === 'text' && /mesa.*madeira/iu.test(p[1].text) && !bruto.includes(audioPorCaminho.bytes.toString('base64'))
            : p[1]?.type === 'input_audio' && Buffer.from(p[1].input_audio.data, 'base64').equals(audioPorCaminho.bytes)
          if (corpo.model !== 'deployment-fixo' || !corpo.disable_fallbacks || !compativel) throw new Error('Áudio ou destino divergente')
          audioPorCaminho.enviado = true
          res.writeHead(200, { 'Content-Type': 'text/event-stream', 'x-litellm-model-id': 'deployment-fixo' })
          res.end('data: ' + JSON.stringify({ choices: [{ delta: { content: 'Áudio do caminho recebido.' } }] }) + '\n\ndata: [DONE]\n\n')
          return
        }
        if (typeof p === 'string' && ['Aguarde instruções.', 'Veja o vídeo incompatível.', 'Descreva esta imagem.'].includes(p)) {
          res.writeHead(200, { 'Content-Type': 'text/event-stream', 'x-litellm-model-id': 'deployment-fixo' })
          res.end(`data: ${JSON.stringify({ choices: [{ delta: { content: 'Arquivo guardado.' } }] })}\n\ndata: [DONE]\n\n`); return
        }
        if (!corpo.disable_fallbacks || req.headers['x-litellm-num-retries'] !== '0') throw new Error('Pin inválido')
        let resposta: string
        if (p[1].type === 'text') {
          if (p[1].text.includes('DOCUMENTO SINTETICO 58193') && !JSON.stringify(corpo).includes(pdfDeTeste('DOCUMENTO SINTETICO 58193').toString('base64'))) resposta = 'Documento analisado: 58193.'
          else if (p[1].text.toLowerCase().includes('madeira') && !JSON.stringify(corpo).includes(readFileSync(resolve('e2e/fixtures/frase-lanterna.wav')).toString('base64'))) {
            if (mp3Derivado && (!/mesa.*madeira/iu.test(p[1].text) || p.some((parte: { type: string }) => parte.type !== 'text') ||
                bruto.includes(mp3Derivado.toString('base64')) || !p[1].text.includes('fala-sintetica.mp3'))) throw new Error('Original MP3 inesperado ou transcrição sem fonte')
            resposta = 'A frase menciona madeira.'
          }
          else throw new Error('texto derivado inesperado ou WAV bruto enviado')
        } else if (p[1].type === 'input_audio') resposta = lerAudio(Buffer.from(p[1].input_audio.data, 'base64'))
        else if (p[1].type === 'video_url') {
          const [prefixo, dados] = p[1].video_url.url.split(',')
          if (prefixo !== 'data:video/mp4;base64') throw new Error('MIME inesperado')
          const bytes = Buffer.from(dados, 'base64')
          const codec = spawnSync(process.env.AGENTE_WINDOW_VIDEO_PYTHON!, ['-I', '-c', "import av,io,sys; print(av.open(io.BytesIO(sys.stdin.buffer.read())).streams.video[0].codec_context.name)"], { input: bytes, encoding: 'utf8' })
          if (codec.status !== 0 || codec.stdout.trim() !== 'h264') throw new Error('Codec inesperado')
          resposta = lerVideo(bytes)
        } else if (p[1].type === 'file') {
          const [prefixo, dados] = p[1].file.file_data.split(',')
          resposta = prefixo === 'data:application/pdf;base64' ? lerPdf(Buffer.from(dados, 'base64')) : prefixo === 'data:video/mp4;base64' ? lerVideo(Buffer.from(dados, 'base64')) : (() => { throw new Error('MIME inesperado') })()
        } else throw new Error('Bloco inesperado')
        if (p[0].text.includes(resposta)) throw new Error('Marcador vazou na pergunta')
        const delta = ignorar ? 'não sei' : resposta
        res.writeHead(200, { 'Content-Type': 'text/event-stream', 'x-litellm-model-id': 'deployment-fixo' })
        res.end(`data: ${JSON.stringify({ choices: [{ delta: { content: delta } }] })}\n\ndata: [DONE]\n\n`)
      } catch (e) { falha = String(e); res.writeHead(400); res.end('fixture inválida') }
    })
  })
  provedor.listen(0, '127.0.0.1'); await once(provedor, 'listening')
  const endereco = provedor.address(); if (!endereco || typeof endereco === 'string') throw new Error('Servidor sem porta')
  endpoint = `http://127.0.0.1:${endereco.port}/v1`
  await iniciarApp()
  const resposta = await fetch(`${base}/api/providers`, { method: 'PUT', headers, body: JSON.stringify({ ativo: 'openai-compat', provedores: { 'openai-compat': { nome: 'Provedor sintético', baseUrl: endpoint, modelo, modelosHabilitados: [modelo], apiKey: 'fixture' } } }) })
  expect(resposta.ok).toBe(true)
})
test.afterAll(async () => {
  if (app?.exitCode === null) { const fim = once(app, 'exit'); app.kill('SIGKILL'); await fim }
  if (provedor) { provedor.closeAllConnections(); await new Promise<void>(r => provedor.close(() => r())) }
  if (pasta) rmSync(pasta, { recursive: true, force: true })
})

test('produção: JPEG anexado no Auto frio sonda antes do envio em um clique', async ({ page }) => {
  const bytes = Buffer.from(jpeg.encode({ width: 2, height: 2, data: Buffer.from([255, 0, 0, 255, 255, 0, 0, 255, 255, 0, 0, 255, 255, 0, 0, 255]) }).data)
  imagemFria = { sondas: 0, real: 0, bytes }; anunciarCapacidades = true
  try {
    await page.goto(base)
    await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
    await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Descreva esta imagem.')
    await page.getByLabel('Selecionar arquivos para anexar').setInputFiles({ name: 'foto, espaço.jpg', mimeType: 'image/jpeg', buffer: bytes })
    await page.getByRole('button', { name: 'Enviar mensagem' }).click()
    await expect(page.getByText('Imagem vermelha recebida.', { exact: true })).toBeVisible({ timeout: 45_000 })
    expect(imagemFria, falha).toMatchObject({ sondas: 2, real: 1 })
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await page.reload(); await expect(page.getByRole('treeitem').filter({ hasText: 'foto, espaço.jpg' })).toBeVisible()
  } finally { imagemFria = undefined; anunciarCapacidades = false }
})

test('produção: MP3 anexado é transcrito no Windows e chega como texto ao destino de visão comprovado', async ({ page }) => {
  test.skip(!process.env.AGENTE_WINDOW_WHISPER_PYTHON || !process.env.AGENTE_WINDOW_WHISPER_MODEL, 'Requer o transcritor local.')
  const fim = once(app, 'exit'); app.kill('SIGKILL'); await fim; await iniciarApp()
  const programa = 'import av,io,sys\na=av.open(io.BytesIO(sys.stdin.buffer.read()),format="wav")\nsaida=io.BytesIO()\nb=av.open(saida,"w",format="mp3")\ns=b.add_stream("mp3",rate=16000,layout="mono")\nfor f in a.decode(audio=0): b.mux(s.encode(f))\nb.mux(s.encode(None)); b.close(); a.close(); sys.stdout.buffer.write(saida.getvalue())'
  const convertido = spawnSync(process.env.AGENTE_WINDOW_WHISPER_PYTHON!, ['-I', '-c', programa], { input: readFileSync(resolve('e2e/fixtures/frase-lanterna.wav')), timeout: 10_000 })
  expect(convertido.status, convertido.stderr.toString()).toBe(0)
  mp3Derivado = convertido.stdout
  const bytes = Buffer.from(jpeg.encode({ width: 2, height: 2, data: Buffer.from([255, 0, 0, 255, 255, 0, 0, 255, 255, 0, 0, 255, 255, 0, 0, 255]) }).data)
  imagemFria = { sondas: 0, real: 0, bytes }
  anunciarCapacidades = true
  try {
    await page.goto(base)
    await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
    await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Descreva esta imagem.')
    await page.getByLabel('Selecionar arquivos para anexar').setInputFiles({ name: 'imagem.jpg', mimeType: 'image/jpeg', buffer: bytes })
    await page.getByRole('button', { name: 'Enviar mensagem' }).click()
    await expect(page.getByText('Imagem vermelha recebida.', { exact: true })).toBeVisible()
    await page.getByRole('textbox', { name: 'Mensagem para o agente' }).fill('O que diz o áudio anexado?')
    await page.locator('.chat-input-container input[type="file"]').first().setInputFiles({ name: 'fala-sintetica.mp3', mimeType: 'audio/mpeg', buffer: mp3Derivado })
    await page.getByRole('button', { name: 'Enviar mensagem' }).click()
    await expect(page.getByRole('dialog')).toContainText('transcrição local de áudio')
    await page.getByRole('button', { name: 'Enviar lote' }).click()
    await expect(page.getByText('A frase menciona madeira.', { exact: true })).toBeVisible({ timeout: 60000 })
    const caminho = join(pasta, 'fala-por-caminho.mp3')
    writeFileSync(caminho, mp3Derivado)
    audioPorCaminho = { caminho, bytes: mp3Derivado, enviado: false, derivado: true }
    await page.getByRole('textbox', { name: 'Mensagem para o agente' }).fill('Analise o áudio indicado. "' + caminho + '"')
    await page.getByRole('button', { name: 'Enviar mensagem' }).click()
    const cartao = page.getByRole('group').filter({ hasText: 'Esperando você permitir' })
    await expect(cartao).toContainText('Abrir localmente o áudio indicado.')
    await cartao.getByRole('button', { name: 'Permitir esta mexida' }).click()
    await expect(cartao).toContainText('enviar somente o texto ao destino comprovado')
    expect(audioPorCaminho.enviado).toBe(false)
    await cartao.getByRole('button', { name: 'Permitir esta mexida' }).click()
    await expect(page.getByText('Análise pelo caminho concluída.', { exact: true })).toBeVisible({ timeout: 60000 })
    expect(audioPorCaminho.enviado, falha).toBe(true)
  } finally { imagemFria = undefined; anunciarCapacidades = false; mp3Derivado = undefined; audioPorCaminho = undefined }
})

test('produção: lote frio envia PNG, transcrição MP3 e amostras com áudio de MP4 acima de 64 MiB', async ({ page }) => {
  test.setTimeout(180_000)
  test.skip(!process.env.AGENTE_WINDOW_VIDEO_PYTHON || !process.env.AGENTE_WINDOW_WHISPER_MODEL, 'Requer os motores locais.')
  test.skip(spawnSync('ffmpeg', ['-version'], { windowsHide: true }).status !== 0, 'Requer FFmpeg para gerar o fixture sintético.')
  const fim = once(app, 'exit'); app.kill('SIGKILL'); await fim; await iniciarApp()
  const video = join(pasta, 'cenas-lote.mp4'), mp3 = join(pasta, 'fala-lote.mp3'), png = join(pasta, 'imagem-lote.png')
  const guardado = join(pasta, 'guardado.dat')
  writeFileSync(guardado, 'Dado sintético em formato fora do plano.')
  const wav = resolve('e2e/fixtures/frase-lanterna.wav')
  const gerar = (...args: string[]) => {
    const comando = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', ...args], { timeout: 30_000, windowsHide: true })
    expect(comando.status, comando.stderr?.toString()).toBe(0)
  }
  gerar('-i', wav, '-b:a', '96k', mp3)
  gerar('-f', 'lavfi', '-i', 'color=c=red:s=192x192:r=4:d=10', '-f', 'lavfi', '-i', 'color=c=blue:s=192x192:r=4:d=10', '-i', wav,
    '-filter_complex', '[0:v][1:v]concat=n=2:v=1:a=0[v];[2:a]adelay=8000:all=1,apad[a]',
    '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-t', '20', video)
  const fd = openSync(video, 'r+'), tamanho = 65 * 1024 * 1024
  try {
    const inicial = fstatSync(fd).size, bloco = Buffer.alloc(8)
    bloco.writeUInt32BE(tamanho - inicial); bloco.write('free', 4)
    writeSync(fd, bloco, 0, bloco.length, inicial); ftruncateSync(fd, tamanho)
  } finally { closeSync(fd) }
  const imagem = new PNG({ width: 2, height: 2 }); imagem.data.fill(255)
  const bytes = PNG.sync.write(imagem)
  writeFileSync(png, bytes)
  loteComAmostras = true
  falha = ''
  imagemFria = { sondas: 0, real: 0, bytes }
  anunciarCapacidades = true
  try {
    await page.goto(base)
    await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
    await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Descreva cada uma das três mídias sintéticas.')
    await page.getByLabel('Selecionar arquivos para anexar').setInputFiles([png, mp3, video, guardado])
    await page.getByRole('button', { name: 'Enviar mensagem' }).click()
    const dialogo = page.getByRole('dialog')
    await expect(dialogo).toContainText('amostras de vídeo com horários', { timeout: 45000 })
    await expect(dialogo).toContainText('fala-lote.mp3')
    await expect(dialogo).toContainText('imagem-lote.png')
    await expect(dialogo).toContainText(/ficarão apenas armazenados.*guardado.dat/iu)
    await dialogo.getByRole('button', { name: 'Enviar lote' }).click()
    const retorno = page.getByText('Imagem, voz e cenas recebidas.', { exact: true })
    await expect.poll(async () => falha || await retorno.count(), { timeout: 120000 }).not.toBe(0)
    expect(falha).toBe('')
    await expect(retorno).toBeVisible()
    await page.reload()
    const recibo = page.getByRole('list', { name: 'Resultados do lote de anexos' })
    await expect(recibo).toContainText('amostras de vídeo com horários e transcrição de trechos')
  } finally { loteComAmostras = false; imagemFria = undefined; anunciarCapacidades = false }
})

test('produção: JPEG por caminho com vírgula e espaço só sonda após autorização individual', async ({ page }) => {
  const fim = once(app, 'exit'); app.kill('SIGKILL'); await fim; await iniciarApp()
  const bytes = Buffer.from(jpeg.encode({ width: 2, height: 2, data: Buffer.from([255, 0, 0, 255, 255, 0, 0, 255, 255, 0, 0, 255, 255, 0, 0, 255]) }).data)
  imagemFria = { sondas: 0, real: 0, bytes }; anunciarCapacidades = true
  jpegPorCaminho = join(pasta, 'foto, com espaço.jpg'); writeFileSync(jpegPorCaminho, bytes)
  try {
    await page.goto(base)
    await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
    await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Analise o JPEG indicado. "' + jpegPorCaminho + '"')
    await page.getByRole('button', { name: 'Enviar mensagem' }).click()
    const cartao = page.getByRole('group').filter({ hasText: 'Esperando você permitir' }).filter({ hasText: 'Enviar o arquivo indicado' })
    await expect(cartao).toHaveCount(1)
    expect(imagemFria).toMatchObject({ sondas: 0, real: 0 })
    await cartao.getByRole('button', { name: 'Negar esta mexida' }).click()
    await expect(page.getByText('Falha no JPEG por caminho.', { exact: true })).toBeVisible({ timeout: 30_000 })
    expect(imagemFria).toMatchObject({ sondas: 0, real: 0 })
    await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
    await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Analise o JPEG indicado. "' + jpegPorCaminho + '"')
    await page.getByRole('button', { name: 'Enviar mensagem' }).click()
    await expect(cartao).toHaveCount(1)
    await cartao.getByRole('button', { name: /Permitir/ }).first().click()
    await expect(page.getByText('JPEG por caminho analisado.', { exact: true })).toBeVisible({ timeout: 45_000 })
    expect(imagemFria, falha).toMatchObject({ sondas: 2, real: 1 })
    expect(readFileSync(jpegPorCaminho)).toEqual(bytes)
  } finally { imagemFria = undefined; jpegPorCaminho = undefined; anunciarCapacidades = false; chamadas = 0 }
})

test('produção: seleção explícita em projeto envia JPEG frio após pin e preserva download', async ({ page, request }) => {
  const fim = once(app, 'exit'); app.kill('SIGKILL'); await fim; await iniciarApp()
  const bytes = Buffer.from(jpeg.encode({ width: 2, height: 2, data: Buffer.from([255, 0, 0, 255, 255, 0, 0, 255, 255, 0, 0, 255, 255, 0, 0, 255]) }).data)
  imagemFria = { sondas: 0, real: 0, bytes }; anunciarCapacidades = true
  const projeto = join(pasta, 'projeto imagem'); mkdirSync(projeto, { recursive: true })
  try {
    await page.goto(base)
    await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
    await page.getByTestId('landing-contexto').click()
    const caminho = page.getByLabel('Buscar ou digitar caminho da pasta')
    await caminho.fill(projeto); await caminho.press('Enter')
    await expect(page.getByTestId('landing-contexto')).toHaveAttribute('aria-label', /Workspace atual:/)
    await page.getByTestId('landing-modelo-topo').click()
    await page.getByRole('menu', { name: 'Modelos disponíveis' }).getByRole('menuitemradio').filter({ hasText: modelo }).click()
    await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Descreva esta imagem.')
    await page.getByLabel('Selecionar arquivos para anexar').setInputFiles({ name: 'projeto, foto.jpg', mimeType: 'image/jpeg', buffer: bytes })
    await page.getByRole('button', { name: 'Enviar mensagem' }).click()
    await expect(page.getByText('Imagem vermelha recebida.', { exact: true })).toBeVisible({ timeout: 45_000 })
    expect(imagemFria, falha).toMatchObject({ sondas: 2, real: 1, vazamentos: 1 })
    const sid = await page.evaluate(() => localStorage.getItem('workbench.sessions.active.v1'))
    await expect.poll(async () => {
      const r = await request.get(`${base}/api/sessions/${sid}`, { headers }); const s = (await r.json()).session
      return s.chats[0].messages.some((m: { resultadosVisao?: Array<{ estado: string }> }) => m.resultadosVisao?.some(x => x.estado === 'concluido'))
    }).toBe(true)
    const sessao = (await (await request.get(`${base}/api/sessions/${sid}`, { headers })).json()).session
    const anexo = sessao.chats[0].messages.find((m: { attachments?: unknown[] }) => m.attachments?.length).attachments[0]
    const download = await request.get(`${base}/api/sessions/${sid}/chats/${sessao.chats[0].id}/attachments/${anexo.artifactId}?download=1`, { headers })
    expect(await download.body()).toEqual(bytes)
  } finally { imagemFria = undefined; anunciarCapacidades = false; chamadas = 0 }
})

for (const cenario of ['pin-negado', 'capacidade-negativa'] as const) test(`produção: ${cenario} preserva JPEG sem transmitir bytes`, async ({ page }) => {
  const fim = once(app, 'exit'); app.kill('SIGKILL'); await fim; await iniciarApp()
  const bytes = Buffer.from(jpeg.encode({ width: 2, height: 2, data: Buffer.from([255, 0, 0, 255, 255, 0, 0, 255, 255, 0, 0, 255, 255, 0, 0, 255]) }).data)
  imagemFria = { sondas: 0, real: 0, bytes, capacidade: cenario !== 'capacidade-negativa', rejeitarPin: cenario === 'pin-negado' }; anunciarCapacidades = true
  try {
    await page.goto(base)
    await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
    await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Descreva esta imagem.')
    await page.getByLabel('Selecionar arquivos para anexar').setInputFiles({ name: 'preservado.jpg', mimeType: 'image/jpeg', buffer: bytes })
    await page.getByRole('button', { name: 'Enviar mensagem' }).click()
    await expect(page.getByText('Arquivo guardado.', { exact: true })).toBeVisible({ timeout: 45_000 })
    expect(imagemFria).toMatchObject({ sondas: cenario === 'pin-negado' ? 2 : 0, real: 0 })
    expect(imagemFria.vazamentos ?? 0).toBe(0)
    await page.reload(); await expect(page.getByRole('treeitem').filter({ hasText: 'preservado.jpg' })).toBeVisible()
    await expect(page.getByRole('list', { name: 'Anexos enviados' })).toContainText(cenario === 'pin-negado' ? 'recusou a verificação do destino fixado' : 'não aceita imagens')
  } finally { imagemFria = undefined; anunciarCapacidades = false; chamadas = 0 }
})

test('produção: modelo somente texto bloqueia JPEG uma vez sem sonda nem terminal', async ({ page }) => {
  const fim = once(app, 'exit'); app.kill('SIGKILL'); await fim; await iniciarApp()
  const bytes = Buffer.from(jpeg.encode({ width: 2, height: 2, data: Buffer.from([255, 0, 0, 255, 255, 0, 0, 255, 255, 0, 0, 255, 255, 0, 0, 255]) }).data)
  imagemFria = { sondas: 0, real: 0, bytes, capacidade: false }; anunciarCapacidades = true
  jpegPorCaminho = join(pasta, 'imagem somente texto.jpg'); writeFileSync(jpegPorCaminho, bytes)
  try {
    await page.goto(base); await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
    await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Analise o JPEG indicado. "' + jpegPorCaminho + '"')
    const antes = chamadas
    await page.getByRole('button', { name: 'Enviar mensagem' }).click()
    const cartao = page.getByRole('group').filter({ hasText: 'Esperando você permitir' }).filter({ hasText: 'Enviar o arquivo indicado' })
    await expect(cartao).toHaveCount(1); await cartao.getByRole('button', { name: /Permitir/ }).first().click()
    await expect(page.getByText(/O modelo selecionado declara que não aceita imagens/).first()).toBeVisible({ timeout: 30_000 })
    expect(chamadas - antes).toBe(1); expect(imagemFria).toMatchObject({ sondas: 0, real: 0 })
    await expect(page.getByRole('group', { name: /Ferramenta: Executar/ })).toHaveCount(0)
    expect(readFileSync(jpegPorCaminho)).toEqual(bytes)
  } finally { imagemFria = undefined; jpegPorCaminho = undefined; anunciarCapacidades = false; chamadas = 0 }
})

test('produção: seleção explícita no projeto analisa JPEG por caminho sob autorização', async ({ page }) => {
  const fim = once(app, 'exit'); app.kill('SIGKILL'); await fim; await iniciarApp()
  const bytes = Buffer.from(jpeg.encode({ width: 2, height: 2, data: Buffer.from([255, 0, 0, 255, 255, 0, 0, 255, 255, 0, 0, 255, 255, 0, 0, 255]) }).data)
  imagemFria = { sondas: 0, real: 0, bytes }; anunciarCapacidades = true
  const projeto = join(pasta, 'projeto caminho'); mkdirSync(projeto, { recursive: true })
  jpegPorCaminho = join(projeto, 'foto, caminho.jpg'); writeFileSync(jpegPorCaminho, bytes)
  try {
    await page.goto(base)
    await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
    await page.getByTestId('landing-contexto').click()
    const caminho = page.getByLabel('Buscar ou digitar caminho da pasta')
    await caminho.fill(projeto); await caminho.press('Enter')
    await expect(page.getByTestId('landing-contexto')).toHaveAttribute('aria-label', /Workspace atual:/)
    await page.getByTestId('landing-modelo-topo').click()
    await page.getByRole('menu', { name: 'Modelos disponíveis' }).getByRole('menuitemradio').filter({ hasText: modelo }).click()
    await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Analise o JPEG indicado. "' + jpegPorCaminho + '"')
    await page.getByRole('button', { name: 'Enviar mensagem' }).click()
    const cartao = page.getByRole('group').filter({ hasText: 'Esperando você permitir' }).filter({ hasText: 'Enviar o arquivo indicado' })
    await expect(cartao).toHaveCount(1); expect(imagemFria).toMatchObject({ sondas: 0, real: 0 })
    await cartao.getByRole('button', { name: /Permitir/ }).first().click()
    await expect(page.getByText('JPEG por caminho analisado.', { exact: true })).toBeVisible({ timeout: 45_000 })
    expect(imagemFria, falha).toMatchObject({ sondas: 2, real: 1 }); expect(readFileSync(jpegPorCaminho)).toEqual(bytes)
  } finally { imagemFria = undefined; jpegPorCaminho = undefined; anunciarCapacidades = false; chamadas = 0 }
})

test('produção: troca do arquivo durante a sonda impede envio de qualquer versão pessoal', async ({ page }) => {
  const fim = once(app, 'exit'); app.kill('SIGKILL'); await fim; await iniciarApp()
  const bytes = Buffer.from(jpeg.encode({ width: 2, height: 2, data: Buffer.from([255, 0, 0, 255, 255, 0, 0, 255, 255, 0, 0, 255, 255, 0, 0, 255]) }).data)
  falha = ''; imagemFria = { sondas: 0, real: 0, bytes }; anunciarCapacidades = true
  jpegPorCaminho = join(pasta, 'mutavel.jpg'); writeFileSync(jpegPorCaminho, bytes)
  let liberar!: () => void
  esperaSonda = { promessa: new Promise<void>(resolve => { liberar = resolve }), recebeu: false }
  try {
    await page.goto(base)
    await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
    await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Analise o JPEG indicado. "' + jpegPorCaminho + '"')
    await page.getByRole('button', { name: 'Enviar mensagem' }).click()
    const cartao = page.getByRole('group').filter({ hasText: 'Esperando você permitir' }).filter({ hasText: 'Enviar o arquivo indicado' })
    await expect(cartao).toHaveCount(1); await cartao.getByRole('button', { name: /Permitir/ }).first().click()
    await expect.poll(() => esperaSonda?.recebeu).toBe(true)
    writeFileSync(jpegPorCaminho, Buffer.from('outra versão sintética')); liberar()
    try { await expect(page.getByText('Falha no JPEG por caminho.', { exact: true })).toBeVisible({ timeout: 45_000 }) }
    catch (erro) { throw new Error(`Resposta final ausente; erro da fixture: ${falha || 'nenhum'}; sondas: ${imagemFria?.sondas}; chamadas: ${chamadas}`, { cause: erro }) }
    expect(imagemFria).toMatchObject({ sondas: 2, real: 0 }); expect(imagemFria.vazamentos ?? 0).toBe(0)
    expect(readFileSync(jpegPorCaminho, 'utf8')).toBe('outra versão sintética')
  } finally { liberar(); esperaSonda = undefined; imagemFria = undefined; jpegPorCaminho = undefined; anunciarCapacidades = false; chamadas = 0 }
})

test('produção: troca do Auto enquanto sonda o caminho cancela antes de mídia real', async ({ page, request }) => {
  const fim = once(app, 'exit'); app.kill('SIGKILL'); await fim; await iniciarApp()
  const bytes = Buffer.from(jpeg.encode({ width: 2, height: 2, data: Buffer.from([255, 0, 0, 255, 255, 0, 0, 255, 255, 0, 0, 255, 255, 0, 0, 255]) }).data)
  imagemFria = { sondas: 0, real: 0, bytes }; anunciarCapacidades = true
  jpegPorCaminho = join(pasta, 'mudanca-auto.jpg'); writeFileSync(jpegPorCaminho, bytes)
  let liberar!: () => void
  esperaSonda = { promessa: new Promise<void>(resolve => { liberar = resolve }), recebeu: false }
  try {
    await page.goto(base)
    await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
    await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Analise o JPEG indicado. "' + jpegPorCaminho + '"')
    await page.getByRole('button', { name: 'Enviar mensagem' }).click()
    const cartao = page.getByRole('group').filter({ hasText: 'Esperando você permitir' }).filter({ hasText: 'Enviar o arquivo indicado' })
    await expect(cartao).toHaveCount(1); await cartao.getByRole('button', { name: /Permitir/ }).first().click()
    await expect.poll(() => esperaSonda?.recebeu).toBe(true)
    const config = await request.put(`${base}/api/providers`, { headers, data: { ativo: 'openai-compat', provedores: { 'openai-compat': {
      nome: 'Provedor sintético', baseUrl: endpoint, modelo: 'outro-modelo', modelosHabilitados: [modelo, 'outro-modelo'], apiKey: 'fixture',
    } } } })
    expect(config.status()).toBe(200); liberar()
    await expect(cartao).toHaveCount(0, { timeout: 45_000 })
    expect(imagemFria.real).toBe(0); expect(imagemFria.vazamentos ?? 0).toBe(0); expect(imagemFria.sondas).toBeLessThanOrEqual(2)
    expect(readFileSync(jpegPorCaminho)).toEqual(bytes)
  } finally {
    liberar(); esperaSonda = undefined; imagemFria = undefined; jpegPorCaminho = undefined; anunciarCapacidades = false; chamadas = 0
    await request.put(`${base}/api/providers`, { headers, data: { ativo: 'openai-compat', provedores: { 'openai-compat': { nome: 'Provedor sintético', baseUrl: endpoint, modelo, modelosHabilitados: [modelo], apiKey: 'fixture' } } } })
  }
})

test('produção: arquivo removido antes de permitir não dispara sonda nem envia JPEG', async ({ page }) => {
  const fim = once(app, 'exit'); app.kill('SIGKILL'); await fim; await iniciarApp()
  const bytes = Buffer.from(jpeg.encode({ width: 2, height: 2, data: Buffer.from([255, 0, 0, 255, 255, 0, 0, 255, 255, 0, 0, 255, 255, 0, 0, 255]) }).data)
  imagemFria = { sondas: 0, real: 0, bytes }; anunciarCapacidades = true
  jpegPorCaminho = join(pasta, 'removido, espaço.jpg'); writeFileSync(jpegPorCaminho, bytes)
  try {
    await page.goto(base)
    await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
    await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Analise o JPEG indicado. "' + jpegPorCaminho + '"')
    await page.getByRole('button', { name: 'Enviar mensagem' }).click()
    const cartao = page.getByRole('group').filter({ hasText: 'Esperando você permitir' }).filter({ hasText: 'Enviar o arquivo indicado' })
    await expect(cartao).toHaveCount(1); unlinkSync(jpegPorCaminho)
    await cartao.getByRole('button', { name: /Permitir/ }).first().click()
    await expect(page.getByText('Falha no JPEG por caminho.', { exact: true })).toBeVisible({ timeout: 30_000 })
    expect(imagemFria).toMatchObject({ sondas: 0, real: 0 }); expect(imagemFria.vazamentos ?? 0).toBe(0)
  } finally { imagemFria = undefined; jpegPorCaminho = undefined; anunciarCapacidades = false; chamadas = 0 }
})

test('produção: provas isoladas de WAV, PDF e MP4 com streaming, pin e rechecagem', async ({ request }) => {
  test.skip(!process.env.AGENTE_WINDOW_VIDEO_PYTHON, 'Gerador PyAV indisponível')
  const fim = once(app, 'exit'); app.kill('SIGKILL'); await fim; await iniciarApp()
  const modelSelection = { tipo: 'explicita', providerId: 'openai-compat', modelId: modelo }
  for (const formato of ['wav', 'pdf', 'mp4']) {
    const status = await request.post(`${base}/api/agir/multimodal`, { headers, data: { modelSelection, formato } })
    expect(status.status()).toBe(200)
    const antes = await status.json()
    expect(antes.estado).toBe('desconhecido')
    const verificacao = await request.post(`${base}/api/agir/multimodal`, { headers, data: { modelSelection, formato, verificar: antes.verificacao } })
    expect(verificacao.status(), await verificacao.text()).toBe(200)
    const prova = await verificacao.json()
    expect(prova.estado, falha).toBe('comprovado')
    expect(prova.destino).toBe('deployment-fixo')
    expect(prova.limites).toBeUndefined()
    const chamadasAntesDoPlano = chamadas
    const plano = await request.post(`${base}/api/agir/plano-anexos`, { headers, data: {
      modelSelection, itens: [{ id: 'sintetico', formato, bytes: 100 }],
    } })
    expect(plano.status(), await plano.text()).toBe(200)
    const item = (await plano.json()).itens[0]
    expect(item.representacao).not.toBe('original')
    expect(chamadas).toBe(chamadasAntesDoPlano)
    if (formato === 'mp4') { expect(prova.audioVideo).toBe('desconhecido'); expect(prova.transporteVideo).toBe('video_url') }
  }
  expect(chamadas).toBe(6)
  const consultar = await request.post(`${base}/api/agir/multimodal`, { headers, data: { modelSelection, formato: 'wav' } })
  const prova = await consultar.json()
  expect(prova.estado).toBe('comprovado'); expect(chamadas).toBe(6)
  ignorar = true
  const rechecagem = await request.post(`${base}/api/agir/multimodal`, { headers, data: { modelSelection, formato: 'wav', verificar: prova.verificacao } })
  expect((await rechecagem.json()).estado).toBe('desconhecido')
  expect(chamadas).toBe(7)
  ignorar = false
})

test('produção: fonte PDF anterior com ledger e plano reais exige nova confirmação', async ({ page, request }) => {
  ignorar = false; falha = ''
  const modelSelection = { tipo: 'explicita', providerId: 'openai-compat', modelId: modelo }
  const status = await request.post(`${base}/api/agir/multimodal`, { headers, data: { modelSelection, formato: 'pdf' } })
  const antes = await status.json()
  const verificacao = await request.post(`${base}/api/agir/multimodal`, { headers, data: { modelSelection, formato: 'pdf', verificar: antes.verificacao } })
  expect((await verificacao.json()).estado).toBe('comprovado')
  const chamadasAntes = chamadas
  let uploads = 0
  page.on('request', req => { if (req.method() === 'POST' && req.url().endsWith('/attachments/uploads')) uploads++ })
  await page.goto(base)
  await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
  await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Aguarde instruções.')
  await page.route('**/api/agir/plano-anexos', route => route.fulfill({ status: 409 }))
  await page.getByLabel('Selecionar arquivos para anexar').setInputFiles({ name: 'anterior.pdf', mimeType: 'application/pdf', buffer: pdfDeTeste('DOCUMENTO SINTETICO 58193') })
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await expect(page.getByText('Arquivo guardado.')).toBeVisible({ timeout: 30_000 })
  await page.unroute('**/api/agir/plano-anexos')
  const sid = await page.evaluate(() => localStorage.getItem('workbench.sessions.active.v1'))
  await expect.poll(async () => {
    const r = await request.get(`${base}/api/sessions/${sid}`, { headers }); const s = (await r.json()).session
    return s.chats[0].messages.some((m: { role: string; content: string }) => m.role === 'assistant' && m.content === 'Arquivo guardado.')
  }).toBe(true)
  const lida = await request.get(`${base}/api/sessions/${sid}`, { headers }), sessao = (await lida.json()).session
  const conversa = sessao.chats[0], tarefa = randomUUID()
  const origem = conversa.messages.find((m: { role: string }) => m.role === 'user'), artifactId = origem.attachments[0].artifactId
  const caminho = `${base}/api/sessions/${sid}/chats/${conversa.id}/attachments/${artifactId}?download=1`
  expect((await (await request.get(caminho, { headers })).body()).equals(pdfDeTeste('DOCUMENTO SINTETICO 58193'))).toBe(true)
  conversa.messages.push({ id: tarefa, role: 'user', content: 'Leia o PDF anterior.', time: '10:00' })
  const salva = await request.put(`${base}/api/sessions`, { headers, data: { session: sessao, expectedRevision: sessao.persistenceRevision, mutationId: randomUUID() } })
  expect(salva.status(), await salva.text()).toBe(200)
  await page.reload()
  await page.getByRole('button', { name: 'Tentar arquivos salvos' }).click()
  const seletor = page.getByRole('dialog', { name: 'Qual arquivo anterior você quer tentar?' })
  await expect(seletor).toContainText('A seleção não autoriza')
  await seletor.getByRole('button', { name: /anterior\.pdf/ }).click()
  const confirmacao = page.getByRole('dialog', { name: 'Enviar o lote de anexos ao modelo?' })
  await expect(confirmacao).toContainText('Uma tentativa anterior pode ter enviado')
  await expect(confirmacao).toContainText('o original não será enviado')
  await confirmacao.getByRole('button', { name: 'Cancelar', exact: true }).click()
  expect(chamadas).toBe(chamadasAntes + 1)
  await page.getByRole('button', { name: 'Tentar arquivos salvos' }).click()
  await seletor.getByRole('button', { name: /anterior\.pdf/ }).click()
  await confirmacao.getByRole('button', { name: 'Enviar lote' }).click()
  await expect(page.getByText('Documento analisado: 58193.')).toBeVisible({ timeout: 45_000 })
  expect(chamadas).toBe(chamadasAntes + 2); expect(uploads).toBe(1); expect(falha).toBe('')
  await page.reload()
  await expect(page.getByRole('list', { name: 'Resultados do lote de anexos' })).toContainText('anterior.pdf (texto extraído de PDF, sem OCR ou conteúdo visual)')
  expect((await (await request.get(caminho, { headers })).body()).equals(pdfDeTeste('DOCUMENTO SINTETICO 58193'))).toBe(true)
})

test('produção: cartão consulta prévia por metadados e trocar modelo não chama provedor', async ({ page }) => {
  const anterior = todasChamadas
  const previsao = process.env.AGENTE_WINDOW_WHISPER_PYTHON && process.env.AGENTE_WINDOW_WHISPER_MODEL ? 'Transcrição local' : 'suporte de envio não confirmado'
  const planos: string[] = []
  page.on('request', req => { if (req.url().endsWith('/api/agir/plano-anexos')) planos.push(req.postData() ?? '') })
  await page.goto(base)
  await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
  await page.getByLabel('Selecionar arquivos para anexar').setInputFiles({ name: 'arquivo-privado.wav', mimeType: 'audio/wav', buffer: Buffer.from('CONTEUDO-PRIVADO') })
  expect(planos).toHaveLength(0)
  await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Pergunta de teste')
  await expect(page.locator('.attachment-chip-previsao')).toContainText(previsao)
  expect(planos).toHaveLength(1)
  expect(planos[0]).not.toContain('arquivo-privado'); expect(planos[0]).not.toContain('CONTEUDO-PRIVADO'); expect(planos[0]).not.toContain('Pergunta de teste')
  await page.getByTestId('landing-modelo-topo').click()
  await page.getByRole('menu', { name: 'Modelos disponíveis' }).getByRole('menuitemradio').filter({ hasText: modelo }).click()
  await expect.poll(() => planos.length).toBe(2)
  await expect(page.locator('.attachment-chip-previsao')).toContainText(previsao)
  expect(todasChamadas).toBe(anterior)
})

test('produção: declarações LiteLLM habilitam WAV com prova e bloqueiam vídeo', async ({ request }) => {
  anunciarCapacidades = true
  try {
    const modelSelection = { tipo: 'explicita', providerId: 'openai-compat', modelId: modelo }
    const descoberta = await request.post(`${base}/api/providers/capabilities`, { headers, data: {
      providerId: 'openai-compat', modelId: modelo, atualizar: true,
    } })
    expect(descoberta.ok(), await descoberta.text()).toBe(true)
    expect((await descoberta.json()).multimodal).toEqual({ audio: true, video: false, origem: 'descoberta' })
    const meta = await request.post(`${base}/api/agir/multimodal`, { headers, data: { modelSelection, formato: 'wav' } })
    const resposta = await request.post(`${base}/api/agir/multimodal`, { headers, data: {
      modelSelection, formato: 'wav', verificar: (await meta.json()).verificacao,
    } })
    expect((await resposta.json()).limitesLocais).toBe(true)
    const chamadasAntesDaPrevia = todasChamadas
    const previa = await request.post(`${base}/api/agir/plano-anexos`, { headers, data: {
      modelSelection, itens: [{ id: 'audio', formato: 'wav', bytes: 100 }, { id: 'video', formato: 'mp4', bytes: 100 }],
    } })
    expect((await previa.json()).itens).toMatchObject([
      { representacao: 'original', destino: 'deployment-fixo' },
      { representacao: 'indisponivel', motivo: 'modalidade-nao-suportada' },
    ])
    expect(todasChamadas).toBe(chamadasAntesDaPrevia)
  } finally {
    anunciarCapacidades = false
  }
})

test('produção: Agente do chat lê WAV por caminho externo usando a rota nativa', async ({ page, request }) => {
  anunciarCapacidades = true
  try {
    const modelSelection = { tipo: 'explicita', providerId: 'openai-compat', modelId: modelo }
    const descoberta = await request.post(base + '/api/providers/capabilities', { headers, data: { ...modelSelection, atualizar: true } })
    expect(descoberta.ok()).toBe(true)
    const antes = await (await request.post(base + '/api/agir/multimodal', { headers, data: { modelSelection, formato: 'wav' } })).json()
    const prova = await request.post(base + '/api/agir/multimodal', { headers, data: { modelSelection, formato: 'wav', verificar: antes.verificacao } })
    expect((await prova.json()).estado).toBe('comprovado')
    const arquivo = join(pasta, 'audio-por-caminho.wav')
    const bytes = readFileSync(resolve('e2e/fixtures/frase-lanterna.wav'))
    writeFileSync(arquivo, bytes)
    audioPorCaminho = { caminho: arquivo, bytes, enviado: false }
    await page.goto(base)
    await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
    await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Analise o áudio indicado. "' + arquivo + '"')
    await page.getByRole('button', { name: 'Enviar mensagem' }).click()
    const cartao = page.getByRole('group').filter({ hasText: 'Esperando você permitir' }).filter({ hasText: 'Enviar o arquivo indicado' })
    await expect(cartao).toHaveCount(1)
    expect(audioPorCaminho.enviado).toBe(false)
    await cartao.getByRole('button', { name: /Permitir/ }).first().click()
    await expect(page.getByText('Análise pelo caminho concluída.', { exact: true })).toBeVisible({ timeout: 30_000 })
    expect(audioPorCaminho.enviado).toBe(true)
  } finally {
    audioPorCaminho = undefined
    anunciarCapacidades = false
  }
})

test('produção: vídeo incompatível fica salvo e a mensagem de texto segue sem confirmação', async ({ page, request }) => {
  anunciarCapacidades = true
  try {
    const resposta = await request.post(base + '/api/providers/capabilities', { headers, data: {
      providerId: 'openai-compat', modelId: modelo, atualizar: true,
    } })
    expect((await resposta.json()).multimodal.video).toBe(false)
    const anteriores = chamadas
    await page.goto(base)
    await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
    await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Veja o vídeo incompatível.')
    await page.getByLabel('Selecionar arquivos para anexar').setInputFiles({
      name: 'video-sintetico.mp4', mimeType: 'video/mp4', buffer: readFileSync(resolve('e2e/fixtures/quadro-h264-sintetico.mp4')),
    })
    await expect(page.locator('.attachment-chip-previsao')).toContainText('não aceita')
    await page.getByRole('button', { name: 'Enviar mensagem' }).click()
    await expect(page.getByText('Arquivo guardado.', { exact: true })).toBeVisible()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    expect(chamadas).toBe(anteriores + 1)
    await page.reload()
    await expect(page.getByText('Arquivo salvo. Envio ao modelo não registrado nesta mensagem.')).toBeVisible()
    await expect(page.getByRole('treeitem').filter({ hasText: 'video-sintetico.mp4' })).toBeVisible()
  } finally { anunciarCapacidades = false }
})
