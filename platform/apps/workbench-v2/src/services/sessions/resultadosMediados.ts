import type { EventoAgir } from '../../bairros/2-inteligencia/casas/agir'
import { nomeSeguroArquivo } from '../../domain/anexosRascunho'
import type { ResultadoMediadoNoChat, Session } from '../../types'

type Evento = Extract<EventoAgir, { type: 'mediados_resultado' }>

export function rotuloRepresentacaoMediada(representacao: ResultadoMediadoNoChat['representacoes'][number]): string {
  const texto: Record<ResultadoMediadoNoChat['representacoes'][number]['representacao'], string> = {
    'lista-fontes': 'lista das fontes', 'texto-utf8': 'texto UTF-8', 'texto-pdf': 'texto extraído de PDF, sem OCR',
    'transcricao-audio': 'transcrição local de áudio, sujeita a erros', 'lista-zip': 'nomes e tamanhos dos itens do ZIP',
    'item-zip': `identificador e nome do item extraído${representacao.indice === undefined ? '' : ` (índice ${representacao.indice})`}`,
    'analise-quadro': 'texto da análise de um quadro próximo à metade, sem áudio',
    'quadro-video': 'um quadro próximo à metade, sem áudio; não representa o vídeo inteiro',
    'amostras-video': 'amostras de vídeo com horários; eventual transcrição local de áudio é texto sujeito a erros', 'indisponibilidade': 'motivo de indisponibilidade',
  }
  return `${representacao.nome}: ${texto[representacao.representacao]}`
}

/** Horários efetivos extraídos, sem interpretação ou conversão do modelo. */
export function formatarInstantesVideo(instantes: readonly number[]): string {
  return instantes.map(ms => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}`).join(', ')
}

/** Projeção efêmera: após F5 só o transcript do servidor é autoridade. */
export function aplicarResultadoMediado(sessao: Session, chatId: string, evento: Evento): Session {
  return { ...sessao, chats: sessao.chats.map(chat => {
    if (chat.id !== chatId || chat.messages.filter(m => m.role === 'user' && m.id === evento.tarefaMessageId).length !== 1) return chat
    const representacoes: ResultadoMediadoNoChat['representacoes'] = evento.representacoes.map(({ nomeFonte, ...item }) => {
      const anexos = item.artifactId ? chat.messages.flatMap(m => m.role === 'user' ? m.attachments?.filter(a => a.artifactId === item.artifactId) ?? [] : []) : []
      return { ...item, nome: item.acao === 'listar' ? 'Fontes da conversa' : typeof nomeFonte === 'string' && nomeFonte.length <= 255
        ? nomeSeguroArquivo(nomeFonte) : anexos.length === 1 ? anexos[0].name : 'Fonte salva' }
    })
    return { ...chat, messages: chat.messages.map(mensagem => {
      if (mensagem.role !== 'user' || mensagem.id !== evento.tarefaMessageId) return mensagem
      const anteriores = mensagem.resultadosMediados ?? []
      const anterior = anteriores.find(r => r.runId === evento.runId && r.tentativaId === evento.tentativaId)
      if (!anterior && evento.estado !== 'envio-possivel') return mensagem
      if (anterior && (anterior.estado !== 'envio-possivel' || evento.estado === 'envio-possivel' ||
        JSON.stringify(anterior.representacoes.map(({ acao, artifactId, indice, nome, representacao }) => ({ acao, artifactId, indice, nome, representacao }))) !==
          JSON.stringify(representacoes.map(({ acao, artifactId, indice, nome, representacao }) => ({ acao, artifactId, indice, nome, representacao }))) ||
        JSON.stringify(anterior.instantesVideoMs) !== JSON.stringify(evento.instantesVideoMs) ||
        JSON.stringify(anterior.intervalosFalaMs) !== JSON.stringify(evento.intervalosFalaMs) ||
        anterior.destino?.providerId !== evento.destino?.providerId || anterior.destino?.modelId !== evento.destino?.modelId)) return mensagem
      const resultado: ResultadoMediadoNoChat = { runId: evento.runId, tentativaId: evento.tentativaId, estado: evento.estado, representacoes, ...(evento.instantesVideoMs ? { instantesVideoMs: [...evento.instantesVideoMs] } : {}),
        ...(evento.intervalosFalaMs ? { intervalosFalaMs: evento.intervalosFalaMs.map(v => ({ ...v })) } : {}),
        ...(evento.destino ? { destino: evento.destino } : {}) }
      return { ...mensagem, resultadosMediados: [...anteriores.filter(r => r.runId !== evento.runId || r.tentativaId !== evento.tentativaId), resultado] }
    }) }
  }) }
}
