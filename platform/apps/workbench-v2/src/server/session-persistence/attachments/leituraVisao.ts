// MM-I: leitura de UMA cópia publicada. Não decide capacidade, formato,
// consentimento ou envio: esses gates continuam obrigatórios no chamador.
// O arquivo aberto é limitado e os mesmos bytes devolvidos são re-hashados;
// não se confia no nome, MIME, tamanho ou caminho fornecidos pelo browser.
import { createHash } from 'node:crypto'
import { constants } from 'node:fs'
import { lstat, open, type FileHandle } from 'node:fs/promises'
import { join } from 'node:path'
import { getSessionRecord } from '../database'
import { getAppDir } from '../paths'
import { withSessionPersistenceQueue } from '../filaSessao'
import { PersistenceProblem } from '../persistenceErrors'
import { readTranscript } from '../transcripts'
import { obterArtigo } from './catalogo'
import { resolverDonoAnexos } from './dono'
import { caminhoAbsolutoDeArtigo } from './estoque'
import { garantirDentroDaRaiz } from './contencao'
import { preservarOriginalHistorico } from './originalHistorico'
import { quadroSelecionadoVideo, TETO_VIDEO_QUADRO_BYTES } from './quadroSelecionadoVideo'
import { prepararAmostrasVideo, TETO_VIDEO_AMOSTRAS_BYTES } from './amostrasVideo'

// Limite local provisório de leitura, independente da quota C-3a. O futuro
// adaptador deve também aplicar os menores limites comprovados do alvo e do
// corpo codificado; esta constante não é evidência de suporte do provedor.
export const TETO_LEITURA_VISAO_BYTES = 12 * 1024 * 1024
const TETO_TRANSCRIPT_BYTES = 16 * 1024 * 1024

export interface PedidoLeituraVisao {
  sessionId: string
  chatId: string
  messageId: string
  artifactId: string
  texto?: string
  artifactIds?: readonly string[]
  /** Somente chamador interno que já validou proposta vinculada à publicação. */
  publicacaoVinculada?: boolean
  sinal?: AbortSignal
  paraQuadro?: boolean
  /** Limite já escolhido pelo chamador; ausente, inválido ou desconhecido bloqueia. */
  maxBytes: number
}

function recusar(code: string, message: string): never {
  throw new PersistenceProblem(409, code, message)
}

/** O descritor fica aberto somente durante a operação sobre a fonte vinculada. */
async function usarCopiaPublicada<T>(pedido: PedidoLeituraVisao, operar: (arquivo: FileHandle,
  fonte: { bytes: number; sha256: string; nome: string }) => Promise<T>, paraAmostras = false): Promise<T> {
  if (pedido.sinal?.aborted) return recusar('vision_cancelled', 'A leitura foi cancelada; nenhum conteúdo foi enviado.')
  const tetoLeitura = paraAmostras ? TETO_VIDEO_AMOSTRAS_BYTES : pedido.paraQuadro ? TETO_VIDEO_QUADRO_BYTES : TETO_LEITURA_VISAO_BYTES
  if (!Number.isSafeInteger(pedido.maxBytes) || pedido.maxBytes <= 0 || pedido.maxBytes > tetoLeitura) {
    return recusar('vision_limit_unknown', 'O limite seguro de leitura da imagem não foi confirmado.')
  }
  const original = await withSessionPersistenceQueue(pedido.sessionId, async () => {
    // A fila pode ter esperado por outro trabalho; o cancelamento deve ser
    // observado antes de resolver, preservar ou abrir qualquer arquivo.
    if (pedido.sinal?.aborted) return recusar('vision_cancelled', 'A leitura foi cancelada; nenhum conteúdo foi enviado.')
    resolverDonoAnexos(pedido.sessionId, pedido.chatId)
    const registro = getSessionRecord(pedido.sessionId)
    if (!registro) return recusar('vision_session_missing', 'A conversa não está disponível.')
    const artigo = obterArtigo(pedido.artifactId)
    if (!artigo || artigo.sessionId !== pedido.sessionId || artigo.chatId !== pedido.chatId || artigo.state !== 'pronto' || artigo.mode !== 'copy') {
      return recusar('vision_attachment_unavailable', 'A cópia do anexo não está disponível nesta conversa.')
    }
    if ((pedido.paraQuadro || paraAmostras) && !/\.mp4$/iu.test(artigo.name)) return recusar('vision_attachment_unavailable', 'O anexo não é um MP4.')
    if (!Number.isSafeInteger(artigo.bytes) || artigo.bytes <= 0 || artigo.bytes > pedido.maxBytes || !/^[a-f0-9]{64}$/.test(artigo.sha256)) {
      return recusar('vision_attachment_limit', 'A cópia excede o limite de leitura ou não tem integridade confirmada.')
    }
    const entradas = await readTranscript(registro.slug, pedido.sessionId, TETO_TRANSCRIPT_BYTES)
    const publicadas = entradas.filter((e) => e.type === 'user' && e.chatId === pedido.chatId && e.uuid === pedido.messageId)
    if (publicadas.length !== 1) return recusar('vision_message_unavailable', 'A mensagem publicada não foi encontrada ou é ambígua.')
    const msg = publicadas[0].message as { id?: unknown; role?: unknown; content?: unknown; attachments?: unknown }
    const anexos = (Array.isArray(msg.attachments) ? msg.attachments : []) as Array<{ artifactId?: string; envioModelo?: string } | null>
    const selecionados = anexos.filter(item => item?.envioModelo === 'pendente' || item?.envioModelo === 'enviado' ||
      (pedido.publicacaoVinculada === true && item?.envioModelo === 'excluido-sem-codec'))
    if (msg.id !== pedido.messageId || msg.role !== 'user' || !anexos.some(item => item?.artifactId === pedido.artifactId) ||
        (pedido.texto !== undefined && (msg.content !== pedido.texto || !pedido.artifactIds ||
          !selecionados.some(item => item?.artifactId === pedido.artifactId) ||
          pedido.artifactIds.some(id => !selecionados.some(item => item?.artifactId === id))))) {
      return recusar('vision_attachment_unlinked', 'O anexo não pertence à mensagem publicada.')
    }
    // Reutiliza o resolver e a contenção da C-3a, mas evita o hash anterior de
    // arquivo potencialmente enorme: a leitura e o hash abaixo são limitados.
    const trabalho = caminhoAbsolutoDeArtigo(artigo)
    const temOriginalSeparado = artigo.rootKind === 'workspace' && artigo.mode === 'copy' && artigo.papel === 'upload-workspace' && artigo.workspaceRoot
    const caminho = temOriginalSeparado
      ? await preservarOriginalHistorico(artigo, trabalho, artigo.workspaceRoot!)
      : trabalho
    const raiz = temOriginalSeparado ? join(getAppDir(), 'uploads', 'chats')
      : artigo.rootKind === 'workspace' ? artigo.workspaceRoot : join(getAppDir(), artigo.papel === 'gerado-gerenciado' ? 'artifacts' : 'uploads')
    if (!raiz) return recusar('vision_attachment_unavailable', 'A cópia não está disponível.')
    await garantirDentroDaRaiz(raiz, caminho, { code: 'vision_attachment_unavailable', mensagem: 'A cópia não está disponível.' })
    const antes = await lstat(caminho).catch(() => null)
    if (!antes?.isFile() || antes.isSymbolicLink()) return recusar('vision_attachment_unavailable', 'A cópia não está disponível.')
    const arquivo = await open(caminho, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0)).catch(() => null)
    if (!arquivo) return recusar('vision_attachment_unavailable', 'A cópia não está disponível.')
    try {
      const info = await arquivo.stat()
      if (!info.isFile() || info.size !== artigo.bytes || info.dev !== antes.dev || info.ino !== antes.ino) {
        return recusar('vision_attachment_changed', 'A cópia foi alterada. Nada foi enviado.')
      }
      return await operar(arquivo, { bytes: artigo.bytes, sha256: artigo.sha256, nome: artigo.name })
    } finally {
      await arquivo.close()
    }
  })
  if (pedido.sinal?.aborted) return recusar('vision_cancelled', 'A leitura foi cancelada; nenhum conteúdo foi enviado.')
  return original
}

