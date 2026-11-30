// Projeção de provas autenticadas do servidor para o contrato puro de plano.
// Só recebe metadados; não lê arquivos, não processa mídia e não faz rede.
import type { AlvoConversa } from '../../conversa'
import { planejarRoteamento, type CandidatoRota, type ChaveCapacidade, type IdentidadeAlvoMultimodal, type ItemRoteamento, type PlanoRoteamento, type RepresentacaoRota, type RestricaoMedida } from '../../../../../domain/multimodal'
import { avaliarAlvoVisao, identidadeVisao, type RevisoesVisao } from './capacidadeVisao'
import type { FonteVisao } from './admissaoVisao'
import type { EstadoProvaMultimodal, FormatoVerificavel } from './verificarMultimodal'
import { limiteSuperiorDuracaoWavInline } from './medirWavPcm'

const REVISOES: RevisoesVisao = { configuracao: 'provedores-v1', api: 'openai-chat-completions-v1' }
const TTL = 30 * 60_000
const QUATRO_MIB = 4 * 1024 * 1024
const LIMITES = { itemBytes: QUATRO_MIB, totalBytes: 6 * 1024 * 1024, quantidade: 2, corpoBytes: 9 * 1024 * 1024 }

function candidato(alvo: IdentidadeAlvoMultimodal, formato: string, transporte: string, representacao: RepresentacaoRota, chave: ChaveCapacidade, destino: string, consultadaEm: number, expiraEm: number, limites = LIMITES, restricoes?: readonly RestricaoMedida[]): CandidatoRota {
  return { formato, formatoTransporte: transporte, representacao, destino, fixacaoComprovada: true, expiraEm, limites,
    ...(representacao === 'original' ? {} : { bytesRepresentacao: limites.itemBytes }),
    vinculo: { formatoFonte: formato, formatoTransporte: transporte, representacao, destino, operacao: chave.operacao, modalidade: chave.modalidade, transporte: chave.representacao },
    capacidade: { alvo, pedido: chave, codec: { chave, implementado: true }, perfil: { alvo, entradas: [{ chave, ...(restricoes === undefined ? {} : { restricoes }), evidencias: [{ alvo, estado: 'suportada', origem: 'teste-do-adaptador', revisao: alvo.apiRevision, consultadaEm: new Date(consultadaEm).toISOString() }] }] } },
  }
}
export interface EntradaPlanoServidor {
  alvo: AlvoConversa
  finalidade: 'guardar' | 'analisar'
  itens: readonly ItemRoteamento[]
  agora: number
  bytesCorpoSemMidia: number
  fonteVisao: FonteVisao
  estadoProva: (alvo: AlvoConversa, formato: FormatoVerificavel) => EstadoProvaMultimodal
  /** Estado do codec local, conhecido sem abrir arquivo. */
  imagemPreparadaDisponivel: boolean
  quadroVideoDisponivel: boolean
  /** Ainda privado; só habilitar após integrar confirmação e recibos. */
  textosDerivados?: { pdf: boolean; wav: boolean }
}

