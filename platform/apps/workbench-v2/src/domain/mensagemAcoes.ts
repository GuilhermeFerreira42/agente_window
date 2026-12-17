// Ações de mensagem (S2 do saneamento).
// Extrai do App.tsx: lógica pura de atualização de mensagens (feedback, relatório).
// A integração com clipboard e avisos fica no shell (useMensagemAcoes).
import type { Session, ChatVote } from '../types'

/**
 * Registra feedback (útil/não útil) em uma mensagem.
 * Retorna a sessão atualizada.
 */
export function registrarFeedback(
  session: Session,
  chatId: string,
  messageId: string,
  vote: ChatVote
): Session {
  const chat = session.chats.find((c) => c.id === chatId)
  if (!chat) return session
  const message = chat.messages.find((m) => m.id === messageId)
  if (!message) return session

  return {
    ...session,
    updated: 'agora',
    chats: session.chats.map((chat) =>
      chat.id === chatId
        ? {
            ...chat,
            messages: chat.messages.map((message) =>
              message.id === messageId ? { ...message, vote } : message
            ),
          }
        : chat
    ),
  }
}

/**
 * Marca uma mensagem como relatada (report).
 * Retorna a sessão atualizada.
 */
export function relatarMensagem(
  session: Session,
  chatId: string,
  messageId: string
): Session {
  const chat = session.chats.find((c) => c.id === chatId)
  if (!chat) return session
  const message = chat.messages.find((m) => m.id === messageId)
  if (!message) return session

  return {
    ...session,
    updated: 'agora',
    chats: session.chats.map((chat) =>
      chat.id === chatId
        ? {
            ...chat,
            messages: chat.messages.map((message) =>
              message.id === messageId ? { ...message, reported: true } : message
            ),
          }
        : chat
    ),
  }
}
