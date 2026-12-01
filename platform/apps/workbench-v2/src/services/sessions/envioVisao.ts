import type { SelecaoModelo } from '../../bairros/2-inteligencia/casas/conversa'
import type { ModoAgir } from '../../bairros/2-inteligencia/casas/agir'
import { pedidoDeConfirmacao } from '../../domain/dialogoConfirmacao'
import { pedidoEscolhaAnexos } from '../../domain/pedidosArquivo'
import { portaDialogos } from '../../shell/portaDialogos'
import type { Attachment, ChatMessage, MotivoEnvioImagem, Session } from '../../types'
import { indicesOriginaisPlanejados } from './reenvioOriginais'

export interface EscolhaVisao { proposta: string; messageId: string; indices: number[]; providerId: string; modelId: string; avisoAnterior?: string }
/** Intenção de tentar uma ferramenta não é autorização para ler ou transmitir conteúdo. */
export type EscolhaAnexos = EscolhaVisao | { originais: number[] } | { bloqueio: MotivoEnvioImagem; indices: number[] } | 'somente-texto' | 'inspecao-mediada'
export interface PedidoVisaoAgir { proposta: string; messageId: string; artifactIds: string[] }
interface Proposta { proposta: string; providerId: string; modelId: string; arquivoBytes: number; quantidade: number }

export async function vincularEnvioVisao(vision: PedidoVisaoAgir, contexto: {
  sessionId: string; chatId: string; texto: string; modelSelection: SelecaoModelo
}): Promise<boolean> {
  try {
    const resposta = await fetch('/api/agir/vision', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...contexto, vincular: vision }),
    })
    return resposta.ok && (await resposta.json())?.vinculada === true
  } catch { return false }
}

async function consultarProposta(modelSelection: SelecaoModelo, messageId: string, texto: string, verificar?: string, automatica = false): Promise<Partial<Proposta> & { verificacao?: string; automatica?: boolean; motivo?: MotivoEnvioImagem } | undefined> {
  try {
    const resposta = await fetch('/api/agir/vision', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ modelSelection, messageId, texto, verificar, ...(automatica ? { automatica: true } : {}) }),
    })
    return resposta.ok ? (await resposta.json()) ?? undefined : undefined
  } catch { return undefined }
}

// Prévia sem nomes, texto ou bytes. É só uma indicação para publicar a
// tarefa e pedir uma proposta real; nunca autoriza nem escolhe um destino.
export function textoComMidia(texto: string, anexos: readonly Attachment[]): string {
  return texto.trim() || (anexos.some(anexo => anexo.kind === 'local' && anexo.mode !== 'reference' &&
    /\.(png|jpe?g|webp|wav|mp4|pdf)$/iu.test(anexo.name)) ? 'Considere os arquivos anexados.' : '')
}

async function preverOriginais(anexos: readonly Attachment[], modelSelection: SelecaoModelo): Promise<number[]> {
  if (!anexos.some(anexo => /\.(wav|mp4|pdf)$/iu.test(anexo.name))) return []
  const candidatos = anexos.flatMap((anexo, indice) => {
    const formato = anexo.name.match(/\.([a-z0-9]{1,12})$/iu)?.[1].toLowerCase() ?? ''
    return anexo.kind === 'local' && anexo.mode !== 'reference' && ['wav', 'mp4', 'pdf', 'png', 'jpg', 'jpeg', 'webp'].includes(formato) &&
      Number.isSafeInteger(anexo.bytes) && anexo.bytes! > 0
      ? [{ indice, item: { id: `item-${indice}`, formato, bytes: anexo.bytes } }]
      : []
  })
  if (!candidatos.length || candidatos.length > 32) return []
  const itens = candidatos.map(c => c.item)
  try {
    const resposta = await fetch('/api/agir/plano-anexos', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ modelSelection, itens }) })
    if (!resposta.ok) return []
    const plano = await resposta.json()
    return indicesOriginaisPlanejados(plano, itens)
      .filter(i => !['quadro', 'transcricao'].includes(plano.itens[i].representacao))
      .map(i => candidatos[i].indice)
  } catch { return [] }
}

