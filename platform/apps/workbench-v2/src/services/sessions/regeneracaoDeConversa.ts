// ============================================================================
// services/sessions/regeneracaoDeConversa.ts — T10 (final) da "Continuação do
// saneamento".
//
// A REGENERAÇÃO de uma resposta (`handleRegenerate`): assinatura de
// contexto, época de navegação, diálogo de confirmação — antes só no App.
// Aqui fica a orquestração; o App fica com a ligação (wiring) e a exibição do
// diálogo (via a porta já existente do shell, `portaDialogos`).
//
// Contrato (SPEC CONTINUACAO §T10, "Contrato"):
//  - o contexto atual é RE-LIDO após cada espera assíncrona;
//  - época de navegação, conversa, modelo, modo, histórico e destino são
//    preservados — mudança em qualquer um deles anula a tentativa;
//  - trocar de conversa durante a confirmação invalida o aceite (nenhum
//    transporte começa, nenhuma mensagem é alterada);
//  - após iniciar, trocar de conversa não desvia o resultado — a regeneração
//    pertence à conversa de origem (sessão/chat capturados na entrada);
//  - o diálogo é exibido pela camada de apresentação; este módulo só decide;
//  - o registro de regenerações pendentes é o MESMO `Set` compartilhado com o
//    `retomarAnexos` (o App o cria e injeta nas duas portas).
// ============================================================================
import type { ChatMessage, Session } from '../../types'
import type { MensagemSimples, ModoAgir } from '../../bairros/2-inteligencia/casas/agir'
import type { SelecaoModelo } from '../../bairros/2-inteligencia/casas/conversa'
import { selecaoDoToken, MODEL_AUTO } from '../../domain/selecaoModelo'
import { pedidoDeConfirmacao } from '../../domain/dialogoConfirmacao'
import { portaDialogos } from '../../shell/portaDialogos'
import { updateSessionAndChatStatus } from '../../domain/sessionState'
import { escolherReenvioVisao, type PedidoVisaoAgir } from './envioVisao'
import { escolherReenvioOriginais, type PedidoOriginaisAgir } from './reenvioOriginais'

export interface PortasRegeneracaoDeConversa {
  /** Sessão viva por id (a leitura live do App). */
  obterSessao: (sessionId: string) => Session | undefined
  /** Chat ativo da sessão, resolvido AGORA pelo resolvedor do App. */
  chatAtivo: (sessao: Session) => string | undefined
  /** Id que a hidratação acha ativa AGORA. */
  sessaoAtiva: () => string | undefined
  /** A landing está visível AGORA. */
  landingVisivel: () => boolean
  /** Época de navegação atual. */
  epoca: () => number
  /** Modelo escolhido para a chave runKey (estado do chat). */
  modeloAtual: (chave: string) => string
  /** Modo escolhido para a chave runKey (estado do chat). */
  modoAtual: (chave: string) => ModoAgir
  /** Há execução em voo para a chave runKey. */
  temExecucaoEmVoo: (chave: string) => boolean
  /** Histórico simplificado para o transporte (montarHistorico do App). */
  montarHistorico: (mensagens: ChatMessage[]) => MensagemSimples[]
  /** Atualiza a sessão (o mesmo updateSession do App). */
  atualizarSessao: (sessionId: string, atualizar: (sessao: Session) => Session) => void
  /** Cancela o timer de resposta pendente da chave (se houver). */
  limparTemporizadorPendente: (chave: string) => void
  /** Aviso para o dono (toast). */
  notificar: (mensagem: string) => void
  /** Rótulo de tempo da bolha (timeLabel do App). */
  tempo: () => string
  /** Registro compartilhado de regenerações pendentes (o mesmo do retomarAnexos). */
  pendentes: Set<string>
  /** Inicia o run no coordenador de T7 (iniciarAgirReal do App). */
  iniciarRun: (
    sessionId: string,
    chatId: string,
    responseId: string,
    historico: MensagemSimples[],
    aoConcluir: (() => void) | undefined,
    modelSelection: SelecaoModelo,
    instrucaoHumana: string | undefined,
    opcoes?: {
      modo?: ModoAgir
      permissao?: 'manual' | 'allow-all' | undefined
      sessao?: Session
      vision?: PedidoVisaoAgir
      originais?: PedidoOriginaisAgir
      somenteGuardarAnexos?: boolean
      somenteTexto?: boolean
      somenteFerramentaAnexos?: boolean
    },
  ) => void
}

export interface RegeneracaoDeConversa {
  /** Regenera `messageId` (resposta do assistente) dentro de `chatId` de `sessionId`. */
  regenerar: (sessionId: string, chatId: string, messageId: string) => Promise<void>
}

