// Projeção de provas autenticadas do servidor para o contrato puro de plano.
// Só recebe metadados; não lê arquivos, não processa mídia e não faz rede.
import type { AlvoConversa } from '../../conversa'
import { planejarRoteamento, mesmaIdentidadeMultimodal, validarRestricaoMedida, type CandidatoRota, type ChaveCapacidade, type IdentidadeAlvoMultimodal, type ItemRoteamento, type PlanoRoteamento, type RepresentacaoRota, type RestricaoMedida } from '../../../../../domain/multimodal'
import { avaliarAlvoVisao, CHAVE_VISAO, identidadeVisao, type RevisoesVisao } from './capacidadeVisao'
import type { FonteVisao } from './admissaoVisao'
import type { EstadoProvaMultimodal, FormatoVerificavel } from './verificarMultimodal'
import { ehEndpointDiretoOficial } from '../../provedores/server'
import { limiteSuperiorDuracaoWavInline } from './medirWavPcm'
import { FORMATOS_AUDIO_LOCAL, TETO_AUDIO_LOCAL_BYTES } from '../../../../../server/session-persistence/attachments/leitorAudio'
import { TETO_VIDEO_QUADRO_BYTES } from '../../../../../server/session-persistence/attachments/quadroSelecionadoVideo'
import { TETO_VIDEO_AMOSTRAS_BYTES } from '../../../../../server/session-persistence/attachments/amostrasVideo'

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
  amostrasVideoDisponiveis?: boolean
  somenteAmostrasVideo?: boolean
  somenteTextoPdf?: boolean
  /** Ainda privado; só habilitar após integrar confirmação e recibos. */
  textosDerivados?: { pdf: boolean; wav: boolean; independentes?: boolean }
  /** Substituição explícita para quem já resolveu a configuração da rota. */
  capacidadesMultimodal?: AlvoConversa['multimodal']
}

/** Só a evidência da capacidade efetivamente testada pode fornecer o prazo. */
function instanteProvaVisao(origem: NonNullable<ReturnType<FonteVisao>>, identidade: IdentidadeAlvoMultimodal | null, agora: number): number | undefined {
  if (!identidade) return undefined
  const chave = CHAVE_VISAO
  const evidencias = origem.prova.perfil.entradas.filter(e => e.chave.operacao === chave.operacao && e.chave.direcao === chave.direcao &&
    e.chave.modalidade === chave.modalidade && e.chave.representacao === chave.representacao).flatMap(e => e.evidencias)
  const validas = evidencias.filter(e => mesmaIdentidadeMultimodal(e.alvo, identidade) && e.origem === 'teste-do-adaptador' &&
    e.revisao === identidade.apiRevision && e.estado === 'suportada').map(e => Date.parse(e.consultadaEm))
    .filter(instante => Number.isSafeInteger(instante) && instante <= agora && instante + TTL > agora)
  return validas.length ? Math.max(...validas) : undefined
}

