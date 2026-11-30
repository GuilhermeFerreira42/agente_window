// @vitest-environment node
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AlvoConversa, IniciarChamadaModelo } from '../../../bairros/2-inteligencia/casas/conversa'
import { PropostasOriginais } from '../../../bairros/2-inteligencia/casas/agir/server/propostaOriginais'
import { pdfDeDesafio, wavDeSequencia } from '../../../bairros/2-inteligencia/casas/agir/server/fixturesMultimodais'
import { TETOS_INLINE } from '../../../bairros/2-inteligencia/casas/agir/server/transporteMultimodalOpenAI'
import { construirProvaVisao } from '../../../bairros/2-inteligencia/casas/agir/server/admissaoVisao'
import { lerCopiaPublicadaOriginal } from './leituraVisao'
import { getDatabase, getSessionRecord, resetDatabase, upsertSessionRecord } from '../database'
import { withSessionPersistenceQueue } from '../filaSessao'
import { readTranscript, writeTranscript, type TranscriptEntry } from '../transcripts'
import { gravarExecucaoAgir } from '../index'
import { resolverContextoAgir } from '../agirContext'
import { projetarResultadosOriginais } from '../resultadosOriginais'
import { tratarRotasAgir, type DependenciasAgir } from '../../../bairros/2-inteligencia/casas/agir/server/rotas'
import type { ChatMessage } from '../../../types'
import { admitirUpload, lerArtigo, receberConteudo } from './estoque'
import { obterContextoTarefaPublicada, obterMetadadosPlanoPublicado, type PedidoMetadadosPlano } from './metadadosPlano'

const sessionId = '99999999-9999-4999-8999-111111111111', chatId = `${sessionId}-main`, outroChat = `${sessionId}-outro`
const fonte = 'mensagem-origem', tarefa = 'mensagem-tarefa', bytes = Buffer.from('original sintético')
let base = ''

beforeEach(() => {
  base = mkdtempSync(join(tmpdir(), 'mmi-plano-publicado-'))
  process.env.AGENTE_WINDOW_DATA_DIR = join(base, 'data'); mkdirSync(process.env.AGENTE_WINDOW_DATA_DIR, { recursive: true })
  resetDatabase()
  upsertSessionRecord({ id: sessionId, slug: 'plano', title: 'Teste', workspacePath: null, contextKind: 'chat', worktreePath: null, messageCount: 0, createdAt: 1, updatedAt: 1,
    sessionJson: JSON.stringify({ id: sessionId, contexto: { tipo: 'chat' }, workspacePath: null, worktreePath: null, chats: [{ id: chatId, messages: [] }, { id: outroChat, messages: [] }] }) })
})
afterEach(() => { vi.unstubAllGlobals(); resetDatabase(); delete process.env.AGENTE_WINDOW_DATA_DIR; rmSync(base, { recursive: true, force: true }) })

async function anexo(nome = 'audio.WAV', chat = chatId, conteudo: Buffer = bytes) {
  const upload = await admitirUpload({ sessionId, chatId: chat, name: nome, declaredBytes: conteudo.length, mode: 'copy', scope: 'chat', workspaceRoot: null })
  const pronto = await receberConteudo(sessionId, chat, upload.uploadId, Readable.from([conteudo]))
  if (!pronto.artifactId) throw new Error('fixture sem id')
  return pronto.artifactId
}
function linha(id: string, anexos: unknown[], texto = 'O que contém?', chat = chatId): TranscriptEntry {
  return { type: 'user', chatId: chat, uuid: id, timestamp: 1, message: { id, role: 'user', content: texto, attachments: anexos } }
}
async function publicar(entradas: TranscriptEntry[]) { await writeTranscript(getSessionRecord(sessionId)!.slug, sessionId, entradas) }
const pedido = (id: string): PedidoMetadadosPlano => ({ sessionId, chatId, tarefaMessageId: tarefa, itens: [{ messageId: fonte, artifactId: id }] })
const hash = (entrada: string | Buffer) => createHash('sha256').update(entrada).digest('hex')

