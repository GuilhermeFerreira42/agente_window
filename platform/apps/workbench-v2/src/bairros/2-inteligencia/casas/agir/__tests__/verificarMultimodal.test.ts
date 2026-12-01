// @vitest-environment node
import { spawnSync } from 'node:child_process'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AlvoConversa, IniciarChamadaModelo } from '../../conversa'
import { estadoProvaMultimodal, invalidarProvaMultimodal, verificarMultimodal, type FormatoVerificavel } from '../server/verificarMultimodal'
import { verificarVisao } from '../server/verificarVisao'
import { reservarSondaMultimodal } from '../server/limiteSondasMultimodais'
import { falaDaSondaNemotron, videoDeDesafio } from '../server/fixturesMultimodais'

const alvo: AlvoConversa = { providerId: 'p', modelId: 'alias', modelo: 'alias', protocolo: 'openai-chat', baseUrl: 'https://gateway.example/v1', apiKey: 'falsa', configRevision: 'rev-1' }
const iniciar = (a: AlvoConversa): IniciarChamadaModelo => async (_p, _m, callback) => callback({ ...a, providerId: a.providerId!, modelId: a.modelId!, configRevision: a.configRevision! })
function decodificar(parte: Record<string, unknown>, formato: FormatoVerificavel): Buffer {
  const data = formato === 'wav' ? (parte.input_audio as { data: string }).data : parte.type === 'video_url' ? (parte.video_url as { url: string }).url.split(',')[1] : (parte.file as { file_data: string }).file_data.split(',')[1]
  return Buffer.from(data, 'base64')
}
function contarWav(bytes: Buffer): string {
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
  const cor = texto.includes('1 0 0 rg') ? 'vermelho' : texto.includes('0 1 0 rg') ? 'verde' : 'azul'
  return `${codigo} ${cor}`
}
function lerVideo(bytes: Buffer): string {
  const programa = `import av,io,sys\nv=av.open(io.BytesIO(sys.stdin.buffer.read()),format='mov')\nf=list(v.decode(video=0))\na=f[0].to_ndarray(format='rgb24'); b=f[6].to_ndarray(format='rgb24')\nassert int(a[25,25,0]) < 20 and int(b[85,220,0]) > 230\nd=['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111','111001001001001','111101111101111','111101111001111']\nprint(''.join(str(d.index(''.join('1' if int(b[25+(i//3)*10,25+p*42+(i%3)*10,0]) < 128 else '0' for i in range(15)))) for p in range(5)))`
  const resultado = spawnSync(process.env.AGENTE_WINDOW_VIDEO_PYTHON!, ['-I', '-c', programa], { input: bytes, encoding: 'utf8' })
  if (resultado.status !== 0) throw new Error(resultado.stderr)
  return resultado.stdout.trim()
}
afterEach(() => vi.unstubAllGlobals())

function simulador(formato: FormatoVerificavel, direto = false, video: 'file' | 'video_url' = 'file') {
  return vi.fn(async (_url: string, init: RequestInit) => {
    const pedido = JSON.parse(String(init.body)), partes = pedido.messages.at(-1).content
    expect(pedido.stream).toBe(true)
    expect(pedido.disable_fallbacks).toBe(direto ? undefined : true)
    expect(new Headers(init.headers).get('x-litellm-num-retries')).toBe(direto ? null : '0')
    expect(partes[1].type).toBe(formato === 'wav' ? 'input_audio' : formato === 'mp4' ? video : 'file')
    const bytes = decodificar(partes[1], formato)
    const marcador = formato === 'wav' ? String(contarWav(bytes)) : formato === 'pdf' ? lerPdf(bytes) : lerVideo(bytes)
    expect(partes[0].text).not.toContain(marcador)
    return new Response(`data: ${JSON.stringify({ choices: [{ delta: { content: marcador } }] })}\n\ndata: [DONE]\n\n`, { headers: { 'Content-Type': 'text/event-stream', 'x-litellm-model-id': 'deployment-1' } })
  })
}

