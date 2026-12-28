// ============================================================================
// domain/entradaAnexos.ts — normalização dos GESOS de entrada (puro).
//
// Por que existe: arrastar do Windows, arrastar da árvore do Explorer interno
// e colar (Ctrl+V) tinham três contratos diferentes e nenhum teste. Aqui a
// regra mora UMA vez e vale para a landing e para a conversa. Regras:
//
//   · arquivos do SO (Files) viram anexos LOCAIS (cópia; o original fica);
//   · itens do Explorer interno (application/vnd.code.tree.explorer, lista
//     JSON de URIs file://) viram REFERÊNCIAS de projeto — sem copiar bytes;
//   · o contrato legado application/vnd.code.session.file (um caminho) é lido
//     por compatibilidade, como referência;
//   · pastas arrastadas NÃO são recursivamente enviadas: o gesto vira aviso
//     explícito ("envie os arquivos") — decisão da entrega, sem recursão
//     acidental;
//   · colar preserva texto: se a área de transferência trouxer texto E mídia,
//     o texto continua indo para o campo e os arquivos viram anexos;
//   · NADA aqui envia a mensagem — a confirmação é sempre do dono do envio;
//   · identidade de referência é gerada NA SELEÇÃO (uploadId estável) para
//     retry/perda de ACK convergirem na MESMA tentativa no servidor.
//
// Sem DOM, sem fetch: a UI entrega estruturas mínimas (FileLike, itens) e
// este módulo decide. Testável em Node com File sintético.
// ============================================================================
import type { Attachment } from '../types'

// Conversão local URI file:// → path POSIX (mesma convenção congelada do
// Explorer: caminho cru, sem percent-encoding; no Windows "/C:/x" é reaceito
// pelo servidor). Inline de propósito: domínio NÃO importa abaixo do barrel
// do módulo (fronteira LEGO, FT-01).
function caminhoDaUri(uri: string): string {
  const raw = uri.startsWith('file://') ? uri.slice('file://'.length) : uri
  const parts: string[] = []
  for (const seg of raw.split('/')) {
    if (seg === '' || seg === '.') continue
    if (seg === '..') { parts.pop(); continue }
    parts.push(seg)
  }
  return `/${parts.join('/')}`
}

function basenameDaUri(uri: string): string {
  const p = caminhoDaUri(uri)
  const idx = p.lastIndexOf('/')
  return idx < 0 ? p : p.slice(idx + 1)
}

/** MIME publicado pela árvore do Explorer (JSON array de URIs file://). */
export const MIME_ARVORE_EXPLORER = 'application/vnd.code.tree.explorer'
/** Contrato legado: um único caminho simples. */
export const MIME_LEGADO_SESSAO = 'application/vnd.code.session.file'
/** MIME padrão de arquivos do sistema. */
export const MIME_ARQUIVOS = 'Files'

export interface EntradaArquivo {
  readonly tipo: 'arquivo'
  readonly file: File
}
export interface EntradaReferencia {
  readonly tipo: 'referencia'
  /** URI file:// como publicada pelo Explorer (identidade de origem). */
  readonly uri: string
  /** Caminho para o endpoint de referência (absoluto dentro do workspace). */
  readonly caminho: string
  /** Nome de exibição (basename) — nunca autoridade. */
  readonly nome: string
  /** Identidade ESTÁVEL da tentativa (retry/ACK perdido reusam este id). */
  readonly uploadId: string
}
export type ItemEntrada = EntradaArquivo | EntradaReferencia

export interface ResultadoEntrada {
  readonly itens: ItemEntrada[]
  /** Avisos honestos para o usuário (pastas, MIME inválido…). Nunca silenciosos. */
  readonly avisos: string[]
  /** Texto comum presente na área de transferência (colagem). */
  readonly temTexto: boolean
}

/** Estrutura MÍNIMA do item de dataTransfer (o que a UI consegue entregar). */
export interface ItemTransferencia {
  readonly kind: string
  readonly type: string
  getAsFile(): File | null
  webkitGetAsEntry?(): { readonly isDirectory: boolean } | null
}
export interface TransferenciaLike {
  readonly types: readonly string[]
  readonly files: ArrayLike<File>
  readonly items?: ArrayLike<ItemTransferencia>
  getData(tipo: string): string
}

