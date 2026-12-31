import { portaDialogos } from '../shell/portaDialogos'
import { pedidoGrupoDaSessao, pedidoRemoverDoGrupo } from '../domain/pedidosArquivo'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Archive,
  ArchiveRestore,
  ChevronDown,
  ChevronRight,
  Check,
  Cpu,
  FileDiff,
  CircleAlert,
  Columns2,
  CircleCheck,
  CircleDot,
  FilePlus2,
  Folder,
  GitBranch,
  GitPullRequest,
  LoaderCircle,
  MessageCircle,
  Pin,
  PinOff,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  Wand2,
  Wrench,
  X,
} from 'lucide-react'
import type { NestedChat, Session, SessionStatus } from '../types'
import type { PersonalizationSection } from '../bairros/2-inteligencia/casas/personalizacoes'
import { ContextMenu, type ContextMenuState } from './ContextMenu'
import { DragTypes, canReorderSessions } from '../domain/dragAndDrop'
import {
  EMPTY_FILTERS,
  applyWorkspaceCapping,
  buildSessionsList,
  sessionProvider,
  type SessionFilters,
  type SessionGrouping,
  type SessionGroup,
  type SortMode,
} from '../domain/sessionsList'

// Capping de workspaces (SESSIONS_LIST.md §Workspace grouping): fora de busca,
// só os primeiros N workspaces de uma seção aparecem; o do workspace ativo é
// sempre promovido; a busca revela todos.
const WORKSPACE_CAP = 3
const STATUS_LABELS: Record<SessionStatus, string> = {
  untitled: 'Sem título',
  working: 'Em andamento',
  'needs-input': 'Aguardando resposta',
  completed: 'Concluída',
  error: 'Com erro',
}
import { customGroupLabels } from '../data'
import { isNavigationKey, nextRovingIndex } from '../domain/keyboardNavigation'
import { createSectionOrderState, orderCustomGroups } from '../domain/sectionOrder'

interface SessionSidebarProps {
  sessions: Session[]
  visible: boolean
  /** Ausente quando não há sessão ativa (ex.: busca lateral sem seleção). */
  activeSessionId?: string
  activeChatId: string
  onSelectSession: (id: string) => void
  onSelectChat: (sessionId: string, chatId: string) => void
  onCreateChat?: (sessionId: string) => boolean
  onOpenPersonalizations?: (section: PersonalizationSection) => void
  onNewSession: () => void
  onTogglePinned: (id: string) => void
  onToggleArchived: (id: string) => void
  onDelete: (id: string) => void
  onRename: (id: string, title: string) => void
  onManageHistoryAccess?: (sessionId: string, chatId: string) => void
  onApprove: (sessionId: string, chatId?: string) => void
  onOpenDiff: (sessionId: string) => void
  onReorderSessions: (fromId: string, toId: string) => void
  /** (R-012) Atribui uma sessão a um grupo customizado. */
  onAssignGroup: (sessionId: string, groupId: string) => void
  /** (R-012) Remove uma sessão do grupo customizado. */
  onRemoveGroup: (sessionId: string) => void
  /** (E14) Abre a sessão como peer ao lado da ativa no Sessions Part grid. */
  onOpenBeside?: (sessionId: string) => void
}

function StatusIcon({ status, unread = false, archived = false }: { status: SessionStatus | NestedChat['status']; unread?: boolean; archived?: boolean }) {
  if (status === 'working') return <LoaderCircle size={16} className="spin-icon" />
  if (status === 'needs-input') return <CircleAlert size={16} />
  if (status === 'error') return <CircleAlert size={16} />
  if (archived) return <CircleCheck size={16} />
  if (unread) return <CircleDot size={16} />
  return <CircleCheck size={16} />
}

function NestedChatRow({
  chat,
  active,
  last,
  onSelect,
  onApprove,
  onContextMenu,
}: {
  chat: NestedChat
  active: boolean
  last: boolean
  onSelect: () => void
  onApprove: () => void
  onContextMenu: (event: React.MouseEvent) => void
}) {
  return (
    <div className={`nested-chat-row${active ? ' is-selected' : ''}${chat.status === 'needs-input' ? ' is-needs-input' : ''}${last ? ' is-last' : ''}`}
      onClick={onSelect} onContextMenu={onContextMenu} role="button" tabIndex={0}
      aria-current={active ? 'true' : undefined} data-session-nav="true"
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) return
        event.preventDefault()
        onSelect()
      }}>
      <div className="nested-chat-title-row">
        <span className="nested-chat-icon"><MessageCircle size={12} /></span>
        <span className="nested-chat-title">{chat.title}</span>
        <span className="nested-chat-meta" title={`${chat.messages.length} ${chat.messages.length === 1 ? 'mensagem nesta conversa' : 'mensagens nesta conversa'}`}>{chat.messages.length}</span>
        <span className="nested-chat-status" title={chat.status}>
          <StatusIcon status={chat.status} unread={chat.unread} />
        </span>
        {chat.unread && <span className="unread-dot" />}
      </div>
      {chat.approval && (
        <div className="session-approval-card" onClick={(event) => event.stopPropagation()}>
          <Wrench size={12} />
          <span className="session-approval-text">{chat.approval}</span>
          <button className="primary-button" type="button" onClick={onApprove}>Permitir</button>
        </div>
      )}
    </div>
  )
}

