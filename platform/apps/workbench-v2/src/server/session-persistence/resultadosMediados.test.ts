// @vitest-environment node
import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import type { ChatMessage } from '../../types'
import type { MediadosNoTranscript } from '../../bairros/2-inteligencia/casas/agir/server/transcript'
import type { TranscriptEntry } from './transcripts'
import { fontesLocaisConcluidas, projetarResultadosMediados } from './resultadosMediados'

const tarefa: ChatMessage = { id: 'tarefa', role: 'user', content: 'Analise.', time: '' }
const origem: ChatMessage = { id: 'anterior', role: 'user', content: 'Guarde.', time: '', attachments: [{ id: 'a', name: 'documento.pdf', kind: 'local', artifactId: 'artefato' }] }
const hash = (s: string) => createHash('sha256').update(s).digest('hex')
const detalhes: MediadosNoTranscript = { tentativaId: 'tentativa', tarefaMessageId: 'tarefa', textoHash: hash(tarefa.content), destinoHash: 'a'.repeat(64),
  representacoes: [{ origem: { acao: 'ler', artifactId: 'artefato', sha256: 'b'.repeat(64) }, representacao: 'texto-pdf', resultadoHash: 'c'.repeat(64) }] }
function evento(estado: 'envio-possivel' | 'concluido' | 'nao-enviado', d = detalhes, sequence = 1, chatId = 'chat', modelId = 'modelo'): TranscriptEntry {
  return { type: 'agir_event', uuid: `evento-${sequence}`, chatId, sequence, timestamp: sequence,
    message: { version: 1, runId: 'run', escopo: 'escopo', alvo: { providerId: 'provedor', modelId }, evento: { tipo: 'mediados', estado, detalhes: d } } }
}
const projetar = (entradas: TranscriptEntry[], mensagens = [origem, tarefa]) => projetarResultadosMediados(mensagens, entradas, 'chat')[1]?.resultadosMediados

