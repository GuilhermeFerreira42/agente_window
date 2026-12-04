import type { IntervaloPdf } from '../../../../../server/session-persistence/attachments/leitorPdf'
import { descricaoMotivoVisao, motivoEnvioImagem } from '../../../../../domain/diagnosticoVisao'
import type { ResultadoVerificacaoVisao } from './verificarVisao'
// Ponte entre persistência, plano, consentimento e executor de originais.
// A rota expõe a proposta, mas o cliente deve apresentá-la integralmente antes
// de confirmar. A interface usa a ponte no envio de lotes elegíveis e na
// regeneração de tarefas com recibo; outros fluxos ainda não a usam.
import { createHash, randomUUID } from 'node:crypto'
import type { AlvoConversa, IniciarChamadaModelo, SelecaoModelo } from '../../conversa'
import type { InstrucaoDeProduto, MensagemAgir } from '../contract'
import { mesmaIdentidadeMultimodal, type IdentidadeAlvoMultimodal } from '../../../../../domain/multimodal'
import { avaliarAlvoVisao, identidadeVisao } from './capacidadeVisao'
import { TETO_ORIGINAL_VISAO, type CodecImagemVisao } from './prepararImagemVisao'
import { AutoridadeMultimodal, type EscopoAutorizacaoMultimodal } from './autorizacaoMultimodal'
import { executarOriginaisAutorizados, type OriginalAutorizado, type ResultadoExecucaoMultimodal } from './executarMultimodal'
import { planejarMultimodalServidor, type EntradaPlanoServidor } from './planejarMultimodal'
import type { FormatoVerificavel } from './verificarMultimodal'
import type { LimitesInline } from './transporteMultimodalOpenAI'
import type { OriginaisNoTranscript } from './transcript'
import { FORMATOS_AUDIO_LOCAL, TETO_AUDIO_LOCAL_BYTES } from '../../../../../server/session-persistence/attachments/leitorAudio'
import { TETO_VIDEO_QUADRO_BYTES } from '../../../../../server/session-persistence/attachments/quadroSelecionadoVideo'
import { TETO_VIDEO_AMOSTRAS_BYTES } from '../../../../../server/session-persistence/attachments/amostrasVideo'
import { MAX_FONTES_LOTE } from '../../../../../domain/multimodal/roteamento'

interface Origem { messageId: string; artifactId: string }
interface Metadado extends Origem { nome: string; formato: string; bytes: number; sha256: string }
interface Pedido {
  sessionId: string; chatId: string; tarefaMessageId: string; texto: string
  modelSelection: SelecaoModelo; itens: readonly Origem[]
}
interface Dependencias {
  resolverAlvo: (selecao: SelecaoModelo) => Promise<AlvoConversa | undefined>
  metadados: (pedido: { sessionId: string; chatId: string; tarefaMessageId: string; itens: readonly Origem[]; sinal?: AbortSignal }) => Promise<{ textoHash: string; historicoHash: string; itens: Metadado[] }>
  lerOriginal: (pedido: { sessionId: string; chatId: string; messageId: string; artifactId: string; maxBytes: number; sinal: AbortSignal; paraQuadro?: boolean }) => Promise<Buffer>
  amostrarOriginal?: (pedido: { sessionId: string; chatId: string; messageId: string; artifactId: string; maxBytes: number; sinal: AbortSignal; sha256: string }) =>
    Promise<{ imagem: Buffer; descricao: string }>
  fonteVisao: EntradaPlanoServidor['fonteVisao']
  estadoProva: EntradaPlanoServidor['estadoProva']
  invalidarProva: (alvo: AlvoConversa, formato: FormatoVerificavel) => void
  invalidarVisao?: (alvo: AlvoConversa) => void
  verificarVisao?: (alvo: AlvoConversa) => Promise<ResultadoVerificacaoVisao | void>
  estadoProvaVisao?: (alvo: AlvoConversa) => 'vigente' | 'prova-ausente' | 'prova-expirada' | 'configuracao-indisponivel'
  codecImagem?: CodecImagemVisao
  /** Flag privada de desenvolvimento; desativada na composição de produção. */
  habilitarTextosDerivados?: boolean
  /** Mantido desligado até que fluxo isolado tenha UI e recibos. */
  habilitarTextosIndependentes?: boolean
  iniciarModelo: IniciarChamadaModelo
  relogio?: () => number
}
interface Foto {
  historicoHash: string
  identidade: IdentidadeAlvoMultimodal
  escopo: EscopoAutorizacaoMultimodal
  destino: string
  limites: LimitesInline
  itens: OriginalAutorizado[]
  fontes: Metadado[]
  observacoes: string[][]
  audioVideo: ('comprovado' | 'nao-comprovado' | undefined)[]
}
interface PropostaGuardada { pedido: Pedido; foto: Foto; expiraEm: number; estado: 'proposta' | 'aprovada' | 'ocupada'; recibo?: string }
export interface ResumoPropostaOriginais {
  proposta: string
  texto: string
  providerId: string
  modelId: string
  destino: string
  itens: { nome: string; bytes: number; formato: string; representacao: 'original' | 'imagem-preparada' | 'quadro' | 'amostras-video' | 'texto-pdf' | 'transcricao'; perdas: readonly string[]; observacoes: readonly string[] }[]
}
/** Contexto projetado pela autoridade do servidor, não pelo pedido HTTP. */
export interface ContextoExecucaoOriginais {
  sessionId: string
  chatId: string
  tarefaMessageId: string
  /** Alvo efetivamente resolvido para o run atual, não o selecionado pelo browser. */
  alvo: AlvoConversa
  historico: readonly MensagemAgir[]
  instrucoesDeProduto?: readonly InstrucaoDeProduto[]
  validarContexto: () => boolean
  aoTexto?: (texto: string) => void
  antesDeTransmitir?: (detalhes: OriginaisNoTranscript) => Promise<void>
  aoIniciarTransmissao?: () => void
}
export type ResultadoPropostaOriginais =
  | (Extract<ResultadoExecucaoMultimodal, { estado: 'concluida' }> & { fontes: { artifactId: string; messageId: string }[] })
  | Exclude<ResultadoExecucaoMultimodal, { estado: 'concluida' }>
