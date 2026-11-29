// Provas sintéticas por formato no mesmo adapter e streaming da execução.
// Esta porta só deve ser chamada após uma ação explícita de verificação.
import { createHash, randomInt } from 'node:crypto'
import type { AlvoConversa, IniciarChamadaModelo } from '../../conversa'
import type { RestricaoMedida } from '../../../../../domain/multimodal'
import { identidadeVisao, type RevisoesVisao } from './capacidadeVisao'
import { CacheProvasMultimodais, type ChaveProvaMultimodal, type ProvaMultimodal } from './cacheProvasMultimodais'
import { pdfDeDesafio, videoDeDesafio, wavDeSequencia } from './fixturesMultimodais'
import { construirCorpoMultimodalOpenAI, TETOS_INLINE, type FormatoInline, type ItemInline } from './transporteMultimodalOpenAI'
import { criarVizinhoReal } from './vizinho'
import { ehEndpointDiretoOficial } from '../../provedores/server'
import { reservarSondaMultimodal } from './limiteSondasMultimodais'

export type FormatoVerificavel = 'wav' | 'mp4' | 'pdf'
const REVISOES: RevisoesVisao = { configuracao: 'provedores-v1', api: 'openai-chat-completions-v1' }
const cache = new CacheProvasMultimodais()
const destinos = new Map<string, ChaveProvaMultimodal>()
const emCurso = new Map<string, Promise<void>>()
const invalidadas = new Set<string>()

