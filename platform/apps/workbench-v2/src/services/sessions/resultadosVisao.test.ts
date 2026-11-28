import { describe, expect, it } from 'vitest'
import type { EventoAgir } from '../../bairros/2-inteligencia/casas/agir'
import type { Session } from '../../types'
import { aplicarResultadoVisao } from './resultadosVisao'
import { rotuloAnexoComResultado } from './resultadosOriginais'

const sessao: Session = { id: 's', title: '', workspace: 'Chat', workspacePath: null, section: 'today', status: 'completed', updated: '', diffAdded: 0, diffRemoved: 0, branch: null, mainChatId: 'c',
  chats: [{ id: 'c', title: '', status: 'completed', messages: [{ id: 't', role: 'user', content: 'veja', time: '', attachments: [{ id: 'a', artifactId: 'video', name: 'filme.mp4', kind: 'local', estado: 'pronto' }] }] }] }
const evento: Extract<EventoAgir, { type: 'visao_resultado' }> = { type: 'visao_resultado', runId: 'run', tarefaMessageId: 't', estado: 'envio-possivel',
  destino: { providerId: 'p', modelId: 'm' }, fontes: [{ artifactId: 'video', representacao: 'quadro' }] }
describe('resultado de visão ao vivo', () => {
  it('exige intenção, mesmo escopo e não regride estado terminal', () => {
    expect(aplicarResultadoVisao(sessao, 'c', { ...evento, estado: 'concluido' }).chats[0].messages[0].resultadosVisao).toBeUndefined()
    const inicio = aplicarResultadoVisao(sessao, 'c', evento)
    const alterado = aplicarResultadoVisao(inicio, 'c', { ...evento, estado: 'concluido', fontes: [{ artifactId: 'video', representacao: 'imagem-preparada' }] })
    expect(alterado.chats[0].messages[0].resultadosVisao![0].estado).toBe('envio-possivel')
    const pronto = aplicarResultadoVisao(inicio, 'c', { ...evento, estado: 'concluido' })
    expect(aplicarResultadoVisao(pronto, 'c', evento).chats[0].messages[0].resultadosVisao![0].estado).toBe('concluido')
    const mensagem = pronto.chats[0].messages[0]
    expect(rotuloAnexoComResultado(mensagem.attachments![0], mensagem)).toContain('quadro selecionado próximo à metade')
    expect(pronto.chats[0].messages[0].resultadosVisao![0].fontes[0].nome).toBe('filme.mp4')
  })
})
