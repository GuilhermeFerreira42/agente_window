import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ChatInput } from '../components/ChatInput'
import { esquecerPortaDialogos } from '../shell/portaDialogos'
import type { NestedChat, Session } from '../types'

const chat: NestedChat = {
  id: 'chat-test',
  title: 'Chat de teste',
  status: 'completed',
  messages: [],
}

beforeEach(() => {
  const catalogo = {
    provedores: [],
    ativo: null,
    storage: 'fixture',
    catalogo: [
      { providerId: 'openai', modelId: 'gpt-4o', label: 'OpenAI — gpt-4o', protocol: 'openai-chat' },
      { providerId: 'openai', modelId: 'gpt-4o-mini', label: 'OpenAI — gpt-4o-mini', protocol: 'openai-chat' },
    ],
  }
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input)
    if (url.includes('/fs/find')) {
      return new Response(JSON.stringify({
        matches: [{ uri: 'file:///workspace-test/src/workbench/contrib/chat/browser/widget/media/chat.css', relativePath: 'src/workbench/contrib/chat/browser/widget/media/chat.css', name: 'chat.css' }],
        truncated: false,
      }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    }
    return new Response(JSON.stringify(catalogo), { status: 200, headers: { 'Content-Type': 'application/json' } })
  }))
})
afterEach(() => { esquecerPortaDialogos(); vi.unstubAllGlobals() })

const session: Session = {
  id: 'session-test',
  title: 'Sessão de teste',
  workspace: 'workspace-test',
  workspacePath: '~/workspace-test',
  section: 'today',
  status: 'completed',
  updated: 'agora',
  diffAdded: 0,
  diffRemoved: 0,
  branch: 'main',
  chats: [chat],
  mainChatId: 'chat-test',
}