const REVISOES = { configuracao: 'provedores-v1', api: 'openai-chat-completions-v1' }
const REVISAO_POLITICA = 'originais-inline-v1'
const DURACAO = 5 * 60_000
const hash = (valor: string) => createHash('sha256').update(valor).digest('hex')
const idValido = (id: unknown): id is string => typeof id === 'string' && /^[\w-]{1,200}$/.test(id)
const recusar = (): never => { throw new Error('Plano de originais indisponível ou alterado; nenhuma mídia foi enviada.') }
const formatoNativo = (formato: string): formato is FormatoVerificavel => ['wav', 'mp4', 'pdf'].includes(formato)
const formatoImagem = (formato: string) => ['png', 'jpg', 'jpeg', 'webp'].includes(formato)

/** Converte somente provas e metadados da autoridade em um escopo completo. */
function fotografar(pedido: Pedido, alvo: AlvoConversa, metadados: { textoHash: string; historicoHash: string; itens: Metadado[] }, deps: Dependencias, agora: number, permiteQuadroIsolado = false, somenteAmostrasVideo = false, somenteTextoPdf = false): Foto {
  const identidade = identidadeVisao(alvo, REVISOES)
  if (!identidade || !Number.isSafeInteger(agora) || agora < 0 || metadados.textoHash !== hash(pedido.texto) || !/^[a-f0-9]{64}$/.test(metadados.historicoHash) || metadados.itens.length !== pedido.itens.length) return recusar()
  const fontes = metadados.itens.map((m, index) => {
    const solicitado = pedido.itens[index]
    if (!m || m.artifactId !== solicitado.artifactId || m.messageId !== solicitado.messageId ||
        typeof m.nome !== 'string' || !m.nome.trim() || !(formatoNativo(m.formato) || formatoImagem(m.formato) || FORMATOS_AUDIO_LOCAL.includes(m.formato)) ||
        !Number.isSafeInteger(m.bytes) || m.bytes <= 0 || !/^[a-f0-9]{64}$/.test(m.sha256)) return recusar()
    return { messageId: m.messageId, artifactId: m.artifactId, nome: m.nome, formato: m.formato, bytes: m.bytes, sha256: m.sha256 }
  })
  const origemVisao = (deps.habilitarTextosIndependentes || fontes.some(m => formatoImagem(m.formato) || m.formato === 'mp4')) ? deps.fonteVisao(alvo) : undefined
  const limitesVisao = origemVisao && avaliarAlvoVisao(alvo, origemVisao.revisoes, origemVisao.prova).limites
  // Uma única fotografia da prova por formato: o plano e o executor não
  // podem receber restrições de consultas diferentes ao mesmo cache.
  const provas = Object.fromEntries((['wav', 'mp4', 'pdf'] as const).map(formato =>
    [formato, structuredClone(deps.estadoProva(alvo, formato))])) as Record<FormatoVerificavel, ReturnType<Dependencias['estadoProva']>>
  // Estimativa conservadora. O executor mede novamente o corpo JSON efetivo.
  const plano = planejarMultimodalServidor({ alvo, finalidade: 'analisar', itens: fontes.map(m => ({ id: m.artifactId, formato: m.formato, bytes: m.bytes })),
    agora, bytesCorpoSemMidia: Buffer.byteLength(JSON.stringify(pedido.texto), 'utf8') + 4096, fonteVisao: () => origemVisao, estadoProva: (_atual, formato) => provas[formato],
    imagemPreparadaDisponivel: Boolean(limitesVisao && deps.codecImagem), quadroVideoDisponivel: Boolean(limitesVisao && process.env.AGENTE_WINDOW_VIDEO_PYTHON),
    somenteAmostrasVideo, somenteTextoPdf,
    amostrasVideoDisponiveis: Boolean(limitesVisao && deps.amostrarOriginal && process.env.AGENTE_WINDOW_VIDEO_PYTHON && process.env.AGENTE_WINDOW_WHISPER_MODEL),
    ...(deps.habilitarTextosDerivados ? { textosDerivados: { pdf: true, wav: Boolean(process.env.AGENTE_WINDOW_WHISPER_PYTHON && process.env.AGENTE_WINDOW_WHISPER_MODEL), independentes: deps.habilitarTextosIndependentes === true } } : {}) })
  const primeiro = plano.itens[0]
  if (!primeiro?.destino || !primeiro.limites || !(plano.itens.some(p => p.representacao === 'original' || p.representacao === 'imagem-preparada' || p.representacao === 'amostras-video' || (permiteQuadroIsolado && p.representacao === 'quadro')) || (deps.habilitarTextosIndependentes && plano.itens.some(p => p.representacao === 'texto-pdf' || p.representacao === 'transcricao'))) ||
      plano.itens.some((p, index) => p.id !== fontes[index].artifactId || p.estado !== 'comprovado' || p.destino !== primeiro.destino || !p.limites ||
        (p.representacao === 'original' ? !formatoNativo(fontes[index].formato) || p.perdas.length > 0
          : p.representacao === 'quadro' ? fontes[index].formato !== 'mp4' || !limitesVisao || fontes[index].bytes > TETO_VIDEO_QUADRO_BYTES
          : p.representacao === 'amostras-video' ? fontes[index].formato !== 'mp4' || !limitesVisao || fontes[index].bytes > TETO_VIDEO_AMOSTRAS_BYTES
          : p.representacao === 'texto-pdf' ? fontes[index].formato !== 'pdf' || fontes[index].bytes > 8 * 1024 * 1024
          : p.representacao === 'transcricao' ? !FORMATOS_AUDIO_LOCAL.includes(fontes[index].formato) || fontes[index].bytes > TETO_AUDIO_LOCAL_BYTES
          : p.representacao !== 'imagem-preparada' || !formatoImagem(fontes[index].formato) || !limitesVisao || fontes[index].bytes > TETO_ORIGINAL_VISAO))) return recusar()
  const destino = primeiro.destino
  // O serializador recebe um teto defensivo geral; a leitura aplica o teto
  // específico de cada item, e os limites de lote seguem o menor valor.
  const limites = plano.itens.reduce((a, p) => ({ quantidade: Math.min(a.quantidade, p.limites!.quantidade), itemBytes: Math.max(a.itemBytes, p.limites!.itemBytes),
    totalBytes: Math.min(a.totalBytes, p.limites!.totalBytes), corpoBytes: Math.min(a.corpoBytes, p.limites!.corpoBytes) }), { ...primeiro.limites })
  const temPainel = plano.itens.some(item => item.representacao === 'amostras-video')
  const itens: OriginalAutorizado[] = fontes.map((m, indice) => {
    const limiteBytes = plano.itens[indice].limites!.itemBytes
    const representacao = plano.itens[indice].representacao
    if (representacao === 'texto-pdf' || representacao === 'transcricao') return { artifactId: m.artifactId, sha256: m.sha256, formato: representacao === 'texto-pdf' ? 'pdf' : 'wav', limiteBytes,
      textoPreparado: { representacao, nome: m.nome, perdas: plano.itens[indice].perdas } }
    if (plano.itens[indice].representacao === 'quadro') return { artifactId: m.artifactId, sha256: m.sha256, formato: 'png', limiteBytes,
      quadroVideo: { perdas: plano.itens[indice].perdas, limites: limitesVisao! } }
    if (representacao === 'amostras-video') return { artifactId: m.artifactId, sha256: m.sha256, formato: 'png', limiteBytes,
      amostrasVideo: { perdas: plano.itens[indice].perdas, limites: limitesVisao!, nome: m.nome } }
    if (!formatoNativo(m.formato)) return { artifactId: m.artifactId, sha256: m.sha256, formato: 'png', limiteBytes,
      ...(temPainel && { nomeFonte: m.nome }),
      imagemPreparada: { perdas: plano.itens[indice].perdas, limites: limitesVisao! } }
    const formato = m.formato
    const restricoes = provas[formato].restricoes
    const transporteVideo = formato === 'mp4' ? provas.mp4.transporteVideo ?? 'file' : undefined
    if (transporteVideo !== undefined && !['file', 'video_url'].includes(transporteVideo)) return recusar()
    return { artifactId: m.artifactId, sha256: m.sha256, formato, limiteBytes, ...(transporteVideo ? { transporteVideo } : {}), ...(restricoes === undefined ? {} : { restricoes }) }
  })
  const escopo: EscopoAutorizacaoMultimodal = { sessionId: pedido.sessionId, chatId: pedido.chatId, finalidade: 'responder-anexos', textoHash: metadados.textoHash,
    revisaoConfiguracao: identidade.configRevision, revisaoPolitica: REVISAO_POLITICA,
    etapas: itens.map(i => ({ artifactId: i.artifactId, versao: i.sha256, operacao: 'enviar',
      representacao: i.textoPreparado?.representacao ?? (i.amostrasVideo ? 'amostras-video' : i.quadroVideo ? 'quadro' : i.imagemPreparada ? 'imagem-preparada' : 'original'), formato: i.textoPreparado ? 'texto' : i.formato, destino,
      nomeFonte: i.textoPreparado?.nome ?? i.amostrasVideo?.nome ?? i.nomeFonte,
      perdas: i.textoPreparado?.perdas ?? i.amostrasVideo?.perdas ?? i.quadroVideo?.perdas ?? i.imagemPreparada?.perdas ?? [] })) }
  // A prova visual de MP4 não comprova, por si, que o destino entende áudio.
  // O original pode conter áudio mesmo quando a sonda sintética não tinha.
  const audioVideo = fontes.map((fonte, indice) => fonte.formato !== 'mp4' || itens[indice].quadroVideo || itens[indice].amostrasVideo ? undefined :
    provas.mp4.audioVideo === 'comprovado' ? 'comprovado' as const : 'nao-comprovado' as const)
  const observacoes = audioVideo.map((estado, indice) => {
    const formato = fontes[indice].formato
    const avisos = plano.itens[indice].representacao === 'original' && formatoNativo(formato) && provas[formato].limitesLocais
      ? ['O envio usa os limites locais do aplicativo. Os limites máximos do destino não foram confirmados.'] : []
    if (!estado) return avisos
    avisos.push(`A sonda desta rota usou vídeo ${itens[indice].transporteVideo === 'video_url' ? 'H.264' : 'MPEG-4'}; o codec será verificado localmente após confirmação.`,
      estado === 'comprovado'
      ? 'O vídeo original pode incluir áudio; a faixa de áudio foi comprovada em teste sintético.'
      : 'O vídeo original pode incluir áudio; a compreensão da faixa de áudio não foi comprovada.')
    return avisos
  })
  return { historicoHash: metadados.historicoHash, identidade, escopo, destino, limites, itens, fontes, observacoes, audioVideo }
}

