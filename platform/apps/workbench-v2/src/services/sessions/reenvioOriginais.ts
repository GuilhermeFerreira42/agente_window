// Proposta para originais publicados. Só o servidor decide titularidade,
// versão, capacidade e destino. O cliente não envia bytes nem reutiliza autorização.
import type { SelecaoModelo } from '../../bairros/2-inteligencia/casas/conversa'
import type { ChatMessage } from '../../types'
import { portaDialogos } from '../../shell/portaDialogos'

export interface PedidoOriginaisAgir { proposta: string }
type Escolha = PedidoOriginaisAgir | 'somente-texto' | 'inspecao-mediada' | null
interface Fonte { messageId: string; artifactId: string }

/** Somente tarefas ainda sem resposta e cópias identificadas são retomáveis. */
export function podeRetomarOriginais(tarefa: ChatMessage): boolean {
  return fontesCandidatasOriginais(tarefa).length > 0
}

export function fontesCandidatasOriginais(tarefa: ChatMessage): Fonte[] {
  const anexos = tarefa.attachments ?? []
  if (tarefa.role !== 'user' || !tarefa.content.trim()) return []
  const fontes = anexos.flatMap(a => a.kind === 'local' && a.mode !== 'reference' && a.estado === 'pronto' && idValido(a.artifactId) && /\.(wav|mp4|pdf)$/iu.test(a.name) &&
    (Boolean(tarefa.resultadosOriginais?.length) || (a.envioModelo !== 'enviado' && a.envioModelo !== 'pendente'))
    ? [{ messageId: tarefa.id, artifactId: a.artifactId }] : [])
  return fontes.length <= 32 && new Set(fontes.map(f => f.artifactId)).size === fontes.length ? fontes : []
}
interface Resumo {
  proposta: string; texto: string; providerId: string; modelId: string; destino: string
  itens: { nome: string; bytes: number; formato: string; representacao: 'original'; perdas: string[]; observacoes: string[] }[]
}
const idValido = (valor: unknown): valor is string => typeof valor === 'string' && /^[\w-]{1,200}$/.test(valor)
const textoCurto = (valor: unknown): valor is string => typeof valor === 'string' && valor.trim().length > 0 && valor.length <= 2000
export function indicesOriginaisPlanejados(plano: unknown, fontes: readonly { id: string; messageId?: string }[]): number[] {
  if (!plano || typeof plano !== 'object') return []
  const { itens } = plano as { itens?: { id?: unknown; messageId?: unknown; estado?: unknown; representacao?: unknown; destino?: unknown }[] }
  if (!Array.isArray(itens) || itens.length !== fontes.length || !itens.every((item, i) =>
    item?.id === fontes[i].id && item.messageId === fontes[i].messageId)) return []
  const originais = itens.flatMap((item, indice) => item.estado === 'comprovado' && item.representacao === 'original' ? [{ indice, destino: item.destino }] : [])
  const destino = originais[0]?.destino
  return textoCurto(destino) && originais.length <= 2 && originais.every(i => i.destino === destino) ? originais.map(i => i.indice) : []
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
          ['original', 'imagem-preparada', 'transcricao', 'quadro', 'texto-pdf', 'armazenado', 'indisponivel'].includes(item.representacao) &&
          (item.representacao !== 'original' || (item.estado === 'comprovado' && textoCurto(item.destino))))) return undefined
    return plano.itens.some(item => item.estado === 'comprovado' && item.representacao === 'original')
  } catch { return undefined }
}

function resumoValido(valor: unknown, texto: string, quantidade: number): valor is Resumo {
  if (!valor || typeof valor !== 'object') return false
  const p = valor as Resumo
  return idValido(p.proposta) && p.texto === texto && textoCurto(p.providerId) && textoCurto(p.modelId) && textoCurto(p.destino) &&
    Array.isArray(p.itens) && p.itens.length === quantidade && p.itens.every(i => !!i && textoCurto(i.nome) &&
      Number.isSafeInteger(i.bytes) && i.bytes > 0 && ['wav', 'mp4', 'pdf'].includes(i.formato) && i.representacao === 'original' &&
      Array.isArray(i.perdas) && i.perdas.every(textoCurto) && Array.isArray(i.observacoes) && i.observacoes.every(textoCurto))
}