describe('provas sintéticas por formato e destino, sem dados pessoais', () => {
  it('gera um WAV PCM de fala sintética com quatro palavras em ordem', () => {
    const { bytes, frase } = falaDaSondaNemotron()
    expect(new Set(frase.split(' ')).size).toBe(4)
    expect(bytes.toString('ascii', 0, 4)).toBe('RIFF')
    expect(bytes.readUInt32LE(4)).toBe(bytes.length - 8)
    expect(bytes.readUInt16LE(20)).toBe(1)
    expect(bytes.readUInt32LE(24)).toBe(8000)
    expect(bytes.readUInt32LE(40)).toBeGreaterThan(8000)
  })

  it.skipIf(!process.env.AGENTE_WINDOW_VIDEO_PYTHON)('codifica as três cores da prova do Omni em ordem em H.264', async () => {
    const bytes = await videoDeDesafio('37492', undefined, 'h264', [[20,40,225],[230,26,26],[22,160,44]])
    expect(bytes).toBeInstanceOf(Buffer)
    const programa = `import av,io,sys
v=av.open(io.BytesIO(sys.stdin.buffer.read()),format='mov')
assert v.streams.video[0].codec_context.name == 'h264'
f=list(v.decode(video=0))
assert (f[0].width,f[0].height,len(f))==(128,128,18)
assert [int(f[i].to_ndarray(format='rgb24')[0,0].argmax()) for i in (0,8,17)] == [2,0,1]`
    const conferido = spawnSync(process.env.AGENTE_WINDOW_VIDEO_PYTHON!, ['-I', '-c', programa], { input: bytes!, encoding: 'utf8' })
    expect(conferido.status, conferido.stderr).toBe(0)
  })

  it('mantém provas independentes de WAV e PDF no mesmo destino direto', async () => {
    const a = { ...alvo, baseUrl: 'https://api.openai.com/v1', configRevision: 'rev-direta-lote' }
    vi.stubGlobal('fetch', simulador('wav', true))
    await verificarMultimodal(a, 'wav', iniciar(a))
    const wav = estadoProvaMultimodal(a, 'wav')
    expect(wav).toMatchObject({ estado: 'comprovado', destino: expect.stringMatching(/^direto:/) })
    expect(estadoProvaMultimodal(a, 'pdf').estado).toBe('desconhecido')
    vi.stubGlobal('fetch', simulador('pdf', true))
    await verificarMultimodal(a, 'pdf', iniciar(a))
    expect(estadoProvaMultimodal(a, 'pdf')).toMatchObject({ estado: 'comprovado', destino: wav.destino })
    expect(estadoProvaMultimodal(a, 'wav').limites).toBeUndefined()
    expect(estadoProvaMultimodal({ ...a, multimodal: { audio: true } }, 'wav')).toMatchObject({ limitesLocais: true, limites: { itemBytes: expect.any(Number) } })
    expect(estadoProvaMultimodal({ ...a, multimodal: { video: true } }, 'wav').limites).toBeUndefined()
    expect(estadoProvaMultimodal({ ...a, configRevision: 'nova', multimodal: { audio: true } }, 'wav').limites).toBeUndefined()
  })
  it.each(['wav', 'pdf'] as const)('prova %s no adapter, descobre e fixa destino sem emprestar evidência', async formato => {
    const a = { ...alvo, configRevision: `rev-${formato}` }, fetch = simulador(formato)
    vi.stubGlobal('fetch', fetch)
    await verificarMultimodal(a, formato, iniciar(a))
    expect(fetch).toHaveBeenCalledTimes(2)
    expect(estadoProvaMultimodal(a, formato)).toMatchObject({ estado: 'comprovado', destino: 'deployment-1' })
    expect(estadoProvaMultimodal(a, formato).limites).toBeUndefined()
    expect(estadoProvaMultimodal({ ...a, configRevision: 'outra' }, formato).estado).toBe('desconhecido')
    expect(estadoProvaMultimodal(a, formato === 'wav' ? 'pdf' : 'wav').estado).toBe('desconhecido')
    invalidarProvaMultimodal(a, formato)
    expect(estadoProvaMultimodal(a, formato).estado).toBe('desconhecido')
  })
  it.skipIf(!process.env.AGENTE_WINDOW_VIDEO_PYTHON)('prova vídeo por detalhe posterior ao primeiro quadro, sem afirmar prova de áudio', async () => {
    const a = { ...alvo, configRevision: 'rev-video' }, sim = simulador('mp4')
    const fetch = vi.fn(async (url: string, init: RequestInit) => JSON.parse(String(init.body)).messages.at(-1).content[1].type === 'video_url' ? new Response('unsupported', { status: 400 }) : sim(url, init))
    vi.stubGlobal('fetch', fetch)
    await verificarMultimodal(a, 'mp4', iniciar(a))
    expect(fetch).toHaveBeenCalledTimes(3)
    expect(estadoProvaMultimodal(a, 'mp4')).toMatchObject({ estado: 'comprovado', audioVideo: 'desconhecido', destino: 'deployment-1', transporteVideo: 'file' })
    expect(estadoProvaMultimodal(a, 'mp4').limites).toBeUndefined()
  })
  it.skipIf(!process.env.AGENTE_WINDOW_VIDEO_PYTHON)('comprova video_url H.264 no deployment fixo sem declarar limites', async () => {
    const a = { ...alvo, configRevision: 'rev-video-url' }, sim = simulador('mp4', false, 'video_url')
    const fetch = vi.fn(async (url: string, init: RequestInit) => {
      const parte = JSON.parse(String(init.body)).messages.at(-1).content[1]
      const codec = spawnSync(process.env.AGENTE_WINDOW_VIDEO_PYTHON!, ['-I', '-c', "import av,io,sys; v=av.open(io.BytesIO(sys.stdin.buffer.read())); print(v.streams.video[0].codec_context.name)"], { input: decodificar(parte, 'mp4'), encoding: 'utf8' })
      expect(codec.status).toBe(0)
      expect(codec.stdout.trim()).toBe('h264')
      return sim(url, init)
    })
    vi.stubGlobal('fetch', fetch)
    await verificarMultimodal(a, 'mp4', iniciar(a))
    expect(fetch).toHaveBeenCalledTimes(2)
    expect(estadoProvaMultimodal(a, 'mp4')).toMatchObject({ estado: 'comprovado', destino: 'deployment-1', transporteVideo: 'video_url', audioVideo: 'desconhecido' })
    expect(estadoProvaMultimodal(a, 'mp4').limites).toBeUndefined()
  }, 30_000)
  it('sonda concorrente é única e invalidação enquanto aguarda descarta a resposta', async () => {
    const a = { ...alvo, configRevision: 'rev-concorrencia' }, sim = simulador('pdf')
    let soltar!: () => void
    const barreira = new Promise<void>(resolve => { soltar = resolve })
    const fetch = vi.fn(async (url: string, init: RequestInit) => { await barreira; return sim(url, init) })
    vi.stubGlobal('fetch', fetch)
    const primeira = verificarMultimodal(a, 'pdf', iniciar(a)), segunda = verificarMultimodal(a, 'pdf', iniciar(a))
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(1))
    invalidarProvaMultimodal(a, 'pdf')
    soltar()
    await Promise.all([primeira, segunda])
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(estadoProvaMultimodal(a, 'pdf').estado).toBe('desconhecido')
  })
  it('imagem e demais formatos compartilham o limite global de sondas', async () => {
    const reservas = Array.from({ length: 3 }, () => reservarSondaMultimodal(false)!)
    let soltar!: () => void
    const barreira = new Promise<void>(resolve => { soltar = resolve })
    const fetch = vi.fn(async () => { await barreira; return new Response('data: [DONE]\\n\\n', { headers: { 'content-type': 'text/event-stream' } }) })
    vi.stubGlobal('fetch', fetch)
    const a = { ...alvo, configRevision: 'rev-gate-imagem' }, b = { ...alvo, configRevision: 'rev-gate-pdf' }
    const imagem = verificarVisao(a, iniciar(a))
    try {
      await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(1))
      await verificarMultimodal(b, 'pdf', iniciar(b))
      expect(fetch).toHaveBeenCalledTimes(1)
      expect(estadoProvaMultimodal(b, 'pdf').estado).toBe('desconhecido')
    } finally { soltar(); await imagem; reservas.forEach(liberar => liberar()) }
  })
  it('limita vídeo simultâneo e liberação é idempotente', () => {
    const video = reservarSondaMultimodal(true)!
    expect(video).toBeTypeOf('function')
    expect(reservarSondaMultimodal(true)).toBeUndefined()
    video(); video()
    const outro = reservarSondaMultimodal(true)
    expect(outro).toBeTypeOf('function'); outro?.()
  })
  it('uma resposta 200 que ignora o conteúdo e destino divergente não comprovam suporte', async () => {
    const a = { ...alvo, configRevision: 'rev-falha' }
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ choices: [{ message: { content: 'não sei' } }] }, { headers: { 'x-litellm-model-id': 'deployment-1' } })))
    await verificarMultimodal(a, 'pdf', iniciar(a))
    expect(estadoProvaMultimodal(a, 'pdf').estado).toBe('desconhecido')
    const sim = simulador('pdf')
    vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit) => {
      const r = await sim(url, init)
      const modelo = JSON.parse(String(init.body)).model
      return new Response(r.body, { headers: { 'content-type': 'text/event-stream', 'x-litellm-model-id': modelo === 'deployment-1' ? 'outro' : 'deployment-1' } })
    }))
    await verificarMultimodal(a, 'pdf', iniciar(a))
    expect(estadoProvaMultimodal(a, 'pdf').estado).toBe('desconhecido')
  })
})
