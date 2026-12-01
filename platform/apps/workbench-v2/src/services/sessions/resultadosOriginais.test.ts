import { describe, expect, it } from 'vitest'
import type { EventoAgir } from '../../bairros/2-inteligencia/casas/agir'
import type { Session } from '../../types'
import { aplicarResultadoOriginais, indexarTentativasEmOutrasMensagens, rotuloAnexoComResultado } from './resultadosOriginais'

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
    expect(rotuloAnexoComResultado(anexo, mensagem)).toBe('Arquivo salvo. Envio ao modelo indisponível para este arquivo.')
  })
  it.each(['texto-pdf', 'transcricao'] as const)('o rótulo de %s não diz que o original foi enviado', formato => {
    const anexo = { id: 'a', artifactId: 'arquivo', name: 'arquivo', kind: 'local' as const, estado: 'pronto' as const }
    const mensagem = { ...sessao.chats[0].messages[1], attachments: [anexo] }
    const inicio = { ...evento, fontes: [{ messageId: 'tarefa', artifactId: 'arquivo', formato }] }
    const atual = aplicarResultadoOriginais({ ...sessao, chats: [{ ...sessao.chats[0], messages: [mensagem] }] }, 'c', inicio)
    const fim = aplicarResultadoOriginais(atual, 'c', { ...inicio, estado: 'concluido' })
    const msg = fim.chats[0].messages[0]
    const rotulo = rotuloAnexoComResultado(anexo, msg)
    expect(rotulo).toContain(formato === 'texto-pdf' ? 'texto extraído' : 'transcrição')
    expect(rotulo).not.toContain('original enviado')
  })
  it('rotula apenas o quadro enviado e não o vídeo original', () => {
    const anexo = { id: 'a', artifactId: 'arquivo', name: 'filme.mp4', kind: 'local' as const, estado: 'pronto' as const }
    const mensagem = { ...sessao.chats[0].messages[1], attachments: [anexo] }
    const inicio = { ...evento, fontes: [{ messageId: 'tarefa', artifactId: 'arquivo', formato: 'quadro' as const }] }
    const intencao = aplicarResultadoOriginais({ ...sessao, chats: [{ ...sessao.chats[0], messages: [mensagem] }] }, 'c', inicio)
    const atualizado = aplicarResultadoOriginais(intencao, 'c', { ...inicio, estado: 'concluido' })
    const rotulo = rotuloAnexoComResultado(anexo, atualizado.chats[0].messages[0])
    expect(rotulo).toContain('quadro')
    expect(rotulo).not.toContain('original enviado')
  })
  it('sinaliza tentativa em tarefa posterior sem afirmar envio ou misturar chats', () => {
    const anexo = { ...sessao.chats[0].messages[0].attachments![0], estado: 'pronto' as const, envioModelo: 'excluido-sem-codec' as const }
    const inicio = aplicarResultadoOriginais(sessao, 'c', evento)
    for (const estado of ['envio-possivel', 'concluido', 'nao-enviado'] as const) {
      const atual = estado === 'envio-possivel' ? inicio : aplicarResultadoOriginais(inicio, 'c', { ...evento, estado })
      const indice = indexarTentativasEmOutrasMensagens(atual.chats[0].messages)
      expect(indice.get('origem')?.has('arquivo')).toBe(true)
      expect(rotuloAnexoComResultado(anexo, atual.chats[0].messages[0], 'outra')).toContain('outra mensagem')
      expect(rotuloAnexoComResultado(anexo, atual.chats[0].messages[0], 'outra')).not.toContain('não enviado')
      expect(indexarTentativasEmOutrasMensagens(atual.chats[1].messages).size).toBe(0)
    }
  })
  it('identifica representações mediadas por arquivo e não confunde tentativas da própria tarefa', () => {
    const origem = sessao.chats[0].messages[0]
    const mediada = { runId: 'run', tentativaId: 'um', estado: 'nao-enviado' as const, representacoes: [{ acao: 'ler' as const, artifactId: 'arquivo', nome: 'filme.mp4', representacao: 'transcricao-audio' as const }] }
    const tarefa = { ...sessao.chats[0].messages[1], resultadosMediados: [mediada] }
    expect(indexarTentativasEmOutrasMensagens([origem, tarefa]).get('origem')?.has('arquivo')).toBe(true)
    expect(indexarTentativasEmOutrasMensagens([{ ...origem, resultadosMediados: [mediada] }]).size).toBe(0)
    expect(indexarTentativasEmOutrasMensagens([origem, { ...tarefa, resultadosMediados: [{ ...mediada, representacoes: [{ ...mediada.representacoes[0], artifactId: 'diferente' }] }] }]).size).toBe(0)
  })
  it('não atribui tentativa a fonte única quando mensagens ou artefatos colidem', () => {
    const origem = sessao.chats[0].messages[0]
    const tarefa = aplicarResultadoOriginais(sessao, 'c', evento).chats[0].messages[1]
    const duplicado = { ...origem, id: 'outra-origem' }
    for (const mensagens of [
      [origem, duplicado, tarefa],
      [{ ...origem, attachments: [...origem.attachments!, { ...origem.attachments![0], id: 'outro' }] }, tarefa],
      [origem, { ...origem, attachments: [] }, tarefa],
      [origem, tarefa, { ...tarefa, resultadosOriginais: undefined }],
    ]) {
      const indice = indexarTentativasEmOutrasMensagens(mensagens)
      expect(indice.get('origem')?.get('arquivo')).toBe('identidade-ambigua')
    }
    expect(rotuloAnexoComResultado(origem.attachments![0], origem, 'identidade-ambigua')).toContain('Identidade ambígua')
    const mediada = { runId: 'r', tentativaId: 't', estado: 'concluido' as const, representacoes: [{ acao: 'ler' as const, artifactId: 'arquivo', nome: 'filme.mp4', representacao: 'transcricao-audio' as const }] }
    const indiceMediado = indexarTentativasEmOutrasMensagens([origem, duplicado, { ...tarefa, resultadosOriginais: undefined, resultadosMediados: [mediada] }])
    expect(indiceMediado.get('origem')?.get('arquivo')).toBe('identidade-ambigua')
    expect(indiceMediado.get('outra-origem')?.get('arquivo')).toBe('identidade-ambigua')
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