function renderInput(overrides: Partial<React.ComponentProps<typeof ChatInput>> = {}) {
  const props: React.ComponentProps<typeof ChatInput> = {
    session,
    activeChat: chat,
    model: 'Auto',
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

describe('ChatInput', () => {
  it('explica capacidade só de entrada, origem, orçamento e margem restante', () => {
    renderInput({ usoContexto: { requestId: 'r-cap', providerId: 'fixture', modelId: 'alias', iteracao: 1,
      entrada: 1000, reservaSaida: 4096, modeloRespondido: 'backend-real', capacidade: {
        limites: { entrada: 32768 }, fontes: [{ origem: 'gateway', versao: 'fixture', limites: { entrada: 32768 } }],
        consultadaEm: Date.now(), identidade: { solicitada: 'alias', destinos: ['backend-real'], estado: 'modelo' }, estado: 'identificada', avisos: [],
      } } })
    const status = screen.getByRole('status', { name: /r-cap|alias/ })
    expect(status).toHaveAttribute('title', expect.stringMatching(/backend-real.*gateway.*Limite de entrada identificado: 32768/))
    expect(status).toHaveAttribute('title', expect.stringMatching(/Orçamento preventivo \(75%\): 24576.*Margem até compactação: 23576/))
    expect(status).toHaveAttribute('title', expect.stringMatching(/Janela desconhecida/))
  })
  it('mostra entrada sem percentual quando a janela é desconhecida e oculta medição de outro modelo', () => {
    const usoContexto = { requestId: 'r1', providerId: 'openai', modelId: 'gpt-4o', iteracao: 2, entrada: 900, saida: 12 }
    const view = renderInput({ usoContexto })
    const status = screen.getByRole('status', { name: /gpt-4o/ })
    expect(status).toHaveTextContent(/900.*tokens/)
    expect(status).toHaveAttribute('title', expect.stringMatching(/Janela desconhecida/))
    view.rerender(<ChatInput {...view.props} usoContexto={{ ...usoContexto, janela: { tokens: 1000, origem: 'configuracao' }, reservaSaida: 50 }} />)
    expect(status).toHaveTextContent('90%')
    expect(status).toHaveAttribute('data-alert', 'critico')
    expect(status).toHaveAttribute('title', expect.stringMatching(/Saída: 12.*Reserva de saída: 50/))
    expect(status).toHaveAttribute('title', expect.stringMatching(/Orçamento de entrada com reserva: 950/))
    view.rerender(<ChatInput {...view.props} model="pair:openai:gpt-4o-mini" />)
    expect(screen.getByText('Contexto não medido')).toBeInTheDocument()
  })

  it('mantém o contexto não medido enquanto o usuário digita o rascunho', async () => {
    const user = userEvent.setup()
    const view = renderInput()
    const status = screen.getByText('Contexto não medido')
    await user.type(screen.getByRole('textbox'), 'Um rascunho sem medição do provedor')
    expect(status).toHaveTextContent('Contexto não medido')
    expect(view.container.querySelector('.context-usage-meter')).toBeNull()
  })

  it('exclusões automáticas exigem ação explícita adicional, consentimento próprio e são reversíveis', async () => {
    const user=userEvent.setup(), alterar=vi.fn(async()=>undefined)
    // U-2 — o consentimento é um diálogo INTERNO (nunca `window.confirm`).
    const nativo=vi.spyOn(window,'confirm')
    const view=renderInput({permission:'allow-all',onChangeAutomaticDeletes:alterar})
    await user.click(screen.getByRole('button',{name:'Permitir tudo ativo'}))
    const opcao=screen.getByRole('menuitemcheckbox',{name:/Permitir exclusões automáticas/})
    expect(opcao).toHaveAttribute('aria-checked','false')

    // Cancelar: nada muda.
    await user.click(opcao)
    const recusa=await screen.findByRole('dialog',{name:/Ativar “Permitir exclusões automáticas”/})
    expect(recusa).toHaveTextContent('Não autoriza exclusão permanente')
    await user.click(within(recusa).getByRole('button',{name:'Cancelar'}))
    expect(alterar).not.toHaveBeenCalled()

    // Esc também não liga a opção.
    await user.click(opcao)
    await screen.findByRole('dialog',{name:/Ativar “Permitir exclusões automáticas”/})
    await user.keyboard('{Escape}')
    expect(alterar).not.toHaveBeenCalled()

    // Aceitar liga.
    await user.click(opcao)
    const aceite=await screen.findByRole('dialog',{name:/Ativar “Permitir exclusões automáticas”/})
    await user.click(within(aceite).getByRole('button',{name:'Ativar exclusões automáticas'}))
    await waitFor(()=>expect(alterar).toHaveBeenCalledWith(true))

    // Desligar NÃO pergunta (reversível por desenho).
    view.rerender(<ChatInput {...view.props} automaticDeletes={true} />)
    await user.click(screen.getByRole('menuitemcheckbox',{name:/Permitir exclusões automáticas/}))
    await waitFor(()=>expect(alterar).toHaveBeenCalledWith(false))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(nativo).not.toHaveBeenCalled()
  })

  it('automação desativada em Manual não pode ser ativada pelo menu', async () => {
    const user=userEvent.setup(); renderInput()
    await user.click(screen.getByRole('button',{name:'Permissões manuais'}))
    expect(screen.getByRole('menuitemcheckbox',{name:/Permitir exclusões automáticas/})).toBeDisabled()
  })
  it('exige confirmação explícita para Permitir tudo e deixa Manual sem confirmação', async () => {
    const user = userEvent.setup()
    const onChangePermission = vi.fn(async () => undefined)
    const nativo = vi.spyOn(window, 'confirm')
    renderInput({ onChangePermission })

    await user.click(screen.getByRole('button', { name: 'Permissões manuais' }))
    // Dois `menuitemradio` contêm "Permitir tudo" (o de permissão e o de
    // exclusões automáticas) — o alvo é o primeiro, o da permissão.
    const itemPermitirTudo = () => screen.getAllByRole('menuitemradio', { name: /Permitir tudo/ })[0]
    await user.click(itemPermitirTudo())
    // U-2 — diálogo INTERNO com o MESMO texto de risco de antes.
    const dialogo = await screen.findByRole('dialog', { name: 'Ativar “Permitir tudo” nesta conversa?' })
    expect(dialogo).toHaveTextContent('ATENÇÃO — Permitir tudo')
    expect(dialogo).toHaveTextContent('privilégios da sua conta no sistema operacional')
    expect(dialogo).toHaveTextContent('Perguntar e Planejar continuam somente leitura')
    expect(dialogo).toHaveTextContent('voltar a Permissões manuais')
    expect(onChangePermission).not.toHaveBeenCalled()

    // Cancelar (foco inicial) fecha sem aplicar.
    await user.click(within(dialogo).getByRole('button', { name: 'Cancelar' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(onChangePermission).not.toHaveBeenCalled()

    // Esc também não aplica (o menu de permissão é reaberto a cada tentativa).
    await user.click(screen.getByRole('button', { name: 'Permissões manuais' }))
    await user.click(itemPermitirTudo())
    await screen.findByRole('dialog', { name: 'Ativar “Permitir tudo” nesta conversa?' })
    await user.keyboard('{Escape}')
    expect(onChangePermission).not.toHaveBeenCalled()

    // Aceitar aplica, como antes.
    await user.click(screen.getByRole('button', { name: 'Permissões manuais' }))
    await user.click(itemPermitirTudo())
    const aceite = await screen.findByRole('dialog', { name: 'Ativar “Permitir tudo” nesta conversa?' })
    await user.click(within(aceite).getByRole('button', { name: 'Ativar Permitir tudo' }))
    await waitFor(() => expect(onChangePermission).toHaveBeenCalledWith('allow-all'))
    expect(nativo).not.toHaveBeenCalled()
  })

  it('envia texto e limpa o composer', async () => {
    const user = userEvent.setup()
    const onSend = vi.fn()
    renderInput({ onSend })

    const input = screen.getByRole('textbox', { name: 'Mensagem para o agente' })
    await user.type(input, '  revisar a sessão  ')
    await user.click(screen.getByRole('button', { name: 'Enviar mensagem' }))

    expect(onSend).toHaveBeenCalledWith('revisar a sessão', [], { tipo: 'auto' })
    expect(input).toHaveValue('')
  })

  it('envia com Enter e preserva quebra de linha com Shift+Enter', async () => {
    const user = userEvent.setup()
    const onSend = vi.fn()
    renderInput({ onSend })

    const input = screen.getByRole('textbox', { name: 'Mensagem para o agente' })
    await user.type(input, 'enviar por teclado')
    await user.keyboard('{Enter}')

    expect(onSend).toHaveBeenCalledWith('enviar por teclado', [], { tipo: 'auto' })
    expect(input).toHaveValue('')

    await user.type(input, 'linha um')
    await user.keyboard('{Shift>}{Enter}{/Shift}')
    await user.type(input, 'linha dois')
    expect(onSend).toHaveBeenCalledTimes(1)
    expect(input).toHaveValue('linha um\nlinha dois')
  })

  it.each([
    ['Ctrl+Enter', '{Control>}{Enter}{/Control}'],
    ['Cmd+Enter', '{Meta>}{Enter}{/Meta}'],
  ] as const)('envia com %s sem duplicar o request', async (_shortcut, keySequence) => {
    const user = userEvent.setup()
    const onSend = vi.fn()
    renderInput({ onSend })

    const input = screen.getByRole('textbox', { name: 'Mensagem para o agente' })
    await user.type(input, 'enviar pelo atalho')
    await user.keyboard(keySequence)
    await user.keyboard('{Enter}')

    expect(onSend).toHaveBeenCalledTimes(1)
    expect(onSend).toHaveBeenCalledWith('enviar pelo atalho', [], { tipo: 'auto' })
  })

  it('impede envio vazio ou somente com whitespace', async () => {
    const user = userEvent.setup()
    const onSend = vi.fn()
    renderInput({ onSend })

    const input = screen.getByRole('textbox', { name: 'Mensagem para o agente' })
    const sendButton = screen.getByRole('button', { name: 'Enviar mensagem' })
    expect(sendButton).toBeDisabled()

    await user.type(input, '   ')
    expect(sendButton).toBeDisabled()
    await user.keyboard('{Enter}')

    expect(onSend).not.toHaveBeenCalled()
    expect(input).toHaveValue('   ')
  })

  it('mantém o composer em loading e troca o envio por stop enquanto trabalha', async () => {
    const user = userEvent.setup()
    const onSend = vi.fn()
    renderInput({ onSend, activeChat: { ...chat, status: 'working' } })

    const input = screen.getByRole('textbox', { name: 'Mensagem para o agente' })
    const container = document.querySelector('.chat-input-container')
    expect(container).toHaveAttribute('aria-busy', 'true')
    expect(input).toHaveAttribute('placeholder', 'Aguarde enquanto o agente trabalha…')
    expect(screen.getByRole('button', { name: 'Parar execução' })).toBeEnabled()
    expect(screen.queryByRole('button', { name: 'Enviar mensagem' })).not.toBeInTheDocument()

    await user.type(input, 'não enviar enquanto trabalha')
    await user.keyboard('{Control>}{Enter}{/Control}')
    expect(onSend).not.toHaveBeenCalled()
  })

  it('ajusta a altura do textarea e habilita rolagem no limite', async () => {
    const user = userEvent.setup()
    renderInput()

    const input = screen.getByRole('textbox', { name: 'Mensagem para o agente' })
    Object.defineProperty(input, 'scrollHeight', { configurable: true, value: 240 })
    await user.type(input, 'texto com várias linhas')

    expect(input).toHaveStyle({ height: '200px', overflowY: 'auto' })
  })

  it('ignora Enter durante composição de IME', async () => {
    const onSend = vi.fn()
    renderInput({ onSend })

    const input = screen.getByRole('textbox', { name: 'Mensagem para o agente' })
    fireEvent.change(input, { target: { value: '入力' } })
    fireEvent.keyDown(input, { key: 'Enter', isComposing: true })

    expect(onSend).not.toHaveBeenCalled()
    expect(input).toHaveValue('入力')
  })

  it('envia anexos mesmo sem texto', async () => {
    const user = userEvent.setup()
    const onSend = vi.fn()
    const { container } = renderInput({ onSend })
    const fileInput = container.querySelector('input[type="file"]')
    if (!(fileInput instanceof HTMLInputElement)) throw new Error('File input not found')

    const file = new File(['conteúdo'], 'contexto.md', { type: 'text/markdown' })
    await user.upload(fileInput, file)
    await user.click(screen.getByRole('button', { name: 'Enviar mensagem' }))

    expect(onSend).toHaveBeenCalledWith('', [expect.objectContaining({ name: 'contexto.md', kind: 'local' })], { tipo: 'auto' })
    expect(screen.queryByText('contexto.md')).not.toBeInTheDocument()
  })

  it('envia o anexo junto à mensagem em um único gesto', async () => {
    const user = userEvent.setup(), onSend = vi.fn()
    const { container } = renderInput({ onSend })
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement
    await user.upload(fileInput, new File(['conteúdo'], 'teste.png', { type: 'image/png' }))
    await user.type(screen.getByRole('textbox', { name: 'Mensagem para o agente' }), 'Analise o arquivo')
    await user.click(screen.getByRole('button', { name: 'Enviar mensagem' }))
    expect(onSend).toHaveBeenCalledWith('Analise o arquivo', [expect.objectContaining({ name: 'teste.png' })], { tipo: 'auto' })
    expect(screen.queryByRole('checkbox', { name: 'Usar anexos nesta mensagem' })).not.toBeInTheDocument()
  })

  it('navega pelo histórico, restaura o texto e preserva o rascunho ao voltar', async () => {
    const user = userEvent.setup()
    const onSend = vi.fn()
    renderInput({ onSend })

    const input = screen.getByRole('textbox', { name: 'Mensagem para o agente' }) as HTMLTextAreaElement
    await user.type(input, 'primeira consulta')
    await user.click(screen.getByRole('button', { name: 'Enviar mensagem' }))
    await user.type(input, 'rascunho atual')
    input.setSelectionRange(0, 0)

    await user.keyboard('{ArrowUp}')
    expect(input).toHaveValue('primeira consulta')
    input.setSelectionRange(input.value.length, input.value.length)
    await user.keyboard('{ArrowDown}')
    expect(input).toHaveValue('rascunho atual')
  })

  it('restaura texto, anexo, modo e modelo de uma entrada histórica', async () => {
    const user = userEvent.setup()
    const onChangeMode = vi.fn()
    const onChangeModel = vi.fn()
    renderInput({
      onChangeMode,
      onChangeModel,
      composerHistory: {
        'session-test:chat-test': [{
          text: 'consulta histórica',
          attachments: [{ id: 'workspace:notes.md', name: 'notes.md', kind: 'workspace' }],
          mode: 'edit',
          model: 'GPT-5',
        }],
      },
    })

    const input = screen.getByRole('textbox', { name: 'Mensagem para o agente' })
    await user.click(input)
    await user.keyboard('{ArrowUp}')

    expect(input).toHaveValue('consulta histórica')
    expect(screen.getByRole('group', { name: /notes\.md, arquivo do workspace/ })).toBeInTheDocument()
    expect(onChangeMode).toHaveBeenCalledWith('edit')
    expect(onChangeModel).toHaveBeenCalledWith('GPT-5')
  })

  it('abre o picker de contexto e seleciona um arquivo do workspace pela busca', async () => {
    const user = userEvent.setup()
    renderInput()

    await user.click(screen.getByRole('button', { name: 'Anexar arquivo' }))
    expect(screen.getByRole('menu', { name: 'Adicionar contexto' })).toBeInTheDocument()

    await user.click(screen.getByRole('menuitem', { name: /Arquivo do workspace/ }))
    const search = screen.getByRole('searchbox', { name: 'Buscar arquivos do workspace' })
    await user.type(search, 'chat.css')
    const item = await screen.findByRole('menuitem', { name: /chat\.css/ })
    await user.click(item)

    expect(screen.getByRole('group', { name: /chat\.css, arquivo do workspace/ })).toBeInTheDocument()
    expect(screen.queryByRole('menu', { name: 'Adicionar contexto' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Anexar arquivo' }))
    await user.click(screen.getByRole('menuitem', { name: /Arquivo do workspace/ }))
    await user.type(screen.getByRole('searchbox', { name: 'Buscar arquivos do workspace' }), 'chat.css')
    await user.click(await screen.findByRole('menuitem', { name: /chat\.css/ }))
    expect(screen.getAllByRole('group', { name: /chat\.css, arquivo do workspace/ })).toHaveLength(1)
  })

  it('fecha o picker de contexto com Escape', async () => {
    const user = userEvent.setup()
    renderInput()

    await user.click(screen.getByRole('button', { name: 'Anexar arquivo' }))
    await user.keyboard('{Escape}')

    expect(screen.queryByRole('menu', { name: 'Adicionar contexto' })).not.toBeInTheDocument()
  })

  it('abre o picker local, deduplica a mesma seleção e remove o chip por teclado', async () => {
    const user = userEvent.setup()
    const onSend = vi.fn()
    const { container } = renderInput({ onSend })
    const fileInput = container.querySelector('input[type="file"]')
    if (!(fileInput instanceof HTMLInputElement)) throw new Error('File input not found')

    await user.click(screen.getByRole('button', { name: 'Anexar arquivo' }))
    await user.click(screen.getByRole('menuitem', { name: /Arquivo local/ }))
    const file = new File(['conteúdo'], 'contexto.md', { type: 'text/markdown' })
    await user.upload(fileInput, [file, file])

    expect(screen.getAllByRole('group', { name: /contexto\.md, arquivo local/ })).toHaveLength(1)
    const chip = screen.getByRole('group', { name: /contexto\.md, arquivo local/ })
    chip.focus()
    await user.keyboard('{Delete}')

    expect(screen.queryByRole('group', { name: /contexto\.md, arquivo local/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Enviar mensagem' })).toBeDisabled()
    expect(onSend).not.toHaveBeenCalled()
  })

  it('mantém rascunhos e anexos separados por chat ao trocar o alvo', async () => {
    const user = userEvent.setup()
    const firstChat = { ...chat, id: 'chat-first' }
    const secondChat = { ...chat, id: 'chat-second' }
    const firstSession = { ...session, chats: [firstChat, secondChat], mainChatId: firstChat.id }
    const view = renderInput({ session: firstSession, activeChat: firstChat })
    const fileInput = view.container.querySelector('input[type="file"]')
    if (!(fileInput instanceof HTMLInputElement)) throw new Error('File input not found')

    await user.upload(fileInput, new File(['primeiro'], 'primeiro.ts', { type: 'text/typescript' }))
    expect(screen.getByRole('group', { name: /primeiro\.ts, arquivo local/ })).toBeInTheDocument()

    view.rerender(<ChatInput {...view.props} activeChat={secondChat} />)
    expect(screen.queryByRole('group', { name: /primeiro\.ts, arquivo local/ })).not.toBeInTheDocument()

    view.rerender(<ChatInput {...view.props} activeChat={firstChat} />)
    expect(screen.getByRole('group', { name: /primeiro\.ts, arquivo local/ })).toBeInTheDocument()
  })

  it('abre o picker de anexos com Ctrl ou Cmd mais barra', async () => {
    const user = userEvent.setup()
    renderInput()
    const input = screen.getByRole('textbox', { name: 'Mensagem para o agente' })

    await user.click(input)
    await user.keyboard('{Control>}/{/Control}')

    expect(screen.getByRole('menu', { name: 'Adicionar contexto' })).toBeInTheDocument()
  })

  it('troca o modo pelo popover e expõe o item selecionado', async () => {
    const user = userEvent.setup()
    const onChangeMode = vi.fn()
    renderInput({ onChangeMode })

    await user.click(screen.getByRole('button', { name: 'Agente' }))
    expect(screen.getByRole('menu', { name: 'Selecionar modo e permissões' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^Agente Descreva/, pressed: true })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Editar/ }))

    expect(onChangeMode).toHaveBeenCalledWith('edit')
  })

  it('navega pelo picker de modo com setas e retorna o foco ao trigger', async () => {
    const user = userEvent.setup()
    const onChangeMode = vi.fn()
    renderInput({ onChangeMode })

    const trigger = screen.getByRole('button', { name: 'Agente' })
    await user.click(trigger)
    expect(screen.getByRole('button', { name: /^Agente Descreva/, pressed: true })).toHaveFocus()

    await user.keyboard('{ArrowDown}')
    expect(screen.getByRole('button', { name: /Editar/ })).toHaveFocus()
    await user.keyboard('{Enter}')

    expect(onChangeMode).toHaveBeenCalledWith('edit')
    expect(trigger).toHaveFocus()
  })

  it('fecha o picker de modo com Escape e ao clicar fora', async () => {
    const user = userEvent.setup()
    renderInput()
    const trigger = screen.getByRole('button', { name: 'Agente' })

    await user.click(trigger)
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu', { name: 'Selecionar modo e permissões' })).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()

    await user.click(trigger)
    await user.click(screen.getByRole('textbox', { name: 'Mensagem para o agente' }))
    expect(screen.queryByRole('menu', { name: 'Selecionar modo e permissões' })).not.toBeInTheDocument()
  })

  it('lista pares sanitizados do catálogo, filtra e guarda o par provider/model exato', async () => {
    const user = userEvent.setup()
    const onChangeModel = vi.fn()
    renderInput({ onChangeModel })

    const trigger = screen.getByRole('button', { name: 'Auto' })
    await user.click(trigger)
    expect(screen.getByRole('menu', { name: 'Selecionar modelo' })).toBeInTheDocument()
    expect(screen.getByRole('searchbox', { name: 'Buscar modelos' })).toHaveFocus()
    const auto = await screen.findByRole('button', { name: /Auto Resolve o padrão/, pressed: true })
    expect(auto).toBeInTheDocument()

    const search = screen.getByRole('searchbox', { name: 'Buscar modelos' })
    await user.type(search, 'gpt-4o-mini')
    const candidato = await screen.findByRole('button', { name: /OpenAI — gpt-4o-mini/, pressed: false })
    await user.click(candidato)

    expect(onChangeModel).toHaveBeenCalledWith('pair:openai:gpt-4o-mini')
    expect(trigger).toHaveFocus()
  })

  it('revalida o catálogo ao abrir o seletor sem reiniciar a janela', async () => {
    const user = userEvent.setup()
    const resposta = (modelId: string, label: string) => new Response(JSON.stringify({
      provedores: [],
      ativo: null,
      storage: 'fixture',
      catalogo: [{ providerId: 'fixture', modelId, label, protocol: 'openai-chat' }],
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })
    const fetchCatalogo = vi.fn()
      .mockResolvedValueOnce(resposta('modelo-antigo', 'Fixture — modelo-antigo'))
      .mockResolvedValueOnce(resposta('modelo-novo', 'Fixture — modelo-novo'))
    vi.stubGlobal('fetch', (url: string) => url.startsWith('/api/sessions/checkpoint')
      ? Promise.resolve(new Response(JSON.stringify({ compactacao: null }), { status: 200 })) : fetchCatalogo(url))
    renderInput()

    await waitFor(() => expect(fetchCatalogo).toHaveBeenCalledTimes(1))
    await user.click(screen.getByRole('button', { name: 'Auto' }))
    expect(await screen.findByRole('button', { name: /Fixture — modelo-novo/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Fixture — modelo-antigo/ })).not.toBeInTheDocument()
    expect(fetchCatalogo).toHaveBeenCalledTimes(2)
  })

  it('navega no catálogo dinâmico com teclado e fecha com Escape', async () => {
    const user = userEvent.setup()
    const onChangeModel = vi.fn()
    renderInput({ onChangeModel })

    const trigger = screen.getByRole('button', { name: 'Auto' })
    await user.click(trigger)
    const search = screen.getByRole('searchbox', { name: 'Buscar modelos' })
    expect(search).toHaveFocus()
    await screen.findAllByRole('button', { name: /OpenAI — gpt-4o/ })
    await user.keyboard('{ArrowDown}')
    expect(screen.getByRole('button', { name: /Auto Resolve o padrão/ })).toHaveFocus()
    await user.keyboard('{ArrowDown}')
    expect(screen.getByRole('button', { name: /OpenAI — gpt-4o openai-chat/ })).toHaveFocus()
    await user.keyboard('{ArrowDown}')
    expect(screen.getByRole('button', { name: /OpenAI — gpt-4o-mini openai-chat/ })).toHaveFocus()
    await user.keyboard('{Enter}')

    expect(onChangeModel).toHaveBeenCalledWith('pair:openai:gpt-4o-mini')
    expect(trigger).toHaveFocus()

    await user.click(trigger)
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu', { name: 'Selecionar modelo' })).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })

  it('encaminha a aprovação para o chat ativo', async () => {
    const user = userEvent.setup()
    const onApprove = vi.fn()
    renderInput({
      onApprove,
      session: { ...session, status: 'needs-input', approval: 'Aprovar comando' },
    })

    await user.click(screen.getByRole('button', { name: 'Permitir' }))

    expect(onApprove).toHaveBeenCalledWith(chat.id)
  })

  it('troca para o callback de stop enquanto trabalha', async () => {
    const user = userEvent.setup()
    const onStop = vi.fn()
    renderInput({ onStop, activeChat: { ...chat, status: 'working' } })

    await user.click(screen.getByRole('button', { name: 'Parar execução' }))

    expect(onStop).toHaveBeenCalledTimes(1)
  })

  it('aciona CancelAction por Ctrl/Cmd+Escape e Alt+Backspace', () => {
    const onStop = vi.fn()
    renderInput({ onStop, activeChat: { ...chat, status: 'working' } })

    const input = screen.getByRole('textbox', { name: 'Mensagem para o agente' })
    const stopButton = screen.getByRole('button', { name: 'Parar execução' })
    expect(stopButton).toHaveAttribute('aria-keyshortcuts', 'Control+Escape Meta+Escape Alt+Backspace')

    fireEvent.keyDown(input, { key: 'Escape', ctrlKey: true })
    fireEvent.keyDown(input, { key: 'Escape', metaKey: true })
    fireEvent.keyDown(input, { key: 'Backspace', altKey: true })

    expect(onStop).toHaveBeenCalledTimes(3)
  })
})


// C-1 (SPEC C §4/§5.3) — conversa Chat sem pasta: Agent/Edit e "Permitir
// tudo" ficam indisponíveis com motivo honesto; o modo efetivo é "Perguntar".
describe('ChatInput — C-1 conversa Chat sem pasta', () => {
  const chatSession: Session = { ...session, workspace: 'Chat', workspacePath: null, contexto: { tipo: 'chat' }, branch: null }
  const itemPorTexto = (texto: string): HTMLButtonElement => {
    const achado = Array.from(document.querySelectorAll('button')).find((b) => (b.textContent ?? '').includes(texto))
    expect(achado, `botão com texto "${texto}"`).toBeTruthy()
    return achado as HTMLButtonElement
  }

  it('menu do Chat disponibiliza Agente e Perguntar', async () => {
    const user = userEvent.setup()
    renderInput({ session: chatSession, mode: 'agent' })
    const trigger = screen.getByRole('button', { name: 'Agente' })
    await user.click(trigger)
    expect(screen.getByRole('menu', { name: 'Selecionar modo e permissões' })).toBeInTheDocument()
    expect(itemPorTexto('Descreva o que construir')).not.toBeDisabled()
    const editar = itemPorTexto('EditarConversa Chat não tem pasta')
    expect(editar).toBeDisabled()
    expect(editar).toHaveAttribute('title', expect.stringContaining('Conversa Chat não tem pasta'))
    expect(itemPorTexto('Explore e entenda o código')).not.toBeDisabled()
    expect(itemPorTexto('PlanejarConversa Chat não tem pasta')).toBeDisabled()
  })

  it('C-T08 — seleciona Agente em Chat', async () => {
    const user = userEvent.setup()
    const onChangeMode = vi.fn()
    renderInput({ session: chatSession, mode: 'ask', onChangeMode })
    await user.click(screen.getByRole('button', { name: 'Perguntar' }))
    await user.click(itemPorTexto('Descreva o que construir'))
    expect(onChangeMode).toHaveBeenCalledWith('agent')
  })

  it('C-T08 — permite confirmar Permitir tudo no Chat e mantém exclusões automáticas indisponíveis', async () => {
    const user = userEvent.setup()
    const onChangePermission = vi.fn()
    const view = renderInput({ session: chatSession, permission: 'manual', onChangePermission })
    await user.click(screen.getByRole('button', { name: 'Permissões manuais' }))
    await user.click(screen.getByRole('menuitemradio', { name: /^Permitir tudo/ }))
    const dialogo = await screen.findByRole('dialog', { name: 'Ativar “Permitir tudo” nesta conversa?' })
    expect(dialogo).toHaveTextContent('leitura textual de um caminho externo')
    await user.click(within(dialogo).getByRole('button', { name: 'Ativar Permitir tudo' }))
    await waitFor(() => expect(onChangePermission).toHaveBeenCalledWith('allow-all'))
    view.rerender(<ChatInput {...view.props} permission="allow-all" />)
    await user.click(screen.getByRole('button', { name: 'Permitir tudo ativo' }))
    expect(screen.getByRole('menuitemcheckbox', { name: /Permitir exclusões automáticas/ })).toBeDisabled()
  })

  it('C-T08 — regressão: sessão workspace mantém Agent/Edit e Permitir tudo habilitados', async () => {
    const user = userEvent.setup()
    renderInput({ mode: 'agent', permission: 'manual' })
    await user.click(screen.getByRole('button', { name: 'Agente' }))
    expect(itemPorTexto('Descreva o que construir')).not.toBeDisabled()
    expect(itemPorTexto('Descreva as alterações')).not.toBeDisabled()
    await user.keyboard('{Escape}')
    await user.click(screen.getByRole('button', { name: 'Permissões manuais' }))
    expect(itemPorTexto('Permitir tudo')).not.toBeDisabled()
  })
})

describe('ChatInput — R03 seleção indisponível', () => {
  it('R03 par escolhido fora do catálogo aparece como INDISPONÍVEL e não é trocado', async () => {
    // Provedor desativado: o catálogo não o devolve mais. A conversa não pode
    // escolher outro modelo sozinha — ela avisa e deixa a troca com o dono.
    const token = `pair:${encodeURIComponent('openai')}:${encodeURIComponent('gpt-aposentado')}`
    const { props } = renderInput({ model: token })
    const aviso = await screen.findByText(/indisponível — escolha outro modelo/i)
    expect(aviso).toBeTruthy()
    expect(aviso.closest('[data-modelo-indisponivel]')?.getAttribute('data-modelo-indisponivel'))
      .toBe('openai/gpt-aposentado')
    // Nenhuma troca automática: o modelo segue o que o dono escolheu.
    expect(props.onChangeModel).not.toHaveBeenCalled()
    // O menu explica o rótulo em vez de simplesmente sumir com o par.
    await userEvent.setup().click(screen.getByRole('button', { name: /Indisponível/ }))
    expect(await screen.findByText(/fora do catálogo ativo/)).toBeTruthy()
  })

  it('R03 par disponível NÃO mostra aviso de indisponível', async () => {
    const token = `pair:${encodeURIComponent('openai')}:${encodeURIComponent('gpt-4o')}`
    renderInput({ model: token })
    await waitFor(() => expect(screen.getByRole('button', { name: /OpenAI — gpt-4o/ })).toBeTruthy())
    expect(screen.queryByText(/indisponível — escolha outro modelo/i)).toBeNull()
  })
})

describe('N08 — a seção expandida é a do gatilho usado', () => {
  it('abrir pelo modo expande o modo e recolhe a permissão (resumo visível)', async () => {
    const user = userEvent.setup()
    renderInput()

    await user.click(screen.getByRole('button', { name: 'Agente' }))
    expect(screen.getByRole('button', { name: /Modo de agente/ })).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('button', { name: /^Permissão / })).toHaveAttribute('aria-expanded', 'false')
    // resumo da outra seção permanece visível
    expect(screen.getByRole('button', { name: /^Permissão / })).toHaveTextContent('Manual')
  })

  it('abrir pelas permissões expande a permissão e recolhe o modo', async () => {
    const user = userEvent.setup()
    const onChangePermission = vi.fn(async () => undefined)
    renderInput({ onChangePermission })

    await user.click(screen.getByRole('button', { name: 'Permissões manuais' }))
    expect(screen.getByRole('button', { name: /Modo de agente/ })).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByRole('button', { name: /^Permissão / })).toHaveAttribute('aria-expanded', 'true')

    // Esc fecha sem mudar autorização e devolve o foco ao gatilho
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu', { name: 'Selecionar modo e permissões' })).not.toBeInTheDocument()
    expect(onChangePermission).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Permissões manuais' })).toHaveFocus()
  })
})
