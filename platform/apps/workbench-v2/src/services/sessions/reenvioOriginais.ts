import { MAX_FONTES_LOTE } from '../../domain/multimodal/roteamento'
// Proposta para originais publicados. Só o servidor decide titularidade,
// versão, capacidade e destino. O cliente não envia bytes nem reutiliza autorização.
import type { SelecaoModelo } from '../../bairros/2-inteligencia/casas/conversa'
import type { ChatMessage } from '../../types'
import { portaDialogos } from '../../shell/portaDialogos'

export interface PedidoOriginaisAgir { proposta: string }
type Escolha = PedidoOriginaisAgir | 'somente-texto' | 'inspecao-mediada' | null
interface Fonte { messageId: string; artifactId: string }
const formatoDeImagem = (formato: string) => ['png', 'jpg', 'jpeg', 'webp'].includes(formato)

/** Somente tarefas ainda sem resposta e cópias identificadas são retomáveis. */
export function podeRetomarOriginais(tarefa: ChatMessage): boolean {
  if (fontesCandidatasOriginais(tarefa).length > 0) return true
  // Uma tentativa registrada pode usar fonte de mensagem anterior; não é
  // necessário nem seguro criar outro anexo na tarefa só para retomar.
  if (tarefa.role !== 'user' || !tarefa.content.trim() ||
      tarefa.content.trim().startsWith('/') || tarefa.attachments?.length) return false
  const fontes = tarefa.resultadosOriginais?.at(-1)?.fontes
  return !!fontes?.length && fontes.length <= MAX_FONTES_LOTE && fontes.every(f => idValido(f.messageId) && idValido(f.artifactId)) &&
    new Set(fontes.map(f => f.artifactId)).size === fontes.length
}

const formatoPlanejavel = /\.(wav|mp3|m4a|ogg|opus|flac|aac|mp4|pdf)$/iu

export function fontesCandidatasOriginais(tarefa: ChatMessage): Fonte[] {
  const anexos = tarefa.attachments ?? []
  if (tarefa.role !== 'user' || !tarefa.content.trim()) return []
  const temNativo = anexos.some(a => formatoPlanejavel.test(a.name))
  const fontes = anexos.flatMap(a => a.kind === 'local' && a.mode !== 'reference' && a.estado === 'pronto' && idValido(a.artifactId) &&
    (formatoPlanejavel.test(a.name) || (temNativo && /\.(png|jpe?g|webp)$/iu.test(a.name))) &&
    (Boolean(tarefa.resultadosOriginais?.length) || (a.envioModelo !== 'enviado' && a.envioModelo !== 'pendente'))
    ? [{ messageId: tarefa.id, artifactId: a.artifactId }] : [])
  return fontes.length <= 32 && new Set(fontes.map(f => f.artifactId)).size === fontes.length ? fontes : []
}
export interface FonteAnterior extends Fonte { nome: string; posicao: number; posicaoAnexo: number }

/** Apenas metadados visíveis no mesmo chat. A persistência confere titularidade depois. */
export function fontesAnterioresParaRetomada(mensagens: readonly ChatMessage[]): FonteAnterior[] {
  const tarefa = mensagens.at(-1)
  if (!tarefa || tarefa.role !== 'user' || !idValido(tarefa.id) || !tarefa.content.trim() ||
      (tarefa.attachments?.length ?? 0) > 0 || tarefa.resultadosOriginais?.length || tarefa.resultadosVisao?.length || tarefa.resultadosMediados?.length) return []
  const fontes: FonteAnterior[] = [], vistos = new Set<string>()
  for (let posicao = mensagens.length - 2; posicao >= 0 && fontes.length < 8; posicao--) {
    const mensagem = mensagens[posicao]
    if (mensagem.role !== 'user' || !idValido(mensagem.id)) continue
    const anexos = mensagem.attachments ?? []
    for (let indice = anexos.length - 1; indice >= 0; indice--) {
      if (fontes.length >= 8) break
      const anexo = anexos[indice]
      if (anexo.kind !== 'local' || anexo.mode === 'reference' || anexo.estado !== 'pronto' || !idValido(anexo.artifactId) ||
          typeof anexo.name !== 'string' || !anexo.name.trim() || anexo.name.length > 255 || !formatoPlanejavel.test(anexo.name) || vistos.has(anexo.artifactId)) continue
      vistos.add(anexo.artifactId)
      fontes.push({ messageId: mensagem.id, artifactId: anexo.artifactId, nome: anexo.name, posicao: posicao + 1, posicaoAnexo: indice + 1 })
    }
  }
  return fontes
}

