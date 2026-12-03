// Decisão pura MM-I: previsão de opções para uma finalidade declarada pelo
// servidor. Não lê bytes, não consulta rede e NÃO concede autorização de envio.
import { avaliarCapacidadeEfetiva, mesmaIdentidadeMultimodal, validarRestricaoMedida } from './capacidades'
import type { EntradaAvaliacaoCapacidade, IdentidadeAlvoMultimodal, MedidaConteudo } from './contrato'

export type RepresentacaoRota = 'original' | 'imagem-preparada' | 'transcricao' | 'quadro' | 'amostras-video' | 'texto-pdf'
export type EstadoRota = 'salvo' | 'comprovado' | 'anunciado' | 'desconhecido' | 'incompativel'
export interface LimitesRota { itemBytes: number; totalBytes: number; quantidade: number; corpoBytes: number }
export interface ItemRoteamento {
  id: string; formato: string; bytes: number
  /** Medidas verificadas por representação e item; bytes usam os campos próprios. */
  medidasRepresentacao?: Partial<Record<RepresentacaoRota, readonly MedidaConteudo[]>>
}
export interface CandidatoRota {
  /** Formato da fonte e formato efetivo do transporte, não inferidos de nome. */
  formato: string
  formatoTransporte: string
  representacao: RepresentacaoRota
  /** Chave registrada pela prova, nunca construída a partir do candidato ao consumi-la. */
  vinculo: { formatoFonte: string; formatoTransporte: string; representacao: RepresentacaoRota; destino: string; operacao: string; modalidade: string; transporte: string }
  capacidade: EntradaAvaliacaoCapacidade
  /** Prazo explícito, independente da autorização do usuário. */
  expiraEm: number
  /** Destino comprovado e fixável; nunca chave, URL assinada ou credencial. */
  destino?: string
  /** A autoridade do adapter comprovou que pode fixar o destino nesta operação. */
  fixacaoComprovada: boolean
  limites: LimitesRota
  /** Orçamento conservador do derivado. Obrigatório quando há transformação. */
  bytesRepresentacao?: number
  /** Teto local da fonte antes da transformação, não é limite remoto. */
  limiteFonteBytes?: number
  minimoFonteBytes?: number
}
export interface EntradaRoteamento {
  finalidade: 'guardar' | 'analisar'
  itens: readonly ItemRoteamento[]
  alvo: IdentidadeAlvoMultimodal
  candidatos: readonly CandidatoRota[]
  agora: number
  /** Corpo já medido, sem base64; a execução ainda deve medir o JSON exato. */
  bytesCorpoSemMidia: number
}
export interface EtapaRota { operacao: 'referenciar' | 'ler' | 'transformar' | 'enviar'; representacao: string; destino?: string }
export interface PlanoItemRota {
  id: string
  estado: EstadoRota
  representacao: RepresentacaoRota | 'armazenado' | 'indisponivel'
  motivo: string
  destino?: string
  formatoTransporte?: string
  perdas: readonly string[]
  etapas: readonly EtapaRota[]
  limites?: LimitesRota
}
export interface PlanoRoteamento { itens: readonly PlanoItemRota[] }

