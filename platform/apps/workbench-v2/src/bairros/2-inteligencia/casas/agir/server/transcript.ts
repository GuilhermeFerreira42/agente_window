import { createHash } from 'node:crypto'
import type { EventoAgir, FerramentaId, LocalizadorFerramenta } from '../contract'
import type { ResultadoAgir } from './agir'
import type { RepresentacaoPreparada } from './representacoesMediadas'

export interface OriginaisNoTranscript {
  tarefaMessageId: string
  /** Digest da tarefa autorizada, não seu texto nem conteúdo do arquivo. */
  textoHash: string
  /** Digest do destino fixado, sem URL, credencial ou payload. */
  destinoHash: string
  fontes: { messageId: string; artifactId: string; sha256: string; formato: 'wav' | 'mp4' | 'pdf' | 'imagem' | 'quadro' | 'amostras-video' | 'texto-pdf' | 'transcricao'; audioVideo?: 'comprovado' | 'nao-comprovado' }[]
}

export interface VisaoNoTranscript {
  tarefaMessageId: string
  textoHash: string
  destinoHash: string
  fontes: { artifactId: string; sha256: string; representacao: 'imagem-original' | 'imagem-preparada' | 'quadro' }[]
}

export interface MediadosNoTranscript {
  tentativaId: string
  tarefaMessageId: string
  textoHash: string
  destinoHash: string
  instantesVideoMs?: number[]
  intervalosFalaMs?: { inicioMs: number; fimMs: number }[]
  fonteLocal?: { caminho: string; sha256: string }
  representacoes: RepresentacaoPreparada[]
}

export type EventoTranscriptAgir =
  | { tipo: 'mediados'; estado: 'envio-possivel' | 'concluido' | 'nao-enviado'; detalhes: MediadosNoTranscript }
  | { tipo: 'fonte-local'; caminho: string; sha256: string; artifactId: string; tarefaMessageId: string }
  | { tipo: 'visao'; estado: 'envio-possivel' | 'concluido' | 'nao-enviado'; detalhes: VisaoNoTranscript }
  | { tipo: 'originais'; estado: 'envio-possivel' | 'concluido' | 'nao-enviado'; detalhes: OriginaisNoTranscript }
  | { tipo: 'iteracao'; iteracao: number }
  | { tipo: 'chamada' | 'aprovacao_solicitada'; chamadaId: string; ferramenta: FerramentaId }
  | { tipo: 'aprovacao_decidida'; chamadaId: string; permitido: boolean }
  | { tipo: 'referencia'; chamadaId: string; localizador: LocalizadorFerramenta }
  | { tipo: 'recuperacao'; chamadaId: string; acao: 'buscar' | 'ler'; fontes: string[] }
  | { tipo: 'resultado'; chamadaId: string; ferramenta: FerramentaId; ok: boolean; efeitoIniciado: boolean }
  | { tipo: 'encerramento'; status: ResultadoAgir['status'] }

export interface RegistroExecucaoAgir {
  sessionId: string
  chatId: string
  runId: string
  anterior?: string
  turnoId?: string
  pedidoId?: string
  categoria?: 'historico' | 'retomada'
  /** C-1 — Chat registra execução sem raiz (`null`): nenhum território de pasta. */
  raiz: string | null
  alvo?: { providerId: string; modelId: string }
  eventos: readonly EventoTranscriptAgir[]
}

export function registrarExecucao(runId: string) {
  const eventos: EventoTranscriptAgir[] = []
  const chamadas = new Map<string, string>()
  return {
    eventos,
    observar(evento: EventoAgir): void {
      switch (evento.type) {
        case 'iteracao':
          eventos.push({ tipo: 'iteracao', iteracao: evento.iteracao })
          break
        case 'tool':
          // Provider tool IDs are external data and can repeat between iterations.
          chamadas.set(evento.pedido.id, createHash('sha256').update(`${runId}:${eventos.length}`).digest('hex'))
          eventos.push({
            tipo: 'chamada',
            chamadaId: chamadas.get(evento.pedido.id)!,
            ferramenta: evento.pedido.ferramenta,
          })
          break
        case 'approval': {
          const chamadaId = chamadas.get(evento.pedido.id)
          if (chamadaId) eventos.push({ tipo: 'aprovacao_solicitada', chamadaId, ferramenta: evento.pedido.ferramenta })
          break
        }
        case 'tool_result': {
          const chamadaId = chamadas.get(evento.id)
          if (chamadaId) eventos.push({ tipo: 'resultado', chamadaId, ferramenta: evento.ferramenta, ok: evento.ok, efeitoIniciado: evento.efeitoIniciado === true })
          break
        }
      }
    },
    decisao(id: string, permitido: boolean): void {
      const chamadaId = chamadas.get(id)
      if (chamadaId) eventos.push({ tipo: 'aprovacao_decidida', chamadaId, permitido })
    },
    localizar(id: string, localizador: LocalizadorFerramenta): void {
      const chamadaId = chamadas.get(id)
      if (chamadaId) eventos.push({ tipo: 'referencia', chamadaId, localizador })
    },
    recuperar(id: string, acao: 'buscar' | 'ler', fontes: string[]): void {
      const chamadaId = chamadas.get(id)
      if (chamadaId) eventos.push({ tipo: 'recuperacao', chamadaId, acao, fontes })
    },
  }
}
