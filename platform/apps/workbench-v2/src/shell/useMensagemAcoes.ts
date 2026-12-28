// Ações de mensagem no shell (S2 do saneamento).
// Encapsula: notificações via toast (notify injetado pelo App).
// A lógica pura de atualização de mensagens fica no domain/mensagemAcoes.ts.
// A integração com clipboard fica no ChatPanel (MessageActions/MarkdownCode).
// Este hook só mostra os toasts e delega a lógica pura ao domain.

import { useCallback } from 'react'
import type { Session, ChatCopyKind, ChatVote } from '../types'
import {
  registrarFeedback,
  relatarMensagem,
} from '../domain/mensagemAcoes'

export interface UseMensagemAcoesParams {
  /** Sessões atuais. */
  sessions: readonly Session[]
  /** Função para atualizar a sessão no estado global do App. */
  atualizarSessao: (sessionId: string, atualizar: (session: Session) => Session) => void
  /** Notificação (toast) — injetada pelo App via useTemaToast().notify. */
  notify: (mensagem: string) => void
}

export interface MensagemAcoes {
  /** Informa ao usuário que a mensagem/código foi copiada (ChatPanel já escreveu no clipboard). */
  copiarMensagem: (chatId: string, messageId: string, kind: ChatCopyKind) => void
  /** Copia todas as mensagens do chat para o clipboard e avisa. */
  copiarTodas: (sessionId: string, chatId: string) => void
  /** Copia a resposta final (última mensagem do assistente) para o clipboard e avisa. */
  copiarRespostaFinal: (sessionId: string, chatId: string, messageId: string) => void
  /** Registra feedback (útil/não útil) na mensagem. */
  feedback: (sessionId: string, chatId: string, messageId: string, vote: ChatVote) => void
  /** Marca mensagem como relatada. */
  reportar: (sessionId: string, chatId: string, messageId: string) => void
}

/**
 * Hook para ações de mensagem no shell.
 * Responsável por:
 * - Notificações via toast (notify injetado)
 * - Clipboard para "copiar tudo" e "copiar resposta final" (ChatPanel NÃO escreve nesses casos)
 * - Delegação da lógica pura de atualização para domain/mensagemAcoes
 * - feedback/report usam o callback de atualizarSessao para preservar concorrência
 */
export function useMensagemAcoes({
  sessions,
  atualizarSessao,
  notify,
}: UseMensagemAcoesParams): MensagemAcoes {
  const copiarParaClipboard = useCallback(async (texto: string) => {
    try {
      await navigator.clipboard?.writeText(texto)
    } catch {
      // Clipboard opcional em sandbox
    }
  }, [])

  // ChatPanel (MessageActions/MarkdownCode) JÁ escreve no clipboard antes de chamar onCopy.
  // Este callback SÓ mostra o toast informativo.
  const copiarMensagem = useCallback(
    (chatId: string, messageId: string, kind: ChatCopyKind) => {
      notify(kind === 'code' ? 'Código copiado' : 'Mensagem copiada')
    },
    [notify]
  )

  // ChatPanel NÃO escreve no clipboard para "copiar tudo" — delega ao hook.
  const copiarTodas = useCallback(
    async (sessionId: string, chatId: string) => {
      const session = sessions.find((s) => s.id === sessionId)
      if (!session) return
      const chat = session.chats.find((c) => c.id === chatId)
      if (!chat) return
      const texto = chat.messages
        .map((m) => m.content)
        .filter(Boolean)
        .join('\n\n')
      await copiarParaClipboard(texto)
      notify('Todas as mensagens copiadas')
    },
    [sessions, copiarParaClipboard, notify]
  )

  // ChatPanel NÃO escreve no clipboard para "copiar resposta final" — delega ao hook.
  const copiarRespostaFinal = useCallback(
    async (sessionId: string, chatId: string, messageId: string) => {
      const session = sessions.find((s) => s.id === sessionId)
      if (!session) return
      const chat = session.chats.find((c) => c.id === chatId)
      if (!chat) return
      const message = chat.messages.find((m) => m.id === messageId && m.role === 'assistant')
      if (!message) return
      await copiarParaClipboard(message.content)
      notify('Resposta final copiada')
    },
    [sessions, copiarParaClipboard, notify]
  )

  // Usa o callback de atualizarSessao para receber a sessão MAIS RECENTE
  // e preservar atualizações concorrentes (mensagens que cheguem após o render).
  const feedback = useCallback(
    (sessionId: string, chatId: string, messageId: string, vote: ChatVote) => {
      atualizarSessao(sessionId, (sessionAtual) => registrarFeedback(sessionAtual, chatId, messageId, vote))
      notify(vote === 'up' ? 'Feedback útil registrado' : 'Feedback não útil registrado')
    },
    [atualizarSessao, notify]
  )

  // Usa o callback de atualizarSessao para receber a sessão MAIS RECENTE
  // e preservar atualizações concorrentes.
  const reportar = useCallback(
    (sessionId: string, chatId: string, messageId: string) => {
      atualizarSessao(sessionId, (sessionAtual) => relatarMensagem(sessionAtual, chatId, messageId))
      // O relato é uma marcação LOCAL da mensagem (reported: true). Nada é
      // transmitido e nenhuma análise automática existe neste caminho — o
      // aviso precisa dizer isso (SPEC-APARENCIA item 6).
      notify('Relato marcado nesta conversa (sem análise automática)')
    },
    [atualizarSessao, notify]
  )

  return {
    copiarMensagem,
    copiarTodas,
    copiarRespostaFinal,
    feedback,
    reportar,
  }
}