export async function lerCopiaPublicadaOriginal(pedido: PedidoLeituraVisao): Promise<{ bytes: Buffer; sha256: string; nome: string }> {
  return usarCopiaPublicada(pedido, async (arquivo, fonte) => {
    const buffer = Buffer.alloc(fonte.bytes + 1)
    let lidos = 0
    while (lidos < buffer.length) {
      if (pedido.sinal?.aborted) return recusar('vision_cancelled', 'A leitura foi cancelada; nenhum conteúdo foi enviado.')
      const resultado = await arquivo.read(buffer, lidos, buffer.length - lidos, lidos)
      if (!resultado.bytesRead) break
      lidos += resultado.bytesRead
    }
    const bytes = buffer.subarray(0, lidos)
    const sha256 = createHash('sha256').update(bytes).digest('hex')
    if (lidos !== fonte.bytes || sha256 !== fonte.sha256) return recusar('vision_attachment_changed', 'A cópia foi alterada. Nada foi enviado.')
    return { bytes, sha256, nome: fonte.nome }
  })
}

export async function amostrarCopiaPublicada(pedido: PedidoLeituraVisao & { sinal: AbortSignal; sha256: string }) {
  return usarCopiaPublicada(pedido, async (arquivo, fonte) => {
    const inicial = await arquivo.stat({ bigint: true })
    const validar = async () => {
      const buffer = Buffer.alloc(1024 * 1024)
      const hash = createHash('sha256')
      let lidos = 0
      while (lidos < fonte.bytes && !pedido.sinal.aborted) {
        const { bytesRead } = await arquivo.read(buffer, 0, Math.min(buffer.length, fonte.bytes - lidos), lidos)
        if (!bytesRead) break
        hash.update(buffer.subarray(0, bytesRead))
        lidos += bytesRead
      }
      const atual = await arquivo.stat({ bigint: true })
      if (pedido.sinal.aborted || lidos !== fonte.bytes || atual.size !== inicial.size || atual.mtimeNs !== inicial.mtimeNs ||
          atual.ctimeNs !== inicial.ctimeNs || hash.digest('hex') !== fonte.sha256 || fonte.sha256 !== pedido.sha256) {
        return recusar('vision_attachment_changed', 'O vídeo foi alterado ou a preparação foi cancelada.')
      }
    }
    await validar()
    const preparadas = await prepararAmostrasVideo(arquivo, pedido.sinal)
    await validar()
    return preparadas
  }, true)
}

/** Alternativa legada de visão: MP4 é convertido em uma amostra após autorização. */
export async function lerCopiaPublicadaParaVisao(pedido: PedidoLeituraVisao): Promise<{ bytes: Buffer; sha256: string }> {
  const original = await lerCopiaPublicadaOriginal(pedido)
  if (!original.nome.toLowerCase().endsWith('.mp4')) return { bytes: original.bytes, sha256: original.sha256 }
  const quadro = await quadroSelecionadoVideo(original.bytes, pedido.sinal)
  if (!quadro || pedido.sinal?.aborted) return recusar('video_frame_unavailable', 'Quadro indisponível. Confira o decodificador local e os limites de formato, tamanho, resolução e duração do MP4. Nenhum vídeo ou quadro foi enviado.')
  return { bytes: quadro, sha256: original.sha256 }
}
