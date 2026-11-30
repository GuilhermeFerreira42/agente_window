import type { MensagemSimples, ModoAgir } from '../../bairros/2-inteligencia/casas/agir'
import type { SelecaoModelo } from '../../bairros/2-inteligencia/casas/conversa'
import { selecaoDoToken } from '../../domain/selecaoModelo'
import { resolveActiveChatId, updateSessionAndChatStatus } from '../../domain/sessionState'
import type { ChatMessage, Session } from '../../types'
import { escolherReenvioVisao, podeRetomarVisao, type PedidoVisaoAgir } from './envioVisao'
import { escolherFonteAnteriorPublicada, escolherOriginaisPublicados, escolherReenvioOriginais, fontesAnterioresParaRetomada, fontesCandidatasOriginais, haOriginaisNoPlanoPublicado, podeRetomarOriginais, type PedidoOriginaisAgir } from './reenvioOriginais'

interface PortasRetomada {
  obterSessao: (sessionId: string) => Session | undefined
  epoca: () => number
  contexto: () => { landing: boolean; sessaoAtiva: string; chatsAtivos: Record<string, string> }
  modeloAtual: (chave: string) => string
  modoAtual: (chave: string) => ModoAgir
  ativa: (chave: string) => boolean
  excluindo: (sessionId: string) => boolean
  pendentes: Set<string>
  sincronizarModo: (sessionId: string, chatId: string) => Promise<void>
  atualizarSessao: (sessionId: string, atualizar: (sessao: Session) => Session) => void
  historico: (mensagens: ChatMessage[]) => MensagemSimples[]
  iniciar: (entrada: { sessionId: string; chatId: string; responseId: string; historico: MensagemSimples[]; selecao: SelecaoModelo;
    opcoes: { vision?: PedidoVisaoAgir; originais?: PedidoOriginaisAgir; somenteFerramentaAnexos?: boolean; somenteGuardarAnexos?: boolean; somenteTexto?: boolean } }) => void
  tempo: () => string
  notificar: (mensagem: string) => void
}

/** Coordena decisão explícita; fonte e proposta nunca constituem autorização por si sós. */
export async function retomarAnexos(entrada: {
  sessionId: string; chatId: string; messageId: string; modo: ModoAgir; token: string; portas: PortasRetomada
}): Promise<void> {
  const { sessionId, chatId, messageId, modo, token, portas } = entrada
  const runKey = `${sessionId}:${chatId}`
  const sessao = portas.obterSessao(sessionId)
  const chat = sessao?.chats.find(c => c.id === chatId)
  const tarefa = chat?.messages.at(-1)
  if (!sessao || !chat || !tarefa || tarefa.id !== messageId || (!podeRetomarOriginais(tarefa) && !podeRetomarVisao(tarefa) && !fontesAnterioresParaRetomada(chat.messages).length) ||
      portas.pendentes.has(runKey) || portas.ativa(runKey) || portas.excluindo(sessionId)) return
  if (sessao.workspacePath && modo !== 'ask') { portas.notificar('Selecione o modo Perguntar para tentar os arquivos salvos.'); return }
  const selecao = selecaoDoToken(token)
  const assinatura = JSON.stringify({ mensagens: chat.messages, workspacePath: sessao.workspacePath, worktreePath: sessao.worktreePath, contexto: sessao.contexto })
  const epoca = portas.epoca()
  const contextoAtual = () => {
    const atual = portas.obterSessao(sessionId), conversa = atual?.chats.find(c => c.id === chatId), contexto = portas.contexto()
    return !!atual && !!conversa && !contexto.landing && portas.epoca() === epoca && contexto.sessaoAtiva === sessionId && resolveActiveChatId(atual, contexto.chatsAtivos) === chatId &&
      JSON.stringify({ mensagens: conversa.messages, workspacePath: atual.workspacePath, worktreePath: atual.worktreePath, contexto: atual.contexto }) === assinatura &&
      portas.modeloAtual(runKey) === token && portas.modoAtual(runKey) === modo && !portas.ativa(runKey)
  }
  portas.pendentes.add(runKey)
  try {
    let fontesOriginais = fontesCandidatasOriginais(tarefa)
    const temVisao = podeRetomarVisao(tarefa) && !tarefa.resultadosOriginais?.length
    const candidatosAnteriores = !fontesOriginais.length && !temVisao ? fontesAnterioresParaRetomada(chat.messages) : []
    if (candidatosAnteriores.length) {
      const fonte = await escolherFonteAnteriorPublicada(candidatosAnteriores, contextoAtual)
      if (!fonte || !contextoAtual()) return
      fontesOriginais = [fonte]
    }
    if (sessao.workspacePath) await portas.sincronizarModo(sessionId, chatId)
    const originaisNoPlano = temVisao && fontesOriginais.length
      ? await haOriginaisNoPlanoPublicado({ sessionId, chatId, tarefa, selecao, fontes: fontesOriginais }) : false
    if (!contextoAtual()) return
    // Falha da prévia não significa ausência de suporte: mantenha a via
    // conservadora de originais, que não envia sem proposta válida.
    const retomarVisao = temVisao && originaisNoPlano === false
    const escolha = retomarVisao
      ? await escolherReenvioVisao(tarefa, selecao, sessao.workspacePath ? modo : 'ask', { sessionId, chatId, contextoAtual, incluirGuardadas: true })
      : tarefa.resultadosOriginais?.length
        ? await escolherReenvioOriginais({ sessionId, chatId, tarefa, selecao, contextoAtual, permitirInspecao: true })
        : await escolherOriginaisPublicados({ sessionId, chatId, tarefa, selecao, contextoAtual,
          fontes: fontesOriginais, planejarPublicados: true, permitirInspecao: true,
          avisoAnterior: 'Esta tarefa já está salva. Uma tentativa anterior pode ter enviado texto ou outras representações; confira o histórico antes de continuar.' +
            (candidatosAnteriores.length ? ' A seleção de arquivo anterior não restringe o que a ferramenta de anexos pode solicitar; cada operação exige confirmação individual.' : '') })
    if (!escolha || !contextoAtual()) return
    const responseId = `response-${crypto.randomUUID()}`
    const resposta: ChatMessage = { id: responseId, role: 'assistant', content: '', time: portas.tempo(), model: token, running: true, inicioEm: Date.now() }
    portas.atualizarSessao(sessionId, atual => {
      const proxima = updateSessionAndChatStatus(atual, chatId, 'working')
      return { ...proxima, updated: 'agora', chats: proxima.chats.map(c => c.id === chatId ? { ...c, messages: [...c.messages, resposta] } : c) }
    })
    const vision: PedidoVisaoAgir | undefined = retomarVisao && typeof escolha === 'object' ? escolha as PedidoVisaoAgir : undefined
    const originais = !retomarVisao && typeof escolha === 'object' ? { proposta: escolha.proposta } : undefined
    portas.iniciar({ sessionId, chatId, responseId, historico: portas.historico(chat.messages), selecao,
      opcoes: vision ? { vision } : originais ? { originais } : escolha === 'inspecao-mediada' ? { somenteFerramentaAnexos: true } : { somenteGuardarAnexos: true, somenteTexto: true } })
  } catch { portas.notificar('Não foi possível preparar a tentativa. A tarefa e os anexos continuam salvos.') }
  finally { portas.pendentes.delete(runKey) }
}
