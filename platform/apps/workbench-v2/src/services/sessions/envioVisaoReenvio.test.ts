import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ChatMessage } from '../../types'
import { escolherEnvioVisao, escolherReenvioVisao, podeRetomarVisao, rotuloEnvioVisao } from './envioVisao'

const { confirmar, pedir } = vi.hoisted(() => ({ confirmar: vi.fn(), pedir: vi.fn() }))
vi.mock('../../shell/portaDialogos', () => ({ portaDialogos: () => ({ confirmar, pedir }) }))
afterEach(() => { vi.unstubAllGlobals(); confirmar.mockReset(); pedir.mockReset() })
const mensagem: ChatMessage = { id: 'tarefa', role: 'user', content: 'Descreva', time: '', attachments: [
  { id: 'a', artifactId: 'imagem', name: 'foto.png', kind: 'local', bytes: 123, envioModelo: 'pendente' },
], resultadosVisao: [{ runId: 'run', estado: 'envio-possivel', fontes: [{ artifactId: 'imagem', nome: 'foto.png', representacao: 'imagem-original' }] }] }
const selecao = { tipo: 'explicita' as const, providerId: 'p', modelId: 'm' }
const contexto = { sessionId: 'sessao', chatId: 'chat', contextoAtual: () => true }
describe('reenvio de visão', () => {
  it('avisa sobre possível transmissão e exige outra confirmação', async () => {
    vi.stubGlobal('fetch', vi.fn(async (_url, init) => Response.json(JSON.parse(init.body).vincular ? { vinculada: true } : { proposta: 'nova', providerId: 'p', modelId: 'm', arquivoBytes: 1000, quantidade: 2 })))
    confirmar.mockResolvedValue(false)
    expect(await escolherReenvioVisao(mensagem, selecao, 'ask', contexto)).toBeNull()
    expect(confirmar.mock.calls[0][0].detalhe).toContain('pode ter sido transmitido')
    expect(confirmar.mock.calls[0][0].detalhe).toContain('pode enviá-lo novamente')
    expect(confirmar.mock.calls[0][0].detalhe).toContain('limites do destino não foram comprovados')
    confirmar.mockResolvedValue(true)
    expect(await escolherReenvioVisao(mensagem, selecao, 'ask', contexto)).toEqual({ proposta: 'nova', messageId: 'tarefa', artifactIds: ['imagem'] })
  })
  it('retoma imagem guardada apenas de tarefa válida e obtém novo vínculo e decisão', async () => {
    const guardada: ChatMessage = { ...mensagem, resultadosVisao: undefined, attachments: [{ ...mensagem.attachments![0], estado: 'pronto', envioModelo: 'excluido-sem-codec' }] }
    expect(podeRetomarVisao(guardada)).toBe(true)
    expect(podeRetomarVisao({ ...guardada, role: 'assistant' })).toBe(false)
    expect(podeRetomarVisao({ ...guardada, attachments: [{ ...guardada.attachments![0], estado: 'falhou' }] })).toBe(false)
    expect(podeRetomarVisao({ ...guardada, attachments: [{ ...guardada.attachments![0], mode: 'reference' }] })).toBe(false)
    const fetchMock = vi.fn(async (_url, init) => Response.json(JSON.parse(init.body).vincular ? { vinculada: true } : { proposta: 'nova', providerId: 'p', modelId: 'm', arquivoBytes: 1000, quantidade: 2 }))
    vi.stubGlobal('fetch', fetchMock)
    confirmar.mockResolvedValue(true)
    expect(await escolherReenvioVisao(guardada, selecao, 'ask', { ...contexto, incluirGuardadas: true })).toEqual({ proposta: 'nova', messageId: 'tarefa', artifactIds: ['imagem'] })
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(confirmar).toHaveBeenCalledTimes(1)
  })
  it('descarta decisão se contexto mudar durante confirmação de arquivo guardado', async () => {
    const guardada: ChatMessage = { ...mensagem, attachments: [{ ...mensagem.attachments![0], estado: 'pronto', envioModelo: 'excluido-sem-codec' }] }
    vi.stubGlobal('fetch', vi.fn(async (_url, init) => Response.json(JSON.parse(init.body).vincular ? { vinculada: true } : { proposta: 'nova', providerId: 'p', modelId: 'm', arquivoBytes: 1000, quantidade: 2 })))
    let atual = true
    confirmar.mockImplementation(async () => { atual = false; return true })
    expect(await escolherReenvioVisao(guardada, selecao, 'ask', { ...contexto, incluirGuardadas: true, contextoAtual: () => atual })).toBeNull()
  })
  it('não abre confirmação quando o vínculo com a publicação falha', async () => {
    vi.stubGlobal('fetch', vi.fn(async (_url, init) => JSON.parse(init.body).vincular
      ? new Response(null, { status: 409 }) : Response.json({ proposta: 'nova', providerId: 'p', modelId: 'm', arquivoBytes: 1000, quantidade: 2 })))
    expect(await escolherReenvioVisao(mensagem, selecao, 'ask', contexto)).toBeNull()
    expect(confirmar).not.toHaveBeenCalled()
  })
})