function identidade(alvo: AlvoConversa) {
  if (!alvo.configRevision || !alvo.apiKey || !alvo.baseUrl) return null
  const url = URL.parse(alvo.baseUrl)
  if (!url || !['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) return null
  return identidadeVisao(alvo, REVISOES)
}
function idBase(alvo: AlvoConversa, formato: FormatoVerificavel): string | undefined {
  const id = identidade(alvo)
  return id ? createHash('sha256').update(JSON.stringify([id, formato])).digest('hex') : undefined
}

/** Token não contém URL ou chave; vincula a confirmação à configuração atual. */
export function identidadeVerificacaoMultimodal(alvo: AlvoConversa, formato: FormatoVerificavel): string | undefined {
  return idBase(alvo, formato)
}
function chaveProva(alvo: AlvoConversa, formato: FormatoVerificavel, destino: string): ChaveProvaMultimodal | undefined {
  const alvoEfetivo = identidade(alvo)
  if (!alvoEfetivo) return undefined
  return { alvo: alvoEfetivo, operacao: 'analisar-anexo', modalidade: formato === 'wav' ? 'audio' : formato === 'mp4' ? 'video' : 'arquivo', representacao: 'inline-base64', formato, destino }
}

export interface EstadoProvaMultimodal {
  estado: 'comprovado' | 'incompativel' | 'desconhecido'
  expiraEm?: number
  destino?: string
  audioVideo?: 'comprovado' | 'desconhecido'
  /** Tetos da rota, fornecidos pela autoridade de configuração; uma sonda pequena não os comprova. */
  limites?: { itemBytes: number; totalBytes: number; quantidade: number; corpoBytes: number }
  /** Restrições comprovadas pela mesma autoridade e identidade; sonda pequena não as fornece. */
  restricoes?: readonly RestricaoMedida[]
}
export function estadoProvaMultimodal(alvo: AlvoConversa, formato: FormatoVerificavel): EstadoProvaMultimodal {
  const id = idBase(alvo, formato), chave = id && destinos.get(id)
  const prova = chave && cache.obter(chave)
  if (!prova) { if (id) destinos.delete(id); return { estado: 'desconhecido' } }
  return { estado: prova.estado, expiraEm: prova.expiraEm, destino: chave.destino, ...('audioVideo' in prova && prova.audioVideo ? { audioVideo: prova.audioVideo } : {}) }
}

export function invalidarProvaMultimodal(alvo: AlvoConversa, formato: FormatoVerificavel): void {
  const id = idBase(alvo, formato)
  if (!id) return
  const chave = destinos.get(id)
  if (chave) cache.invalidar(chave)
  destinos.delete(id)
  if (emCurso.has(id)) invalidadas.add(id)
}

interface Desafio { item: ItemInline; pergunta: string; conferir: (resposta: string) => boolean }
async function gerarDesafio(formato: FormatoVerificavel, sinal: AbortSignal): Promise<Desafio | undefined> {
  if (formato === 'wav') {
    const primeiro = randomInt(2, 7), segundo = randomInt(2, 7)
    return { item: { formato, bytes: wavDeSequencia(primeiro, segundo) }, pergunta: 'Conte os sinais sonoros em cada um dos dois grupos separados por um silêncio longo. Responda somente com dois dígitos separados por um espaço.', conferir: resposta => resposta.trim() === `${primeiro} ${segundo}` }
  }
  const codigo = String(randomInt(10000, 100000))
  if (formato === 'mp4') {
    const bytes = await videoDeDesafio(codigo, sinal)
    return bytes ? { item: { formato, bytes }, pergunta: 'Que cinco dígitos aparecem durante este vídeo? Responda somente com os cinco dígitos.', conferir: resposta => resposta.trim() === codigo } : undefined
  }
  const cores = ['vermelho', 'azul', 'verde'] as const, cor = cores[randomInt(cores.length)]
  return { item: { formato, bytes: pdfDeDesafio(codigo, cor) }, pergunta: 'Leia os cinco dígitos da primeira página e identifique a cor do quadrado da segunda página. Responda somente com os dígitos, um espaço e a cor em português.', conferir: resposta => resposta.trim().toLowerCase() === `${codigo} ${cor}` }
}

/** Uma sonda concorrente por identidade e formato; rechecagem não preserva prova antiga. */
export function verificarMultimodal(alvo: AlvoConversa, formato: FormatoVerificavel, iniciar: IniciarChamadaModelo): Promise<void> {
  const id = idBase(alvo, formato)
  if (!id || !alvo.providerId || !alvo.modelId || !(['wav', 'mp4', 'pdf'] as readonly string[]).includes(formato)) return Promise.resolve()
  const pendente = emCurso.get(id)
  if (pendente) return pendente
  const liberar = reservarSondaMultimodal(formato === 'mp4')
  if (!liberar) { invalidarProvaMultimodal(alvo, formato); return Promise.resolve() }
  invalidarProvaMultimodal(alvo, formato)
  const promessa = executar(alvo, formato, iniciar, id).finally(() => {
    liberar(); emCurso.delete(id); invalidadas.delete(id)
  })
  emCurso.set(id, promessa)
  return promessa
}

async function executar(alvo: AlvoConversa, formato: FormatoVerificavel, iniciar: IniciarChamadaModelo, id: string): Promise<void> {
  try {
    const oficial = ehEndpointDiretoOficial(alvo.baseUrl)
    const endpoint = identidade(alvo)?.endpointIdentity
    if (!endpoint) return
    const consultar = async (modelo: string, descoberta: boolean) => {
      const sinal = AbortSignal.timeout(30_000)
      const desafio = await gerarDesafio(formato, sinal)
      if (!desafio || sinal.aborted) return undefined
      const cabecalho: { destino: string | null } = { destino: null }
      const resposta = await criarVizinhoReal(alvo, {
        primeiroByteMs: 30_000, totalMs: 30_000, ociosoMs: 30_000, limiteRespostaBytes: 64 * 1024,
        descobrirDestinoSintetico: descoberta,
        aoReceberCabecalhosSinteticos: res => { cabecalho.destino = res.headers.get('x-litellm-model-id') },
        prepararCorpoVisao: (atual, corpo) => {
          if (idBase(atual, formato) !== id) throw new Error('O destino mudou antes da verificação.')
          return construirCorpoMultimodalOpenAI(oficial ? corpo : { ...corpo, model: modelo, disable_fallbacks: true }, [desafio.item], TETOS_INLINE).corpo
        },
      }, iniciar)([{ papel: 'usuario', conteudo: desafio.pergunta }], { ferramentasPermitidas: [], sinal })
      return desafio.conferir(resposta.texto) && !resposta.pedidos.length ? { destino: cabecalho.destino } : undefined
    }
    const inicial = await consultar(alvo.modelId!, !oficial)
    if (!inicial || invalidadas.has(id)) return
    // O cache e a autorização de prova continuam específicos por formato.
    // O endpoint direto é o mesmo destino para modalidades distintas.
    const destino = oficial ? `direto:${endpoint}` : inicial.destino
    if (!destino || (!oficial && (destino === alvo.modelId || (await consultar(destino, false))?.destino !== destino))) return
    if (invalidadas.has(id)) return
    const chave = chaveProva(alvo, formato, destino)
    if (!chave) return
    await cache.verificar(chave, async () => formato === 'mp4' ? { estado: 'comprovado', audioVideo: 'desconhecido' } : { estado: 'comprovado' })
    if (invalidadas.has(id)) { cache.invalidar(chave); return }
    destinos.set(id, chave)
    // O cache é limitado; o índice não deve crescer sem limite.
    if (destinos.size > 128) destinos.delete(destinos.keys().next().value!)
  } catch { /* Falha transitória ou resposta sem conteúdo verificável: desconhecido. */ }
}

// Tipos usados por futuros consumidores do plano, sem fornecer autorização.
export type { FormatoInline, ProvaMultimodal }
