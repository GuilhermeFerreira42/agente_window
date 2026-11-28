import { describe, expect, it } from 'vitest'
import type { EventoAgir } from '../../bairros/2-inteligencia/casas/agir'
import type { Session } from '../../types'
import { aplicarResultadoOriginais, rotuloAnexoComResultado } from './resultadosOriginais'

const sessao: Session = { id: 's', title: 'teste', workspace: 'Chat', workspacePath: null, section: 'today', status: 'completed', updated: '', diffAdded: 0, diffRemoved: 0, branch: null, mainChatId: 'c',
  chats: [{ id: 'c', title: 'chat', status: 'completed', messages: [
    { id: 'origem', role: 'user', content: 'guardado', time: '', attachments: [{ id: 'a', artifactId: 'arquivo', name: 'filme.mp4', kind: 'local' }] },
    { id: 'tarefa', role: 'user', content: 'analise', time: '' },
  ] }, { id: 'outro', title: 'outro', status: 'completed', messages: [{ id: 'tarefa', role: 'user', content: 'isolado', time: '' }] }] }
const evento: Extract<EventoAgir, { type: 'originais_resultado' }> = { type: 'originais_resultado', runId: 'run', tarefaMessageId: 'tarefa', estado: 'envio-possivel',
  destino: { providerId: 'p', modelId: 'm' }, fontes: [{ messageId: 'origem', artifactId: 'arquivo', formato: 'mp4', audioVideo: 'nao-comprovado' }] }

describe('recibo de originais ao vivo', () => {
  it('o rótulo da própria tarefa reflete o recibo, sem confundir original de MP4 com quadro', () => {
    const anexo = { id: 'a', artifactId: 'arquivo', name: 'filme.mp4', kind: 'local' as const, estado: 'pronto' as const, envioModelo: 'excluido-sem-codec' as const }
    const mensagem = { ...sessao.chats[0].messages[1], attachments: [anexo] }
    const inicio = { ...evento, fontes: [{ messageId: 'tarefa', artifactId: 'arquivo', formato: 'mp4' as const }] }
    const intencao = aplicarResultadoOriginais({ ...sessao, chats: [{ ...sessao.chats[0], messages: [mensagem] }] }, 'c', inicio)
    const atualizado = aplicarResultadoOriginais(intencao, 'c', { ...inicio, estado: 'concluido' })
    expect(rotuloAnexoComResultado(anexo, atualizado.chats[0].messages[0])).toBe('Armazenado; original enviado ao modelo nesta tentativa')
    expect(rotuloAnexoComResultado(anexo, mensagem)).toBe('Armazenado; não enviado ao modelo')
  })
  it('ignora resultado terminal sem intenção e com fontes ou destino diferentes', () => {
    const semIntencao = aplicarResultadoOriginais(sessao, 'c', { ...evento, estado: 'concluido' })
    expect(semIntencao.chats[0].messages[1].resultadosOriginais).toBeUndefined()
    const intencao = aplicarResultadoOriginais(sessao, 'c', evento)
    for (const divergente of [
      { ...evento, estado: 'concluido' as const, destino: { providerId: 'p', modelId: 'outro' } },
      { ...evento, estado: 'concluido' as const, fontes: [{ ...evento.fontes[0], artifactId: 'outro' }] },
      { ...evento, estado: 'nao-enviado' as const, fontes: [{ ...evento.fontes[0], audioVideo: 'comprovado' as const }] },
    ]) {
      const resultado = aplicarResultadoOriginais(intencao, 'c', divergente)
      expect(resultado.chats[0].messages[1].resultadosOriginais![0].estado).toBe('envio-possivel')
    }
    const concluida = aplicarResultadoOriginais(intencao, 'c', { ...evento, estado: 'concluido' })
    expect(concluida.chats[0].messages[1].resultadosOriginais![0].estado).toBe('concluido')
  })
  it('relaciona a tarefa ao anexo anterior e mantém estados terminais sem contaminar outro chat', () => {
    const primeira = aplicarResultadoOriginais(sessao, 'c', evento)
    expect(primeira.chats[0].messages[1].resultadosOriginais).toMatchObject([{ estado: 'envio-possivel', fontes: [{ nome: 'filme.mp4', audioVideo: 'nao-comprovado' }] }])
    expect(primeira.chats[1].messages[0].resultadosOriginais).toBeUndefined()
    const concluida = aplicarResultadoOriginais(primeira, 'c', { ...evento, estado: 'concluido' })
    expect(concluida.chats[0].messages[1].resultadosOriginais).toHaveLength(1)
    expect(concluida.chats[0].messages[1].resultadosOriginais![0].estado).toBe('concluido')
    const atrasada = aplicarResultadoOriginais(concluida, 'c', evento)
    expect(atrasada.chats[0].messages[1].resultadosOriginais![0].estado).toBe('concluido')
    expect(sessao.chats[0].messages[1].resultadosOriginais).toBeUndefined()
  })
})
