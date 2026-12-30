import { useState, type MouseEvent, type ReactNode } from 'react'
import type { SessaoIndisponivel } from './sessionWriteQueue'
import type { SessionPersistenceIssue } from './useSessionPersistence'
import { TriangleAlert, ChevronRight } from 'lucide-react'
import { dismissDeletionNotice } from './sessionsClient'
import type { FalhaExclusaoDoChat } from '../../shell/useExclusaoDeChat'
import './sessionPersistence.css'

const MENSAGENS_MOTIVO: Record<string, string> = {
  'lixeira-permissao': 'A Lixeira indicou uma recusa de permissão. A origem permanece preservada; confira o acesso e tente novamente.',
  'lixeira-outro-volume': 'A Lixeira está em outro volume. A origem permanece preservada; não é feita cópia seguida de exclusão.',
  'lixeira-indisponivel': 'A Lixeira não está disponível. A origem permanece preservada; configure a Lixeira e tente novamente.',
  'lixeira-recusou': 'A Lixeira recusou a pasta privada. A origem permanece preservada; verifique a Lixeira e tente novamente.',
  'efeito-incerto': 'A movimentação não foi confirmada. Confira a origem e a Lixeira; sem destino comprovado, a operação não será repetida. Nada será apagado permanentemente.',
  'origem-inacessivel': 'Não foi possível verificar a pasta privada. Confira permissões e tente novamente.',
}

/** Texto honesto para a exclusão pendente — primeiro o código do servidor
 * (R2), depois o motivo sanitizado da Lixeira (vocabulário fechado). */
function mensagemDePendencia(code: string | undefined, motivoLimpeza: string | undefined): string {
  if (code === 'deletion_plan_incomplete') {
    return 'Não foi possível preparar o índice dos anexos desta exclusão. Nada foi destruído; tente retomar.'
  }
  if (code === 'deletion_prepare_failed') {
    return 'A exclusão não pôde ser preparada no servidor. Nada foi destruído; recarregue e tente novamente.'
  }
  if (code === 'chat_cleanup_pending') {
    return (motivoLimpeza && MENSAGENS_MOTIVO[motivoLimpeza])
      ?? 'Ainda falta mover anexos privados desta conversa para a Lixeira. As demais conversas e esta sessão ficam intactas.'
  }
  return (motivoLimpeza && MENSAGENS_MOTIVO[motivoLimpeza]) ?? 'Ainda falta mover anexos privados para a Lixeira.'
}

function AvisosDeExclusao({ titulo, total, children }: { titulo: string; total: number; children: ReactNode }) {
  if (total === 0) return null
  return <details className="session-deletion-notices">
    <summary>
      <TriangleAlert className="session-deletion-notices-icon" size={16} aria-hidden="true" />
      <span className="session-deletion-notices-text">{titulo} ({total})</span>
      <ChevronRight className="session-deletion-notices-chevron" size={16} aria-hidden="true" />
    </summary>
    <div className="session-deletion-notices-panel">{children}</div>
  </details>
}

