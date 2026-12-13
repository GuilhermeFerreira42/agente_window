import type { ControleAgir, EstadoCancelamentoAgir } from '../../bairros/2-inteligencia/casas/agir'
import { updateSessionAndChatStatus } from '../../domain/sessionState'
import type { Session } from '../../types'
import type { ExecucaoDeConversa } from './execucaoDeConversa'

/** Parada só encerra o estado após ACK; a incerteza permanece visível. */
export async function pararExecucoes(sessionId: string, portas: {
  execucaoDeConversa: Pick<ExecucaoDeConversa, 'obterControlesDaSessao' | 'temExecucao' | 'removerExecucao'>
  atualizar: (id: string, atualizar: (sessao: Session) => Session) => void
  limparTemporizadores: (sessionId: string, chatId: string) => void
  tempo: () => string
  notificar: (mensagem: string) => void
  chatId?: string
}): Promise<void> {
  // Captura snapshot dos controles no início (protege contra substituição durante a espera)
  const controles = portas.execucaoDeConversa.obterControlesDaSessao(sessionId)
  const filtrados = portas.chatId
    ? controles.filter(({ runKey }) => runKey === `${sessionId}:${portas.chatId}`)
    : controles

  if (filtrados.length === 0) return

  // Captura snapshot dos controles (chave + referência) para proteger contra substituição durante a espera
  const snapshot = filtrados.map(({ runKey, controle }) => ({ runKey, controle }))
  if (snapshot.length === 0) return

  // Dispara abortar em todos, tratando rejeição como 'pending'
  const respostas = await Promise.all(
    snapshot.map(async ({ runKey, controle }) => {
      try {
        const estado = await controle.abortar()
        return { runKey, estado }
      } catch {
        return { runKey, estado: 'pending' as EstadoCancelamentoAgir }
      }
    })
  )

  // Se QUALQUER uma ficou pending, preserva TODAS (não remove nada do mapa)
  const algumaPendente = respostas.some(r => r.estado === 'pending')
  if (algumaPendente) {
    // NÃO remove nada do mapa - apenas continua para a lógica de notificação
  } else {
    // Todas terminais: remove APENAS se o runKey JÁ não existe mais no mapa (já foi limpo por outra operação).
    // Se runKey ainda existe no mapa, assumimos que pode ser uma substituição (continuação C que substituiu B)
    // e NÃO removemos para evitar o bug onde uma continuação é removida indevidamente.
    for (const { runKey } of snapshot) {
      const estado = respostas.find(r => r.runKey === runKey)?.estado
      if (estado === 'cancelled' || estado === 'cancelled_with_effects') {
        const aindaExiste = portas.execucaoDeConversa.temExecucao(runKey)
        if (!aindaExiste) {
          // runKey já não existe no mapa (já foi removido por outra operação) → seguro remover
          portas.execucaoDeConversa.removerExecucao(runKey)
        }
        // Se aindaExiste === true, NÃO removemos para evitar remover uma continuação que substituiu a execução original.
      }
    }
  }

  const chatsCancelados = new Set(
    respostas
      .filter(item => item.estado === 'cancelled' || item.estado === 'cancelled_with_effects')
      .map(item => item.runKey.slice(sessionId.length + 1))
  )
  const chatsComEfeitosConfirmados = new Set(
    respostas
      .filter(item => item.estado === 'cancelled_with_effects')
      .map(item => item.runKey.slice(sessionId.length + 1))
  )
  const aguardandoAck = respostas.some(item => item.estado === 'pending')

  // Determina quais chats devem ser marcados como cancelados:
  // só aqueles cujo controle no snapshot AINDA é o mesmo no mapa (não foi substituído por continuação).
  const chatsCanceladosReais = new Set<string>()
  for (const { runKey, controle } of snapshot) {
    const estado = respostas.find(r => r.runKey === runKey)?.estado
    if (estado === 'cancelled' || estado === 'cancelled_with_effects') {
      const controleAtual = portas.execucaoDeConversa.obterControlesDaSessao(sessionId).find(c => c.runKey === runKey)?.controle
      if (controleAtual === controle) {
        // O controle ainda é o mesmo → não foi substituído por continuação → cancelar o chat
        chatsCanceladosReais.add(runKey.slice(sessionId.length + 1))
      }
    }
  }

  // Determina quais chats têm efeitos confirmados REAIS (não substituídos)
  const chatsComEfeitosConfirmadosReais = new Set<string>()
  for (const { runKey, controle } of snapshot) {
    const estado = respostas.find(r => r.runKey === runKey)?.estado
    if (estado === 'cancelled_with_effects') {
      const controleAtual = portas.execucaoDeConversa.obterControlesDaSessao(sessionId).find(c => c.runKey === runKey)?.controle
      if (controleAtual === controle) {
        chatsComEfeitosConfirmadosReais.add(runKey.slice(sessionId.length + 1))
      }
    }
  }

  // SEMPRE atualiza o estado do chat (status, mensagens) quando há chats REALMENTE cancelados,
  // independentemente de haver confirmação pendente ou não.
  // O retorno antecipado só acontece APÓS a atualização visual.
  if (chatsCanceladosReais.size > 0) {
    portas.atualizar(sessionId, session => {
      let next = session
      for (const chatId of chatsCanceladosReais) {
        if (next.chats.some(chat => chat.id === chatId)) next = updateSessionAndChatStatus(next, chatId, 'completed')
      }
      return {
        ...next,
        chats: next.chats.map(chat => {
          if (!chatsCanceladosReais.has(chat.id)) return chat
          return {
            ...chat,
            status: 'completed',
            messages: chat.messages.map(message => message.running ? {
              ...message,
              content: chatsComEfeitosConfirmadosReais.has(chat.id)
                ? `${message.content.trim() ? `${message.content.trim()}\n\n` : ''}Execução interrompida; alterações podem ter sido concluídas. Confira os cartões das ferramentas e as fontes antes de repetir.`
                : message.content.trim() ? message.content : 'Execução interrompida antes da resposta. Envie uma nova mensagem para continuar.',
              running: false,
              cancelled: true,
              time: portas.tempo(),
              ferramentas: message.ferramentas?.map(carta => carta.status === 'aguardando' || carta.status === 'executando'
                ? { ...carta, status: 'expirado' as const, resumo: 'A execução foi cancelada; este cartão não pode mais executar.' } : carta),
            } : message)
          }
        })
      }
    })
  }

  if (aguardandoAck) {
    portas.notificar('Parada solicitada; confirmação pendente. A execução continua ativa até o servidor confirmar.')
    return
  }

  for (const chatId of chatsCanceladosReais) portas.limparTemporizadores(sessionId, chatId)

  if (chatsComEfeitosConfirmadosReais.size > 0) portas.notificar('Execução interrompida; alterações podem ter sido concluídas. Confira os cartões e as fontes.')
  else if (chatsCanceladosReais.size > 0) portas.notificar('Execução interrompida')
}