// @vitest-environment node
import { createHash, randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import type { ChatMessage } from '../../types'
import type { OriginaisNoTranscript } from '../../bairros/2-inteligencia/casas/agir/server/transcript'
import { projetarMensagemPersistida } from '../../domain/projecaoTranscript'
import type { EventoGravado } from './historicoAgir'
import { projetarResultadosOriginais } from './resultadosOriginais'
import { deleteTranscript, readTranscript, writeTranscript, type TranscriptEntry } from './transcripts'

const detalhes = { tarefaMessageId: 'tarefa', textoHash: createHash('sha256').update('Analise').digest('hex'), destinoHash: 'a'.repeat(64), fontes: [{ messageId: 'origem', artifactId: 'arquivo', sha256: 'b'.repeat(64), formato: 'wav' as const }] }
const mensagens: ChatMessage[] = [
  { id: 'origem', role: 'user', content: 'Guardado', time: '1', attachments: [{ id: 'item', name: 'voz.wav', kind: 'local', artifactId: 'arquivo' }] },
  { id: 'tarefa', role: 'user', content: 'Analise', time: '2' },
]
function evento(sequence: number, estado: 'envio-possivel' | 'concluido' | 'nao-enviado', overrides: { runId?: string; chatId?: string; dados?: OriginaisNoTranscript } = {}): TranscriptEntry {
  const runId = overrides.runId ?? 'run'
  return { type: 'agir_event', chatId: overrides.chatId ?? 'chat', uuid: `${runId}:${sequence}`, timestamp: 1, sequence,
    message: { version: 1, runId, escopo: 'escopo', alvo: { providerId: 'provedor', modelId: 'modelo' }, evento: { tipo: 'originais', estado, detalhes: overrides.dados ?? detalhes } } satisfies EventoGravado }
}

describe('MM-I — projeção dos recibos de originais', () => {
  it('preserva a representação da imagem em lote após reidratação', () => {
    const foto = { messageId: 'tarefa', artifactId: 'foto', sha256: 'c'.repeat(64), formato: 'imagem' as const }
    const dados = { ...detalhes, fontes: [...detalhes.fontes, foto] }
    const comImagem: ChatMessage[] = [mensagens[0], { ...mensagens[1], attachments: [{ id: 'a-foto', artifactId: 'foto', name: 'foto.jpg', kind: 'local' }] }]
    const inicio = evento(1, 'envio-possivel', { dados })
    const alterado = evento(2, 'concluido', { dados: { ...dados, fontes: [detalhes.fontes[0], { ...foto, formato: 'pdf' }] } })
    expect(projetarResultadosOriginais(comImagem, [inicio, alterado], 'chat')[1].resultadosOriginais?.[0].estado).toBe('envio-possivel')
    const terminal = evento(3, 'concluido', { dados })
    expect(projetarResultadosOriginais(comImagem, [inicio, terminal], 'chat')[1].resultadosOriginais).toMatchObject([{
      estado: 'concluido', fontes: [{ nome: 'voz.wav', formato: 'wav' }, { nome: 'foto.jpg', formato: 'imagem' }],
    }])
  })
  it('preserva quadro de vídeo como representação, sem atribuir envio do original', () => {
    const quadro = { messageId: 'tarefa', artifactId: 'video', sha256: 'c'.repeat(64), formato: 'quadro' as const }
    const dados = { ...detalhes, fontes: [...detalhes.fontes, quadro] }
    const comVideo: ChatMessage[] = [mensagens[0], { ...mensagens[1], attachments: [{ id: 'a-video', artifactId: 'video', name: 'video.mp4', kind: 'local' }] }]
    const inicio = evento(1, 'envio-possivel', { dados })
    const alterado = evento(2, 'concluido', { dados: { ...dados, fontes: [detalhes.fontes[0], { ...quadro, formato: 'mp4' }] } })
    expect(projetarResultadosOriginais(comVideo, [inicio, alterado], 'chat')[1].resultadosOriginais?.[0].estado).toBe('envio-possivel')
    expect(projetarResultadosOriginais(comVideo, [inicio, evento(3, 'concluido', { dados })], 'chat')[1].resultadosOriginais).toMatchObject([{
      estado: 'concluido', fontes: [{ nome: 'voz.wav', formato: 'wav' }, { nome: 'video.mp4', formato: 'quadro' }],
    }])
  })
  it.each(['texto-pdf', 'transcricao'] as const)('reidrata %s sem atribuir envio de original', formato => {
    const derivado = { messageId: 'tarefa', artifactId: 'derivado', sha256: 'c'.repeat(64), formato }
    const dados = { ...detalhes, fontes: [...detalhes.fontes, derivado] }
    const msgs: ChatMessage[] = [mensagens[0], { ...mensagens[1], attachments: [{ id: 'i', artifactId: 'derivado', name: 'arquivo', kind: 'local' }] }]
    const inicio = evento(1, 'envio-possivel', { dados })
    const alterado = evento(2, 'concluido', { dados: { ...dados, fontes: [detalhes.fontes[0], { ...derivado, formato: 'pdf' }] } })
    expect(projetarResultadosOriginais(msgs, [inicio, alterado], 'chat')[1].resultadosOriginais?.[0].estado).toBe('envio-possivel')
    expect(projetarResultadosOriginais(msgs, [inicio, evento(3, 'concluido', { dados })], 'chat')[1].resultadosOriginais).toMatchObject([{ estado: 'concluido', fontes: [{ formato: 'wav' }, { nome: 'arquivo', formato }] }])
  })
  it('guarda antes do efeito e recupera resultado após leitura real do transcript', async () => {
    const slug = `teste-${randomUUID()}`, sessao = randomUUID()
    try {
      await writeTranscript(slug, sessao, [evento(1, 'envio-possivel')])
      const pendente = projetarResultadosOriginais(mensagens, await readTranscript(slug, sessao), 'chat')
      expect(pendente[1].resultadosOriginais).toMatchObject([{ estado: 'envio-possivel', fontes: [{ nome: 'voz.wav', formato: 'wav' }] }])
      await writeTranscript(slug, sessao, [evento(1, 'envio-possivel'), evento(2, 'concluido')])
      const restauradas = projetarResultadosOriginais(mensagens, await readTranscript(slug, sessao), 'chat')
      expect(restauradas[1].resultadosOriginais).toEqual([{ runId: 'run', estado: 'concluido', destino: { providerId: 'provedor', modelId: 'modelo' }, fontes: [{ messageId: 'origem', artifactId: 'arquivo', nome: 'voz.wav', formato: 'wav' }] }])
      expect(restauradas[0].resultadosOriginais).toBeUndefined()
      expect(JSON.stringify(restauradas)).not.toContain(detalhes.destinoHash)
      expect(JSON.stringify(restauradas)).not.toContain(detalhes.fontes[0].sha256)
    } finally { await deleteTranscript(slug, sessao) }
  })
  it('ignora outro chat, final isolado ou com versão diferente e mantém tentativas independentes', () => {
    const dados = { ...detalhes, fontes: [{ ...detalhes.fontes[0], sha256: 'c'.repeat(64) }] }
    const registros = [evento(1, 'envio-possivel'), evento(2, 'concluido', { dados }), evento(3, 'concluido', { runId: 'isolado' }),
      evento(4, 'envio-possivel', { runId: 'outro', chatId: 'outro-chat' }), evento(5, 'envio-possivel', { runId: 'segunda' }), evento(6, 'nao-enviado', { runId: 'segunda' })]
    const resultado = projetarResultadosOriginais(mensagens, registros.reverse(), 'chat')
    expect(resultado[1].resultadosOriginais?.map(r => [r.runId, r.estado])).toEqual([['run', 'envio-possivel'], ['segunda', 'nao-enviado']])
  })
  it('terminal com outro alvo ou escopo não resolve intenção', () => {
    const inicio = evento(1, 'envio-possivel')
    for (const alteracao of [{ alvo: { providerId: 'p-alheio', modelId: 'modelo' } }, { alvo: { providerId: 'provedor', modelId: 'outro' } }, { alvo: undefined }, { escopo: 'outro-escopo' }]) {
      const terminal = evento(2, 'concluido')
      terminal.message = { ...(terminal.message as EventoGravado), ...alteracao }
      expect(projetarResultadosOriginais(mensagens, [inicio, terminal], 'chat')[1].resultadosOriginais?.[0].estado).toBe('envio-possivel')
    }
  })
  it('não atribui recibo a tarefa alterada ou identidade duplicada', () => {
    const alteradas = mensagens.map(m => m.id === 'tarefa' ? { ...m, content: 'Outra pergunta' } : m)
    expect(projetarResultadosOriginais(alteradas, [evento(1, 'envio-possivel')], 'chat')[1].resultadosOriginais).toBeUndefined()
    const duplicadas = [...mensagens, { ...mensagens[1] }]
    expect(projetarResultadosOriginais(duplicadas, [evento(1, 'envio-possivel')], 'chat').some(m => m.resultadosOriginais)).toBe(false)
    const origemDuplicada = [mensagens[0], { ...mensagens[0] }, mensagens[1]]
    expect(projetarResultadosOriginais(origemDuplicada, [evento(1, 'envio-possivel')], 'chat')[2].resultadosOriginais?.[0].fontes[0].nome).toBe('Anexo indisponível')
  })
  it('não aceita um recibo forjado em snapshot do navegador', () => {
    const forjada = { ...mensagens[1], resultadosOriginais: [{ runId: 'falso', estado: 'concluido' as const, fontes: [] }] }
    expect(projetarMensagemPersistida(forjada).resultadosOriginais).toBeUndefined()
    expect(projetarResultadosOriginais([forjada], [], 'chat')[0].resultadosOriginais).toBeUndefined()
  })
})
