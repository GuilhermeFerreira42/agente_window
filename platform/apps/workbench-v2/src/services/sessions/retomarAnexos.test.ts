import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ChatMessage, Session } from '../../types'
import { retomarAnexos } from './retomarAnexos'
import type * as Reenvio from './reenvioOriginais'
import type * as Visao from './envioVisao'

const escolhas = vi.hoisted(() => ({ anterior: vi.fn(), originais: vi.fn(), recibo: vi.fn(), plano: vi.fn(), visao: vi.fn() }))
vi.mock('./reenvioOriginais', async importOriginal => {
  const real = await importOriginal<typeof Reenvio>()
  return { ...real, escolherFonteAnteriorPublicada: escolhas.anterior, escolherOriginaisPublicados: escolhas.originais,
    escolherReenvioOriginais: escolhas.recibo, haOriginaisNoPlanoPublicado: escolhas.plano }
})
vi.mock('./envioVisao', async importOriginal => {
  const real = await importOriginal<typeof Visao>()
  return { ...real, escolherReenvioVisao: escolhas.visao }
})

const arquivo = { id: 'a', artifactId: 'arquivo', name: 'som.wav', kind: 'local' as const, estado: 'pronto' as const }
const tarefa: ChatMessage = { id: 'tarefa', role: 'user', content: 'Analise.', time: '', attachments: [arquivo] }
function montar(mensagens: ChatMessage[] = [tarefa]) {
  let sessao: Session = { id: 'sessao', title: 'Sessão', workspace: 'Chat', workspacePath: null, section: 'today', status: 'completed', updated: '', diffAdded: 0, diffRemoved: 0, branch: null,
    mainChatId: 'chat', chats: [{ id: 'chat', title: 'Chat', status: 'completed', messages: structuredClone(mensagens) }] }
  let epoca = 1, landing = false, modelo = 'Auto', modo: 'agent' | 'ask' = 'agent', ativa = false, excluida = false
  const inicio = vi.fn(), notify = vi.fn(), pendentes = new Set<string>()
  const portas: Parameters<typeof retomarAnexos>[0]['portas'] = {
    obterSessao: () => sessao, epoca: () => epoca,
    contexto: () => ({ landing, sessaoAtiva: 'sessao', chatsAtivos: {} }), modeloAtual: () => modelo, modoAtual: () => modo,
    ativa: () => ativa, excluindo: () => excluida, pendentes,
    atualizarSessao: (_id, atualizar) => { sessao = atualizar(sessao) },
    iniciar: inicio, tempo: () => 'agora', notificar: notify,
  }
  const executar = () => retomarAnexos({ sessionId: 'sessao', chatId: 'chat', messageId: 'tarefa', token: 'Auto', modo, portas })
  return { executar, inicio, notify, pendentes, portas, get sessao() { return sessao },
    mudar: { workspace: () => { sessao = { ...sessao, workspacePath: '/projeto' } }, epoca: () => { epoca++ }, landing: () => { landing = true }, modelo: () => { modelo = 'outro' }, modo: () => { modo = 'ask' },
      ativa: () => { ativa = true }, excluir: () => { excluida = true }, historico: () => { sessao = { ...sessao, chats: sessao.chats.map(c => ({ ...c, messages: [...c.messages, { id: 'nova', role: 'user', content: 'outra', time: '' }] })) } } } }
}
const pendente = <T,>() => { let resolver!: (v: T) => void; const promise = new Promise<T>(r => { resolver = r }); return { promise, resolver } }
beforeEach(() => { Object.values(escolhas).forEach(mock => mock.mockReset()) })

