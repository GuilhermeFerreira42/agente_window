import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ChatMessage } from '../../types'
import { escolherReenvioVisao } from './envioVisao'

const confirmar = vi.hoisted(() => vi.fn())
vi.mock('../../shell/portaDialogos', () => ({ portaDialogos: () => ({ confirmar }) }))
afterEach(() => { vi.unstubAllGlobals(); confirmar.mockReset() })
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
    confirmar.mockResolvedValue(true)
    expect(await escolherReenvioVisao(mensagem, selecao, 'ask', contexto)).toEqual({ proposta: 'nova', messageId: 'tarefa', artifactIds: ['imagem'] })
  })
  it('não abre confirmação quando o vínculo com a publicação falha', async () => {
    vi.stubGlobal('fetch', vi.fn(async (_url, init) => JSON.parse(init.body).vincular
      ? new Response(null, { status: 409 }) : Response.json({ proposta: 'nova', providerId: 'p', modelId: 'm', arquivoBytes: 1000, quantidade: 2 })))
    expect(await escolherReenvioVisao(mensagem, selecao, 'ask', contexto)).toBeNull()
    expect(confirmar).not.toHaveBeenCalled()
  })
})
