// T1/T2 — a fronteira de navegação de sessão/conversa no shell: a guarda pura
// (trocaSuja → aviso/bloqueio por ação), a leitura pública do dirty do módulo
// e os efeitos de apresentação (landing, custom view, aba, mobile, nav stack,
// promoção passiva da vizinha — R-030).
import { describe, expect, it, vi } from 'vitest'
import {
  AVISO_EDICAO_PENDENTE,
  avaliarAcaoComEdicaoPendente,
  temEdicaoPendenteNaSessao,
  type AcaoComEdicaoPendente,
} from './trocaDeSessao'
import { criarTrocaDeSessao } from './useTrocaDeSessao'
import { EMPTY_NAVIGATION_STACK, navigateBack, pushLayer, resetForSessionSwitch, topLayer, type MobileNavigationStack } from '../domain/mobileNavigationStack'
import type { CustomViewState } from '../domain/customView'

const AVISO = AVISO_EDICAO_PENDENTE

describe('avaliarAcaoComEdicaoPendente (T2 — decisão pura)', () => {
  const sujo = { temEdicaoPendente: () => true }
  const limpo = { temEdicaoPendente: () => false }
  const casos: [AcaoComEdicaoPendente, boolean, boolean][] = [ // ação, landing visível, esperado autorizado
    ['trocar-sessao', true, false],
    ['trocar-sessao', false, true],
    ['retorno-historico', true, false],
    ['retorno-historico', false, true],
    ['trocar-pasta', true, false],
    ['trocar-pasta', false, true],
    ['nova-sessao', true, false],
    ['nova-sessao', false, false],
    ['escolher-pasta', true, false],
    ['escolher-pasta', false, false],
    ['primeiro-envio', true, false],
    ['primeiro-envio', false, false],
    ['contexto-landing', true, false],
    ['contexto-landing', false, false],
  ]
  it.each(casos)('%s com landing=%s → autorizado=%s', (acao, landingVisivel, autorizado) => {
    expect(avaliarAcaoComEdicaoPendente(acao, { landingVisivel }, sujo).autorizado).toBe(autorizado)
    expect(avaliarAcaoComEdicaoPendente(acao, { landingVisivel }, limpo).autorizado).toBe(true)
  })
  it('o aviso tem o texto único preservado', () => {
    expect(avaliarAcaoComEdicaoPendente('trocar-sessao', { landingVisivel: true }, sujo).aviso).toBe(AVISO)
  })
})

describe('temEdicaoPendenteNaSessao (T2 — leitura pública do módulo)', () => {
  it('lê grupos e abas; suja em qualquer grupo bloqueia', () => {
    const attach = {
      groupIds: () => ['s1', 's2'],
      getTabs: ({ sessionId }: { sessionId: string }) => sessionId === 's2'
        ? [{ dirty: true }]
        : [{ dirty: false }],
    }
    expect(temEdicaoPendenteNaSessao(attach, 's1')).toBe(true)
  })
  it('sem alterações pende bloquear; sem groupIds usa a própria sessão', () => {
    const attach = { getTabs: () => [{ dirty: false }] }
    expect(temEdicaoPendenteNaSessao(attach, 's1')).toBe(false)
  })
})

const attachSuja = { getTabs: () => [{ dirty: true }] }
const attachLimpa = { getTabs: () => [{ dirty: false }] }
function portasFake(overrides: Partial<Parameters<typeof criarTrocaDeSessao>[0]> = {}) {
  const calls = { ativarSessao: vi.fn(), ativarChat: vi.fn(), marcarChatComoLido: vi.fn(), ativarAbaDoEditor: vi.fn(), setMobilePane: vi.fn(), resetNav: vi.fn(), removerRecursosDoBoot: vi.fn(), setNewSessionLanding: vi.fn(), aplicarVisibilidade: vi.fn(), definirRecursoAnterior: vi.fn(), notify: vi.fn() }
  const customView: CustomViewState = { activeView: 'aiCustomizations', desiredVisibility: { sessionsPart: true, editor: true, auxiliaryBar: true, panel: true } }
  const portas = {
    landingVisivel: true,
    sessaoAtivaId: 's1',
    setNewSessionLanding: calls.setNewSessionLanding,
    removerRecursosDoBoot: calls.removerRecursosDoBoot,
    customView,
    aplicarVisibilidade: calls.aplicarVisibilidade,
    ativarSessao: calls.ativarSessao,
    ativarChat: calls.ativarChat,
    reabrirChatNaSessao: vi.fn(),
    marcarChatComoLido: calls.marcarChatComoLido,
    ativarAbaDoEditor: calls.ativarAbaDoEditor,
    setMobilePane: calls.setMobilePane,
    setNavStack: vi.fn(),
    definirRecursoAnterior: calls.definirRecursoAnterior,
    temEdicaoPendente: () => false,
    notificar: calls.notify,
    ehTelefone: false,
    navStack: EMPTY_NAVIGATION_STACK as MobileNavigationStack,
    ...overrides,
  }
  const troca = criarTrocaDeSessao(portas)
  return { calls, customView, portas, troca }
}

