import { spawn, spawnSync, type ChildProcess } from 'node:child_process'
import { createServer, type Server } from 'node:http'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { expect, test } from '@playwright/test'

const port = 5232, base = `http://127.0.0.1:${port}`, modelo = 'sonda-sintetica'
const headers = { Origin: base, 'Sec-Fetch-Site': 'same-origin', 'Content-Type': 'application/json' }
let app: ChildProcess, provedor: Server, pasta: string, chamadas = 0, todasChamadas = 0, ignorar = false, falha = ''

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
test.beforeAll(async () => {
  pasta = mkdtempSync(join(tmpdir(), 'mmi-provas-prod-'))
  provedor = createServer((req, res) => {
    todasChamadas++
    const partes: Buffer[] = []
    req.on('data', b => partes.push(b))
    req.on('end', () => {
      try {
        const corpo = JSON.parse(Buffer.concat(partes).toString('utf8'))
        if (req.url !== '/v1/chat/completions' || !corpo.stream || !corpo.disable_fallbacks || req.headers['x-litellm-num-retries'] !== '0' || ![modelo, 'deployment-fixo'].includes(corpo.model)) throw new Error('Rota ou pin inválido')
        chamadas++
        const p = corpo.messages.at(-1).content
        let resposta: string
        if (p[1].type === 'input_audio') resposta = lerAudio(Buffer.from(p[1].input_audio.data, 'base64'))
        else if (p[1].type === 'file') {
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
  app = spawn(process.execPath, [resolve('server.mjs')], { cwd: process.cwd(), stdio: 'ignore', env: { ...process.env, HOST: '127.0.0.1', PORT: String(port), AGENTE_WINDOW_TEST_HOME: pasta, AGENTE_WINDOW_DATA_DIR: join(pasta, 'data'), AGENTE_WINDOW_PROVIDERS_PATH: join(pasta, 'providers.json'), AGENTE_WINDOW_PERSONALIZACOES_PATH: join(pasta, 'personalizacoes.json'), AGENTE_WINDOW_SETTINGS_PATH: join(pasta, 'settings.json'), FS_TEST_ROOT: pasta } })
  await expect.poll(async () => { try { return (await fetch(`${base}/health`)).status } catch { return 0 } }, { timeout: 60_000 }).toBe(200)
  const resposta = await fetch(`${base}/api/providers`, { method: 'PUT', headers, body: JSON.stringify({ ativo: 'openai-compat', provedores: { 'openai-compat': { nome: 'Provedor sintético', baseUrl: `http://127.0.0.1:${endereco.port}/v1`, modelo, modelosHabilitados: [modelo], apiKey: 'fixture' } } }) })
  expect(resposta.ok).toBe(true)
})
test.afterAll(async () => {
  if (app?.exitCode === null) { const fim = once(app, 'exit'); app.kill('SIGKILL'); await fim }
  if (provedor) { provedor.closeAllConnections(); await new Promise<void>(r => provedor.close(() => r())) }
  if (pasta) rmSync(pasta, { recursive: true, force: true })
})

test('produção: provas isoladas de WAV, PDF e MP4 com streaming, pin e rechecagem', async ({ request }) => {
  test.skip(!process.env.AGENTE_WINDOW_VIDEO_PYTHON, 'Gerador PyAV indisponível')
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
    if (formato === 'mp4') expect(prova.audioVideo).toBe('desconhecido')
  }
  expect(chamadas).toBe(6)
  const consultar = await request.post(`${base}/api/agir/multimodal`, { headers, data: { modelSelection, formato: 'wav' } })
  const prova = await consultar.json()
  expect(prova.estado).toBe('comprovado'); expect(chamadas).toBe(6)
  ignorar = true
  const rechecagem = await request.post(`${base}/api/agir/multimodal`, { headers, data: { modelSelection, formato: 'wav', verificar: prova.verificacao } })
  expect((await rechecagem.json()).estado).toBe('desconhecido')
  expect(chamadas).toBe(7)
})

test('produção: cartão consulta prévia por metadados e trocar modelo não chama provedor', async ({ page }) => {
  const anterior = todasChamadas
  const planos: string[] = []
  page.on('request', req => { if (req.url().endsWith('/api/agir/plano-anexos')) planos.push(req.postData() ?? '') })
  await page.goto(base)
  await page.getByLabel('Selecionar arquivos para anexar').setInputFiles({ name: 'arquivo-privado.wav', mimeType: 'audio/wav', buffer: Buffer.from('CONTEUDO-PRIVADO') })
  expect(planos).toHaveLength(0)
  await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill('Pergunta de teste')
  expect(planos).toHaveLength(0)
  await page.getByRole('checkbox', { name: 'Usar anexos nesta mensagem' }).check()
  await expect(page.locator('.attachment-chip-previsao')).toContainText('suporte de envio não confirmado')
  expect(planos).toHaveLength(1)
  expect(planos[0]).not.toContain('arquivo-privado'); expect(planos[0]).not.toContain('CONTEUDO-PRIVADO'); expect(planos[0]).not.toContain('Pergunta de teste')
  await page.getByTestId('landing-modelo-topo').click()
  await page.getByRole('menu', { name: 'Modelos disponíveis' }).getByRole('menuitemradio').filter({ hasText: modelo }).click()
  await expect.poll(() => planos.length).toBe(2)
  await expect(page.locator('.attachment-chip-previsao')).toContainText('suporte de envio não confirmado')
  expect(todasChamadas).toBe(anterior)
})
