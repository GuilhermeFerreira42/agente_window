// Porta privada da prefeitura: dados do chat efetivo, nunca caminhos do cliente.
// A integração ao agente exige confirmação individual antes do envio ao provedor.
import { createHash } from 'node:crypto'
import type { ChatMessage } from '../../../types'
import { constants, type BigIntStats } from 'node:fs'
import { lstat, open } from 'node:fs/promises'
import { basename, isAbsolute, join, posix, relative, sep } from 'node:path'
import { Readable } from 'node:stream'
import { withSessionPersistenceQueue } from '../filaSessao'
import { getAppDir } from '../paths'
import { PersistenceProblem } from '../persistenceErrors'
import { listarArtigosChat, obterArtigo } from './catalogo'
import { garantirDentroDaRaiz } from './contencao'
import { resolverDonoAnexos } from './dono'
import { admitirUpload, cancelarUpload, caminhoAbsolutoDeArtigo, consultarUpload, receberConteudo } from './estoque'
import { extrairZipSeguro, listarZipSeguro, type EntradaZipSegura } from './zipSeguro'
import { extrairTextoPdf } from './leitorPdf'
import { caminhoTrabalhoPrivado, obterVinculoTrabalho, prepararTrabalhoPrivadoSobFila } from './trabalhoPrivado'
import { raizPrivadaDaConversa } from '../raizPrivadaChat'
import { usarTrabalhoProjeto } from '../movimentoProjeto'
import { trabalhoComMovimentoPendente, trabalhoMarcadoAusente } from '../movimentoPrivado'
import { FORMATOS_AUDIO_LOCAL, transcreverAudioLocal } from './leitorAudio'
import { TETO_VIDEO_QUADRO_BYTES } from './quadroSelecionadoVideo'

export const TETO_FONTE_BYTES = 32 * 1024 * 1024
export interface FonteConversa { artifactId: string; nome: string; bytes: number; modalidade: string; estado?: 'trabalho' | 'trabalho_ausente' | 'trabalho_nao_verificado' }
function recusar(): never { throw new PersistenceProblem(409, 'source_unavailable', 'A fonte não está disponível nesta conversa ou foi alterada.') }

/** Consulta metadados sem migrar conteúdo ou recuperar movimentos. Uma fonte
 * ainda não preparada ou envolvida em movimento pendente fica não verificada;
 * ela não é declarada excluída nem resolvida nesta consulta. */
export async function listarFontesConversa(sessionId: string, chatId: string): Promise<FonteConversa[]> {
  return withSessionPersistenceQueue(sessionId, async () => {
    const dono = resolverDonoAnexos(sessionId, chatId)
    const artigos = listarArtigosChat(sessionId, chatId).filter(a => a.state === 'pronto' && a.papel !== 'gerado-gerenciado')
    return Promise.all(artigos.map(async a => {
      const fonte: FonteConversa = { artifactId: a.artifactId, nome: a.name, bytes: a.bytes, modalidade: a.modalidade }
      const privado = dono.contextKind === 'chat' && a.rootKind === 'appdir' && a.mode === 'copy' && a.papel === 'upload-chat'
      const projeto = a.rootKind === 'workspace' && a.mode === 'copy' && a.papel === 'upload-workspace' && !!a.workspaceRoot
      if (!privado && !projeto) return fonte
      try {
        const vinculo = privado ? obterVinculoTrabalho(a.artifactId) : undefined
        if (privado && (!vinculo || vinculo.state !== 'pronto')) return { ...fonte, estado: trabalhoMarcadoAusente(sessionId, chatId, a.artifactId) ? 'trabalho_ausente' as const : 'trabalho_nao_verificado' as const }
        const verificar = async (caminho: string) => {
          const raiz = privado ? raizPrivadaDaConversa(sessionId, chatId) : a.workspaceRoot!
          await garantirDentroDaRaiz(raiz, caminho, { code: 'source_unavailable' })
          const info = await lstat(caminho)
          if (!info.isFile() || info.isSymbolicLink()) throw new Error('Arquivo de trabalho indisponível.')
          return { ...fonte, nome: basename(caminho), bytes: info.size, estado: 'trabalho' as const }
        }
        return projeto ? await usarTrabalhoProjeto(a, verificar, { semRecuperar: true }) : await verificar(caminhoTrabalhoPrivado(vinculo!))
      } catch (erro) {
        return { ...fonte, estado: erro instanceof PersistenceProblem && erro.code === 'work_move_pending' ? 'trabalho_nao_verificado' as const : 'trabalho_ausente' as const }
      }
    }))
  })
}


