import type { SessionRecord, TombstoneDelecao } from './database'
import { consultarDelecao, deleteSessionRecord, getSessionRecordRaw, getDatabase, problemaSessaoExcluida } from './database'
import { PersistenceProblem } from './persistenceErrors'
import { novoCorrelationId, problemaDeEtapa, registrarEventoExclusao, codigoDoErroParaLog, type EtapaExclusao } from './diagnosticoDeExclusao'
import { deleteTranscript } from './transcripts'
import { executarPlanoAnexos, garantirCoberturaDoPlano, registrarPlanoAnexos, removerStagesDaSessao, type OpcoesLimpeza } from './attachments/limpeza'
import { removeWorktree, WorktreeDirtyError } from './worktrees'
import { diagnosticoLimpezaExplorer, limparRaizPrivadaDaSessao } from './limpezaExplorer'
import { fecharExplorerPrivadoDaSessao } from './explorerContextual'

// O tombstone mora no dono do catálogo (mesmo SQLite, primeira conexão);
// este módulo é a orquestração da limpeza. Reexporta para os consumidores.
export { consultarDelecao, problemaSessaoExcluida }
export type { TombstoneDelecao }
export type EstadoLimpeza = TombstoneDelecao['cleanupState']

export function sessaoExcluida(sessionId: string): boolean {
  return consultarDelecao(sessionId) !== undefined
}

function revisaoDoRegistro(record: SessionRecord): number {
  try {
    const parsed = JSON.parse(record.sessionJson) as { persistenceRevision?: number }
    return typeof parsed.persistenceRevision === 'number' && Number.isSafeInteger(parsed.persistenceRevision)
      ? parsed.persistenceRevision : 0
  } catch {
    return 0
  }
}

/** Registra (ou consulta) a identidade da tentativa. A revisão esperada tem de
 * bater com o registro atual; a identidade da PRIMEIRA tentativa vence — um
 * reenvio nunca remove um alvo diferente (mesma sessão + mesma revisão). */
export function iniciarOuConsultarDelecao(input: { sessionId: string; deletionId: string; expectedRevision: number }): TombstoneDelecao {
  const divergente = () => new PersistenceProblem(409, 'deletion_revision_mismatch',
    'A revisão desta conversa mudou durante a exclusão. Recarregue e tente novamente.')
  // R4 — retomada de tombstone já registrado: o plano de anexos volta a ser
  // verificado/refeito (idempotente) ANTES de qualquer operação destrutiva.
  // Um reenvio nunca encontra um alvo sem proteção de cobertura.
  const existente = consultarDelecao(input.sessionId)
  if (existente) {
    if (existente.revision !== input.expectedRevision) throw divergente()
    garantirCoberturaDoPlano(input.sessionId, undefined, 'preparar_exclusao')
    return existente
  }
  // R3 — tombstone + plano de anexos numa ÚNICA transação IMMEDIATE (só
  // consultas/inserts síncronos no mesmo SQLite): ou o par completo commita,
  // ou nada (rollback total). A falha de preparação nunca deixa tombstone
  // órfão sem plano nem plano parcial — o cliente recebe um código estável e
  // pode repetir com segurança.
  const db = getDatabase()
  let etapa: EtapaExclusao = 'preparar_exclusao'
  const transacao = db.transaction(() => {
    // Releitura sob a transação: outra instância pode ter registrado neste meio.
    const atual = consultarDelecao(input.sessionId)
    if (atual) {
      if (atual.revision !== input.expectedRevision) throw divergente()
      garantirCoberturaDoPlano(input.sessionId, undefined, 'preparar_exclusao')
      return
    }
    const record = getSessionRecordRaw(input.sessionId)
    if (record && revisaoDoRegistro(record) !== input.expectedRevision) throw divergente()
    db.prepare(`
      INSERT INTO session_deletions (session_id, deletion_id, revision, requested_at, cleanup_state)
      VALUES (?, ?, ?, ?, 'preparado')
      ON CONFLICT(session_id) DO NOTHING
    `).run(input.sessionId, input.deletionId, input.expectedRevision, Date.now())
    const tombstone = consultarDelecao(input.sessionId)
    if (!tombstone) throw new PersistenceProblem(503, 'session_cleanup_failed',
      'Não foi possível registrar a exclusão. Tente novamente.')
    if (tombstone.revision !== input.expectedRevision) throw divergente()
    etapa = 'registrar_plano_anexos'
    // C-3a (T27) — plano de anexos registrado ANTES de qualquer operação
    // destrutiva; sobrevive a reinício e é retomável em `executarLimpezaDelecao`.
    registrarPlanoAnexos(input.sessionId)
  })
  try {
    transacao.immediate()
  } catch (error) {
    if (error instanceof PersistenceProblem) throw error
    const correlationId = novoCorrelationId()
    registrarEventoExclusao({ correlationId, etapa, code: codigoDoErroParaLog(error), resultado: 'falha' })
    throw new PersistenceProblem(503, 'deletion_prepare_failed',
      'Não foi possível preparar a exclusão desta conversa (plano dos anexos). Nada foi excluído; tente novamente.', correlationId)
  }
  const tombstone = consultarDelecao(input.sessionId)
  if (!tombstone) throw new PersistenceProblem(503, 'session_cleanup_failed',
    'Não foi possível registrar a exclusão. Tente novamente.')
  return tombstone
}

