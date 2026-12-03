import { extrairTextoPdf } from '../../../../../server/session-persistence/attachments/leitorPdf'
// @vitest-environment node
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { PNG } from 'pngjs'
import jpeg from 'jpeg-js'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AlvoConversa, IniciarChamadaModelo, SelecaoModelo } from '../../conversa'
import { PropostasOriginais, type ContextoExecucaoOriginais } from '../server/propostaOriginais'
import * as planejamento from '../server/planejarMultimodal'
import { pdfDeDesafio, wavDeSequencia } from '../server/fixturesMultimodais'
import { TETOS_INLINE } from '../server/transporteMultimodalOpenAI'
import { construirProvaVisao } from '../server/admissaoVisao'
import type { RestricaoMedida } from '../../../../../domain/multimodal'

const hash = (valor: string | Buffer) => createHash('sha256').update(valor).digest('hex')
const wav = wavDeSequencia(2, 3), texto = 'O que há no áudio?'
const selecao: SelecaoModelo = { tipo: 'explicita', providerId: 'openai-compat', modelId: 'alias' }
const pedido = { sessionId: 'sessao', chatId: 'chat', tarefaMessageId: 'tarefa', texto, modelSelection: selecao, itens: [{ messageId: 'origem', artifactId: 'a' }] }
const alvo: AlvoConversa = { providerId: 'openai-compat', modelId: 'alias', modelo: 'alias', protocolo: 'openai-chat', baseUrl: 'https://gateway.example/v1', apiKey: 'chave-falsa', configRevision: 'rev' }
const contexto: ContextoExecucaoOriginais = { sessionId: 'sessao', chatId: 'chat', tarefaMessageId: 'tarefa', alvo, historico: [{ papel: 'usuario', origemId: 'tarefa', conteudo: texto }], validarContexto: () => true }
function ambiente() {
  let agora = 1_800_000_000_000, alvoAtual = { ...alvo }, destino = 'deployment-1', comprovado = true, temLimite = true, versao = hash(wav)
  let restricoes: readonly RestricaoMedida[] | undefined
  const metadados = vi.fn(async () => ({ textoHash: hash(texto), historicoHash: hash('historico'), itens: [{ messageId: 'origem', artifactId: 'a', nome: 'voz.wav', formato: 'wav', bytes: wav.length, sha256: versao }] }))
  const lerOriginal = vi.fn(async () => wav)
  const iniciarModelo: IniciarChamadaModelo = async (_p, _m, fn) => fn({ ...alvoAtual, providerId: 'openai-compat', modelId: 'alias', configRevision: alvoAtual.configRevision })
  const invalidarProva = vi.fn()
  const propostas = new PropostasOriginais({ resolverAlvo: async () => alvoAtual, metadados, lerOriginal, fonteVisao: () => undefined,
    estadoProva: (_a, formato) => formato === 'wav' && comprovado ? { estado: 'comprovado', destino, expiraEm: agora + 60_000, ...(temLimite && { limites: TETOS_INLINE }), ...(restricoes === undefined ? {} : { restricoes }) } : { estado: 'desconhecido' },
    invalidarProva, iniciarModelo, relogio: () => agora })
  return { propostas, metadados, lerOriginal, invalidarProva, setTempo: (v: number) => { agora = v }, setAlvo: (v: AlvoConversa) => { alvoAtual = v },
    setDestino: (v: string) => { destino = v }, setComprovado: (v: boolean) => { comprovado = v }, setLimites: (v: boolean) => { temLimite = v }, setVersao: (v: string) => { versao = v }, setRestricoes: (v: readonly RestricaoMedida[]) => { restricoes = v } }
}
function resposta(destino = 'deployment-1') {
  return new Response(`data: ${JSON.stringify({ choices: [{ delta: { content: 'Resposta sintética.' } }] })}\n\ndata: [DONE]\n\n`, { headers: { 'content-type': 'text/event-stream', 'x-litellm-model-id': destino } })
}
afterEach(() => vi.unstubAllGlobals())

