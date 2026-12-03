// @vitest-environment node
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AlvoConversa, IniciarChamadaModelo } from '../../conversa'
import { AutoridadeMultimodal, type EscopoAutorizacaoMultimodal } from '../server/autorizacaoMultimodal'
import { identidadeVisao } from '../server/capacidadeVisao'
import { executarOriginaisAutorizados, type EntradaExecucaoMultimodal } from '../server/executarMultimodal'
import { pdfDeDesafio, wavDeSequencia } from '../server/fixturesMultimodais'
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
  it('após autorização envia WAV original e texto extraído do PDF na mesma chamada, sem PDF bruto', async () => {
    const { e, bytes } = entrada(), pdf = pdfDeDesafio('58193', 'vermelho')
    e.itens = [...e.itens, { artifactId: 'pdf', sha256: hash(pdf), formato: 'pdf', textoPreparado: { representacao: 'texto-pdf', nome: 'arquivo.pdf', perdas: ['conteudo-visual-nao-avaliado'] } }]
    e.escopo = { ...e.escopo, etapas: [...e.escopo.etapas, { artifactId: 'pdf', versao: hash(pdf), operacao: 'enviar', representacao: 'texto-pdf', formato: 'texto', destino: 'deployment-1', nomeFonte: 'arquivo.pdf', perdas: ['conteudo-visual-nao-avaliado'] }] }
    e.recibo = e.autoridade.conceder(e.escopo)
    e.lerOriginal = vi.fn(async item => item.artifactId === 'pdf' ? pdf : bytes)
    e.antesDeTransmitir = vi.fn(async () => undefined)
    const fetch = vi.fn(async (_url: string, init: RequestInit) => {
      const corpo = JSON.parse(String(init.body)), partes = corpo.messages.at(-1).content
      expect(Buffer.from(partes[1].input_audio.data, 'base64')).toEqual(bytes)
      expect(partes[2].text).toContain('58193')
      expect(partes[2].text).toContain('arquivo.pdf')
      expect(JSON.stringify(corpo)).not.toContain(pdf.toString('base64'))
      return new Response(`data: ${JSON.stringify({ choices: [{ delta: { content: 'ok' } }] })}\n\ndata: [DONE]\n\n`, { headers: { 'content-type': 'text/event-stream', 'x-litellm-model-id': 'deployment-1' } })
    }); vi.stubGlobal('fetch', fetch)
    expect(e.lerOriginal).not.toHaveBeenCalled()
    const r = await executarOriginaisAutorizados(e)
    expect(r).toMatchObject({ estado: 'concluida', itens: [{ representacao: 'original' }, { representacao: 'texto-pdf' }] })
    expect(JSON.stringify(r)).not.toContain('58193')
    expect(e.antesDeTransmitir).toHaveBeenCalledOnce(); expect(fetch).toHaveBeenCalledOnce()
    const alterado = { ...e, itens: e.itens.map(i => i.artifactId === 'pdf' ? { ...i, textoPreparado: { ...i.textoPreparado!, nome: 'outro.pdf' } } : i), lerOriginal: vi.fn() }
    expect((await executarOriginaisAutorizados(alterado)).estado).toBe('cancelada')
    expect(alterado.lerOriginal).not.toHaveBeenCalled(); expect(fetch).toHaveBeenCalledOnce()
  })
  it.each(['liberada', 'mudou', 'cancelada'] as const)('revalida depois da publicação concorrente: %s', async desfecho => {
    const { e, bytes } = entrada(), controller = new AbortController()
    let pendente = false, mudou = false, liberar!: () => void, entrou!: () => void
    const barreira = new Promise<void>(resolve => { liberar = resolve })
    const aguardando = new Promise<void>(resolve => { entrou = resolve })
    e.sinal = controller.signal
    e.lerOriginal = async () => { pendente = true; return bytes }
    e.validarContexto = () => !pendente && !mudou
    e.aguardarContexto = async () => { if (pendente) { entrou(); await barreira; pendente = false } return true }
    e.revalidarPublicacao = vi.fn(async () => true)
    const fetch = vi.fn(async () => new Response(`data: ${JSON.stringify({ choices: [{ delta: { content: 'ok' } }] })}\n\ndata: [DONE]\n\n`, { headers: { 'content-type': 'text/event-stream', 'x-litellm-model-id': 'deployment-1' } }))
    vi.stubGlobal('fetch', fetch)
    const resultado = executarOriginaisAutorizados(e)
    await aguardando
    expect(fetch).not.toHaveBeenCalled()
    if (desfecho === 'mudou') mudou = true
    if (desfecho === 'cancelada') controller.abort()
    liberar()
    expect((await resultado).estado).toBe(desfecho === 'liberada' ? 'concluida' : 'cancelada')
    expect(fetch).toHaveBeenCalledTimes(desfecho === 'liberada' ? 1 : 0)
    expect(e.revalidarPublicacao).toHaveBeenCalledTimes(desfecho === 'liberada' ? 1 : 0)
  })

  it.each(['estável', 'contexto', 'cancelado'] as const)('publicação pendente antes da primeira leitura: %s', async cenario => {
    const { e } = entrada(), controller = new AbortController()
    let pendente = true, contextoValido = true, liberar!: () => void, entrou!: () => void
    const barreira = new Promise<void>(r => { liberar = r }), esperando = new Promise<void>(r => { entrou = r })
    e.sinal = controller.signal; e.validarContexto = () => !pendente && contextoValido
    e.aguardarContexto = async () => { if (pendente) { entrou(); await barreira; pendente = false } return true }
    const fetch = vi.fn(async () => new Response(`data: ${JSON.stringify({ choices: [{ delta: { content: 'ok' } }] })}\n\ndata: [DONE]\n\n`, { headers: { 'content-type': 'text/event-stream', 'x-litellm-model-id': 'deployment-1' } }))
    vi.stubGlobal('fetch', fetch)
    const operacao = executarOriginaisAutorizados(e)
    try {
      await Promise.race([esperando, operacao.then(() => { throw new Error('Cancelou antes de aguardar publicação inicial.') })])
      expect(e.lerOriginal).not.toHaveBeenCalled(); expect(fetch).not.toHaveBeenCalled()
      if (cenario === 'contexto') contextoValido = false
      if (cenario === 'cancelado') controller.abort()
      liberar()
      expect((await operacao).estado).toBe(cenario === 'estável' ? 'concluida' : 'cancelada')
      expect(fetch).toHaveBeenCalledTimes(cenario === 'estável' ? 1 : 0)
    } finally { liberar(); await operacao.catch(() => undefined) }
  })

  it.each(['estável', 'contexto', 'fonte', 'destino', 'cancelado'] as const)('publicação pendente dentro da fila do provedor, antes do fetch: %s', async cenario => {
    const { e } = entrada(), controller = new AbortController()
    let pendente = false, contextoValido = true, fonteValida = true, destinoValido = true, tentativas = 0
    let liberar!: () => void, entrou!: () => void
    const barreira = new Promise<void>(r => { liberar = r }), esperando = new Promise<void>(r => { entrou = r })
    e.sinal = controller.signal
    e.validarContexto = () => !pendente && contextoValido
    e.aguardarContexto = async () => { if (pendente) { entrou(); await barreira; pendente = false } return true }
    e.revalidarPublicacao = async () => fonteValida && destinoValido
    e.iniciarModelo = async (_p, _m, fn) => { if (++tentativas === 1) pendente = true; return fn({ ...alvo, providerId: 'p', modelId: 'alias', configRevision: 'rev' }) }
    const fetch = vi.fn(async () => new Response(`data: ${JSON.stringify({ choices: [{ delta: { content: 'ok' } }] })}\n\ndata: [DONE]\n\n`, { headers: { 'content-type': 'text/event-stream', 'x-litellm-model-id': 'deployment-1' } }))
    vi.stubGlobal('fetch', fetch)
    const operacao = executarOriginaisAutorizados(e)
    try {
      await Promise.race([esperando, operacao.then(() => { throw new Error('Terminou sem aguardar publicação no provedor.') })])
      expect(fetch).not.toHaveBeenCalled()
      if (cenario === 'contexto') contextoValido = false
      if (cenario === 'fonte') fonteValida = false
      if (cenario === 'destino') destinoValido = false
      if (cenario === 'cancelado') controller.abort()
      liberar()
      expect((await operacao).estado).toBe(cenario === 'estável' ? 'concluida' : 'cancelada')
      expect(fetch).toHaveBeenCalledTimes(cenario === 'estável' ? 1 : 0)
      expect(tentativas).toBe(cenario === 'estável' ? 2 : 1)
    } finally { liberar(); await operacao.catch(() => undefined) }
  })

  it('falha de derivação ou bytes alterados não registram intenção nem enviam o lote', async () => {
    const { e } = entrada(), bytes = Buffer.from('%PDF-1.4\ninválido\n%%EOF')
    e.itens = [{ artifactId: 'pdf', sha256: hash(bytes), formato: 'pdf', textoPreparado: { representacao: 'texto-pdf', nome: 'arquivo.pdf', perdas: [] } }]
    e.escopo = { ...e.escopo, etapas: [{ artifactId: 'pdf', versao: hash(bytes), operacao: 'enviar', representacao: 'texto-pdf', formato: 'texto', destino: 'deployment-1', nomeFonte: 'arquivo.pdf', perdas: [] }] }
    e.recibo = e.autoridade.conceder(e.escopo)
    e.lerOriginal = vi.fn(async () => bytes); e.antesDeTransmitir = vi.fn(async () => undefined)
    const fetch = vi.fn(); vi.stubGlobal('fetch', fetch)
    expect(await executarOriginaisAutorizados(e)).toMatchObject({ estado: 'cancelada', mensagem: expect.stringContaining('texto do anexo') })
    expect(e.antesDeTransmitir).not.toHaveBeenCalled(); expect(fetch).not.toHaveBeenCalled()
    e.lerOriginal = vi.fn(async () => Buffer.from('alterado'))
    expect((await executarOriginaisAutorizados(e)).estado).toBe('cancelada')
    expect(e.antesDeTransmitir).not.toHaveBeenCalled(); expect(fetch).not.toHaveBeenCalled()
  })
  it.skipIf(!process.env.AGENTE_WINDOW_WHISPER_PYTHON || !process.env.AGENTE_WINDOW_WHISPER_MODEL)('envia transcrição local em vez dos bytes WAV autorizados', async () => {
    const { e } = entrada(), bytes = readFileSync(new URL('../../../../../../e2e/fixtures/frase-lanterna.wav', import.meta.url))
    e.itens = [{ artifactId: 'audio', sha256: hash(bytes), formato: 'wav', textoPreparado: { representacao: 'transcricao', nome: 'audio.wav', perdas: ['som-original-nao-enviado', 'transcricao-pode-conter-erros'] } }]
    e.escopo = { ...e.escopo, etapas: [{ artifactId: 'audio', versao: hash(bytes), operacao: 'enviar', representacao: 'transcricao', formato: 'texto', destino: 'deployment-1', nomeFonte: 'audio.wav', perdas: ['som-original-nao-enviado', 'transcricao-pode-conter-erros'] }] }
    e.recibo = e.autoridade.conceder(e.escopo); e.lerOriginal = async () => bytes
    const fetch = vi.fn(async (_url: string, init: RequestInit) => {
      const pedido = JSON.parse(String(init.body)), conteudo = pedido.messages.at(-1).content
      expect(conteudo[1].text.toLowerCase()).toContain('madeira')
      expect(JSON.stringify(pedido)).not.toContain(bytes.toString('base64'))
      return new Response(`data: ${JSON.stringify({ choices: [{ delta: { content: 'ok' } }] })}\n\ndata: [DONE]\n\n`, { headers: { 'content-type': 'text/event-stream', 'x-litellm-model-id': 'deployment-1' } })
    }); vi.stubGlobal('fetch', fetch)
    expect(await executarOriginaisAutorizados(e)).toMatchObject({ estado: 'concluida', itens: [{ representacao: 'transcricao' }] })
    expect(fetch).toHaveBeenCalledOnce()
  }, 100_000)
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
  it.skipIf(!process.env.AGENTE_WINDOW_VIDEO_PYTHON)('video_url envia apenas H.264 autorizado e bloqueia codec incompatível antes da intenção', async () => {
    const fetch = vi.fn(async (_url: string, init: RequestInit) => {
      const corpo = JSON.parse(String(init.body)), parte = corpo.messages.at(-1).content[1]
      expect(corpo.model).toBe('deployment-1')
      expect(parte.type).toBe('video_url')
      return new Response(`data: ${JSON.stringify({ choices: [{ delta: { content: 'ok' } }] })}\n\ndata: [DONE]\n\n`, { headers: { 'content-type': 'text/event-stream', 'x-litellm-model-id': 'deployment-1' } })
    })
    vi.stubGlobal('fetch', fetch)
    const preparar = (arquivo: string) => {
      const bytes = readFileSync(new URL(`../../../../../../e2e/fixtures/${arquivo}`, import.meta.url)), { e } = entrada()
      e.itens = [{ artifactId: 'a', sha256: hash(bytes), formato: 'mp4', transporteVideo: 'video_url' }]
      e.escopo = { ...e.escopo, etapas: [{ ...e.escopo.etapas[0], versao: hash(bytes), formato: 'mp4' }] }
      e.recibo = e.autoridade.conceder(e.escopo)
      e.lerOriginal = async () => bytes
      e.antesDeTransmitir = vi.fn(async () => undefined)
      return e
    }
    const negado = preparar('quadro-vermelho.mp4')
    expect((await executarOriginaisAutorizados(negado)).estado).toBe('cancelada')
    expect(negado.antesDeTransmitir).not.toHaveBeenCalled()
    expect(fetch).not.toHaveBeenCalled()
    const aceito = preparar('quadro-h264-sintetico.mp4')
    expect((await executarOriginaisAutorizados(aceito)).estado).toBe('concluida')
    expect(aceito.antesDeTransmitir).toHaveBeenCalledOnce()
    expect(fetch).toHaveBeenCalledOnce()
  }, 30_000)
  it.skipIf(!process.env.AGENTE_WINDOW_VIDEO_PYTHON)('file só transmite o codec MPEG-4 da sonda, não empresta prova a H.264', async () => {
    const fetch = vi.fn(async (_url: string, init: RequestInit) => {
      const parte = JSON.parse(String(init.body)).messages.at(-1).content[1]
      expect(parte.type).toBe('file')
      expect(Buffer.from(parte.file.file_data.split(',')[1], 'base64')).toEqual(readFileSync(new URL('../../../../../../e2e/fixtures/quadro-vermelho.mp4', import.meta.url)))
      return new Response(`data: ${JSON.stringify({ choices: [{ delta: { content: 'ok' } }] })}\n\ndata: [DONE]\n\n`, { headers: { 'content-type': 'text/event-stream', 'x-litellm-model-id': 'deployment-1' } })
    }); vi.stubGlobal('fetch', fetch)
    const preparar = (arquivo: string) => {
      const bytes = readFileSync(new URL(`../../../../../../e2e/fixtures/${arquivo}`, import.meta.url)), { e } = entrada()
      e.itens = [{ artifactId: 'a', sha256: hash(bytes), formato: 'mp4', transporteVideo: 'file' }]
      e.escopo = { ...e.escopo, etapas: [{ ...e.escopo.etapas[0], versao: hash(bytes), formato: 'mp4' }] }
      e.recibo = e.autoridade.conceder(e.escopo); e.lerOriginal = async () => bytes; e.antesDeTransmitir = vi.fn(async () => undefined)
      return e
    }
    const incompativel = preparar('quadro-h264-sintetico.mp4')
    expect(await executarOriginaisAutorizados(incompativel)).toMatchObject({ estado: 'cancelada', mensagem: expect.stringContaining('codec') })
    expect(incompativel.antesDeTransmitir).not.toHaveBeenCalled(); expect(fetch).not.toHaveBeenCalled()
    expect((await executarOriginaisAutorizados(preparar('quadro-vermelho.mp4'))).estado).toBe('concluida')
    expect(fetch).toHaveBeenCalledOnce()
  }, 30_000)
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
  it('revalida duração do WAV autorizado nos bytes, antes da intenção ou do fetch', async () => {
    const { e, bytes } = entrada(), fetch = vi.fn(); vi.stubGlobal('fetch', fetch)
    const duracao = Math.ceil((bytes.length - 44) / 2 * 1000 / 16000)
    e.itens = [{ ...e.itens[0], restricoes: [{ medida: 'max-duracao', unidade: 'ms', valorMaximo: duracao - 1 }] }]
    e.antesDeTransmitir = vi.fn(async () => undefined)
    expect((await executarOriginaisAutorizados(e)).estado).toBe('cancelada')
    expect(e.antesDeTransmitir).not.toHaveBeenCalled(); expect(fetch).not.toHaveBeenCalled()
  })
  it('recusa restrição sem medição suportada e não confia em cabeçalho inválido', async () => {
    const { e, bytes } = entrada(), fetch = vi.fn(); vi.stubGlobal('fetch', fetch)
    const adulterado = Buffer.from(bytes); adulterado.writeUInt16LE(3, 20)
    e.itens = [{ ...e.itens[0], sha256: hash(adulterado), restricoes: [{ medida: 'max-duracao', unidade: 'ms', valorMaximo: 100000 }] }]
    e.escopo = { ...e.escopo, etapas: [{ ...e.escopo.etapas[0], versao: hash(adulterado) }] }
    e.recibo = e.autoridade.conceder(e.escopo)
    e.lerOriginal = vi.fn(async () => adulterado)
    expect((await executarOriginaisAutorizados(e)).estado).toBe('cancelada')
    expect(fetch).not.toHaveBeenCalled()
  })
  it('aceita limite de duração exato mas não permite alteração durante a leitura', async () => {
    const { e, bytes } = entrada(), duracao = Math.ceil((bytes.length - 44) / 2 * 1000 / 16000)
    const restricoes = [{ medida: 'max-duracao' as const, unidade: 'ms' as const, valorMaximo: duracao }]
    e.itens = [{ ...e.itens[0], restricoes }]
    e.lerOriginal = vi.fn(async () => { restricoes[0].valorMaximo = duracao - 1; return bytes })
    const fetch = vi.fn(async () => new Response(`data: ${JSON.stringify({ choices: [{ delta: { content: 'ok' } }] })}\n\ndata: [DONE]\n\n`, { headers: { 'content-type': 'text/event-stream', 'x-litellm-model-id': 'deployment-1' } }))
    vi.stubGlobal('fetch', fetch)
    expect((await executarOriginaisAutorizados(e)).estado).toBe('concluida')
    expect(fetch).toHaveBeenCalledOnce()
  })
  it.each([
    [{ medida: 'max-caracteres', unidade: 'caracteres', valorMaximo: 1000 }],
    [{ medida: 'max-duracao', unidade: 'segundos', valorMaximo: 1000 }],
    [{ medida: 'max-bytes', unidade: 'bytes', valorMaximo: 0 }],
    null,
  ])('limite desconhecido ou inválido bloqueia fetch: %s', async restricoes => {
    const { e } = entrada(), fetch = vi.fn(); vi.stubGlobal('fetch', fetch)
    e.itens = [{ ...e.itens[0], restricoes: restricoes as never }]
    expect((await executarOriginaisAutorizados(e)).estado).toBe('cancelada')
    expect(fetch).not.toHaveBeenCalled()
  })
  it('envia os mesmos bytes medidos mesmo se a fonte mutável for alterada depois da leitura', async () => {
    const { e, bytes } = entrada(), original = Buffer.from(bytes)
    const duracao = Math.ceil((bytes.length - 44) / 2 * 1000 / 16000)
    e.itens = [{ ...e.itens[0], restricoes: [{ medida: 'max-duracao', unidade: 'ms', valorMaximo: duracao }] }]
    e.antesDeTransmitir = async () => { bytes.fill(0) }
    const fetch = vi.fn(async (_url: string, init: RequestInit) => {
      const corpo = JSON.parse(String(init.body))
      expect(Buffer.from(corpo.messages.at(-1).content[1].input_audio.data, 'base64')).toEqual(original)
      return new Response(`data: ${JSON.stringify({ choices: [{ delta: { content: 'ok' } }] })}\n\ndata: [DONE]\n\n`, { headers: { 'content-type': 'text/event-stream', 'x-litellm-model-id': 'deployment-1' } })
    }); vi.stubGlobal('fetch', fetch)
    expect((await executarOriginaisAutorizados(e)).estado).toBe('concluida')
    expect(fetch).toHaveBeenCalledOnce()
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
  it('nunca repete automaticamente após um fetch de mídia falhar', async () => {
    const { e } = entrada()
    e.aguardarContexto = async () => true; e.revalidarPublicacao = async () => true
    let chamadasModelo = 0
    e.iniciarModelo = async (_p, _m, fn) => { chamadasModelo++; return fn({ ...alvo, providerId: 'p', modelId: 'alias', configRevision: 'rev' }) }
    const fetch = vi.fn(async () => new Response('erro sintético', { status: 500 }))
    vi.stubGlobal('fetch', fetch)
    expect((await executarOriginaisAutorizados(e)).estado).toBe('efeito-incerto')
    expect(fetch).toHaveBeenCalledOnce(); expect(chamadasModelo).toBe(1)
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