/** Usa somente cópias de trabalho vinculadas ao chat. A cadeia de leitura
 * revalida contenção, identidade, autorizações e hash antes do envio. */
export async function referenciasAnexosDeTrabalho(sessionId: string, chatId: string, raizProjeto: string | null, mensagens: readonly ChatMessage[]) {
  const raiz = raizProjeto ?? raizPrivadaDaConversa(sessionId, chatId)
  // O vínculo deve vir de mensagem publicada pelo usuário deste chat, não de
  // um ID fornecido pelo modelo nem de um upload sem mensagem publicada.
  const publicadas = new Map<string, string[]>()
  for (const mensagem of mensagens) if (mensagem.role === 'user') for (const anexo of mensagem.attachments ?? []) {
    if (anexo.artifactId) publicadas.set(anexo.artifactId, [...(publicadas.get(anexo.artifactId) ?? []), mensagem.id])
  }
  const artigos = listarArtigosChat(sessionId, chatId).filter(a => publicadas.get(a.artifactId)?.length === 1 && a.mode === 'copy' &&
    /\.(?:mp4|png|jpe?g|webp|pdf|mp3|wav|m4a|ogg|aac|flac|opus)$/iu.test(a.name)).slice(-32)
  const referencias = await Promise.all(artigos.map(async artigo => {
    const projetar = async (caminho: string) => {
      const local = relative(raiz, caminho)
      if (!local || isAbsolute(local) || local === '..' || local.startsWith('..' + sep)) return undefined
      return { caminho: local, messageId: publicadas.get(artigo.artifactId)![0], artifactId: artigo.artifactId, sha256: artigo.sha256 }
    }
    try {
      if (raizProjeto !== null) return artigo.rootKind === 'workspace' && artigo.papel === 'upload-workspace'
        ? await usarTrabalhoProjeto(artigo, projetar, { semRecuperar: true }) : undefined
      if (artigo.rootKind !== 'appdir' || artigo.papel !== 'upload-chat' ||
          trabalhoComMovimentoPendente(sessionId, chatId, artigo.artifactId) || trabalhoMarcadoAusente(sessionId, chatId, artigo.artifactId)) return undefined
      const vinculo = obterVinculoTrabalho(artigo.artifactId)
      if (!vinculo || vinculo.state !== 'pronto' || vinculo.sessionId !== sessionId || vinculo.chatId !== chatId) return undefined
      return await projetar(caminhoTrabalhoPrivado(vinculo))
    } catch { return undefined }
  }))
  return referencias.filter(ref => ref !== undefined)
}

/** Deduplica a referência do anexo e o recibo da mesma fonte, sem escolher
 * silenciosamente entre versões ou caminhos divergentes do mesmo ID. */
export function conciliarFontesLocais(anexos: readonly { caminho: string; sha256: string; artifactId: string; messageId: string }[],
  locais: readonly { caminho: string; sha256: string; artifactId: string; messageId: string }[]) {
  const grupos = new Map<string, { fonte: typeof anexos[number]; anexo: boolean }[]>()
  for (const [fontes, anexo] of [[anexos, true], [locais, false]] as const) for (const fonte of fontes) {
    grupos.set(fonte.artifactId, [...(grupos.get(fonte.artifactId) ?? []), { fonte, anexo }])
  }
  return [...grupos.values()].flatMap(grupo => {
    const primeiro = grupo[0].fonte
    if (grupo.some(({ fonte }) => fonte.caminho !== primeiro.caminho || fonte.sha256 !== primeiro.sha256)) return []
    return [{ ...primeiro, anexo: grupo.every(item => item.anexo) }]
  })
}