const AVISO_PASTA = 'Pastas não são enviadas nesta versão — arraste os arquivos de dentro delas.'
const AVISO_ARVORE_INVALIDA = 'Itens do Explorer interno não puderam ser lidos; nada foi anexado.'
const AVISO_REFERENCIA_FORA = 'Item do Explorer ignorado: não é um arquivo file:// reconhecível.'

/** UUID v4 — isolado para testes injetarem determinismo. */
export type GeradorId = () => string
const uuidPadrao: GeradorId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto
  ? crypto.randomUUID()
  : `id-${Date.now()}-${Math.random().toString(36).slice(2)}`)

function avisosDeItens(itens: ArrayLike<ItemTransferencia> | undefined): string[] {
  const avisos: string[] = []
  if (!itens) return avisos
  let pastas = 0
  for (let i = 0; i < itens.length; i += 1) {
    const item = itens[i]
    if (item?.kind !== 'file') continue
    try {
      if (item.webkitGetAsEntry?.()?.isDirectory) pastas += 1
    } catch {
      // Entrada ilegível: não trava o gesto; o arquivo (se houver) ainda vale.
    }
  }
  if (pastas > 0) avisos.push(AVISO_PASTA)
  return avisos
}

function arquivosDeItems(itens: ArrayLike<ItemTransferencia> | undefined): File[] {
  if (!itens) return []
  const saida: File[] = []
  const vistos = new Set<string>()
  for (let i = 0; i < itens.length; i += 1) {
    const item = itens[i]
    if (item?.kind !== 'file') continue
    const file = item.getAsFile()
    if (!file) continue
    const chave = `${file.name}:${file.size}:${file.lastModified}`
    if (vistos.has(chave)) continue
    vistos.add(chave)
    saida.push(file)
  }
  return saida
}

function arquivosDeFiles(files: ArrayLike<File> | undefined): File[] {
  if (!files) return []
  const saida: File[] = []
  for (let i = 0; i < files.length; i += 1) {
    const file = files[i]
    if (file) saida.push(file)
  }
  return saida
}

/** Lê a lista JSON de URIs publicada pela árvore (adapter do MIME; core intocado). */
export function lerUrisDaArvore(json: string): { uris: string[]; invalidas: number } {
  let bruto: unknown
  try {
    bruto = JSON.parse(json)
  } catch {
    return { uris: [], invalidas: 1 }
  }
  const lista = Array.isArray(bruto) ? bruto : [bruto]
  const uris: string[] = []
  let invalidas = 0
  for (const item of lista) {
    if (typeof item === 'string' && item.startsWith('file://')) uris.push(item)
    else if (item && typeof item === 'object' && typeof (item as { resource?: unknown }).resource === 'string'
      && String((item as { resource: string }).resource).startsWith('file://')) {
      uris.push(String((item as { resource: string }).resource))
    } else invalidas += 1
  }
  return { uris, invalidas }
}

function referenciaDeUri(uri: string, novoId: GeradorId): EntradaReferencia | null {
  const caminho = caminhoDaUri(uri)
  // uriPath normaliza para posix; no Windows o servidor reaceita "/C:/x".
  if (!caminho || caminho === '/') return null
  const nome = basenameDaUri(uri)
  if (!nome) return null
  return { tipo: 'referencia', uri, caminho, nome, uploadId: novoId() }
}