/** Limpeza pendente gravada ANTES das operações destrutivas (fronteira de
 * reinício): a partir daqui qualquer interrupção retoma daqui. */
export function marcarLimpezaPendente(sessionId: string): void {
  getDatabase().prepare(`
    UPDATE session_deletions SET cleanup_state = 'limpeza_pendente'
    WHERE session_id = ? AND cleanup_state = 'preparado'
  `).run(sessionId)
}

/** Conclusão honesta: só chamada depois que o escopo prometido terminou. */
export function concluirLimpeza(sessionId: string): void {
  getDatabase().prepare(`
    UPDATE session_deletions SET cleanup_state = 'concluido'
    WHERE session_id = ? AND cleanup_state != 'concluido'
  `).run(sessionId)
}

/** Rollback exclusivo de uma primeira tentativa recusada (worktree sujo antes
 * de qualquer destruição). Nada além do estado `preparado` é desfeito. */
export function descartarTombstoneSePreparado(sessionId: string): boolean {
  const result = getDatabase().prepare(`
    DELETE FROM session_deletions WHERE session_id = ? AND cleanup_state = 'preparado'
  `).run(sessionId)
  return result.changes > 0
}

/** Retomada de limpeza interrompida (reinício em qualquer fronteira). */
export function deletionsPendentes(): TombstoneDelecao[] {
  return getDatabase().prepare(`
    SELECT session_id AS sessionId, deletion_id AS deletionId, revision,
      requested_at AS requestedAt, cleanup_state AS cleanupState
    FROM session_deletions WHERE cleanup_state != 'concluido'
      AND NOT EXISTS (SELECT 1 FROM session_deletion_notice_dismissals AS d WHERE d.deletion_id = session_deletions.deletion_id)
    ORDER BY requested_at
  `).all() as TombstoneDelecao[]
}

/** Dispensa apenas o aviso. A exclusão e suas evidências continuam registradas. */
export function dispensarAvisoDelecao(sessionId: string, revision: number): boolean {
  const atual = consultarDelecao(sessionId)
  if (!atual || atual.revision !== revision || atual.cleanupState !== 'limpeza_pendente' ||
      diagnosticoLimpezaExplorer(sessionId) !== 'efeito-incerto') return false
  getDatabase().prepare('INSERT OR IGNORE INTO session_deletion_notice_dismissals (deletion_id) VALUES (?)').run(atual.deletionId)
  return true
}

/** Executa a limpeza da sessão tombstonada de forma idempotente:
 * worktree (única etapa com recusa 409 e rollback de primeira tentativa) →
 * estado durável `limpeza_pendente` → transcrição → registro (cascata dos
 * mecanismos atuais remove grants/checkpoints/receipts/origins) → `concluido`. */
