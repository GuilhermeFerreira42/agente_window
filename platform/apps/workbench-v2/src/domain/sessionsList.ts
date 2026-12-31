import type { Session, SessionSection } from '../types'

/**
 * Advanced Sessions List model (E6), mirroring SESSIONS_LIST.md. Pure functions
 * over the session collection: placement precedence, grouping, sorting, and
 * composite filtering. The React component renders whatever these return.
 */

export type SortMode = 'manual' | 'created' | 'updated'
export type SessionGrouping = 'date' | 'workspace' | 'repository'

export interface SessionFilters {
  /** Free-text query, matched against title, workspace, branch and chat titles. */
  query: string
  /** Only these statuses (empty = all). */
  statuses: readonly Session['status'][]
  /** Only these providers (empty = all). */
  providers: readonly string[]
  workspace?: string
  /** 'all' | 'unread' | 'read'. */
  readState: 'all' | 'unread' | 'read'
  /** Whether archived sessions are included. */
  includeArchived: boolean
}

export const EMPTY_FILTERS: SessionFilters = {
  query: '',
  statuses: [],
  providers: [],
  readState: 'all',
  includeArchived: true,
}

/** Campos que a busca considera; cada correspondência carrega de onde veio. */
export type SessionSearchField = 'titulo' | 'workspace' | 'ramo' | 'chat' | 'grupo'
export interface SessionSearchMatch {
  field: SessionSearchField
  chatId?: string
}

const normalizar = (valor: string) => valor.trim().toLocaleLowerCase()
const texto0 = (valor: string) => valor.length > 0

/** N20 (2ª auditoria) — busca por campo com evidência da correspondência. */
export function matchSessionSearch(
  session: Session,
  query: string,
  customGroupLabels: Readonly<Record<string, string>> = {},
): SessionSearchMatch[] {
  const termo = normalizar(query)
  if (!termo) return []
  const correspondencias: SessionSearchMatch[] = []
  if (normalizar(session.title).includes(termo)) correspondencias.push({ field: 'titulo' })
  const pasta = session.workspacePath ? baseName(session.workspacePath) : ''
  if (normalizar(session.workspace).includes(termo) || (pasta && normalizar(pasta).includes(termo))) {
    correspondencias.push({ field: 'workspace' })
  }
  if (session.branch && normalizar(session.branch).includes(termo)) correspondencias.push({ field: 'ramo' })
  for (const chat of session.chats) {
    if (normalizar(chat.title).includes(termo)) correspondencias.push({ field: 'chat', chatId: chat.id })
  }
  if (session.customGroup) {
    const rotulo = customGroupLabels[session.customGroup] ?? session.customGroup
    if (normalizar(rotulo).includes(termo)) correspondencias.push({ field: 'grupo' })
  }
  return correspondencias
}

/** N20 — total de sessões que correspondem aos filtros (exclui runs de automação). */
export function countSessionMatches(
  sessions: readonly Session[],
  filters: SessionFilters,
  customGroupLabels: Readonly<Record<string, string>> = {},
): number {
  return sessions.filter((session) => !session.automation && sessionMatchesFilters(session, filters, customGroupLabels)).length
}

/** N20 — fatias do texto para realce: alterna trechos casados e não casados. */
export function highlightSegments(text: string, query: string): Array<{ text: string; match: boolean }> {
  const termo = normalizar(query)
  if (!texto0(text) || !termo) return [{ text, match: false }]
  const segmentos: Array<{ text: string; match: boolean }> = []
  const fonte = text.toLocaleLowerCase()
  let i = 0
  while (i < text.length) {
    const achado = fonte.indexOf(termo, i)
    if (achado < 0) { segmentos.push({ text: text.slice(i), match: false }); break }
    if (achado > i) segmentos.push({ text: text.slice(i, achado), match: false })
    segmentos.push({ text: text.slice(achado, achado + termo.length), match: true })
    i = achado + termo.length
  }
  return segmentos
}