export function SessionLoadNotices({ items = [], deleting, failures, onResumeDeletion, onResumeChatDeletion, onRetryChatFresh, onReload, retomandoChats = new Set<string>(), falhasExclusaoChat }: {
  items?: SessaoIndisponivel[]
  deleting: ReadonlySet<string>
  failures: ReadonlyMap<string, { mensagem: string }>
  onResumeDeletion: (id: string, revision: number) => Promise<void>
  /** C-CHATS — retomada explícita de exclusão de UM chat (revisão do tombstone). */
  onResumeChatDeletion?: (sessionId: string, chatId: string, revision: number) => Promise<void>
  /** C-CHATS — nova tentativa no caminho normal (falha antes do tombstone). */
  onRetryChatFresh?: (sessionId: string, chatId: string) => void
  retomandoChats?: ReadonlySet<string>
  falhasExclusaoChat?: ReadonlyMap<string, FalhaExclusaoDoChat>
  onReload: () => void
}) {
  const [avisos, setAvisos] = useState<Record<string, 'salvando' | 'dispensado' | 'falhou'>>({})
  const dispensar = async (id: string, revisao: number) => {
    const chave = JSON.stringify([id, revisao])
    setAvisos(atual => ({ ...atual, [chave]: 'salvando' }))
    try {
      await dismissDeletionNotice(id, revisao)
      setAvisos(atual => ({ ...atual, [chave]: 'dispensado' }))
    } catch {
      setAvisos(atual => ({ ...atual, [chave]: 'falhou' }))
    }
  }
  const chatPendentes = onResumeChatDeletion
    ? items.filter(item => item.code === 'chat_cleanup_pending' && typeof item.chatId === 'string' && typeof item.chatDeletionRevision === 'number')
    : []
  const chatIdsPendentes = new Set(chatPendentes.map(item => item.sessionId + '\u0000' + item.chatId))
  const semChatPendentes = items.filter(item => !(item.code === 'chat_cleanup_pending' && chatIdsPendentes.has(item.sessionId + '\u0000' + (item.chatId ?? ''))))
  const unavailable = semChatPendentes.filter(item => item.deletionRevision === undefined)
  const pendentes = semChatPendentes.flatMap(item => {
    if (item.deletionRevision === undefined) return []
    const aviso = avisos[JSON.stringify([item.sessionId, item.deletionRevision])]
    return aviso === 'dispensado' ? [] : [{ ...item, deletionRevision: item.deletionRevision, aviso }]
  })
  return <>
    <AvisosDeExclusao titulo="Exclusões pendentes" total={pendentes.length}>
    {pendentes.map(({ sessionId, titulo, deletionRevision, motivoLimpeza, code, aviso }) => (
      <div key={sessionId} role="alert" className="session-persistence-notice">
        <TriangleAlert className="session-persistence-notice-icon" size={18} aria-hidden="true" />
        <div className="session-persistence-notice-body">
          <strong>Exclusão pendente: {titulo ?? sessionId}</strong>
          <p>{deleting.has(sessionId) ? 'Encaminhando os anexos privados à Lixeira…'
            : failures.get(sessionId)?.mensagem ?? mensagemDePendencia(code, motivoLimpeza)}</p>
        </div>
        {aviso === 'falhou' && <p>Não foi possível ocultar o aviso. Tente novamente.</p>}
        <button type="button" disabled={deleting.has(sessionId) || aviso === 'salvando'}
          onClick={() => void onResumeDeletion(sessionId, deletionRevision)}>{motivoLimpeza === 'efeito-incerto' ? 'Verificar exclusão' : 'Retomar exclusão'}</button>
        <button type="button" disabled={deleting.has(sessionId) || aviso === 'salvando'}
          title="Oculta este aviso e preserva os arquivos e o registro da exclusão pendente"
          onClick={() => void dispensar(sessionId, deletionRevision)}>Dispensar aviso</button>
      </div>
    ))}
    </AvisosDeExclusao>
    <AvisosDeExclusao titulo="Exclusões de conversas não concluídas" total={falhasExclusaoChat?.size ?? 0}>
    {[...(falhasExclusaoChat?.entries() ?? [])].map(([chave, falha]) => {
      const corte = chave.indexOf(':')
      const sessionId = corte > 0 ? chave.slice(0, corte) : chave
      const chatId = corte > 0 ? chave.slice(corte + 1) : ''
      const chaveDest = `${sessionId}:${chatId}`
      const emCurso = retomandoChats.has(chaveDest)
      const retomar = falha.chatDeletionRevision !== undefined && onResumeChatDeletion
        ? () => void onResumeChatDeletion(sessionId, chatId, falha.chatDeletionRevision!)
        : onRetryChatFresh ? () => onRetryChatFresh(sessionId, chatId) : undefined
      return (
        <div key={chave} role="alert" className="session-persistence-notice">
          <TriangleAlert className="session-persistence-notice-icon" size={18} aria-hidden="true" />
          <div className="session-persistence-notice-body">
            <strong>Exclusão não concluída: {falha.titulo ?? chatId}</strong>
            <p>{falha.mensagem}</p>
            {(falha.codigo ?? falha.correlationId) && (
              <p className="session-persistence-detalhe"><code>{[falha.codigo, falha.correlationId].filter(Boolean).join(' · ')}</code></p>
            )}
          </div>
          {retomar && <button type="button" disabled={emCurso}
            onClick={retomar}>{falha.chatDeletionRevision !== undefined ? 'Retomar exclusão' : 'Tentar excluir novamente'}</button>}
        </div>
      )
    })}
    </AvisosDeExclusao>
    <AvisosDeExclusao titulo="Exclusões de conversas pendentes" total={chatPendentes.length}>
    {chatPendentes.map(({ sessionId, chatId, titulo, chatDeletionRevision, motivoLimpeza, code }) => (
      <div key={sessionId + '\u0000' + chatId} role="alert" className="session-persistence-notice">
        <TriangleAlert className="session-persistence-notice-icon" size={18} aria-hidden="true" />
        <div className="session-persistence-notice-body">
          <strong>Exclusão pendente: {titulo ?? chatId}</strong>
          <p>{retomandoChats.has(sessionId + ':' + chatId) ? 'Encaminhando os anexos privados à Lixeira…' : mensagemDePendencia(code, motivoLimpeza)}</p>
        </div>
        <button type="button" disabled={retomandoChats.has(sessionId + ':' + chatId)}
          onClick={() => void onResumeChatDeletion?.(sessionId, chatId!, chatDeletionRevision!)}>{motivoLimpeza === 'efeito-incerto' ? 'Verificar exclusão' : 'Retomar exclusão'}</button>
      </div>
    ))}
    </AvisosDeExclusao>
    {unavailable.length > 0 && (
      <div role="alert" className="session-persistence-notice">
        <TriangleAlert className="session-persistence-notice-icon" size={18} aria-hidden="true" />
        <div className="session-persistence-notice-body">
        <p>{unavailable.length === 1 ? 'Não foi possível carregar uma conversa salva.' : `Não foi possível carregar ${unavailable.length} conversas salvas.`} As demais conversas foram carregadas e nenhuma mensagem local foi apagada — uma conversa indisponível não é uma conversa vazia ou inexistente.</p>
        <ul className="session-unavailable-list">{unavailable.map(item => <li key={item.sessionId}>{item.titulo ?? item.sessionId}</li>)}</ul>
        </div>
        <button type="button" onClick={onReload}>Tentar carregar conversas novamente</button>
      </div>
    )}
  </>
}

