import type { ControleAgir } from '../../bairros/2-inteligencia/casas/agir'
import type { Session } from '../../types'

/** Porta estreita do registro — a execução continua DONA do mapa; aqui só intenção. */
export interface RegistroExecucoes {
  /** Entradas atuais cuja chave começa com o prefixo informado. */
  entradas: (prefixo: string) => Array<[chave: string, controle: ControleAgir]>
  /** Remove a chave SOMENTE se o controle registrado ainda é o informado. */
  removerSeDono: (chave: string, dono: ControleAgir) => boolean
}

/**
 * Parada só encerra o estado após ACK; a incerteza permanece visível.
 *
 * A identidade da execução rege tudo: o registro só perde o controle se ele
 * ainda é o MESMO objeto que foi solicitado a abortar (a execução nova C,
 * que reutilizou a runKey durante o cancelamento pendente de B, não perde a
 * vez por causa do ACK antigo); e os efeitos de conclusão — bolha, cartões,
 * status e timers — só valem para as bolhas que estavam running no momento
 * em que a parada foi PEDIDA. Bolhas que começaram depois pertencem a outra
 * execução e não são encerradas, concluídas nem usadas para derrubar o chat.
 */
export async function pararExecucoes(sessionId: string, portas: {
  ativas: RegistroExecucoes
  atualizar: (id: string, atualizar: (sessao: Session) => Session) => void
  limparTemporizadores: (sessionId: string, chatId: string) => void
  tempo: () => string
  notificar: (mensagem: string) => void
  chatId?: string
  /**
   * IDs das bolhas running por chat no momento do PEDIDO de parada
   * (snapshot). Ausente = trata tudo o que estava running como alvo (comportamento antigo).
   */
  emVoo?: (sessionId: string, chatId: string) => string[]
}): Promise<void> {
  const ativos = portas.ativas.entradas(`${sessionId}:`).filter(([key]) => {
    if (!portas.chatId) return true
    return key === `${sessionId}:${portas.chatId}`
  })
  if (ativos.length === 0) return
  // Snapshot ANTES de aguardar: o que estava running agora pertence a estas execuções.
  const pedidas = new Map<string, ControleAgir>(ativos)
  const emVooPorChat = new Map<string, Set<string>>()
  for (const [key] of ativos) {
    const chatId = key.slice(sessionId.length + 1)
    const ids = portas.emVoo ? portas.emVoo(sessionId, chatId) : undefined
    emVooPorChat.set(chatId, ids ? new Set(ids) : new Set<string>())
  }
  const alvoDesconhecido = (chatId: string): boolean => !portas.emVoo
  const respostas = await Promise.all(ativos.map(async ([key, controle]) => ({ key, estado: await controle.abortar() })))
  const chatsCancelados = new Set(respostas.filter(item => item.estado === 'cancelled' || item.estado === 'cancelled_with_effects').map(item => item.key.slice(sessionId.length + 1)))
  const chatsComEfeitosConfirmados = new Set(respostas.filter(item => item.estado === 'cancelled_with_effects').map(item => item.key.slice(sessionId.length + 1)))
  const aguardandoAck = respostas.some(item => item.estado === 'pending')
  for (const item of respostas) {
    if (item.estado === 'cancelled' || item.estado === 'cancelled_with_effects') {
      // Só remove do registro se o controle ainda é o que pedimos a abortar.
      portas.ativas.removerSeDono(item.key, pedidas.get(item.key)!)
    }
  }
  const chatsQueFicaramHonestos = new Set<string>()
  if (chatsCancelados.size > 0) {
    portas.atualizar(sessionId, session => {
      const chats = session.chats.map(chat => {
        if (!chatsCancelados.has(chat.id)) return chat
        const alvo = emVooPorChat.get(chat.id) ?? new Set<string>()
        const fecharTudo = alvoDesconhecido(chat.id)
        const messages = chat.messages.map(message => {
          const pertenceAoPedido = fecharTudo || alvo.has(message.id)
          if (!pertenceAoPedido || !message.running) return message
          return {
            ...message,
            content: chatsComEfeitosConfirmados.has(chat.id)
              ? `${message.content.trim() ? `${message.content.trim()}\n\n` : ''}Execução interrompida; alterações podem ter sido concluídas. Confira os cartões das ferramentas e as fontes antes de repetir.`
              : message.content.trim() ? message.content : 'Execução interrompida antes da resposta. Envie uma nova mensagem para continuar.',
            running: false, cancelled: true, time: portas.tempo(),
            ferramentas: message.ferramentas?.map(carta => carta.status === 'aguardando' || carta.status === 'executando'
              ? { ...carta, status: 'expirado' as const, resumo: 'A execução foi cancelada; este cartão não pode mais executar.' } : carta),
          }
        })
        const restante = messages.some(message => message.running)
        if (restante) chatsQueFicaramHonestos.add(chat.id)
        return { ...chat, status: restante ? 'working' as const : 'completed' as const, messages }
      })
      const sessaoTrabalhando = chats.some(chat => chat.status === 'working')
      return {
        ...fixSessionStatus(session, sessaoTrabalhando),
        chats,
      }
    })
  }
  if (aguardandoAck) {
    portas.notificar('Parada solicitada; confirmação pendente. A execução continua ativa até o servidor confirmar.')
    return
  }
  for (const chatId of chatsCancelados) {
    if (!chatsQueFicaramHonestos.has(chatId)) portas.limparTemporizadores(sessionId, chatId)
  }
  if (chatsComEfeitosConfirmados.size > 0) portas.notificar('Execução interrompida; alterações podem ter sido concluídas. Confira os cartões e as fontes.')
  else if (chatsCancelados.size > 0) portas.notificar('Execução interrompida')
}

/** Mantém a sessão marcada como working enquanto qualquer chat corre; senão, completed (comportamento anterior). */
function fixSessionStatus(session: Session, algumChatTrabalhando: boolean): Session {
  if (algumChatTrabalhando) return { ...session, status: 'working' }
  return { ...session, status: 'completed' }
}
