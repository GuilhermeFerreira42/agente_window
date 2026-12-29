// As três entradas do modelo compartilham a mesma projeção de histórico
// (`domain/historicoDoModelo`). Aqui a prova é pelo payload capturado em
// fixtures não vazias — não por um stub que retorna lista vazia.
import { describe, expect, it, vi } from 'vitest'
import type { ChatMessage, Session } from '../types'
import { criarRegeneracaoDeConversa } from '../services/sessions/regeneracaoDeConversa'
import { retomarAnexos } from '../services/sessions/retomarAnexos'
import { enviarMensagemComAnexos, portasEnvioApp } from '../services/sessions/enviarComAnexos'
import type { MensagemSimples } from '../bairros/2-inteligencia/casas/agir/contract'
import type * as Reenvio from '../services/sessions/reenvioOriginais'

const escolhas = vi.hoisted(() => ({ recibo: vi.fn() }))
vi.mock('../services/sessions/reenvioOriginais', async importOriginal => {
  const real = await importOriginal<typeof Reenvio>()
  return { ...real, escolherReenvioOriginais: escolhas.recibo }
})

const msgUsuario = (id: string, content: string, extra: Partial<ChatMessage> = {}): ChatMessage =>
  ({ id, role: 'user', content, time: 't', ...extra })
const msgAssistente = (id: string, content: string, extra: Partial<ChatMessage> = {}): ChatMessage =>
  ({ id, role: 'assistant', content, time: 't', ...extra })

const sessaoComMensagens = (messages: ChatMessage[]): Session => ({
  id: 'sessao', title: 'Sessão', workspace: 'Chat', workspacePath: null,
  section: 'today', status: 'completed', updated: '', diffAdded: 0, diffRemoved: 0,
  branch: null, mainChatId: 'chat',
  chats: [{ id: 'chat', title: 'Chat', status: 'completed', messages }],
})

const historicoSanitario: ChatMessage[] = [
  msgUsuario('u1', '  pergunta com espaços  '),
  msgAssistente('a1', 'resposta um'),
  msgAssistente('running', 'em voo', { running: true }),
  msgAssistente('erro', 'falhou', { erro: true }),
  msgAssistente('cancelada', 'cancelada', { cancelled: true }),
  msgAssistente('card', '', { ferramentas: [{ id: 'f1', ferramenta: 'ler', alvo: 'a.txt', status: 'ok' }] }),
  msgUsuario('vazio-user', '   '),
  msgAssistente('vazio-assistant', '\n\t'),
]
const projecaoSanitaria: MensagemSimples[] = [
  { id: 'u1', role: 'user', content: '  pergunta com espaços  ' },
  { id: 'a1', role: 'assistant', content: 'resposta um' },
  { id: 'card', role: 'assistant', content: '' },
]

describe('historicoDoModelo — payload do envio', () => {
  it('acrescenta a mensagem atual no fim e projeta o chat antes da publicação', async () => {
    const base = sessaoComMensagens(historicoSanitario.map(m => ({ ...m })))
    let estado = base
    const capturas: Array<{ historico: MensagemSimples[]; texto: string }> = []
    const portas = portasEnvioApp({
      sessions: [estado], obterSessoesAtuais: () => [estado], sessionId: 'sessao', chatId: 'chat',
      setSessions: updater => { const proximo = updater([estado]); estado = proximo[0] },
      persistir: async sessao => sessao,
      notify: () => undefined,
      setComposerDrafts: () => undefined,
      management: { current: null }, commitDraft: (() => ({})) as never,
      updateSessionAndChatStatus: sessao => sessao,
      iniciarAgirReal: (_sessionId, _chatId, _responseId, historico, _extra, _selecao, texto) => {
        capturas.push({ historico, texto: texto ?? '' })
      },
      timeLabel: () => '10:00', selectedMode: 'agent',
      contextoOriginais: () => true, contextoAntesPublicar: () => true,
    })
    const resultado = await enviarMensagemComAnexos({
      sessionId: 'sessao', chatId: 'chat', text: '  Texto atual  ',
      attachments: [], modelSelection: { tipo: 'auto' }, portas,
    })
    expect(resultado).toBe('publicado')
    expect(capturas).toHaveLength(1)
    expect(capturas[0].historico.slice(0, projecaoSanitaria.length)).toEqual(projecaoSanitaria)
    expect(capturas[0].historico.at(-1)).toEqual({ id: expect.any(String), role: 'user', content: 'Texto atual' })
    expect(capturas[0].historico).toHaveLength(projecaoSanitaria.length + 1)
  })
})

