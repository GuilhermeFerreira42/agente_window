import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ChatPanel } from '../components/ChatPanel'
import type { FerramentaNoChat, NestedChat, Session } from '../types'

const chat: NestedChat = {
  id: 'chat-actions',
  title: 'Ações',
  status: 'completed',
  messages: [
    {
      id: 'request-1',
      role: 'user',
      content: 'Mostre o estado atual.',
      time: '10:00',
    },
    {
      id: 'response-1',
      role: 'assistant',
      content: 'Aqui está o estado atual.\n\n```ts\nconst ready = true\n```',
      time: '10:01',
      model: 'Claude Sonnet 4',
    },
  ],
}

const session: Session = {
  id: 'session-actions',
  title: 'Sessão de ações',
  workspace: 'workspace-actions',
  workspacePath: '~/workspace-actions',
  section: 'today',
  status: 'completed',
  updated: 'agora',
  diffAdded: 0,
  diffRemoved: 0,
  branch: 'main',
  chats: [chat],
  mainChatId: chat.id,
}

function renderPanel(sessao = session, extras: Partial<Parameters<typeof ChatPanel>[0]> = {}) {
  const props = { modoExibicaoAtividade: 'conversa' as const, ...extras,
    session: sessao,
    activeChatId: chat.id,
    model: 'Claude Sonnet 4',
    mode: 'agent',
    onSelectChat: vi.fn(),
    onChangeModel: vi.fn(),
    onChangeMode: vi.fn(),
    onSend: vi.fn(),
    onStop: vi.fn(),
    onApprove: vi.fn(),
    onCopy: vi.fn(),
    onCopyAll: vi.fn(),
    onCopyFinalResponse: vi.fn(),
    onRegenerate: vi.fn(),
    onFeedback: vi.fn(),
    onReport: vi.fn(),
    onDecidirFerramenta: vi.fn(),
    onDecidirContinuar: vi.fn(),
    onOpenBrowser: vi.fn(),
    onOpenDiff: vi.fn(),
  }
  return { ...render(<ChatPanel {...props} />), props }
}

