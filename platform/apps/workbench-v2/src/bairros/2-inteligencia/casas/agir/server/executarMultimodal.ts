// Porta de execução de originais já planejados e expressamente autorizados.
// O chamador resolve titularidade, obtém a decisão humana e guarda os metadados
// do resultado. Esta função não cria autorização e não registra payload.
import { createHash } from 'node:crypto'
import type { AlvoConversa, IniciarChamadaModelo } from '../../conversa'
import type { InstrucaoDeProduto, MensagemAgir } from '../contract'
import { mesmaIdentidadeMultimodal, validarRestricaoMedida, type IdentidadeAlvoMultimodal, type RestricaoMedida } from '../../../../../domain/multimodal'
import type { AutoridadeMultimodal, EscopoAutorizacaoMultimodal } from './autorizacaoMultimodal'
import { identidadeVisao } from './capacidadeVisao'
import { construirCorpoMultimodalOpenAI, TETOS_INLINE, type FormatoInline, type ItemInline, type TextoDerivadoInline, type LimitesInline, type TransporteVideo } from './transporteMultimodalOpenAI'
import { criarVizinhoReal, ErroVizinho } from './vizinho'
import { ehEndpointDiretoOficial } from '../../provedores/server'
import { medirDuracaoWavPcm } from './medirWavPcm'
import { verificarCodecVideo } from './verificarCodecVideo'
import { extrairTextoPdf, type IntervaloPdf } from '../../../../../server/session-persistence/attachments/leitorPdf'
import { FORMATOS_AUDIO_LOCAL, TETO_AUDIO_LOCAL_BYTES, transcreverAudioLocal } from '../../../../../server/session-persistence/attachments/leitorAudio'
import { quadroSelecionadoVideo, TETO_VIDEO_QUADRO_BYTES } from '../../../../../server/session-persistence/attachments/quadroSelecionadoVideo'
import { inspecionarImagemVisao } from './imagemVisao'
import { prepararImagemVisao, TETO_ORIGINAL_VISAO, type CodecImagemVisao } from './prepararImagemVisao'
import type { LimitesVisao } from './limitesVisao'
import { MAX_FONTES_LOTE } from '../../../../../domain/multimodal/roteamento'

export interface OriginalAutorizado {
  artifactId: string; sha256: string; formato: FormatoInline; limiteBytes?: number; restricoes?: readonly RestricaoMedida[]
  nomeFonte?: string
  transporteVideo?: TransporteVideo
  imagemPreparada?: { perdas: readonly string[]; limites: LimitesVisao }
  quadroVideo?: { perdas: readonly string[]; limites: LimitesVisao }
  amostrasVideo?: { perdas: readonly string[]; limites: LimitesVisao; nome: string }
  textoPreparado?: { representacao: 'texto-pdf' | 'transcricao'; nome: string; perdas: readonly string[] }
}
export interface EntradaExecucaoMultimodal {
  autoridade: AutoridadeMultimodal
  recibo: string
  escopo: EscopoAutorizacaoMultimodal
  operacaoExplicita: boolean
  alvo: AlvoConversa
  identidade: IdentidadeAlvoMultimodal
  destino: string
  texto: string
  /** Histórico e instruções compostos pelo servidor, nunca aceitos diretamente do browser. */
  historico?: readonly MensagemAgir[]
  instrucoesDeProduto?: readonly InstrucaoDeProduto[]
  /** O chamador pode transmitir os trechos sem esperar o fim do streaming. */
  aoTexto?: (texto: string) => void
  /** Registra a intenção conservadora antes de iniciar IO. Uma falha impede o envio. */
  antesDeTransmitir?: (hashQuadro?: string) => Promise<void>
  /** Chamado na fronteira conservadora imediatamente antes do IO remoto. */
  aoIniciarTransmissao?: () => void
  validarContexto?: () => boolean
  /** Apenas espera a publicação anterior; não substitui a revalidação. */
  aguardarContexto?: () => Promise<boolean>
  itens: readonly OriginalAutorizado[]
  limites: LimitesInline
  sinal: AbortSignal
  iniciarModelo: IniciarChamadaModelo
  codecImagem?: CodecImagemVisao
  /** Autoridade de persistência: resolve chat, mensagem, versão e limite. */
  lerOriginal: (item: OriginalAutorizado, sinal: AbortSignal, maxBytes: number) => Promise<Buffer>
  intervaloPdf?: IntervaloPdf
  amostrarOriginal?: (item: OriginalAutorizado, sinal: AbortSignal) => Promise<{ imagem: Buffer; descricao: string }>
  /** Reconsulta sem rede prova, destino, limites, política e contexto atuais. */
  revalidar: (alvo: AlvoConversa, itens: readonly OriginalAutorizado[]) => boolean
  /** Reconfere publicação e versão após as leituras, antes de iniciar o adapter. */
  revalidarPublicacao?: () => Promise<boolean>
  invalidarProva: (alvo: AlvoConversa, itens: readonly OriginalAutorizado[]) => void
}
export type ResultadoExecucaoMultimodal =
  | { estado: 'concluida'; texto: string; itens: readonly { artifactId: string; sha256: string; representacao: 'original' | 'imagem-preparada' | 'quadro' | 'amostras-video' | 'texto-pdf' | 'transcricao' }[] }
  | { estado: 'cancelada' | 'efeito-incerto'; mensagem: string }

