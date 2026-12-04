import { isAbsolute, win32 } from 'node:path'
// Projeta tentativas efetivas do transcript, não resultados locais de ferramenta.
// Nunca aceita recibos vindos do snapshot do navegador nem recupera o payload.
import { createHash } from 'node:crypto'
import { nomeSeguroArquivo } from '../../domain/anexosRascunho'
import type { ChatMessage, ResultadoMediadoNoChat } from '../../types'
import type { MediadosNoTranscript } from '../../bairros/2-inteligencia/casas/agir/server/transcript'
import type { EventoGravado } from './historicoAgir'
import { mesmaIdentidadeRecibo } from './identidadeRecibos'
import type { TranscriptEntry } from './transcripts'

const idValido = (v: unknown): v is string => typeof v === 'string' && /^[\w-]{1,200}$/.test(v)
const hashValido = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v)
function detalhesValidos(valor: unknown): valor is MediadosNoTranscript {
  if (!valor || typeof valor !== 'object') return false
  const d = valor as MediadosNoTranscript
  if (!idValido(d.tentativaId) || !idValido(d.tarefaMessageId) || !hashValido(d.textoHash) || !hashValido(d.destinoHash) ||
      !Array.isArray(d.representacoes) || !d.representacoes.length || d.representacoes.length > 128 ||
      (d.instantesVideoMs !== undefined && (!Array.isArray(d.instantesVideoMs) || d.instantesVideoMs.length < 1 || d.instantesVideoMs.length > 9 ||
        d.instantesVideoMs.some(t => !Number.isSafeInteger(t) || t < 0 || t >= 3_600_000) ||
        !d.representacoes.some(r => r?.representacao === 'amostras-video'))) ||
      (d.intervalosFalaMs !== undefined && (!Array.isArray(d.intervalosFalaMs) || d.intervalosFalaMs.length < 1 || d.intervalosFalaMs.length > 32 ||
        d.intervalosFalaMs.some(v => !v || !Number.isSafeInteger(v.inicioMs) || !Number.isSafeInteger(v.fimMs) || v.inicioMs < 0 ||
          v.fimMs < v.inicioMs || v.fimMs > 3_600_000) || !d.representacoes.some(r => r?.representacao === 'amostras-video')))) return false
  return d.representacoes.every(item => {
    if (!item || !item.origem || !hashValido(item.origem.sha256) || !hashValido(item.resultadoHash)) return false
    const { acao, artifactId, indice } = item.origem
    if (acao === 'listar') return artifactId === undefined && indice === undefined && item.representacao === 'lista-fontes'
    if (!idValido(artifactId)) return false
    if (acao === 'extrair_zip') return Number.isSafeInteger(indice) && indice! >= 0 && item.representacao === 'item-zip'
    if (indice !== undefined) return false
    if (acao === 'listar_zip') return item.representacao === 'lista-zip'
    if (acao === 'ler') return ['texto-utf8', 'texto-pdf', 'transcricao-audio', 'indisponibilidade'].includes(item.representacao)
    if (acao === 'analisar_video') return ['analise-quadro', 'quadro-video', 'amostras-video', 'indisponibilidade'].includes(item.representacao)
    return false
  })
}