export async function escolherEnvioVisao(texto: string, anexos: readonly Attachment[], selecao: SelecaoModelo, _modo: ModoAgir, messageId = `message-${crypto.randomUUID()}`, reenvio = false, avisoAnterior?: string, incluirGuardadas = false, contextoAtual: () => boolean = () => true): Promise<EscolhaAnexos | null | undefined> {
  if (!contextoAtual()) return null
  if (!texto.trim() || !anexos.length) return undefined
  if (!reenvio && !texto.trim().startsWith('/')) {
    const originais = await preverOriginais(anexos, selecao)
    if (!contextoAtual()) return null
    if (originais.length) return { originais }
  }
  const candidatas = anexos.flatMap((anexo, index) =>
    anexo.mode !== 'reference' && (!reenvio || (anexo.artifactId && (incluirGuardadas ? anexo.kind === 'local' && anexo.estado === 'pronto' : anexo.envioModelo === 'pendente' || anexo.envioModelo === 'enviado'))) &&
    (reenvio ? /\.(png|jpe?g|webp|mp4)$/iu : /\.(png|jpe?g|webp)$/iu).test(anexo.name) ? [index] : [])
  let proposta = !texto.trim().startsWith('/') && candidatas.length
    ? await consultarProposta(selecao, messageId, texto.trim()) : undefined
  if (!contextoAtual()) return null
  if (!reenvio && proposta?.verificacao && proposta.automatica && !proposta.proposta) {
    proposta = await consultarProposta(selecao, messageId, texto.trim(), proposta.verificacao, true)
    if (!contextoAtual()) return null
  }
  if (reenvio && proposta?.verificacao && !proposta.proposta) {
    const acao = await portaDialogos().pedir({
      testId: 'verificar-visao', tom: 'aviso', rotuloAcessivel: 'Verificar visão do modelo',
      mensagem: 'Verificar se o modelo aceita imagens?',
      detalhe: `Destino: ${proposta.providerId} / ${proposta.modelId}. A verificação envia somente uma imagem de teste criada pelo aplicativo. Pode haver cobrança pelo provedor. Seus anexos só serão enviados após outra confirmação. Continuar com o texto não executa ferramentas neste turno.`,
      cancelar: 'Cancelar',
      botoes: [
        { id: 'cancelar', rotulo: 'Cancelar', variacao: 'primario' },
        { id: 'sem-imagem', rotulo: 'Continuar com o texto', variacao: 'secundario' },
        { id: 'verificar', rotulo: 'Verificar visão', variacao: 'secundario' },
      ],
    })
    if (!contextoAtual()) return null
    if (acao === 'sem-imagem') return 'somente-texto'
    if (acao !== 'verificar') return null
    proposta = await consultarProposta(selecao, messageId, texto.trim(), proposta.verificacao)
    if (!contextoAtual()) return null
  }
  const arquivoBytes = proposta?.arquivoBytes ?? 0
  const indices = candidatas.filter(index => (anexos[index].bytes ?? 0) <= arquivoBytes)
  if (!proposta?.proposta || !indices.length || indices.length > (proposta.quantidade ?? 0)) {
    if (!reenvio) {
      if (!candidatas.length) return undefined
      const motivo = proposta?.motivo
      const bloqueio: MotivoEnvioImagem = motivo === 'modalidade-nao-suportada' || motivo === 'capacidade-desconhecida' || motivo === 'rota-nao-comprovada' || motivo === 'limite-local'
        ? motivo : proposta?.proposta && Number.isSafeInteger(proposta.arquivoBytes) && (proposta.arquivoBytes ?? 0) > 0 && !indices.length && candidatas.every(i => Number.isSafeInteger(anexos[i].bytes) && anexos[i].bytes! > proposta!.arquivoBytes!) ? 'limite-local' : 'rota-nao-comprovada'
      return { bloqueio, indices: candidatas }
    }
    const pedido = pedidoEscolhaAnexos(anexos.map(anexo => anexo.name))
    const acao = await portaDialogos().pedir({
      ...pedido,
      mensagem: 'Como continuar com os anexos?',
      detalhe: `O envio direto dos arquivos nesta seleção não está disponível ou não foi confirmado. Arquivos: ${anexos.map(anexo => anexo.name).join(', ')}. Continuar só com o texto não executa ferramentas neste turno. Você também pode tentar somente a ferramenta de anexos neste turno; ela pode estar indisponível e cada leitura ou envio de conteúdo exige confirmação separada.`,
      botoes: [
        { id: 'cancelar', rotulo: 'Cancelar', variacao: 'primario' },
        { id: 'texto', rotulo: 'Continuar com o texto', variacao: 'secundario' },
        { id: 'mediada', rotulo: 'Tentar ferramenta de anexos', variacao: 'secundario' },
      ],
    })
    return !contextoAtual() ? null : acao === 'texto' ? 'somente-texto' : acao === 'mediada' ? 'inspecao-mediada' : null
  }

  if (!proposta.providerId || !proposta.modelId) return null
  return { proposta: proposta.proposta, messageId, indices, providerId: proposta.providerId, modelId: proposta.modelId, ...(avisoAnterior ? { avisoAnterior } : {}) }
}