describe('ChatPanel message actions', () => {
  it('mostra o recibo restaurado de envio original na tarefa, inclusive efeito incerto', () => {
    const comRecibos: Session = { ...session, chats: [{ ...chat, messages: chat.messages.map(m => m.id !== 'request-1' ? m : { ...m,
      resultadosOriginais: [{ runId: 'run-1', estado: 'concluido', destino: { providerId: 'p', modelId: 'm' }, fontes: [{ messageId: 'anterior', artifactId: 'a', nome: 'voz.wav', formato: 'wav' }] },
        { runId: 'run-2', estado: 'envio-possivel', fontes: [{ messageId: 'anterior', artifactId: 'b', nome: 'video.mp4', formato: 'mp4' }] }],
    }) }] }
    renderPanel(comRecibos)
    const recibos = screen.getByRole('list', { name: 'Resultados de anexos originais' })
    expect(within(recibos).getByText(/voz.wav — original enviado ao modelo · p \/ m/)).toBeInTheDocument()
    expect(within(recibos).getByText(/video.mp4 — envio não confirmado — o conteúdo pode ter sido transmitido/)).toBeInTheDocument()
  })
  it('mantém request/response, markdown e ação de copiar código', () => {
    renderPanel()

    expect(screen.getByText('Mostre o estado atual.')).toBeInTheDocument()
    expect(screen.getByText('Aqui está o estado atual.')).toBeInTheDocument()
    expect(screen.getByText('const ready = true')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Copiar código' })).toBeInTheDocument()

    const userMessage = screen.getByText('Mostre o estado atual.').closest('article')
    if (!userMessage) throw new Error('User message row not found')
    expect(within(userMessage).queryByRole('button', { name: 'Regenerar' })).not.toBeInTheDocument()
  })

  it('encaminha regenerar e feedback para o chat e a mensagem corretos', async () => {
    const user = userEvent.setup()
    const { props } = renderPanel()

    await user.click(screen.getByRole('button', { name: 'Regenerar' }))
    await user.click(screen.getByRole('button', { name: 'Útil' }))
    await user.click(screen.getByRole('button', { name: 'Não útil' }))

    expect(props.onRegenerate).toHaveBeenCalledWith(chat.id, 'response-1')
    expect(props.onFeedback).toHaveBeenNthCalledWith(1, chat.id, 'response-1', 'up')
    expect(props.onFeedback).toHaveBeenNthCalledWith(2, chat.id, 'response-1', 'down')
  })

  it('encaminha cópia de mensagem, cópia de código e relato de problema', async () => {
    const user = userEvent.setup()
    const { props } = renderPanel()
    const responseRow = screen.getByText('Aqui está o estado atual.').closest('article')
    if (!responseRow) throw new Error('Assistant message row not found')

    await user.click(within(responseRow).getByRole('button', { name: 'Copiar' }))
    await user.click(within(responseRow).getByRole('button', { name: 'Copiar código' }))
    await user.click(within(responseRow).getByRole('button', { name: 'Relatar problema' }))
    await user.click(within(responseRow).getByRole('button', { name: 'Mais ações' }))
    await user.click(screen.getByRole('menuitem', { name: 'Copiar tudo' }))
    await user.click(within(responseRow).getByRole('button', { name: 'Mais ações' }))
    await user.click(screen.getByRole('menuitem', { name: 'Copiar resposta final' }))

    expect(props.onCopy).toHaveBeenCalledWith(chat.id, 'response-1', 'message')
    expect(props.onCopy).toHaveBeenCalledWith(chat.id, 'response-1', 'code')
    expect(props.onReport).toHaveBeenCalledWith(chat.id, 'response-1')
    expect(props.onCopyAll).toHaveBeenCalledWith(chat.id)
    expect(props.onCopyFinalResponse).toHaveBeenCalledWith(chat.id, 'response-1')
  })
})


describe('ChatPanel auto-scroll (FATIA 11)', () => {
  it('só-no-fim: acompanha no fim, respeita quem subiu para ler', () => {
    const primeira = renderPanel()
    const lista = document.querySelector('.chat-messages')
    if (!(lista instanceof HTMLDivElement)) throw new Error('lista do chat não encontrada')
    Object.defineProperty(lista, 'scrollHeight', { value: 1000, configurable: true })
    Object.defineProperty(lista, 'clientHeight', { value: 200, configurable: true })

    // No fim: mensagem nova desce sozinha (default = LIGADO).
    lista.scrollTop = 800
    const maisUma: Session = { ...session, chats: [{ ...chat, messages: [...chat.messages, { id: 'response-2', role: 'assistant', content: 'Nova resposta.', time: '10:02' }] }] }
    primeira.rerender(<ChatPanel {...primeira.props} session={maisUma} />)
    expect(lista.scrollTop).toBe(1000)

    // Subiu para ler: mensagem nova NÃO puxa de volta.
    lista.scrollTop = 0
    fireEvent.scroll(lista)
    const outra: Session = { ...session, chats: [{ ...chat, messages: [...maisUma.chats[0].messages, { id: 'response-3', role: 'assistant', content: 'Outra.', time: '10:03' }] }] }
    primeira.rerender(<ChatPanel {...primeira.props} session={outra} />)
    expect(lista.scrollTop).toBe(0)
  })

  it('desligado na config: nunca desce sozinho', () => {
    const primeira = renderPanel()
    const lista = document.querySelector('.chat-messages')
    if (!(lista instanceof HTMLDivElement)) throw new Error('lista do chat não encontrada')
    Object.defineProperty(lista, 'scrollHeight', { value: 1000, configurable: true })
    Object.defineProperty(lista, 'clientHeight', { value: 200, configurable: true })

    lista.scrollTop = 800 // no fim, mas com o interruptor desligado
    const maisUma: Session = { ...session, chats: [{ ...chat, messages: [...chat.messages, { id: 'response-2', role: 'assistant', content: 'Nova resposta.', time: '10:02' }] }] }
    primeira.rerender(<ChatPanel {...primeira.props} session={maisUma} autoScroll={false} />)
    expect(lista.scrollTop).toBe(800)
  })
})

it('navega pelo menu do chat sem alcançar ações desabilitadas', async () => {
  const user = userEvent.setup()
  const { props, rerender } = renderPanel()
  const onFecharChat = vi.fn()
  const onToggleModoExibicaoGuias = vi.fn()
  rerender(<ChatPanel {...props} onFecharChat={onFecharChat} onToggleModoExibicaoGuias={onToggleModoExibicaoGuias}
    excluindoChats={new Set([`${session.id}:${chat.id}`])} />)
  const gatilho = screen.getByRole('button', { name: 'Mais ações do chat' })
  gatilho.focus()
  await user.keyboard('{Enter}')
  const menu = screen.getByRole('menu', { name: 'Mais ações do chat' })
  expect(within(menu).getByRole('menuitem', { name: 'Fechar chat' })).toBeDisabled()
  expect(within(menu).getByRole('menuitem', { name: 'Abrir navegador' })).toHaveFocus()
  await user.keyboard('{End}')
  expect(within(menu).getByRole('menuitemradio', { name: 'Único' })).toHaveFocus()
  await user.keyboard('{Enter}')
  expect(onToggleModoExibicaoGuias).toHaveBeenCalledWith('unico')
  expect(onFecharChat).not.toHaveBeenCalled()
  expect(menu).not.toBeInTheDocument()
  expect(gatilho).toHaveFocus()
})

describe('C09 — síntese de atividade recolhida', () => {
  const ferramentas: FerramentaNoChat[] = [
    { id: 'f1', ferramenta: 'executar' as const, alvo: 'npm test', status: 'ok' as const, ordem: 1, inicioEm: 1_000_000, fimEm: 1_003_000, resumo: 'ok' },
    { id: 'f2', ferramenta: 'executar' as const, alvo: 'npm run lint', status: 'ok' as const, ordem: 2, inicioEm: 1_003_500, fimEm: 1_006_000, resumo: 'ok' },
  ]
  const sessaoComAtividade = (cartas: FerramentaNoChat[]): Session => ({ ...session, chats: [{ ...chat, messages: [
    ...chat.messages,
    { id: 'response-2', role: 'assistant' as const, content: 'Tudo certo.', time: '10:02', ferramentas: cartas },
  ] }] })

  it('mostra quantidade e duração medidas na linha de síntese', () => {
    renderPanel(sessaoComAtividade(ferramentas))
    expect(screen.getByText('Executou 2 comandos em 6s')).toBeInTheDocument()
  })

  it('omite a duração quando a medição está ausente (sem inventar)', () => {
    renderPanel(sessaoComAtividade(ferramentas.map(({ inicioEm: _i, fimEm: _f, ...carta }) => carta)))
    expect(screen.getByText('Executou 2 comandos')).toBeInTheDocument()
    expect(screen.queryByText(/Executou 2 comandos em/)).not.toBeInTheDocument()
  })

  it('omite a duração quando só parte do grupo foi medida', () => {
    const { inicioEm: _inicio, fimEm: _fim, ...semMedicao } = ferramentas[1]
    renderPanel(sessaoComAtividade([ferramentas[0], semMedicao]))
    expect(screen.getByText('Executou 2 comandos')).toBeInTheDocument()
  })

  it('etapas mistas usam "Concluiu N etapas em …"', () => {
    renderPanel(sessaoComAtividade([
      { ...ferramentas[0], ferramenta: 'ler' as FerramentaNoChat['ferramenta'], alvo: 'README.md' },
      ferramentas[1],
    ]))
    expect(screen.getByText('Concluiu 2 etapas em 6s')).toBeInTheDocument()
  })
})

describe('C11 — mesmos eventos nos três modos de atividade', () => {
  const cartasMistas: FerramentaNoChat[] = [
    { id: 'ok1', ferramenta: 'executar', alvo: 'npm run build', status: 'ok', ordem: 1, inicioEm: 1_000_000, fimEm: 1_002_000, resumo: 'Conteúdo disponível somente durante a execução.' },
    { id: 'err1', ferramenta: 'executar', alvo: 'npm run e2e', status: 'erro', ordem: 2, resumo: 'nenhum teste corresponde' },
    { id: 'ap1', ferramenta: 'excluir', alvo: 'README.md', status: 'aguardando', ordem: 3 },
  ]
  const sessaoMisturada: Session = { ...session, chats: [{ ...chat, messages: [
    ...chat.messages,
    { id: 'response-mista', role: 'assistant' as const, content: 'Concluí o essencial.', time: '10:02', ferramentas: cartasMistas },
  ] }] }
  for (const modo of ['compacto', 'detalhado', 'conversa'] as const) {
    it(`modo ${modo}: erro e decisão pendente sempre visíveis`, () => {
      renderPanel(sessaoMisturada, { modoExibicaoAtividade: modo })
      // erro nunca vira resumo silencioso
      expect(screen.getByText('Não executou')).toBeInTheDocument()
      // aprovação pendente sempre acessível (decisão nunca escondida)
      expect(screen.getByRole('button', { name: 'Permitir esta mexida' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Negar esta mexida' })).toBeInTheDocument()
    })
  }
  it('modo detalhado mostra a duração medida no passo', () => {
    renderPanel(sessaoMisturada, { modoExibicaoAtividade: 'detalhado' })
    expect(screen.getByText('2s')).toBeInTheDocument()
  })
  it('modo compacto recolhe o grupo ok, mantendo o rótulo com duração', () => {
    renderPanel(sessaoMisturada, { modoExibicaoAtividade: 'compacto' })
    expect(screen.getByText('Executou 1 comando em 2s')).toBeInTheDocument()
  })
})

if (typeof Element !== 'undefined' && !Element.prototype.scrollIntoView) Element.prototype.scrollIntoView = () => {}

describe('N06/N07 — setas/Home/End nas guias selecionam sem circular', () => {
  const sessaoDuasGuias: Session = { ...session, chats: [chat, { id: 'chat-dois', title: 'Segundo chat', status: 'completed', messages: [] }] }
  const renderDuas = () => renderPanel(sessaoDuasGuias, { modoExibicaoGuias: 'multiplo' })

  it('ArrowRight seleciona e foca a guia da direita; na borda não circula', async () => {
    const user = userEvent.setup()
    const { props } = renderDuas()
    screen.getByRole('tab', { name: 'Ações' }).focus()
    await user.keyboard('{ArrowRight}')
    expect(props.onSelectChat).toHaveBeenLastCalledWith('chat-dois')
    expect(screen.getByRole('tab', { name: 'Segundo chat' })).toHaveFocus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('tab', { name: 'Segundo chat' })).toHaveFocus()
  })

  it('Home/End saltam para os extremos e Setas respeitam as bordas sem circular', async () => {
    const user = userEvent.setup()
    const { props } = renderDuas()
    // Harness controlado: onSelectChat não troca a guia ativa sozinho —
    // aria-selected e seleção ao vivo são cobertos no e2e (barra real).
    screen.getByRole('tab', { name: 'Segundo chat' }).focus()
    await user.keyboard('{Home}')
    expect(screen.getByRole('tab', { name: 'Ações' })).toHaveFocus()
    await user.keyboard('{ArrowLeft}')
    expect(screen.getByRole('tab', { name: 'Ações' })).toHaveFocus()
    await user.keyboard('{End}')
    expect(props.onSelectChat).toHaveBeenLastCalledWith('chat-dois')
    expect(screen.getByRole('tab', { name: 'Segundo chat' })).toHaveFocus()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByRole('tab', { name: 'Segundo chat' })).toHaveFocus()
  })
})

describe('N02/N03/N04/N05/N19 — painel de perguntas', () => {
  const chatComPerguntas: NestedChat = { id: 'chat-perguntas', title: 'Perguntas', status: 'completed', messages: [] }
  const sessaoComPerguntas = (n: number): Session => {
    const messages = Array.from({ length: n }, (_, i) => ([
      { id: `uq${i}`, role: 'user' as const, content: `Pergunta número ${i + 1} sobre a build?`, time: '10:00' },
      { id: `qa${i}`, role: 'assistant' as const, content: `Resposta ${i + 1}.`, time: '10:01' },
    ])).flat()
    return { ...session, chats: [{ ...chatComPerguntas, messages }], mainChatId: chatComPerguntas.id }
  }
  const renderComPerguntas = (n: number) =>
    renderPanel(sessaoComPerguntas(n), {})

  it('N19: o hover abre apenas após ~300 ms (passada rápida não abre)', () => {
    vi.useFakeTimers()
    try {
      const { container } = renderComPerguntas(4)
      const wrap = container.querySelector('.chat-history-markers-wrap') as HTMLElement
      fireEvent.mouseEnter(wrap)
      fireEvent.mouseLeave(wrap)
      act(() => { vi.advanceTimersByTime(500) })
      expect(screen.queryByRole('dialog', { name: 'Perguntas desta conversa' })).not.toBeInTheDocument()
      fireEvent.mouseEnter(wrap)
      act(() => { vi.advanceTimersByTime(299) })
      expect(screen.queryByRole('dialog', { name: 'Perguntas desta conversa' })).not.toBeInTheDocument()
      act(() => { vi.advanceTimersByTime(1) })
      expect(screen.getByRole('dialog', { name: 'Perguntas desta conversa' })).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('N19: conversa longa não pinta mais de 50 pontos', () => {
    const { container } = renderComPerguntas(80)
    const pontos = container.querySelectorAll('.chat-history-markers button')
    expect(pontos.length).toBeGreaterThanOrEqual(4)
    expect(pontos.length).toBeLessThanOrEqual(50)
  })

  it('N19: duas perguntas pintam dois pontos', () => {
    const { container } = renderComPerguntas(2)
    expect(container.querySelectorAll('.chat-history-markers button')).toHaveLength(2)
  })

  it('N03/N04/N05: Enter no marcador foca a pergunta atual; setas param na borda; Esc devolve ao marcador', async () => {
    const user = userEvent.setup()
    renderComPerguntas(4)
    const marcador = screen.getByRole('button', { name: 'Ir à pergunta 2 de 4' })
    marcador.focus()
    await user.keyboard('{Enter}')
    const linhaAtual = screen.getByRole('button', { name: /Pergunta 1 de 4/ })
    expect(screen.getByRole('dialog', { name: 'Perguntas desta conversa' })).toBeInTheDocument()
    // Enter foca a pergunta corrente (ou a primeira) — nunca deixa o foco no marcador
    expect(linhaAtual).toBe(document.activeElement)
    // ArrowUp na primeira linha NÃO pula para a última
    await user.keyboard('{ArrowUp}')
    expect(screen.getByRole('button', { name: /Pergunta 1 de 4/ })).toBe(document.activeElement)
    await user.keyboard('{End}')
    expect(screen.getByRole('button', { name: /Pergunta 4 de 4/ })).toBe(document.activeElement)
    await user.keyboard('{ArrowDown}')
    expect(screen.getByRole('button', { name: /Pergunta 4 de 4/ })).toBe(document.activeElement)
    await user.keyboard('{Home}')
    expect(screen.getByRole('button', { name: /Pergunta 1 de 4/ })).toBe(document.activeElement)
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: 'Perguntas desta conversa' })).not.toBeInTheDocument()
    expect(marcador).toBe(document.activeElement)
  })

  it('N02: clicar fora da lista (p.ex. na mensagem) a fecha', async () => {
    const user = userEvent.setup()
    renderComPerguntas(4)
    const marcador = screen.getByRole('button', { name: 'Ir à pergunta 1 de 4' })
    await user.click(marcador)
    expect(screen.getByRole('dialog', { name: 'Perguntas desta conversa' })).toBeInTheDocument()
    act(() => { document.body.dispatchEvent(new Event('pointerdown', { bubbles: true })) })
    expect(screen.queryByRole('dialog', { name: 'Perguntas desta conversa' })).not.toBeInTheDocument()
  })

  it('N05: Enter na linha salta para o turno e encerra a lista', async () => {
    const user = userEvent.setup()
    renderComPerguntas(4)
    await user.click(screen.getByRole('button', { name: 'Ir à pergunta 1 de 4' }))
    await user.click(screen.getByRole('button', { name: /Pergunta 2 de 4/ }))
    expect(screen.queryByRole('dialog', { name: 'Perguntas desta conversa' })).not.toBeInTheDocument()
  })
})

describe('N14/N15/N16/N17 — abas de chat (2ª auditoria)', () => {
  const doisChats: Session = { ...session, chats: [
    chat,
    { id: 'chat-segundo', title: 'Segunda conversa longa que precisa de truncamento', status: 'completed', messages: [] },
  ] }

  it('N15: duplo clique no título da guia inicia rename local; Enter confirma via onRenameChat', async () => {
    const user = userEvent.setup()
    const onRenameChat = vi.fn()
    const { props } = renderPanel(doisChats, { onRenameChat, onFecharChat: vi.fn() })
    await user.dblClick(screen.getByText('Segunda conversa longa que precisa de truncamento'))
    const editor = screen.getByRole('textbox', { name: 'Renomear chat Segunda conversa longa que precisa de truncamento' })
    await user.clear(editor)
    await user.type(editor, 'Renomeada{Enter}')
    expect(onRenameChat).toHaveBeenCalledTimes(1)
    expect(onRenameChat).toHaveBeenCalledWith('chat-segundo', 'Renomeada')
    expect(screen.queryByRole('textbox', { name: /Renomear chat/ })).not.toBeInTheDocument()
  })

  it('N15: F2 inicia o rename da guia e Escape cancela sem salvar', async () => {
    const user = userEvent.setup()
    const onRenameChat = vi.fn()
    renderPanel(doisChats, { onRenameChat, onFecharChat: vi.fn() })
    const guia = screen.getByRole('tab', { name: /Segunda conversa longa/ })
    guia.focus()
    await user.keyboard('{F2}')
    const editor = screen.getByRole('textbox', { name: /Renomear chat/ })
    await user.type(editor, 'Rasura')
    await user.keyboard('{Escape}')
    expect(onRenameChat).not.toHaveBeenCalled()
    expect(screen.queryByRole('textbox', { name: /Renomear chat/ })).not.toBeInTheDocument()
  })

  it('N15: sem onRenameChat o duplo clique não entra em edição', async () => {
    const user = userEvent.setup()
    renderPanel(doisChats, { onFecharChat: vi.fn() })
    await user.dblClick(screen.getByText('Segunda conversa longa que precisa de truncamento'))
    expect(screen.queryByRole('textbox', { name: /Renomear chat/ })).not.toBeInTheDocument()
  })

  it('N16: botão central na guia fecha a aba sem excluir histórico', async () => {
    const onFecharChat = vi.fn()
    renderPanel(doisChats, { onFecharChat })
    const wrapper = screen.getByRole('tab', { name: /Segunda conversa longa/ }).closest('.chat-group-tab-wrapper')!
    fireEvent.mouseDown(wrapper, { button: 1 })
    expect(onFecharChat).toHaveBeenCalledWith('chat-segundo')
  })

  it('N15: menu de contexto da guia oferece renomear e fechar', async () => {
    const user = userEvent.setup()
    const onFecharChat = vi.fn()
    const onRenameChat = vi.fn()
    renderPanel(doisChats, { onFecharChat, onRenameChat })
    const wrapper = screen.getByRole('tab', { name: /Segunda conversa longa/ }).closest('.chat-group-tab-wrapper')!
    fireEvent.contextMenu(wrapper)
    await user.click(screen.getByRole('menuitem', { name: /Renomear chat/ }))
    expect(screen.getByRole('textbox', { name: /Renomear chat/ })).toBeInTheDocument()
    await user.keyboard('{Escape}')
    fireEvent.contextMenu(wrapper)
    await user.click(screen.getByRole('menuitem', { name: /Fechar chat/ }))
    expect(onFecharChat).toHaveBeenCalledWith('chat-segundo')
  })

  it('N17: título longo trunca (title= e tablist com overflow horizontal)', () => {
    const { container } = renderPanel(doisChats, { onFecharChat: vi.fn() })
    const tablist = container.querySelector('.chat-group-tabs') as HTMLElement
    expect(tablist).toBeInTheDocument()
    const titulo = screen.getByText('Segunda conversa longa que precisa de truncamento')
    expect(titulo).toHaveAttribute('title', 'Segunda conversa longa que precisa de truncamento')
  })
})
