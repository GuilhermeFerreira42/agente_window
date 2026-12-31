import { describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SessionSidebar } from '../components/SessionSidebar'
import type { Session } from '../types'

const sessions: Session[] = [
  {
    id: 's-test',
    title: 'Sessão demonstrativa',
    workspace: 'workspace-test',
    workspacePath: '~/workspace-test',
    section: 'today',
    status: 'completed',
    updated: 'agora',
    diffAdded: 3,
    diffRemoved: 1,
    branch: 'main',
    chats: [
      { id: 'chat-main', title: 'Chat principal', status: 'completed', messages: [] },
      { id: 'chat-child', title: 'Chat filho', status: 'completed', messages: [] },
    ],
    mainChatId: 'chat-main',
  },
]

function renderSidebar() {
  const props = {
    sessions,
    visible: true,
    activeSessionId: 's-test',
    activeChatId: 'chat-main',
    onSelectSession: vi.fn(),
    onSelectChat: vi.fn(),
    onNewSession: vi.fn(),
    onTogglePinned: vi.fn(),
    onToggleArchived: vi.fn(),
    onDelete: vi.fn(),
    onToggleRead: vi.fn(),
    onRenameChat: vi.fn(),
    onRename: vi.fn(),
    onApprove: vi.fn(),
    onOpenDiff: vi.fn(),
    onReorderSessions: vi.fn(),
    onAssignGroup: vi.fn(),
    onRemoveGroup: vi.fn(),
  }
  return { ...render(<SessionSidebar {...props} />), props }
}

