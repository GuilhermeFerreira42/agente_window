import type { EventoAgir } from '../../bairros/2-inteligencia/casas/agir'
import type { Attachment, ChatMessage, ResultadoOriginaisNoChat, Session } from '../../types'
import { rotuloEnvioVisao } from './envioVisao'

type Evento = Extract<EventoAgir, { type: 'originais_resultado' }>

export type IndicacaoTentativaHistorica = 'outra' | 'identidade-ambigua'

/** Índice de outras tarefas do mesmo chat; não representa consentimento nem prova de envio. */
export function indexarTentativasEmOutrasMensagens(mensagens: readonly ChatMessage[]): Map<string, Map<string, IndicacaoTentativaHistorica>> {
  const contagemMensagens = new Map<string, number>()
  const donos = new Map<string, string[]>()
  for (const mensagem of mensagens) {
    contagemMensagens.set(mensagem.id, (contagemMensagens.get(mensagem.id) ?? 0) + 1)
    if (mensagem.role === 'user') for (const anexo of mensagem.attachments ?? []) {
      if (!anexo.artifactId) continue
      const grupo = donos.get(anexo.artifactId) ?? []
      grupo.push(mensagem.id); donos.set(anexo.artifactId, grupo)
    }
  }
  const resultado = new Map<string, Map<string, IndicacaoTentativaHistorica>>()
  const marcar = (artifactId: string, tarefaId: string, origemExplicita?: string) => {
    const candidatos = donos.get(artifactId) ?? []
    if (origemExplicita && !candidatos.includes(origemExplicita)) return
    const ambigua = candidatos.length > 1 || (contagemMensagens.get(tarefaId) ?? 0) !== 1 ||
      candidatos.some(id => (contagemMensagens.get(id) ?? 0) !== 1)
    for (const messageId of candidatos) {
      if (!ambigua && (messageId === tarefaId || (origemExplicita && messageId !== origemExplicita))) continue
      const grupo = resultado.get(messageId) ?? new Map<string, IndicacaoTentativaHistorica>()
      if (ambigua || !grupo.has(artifactId)) grupo.set(artifactId, ambigua ? 'identidade-ambigua' : 'outra')
      resultado.set(messageId, grupo)
    }
  }
  for (const tarefa of mensagens) if (tarefa.role === 'user') {
    for (const tentativa of tarefa.resultadosOriginais ?? []) for (const fonte of tentativa.fontes) marcar(fonte.artifactId, tarefa.id, fonte.messageId)
    for (const tentativa of tarefa.resultadosMediados ?? []) for (const fonte of tentativa.representacoes) {
      if (fonte.artifactId) marcar(fonte.artifactId, tarefa.id)
    }
  }
  return resultado
}

/** O rótulo legado não pode dizer que o mesmo arquivo não foi enviado quando há recibo de original. */
export function rotuloAnexoComResultado(anexo: Attachment, mensagem: ChatMessage, tentativaEmOutraMensagem?: IndicacaoTentativaHistorica): string {
  if (tentativaEmOutraMensagem === 'identidade-ambigua') return 'Identidade ambígua — confira os resultados por tentativa antes de atribuí-los a este anexo'
  if (tentativaEmOutraMensagem === 'outra') return 'Há tentativa em outra mensagem — veja os resultados por tentativa'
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
  const formato = resultado.fontes.find(fonte => fonte.artifactId === anexo.artifactId)?.formato
  const imagem = formato === 'imagem', quadro = formato === 'quadro'
  if (formato === 'amostras-video') {
    if (resultado.estado === 'concluido') return `${salvo}; amostras do vídeo enviadas ao modelo`
    if (resultado.estado === 'nao-enviado') return `${salvo}; amostras do vídeo não enviadas`
    return `${salvo}; envio das amostras não confirmado`
  }
  const texto = formato === 'texto-pdf' ? 'texto extraído de PDF' : formato === 'transcricao' ? 'transcrição local de áudio' : undefined
  if (texto) {
    if (resultado.estado === 'concluido') return `${salvo}; ${texto} enviado ao modelo nesta tentativa`
    if (resultado.estado === 'nao-enviado') return `${salvo}; ${texto} não enviado nesta tentativa`
    return `${salvo}; envio de ${texto} não confirmado — o conteúdo pode ter sido transmitido`
  }
  if (resultado.estado === 'concluido') return quadro ? `${salvo}; quadro selecionado próximo à metade enviado ao modelo nesta tentativa` : imagem ? `${salvo}; imagem PNG enviada ao modelo nesta tentativa` : `${salvo}; original enviado ao modelo nesta tentativa`
  if (resultado.estado === 'nao-enviado') return quadro ? `${salvo}; quadro selecionado próximo à metade não enviado nesta tentativa` : imagem ? `${salvo}; imagem PNG não enviada nesta tentativa` : `${salvo}; original não enviado nesta tentativa`
  return `${salvo}; envio ${quadro ? 'do quadro' : imagem ? 'da imagem PNG' : 'do original'} não confirmado — o conteúdo pode ter sido transmitido`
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
