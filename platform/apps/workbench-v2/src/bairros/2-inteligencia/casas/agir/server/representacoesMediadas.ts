// Classificação privada de um resultado aprovado da ferramenta de anexos.
// A execução local NÃO é um envio. Esta função não grava nem transmite nada:
// prepara somente metadados para uma intenção na fronteira de um fetch futuro.
import { createHash } from 'node:crypto'
import type { ResultadoFerramenta } from '../contract'

export type AcaoMediada = 'listar' | 'ler' | 'listar_zip' | 'extrair_zip' | 'analisar_video'
export type RepresentacaoMediada = 'lista-fontes' | 'texto-utf8' | 'texto-pdf' | 'transcricao-audio' |
  'lista-zip' | 'item-zip' | 'analise-quadro' | 'quadro-video' | 'amostras-video' | 'indisponibilidade'
export interface OrigemMediada {
  acao: AcaoMediada
  artifactId?: string
  sha256: string
  indice?: number
  nomeFonte?: string
}
export interface RepresentacaoPreparada {
  origem: OrigemMediada
  representacao: RepresentacaoMediada
  /** Digest do resultado enviado, ou dos bytes PNG no envio direto de um quadro. */
  resultadoHash: string
}
const hashValido = (valor: unknown): valor is string => typeof valor === 'string' && /^[a-f0-9]{64}$/.test(valor)
const idValido = (valor: unknown): valor is string => typeof valor === 'string' && /^[\w-]{1,200}$/.test(valor)
const objeto = (valor: unknown): valor is Record<string, unknown> => !!valor && typeof valor === 'object' && !Array.isArray(valor)

/** Recusa resultados que não correspondam à ação, em vez de inventar representação. */
export function classificarResultadoMediado(origem: OrigemMediada, resultado: ResultadoFerramenta): RepresentacaoPreparada | undefined {
  if (!origem || !hashValido(origem.sha256) || !resultado.ok || typeof resultado.conteudo !== 'string') return undefined
  if (origem.acao === 'listar' ? origem.artifactId !== undefined : !idValido(origem.artifactId)) return undefined
  if (origem.acao === 'extrair_zip' ? !Number.isSafeInteger(origem.indice) || origem.indice! < 0 : origem.indice !== undefined) return undefined
  let valor: unknown
  try { valor = JSON.parse(resultado.conteudo) } catch { return undefined }
  let representacao: RepresentacaoMediada | undefined
  if (origem.acao === 'listar' && Array.isArray(valor)) representacao = 'lista-fontes'
  else if (origem.acao === 'listar_zip' && Array.isArray(valor)) representacao = 'lista-zip'
  else if (origem.acao === 'extrair_zip' && objeto(valor) && idValido(valor.artifactId) && typeof valor.nome === 'string') representacao = 'item-zip'
  else if ((origem.acao === 'ler' || origem.acao === 'analisar_video') && objeto(valor)) {
    if (valor.disponivel === false && typeof valor.motivo === 'string') representacao = 'indisponibilidade'
    else if (valor.disponivel === true && typeof valor.texto === 'string') {
      if (origem.acao === 'ler') {
        if (valor.representacao === 'texto UTF-8') representacao = 'texto-utf8'
        else if (valor.representacao === 'texto extraído de PDF') representacao = 'texto-pdf'
        else if (valor.representacao === 'transcrição local de áudio') representacao = 'transcricao-audio'
      } else if (valor.representacao === 'análise visual de quadro selecionado próximo à metade') representacao = 'analise-quadro'
    }
  }
  if (!representacao) return undefined
  return { origem: { acao: origem.acao, sha256: origem.sha256,
    ...(origem.artifactId !== undefined ? { artifactId: origem.artifactId } : {}),
    ...(origem.indice !== undefined ? { indice: origem.indice } : {}),
    ...(origem.artifactId && origem.nomeFonte ? { nomeFonte: origem.nomeFonte } : {}) },
  representacao, resultadoHash: createHash('sha256').update(resultado.conteudo).digest('hex') }
}
