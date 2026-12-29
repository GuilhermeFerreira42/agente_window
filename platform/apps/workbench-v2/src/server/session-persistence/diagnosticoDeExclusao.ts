// R1 (proposta 2026-12-24) — diagnóstico observável e sanitizado da exclusão.
//
// O catch-all do plugin descartava a causa: 500 `session_persistence_error`
// com a mesma mensagem para qualquer exceção, sem código, sem etapa e sem id
// de correlação — a falha era impossível de reconstruir depois do fato. Este
// módulo fecha essa lacuna com regras duras:
//
//  - `etapa`: vocabulário FECHADO do fluxo da exclusão (nada de texto livre);
//  - `code`: código fechado — `persistence_problem:<code>`, errno/SQLite
//    validado por allowlist, ou `erro_desconhecido`. Nunca a mensagem crua
//    da exceção (carrega caminhos, nomes e conteúdo);
//  - `correlationId`: UUID aleatório por falha; vincula aviso↔log, não
//    identifica pessoa nem dado;
//  - chaves gravadas: exatamente {ts, correlationId, etapa, code, resultado}.
//
// O log vai para <diretório de dados>/logs/exclusao.log (fora do repositório,
// ao lado do perfil), uma linha JSON por evento. Diagnóstico NUNCA derruba a
// exclusão: qualquer falha ao gravar o log é engolida.
import { appendFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { getAppDir } from './paths'
import { PersistenceProblem } from './persistenceErrors'

export type EtapaExclusao =
  | 'captura_global'        // exceção não classificada no catch-all do plugin
  | 'guarda_execucao'       // PC-R1: sessão em execução
  | 'intent_publicacao'     // fila P-B: gravação em publicação
  | 'preparar_exclusao'     // tombstone + plano de anexos (transação única)
  | 'registrar_plano_anexos' // captura de ownership dos anexos (dentro da preparação)
  | 'limpeza_privada'       // pasta privada do Explorer → Lixeira
  | 'plano_anexos'          // movimentação dos anexos privados → Lixeira
  | 'stages'                // stages temporários
  | 'transcript'            // transcrição
  | 'registro'              // registro do catálogo
  | 'conclusao'             // conclusão do tombstone

export type ResultadoExclusao = 'ok' | 'falha'

export interface EventoExclusao {
  correlationId: string
  etapa: EtapaExclusao
  code: string
  resultado: ResultadoExclusao
}

const ALLOW_CODE = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,63}$/

/** Reduz qualquer exceção a um código fechado — nunca a mensagem crua. */
export function codigoDoErroParaLog(error: unknown): string {
  if (error instanceof PersistenceProblem) return `persistence_problem:${error.code}`
  const bruto = (error as { code?: unknown } | null | undefined)?.code
  if (typeof bruto === 'string' && ALLOW_CODE.test(bruto)) return bruto
  return 'erro_desconhecido'
}

export function novoCorrelationId(): string {
  return randomUUID()
}

/** Grava UMA linha JSON com as chaves permitidas. Nunca lança. */
export function registrarEventoExclusao(evento: EventoExclusao): void {
  try {
    const dir = join(getAppDir(), 'logs')
    mkdirSync(dir, { recursive: true })
    const linha = JSON.stringify({
      ts: Date.now(),
      correlationId: evento.correlationId,
      etapa: evento.etapa,
      code: evento.code,
      resultado: evento.resultado,
    })
    appendFileSync(join(dir, 'exclusao.log'), `${linha}\n`)
  } catch {
    // diagnóstico nunca afeta o fluxo da exclusão
  }
}

/**
 * Cria o `PersistenceProblem` de uma etapa conhecida: registra o evento com um
 * `correlationId` novo (ou reutiliza um existente) e devolve o problem JÁ com o
 * id — as respostas HTTP vinculam aviso↔log sem expor dados.
 */
export function problemaDeEtapa(
  etapa: EtapaExclusao,
  status: number,
  code: string,
  message: string,
  error?: unknown,
): PersistenceProblem {
  const correlationId = novoCorrelationId()
  registrarEventoExclusao({
    correlationId,
    etapa,
    code: error === undefined ? `persistence_problem:${code}` : codigoDoErroParaLog(error),
    resultado: 'falha',
  })
  return new PersistenceProblem(status, code, message, correlationId)
}
