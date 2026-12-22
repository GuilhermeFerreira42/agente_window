import type { Session } from '../../types'
import type { SessaoIndisponivel } from './sessionWriteQueue'
import { readSessionRecoveries } from './sessionRecovery'
import { SessionLoadNotices, SessionPersistenceNotice } from './SessionPersistenceNotice'
import type { SessionPersistenceIssue, useSessionPersistence } from './useSessionPersistence'

interface Props {
  sessions: Session[]
  excluindo: ReadonlySet<string>
  falhasExclusao: ReadonlyMap<string, string>
  sessionLoadPartial?: SessaoIndisponivel[]
  sessionLoadError: string | null | undefined
  persistence: ReturnType<typeof useSessionPersistence>
  handleDelete: (id: string) => Promise<void>
  retomarLimpezaExclusao: (id: string, revision: number) => Promise<void>
  retryHydration: () => void
}

export function AvisosDasSessoes({
  sessions, excluindo, falhasExclusao, sessionLoadPartial, sessionLoadError,
  persistence, handleDelete, retomarLimpezaExclusao, retryHydration,
}: Props) {
  return <>
      <SessionPersistenceNotice
        issues={[
          // P-C §2 — um aviso por conversa: o estado de exclusão tem precedência
          // sobre avisos de gravação antigos da mesma identidade.
          ...persistence.issues.filter((issue) => !excluindo.has(issue.session.id) && !falhasExclusao.has(issue.session.id)),
          ...[...excluindo]
            .map((id) => sessions.find((session) => session.id === id))
            .filter((session): session is Session => Boolean(session) && !sessionLoadPartial?.some(item => item.sessionId === session?.id && item.deletionRevision !== undefined))
            .map((session): SessionPersistenceIssue => ({ session, kind: 'excluindo', message: 'Exclusão em andamento. O histórico desta conversa será removido; as outras conversas ficam intactas.', backupAvailable: false })),
          ...[...falhasExclusao.entries()]
            .filter(([id]) => !sessionLoadPartial?.some(item => item.sessionId === id && item.deletionRevision !== undefined))
            .map(([id, message]) => sessions.find((session) => session.id === id) && { id, message, session: sessions.find((session) => session.id === id)! })
            .filter((entry): entry is { id: string; message: string; session: Session } => Boolean(entry))
            .map(({ session, message }): SessionPersistenceIssue => ({ session, kind: 'falha_exclusao', message, backupAvailable: false })),
          // P-C (PC-R2) — aviso da identidade EXCLUÍDA composto FORA de
          // `sessions.find`: a origem morta não está na lista (não reanexa),
          // mas o snapshot preservado ainda oferece uma cópia nova.
          ...readSessionRecoveries()
            .filter((recovery) => recovery.kind === 'excluida'
              && !sessions.some((session) => session.id === recovery.session.id)
              && !excluindo.has(recovery.session.id) && !falhasExclusao.has(recovery.session.id))
            .map((recovery): SessionPersistenceIssue => ({ session: recovery.session, kind: 'excluida', message: recovery.message, backupAvailable: true })),
        ]}
        recovering={persistence.recovering} onRecover={persistence.recover} onRetry={persistence.retry} onReload={persistence.reload} onExcluir={handleDelete} />
      {sessionLoadError && <div role="alert" className="session-persistence-notice"><p>{sessionLoadError}</p><button onClick={retryHydration}>Tentar carregar conversas novamente</button></div>}
      {!sessionLoadError && <SessionLoadNotices
        items={sessionLoadPartial}
        deleting={excluindo}
        failures={falhasExclusao}
        onResumeDeletion={retomarLimpezaExclusao}
        onReload={retryHydration}
      />}
  </>
}