export const MAX_FONTES_LOTE = 4
const TETO: Readonly<LimitesRota> = Object.freeze({ itemBytes: 4 * 1024 * 1024, totalBytes: 6 * 1024 * 1024, quantidade: 2, corpoBytes: 9 * 1024 * 1024 })
const MAX_PROVA_MS = 30 * 60_000
const ORDEM: readonly RepresentacaoRota[] = ['original', 'imagem-preparada', 'transcricao', 'amostras-video', 'quadro', 'texto-pdf']
const formatoModalidade: Record<string, string> = { png: 'imagem', jpeg: 'imagem', jpg: 'imagem', webp: 'imagem', wav: 'audio', mp4: 'video', pdf: 'arquivo' }
export const FORMATOS_AUDIO_LOCAL: readonly string[] = Object.freeze(['wav', 'mp3', 'm4a', 'ogg', 'opus', 'flac', 'aac'])
const faltas: Record<RepresentacaoRota, readonly string[]> = {
  original: [], 'imagem-preparada': ['imagem-pode-ser-convertida-ou-reduzida'], transcricao: ['som-original-nao-enviado', 'transcricao-pode-conter-erros'],
  quadro: ['trechos-nao-amostrados', 'audio-nao-avaliado'], 'texto-pdf': ['conteudo-visual-nao-avaliado', 'ocr-indisponivel'],
  'amostras-video': ['trechos-nao-amostrados', 'transcricao-pode-conter-erros'],
}
function inteiroSeguro(valor: number): boolean { return Number.isSafeInteger(valor) && valor >= 0 }
function limitesValidos(l: LimitesRota): boolean {
  return !!l && [l.itemBytes, l.totalBytes, l.quantidade, l.corpoBytes].every(v => inteiroSeguro(v) && v > 0)
}
function compatibilidade(c: CandidatoRota): boolean {
  if (c.representacao === 'original') return formatoModalidade[c.formato] === c.capacidade.pedido.modalidade && c.formato === c.formatoTransporte
  if (c.representacao === 'quadro' || c.representacao === 'amostras-video') return c.formato === 'mp4' && c.capacidade.pedido.modalidade === 'imagem' && c.formatoTransporte === 'png'
  if (c.representacao === 'transcricao') return FORMATOS_AUDIO_LOCAL.includes(c.formato) && c.capacidade.pedido.modalidade === 'texto' && c.formatoTransporte === 'texto'
  if (c.representacao === 'texto-pdf') return c.formato === 'pdf' && c.capacidade.pedido.modalidade === 'texto' && c.formatoTransporte === 'texto'
  return c.representacao === 'imagem-preparada' && ['png', 'jpeg', 'jpg', 'webp'].includes(c.formato) && c.capacidade.pedido.modalidade === 'imagem' && c.formatoTransporte === 'png'
}
function avaliar(c: CandidatoRota, alvo: IdentidadeAlvoMultimodal, agora: number): EstadoRota {
  if (!compatibilidade(c) || !mesmaIdentidadeMultimodal(c.capacidade.alvo, alvo)) return 'desconhecido'
  const perfil = c.capacidade.perfil
  if (!perfil || !mesmaIdentidadeMultimodal(perfil.alvo, alvo)) return 'desconhecido'
  const pedido = c.capacidade.pedido
  const v = c.vinculo
  if (!v || v.formatoFonte !== c.formato || v.formatoTransporte !== c.formatoTransporte || v.representacao !== c.representacao || v.destino !== c.destino || v.operacao !== pedido.operacao || v.modalidade !== pedido.modalidade || v.transporte !== pedido.representacao) return 'desconhecido'
  const entradas = perfil.entradas.filter(e => e.chave.operacao === pedido.operacao && e.chave.direcao === pedido.direcao && e.chave.modalidade === pedido.modalidade && e.chave.representacao === pedido.representacao)
  const evidencias = entradas.flatMap(e => e.evidencias).filter(e => mesmaIdentidadeMultimodal(e.alvo, alvo))
  const atuais = evidencias.filter(e => {
    const quando = Date.parse(e.consultadaEm)
    return e.origem === 'teste-do-adaptador' && e.revisao === alvo.apiRevision && Number.isFinite(quando) && quando <= agora && agora - quando < MAX_PROVA_MS && Number.isSafeInteger(c.expiraEm) && c.expiraEm > agora && c.expiraEm <= quando + MAX_PROVA_MS
  })
  if (atuais.some(e => e.estado === 'nao-suportada')) return 'incompativel'
  if (atuais.some(e => e.estado === 'suportada') && c.fixacaoComprovada === true && c.destino && c.destino.trim() && (!alvo.pool || alvo.pool.destinos.includes(c.destino)) && limitesValidos(c.limites)) {
    // Não deixar anúncio, nem prova antiga, virar suporte pelo avaliador MM-0.
    // Os limites são avaliados por item abaixo, com as medidas efetivas.
    const apenasProvas = { ...perfil, entradas: entradas.map(e => ({ chave: e.chave, evidencias: e.evidencias.filter(ev => atuais.includes(ev)) })) }
    const { operacao, direcao, modalidade, representacao } = c.capacidade.pedido
    const decisao = avaliarCapacidadeEfetiva({ ...c.capacidade, pedido: { operacao, direcao, modalidade, representacao }, alvo, perfil: apenasProvas })
    if (decisao.estado === 'disponivel') return 'comprovado'
    if (decisao.estado === 'indisponivel') return 'incompativel'
    return 'desconhecido'
  }
  if (evidencias.some(e => e.estado === 'suportada' && e.origem !== 'teste-do-adaptador')) return 'anunciado'
  return 'desconhecido'
}