describe('SessionSidebar', () => {
  it('aplica is-hidden e aria-hidden quando não está visível', () => {
    const { props, unmount } = renderSidebar()
    unmount()
    const view = render(<SessionSidebar {...props} visible={false} />)
    const aside = view.container.querySelector('.sessions-sidebar')
    expect(aside).toHaveClass('is-hidden')
    expect(aside).toHaveAttribute('aria-hidden', 'true')
  })

  it('seleciona o chat filho e preserva o id da sessão', async () => {
    const user = userEvent.setup()
    const { props } = renderSidebar()

    await user.click(screen.getByRole('button', { name: 'Expandir chats' }))
    await user.click(screen.getByText('Chat filho'))

    expect(props.onSelectSession).not.toHaveBeenCalled()
    expect(props.onSelectChat).toHaveBeenCalledWith('s-test', 'chat-child')
  })

  it('expande/recolhe chats e encaminha ações de sessão', async () => {
    const user = userEvent.setup()
    const { props } = renderSidebar()

    await user.click(screen.getByRole('button', { name: 'Expandir chats' }))
    expect(screen.getByText('Chat filho')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Recolher chats' }))
    expect(screen.queryByText('Chat filho')).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Expandir chats' }))
    expect(screen.getByText('Chat filho')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Fixar' }))
    expect(props.onTogglePinned).toHaveBeenCalledWith('s-test')
  })

  it('seleciona chat filho com Enter e Espaço e separa sua aprovação', async () => {
    const user = userEvent.setup()
    const { props, unmount } = renderSidebar()
    unmount()
    const sessionWithApproval: Session = {
      ...sessions[0],
      chats: [
        { id: 'chat-main', title: 'Chat principal', status: 'completed', messages: [] },
        { id: 'chat-child', title: 'Chat filho', status: 'needs-input', approval: 'Aprovar execução do chat', messages: [] },
      ],
    }
    render(<SessionSidebar {...props} sessions={[sessionWithApproval]} />)

    await user.click(screen.getByRole('button', { name: 'Expandir chats' }))

    // Seleção do chat filho via teclado (Enter) sobre a linha role="button".
    const childRow = screen.getByText('Chat filho').closest('[role="button"]') as HTMLElement
    screen.getByRole('button', { name: 'Sessão Sessão demonstrativa' }).focus()
    await user.keyboard('{ArrowDown}{ArrowDown}')
    expect(childRow).toHaveFocus()
    await user.keyboard('{Enter}')
    expect(props.onSelectChat).toHaveBeenCalledWith('s-test', 'chat-child')
    await user.keyboard(' ')
    expect(props.onSelectChat).toHaveBeenCalledTimes(2)

    screen.getByRole('button', { name: 'Permitir' }).focus()
    await user.keyboard('{Enter}')
    expect(props.onApprove).toHaveBeenCalledWith('s-test', 'chat-child')
    expect(props.onSelectChat).toHaveBeenCalledTimes(2)
  })

  it('o botão de buscar sessões foca o campo de filtro', async () => {
    const user = userEvent.setup()
    renderSidebar()

    const buscar = () => screen.getByRole('button', { name: 'Buscar sessões' })
    await user.click(buscar())
    const campo = screen.getByPlaceholderText('Filtrar sessões')
    await waitFor(() => expect(campo).toHaveFocus())
    await user.type(campo, 'consulta')
    await user.keyboard('{Escape}')
    // N09 (2ª auditoria): Escape devolve o foco à árvore — nunca ao compositor nem ao BODY.
    await waitFor(() => expect(document.querySelector('[data-session-nav="true"][aria-current="true"]')).toHaveFocus())
    await user.click(buscar())
    expect(screen.getByPlaceholderText('Filtrar sessões')).toHaveValue('')
  })

  it('filtra sessões pelo campo da sidebar mantendo a sessão ativa sempre visível', async () => {
    const user = userEvent.setup()
    const { props, unmount } = renderSidebar()
    unmount()
    const otherSession: Session = { ...sessions[0], id: 's-other', title: 'Outra sessão', chats: [], mainChatId: 'chat-main' }
    const view = render(<SessionSidebar {...props} sessions={[sessions[0], otherSession]} activeSessionId="s-test" />)

    await user.click(screen.getByRole('button', { name: 'Buscar sessões' }))
    const filter = view.getByPlaceholderText('Filtrar sessões')
    await user.type(filter, 'inexistente')

    // A sessão que não corresponde ao filtro E não é a ativa desaparece...
    expect(view.queryByText('Outra sessão')).not.toBeInTheDocument()
    // ...mas a sessão ativa permanece visível mesmo sem casar com o filtro (paridade com o original).
    expect(view.getByText('Sessão demonstrativa')).toBeInTheDocument()
    expect(view.queryByText('Nenhuma sessão encontrada.')).not.toBeInTheDocument()
  })

  it('anuncia a busca sem resultados quando nenhuma sessão está ativa', async () => {
    const user = userEvent.setup()
    const { props, rerender } = renderSidebar()
    rerender(<SessionSidebar {...props} activeSessionId={undefined} />)
    await user.click(screen.getByRole('button', { name: 'Buscar sessões' }))
    await user.type(screen.getByPlaceholderText('Filtrar sessões'), 'inexistente')
    expect(screen.getByRole('status')).toHaveTextContent('Nenhum resultado para \u201cinexistente\u201d.')
  })

  it('não duplica uma sessão fixada no agrupamento temporal e recolhe a seção', async () => {
    const user = userEvent.setup()
    const { props, unmount } = renderSidebar()
    unmount()
    const pinnedToday = { ...sessions[0], title: 'Fixada hoje', pinned: true }
    const view = render(<SessionSidebar {...props} sessions={[pinnedToday]} />)

    expect(view.container.querySelectorAll('.session-title-text')).toHaveLength(0)
    expect(screen.getByRole('button', { name: /Fixadas/ })).toHaveAttribute('aria-expanded', 'false')
    await user.click(screen.getByRole('button', { name: /Fixadas/ }))
    expect(view.container.querySelectorAll('.session-title-text')).toHaveLength(1)
    await user.click(screen.getByRole('button', { name: /Fixadas/ }))

    expect(screen.queryByText('Fixada hoje')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Fixadas/ })).toHaveAttribute('aria-expanded', 'false')
  })

  it('encaminha ações, aprovação, rename por F2 e estado de atenção', async () => {
    const user = userEvent.setup()
    const { props, unmount } = renderSidebar()
    unmount()
    const attentionSession = {
      ...sessions[0],
      status: 'needs-input' as const,
      unread: true,
      approval: 'Aprovar comando',
      ciFailure: true,
    }
    render(<SessionSidebar {...props} sessions={[attentionSession]} />)

    const row = screen.getByText('Sessão demonstrativa').closest('[role="button"]')
    expect(row).toHaveClass('is-needs-input', 'is-unread')
    expect(row).toHaveAttribute('aria-current', 'true')

    await user.click(screen.getByRole('button', { name: 'Permitir' }))
    expect(props.onApprove).toHaveBeenCalledWith('s-test', undefined)
    expect(props.onSelectSession).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Fix CI' }))
    expect(props.onOpenDiff).toHaveBeenCalledWith('s-test')

    await user.click(row as HTMLElement)
    await user.keyboard('{F2}')
    const rename = screen.getByRole('textbox', { name: 'Renomear sessão' })
    await user.clear(rename)
    await user.type(rename, 'Sessão renomeada')
    await user.keyboard('{Enter}')
    expect(props.onRename).toHaveBeenCalledWith('s-test', 'Sessão renomeada')
  })

  // E6 — lista avançada: seções derivadas do domínio (buildSessionsList).
  it('agrupa Quick Chats, grupos personalizados e exclui runs de automação', () => {
    const { props, unmount } = renderSidebar()
    unmount()
    const many: Session[] = [
      { ...sessions[0], id: 'p1', title: 'Fixada', pinned: true },
      { ...sessions[0], id: 'q1', title: 'Rápida', isQuickChat: true },
      { ...sessions[0], id: 'g1', title: 'Do grupo', customGroup: 'a11y' },
      { ...sessions[0], id: 'a1', title: 'Automática', automation: true },
      { ...sessions[0], id: 'd1', title: 'Do dia' },
    ]
    render(<SessionSidebar {...props} sessions={many} activeSessionId="d1" />)

    expect(screen.getByRole('button', { name: /Fixadas/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Quick Chats/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Acessibilidade/ })).toBeInTheDocument()
    expect(screen.getByText('Do dia')).toBeInTheDocument()
    // Automação nunca aparece na lista primária.
    expect(screen.queryByText('Automática')).not.toBeInTheDocument()
  })

  it('filtra por estado de leitura (não lidas)', async () => {
    const user = userEvent.setup()
    const { props, unmount } = renderSidebar()
    unmount()
    const items: Session[] = [
      { ...sessions[0], id: 'r1', title: 'Lida', unread: false },
      { ...sessions[0], id: 'u1', title: 'Não lida', unread: true },
    ]
    render(<SessionSidebar {...props} sessions={items} activeSessionId="x" />)

    await user.click(screen.getByRole('button', { name: 'Filtros de sessões' }))
    await user.click(screen.getByRole('menuitem', { name: 'Filtrar…' }))
    await user.selectOptions(screen.getByRole('combobox', { name: 'Filtrar por leitura' }), 'unread')
    expect(screen.getByText('Não lida')).toBeInTheDocument()
    expect(screen.queryByText('Lida')).not.toBeInTheDocument()
  })

  // R-020: capping de workspaces — fora de busca só os primeiros N workspaces
  // aparecem; o do workspace ativo é promovido; busca revela todos; botão expande.
  it('aplica capping de workspaces e promove o workspace ativo', async () => {
    const user = userEvent.setup()
    const { props, unmount } = renderSidebar()
    unmount()
    // 5 workspaces na mesma seção "today"; o ativo é o 5º (deve ser promovido).
    const items: Session[] = ['alpha', 'bravo', 'charlie', 'delta', 'echo'].map((ws, index) => ({
      ...sessions[0],
      id: `s-${ws}`,
      title: `Sessão ${ws}`,
      workspace: `ws-${ws}`,
      workspacePath: `~/ws-${ws}`,
      createdSeq: index + 1,
    }))
    render(<SessionSidebar {...props} sessions={items} activeSessionId="s-echo" />)

    const workspaceHeaders = () => Array.from(document.querySelectorAll('.workspace-section-header')).map((el) => el.textContent)

    // Capping em 3: só 3 workspaces visíveis, e o ativo (ws-echo) foi promovido.
    const capped = workspaceHeaders()
    expect(capped).toHaveLength(3)
    expect(capped).toContain('ws-echo')

    // Botão "Mostrar mais N workspaces" revela os demais.
    await user.click(screen.getByRole('button', { name: /Mostrar mais 2 workspaces/ }))
    expect(workspaceHeaders()).toHaveLength(5)

    // Recolhe de volta.
    await user.click(screen.getByRole('button', { name: /Mostrar menos workspaces/ }))
    expect(workspaceHeaders()).toHaveLength(3)

    // Busca ignora o capping (revela todos).
    await user.click(screen.getByRole('button', { name: 'Buscar sessões' }))
    await user.type(screen.getByPlaceholderText('Filtrar sessões'), 'Sessão')
    expect(workspaceHeaders()).toHaveLength(5)
  })

  it('ordena por criação quando o modo de ordenação muda', async () => {
    const user = userEvent.setup()
    const { props, unmount } = renderSidebar()
    unmount()
    const items: Session[] = [
      { ...sessions[0], id: 'old', title: 'Antiga', createdSeq: 1 },
      { ...sessions[0], id: 'new', title: 'Recente', createdSeq: 9 },
    ]
    render(<SessionSidebar {...props} sessions={items} activeSessionId="x" />)

    await user.click(screen.getByRole('button', { name: 'Filtros de sessões' }))
    await user.click(screen.getByRole('menuitemradio', { name: 'Ordenar por criação' }))
    const titles = screen.getAllByText(/Antiga|Recente/).map((node) => node.textContent)
    expect(titles.indexOf('Recente')).toBeLessThan(titles.indexOf('Antiga'))
  })
  it('deriva provedores de sessões e combina o filtro com agrupamento por workspace', async () => {
    const user = userEvent.setup()
    const { props, unmount } = renderSidebar()
    unmount()
    const local = { ...sessions[0], title: 'Conversa local' }
    const external = { ...sessions[0], id: 'external', title: 'Conversa externa', provider: 'provedor-externo', workspace: 'Projeto externo' }
    render(<SessionSidebar {...props} sessions={[local, external]} activeSessionId="" />)
    await user.click(screen.getByRole('button', { name: 'Filtros de sessões' }))
    await user.click(screen.getByRole('menuitemradio', { name: 'Agrupar por workspace' }))
    expect(screen.getByRole('button', { name: /Projeto externo/ })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Filtros de sessões' }))
    await user.click(screen.getByRole('menuitem', { name: 'Filtrar…' }))
    const provider = screen.getByRole('combobox', { name: 'Filtrar por provedor' })
    expect(screen.getByRole('option', { name: 'Local' })).toBeInTheDocument()
    await user.selectOptions(provider, 'provedor-externo')
    expect(screen.getByText('Conversa externa')).toBeInTheDocument()
    expect(screen.queryByText('Conversa local')).not.toBeInTheDocument()
    localStorage.removeItem('workbench.sessions.grouping')
  })
})


describe('N12 — Delete não apaga a sessão', () => {
  it('Delete na linha chama arquivar/restaurar (reversível), nunca excluir', async () => {
    const user = userEvent.setup()
    const { props } = renderSidebar()
    const linha = screen.getByRole('button', { name: 'Sessão Sessão demonstrativa' })
    linha.focus()
    await user.keyboard('{Delete}')
    expect(props.onToggleArchived).toHaveBeenCalledWith('s-test')
    expect(props.onDelete).not.toHaveBeenCalled()
  })
})

describe('N09/N10/N11/N13/N14/N21 — lateral (2ª auditoria)', () => {
  it('N09: Ctrl+Alt+F e F3 com foco na árvore abrem a busca; fora da árvore não', async () => {
    const user = userEvent.setup()
    renderSidebar()
    const row = screen.getByRole('button', { name: 'Sessão Sessão demonstrativa' })
    row.focus()
    await user.keyboard('{Control>}{Alt>}f{/Alt}{/Control}')
    expect(screen.getByPlaceholderText('Filtrar sessões')).toHaveFocus()
    await user.keyboard('{Escape}')
    // fora da árvore (botão de busca no cabeçalho não conta como árvore)
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'F3', bubbles: true }))
    expect(screen.queryByPlaceholderText('Filtrar sessões')).not.toBeInTheDocument()
  })

  it('N10: consulta sem resultados mantém a conversa aberta visível, fora do filtro, com ação de limpar', async () => {
    const user = userEvent.setup()
    renderSidebar()
    await user.click(screen.getByRole('button', { name: 'Buscar sessões' }))
    await user.type(screen.getByPlaceholderText('Filtrar sessões'), 'zz-inexistente-zz')
    expect(screen.getByRole('status')).toHaveTextContent('Nenhum resultado para “zz-inexistente-zz”.')
    const aberta = screen.getByRole('button', { name: /Sessão demonstrativa \(fora do filtro\)/ })
    expect(aberta).toBeInTheDocument()
    expect(screen.getByText('Fora do filtro')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Limpar busca' }))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sessão Sessão demonstrativa' })).toBeInTheDocument()
  })

  it('N13: Shift+U marca não lida e Shift+I marca lida na linha (menu também expõe)', async () => {
    const user = userEvent.setup()
    const { props } = renderSidebar()
    const row = screen.getByRole('button', { name: 'Sessão Sessão demonstrativa' })
    row.focus()
    await user.keyboard('{Shift>}u{/Shift}')
    expect(props.onToggleRead).toHaveBeenCalledWith('s-test')
    props.onToggleRead.mockClear()
    await user.keyboard('{Shift>}i{/Shift}')
    expect(props.onToggleRead).toHaveBeenCalledWith('s-test')
    await user.click(screen.getByRole('button', { name: 'Expandir chats' }))
    const linhaFilho = screen.getByText('Chat filho').closest('[data-session-nav]') as HTMLElement
    linhaFilho.focus()
    await user.keyboard('{Shift>}u{/Shift}')
    expect(props.onToggleRead).toHaveBeenCalledWith('s-test', 'chat-child')
  })

  it('N14: duplo clique no título inicia rename local; Escape cancela sem salvar', async () => {
    const user = userEvent.setup()
    const { props } = renderSidebar()
    await user.dblClick(screen.getByText('Sessão demonstrativa'))
    const editor = screen.getByRole('textbox', { name: 'Renomear sessão' })
    await user.clear(editor)
    await user.type(editor, 'Título provisório')
    await user.keyboard('{Escape}')
    expect(props.onRename).not.toHaveBeenCalled()
    expect(screen.queryByRole('textbox', { name: 'Renomear sessão' })).not.toBeInTheDocument()
  })

  it('N14: rename de chat filho por F2 confirma uma única vez', async () => {
    const user = userEvent.setup()
    const { props } = renderSidebar()
    await user.click(screen.getByRole('button', { name: 'Expandir chats' }))
    const linhaFilho = screen.getByText('Chat filho').closest('[data-session-nav]') as HTMLElement
    linhaFilho.focus()
    await user.keyboard('{F2}')
    const editor = screen.getByRole('textbox', { name: 'Renomear chat Chat filho' })
    await user.clear(editor)
    await user.type(editor, 'Chat renomeado{Enter}')
    expect(props.onRenameChat).toHaveBeenCalledTimes(1)
    expect(props.onRenameChat).toHaveBeenCalledWith('s-test', 'chat-child', 'Chat renomeado')
  })

  it('N11: Escape dispensa o cartão de hover sem roubar o foco', async () => {
    vi.useFakeTimers()
    try {
      const { container } = renderSidebar()
      const row = screen.getByRole('button', { name: 'Sessão Sessão demonstrativa' })
      fireEvent.mouseEnter(row)
      act(() => { vi.advanceTimersByTime(500) })
    expect(container.querySelector('.session-hover-card')).toBeInTheDocument()
    await act(async () => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })) })
      expect(container.querySelector('.session-hover-card')).not.toBeInTheDocument()
      expect(document.activeElement).not.toBe(row)
    } finally {
      vi.useRealTimers()
    }
  })

  it('N21: o toggle de vista compacta anuncia e aplica a classe', async () => {
    const user = userEvent.setup()
    const { container } = renderSidebar()
    const toggle = screen.getByRole('button', { name: 'Vista compacta' })
    await user.click(toggle)
    expect(container.querySelector('.sessions-sidebar')).toHaveClass('is-compact')
    expect(screen.getByRole('button', { name: 'Vista normal' })).toHaveAttribute('aria-pressed', 'true')
  })
})
