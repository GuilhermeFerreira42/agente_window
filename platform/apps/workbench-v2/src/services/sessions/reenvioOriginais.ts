// Proposta para originais publicados. Só o servidor decide titularidade,
// versão, capacidade e destino. O cliente não envia bytes nem reutiliza autorização.
import type { SelecaoModelo } from '../../bairros/2-inteligencia/casas/conversa'
import type { ChatMessage } from '../../types'
import { portaDialogos } from '../../shell/portaDialogos'

export interface PedidoOriginaisAgir { proposta: string }
type Escolha = PedidoOriginaisAgir | 'somente-texto' | null

/** Somente tarefas ainda sem resposta e cópias identificadas são retomáveis. */
export function podeRetomarOriginais(tarefa: ChatMessage): boolean {
  const anexos = tarefa.attachments ?? []
  return tarefa.role === 'user' && Boolean(tarefa.content.trim()) && anexos.length > 0 && anexos.length <= 2 &&
    new Set(anexos.map(a => a.artifactId)).size === anexos.length && anexos.every(a => a.kind === 'local' && a.mode !== 'reference' && a.estado === 'pronto' && idValido(a.artifactId) && /\.(wav|mp4|pdf)$/iu.test(a.name) &&
      (Boolean(tarefa.resultadosOriginais?.length) || (a.envioModelo !== 'enviado' && a.envioModelo !== 'pendente')))
}
interface Fonte { messageId: string; artifactId: string }
interface Resumo {
  proposta: string; texto: string; providerId: string; modelId: string; destino: string
  itens: { nome: string; bytes: number; formato: string; representacao: 'original'; perdas: string[]; observacoes: string[] }[]
}
const idValido = (valor: unknown): valor is string => typeof valor === 'string' && /^[\w-]{1,200}$/.test(valor)
const textoCurto = (valor: unknown): valor is string => typeof valor === 'string' && valor.trim().length > 0 && valor.length <= 2000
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
  contextoAtual: () => boolean; avisoAnterior?: string
}): Promise<Escolha> {
  const { sessionId, chatId, tarefa, selecao, contextoAtual, avisoAnterior } = entrada
  const fontes = entrada.fontes.map(({ messageId, artifactId }) => ({ messageId, artifactId }))
  if (tarefa.role !== 'user' || !tarefa.content.trim() || !fontes.length || fontes.length > 2 ||
      fontes.some(f => !idValido(f.messageId) || !idValido(f.artifactId)) ||
      new Set(fontes.map(f => f.artifactId)).size !== fontes.length || !contextoAtual()) return null
  let proposta: Resumo | undefined
  try {
    const resposta = await fetch('/api/agir/proposta-originais', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, chatId, tarefaMessageId: tarefa.id, texto: tarefa.content, modelSelection: selecao, itens: fontes }),
    })
    const corpo: unknown = resposta.ok ? await resposta.json() : undefined
    if (resumoValido(corpo, tarefa.content, fontes.length)) proposta = corpo
  } catch { /* Sem proposta válida, nunca enviar os originais. */ }
  if (!contextoAtual()) return null
  const reenvio = avisoAnterior !== undefined
  const anterior = avisoAnterior ?? 'A mensagem e os anexos já foram guardados nesta conversa. Nenhuma nova tentativa foi iniciada.'
  if (!proposta) {
    const resposta = await portaDialogos().pedir({
      mensagem: reenvio ? 'Não foi possível preparar o reenvio dos originais' : 'Não foi possível preparar o envio dos originais',
      detalhe: `${anterior} Não há plano válido para o destino atual. Nenhum arquivo será enviado. Continuar apenas com o texto não executa ferramentas neste turno.`,
      rotuloAcessivel: reenvio ? 'Reenvio de originais indisponível' : 'Envio de originais indisponível', testId: reenvio ? 'originais-reenvio-indisponivel' : 'originais-envio-indisponivel', tom: 'aviso',
      botoes: [{ id: 'cancelar', rotulo: 'Cancelar', variacao: 'primario' }, { id: 'texto', rotulo: 'Continuar com o texto', variacao: 'secundario' }],
    })
    return resposta === 'texto' && contextoAtual() ? 'somente-texto' : null
  }
  const detalhes = proposta.itens.map(i => `${i.nome} — ${i.formato.toUpperCase()}, ${i.bytes} bytes; representação: original. ${i.perdas.length ? `Perdas: ${i.perdas.join('; ')}.` : 'Sem perda de representação.'}${i.observacoes.length ? ` ${i.observacoes.join(' ')}` : ''}`).join('\n')
  const resposta = await portaDialogos().pedir({
    mensagem: reenvio ? 'Reenviar os arquivos originais ao modelo?' : 'Enviar os arquivos originais ao modelo?',
    detalhe: `${anterior}\nDestino: ${proposta.providerId} / ${proposta.modelId}; rota: ${proposta.destino}.\n${detalhes}\nOs arquivos originais serão mantidos. Esta autorização não permite executar ferramentas neste turno.`,
    rotuloAcessivel: reenvio ? 'Confirmar reenvio dos originais' : 'Confirmar envio dos originais', testId: reenvio ? 'confirmar-reenvio-originais' : 'confirmar-envio-originais', tom: 'aviso',
    botoes: [{ id: 'cancelar', rotulo: 'Cancelar', variacao: 'primario' }, { id: 'texto', rotulo: 'Continuar com o texto', variacao: 'secundario' }, { id: 'reenviar', rotulo: reenvio ? 'Reenviar originais' : 'Enviar originais', variacao: 'secundario' }],
  })
  if (!contextoAtual()) return null
  return resposta === 'reenviar' ? { proposta: proposta.proposta } : resposta === 'texto' ? 'somente-texto' : null
}

/** Chamar apenas em resposta à ação humana de regenerar uma tarefa com recibo. */
export async function escolherReenvioOriginais(entrada: {
  sessionId: string; chatId: string; tarefa: ChatMessage; selecao: SelecaoModelo
  contextoAtual: () => boolean
}): Promise<Escolha> {
  const recibo = entrada.tarefa.resultadosOriginais?.at(-1)
  if (!recibo) return null
  const avisoAnterior = recibo.estado === 'envio-possivel'
    ? 'Na tentativa anterior o conteúdo pode ter sido transmitido. Regenerar pode enviá-lo novamente.'
    : recibo.estado === 'concluido' ? 'Na tentativa anterior o original foi enviado. Regenerar enviará novamente.'
      : 'Na tentativa anterior o original não foi enviado.'
  return escolherOriginaisPublicados({ ...entrada, fontes: recibo.fontes, avisoAnterior })
}
