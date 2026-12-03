import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import sharp from 'sharp'
import { quadroSelecionadoVideo } from './quadroSelecionadoVideo'

const video = readFileSync(resolve('e2e/fixtures/quadro-vermelho.mp4'))
afterEach(() => vi.unstubAllEnvs())

describe('quadro visual local de vídeo', () => {
  it('informa indisponibilidade sem decodificador, em formato inválido ou cancelado', async () => {
    vi.stubEnv('AGENTE_WINDOW_VIDEO_PYTHON', '')
    expect(await quadroSelecionadoVideo(video)).toBeNull()
    vi.stubEnv('AGENTE_WINDOW_VIDEO_PYTHON', process.execPath)
    expect(await quadroSelecionadoVideo(Buffer.from('inválido'))).toBeNull()
    const cancelado = new AbortController(); cancelado.abort()
    expect(await quadroSelecionadoVideo(video, cancelado.signal)).toBeNull()
  })
  it.skipIf(!process.env.AGENTE_WINDOW_VIDEO_PYTHON)('extrai quadro próximo à metade de MP4 MPEG-4 e preserva detalhe visual', async () => {
    // Confere independentemente o primeiro quadro: o detalhe vermelho só
    // surge depois, logo não é possível passar extraindo apenas a abertura.
    const abertura = spawnSync(process.env.AGENTE_WINDOW_VIDEO_PYTHON!, ['-I', '-c', "import av,io,sys; v=av.open(io.BytesIO(sys.stdin.buffer.read())); print(','.join(map(str,next(v.decode(video=0)).to_ndarray(format='rgb24')[60,80])))"], { input: video, encoding: 'utf8' })
    expect(abertura.status).toBe(0)
    const rgb = abertura.stdout.trim().split(',').map(Number)
    expect(rgb[2]).toBeGreaterThan(130); expect(rgb[0]).toBeLessThan(50)
    const quadro = await quadroSelecionadoVideo(video)
    expect(quadro).not.toBeNull()
    const { data, info } = await sharp(quadro!).removeAlpha().raw().toBuffer({ resolveWithObject: true })
    expect([info.width, info.height, info.channels]).toEqual([160, 120, 3])
    const pixel = (x: number, y: number) => [...data.subarray((y * info.width + x) * 3, (y * info.width + x) * 3 + 3)]
    expect(pixel(80, 60)[0]).toBeGreaterThan(180)
    expect(pixel(80, 60)[2]).toBeLessThan(50)
    expect(pixel(5, 5)[2]).toBeGreaterThan(130)
  }, 30_000)
  it.skipIf(!process.env.AGENTE_WINDOW_VIDEO_PYTHON)('extrai o quadro posterior de MP4 H.264 sem enviar o original', async () => {
    const h264 = readFileSync(resolve('e2e/fixtures/quadro-h264-sintetico.mp4'))
    const tipo = spawnSync(process.env.AGENTE_WINDOW_VIDEO_PYTHON!, ['-I', '-c', "import av,io,sys; v=av.open(io.BytesIO(sys.stdin.buffer.read())); print(v.streams.video[0].codec_context.name)"], { input: h264, encoding: 'utf8' })
    expect(tipo.status).toBe(0)
    expect(tipo.stdout.trim()).toBe('h264')
    const quadro = await quadroSelecionadoVideo(h264)
    expect(quadro).not.toBeNull()
    const { data, info } = await sharp(quadro!).removeAlpha().raw().toBuffer({ resolveWithObject: true })
    const centro = (60 * info.width + 80) * info.channels
    expect(data[centro]).toBeGreaterThan(180)
    expect(data[centro + 2]).toBeLessThan(50)
  }, 30_000)
  it.skipIf(!process.env.AGENTE_WINDOW_VIDEO_PYTHON)('recusa MP4 com codec fora da lista permitida', async () => {
    const mjpeg = readFileSync(resolve('e2e/fixtures/quadro-mjpeg-incompativel.mp4'))
    const tipo = spawnSync(process.env.AGENTE_WINDOW_VIDEO_PYTHON!, ['-I', '-c', "import av,io,sys; v=av.open(io.BytesIO(sys.stdin.buffer.read())); print(v.streams.video[0].codec_context.name)"], { input: mjpeg, encoding: 'utf8' })
    expect(tipo.status).toBe(0)
    expect(tipo.stdout.trim()).toBe('mjpeg')
    expect(await quadroSelecionadoVideo(mjpeg)).toBeNull()
  }, 30_000)
  it.skipIf(!process.env.AGENTE_WINDOW_VIDEO_PYTHON)('extrai um quadro de um MP4 sintético de 43 MiB', async () => {
    const grande = Buffer.alloc(43 * 1024 * 1024)
    video.copy(grande)
    grande.writeUInt32BE(grande.length - video.length, video.length)
    grande.write('free', video.length + 4, 'ascii')
    const quadro = await quadroSelecionadoVideo(grande)
    expect(quadro).not.toBeNull()
    expect((await sharp(quadro!).metadata()).width).toBe(160)
  }, 30_000)
  it.skipIf(!process.env.AGENTE_WINDOW_VIDEO_PYTHON)('cancela e limita a concorrência', async () => {
    const sinal = new AbortController()
    const pendente = quadroSelecionadoVideo(video, sinal.signal)
    expect(await quadroSelecionadoVideo(video)).toBeNull()
    sinal.abort()
    expect(await pendente).toBeNull()
  })
})
