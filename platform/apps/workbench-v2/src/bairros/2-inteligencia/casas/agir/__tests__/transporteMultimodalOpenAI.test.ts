// @vitest-environment node
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { PNG } from 'pngjs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { pdfDeTeste } from '../../../../../server/session-persistence/attachments/pdfFixture.test-helper'
import { construirCorpoMultimodalOpenAI, TETOS_INLINE, type FormatoInline, type ItemInline } from '../server/transporteMultimodalOpenAI'
import { criarVizinhoReal } from '../server/vizinho'

const imagem = PNG.sync.write(new PNG({ width: 2, height: 2 }))
const wav = readFileSync(new URL('../../../../../../e2e/fixtures/frase-lanterna.wav', import.meta.url))
const mp4 = readFileSync(new URL('../../../../../../e2e/fixtures/quadro-vermelho.mp4', import.meta.url))
const pdf = pdfDeTeste('MARCADOR 742')
const corpo = { model: 'm', stream: true, messages: [{ role: 'user', content: 'Identifique o conteúdo.' }] }
const itens: ItemInline[] = [ { formato: 'png', bytes: imagem }, { formato: 'wav', bytes: wav }, { formato: 'mp4', bytes: mp4 }, { formato: 'pdf', bytes: pdf } ]
const hash = (b: Buffer) => createHash('sha256').update(b).digest('hex')
function bytesParte(parte: Record<string, unknown>, formato: FormatoInline): Buffer {
  if (formato === 'wav') return Buffer.from((parte.input_audio as { data: string }).data, 'base64')
  const url = formato === 'png' || formato === 'jpeg' ? (parte.image_url as { url: string }).url : (parte.file as { file_data: string }).file_data
  return Buffer.from(url.slice(url.indexOf(',') + 1), 'base64')
}
afterEach(() => vi.unstubAllGlobals())

