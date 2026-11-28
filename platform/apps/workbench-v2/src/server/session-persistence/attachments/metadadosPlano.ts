// Metadados para planejar originais publicados. Não abre nem transforma os
// arquivos; o hash é o do ledger e deve ser conferido de novo após aprovação.
import { createHash } from 'node:crypto'
import { getSessionRecord } from '../database'
import { withSessionPersistenceQueue } from '../filaSessao'
import { PersistenceProblem } from '../persistenceErrors'
import { readTranscript, type TranscriptEntry } from '../transcripts'
import { obterArtigo } from './catalogo'
import { resolverDonoAnexos } from './dono'

export interface SelecaoOriginalPublicado { messageId: string; artifactId: string }
export interface PedidoMetadadosPlano {
  sessionId: string
  chatId: string
  tarefaMessageId: string
  itens: readonly SelecaoOriginalPublicado[]
  sinal?: AbortSignal
}
export interface MetadadosOriginalPublicado extends SelecaoOriginalPublicado {
  nome: string
  formato: string
  bytes: number
  sha256: string
}
export interface MetadadosPlanoPublicado {
  textoHash: string
  /** Versão do histórico de contexto, usada só pelo servidor para revalidar. */
  historicoHash: string
  itens: MetadadosOriginalPublicado[]
}

const TETO_TRANSCRIPT_BYTES = 16 * 1024 * 1024
const idValido = (id: unknown): id is string => typeof id === 'string' && /^[\w-]{1,200}$/.test(id)
function recusar(): never {
  throw new PersistenceProblem(409, 'multimodal_source_unavailable', 'A mensagem ou o anexo publicado não está disponível nesta conversa.')
}
function mensagemUnica(entradas: TranscriptEntry[], chatId: string, id: string): { indice: number; mensagem: { id?: unknown; role?: unknown; content?: unknown; attachments?: unknown } } {
  const encontrados = entradas.flatMap((entrada, indice) => entrada.type === 'user' && entrada.chatId === chatId && entrada.uuid === id ? [{ entrada, indice }] : [])
  if (encontrados.length !== 1) return recusar()
  const { entrada, indice } = encontrados[0]
  const mensagem = entrada.message as { id?: unknown; role?: unknown; content?: unknown; attachments?: unknown }
  if (mensagem.id !== id || mensagem.role !== 'user') return recusar()
  return { indice, mensagem }
}

/** Digest do histórico privado, sem divulgar nem persistir seu conteúdo. */
function contextoPublicado(entradas: TranscriptEntry[], chatId: string, tarefaMessageId: string) {
  const tarefa = mensagemUnica(entradas, chatId, tarefaMessageId)
  const texto = tarefa.mensagem.content
  if (typeof texto !== 'string' || !texto.trim() || texto.length > 100_000) return recusar()
  const contexto = entradas.flatMap((entrada, indice) => {
    if (entrada.chatId !== chatId || (entrada.type !== 'user' && entrada.type !== 'assistant') ||
        (indice > tarefa.indice && entrada.type !== 'user')) return []
    const mensagem = entrada.message as { id?: unknown; role?: unknown; content?: unknown; attachments?: unknown } | null
    if (!mensagem || mensagem.id !== entrada.uuid || mensagem.role !== entrada.type || typeof mensagem.content !== 'string') return recusar()
    const anexos = Array.isArray(mensagem.attachments) ? mensagem.attachments.map(anexo => {
      if (!anexo || typeof anexo !== 'object') return null
      const a = anexo as { artifactId?: unknown; sha256?: unknown }
      return [a.artifactId ?? null, a.sha256 ?? null]
    }) : []
    return [[entrada.uuid, entrada.type, mensagem.content, anexos]]
  })
  return { tarefa, texto, textoHash: createHash('sha256').update(texto).digest('hex'),
    historicoHash: createHash('sha256').update(JSON.stringify(contexto)).digest('hex') }
}

/**
 * Vínculo da tarefa para alternativas mediadas, inclusive arquivos extraídos
 * que não são anexos de uma mensagem. Não lê fontes nem concede autorização.
 * A igualdade exata impede que o ID publicado legitime outra tarefa do browser.
 */