/** Linha de detalhes técnicos copiável (R6): código estável + id de
 * correlação. Nunca caminhos, nomes de arquivos, títulos ou conteúdo. */
function DetalhesTecnicos({ detalhe }: { detalhe: string }) {
  const copiar = (event: MouseEvent<HTMLButtonElement>) => {
    const alvo = event.currentTarget
    try {
      void navigator.clipboard?.writeText(detalhe)?.catch(() => undefined)
      alvo.textContent = 'Copiado'
    } catch {
      alvo.textContent = 'Copiar detalhes técnicos'
    }
  }
  return <p className="session-persistence-detalhe"><code>{detalhe}</code>{' '}
    <button type="button" onClick={copiar}>Copiar detalhes técnicos</button></p>
}

interface Props {
  issues: SessionPersistenceIssue[]
  recovering?: string
  onRecover: (sessionId: string) => Promise<void>
  onRetry?: (sessionId: string) => Promise<void>
  onReload?: (sessionId: string) => Promise<void>
  /** P-C — novo ciclo da exclusão (falha visível e retomável, sem esconder o alvo). */
  onExcluir?: (sessionId: string) => void
}

export function SessionPersistenceNotice({ issues, recovering, onRecover, onRetry, onReload, onExcluir }: Props) {
  if (!issues.length) return null
  const exclusao = issues.filter(({ kind }) => kind === 'excluindo' || kind === 'falha_exclusao')
  const gravacao = issues.filter(issue => !exclusao.includes(issue))
  const renderizar = ({ session, message, backupAvailable, kind, detalheTecnico }: SessionPersistenceIssue) => {
      // P-C §2 — estados de exclusão honestos: progresso visível; falha fica
      // no lugar (não vira sucesso) com retomada explícita do mesmo alvo.
      if (kind === 'excluindo') return (
        <div className="session-persistence-notice" role="alert" key={session.id}>
          <TriangleAlert className="session-persistence-notice-icon" size={18} aria-hidden="true" />
          <div className="session-persistence-notice-body">
            <strong>Excluindo conversa: {session.title}</strong>
            <p>{message}</p>
          </div>
        </div>
      )
      if (kind === 'falha_exclusao') return (
        <div className="session-persistence-notice" role="alert" key={session.id}>
          <TriangleAlert className="session-persistence-notice-icon" size={18} aria-hidden="true" />
          <div className="session-persistence-notice-body">
            <strong>Exclusão não concluída: {session.title}</strong>
            <p>{message}</p>
            {detalheTecnico && <DetalhesTecnicos detalhe={detalheTecnico} />}
          </div>
          {onExcluir && <button type="button" disabled={Boolean(recovering)} onClick={() => onExcluir(session.id)}>Tentar excluir novamente</button>}
        </div>
      )
      // P-C (PC-R2) — identidade morta no servidor: nunca "Tentar novamente"
      // (renasceria) nem recarregar (410); a ÚNICA saída honesta é a cópia nova.
      if (kind === 'excluida') return (
        <div className="session-persistence-notice" role="alert" key={session.id}>
          <TriangleAlert className="session-persistence-notice-icon" size={18} aria-hidden="true" />
          <div className="session-persistence-notice-body">
            <strong>Conversa excluída: {session.title}</strong>
            <p>{message}</p>
            {!backupAvailable && <p>Backup do navegador indisponível. Mantenha esta janela aberta até salvar uma cópia.</p>}
          </div>
          <button type="button" disabled={Boolean(recovering)} onClick={() => void onRecover(session.id)}>Salvar uma cópia separada</button>
        </div>
      )
      return (
        <div className="session-persistence-notice" role="alert" key={session.id}>
          <TriangleAlert className="session-persistence-notice-icon" size={18} aria-hidden="true" />
          <div className="session-persistence-notice-body">
            <strong>{kind === 'local' ? 'Conversa salva' : 'Conversa não salva'}: {session.title}</strong>
            <p>{message}</p>
            {!backupAvailable && <p>Backup do navegador indisponível. Mantenha esta janela aberta até salvar uma cópia.</p>}
          </div>
          {kind !== 'conflict' && onRetry && <button type="button" disabled={Boolean(recovering)} onClick={() => void onRetry(session.id)}>{kind === 'local' ? 'Limpar backup local' : 'Tentar novamente'}</button>}
          {kind === 'conflict' && onReload && <button type="button" disabled={Boolean(recovering)} onClick={() => void onReload(session.id)}>Recarregar versão salva</button>}
          {kind !== 'local' &&
          <button type="button" disabled={Boolean(recovering) || session.chats.some((chat) => chat.messages.some((message) => message.running))}
            onClick={() => void onRecover(session.id)}>
            {recovering === session.id ? 'Salvando cópia…' : 'Salvar uma cópia separada'}
          </button>}
        </div>
      )
  }
  return <>
    <AvisosDeExclusao titulo={exclusao.every(({ kind }) => kind === 'excluindo') ? 'Excluindo conversas' : 'Avisos de exclusão'} total={exclusao.length}>
      {exclusao.map(renderizar)}
    </AvisosDeExclusao>
    {gravacao.length > 0 && <div className="session-persistence-notices">{gravacao.map(renderizar)}</div>}
  </>
}