/** A resolved section of the list: a fixed kind, or a user custom group. */
export type PrimarySection =
  | { kind: 'pinned' }
  | { kind: 'custom'; id: string }
  | { kind: 'quickChats' }
  | { kind: 'workspace' }
  | { kind: 'repository'; root: string | null }
  | { kind: 'date'; section: SessionSection }
  | { kind: 'archived' }
  /**
   * C-2 (R12): projeção lateral — Chat × grupos por workspacePath, sem
   * inferir por `workspace === 'Chat'`. O path canônico expõe homônimos como
   * grupos distintos; o rótulo continua sendo o nome da pasta.
   */
  | { kind: 'contexto'; contexto: 'chat' | 'workspace'; workspacePath?: string | null }

export interface SessionGroup {
  id: string
  label: string
  section: PrimarySection
  sessions: Session[]
}

/** basename tolerante a separadores do SO. */
const baseName = (path: string) => path.split(/[\\/]/).filter(Boolean).pop() ?? path

const DATE_LABELS: Record<SessionSection, string> = {
  pinned: 'Fixadas',
  today: 'Hoje',
  yesterday: 'Ontem',
  lastWeek: 'Semana passada',
  older: 'Mais antigos',
  archived: 'Arquivadas',
}

const DATE_ORDER: SessionSection[] = ['today', 'yesterday', 'lastWeek', 'older']

/** The provider identity of a session, defaulting to 'local'. */
export function sessionProvider(session: Session): string {
  return session.provider ?? 'local'
}

/**
 * Placement precedence (SESSIONS_LIST.md): Archived > Pinned > Custom group >
 * Quick chat > Workspace/date group. Returns the single section a session
 * belongs to. Archived always wins; archiving conceptually drops custom-group
 * membership, so an archived session never lands in a custom group here.
 */
export function placeSession(session: Session): PrimarySection {
  if (session.archived || session.section === 'archived') return { kind: 'archived' }
  if (session.pinned) return { kind: 'pinned' }
  if (session.customGroup) return { kind: 'custom', id: session.customGroup }
  if (session.isQuickChat) return { kind: 'quickChats' }
  return { kind: 'date', section: session.section }
}

/** Composite filter (SESSIONS_LIST.md §Sorting and filtering). */
export function sessionMatchesFilters(
  session: Session,
  filters: SessionFilters,
  customGroupLabels: Readonly<Record<string, string>> = {},
): boolean {
  // N20 (2ª auditoria): a correspondência é por campo e mantém a informação
  // de onde veio; a sessão aberta nunca conta como correspondência — ela é
  // mantida fora do filtro (contrato local) e identificada na lateral.
  if (normalizar(filters.query) && matchSessionSearch(session, filters.query, customGroupLabels).length === 0) return false
  if (filters.statuses.length > 0 && !filters.statuses.includes(session.status)) return false
  if (filters.providers.length > 0 && !filters.providers.includes(sessionProvider(session))) return false
  // C2-RV04 — casa por RAZ (workspacePath) ou rótulo legado (ambíguo p/ compat).
  if (filters.workspace && session.workspace !== filters.workspace && session.workspacePath !== filters.workspace) return false
  if (filters.readState === 'unread' && !session.unread) return false
  if (filters.readState === 'read' && session.unread) return false
  if (!filters.includeArchived && (session.archived || session.section === 'archived')) return false
  return true
}

function compareForSort(a: Session, b: Session, mode: SortMode): number {
  if (mode === 'created') return (b.createdSeq ?? 0) - (a.createdSeq ?? 0)
  if (mode === 'updated') return (b.updatedSeq ?? 0) - (a.updatedSeq ?? 0)
  return 0 // manual: preserve incoming (list-owned) order
}

/**
 * Builds the ordered, grouped, filtered Sessions List.
 *
 * - Excludes automation runs from the primary list.
 * - Keeps the active session visible even when a filter would exclude it.
 * - Applies placement precedence, then orders groups: Pinned, Custom groups,
 *   Quick Chats, date sections, Archived last.
 * - Sorts sessions within each group by the selected sort mode.
 * - `activeCustomGroups` names the known custom groups (id → label) so empty
 *   ones can still be omitted while labels stay stable.
 */
/**
 * C-2 — contexto da sessão para a projeção lateral: `contexto` (C-1) é a
 * fonte; sem ele, cai para a raiz (compat com fixtures antigas).
 */