describe('contexto publicado para alternativas mediadas', () => {
  const consulta = () => obterContextoTarefaPublicada({ sessionId, chatId, tarefaMessageId: tarefa, texto: 'Analise o anexo.' })
  it('confere tarefa e contexto sem exigir anexo na mensagem atual', async () => {
    await publicar([linha(fonte, [], 'Aguarde.'), linha(tarefa, [], 'Analise o anexo.')])
    const inicial = await consulta()
    expect(inicial).toEqual({ textoHash: hash('Analise o anexo.'), historicoHash: expect.stringMatching(/^[a-f0-9]{64}$/) })
    await publicar([linha(fonte, [], 'Aguarde.'), linha(tarefa, [], 'Analise o anexo.'), linha('outro', [], 'Segredo', outroChat),
      { type: 'assistant', chatId, uuid: 'resposta', timestamp: 2, message: { id: 'resposta', role: 'assistant', content: 'Em andamento.' } }])
    expect(await consulta()).toEqual(inicial)
    await publicar([linha(fonte, [], 'Outra instrução.'), linha(tarefa, [], 'Analise o anexo.')])
    expect((await consulta()).historicoHash).not.toBe(inicial.historicoHash)
    await publicar([linha(fonte, [], 'Aguarde.'), linha(tarefa, [], 'Analise o anexo.'), linha('nova', [], 'Outro assunto.')])
    expect((await consulta()).historicoHash).not.toBe(inicial.historicoHash)
  })
  it('recusa tarefa ausente, ambígua, alterada, alheia e sinal cancelado', async () => {
    await publicar([]); await expect(consulta()).rejects.toThrow()
    const atual = linha(tarefa, [], 'Analise o anexo.')
    await publicar([atual, atual]); await expect(consulta()).rejects.toThrow()
    await publicar([linha(tarefa, [], 'Texto diferente.')]); await expect(consulta()).rejects.toThrow()
    await publicar([linha(tarefa, [], 'Analise o anexo.', outroChat)]); await expect(consulta()).rejects.toThrow()
    const ctrl = new AbortController(); ctrl.abort()
    await expect(obterContextoTarefaPublicada({ sessionId, chatId, tarefaMessageId: tarefa, texto: 'Analise o anexo.', sinal: ctrl.signal })).rejects.toThrow()
  })
})