/** Confere dono e conteúdo da versão de trabalho, sem retornar caminho. */
export async function lerFonteConversa(sessionId: string, chatId: string, artifactId: string, maxBytes: number): Promise<{ nome: string; bytes: Buffer; sha256: string }> {
  if (!Number.isSafeInteger(maxBytes) || maxBytes <= 0 || maxBytes > TETO_FONTE_BYTES) return recusar()
  return withSessionPersistenceQueue(sessionId, () => lerFonteSobFila(sessionId, chatId, artifactId, maxBytes))
}

type FonteLida = { nome: string; bytes: Buffer; sha256: string }
export type LerFonteAutorizada = (opcoes?: { sobFila?: boolean }) => Promise<FonteLida>
const versaoFonte = (info: BigIntStats) =>
  [info.dev, info.ino, info.size, info.mtimeNs, info.ctimeNs, info.nlink].map(String).join(':')

/** A prévia consulta apenas catálogo e atributos do arquivo. A abertura é uma
 * capacidade de uso único vinculada à mesma fonte, inclusive nas releituras. */
export async function prepararAberturaFonte(sessionId: string, chatId: string, artifactId: string, sinal: AbortSignal, paraQuadro = false) {
  const usar = <T>(operacao: (caminho: string, nome: string, info: BigIntStats, original?: { bytes: number; sha256: string | null }) => Promise<T>, sobFila = false) => {
    const conferirDono = async () => {
      if (sinal.aborted) return recusar()
      const dono = resolverDonoAnexos(sessionId, chatId), artigo = obterArtigo(artifactId)
      if (!artigo || artigo.sessionId !== sessionId || artigo.chatId !== chatId || artigo.state !== 'pronto' || artigo.papel === 'gerado-gerenciado') return recusar()
      const privado = dono.contextKind === 'chat' && artigo.rootKind === 'appdir' && artigo.mode === 'copy' && artigo.papel === 'upload-chat'
      if (privado && (trabalhoComMovimentoPendente(sessionId, chatId, artifactId) || trabalhoMarcadoAusente(sessionId, chatId, artifactId))) return recusar()
      const vinculo = privado ? obterVinculoTrabalho(artifactId) : undefined
      if (vinculo && (vinculo.state !== 'pronto' || vinculo.sessionId !== sessionId || vinculo.chatId !== chatId)) return recusar()
      const projeto = artigo.rootKind === 'workspace' && artigo.mode === 'copy' && artigo.papel === 'upload-workspace'
      const raiz = vinculo ? raizPrivadaDaConversa(sessionId, chatId) : artigo.rootKind === 'workspace' ? artigo.workspaceRoot : join(getAppDir(), 'uploads')
      if (!raiz) return recusar()
      const conferir = async (caminho: string) => {
        await garantirDentroDaRaiz(raiz, caminho, { code: 'source_unavailable' })
        const info = await lstat(caminho, { bigint: true })
        const nome = vinculo || projeto ? basename(caminho) : artigo.name
        const teto = paraQuadro && /\.mp4$/iu.test(nome) ? TETO_VIDEO_QUADRO_BYTES : TETO_FONTE_BYTES
        if (sinal.aborted || !info.isFile() || info.isSymbolicLink() || info.size > BigInt(teto)) return recusar()
        return operacao(caminho, nome, info, !vinculo && !projeto && artigo.mode === 'copy' ? { bytes: artigo.bytes, sha256: artigo.sha256 } : undefined)
      }
      return projeto ? usarTrabalhoProjeto(artigo, conferir, { semRecuperar: true })
        : conferir(vinculo ? caminhoTrabalhoPrivado(vinculo) : caminhoAbsolutoDeArtigo(artigo))
    }
    return sobFila ? conferirDono() : withSessionPersistenceQueue(sessionId, conferirDono)
  }
  const captura = (caminho: string, nome: string, info: BigIntStats) => ({ caminho, nome, versao: versaoFonte(info) })
  const vista = await usar(async (caminho, nome, info) => captura(caminho, nome, info))
  let aberta = false
  const ler: LerFonteAutorizada = opcoes => usar(async (caminho, nome, info, original): Promise<FonteLida> => {
    if (JSON.stringify(vista) !== JSON.stringify(captura(caminho, nome, info))) return recusar()
    const arquivo = await open(caminho, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0))
    try {
      if (sinal.aborted || versaoFonte(await arquivo.stat({ bigint: true })) !== vista.versao) return recusar()
      const buffer = Buffer.alloc(Number(info.size) + 1)
      let total = 0
      while (total < buffer.length) {
        if (sinal.aborted) return recusar()
        const { bytesRead } = await arquivo.read(buffer, total, buffer.length - total, total)
        if (!bytesRead) break
        total += bytesRead
      }
      if (sinal.aborted || total !== Number(info.size) || versaoFonte(await arquivo.stat({ bigint: true })) !== vista.versao ||
          versaoFonte(await lstat(caminho, { bigint: true })) !== vista.versao) return recusar()
      const bytes = buffer.subarray(0, total)
      const sha256 = createHash('sha256').update(bytes).digest('hex')
      if (original && (original.bytes !== total || original.sha256 !== sha256)) return recusar()
      return { nome, bytes, sha256 }
    } finally { await arquivo.close() }
  }, opcoes?.sobFila)
  return { nome: vista.nome, abrir: () => {
    if (aberta || sinal.aborted) return recusar()
    aberta = true
    return ler
  } }
}