describe('ponte experimental de plano e autorização para originais', () => {
  it('arquivo por caminho: sonda sintética precede JPEG real e troca de alvo fecha a rota', async () => {
    const agora = 1_800_000_000_000, jpg = Buffer.from(jpeg.encode({ width: 2, height: 2, data: Buffer.alloc(16, 255) }).data)
    const png = PNG.sync.write(new PNG({ width: 2, height: 2 }))
    let pronto = false, alterar = false, trocarDuranteSonda = false
    const inicial = { ...alvo, multimodal: { imagem: true } }
    const verificar = vi.fn(async () => { pronto = true; if (trocarDuranteSonda) alterar = true })
    const resolver = vi.fn(async (selecao: SelecaoModelo) => alterar && selecao.tipo === 'auto' ? { ...inicial, configRevision: 'outra' } : inicial)
    const propostas = new PropostasOriginais({ resolverAlvo: resolver,
      metadados: async () => ({ textoHash: hash(texto), historicoHash: hash('historico'), itens: [] }), lerOriginal: async () => jpg,
      fonteVisao: atual => pronto ? { ...construirProvaVisao(atual, { configuracao: 'provedores-v1', api: 'openai-chat-completions-v1' }, new Date(agora).toISOString())!, destinoLiteLLM: 'deployment-1' } : undefined,
      verificarVisao: verificar, estadoProva: () => ({ estado: 'desconhecido' }), invalidarProva: () => undefined,
      codecImagem: { metadados: async () => ({ formato: 'jpeg', largura: 2, altura: 2 }), converter: async () => png }, relogio: () => agora,
      iniciarModelo: async (_p, _m, fn) => fn({ ...inicial, providerId: 'openai-compat', modelId: 'alias', configRevision: 'rev' }) })
    const fetch = vi.fn(async () => resposta()); vi.stubGlobal('fetch', fetch)
    const entrada = { sessionId: 'sessao', chatId: 'chat', tarefaMessageId: 'tarefa', texto, alvo: inicial, nome: 'foto teste.jpg', formato: 'jpg', bytes: jpg, selecaoModelo: { tipo: 'auto' as const },
      sinal: new AbortController().signal, consultarTarefa: async () => ({ textoHash: hash(texto), historicoHash: hash('historico') }),
      validarContexto: () => true, revalidarFonte: async () => true, aoIniciarTransmissao: () => undefined }
    expect((await propostas.analisarArquivo(entrada)).estado).toBe('concluida')
    expect(verificar).toHaveBeenCalledOnce(); expect(fetch).toHaveBeenCalledOnce()
    pronto = false; trocarDuranteSonda = true; fetch.mockClear()
    expect((await propostas.analisarArquivo(entrada)).estado).toBe('cancelada'); expect(fetch).not.toHaveBeenCalled()
    expect(resolver).toHaveBeenLastCalledWith({ tipo: 'auto' })
  })
  it.each(['estável', 'arquivo-alterado', 'contexto-alterado', 'destino-alterado'] as const)('aguarda publicação após sonda e revalida antes de enviar: %s', async cenario => {
    const agora = 1_800_000_000_000
    const jpg = Buffer.from(jpeg.encode({ width: 2, height: 2, data: Buffer.alloc(16, 255) }).data)
    const png = PNG.sync.write(new PNG({ width: 2, height: 2 }))
    const inicial = { ...alvo, multimodal: { imagem: true } }
    let prova = false, pendente = false, fonteIntegra = true, contextoIntegro = true, destinoIntegro = true
    let liberar!: () => void, entrou!: () => void
    const barreira = new Promise<void>(r => { liberar = r }), entradaNaFila = new Promise<void>(r => { entrou = r })
    const propostas = new PropostasOriginais({ resolverAlvo: async () => destinoIntegro ? inicial : { ...inicial, configRevision: 'alterada' },
      metadados: async () => ({ textoHash: hash(texto), historicoHash: hash('historico'), itens: [] }), lerOriginal: async () => jpg,
      fonteVisao: atual => prova ? { ...construirProvaVisao(atual, { configuracao: 'provedores-v1', api: 'openai-chat-completions-v1' }, new Date(agora).toISOString())!, destinoLiteLLM: 'deployment-1' } : undefined,
      verificarVisao: async () => { prova = true; pendente = true }, estadoProva: () => ({ estado: 'desconhecido' }), invalidarProva: () => undefined,
      codecImagem: { metadados: async () => ({ formato: 'jpeg', largura: 2, altura: 2 }), converter: async () => png }, relogio: () => agora,
      iniciarModelo: async (_p, _m, executar) => executar({ ...inicial, providerId: 'openai-compat', modelId: 'alias', configRevision: 'rev' }) })
    const fetch = vi.fn(async () => resposta()); vi.stubGlobal('fetch', fetch)
    const operacao = propostas.analisarArquivo({ sessionId: 'sessao', chatId: 'chat', tarefaMessageId: 'tarefa', texto, alvo: inicial, nome: 'sintetica.jpg', formato: 'jpg', bytes: jpg,
      sinal: new AbortController().signal, consultarTarefa: async () => ({ textoHash: hash(texto), historicoHash: hash('historico') }),
      validarContexto: () => !pendente && contextoIntegro, revalidarFonte: async () => fonteIntegra,
      aguardarContexto: async () => { if (pendente) { entrou(); await barreira; pendente = false } return true }, aoIniciarTransmissao: () => undefined })
    try {
      await Promise.race([entradaNaFila, operacao.then(() => { throw new Error('Cancelou sem aguardar a publicação.') })])
      expect(fetch).not.toHaveBeenCalled()
      if (cenario === 'arquivo-alterado') fonteIntegra = false
      if (cenario === 'contexto-alterado') contextoIntegro = false
      if (cenario === 'destino-alterado') destinoIntegro = false
      liberar()
      const resultado = await operacao
      expect(resultado.estado).toBe(cenario === 'estável' ? 'concluida' : 'cancelada')
      expect(fetch).toHaveBeenCalledTimes(cenario === 'estável' ? 1 : 0)
    } finally { liberar(); await operacao.catch(() => undefined) }
  })
  it('vídeo isolado por caminho com visão comprovada não envia quadro sem autorização específica', async () => {
    vi.stubEnv('AGENTE_WINDOW_VIDEO_PYTHON', process.execPath)
    const plano = vi.spyOn(planejamento, 'planejarMultimodalServidor')
    try {
      const agora = 1_800_000_000_000
      const video = readFileSync(new URL('../../../../../../e2e/fixtures/quadro-h264-sintetico.mp4', import.meta.url))
      const inicial = { ...alvo, multimodal: { imagem: true, video: false } }
      const propostas = new PropostasOriginais({ resolverAlvo: async () => inicial,
        metadados: async () => ({ textoHash: hash(texto), historicoHash: hash('historico'), itens: [] }), lerOriginal: async () => video,
        fonteVisao: atual => ({ ...construirProvaVisao(atual, { configuracao: 'provedores-v1', api: 'openai-chat-completions-v1' }, new Date(agora).toISOString())!, destinoLiteLLM: 'deployment-1' }),
        estadoProva: () => ({ estado: 'desconhecido' }), invalidarProva: () => undefined,
        iniciarModelo: async (_p, _m, executar) => executar({ ...inicial, providerId: 'openai-compat', modelId: 'alias', configRevision: 'rev' }), relogio: () => agora })
      const fetch = vi.fn(); vi.stubGlobal('fetch', fetch)
      const resultado = await propostas.analisarArquivo({ sessionId: 'sessao', chatId: 'chat', tarefaMessageId: 'tarefa', texto, alvo: inicial,
        nome: 'video.mp4', formato: 'mp4', bytes: video, sinal: new AbortController().signal,
        consultarTarefa: async () => ({ textoHash: hash(texto), historicoHash: hash('historico') }),
        validarContexto: () => true, revalidarFonte: async () => true, aoIniciarTransmissao: () => { throw new Error('não deve transmitir') } })
      expect(plano.mock.results.at(-1)?.value.itens[0]).toMatchObject({ estado: 'comprovado', representacao: 'quadro' })
      expect(resultado).toMatchObject({ estado: 'cancelada', mensagem: expect.stringContaining('Não foi possível preparar') })
      expect(fetch).not.toHaveBeenCalled()
    } finally { plano.mockRestore(); vi.unstubAllEnvs() }
  })
  it('arquivo por caminho apresenta falha sanitizada da verificação sem transmitir bytes pessoais', async () => {
    const jpg = Buffer.from('imagem pessoal sintética')
    const inicial = { ...alvo, multimodal: { imagem: true } }
    const iniciar = vi.fn()
    const iniciarModelo: IniciarChamadaModelo = async () => { iniciar(); throw new Error('chamada inesperada') }
    const propostas = new PropostasOriginais({ resolverAlvo: async () => inicial,
      metadados: async () => ({ textoHash: hash(texto), historicoHash: hash('historico'), itens: [] }), lerOriginal: async () => jpg,
      fonteVisao: () => undefined, verificarVisao: async () => 'destino-recusado',
      estadoProva: () => ({ estado: 'desconhecido' }), invalidarProva: () => undefined, iniciarModelo })
    const resultado = await propostas.analisarArquivo({ sessionId: 'sessao', chatId: 'chat', tarefaMessageId: 'tarefa', texto, alvo: inicial,
      nome: 'foto.jpg', formato: 'jpg', bytes: jpg, sinal: new AbortController().signal,
      consultarTarefa: async () => ({ textoHash: hash(texto), historicoHash: hash('historico') }),
      validarContexto: () => true, revalidarFonte: async () => true, aoIniciarTransmissao: () => { throw new Error('não deve transmitir') } })
    expect(resultado).toMatchObject({ estado: 'cancelada', mensagem: expect.stringContaining('recusou a verificação do destino fixado') })
    expect(iniciar).not.toHaveBeenCalled()
  })
  it('alternativa PDF isolada fixa a prova visual e cancela quando o destino muda', async () => {
    const agora = 1_800_000_000_000, pdf = pdfDeDesafio('58193', 'vermelho'), ler = vi.fn(async () => pdf)
    let destino = 'deployment-1'
    const propostas = new PropostasOriginais({ resolverAlvo: async () => alvo, metadados: async () => ({ textoHash: hash(texto), historicoHash: hash('historico'),
      itens: [{ messageId: 'origem', artifactId: 'a', nome: 'arquivo.pdf', formato: 'pdf', bytes: pdf.length, sha256: hash(pdf) }] }), lerOriginal: ler,
      fonteVisao: atual => ({ ...construirProvaVisao(atual, { configuracao: 'provedores-v1', api: 'openai-chat-completions-v1' }, new Date(agora).toISOString())!, destinoLiteLLM: destino }),
      estadoProva: () => ({ estado: 'desconhecido' }), invalidarProva: () => undefined, iniciarModelo: async (_p, _m, executar) => executar({ ...alvo, providerId: 'openai-compat', modelId: 'alias', configRevision: 'rev' }), relogio: () => agora,
      habilitarTextosDerivados: true, habilitarTextosIndependentes: true })
    const fetch = vi.fn(async (_url: unknown, init: RequestInit) => {
      const corpo = JSON.parse(String(init.body)), partes = corpo.messages.at(-1).content
      expect(corpo.model).toBe('deployment-1'); expect(partes[1].text).toContain('58193')
      expect(JSON.stringify(corpo)).not.toContain(pdf.toString('base64'))
      return resposta()
    }); vi.stubGlobal('fetch', fetch)
    const primeira = await propostas.propor(pedido)
    expect(primeira.itens).toMatchObject([{ representacao: 'texto-pdf', perdas: expect.arrayContaining(['ocr-indisponivel']) }])
    expect(ler).not.toHaveBeenCalled()
    destino = 'deployment-2'
    expect((await propostas.confirmar(primeira.proposta, new AbortController().signal, contexto)).estado).toBe('cancelada')
    expect(ler).not.toHaveBeenCalled(); expect(fetch).not.toHaveBeenCalled()
    destino = 'deployment-1'
    const nova = await propostas.propor(pedido), intencao = vi.fn(async () => undefined)
    expect((await propostas.confirmar(nova.proposta, new AbortController().signal, { ...contexto, antesDeTransmitir: intencao })).estado).toBe('concluida')
    expect(intencao).toHaveBeenCalledWith(expect.objectContaining({ fontes: [expect.objectContaining({ formato: 'texto-pdf' })] }))
    expect(fetch).toHaveBeenCalledOnce()
  })
  it('propõe WAV original e texto PDF somente com flag privada e confirma os dois com destino comum', async () => {
    const agora = 1_800_000_000_000, pdf = pdfDeDesafio('58193', 'vermelho')
    const fontes = [{ messageId: 'origem', artifactId: 'audio', nome: 'voz.wav', formato: 'wav', bytes: wav.length, sha256: hash(wav) },
      { messageId: 'tarefa', artifactId: 'pdf', nome: 'arquivo.pdf', formato: 'pdf', bytes: pdf.length, sha256: hash(pdf) }]
    const lerOriginal = vi.fn(async ({ artifactId }: { artifactId: string }) => artifactId === 'audio' ? wav : pdf)
    let destino = 'deployment-1'
    const iniciarModelo: IniciarChamadaModelo = async (_p, _m, executar) => executar({ ...alvo, providerId: 'openai-compat', modelId: 'alias', configRevision: 'rev' })
    const deps = { resolverAlvo: async () => alvo, metadados: async () => ({ textoHash: hash(texto), historicoHash: hash('historico'), itens: fontes }), lerOriginal,
      fonteVisao: () => undefined, estadoProva: (_atual: AlvoConversa, formato: 'wav' | 'mp4' | 'pdf') => formato === 'wav'
        ? { estado: 'comprovado' as const, destino, expiraEm: agora + 60000, limites: TETOS_INLINE } : { estado: 'desconhecido' as const },
      iniciarModelo,
      invalidarProva: () => undefined, relogio: () => agora }
    const lote = { ...pedido, itens: fontes.map(({ messageId, artifactId }) => ({ messageId, artifactId })) }
    await expect(new PropostasOriginais(deps).propor(lote)).rejects.toThrow()
    const propostas = new PropostasOriginais({ ...deps, habilitarTextosDerivados: true })
    const fetch = vi.fn(async (_url: unknown, init: RequestInit) => {
      const corpo = JSON.parse(String(init.body))
      expect(corpo.model).toBe('deployment-1')
      expect(corpo.messages.at(-1).content[2].text).toContain('58193')
      expect(JSON.stringify(corpo)).not.toContain(pdf.toString('base64'))
      return resposta()
    }); vi.stubGlobal('fetch', fetch)
    const primeira = await propostas.propor(lote)
    expect(primeira.itens).toMatchObject([{ representacao: 'original' }, { representacao: 'texto-pdf', nome: 'arquivo.pdf' }])
    expect(lerOriginal).not.toHaveBeenCalled(); expect(fetch).not.toHaveBeenCalled()
    destino = 'outro'; expect((await propostas.confirmar(primeira.proposta, new AbortController().signal, contexto)).estado).toBe('cancelada')
    expect(lerOriginal).not.toHaveBeenCalled(); expect(fetch).not.toHaveBeenCalled()
    destino = 'deployment-1'
    const ultima = await propostas.propor(lote), antesDeTransmitir = vi.fn(async () => undefined)
    expect((await propostas.confirmar(ultima.proposta, new AbortController().signal, { ...contexto, antesDeTransmitir })).estado).toBe('concluida')
    expect(antesDeTransmitir).toHaveBeenCalledWith(expect.objectContaining({ fontes: [expect.objectContaining({ formato: 'wav' }), expect.objectContaining({ formato: 'texto-pdf' })] }))
    expect(fetch).toHaveBeenCalledOnce()
  })
  it('envia PDF original e cópia PNG de JPEG na mesma requisição e no mesmo destino', async () => {
    const agora = 1_800_000_000_000
    const png = PNG.sync.write(new PNG({ width: 2, height: 2 }))
    const jpg = Buffer.from(jpeg.encode({ width: 2, height: 2, data: Buffer.alloc(16, 255) }).data)
    const pdf = pdfDeDesafio('58193', 'vermelho')
    const imagens = { metadados: vi.fn(async () => ({ formato: 'jpeg', largura: 2, altura: 2 })), converter: vi.fn(async () => png) }
    const fontes = [{ messageId: 'origem', artifactId: 'foto', nome: 'foto.jpg', formato: 'jpg', bytes: jpg.length, sha256: hash(jpg) },
      { messageId: 'tarefa', artifactId: 'pdf', nome: 'arquivo.pdf', formato: 'pdf', bytes: pdf.length, sha256: hash(pdf) }]
    const lerOriginal = vi.fn(async ({ artifactId }: { artifactId: string }) => artifactId === 'foto' ? jpg : pdf)
    let destinoVisao = 'outro-deploy'
    const propostas = new PropostasOriginais({
      resolverAlvo: async () => alvo, metadados: async () => ({ textoHash: hash(texto), historicoHash: hash('historico'), itens: fontes }), lerOriginal,
      fonteVisao: atual => ({ ...construirProvaVisao(atual, { configuracao: 'provedores-v1', api: 'openai-chat-completions-v1' }, new Date(agora).toISOString())!, destinoLiteLLM: destinoVisao }),
      estadoProva: (_atual, formato) => formato === 'pdf' ? { estado: 'comprovado', destino: 'deployment-1', expiraEm: agora + 60_000, limites: TETOS_INLINE } : { estado: 'desconhecido' },
      iniciarModelo: async (_p, _m, executar) => executar({ ...alvo, providerId: 'openai-compat', modelId: 'alias', configRevision: 'rev' }),
      invalidarProva: () => undefined, codecImagem: imagens, relogio: () => agora,
    })
    const fetch = vi.fn(async (_url: unknown, init: RequestInit) => {
      const corpo = JSON.parse(String(init.body))
      expect(corpo.model).toBe('deployment-1')
      const partes = corpo.messages.at(-1).content
      expect(partes[1].image_url.url).toBe(`data:image/png;base64,${png.toString('base64')}`)
      expect(Buffer.from(partes[2].file.file_data.split(',')[1], 'base64')).toEqual(pdf)
      expect(JSON.stringify(corpo)).not.toContain(jpg.toString('base64'))
      return resposta()
    })
    vi.stubGlobal('fetch', fetch)
    const lote = { ...pedido, itens: fontes.map(({ messageId, artifactId }) => ({ messageId, artifactId })) }
    await expect(propostas.propor(lote)).rejects.toThrow(/indisponível/)
    destinoVisao = 'deployment-1'
    const propostaAntiga = await propostas.propor(lote)
    destinoVisao = 'outro-deploy'
    expect((await propostas.confirmar(propostaAntiga.proposta, new AbortController().signal, contexto)).estado).toBe('cancelada')
    expect(lerOriginal).not.toHaveBeenCalled()
    expect(fetch).not.toHaveBeenCalled()
    destinoVisao = 'deployment-1'
    const proposta = await propostas.propor(lote)
    expect(proposta.itens).toMatchObject([{ nome: 'foto.jpg', representacao: 'imagem-preparada' }, { nome: 'arquivo.pdf', representacao: 'original' }])
    expect(lerOriginal).not.toHaveBeenCalled()
    expect(imagens.converter).not.toHaveBeenCalled()
    const antesDeTransmitir = vi.fn(async () => undefined)
    const resultado = await propostas.confirmar(proposta.proposta, new AbortController().signal, { ...contexto, antesDeTransmitir })
    expect(resultado).toMatchObject({ estado: 'concluida', itens: [{ representacao: 'imagem-preparada' }, { representacao: 'original' }] })
    expect(antesDeTransmitir).toHaveBeenCalledWith(expect.objectContaining({ fontes: [expect.objectContaining({ formato: 'imagem' }), expect.objectContaining({ formato: 'pdf' })] }))
    expect(imagens.converter).toHaveBeenCalledOnce()
    expect(fetch).toHaveBeenCalledOnce()
  })
  it('mostra o plano sem bytes ou rede; após confirmação envia o original ligado ao histórico', async () => {
    const a = ambiente(), fetch = vi.fn(async (_url: unknown, init: RequestInit) => {
      const corpo = JSON.parse(String(init.body))
      expect(corpo.model).toBe('deployment-1'); expect(corpo.disable_fallbacks).toBe(true)
      expect(Buffer.from(corpo.messages.at(-1).content[1].input_audio.data, 'base64')).toEqual(wav)
      return resposta()
    })
    vi.stubGlobal('fetch', fetch)
    const proposta = await a.propostas.propor(pedido)
    expect(proposta).toMatchObject({ texto, providerId: 'openai-compat', modelId: 'alias', destino: 'deployment-1', itens: [{ nome: 'voz.wav', formato: 'wav', representacao: 'original', perdas: [] }] })
    expect(JSON.stringify(proposta)).not.toContain(wav.toString('base64'))
    expect(a.lerOriginal).not.toHaveBeenCalled(); expect(fetch).not.toHaveBeenCalled()
    expect(await a.propostas.retomar(proposta.proposta, new AbortController().signal, contexto)).toMatchObject({ estado: 'cancelada' })
    const resultado = await a.propostas.confirmar(proposta.proposta, new AbortController().signal, contexto)
    expect(resultado).toMatchObject({ estado: 'concluida', texto: 'Resposta sintética.', itens: [{ artifactId: 'a', sha256: hash(wav), representacao: 'original' }] })
    expect(a.lerOriginal).toHaveBeenCalledWith(expect.objectContaining({ sessionId: 'sessao', chatId: 'chat', messageId: 'origem', artifactId: 'a' }))
    expect(fetch).toHaveBeenCalledOnce()
    expect((await a.propostas.confirmar(proposta.proposta, new AbortController().signal, contexto)).estado).toBe('cancelada')
  })
  it.skipIf(!process.env.AGENTE_WINDOW_VIDEO_PYTHON)('fotografa video_url, rejeita mudança da prova e envia H.264 ao deployment confirmado', async () => {
    const video = readFileSync(new URL('../../../../../../e2e/fixtures/quadro-h264-sintetico.mp4', import.meta.url))
    const agora = 1_800_000_000_000
    let transporteVideo: 'video_url' | 'file' = 'video_url'
    const ler = vi.fn(async () => video)
    const propostas = new PropostasOriginais({ resolverAlvo: async () => alvo,
      metadados: async () => ({ textoHash: hash(texto), historicoHash: hash('historico'), itens: [{ messageId: 'origem', artifactId: 'a', nome: 'video.mp4', formato: 'mp4', bytes: video.length, sha256: hash(video) }] }),
      lerOriginal: ler, fonteVisao: () => undefined,
      estadoProva: (_a, formato) => formato === 'mp4' ? { estado: 'comprovado', destino: 'deployment-1', expiraEm: agora + 60_000, limites: TETOS_INLINE, transporteVideo } : { estado: 'desconhecido' },
      invalidarProva: () => undefined, iniciarModelo: async (_p, _m, executar) => executar({ ...alvo, providerId: 'openai-compat', modelId: 'alias', configRevision: 'rev' }), relogio: () => agora })
    const fetch = vi.fn(async (_url: unknown, init: RequestInit) => {
      const corpo = JSON.parse(String(init.body)), parte = corpo.messages.at(-1).content[1]
      expect(corpo.model).toBe('deployment-1')
      expect(corpo.disable_fallbacks).toBe(true)
      expect(parte.type).toBe('video_url')
      expect(Buffer.from(parte.video_url.url.split(',')[1], 'base64')).toEqual(video)
      return resposta()
    }); vi.stubGlobal('fetch', fetch)
    const anterior = await propostas.propor(pedido)
    expect(ler).not.toHaveBeenCalled()
    transporteVideo = 'file'
    expect((await propostas.confirmar(anterior.proposta, new AbortController().signal, contexto)).estado).toBe('cancelada')
    expect(fetch).not.toHaveBeenCalled(); expect(ler).not.toHaveBeenCalled()
    transporteVideo = 'video_url'
    const nova = await propostas.propor(pedido)
    expect(nova.itens[0].observacoes).toEqual(expect.arrayContaining([expect.stringContaining('áudio não foi comprovada'), expect.stringContaining('H.264')]))
    expect((await propostas.confirmar(nova.proposta, new AbortController().signal, contexto)).estado).toBe('concluida')
    expect(fetch).toHaveBeenCalledOnce()
  }, 30_000)
  it.skipIf(!process.env.AGENTE_WINDOW_VIDEO_PYTHON)('autoriza PDF e quadro de vídeo juntos com recibo por representação e destino comum', async () => {
    const video = readFileSync(new URL('../../../../../../e2e/fixtures/quadro-h264-sintetico.mp4', import.meta.url))
    const pdf = pdfDeDesafio('58193', 'vermelho'), agora = 1_800_000_000_000
    const fontes = [{ messageId: 'tarefa', artifactId: 'pdf', nome: 'doc.pdf', formato: 'pdf', bytes: pdf.length, sha256: hash(pdf) },
      { messageId: 'tarefa', artifactId: 'video', nome: 'video.mp4', formato: 'mp4', bytes: video.length, sha256: hash(video) }]
    const ler = vi.fn(async ({ artifactId }: { artifactId: string }) => artifactId === 'pdf' ? pdf : video)
    let destinoVisual = 'deployment-1'
    const propostas = new PropostasOriginais({ resolverAlvo: async () => alvo,
      metadados: async () => ({ textoHash: hash(texto), historicoHash: hash('historico'), itens: fontes }), lerOriginal: ler,
      fonteVisao: atual => ({ ...construirProvaVisao(atual, { configuracao: 'provedores-v1', api: 'openai-chat-completions-v1' }, new Date(agora).toISOString())!, destinoLiteLLM: destinoVisual }),
      estadoProva: (_a, formato) => formato === 'pdf' ? { estado: 'comprovado', destino: 'deployment-1', expiraEm: agora + 60_000, limites: TETOS_INLINE } : { estado: 'desconhecido' },
      invalidarProva: () => undefined, iniciarModelo: async (_p, _m, executar) => executar({ ...alvo, providerId: 'openai-compat', modelId: 'alias', configRevision: 'rev' }), relogio: () => agora })
    const lote = { ...pedido, itens: fontes.map(i => ({ messageId: i.messageId, artifactId: i.artifactId })) }
    const fetch = vi.fn(async (_url: unknown, init: RequestInit) => {
      const corpo = JSON.parse(String(init.body)), partes = corpo.messages.at(-1).content
      expect(corpo.model).toBe('deployment-1')
      expect(Buffer.from(partes[1].file.file_data.split(',')[1], 'base64')).toEqual(pdf)
      expect(partes[2].type).toBe('image_url')
      expect(Buffer.from(partes[2].image_url.url.split(',')[1], 'base64').subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a')
      expect(JSON.stringify(corpo)).not.toContain(video.toString('base64'))
      return resposta()
    }); vi.stubGlobal('fetch', fetch)
    const anterior = await propostas.propor(lote)
    expect(anterior.itens).toMatchObject([{ representacao: 'original' }, { representacao: 'quadro', perdas: expect.arrayContaining([expect.any(String)]) }])
    expect(ler).not.toHaveBeenCalled(); expect(fetch).not.toHaveBeenCalled()
    destinoVisual = 'outro'
    expect((await propostas.confirmar(anterior.proposta, new AbortController().signal, contexto)).estado).toBe('cancelada')
    expect(ler).not.toHaveBeenCalled(); expect(fetch).not.toHaveBeenCalled()
    destinoVisual = 'deployment-1'
    const nova = await propostas.propor(lote), intenções = vi.fn(async () => undefined)
    expect((await propostas.confirmar(nova.proposta, new AbortController().signal, { ...contexto, antesDeTransmitir: intenções })).estado).toBe('concluida')
    expect(intenções).toHaveBeenCalledWith(expect.objectContaining({ fontes: [expect.objectContaining({ formato: 'pdf' }), expect.objectContaining({ formato: 'quadro' })] }))
    expect(fetch).toHaveBeenCalledOnce()
    const novamente = await propostas.propor(lote), novaIntencao = vi.fn(async () => undefined)
    ler.mockImplementation(async ({ artifactId }) => artifactId === 'pdf' ? pdf : Buffer.from('fonte alterada'))
    expect((await propostas.confirmar(novamente.proposta, new AbortController().signal, { ...contexto, antesDeTransmitir: novaIntencao })).estado).toBe('cancelada')
    expect(novaIntencao).not.toHaveBeenCalled(); expect(fetch).toHaveBeenCalledOnce()
    const incompativel = readFileSync(new URL('../../../../../../e2e/fixtures/quadro-mjpeg-incompativel.mp4', import.meta.url))
    fontes[1].sha256 = hash(incompativel); fontes[1].bytes = incompativel.length
    ler.mockImplementation(async ({ artifactId }) => artifactId === 'pdf' ? pdf : incompativel)
    const ultima = await propostas.propor(lote), intencaoFinal = vi.fn(async () => undefined)
    const falha = await propostas.confirmar(ultima.proposta, new AbortController().signal, { ...contexto, antesDeTransmitir: intencaoFinal })
    expect(falha).toMatchObject({ estado: 'cancelada', mensagem: expect.stringContaining('quadro') })
    expect(intencaoFinal).not.toHaveBeenCalled(); expect(fetch).toHaveBeenCalledOnce()
  }, 30_000)
  it('preserva histórico projetado, instrução e streaming sem reenviar mídia antiga', async () => {
    const a = ambiente(), trechos: string[] = []
    const fetch = vi.fn(async (_url: unknown, init: RequestInit) => {
      const corpo = JSON.parse(String(init.body))
      expect(corpo.tools).toEqual([])
      expect(corpo.messages).toMatchObject([
        { role: 'system', content: expect.stringContaining('Mantenha a resposta curta.') },
        { role: 'user', content: 'Pergunta anterior.' },
        { role: 'assistant', content: 'Resposta anterior.' },
        { role: 'user', content: [{ type: 'text', text: texto }, { type: 'input_audio' }] },
      ])
      expect(JSON.stringify(corpo.messages.slice(0, -1))).not.toContain('data:')
      return new Response(`data: ${JSON.stringify({ choices: [{ delta: { content: 'Primeiro ' } }] })}\n\ndata: ${JSON.stringify({ choices: [{ delta: { content: 'segundo.' } }] })}\n\ndata: [DONE]\n\n`, { headers: { 'content-type': 'text/event-stream', 'x-litellm-model-id': 'deployment-1' } })
    }); vi.stubGlobal('fetch', fetch)
    const proposta = await a.propostas.propor(pedido)
    const ctx: ContextoExecucaoOriginais = { ...contexto, historico: [{ papel: 'usuario', conteudo: 'Pergunta anterior.' }, { papel: 'assistente', conteudo: 'Resposta anterior.' }, ...contexto.historico],
      instrucoesDeProduto: [{ origem: 'skill', id: 'u:breve', nome: 'breve', corpo: 'Mantenha a resposta curta.' }], aoTexto: trecho => trechos.push(trecho) }
    const resultado = await a.propostas.confirmar(proposta.proposta, new AbortController().signal, ctx)
    expect(resultado).toMatchObject({ estado: 'concluida', texto: 'Primeiro segundo.' })
    expect(trechos).toEqual(['Primeiro ', 'segundo.']); expect(fetch).toHaveBeenCalledOnce()
  })
  it('recusa confirmação de outra conversa, mensagem ou pergunta antes de ler o arquivo', async () => {
    const a = ambiente(), fetch = vi.fn(); vi.stubGlobal('fetch', fetch)
    const proposta = await a.propostas.propor(pedido)
    const recusas: ContextoExecucaoOriginais[] = [
      { ...contexto, sessionId: 'outra' }, { ...contexto, chatId: 'outro' }, { ...contexto, tarefaMessageId: 'outra' },
      { ...contexto, alvo: { ...alvo, modelId: 'outro', modelo: 'outro' } },
      { ...contexto, alvo: { ...alvo, providerId: 'outro' } },
      { ...contexto, alvo: { ...alvo, baseUrl: 'https://outro.example/v1' } },
      { ...contexto, alvo: { ...alvo, apiKey: 'outra-chave' } },
      { ...contexto, alvo: { ...alvo, configRevision: 'outra' } },
      { ...contexto, historico: [{ papel: 'usuario', origemId: 'outra', conteudo: texto }] },
      { ...contexto, historico: [{ papel: 'usuario', origemId: 'tarefa', conteudo: 'outra pergunta' }] },
    ]
    for (const ctx of recusas) expect((await a.propostas.confirmar(proposta.proposta, new AbortController().signal, ctx)).estado).toBe('cancelada')
    expect(a.lerOriginal).not.toHaveBeenCalled(); expect(fetch).not.toHaveBeenCalled()
  })
  it('interrompe antes de transmitir se o contexto da sessão mudar durante a leitura', async () => {
    const a = ambiente(), fetch = vi.fn(); vi.stubGlobal('fetch', fetch)
    const proposta = await a.propostas.propor(pedido)
    let valido = true
    a.lerOriginal.mockImplementationOnce(async () => { valido = false; return wav })
    expect((await a.propostas.confirmar(proposta.proposta, new AbortController().signal, { ...contexto, validarContexto: () => valido })).estado).toBe('cancelada')
    expect(fetch).not.toHaveBeenCalled()
  })
  it('agrupa WAV e PDF no mesmo destino confirmado sem trocar nem repetir os bytes', async () => {
    const pdf = pdfDeDesafio('58193', 'vermelho'), agora = 1_800_000_000_000
    const entradas = [{ messageId: 'tarefa', artifactId: 'audio', nome: 'voz.wav', formato: 'wav', bytes: wav.length, sha256: hash(wav) },
      { messageId: 'tarefa', artifactId: 'pdf', nome: 'paginas.pdf', formato: 'pdf', bytes: pdf.length, sha256: hash(pdf) }]
    let outroDestino = false, limitePdf = pdf.length
    const ler = vi.fn(async (p: { artifactId: string; maxBytes: number }) => p.artifactId === 'audio' ? wav : pdf)
    const iniciarModelo: IniciarChamadaModelo = async (_p, _m, fn) => fn({ ...alvo, providerId: 'openai-compat', modelId: 'alias', configRevision: 'rev' })
    const propostas = new PropostasOriginais({ resolverAlvo: async () => alvo, metadados: async () => ({ textoHash: hash(texto), historicoHash: hash('historico'), itens: entradas }), lerOriginal: ler,
      fonteVisao: () => undefined, estadoProva: (_a, formato) => formato === 'wav' || formato === 'pdf' ? { estado: 'comprovado', destino: outroDestino && formato === 'pdf' ? 'outro' : 'deployment-1', expiraEm: agora + 60_000,
        limites: { ...TETOS_INLINE, itemBytes: formato === 'pdf' ? limitePdf : wav.length } } : { estado: 'desconhecido' },
      invalidarProva: () => undefined, iniciarModelo, relogio: () => agora })
    const lote = { ...pedido, itens: entradas.map(i => ({ messageId: i.messageId, artifactId: i.artifactId })) }
    outroDestino = true; await expect(propostas.propor(lote)).rejects.toThrow(); expect(ler).not.toHaveBeenCalled()
    outroDestino = false
    limitePdf--
    await expect(propostas.propor(lote)).rejects.toThrow()
    expect(ler).not.toHaveBeenCalled()
    limitePdf++
    const fetch = vi.fn(async (_url: unknown, init: RequestInit) => {
      const partes = JSON.parse(String(init.body)).messages.at(-1).content
      expect(Buffer.from(partes[1].input_audio.data, 'base64')).toEqual(wav)
      expect(Buffer.from(partes[2].file.file_data.split(',')[1], 'base64')).toEqual(pdf)
      return resposta()
    }); vi.stubGlobal('fetch', fetch)
    const plano = await propostas.propor(lote)
    expect(plano.itens).toHaveLength(2); expect(fetch).not.toHaveBeenCalled()
    expect((await propostas.confirmar(plano.proposta, new AbortController().signal, contexto)).estado).toBe('concluida')
    expect(ler).toHaveBeenNthCalledWith(1, expect.objectContaining({ artifactId: 'audio', maxBytes: wav.length }))
    expect(ler).toHaveBeenNthCalledWith(2, expect.objectContaining({ artifactId: 'pdf', maxBytes: pdf.length }))
    expect(fetch).toHaveBeenCalledOnce()
  })
  it('não propõe quando a sonda não tem prova ou limites explícitos', async () => {
    const a = ambiente(); a.setLimites(false)
    await expect(a.propostas.propor(pedido)).rejects.toThrow()
    a.setLimites(true); a.setComprovado(false)
    await expect(a.propostas.propor(pedido)).rejects.toThrow()
    expect(a.lerOriginal).not.toHaveBeenCalled()
  })
  it.each(['texto', 'arquivo', 'destino', 'configuração', 'expiração'] as const)('recusa %s alterado após a proposta antes da leitura', async mudanca => {
    const a = ambiente(), fetch = vi.fn(); vi.stubGlobal('fetch', fetch)
    const proposta = await a.propostas.propor(pedido)
    if (mudanca === 'texto') a.metadados.mockResolvedValueOnce({ textoHash: hash('outra pergunta'), historicoHash: hash('historico'), itens: [{ messageId: 'origem', artifactId: 'a', nome: 'voz.wav', formato: 'wav', bytes: wav.length, sha256: hash(wav) }] })
    if (mudanca === 'arquivo') a.setVersao(hash('arquivo alterado'))
    if (mudanca === 'destino') a.setDestino('outro-deployment')
    if (mudanca === 'configuração') a.setAlvo({ ...alvo, configRevision: 'nova' })
    if (mudanca === 'expiração') a.setTempo(1_800_000_300_000)
    expect((await a.propostas.confirmar(proposta.proposta, new AbortController().signal, contexto)).estado).toBe('cancelada')
    expect(a.lerOriginal).not.toHaveBeenCalled(); expect(fetch).not.toHaveBeenCalled()
  })
  it.each(['antes da leitura', 'durante a leitura'] as const)('restrição nova invalida a autorização: %s', async momento => {
    const a = ambiente(), fetch = vi.fn(); vi.stubGlobal('fetch', fetch)
    const proposta = await a.propostas.propor(pedido)
    const restringir = () => a.setRestricoes([{ medida: 'max-duracao', unidade: 'ms', valorMaximo: 30_000 }])
    if (momento === 'antes da leitura') restringir()
    else a.lerOriginal.mockImplementationOnce(async () => { restringir(); return wav })
    expect((await a.propostas.confirmar(proposta.proposta, new AbortController().signal, contexto)).estado).toBe('cancelada')
    if (momento === 'antes da leitura') expect(a.lerOriginal).not.toHaveBeenCalled()
    else expect(a.lerOriginal).toHaveBeenCalledTimes(1)
    expect(fetch).not.toHaveBeenCalled()
  })
  it('usa limite superior a partir do ledger e confirma duração nos bytes autorizados', async () => {
    const a = ambiente(), fetch = vi.fn(async () => resposta()); vi.stubGlobal('fetch', fetch)
    a.setRestricoes([{ medida: 'max-duracao', unidade: 'ms', valorMaximo: Math.ceil((wav.length - 44) / 8) - 1 }])
    await expect(a.propostas.propor(pedido)).rejects.toThrow(/indisponível/)
    a.setRestricoes([{ medida: 'max-duracao', unidade: 'ms', valorMaximo: Math.ceil((wav.length - 44) / 8) }])
    const proposta = await a.propostas.propor(pedido)
    expect(a.lerOriginal).not.toHaveBeenCalled()
    expect(fetch).not.toHaveBeenCalled()
    expect((await a.propostas.confirmar(proposta.proposta, new AbortController().signal, contexto)).estado).toBe('concluida')
    expect(fetch).toHaveBeenCalledOnce()
  })
  it('fotografa e revalida restrições mesmo se o teto efetivo continuar igual', async () => {
    const a = ambiente(), fetch = vi.fn(); vi.stubGlobal('fetch', fetch)
    a.setRestricoes([{ medida: 'max-bytes', unidade: 'bytes', valorMaximo: TETOS_INLINE.itemBytes + 100 }])
    const proposta = await a.propostas.propor(pedido)
    a.setRestricoes([{ medida: 'max-bytes', unidade: 'bytes', valorMaximo: TETOS_INLINE.itemBytes + 200 }])
    expect((await a.propostas.confirmar(proposta.proposta, new AbortController().signal, contexto)).estado).toBe('cancelada')
    expect(a.lerOriginal).not.toHaveBeenCalled(); expect(fetch).not.toHaveBeenCalled()
  })
  it('revalida a publicação depois da leitura e não transmite se a tarefa mudar', async () => {
    const a = ambiente(), fetch = vi.fn(); vi.stubGlobal('fetch', fetch)
    const proposta = await a.propostas.propor(pedido)
    a.lerOriginal.mockImplementationOnce(async () => { a.setVersao(hash('nova versão')); return wav })
    expect((await a.propostas.confirmar(proposta.proposta, new AbortController().signal, contexto)).estado).toBe('cancelada')
    expect(fetch).not.toHaveBeenCalled()
    expect((await a.propostas.retomar(proposta.proposta, new AbortController().signal, contexto)).estado).toBe('cancelada')
  })
  it('permite retomar após falha antes da transmissão sem nova confirmação, mas não depois de efeito incerto', async () => {
    const a = ambiente(), fetch = vi.fn(async () => resposta()); vi.stubGlobal('fetch', fetch)
    const primeira = await a.propostas.propor(pedido)
    a.lerOriginal.mockRejectedValueOnce(new Error('erro temporário'))
    expect((await a.propostas.confirmar(primeira.proposta, new AbortController().signal, contexto)).estado).toBe('cancelada')
    expect(fetch).not.toHaveBeenCalled()
    expect((await a.propostas.retomar(primeira.proposta, new AbortController().signal, contexto)).estado).toBe('concluida')
    const segunda = await a.propostas.propor(pedido)
    fetch.mockImplementationOnce(async () => resposta('outro'))
    expect((await a.propostas.confirmar(segunda.proposta, new AbortController().signal, contexto)).estado).toBe('efeito-incerto')
    expect(a.invalidarProva).toHaveBeenCalledOnce()
    expect((await a.propostas.retomar(segunda.proposta, new AbortController().signal, contexto)).estado).toBe('cancelada')
    expect(fetch).toHaveBeenCalledTimes(2)
  })
  it('não inicia transmissão se o prazo vence durante a leitura', async () => {
    const a = ambiente(), fetch = vi.fn(); vi.stubGlobal('fetch', fetch)
    const proposta = await a.propostas.propor(pedido)
    a.lerOriginal.mockImplementationOnce(async () => { a.setTempo(1_800_000_300_000); return wav })
    expect((await a.propostas.confirmar(proposta.proposta, new AbortController().signal, contexto)).estado).toBe('cancelada')
    expect(fetch).not.toHaveBeenCalled()
  })
  it('duas confirmações simultâneas não duplicam o envio', async () => {
    const a = ambiente(), fetch = vi.fn(async () => resposta()); vi.stubGlobal('fetch', fetch)
    const proposta = await a.propostas.propor(pedido)
    let soltar!: () => void, iniciou!: () => void
    const espera = new Promise<void>(r => { soltar = r }), pronto = new Promise<void>(r => { iniciou = r })
    a.lerOriginal.mockImplementationOnce(async () => { iniciou(); await espera; return wav })
    const primeiro = a.propostas.confirmar(proposta.proposta, new AbortController().signal, contexto); await pronto
    expect((await a.propostas.confirmar(proposta.proposta, new AbortController().signal, contexto)).estado).toBe('cancelada')
    soltar(); expect((await primeiro).estado).toBe('concluida'); expect(fetch).toHaveBeenCalledOnce()
  })
})

it('extrai texto da página solicitada e recusa página ausente', async () => {
  const pdf = pdfDeDesafio('58193', 'vermelho')
  await expect(extrairTextoPdf(pdf, undefined, { inicio: 1, fim: 1 })).resolves.toMatchObject({ texto: expect.stringContaining('58193') })
  await expect(extrairTextoPdf(pdf, undefined, { inicio: 2, fim: 2 })).resolves.toMatchObject({ texto: '' })
  await expect(extrairTextoPdf(pdf, undefined, { inicio: 3, fim: 3 })).resolves.toBeNull()
})
