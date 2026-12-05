import type { ControleAgir } from '../../bairros/2-inteligencia/casas/agir'
import { updateSessionAndChatStatus } from '../../domain/sessionState'
import type { Session } from '../../types'

/** Parada só encerra o estado após ACK; a incerteza permanece visível. */
export async function pararExecucoes(sessionId: string, portas: {
  ativas: Map<string, ControleAgir>
  atualizar: (id: string, atualizar: (sessao: Session) => Session) => void
  limparTemporizadores: (sessionId: string, chatId: string) => void
  tempo: () => string
  notificar: (mensagem: string) => void
  chatId?: string
}): Promise<void> {
  const ativos = [...portas.ativas.entries()].filter(([key]) => {
    if (!portas.chatId) return key.startsWith(`${sessionId}:`)
    return key === `${sessionId}:${portas.chatId}`
  })
  if (ativos.length === 0) return
  const respostas = await Promise.all(ativos.map(async ([key, controle]) => ({ key, estado: await controle.abortar() })))
  const chatsCancelados = new Set(respostas.filter(item => item.estado === 'cancelled' || item.estado === 'cancelled_with_effects').map(item => item.key.slice(sessionId.length + 1)))
  const chatsComEfeitosConfirmados = new Set(respostas.filter(item => item.estado === 'cancelled_with_effects').map(item => item.key.slice(sessionId.length + 1)))
  const aguardandoAck = respostas.some(item => item.estado === 'pending')
  for (const item of respostas) {
    if (item.estado === 'cancelled' || item.estado === 'cancelled_with_effects') portas.ativas.delete(item.key)
  }
  if (chatsCancelados.size > 0) {
    portas.atualizar(sessionId, session => {
      let next = session
      for (const chatId of chatsCancelados) {
        if (next.chats.some(chat => chat.id === chatId)) next = updateSessionAndChatStatus(next, chatId, 'completed')
      }
      return { ...next, chats: next.chats.map(chat => {
        if (!chatsCancelados.has(chat.id)) return chat
        return { ...chat, status: 'completed', messages: chat.messages.map(message => message.running ? {
          ...message,
          content: chatsComEfeitosConfirmados.has(chat.id)
            ? `${message.content.trim() ? `${message.content.trim()}\n\n` : ''}Execução interrompida; alterações podem ter sido concluídas. Confira os cartões das ferramentas e as fontes antes de repetir.`
            : message.content.trim() ? message.content : 'Execução interrompida antes da resposta. Envie uma nova mensagem para continuar.',
          running: false, cancelled: true, time: portas.tempo(),
          ferramentas: message.ferramentas?.map(carta => carta.status === 'aguardando' || carta.status === 'executando'
            ? { ...carta, status: 'expirado' as const, resumo: 'A execução foi cancelada; este cartão não pode mais executar.' } : carta),
        } : message) }
      }) }
    })
  }
  if (aguardandoAck) {
    portas.notificar('Parada solicitada; confirmação pendente. A execução continua ativa até o servidor confirmar.')
    return
  }
  for (const chatId of chatsCancelados) portas.limparTemporizadores(sessionId, chatId)
  if (chatsComEfeitosConfirmados.size > 0) portas.notificar('Execução interrompida; alterações podem ter sido concluídas. Confira os cartões e as fontes.')
  else if (chatsCancelados.size > 0) portas.notificar('Execução interrompida')
}
