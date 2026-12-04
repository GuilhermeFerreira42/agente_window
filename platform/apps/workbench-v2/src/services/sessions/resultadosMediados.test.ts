import { describe, expect, it } from 'vitest'
import type { EventoAgir } from '../../bairros/2-inteligencia/casas/agir'
import type { Session } from '../../types'
import { aplicarResultadoMediado, formatarInstantesVideo, rotuloRepresentacaoMediada } from './resultadosMediados'

const sessao = { id: 's', chats: [{ id: 'c', messages: [
  { id: 'origem', role: 'user', content: 'Guarde', attachments: [{ id: 'a', artifactId: 'fonte', name: 'arquivo.pdf', kind: 'local' }] },
  { id: 'tarefa', role: 'user', content: 'Leia' },
] }, { id: 'outro', messages: [{ id: 'tarefa', role: 'user', content: 'Outro' }] }] } as unknown as Session
const evento: Extract<EventoAgir, { type: 'mediados_resultado' }> = { type: 'mediados_resultado', runId: 'run', tentativaId: 'um', tarefaMessageId: 'tarefa', estado: 'envio-possivel',
  destino: { providerId: 'p', modelId: 'm' }, representacoes: [{ acao: 'ler', artifactId: 'fonte', representacao: 'texto-pdf' }] }

describe('recibo mediado ao vivo', () => {
  it('exige intenção e preserva escopo e destino ao receber terminal', () => {
    expect(aplicarResultadoMediado(sessao, 'c', { ...evento, estado: 'concluido' }).chats[0].messages[1].resultadosMediados).toBeUndefined()
    const inicio = aplicarResultadoMediado(sessao, 'c', evento)
    const alterado = aplicarResultadoMediado(inicio, 'c', { ...evento, estado: 'concluido', representacoes: [{ acao: 'ler', artifactId: 'outro', representacao: 'texto-pdf' }] })
    expect(alterado.chats[0].messages[1].resultadosMediados![0].estado).toBe('envio-possivel')
    const final = aplicarResultadoMediado(inicio, 'c', { ...evento, estado: 'concluido' })
    expect(final.chats[0].messages[1].resultadosMediados).toMatchObject([{ estado: 'concluido', representacoes: [{ nome: 'arquivo.pdf' }] }])
    expect(final.chats[1].messages[0].resultadosMediados).toBeUndefined()
    expect(aplicarResultadoMediado(final, 'c', evento).chats[0].messages[1].resultadosMediados![0].estado).toBe('concluido')
  })
  it('mantém tentativas independentes e explica que quadro é análise textual', () => {
    const inicio = aplicarResultadoMediado(sessao, 'c', evento)
    const outra = aplicarResultadoMediado(inicio, 'c', { ...evento, tentativaId: 'dois', representacoes: [{ acao: 'analisar_video', artifactId: 'filme', representacao: 'analise-quadro' }] })
    const resultados = outra.chats[0].messages[1].resultadosMediados!
    expect(resultados).toHaveLength(2)
    expect(rotuloRepresentacaoMediada(resultados[1].representacoes[0])).toContain('texto da análise de um quadro')
    expect(rotuloRepresentacaoMediada(resultados[1].representacoes[0])).toContain('sem áudio')
  })
})

it('o rótulo de instante usa milissegundos registrados, sem conversão do modelo', () => {
  expect(formatarInstantesVideo([733000])).toBe('12:13.000')
  expect(formatarInstantesVideo([73320, 2000])).toBe('1:13.320, 0:02.000')
})

it('o instante recebido ao vivo não muda entre intenção e conclusão', () => {
  const video = { ...evento, instantesVideoMs: [733000], representacoes: [{ acao: 'analisar_video' as const, artifactId: 'fonte', representacao: 'amostras-video' as const }] }
  const inicial = aplicarResultadoMediado(sessao, 'c', video)
  const divergente = aplicarResultadoMediado(inicial, 'c', { ...video, estado: 'concluido', instantesVideoMs: [73000] })
  expect(divergente.chats[0].messages[1].resultadosMediados).toMatchObject([{ estado: 'envio-possivel', instantesVideoMs: [733000] }])
  const final = aplicarResultadoMediado(inicial, 'c', { ...video, estado: 'concluido' })
  expect(final.chats[0].messages[1].resultadosMediados).toMatchObject([{ estado: 'concluido', instantesVideoMs: [733000] }])
})

it('intervalos de fala divergentes não concluem o recibo', () => {
  const video = { ...evento, instantesVideoMs: [59000], intervalosFalaMs: [{ inicioMs: 58640, fimMs: 63140 }],
    representacoes: [{ acao: 'analisar_video' as const, artifactId: 'fonte', representacao: 'amostras-video' as const }] }
  const inicial = aplicarResultadoMediado(sessao, 'c', video)
  const divergente = aplicarResultadoMediado(inicial, 'c', { ...video, estado: 'concluido', intervalosFalaMs: [{ inicioMs: 1, fimMs: 2 }] })
  expect(divergente.chats[0].messages[1].resultadosMediados).toMatchObject([{ estado: 'envio-possivel', intervalosFalaMs: [{ inicioMs: 58640, fimMs: 63140 }] }])
})
