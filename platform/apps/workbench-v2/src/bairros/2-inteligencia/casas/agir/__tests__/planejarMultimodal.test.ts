// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { AlvoConversa } from '../../conversa'
import { construirProvaVisao } from '../server/admissaoVisao'
import { planejarMultimodalServidor, type EntradaPlanoServidor } from '../server/planejarMultimodal'

const agora = 1_800_000_000_000
const alvo: AlvoConversa = { providerId: 'p', modelId: 'm', modelo: 'm', protocolo: 'openai-chat', baseUrl: 'https://gateway.example/v1', apiKey: 'falsa', configRevision: 'cfg' }
const limites = { itemBytes: 1000, totalBytes: 2000, quantidade: 2, corpoBytes: 9000 }
const entrada: EntradaPlanoServidor = {
  alvo, finalidade: 'analisar', agora, bytesCorpoSemMidia: 200,
  itens: [{ id: 'v', formato: 'mp4', bytes: 100 }, { id: 'a', formato: 'wav', bytes: 100 }],
  fonteVisao: atual => construirProvaVisao(atual, { configuracao: 'provedores-v1', api: 'openai-chat-completions-v1' }, new Date(agora - 1000).toISOString()),
  estadoProva: (_alvo, formato) => formato === 'mp4' ? { estado: 'comprovado', destino: 'deploy-1', expiraEm: agora + 30000, limites } : { estado: 'desconhecido' },
  imagemPreparadaDisponivel: true, quadroVideoDisponivel: true,
}
describe('integração pura das provas do servidor ao planejador', () => {
  it('prefere original apenas quando prova, limites e destino foram fornecidos', () => {
    expect(planejarMultimodalServidor(entrada).itens).toMatchObject([
      { id: 'v', estado: 'comprovado', representacao: 'original', destino: 'deploy-1' },
      { id: 'a', representacao: 'indisponivel' },
    ])
  })
  it('sem limites nativos usa quadro comprovado e informa perdas', () => {
    const plano = planejarMultimodalServidor({ ...entrada, estadoProva: () => ({ estado: 'comprovado', destino: 'deploy-1', expiraEm: agora + 30000 }) })
    expect(plano.itens[0]).toMatchObject({ representacao: 'quadro', perdas: expect.arrayContaining(['audio-nao-avaliado', 'trechos-nao-amostrados']) })
    expect(plano.itens[1].representacao).toBe('indisponivel')
  })
  it('sem tarefa nunca consulta provas ou codec; sem prova não cria suporte', () => {
    const guardar = planejarMultimodalServidor({ ...entrada, finalidade: 'guardar', fonteVisao: () => { throw new Error('não deve consultar') }, estadoProva: () => { throw new Error('não deve consultar') } })
    expect(guardar.itens.map(i => i.representacao)).toEqual(['armazenado', 'armazenado'])
    const desconhecido = planejarMultimodalServidor({ ...entrada, fonteVisao: () => undefined, estadoProva: () => ({ estado: 'desconhecido' }) })
    expect(desconhecido.itens.every(i => i.representacao === 'indisponivel')).toBe(true)
  })
  it('expiração, falta de codec local e teto de rota não viram suporte', () => {
    const resultado = planejarMultimodalServidor({ ...entrada, quadroVideoDisponivel: false,
      estadoProva: () => ({ estado: 'comprovado', destino: 'deploy-1', expiraEm: agora, limites }) })
    expect(resultado.itens.every(i => i.representacao === 'indisponivel')).toBe(true)
    const pequeno = planejarMultimodalServidor({ ...entrada, quadroVideoDisponivel: false, estadoProva: () => ({ estado: 'comprovado', destino: 'deploy-1', expiraEm: agora + 30000, limites: { ...limites, itemBytes: 99 } }) })
    expect(pequeno.itens[0].motivo).toBe('limite-individual')
  })
  it('provas de rotas sintéticas com tetos individuais assimétricos não produzem lote inviável', () => {
    const plano = planejarMultimodalServidor({ ...entrada,
      itens: [{ id: 'a', formato: 'wav', bytes: 900 }, { id: 'p', formato: 'pdf', bytes: 10 }],
      fonteVisao: () => undefined,
      estadoProva: (_alvo, formato) => ({ estado: 'comprovado', destino: 'deploy-1', expiraEm: agora + 30000,
        limites: { ...limites, itemBytes: formato === 'pdf' ? 100 : 1000 } }) })
    expect(plano.itens).toMatchObject([
      { id: 'a', representacao: 'original', limites: { itemBytes: 1000 } },
      { id: 'p', representacao: 'indisponivel', motivo: 'limite-conjunto' },
    ])
  })

})
