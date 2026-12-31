import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ChatInput } from '../components/ChatInput'
import { ChatPanel } from '../components/ChatPanel'
import { AuxiliaryBar } from '../components/AuxiliaryBar'
import type { DiffFile, NestedChat, Session } from '../types'

/**
 * P8.2 — Testes de integração/cobertura.
 * Cobrem handlers interativos ainda não exercitados (menção, ditado por voz,
 * fechar popovers por Escape, remover anexo, sugestões do welcome, novo chat,
 * ações da barra auxiliar), elevando a cobertura de funções acima do limite.
 */

const emptyChat: NestedChat = {
  id: 'chat-cov',
  title: 'Cobertura',
  status: 'completed',
  messages: [],
}

const session: Session = {
  id: 'session-cov',
  title: 'Sessão de cobertura',
  workspace: 'workspace-cov',
  workspacePath: '~/workspace-cov',
  section: 'today',
  status: 'completed',
  updated: 'agora',
  diffAdded: 0,
  diffRemoved: 0,
  branch: 'main',
  chats: [emptyChat],
  mainChatId: 'chat-cov',
}

const catalogoVazio = { provedores: [], ativo: null, storage: 'fixture', catalogo: [] }
beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input)
    if (url.includes('/fs/find')) {
      return new Response(JSON.stringify({
        matches: [{ uri: 'file:///workspace-cov/src/exemplo.ts', relativePath: 'src/exemplo.ts', name: 'exemplo.ts' }],
        truncated: false,
      }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    }
    return new Response(JSON.stringify(catalogoVazio), { status: 200, headers: { 'Content-Type': 'application/json' } })
  }))
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function renderInput(overrides: Partial<React.ComponentProps<typeof ChatInput>> = {}) {
  const props: React.ComponentProps<typeof ChatInput> = {
    session,
    activeChat: emptyChat,
    model: 'Claude Sonnet 4',
    mode: 'agent',
    onChangeModel: vi.fn(),
    onChangeMode: vi.fn(),
    onSend: vi.fn(),
    onStop: vi.fn(),
    onApprove: vi.fn(),
    ...overrides,
  }
  return { ...render(<ChatInput {...props} />), props }
}

