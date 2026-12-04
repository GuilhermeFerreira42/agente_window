// @vitest-environment node
import { spawnSync } from 'node:child_process'
import { mkdtemp, open, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import sharp from 'sharp'
import { buscarCenasVideo, selecionarAlvosCenas } from './buscaCenasVideo'
import { prepararAmostrasVideo } from './amostrasVideo'

describe('busca local de candidatos de cena', () => {
  it('combina transições e pontos distribuídos, em ordem e sem repetições próximas', () => {
    const alvos = selecionarAlvosCenas({ duracaoMs: 90_000, coberturaMs: 89_800, completa: true,
      transicoes: [{ instanteMs: 72_800, intensidade: 100 }, { instanteMs: 74_000, intensidade: 100 }] })
    expect(alvos).toContain(72_800)
    expect(alvos.length).toBeLessThanOrEqual(9)
    expect(alvos).toEqual([...alvos].sort((a, b) => a - b))
    expect(alvos.some(t => t < 20_000)).toBe(true)
    expect(alvos.some(t => t > 80_000)).toBe(true)
    expect(alvos.every((t, i) => !i || t - alvos[i - 1] >= 1000)).toBe(true)
  })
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
        for (const a of panorama.amostras) {
          expect(a.instante < 72_800 || a.instante >= 74_000).toBe(true)
          const rgb = Buffer.from(a.rgb, 'base64'), meio = (Math.floor(a.altura / 2) * a.largura + Math.floor(a.largura / 2)) * 3
          expect(rgb[meio]).toBeLessThan(50); expect(rgb[meio + 2]).toBeGreaterThan(180)
        }
        const busca = await buscarCenasVideo(arquivo, sinal)
        expect(busca.completa).toBe(true)
        const candidato = busca.transicoes.find(t => t.instanteMs >= 72_800 && t.instanteMs < 74_000)
        expect(candidato).toBeDefined()
        const alvos = selecionarAlvosCenas(busca)
        const painel = await prepararAmostrasVideo(arquivo, sinal, { modo: 'candidatos', alvosMs: alvos })
        const numero = alvos.indexOf(candidato!.instanteMs)
        const p = painel.amostras[numero], rgb = Buffer.from(p.rgb, 'base64')
        const meio = (Math.floor(p.altura / 2) * p.largura + Math.floor(p.largura / 2)) * 3
        expect(rgb[meio]).toBeGreaterThan(180); expect(rgb[meio + 2]).toBeLessThan(50)
        expect(p.instante).toBeGreaterThanOrEqual(72_800)
        expect(p.instante).toBeLessThan(74_000)
        expect(painel.descricao).toContain('Áudio não transcrito')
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