describe('coordenação de retomada de anexos', () => {
  it('publica uma resposta e inicia somente depois de nova escolha de original', async () => {
    escolhas.originais.mockResolvedValue({ proposta: 'nova' })
    const anterior: ChatMessage = { id: 'anterior', role: 'assistant', content: '  Contexto anterior.  ', time: '' }
    const cancelada: ChatMessage = { id: 'cancelada', role: 'assistant', content: 'Excluir', time: '', cancelled: true }
    const c = montar([anterior, cancelada, tarefa]); await c.executar()
    expect(c.inicio.mock.calls[0][0].historico).toEqual([
      { id: anterior.id, role: anterior.role, content: anterior.content },
      { id: tarefa.id, role: tarefa.role, content: tarefa.content },
    ])
    expect(escolhas.originais).toHaveBeenCalledTimes(1)
    expect(c.inicio).toHaveBeenCalledWith(expect.objectContaining({ sessionId: 'sessao', chatId: 'chat', opcoes: { originais: { proposta: 'nova' } } }))
    expect(c.sessao.chats[0].messages).toHaveLength(4)
    expect(c.sessao.chats[0].messages.at(-1)).toMatchObject({ role: 'assistant', running: true })
    expect(c.pendentes.size).toBe(0)
  })
  it.each(['epoca', 'landing', 'modelo', 'modo', 'ativa', 'historico'] as const)('descarta confirmação atrasada após mudar %s', async mudanca => {
    const bloqueio = pendente<{ proposta: string }>(); escolhas.originais.mockReturnValue(bloqueio.promise)
    const c = montar(); const execucao = c.executar()
    await Promise.resolve(); expect(c.pendentes.has('sessao:chat')).toBe(true)
    c.mudar[mudanca](); bloqueio.resolver({ proposta: 'antiga' }); await execucao
    expect(c.inicio).not.toHaveBeenCalled(); expect(c.pendentes.size).toBe(0)
  })
  it('não duplica uma decisão pendente; cancelar libera o lock sem run', async () => {
    const espera = pendente<null>(); escolhas.originais.mockReturnValue(espera.promise)
    const c = montar(); const primeiro = c.executar(); await Promise.resolve(); await c.executar()
    expect(escolhas.originais).toHaveBeenCalledTimes(1)
    espera.resolver(null); await primeiro
    expect(c.inicio).not.toHaveBeenCalled(); expect(c.pendentes.size).toBe(0)
  })
  it('fonte anterior precisa de seleção antes de proposta, e erro libera lock', async () => {
    const origem: ChatMessage = { id: 'origem', role: 'user', content: 'aguarde', time: '', attachments: [arquivo] }
    const c = montar([origem, { ...tarefa, attachments: undefined }])
    escolhas.anterior.mockResolvedValue({ messageId: 'origem', artifactId: 'arquivo' })
    escolhas.originais.mockRejectedValue(new Error('indisponível'))
    await c.executar()
    expect(escolhas.anterior).toHaveBeenCalledTimes(1)
    expect(escolhas.originais).toHaveBeenCalledWith(expect.objectContaining({ fontes: [{ messageId: 'origem', artifactId: 'arquivo' }], planejarPublicados: true }))
    expect(c.inicio).not.toHaveBeenCalled(); expect(c.notify).toHaveBeenCalled(); expect(c.pendentes.size).toBe(0)
  })
  it('retoma recibo sem anexo próprio somente pela nova proposta do recibo', async () => {
    const m: ChatMessage = { ...tarefa, attachments: undefined, resultadosOriginais: [{ runId: 'antigo', estado: 'envio-possivel', fontes: [{ messageId: 'origem', artifactId: 'arquivo', nome: 'som.wav', formato: 'wav' }] }] }
    escolhas.recibo.mockResolvedValue({ proposta: 'proposta-nova' })
    const c = montar([m]); await c.executar()
    expect(escolhas.recibo).toHaveBeenCalledTimes(1)
    expect(escolhas.originais).not.toHaveBeenCalled()
    expect(c.inicio.mock.calls[0][0].opcoes).toEqual({ originais: { proposta: 'proposta-nova' } })
  })
  it('não consulta proposta após seleção anterior cancelada ou contexto vencido', async () => {
    const origem: ChatMessage = { id: 'origem', role: 'user', content: 'aguarde', time: '', attachments: [arquivo] }
    const espera = pendente<{ messageId: string; artifactId: string } | null>()
    escolhas.anterior.mockReturnValue(espera.promise)
    const c = montar([origem, { ...tarefa, attachments: undefined }]); const execucao = c.executar()
    c.mudar.epoca(); espera.resolver({ messageId: 'origem', artifactId: 'arquivo' }); await execucao
    expect(escolhas.originais).not.toHaveBeenCalled(); expect(c.inicio).not.toHaveBeenCalled(); expect(c.pendentes.size).toBe(0)
  })
  it('prioriza plano de original sobre visão quando ambos existem; visão mantém confirmação separada', async () => {
    const m = { ...tarefa, attachments: [arquivo, { ...arquivo, id: 'b', artifactId: 'imagem', name: 'foto.png' }] }
    escolhas.plano.mockResolvedValue(true); escolhas.originais.mockResolvedValue({ proposta: 'original' })
    const c = montar([m]); await c.executar()
    expect(escolhas.visao).not.toHaveBeenCalled(); expect(c.inicio.mock.calls[0][0].opcoes).toEqual({ originais: { proposta: 'original' } })
    escolhas.plano.mockResolvedValue(false); escolhas.visao.mockResolvedValue({ proposta: 'imagem', messageId: 'tarefa', artifactIds: ['imagem'] })
    const v = montar([m]); await v.executar()
    expect(v.inicio.mock.calls[0][0].opcoes).toEqual({ vision: { proposta: 'imagem', messageId: 'tarefa', artifactIds: ['imagem'] } })
  })
  it.each([['inspecao-mediada', { somenteFerramentaAnexos: true }], ['somente-texto', { somenteGuardarAnexos: true, somenteTexto: true }]] as const)('preserva restrições para %s', async (escolha, esperado) => {
    escolhas.originais.mockResolvedValue(escolha); const c = montar(); await c.executar()
    expect(c.inicio.mock.calls[0][0].opcoes).toEqual(esperado)
  })
  it('em projeto permite retomar a proposta no modo Agente', async () => {
    const c = montar()
    c.mudar.workspace()
    escolhas.originais.mockResolvedValue({ proposta: 'nova' })
    await c.executar()
    expect(escolhas.originais).toHaveBeenCalledTimes(1)
    expect(c.inicio).toHaveBeenCalledTimes(1)
  })
  it('recusa sessão em exclusão ou com run ativo', async () => {
    for (const bloquear of ['ativa', 'excluir'] as const) { const c = montar(); c.mudar[bloquear](); await c.executar(); expect(c.inicio).not.toHaveBeenCalled() }
    expect(escolhas.originais).not.toHaveBeenCalled()
  })
})