describe('metadados publicados para plano multimodal', () => {
  it('vincula tarefa posterior e original pelo ledger sem abrir ou inspecionar os bytes', async () => {
    const id = await anexo(); await publicar([linha(fonte, [{ artifactId: id }], 'Aguarde.'), linha(tarefa, [], 'Analise este áudio.')])
    const arquivo = await lerArtigo(id); rmSync(arquivo.caminho)
    const resultado = await obterMetadadosPlanoPublicado(pedido(id))
    expect(resultado).toMatchObject({ textoHash: hash('Analise este áudio.'), itens: [{ messageId: fonte, artifactId: id, nome: 'audio.WAV', formato: 'wav', bytes: bytes.length, sha256: hash(bytes) }] })
    expect(resultado.historicoHash).toMatch(/^[a-f0-9]{64}$/)
    expect(JSON.stringify(resultado)).not.toContain(arquivo.caminho)
    // A prévia não comprova que os bytes ainda estão disponíveis para execução.
  })
  it('versão do contexto ignora outro chat, eventos internos e resposta posterior à tarefa', async () => {
    const id = await anexo(); const inicio = [linha(fonte, [{ artifactId: id }]), linha(tarefa, [])]
    await publicar(inicio)
    const antes = await obterMetadadosPlanoPublicado(pedido(id))
    const resposta: TranscriptEntry = { type: 'assistant', chatId, uuid: 'resposta', timestamp: 2, message: { id: 'resposta', role: 'assistant', content: 'Em andamento.' } }
    await publicar([...inicio, linha('alheia', [], 'Outro chat', outroChat), resposta])
    const depois = await obterMetadadosPlanoPublicado(pedido(id))
    expect(depois.historicoHash).toBe(antes.historicoHash)
  })
  it('aceita também original publicado na própria mensagem da tarefa', async () => {
    const id = await anexo(); await publicar([linha(tarefa, [{ artifactId: id }])])
    expect((await obterMetadadosPlanoPublicado({ ...pedido(id), itens: [{ messageId: tarefa, artifactId: id }] })).itens[0].sha256).toBe(hash(bytes))
  })
  it('recusa anexos de outra conversa, não vinculados, futuros ou duplicados', async () => {
    const id = await anexo(), alheio = await anexo('outro.pdf', outroChat)
    await publicar([linha(tarefa, []), linha(fonte, [{ artifactId: id }, { artifactId: alheio }])])
    await expect(obterMetadadosPlanoPublicado(pedido(id))).rejects.toThrow()
    await publicar([linha(fonte, [{ artifactId: alheio }]), linha(tarefa, [])])
    await expect(obterMetadadosPlanoPublicado(pedido(alheio))).rejects.toThrow()
    await expect(obterMetadadosPlanoPublicado(pedido(id))).rejects.toThrow()
    await publicar([linha(fonte, [{ artifactId: id }, { artifactId: id }]), linha(tarefa, [])])
    await expect(obterMetadadosPlanoPublicado(pedido(id))).rejects.toThrow()
    await expect(obterMetadadosPlanoPublicado({ ...pedido(id), itens: [pedido(id).itens[0], pedido(id).itens[0]] })).rejects.toThrow()
  })
  it('recusa mensagem ausente, ambígua, papel divergente e texto vazio', async () => {
    const id = await anexo(), origem = linha(fonte, [{ artifactId: id }]), atual = linha(tarefa, [])
    await publicar([origem]); await expect(obterMetadadosPlanoPublicado(pedido(id))).rejects.toThrow()
    await publicar([origem, atual, atual]); await expect(obterMetadadosPlanoPublicado(pedido(id))).rejects.toThrow()
    await publicar([origem, { ...atual, message: { id: tarefa, role: 'assistant', content: 'pergunta' } }]); await expect(obterMetadadosPlanoPublicado(pedido(id))).rejects.toThrow()
    await publicar([origem, linha(tarefa, [], '  ')]); await expect(obterMetadadosPlanoPublicado(pedido(id))).rejects.toThrow()
  })
  it('recusa referência, artefato não pronto e integridade desconhecida', async () => {
    const id = await anexo(); await publicar([linha(fonte, [{ artifactId: id }]), linha(tarefa, [])])
    const db = getDatabase()
    db.prepare("UPDATE attachment_artifacts SET mode = 'reference' WHERE artifact_id = ?").run(id)
    await expect(obterMetadadosPlanoPublicado(pedido(id))).rejects.toThrow()
    db.prepare("UPDATE attachment_artifacts SET mode = 'copy', state = 'recebendo' WHERE artifact_id = ?").run(id)
    await expect(obterMetadadosPlanoPublicado(pedido(id))).rejects.toThrow()
    db.prepare("UPDATE attachment_artifacts SET state = 'pronto', sha256 = 'invalido' WHERE artifact_id = ?").run(id)
    await expect(obterMetadadosPlanoPublicado(pedido(id))).rejects.toThrow()
  })
  it.each(['wav', 'mp4', 'pdf'] as const)('liga plano e autorização ao ledger real antes de enviar %s original ao simulador', async formato => {
    const original = formato === 'wav' ? wavDeSequencia(2, 3) : formato === 'pdf' ? pdfDeDesafio('58193', 'vermelho') : readFileSync(new URL('../../../../e2e/fixtures/quadro-vermelho.mp4', import.meta.url))
    const id = await anexo(`arquivo.${formato}`, chatId, original)
    await publicar([linha(fonte, [{ artifactId: id }], 'Aguarde.'), linha(tarefa, [], 'Analise o anexo.')])
    const alvo: AlvoConversa = { providerId: 'openai-compat', modelId: 'alias', modelo: 'alias', protocolo: 'openai-chat', baseUrl: 'https://gateway.example/v1', apiKey: 'teste', configRevision: 'rev' }
    const iniciarModelo: IniciarChamadaModelo = async (_p, _m, fn) => fn({ ...alvo, providerId: 'openai-compat', modelId: 'alias', configRevision: 'rev' })
    const ler = vi.fn(async (p: Parameters<typeof lerCopiaPublicadaOriginal>[0]) => (await lerCopiaPublicadaOriginal(p)).bytes)
    const fetch = vi.fn(async (_url: unknown, init: RequestInit) => {
      const corpo = JSON.parse(String(init.body))
      const parte = corpo.messages.at(-1).content[1]
      const dados = formato === 'wav' ? parte.input_audio.data : parte.file.file_data.split(',')[1]
      expect(Buffer.from(dados, 'base64')).toEqual(original)
      return new Response(`data: ${JSON.stringify({ choices: [{ delta: { content: 'Conteúdo recebido.' } }] })}\n\ndata: [DONE]\n\n`, { headers: { 'content-type': 'text/event-stream', 'x-litellm-model-id': 'deploy' } })
    })
    vi.stubGlobal('fetch', fetch)
    const propostas = new PropostasOriginais({ resolverAlvo: async () => alvo, metadados: obterMetadadosPlanoPublicado, lerOriginal: ler,
      fonteVisao: () => undefined, estadoProva: (_a, f) => f === formato ? { estado: 'comprovado', destino: 'deploy', expiraEm: Date.now() + 60_000, limites: TETOS_INLINE } : { estado: 'desconhecido' },
      invalidarProva: () => undefined, iniciarModelo })
    const plano = await propostas.propor({ sessionId, chatId, tarefaMessageId: tarefa, texto: 'Analise o anexo.',
      modelSelection: { tipo: 'explicita', providerId: 'openai-compat', modelId: 'alias' }, itens: [{ messageId: fonte, artifactId: id }] })
    expect(ler).not.toHaveBeenCalled(); expect(fetch).not.toHaveBeenCalled()
    if (formato === 'mp4') expect(plano.itens[0].observacoes.join(' ')).toMatch(/pode incluir áudio.*não foi comprovada/)
    const registrar = vi.fn(async () => undefined)
    const resultado = await propostas.confirmar(plano.proposta, new AbortController().signal, { sessionId, chatId, tarefaMessageId: tarefa, alvo, historico: [{ papel: 'usuario', origemId: tarefa, conteudo: 'Analise o anexo.' }], validarContexto: () => true, antesDeTransmitir: registrar })
    expect(registrar).toHaveBeenCalledWith(expect.objectContaining({ tarefaMessageId: tarefa, fontes: [expect.objectContaining({ messageId: fonte, artifactId: id, sha256: hash(original), formato,
      ...(formato === 'mp4' ? { audioVideo: 'nao-comprovado' } : {}) })] }))
    expect(resultado).toMatchObject({ estado: 'concluida', itens: [{ artifactId: id, sha256: hash(original), representacao: 'original' }] })
    expect(ler).toHaveBeenCalledOnce(); expect(fetch).toHaveBeenCalledOnce()
  })
  it('PDF isolado usa prova visual do destino, ledger e recibo real sem transmitir o PDF', async () => {
    const pdf = pdfDeDesafio('58193', 'vermelho'), id = await anexo('arquivo.pdf', chatId, pdf)
    await publicar([linha(fonte, [{ id: 'p', name: 'arquivo.pdf', kind: 'local', artifactId: id }], 'Aguarde.'), linha(tarefa, [], 'Analise o anexo.')])
    const alvo: AlvoConversa = { providerId: 'openai-compat', modelId: 'alias', modelo: 'alias', protocolo: 'openai-chat', baseUrl: 'https://gateway.example/v1', apiKey: 'teste', configRevision: 'rev' }
    const iniciarModelo: IniciarChamadaModelo = async (_p, _m, fn) => fn({ ...alvo, providerId: 'openai-compat', modelId: 'alias', configRevision: 'rev' })
    const consultada = new Date(Date.now() - 1000).toISOString()
    const fonteVisao = (atual: AlvoConversa) => ({ ...construirProvaVisao(atual, { configuracao: 'provedores-v1', api: 'openai-chat-completions-v1' }, consultada)!, destinoLiteLLM: 'deploy' })
    const ler = vi.fn(async (p: Parameters<typeof lerCopiaPublicadaOriginal>[0]) => (await lerCopiaPublicadaOriginal(p)).bytes)
    const propostas = new PropostasOriginais({ resolverAlvo: async () => alvo, metadados: obterMetadadosPlanoPublicado, lerOriginal: ler,
      fonteVisao, estadoProva: () => ({ estado: 'desconhecido' }), invalidarProva: () => undefined, iniciarModelo,
      habilitarTextosDerivados: true, habilitarTextosIndependentes: true })
    const deps: DependenciasAgir = { obterAlvo: async () => ({ alvo }), obterAlvoVisao: async () => ({ alvo }), obterMetadadosPlanoPublicado,
      fonteVisao, resolverContexto: resolverContextoAgir, lerModo: () => 'ask', definirModo: () => undefined,
      concederPermissaoSessao: () => undefined, lerTeto: async () => 25, propostasOriginais: propostas, gravarExecucao: gravarExecucaoAgir }
    const requisicao = (corpo: unknown) => Object.assign(Readable.from([Buffer.from(JSON.stringify(corpo))]), { method: 'POST' }) as unknown as IncomingMessage
    const resposta = () => {
      const r = { statusCode: 200, chunks: [] as string[], writableEnded: false, setHeader: () => undefined, flushHeaders: () => undefined,
        on: () => undefined, off: () => undefined, write: (v: string) => { r.chunks.push(v); return true }, end: (v?: string) => { if (v) r.chunks.push(v); r.writableEnded = true } }
      return r
    }
    const selecionar = { sessionId, chatId, tarefaMessageId: tarefa, texto: 'Analise o anexo.', modelSelection: { tipo: 'explicita', providerId: 'openai-compat', modelId: 'alias' }, itens: [{ messageId: fonte, artifactId: id }] }
    const previa = resposta()
    await tratarRotasAgir(requisicao(selecionar), previa as unknown as ServerResponse, new URL('http://local/api/agir/plano-publicado'), deps)
    expect(previa.statusCode).toBe(200); expect(JSON.parse(previa.chunks.join('')).itens[0]).toMatchObject({ representacao: 'texto-pdf', destino: 'deploy' })
    const proposta = resposta()
    await tratarRotasAgir(requisicao(selecionar), proposta as unknown as ServerResponse, new URL('http://local/api/agir/proposta-originais'), deps)
    expect(proposta.statusCode).toBe(200); expect(ler).not.toHaveBeenCalled()
    const token = JSON.parse(proposta.chunks.join('')).proposta
    const fetch = vi.fn(async (_url: unknown, init: RequestInit) => {
      const pedido = JSON.parse(String(init.body)), partes = pedido.messages.at(-1).content
      expect(pedido.model).toBe('deploy'); expect(partes[1].text).toContain('58193')
      expect(JSON.stringify(pedido)).not.toContain(pdf.toString('base64'))
      return new Response(`data: ${JSON.stringify({ choices: [{ delta: { content: 'Resposta.' } }] })}\n\ndata: [DONE]\n\n`, { headers: { 'content-type': 'text/event-stream', 'x-litellm-model-id': 'deploy' } })
    }); vi.stubGlobal('fetch', fetch)
    const res = resposta()
    await tratarRotasAgir(requisicao({ sessionId, chatId, fluxo: `${sessionId}:${chatId}:resposta`, modelSelection: selecionar.modelSelection,
      originais: { proposta: token }, messages: [{ id: tarefa, role: 'user', content: selecionar.texto }] }), res as unknown as ServerResponse, new URL('http://local/api/agir'), deps)
    expect(fetch, res.chunks.join('')).toHaveBeenCalledOnce(); expect(res.chunks.join('')).toContain('originais_aceitos')
    const gravadas = await readTranscript('plano', sessionId), mensagens = gravadas.filter(e => e.type === 'user').map(e => e.message as ChatMessage)
    expect(projetarResultadosOriginais(mensagens, gravadas, chatId).find(m => m.id === tarefa)?.resultadosOriginais).toMatchObject([{ estado: 'concluido', fontes: [{ nome: 'arquivo.pdf', formato: 'texto-pdf' }] }])
  }, 30_000)
  it('lote WAV e texto PDF: ledger, rota SSE e recibo durável sem PDF bruto', async () => {
    const wav = wavDeSequencia(2, 3), pdf = pdfDeDesafio('58193', 'vermelho')
    const audioId = await anexo('voz.wav', chatId, wav), pdfId = await anexo('arquivo.pdf', chatId, pdf)
    await publicar([linha(fonte, [{ id: 'a', name: 'voz.wav', kind: 'local', artifactId: audioId },
      { id: 'p', name: 'arquivo.pdf', kind: 'local', artifactId: pdfId }], 'Aguarde.'), linha(tarefa, [], 'Analise o anexo.')])
    const alvo: AlvoConversa = { providerId: 'openai-compat', modelId: 'alias', modelo: 'alias', protocolo: 'openai-chat', baseUrl: 'https://gateway.example/v1', apiKey: 'teste', configRevision: 'rev' }
    const iniciarModelo: IniciarChamadaModelo = async (_p, _m, fn) => fn({ ...alvo, providerId: 'openai-compat', modelId: 'alias', configRevision: 'rev' })
    const ler = vi.fn(async (p: Parameters<typeof lerCopiaPublicadaOriginal>[0]) => (await lerCopiaPublicadaOriginal(p)).bytes)
    const provas: DependenciasAgir['estadoProvaMultimodal'] = (_a, formato) => formato === 'wav'
      ? { estado: 'comprovado', destino: 'deploy', expiraEm: Date.now() + 60_000, limites: TETOS_INLINE } : { estado: 'desconhecido' }
    const propostas = new PropostasOriginais({ resolverAlvo: async () => alvo, metadados: obterMetadadosPlanoPublicado, lerOriginal: ler,
      fonteVisao: () => undefined, estadoProva: provas, invalidarProva: () => undefined, iniciarModelo, habilitarTextosDerivados: true })
    const deps: DependenciasAgir = { obterAlvo: async () => ({ alvo }), resolverContexto: resolverContextoAgir, lerModo: () => 'ask', definirModo: () => undefined,
      concederPermissaoSessao: () => undefined, lerTeto: async () => 25, propostasOriginais: propostas, gravarExecucao: gravarExecucaoAgir }
    const requisicao = (corpo: unknown) => Object.assign(Readable.from([Buffer.from(JSON.stringify(corpo))]), { method: 'POST' }) as unknown as IncomingMessage
    const resposta = () => {
      const r = { statusCode: 200, chunks: [] as string[], writableEnded: false, setHeader: () => undefined, flushHeaders: () => undefined,
        on: () => undefined, off: () => undefined, write: (v: string) => { r.chunks.push(v); return true }, end: (v?: string) => { if (v) r.chunks.push(v); r.writableEnded = true } }
      return r
    }
    const selecionar = { sessionId, chatId, tarefaMessageId: tarefa, texto: 'Analise o anexo.', modelSelection: { tipo: 'explicita', providerId: 'openai-compat', modelId: 'alias' }, itens: [{ messageId: fonte, artifactId: audioId }, { messageId: fonte, artifactId: pdfId }] }
    const proposta = resposta()
    await tratarRotasAgir(requisicao(selecionar), proposta as unknown as ServerResponse, new URL('http://local/api/agir/proposta-originais'), deps)
    expect(proposta.statusCode).toBe(200)
    const corpoProposta = JSON.parse(proposta.chunks.join(''))
    expect(corpoProposta.itens.map((i: { representacao: string }) => i.representacao)).toEqual(['original', 'texto-pdf'])
    expect(ler).not.toHaveBeenCalled()
    const fetch = vi.fn(async (_url: unknown, init: RequestInit) => {
      const eventos = await readTranscript('plano', sessionId)
      expect(eventos.some(e => e.type === 'agir_event' && (e.message as { evento?: { estado?: string } }).evento?.estado === 'envio-possivel')).toBe(true)
      const pedido = JSON.parse(String(init.body)), partes = pedido.messages.at(-1).content
      expect(Buffer.from(partes[1].input_audio.data, 'base64')).toEqual(wav)
      expect(partes[2].text).toContain('58193'); expect(JSON.stringify(pedido)).not.toContain(pdf.toString('base64'))
      return new Response(`data: ${JSON.stringify({ choices: [{ delta: { content: 'Resposta.' } }] })}\n\ndata: [DONE]\n\n`, { headers: { 'content-type': 'text/event-stream', 'x-litellm-model-id': 'deploy' } })
    }); vi.stubGlobal('fetch', fetch)
    const res = resposta()
    await tratarRotasAgir(requisicao({ sessionId, chatId, fluxo: `${sessionId}:${chatId}:resposta`, modelSelection: selecionar.modelSelection,
      originais: { proposta: corpoProposta.proposta }, messages: [{ id: tarefa, role: 'user', content: selecionar.texto }] }), res as unknown as ServerResponse, new URL('http://local/api/agir'), deps)
    expect(fetch).toHaveBeenCalledOnce(); expect(res.chunks.join('')).toContain('originais_aceitos')
    const gravadas = await readTranscript('plano', sessionId)
    const mensagens = gravadas.filter(e => e.type === 'user').map(e => e.message as ChatMessage)
    const resultado = projetarResultadosOriginais(mensagens, gravadas, chatId).find(m => m.id === tarefa)?.resultadosOriginais
    expect(resultado).toMatchObject([{ estado: 'concluido', fontes: [{ nome: 'voz.wav', formato: 'wav' }, { nome: 'arquivo.pdf', formato: 'texto-pdf' }] }])
    expect(JSON.stringify(gravadas)).not.toContain('58193'); expect(JSON.stringify(gravadas)).not.toContain(pdf.toString('base64'))
  }, 30_000)
  it('rota SSE grava recibo no transcript real antes do fetch e conclui com o ledger real', async () => {
    const original = wavDeSequencia(2, 3), id = await anexo('voz.wav', chatId, original)
    await publicar([linha(fonte, [{ id: 'item', name: 'voz.wav', kind: 'local', artifactId: id }], 'Aguarde.'), linha(tarefa, [], 'Analise o anexo.')])
    const alvo: AlvoConversa = { providerId: 'openai-compat', modelId: 'alias', modelo: 'alias', protocolo: 'openai-chat', baseUrl: 'https://gateway.example/v1', apiKey: 'segredo-fixture', configRevision: 'rev' }
    const iniciarModelo: IniciarChamadaModelo = async (_p, _m, fn) => fn({ ...alvo, providerId: 'openai-compat', modelId: 'alias', configRevision: 'rev' })
    const propostas = new PropostasOriginais({ resolverAlvo: async () => alvo, metadados: obterMetadadosPlanoPublicado,
      lerOriginal: async p => (await lerCopiaPublicadaOriginal(p)).bytes, fonteVisao: () => undefined,
      estadoProva: (_a, f) => f === 'wav' ? { estado: 'comprovado', destino: 'deploy', expiraEm: Date.now() + 60_000, limites: TETOS_INLINE } : { estado: 'desconhecido' },
      invalidarProva: () => undefined, iniciarModelo })
    const deps: DependenciasAgir = { obterAlvo: async () => ({ alvo }), resolverContexto: resolverContextoAgir, lerModo: () => 'ask', definirModo: () => undefined,
      concederPermissaoSessao: () => undefined, lerTeto: async () => 25, propostasOriginais: propostas, gravarExecucao: gravarExecucaoAgir }
    const requisicao = (corpo: unknown) => Object.assign(Readable.from([Buffer.from(JSON.stringify(corpo))]), { method: 'POST' }) as unknown as IncomingMessage
    const resposta = () => {
      const r = { statusCode: 200, chunks: [] as string[], writableEnded: false, setHeader: () => undefined, flushHeaders: () => undefined,
        on: () => undefined, off: () => undefined, write: (v: string) => { r.chunks.push(v); return true }, end: (v?: string) => { if (v) r.chunks.push(v); r.writableEnded = true } }
      return r
    }
    const selecionar = { sessionId, chatId, tarefaMessageId: tarefa, texto: 'Analise o anexo.', modelSelection: { tipo: 'explicita', providerId: 'openai-compat', modelId: 'alias' }, itens: [{ messageId: fonte, artifactId: id }] }
    const proposta = resposta()
    await tratarRotasAgir(requisicao(selecionar), proposta as unknown as ServerResponse, new URL('http://local/api/agir/proposta-originais'), deps)
    expect(proposta.statusCode).toBe(200)
    const token = JSON.parse(proposta.chunks.join('')).proposta
    const fetch = vi.fn(async (_url: unknown, init: RequestInit) => {
      const entries = await readTranscript('plano', sessionId)
      expect(entries.filter(e => e.type === 'agir_event' && (e.message as { evento?: { tipo?: string; estado?: string } }).evento?.estado === 'envio-possivel')).toHaveLength(fetch.mock.calls.length)
      expect(Buffer.from(JSON.parse(String(init.body)).messages.at(-1).content[1].input_audio.data, 'base64')).toEqual(original)
      return new Response(`data: ${JSON.stringify({ choices: [{ delta: { content: 'Resposta.' } }] })}\n\ndata: [DONE]\n\n`, { headers: { 'content-type': 'text/event-stream', 'x-litellm-model-id': 'deploy' } })
    }); vi.stubGlobal('fetch', fetch)
    const res = resposta()
    await tratarRotasAgir(requisicao({ sessionId, chatId, fluxo: `${sessionId}:${chatId}:resposta`, modelSelection: selecionar.modelSelection,
      originais: { proposta: token }, messages: [{ id: tarefa, role: 'user', content: selecionar.texto }] }), res as unknown as ServerResponse, new URL('http://local/api/agir'), deps)
    expect(res.chunks.join('')).toContain('originais_aceitos'); expect(fetch).toHaveBeenCalledOnce()
    const gravadas = await readTranscript('plano', sessionId)
    const eventos = gravadas.filter(e => e.type === 'agir_event').map(e => (e.message as { evento: { tipo: string; estado?: string } }).evento)
    expect(eventos.filter(e => e.tipo === 'originais').map(e => e.estado)).toEqual(['envio-possivel', 'concluido'])
    expect(JSON.stringify(eventos)).not.toContain(original.toString('base64')); expect(JSON.stringify(eventos)).not.toContain(alvo.apiKey)
    const mensagens = gravadas.filter(e => e.type === 'user').map(e => e.message as ChatMessage)
    expect(projetarResultadosOriginais(mensagens, gravadas, chatId).find(m => m.id === tarefa)?.resultadosOriginais).toMatchObject([{ estado: 'concluido', fontes: [{ nome: 'voz.wav' }] }])
    // Repetir a decisão anterior não é uma nova autorização: apenas uma
    // proposta nova, revista pelo usuário, pode iniciar outra transmissão.
    const corpoRun = { sessionId, chatId, fluxo: `${sessionId}:${chatId}:resposta-2`, modelSelection: selecionar.modelSelection,
      messages: [{ id: tarefa, role: 'user', content: selecionar.texto }] }
    const repetida = resposta()
    await tratarRotasAgir(requisicao({ ...corpoRun, originais: { proposta: token } }), repetida as unknown as ServerResponse, new URL('http://local/api/agir'), deps)
    expect(fetch).toHaveBeenCalledOnce()
    expect(repetida.chunks.join('')).not.toContain('originais_aceitos')
    const nova = resposta()
    await tratarRotasAgir(requisicao(selecionar), nova as unknown as ServerResponse, new URL('http://local/api/agir/proposta-originais'), deps)
    expect(nova.statusCode).toBe(200)
    const novoToken = JSON.parse(nova.chunks.join('')).proposta
    expect(novoToken).not.toBe(token)
    const reenvio = resposta()
    await tratarRotasAgir(requisicao({ ...corpoRun, originais: { proposta: novoToken } }), reenvio as unknown as ServerResponse, new URL('http://local/api/agir'), deps)
    expect(reenvio.chunks.join('')).toContain('originais_aceitos')
    expect(fetch).toHaveBeenCalledTimes(2)
    const depois = await readTranscript('plano', sessionId)
    expect(projetarResultadosOriginais(mensagens, depois, chatId).find(m => m.id === tarefa)?.resultadosOriginais).toMatchObject([
      { estado: 'concluido', fontes: [{ nome: 'voz.wav' }] }, { estado: 'concluido', fontes: [{ nome: 'voz.wav' }] },
    ])
  })
  it.each(['anterior alterada', 'nova tarefa no mesmo chat'] as const)('proposta não transmite quando há %s em outra janela', async alteracao => {
    const original = wavDeSequencia(2, 3), id = await anexo('voz.wav', chatId, original)
    const inicio = [linha(fonte, [{ artifactId: id }], 'Aguarde.'), linha(tarefa, [], 'Analise o anexo.')]
    await publicar(inicio)
    const alvo: AlvoConversa = { providerId: 'openai-compat', modelId: 'alias', modelo: 'alias', protocolo: 'openai-chat', baseUrl: 'https://gateway.example/v1', apiKey: 'teste', configRevision: 'rev' }
    const iniciarModelo: IniciarChamadaModelo = async (_p, _m, fn) => fn({ ...alvo, providerId: 'openai-compat', modelId: 'alias', configRevision: 'rev' })
    const fetch = vi.fn(); vi.stubGlobal('fetch', fetch)
    const propostas = new PropostasOriginais({ resolverAlvo: async () => alvo, metadados: obterMetadadosPlanoPublicado,
      lerOriginal: async p => (await lerCopiaPublicadaOriginal(p)).bytes, fonteVisao: () => undefined,
      estadoProva: (_a, f) => f === 'wav' ? { estado: 'comprovado', destino: 'deploy', expiraEm: Date.now() + 60_000, limites: TETOS_INLINE } : { estado: 'desconhecido' },
      invalidarProva: () => undefined, iniciarModelo })
    const plano = await propostas.propor({ sessionId, chatId, tarefaMessageId: tarefa, texto: 'Analise o anexo.',
      modelSelection: { tipo: 'explicita', providerId: 'openai-compat', modelId: 'alias' }, itens: [{ messageId: fonte, artifactId: id }] })
    await publicar(alteracao === 'anterior alterada' ? [linha(fonte, [{ artifactId: id }], 'Outra instrução.'), inicio[1]] : [...inicio, linha('nova-tarefa', [], 'Outro assunto.')])
    const resultado = await propostas.confirmar(plano.proposta, new AbortController().signal, { sessionId, chatId, tarefaMessageId: tarefa, alvo,
      historico: [{ papel: 'usuario', origemId: tarefa, conteudo: 'Analise o anexo.' }], validarContexto: () => true })
    expect(resultado.estado).toBe('cancelada')
    expect(fetch).not.toHaveBeenCalled()
  })
  it('revalida histórico após registrar a intenção e antes de abrir a rede', async () => {
    const original = wavDeSequencia(2, 3), id = await anexo('voz.wav', chatId, original)
    const inicio = [linha(fonte, [{ artifactId: id }], 'Aguarde.'), linha(tarefa, [], 'Analise o anexo.')]
    await publicar(inicio)
    const alvo: AlvoConversa = { providerId: 'openai-compat', modelId: 'alias', modelo: 'alias', protocolo: 'openai-chat', baseUrl: 'https://gateway.example/v1', apiKey: 'teste', configRevision: 'rev' }
    const iniciarModelo: IniciarChamadaModelo = async (_p, _m, fn) => fn({ ...alvo, providerId: 'openai-compat', modelId: 'alias', configRevision: 'rev' })
    const fetch = vi.fn(); vi.stubGlobal('fetch', fetch)
    const propostas = new PropostasOriginais({ resolverAlvo: async () => alvo, metadados: obterMetadadosPlanoPublicado,
      lerOriginal: async p => (await lerCopiaPublicadaOriginal(p)).bytes, fonteVisao: () => undefined,
      estadoProva: (_a, f) => f === 'wav' ? { estado: 'comprovado', destino: 'deploy', expiraEm: Date.now() + 60_000, limites: TETOS_INLINE } : { estado: 'desconhecido' },
      invalidarProva: () => undefined, iniciarModelo })
    const plano = await propostas.propor({ sessionId, chatId, tarefaMessageId: tarefa, texto: 'Analise o anexo.',
      modelSelection: { tipo: 'explicita', providerId: 'openai-compat', modelId: 'alias' }, itens: [{ messageId: fonte, artifactId: id }] })
    const resultado = await propostas.confirmar(plano.proposta, new AbortController().signal, { sessionId, chatId, tarefaMessageId: tarefa, alvo,
      historico: [{ papel: 'usuario', origemId: tarefa, conteudo: 'Analise o anexo.' }], validarContexto: () => true,
      antesDeTransmitir: async () => publicar([...inicio, linha('nova-tarefa', [], 'Mudança em paralelo.')]) })
    expect(resultado.estado).toBe('cancelada')
    expect(fetch).not.toHaveBeenCalled()
  })
  it('a confirmação não envia se os bytes do original publicado mudarem depois da prévia', async () => {
    const original = wavDeSequencia(2, 3), id = await anexo('voz.wav', chatId, original)
    await publicar([linha(fonte, [{ artifactId: id }]), linha(tarefa, [], 'Analise o anexo.')])
    const alvo: AlvoConversa = { providerId: 'openai-compat', modelId: 'alias', modelo: 'alias', protocolo: 'openai-chat', baseUrl: 'https://gateway.example/v1', apiKey: 'teste', configRevision: 'rev' }
    const iniciarModelo: IniciarChamadaModelo = async (_p, _m, fn) => fn({ ...alvo, providerId: 'openai-compat', modelId: 'alias', configRevision: 'rev' })
    const fetch = vi.fn(); vi.stubGlobal('fetch', fetch)
    const propostas = new PropostasOriginais({ resolverAlvo: async () => alvo, metadados: obterMetadadosPlanoPublicado,
      lerOriginal: async p => (await lerCopiaPublicadaOriginal(p)).bytes, fonteVisao: () => undefined,
      estadoProva: (_a, f) => f === 'wav' ? { estado: 'comprovado', destino: 'deploy', expiraEm: Date.now() + 60_000, limites: TETOS_INLINE } : { estado: 'desconhecido' },
      invalidarProva: () => undefined, iniciarModelo })
    const plano = await propostas.propor({ sessionId, chatId, tarefaMessageId: tarefa, texto: 'Analise o anexo.',
      modelSelection: { tipo: 'explicita', providerId: 'openai-compat', modelId: 'alias' }, itens: [{ messageId: fonte, artifactId: id }] })
    writeFileSync((await lerArtigo(id)).caminho, Buffer.alloc(original.length, 42))
    expect((await propostas.confirmar(plano.proposta, new AbortController().signal, { sessionId, chatId, tarefaMessageId: tarefa, alvo, historico: [{ papel: 'usuario', origemId: tarefa, conteudo: 'Analise o anexo.' }], validarContexto: () => true })).estado).toBe('cancelada')
    expect(fetch).not.toHaveBeenCalled()
  })
  it('copia seleção antes de esperar a fila e observa cancelamento', async () => {
    const id = await anexo(); await publicar([linha(fonte, [{ artifactId: id }]), linha(tarefa, [])])
    let soltar!: () => void, entrou!: () => void
    const bloqueio = new Promise<void>(resolve => { soltar = resolve }), pronto = new Promise<void>(resolve => { entrou = resolve })
    const fila = withSessionPersistenceQueue(sessionId, async () => { entrou(); await bloqueio }); await pronto
    const selecionado = pedido(id), consulta = obterMetadadosPlanoPublicado(selecionado)
    ;(selecionado.itens[0] as { artifactId: string }).artifactId = 'outro'
    const controle = new AbortController(), cancelada = obterMetadadosPlanoPublicado({ ...pedido(id), sinal: controle.signal })
    controle.abort(); soltar(); await fila
    expect((await consulta).itens[0].artifactId).toBe(id)
    await expect(cancelada).rejects.toThrow()
  })
})