describe('prévia de visão e navegação', () => {
  it('não abre diálogo de verificação após a resposta atrasada', async () => {
    let atual = true
    const fetchMock = vi.fn(async () => { atual = false; return Response.json({ verificacao: 'token', providerId: 'p', modelId: 'm' }) })
    vi.stubGlobal('fetch', fetchMock)
    expect(await escolherEnvioVisao('Descreva', mensagem.attachments!, selecao, 'ask', 'tarefa', false, undefined, false, () => atual)).toBeNull()
    expect(pedir).not.toHaveBeenCalled()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
  it('no envio novo solicita verificação sintética automática sem abrir diálogo quando autorizada pela rota', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(Response.json({ verificacao: 'token', providerId: 'p', modelId: 'm', automatica: true }))
      .mockResolvedValueOnce(Response.json({ proposta: 'id', providerId: 'p', modelId: 'm', quantidade: 2, arquivoBytes: 4096 }))
    vi.stubGlobal('fetch', fetchMock)
    expect(await escolherEnvioVisao('Descreva', mensagem.attachments!, selecao, 'ask', 'tarefa')).toMatchObject({ proposta: 'id' })
    expect(JSON.parse(String(fetchMock.mock.calls[1][1].body))).toMatchObject({ verificar: 'token', automatica: true })
    expect(pedir).not.toHaveBeenCalled()
  })
  it('rótulos diferenciam bloqueio conhecido, rota desconhecida e limite', () => {
    const anexo = { ...mensagem.attachments![0], estado: 'pronto' as const, envioModelo: 'excluido-sem-codec' as const }
    expect(rotuloEnvioVisao({ ...anexo, motivoEnvioImagem: 'modalidade-nao-suportada' })).toContain('não aceita imagens')
    expect(rotuloEnvioVisao({ ...anexo, motivoEnvioImagem: 'capacidade-desconhecida' })).toContain('não foi declarada')
    expect(rotuloEnvioVisao({ ...anexo, motivoEnvioImagem: 'rota-nao-comprovada' })).toContain('não foi comprovada')
    expect(rotuloEnvioVisao({ ...anexo, motivoEnvioImagem: 'limite-local' })).toContain('limite local')
  })
  it.each(['destino-recusado', 'destino-nao-fixado', 'sonda-inconclusiva', 'falha-provedor', 'prova-expirada'] as const)('preserva motivo fechado %s na tarefa', async motivo => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ motivo })))
    expect(await escolherEnvioVisao('Descreva', mensagem.attachments!, selecao, 'agent')).toMatchObject({ bloqueio: motivo, indices: [0] })
    expect(rotuloEnvioVisao({ ...mensagem.attachments![0], estado: 'pronto', envioModelo: 'excluido-sem-codec', motivoEnvioImagem: motivo })).toContain('não foi enviada nesta tentativa')
  })
  it('informa causa sanitizada quando o modelo declara que não aceita imagem', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ motivo: 'modalidade-nao-suportada' })))
    expect(await escolherEnvioVisao('Descreva', mensagem.attachments!, selecao, 'agent')).toMatchObject({ bloqueio: 'modalidade-nao-suportada', indices: [0] })
    expect(pedir).not.toHaveBeenCalled()
  })
  it('deixa o anexo salvo quando a rota só oferece uma sonda, sem abrir diálogo', async () => {
    const fetchMock = vi.fn(async () => Response.json({ verificacao: 'token', providerId: 'p', modelId: 'm' }))
    vi.stubGlobal('fetch', fetchMock)
    expect(await escolherEnvioVisao('Descreva', mensagem.attachments!, selecao, 'ask')).toMatchObject({ bloqueio: 'rota-nao-comprovada', indices: [0] })
    expect(pedir).not.toHaveBeenCalled()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })
})