async function lerFonteSobFila(sessionId: string, chatId: string, artifactId: string, maxBytes: number): Promise<{ nome: string; bytes: Buffer; sha256: string }> {
  const dono = resolverDonoAnexos(sessionId, chatId)
  const artigo = obterArtigo(artifactId)
  if (!artigo || artigo.sessionId !== sessionId || artigo.chatId !== chatId || artigo.state !== 'pronto' || artigo.papel === 'gerado-gerenciado' ||
      !Number.isSafeInteger(artigo.bytes) || artigo.bytes < 0 || !/^[a-f0-9]{64}$/.test(artigo.sha256)) return recusar()
  const privado = dono.contextKind === 'chat' && artigo.rootKind === 'appdir' && artigo.mode === 'copy' && artigo.papel === 'upload-chat'
  if (privado) await prepararTrabalhoPrivadoSobFila(artigo)
  const vinculo = privado ? obterVinculoTrabalho(artifactId) : undefined
  if (privado && (!vinculo || vinculo.state !== 'pronto')) return recusar()
  const trabalhoMutavel = privado || artigo.rootKind === 'workspace' && artigo.mode === 'copy' && artigo.papel === 'upload-workspace'
  if (!trabalhoMutavel && artigo.bytes > maxBytes) return recusar()
  const lerCaminho = async (caminho: string) => {
  const raiz = privado ? raizPrivadaDaConversa(sessionId, chatId) : artigo.rootKind === 'workspace' ? artigo.workspaceRoot : join(getAppDir(), 'uploads')
  if (!raiz) return recusar()
  await garantirDentroDaRaiz(raiz, caminho, { code: 'source_unavailable', mensagem: 'A fonte não está disponível nesta conversa.' })
  const antes = await lstat(caminho).catch(() => null)
  if (!antes?.isFile() || antes.isSymbolicLink()) return recusar()
  const arquivo = await open(caminho, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0)).catch(() => null)
  if (!arquivo) return recusar()
  try {
    const info = await arquivo.stat()
    if (!info.isFile() || info.size < 0 || info.size > maxBytes || (!trabalhoMutavel && info.size !== artigo.bytes) || info.dev !== antes.dev || info.ino !== antes.ino) return recusar()
    const buffer = Buffer.alloc(info.size + 1)
    let total = 0
    while (total < buffer.length) {
      const resultado = await arquivo.read(buffer, total, buffer.length - total, total)
      if (!resultado.bytesRead) break
      total += resultado.bytesRead
    }
    const bytes = buffer.subarray(0, total), sha256 = createHash('sha256').update(bytes).digest('hex')
    if (total !== info.size || (!trabalhoMutavel && sha256 !== artigo.sha256)) return recusar()
    return { nome: trabalhoMutavel ? basename(caminho) : artigo.name, bytes, sha256 }
  } finally { await arquivo.close() }
  }
  return trabalhoMutavel && artigo.rootKind === 'workspace'
    ? usarTrabalhoProjeto(artigo, lerCaminho)
    : lerCaminho(vinculo ? caminhoTrabalhoPrivado(vinculo) : caminhoAbsolutoDeArtigo(artigo))
}