/** Nunca transforma medida desconhecida em sucesso; os bytes são os do hash autorizado. */
function respeitaRestricoes(item: OriginalAutorizado, bytes: Buffer): boolean {
  if (item.restricoes === undefined) return true
  if (!Array.isArray(item.restricoes) || item.restricoes.length > 32) return false
  for (const bruta of item.restricoes) {
    const validada = validarRestricaoMedida(bruta)
    if (!validada.ok) return false
    const r = validada.valor
    const medido = r.medida === 'max-bytes' ? bytes.length
      : r.medida === 'max-duracao' && item.formato === 'wav' ? medirDuracaoWavPcm(bytes) : null
    if (medido === null || medido > r.valorMaximo) return false
  }
  return true
}

// Limita memória ocupada por originais e base64 em chamadas concorrentes.
let emCurso = 0
const MAX_EM_CURSO = 2

function limitesValidos(limites: LimitesInline): boolean {
  return !!limites && (Object.keys(TETOS_INLINE) as (keyof LimitesInline)[]).every(k => Number.isSafeInteger(limites[k]) && limites[k] > 0)
}

function vinculosIguais(entrada: EntradaExecucaoMultimodal): boolean {
  if (!entrada.texto.trim() || createHash('sha256').update(entrada.texto).digest('hex') !== entrada.escopo.textoHash || !entrada.itens.length || entrada.itens.length > MAX_FONTES_LOTE || !entrada.destino ||
      new Set(entrada.itens.map(i => i.artifactId)).size !== entrada.itens.length || entrada.escopo.etapas.length !== entrada.itens.length) return false
  return entrada.itens.every(item => [item.imagemPreparada, item.quadroVideo, item.amostrasVideo, item.textoPreparado].filter(Boolean).length <= 1 &&
    (!(item.quadroVideo || item.amostrasVideo) || item.formato === 'png') && (!item.amostrasVideo || entrada.amostrarOriginal) &&
    (!item.textoPreparado || (!item.transporteVideo && item.restricoes === undefined && typeof item.textoPreparado.nome === 'string' &&
      item.textoPreparado.nome.trim().length > 0 && item.textoPreparado.nome.length <= 255 && Buffer.from(item.textoPreparado.nome, 'utf8').toString('utf8') === item.textoPreparado.nome &&
      ((item.textoPreparado.representacao === 'texto-pdf' && item.formato === 'pdf') || (item.textoPreparado.representacao === 'transcricao' && item.formato === 'wav' && FORMATOS_AUDIO_LOCAL.includes(item.textoPreparado.nome.toLowerCase().split('.').at(-1) ?? ''))))) && /^[a-f0-9]{64}$/.test(item.sha256) && entrada.escopo.etapas.some(etapa =>
    etapa.artifactId === item.artifactId && etapa.versao === item.sha256 && etapa.operacao === 'enviar' &&
    etapa.representacao === (item.textoPreparado?.representacao ?? (item.amostrasVideo ? 'amostras-video' : item.quadroVideo ? 'quadro' : item.imagemPreparada ? 'imagem-preparada' : 'original')) && etapa.formato === (item.textoPreparado ? 'texto' : item.formato) &&
    etapa.nomeFonte === (item.textoPreparado?.nome ?? item.amostrasVideo?.nome ?? item.nomeFonte) && etapa.destino === entrada.destino &&
    JSON.stringify(etapa.perdas) === JSON.stringify(item.textoPreparado?.perdas ?? item.amostrasVideo?.perdas ?? item.quadroVideo?.perdas ?? item.imagemPreparada?.perdas ?? [])))
}