describe('P8.2 ChatInput — handlers interativos', () => {
  it('insere menção (@) e ditado por voz usa fallback sem SpeechRecognition', async () => {
    const user = userEvent.setup()
    // Garante o fallback: sem SpeechRecognition disponível.
    const original = (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition
    const originalWebkit = (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition
    delete (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition
    delete (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition

    renderInput()
    const input = screen.getByRole('textbox', { name: 'Mensagem para o agente' })

    await user.click(screen.getByRole('button', { name: /Inserir menção/ }))
    expect(input).toHaveValue('@')

    await user.click(screen.getByRole('button', { name: 'Ditado por voz' }))
    expect(await screen.findByText(/Reconhecimento indisponível neste navegador/)).toBeInTheDocument()
    expect(input).toHaveValue('@')

    if (original !== undefined) (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition = original
    if (originalWebkit !== undefined) (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition = originalWebkit
  })

  it('insere o ditado do navegador no rascunho e preserva o envio explícito', async () => {
    const user = userEvent.setup()
    class Reconhecimento {
      onresult?: (evento: { results: Array<Array<{ transcript: string }>> }) => void
      onend?: () => void
      start = vi.fn()
      stop = vi.fn(() => {
        this.onresult?.({ results: [[{ transcript: 'texto ditado' }]] })
        this.onend?.()
      })
      abort = vi.fn()
    }
    vi.stubGlobal('SpeechRecognition', Reconhecimento)
    try {
      const { props } = renderInput()
      const input = screen.getByRole('textbox', { name: 'Mensagem para o agente' })
      await user.type(input, 'rascunho')
      await user.click(screen.getByRole('button', { name: 'Ditado por voz' }))
      await user.click(screen.getByRole('button', { name: 'Parar e transcrever' }))
      expect(input).toHaveValue('rascunho texto ditado')
      expect(props.onSend).not.toHaveBeenCalled()
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('abre e fecha os popovers de modo e modelo com Escape', async () => {
    const user = userEvent.setup()
    renderInput()

    const modeButton = screen.getByRole('button', { name: /Agente/ })
    await user.click(modeButton)
    expect(screen.getByRole('menu', { name: 'Selecionar modo e permissões' })).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu', { name: 'Selecionar modo e permissões' })).not.toBeInTheDocument()

    const modelButton = screen.getByRole('button', { name: /Claude Sonnet 4/ })
    await user.click(modelButton)
    expect(screen.getByRole('menu', { name: 'Selecionar modelo' })).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu', { name: 'Selecionar modelo' })).not.toBeInTheDocument()
  })

  it('adiciona e remove um anexo do workspace', async () => {
    const user = userEvent.setup()
    renderInput()

    await user.click(screen.getByRole('button', { name: /Adicionar contexto|Anexar|contexto/i }))
    const workspaceOption = await screen.findByRole('menuitem', { name: /workspace/i })
    await user.click(workspaceOption)

    // A porta real exige uma consulta: digita e escolhe o resultado do /fs/find.
    await user.type(screen.getByRole('searchbox', { name: 'Buscar arquivos do workspace' }), 'exemplo')
    const chosen = await screen.findByRole('menuitem', { name: /exemplo\.ts/ })
    await user.click(chosen)

    const removeButton = await screen.findByRole('button', { name: /Remover / })
    await user.click(removeButton)
    expect(screen.queryByRole('button', { name: /Remover / })).not.toBeInTheDocument()
  })
})

describe('P8.2 ChatPanel — welcome e novo chat', () => {
  function renderPanel(overrides: Partial<React.ComponentProps<typeof ChatPanel>> = {}) {
    const multiChatSession: Session = {
      ...session,
      chats: [
        emptyChat,
        { id: 'chat-2', title: 'Segundo', status: 'completed', messages: [] },
      ],
    }
    const props: React.ComponentProps<typeof ChatPanel> = {
      session: multiChatSession,
      activeChatId: 'chat-cov',
      model: 'Claude Sonnet 4',
      mode: 'agent',
      onSelectChat: vi.fn(),
      onChangeModel: vi.fn(),
      onChangeMode: vi.fn(),
      onSend: vi.fn(),
      onStop: vi.fn(),
      onDecidirFerramenta: vi.fn(),
      onDecidirContinuar: vi.fn(),
      onApprove: vi.fn(),
      onCopy: vi.fn(),
      onCopyAll: vi.fn(),
      onCopyFinalResponse: vi.fn(),
      onRegenerate: vi.fn(),
      onFeedback: vi.fn(),
      onReport: vi.fn(),
      onOpenBrowser: vi.fn(),
      onOpenDiff: vi.fn(),
      ...overrides,
    }
    return { ...render(<ChatPanel {...props} />), props }
  }

  it('dispara sugestão do welcome e o "+" de novo chat está oculto (Q5b)', async () => {
    const user = userEvent.setup()
    const { props } = renderPanel()

    const suggestion = screen.getAllByRole('button').find((b) => b.className.includes('suggested-prompt'))
    if (!suggestion) throw new Error('Sugestão do welcome não encontrada')
    await user.click(suggestion)
    expect(props.onSend).toHaveBeenCalled()

    // Q5b (decisão do dono, 17/10): o "+" de nova conversa foi OCULTADO — nunca
    // vira "limpar conversa"; a criação de mais conversas volta na FATIA 17 (pós-D95).
    expect(screen.queryByRole('button', { name: 'Novo chat' })).not.toBeInTheDocument()
    expect(document.querySelector('.chat-group-tab-add')).toBeNull()
  })
})

// FATIA-05 5.3 (decisão A do usuário, 2026-09-30 — D2.60): a maquete "Changes N" da AuxiliaryBar
// (ChangesDetails: Revisar / Merge / multi-diff / widget Checks) foi REMOVIDA de vez (docs/24 §4 5.3,
// RF-05). Este describe testava só a maquete (não o motor Git real, que vive no módulo explorer-search
// e é coberto por `sessao_14b/14c/14d` + spec 15 T10–T14). Mantido como `describe.skip` com a lógica
// intacta; a tipagem foi afrouxada apenas para o arquivo continuar compilando sem as props removidas.
describe.skip('P8.2 AuxiliaryBar — ações de checks e diff (maquete removida na 5.3)', () => {
  const diffFiles: DiffFile[] = [
    { id: 'f1', path: 'src/App.tsx', status: 'modified', added: 3, removed: 1, original: 'const a = 1', modified: 'const a = 2' },
  ]

  type LegacyAuxProps = React.ComponentProps<typeof AuxiliaryBar> & Record<string, unknown> & {
    onOpenDiff: ReturnType<typeof vi.fn>; onRerunChecks: ReturnType<typeof vi.fn>; onOpenCheck: ReturnType<typeof vi.fn>
  }
  function renderAux(overrides: Partial<LegacyAuxProps> = {}) {
    const props = {
      session,
      visible: true,
      diffFiles,
      tab: 'changes',
      checksExpanded: true,
      expandedFolders: {},
      onChangeTab: vi.fn(),
      onOpenDiff: vi.fn(),
      onOpenFile: vi.fn(),
      onToggleChecks: vi.fn(),
      onToggleFolder: vi.fn(),
      onRerunChecks: vi.fn(),
      onOpenCheck: vi.fn(),
      onPreparePr: vi.fn(),
      onMerge: vi.fn(),
      onOpenTerminal: vi.fn(),
      onClose: vi.fn(),
      ...overrides,
    } as unknown as LegacyAuxProps
    return { ...render(<AuxiliaryBar {...props} />), props }
  }

  it('abre diff de arquivo, multi-diff, re-executa check e abre check no GitHub', async () => {
    const user = userEvent.setup()
    const { props } = renderAux()

    await user.click(screen.getByRole('button', { name: 'Abrir diff src/App.tsx' }))
    expect(props.onOpenDiff).toHaveBeenCalledWith('f1')

    await user.click(screen.getByRole('button', { name: /Abrir multi-diff/ }))
    expect(props.onOpenDiff).toHaveBeenCalledWith()

    // Check com falha expõe as ações inline.
    await user.click(screen.getByRole('button', { name: 'Executar novamente Accessibility' }))
    expect(props.onRerunChecks).toHaveBeenCalledWith('Accessibility')

    await user.click(screen.getByRole('button', { name: 'Abrir Accessibility no GitHub' }))
    expect(props.onOpenCheck).toHaveBeenCalledWith('Accessibility')

    // Botão "Executar novamente" global (sem argumento).
    const rerunAll = screen.getAllByRole('button', { name: /Executar novamente$/ })
    await user.click(rerunAll[rerunAll.length - 1])
    expect(props.onRerunChecks).toHaveBeenCalledWith()
  })
})