/** A listagem pertence à conversa e valida o ZIP inteiro antes de retornar metadados. */
export async function listarZipConversa(sessionId: string, chatId: string, artifactId: string): Promise<EntradaZipSegura[]> {
  const fonte = await lerFonteConversa(sessionId, chatId, artifactId, TETO_FONTE_BYTES)
  return listarZipSeguro(fonte.bytes)
}

/**
 * Um item por operação: valida antes de escrever e reutiliza o ledger/quota da
 * C-3a. O nome do ZIP é apenas metadado; diretórios internos nunca viram paths.
 * A identidade e o cancelamento são revalidados sob a fila na admissão e commit.
 * O chamador precisa obter consentimento e acompanhar o resultado até o fim.
 */
export async function extrairItemZipConversa(sessionId: string, chatId: string, artifactId: string, indice: number, sinal?: AbortSignal, sha256Esperado?: string, lerAutorizada?: LerFonteAutorizada): Promise<FonteConversa> {
  if (sinal?.aborted) throw new Error('Extração cancelada antes de começar.')
  const fonte = await (lerAutorizada ? lerAutorizada() : lerFonteConversa(sessionId, chatId, artifactId, TETO_FONTE_BYTES))
  if (sha256Esperado && fonte.sha256 !== sha256Esperado) return recusar()
  const [item] = await extrairZipSeguro(fonte.bytes, [indice])
  if (sinal?.aborted) throw new Error('Extração cancelada antes de começar.')
  const fila = <T>(operacao: () => Promise<T>): Promise<T> => withSessionPersistenceQueue(sessionId, async () => {
    resolverDonoAnexos(sessionId, chatId)
    // A fonte de trabalho precisa continuar a mesma após a autorização. Não
    // compara com o hash histórico, pois o arquivo pode ter sido editado.
    const atual = await (lerAutorizada ? lerAutorizada({ sobFila: true }) : lerFonteSobFila(sessionId, chatId, artifactId, TETO_FONTE_BYTES))
    if (atual.sha256 !== fonte.sha256 || atual.nome !== fonte.nome) return recusar()
    return operacao()
  })
  const filaAdmissao = <T>(operacao: () => Promise<T>): Promise<T> => fila(async () => {
    if (sinal?.aborted) throw new Error('Extração cancelada antes da admissão.')
    return operacao()
  })
  const upload = await admitirUpload({ sessionId, chatId, name: posix.basename(item.nome), declaredBytes: item.bytes.length, mode: 'copy', scope: 'chat', workspaceRoot: null }, { fila: filaAdmissao })
  try {
    const recibo = await receberConteudo(sessionId, chatId, upload.uploadId, Readable.from([item.bytes], { signal: sinal }), { fila, sinalPublicacao: sinal })
    // Publique apenas o trabalho do item extraído; resolver o Explorer inteiro
    // também migraria e leria outros anexos sem relação com esta operação.
    await withSessionPersistenceQueue(sessionId, async () => {
      if (resolverDonoAnexos(sessionId, chatId).contextKind !== 'chat') return
      const artigo = obterArtigo(recibo.artifactId)
      if (artigo && artigo.sessionId === sessionId && artigo.chatId === chatId) await prepararTrabalhoPrivadoSobFila(artigo)
    }).catch(() => undefined)
    return { artifactId: recibo.artifactId, nome: recibo.name, bytes: recibo.bytes, modalidade: 'arquivo' }
  } catch (erro) {
    const atual = (() => { try { return consultarUpload(sessionId, chatId, upload.uploadId) } catch { return null } })()
    if (atual?.state === 'pronto') return { artifactId: atual.artifactId, nome: atual.name, bytes: atual.bytes, modalidade: 'arquivo' }
    // Em publicação preparada, o destino pode já existir: preserve journal/stage
    // para recuperação e não afirme que não houve efeito.
    if (!atual || atual.state === 'preparado') throw Object.assign(new Error('Resultado da extração não confirmado; confira as fontes antes de repetir.'), { efeitoPossivel: true })
    try {
      const cancelado = await cancelarUpload(sessionId, chatId, upload.uploadId)
      if (cancelado.state === 'pronto') return { artifactId: cancelado.artifactId, nome: cancelado.name, bytes: cancelado.bytes, modalidade: 'arquivo' }
      if (cancelado.state !== 'cancelado') throw new Error('Cancelamento não confirmado.')
    } catch {
      throw Object.assign(new Error('Resultado da extração não confirmado; confira as fontes antes de repetir.'), { efeitoPossivel: true })
    }
    throw erro
  }
}

