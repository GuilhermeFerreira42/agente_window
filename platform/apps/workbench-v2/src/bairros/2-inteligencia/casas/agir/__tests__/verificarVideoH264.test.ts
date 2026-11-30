// @vitest-environment node
import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { verificarVideoH264 } from '../server/verificarVideoH264'

const arquivo = (nome: string) => readFileSync(new URL(`../../../../../../e2e/fixtures/${nome}`, import.meta.url))
afterEach(() => vi.unstubAllEnvs())

describe('inspeção local conservadora para video_url', () => {
  it('recusa decodificador ausente, conteúdo inválido e cancelamento', async () => {
    const h264 = arquivo('quadro-h264-sintetico.mp4')
    vi.stubEnv('AGENTE_WINDOW_VIDEO_PYTHON', '')
    expect(await verificarVideoH264(h264)).toBe(false)
    vi.stubEnv('AGENTE_WINDOW_VIDEO_PYTHON', process.execPath)
    expect(await verificarVideoH264(Buffer.from('inválido'))).toBe(false)
    const sinal = new AbortController(); sinal.abort()
    expect(await verificarVideoH264(h264, sinal.signal)).toBe(false)
  })
  it.skipIf(!process.env.AGENTE_WINDOW_VIDEO_PYTHON)('aceita H.264 e recusa MPEG-4, MJPEG e arquivo truncado', async () => {
    const h264 = arquivo('quadro-h264-sintetico.mp4')
    expect(await verificarVideoH264(h264)).toBe(true)
    expect(await verificarVideoH264(arquivo('quadro-vermelho.mp4'))).toBe(false)
    expect(await verificarVideoH264(arquivo('quadro-mjpeg-incompativel.mp4'))).toBe(false)
    expect(await verificarVideoH264(h264.subarray(0, 64))).toBe(false)
  }, 30_000)
})