/** Chamar somente depois de vincular a proposta à publicação efetiva. */
export async function confirmarEnvioVisao(escolha: EscolhaVisao, anexos: readonly Attachment[]): Promise<boolean> {
  const { indices, providerId, modelId, avisoAnterior } = escolha
  if (!indices.length || indices.some(index => !Number.isSafeInteger(index) || !anexos[index])) return false
  const imagens = indices.filter(index => !/\.mp4$/iu.test(anexos[index].name)).map(index => anexos[index].name)
  const videos = indices.filter(index => /\.mp4$/iu.test(anexos[index].name)).map(index => anexos[index].name)
  const guardadas = anexos.filter((_, index) => !indices.includes(index)).map(anexo => anexo.name)
  const temVideo = videos.length > 0
  const aceitou = await portaDialogos().confirmar(pedidoDeConfirmacao({
    texto: temVideo ? 'Enviar imagens e quadro selecionado de vídeo ao modelo?' : 'Enviar imagens ao modelo?',
    detalhe: (avisoAnterior ? `${avisoAnterior} ` : '') + `Destino: ${providerId} / ${modelId}.`
      + (imagens.length ? ` Imagens: ${imagens.join(', ')}. Se compatível, será enviado o original; caso contrário, uma cópia pode ser convertida ou reduzida, com possível perda de detalhes.` : '')
      + (temVideo ? ` Vídeos: ${videos.join(', ')}. Será extraído localmente e enviado somente um quadro selecionado próximo à metade de cada vídeo; nenhum áudio ou vídeo completo será enviado. Esse quadro não representa os trechos não amostrados. Requer decodificador local e MP4 MPEG-4 ou H.264 compatível.` : '')
      + ' Os limites de imagem aplicados são locais; os limites do destino não foram comprovados e o envio pode ser recusado. Os originais serão mantidos.'
      + (guardadas.length ? ` Estes arquivos ficarão apenas armazenados: ${guardadas.join(', ')}.` : ''),
    confirmar: temVideo ? 'Enviar quadros e texto' : 'Enviar imagens e texto', rotuloAcessivel: temVideo ? 'Confirmar envio de quadros' : 'Confirmar envio de imagens', testId: 'confirmar-envio-visao',
  }))
  return aceitou
}

/** Somente cópias publicadas de uma tarefa explícita podem ser retomadas. */
export function podeRetomarVisao(mensagem: ChatMessage): boolean {
  if (mensagem.role !== 'user' || !mensagem.content.trim()) return false
  const fontes = mensagem.attachments?.filter(anexo => anexo.kind === 'local' && anexo.mode !== 'reference' && anexo.estado === 'pronto' &&
    anexo.artifactId && /\.(png|jpe?g|webp|mp4)$/iu.test(anexo.name)) ?? []
  return fontes.length > 0 && fontes.length <= 2 && new Set(fontes.map(f => f.artifactId)).size === fontes.length
}