export function criarRegeneracaoDeConversa(portas: PortasRegeneracaoDeConversa): RegeneracaoDeConversa {
  const regenerar = async (sessionId: string, chatId: string, messageId: string): Promise<void> => {
    const sessaoAlvo = portas.obterSessao(sessionId)
    const targetChat = sessaoAlvo?.chats.find((chat) => chat.id === chatId)
    const original = targetChat?.messages.find((message) => message.id === messageId)
    if (!targetChat || !original || original.role !== 'assistant') return

    const anteriores = targetChat.messages.slice(0, targetChat.messages.indexOf(original))
    const historicoRegenerar = portas.montarHistorico(anteriores)
    if (historicoRegenerar.length === 0) {
      portas.notificar('Não há histórico anterior para regenerar')
      return
    }
    const runKey = `${sessionId}:${chatId}`
    if (portas.pendentes.has(runKey) || portas.temExecucaoEmVoo(runKey)) return
    portas.pendentes.add(runKey)
    try {
      const pergunta = [...anteriores].reverse().find((item) => item.role === 'user')
      const temRecibo = Boolean(pergunta?.resultadosOriginais?.length)
      const tokenModelo = portas.modeloAtual(runKey)
      const modoEscolhido = portas.modoAtual(runKey)
      const selecao = selecaoDoToken(pergunta?.attachments?.length || temRecibo || pergunta?.resultadosMediados?.length ? tokenModelo : MODEL_AUTO)
      // Enquanto aguarda o diálogo, mudanças de seleção, histórico ou conversa
      // anulam a decisão. O servidor ainda revalida publicação, destino e bytes.
      const assinatura = JSON.stringify({ mensagens: targetChat.messages, workspacePath: sessaoAlvo?.workspacePath, worktreePath: sessaoAlvo?.worktreePath, contexto: sessaoAlvo?.contexto })
      const epocaRegeneracao = portas.epoca()
      const contextoAtual = () => {
        const sessao = portas.obterSessao(sessionId)
        const chat = sessao?.chats.find((item) => item.id === chatId)
        return !portas.landingVisivel() && portas.epoca() === epocaRegeneracao && portas.sessaoAtiva() === sessionId && !!sessao && !!chat && portas.chatAtivo(sessao) === chatId &&
          JSON.stringify({ mensagens: chat.messages, workspacePath: sessao.workspacePath, worktreePath: sessao.worktreePath, contexto: sessao.contexto }) === assinatura &&
          portas.modeloAtual(runKey) === tokenModelo && portas.modoAtual(runKey) === modoEscolhido &&
          !portas.temExecucaoEmVoo(runKey)
      }
      if (pergunta?.resultadosMediados?.some((resultado) => resultado.estado !== 'nao-enviado')) {
        const incerto = pergunta.resultadosMediados.some((resultado) => resultado.estado === 'envio-possivel')
        const aceitou = await portaDialogos().confirmar(pedidoDeConfirmacao({
          texto: 'Regenerar uma tarefa que já usou anexos?',
          detalhe: `${incerto ? 'Uma tentativa anterior pode ter enviado conteúdo sem confirmação.' : 'Uma tentativa anterior enviou representações de anexos.'} Regenerar pode provocar novos envios. Cada acesso da ferramenta ainda exige sua confirmação individual.`,
          confirmar: 'Continuar regeneração', rotuloAcessivel: 'Confirmar regeneração com anexos mediados', testId: 'confirmar-reenvio-mediado',
        }))
        if (!aceitou || !contextoAtual()) return
      }
      const escolhaOriginal = temRecibo && pergunta
        ? await escolherReenvioOriginais({ sessionId, chatId, tarefa: pergunta, selecao, contextoAtual }) : undefined
      const escolha = !temRecibo && pergunta?.attachments?.length ? await escolherReenvioVisao(pergunta, selecao, modoEscolhido, { sessionId, chatId, contextoAtual }) : undefined
      if (escolhaOriginal === null || escolha === null || !contextoAtual()) return
      const originais = typeof escolhaOriginal === 'object' ? escolhaOriginal : undefined
      const vision = typeof escolha === 'object' ? escolha : undefined
      portas.limparTemporizadorPendente(runKey)
      portas.atualizarSessao(sessionId, (session) => {
        const next = updateSessionAndChatStatus(session, chatId, 'working')
        return {
          ...next,
          updated: 'agora',
          chats: next.chats.map((candidate) => candidate.id === chatId ? {
            ...candidate,
            messages: candidate.messages.map((message) => message.id === messageId ? {
              ...message,
              content: '',
              time: portas.tempo(),
              running: true, erro: false, cancelled: false,
            } : message),
          } : candidate),
        }
      })
      portas.notificar('Regenerando resposta')

      // Regenerar não renova uma autorização de acesso aos anexos guardados.
      const somenteGuardarAnexos = Boolean((pergunta?.attachments?.length || temRecibo) && !vision && !originais && escolha !== 'inspecao-mediada')
      portas.iniciarRun(sessionId, chatId, messageId, historicoRegenerar, () => portas.notificar('Resposta regenerada'), selecao, undefined, { vision, originais, somenteGuardarAnexos, somenteTexto: somenteGuardarAnexos, somenteFerramentaAnexos: escolha === 'inspecao-mediada' })
    } catch {
      portas.notificar('Não foi possível preparar a regeneração; a resposta anterior foi preservada.')
    } finally {
      portas.pendentes.delete(runKey)
    }
  }

  return { regenerar }
}