function contextoDaSessao(session: Session): 'chat' | 'workspace' {
  if (session.contexto) return session.contexto.tipo
  return session.workspacePath ? 'workspace' : 'chat'
}

/**
 * C-2 (R10/R12): projeção ADITIVA sobre a mesma pipeline — Chat (sessões sem
 * pasta) em grupo único; pastas agrupadas por workspacePath canônico
 * (homônimos = grupos distintos, rótulo = nome da pasta). Fixadas/Custom/
 * Quick Chats/Arquivadas mantêm a colocação; a ordem de coleta das datas
 * fica subordinada dentro de cada contexto.
 */
function projetarPorContexto(groups: SessionGroup[]): SessionGroup[] {
  const fixas = groups.filter((g) => g.section.kind === 'pinned' || g.section.kind === 'custom' || g.section.kind === 'quickChats')
  const arquivadas = groups.filter((g) => g.section.kind === 'archived')
  const demais = groups.filter((g) => g.section.kind === 'date' || g.section.kind === 'workspace' || g.section.kind === 'contexto')
  const repositorios = groups.filter((g) => g.section.kind === 'repository')
  const chats: Session[] = []
  const pastas = new Map<string, { label: string; sessions: Session[] }>()
  for (const group of demais) {
    for (const session of group.sessions) {
      if (contextoDaSessao(session) === 'chat') {
        chats.push(session)
        continue
      }
      const chave = session.workspacePath ?? `ws:${session.workspace}`
      const atual = pastas.get(chave)
      if (atual) atual.sessions.push(session)
      else pastas.set(chave, { label: session.workspace, sessions: [session] })
    }
  }
  const projetados: SessionGroup[] = []
  if (chats.length > 0) {
    projetados.push({ id: 'Chat', label: 'Chats', section: { kind: 'contexto', contexto: 'chat', workspacePath: null }, sessions: chats })
  }
  for (const [chave, pasta] of pastas) {
    projetados.push({ id: `pasta:${chave}`, label: pasta.label, section: { kind: 'contexto', contexto: 'workspace', workspacePath: chave }, sessions: pasta.sessions })
  }
  // Ordem por seção preservada: fixadas → custom → quickChats → Chat/pastas → arquivadas.
  return [...fixas, ...projetados, ...repositorios, ...arquivadas]
}

