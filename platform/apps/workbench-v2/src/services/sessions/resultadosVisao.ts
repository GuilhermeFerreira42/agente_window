import type { EventoAgir } from '../../bairros/2-inteligencia/casas/agir'
import type { ResultadoVisaoNoChat, Session } from '../../types'

type Evento = Extract<EventoAgir, { type: 'visao_resultado' }>

/** Estado transitório; após F5 a autoridade é a projeção server-side. */
export function aplicarResultadoVisao(sessao: Session, chatId: string, evento: Evento): Session {
  return { ...sessao, chats: sessao.chats.map(chat => {
    if (chat.id !== chatId || chat.messages.filter(m => m.role === 'user' && m.id === evento.tarefaMessageId).length !== 1) return chat
    return { ...chat, messages: chat.messages.map(mensagem => {
      if (mensagem.role !== 'user' || mensagem.id !== evento.tarefaMessageId) return mensagem
      const anteriores = mensagem.resultadosVisao ?? [], anterior = anteriores.find(r => r.runId === evento.runId)
      if (!anterior && evento.estado !== 'envio-possivel') return mensagem
      const fontes: ResultadoVisaoNoChat['fontes'] = evento.fontes.map(f => {
        const anexos = mensagem.attachments?.filter(a => a.artifactId === f.artifactId)
        return { ...f, nome: anexos?.length === 1 ? anexos[0].name : 'Anexo indisponível' }
      })
      if (anterior && (anterior.estado !== 'envio-possivel' || evento.estado === 'envio-possivel' ||
        JSON.stringify(anterior.fontes.map(({ artifactId, representacao }) => ({ artifactId, representacao }))) !==
          JSON.stringify(fontes.map(({ artifactId, representacao }) => ({ artifactId, representacao }))) ||
        anterior.destino?.providerId !== evento.destino?.providerId || anterior.destino?.modelId !== evento.destino?.modelId)) return mensagem
      const resultado: ResultadoVisaoNoChat = { runId: evento.runId, estado: evento.estado, fontes, ...(evento.destino ? { destino: evento.destino } : {}) }
      return { ...mensagem, resultadosVisao: [...anteriores.filter(r => r.runId !== evento.runId), resultado] }
    }) }
  }) }
}