describe('criarTrocaDeSessao (T1 — efeitos de apresentação)', () => {
  it('troca suja (landing visível): barra e avisa; nada é tocado', () => {
    const { calls, troca } = portasFake({ temEdicaoPendente: () => true })
    troca.apresentarTrocaDeSessao({ sessionId: 's2' })
    expect(calls.notify).toHaveBeenCalledWith(AVISO)
    expect(calls.ativarSessao).not.toHaveBeenCalled()
    expect(calls.removerRecursosDoBoot).not.toHaveBeenCalled()
    expect(calls.aplicarVisibilidade).not.toHaveBeenCalled()
    expect(calls.ativarAbaDoEditor).not.toHaveBeenCalled()
  })
  it('troca limpa: dispensa landing/custom view, ativa a sessão, aplica aba/mobile e reseta a nav', () => {
    const { calls, customView, portas, troca } = portasFake()
    troca.apresentarTrocaDeSessao({ sessionId: 's2' })
    expect(calls.removerRecursosDoBoot).toHaveBeenCalledTimes(1)
    expect(calls.setNewSessionLanding).toHaveBeenCalledWith(false)
    expect(calls.aplicarVisibilidade).toHaveBeenCalledTimes(1)
    const [estado, desejada] = calls.aplicarVisibilidade.mock.calls[0] as [CustomViewState, { editor: boolean; panel: boolean; sessionsPart: boolean }]
    expect(estado.activeView).toBeNull()
    expect(desejada).toMatchObject({ editor: true, panel: true })
    expect(customView.activeView).toBe('aiCustomizations') // o estado original não é mutado
    expect(calls.ativarSessao).toHaveBeenCalledWith('s2')
    expect(calls.ativarAbaDoEditor).toHaveBeenCalledWith('s2')
    expect(calls.setMobilePane).toHaveBeenCalledWith('chat')
    expect(portas.setNavStack).toHaveBeenCalledWith(resetForSessionSwitch())
  })
  it('troca para a sessão já ativa: efeitos de navegação não rodam', () => {
    const { calls, troca } = portasFake({ landingVisivel: false })
    troca.apresentarTrocaDeSessao({ sessionId: 's1', chatId: 'c2' })
    expect(calls.ativarSessao).not.toHaveBeenCalled()
    expect(calls.ativarAbaDoEditor).not.toHaveBeenCalled()
    expect(calls.ativarChat).toHaveBeenCalledWith('s1', 'c2')
    expect(calls.marcarChatComoLido).toHaveBeenCalledWith('s1', 'c2')
  })
  it('promoção passiva de peer (R-030): marca recurso anterior SEM restaurar; aplica aba e pane', () => {
    const { calls, troca } = portasFake()
    troca.aplicarPromocaoDePeer('vizinha')
    expect(calls.definirRecursoAnterior).toHaveBeenCalledWith('vizinha')
    expect(calls.ativarAbaDoEditor).toHaveBeenCalledWith('vizinha')
    expect(calls.setMobilePane).toHaveBeenCalledWith('chat')
  })
  it('camada mobile: no phone empilha; fora do phone só troca o pane', () => {
    const { calls, troca, portas } = portasFake({ ehTelefone: true })
    const setNavStack = portas.setNavStack as ReturnType<typeof vi.fn>
    troca.apresentarCamadaMobile('editor', { id: 'editor', kind: 'full-screen-editor', label: 'Editor' })
    expect(setNavStack).toHaveBeenCalledTimes(1)
    const resultado = (setNavStack.mock.calls[0][0] as (s: MobileNavigationStack) => MobileNavigationStack)(EMPTY_NAVIGATION_STACK)
    expect(topLayer(resultado)?.id).toBe('editor')
    expect(calls.setMobilePane).toHaveBeenCalledWith('editor')
  })
  it('back mobile: custom view ativa é dispensada primeiro; depois a pilha; na raiz retorna false', () => {
    const { calls, troca, customView } = portasFake({ navStack: { layers: [{ id: 'detalhes', kind: 'drawer' }] } })
    expect(troca.tratarVoltaMobile()).toBe(true)
    expect(calls.aplicarVisibilidade).toHaveBeenCalledTimes(1)
    expect(calls.aplicarVisibilidade.mock.calls[0][0].activeView).toBeNull()
    expect(customView.activeView).toBe('aiCustomizations')
    const semView = portasFake({ customView: { activeView: null, desiredVisibility: customView.desiredVisibility }, navStack: { layers: [{ id: 'detalhes', kind: 'drawer' }] } })
    expect(semView.troca.tratarVoltaMobile()).toBe(true) // dispensa o drawer
    const vazia = portasFake({ customView: { activeView: null, desiredVisibility: customView.desiredVisibility }, navStack: EMPTY_NAVIGATION_STACK })
    expect(vazia.troca.tratarVoltaMobile()).toBe(false) // raiz: back sai da sessão
  })
  it('chatId em sessão nova: ativa a sessão e então o chat + unread', () => {
    const { calls, troca } = portasFake()
    troca.apresentarTrocaDeSessao({ sessionId: 's2', chatId: 'c9' })
    expect(calls.ativarSessao).toHaveBeenCalledWith('s2')
    expect(calls.ativarChat).toHaveBeenCalledWith('s2', 'c9')
    expect(calls.marcarChatComoLido).toHaveBeenCalledWith('s2', 'c9')
  })
})