export async function executarOriginaisAutorizados(original: EntradaExecucaoMultimodal): Promise<ResultadoExecucaoMultimodal> {
  // Congela o pedido lógico antes do primeiro await; alterações externas não
  // podem trocar o escopo, formato, destino, texto ou orçamento em voo.
  const entrada: EntradaExecucaoMultimodal = { ...original, alvo: { ...original.alvo }, identidade: structuredClone(original.identidade),
    limites: { ...original.limites }, itens: structuredClone(original.itens),
    historico: original.historico ? structuredClone(original.historico) : undefined,
    instrucoesDeProduto: original.instrucoesDeProduto ? structuredClone(original.instrucoesDeProduto) : undefined,
    escopo: { ...original.escopo, etapas: original.escopo.etapas.map(etapa => ({ ...etapa, perdas: [...etapa.perdas] })) } }
  const mensagens: MensagemAgir[] = entrada.historico ? [...entrada.historico] : [{ papel: 'usuario', conteudo: entrada.texto }]
  const ultima = mensagens.at(-1)
  // Uma publicação legítima pode começar após a aprovação e antes desta
  // primeira guarda. Aguarde fora de qualquer mutex e revalide tudo em seguida.
  if (entrada.sinal.aborted || (entrada.aguardarContexto && !await entrada.aguardarContexto().catch(() => false))) {
    return { estado: 'cancelada', mensagem: 'Publicação indisponível antes da leitura. Nenhum conteúdo foi enviado.' }
  }
  if (!vinculosIguais(entrada) || !limitesValidos(entrada.limites) || entrada.itens.filter(i => !i.textoPreparado).length > Math.min(TETOS_INLINE.quantidade, entrada.limites.quantidade) ||
      !ultima || ultima.papel !== 'usuario' || ultima.conteudo !== entrada.texto || entrada.sinal.aborted ||
      (entrada.validarContexto && !entrada.validarContexto()) || !entrada.revalidar(entrada.alvo, entrada.itens)) return { estado: 'cancelada', mensagem: 'Plano inválido ou alterado antes da leitura. Nenhum conteúdo foi enviado.' }
  if (emCurso >= MAX_EM_CURSO) return { estado: 'cancelada', mensagem: 'Há outros envios em andamento. Nenhum conteúdo foi enviado.' }
  let tentativa: string
  try { tentativa = entrada.autoridade.abrir(entrada.recibo, entrada.escopo, entrada.operacaoExplicita) }
  catch { return { estado: 'cancelada', mensagem: 'Autorização ausente, ocupada ou expirada. Nenhum conteúdo foi enviado.' } }
  emCurso++
  let codecIndisponivel = false, quadroIndisponivel = false, textoIndisponivel = false
  try {
    const midias: ItemInline[] = [], textos: TextoDerivadoInline[] = []
    let total = 0
    let hashQuadro: string | undefined
    const maxTotal = Math.min(TETOS_INLINE.totalBytes, entrada.limites.totalBytes)
    for (const item of entrada.itens) {
      if (entrada.sinal.aborted) throw new Error('cancelado')
      const maxBytes = Math.min(TETOS_INLINE.itemBytes, entrada.limites.itemBytes, item.limiteBytes ?? entrada.limites.itemBytes, maxTotal - total)
      if (!Number.isSafeInteger(maxBytes) || maxBytes <= 0) throw new Error('limite individual ou agregado')
      if (item.amostrasVideo) {
        quadroIndisponivel = true
        const { imagem, descricao } = await entrada.amostrarOriginal!(item, entrada.sinal)
        const medidas = inspecionarImagemVisao(imagem), limites = item.amostrasVideo.limites
        if (entrada.sinal.aborted || imagem.length > maxBytes || medidas.largura > limites.largura || medidas.altura > limites.altura ||
            medidas.largura * medidas.altura > limites.pixels || total + imagem.length + Buffer.byteLength(descricao, 'utf8') > maxTotal) throw new Error('amostras fora dos limites')
        textos.push({ representacao: 'amostras-video', nome: item.amostrasVideo.nome, texto: descricao })
        if (entrada.itens.length === 1) hashQuadro = createHash('sha256').update(imagem).update(descricao).digest('hex')
        midias.push({ formato: 'png', bytes: imagem, rotulo: { fonte: item.amostrasVideo.nome, tipo: 'painel de quadros do vídeo' } })
        total += imagem.length + Buffer.byteLength(descricao, 'utf8')
        quadroIndisponivel = false
        continue
      }
      const tetoLeitura = item.textoPreparado ? (item.formato === 'pdf' ? 8 * 1024 * 1024 : TETO_AUDIO_LOCAL_BYTES)
        : item.quadroVideo ? TETO_VIDEO_QUADRO_BYTES : item.imagemPreparada ? TETO_ORIGINAL_VISAO : maxBytes
      const lidos = await entrada.lerOriginal(item, entrada.sinal, tetoLeitura)
      if (entrada.sinal.aborted || !Buffer.isBuffer(lidos) || lidos.length > tetoLeitura) throw new Error('versão alterada')
      // Copiar antes de verificar impede que outra referência altere os bytes
      // durante as esperas de revalidação ou de gravação da intenção.
      const bytes = Buffer.from(lidos)
      if (createHash('sha256').update(bytes).digest('hex') !== item.sha256) throw new Error('versão alterada')
      if (!respeitaRestricoes(item, bytes)) throw new Error('medida indisponível ou limite excedido')
      if (item.textoPreparado) {
        const preparado = item.textoPreparado.representacao === 'texto-pdf' ? await extrairTextoPdf(bytes, entrada.sinal, entrada.intervaloPdf) : await transcreverAudioLocal(bytes, entrada.sinal, item.textoPreparado.nome.toLowerCase().split('.').at(-1))
        if (!preparado?.texto || entrada.sinal.aborted || Buffer.byteLength(preparado.texto, 'utf8') > maxBytes) {
          textoIndisponivel = !entrada.sinal.aborted
          throw new Error('texto derivado indisponível')
        }
        total += Buffer.byteLength(preparado.texto, 'utf8')
        textos.push({ representacao: item.textoPreparado.representacao, nome: item.textoPreparado.nome, texto: preparado.texto })
        if (item.textoPreparado.representacao === 'transcricao' && entrada.itens.length === 1) {
          hashQuadro = createHash('sha256').update(preparado.texto).digest('hex')
        }
        continue
      }
      if (item.transporteVideo !== undefined && (item.formato !== 'mp4' || !['file', 'video_url'].includes(item.transporteVideo))) throw new Error('transporte inválido')
      if (item.formato === 'mp4' && !await verificarCodecVideo(bytes, item.transporteVideo === 'video_url' ? 'h264' : 'mpeg4', entrada.sinal)) {
        codecIndisponivel = !entrada.sinal.aborted
        throw new Error('codec não comprovado')
      }
      let midia: ItemInline = { formato: item.formato, bytes, transporteVideo: item.transporteVideo }
      if (item.quadroVideo) {
        const quadro = await quadroSelecionadoVideo(bytes, entrada.sinal)
        if (!quadro || entrada.sinal.aborted) {
          quadroIndisponivel = !entrada.sinal.aborted
          throw new Error('quadro indisponível')
        }
        const medidas = inspecionarImagemVisao(quadro), limites = item.quadroVideo.limites
        if (quadro.length > maxBytes || medidas.largura > limites.largura || medidas.altura > limites.altura ||
            medidas.largura * medidas.altura > limites.pixels) { quadroIndisponivel = true; throw new Error('quadro fora dos limites da rota') }
        midia = { formato: 'png', bytes: quadro }
        hashQuadro = createHash('sha256').update(quadro).digest('hex')
      }
      if (item.imagemPreparada) {
        const preparada = await prepararImagemVisao(bytes, entrada.codecImagem, true)
        const medidas = inspecionarImagemVisao(preparada), limites = item.imagemPreparada.limites
        if (preparada.length > maxBytes || medidas.largura > limites.largura || medidas.altura > limites.altura ||
            medidas.largura * medidas.altura > limites.pixels) throw new Error('imagem preparada fora dos limites da rota')
        midia = { formato: 'png', bytes: preparada, ...(item.nomeFonte && { rotulo: { fonte: item.nomeFonte, tipo: 'imagem anexada' } }) }
      }
      total += midia.bytes.length
      midias.push(midia)
    }
    if (entrada.aguardarContexto && !await entrada.aguardarContexto()) throw new Error('publicação indisponível')
    if (entrada.sinal.aborted || (entrada.validarContexto && !entrada.validarContexto()) || !entrada.revalidar(entrada.alvo, entrada.itens)) throw new Error('rota alterada')
    if (entrada.revalidarPublicacao && !await entrada.revalidarPublicacao()) throw new Error('publicação alterada')
    if (entrada.sinal.aborted || (entrada.validarContexto && !entrada.validarContexto()) || !entrada.revalidar(entrada.alvo, entrada.itens)) throw new Error('rota alterada')
    // Fora do mutex do provedor: a gravação pode aguardar disco. O callback do
    // provedor precisa continuar iniciando fetch sincronicamente sob seu mutex.
    if (entrada.antesDeTransmitir) {
      await entrada.antesDeTransmitir(hashQuadro)
      if (entrada.sinal.aborted || (entrada.validarContexto && !entrada.validarContexto()) || !entrada.revalidar(entrada.alvo, entrada.itens)) throw new Error('rota alterada')
      if (entrada.revalidarPublicacao && !await entrada.revalidarPublicacao()) throw new Error('publicação alterada')
      if (entrada.sinal.aborted || (entrada.validarContexto && !entrada.validarContexto()) || !entrada.revalidar(entrada.alvo, entrada.itens)) throw new Error('rota alterada')
    }
    let transmissaoIniciada = false
    const vizinho = criarVizinhoReal(entrada.alvo, {
      prepararCorpoVisao: (alvoAtual, corpo) => {
        const idAtual = identidadeVisao(alvoAtual, { configuracao: 'provedores-v1', api: 'openai-chat-completions-v1' })
        if (entrada.sinal.aborted || (entrada.validarContexto && !entrada.validarContexto()) || !idAtual || !mesmaIdentidadeMultimodal(idAtual, entrada.identidade) || !entrada.revalidar(alvoAtual, entrada.itens)) throw new Error('rota alterada')
        const roteado = ehEndpointDiretoOficial(alvoAtual.baseUrl) ? corpo : { ...corpo, model: entrada.destino, disable_fallbacks: true }
        const preparado = construirCorpoMultimodalOpenAI(roteado, midias, entrada.limites, textos).corpo
        entrada.autoridade.iniciarTransmissao(tentativa, entrada.escopo)
        transmissaoIniciada = true
        entrada.aoIniciarTransmissao?.()
        return preparado
      },
      aoDivergirDestinoVisao: atual => entrada.invalidarProva(atual, entrada.itens),
    }, entrada.iniciarModelo)
    const chamar = () => vizinho(mensagens, { sinal: entrada.sinal, ferramentasPermitidas: [], instrucoesDeProduto: entrada.instrucoesDeProduto,
      aoTexto: entrada.aoTexto, validarAntesDaChamada: entrada.validarContexto })
    let resposta: Awaited<ReturnType<typeof chamar>>
    try { resposta = await chamar() }
    catch (erro) {
      // Pode haver autosave enquanto se aguarda o mutex do provedor. Só é
      // seguro tentar de novo se a guarda falhou ANTES de iniciar transmissão.
      // A espera e a revalidação de fonte/destino ocorrem fora desse mutex.
      if (transmissaoIniciada || entrada.sinal.aborted || !(erro instanceof ErroVizinho) || erro.code !== 'fluxo' ||
          !entrada.aguardarContexto || !entrada.revalidarPublicacao || !await entrada.aguardarContexto() ||
          entrada.sinal.aborted || (entrada.validarContexto && !entrada.validarContexto()) ||
          !entrada.revalidar(entrada.alvo, entrada.itens) || !await entrada.revalidarPublicacao() ||
          entrada.sinal.aborted || (entrada.validarContexto && !entrada.validarContexto()) ||
          !entrada.revalidar(entrada.alvo, entrada.itens)) throw erro
      resposta = await chamar() // uma única retentativa, nunca após fetch
    }
    if (entrada.sinal.aborted || resposta.pedidos.length || !resposta.texto.trim()) throw new Error('resposta não confirmada')
    const estado = entrada.autoridade.finalizar(tentativa, 'sucesso')
    if (estado !== 'concluida') return { estado: 'efeito-incerto', mensagem: 'A conclusão do envio não foi confirmada.' }
    return { estado, texto: resposta.texto, itens: entrada.itens.map(i => ({ artifactId: i.artifactId, sha256: i.sha256,
      representacao: i.textoPreparado?.representacao ?? (i.amostrasVideo ? 'amostras-video' : i.quadroVideo ? 'quadro' : i.imagemPreparada ? 'imagem-preparada' : 'original') })) }
  } catch {
    const estado = entrada.autoridade.finalizar(tentativa, entrada.sinal.aborted ? 'cancelar' : 'falha')
    return estado === 'efeito-incerto'
      ? { estado, mensagem: 'O conteúdo pode ter sido transmitido. Uma nova tentativa exige decisão explícita.' }
      : { estado: 'cancelada', mensagem: codecIndisponivel
        ? 'Não foi possível confirmar o codec de vídeo para esta rota ou acessar o decodificador local. Nenhum conteúdo foi enviado; o original permanece guardado.'
        : textoIndisponivel && !entrada.sinal.aborted
          ? 'Não foi possível preparar o texto do anexo. Verifique o formato, os limites e a disponibilidade do leitor ou transcritor local. Nenhum conteúdo foi enviado; o original permanece guardado.'
        : quadroIndisponivel && !entrada.sinal.aborted
          ? entrada.itens.some(item => item.amostrasVideo)
            ? 'Não foi possível preparar as amostras do MP4. Confira o codec, a duração, a resolução e o decodificador local. Nenhum conteúdo foi enviado.'
            : 'Não foi possível preparar o quadro. A extração exige vídeo MP4 H.264 ou MPEG-4 dentro dos limites locais e uma imagem dentro dos limites aplicados; também depende do decodificador local. Nenhum conteúdo foi enviado; o original permanece guardado.'
          : 'A operação terminou antes da transmissão. Nenhum conteúdo foi enviado.' }
  } finally {
    emCurso--
  }
}