function SessionRow({
  session,
  active,
  activeChatId,
  expanded,
  editing,
  onSelect,
  onSelectChat,
  onCreateChat,
  onToggleExpanded,
  onTogglePinned,
  onToggleArchived,
  onDelete,
  onApprove,
  onOpenDiff,
  onStartRename,
  onFinishRename,
  onContextMenu,
  onChatContextMenu,
  dragState,
  onDragStart,
  onDragOver,
  onDragLeave,
  onDrop,
  onDragEnd,
}: {
  session: Session
  active: boolean
  activeChatId: string
  expanded: boolean
  editing: boolean
  onSelect: () => void
  onSelectChat: (chatId: string) => void
  onCreateChat?: () => void
  onToggleExpanded: () => void
  onTogglePinned: () => void
  onToggleArchived: () => void
  onDelete: () => void
  onApprove: (chatId?: string) => void
  onOpenDiff: () => void
  onStartRename: () => void
  onFinishRename: (value: string) => void
  onContextMenu: (event: React.MouseEvent) => void
  onChatContextMenu: (chatId: string, event: React.MouseEvent) => void
  dragState: 'none' | 'dragging' | 'over'
  onDragStart: (event: React.DragEvent) => void
  onDragOver: (event: React.DragEvent) => void
  onDragLeave: (event: React.DragEvent) => void
  onDrop: (event: React.DragEvent) => void
  onDragEnd: (event: React.DragEvent) => void
}) {
  const [renameValue, setRenameValue] = useState(session.title)
  const [cardAberto, setCardAberto] = useState(false)
  const [cardPos, setCardPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 })
  const rowRef = useRef<HTMLDivElement>(null)
  const mostrarCardTimer = useRef<number | undefined>(undefined)
  const esconderCardTimer = useRef<number | undefined>(undefined)
  // L02 — os paralelos são filhos; o chat principal não se repete na árvore.
  const nestedChats = session.chats.filter((chat) => chat.id !== session.mainChatId)
  const showNested = expanded && nestedChats.length > 0
  const fecharCard = () => {
    window.clearTimeout(mostrarCardTimer.current)
    setCardAberto(false)
  }
  const abrirCardComAtraso = () => {
    window.clearTimeout(esconderCardTimer.current)
    // Reentrante (mouseenter + focus disparam juntos): cancela o timer anterior
    // antes de agendar outro — senão o mais antigo vence mesmo após mouseleave.
    window.clearTimeout(mostrarCardTimer.current)
    if (cardAberto) return
    mostrarCardTimer.current = window.setTimeout(() => {
      const rect = rowRef.current?.getBoundingClientRect()
      if (!rect) return
      const largura = 300
      const estimarAltura = 200
      const left = rect.right + 10 + largura > window.innerWidth ? Math.max(8, rect.left - largura - 10) : rect.right + 10
      const top = Math.max(8, Math.min(rect.top, window.innerHeight - estimarAltura - 8))
      setCardPos({ top, left })
      setCardAberto(true)
    }, 400)
  }
  const agendarFecharCard = () => {
    window.clearTimeout(mostrarCardTimer.current)
    esconderCardTimer.current = window.setTimeout(() => setCardAberto(false), 180)
  }
  // P02 — cartão de leitura na linha da sessão; no hover do cartão ele persiste.
  const providerRotulo = session.provider && session.provider !== 'local' ? session.provider : undefined
  const temMudancas = session.diffAdded > 0 || session.diffRemoved > 0
  useEffect(() => () => {
    window.clearTimeout(mostrarCardTimer.current)
    window.clearTimeout(esconderCardTimer.current)
  }, [])
  return (
    <>
      <div
        ref={rowRef}
        className={`session-row${active ? ' is-selected' : ''}${session.unread ? ' is-unread' : ''}${session.status === 'needs-input' ? ' is-needs-input' : ''}${session.status === 'working' ? ' is-working' : ''}${session.status === 'error' ? ' is-error' : ''}${session.archived ? ' is-archived' : ''}${session.pinned ? ' is-pinned' : ''}${dragState === 'dragging' ? ' is-dragging' : ''}${dragState === 'over' ? ' is-drop-over' : ''}`}
        draggable={!editing}
        onDragStart={onDragStart}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        onDragEnd={onDragEnd}
        onClick={onSelect}
        onContextMenu={onContextMenu}
        onMouseEnter={abrirCardComAtraso}
        onMouseLeave={agendarFecharCard}
        onFocus={abrirCardComAtraso}
        onBlur={agendarFecharCard}
        role="button"
        tabIndex={0}
        data-session-nav="true"
        data-session-id={session.id}
        aria-describedby={cardAberto ? `session-hover-card-${session.id}` : undefined}
        // (a11y) Sem rótulo explícito, o nome acessível da linha vira a soma do
        // texto dos filhos — incluindo o botão "Expandir chats" —, o que faz
        // leitores de tela anunciarem uma sopa de palavras e faz consultas por
        // papel/nome (testes e automação) casarem a linha no lugar do botão.
        aria-label={`Sessão ${session.title}`}
        aria-current={active ? 'true' : undefined}
        onKeyDown={(event) => {
          // Só reage a teclas originadas na própria linha (não em inputs/botões
          // filhos, p.ex. o editor de rename), evitando engolir espaços/enter.
          if (event.target !== event.currentTarget) return
          if (event.key === 'Escape' && cardAberto) { event.preventDefault(); event.stopPropagation(); fecharCard(); return }
          if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect() }
          if (event.key === 'F2') onStartRename()
          // N12 (2ª auditoria): Delete arquiva/restaura no original — ação reversível.
          // Exclusão fica só no botão destrutivo com confirmação. Nunca apagar por atalho.
          if (event.key === 'Delete') { event.preventDefault(); onToggleArchived() }
        }}
      >
        <span className="session-status-icon" title={session.status}>
          <StatusIcon status={session.status} unread={session.unread} archived={session.archived || session.section === 'archived'} />
        </span>
        <div className="session-main">
          <div className="session-title-line">
            {nestedChats.length > 0 && (
              <button
                className="section-action"
                type="button"
                aria-label={expanded ? 'Recolher chats' : 'Expandir chats'}
                title={expanded ? 'Recolher chats' : 'Expandir chats'}
                onClick={(event) => { event.stopPropagation(); onToggleExpanded() }}
              >
                {expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
              </button>
            )}
            {editing ? (
              <input
                autoFocus
                className="session-title-editor"
                value={renameValue}
                onChange={(event) => setRenameValue(event.target.value)}
                onClick={(event) => event.stopPropagation()}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') { event.stopPropagation(); onFinishRename(renameValue) }
                  if (event.key === 'Escape') { event.stopPropagation(); onFinishRename(session.title) }
                }}
                onBlur={() => onFinishRename(renameValue)}
                aria-label="Renomear sessão"
              />
            ) : (
              <span className="session-title-text">{session.title}</span>
            )}
            {session.unread && <span className="unread-dot" title="Não lida" />}
            {onCreateChat && (
              <button className="session-action-button session-add-chat" type="button"
                aria-label="Novo chat" title={`Criar chat em ${session.title}`}
                onClick={(event) => { event.stopPropagation(); onCreateChat() }}>
                <Plus size={14} aria-hidden="true" />
              </button>
            )}
            <span className="session-title-toolbar" aria-label="Ações da sessão">
              <button className="session-action-button" type="button" title={session.pinned ? 'Desafixar' : 'Fixar'} aria-label={session.pinned ? 'Desafixar' : 'Fixar'} onClick={(event) => { event.stopPropagation(); onTogglePinned() }}>
                {session.pinned ? <PinOff size={12} /> : <Pin size={12} />}
              </button>
              <button className="session-action-button" type="button" title={session.archived ? 'Restaurar' : 'Arquivar'} aria-label={session.archived ? 'Restaurar' : 'Arquivar'} onClick={(event) => { event.stopPropagation(); onToggleArchived() }}>
                {session.archived ? <ArchiveRestore size={12} /> : <Archive size={12} />}
              </button>
              <button className="session-action-button" type="button" title="Renomear (F2)" aria-label="Renomear sessão" onClick={(event) => { event.stopPropagation(); onStartRename() }}>
                <FilePlus2 size={12} />
              </button>
              <button className="session-action-button" type="button" title="Excluir" aria-label="Excluir sessão" onClick={(event) => { event.stopPropagation(); onDelete() }}>
                <Trash2 size={12} />
              </button>
            </span>
          </div>
          <div className="session-details-line">
            <GitBranch size={12} />
            <span className="session-workspace">{session.workspace}</span>
            <span>·</span>
            <button
              className="session-diff"
              type="button"
              title="Abrir alterações no editor"
              aria-label={`Abrir alterações: +${session.diffAdded} −${session.diffRemoved}`}
              onClick={(event) => { event.stopPropagation(); onOpenDiff() }}
            ><span className="session-diff-added">+{session.diffAdded}</span><span className="session-diff-removed">−{session.diffRemoved}</span></button>
            <span>·</span>
            <span>{session.updated}</span>
          </div>
          {session.approval && (
            <div className="session-approval-card" onClick={(event) => event.stopPropagation()}>
              <Wrench size={12} />
              <span className="session-approval-text">{session.approval}</span>
              <button className="primary-button" type="button" onClick={() => onApprove()}>Permitir</button>
            </div>
          )}
          {session.ciFailure && (
            <div className="session-ci-card" onClick={(event) => event.stopPropagation()}>
              <GitPullRequest size={12} />
              <span className="session-ci-text">CI falhando · acessibilidade</span>
              <button className="warning-button" type="button" onClick={onOpenDiff}>Fix CI</button>
            </div>
          )}
        </div>
      </div>
      {cardAberto && (
        <div
          id={`session-hover-card-${session.id}`}
          role="tooltip"
          className="session-hover-card"
          style={{ top: cardPos.top, left: cardPos.left }}
          onMouseEnter={() => window.clearTimeout(esconderCardTimer.current)}
          onMouseLeave={agendarFecharCard}
        >
          <div className="session-hover-card-title"><MessageCircle size={13} aria-hidden="true" /><span>{session.title}</span></div>
          <div className="session-hover-card-row"><Folder size={13} aria-hidden="true" /><span>{session.workspace}</span></div>
          {session.branch && <div className="session-hover-card-row"><GitBranch size={13} aria-hidden="true" /><span>{session.branch}</span></div>}
          {temMudancas && <div className="session-hover-card-row"><FileDiff size={13} aria-hidden="true" /><span className="session-diff-added">+{session.diffAdded}</span><span className="session-diff-removed">−{session.diffRemoved}</span></div>}
          {providerRotulo && <div className="session-hover-card-row"><Cpu size={13} aria-hidden="true" /><span>{providerRotulo}</span></div>}
          <div className="session-hover-card-row is-subtle"><span>{session.updated}</span></div>
        </div>
      )}
      {showNested && (
        <div className="nested-chats" aria-label={`Chats de ${session.title}`}>
          {nestedChats.map((chat, index) => (
            <NestedChatRow
              key={chat.id}
              chat={chat}
              active={active && chat.id === activeChatId}
              last={index === nestedChats.length - 1}
              onSelect={() => onSelectChat(chat.id)}
              onApprove={() => onApprove(chat.id)}
              onContextMenu={(event) => onChatContextMenu(chat.id, event)}
            />
          ))}
        </div>
      )}
    </>
  )
}

