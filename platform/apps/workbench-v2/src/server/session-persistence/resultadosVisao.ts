// Recibos de visão são projetados apenas do transcript do servidor. Não
// restauram bytes nem confiam em resultados enviados pelo navegador.
import { createHash } from 'node:crypto'
import type { ChatMessage, ResultadoVisaoNoChat } from '../../types'
import type { VisaoNoTranscript } from '../../bairros/2-inteligencia/casas/agir/server/transcript'
import type { EventoGravado } from './historicoAgir'
import { mesmaIdentidadeRecibo } from './identidadeRecibos'
import type { TranscriptEntry } from './transcripts'

const idValido = (id: unknown): id is string => typeof id === 'string' && /^[\w-]{1,200}$/.test(id)
const hashValido = (hash: unknown): hash is string => typeof hash === 'string' && /^[a-f0-9]{64}$/.test(hash)
function detalhesValidos(valor: unknown): valor is VisaoNoTranscript {
  if (!valor || typeof valor !== 'object') return false
  const d = valor as VisaoNoTranscript
  return idValido(d.tarefaMessageId) && hashValido(d.textoHash) && hashValido(d.destinoHash) && Array.isArray(d.fontes) &&
    d.fontes.length > 0 && d.fontes.length <= 2 && new Set(d.fontes.map(f => f?.artifactId)).size === d.fontes.length &&
    d.fontes.every(f => !!f && idValido(f.artifactId) && hashValido(f.sha256) && (f.representacao === 'imagem-original' || f.representacao === 'imagem-preparada' || f.representacao === 'quadro'))
}

export function projetarResultadosVisao(mensagens: ChatMessage[], entradas: TranscriptEntry[], chatId: string): ChatMessage[] {
  const usuarios = new Map<string, ChatMessage[]>()
  for (const m of mensagens) if (m.role === 'user') usuarios.set(m.id, [...(usuarios.get(m.id) ?? []), m])
  const porRun = new Map<string, { detalhes: VisaoNoTranscript; identidade: Pick<EventoGravado, 'escopo' | 'alvo'>; resultado: ResultadoVisaoNoChat }>()
  const eventos = entradas.filter(e => e.type === 'agir_event' && e.chatId === chatId && Number.isSafeInteger(e.sequence) && e.sequence! > 0)
    .sort((a, b) => a.sequence! - b.sequence!)
  for (const entrada of eventos) {
    const registro = entrada.message as EventoGravado | null
    const evento = registro?.evento
    if (registro?.version !== 1 || !idValido(registro.runId) || !evento || evento.tipo !== 'visao' || !detalhesValidos(evento.detalhes)) continue
    const tarefa = usuarios.get(evento.detalhes.tarefaMessageId)
    if (tarefa?.length !== 1 || createHash('sha256').update(tarefa[0].content).digest('hex') !== evento.detalhes.textoHash) continue
    const anterior = porRun.get(registro.runId)
    if (evento.estado === 'envio-possivel' && !anterior) {
      const destino = registro.alvo && typeof registro.alvo.providerId === 'string' && typeof registro.alvo.modelId === 'string' &&
        registro.alvo.providerId.length <= 200 && registro.alvo.modelId.length <= 200 ? { providerId: registro.alvo.providerId, modelId: registro.alvo.modelId } : undefined
      const fontes = evento.detalhes.fontes.map(f => {
        const anexos = tarefa[0].attachments?.filter(a => a.artifactId === f.artifactId)
        const anexo = anexos?.length === 1 && (!anexos[0].sha256 || anexos[0].sha256 === f.sha256) ? anexos[0] : undefined
        return { artifactId: f.artifactId, nome: anexo?.name ?? 'Anexo indisponível', representacao: f.representacao }
      })
      porRun.set(registro.runId, { detalhes: evento.detalhes, identidade: { escopo: registro.escopo, alvo: registro.alvo }, resultado: { runId: registro.runId, estado: 'envio-possivel', fontes, ...(destino ? { destino } : {}) } })
    } else if (anterior && anterior.resultado.estado === 'envio-possivel' && (evento.estado === 'concluido' || evento.estado === 'nao-enviado') &&
      mesmaIdentidadeRecibo(anterior.identidade, registro) && JSON.stringify(anterior.detalhes) === JSON.stringify(evento.detalhes)) anterior.resultado.estado = evento.estado
  }
  const porTarefa = new Map<string, ResultadoVisaoNoChat[]>()
  for (const { detalhes, resultado } of porRun.values()) porTarefa.set(detalhes.tarefaMessageId, [...(porTarefa.get(detalhes.tarefaMessageId) ?? []), resultado])
  return mensagens.map(m => {
    const segura = { ...m }; delete segura.resultadosVisao
    const resultados = porTarefa.get(m.id)
    return resultados?.length ? { ...segura, resultadosVisao: resultados } : segura
  })
}