/** Não autoriza ou executa: a execução deve conferir bytes, prova e versão novamente. */
export function planejarMultimodalServidor(entrada: EntradaPlanoServidor): PlanoRoteamento {
  const identidade = identidadeVisao(entrada.alvo, REVISOES)
  // Identidade desconhecida não pode receber prova emprestada; o plano de
  // armazenamento permanece válido independentemente de modelo ou rede.
  const neutro: IdentidadeAlvoMultimodal = { providerId: 'desconhecido', modelId: 'desconhecido', endpointIdentity: 'desconhecido', protocolo: 'desconhecido', apiRevision: 'desconhecido', configRevision: 'desconhecido', adapterRevision: 'desconhecido' }
  if (!identidade || entrada.finalidade === 'guardar') return planejarRoteamento({ ...entrada, alvo: identidade ?? neutro, candidatos: [] })
  const candidatos: CandidatoRota[] = []
  for (const formato of ['wav', 'mp4', 'pdf'] as const) {
    const prova = entrada.estadoProva(entrada.alvo, formato)
    if (prova.estado !== 'comprovado' || !prova.destino || !prova.limites || !Number.isSafeInteger(prova.expiraEm) || prova.expiraEm! <= entrada.agora || prova.expiraEm! > entrada.agora + TTL) continue
    // Não filtrar restrições malformadas: descartá-las ampliaria a rota.
    // Apenas a autoridade server-side pode fornecer estes valores.
    let restricoes: RestricaoMedida[] | undefined
    if (prova.restricoes !== undefined) {
      if (!Array.isArray(prova.restricoes) || prova.restricoes.length > 32) continue
      // O planejador puro valida cada elemento, recusando os inválidos;
      // jamais filtrá-los aqui, pois isso ampliaria a rota.
      restricoes = [...prova.restricoes]
    }
    const chave: ChaveCapacidade = { operacao: 'analisar-anexo', direcao: 'entrada', modalidade: formato === 'wav' ? 'audio' : formato === 'mp4' ? 'video' : 'arquivo', representacao: 'inline-base64' }
    candidatos.push(candidato(identidade, formato, formato, 'original', chave, prova.destino, prova.expiraEm! - TTL, prova.expiraEm!, prova.limites, restricoes))
  }
  // Um original efetivamente planejável ancora a identidade e a fixação do
  // deployment. Sua sonda já enviou uma pergunta textual; NÃO prova quanto
  // texto remoto é aceito. Os tetos textuais abaixo são apenas defensivos.
  if (entrada.textosDerivados) {
    const ancoras = candidatos.filter(c => entrada.itens.some(item => item.formato === c.formato &&
      planejarRoteamento({ finalidade: 'analisar', itens: [item], alvo: identidade, candidatos: [c], agora: entrada.agora,
        bytesCorpoSemMidia: entrada.bytesCorpoSemMidia }).itens[0]?.representacao === 'original'))
    const chave: ChaveCapacidade = { operacao: 'analisar-texto', direcao: 'entrada', modalidade: 'texto', representacao: 'texto' }
    for (const ancora of ancoras) {
      for (const [formato, representacao, disponivel, limiteFonteBytes] of [
        ['pdf', 'texto-pdf', entrada.textosDerivados.pdf, 8 * 1024 * 1024],
        ['wav', 'transcricao', entrada.textosDerivados.wav, 2 * 1024 * 1024],
      ] as const) {
        if (!disponivel) continue
        const derivado = candidato(identidade, formato, 'texto', representacao, chave, ancora.destino!, ancora.expiraEm - TTL, ancora.expiraEm, ancora.limites)
        // Até 16 mil unidades UTF-16 com escape JSON (6 bytes cada), mais
        // nome e rótulos; o planejador ainda aplica expansão conservadora.
        derivado.bytesRepresentacao = 100_000
        derivado.limiteFonteBytes = limiteFonteBytes
        candidatos.push(derivado)
      }
    }
  }
  const origem = entrada.fonteVisao(entrada.alvo)
  if (origem) {
    const idVisao = identidadeVisao(entrada.alvo, origem.revisoes), avaliacao = avaliarAlvoVisao(entrada.alvo, origem.revisoes, origem.prova)
    const evidencia = origem.prova.perfil.entradas.flatMap(e => e.evidencias).find(e => e.origem === 'teste-do-adaptador' && e.estado === 'suportada')
    const instante = evidencia && Date.parse(evidencia.consultadaEm)
    if (idVisao && avaliacao.estado === 'disponivel' && avaliacao.limites && instante !== undefined && Number.isFinite(instante) && instante <= entrada.agora && instante + TTL > entrada.agora) {
      const chave: ChaveCapacidade = { operacao: 'analisar-imagem', direcao: 'entrada', modalidade: 'imagem', representacao: 'inline-base64' }
      const limites = { itemBytes: avaliacao.limites.arquivoBytes, totalBytes: avaliacao.limites.conjuntoBytes, quantidade: avaliacao.limites.quantidade, corpoBytes: avaliacao.limites.corpoBytes }
      const destino = origem.destinoLiteLLM ?? `direto:${idVisao.endpointIdentity}`
      if (entrada.imagemPreparadaDisponivel) for (const formato of ['png', 'jpeg', 'jpg', 'webp']) candidatos.push(candidato(idVisao, formato, 'png', 'imagem-preparada', chave, destino, instante, instante + TTL, limites))
      if (entrada.quadroVideoDisponivel) candidatos.push(candidato(idVisao, 'mp4', 'png', 'quadro', chave, destino, instante, instante + TTL, limites))
    }
  }
  // Revisions da fonte e do serviço devem coincidir para não emprestar prova
  // entre configurações. Candidatos de outra identidade serão descartados.
  const limitesWav = candidatos.find(c => c.formato === 'wav' && c.representacao === 'original')?.capacidade.perfil?.entradas[0].restricoes
  const duracoes = limitesWav?.filter(r => r?.medida === 'max-duracao') ?? []
  const itens = duracoes.length ? entrada.itens.map((item): ItemRoteamento => {
    if (item.formato !== 'wav' || item.medidasRepresentacao?.original) return item
    const duracao = limiteSuperiorDuracaoWavInline(item.bytes)
    // Um limite superior acima do teto não prova que o arquivo o excede.
    if (duracao === null || !duracoes.every(r => duracao <= r.valorMaximo)) return item
    return { ...item, medidasRepresentacao: { ...item.medidasRepresentacao, original: [{ medida: 'max-duracao', valor: duracao }] } }
  }) : entrada.itens
  return planejarRoteamento({ finalidade: entrada.finalidade, itens, alvo: identidade, candidatos, agora: entrada.agora, bytesCorpoSemMidia: entrada.bytesCorpoSemMidia })
}