/** A seleção é só intenção, não autoriza leitura ou envio. */
export async function escolherFonteAnteriorPublicada(fontes: readonly FonteAnterior[], contextoAtual: () => boolean): Promise<Fonte | null> {
  if (!fontes.length || fontes.length > 8 || !contextoAtual()) return null
  const opcoes = fontes.map(f => ({ ...f }))
  const resposta = await portaDialogos().pedir({
    mensagem: 'Qual arquivo anterior você quer tentar?', rotuloAcessivel: 'Selecionar arquivo anterior', testId: 'selecionar-fonte-anterior',
    detalhe: 'Mostramos até oito arquivos recentes desta conversa. A seleção não autoriza leitura ou envio; uma nova proposta e confirmação serão necessárias. O arquivo pode ter sido enviado antes.',
    botoes: [{ id: 'cancelar', rotulo: 'Cancelar', variacao: 'primario' },
      ...opcoes.map((f, i) => ({ id: `fonte-${i}`, rotulo: `${f.nome} (mensagem ${f.posicao}, anexo ${f.posicaoAnexo})`, variacao: 'secundario' as const }))],
  })
  if (!contextoAtual()) return null
  const indice = opcoes.findIndex((_, i) => resposta === `fonte-${i}`)
  if (indice < 0) return null
  return { messageId: opcoes[indice].messageId, artifactId: opcoes[indice].artifactId }
}

interface Resumo {
  proposta: string; texto: string; providerId: string; modelId: string; destino: string
  itens: { nome: string; bytes: number; formato: string; representacao: 'original' | 'imagem-preparada' | 'quadro' | 'amostras-video' | 'texto-pdf' | 'transcricao'; perdas: string[]; observacoes: string[] }[]
}
const idValido = (valor: unknown): valor is string => typeof valor === 'string' && /^[\w-]{1,200}$/.test(valor)
const textoCurto = (valor: unknown): valor is string => typeof valor === 'string' && valor.trim().length > 0 && valor.length <= 2000
export function indicesOriginaisPlanejados(plano: unknown, fontes: readonly { id: string; messageId?: string }[]): number[] {
  if (!plano || typeof plano !== 'object') return []
  const { itens } = plano as { itens?: { id?: unknown; messageId?: unknown; estado?: unknown; representacao?: unknown; destino?: unknown }[] }
  if (!Array.isArray(itens) || itens.length !== fontes.length || !itens.every((item, i) =>
    item?.id === fontes[i].id && item.messageId === fontes[i].messageId)) return []
  const originais = itens.filter(item => item.estado === 'comprovado' && item.representacao === 'original')
  const derivados = itens.filter(item => item.estado === 'comprovado' && (item.representacao === 'quadro' || item.representacao === 'amostras-video' || item.representacao === 'texto-pdf' || item.representacao === 'transcricao'))
  const destino = originais[0]?.destino ?? derivados[0]?.destino
  if (!textoCurto(destino) || originais.length > 2 || !originais.every(i => i.destino === destino)) return []
  const lote = itens.flatMap((item, indice) => item.estado === 'comprovado' && item.destino === destino &&
    (item.representacao === 'original' || item.representacao === 'imagem-preparada' || item.representacao === 'quadro' || item.representacao === 'amostras-video' || item.representacao === 'texto-pdf' || item.representacao === 'transcricao') ? [indice] : [])
  return lote.length <= MAX_FONTES_LOTE ? lote : []
}
/** Prévia sem autorização: indefinido indica falha, não ausência comprovada. */
export async function haOriginaisNoPlanoPublicado(entrada: {
  sessionId: string; chatId: string; tarefa: ChatMessage; selecao: SelecaoModelo; fontes: readonly Fonte[]
}): Promise<boolean | undefined> {
  if (!entrada.fontes.length) return false
  try {
    const resposta = await fetch('/api/agir/plano-publicado', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId: entrada.sessionId, chatId: entrada.chatId, tarefaMessageId: entrada.tarefa.id, modelSelection: entrada.selecao, itens: entrada.fontes }) })
    if (!resposta.ok) return undefined
    const plano: unknown = await resposta.json()
    if (!plano || typeof plano !== 'object' || !('itens' in plano) || !Array.isArray(plano.itens) || plano.itens.length !== entrada.fontes.length ||
        !plano.itens.every((item, i) => item && item.id === entrada.fontes[i].artifactId && item.messageId === entrada.fontes[i].messageId &&
          ['salvo', 'comprovado', 'anunciado', 'incompativel', 'desconhecido'].includes(item.estado) &&
          ['original', 'imagem-preparada', 'transcricao', 'quadro', 'amostras-video', 'texto-pdf', 'armazenado', 'indisponivel'].includes(item.representacao) &&
          (!['original', 'texto-pdf', 'transcricao'].includes(item.representacao) || (item.estado === 'comprovado' && textoCurto(item.destino))))) return undefined
    return indicesOriginaisPlanejados(plano, entrada.fontes.map(({ artifactId, messageId }) => ({ id: artifactId, messageId }))).length > 0
  } catch { return undefined }
}

