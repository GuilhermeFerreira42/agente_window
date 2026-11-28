// @vitest-environment node
import { createHash } from 'node:crypto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AlvoConversa, IniciarChamadaModelo } from '../../conversa'
import { AutoridadeMultimodal, type EscopoAutorizacaoMultimodal } from '../server/autorizacaoMultimodal'
import { identidadeVisao } from '../server/capacidadeVisao'
import { executarOriginaisAutorizados, type EntradaExecucaoMultimodal } from '../server/executarMultimodal'
import { wavDeSequencia } from '../server/fixturesMultimodais'
import { TETOS_INLINE } from '../server/transporteMultimodalOpenAI'

const hash = (texto: string | Buffer) => createHash('sha256').update(texto).digest('hex')
const alvo: AlvoConversa = { providerId: 'p', modelId: 'alias', modelo: 'alias', protocolo: 'openai-chat', baseUrl: 'https://gateway.example/v1', apiKey: 'teste', configRevision: 'rev' }
const iniciar: IniciarChamadaModelo = async (_p, _m, fn) => fn({ ...alvo, providerId: 'p', modelId: 'alias', configRevision: 'rev' })
function entrada() {
  const bytes = wavDeSequencia(2, 3), texto = 'O que diz o áudio?', autoridade = new AutoridadeMultimodal(), escopo: EscopoAutorizacaoMultimodal = {
    sessionId: 's', chatId: 'c', finalidade: 'responder', textoHash: hash(texto), revisaoConfiguracao: 'rev', revisaoPolitica: 'p1',
    etapas: [{ artifactId: 'a', versao: hash(bytes), operacao: 'enviar', representacao: 'original', formato: 'wav', destino: 'deployment-1', perdas: [] }],
  }
  const e: EntradaExecucaoMultimodal = { autoridade, escopo, recibo: autoridade.conceder(escopo), operacaoExplicita: true, alvo,
    identidade: identidadeVisao(alvo, { configuracao: 'provedores-v1', api: 'openai-chat-completions-v1' })!, destino: 'deployment-1', texto,
    itens: [{ artifactId: 'a', sha256: hash(bytes), formato: 'wav' }], limites: TETOS_INLINE, sinal: new AbortController().signal, iniciarModelo: iniciar,
    lerOriginal: vi.fn(async () => bytes), revalidar: vi.fn(() => true), invalidarProva: vi.fn() }
  return { e, bytes }
}
afterEach(() => vi.unstubAllGlobals())

