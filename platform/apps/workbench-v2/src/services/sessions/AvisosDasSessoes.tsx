import { TriangleAlert } from 'lucide-react'
import type { Session } from '../../types'
import type { SessaoIndisponivel } from './sessionWriteQueue'
import { readSessionRecoveries } from './sessionRecovery'
import { SessionLoadNotices, SessionPersistenceNotice } from './SessionPersistenceNotice'
import type { SessionPersistenceIssue, useSessionPersistence } from './useSessionPersistence'
import type { FalhaExclusao } from '../../shell/useExclusaoDeSessao'

interface Props {
  sessions: Session[]
  excluindo: ReadonlySet<string>
  falhasExclusao: ReadonlyMap<string, FalhaExclusao>
  sessionLoadPartial?: SessaoIndisponivel[]
  sessionLoadError: string | null | undefined
  persistence: ReturnType<typeof useSessionPersistence>
  handleDelete: (id: string) => Promise<void>
  retomarLimpezaExclusao: (id: string, revision: number) => Promise<void>
  /** C-CHATS — retomada explícita de exclusão de UM chat. */
  onResumeChatDeletion?: (sessionId: string, chatId: string, revision: number) => Promise<void>
  /** C-CHATS — nova tentativa no caminho normal (falha antes do tombstone). */
  onRetryChatFresh?: (sessionId: string, chatId: string) => void
  retomandoChats?: ReadonlySet<string>
  falhasExclusaoChat?: ReadonlyMap<string, import('../../shell/useExclusaoDeChat').FalhaExclusaoDoChat>
  retryHydration: () => void
}

export function AvisosDasSessoes({
  sessions, excluindo, falhasExclusao, sessionLoadPartial, sessionLoadError,
  persistence, handleDelete, retomarLimpezaExclusao, onResumeChatDeletion, onRetryChatFresh, retomandoChats, falhasExclusaoChat, retryHydration,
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
            .map(([id, falha]) => sessions.find((session) => session.id === id) && { id, falha, session: sessions.find((session) => session.id === id)! })
            .filter((entry): entry is { id: string; falha: FalhaExclusao; session: Session } => Boolean(entry))
            .map(({ session, falha }): SessionPersistenceIssue => ({
              session,
              kind: 'falha_exclusao',
              message: falha.mensagem,
              backupAvailable: false,
              // R6 — código estável + id de correlação (copiável; sem dados da conversa).
              detalheTecnico: [falha.codigo, falha.correlationId].filter(Boolean).join(' · ') || undefined,
            })),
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
      {sessionLoadError && <div role="alert" className="session-persistence-notice"><TriangleAlert className="session-persistence-notice-icon" size={18} aria-hidden="true" /><div className="session-persistence-notice-body"><p>{sessionLoadError}</p></div><button onClick={retryHydration}>Tentar carregar conversas novamente</button></div>}
      {!sessionLoadError && <SessionLoadNotices
        items={sessionLoadPartial}
        deleting={excluindo}
        failures={falhasExclusao}
        onResumeDeletion={retomarLimpezaExclusao}
        onResumeChatDeletion={onResumeChatDeletion}
        onRetryChatFresh={onRetryChatFresh}
        retomandoChats={retomandoChats}
        falhasExclusaoChat={falhasExclusaoChat}
        onReload={retryHydration}
      />}
  </>
}
