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
  capacidadesMultimodal: { imagem: true, audio: true, video: true },
}
describe('integração pura das provas do servidor ao planejador', () => {
  it('bloqueia originais dos formatos que a rota declarou incompatíveis mesmo com prova anterior', () => {
    const plano = planejarMultimodalServidor({ ...entrada, capacidadesMultimodal: undefined,
      alvo: { ...alvo, multimodal: { imagem: false, audio: false, video: false } },
      itens: [...entrada.itens, { id: 'imagem', formato: 'png', bytes: 100 }],
      estadoProva: () => ({ estado: 'comprovado', destino: 'deploy-1', expiraEm: agora + 30_000, limites }),
    })
    expect(plano.itens.map(item => item.representacao)).toEqual(['indisponivel', 'indisponivel', 'indisponivel'])
  })

  it('pode planejar PDF ou transcrição sozinhos usando somente destino verificado, sem habilitar o original sem limite', () => {
    const base = { ...entrada, itens: [{ id: 'pdf', formato: 'pdf', bytes: 1000 }, { id: 'wav', formato: 'wav', bytes: 1000 }], fonteVisao: () => undefined,
      textosDerivados: { pdf: true, wav: true, independentes: true },
          estadoProva: (_alvo: AlvoConversa, formato: 'png' | 'wav' | 'mp4' | 'pdf') => formato === 'wav'
        ? { estado: 'comprovado' as const, destino: 'deploy-1', expiraEm: agora + 30000 } : { estado: 'desconhecido' as const } }
    const plano = planejarMultimodalServidor(base)
    expect(plano.itens).toMatchObject([{ representacao: 'texto-pdf', destino: 'deploy-1' }, { representacao: 'transcricao', destino: 'deploy-1' }])
    expect(planejarMultimodalServidor({ ...base, estadoProva: () => ({ estado: 'desconhecido' }) }).itens.every(i => i.representacao === 'indisponivel')).toBe(true)
    expect(planejarMultimodalServidor({ ...base, estadoProva: () => ({ estado: 'comprovado', destino: 'deploy-1', expiraEm: agora }) }).itens.every(i => i.representacao === 'indisponivel')).toBe(true)
  })
  it('prova visual fixa o deployment também para alternativa textual, mas não empresta alias', () => {
    const base = { ...entrada, itens: [{ id: 'pdf', formato: 'pdf', bytes: 1000 }], estadoProva: () => ({ estado: 'desconhecido' as const }),
        textosDerivados: { pdf: true, wav: false, independentes: true }, capacidadesMultimodal: { imagem: true } }
    expect(planejarMultimodalServidor(base).itens[0].representacao).toBe('indisponivel')
    const fonteVisao: EntradaPlanoServidor['fonteVisao'] = atual => ({ ...construirProvaVisao(atual, { configuracao: 'provedores-v1', api: 'openai-chat-completions-v1' }, new Date(agora - 1000).toISOString())!, destinoLiteLLM: 'deploy-1' })
    expect(planejarMultimodalServidor({ ...base, fonteVisao }).itens[0]).toMatchObject({ representacao: 'texto-pdf', destino: 'deploy-1' })
  })
  it('não renova prova visual vencida com evidência recente de outra capacidade', () => {
    const fonteVisao: EntradaPlanoServidor['fonteVisao'] = atual => {
      const fonte = construirProvaVisao(atual, { configuracao: 'provedores-v1', api: 'openai-chat-completions-v1' }, new Date(agora - 31 * 60_000).toISOString())!
      const original = fonte.prova.perfil.entradas[0]
      const outra = { ...original, chave: { ...original.chave, operacao: 'analisar-texto', modalidade: 'texto' as const, representacao: 'texto' as const },
        evidencias: original.evidencias.map(e => ({ ...e, consultadaEm: new Date(agora - 1000).toISOString() })) }
      return { ...fonte, destinoLiteLLM: 'deploy-1', prova: { ...fonte.prova, perfil: { ...fonte.prova.perfil, entradas: [outra, original] } } }
    }
    const resultado = planejarMultimodalServidor({ ...entrada, fonteVisao, estadoProva: () => ({ estado: 'desconhecido' }),
      itens: [{ id: 'pdf', formato: 'pdf', bytes: 1000 }, { id: 'img', formato: 'png', bytes: 1000 }],
        textosDerivados: { pdf: true, wav: false, independentes: true }, capacidadesMultimodal: { imagem: true } })
    expect(resultado.itens.map(i => i.representacao)).toEqual(['indisponivel', 'indisponivel'])
  })
  it('não promove identidade, destino, prazo ou restrição inválidos em prova textual independente', () => {
    const base = { ...entrada, itens: [{ id: 'pdf', formato: 'pdf', bytes: 1000 }], fonteVisao: () => undefined,
        textosDerivados: { pdf: true, wav: true, independentes: true }, capacidadesMultimodal: { imagem: true, audio: true, video: true } }
    const prova = { estado: 'comprovado' as const, destino: 'deploy-1', expiraEm: agora + 30000 }
    for (const ruim of [{ ...prova, destino: 'm' }, { ...prova, destino: '  ' }, { ...prova, destino: 'deploy?x=1' },
      { ...prova, expiraEm: agora }, { ...prova, expiraEm: agora + 25 * 60 * 60 * 1000 },
      { ...prova, restricoes: [{ medida: 'max-duracao', unidade: 'segundos', valorMaximo: 1 }] as never }]) {
      expect(planejarMultimodalServidor({ ...base, estadoProva: () => ruim }).itens[0].representacao).toBe('indisponivel')
    }
    const oficial = { ...alvo, baseUrl: 'https://api.openai.com/v1' }
    expect(planejarMultimodalServidor({ ...base, alvo: oficial, estadoProva: () => prova }).itens[0].representacao).toBe('indisponivel')
    const outraIdentidade = (atual: AlvoConversa) => ({ ...construirProvaVisao({ ...atual, apiKey: 'outra-chave' }, { configuracao: 'provedores-v1', api: 'openai-chat-completions-v1' }, new Date(agora - 1000).toISOString())!, destinoLiteLLM: 'deploy-1' })
    expect(planejarMultimodalServidor({ ...base, estadoProva: () => ({ estado: 'desconhecido' }), fonteVisao: outraIdentidade }).itens[0].representacao).toBe('indisponivel')
  })
  it('planeja texto PDF junto a original e limita a fonte, sem ler conteúdo', () => {
    const comum = { ...entrada, fonteVisao: () => undefined, textosDerivados: { pdf: true, wav: false },
        estadoProva: (_alvo: AlvoConversa, formato: 'png' | 'wav' | 'mp4' | 'pdf') => formato === 'wav'
        ? { estado: 'comprovado' as const, destino: 'deploy-1', expiraEm: agora + 30000, limites: { itemBytes: 4 * 1024 * 1024, totalBytes: 6 * 1024 * 1024, quantidade: 2, corpoBytes: 9 * 1024 * 1024 } }
        : { estado: 'desconhecido' as const },
        itens: [{ id: 'wav', formato: 'wav', bytes: 1000 }, { id: 'pdf', formato: 'pdf', bytes: 4000 }], capacidadesMultimodal: { imagem: true, audio: true, video: true } }
    const plano = planejarMultimodalServidor(comum)
    expect(plano.itens).toMatchObject([{ representacao: 'original', destino: 'deploy-1' }, { representacao: 'texto-pdf', destino: 'deploy-1', perdas: expect.arrayContaining(['ocr-indisponivel']) }])
    expect(planejarMultimodalServidor({ ...comum, itens: [...comum.itens].reverse() }).itens.map(i => i.representacao)).toEqual(['texto-pdf', 'original'])
    expect(planejarMultimodalServidor({ ...comum, itens: [comum.itens[0], { ...comum.itens[1], bytes: 8 * 1024 * 1024 + 1 }] }).itens[1].representacao).toBe('indisponivel')
    expect(planejarMultimodalServidor({ ...comum, textosDerivados: { pdf: false, wav: false } }).itens[1].representacao).toBe('indisponivel')
    expect(planejarMultimodalServidor({ ...comum, estadoProva: () => ({ estado: 'desconhecido' }) }).itens.every(i => i.representacao === 'indisponivel')).toBe(true)
  })
  it('não usa prova vencida, ancoragem não elegível ou limite nativo ausente para autorizar texto derivado', () => {
    const pedido = { ...entrada, fonteVisao: () => undefined, textosDerivados: { pdf: true, wav: true },
        itens: [{ id: 'pdf', formato: 'pdf', bytes: 100 }, { id: 'wav', formato: 'wav', bytes: 100 }], capacidadesMultimodal: { imagem: true, audio: true, video: true } }
    const prova = { estado: 'comprovado' as const, destino: 'deploy-1', expiraEm: agora + 30000,
      limites: { itemBytes: 4 * 1024 * 1024, totalBytes: 6 * 1024 * 1024, quantidade: 2, corpoBytes: 9 * 1024 * 1024 } }
    for (const ruim of [{ ...prova, expiraEm: agora }, { ...prova, limites: undefined },
      { ...prova, restricoes: [{ medida: 'max-bytes' as const, unidade: 'bytes' as const, valorMaximo: 1 }] }]) {
      const resultado = planejarMultimodalServidor({ ...pedido, estadoProva: () => ruim })
      expect(resultado.itens.every(i => i.representacao === 'indisponivel')).toBe(true)
    }
    const valido = planejarMultimodalServidor({ ...pedido, estadoProva: (_a, formato) => formato === 'pdf' ? prova : { estado: 'desconhecido' } })
    expect(valido.itens).toMatchObject([{ representacao: 'original' }, { representacao: 'transcricao', perdas: expect.arrayContaining(['transcricao-pode-conter-erros']) }])
    const indisponivel = planejarMultimodalServidor({ ...pedido, textosDerivados: { pdf: true, wav: false }, estadoProva: (_a, formato) => formato === 'pdf' ? prova : { estado: 'desconhecido' } })
    expect(indisponivel.itens[1].representacao).toBe('indisponivel')
  })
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
  it('preserva o teto individual de cada formato no mesmo lote', () => {
    const plano = planejarMultimodalServidor({ ...entrada,
      itens: [{ id: 'a', formato: 'wav', bytes: 900 }, { id: 'p', formato: 'pdf', bytes: 10 }],
      fonteVisao: () => undefined,
      estadoProva: (_alvo, formato) => ({ estado: 'comprovado', destino: 'deploy-1', expiraEm: agora + 30000,
        limites: { ...limites, itemBytes: formato === 'pdf' ? 100 : 1000 } }) })
    expect(plano.itens).toMatchObject([
      { id: 'a', representacao: 'original', limites: { itemBytes: 1000 } },
      { id: 'p', representacao: 'original', limites: { itemBytes: 100 } },
    ])
  })

  it('não descarta restrições autenticadas de duração e de bytes por formato', () => {
      const prova = (_alvo: AlvoConversa, formato: 'png' | 'wav' | 'mp4' | 'pdf') => ({ estado: 'comprovado' as const, destino: 'deploy-1', expiraEm: agora + 30000, limites,
      restricoes: formato === 'mp4' ? [{ medida: 'max-duracao' as const, unidade: 'ms' as const, valorMaximo: 1000 }] : [{ medida: 'max-bytes' as const, unidade: 'bytes' as const, valorMaximo: 50 }] })
    const resultado = planejarMultimodalServidor({ ...entrada, fonteVisao: () => undefined, estadoProva: prova })
    expect(resultado.itens).toMatchObject([{ motivo: 'medida-desconhecida', representacao: 'indisponivel' }, { motivo: 'limite-individual', representacao: 'indisponivel' }])
    const medido = planejarMultimodalServidor({ ...entrada, fonteVisao: () => undefined, estadoProva: prova,
      itens: [{ id: 'curto', formato: 'mp4', bytes: 100, medidasRepresentacao: { original: [{ medida: 'max-duracao', valor: 1000 }] } },
        { id: 'longo', formato: 'mp4', bytes: 100, medidasRepresentacao: { original: [{ medida: 'max-duracao', valor: 1001 }] } }] })
    expect(medido.itens).toMatchObject([{ representacao: 'original' }, { representacao: 'indisponivel', motivo: 'limite-individual' }])
  })
  it('propõe WAV sem abrir a mídia quando o limite superior cabe na rota', () => {
    const plano = planejarMultimodalServidor({ ...entrada, fonteVisao: () => undefined,
      itens: [{ id: 'cabe', formato: 'wav', bytes: 844 }, { id: 'incerto', formato: 'wav', bytes: 845 }],
      estadoProva: (_alvo, formato) => formato === 'wav' ? { estado: 'comprovado', destino: 'deploy-1', expiraEm: agora + 30000, limites,
        restricoes: [{ medida: 'max-duracao', unidade: 'ms', valorMaximo: 100 }] } : { estado: 'desconhecido' } })
    expect(plano.itens).toMatchObject([{ id: 'cabe', representacao: 'original' },
      { id: 'incerto', representacao: 'indisponivel', motivo: 'medida-desconhecida' }])
  })
  it('recusa restrição inválida em vez de apagá-la, e respeita zero', () => {
    const restricaoInvalida = { medida: 'max-duracao', unidade: 'segundos', valorMaximo: 1 } as never
    const invalido = planejarMultimodalServidor({ ...entrada, fonteVisao: () => undefined,
      estadoProva: () => ({ estado: 'comprovado', destino: 'deploy-1', expiraEm: agora + 30000, limites, restricoes: [restricaoInvalida] }) })
    expect(invalido.itens.every(i => i.representacao === 'indisponivel')).toBe(true)
    const zero = planejarMultimodalServidor({ ...entrada, fonteVisao: () => undefined,
      estadoProva: () => ({ estado: 'comprovado', destino: 'deploy-1', expiraEm: agora + 30000, limites, restricoes: [{ medida: 'max-bytes', unidade: 'bytes', valorMaximo: 0 }] }) })
    expect(zero.itens.every(i => i.motivo === 'limite-individual')).toBe(true)
  })
  it('usa quadro apenas como alternativa separada quando duração do original é desconhecida', () => {
    const plano = planejarMultimodalServidor({ ...entrada,
      estadoProva: (_a, formato) => formato === 'mp4' ? { estado: 'comprovado', destino: 'deploy-1', expiraEm: agora + 30000, limites,
        restricoes: [{ medida: 'max-duracao', unidade: 'ms', valorMaximo: 1000 }] } : { estado: 'desconhecido' } })
    expect(plano.itens[0]).toMatchObject({ representacao: 'quadro', perdas: expect.arrayContaining(['audio-nao-avaliado']) })
  })
  it.each([null, {}, [null], Array(33).fill({ medida: 'max-bytes', unidade: 'bytes', valorMaximo: 1000 })])('não aceita lista de restrições inválida: %s', invalida => {
    const plano = planejarMultimodalServidor({ ...entrada, fonteVisao: () => undefined,
      estadoProva: () => ({ estado: 'comprovado', destino: 'deploy-1', expiraEm: agora + 30000, limites, restricoes: invalida as never }) })
    expect(plano.itens.every(i => i.representacao === 'indisponivel')).toBe(true)
  })
  it('aplica caracteres medidos por item e recusa ausência ou excesso', () => {
    const plano = planejarMultimodalServidor({ ...entrada, fonteVisao: () => undefined,
      itens: [{ id: 'sem', formato: 'pdf', bytes: 100 },
        { id: 'ok', formato: 'pdf', bytes: 100, medidasRepresentacao: { original: [{ medida: 'max-caracteres', valor: 200 }] } },
        { id: 'grande', formato: 'pdf', bytes: 100, medidasRepresentacao: { original: [{ medida: 'max-caracteres', valor: 201 }] } }],
      estadoProva: (_a, formato) => formato === 'pdf' ? { estado: 'comprovado', destino: 'deploy-1', expiraEm: agora + 30000, limites,
        restricoes: [{ medida: 'max-caracteres', unidade: 'caracteres', valorMaximo: 200 }] } : { estado: 'desconhecido' } })
    expect(plano.itens).toMatchObject([{ motivo: 'medida-desconhecida' }, { representacao: 'original' }, { motivo: 'limite-individual' }])
  })

})