/** Normaliza um DROP (Windows → compositor, Explorer → compositor). */
export function normalizarDrop(transferencia: TransferenciaLike, novoId: GeradorId = uuidPadrao): ResultadoEntrada {
  const avisos = avisosDeItens(transferencia.items)
  const itens: ItemEntrada[] = []

  // 1) Arquivos do sistema têm prioridade de bytes (nunca são referência).
  const dosFiles = arquivosDeFiles(transferencia.files)
  const dosItems = dosFiles.length > 0 ? [] : arquivosDeItems(transferencia.items)
  for (const file of (dosFiles.length > 0 ? dosFiles : dosItems)) itens.push({ tipo: 'arquivo', file })

  // 2) Árvore do Explorer: lista JSON de URIs → referências identificáveis.
  if (transferencia.types.includes(MIME_ARVORE_EXPLORER)) {
    const { uris, invalidas } = lerUrisDaArvore(transferencia.getData(MIME_ARVORE_EXPLORER))
    if (invalidas > 0 || uris.length === 0) avisos.push(AVISO_ARVORE_INVALIDA)
    for (const uri of uris) {
      const referencia = referenciaDeUri(uri, novoId)
      if (referencia) itens.push(referencia)
      else avisos.push(AVISO_REFERENCIA_FORA)
    }
  } else if (transferencia.types.includes(MIME_LEGADO_SESSAO)) {
    const caminho = transferencia.getData(MIME_LEGADO_SESSAO).trim()
    if (caminho) {
      const uri = caminho.startsWith('file://') ? caminho : `file://${caminho.startsWith('/') ? '' : '/'}${caminho}`
      const referencia = referenciaDeUri(uri, novoId)
      if (referencia) itens.push(referencia)
      else avisos.push(AVISO_REFERENCIA_FORA)
    }
  }

  return { itens, avisos, temTexto: false }
}

/** Normaliza uma COLAGEM. O texto nunca é decidido aqui — só sinalizada. */
export function normalizarColagem(area: TransferenciaLike, novoId: GeradorId = uuidPadrao): ResultadoEntrada {
  const avisos = avisosDeItens(area.items)
  const itens: ItemEntrada[] = []

  const dosFiles = arquivosDeFiles(area.files)
  const dosItems = arquivosDeItems(area.items)
  // Chrome lista o MESMO arquivo em files e items: deduplicar por metadados.
  const vistos = new Set<string>()
  for (const file of [...dosFiles, ...dosItems]) {
    const chave = `${file.name}:${file.size}:${file.lastModified}:${file.type}`
    if (vistos.has(chave)) continue
    vistos.add(chave)
    itens.push({ tipo: 'arquivo', file })
  }

  const temTexto = Boolean(area.getData('text/plain'))
  return { itens, avisos, temTexto }
}

/** Anexo local a partir de um File (identidade estável por metadados). */
export function anexoLocal(file: File, novoId: GeradorId = uuidPadrao): Attachment {
  // Nome+tamanho+data impedem duplicata do mesmo gesto e permitem que um
  // ARQUIVO ALTERADO seja selecionado de novo.
  const identity = [file.name, file.size, file.lastModified, file.type].join(':')
  return {
    id: `local:${identity}`,
    name: file.name,
    bytes: file.size,
    kind: 'local',
    uploadId: novoId(),
    estado: 'selecionado',
  }
}

/** Anexo-referência a partir do item normalizado (workspace com pasta). */
export function anexoDeReferencia(entrada: EntradaReferencia): Attachment {
  return {
    id: `workspace:${entrada.caminho}`,
    name: entrada.nome,
    kind: 'workspace',
    estado: 'selecionado',
    uploadId: entrada.uploadId,
    referencia: entrada.caminho,
  }
}

/** Referência a partir de um resultado de busca de arquivo (nome + caminho). */
export function anexoDeResultadoWorkspace(resultado: { caminho: string; nome: string }, novoId: GeradorId = uuidPadrao): Attachment {
  return {
    id: `workspace:${resultado.caminho}`,
    name: resultado.nome,
    kind: 'workspace',
    estado: 'selecionado',
    uploadId: novoId(),
    referencia: resultado.caminho,
  }
}

/**
 * Insere `inserir` na seleção [inicio, fim) sem tocar o resto — usado quando a
 * colagem traz texto JUNTO com mídia: a mídia vira anexo e o texto entra no
 * cursor como se fosse digitado (decisão mista do gesto).
 */
export function inserirTextoNoSelecao(atual: string, inicio: number, fim: number, inserir: string): { texto: string; cursor: number } {
  const antes = atual.slice(0, Math.max(0, inicio))
  const depois = atual.slice(Math.max(inicio, fim))
  return { texto: `${antes}${inserir}${depois}`, cursor: antes.length + inserir.length }
}
