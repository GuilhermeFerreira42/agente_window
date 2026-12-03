import { MAX_FONTES_LOTE } from '../../domain/multimodal/roteamento'
// Projeta recibos do transcript para o histórico visível, sem reidratar mídia
// no contexto do modelo e sem confiar em campos de resultado do navegador.
import { createHash } from 'node:crypto'
import type { ChatMessage, ResultadoOriginaisNoChat } from '../../types'
import type { OriginaisNoTranscript } from '../../bairros/2-inteligencia/casas/agir/server/transcript'
import type { EventoGravado } from './historicoAgir'
import { mesmaIdentidadeRecibo } from './identidadeRecibos'
import type { TranscriptEntry } from './transcripts'

const idValido = (id: unknown): id is string => typeof id === 'string' && /^[\w-]{1,200}$/.test(id)
const hashValido = (s: unknown): s is string => typeof s === 'string' && /^[a-f0-9]{64}$/.test(s)

function detalhesValidos(valor: unknown): valor is OriginaisNoTranscript {
  if (!valor || typeof valor !== 'object') return false
  const d = valor as OriginaisNoTranscript
  return idValido(d.tarefaMessageId) && hashValido(d.textoHash) && hashValido(d.destinoHash) && Array.isArray(d.fontes) &&
    d.fontes.length > 0 && d.fontes.length <= MAX_FONTES_LOTE && new Set(d.fontes.map(f => f?.artifactId)).size === d.fontes.length &&
    d.fontes.every(f => !!f && idValido(f.messageId) && idValido(f.artifactId) && hashValido(f.sha256) &&
      (f.formato === 'wav' || f.formato === 'mp4' || f.formato === 'pdf' || f.formato === 'imagem' || f.formato === 'quadro' || f.formato === 'amostras-video' || f.formato === 'texto-pdf' || f.formato === 'transcricao') &&
      (f.audioVideo === undefined || (f.formato === 'mp4' && (f.audioVideo === 'comprovado' || f.audioVideo === 'nao-comprovado'))))
}

/** Cada run começa conservador; só um evento final de mesmo escopo altera seu estado. */
export function projetarResultadosOriginais(mensagens: ChatMessage[], entradas: TranscriptEntry[], chatId: string): ChatMessage[] {
  const usuarios = new Map<string, ChatMessage[]>()
  for (const mensagem of mensagens) if (mensagem.role === 'user') {
    const grupo = usuarios.get(mensagem.id) ?? []
    grupo.push(mensagem); usuarios.set(mensagem.id, grupo)
  }
  const porRun = new Map<string, { detalhes: OriginaisNoTranscript; identidade: Pick<EventoGravado, 'escopo' | 'alvo'>; resultado: ResultadoOriginaisNoChat }>()
  const eventos = entradas.filter(e => e.type === 'agir_event' && e.chatId === chatId && Number.isSafeInteger(e.sequence) && e.sequence! > 0)
    .sort((a, b) => a.sequence! - b.sequence!)
  for (const entrada of eventos) {
    const registro = entrada.message as EventoGravado | null
    const evento = registro?.evento
    if (registro?.version !== 1 || !idValido(registro.runId) || !evento || evento.tipo !== 'originais' || !detalhesValidos(evento.detalhes)) continue
    const tarefa = usuarios.get(evento.detalhes.tarefaMessageId)
    if (tarefa?.length !== 1 || createHash('sha256').update(tarefa[0].content).digest('hex') !== evento.detalhes.textoHash) continue
    const anterior = porRun.get(registro.runId)
    if (evento.estado === 'envio-possivel' && !anterior) {
      const destino = registro.alvo && typeof registro.alvo.providerId === 'string' && typeof registro.alvo.modelId === 'string' &&
        registro.alvo.providerId.length <= 200 && registro.alvo.modelId.length <= 200
        ? { providerId: registro.alvo.providerId, modelId: registro.alvo.modelId } : undefined
      const fontes = evento.detalhes.fontes.map(f => {
        const origens = usuarios.get(f.messageId)
        const anexos = origens?.length === 1 ? origens[0].attachments?.filter(a => a.artifactId === f.artifactId) : undefined
        const anexo = anexos?.length === 1 && (!anexos[0].sha256 || anexos[0].sha256 === f.sha256) ? anexos[0] : undefined
        return { messageId: f.messageId, artifactId: f.artifactId, nome: anexo?.name ?? 'Anexo indisponível', formato: f.formato,
          ...(f.formato === 'mp4' ? { audioVideo: f.audioVideo ?? 'nao-comprovado' as const } : {}) }
      })
      porRun.set(registro.runId, { detalhes: evento.detalhes, identidade: { escopo: registro.escopo, alvo: registro.alvo }, resultado: { runId: registro.runId, estado: 'envio-possivel', fontes, ...(destino ? { destino } : {}) } })
    } else if (anterior && anterior.resultado.estado === 'envio-possivel' &&
        (evento.estado === 'concluido' || evento.estado === 'nao-enviado') && mesmaIdentidadeRecibo(anterior.identidade, registro) && JSON.stringify(anterior.detalhes) === JSON.stringify(evento.detalhes)) {
      anterior.resultado.estado = evento.estado
    }
  }
  const porTarefa = new Map<string, ResultadoOriginaisNoChat[]>()
  for (const { detalhes, resultado } of porRun.values()) {
    const lista = porTarefa.get(detalhes.tarefaMessageId) ?? []
    lista.push(resultado); porTarefa.set(detalhes.tarefaMessageId, lista)
  }
  return mensagens.map(m => {
    // Descarta resultados fornecidos em snapshots antigos ou pelo browser.
    const segura = { ...m }
    delete segura.resultadosOriginais
    const resultados = porTarefa.get(m.id)
    return resultados?.length ? { ...segura, resultadosOriginais: resultados } : segura
  })
}