/** Não autoriza ou executa: a execução deve conferir bytes, prova e versão novamente. */
export function planejarMultimodalServidor(entrada: EntradaPlanoServidor): PlanoRoteamento {
  const identidade = identidadeVisao(entrada.alvo, REVISOES)
  // Identidade desconhecida não pode receber prova emprestada; o plano de
  // armazenamento permanece válido independentemente de modelo ou rede.
  const neutro: IdentidadeAlvoMultimodal = { providerId: 'desconhecido', modelId: 'desconhecido', endpointIdentity: 'desconhecido', protocolo: 'desconhecido', apiRevision: 'desconhecido', configRevision: 'desconhecido', adapterRevision: 'desconhecido' }
  if (!identidade || entrada.finalidade === 'guardar') return planejarRoteamento({ ...entrada, alvo: identidade ?? neutro, candidatos: [] })
  const candidatos: CandidatoRota[] = []
  const capacidades = entrada.capacidadesMultimodal ?? entrada.alvo.multimodal
  const provas = (['wav', 'mp4', 'pdf'] as const).map(formato => ({ formato, prova: entrada.estadoProva(entrada.alvo, formato) }))
  for (const { formato, prova } of provas) {
    if ((entrada.somenteAmostrasVideo && formato === 'mp4') || (entrada.somenteTextoPdf && formato === 'pdf')) continue
    if ((formato === 'wav' && capacidades?.audio === false) || (formato === 'mp4' && capacidades?.video === false)) continue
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
  const origem = capacidades?.imagem === false ? undefined : entrada.fonteVisao(entrada.alvo)
  if (origem) {
    const idVisao = identidadeVisao(entrada.alvo, origem.revisoes), avaliacao = avaliarAlvoVisao(entrada.alvo, origem.revisoes, origem.prova)
    const instante = instanteProvaVisao(origem, idVisao, entrada.agora)
    if (idVisao && avaliacao.estado === 'disponivel' && avaliacao.limites && instante !== undefined && Number.isFinite(instante) && instante <= entrada.agora && instante + TTL > entrada.agora) {
      const chave: ChaveCapacidade = { operacao: 'analisar-imagem', direcao: 'entrada', modalidade: 'imagem', representacao: 'inline-base64' }
      const loteComVideo = entrada.itens.length > 1 && entrada.itens.some(i => i.formato === 'mp4')
      const limites = { itemBytes: loteComVideo ? Math.min(avaliacao.limites.arquivoBytes, 2 * 1024 * 1024) : avaliacao.limites.arquivoBytes,
        totalBytes: avaliacao.limites.conjuntoBytes, quantidade: avaliacao.limites.quantidade, corpoBytes: avaliacao.limites.corpoBytes }
      const destino = origem.destinoLiteLLM ?? `direto:${idVisao.endpointIdentity}`
      if (entrada.imagemPreparadaDisponivel) for (const formato of ['png', 'jpeg', 'jpg', 'webp']) candidatos.push(candidato(idVisao, formato, 'png', 'imagem-preparada', chave, destino, instante, instante + TTL, limites))
      if (entrada.quadroVideoDisponivel && !entrada.somenteAmostrasVideo) candidatos.push({
        ...candidato(idVisao, 'mp4', 'png', 'quadro', chave, destino, instante, instante + TTL, limites),
        limiteFonteBytes: TETO_VIDEO_QUADRO_BYTES,
      })
      if (entrada.amostrasVideoDisponiveis) candidatos.push({
        ...candidato(idVisao, 'mp4', 'png', 'amostras-video', chave, destino, instante, instante + TTL, limites),
        ...(entrada.somenteAmostrasVideo ? {} : { minimoFonteBytes: TETO_VIDEO_QUADRO_BYTES + 1 }), limiteFonteBytes: TETO_VIDEO_AMOSTRAS_BYTES,
        bytesRepresentacao: Math.min(limites.itemBytes, 2 * 1024 * 1024),
      })
    }
  }
  // Uma sonda nativa ou visual também testa uma pergunta textual e a fixação
  // do destino. Não estabelece limites de texto; LIMITES são locais.
  if (entrada.textosDerivados) {
    const ancoras = candidatos.filter(c => c.representacao === 'original' && entrada.itens.some(item => item.formato === c.formato &&
      planejarRoteamento({ finalidade: 'analisar', itens: [item], alvo: identidade, candidatos: [c], agora: entrada.agora,
        bytesCorpoSemMidia: entrada.bytesCorpoSemMidia }).itens[0]?.representacao === 'original'))
    const alvos: { identidade: IdentidadeAlvoMultimodal; destino: string; instante: number; expiraEm: number; limites: typeof LIMITES }[] = ancoras.map(c => ({
      identidade, destino: c.destino!, instante: c.expiraEm - TTL, expiraEm: c.expiraEm, limites: c.limites,
    }))
    if (entrada.textosDerivados.independentes) {
      const oficial = ehEndpointDiretoOficial(entrada.alvo.baseUrl)
      for (const { prova } of provas) {
        if (prova.estado !== 'comprovado' || typeof prova.destino !== 'string' || !/^[\w./:@+-]{1,200}$/.test(prova.destino) ||
            (oficial ? prova.destino !== `direto:${identidade.endpointIdentity}` : prova.destino === entrada.alvo.modelId) || !Number.isSafeInteger(prova.expiraEm) ||
            prova.expiraEm! <= entrada.agora || prova.expiraEm! > entrada.agora + TTL ||
            (prova.restricoes !== undefined && (!Array.isArray(prova.restricoes) || prova.restricoes.length > 32 || prova.restricoes.some(r => !validarRestricaoMedida(r).ok)))) continue
        alvos.push({ identidade, destino: prova.destino, instante: prova.expiraEm! - TTL, expiraEm: prova.expiraEm!, limites: LIMITES })
      }
      if (origem) {
        const visual = avaliarAlvoVisao(entrada.alvo, origem.revisoes, origem.prova)
        const idVisual = identidadeVisao(entrada.alvo, origem.revisoes)
        const instante = instanteProvaVisao(origem, idVisual, entrada.agora)
        const destino = oficial && idVisual ? `direto:${idVisual.endpointIdentity}` : origem.destinoLiteLLM
        if (idVisual && visual.estado === 'disponivel' && destino && /^[\w./:@+-]{1,200}$/.test(destino) && (oficial || destino !== entrada.alvo.modelId) && instante !== undefined &&
            Number.isSafeInteger(instante) && instante <= entrada.agora && instante + TTL > entrada.agora) {
          alvos.push({ identidade: idVisual, destino, instante, expiraEm: instante + TTL, limites: LIMITES })
        }
      }
    }
    const chave: ChaveCapacidade = { operacao: 'analisar-texto', direcao: 'entrada', modalidade: 'texto', representacao: 'texto' }
    for (const atual of alvos) for (const [formato, representacao, disponivel, limiteFonteBytes] of [
      ['pdf', 'texto-pdf', entrada.textosDerivados.pdf, 8 * 1024 * 1024],
      ...FORMATOS_AUDIO_LOCAL.map(formato => [formato, 'transcricao', entrada.textosDerivados!.wav, TETO_AUDIO_LOCAL_BYTES] as const),
    ] as const) {
      if (!disponivel) continue
      const derivado = candidato(atual.identidade, formato, 'texto', representacao, chave, atual.destino, atual.instante, atual.expiraEm, atual.limites)
      // 16 mil unidades UTF-16 com escape JSON, mais nome e rótulos.
      derivado.bytesRepresentacao = 100_000
      derivado.limiteFonteBytes = limiteFonteBytes
      candidatos.push(derivado)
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
  const plano = planejarRoteamento({ finalidade: entrada.finalidade, itens, alvo: identidade, candidatos, agora: entrada.agora, bytesCorpoSemMidia: entrada.bytesCorpoSemMidia })
  return { itens: plano.itens.map((item, indice) => {
    if (item.representacao !== 'indisponivel' || item.motivo !== 'rota-nao-comprovada') return item
    const formato = itens[indice].formato
    const modalidade = FORMATOS_AUDIO_LOCAL.includes(formato) ? 'audio' : formato === 'mp4' ? 'video' : ['png', 'jpeg', 'jpg', 'webp'].includes(formato) ? 'imagem' : undefined
    return modalidade && capacidades?.[modalidade] === false
      ? { ...item, estado: 'incompativel', motivo: 'modalidade-nao-suportada' } : item
  }) }
}
