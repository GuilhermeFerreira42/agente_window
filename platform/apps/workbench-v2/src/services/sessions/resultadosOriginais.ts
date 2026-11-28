import type { EventoAgir } from '../../bairros/2-inteligencia/casas/agir'
import type { Attachment, ChatMessage, ResultadoOriginaisNoChat, Session } from '../../types'
import { rotuloEnvioVisao } from './envioVisao'

type Evento = Extract<EventoAgir, { type: 'originais_resultado' }>

/** O rótulo legado não pode dizer que o mesmo arquivo não foi enviado quando há recibo de original. */
export function rotuloAnexoComResultado(anexo: Attachment, mensagem: ChatMessage): string {
  const resultado = anexo.artifactId && [...(mensagem.resultadosOriginais ?? [])].reverse().find(r =>
    r.fontes.some(f => f.messageId === mensagem.id && f.artifactId === anexo.artifactId))
  const visao = anexo.artifactId && [...(mensagem.resultadosVisao ?? [])].reverse().find(r => r.fontes.some(f => f.artifactId === anexo.artifactId))
  const mediado = anexo.artifactId && mensagem.resultadosMediados?.some(r => r.representacoes.some(f => f.artifactId === anexo.artifactId))
  if (mediado) return `${anexo.estado === 'falhou' ? 'Original indisponível' : 'Armazenado'}; veja os resultados por tentativa`
  if (!resultado && !visao) return rotuloEnvioVisao(anexo)
  const salvo = anexo.estado === 'falhou' ? 'Original indisponível' : 'Armazenado'
  if (resultado && visao) return `${salvo}; veja os resultados por tentativa`
  if (!resultado && visao) {
    const fonte = visao.fontes.find(f => f.artifactId === anexo.artifactId)!
    const representacao = fonte.representacao === 'quadro' ? 'quadro selecionado próximo à metade' : fonte.representacao === 'imagem-original' ? 'imagem original' : 'imagem preparada'
    if (visao.estado === 'concluido') return `${salvo}; envio de ${representacao} ao modelo confirmado`
    if (visao.estado === 'nao-enviado') return `${salvo}; envio de ${representacao} não iniciado nesta tentativa`
    return `${salvo}; envio de ${representacao} não confirmado — o conteúdo pode ter sido transmitido`
  }
  if (!resultado) return rotuloEnvioVisao(anexo)
  if (resultado.estado === 'concluido') return `${salvo}; original enviado ao modelo nesta tentativa`
  if (resultado.estado === 'nao-enviado') return `${salvo}; original não enviado nesta tentativa`
  return `${salvo}; envio do original não confirmado — o conteúdo pode ter sido transmitido`
}

/** Atualiza a visão efêmera; o transcript server-side continua sendo autoridade no reload. */
export function aplicarResultadoOriginais(sessao: Session, chatId: string, evento: Evento): Session {
  return { ...sessao, chats: sessao.chats.map(chat => {
    if (chat.id !== chatId || chat.messages.filter(m => m.role === 'user' && m.id === evento.tarefaMessageId).length !== 1) return chat
    const fontes: ResultadoOriginaisNoChat['fontes'] = evento.fontes.map(fonte => {
      const origens = chat.messages.filter(m => m.role === 'user' && m.id === fonte.messageId)
      const anexos = origens.length === 1 ? origens[0].attachments?.filter(a => a.artifactId === fonte.artifactId) : undefined
      const anexo = anexos?.length === 1 ? anexos[0] : undefined
      return { ...fonte, nome: anexo?.name ?? 'Anexo indisponível',
        ...(fonte.formato === 'mp4' ? { audioVideo: fonte.audioVideo ?? 'nao-comprovado' as const } : {}) }
    })
    return { ...chat, messages: chat.messages.map(mensagem => {
      if (mensagem.role !== 'user' || mensagem.id !== evento.tarefaMessageId) return mensagem
      const anteriores = mensagem.resultadosOriginais ?? []
      const anterior = anteriores.find(r => r.runId === evento.runId)
      // Assim como na projeção durável, só a intenção permite iniciar o
      // recibo, e um resultado terminal precisa ter o mesmo escopo. Um frame
      // atrasado ou inconsistente não pode atribuir um envio a outros arquivos.
      if (!anterior && evento.estado !== 'envio-possivel') return mensagem
      if (anterior && (anterior.estado !== 'envio-possivel' || evento.estado === 'envio-possivel' ||
        JSON.stringify(anterior.fontes.map(({ messageId, artifactId, formato, audioVideo }) => ({ messageId, artifactId, formato, audioVideo }))) !==
          JSON.stringify(fontes.map(({ messageId, artifactId, formato, audioVideo }) => ({ messageId, artifactId, formato, audioVideo }))) ||
        anterior.destino?.providerId !== evento.destino?.providerId || anterior.destino?.modelId !== evento.destino?.modelId)) return mensagem
      const resultado: ResultadoOriginaisNoChat = { runId: evento.runId, estado: evento.estado, fontes, ...(evento.destino ? { destino: evento.destino } : {}) }
      return { ...mensagem, resultadosOriginais: [...anteriores.filter(r => r.runId !== evento.runId), resultado] }
    }) }
  }) }
}