describe('historicoDoModelo — payload da regeneração', () => {
  it('usa somente o trecho anterior à resposta-alvo, com a mesma projeção', async () => {
    const mensagens: ChatMessage[] = [
      ...historicoSanitario.map(m => ({ ...m })),
      msgAssistente('alvo', 'resposta alvo'),
    ]
    let sessao = sessaoComMensagens(mensagens)
    const capturas: MensagemSimples[][] = []
    const regeneracao = criarRegeneracaoDeConversa({
      obterSessao: () => sessao,
      chatAtivo: s => s.chats[0]?.id ?? '',
      sessaoAtiva: () => 'sessao',
      landingVisivel: () => false,
      epoca: () => 1,
      modeloAtual: () => 'Auto',
      modoAtual: () => 'agent',
      temExecucaoEmVoo: () => false,
      atualizarSessao: (_id, atualizar) => { sessao = atualizar(sessao) },
      limparTemporizadorPendente: () => undefined,
      notificar: () => undefined,
      tempo: () => '10:00',
      pendentes: new Set(),
      iniciarRun: (_sessionId, _chatId, _responseId, historico) => { capturas.push(historico) },
    })
    await regeneracao.regenerar('sessao', 'chat', 'alvo')
    expect(capturas).toHaveLength(1)
    expect(capturas[0]).toEqual(projecaoSanitaria)
    expect(capturas[0].map(item => item.id)).not.toContain('alvo')
  })

  it('recusa quando o trecho anterior não tem nada aproveitável', async () => {
    const mensagens: ChatMessage[] = [
      msgAssistente('running', 'em voo', { running: true }),
      msgAssistente('alvo', 'resposta alvo'),
    ]
    const notas: string[] = []
    const regeneracao = criarRegeneracaoDeConversa({
      obterSessao: () => sessaoComMensagens(mensagens),
      chatAtivo: s => s.chats[0]?.id ?? '',
      sessaoAtiva: () => 'sessao',
      landingVisivel: () => false,
      epoca: () => 1,
      modeloAtual: () => 'Auto',
      modoAtual: () => 'agent',
      temExecucaoEmVoo: () => false,
      atualizarSessao: () => undefined,
      limparTemporizadorPendente: () => undefined,
      notificar: (m) => notas.push(m),
      tempo: () => '10:00',
      pendentes: new Set(),
      iniciarRun: () => { throw new Error('não deveria iniciar') },
    })
    await regeneracao.regenerar('sessao', 'chat', 'alvo')
    expect(notas).toContain('Não há histórico anterior para regenerar')
  })
})

describe('historicoDoModelo — payload da retomada de anexos', () => {
  it('projeta o chat inteiro até o momento do run, sem a resposta pendente', async () => {
    const tarefa = msgUsuario('tarefa', '  retomar  ', {
      attachments: [{ id: 'wav-1', artifactId: 'art-wav-tarefa', name: 'som.wav', kind: 'local', estado: 'pronto', mode: 'copy' }],
      resultadosOriginais: [{ runId: 'r1', estado: 'envio-possivel', fontes: [{ messageId: 'tarefa', artifactId: 'art-wav-tarefa', nome: 'som.wav', formato: 'wav' }] }],
    })
    const mensagens: ChatMessage[] = [
      msgUsuario('origem', 'antes', { attachments: [{ id: 'wav-0', artifactId: 'art-wav-origem', name: 'anterior.wav', kind: 'local', estado: 'pronto', mode: 'copy' }] }),
      msgAssistente('card-old', '', { ferramentas: [{ id: 'f1', ferramenta: 'ler', alvo: 'a.txt', status: 'ok' }] }),
      msgAssistente('erro', 'x', { erro: true }),
      tarefa,
    ]
    let sessao = sessaoComMensagens(mensagens.map(m => ({ ...m })))
    escolhas.recibo.mockResolvedValue({ proposta: 'proposta-retomada' })
    const capturas: Array<{ historico: MensagemSimples[]; opcoes: unknown }> = []
    await retomarAnexos({
      sessionId: 'sessao', chatId: 'chat', messageId: 'tarefa', modo: 'agent', token: 'Auto',
      portas: {
        obterSessao: () => sessao,
        epoca: () => 1,
        contexto: () => ({ landing: false, sessaoAtiva: 'sessao', chatsAtivos: {} }),
        modeloAtual: () => 'Auto',
        modoAtual: () => 'agent',
        ativa: () => false,
        excluindo: () => false,
        pendentes: new Set(),
        atualizarSessao: (_id, atualizar) => { sessao = atualizar(sessao) },
        iniciar: ({ historico, opcoes }) => { capturas.push({ historico, opcoes }) },
        tempo: () => '10:00',
        notificar: () => undefined,
      },
    })
    expect(capturas).toHaveLength(1)
    expect(capturas[0].historico).toEqual([
      { id: 'origem', role: 'user', content: 'antes' },
      { id: 'card-old', role: 'assistant', content: '' },
      { id: 'tarefa', role: 'user', content: '  retomar  ' },
    ])
    expect(capturas[0].opcoes).toEqual({ originais: { proposta: 'proposta-retomada' } })
  })
})
