// Autorizações efêmeras de conteúdo: só a autoridade do servidor pode criar
// um recibo após decisão humana. Capacidade comprovada não é autorização.
import { randomUUID } from 'node:crypto'

export interface EtapaAutorizadaMultimodal {
  artifactId: string
  /** Hash ou revisão opaca da versão exata, não bytes nem caminho. */
  versao: string
  operacao: string
  representacao: string
  formato: string
  destino: string
  /** Nome informado na confirmação para textos derivados. */
  nomeFonte?: string
  perdas: readonly string[]
}
export interface EscopoAutorizacaoMultimodal {
  sessionId: string
  chatId: string
  finalidade: string
  /** Digest da pergunta exata exibida na autorização. */
  textoHash: string
  revisaoConfiguracao: string
  revisaoPolitica: string
  etapas: readonly EtapaAutorizadaMultimodal[]
}
export type EstadoTentativaMultimodal = 'antes-do-envio' | 'envio-possivel' | 'concluida' | 'cancelada' | 'efeito-incerto'
interface Recibo { escopo: EscopoAutorizacaoMultimodal; expiraEm: number; emCurso?: string; incerto: boolean }
interface Tentativa { recibo: string; escopo: EscopoAutorizacaoMultimodal; estado: EstadoTentativaMultimodal }
const DURACAO = 5 * 60_000

function textoValido(s: string): boolean { return typeof s === 'string' && s.trim().length > 0 && s.length <= 512 }
function validar(escopo: EscopoAutorizacaoMultimodal): boolean {
  return !!escopo && [escopo.sessionId, escopo.chatId, escopo.finalidade, escopo.revisaoConfiguracao, escopo.revisaoPolitica].every(textoValido) && /^[a-f0-9]{64}$/.test(escopo.textoHash) &&
    Array.isArray(escopo.etapas) && escopo.etapas.length > 0 && escopo.etapas.length <= 32 && escopo.etapas.every(e => !!e &&
      [e.artifactId, e.versao, e.operacao, e.representacao, e.formato, e.destino].every(textoValido) && (e.nomeFonte === undefined || textoValido(e.nomeFonte)) && Array.isArray(e.perdas) && e.perdas.length <= 16 && e.perdas.every(textoValido))
}
function assinaturaEtapa(e: EtapaAutorizadaMultimodal): string {
  return JSON.stringify([e.artifactId, e.versao, e.operacao, e.representacao, e.formato, e.destino, e.nomeFonte ?? null, [...new Set(e.perdas)].sort()])
}
function copiar(e: EscopoAutorizacaoMultimodal): EscopoAutorizacaoMultimodal {
  return { sessionId: e.sessionId, chatId: e.chatId, finalidade: e.finalidade, textoHash: e.textoHash, revisaoConfiguracao: e.revisaoConfiguracao, revisaoPolitica: e.revisaoPolitica,
    etapas: e.etapas.map(x => ({ artifactId: x.artifactId, versao: x.versao, operacao: x.operacao, representacao: x.representacao, formato: x.formato, destino: x.destino, ...(x.nomeFonte !== undefined ? { nomeFonte: x.nomeFonte } : {}), perdas: [...x.perdas] })) }
}
function cobre(aprovado: EscopoAutorizacaoMultimodal, pedido: EscopoAutorizacaoMultimodal): boolean {
  if (!validar(pedido) || aprovado.sessionId !== pedido.sessionId || aprovado.chatId !== pedido.chatId || aprovado.finalidade !== pedido.finalidade || aprovado.textoHash !== pedido.textoHash ||
      aprovado.revisaoConfiguracao !== pedido.revisaoConfiguracao || aprovado.revisaoPolitica !== pedido.revisaoPolitica) return false
  const etapas = new Set(aprovado.etapas.map(assinaturaEtapa))
  return pedido.etapas.every(e => etapas.has(assinaturaEtapa(e)))
}

export class AutoridadeMultimodal {
  private readonly recibos = new Map<string, Recibo>()
  private readonly tentativas = new Map<string, Tentativa>()
  constructor(private readonly relogio: () => number = Date.now, private readonly limite = 128) {
    if (!Number.isSafeInteger(limite) || limite < 1) throw new Error('Limite inválido.')
  }
  /** Chamar apenas após apresentação integral do plano e decisão afirmativa. */
  conceder(escopo: EscopoAutorizacaoMultimodal): string {
    const agora = this.relogio()
    if (!validar(escopo) || !Number.isSafeInteger(agora) || agora < 0 || agora > Number.MAX_SAFE_INTEGER - DURACAO) throw new Error('Autorização inválida.')
    for (const [id, recibo] of this.recibos) if (!recibo.emCurso && recibo.expiraEm <= agora) this.recibos.delete(id)
    if (this.recibos.size >= this.limite) throw new Error('Limite de autorizações atingido.')
    const id = randomUUID()
    this.recibos.set(id, { escopo: copiar(escopo), expiraEm: agora + DURACAO, incerto: false })
    return id
  }
  /** Abrir só para uma nova operação explícita do usuário, após revalidar versão e rota. */
  abrir(id: string, atual: EscopoAutorizacaoMultimodal, operacaoExplicita: boolean): string {
    const recibo = this.recibos.get(id), agora = this.relogio()
    if (!recibo || !operacaoExplicita || recibo.emCurso || recibo.incerto || !Number.isSafeInteger(agora) || agora >= recibo.expiraEm || agora < recibo.expiraEm - DURACAO || !cobre(recibo.escopo, atual)) throw new Error('Autorização ausente, alterada, ocupada ou expirada.')
    const tentativa = randomUUID()
    recibo.emCurso = tentativa
    this.tentativas.set(tentativa, { recibo: id, escopo: copiar(atual), estado: 'antes-do-envio' })
    return tentativa
  }
  /** Marcar IMEDIATAMENTE antes de iniciar IO remoto; um erro posterior é incerto. */
  iniciarTransmissao(tentativa: string, atual: EscopoAutorizacaoMultimodal): void {
    const t = this.tentativas.get(tentativa), recibo = t && this.recibos.get(t.recibo), agora = this.relogio()
    if (!t || !recibo || t.estado !== 'antes-do-envio' || recibo.emCurso !== tentativa || !Number.isSafeInteger(agora) || agora < recibo.expiraEm - DURACAO || agora >= recibo.expiraEm || !cobre(t.escopo, atual) || !cobre(atual, t.escopo)) throw new Error('Autorização alterada antes do envio.')
    t.estado = 'envio-possivel'
  }
  finalizar(tentativa: string, resultado: 'sucesso' | 'falha' | 'cancelar'): EstadoTentativaMultimodal {
    const t = this.tentativas.get(tentativa), recibo = t && this.recibos.get(t.recibo)
    if (!t || !recibo || recibo.emCurso !== tentativa || (t.estado !== 'antes-do-envio' && t.estado !== 'envio-possivel')) throw new Error('Tentativa indisponível.')
    const enviado = t.estado === 'envio-possivel'
    const estado: EstadoTentativaMultimodal = resultado === 'sucesso' && enviado ? 'concluida' : enviado ? 'efeito-incerto' : 'cancelada'
    if (estado === 'efeito-incerto') recibo.incerto = true
    recibo.emCurso = undefined
    this.tentativas.delete(tentativa)
    return estado
  }
}
