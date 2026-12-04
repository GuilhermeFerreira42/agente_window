// @vitest-environment node
import { spawnSync } from 'node:child_process'
import { mkdtemp, open, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { buscarFalaVideo } from './buscaFalaVideo'

afterEach(() => vi.unstubAllEnvs())

describe('transcrição local de busca de fala em vídeo', () => {
  it('não inicia após cancelamento', async () => {
    const controller = new AbortController(); controller.abort()
    await expect(buscarFalaVideo({ fd: 0 } as never, controller.signal)).rejects.toThrow('cancelada')
  })
  it.skipIf(process.platform === 'win32')('interrompe o subprocesso em andamento e mantém o limite até ele encerrar', async () => {
    const pasta = await mkdtemp(join(tmpdir(), 'mmi-cancelar-fala-')), python = join(pasta, 'python')
    try {
      await writeFile(python, '#!/bin/sh\nexec sleep 30\n', { mode: 0o755 })
      vi.stubEnv('AGENTE_WINDOW_VIDEO_PYTHON', python); vi.stubEnv('AGENTE_WINDOW_WHISPER_MODEL', 'fixture')
      const controle = new AbortController()
      const buscando = buscarFalaVideo({ fd: 0 } as never, controle.signal)
      controle.abort()
      await expect(buscando).rejects.toThrow('cancelada')
      await expect(buscarFalaVideo({ fd: 0 } as never, new AbortController().signal)).rejects.toThrow('indisponível')
    } finally { await rm(pasta, { recursive: true, force: true }) }
  })
  it.skipIf(!process.env.AGENTE_WINDOW_VIDEO_PYTHON || !process.env.AGENTE_WINDOW_WHISPER_MODEL || !process.env.MMI_FFMPEG)('distingue ausência de áudio de áudio silencioso com cobertura limitada', async () => {
    const pasta = await mkdtemp(join(tmpdir(), 'mmi-fala-limites-'))
    try {
      for (const comAudio of [false, true]) {
        const nome = join(pasta, comAudio ? 'silencioso.mp4' : 'sem-audio.mp4')
        const entradas = ['-f', 'lavfi', '-i', 'color=c=blue:s=64x64:r=1:d=200',
          ...(comAudio ? ['-f', 'lavfi', '-i', 'anullsrc=r=16000:cl=mono'] : [])]
        const gerado = spawnSync(process.env.MMI_FFMPEG!, ['-y', '-v', 'error', ...entradas, '-c:v', 'mpeg4',
          ...(comAudio ? ['-c:a', 'aac'] : []), '-t', '200', nome], { encoding: 'utf8', timeout: 30_000 })
        expect(gerado.status, gerado.stderr).toBe(0)
        const arquivo = await open(nome, 'r')
        try {
          const resultado = await buscarFalaVideo(arquivo, new AbortController().signal)
          expect(resultado.temAudio).toBe(comAudio)
          expect(resultado.segmentos).toEqual([])
          expect(resultado.completa).toBe(!comAudio)
          expect(resultado.coberturaMs).toBe(comAudio ? 120_000 : 200_000)
          expect(resultado.intervalos).toHaveLength(comAudio ? 4 : 0)
        } finally { await arquivo.close() }
      }
    } finally { await rm(pasta, { recursive: true, force: true }) }
  }, 45_000)
  it.skipIf(!process.env.AGENTE_WINDOW_VIDEO_PYTHON || !process.env.AGENTE_WINDOW_WHISPER_MODEL || !process.env.MMI_FFMPEG)('encontra fala fora dos intervalos iniciais com horário compatível', async () => {
    const pasta = await mkdtemp(join(tmpdir(), 'mmi-fala-video-')), nome = join(pasta, 'fala.mp4')
    try {
      const gerado = spawnSync(process.env.MMI_FFMPEG!, ['-y', '-v', 'error', '-f', 'lavfi', '-i', 'color=c=blue:s=64x64:r=2:d=90',
        '-i', resolve('e2e/fixtures/frase-lanterna.wav'), '-filter_complex', '[1:a]adelay=59000|59000,apad=whole_dur=90[a]',
        '-map', '0:v', '-map', '[a]', '-c:v', 'mpeg4', '-c:a', 'aac', '-t', '90', nome], { encoding: 'utf8', timeout: 30_000 })
      expect(gerado.status, gerado.stderr).toBe(0)
      const arquivo = await open(nome, 'r')
      try {
        const resultado = await buscarFalaVideo(arquivo, new AbortController().signal)
        expect(resultado.completa).toBe(true)
        expect(resultado.temAudio).toBe(true)
        const fala = resultado.segmentos.find(s => /mesa/iu.test(s.texto))
        expect(fala).toBeDefined()
        expect(fala!.inicioMs).toBeGreaterThanOrEqual(58_000)
        expect(fala!.fimMs).toBeLessThan(70_000)
        expect(resultado.segmentos.map(s => s.texto).join(' ').toLowerCase()).toContain('lanterna')
      } finally { await arquivo.close() }
    } finally { await rm(pasta, { recursive: true, force: true }) }
  }, 180_000)
})