function resumoValido(valor: unknown, texto: string, quantidade: number): valor is Resumo {
  if (!valor || typeof valor !== 'object') return false
  const p = valor as Resumo
  return idValido(p.proposta) && p.texto === texto && textoCurto(p.providerId) && textoCurto(p.modelId) && textoCurto(p.destino) &&
    Array.isArray(p.itens) && p.itens.length === quantidade && p.itens.every(i => !!i && textoCurto(i.nome) &&
      Number.isSafeInteger(i.bytes) && i.bytes > 0 &&
      ((i.representacao === 'original' && ['wav', 'mp4', 'pdf'].includes(i.formato)) ||
        (i.representacao === 'imagem-preparada' && formatoDeImagem(i.formato)) ||
        ((i.representacao === 'quadro' || i.representacao === 'amostras-video') && i.formato === 'mp4') ||
        (i.representacao === 'texto-pdf' && i.formato === 'pdf') ||
        (i.representacao === 'transcricao' && /^(wav|mp3|m4a|ogg|opus|flac|aac)$/u.test(i.formato))) &&
      Array.isArray(i.perdas) && i.perdas.every(textoCurto) && Array.isArray(i.observacoes) && i.observacoes.every(textoCurto))
}

/** Só chamar após publicar a tarefa, em resposta à intenção humana de usar os anexos. */
export async function escolherOriginaisPublicados(entrada: {
  sessionId: string; chatId: string; tarefa: ChatMessage; selecao: SelecaoModelo; fontes: readonly Fonte[]
  contextoAtual: () => boolean; avisoAnterior?: string; planejarPublicados?: boolean; permitirInspecao?: boolean; envioInicial?: boolean
}): Promise<Escolha> {
  const { sessionId, chatId, tarefa, selecao, contextoAtual, avisoAnterior } = entrada
  let fontes = entrada.fontes.map(({ messageId, artifactId }) => ({ messageId, artifactId }))
  if (tarefa.role !== 'user' || !tarefa.content.trim() || !fontes.length || fontes.length > (entrada.planejarPublicados ? 32 : MAX_FONTES_LOTE) ||
      fontes.some(f => !idValido(f.messageId) || !idValido(f.artifactId)) ||
      new Set(fontes.map(f => f.artifactId)).size !== fontes.length || !contextoAtual()) return null
  const pedido = { sessionId, chatId, tarefaMessageId: tarefa.id, modelSelection: selecao }
  let proposta: Resumo | undefined
  try {
    if (entrada.planejarPublicados) {
      const resposta = await fetch('/api/agir/plano-publicado', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...pedido, itens: fontes }) })
      const indices = indicesOriginaisPlanejados(resposta.ok ? await resposta.json() : undefined,
        fontes.map(({ artifactId, messageId }) => ({ id: artifactId, messageId })))
      fontes = indices.map(i => fontes[i])
    }
    if (fontes.length && contextoAtual()) {
      const resposta = await fetch('/api/agir/proposta-originais', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...pedido, texto: tarefa.content, itens: fontes }),
      })
      const corpo: unknown = resposta.ok ? await resposta.json() : undefined
      if (resumoValido(corpo, tarefa.content, fontes.length)) proposta = corpo
    }
  } catch { /* Sem proposta válida, nunca enviar os originais. */ }
  if (!contextoAtual()) return null
  if (entrada.envioInicial && !proposta?.itens.some(i => i.representacao === 'transcricao' || i.representacao === 'quadro' || i.representacao === 'amostras-video')) {
    return proposta ? { proposta: proposta.proposta } : 'somente-texto'
  }
  const reenvio = avisoAnterior !== undefined
  const anterior = avisoAnterior ?? 'A mensagem e os anexos já foram guardados nesta conversa. Nenhuma nova tentativa foi iniciada.'
  if (!proposta) {
    const alternativa = entrada.permitirInspecao
    const resposta = await portaDialogos().pedir({
      mensagem: reenvio ? 'Não foi possível preparar o reenvio dos originais' : 'Não foi possível preparar o envio dos originais',
      detalhe: `${anterior} Não há plano válido para enviar os originais ao destino atual. Continuar apenas com o texto não executa ferramentas neste turno.` +
        (alternativa ? ' A ferramenta de anexos exige confirmação de cada leitura ou envio.' : ' Nenhum arquivo será enviado.'),
      rotuloAcessivel: reenvio ? 'Reenvio de originais indisponível' : 'Envio de originais indisponível', testId: reenvio ? 'originais-reenvio-indisponivel' : 'originais-envio-indisponivel', tom: 'aviso',
      botoes: [{ id: 'cancelar', rotulo: 'Cancelar', variacao: 'primario' }, { id: 'texto', rotulo: 'Continuar com o texto', variacao: 'secundario' },
        ...(alternativa ? [{ id: 'inspecao', rotulo: 'Tentar ferramenta de anexos', variacao: 'secundario' as const }] : [])],
    })
    if (resposta === 'inspecao' && alternativa && contextoAtual()) return 'inspecao-mediada'
    return resposta === 'texto' && contextoAtual() ? 'somente-texto' : null
  }
  const visual = proposta.itens.some(i => i.representacao === 'imagem-preparada' || i.representacao === 'quadro' || i.representacao === 'amostras-video')
  const textoDerivado = proposta.itens.some(i => i.representacao === 'texto-pdf' || i.representacao === 'transcricao')
  const combinado = visual || textoDerivado
  const detalhes = proposta.itens.map(i => {
    const representacao = i.representacao === 'texto-pdf' ? 'texto extraído localmente do PDF, sem OCR e sem conteúdo visual; o original não será enviado.' : i.representacao === 'transcricao' ? 'transcrição local de áudio, sujeita a erros; o original não será enviado.' : i.representacao === 'amostras-video' ? 'amostras de vídeo com horários e transcrição de trechos de até doze segundos. O vídeo fica guardado. A análise cobre somente as amostras.' : i.representacao === 'quadro' ? 'quadro selecionado próximo à metade, sem áudio ou vídeo completo; não representa os trechos não amostrados.' : i.representacao === 'imagem-preparada' ? 'imagem PNG a partir do original. Pode haver conversão ou redução de detalhes.' : 'original.'
    const perdas = i.perdas.length ? ` Perdas: ${i.perdas.join('; ')}.` : i.representacao === 'original' ? ' Sem perda de representação.' : ''
    return `${i.nome} — ${i.formato.toUpperCase()}, ${i.bytes} bytes; representação: ${representacao}${perdas}${i.observacoes.length ? ` ${i.observacoes.join(' ')}` : ''}`
  }).join('\n')
  const guardados = (tarefa.attachments ?? []).filter(anexo => !fontes.some(fonte => fonte.messageId === tarefa.id && fonte.artifactId === anexo.artifactId)).map(anexo => anexo.name)
  const oferecerInspecao = entrada.permitirInspecao && guardados.length > 0
  const avisoGuardados = guardados.length ? `\nArquivos que ficarão apenas armazenados neste envio: ${guardados.join(', ')}.` : ''
  const avisoLimitesImagem = visual ? '\nOs limites de imagem aplicados são locais. O destino pode recusar o envio.' : ''
  const avisoLimitesTexto = textoDerivado ? '\nOs limites de texto aplicados são locais; o destino pode recusar o envio.' : ''
  const resposta = await portaDialogos().pedir({
    mensagem: textoDerivado ? 'Enviar o lote de anexos ao modelo?' : combinado ? 'Enviar o lote de originais e imagens ao modelo?' : reenvio ? 'Reenviar os arquivos originais ao modelo?' : 'Enviar os arquivos originais ao modelo?',
    detalhe: `${anterior}\nDestino: ${proposta.providerId} / ${proposta.modelId}; rota: ${proposta.destino}.\n${detalhes}${avisoGuardados}${avisoLimitesImagem}${avisoLimitesTexto}\nOs arquivos originais serão mantidos. Esta autorização não permite executar ferramentas neste turno.` +
      (oferecerInspecao ? '\nSe escolher a ferramenta de anexos, cada leitura e envio ainda exigirá confirmação própria.' : ''),
    rotuloAcessivel: reenvio ? 'Confirmar reenvio dos originais' : 'Confirmar envio dos originais', testId: reenvio ? 'confirmar-reenvio-originais' : 'confirmar-envio-originais', tom: 'aviso',
    botoes: [{ id: 'cancelar', rotulo: 'Cancelar', variacao: 'primario' }, { id: 'texto', rotulo: 'Continuar com o texto', variacao: 'secundario' },
      ...(oferecerInspecao ? [{ id: 'inspecao', rotulo: 'Tentar ferramenta de anexos', variacao: 'secundario' as const }] : []),
      { id: 'reenviar', rotulo: combinado ? 'Enviar lote' : reenvio ? 'Reenviar originais' : 'Enviar originais', variacao: 'secundario' }],
  })
  if (!contextoAtual()) return null
  if (resposta === 'inspecao' && oferecerInspecao) return 'inspecao-mediada'
  return resposta === 'reenviar' ? { proposta: proposta.proposta } : resposta === 'texto' ? 'somente-texto' : null
}