describe('execução experimental de originais autorizados', () => {
  it('confere bytes e envia somente uma vez ao deployment fixado, sem payload no resultado', async () => {
    const { e, bytes } = entrada()
    const fetch = vi.fn(async (_url: string, init: RequestInit) => {
      const corpo = JSON.parse(String(init.body))
      expect(corpo.model).toBe('deployment-1'); expect(corpo.disable_fallbacks).toBe(true)
      expect(new Headers(init.headers).get('x-litellm-num-retries')).toBe('0')
      expect(Buffer.from(corpo.messages.at(-1).content[1].input_audio.data, 'base64')).toEqual(bytes)
      return new Response(`data: ${JSON.stringify({ choices: [{ delta: { content: 'resposta' } }] })}\n\ndata: [DONE]\n\n`, { headers: { 'content-type': 'text/event-stream', 'x-litellm-model-id': 'deployment-1' } })
    })
    vi.stubGlobal('fetch', fetch)
    const r = await executarOriginaisAutorizados(e)
    expect(r).toEqual({ estado: 'concluida', texto: 'resposta', itens: [{ artifactId: 'a', sha256: hash(bytes), representacao: 'original' }] })
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(JSON.stringify(r)).not.toContain(bytes.toString('base64'))
  })
  it('recusa alteração de pergunta, versão ou rota antes da transmissão', async () => {
    const fetch = vi.fn(); vi.stubGlobal('fetch', fetch)
    const a = entrada().e; a.texto = 'Outra pergunta'; expect((await executarOriginaisAutorizados(a)).estado).toBe('cancelada'); expect(a.lerOriginal).not.toHaveBeenCalled()
    const b = entrada().e; b.lerOriginal = async () => Buffer.from('alterado'); expect((await executarOriginaisAutorizados(b)).estado).toBe('cancelada')
    const c = entrada().e; c.revalidar = () => false; expect((await executarOriginaisAutorizados(c)).estado).toBe('cancelada')
    expect(fetch).not.toHaveBeenCalled()
  })
  it('impõe teto à leitura e recusa limite inválido antes de abrir arquivo', async () => {
    const { e, bytes } = entrada(), fetch = vi.fn(); vi.stubGlobal('fetch', fetch)
    e.limites = { ...e.limites, itemBytes: bytes.length - 1 }
    expect((await executarOriginaisAutorizados(e)).estado).toBe('cancelada')
    expect(e.lerOriginal).toHaveBeenCalledWith(expect.anything(), e.sinal, bytes.length - 1)
    expect(fetch).not.toHaveBeenCalled()
    const invalido = entrada().e; invalido.limites = { ...invalido.limites, corpoBytes: 0 }
    expect((await executarOriginaisAutorizados(invalido)).estado).toBe('cancelada')
    expect(invalido.lerOriginal).not.toHaveBeenCalled()
  })
  it('limita a concorrência de leituras e libera os lugares após falha', async () => {
    let soltar!: () => void
    const barreira = new Promise<void>(resolve => { soltar = resolve })
    const a = entrada().e, b = entrada().e, c = entrada().e
    a.lerOriginal = b.lerOriginal = vi.fn(async () => { await barreira; return Buffer.from('incorreto') })
    const p = executarOriginaisAutorizados(a), q = executarOriginaisAutorizados(b)
    await vi.waitFor(() => expect(a.lerOriginal).toHaveBeenCalledTimes(2))
    expect(await executarOriginaisAutorizados(c)).toMatchObject({ estado: 'cancelada', mensagem: expect.stringContaining('andamento') })
    expect(c.lerOriginal).not.toHaveBeenCalled()
    soltar(); await Promise.all([p, q])
    // O recibo rejeitado por concorrência não foi consumido.
    const t = c.autoridade.abrir(c.recibo, c.escopo, true)
    expect(c.autoridade.finalizar(t, 'cancelar')).toBe('cancelada')
  })
  it('cancelamento antes de ler não envia; cancelamento depois de iniciar é incerto', async () => {
    const primeiro = entrada().e, cancelado = new AbortController(), fetch = vi.fn()
    vi.stubGlobal('fetch', fetch); cancelado.abort(); primeiro.sinal = cancelado.signal
    expect((await executarOriginaisAutorizados(primeiro)).estado).toBe('cancelada')
    expect(primeiro.lerOriginal).not.toHaveBeenCalled(); expect(fetch).not.toHaveBeenCalled()
    const segundo = entrada().e, emVoo = new AbortController(); segundo.sinal = emVoo.signal
    vi.stubGlobal('fetch', vi.fn(async () => { emVoo.abort(); throw new Error('aborted') }))
    expect((await executarOriginaisAutorizados(segundo)).estado).toBe('efeito-incerto')
    expect((await executarOriginaisAutorizados(segundo)).estado).toBe('cancelada')
  })
  it('revalida contexto e publicação depois de registrar intenção, sem transmitir em caso de mudança', async () => {
    const { e } = entrada(), fetch = vi.fn(); vi.stubGlobal('fetch', fetch)
    let valido = true, publicacao = true, escritas = 0
    e.validarContexto = () => valido
    e.revalidarPublicacao = async () => publicacao
    e.antesDeTransmitir = async () => { escritas++; valido = false }
    expect((await executarOriginaisAutorizados(e)).estado).toBe('cancelada')
    expect(escritas).toBe(1); expect(fetch).not.toHaveBeenCalled()
    valido = true
    e.antesDeTransmitir = async () => { escritas++; publicacao = false }
    expect((await executarOriginaisAutorizados(e)).estado).toBe('cancelada')
    expect(escritas).toBe(2); expect(fetch).not.toHaveBeenCalled()
  })
  it('resposta de deployment divergente invalida prova e marca efeito incerto', async () => {
    const { e } = entrada()
    vi.stubGlobal('fetch', vi.fn(async () => new Response('data: [DONE]\n\n', { headers: { 'content-type': 'text/event-stream', 'x-litellm-model-id': 'outro' } })))
    expect((await executarOriginaisAutorizados(e)).estado).toBe('efeito-incerto')
    expect(e.invalidarProva).toHaveBeenCalledOnce()
    expect((await executarOriginaisAutorizados(e)).estado).toBe('cancelada')
  })
})
