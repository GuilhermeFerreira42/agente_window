// @vitest-environment node
import { createHash, randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import type { ChatMessage } from '../../types'
import { projetarMensagemPersistida } from '../../domain/projecaoTranscript'
import type { EventoGravado } from './historicoAgir'
import { projetarResultadosVisao } from './resultadosVisao'
import { deleteTranscript, readTranscript, writeTranscript, type TranscriptEntry } from './transcripts'

const detalhes = { tarefaMessageId: 'tarefa', textoHash: createHash('sha256').update('Analise').digest('hex'), destinoHash: 'a'.repeat(64), fontes: [
  { artifactId: 'imagem', sha256: 'b'.repeat(64), representacao: 'imagem-preparada' as const },
  { artifactId: 'video', sha256: 'c'.repeat(64), representacao: 'quadro' as const },
] }
const mensagens: ChatMessage[] = [{ id: 'tarefa', role: 'user', content: 'Analise', time: '', attachments: [
  { id: 'a', name: 'imagem.png', kind: 'local', artifactId: 'imagem', sha256: 'b'.repeat(64) },
  { id: 'b', name: 'video.mp4', kind: 'local', artifactId: 'video', sha256: 'c'.repeat(64) },
] }]
function evento(sequence: number, estado: 'envio-possivel' | 'concluido' | 'nao-enviado', overrides: { runId?: string; chatId?: string; dados?: typeof detalhes } = {}): TranscriptEntry {
  const runId = overrides.runId ?? 'run'
  return { type: 'agir_event', chatId: overrides.chatId ?? 'chat', uuid: `${runId}:${sequence}`, timestamp: 1, sequence,
    message: { version: 1, runId, escopo: 'escopo', alvo: { providerId: 'p', modelId: 'm' }, evento: { tipo: 'visao', estado, detalhes: overrides.dados ?? detalhes } } satisfies EventoGravado }
}
describe('MM-I — recibos duráveis de visão', () => {
  it('recupera intenção e resultado do transcript, sem expor hashes', async () => {
    const slug = `teste-${randomUUID()}`, sessao = randomUUID()
    try {
      await writeTranscript(slug, sessao, [evento(1, 'envio-possivel')])
      expect(projetarResultadosVisao(mensagens, await readTranscript(slug, sessao), 'chat')[0].resultadosVisao).toMatchObject([{ estado: 'envio-possivel' }])
      await writeTranscript(slug, sessao, [evento(1, 'envio-possivel'), evento(2, 'concluido')])
      const resultado = projetarResultadosVisao(mensagens, await readTranscript(slug, sessao), 'chat')
      expect(resultado[0].resultadosVisao).toEqual([{ runId: 'run', estado: 'concluido', destino: { providerId: 'p', modelId: 'm' }, fontes: [
        { artifactId: 'imagem', nome: 'imagem.png', representacao: 'imagem-preparada' }, { artifactId: 'video', nome: 'video.mp4', representacao: 'quadro' },
      ] }])
      expect(JSON.stringify(resultado[0].resultadosVisao)).not.toContain(detalhes.destinoHash)
      expect(JSON.stringify(resultado[0].resultadosVisao)).not.toContain(detalhes.fontes[0].sha256)
    } finally { await deleteTranscript(slug, sessao) }
  })
  it('não aceita final isolado, escopo divergente, outro chat ou identidade ambígua', () => {
    const alterado = { ...detalhes, destinoHash: 'd'.repeat(64) }
    const entradas = [evento(3, 'concluido', { runId: 'sem-intencao' }), evento(2, 'concluido', { dados: alterado }),
      evento(1, 'envio-possivel'), evento(4, 'envio-possivel', { chatId: 'outro', runId: 'outro' })]
    expect(projetarResultadosVisao(mensagens, entradas, 'chat')[0].resultadosVisao).toMatchObject([{ runId: 'run', estado: 'envio-possivel' }])
    expect(projetarResultadosVisao([{ ...mensagens[0], content: 'modificada' }], entradas, 'chat')[0].resultadosVisao).toBeUndefined()
    expect(projetarResultadosVisao([mensagens[0], mensagens[0]], entradas, 'chat').some(m => m.resultadosVisao)).toBe(false)
  })
  it('terminal com outro alvo ou escopo não resolve intenção', () => {
    const inicio = evento(1, 'envio-possivel')
    for (const alteracao of [{ alvo: { providerId: 'p-alheio', modelId: 'm' } }, { alvo: { providerId: 'p', modelId: 'outro' } }, { alvo: undefined }, { escopo: 'outro-escopo' }]) {
      const terminal = evento(2, 'concluido')
      terminal.message = { ...(terminal.message as EventoGravado), ...alteracao }
      expect(projetarResultadosVisao(mensagens, [inicio, terminal], 'chat')[0].resultadosVisao?.[0].estado).toBe('envio-possivel')
    }
  })
  it('não confia no snapshot do navegador e não atribui nome a bytes divergentes', () => {
    const forjada = { ...mensagens[0], resultadosVisao: [{ runId: 'falso', estado: 'concluido' as const, fontes: [] }] }
    expect(projetarMensagemPersistida(forjada).resultadosVisao).toBeUndefined()
    expect(projetarResultadosVisao([forjada], [], 'chat')[0].resultadosVisao).toBeUndefined()
    const divergente = { ...mensagens[0], attachments: mensagens[0].attachments!.map(a => ({ ...a, sha256: 'e'.repeat(64) })) }
    expect(projetarResultadosVisao([divergente], [evento(1, 'envio-possivel')], 'chat')[0].resultadosVisao?.[0].fontes.map(f => f.nome)).toEqual(['Anexo indisponível', 'Anexo indisponível'])
  })
})