describe('projeção autoritativa de tentativas mediadas', () => {
  it('projeta apenas após intenção, usando resultado efetivo e fonte anterior, sem hashes', () => {
    expect(projetar([evento('concluido')])).toBeUndefined()
    const inicial = projetar([evento('envio-possivel')])!
    expect(inicial).toMatchObject([{ tentativaId: 'tentativa', estado: 'envio-possivel', representacoes: [{ nome: 'documento.pdf', representacao: 'texto-pdf' }] }])
    expect(JSON.stringify(inicial)).not.toContain('b'.repeat(64))
    expect(projetar([evento('envio-possivel'), evento('concluido', detalhes, 2)])?.[0].estado).toBe('concluido')
  })
  it('rejeita terminal divergente, outro destino, tentativa isolada e evento tardio', () => {
    const modificado = { ...detalhes, representacoes: [{ ...detalhes.representacoes[0], resultadoHash: 'd'.repeat(64) }] }
    expect(projetar([evento('envio-possivel'), evento('concluido', modificado, 2)])?.[0].estado).toBe('envio-possivel')
    expect(projetar([evento('envio-possivel'), evento('concluido', detalhes, 2, 'chat', 'outro')])?.[0].estado).toBe('envio-possivel')
    expect(projetar([evento('envio-possivel'), evento('nao-enviado', detalhes, 2), evento('concluido', detalhes, 3)])?.[0].estado).toBe('nao-enviado')
  })
  it('terminal de outro escopo não altera uma intenção mediada', () => {
    const final = evento('nao-enviado', detalhes, 2)
    final.message = { ...(final.message as object), escopo: 'outro-escopo' }
    expect(projetar([evento('envio-possivel'), final])?.[0].estado).toBe('envio-possivel')
  })
  it('projeta o instante efetivo do servidor, rejeita tempos inválidos e mantém vínculo da tentativa', () => {
    const video = { ...detalhes, instantesVideoMs: [733000], representacoes: [{ ...detalhes.representacoes[0], origem: { ...detalhes.representacoes[0].origem, acao: 'analisar_video' as const }, representacao: 'amostras-video' as const }] }
    expect(projetar([evento('envio-possivel', video), evento('concluido', video, 2)]))
      .toMatchObject([{ estado: 'concluido', instantesVideoMs: [733000] }])
    const alterado = { ...video, instantesVideoMs: [73000] }
    expect(projetar([evento('envio-possivel', video), evento('concluido', alterado, 2)]))
      .toMatchObject([{ estado: 'envio-possivel', instantesVideoMs: [733000] }])
    expect(projetar([evento('envio-possivel', { ...video, instantesVideoMs: [-1] })])).toBeUndefined()
  })

  it('vincula os intervalos da transcrição de vídeo ao mesmo recibo', () => {
    const video = { ...detalhes, instantesVideoMs: [59000], intervalosFalaMs: [{ inicioMs: 58640, fimMs: 63140 }],
      representacoes: [{ ...detalhes.representacoes[0], origem: { ...detalhes.representacoes[0].origem, acao: 'analisar_video' as const }, representacao: 'amostras-video' as const }] }
    expect(projetar([evento('envio-possivel', video), evento('concluido', video, 2)])).toMatchObject([{ estado: 'concluido', intervalosFalaMs: [{ inicioMs: 58640, fimMs: 63140 }] }])
    expect(projetar([evento('envio-possivel', video), evento('concluido', { ...video, intervalosFalaMs: [{ inicioMs: 1, fimMs: 2 }] }, 2)])).toMatchObject([{ estado: 'envio-possivel' }])
    expect(projetar([evento('envio-possivel', { ...video, intervalosFalaMs: [{ inicioMs: 9, fimMs: 1 }] })])).toBeUndefined()
  })

  it('múltiplas tentativas do mesmo run permanecem distintas', () => {
    const outra = { ...detalhes, tentativaId: 'tentativa-2' }
    expect(projetar([evento('envio-possivel'), evento('concluido', detalhes, 2), evento('envio-possivel', outra, 3)])).toMatchObject([
      { tentativaId: 'tentativa', estado: 'concluido' }, { tentativaId: 'tentativa-2', estado: 'envio-possivel' },
    ])
  })
  it('rejeita evento de outro chat, tarefa editada ou duplicada, representação incompatível e recibo forjado no browser', () => {
    expect(projetar([evento('envio-possivel', detalhes, 1, 'outro')])).toBeUndefined()
    expect(projetar([evento('envio-possivel')], [origem, { ...tarefa, content: 'Alterada' }])).toBeUndefined()
    const repetida = projetarResultadosMediados([origem, tarefa, tarefa], [evento('envio-possivel')], 'chat')
    expect(repetida.every(m => !m.resultadosMediados)).toBe(true)
    const ruim = { ...detalhes, representacoes: [{ ...detalhes.representacoes[0], representacao: 'lista-zip' as const }] }
    expect(projetar([evento('envio-possivel', ruim)])).toBeUndefined()
    const falsa = { ...tarefa, resultadosMediados: [{ runId: 'forjado' }] } as unknown as ChatMessage
    expect(projetarResultadosMediados([falsa], [], 'chat')[0].resultadosMediados).toBeUndefined()
  })
})

it('só recupera uma fonte local concluída no chat e escopo originais', () => {
  const d = { ...detalhes, fonteLocal: { caminho: 'pasta/video.mp4', sha256: 'b'.repeat(64) } }
  const abriu = evento('envio-possivel', d)
  const concluiu = evento('concluido', d, 2)
  expect(fontesLocaisConcluidas([abriu, concluiu], 'chat', 'escopo')).toEqual([{ ...d.fonteLocal, messageId: 'tarefa', artifactId: 'artefato' }])
  expect(fontesLocaisConcluidas([abriu], 'chat', 'escopo')).toEqual([])
  expect(fontesLocaisConcluidas([abriu, concluiu], 'outro', 'escopo')).toEqual([])
  expect(fontesLocaisConcluidas([abriu, concluiu], 'chat', 'outro')).toEqual([])
})