/** Chamar apenas em resposta à ação humana de regenerar uma tarefa com recibo. */
export async function escolherReenvioOriginais(entrada: {
  sessionId: string; chatId: string; tarefa: ChatMessage; selecao: SelecaoModelo
  contextoAtual: () => boolean; permitirInspecao?: boolean
}): Promise<Escolha> {
  const recibo = entrada.tarefa.resultadosOriginais?.at(-1)
  if (!recibo) return null
  const temDerivado = recibo.fontes.some(f => ['imagem', 'quadro', 'texto-pdf', 'transcricao'].includes(f.formato))
  const avisoAnterior = recibo.estado === 'envio-possivel'
    ? 'Na tentativa anterior o conteúdo pode ter sido transmitido. Regenerar pode enviá-lo novamente.'
    : recibo.estado === 'concluido' ? (temDerivado ? 'Na tentativa anterior o lote foi enviado. Regenerar poderá enviar conteúdo novamente.' : 'Na tentativa anterior o original foi enviado. Regenerar enviará novamente.')
      : temDerivado ? 'Na tentativa anterior o lote não foi enviado.' : 'Na tentativa anterior o original não foi enviado.'
  return escolherOriginaisPublicados({ ...entrada, fontes: recibo.fontes, avisoAnterior })
}
