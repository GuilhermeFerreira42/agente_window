import { fireEvent, render, screen, within } from '@testing-library/react'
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