export function projetarResultadosMediados(mensagens: ChatMessage[], entradas: TranscriptEntry[], chatId: string): ChatMessage[] {
  const usuarios = new Map<string, ChatMessage[]>()
  for (const m of mensagens) if (m.role === 'user') usuarios.set(m.id, [...(usuarios.get(m.id) ?? []), m])
  const tentativas = new Map<string, { detalhes: MediadosNoTranscript; identidade: Pick<EventoGravado, 'escopo' | 'alvo'>; resultado: ResultadoMediadoNoChat }>()
  const eventos = entradas.filter(e => e.type === 'agir_event' && e.chatId === chatId && Number.isSafeInteger(e.sequence) && e.sequence! > 0)
    .sort((a, b) => a.sequence! - b.sequence!)
  for (const entrada of eventos) {
    const registro = entrada.message as EventoGravado | null, evento = registro?.evento
    if (registro?.version !== 1 || !idValido(registro.runId) || !evento || evento.tipo !== 'mediados' || !detalhesValidos(evento.detalhes)) continue
    const tarefa = usuarios.get(evento.detalhes.tarefaMessageId)
    if (tarefa?.length !== 1 || createHash('sha256').update(tarefa[0].content).digest('hex') !== evento.detalhes.textoHash) continue
    const chave = JSON.stringify([registro.runId, evento.detalhes.tentativaId])
    const anterior = tentativas.get(chave)
    const destino = registro.alvo && typeof registro.alvo.providerId === 'string' && typeof registro.alvo.modelId === 'string' &&
      registro.alvo.providerId.length <= 200 && registro.alvo.modelId.length <= 200 ? { providerId: registro.alvo.providerId, modelId: registro.alvo.modelId } : undefined
    if (evento.estado === 'envio-possivel' && !anterior) {
      const representacoes = evento.detalhes.representacoes.map(({ origem, representacao }) => {
        const anexos = origem.artifactId ? mensagens.flatMap(m => m.role === 'user' ? m.attachments?.filter(a => a.artifactId === origem.artifactId) ?? [] : []) : []
        return { acao: origem.acao, ...(origem.artifactId ? { artifactId: origem.artifactId } : {}), ...(origem.indice !== undefined ? { indice: origem.indice } : {}),
          nome: origem.acao === 'listar' ? 'Fontes da conversa' : typeof origem.nomeFonte === 'string' && origem.nomeFonte.length <= 255
            ? nomeSeguroArquivo(origem.nomeFonte) : anexos.length === 1 ? anexos[0].name : 'Fonte salva', representacao }
      })
      tentativas.set(chave, { detalhes: evento.detalhes, identidade: { escopo: registro.escopo, alvo: registro.alvo }, resultado: { runId: registro.runId, tentativaId: evento.detalhes.tentativaId,
        estado: 'envio-possivel', representacoes, ...(evento.detalhes.instantesVideoMs ? { instantesVideoMs: [...evento.detalhes.instantesVideoMs] } : {}), ...(evento.detalhes.intervalosFalaMs ? { intervalosFalaMs: evento.detalhes.intervalosFalaMs.map(v => ({ ...v })) } : {}), ...(destino ? { destino } : {}) } })
    } else if (anterior && anterior.resultado.estado === 'envio-possivel' && (evento.estado === 'concluido' || evento.estado === 'nao-enviado') &&
      mesmaIdentidadeRecibo(anterior.identidade, registro) && JSON.stringify(anterior.detalhes) === JSON.stringify(evento.detalhes) && JSON.stringify(anterior.resultado.destino) === JSON.stringify(destino)) anterior.resultado.estado = evento.estado
  }
  const porTarefa = new Map<string, ResultadoMediadoNoChat[]>()
  for (const { detalhes, resultado } of tentativas.values()) porTarefa.set(detalhes.tarefaMessageId, [...(porTarefa.get(detalhes.tarefaMessageId) ?? []), resultado])
  return mensagens.map(m => {
    const segura = { ...m }; delete segura.resultadosMediados
    const resultados = m.role === 'user' ? porTarefa.get(m.id) : undefined
    return resultados?.length ? { ...segura, resultadosMediados: resultados } : segura
  })
}

export function fontesLocaisConcluidas(entradas: TranscriptEntry[], chatId: string, escopo: string) {
  const pendentes = new Map<string, { detalhes: MediadosNoTranscript; identidade: Pick<EventoGravado, 'escopo' | 'alvo'> }>()
  const fontes = new Map<string, { caminho: string; sha256: string; messageId: string; artifactId: string }>()
  const caminhoValido = (caminho: unknown): caminho is string => typeof caminho === 'string' &&
    caminho.length > 0 && caminho.length <= 2048 && !isAbsolute(caminho) && !win32.isAbsolute(caminho) &&
    !caminho.includes(':') && !caminho.split(/[\\/]/u).includes('..')
  const eventos = entradas.filter(e => e.type === 'agir_event' && e.chatId === chatId)
    .sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0))
  for (const entrada of eventos) {
    const registro = entrada.message as EventoGravado | null
    const evento = registro?.evento
    if (registro?.version !== 1 || registro.escopo !== escopo || !evento) continue
    if (evento.tipo === 'fonte-local') {
      const { caminho, sha256, artifactId, tarefaMessageId: messageId } = evento
      if (caminhoValido(caminho) && hashValido(sha256) && idValido(artifactId) && idValido(messageId)) {
        fontes.set(artifactId, { caminho, sha256, messageId, artifactId })
      }
      continue
    }
    if (evento.tipo !== 'mediados' || !detalhesValidos(evento.detalhes) || evento.detalhes.representacoes.length !== 1) continue
    const detalhes = evento.detalhes
    const fonte = detalhes.fonteLocal
    const origem = detalhes.representacoes[0].origem
    if (!fonte || !caminhoValido(fonte.caminho) || !hashValido(fonte.sha256) || origem.sha256 !== fonte.sha256 || !origem.artifactId) continue
    const chave = JSON.stringify([registro.runId, detalhes.tentativaId])
    const pendente = pendentes.get(chave)
    if (evento.estado === 'envio-possivel' && !pendente) {
      pendentes.set(chave, { detalhes, identidade: { escopo: registro.escopo, alvo: registro.alvo } })
    } else if (evento.estado === 'concluido' && pendente && mesmaIdentidadeRecibo(pendente.identidade, registro) &&
      JSON.stringify(pendente.detalhes) === JSON.stringify(detalhes)) {
      fontes.set(origem.artifactId, { ...fonte, messageId: detalhes.tarefaMessageId, artifactId: origem.artifactId })
      pendentes.delete(chave)
    } else if (evento.estado === 'nao-enviado') pendentes.delete(chave)
  }
  return [...fontes.values()].slice(-64)
}