/** Efêmero, limitado e isolado por instância. Não concede permissão ao propor. */
export class PropostasOriginais {
  private readonly propostas = new Map<string, PropostaGuardada>()
  private readonly autoridade: AutoridadeMultimodal
  private readonly agora: () => number
  constructor(private readonly deps: Dependencias) {
    this.agora = deps.relogio ?? Date.now
    this.autoridade = new AutoridadeMultimodal(this.agora)
  }
  private async foto(pedido: Pedido, sinal?: AbortSignal): Promise<{ foto: Foto; alvo: AlvoConversa }> {
    if (sinal?.aborted) return recusar()
    const metadados = await this.deps.metadados({ sessionId: pedido.sessionId, chatId: pedido.chatId, tarefaMessageId: pedido.tarefaMessageId, itens: pedido.itens, sinal })
    if (sinal?.aborted) return recusar()
    const alvo = await this.deps.resolverAlvo(pedido.modelSelection)
    if (!alvo || sinal?.aborted) return recusar()
    return { foto: fotografar(pedido, alvo, metadados, this.deps, this.agora(), true), alvo }
  }
  async propor(entrada: Pedido, sinal?: AbortSignal): Promise<ResumoPropostaOriginais> {
    if (!entrada || !idValido(entrada.sessionId) || !idValido(entrada.chatId) || !idValido(entrada.tarefaMessageId) ||
        typeof entrada.texto !== 'string' || !entrada.texto.trim() || entrada.texto.length > 100_000 ||
        !Array.isArray(entrada.itens) || !entrada.itens.length || entrada.itens.length > MAX_FONTES_LOTE ||
        entrada.itens.some(i => !i || !idValido(i.messageId) || !idValido(i.artifactId)) || new Set(entrada.itens.map(i => i.artifactId)).size !== entrada.itens.length) return recusar()
    const pedido: Pedido = { sessionId: entrada.sessionId, chatId: entrada.chatId, tarefaMessageId: entrada.tarefaMessageId, texto: entrada.texto,
      modelSelection: structuredClone(entrada.modelSelection), itens: entrada.itens.map(i => ({ messageId: i.messageId, artifactId: i.artifactId })) }
    const { foto } = await this.foto(pedido, sinal)
    const agora = this.agora()
    if (!Number.isSafeInteger(agora) || agora < 0 || agora > Number.MAX_SAFE_INTEGER - DURACAO || sinal?.aborted) return recusar()
    for (const [id, proposta] of this.propostas) if (proposta.estado !== 'ocupada' && (agora >= proposta.expiraEm || agora < proposta.expiraEm - DURACAO)) this.propostas.delete(id)
    if (this.propostas.size >= 64) return recusar()
    const id = randomUUID()
    this.propostas.set(id, { pedido, foto, expiraEm: agora + DURACAO, estado: 'proposta' })
    return { proposta: id, texto: pedido.texto, providerId: foto.identidade.providerId, modelId: foto.identidade.modelId, destino: foto.destino,
      itens: foto.fontes.map((m, index) => ({ nome: m.nome, bytes: m.bytes, formato: m.formato,
        representacao: foto.itens[index].textoPreparado?.representacao ?? (foto.itens[index].amostrasVideo ? 'amostras-video' : foto.itens[index].quadroVideo ? 'quadro' : foto.itens[index].imagemPreparada ? 'imagem-preparada' : 'original'),
        perdas: foto.itens[index].textoPreparado?.perdas ?? foto.itens[index].amostrasVideo?.perdas ?? foto.itens[index].quadroVideo?.perdas ?? foto.itens[index].imagemPreparada?.perdas ?? [], observacoes: [...foto.observacoes[index]] })) }
  }
  /** A ferramenta já apresentou o caminho e o destino e recebeu autorização. */
  async analisarArquivo(input: {
    sessionId: string; chatId: string; tarefaMessageId: string; texto: string; alvo: AlvoConversa; selecaoModelo?: SelecaoModelo
    nome: string; formato: string; bytes?: Buffer; sinal: AbortSignal
    /** Referência já resolvida e verificada pelo servidor para a mesma fonte. */
    artifactIdReferenciado?: string
    videoAmostrado?: { tamanho: number; sha256: string; preparar: (sinal: AbortSignal) => Promise<{ imagem: Buffer; descricao: string }> }
    destinoEsperado?: string
    intervaloPdf?: IntervaloPdf
    aprovarVideo?: (destino: string, representacao: 'quadro' | 'amostras-video' | 'original') => Promise<boolean>
    aprovarTranscricao?: (destino: string) => Promise<boolean>
    antesDeTransmitirQuadro?: (metadados: { artifactId: string; fonteHash: string; quadroHash: string; destinoHash: string }) => Promise<void>
    antesDeTransmitirTranscricao?: (metadados: { artifactId: string; fonteHash: string; resultadoHash: string; destinoHash: string }) => Promise<void>
    consultarTarefa: () => Promise<{ textoHash: string; historicoHash: string }>
    validarContexto: () => boolean; aguardarContexto?: () => Promise<boolean>; revalidarFonte: () => Promise<boolean>; aoIniciarTransmissao: () => void
  }): Promise<ResultadoExecucaoMultimodal> {
    const { sessionId, chatId, tarefaMessageId, texto, alvo, bytes, videoAmostrado, sinal, consultarTarefa, validarContexto, revalidarFonte } = input
    if (!bytes && (!videoAmostrado || input.formato !== 'mp4')) return { estado: 'cancelada', mensagem: 'A fonte multimodal está indisponível.' }
    const artifactId = input.artifactIdReferenciado ?? randomUUID()
    const fonte = { messageId: tarefaMessageId, artifactId, nome: input.nome, formato: input.formato,
      bytes: videoAmostrado?.tamanho ?? bytes!.length, sha256: videoAmostrado?.sha256 ?? createHash('sha256').update(bytes!).digest('hex') }
    const modelSelection = input.selecaoModelo ?? { tipo: 'explicita' as const, providerId: alvo.providerId ?? '', modelId: alvo.modelId ?? '' }
    const pedido = { sessionId, chatId, tarefaMessageId, texto, modelSelection, itens: [fonte] }
    const contexto = await consultarTarefa()
    const podeConfirmarQuadro = !!(input.formato === 'mp4' && input.aprovarVideo && input.antesDeTransmitirQuadro)
    const precisaVisao = formatoImagem(input.formato) || FORMATOS_AUDIO_LOCAL.includes(input.formato) && input.formato !== 'wav' ||
      (podeConfirmarQuadro && !!process.env.AGENTE_WINDOW_VIDEO_PYTHON &&
      (videoAmostrado || alvo.multimodal?.video === false || this.deps.estadoProva(alvo, 'mp4').estado !== 'comprovado'))
    let resultadoVisao: ResultadoVerificacaoVisao | void = undefined
    if (precisaVisao && alvo.multimodal?.imagem === true && !this.deps.fonteVisao(alvo) && this.deps.verificarVisao) {
      // A ferramenta já foi autorizada. A sonda contém somente fixture sintética.
      // Revalida o destino e a fonte antes de usar a prova para dados pessoais.
      resultadoVisao = await this.deps.verificarVisao(alvo)
      const atual = await this.deps.resolverAlvo(modelSelection)
      const identidadeAntes = identidadeVisao(alvo, REVISOES), identidadeAgora = atual && identidadeVisao(atual, REVISOES)
      // A sonda e a leitura do hash podem coincidir com o autosave. Esperar a
      // publicação não substitui as guardas de contexto, destino e conteúdo.
      if (sinal.aborted || (input.aguardarContexto && !await input.aguardarContexto()) || !validarContexto() || !identidadeAntes || !identidadeAgora ||
          !mesmaIdentidadeMultimodal(identidadeAntes, identidadeAgora) || atual?.multimodal?.imagem === false ||
          !await revalidarFonte() || JSON.stringify(await consultarTarefa()) !== JSON.stringify(contexto) ||
          sinal.aborted || (input.aguardarContexto && !await input.aguardarContexto()) || !validarContexto()) {
        return { estado: 'cancelada', mensagem: 'A tarefa, o arquivo ou o destino mudou durante a verificação; nenhuma mídia pessoal foi enviada.' }
      }
    }
    let foto: Foto
    try { foto = fotografar(pedido, alvo, { ...contexto, itens: [fonte] }, this.deps, this.agora(), podeConfirmarQuadro, Boolean(videoAmostrado), Boolean(input.intervaloPdf)) }
    catch {
      const motivo = formatoImagem(input.formato) && alvo.multimodal?.imagem === false ? 'O modelo selecionado declara que não aceita imagens.'
        : formatoImagem(input.formato) && fonte.bytes > TETO_ORIGINAL_VISAO ? 'A imagem excede o limite local de preparação.'
        : formatoImagem(input.formato) && !this.deps.fonteVisao(alvo) ? descricaoMotivoVisao(motivoEnvioImagem(resultadoVisao) ?? motivoEnvioImagem(this.deps.estadoProvaVisao?.(alvo)) ?? 'rota-nao-comprovada')
        : 'Não foi possível preparar uma rota confirmada para este formato e arquivo.'
      return { estado: 'cancelada', mensagem: `${motivo} O arquivo continua no local informado; nenhuma mídia pessoal foi enviada nesta tentativa.` }
    }
    const quadro = !!foto.itens[0]?.quadroVideo
    const amostras = !!foto.itens[0]?.amostrasVideo
    const transcricao = foto.itens[0]?.textoPreparado?.representacao === 'transcricao'
    if (input.destinoEsperado && foto.destino !== input.destinoEsperado) {
      return { estado: 'cancelada', mensagem: 'O destino deste arquivo é diferente do já confirmado neste turno. O arquivo continua no local informado.' }
    }
    const mesmaFoto = (alvoAtual: AlvoConversa) => {
      try { return JSON.stringify(fotografar(pedido, alvoAtual, { ...contexto, itens: [fonte] }, this.deps, this.agora(), quadro, Boolean(videoAmostrado), Boolean(input.intervaloPdf))) === JSON.stringify(foto) }
      catch { return false }
    }
    const validarPublicacao = async () => {
      const selecionado = await this.deps.resolverAlvo(modelSelection)
      return !!selecionado && mesmaFoto(selecionado) &&
        JSON.stringify(await consultarTarefa()) === JSON.stringify(contexto) && await revalidarFonte()
    }
    if (input.aprovarVideo && (!await input.aprovarVideo(foto.destino, amostras ? 'amostras-video' : quadro ? 'quadro' : 'original') || sinal.aborted ||
        !validarContexto() || !await validarPublicacao())) {
      return { estado: 'cancelada', mensagem: 'A representação do vídeo não foi autorizada ou a fonte, tarefa ou rota mudou. Nenhuma mídia foi enviada.' }
    }
    if (transcricao && (!input.aprovarTranscricao || !input.antesDeTransmitirTranscricao ||
        !await input.aprovarTranscricao(foto.destino) || sinal.aborted || !validarContexto() || !await validarPublicacao())) {
      return { estado: 'cancelada', mensagem: 'A transcrição não foi autorizada ou a fonte, tarefa ou rota mudou. Nada foi enviado.' }
    }
    const autoridade = new AutoridadeMultimodal(this.agora)
    const recibo = autoridade.conceder(foto.escopo)
    return executarOriginaisAutorizados({
        autoridade, recibo, escopo: foto.escopo, operacaoExplicita: true,
        alvo, identidade: foto.identidade, destino: foto.destino, texto, itens: foto.itens, limites: foto.limites,
        sinal, iniciarModelo: this.deps.iniciarModelo, codecImagem: this.deps.codecImagem, validarContexto, aguardarContexto: input.aguardarContexto,
        aoIniciarTransmissao: input.aoIniciarTransmissao,
        antesDeTransmitir: quadro || amostras ? async quadroHash => {
          if (!quadroHash) throw new Error('Quadro não identificado.')
          await input.antesDeTransmitirQuadro!({ artifactId, fonteHash: fonte.sha256, quadroHash, destinoHash: hash(foto.destino) })
        } : transcricao ? async resultadoHash => {
          if (!resultadoHash) throw new Error('Transcrição não identificada.')
          await input.antesDeTransmitirTranscricao!({ artifactId, fonteHash: fonte.sha256, resultadoHash, destinoHash: hash(foto.destino) })
        } : undefined,
        intervaloPdf: input.intervaloPdf,
        amostrarOriginal: videoAmostrado && ((_item, sinalAtual) => videoAmostrado.preparar(sinalAtual)),
        lerOriginal: async (_, abort, maxBytes) => {
          if (!bytes || abort.aborted || bytes.length > maxBytes) throw new Error('Arquivo indisponível ou acima do limite.')
          return bytes
        },
        revalidar: mesmaFoto,
        revalidarPublicacao: validarPublicacao,
        invalidarProva: (alvoAtual) => {
          if (formatoNativo(input.formato)) this.deps.invalidarProva(alvoAtual, input.formato)
          this.deps.invalidarVisao?.(alvoAtual)
        },
      })
  }
  /** Só chamar após a ação humana de enviar. */
  async confirmar(proposta: string, sinal: AbortSignal, contexto: ContextoExecucaoOriginais): Promise<ResultadoPropostaOriginais> {
    return this.executar(proposta, sinal, true, contexto)
  }
  /** Retomada explícita possível apenas após falha anterior ao envio e revalidação. */
  async retomar(proposta: string, sinal: AbortSignal, contexto: ContextoExecucaoOriginais): Promise<ResultadoPropostaOriginais> {
    return this.executar(proposta, sinal, false, contexto)
  }
  private async executar(id: string, sinal: AbortSignal, confirmar: boolean, contexto: ContextoExecucaoOriginais): Promise<ResultadoPropostaOriginais> {
    const guardada = this.propostas.get(id), agora = this.agora()
    const ultima = contexto?.historico?.at(-1)
    const identidadeRun = contexto?.alvo && identidadeVisao(contexto.alvo, REVISOES)
    if (!guardada || guardada.estado !== (confirmar ? 'proposta' : 'aprovada') || !Number.isSafeInteger(agora) || agora < guardada.expiraEm - DURACAO || agora >= guardada.expiraEm || sinal.aborted ||
        contexto?.sessionId !== guardada.pedido.sessionId || contexto.chatId !== guardada.pedido.chatId || contexto.tarefaMessageId !== guardada.pedido.tarefaMessageId ||
        !identidadeRun || !mesmaIdentidadeMultimodal(identidadeRun, guardada.foto.identidade) || typeof contexto.validarContexto !== 'function' || !ultima || ultima.papel !== 'usuario' || ultima.origemId !== guardada.pedido.tarefaMessageId || ultima.conteudo !== guardada.pedido.texto) return { estado: 'cancelada', mensagem: 'Proposta ausente, ocupada, cancelada, expirada ou de outro contexto. Nenhum conteúdo foi enviado.' }
    // O chamador é a rota do servidor: o histórico já foi projetado de acordo
    // com a conversa. Copiá-lo impede mutação durante o aguardo da leitura.
    const historico = structuredClone(contexto.historico)
    const instrucoesDeProduto = contexto.instrucoesDeProduto ? structuredClone(contexto.instrucoesDeProduto) : undefined
    guardada.estado = 'ocupada' // claim síncrono antes de qualquer await
    let iniciouExecucao = false
    try {
      const atual = await this.foto(guardada.pedido, sinal)
      if (JSON.stringify(atual.foto) !== JSON.stringify(guardada.foto)) return recusar()
      if (confirmar) guardada.recibo = this.autoridade.conceder(guardada.foto.escopo)
      if (!guardada.recibo) return recusar()
      const verificarFoto = (alvo: AlvoConversa) => {
        try {
          const instante = this.agora()
          return Number.isSafeInteger(instante) && instante >= guardada.expiraEm - DURACAO && instante < guardada.expiraEm &&
            JSON.stringify(fotografar(guardada.pedido, alvo, { textoHash: guardada.foto.escopo.textoHash, historicoHash: guardada.foto.historicoHash, itens: guardada.foto.fontes }, this.deps, instante, true)) === JSON.stringify(guardada.foto)
        } catch { return false }
      }
      iniciouExecucao = true
      const resultado = await executarOriginaisAutorizados({ autoridade: this.autoridade, recibo: guardada.recibo, escopo: guardada.foto.escopo, operacaoExplicita: true,
        alvo: atual.alvo, identidade: guardada.foto.identidade, destino: guardada.foto.destino, texto: guardada.pedido.texto, itens: guardada.foto.itens,
        historico, instrucoesDeProduto, validarContexto: contexto.validarContexto, aoTexto: contexto.aoTexto, aoIniciarTransmissao: contexto.aoIniciarTransmissao,
        antesDeTransmitir: contexto.antesDeTransmitir ? () => contexto.antesDeTransmitir!({
          tarefaMessageId: guardada.pedido.tarefaMessageId, textoHash: guardada.foto.escopo.textoHash, destinoHash: hash(guardada.foto.destino),
          fontes: guardada.foto.fontes.map((f, index) => ({ messageId: f.messageId, artifactId: f.artifactId, sha256: f.sha256,
            formato: guardada.foto.itens[index].textoPreparado?.representacao ?? (guardada.foto.itens[index].amostrasVideo ? 'amostras-video' : guardada.foto.itens[index].quadroVideo ? 'quadro' : formatoNativo(f.formato) ? f.formato : 'imagem'), ...(guardada.foto.audioVideo[index] ? { audioVideo: guardada.foto.audioVideo[index] } : {}) })),
        }) : undefined,
        limites: guardada.foto.limites, sinal, iniciarModelo: this.deps.iniciarModelo, codecImagem: this.deps.codecImagem,
        amostrarOriginal: this.deps.amostrarOriginal && ((item, abort) => {
          const origem = guardada.foto.fontes.find(f => f.artifactId === item.artifactId)
          if (!origem) return Promise.reject(new Error('Origem ausente.'))
          return this.deps.amostrarOriginal!({ sessionId: guardada.pedido.sessionId, chatId: guardada.pedido.chatId,
            messageId: origem.messageId, artifactId: item.artifactId, maxBytes: TETO_VIDEO_AMOSTRAS_BYTES, sinal: abort, sha256: item.sha256 })
        }),
        lerOriginal: (item, abort, maxBytes) => {
          const origem = guardada.foto.fontes.find(f => f.artifactId === item.artifactId)
          if (!origem) return Promise.reject(new Error('Origem ausente.'))
          return this.deps.lerOriginal({ sessionId: guardada.pedido.sessionId, chatId: guardada.pedido.chatId, messageId: origem.messageId, artifactId: item.artifactId, maxBytes, sinal: abort, ...(item.quadroVideo ? { paraQuadro: true } : {}) })
        }, revalidar: verificarFoto,
        revalidarPublicacao: async () => {
          try { return JSON.stringify((await this.foto(guardada.pedido, sinal)).foto) === JSON.stringify(guardada.foto) } catch { return false }
        },
        invalidarProva: (alvo, itens) => {
          for (const item of itens) {
            if (item.textoPreparado) {
              // O texto pode estar ancorado em qualquer uma das sondas de
              // destino; uma divergência invalida todas as possíveis fontes.
              this.deps.invalidarVisao?.(alvo)
              for (const formato of ['wav', 'mp4', 'pdf'] as const) this.deps.invalidarProva(alvo, formato)
              continue
            }
            if (item.imagemPreparada || item.quadroVideo || item.amostrasVideo) this.deps.invalidarVisao?.(alvo)
            else if (formatoNativo(item.formato)) this.deps.invalidarProva(alvo, item.formato)
          }
        },
      })
      if (resultado.estado === 'cancelada') guardada.estado = 'aprovada'
      else this.propostas.delete(id)
      return resultado.estado === 'concluida' ? { ...resultado, fontes: guardada.foto.fontes.map(({ artifactId, messageId }) => ({ artifactId, messageId })) } : resultado
    } catch {
      this.propostas.delete(id)
      // Uma exceção inesperada depois de delegar ao executor não permite
      // afirmar que não houve envio, mesmo que normalmente ele reporte o efeito.
      return iniciouExecucao
        ? { estado: 'efeito-incerto', mensagem: 'O conteúdo pode ter sido transmitido. Uma nova tentativa exige decisão explícita.' }
        : { estado: 'cancelada', mensagem: 'Plano, mensagem, anexo ou destino mudou. Nenhum conteúdo foi enviado.' }
    }
  }
}