export function buildSessionsList(
  sessions: readonly Session[],
  filters: SessionFilters,
  sortMode: SortMode,
  activeSessionId: string | undefined,
  customGroupLabels: Readonly<Record<string, string>> = {},
  orderCustomIds?: (presentIds: string[], labelOf: (id: string) => string) => string[],
  grouping: SessionGrouping = 'date',
  projetarContextos = false,
): SessionGroup[] {
  const primary = sessions.filter((session) => !session.automation)
  const visible = primary.filter(
    (session) => session.id === activeSessionId || sessionMatchesFilters(session, filters),
  )

  const pinned: Session[] = []
  const quickChats: Session[] = []
  const archived: Session[] = []
  const custom = new Map<string, Session[]>()
  const dates = new Map<SessionSection, Session[]>()

  for (const session of visible) {
    const place = placeSession(session)
    switch (place.kind) {
      case 'pinned':
        pinned.push(session)
        break
      case 'archived':
        archived.push(session)
        break
      case 'quickChats':
        quickChats.push(session)
        break
      case 'custom': {
        const bucket = custom.get(place.id) ?? []
        bucket.push(session)
        custom.set(place.id, bucket)
        break
      }
      case 'date': {
        const bucket = dates.get(place.section) ?? []
        bucket.push(session)
        dates.set(place.section, bucket)
        break
      }
    }
  }

  const sortBucket = (list: Session[]) => list.slice().sort((a, b) => compareForSort(a, b, sortMode))
  const groups: SessionGroup[] = []

  if (pinned.length > 0) {
    groups.push({ id: 'pinned', label: DATE_LABELS.pinned, section: { kind: 'pinned' }, sessions: sortBucket(pinned) })
  }

  // Custom groups form a contiguous user-managed block. The order is owned by
  // ISessionSectionOrderService (R-013) when provided; otherwise it falls back
  // to alphabetical by label.
  const labelOf = (id: string) => customGroupLabels[id] ?? id
  const presentCustomIds = Array.from(custom.keys())
  const customIds = orderCustomIds
    ? orderCustomIds(presentCustomIds, labelOf)
    : presentCustomIds.sort((a, b) => labelOf(a).localeCompare(labelOf(b)))
  for (const id of customIds) {
    groups.push({
      id: `custom:${id}`,
      label: customGroupLabels[id] ?? id,
      section: { kind: 'custom', id },
      sessions: sortBucket(custom.get(id)!),
    })
  }

  if (quickChats.length > 0) {
    groups.push({ id: 'quickChats', label: 'Quick Chats', section: { kind: 'quickChats' }, sessions: sortBucket(quickChats) })
  }

  if (grouping === 'repository') {
    // Agrupar por repositório: identidade canônica disponível localmente é
    // `workspacePath` (repoRoot git gravado na criação do workspace; worktrees
    // do mesmo repositório compartilham o mesmo repoRoot). Sem URL remota no
    // catálogo — clones separados do mesmo repositório viram grupos próprios.
    // Sessões chat (raiz ausente) caem em "Sem repositório".
    const buckets = new Map<string, Session[]>()
    for (const session of visible) {
      if (placeSession(session).kind !== 'date') continue
      const key = session.workspacePath ?? ''
      const bucket = buckets.get(key) ?? []
      bucket.push(session)
      buckets.set(key, bucket)
    }
    const contagemPorBase = new Map<string, number>()
    for (const key of buckets.keys()) {
      if (!key) continue
      const base = baseName(key)
      contagemPorBase.set(base, (contagemPorBase.get(base) ?? 0) + 1)
    }
    for (const [key, bucket] of buckets) {
      if (!key) {
        groups.push({ id: 'repo:none', label: 'Sem repositório', section: { kind: 'repository', root: null }, sessions: sortBucket(bucket) })
        continue
      }
      const base = baseName(key)
      const label = (contagemPorBase.get(base) ?? 0) > 1 ? key : base
      groups.push({ id: `repo:${key}`, label, section: { kind: 'repository', root: key }, sessions: sortBucket(bucket) })
    }
  } else if (grouping === 'workspace') {
    const workspaces = new Map<string, Session[]>()
    for (const session of visible) {
      if (placeSession(session).kind !== 'date') continue
      const bucket = workspaces.get(session.workspace) ?? []
      bucket.push(session)
      workspaces.set(session.workspace, bucket)
    }
    for (const [label, bucket] of workspaces) {
      groups.push({ id: `workspace:${label}`, label, section: { kind: 'workspace' }, sessions: sortBucket(bucket) })
    }
  } else {
    for (const section of DATE_ORDER) {
      const bucket = dates.get(section)
      if (bucket && bucket.length > 0) {
        groups.push({ id: section, label: DATE_LABELS[section], section: { kind: 'date', section }, sessions: sortBucket(bucket) })
      }
    }
  }

  if (archived.length > 0) {
    groups.push({ id: 'archived', label: DATE_LABELS.archived, section: { kind: 'archived' }, sessions: sortBucket(archived) })
  }

  if (projetarContextos) return projetarPorContexto(groups)
  return groups
}

/**
 * Workspace capping (SESSIONS_LIST.md §Workspace grouping): while not searching,
 * only the first `cap` workspaces are shown; the active session's workspace is
 * always promoted. A search bypasses capping entirely.
 */
export function applyWorkspaceCapping(
  workspaces: readonly string[],
  cap: number,
  searching: boolean,
  activeWorkspace: string | undefined,
): { visible: string[]; hiddenCount: number } {
  if (searching || workspaces.length <= cap) return { visible: [...workspaces], hiddenCount: 0 }
  const visible = workspaces.slice(0, cap)
  if (activeWorkspace && !visible.includes(activeWorkspace) && workspaces.includes(activeWorkspace)) {
    visible[visible.length - 1] = activeWorkspace
  }
  return { visible, hiddenCount: workspaces.length - visible.length }
}

