// @vitest-environment node
import { spawnSync } from 'node:child_process'
import { mkdtemp, open, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import sharp from 'sharp'
import { buscarCenasVideo } from './buscaCenasVideo'
import { prepararAmostrasVideo } from './amostrasVideo'

describe('busca local de candidatos de cena', () => {
  it('não inicia após cancelamento', async () => {
    const controller = new AbortController(); controller.abort()
    await expect(buscarCenasVideo({ fd: 0 } as never, controller.signal)).rejects.toThrow('cancelada')
  })
  it.skipIf(!process.env.AGENTE_WINDOW_VIDEO_PYTHON)('vídeo sem mudança não inventa candidatos e informa cobertura', async () => {
    const pasta = await mkdtemp(join(tmpdir(), 'mmi-sem-cena-')), nome = join(pasta, 'azul.mp4')
    const script = `import av,numpy as np,sys
v=av.open(sys.argv[1],'w',format='mp4'); s=v.add_stream('mpeg4',rate=2); s.width=64; s.height=64; s.pix_fmt='yuv420p'
a=np.zeros((64,64,3),dtype=np.uint8); a[:,:,2]=255
for i in range(20):
 for p in s.encode(av.VideoFrame.from_ndarray(a,format='rgb24')): v.mux(p)
for p in s.encode(): v.mux(p)
v.close()`
    try {
      const gerado = spawnSync(process.env.AGENTE_WINDOW_VIDEO_PYTHON!, ['-I', '-c', script, nome], { encoding: 'utf8', timeout: 30_000 })
      expect(gerado.status, gerado.stderr).toBe(0)
      const arquivo = await open(nome, 'r')
      try {
        const resultado = await buscarCenasVideo(arquivo, new AbortController().signal)
        expect(resultado.transicoes).toEqual([])
        expect(resultado.completa).toBe(true)
        expect(resultado.coberturaMs).toBeGreaterThanOrEqual(8000)
      } finally { await arquivo.close() }
    } finally { await rm(pasta, { recursive: true, force: true }) }
  }, 30_000)
  it.skipIf(!process.env.AGENTE_WINDOW_VIDEO_PYTHON || !process.env.AGENTE_WINDOW_WHISPER_MODEL)('detecta cena breve fora do panorama e confirma quadro pelo zoom', async () => {
    const pasta = await mkdtemp(join(tmpdir(), 'mmi-busca-sintetica-')), nome = join(pasta, 'video.mp4')
    const script = `import av,numpy as np,sys
v=av.open(sys.argv[1],'w',format='mp4'); s=v.add_stream('mpeg4',rate=5); s.width=160; s.height=120; s.pix_fmt='yuv420p'
for i in range(450):
 a=np.zeros((120,160,3),dtype=np.uint8); a[:,:,0 if 364 <= i < 370 else 2]=255
 for p in s.encode(av.VideoFrame.from_ndarray(a,format='rgb24')): v.mux(p)
for p in s.encode(): v.mux(p)
v.close()`
    try {
      const gerado = spawnSync(process.env.AGENTE_WINDOW_VIDEO_PYTHON!, ['-I', '-c', script, nome], { encoding: 'utf8', timeout: 30_000 })
      expect(gerado.status, gerado.stderr).toBe(0)
      const arquivo = await open(nome, 'r')
      try {
        const sinal = new AbortController().signal
        const panorama = await prepararAmostrasVideo(arquivo, sinal)
        expect(panorama.amostras).toHaveLength(9)
        for (const a of panorama.amostras) expect(a.instante < 72_800 || a.instante >= 74_000).toBe(true)
        const busca = await buscarCenasVideo(arquivo, sinal)
        expect(busca.completa).toBe(true)
        const candidato = busca.transicoes.find(t => t.instanteMs >= 72_800 && t.instanteMs < 74_000)
        expect(candidato).toBeDefined()
        const zoom = await prepararAmostrasVideo(arquivo, sinal, { modo: 'zoom', alvoMs: candidato!.instanteMs })
        expect(zoom.amostras[0].instante).toBeGreaterThanOrEqual(72_800)
        expect(zoom.amostras[0].instante).toBeLessThan(74_000)
        const { data, info } = await sharp(zoom.imagem).removeAlpha().raw().toBuffer({ resolveWithObject: true })
        const i = (Math.floor(info.height / 2) * info.width + Math.floor(info.width / 2)) * info.channels
        expect(data[i]).toBeGreaterThan(180); expect(data[i + 2]).toBeLessThan(50)
      } finally { await arquivo.close() }
    } finally { await rm(pasta, { recursive: true, force: true }) }
  }, 120_000)
})