/** Só chamar após publicar a tarefa, em resposta à intenção humana de usar os anexos. */
export async function escolherOriginaisPublicados(entrada: {
  sessionId: string; chatId: string; tarefa: ChatMessage; selecao: SelecaoModelo; fontes: readonly Fonte[]
  contextoAtual: () => boolean; avisoAnterior?: string; planejarPublicados?: boolean; permitirInspecao?: boolean
}): Promise<Escolha> {
  const { sessionId, chatId, tarefa, selecao, contextoAtual, avisoAnterior } = entrada
  let fontes = entrada.fontes.map(({ messageId, artifactId }) => ({ messageId, artifactId }))
  if (tarefa.role !== 'user' || !tarefa.content.trim() || !fontes.length || fontes.length > (entrada.planejarPublicados ? 32 : 2) ||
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
  const detalhes = proposta.itens.map(i => `${i.nome} — ${i.formato.toUpperCase()}, ${i.bytes} bytes; representação: original. ${i.perdas.length ? `Perdas: ${i.perdas.join('; ')}.` : 'Sem perda de representação.'}${i.observacoes.length ? ` ${i.observacoes.join(' ')}` : ''}`).join('\n')
  const guardados = (tarefa.attachments ?? []).filter(anexo => !fontes.some(fonte => fonte.messageId === tarefa.id && fonte.artifactId === anexo.artifactId)).map(anexo => anexo.name)
  const oferecerInspecao = entrada.permitirInspecao && guardados.length > 0
  const avisoGuardados = guardados.length ? `\nArquivos que ficarão apenas armazenados neste envio: ${guardados.join(', ')}.` : ''
  const resposta = await portaDialogos().pedir({
    mensagem: reenvio ? 'Reenviar os arquivos originais ao modelo?' : 'Enviar os arquivos originais ao modelo?',
    detalhe: `${anterior}\nDestino: ${proposta.providerId} / ${proposta.modelId}; rota: ${proposta.destino}.\n${detalhes}${avisoGuardados}\nOs arquivos originais serão mantidos. Esta autorização não permite executar ferramentas neste turno.` +
      (oferecerInspecao ? '\nSe escolher a ferramenta de anexos, cada leitura e envio ainda exigirá confirmação própria.' : ''),
    rotuloAcessivel: reenvio ? 'Confirmar reenvio dos originais' : 'Confirmar envio dos originais', testId: reenvio ? 'confirmar-reenvio-originais' : 'confirmar-envio-originais', tom: 'aviso',
    botoes: [{ id: 'cancelar', rotulo: 'Cancelar', variacao: 'primario' }, { id: 'texto', rotulo: 'Continuar com o texto', variacao: 'secundario' },
      ...(oferecerInspecao ? [{ id: 'inspecao', rotulo: 'Tentar ferramenta de anexos', variacao: 'secundario' as const }] : []),
      { id: 'reenviar', rotulo: reenvio ? 'Reenviar originais' : 'Enviar originais', variacao: 'secundario' }],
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
  const avisoAnterior = recibo.estado === 'envio-possivel'
    ? 'Na tentativa anterior o conteúdo pode ter sido transmitido. Regenerar pode enviá-lo novamente.'
    : recibo.estado === 'concluido' ? 'Na tentativa anterior o original foi enviado. Regenerar enviará novamente.'
      : 'Na tentativa anterior o original não foi enviado.'
  return escolherOriginaisPublicados({ ...entrada, fontes: recibo.fontes, avisoAnterior })
}