describe('adapter inline por representação, não é prova nem autorização', () => {
  it.each(itens)('preserva bytes e tipo exatos para $formato e mede o JSON real', item => {
    const resultado = construirCorpoMultimodalOpenAI(corpo, [item], TETOS_INLINE)
    const partes = (resultado.corpo.messages as Array<{ content: Array<Record<string, unknown>> }>)[0].content
    expect(hash(bytesParte(partes[1], item.formato))).toBe(hash(item.bytes))
    expect(resultado.bytesCorpo).toBe(Buffer.byteLength(JSON.stringify(resultado.corpo)))
    expect(partes[1].type).toBe(item.formato === 'wav' ? 'input_audio' : item.formato === 'png' ? 'image_url' : 'file')
  })
  it('serializa o envelope video_url explicitamente sem alterar o contrato file padrão', () => {
    const video = readFileSync(new URL('../../../../../../e2e/fixtures/quadro-h264-sintetico.mp4', import.meta.url))
    const resultado = construirCorpoMultimodalOpenAI(corpo, [{ formato: 'mp4', bytes: video, transporteVideo: 'video_url' }], TETOS_INLINE)
    const parte = (resultado.corpo.messages as Array<{ content: Array<{ type: string; video_url: { url: string } }> }>)[0].content[1]
    expect(parte.type).toBe('video_url')
    expect(parte.video_url.url.startsWith('data:video/mp4;base64,')).toBe(true)
    expect(Buffer.from(parte.video_url.url.split(',')[1], 'base64')).toEqual(video)
    expect(resultado.bytesCorpo).toBe(Buffer.byteLength(JSON.stringify(resultado.corpo)))
    expect(() => construirCorpoMultimodalOpenAI(corpo, [{ formato: 'wav', bytes: wav, transporteVideo: 'video_url' }], TETOS_INLINE)).toThrow()
  })
  it('recusa histórico com carga multimodal e formato/bytes falsos', () => {
    expect(() => construirCorpoMultimodalOpenAI({ ...corpo, messages: [{ role: 'user', content: [{ type: 'image_url' }] }, ...corpo.messages] }, [itens[0]], TETOS_INLINE)).toThrow()
    for (const item of itens) expect(() => construirCorpoMultimodalOpenAI(corpo, [{ ...item, bytes: Buffer.from('não é mídia') }], TETOS_INLINE)).toThrow()
    expect(() => construirCorpoMultimodalOpenAI(corpo, [{ formato: 'mp4', bytes: pdf }], TETOS_INLINE)).toThrow()
  })
  it('aplica os menores tetos de rota, lote e corpo antes de codificar', () => {
    expect(() => construirCorpoMultimodalOpenAI(corpo, [itens[0], itens[1], itens[2]], TETOS_INLINE)).toThrow()
    expect(() => construirCorpoMultimodalOpenAI(corpo, [itens[1]], { ...TETOS_INLINE, itemBytes: wav.length - 1 })).toThrow()
    expect(() => construirCorpoMultimodalOpenAI(corpo, [itens[0], itens[1]], { ...TETOS_INLINE, totalBytes: wav.length })).toThrow()
    const tamanho = construirCorpoMultimodalOpenAI(corpo, [itens[1]], TETOS_INLINE).bytesCorpo
    expect(() => construirCorpoMultimodalOpenAI(corpo, [itens[1]], { ...TETOS_INLINE, corpoBytes: tamanho - 1 })).toThrow()
    expect(construirCorpoMultimodalOpenAI(corpo, [itens[1]], { ...TETOS_INLINE, corpoBytes: tamanho }).bytesCorpo).toBe(tamanho)
  })
  it('distingue falha antes do fetch de falha após transmissão possível', async () => {
    const alvo = { providerId: 'p', modelId: 'm', modelo: 'm', protocolo: 'openai-chat' as const, baseUrl: 'https://gateway.example/v1', apiKey: 'falsa' }
    const fetch = vi.fn(async () => { throw new Error('conexão encerrada') })
    vi.stubGlobal('fetch', fetch)
    const mensagens = [{ papel: 'usuario' as const, conteudo: 'Leia.' }]
    await expect(criarVizinhoReal(alvo, { prepararCorpoVisao: () => { throw Object.assign(new Error('configuração mudou'), { code: 'configuracao' }) } })(mensagens)).rejects.toThrow(/configuração mudou/)
    expect(fetch).not.toHaveBeenCalled()
    await expect(criarVizinhoReal(alvo, { prepararCorpoVisao: (_alvo, base) => construirCorpoMultimodalOpenAI(base, [itens[0]], TETOS_INLINE).corpo })(mensagens)).rejects.toThrow(/pode ter sido transmitido/)
    expect(fetch).toHaveBeenCalledTimes(1)
  })
  it.each(itens)('no simulador atravessa streaming com bytes e destino fixo de $formato', async item => {
    const esperado = hash(item.bytes)
    const fetch = vi.fn(async (_url: string, init: RequestInit) => {
      const pedido = JSON.parse(String(init.body))
      expect(pedido.stream).toBe(true)
      expect(pedido.model).toBe('deployment-1')
      expect(pedido.disable_fallbacks).toBe(true)
      expect(new Headers(init.headers).get('x-litellm-num-retries')).toBe('0')
      expect(hash(bytesParte(pedido.messages.at(-1).content[1], item.formato))).toBe(esperado)
      return new Response(`data: ${JSON.stringify({ choices: [{ delta: { content: 'Conteúdo recebido.' } }] })}\n\ndata: [DONE]\n\n`, { headers: { 'Content-Type': 'text/event-stream', 'x-litellm-model-id': 'deployment-1' } })
    })
    vi.stubGlobal('fetch', fetch)
    const alvo = { providerId: 'p', modelId: 'm', modelo: 'm', protocolo: 'openai-chat' as const, baseUrl: 'https://gateway.example/v1', apiKey: 'falsa' }
    const resultado = await criarVizinhoReal(alvo, { prepararCorpoVisao: (_atual, base) => construirCorpoMultimodalOpenAI({ ...base, model: 'deployment-1', disable_fallbacks: true }, [item], TETOS_INLINE).corpo })(
      [{ papel: 'usuario', conteudo: 'Identifique o conteúdo.' }], { ferramentasPermitidas: [] })
    expect(resultado.texto).toBe('Conteúdo recebido.')
    expect(fetch).toHaveBeenCalledTimes(1)
  })
})