export async function escolherReenvioVisao(mensagem: ChatMessage | undefined, selecao: SelecaoModelo, modo: ModoAgir, contexto: { sessionId: string; chatId: string; contextoAtual: () => boolean; incluirGuardadas?: boolean }): Promise<PedidoVisaoAgir | 'somente-texto' | 'inspecao-mediada' | null | undefined> {
  if (!mensagem?.attachments?.some(anexo => anexo.artifactId && (contexto.incluirGuardadas || anexo.envioModelo === 'pendente' || anexo.envioModelo === 'enviado') && /\.(png|jpe?g|webp|mp4)$/iu.test(anexo.name) && anexo.mode !== 'reference')) return undefined
  const anteriores = mensagem.resultadosVisao ?? []
  const houveIncerteza = mensagem.attachments.some(anexo => {
    if (!anexo.artifactId || !/\.(png|jpe?g|webp|mp4)$/iu.test(anexo.name) || (anexo.envioModelo !== 'pendente' && anexo.envioModelo !== 'enviado')) return false
    const recibo = [...anteriores].reverse().find(r => r.fontes.some(f => f.artifactId === anexo.artifactId))
    return recibo ? recibo.estado === 'envio-possivel' : anexo.envioModelo === 'pendente'
  })
  const aviso = houveIncerteza ? 'Na tentativa anterior o conteúdo pode ter sido transmitido; esta tentativa pode enviá-lo novamente.'
    : 'Uma tentativa anterior pode ter enviado conteúdo; esta tentativa pode enviá-lo novamente.'
  const escolha = await escolherEnvioVisao(mensagem.content, mensagem.attachments, selecao, modo, mensagem.id, true, aviso, contexto.incluirGuardadas, contexto.contextoAtual)
  if (typeof escolha !== 'object' || escolha === null) return escolha
  if (!('proposta' in escolha) || !contexto.contextoAtual()) return null
  const pedido = { proposta: escolha.proposta, messageId: mensagem.id, artifactIds: escolha.indices.map(index => mensagem.attachments![index].artifactId!) }
  if (!await vincularEnvioVisao(pedido, { sessionId: contexto.sessionId, chatId: contexto.chatId, texto: mensagem.content, modelSelection: selecao }) || !contexto.contextoAtual()) return null
  return await confirmarEnvioVisao(escolha, mensagem.attachments) && contexto.contextoAtual() ? pedido : null
}

export function rotuloEnvioVisao(anexo: Attachment): string {
  const indisponivel = anexo.estado === 'falhou' || (!anexo.artifactId && (!anexo.estado || anexo.estado === 'legado'))
  const estado = indisponivel ? 'Original indisponível' : 'Armazenado'
  if (anexo.envioModelo === 'enviado' && /\.mp4$/iu.test(anexo.name)) return indisponivel ? 'Original indisponível; quadro selecionado próximo à metade enviado ao modelo' : 'Armazenado; quadro selecionado próximo à metade enviado ao modelo'
  if (anexo.envioModelo === 'enviado') return indisponivel ? 'Original indisponível; enviado ao modelo' : 'Armazenado e enviado ao modelo'
  if (anexo.envioModelo === 'pendente') return `${estado}; envio ao modelo não confirmado — o conteúdo pode ter sido transmitido`
  if (!anexo.artifactId && (!anexo.estado || anexo.estado === 'legado')) return `${estado}; envio ao modelo não registrado`
  if (!indisponivel && anexo.motivoEnvioImagem === 'modalidade-nao-suportada') return 'Arquivo salvo. O modelo selecionado declara que não aceita imagens; a imagem não foi enviada.'
  if (!indisponivel && anexo.motivoEnvioImagem === 'capacidade-desconhecida') return 'Arquivo salvo. A capacidade de imagem não foi declarada; a imagem não foi enviada.'
  if (!indisponivel && anexo.motivoEnvioImagem === 'rota-nao-comprovada') return 'Arquivo salvo. A rota de imagem não foi comprovada; a imagem não foi enviada.'
  if (!indisponivel && anexo.motivoEnvioImagem === 'limite-local') return 'Arquivo salvo. A imagem excede o limite local de envio; a imagem não foi enviada.'
  if (!indisponivel && /\.(png|jpe?g|webp|wav|mp4|pdf)$/iu.test(anexo.name)) return 'Arquivo salvo. Envio ao modelo não registrado nesta mensagem.'
  return `${estado}; não enviado ao modelo`
}

export function marcarVisaoAceita(sessao: Session, chatId: string, evento: { messageId: string; artifactIds: string[] }): Session {
  return { ...sessao, chats: sessao.chats.map(chat => chat.id !== chatId ? chat : {
    ...chat, messages: chat.messages.map(msg => msg.id !== evento.messageId ? msg : {
      ...msg, attachments: msg.attachments?.map(anexo => (anexo.envioModelo === 'pendente' || anexo.envioModelo === 'excluido-sem-codec') && anexo.artifactId && evento.artifactIds.includes(anexo.artifactId)
        ? { ...anexo, envioModelo: 'enviado' } : anexo),
    }),
  }) }
}