/** Planejamento conservador e reexecutável. Não é uma autorização nem um recibo. */
export function planejarRoteamento(entrada: EntradaRoteamento): PlanoRoteamento {
  let total = 0, quantidade = 0, fontes = 0, corpo = entrada.bytesCorpoSemMidia
  let tetoTotal = TETO.totalBytes, tetoQuantidade = TETO.quantidade, tetoCorpo = TETO.corpoBytes
  let destinoDoPedido: string | undefined
  const itens = entrada.itens.map((item): PlanoItemRota => {
    const salvo: PlanoItemRota = { id: item.id, estado: 'salvo', representacao: 'armazenado', motivo: 'sem-uso-solicitado', perdas: [], etapas: [] }
    if (entrada.finalidade === 'guardar') return salvo
    const indisponivel = (estado: EstadoRota, motivo: string): PlanoItemRota => ({ id: item.id, estado, representacao: 'indisponivel', motivo, perdas: [], etapas: [] })
    if (!item.id || !inteiroSeguro(item.bytes) || !inteiroSeguro(entrada.agora) || !inteiroSeguro(corpo)) return indisponivel('desconhecido', 'metadados-invalidos')
    const candidatos = entrada.candidatos.filter(c => c.formato === item.formato).slice().sort((a, b) => ORDEM.indexOf(a.representacao) - ORDEM.indexOf(b.representacao))
    const estados = candidatos.map(c => ({ candidato: c, estado: avaliar(c, entrada.alvo, entrada.agora) }))
    let motivoLimite = ''
    for (const { candidato: c, estado } of estados) {
      if (estado !== 'comprovado') continue
      if (destinoDoPedido && c.destino !== destinoDoPedido) { motivoLimite = 'destino-diferente-no-lote'; continue }
      if (c.limiteFonteBytes !== undefined && (!Number.isSafeInteger(c.limiteFonteBytes) || c.limiteFonteBytes <= 0 || item.bytes > c.limiteFonteBytes)) { motivoLimite = 'limite-fonte'; continue }
      if (c.minimoFonteBytes !== undefined && item.bytes < c.minimoFonteBytes) continue
      const l = c.limites, bytes = c.representacao === 'original' ? item.bytes : c.bytesRepresentacao
      if (bytes === undefined || !inteiroSeguro(bytes) || (c.representacao === 'original' && c.bytesRepresentacao !== undefined && c.bytesRepresentacao !== item.bytes)) { motivoLimite = 'medida-desconhecida'; continue }
      // O perfil pode trazer restrições além do orçamento de transporte. Não
      // presumir que medidas não fornecidas foram atendidas.
      const p = c.capacidade.pedido
      const restricoes = c.capacidade.perfil!.entradas.filter(e => e.chave.operacao === p.operacao && e.chave.direcao === p.direcao && e.chave.modalidade === p.modalidade && e.chave.representacao === p.representacao).flatMap(e => e.restricoes ?? [])
      const medidas = item.medidasRepresentacao?.[c.representacao]
      if (medidas !== undefined && (!Array.isArray(medidas) || medidas.length > 2 || medidas.some(m => !m ||
          !['max-caracteres', 'max-duracao'].includes(m.medida) || !Number.isFinite(m.valor) || m.valor < 0) ||
          new Set(medidas.map(m => m.medida)).size !== medidas.length)) { motivoLimite = 'medida-desconhecida'; continue }
      if (restricoes.some(r => !validarRestricaoMedida(r).ok || (r.medida !== 'max-bytes' && !medidas?.some(m => m.medida === r.medida)))) { motivoLimite = 'medida-desconhecida'; continue }
      if (restricoes.some(r => r.medida !== 'max-bytes' && medidas!.find(m => m.medida === r.medida)!.valor > r.valorMaximo)) { motivoLimite = 'limite-individual'; continue }
      const tetoPerfil = restricoes.filter(r => r.medida === 'max-bytes').reduce((min, r) => Math.min(min, r.valorMaximo), Infinity)
      if (!Number.isFinite(tetoPerfil) && tetoPerfil !== Infinity) { motivoLimite = 'medida-desconhecida'; continue }
      const tetoItem = Math.min(TETO.itemBytes, l.itemBytes, tetoPerfil)
      if (bytes > tetoItem) { motivoLimite = 'limite-individual'; continue }
      const incorporaMidia = c.representacao !== 'transcricao' && c.representacao !== 'texto-pdf'
      const proxTotal = total + bytes, proxQuantidade = quantidade + Number(incorporaMidia)
      const proxCorpo = corpo + 4 * Math.ceil(bytes / 3)
      const novoTotal = Math.min(tetoTotal, l.totalBytes), novaQuantidade = Math.min(tetoQuantidade, l.quantidade), novoCorpo = Math.min(tetoCorpo, l.corpoBytes)
      if (fontes >= MAX_FONTES_LOTE || proxTotal > novoTotal || proxQuantidade > novaQuantidade || proxCorpo > novoCorpo) { motivoLimite = 'limite-conjunto'; continue }
      fontes++; total = proxTotal; quantidade = proxQuantidade; corpo = proxCorpo; tetoTotal = novoTotal; tetoQuantidade = novaQuantidade; tetoCorpo = novoCorpo
      destinoDoPedido = c.destino
      const etapas: EtapaRota[] = [{ operacao: 'ler', representacao: 'original' }]
      if (c.representacao !== 'original') etapas.push({ operacao: 'transformar', representacao: c.representacao })
      etapas.push({ operacao: 'enviar', representacao: c.representacao, destino: c.destino })
      return { id: item.id, estado, representacao: c.representacao, motivo: 'rota-comprovada', destino: c.destino, formatoTransporte: c.formatoTransporte, perdas: faltas[c.representacao], etapas,
        limites: { itemBytes: tetoItem, totalBytes: novoTotal, quantidade: novaQuantidade, corpoBytes: novoCorpo } }
    }
    const estado = estados.some(e => e.estado === 'anunciado') ? 'anunciado' : estados.some(e => e.estado === 'incompativel') ? 'incompativel' : 'desconhecido'
    return indisponivel(estado, motivoLimite || 'rota-nao-comprovada')
  })
  return { itens }
}