export function SessionSidebar({
  sessions,
  visible,
  activeSessionId,
  activeChatId,
  onSelectSession,
  onSelectChat,
  onCreateChat,
  onNewSession,
  onOpenPersonalizations,
  onTogglePinned,
  onToggleArchived,
  onDelete,
  onRename,
  onManageHistoryAccess,
  onApprove,
  onOpenDiff,
  onReorderSessions,
  onAssignGroup,
  onRemoveGroup,
  onOpenBeside,
}: SessionSidebarProps) {
  const [query, setQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [sortMode, setSortMode] = useState<SortMode>('manual')
  const [readState, setReadState] = useState<SessionFilters['readState']>('all')
  const [provider, setProvider] = useState('')
  const [status, setStatus] = useState<SessionStatus | ''>('')
  const [workspace, setWorkspace] = useState('')
  const [grouping, setGrouping] = useState<SessionGrouping>(() => {
    try {
      const salvo = localStorage.getItem('workbench.sessions.grouping')
      return salvo === 'workspace' || salvo === 'repository' ? salvo : 'date'
    } catch { return 'date' }
  })
  useEffect(() => {
    try { localStorage.setItem('workbench.sessions.grouping', grouping) } catch { /* storage indisponível */ }
  }, [grouping])
  const [expanded, setExpanded] = useState<Record<string, boolean>>({ s1: true, s2: true })
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({ pinned: true, older: true, archived: true })
  const [editingId, setEditingId] = useState<string | undefined>()
  const [showAllOlder, setShowAllOlder] = useState(false)
  // Seções cujo capping de workspaces foi expandido manualmente pelo usuário.
  const [expandedWorkspaceSections, setExpandedWorkspaceSections] = useState<Record<string, boolean>>({})
  // (R-013) Ordem gerenciada pelo usuário para o bloco de grupos customizados.
  const [sectionOrder] = useState(() => createSectionOrderState())
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null)
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [dropOverId, setDropOverId] = useState<string | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const searchButtonRef = useRef<HTMLButtonElement>(null)
  const filterButtonRef = useRef<HTMLButtonElement>(null)
  const filterPanelRef = useRef<HTMLDivElement>(null)
  useEffect(() => { if (searchOpen) searchRef.current?.focus() }, [searchOpen])
  useEffect(() => {
    if (!filtersOpen) return
    filterPanelRef.current?.querySelector('select')?.focus()
    const dismiss = (event: PointerEvent) => {
      const target = event.target as Node
      if (!filterPanelRef.current?.contains(target) && !filterButtonRef.current?.contains(target)) setFiltersOpen(false)
    }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [filtersOpen])

  // R-076 — navegação por teclado (roving focus) entre as linhas de sessão.
  // As setas movem o foco DOM entre os itens `[data-session-nav]` renderizados,
  // respeitando ordem visual, seções colapsadas e filtros (só conta o que está
  // no DOM). Sem wrap, paridade com WorkbenchList.
  const handleListKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!isNavigationKey(event.key)) return
    // Não sequestrar setas digitadas dentro de inputs (ex.: editor de rename).
    const eventTarget = event.target as HTMLElement
    if (!eventTarget.matches('[data-session-nav="true"]')) return
    const container = listRef.current
    if (!container) return
    const rows = Array.from(container.querySelectorAll<HTMLElement>('[data-session-nav="true"]'))
    if (rows.length === 0) return
    const activeElement = document.activeElement as HTMLElement | null
    const current = activeElement ? rows.indexOf(activeElement) : -1
    const targetIndex = nextRovingIndex(event.key, { count: rows.length, current })
    if (targetIndex < 0) return
    event.preventDefault()
    rows[targetIndex]?.focus()
  }

  // Menu de contexto (botão direito) de uma sessão — mesmas ações do original:
  // abrir, fixar/desafixar, arquivar/restaurar, renomear, revisar alterações, excluir.
  const openSessionMenu = (event: React.MouseEvent, session: Session) => {
    event.preventDefault()
    event.stopPropagation()
    // (R-012) Coleta grupos customizados existentes para o submenu.
    const existingGroups = Array.from(new Set(
      sessions.filter((s) => s.customGroup && !s.automation).map((s) => s.customGroup!),
    )).sort()
    setContextMenu({
      x: event.clientX,
      y: event.clientY,
      label: `Ações da sessão ${session.title}`,
      items: [
        { id: 'open', label: 'Abrir sessão', icon: <MessageCircle size={14} />, onSelect: () => onSelectSession(session.id) },
        ...(onOpenBeside ? [{ id: 'open-beside', label: 'Abrir ao lado', icon: <Columns2 size={14} />, onSelect: () => onOpenBeside(session.id) }] : []),
        { id: 'pin', label: session.pinned ? 'Desafixar' : 'Fixar', icon: session.pinned ? <PinOff size={14} /> : <Pin size={14} />, onSelect: () => onTogglePinned(session.id) },
        { id: 'archive', label: session.archived ? 'Restaurar' : 'Arquivar', icon: session.archived ? <ArchiveRestore size={14} /> : <Archive size={14} />, onSelect: () => onToggleArchived(session.id) },
        { id: 'rename', label: 'Renomear', icon: <FilePlus2 size={14} />, onSelect: () => { setEditingId(session.id); setExpanded((current) => ({ ...current, [session.id]: true })) } },
        ...(onManageHistoryAccess ? [{ id: 'history-access', label: 'Gerenciar acesso histórico', icon: <MessageCircle size={14} />, onSelect: () => onManageHistoryAccess(session.id, session.mainChatId) }] : []),
        { id: 'diff', label: 'Revisar alterações', icon: <GitBranch size={14} />, onSelect: () => onOpenDiff(session.id) },
        // (R-012) Custom Groups: mover para grupo, criar grupo, remover do grupo.
        ...(existingGroups.length > 0 ? [{
          id: 'move-group' as const,
          label: 'Mover para grupo' as const,
          icon: <Folder size={14} />,
          onSelect: async () => {
            const choice = await portaDialogos().pedirTexto(pedidoGrupoDaSessao({
              titulo: session.title, grupoAtual: session.customGroup, gruposExistentes: existingGroups, modo: 'mover',
            }))
            if (choice !== null && choice.trim()) onAssignGroup(session.id, choice.trim())
          },
        }] : []),
        {
          id: 'create-group',
          label: session.customGroup ? `Grupo: ${session.customGroup}` : 'Atribuir a grupo',
          icon: <Folder size={14} />,
          onSelect: async () => {
            const name = await portaDialogos().pedirTexto(pedidoGrupoDaSessao({
              titulo: session.title, grupoAtual: session.customGroup, gruposExistentes: existingGroups, modo: 'atribuir',
            }))
            if (name !== null && name.trim()) onAssignGroup(session.id, name.trim())
          },
        },
        ...(session.customGroup ? [{
          id: 'remove-group' as const,
          label: `Remover do grupo "${session.customGroup}"` as const,
          icon: <Folder size={14} />,
          separatorBefore: true,
          onSelect: async () => {
            if (await portaDialogos().confirmar(pedidoRemoverDoGrupo(session.title, session.customGroup!))) onRemoveGroup(session.id)
          },
        }] : []),
        { id: 'delete', label: 'Excluir', icon: <Trash2 size={14} />, danger: true, separatorBefore: true, onSelect: () => onDelete(session.id) },
      ],
    })
  }

  // Menu de contexto de um chat aninhado (3ª superfície de menu de contexto).
  const openChatMenu = (sessionId: string, chatId: string, chat: NestedChat, event: React.MouseEvent) => {
    event.preventDefault()
    event.stopPropagation()
    setContextMenu({
      x: event.clientX,
      y: event.clientY,
      label: `Ações do chat ${chat.title}`,
      items: [
        { id: 'open', label: 'Abrir chat', icon: <MessageCircle size={14} />, onSelect: () => onSelectChat(sessionId, chatId) },
        ...(onManageHistoryAccess ? [{ id: 'history-access', label: 'Gerenciar acesso histórico', icon: <MessageCircle size={14} />, onSelect: () => onManageHistoryAccess(sessionId, chatId) }] : []),
        ...(chat.approval ? [{ id: 'approve', label: 'Permitir ação', icon: <Wrench size={14} />, onSelect: () => onApprove(sessionId, chatId) }] : []),
        { id: 'diff', label: 'Revisar alterações', icon: <GitBranch size={14} />, separatorBefore: true, onSelect: () => onOpenDiff(sessionId) },
      ],
    })
  }


  // Lista agrupada/ordenada/filtrada, derivada do domínio (E6). Exclui automação,
  // mantém a sessão ativa sempre visível e ordena os grupos por precedência.
  // Filtros: query de texto, readState, sortMode (SESSIONS_LIST.md original).
  const filterOptions = useMemo(() => {
    const primary = sessions.filter(session => !session.automation)
    // C2-RV04 — filtro por IDENTIDADE DE RAIZ (workspacePath), não por rótulo:
    // pastas homônimas viram opções distintas; rótulo puro fica na compat legada.
    const raizes = primary.map(session => (session.workspacePath ?? session.workspace).trim()).filter(Boolean)
    return {
      providers: [...new Set(primary.map(sessionProvider).filter(Boolean))].sort(),
      statuses: [...new Set(primary.map(session => session.status))],
      workspaces: [...new Set(raizes)].sort(),
    }
  }, [sessions])

  /** Rótulo do option: basename quando único; caminho completo quando homônimo. */
  const rotuloRaiz = (valor: string) => {
    const base = valor.split(/[\\/]/).filter(Boolean).pop() ?? valor
    const homonimo = filterOptions.workspaces.some((outro) => outro !== valor && (outro.split(/[\\/]/).filter(Boolean).pop() ?? outro) === base)
    return homonimo ? valor : base
  }
  const filters: SessionFilters = useMemo(
    () => ({
      ...EMPTY_FILTERS,
      query,
      readState,
      providers: provider && filterOptions.providers.includes(provider) ? [provider] : [],
      statuses: status && filterOptions.statuses.includes(status) ? [status] : [],
      workspace: filterOptions.workspaces.includes(workspace) ? workspace : undefined,
    }),
    [query, readState, provider, status, workspace, filterOptions],
  )
  const groups = useMemo(
    () => buildSessionsList(
      sessions,
      filters,
      sortMode,
      activeSessionId,
      customGroupLabels,
      (presentIds, labelOf) => orderCustomGroups(sectionOrder, presentIds, labelOf),
      grouping,
      // C-2 (R12): projeção lateral liga quando o dono já carrega `contexto`
      // (C-1); fixtures sem contexto seguem o modo legado (R10).
      sessions.some((session) => session.contexto !== undefined),
    ),
    [sessions, filters, sortMode, activeSessionId, sectionOrder, grouping],
  )
  const totalVisible = useMemo(() => groups.reduce((sum, group) => sum + group.sessions.length, 0), [groups])
  const closeSearch = () => {
    setSearchOpen(false)
    setQuery('')
    requestAnimationFrame(() => searchButtonRef.current?.focus())
  }

  const closeFilters = () => {
    setFiltersOpen(false)
    filterButtonRef.current?.focus()
  }

  const openSessionOptions = () => {
    const anchor = filterButtonRef.current?.getBoundingClientRect()
    if (!anchor) return
    setFiltersOpen(false)
    setContextMenu({
      x: anchor.left,
      y: anchor.bottom,
      label: 'Opções das sessões',
      items: [
        { id: 'filters', label: 'Filtrar…', icon: <SlidersHorizontal size={13} />, onSelect: () => setFiltersOpen(true) },
        ...([
          ['manual', 'Ordem manual'],
          ['created', 'Ordenar por criação'],
          ['updated', 'Ordenar por atualização'],
        ] as const).map(([id, label], index) => ({
          id, label, separatorBefore: index === 0, checked: sortMode === id,
          icon: sortMode === id ? <Check size={13} /> : <span />,
          onSelect: () => setSortMode(id),
        })),
        ...([
          ['workspace', 'Agrupar por workspace'],
          ['repository', 'Agrupar por repositório'],
          ['date', 'Agrupar por data'],
        ] as const).map(([id, label], index) => ({
          id, label, separatorBefore: index === 0, checked: grouping === id,
          icon: grouping === id ? <Check size={13} /> : <span />,
          onSelect: () => setGrouping(id),
        })),
        {
          id: 'collapse', label: 'Recolher todos os grupos', separatorBefore: true,
          onSelect: () => setCollapsedSections(current => ({
            ...current,
            ...Object.fromEntries(groups.map(group => [group.id, true])),
          })),
        },
      ],
    })
  }

  const sectionTitle = (group: SessionGroup) =>
    group.section.kind === 'repository'
      ? group.section.root ?? undefined
      : group.section.kind === 'contexto' && group.section.contexto === 'workspace'
        ? group.section.workspacePath ?? undefined
        : undefined
  const sectionAria = (group: SessionGroup) =>
    group.section.kind === 'repository' && group.section.root
      ? `${group.label} — ${group.section.root}`
      : group.section.kind === 'contexto' && group.section.contexto === 'workspace' && group.section.workspacePath
        ? `${group.label} — ${group.section.workspacePath}`
        : undefined
  const renderGroup = (group: SessionGroup) => {
    const name = group.id
    const isOlder = group.section.kind === 'date' && group.section.section === 'older'
    // "older" mostra só a 1ª sessão até "Mostrar mais" (paridade densidade).
    const items = isOlder && !showAllOlder ? group.sessions.slice(0, 1) : group.sessions
    const totalCount = group.sessions.length
    if (totalCount === 0) return null
    const grouped = items.reduce<Record<string, Session[]>>((accumulator, session) => {
      ;(accumulator[session.workspace] ??= []).push(session)
      return accumulator
    }, {})
    // (R-020) Capping de workspaces: fora de busca, limita a WORKSPACE_CAP, mas
    // promove sempre o workspace da sessão ativa e permite expandir manualmente.
    const searching = query.trim().length > 0
    const activeWorkspace = sessions.find((session) => session.id === activeSessionId)?.workspace
    const allWorkspaces = Object.keys(grouped)
    const sectionExpanded = expandedWorkspaceSections[name] ?? false
    const capResult = applyWorkspaceCapping(allWorkspaces, WORKSPACE_CAP, searching || sectionExpanded, activeWorkspace)
    const visibleWorkspaces = capResult.visible
    const hiddenWorkspaceCount = capResult.hiddenCount
    // Grupos de repositório renderizam as linhas direto (sem sub-buckets por
    // workspace — a pasta seria redundante e o cap esconderia sessões do repo).
    const semSubBucket = group.section.kind === 'repository'
    const buckets = semSubBucket
      ? [{ key: 'flat', label: null as string | null, rows: items }]
      : visibleWorkspaces.map((workspace) => ({
          key: workspace,
          label: group.section.kind !== 'workspace' && group.section.kind !== 'contexto' ? workspace : null,
          rows: grouped[workspace] ?? [],
        }))
    const collapsed = collapsedSections[name] ?? false
    const contentId = `sessions-section-${encodeURIComponent(name)}`
    const hiddenOlderCount = totalCount - items.length
    return (
      <section
        className="session-section-block"
        key={name}
        data-testid={group.section.kind === 'contexto'
          ? (group.section.contexto === 'chat' ? 'sidebar-secao-chats' : 'sidebar-grupo-pasta')
          : undefined}
        data-workspace-path={group.section.kind === 'contexto' ? (group.section.workspacePath ?? undefined) : undefined}
      >
        <button
          className="session-section-header"
          type="button"
          aria-expanded={!collapsed}
          aria-controls={contentId}
          title={sectionTitle(group)}
          aria-label={sectionAria(group)}
          onClick={() => setCollapsedSections((current) => ({ ...current, [name]: !collapsed }))}
        >
          {collapsed ? <ChevronRight size={16} strokeWidth={1.5} /> : <ChevronDown size={16} strokeWidth={1.5} />}
          {(group.section.kind === 'workspace' || (group.section.kind === 'contexto' && group.section.contexto === 'workspace')) && <Folder size={13} />}
          {group.section.kind === 'repository' && <GitBranch size={13} />}
          {group.section.kind === 'contexto' && group.section.contexto === 'chat' && <MessageCircle size={13} />}
          <span>{group.label}</span>
          <span className="session-section-count">{totalCount}</span>
        </button>
        {!collapsed && <div id={contentId} className="session-section-content">
          {buckets.map((bucket) => (
            <div key={`${name}-${bucket.key}`}>
              {bucket.label && <div className="workspace-section-header"><Folder size={12} /><span>{bucket.label}</span></div>}
              {bucket.rows.map((session) => (
                <SessionRow
                  key={`${name}-${session.id}`}
                  session={session}
                  active={session.id === activeSessionId}
                  activeChatId={session.id === activeSessionId ? activeChatId : ''}
                  expanded={expanded[session.id] ?? false}
                  editing={editingId === session.id}
                  onSelect={() => onSelectSession(session.id)}
                  onSelectChat={(chatId) => onSelectChat(session.id, chatId)}
                  onCreateChat={onCreateChat && !session.isDraft && !session.archived ? () => {
                    if (onCreateChat(session.id)) setExpanded((current) => ({ ...current, [session.id]: true }))
                  } : undefined}
                  onToggleExpanded={() => setExpanded((current) => ({ ...current, [session.id]: !(current[session.id] ?? false) }))}
                  onTogglePinned={() => onTogglePinned(session.id)}
                  onToggleArchived={() => onToggleArchived(session.id)}
                  onDelete={() => onDelete(session.id)}
                  onApprove={(chatId) => onApprove(session.id, chatId)}
                  onOpenDiff={() => onOpenDiff(session.id)}
                  onStartRename={() => { setEditingId(session.id); setExpanded((current) => ({ ...current, [session.id]: true })) }}
                  onFinishRename={(value) => { onRename(session.id, value.trim() || session.title); setEditingId(undefined) }}
                  onContextMenu={(event) => openSessionMenu(event, session)}
                  onChatContextMenu={(chatId, event) => {
                    const chat = session.chats.find((item) => item.id === chatId)
                    if (chat) openChatMenu(session.id, chatId, chat, event)
                  }}
                  dragState={draggingId === session.id ? 'dragging' : dropOverId === session.id ? 'over' : 'none'}
                  onDragStart={(event) => {
                    event.dataTransfer.setData(DragTypes.SESSION, session.id)
                    event.dataTransfer.effectAllowed = 'move'
                    setDraggingId(session.id)
                  }}
                  onDragOver={(event) => {
                    if (!draggingId || draggingId === session.id) return
                    const source = sessions.find((item) => item.id === draggingId)
                    if (!canReorderSessions(source, session)) return
                    event.preventDefault()
                    event.dataTransfer.dropEffect = 'move'
                    if (dropOverId !== session.id) setDropOverId(session.id)
                  }}
                  onDragLeave={() => { if (dropOverId === session.id) setDropOverId(null) }}
                  onDrop={(event) => {
                    event.preventDefault()
                    const fromId = event.dataTransfer.getData(DragTypes.SESSION) || draggingId
                    setDropOverId(null)
                    setDraggingId(null)
                    if (fromId && fromId !== session.id) onReorderSessions(fromId, session.id)
                  }}
                  onDragEnd={() => { setDraggingId(null); setDropOverId(null) }}
                />
              ))}
            </div>
          ))}
          {isOlder && totalCount > 1 && (
            <button className="show-more-row" type="button" onClick={() => setShowAllOlder((current) => !current)}>
              <span>{showAllOlder ? 'Mostrar menos' : `Mostrar mais ${hiddenOlderCount}`}</span>
            </button>
          )}
          {(hiddenWorkspaceCount > 0 || sectionExpanded) && !searching && allWorkspaces.length > WORKSPACE_CAP && (
            <button
              className="show-more-row"
              type="button"
              onClick={() => setExpandedWorkspaceSections((current) => ({ ...current, [name]: !sectionExpanded }))}
            >
              <span>{sectionExpanded ? 'Mostrar menos workspaces' : `Mostrar mais ${hiddenWorkspaceCount} workspace${hiddenWorkspaceCount > 1 ? 's' : ''}`}</span>
            </button>
          )}
        </div>}
      </section>
    )
  }

  return (
    <aside className={`sessions-sidebar${visible ? '' : ' is-hidden'}`} aria-label="Lista de sessões" aria-hidden={!visible}>
      {/* C2-RV07 — entradas superiores SEPARADAS do cabeçalho/lista (referência). */}
      <div className="sessions-sidebar-topentries">
        <button className="sessions-topentry sessions-new" type="button" title="Nova sessão" aria-label="Nova sessão" onClick={onNewSession}>
          <Plus size={14} aria-hidden="true" /><span>Nova sessão</span>
        </button>
        {onOpenPersonalizations && (
          <button className="sessions-topentry sessions-personalizacoes" type="button" title="Personalizações" aria-label="Personalizações" data-testid="sidebar-personalizacoes" onClick={() => onOpenPersonalizations('visao')}>
            <Wand2 size={14} aria-hidden="true" /><span>Personalizações</span>
          </button>
        )}
      </div>
      <div className="sessions-sidebar-header">
        {searchOpen ? (
          <div className="sessions-inline-search" onKeyDown={event => {
            if (event.key !== 'Escape') return
            event.preventDefault()
            event.stopPropagation()
            closeSearch()
          }}>
            <Search size={13} aria-hidden="true" />
            <input ref={searchRef} aria-label="Filtrar sessões" value={query} onChange={event => setQuery(event.target.value)} placeholder="Filtrar sessões" />
            <button className="toolbar-button" type="button" aria-label="Fechar busca de sessões" onClick={closeSearch}><X size={14} /></button>
          </div>
        ) : (
          <>
            <span className="sessions-sidebar-title">Sessões{totalVisible !== sessions.length && <span className="sessions-count">{totalVisible}/{sessions.length}</span>}</span>
            <div className="sessions-header-actions">
              <button ref={filterButtonRef} className="toolbar-button" type="button" title="Filtros de sessões" aria-label="Filtros de sessões" aria-haspopup="menu" aria-expanded={filtersOpen || contextMenu?.label === 'Opções das sessões'} onClick={openSessionOptions}><SlidersHorizontal size={14}/></button>
              <button ref={searchButtonRef} className="toolbar-button" type="button" title="Buscar sessões" aria-label="Buscar sessões" onClick={() => { setFiltersOpen(false); setSearchOpen(true) }}><Search size={14} /></button>
            </div>
          </>
        )}
      </div>
      {filtersOpen && <div ref={filterPanelRef} className="sessions-toolbar sessions-filter-panel" role="group" aria-label="Filtros de sessões" onKeyDown={event => {
        if (event.key !== 'Escape') return
        event.preventDefault()
        event.stopPropagation()
        closeFilters()
      }}>
        <label>Leitura
        <select
          className="sessions-read-filter"
          id="sessions-read-filter"
          value={readState}
          onChange={(event) => setReadState(event.target.value as SessionFilters['readState'])}
          aria-label="Filtrar por leitura"
        >
          <option value="all">Todas</option>
          <option value="unread">Não lidas</option>
          <option value="read">Lidas</option>
        </select>
        </label>
        <label>Provedor
          <select aria-label="Filtrar por provedor" value={filters.providers[0] ?? ''} onChange={event => setProvider(event.target.value)}>
            <option value="">Todos</option>
            {filterOptions.providers.map(id => <option key={id} value={id}>{id === 'local' ? 'Local' : id}</option>)}
          </select>
        </label>
        <label>Estado
          <select aria-label="Filtrar por estado" value={filters.statuses[0] ?? ''} onChange={event => setStatus(event.target.value as SessionStatus | '')}>
            <option value="">Todos</option>
            {filterOptions.statuses.map(id => <option key={id} value={id}>{STATUS_LABELS[id]}</option>)}
          </select>
        </label>
        <label>Workspace
          <select aria-label="Filtrar por workspace" value={filters.workspace ?? ''} onChange={event => setWorkspace(event.target.value)}>
            <option value="">Todos</option>
            {filterOptions.workspaces.map(id => <option key={id} value={id}>{rotuloRaiz(id)}</option>)}
          </select>
        </label>
      </div>}
      <div className="sessions-list-scroll" ref={listRef} onKeyDown={handleListKeyDown}>
        {groups.map((group) => renderGroup(group))}
        {totalVisible === 0 && <div className="sessions-empty" role="status"><MessageCircle size={22} aria-hidden="true" /><p>Nenhuma sessão encontrada.</p></div>}
      </div>
      <ContextMenu menu={contextMenu} onClose={() => {
        if (contextMenu?.label === 'Opções das sessões') filterButtonRef.current?.focus()
        setContextMenu(null)
      }} />
    </aside>
  )
}