export async function obterContextoTarefaPublicada(pedido: {
  sessionId: string; chatId: string; tarefaMessageId: string; texto: string; sinal?: AbortSignal
}): Promise<{ textoHash: string; historicoHash: string }> {
  if (!pedido || !idValido(pedido.sessionId) || !idValido(pedido.chatId) || !idValido(pedido.tarefaMessageId) ||
      typeof pedido.texto !== 'string' || !pedido.texto.trim() || pedido.texto.length > 100_000 || pedido.sinal?.aborted) return recusar()
  const { sessionId, chatId, tarefaMessageId, texto, sinal } = pedido
  return withSessionPersistenceQueue(sessionId, async () => {
    if (sinal?.aborted) return recusar()
    resolverDonoAnexos(sessionId, chatId)
    const registro = getSessionRecord(sessionId)
    if (!registro) return recusar()
    const entradas = await readTranscript(registro.slug, sessionId, TETO_TRANSCRIPT_BYTES)
    if (sinal?.aborted) return recusar()
    const contexto = contextoPublicado(entradas, chatId, tarefaMessageId)
    if (contexto.texto !== texto) return recusar()
    return { textoHash: contexto.textoHash, historicoHash: contexto.historicoHash }
  })
}

/**
 * Resolução atômica quanto à fila de persistência da sessão. A tarefa deve ser
 * publicada; os originais pertencem a ela ou a mensagens anteriores do mesmo
 * chat. Uma escolha nesta porta não autoriza acesso aos bytes nem transmissão.
 */
export async function obterMetadadosPlanoPublicado(pedido: PedidoMetadadosPlano): Promise<MetadadosPlanoPublicado> {
  if (!pedido || !idValido(pedido.sessionId) || !idValido(pedido.chatId) || !idValido(pedido.tarefaMessageId) ||
      !Array.isArray(pedido.itens) || !pedido.itens.length || pedido.itens.length > 32 ||
      pedido.itens.some(item => !item || !idValido(item.messageId) || !idValido(item.artifactId)) ||
      new Set(pedido.itens.map(item => item.artifactId)).size !== pedido.itens.length || pedido.sinal?.aborted) return recusar()
  // Copiar antes do await evita substituição do pedido durante espera pela fila.
  const { sessionId, chatId, tarefaMessageId, sinal } = pedido
  const selecao = pedido.itens.map(({ messageId, artifactId }) => ({ messageId, artifactId }))
  return withSessionPersistenceQueue(sessionId, async () => {
    if (sinal?.aborted) return recusar()
    resolverDonoAnexos(sessionId, chatId)
    const registro = getSessionRecord(sessionId)
    if (!registro) return recusar()
    const entradas = await readTranscript(registro.slug, sessionId, TETO_TRANSCRIPT_BYTES)
    if (sinal?.aborted) return recusar()
    const { tarefa, textoHash, historicoHash } = contextoPublicado(entradas, chatId, tarefaMessageId)
    const itens = selecao.map(({ messageId, artifactId }): MetadadosOriginalPublicado => {
      const origem = mensagemUnica(entradas, chatId, messageId)
      const anexos = origem.mensagem.attachments
      if (origem.indice > tarefa.indice || !Array.isArray(anexos) || anexos.filter(a => a && typeof a === 'object' && a.artifactId === artifactId).length !== 1) return recusar()
      const artigo = obterArtigo(artifactId)
      if (!artigo || artigo.sessionId !== sessionId || artigo.chatId !== chatId || artigo.state !== 'pronto' || artigo.mode !== 'copy' ||
          artigo.papel === 'gerado-gerenciado' || !Number.isSafeInteger(artigo.bytes) || artigo.bytes <= 0 || !/^[a-f0-9]{64}$/.test(artigo.sha256)) return recusar()
      const formato = artigo.name.match(/\.([a-z0-9]{1,12})$/iu)?.[1].toLowerCase() ?? 'outro'
      return { messageId, artifactId, nome: artigo.name, formato, bytes: artigo.bytes, sha256: artigo.sha256 }
    })
    return { textoHash, historicoHash, itens }
  })
}