export async function executarLimpezaDelecao(sessionId: string, force: boolean, limpeza: OpcoesLimpeza = {}): Promise<TombstoneDelecao> {
  const tombstone = consultarDelecao(sessionId)
  if (!tombstone) throw new PersistenceProblem(409, 'deletion_state_missing',
    'Esta conversa não tem exclusão registrada. Recarregue e tente novamente.')
  if (tombstone.cleanupState === 'concluido') return tombstone
  // R4/R5 — portão único ANTES de qualquer operação destrutiva: a cobertura
  // completa do plano de anexos é re-verificada (e refeita, idempotente) aqui,
  // valendo tanto para a rota DELETE quanto para a retomada automática na
  // listagem. Sem cobertura, nada acontece e a exclusão fica pendente com
  // código estável (`deletion_plan_incomplete`) — nunca conclusão silenciosa.
  garantirCoberturaDoPlano(sessionId, limpeza.chatId, 'preparar_exclusao')
  const record = getSessionRecordRaw(sessionId)
  if (record?.worktreePath && record.workspacePath) {
    try {
      await removeWorktree(record.workspacePath, record.worktreePath, sessionId, force)
    } catch (error) {
      if (error instanceof WorktreeDirtyError) {
        if (consultarDelecao(sessionId)?.cleanupState === 'preparado') {
          // Nada destrutivo aconteceu ainda: devolve a proteção atual intacta
          // (o cliente oferece a confirmação específica de force, como antes).
          descartarTombstoneSePreparado(sessionId)
        }
        throw error
      }
      // Recusa de proteção (ex.: caminho fora do diretório gerenciado) vira
      // código estável PT-BR; o diretório alheio nunca é removido.
      throw new PersistenceProblem(503, 'session_cleanup_failed',
        'Não foi possível remover o worktree desta conversa. A exclusão continua registrada e será retomada.')
    }
  }
  marcarLimpezaPendente(sessionId)
  // R1 — cada etapa vira fase nos logs (vocabulário fechado) quando algo
  // inesperado escapa; a classe de falha segue a fronteira que a produziu.
  let etapaAtual: EtapaExclusao = 'limpeza_privada'
  try {
    fecharExplorerPrivadoDaSessao(sessionId)
    // C-3a (T27–T29/R12) — arquivos por plano ANTES de qualquer cascade: o
    // plano foi capturado no tombstone e a Lixeira decide cada privado.
    // Falha de item NÃO apaga evidência: a limpeza fica pendente (B06).
    if (!await limparRaizPrivadaDaSessao(sessionId, limpeza)) {
      const motivo = diagnosticoLimpezaExplorer(sessionId)
      const mensagem = motivo === 'lixeira-permissao' ? 'A Lixeira indicou uma recusa de permissão; a origem foi preservada. Confira o acesso antes de retomar.'
        : motivo === 'lixeira-outro-volume' ? 'A Lixeira está em outro volume; a origem foi preservada sem cópia e exclusão.'
        : motivo === 'lixeira-indisponivel' ? 'A Lixeira não está disponível; a origem foi preservada.'
        : motivo === 'lixeira-recusou' ? 'A Lixeira recusou a pasta privada; a origem foi preservada. Verifique a Lixeira e tente novamente.'
        : motivo === 'origem-inacessivel' ? 'Não foi possível verificar a pasta privada. Confira as permissões antes de retomar.'
        : 'A movimentação da pasta privada não foi confirmada. Confira a origem e a Lixeira; sem destino comprovado, a operação não será repetida.'
      throw new PersistenceProblem(503, 'session_cleanup_pending', mensagem)
    }
    etapaAtual = 'plano_anexos'
    const anexosCompletos = await executarPlanoAnexos(sessionId, limpeza)
    if (!anexosCompletos) {
      throw new PersistenceProblem(503, 'session_cleanup_pending', diagnosticoLimpezaExplorer(sessionId) === 'efeito-incerto'
        ? 'O resultado da movimentação de um anexo não foi confirmado. Confira a origem e a Lixeira; a operação não será repetida sem prova.'
        : 'Nem todos os arquivos privados desta conversa puderam ir para a Lixeira. A exclusão continua pendente; confira o estado antes de retomar.')
    }
    etapaAtual = 'stages'
    await removerStagesDaSessao(sessionId)
    if (record) { etapaAtual = 'transcript'; await deleteTranscript(record.slug, sessionId) }
    etapaAtual = 'registro'
    deleteSessionRecord(sessionId)
    etapaAtual = 'conclusao'
    concluirLimpeza(sessionId)
  } catch (error) {
    // Falha de limpeza NUNCA vira sucesso: estado fica `limpeza_pendente`,
    // código estável PT-BR, e a retomada continua disponível.
    if (error instanceof PersistenceProblem) throw error
    throw problemaDeEtapa(etapaAtual, 503, 'session_cleanup_failed',
      'Não foi possível concluir a limpeza desta conversa. A exclusão continua registrada e será retomada.', error)
  }
  return consultarDelecao(sessionId)!
}