export type ResultadoTextoConversa =
  | { disponivel: true; representacao: 'texto UTF-8' | 'texto extraído de PDF' | 'transcrição local de áudio'; nome: string; texto: string; idioma?: string }
  | { disponivel: false; nome: string; motivo: string }

/** Esta porta não concede envio ao modelo: o chamador deve pedir consentimento. */
export async function inspecionarTextoConversa(sessionId: string, chatId: string, artifactId: string, sinal?: AbortSignal): Promise<ResultadoTextoConversa> {
  const fonte = await lerFonteConversa(sessionId, chatId, artifactId, TETO_FONTE_BYTES)
  return inspecionarTextoDaFonte(fonte, sinal)
}

export async function inspecionarTextoDaFonte(fonte: FonteLida, sinal?: AbortSignal): Promise<ResultadoTextoConversa> {
  const indisponivel = (motivo: string): ResultadoTextoConversa => ({ disponivel: false, nome: fonte.nome, motivo: `${motivo} O original pode ser baixado se estiver disponível.` })
  const nome = fonte.nome.toLowerCase()
  if (fonte.bytes.subarray(0, 5).equals(Buffer.from('%PDF-'))) {
    const extraido = await extrairTextoPdf(fonte.bytes, sinal)
    if (!extraido?.texto) return indisponivel('PDF sem texto extraível, inválido ou análise local indisponível (limites: 8 MiB, 20 páginas, 16 mil caracteres, tempo e concorrência); OCR não está disponível.')
    return { disponivel: true, representacao: 'texto extraído de PDF', nome: fonte.nome, texto: extraido.texto }
  }
  const extensao = nome.match(/\.([a-z0-9]+)$/u)?.[1] ?? ''
  if (FORMATOS_AUDIO_LOCAL.includes(extensao)) {
    const resultado = await transcreverAudioLocal(fonte.bytes, sinal, extensao)
    if (!resultado) return indisponivel('Transcrição local de áudio indisponível. Confira o transcritor, o formato e o limite de 2 MiB e 60 segundos.')
    return { disponivel: true, representacao: 'transcrição local de áudio', nome: fonte.nome, texto: resultado.texto, idioma: resultado.idioma }
  }
  if (nome.endsWith('.mp4')) return indisponivel('A ação ler não analisa vídeo. Para uma análise visual solicitada pelo usuário, use a ação analisar_video com este artifactId e obtenha nova autorização individual. Ela examina apenas um quadro próximo à metade, sem áudio, se houver decodificador e destino de visão comprovado.')
  if (/\.(webm|mov|mkv|avi)$/u.test(nome)) return indisponivel('Este formato de vídeo não é aceito para análise de quadro; somente MP4 compatível pode ser analisado pela ação analisar_video, com autorização e destino comprovado.')
  if (!/\.(txt|md|csv|tsv|json|xml|log)$/u.test(nome)) return indisponivel('Este formato não possui um leitor de texto disponível.')
  if (fonte.bytes.length > 16 * 1024) return indisponivel('O texto excede o limite de leitura de 16 KiB.')
  let texto: string
  try { texto = new TextDecoder('utf-8', { fatal: true }).decode(fonte.bytes) } catch { return indisponivel('O conteúdo não é texto UTF-8 válido.') }
  if ([...texto].some(caractere => { const c = caractere.charCodeAt(0); return c < 32 && c !== 9 && c !== 10 && c !== 13 || c === 127 })) {
    return indisponivel('O conteúdo contém bytes de controle incompatíveis com texto.')
  }
  return { disponivel: true, representacao: 'texto UTF-8', nome: fonte.nome, texto }
}
