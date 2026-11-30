// Cache efêmero de provas sintéticas. Não contém payload, URL ou credencial.
// A chave e o resultado devem vir da autoridade do servidor, nunca do browser.
import type { IdentidadeAlvoMultimodal, Modalidade, RepresentacaoMultimodal } from '../../../../../domain/multimodal'

export interface ChaveProvaMultimodal {
  alvo: IdentidadeAlvoMultimodal
  operacao: string
  modalidade: Modalidade
  representacao: RepresentacaoMultimodal
  formato: string
  destino: string
}
export type ResultadoSondaMultimodal =
  | { estado: 'comprovado'; audioVideo?: 'comprovado' | 'desconhecido'; transporteVideo?: 'file' | 'video_url' }
  | { estado: 'incompativel' }
  | { estado: 'desconhecido' }
export type ProvaMultimodal = Exclude<ResultadoSondaMultimodal, { estado: 'desconhecido' }> & { consultadaEm: number; expiraEm: number }

const TTL_MS = 30 * 60_000
const DESCONHECIDA: ResultadoSondaMultimodal = Object.freeze({ estado: 'desconhecido' })

/** Serialização inequívoca; endpoint/config devem ser identificadores opacos. */
function serializar(chave: ChaveProvaMultimodal): string {
  const a = chave.alvo
  const campos = [a.providerId, a.modelId, a.endpointIdentity, a.protocolo, a.apiRevision, a.configRevision, a.adapterRevision,
    chave.operacao, chave.modalidade, chave.representacao, chave.formato, chave.destino]
  if (campos.some(campo => typeof campo !== 'string' || !campo.trim())) throw new Error('Chave de prova incompleta.')
  const pool = a.pool
  if (pool && (!pool.revisao?.trim() || !Array.isArray(pool.destinos) || pool.destinos.some(d => typeof d !== 'string' || !d.trim()) || !pool.destinos.includes(chave.destino))) {
    throw new Error('Destino do pool não confirmado.')
  }
  return JSON.stringify([campos, pool ? [pool.revisao, [...new Set(pool.destinos)].sort()] : null])
}

/** Cache limitado por instância; relógio injetável para testes e sem TTL deslizante. */
export class CacheProvasMultimodais {
  private readonly provas = new Map<string, ProvaMultimodal>()
  private readonly pendentes = new Map<string, Promise<ResultadoSondaMultimodal>>()
  private readonly geracoes = new Map<string, number>()
  constructor(private readonly relogio: () => number = Date.now, private readonly capacidade = 128) {
    if (!Number.isSafeInteger(capacidade) || capacidade < 1) throw new Error('Capacidade de cache inválida.')
  }

  obter(chave: ChaveProvaMultimodal): ProvaMultimodal | undefined {
    const id = serializar(chave), prova = this.provas.get(id), agora = this.relogio()
    if (!prova) return undefined
    // Um relógio que voltou para antes da verificação não estende a prova.
    if (!Number.isSafeInteger(agora) || agora < prova.consultadaEm || agora >= prova.expiraEm) {
      this.provas.delete(id)
      return undefined
    }
    return { ...prova }
  }

  invalidar(chave: ChaveProvaMultimodal): void {
    const id = serializar(chave)
    this.provas.delete(id)
    if (this.pendentes.has(id)) this.geracoes.set(id, (this.geracoes.get(id) ?? 0) + 1)
  }

  /**
   * Sempre inicia uma reverificação explícita, salvo outra já em curso para a
   * mesma chave. Falha transitória não reaproveita uma prova antiga. A sonda
   * recebe fixture criado por seu adapter; nenhum arquivo de usuário entra aqui.
   */
  verificar(chave: ChaveProvaMultimodal, sonda: () => Promise<ResultadoSondaMultimodal>): Promise<ResultadoSondaMultimodal> {
    const id = serializar(chave), pendente = this.pendentes.get(id)
    if (pendente) return pendente
    this.provas.delete(id)
    const geracao = this.geracoes.get(id) ?? 0
    // Promise.resolve().then garante que a entrada pendente exista mesmo se
    // a função da sonda falhar sincronicamente.
    const promessa = Promise.resolve().then(sonda).then(resultado => {
      const agora = this.relogio()
      if ((this.geracoes.get(id) ?? 0) !== geracao || !Number.isSafeInteger(agora) || agora < 0 || agora > Number.MAX_SAFE_INTEGER - TTL_MS) return DESCONHECIDA
      if (!resultado || (resultado.estado !== 'comprovado' && resultado.estado !== 'incompativel')) return DESCONHECIDA
      if (resultado.estado === 'comprovado' && resultado.audioVideo !== undefined && resultado.audioVideo !== 'comprovado' && resultado.audioVideo !== 'desconhecido') return DESCONHECIDA
      if (resultado.estado === 'comprovado' && resultado.transporteVideo !== undefined && (chave.formato !== 'mp4' || !['file', 'video_url'].includes(resultado.transporteVideo))) return DESCONHECIDA
      const seguro: ResultadoSondaMultimodal = resultado.estado === 'incompativel' ? { estado: 'incompativel' } :
        { estado: 'comprovado', ...(resultado.audioVideo ? { audioVideo: resultado.audioVideo } : {}), ...(resultado.transporteVideo ? { transporteVideo: resultado.transporteVideo } : {}) }
      for (const [chaveAtual, prova] of this.provas) if (prova.expiraEm <= agora) this.provas.delete(chaveAtual)
      if (this.provas.size >= this.capacidade) this.provas.delete(this.provas.keys().next().value!)
      this.provas.set(id, { ...seguro, consultadaEm: agora, expiraEm: agora + TTL_MS } as ProvaMultimodal)
      return { ...seguro }
    }).catch(() => DESCONHECIDA).finally(() => {
      this.pendentes.delete(id)
      this.geracoes.delete(id)
    })
    this.pendentes.set(id, promessa)
    return promessa
  }
}
