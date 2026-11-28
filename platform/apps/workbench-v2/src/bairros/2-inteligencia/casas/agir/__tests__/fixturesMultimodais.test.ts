// @vitest-environment node
import { spawnSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'
import { extrairTextoPdf } from '../../../../../server/session-persistence/attachments/leitorPdf'
import { wavDeSinais, pdfDeDesafio, videoDeDesafio } from '../server/fixturesMultimodais'
import { construirCorpoMultimodalOpenAI, TETOS_INLINE } from '../server/transporteMultimodalOpenAI'

const corpo = { messages: [{ role: 'user', content: 'Qual é o conteúdo?' }] }
describe('fixtures de prova construídos sem dados do usuário', () => {
  it('WAV contém a quantidade sorteada de sinais e nada dela no prompt', () => {
    for (const quantidade of [2, 3, 4, 5, 6]) {
      const b = wavDeSinais(quantidade)
      expect(construirCorpoMultimodalOpenAI(corpo, [{ formato: 'wav', bytes: b }], TETOS_INLINE)).toBeDefined()
      let pulsos = 0, ativo = false
      for (let i = 44; i < b.length; i += 2) {
        const sinal = Math.abs(b.readInt16LE(i)) > 300
        // Contar por janela de 250 ms, evitando as passagens por zero da onda.
        if ((i - 44) % 8000 === 0) { if (ativo) pulsos++; ativo = false }
        ativo ||= sinal
      }
      expect(pulsos).toBe(quantidade)
    }
  })
  it('PDF tem código textual e figura independente na segunda página', async () => {
    const pdf = pdfDeDesafio('58193', 'vermelho')
    expect(construirCorpoMultimodalOpenAI(corpo, [{ formato: 'pdf', bytes: pdf }], TETOS_INLINE)).toBeDefined()
    expect((await extrairTextoPdf(pdf))?.texto).toContain('58193')
    expect((await extrairTextoPdf(pdf))?.texto).not.toContain('vermelho')
    expect(pdf.toString('latin1')).toContain('/Count 2')
    expect(pdf.toString('latin1')).toContain('1 0 0 rg')
  })
  it.skipIf(!process.env.AGENTE_WINDOW_VIDEO_PYTHON)('vídeo gerado contém dígitos após a metade e não no primeiro quadro', async () => {
    const video = await videoDeDesafio('58193')
    expect(video).not.toBeNull()
    expect(construirCorpoMultimodalOpenAI(corpo, [{ formato: 'mp4', bytes: video! }], TETOS_INLINE)).toBeDefined()
    const python = process.env.AGENTE_WINDOW_VIDEO_PYTHON!
    const verificar = spawnSync(python, ['-I', '-c', `import av,io,sys,json\nv=av.open(io.BytesIO(sys.stdin.buffer.read()),format='mov')\nf=list(v.decode(video=0))\na=f[0].to_ndarray(format='rgb24')\nb=f[len(f)//2].to_ndarray(format='rgb24')\nprint(json.dumps({'n':len(f),'inicio':int(a[25,25,0]),'depois':int(b[25,25,0]),'fundo':int(b[85,220,0])}))`], { input: video!, encoding: 'utf8' })
    expect(verificar.status, verificar.stderr).toBe(0)
    const r = JSON.parse(verificar.stdout)
    expect(r.n).toBe(12)
    expect(r.inicio).toBeLessThan(20)
    expect(r.depois).toBeLessThan(30)
    expect(r.fundo).toBeGreaterThan(230)
  })
})
