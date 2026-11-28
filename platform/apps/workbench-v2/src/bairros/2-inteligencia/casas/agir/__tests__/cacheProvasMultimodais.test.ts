import { describe, expect, it, vi } from 'vitest'
import { CacheProvasMultimodais, type ChaveProvaMultimodal, type ResultadoSondaMultimodal } from '../server/cacheProvasMultimodais'

const chave: ChaveProvaMultimodal = {
  alvo: { providerId: 'p', modelId: 'm', endpointIdentity: 'endpoint-opaco', protocolo: 'openai-chat', apiRevision: 'api', configRevision: 'cfg', adapterRevision: 'adapter' },
  operacao: 'analisar', modalidade: 'video', representacao: 'inline-base64', formato: 'mp4', destino: 'deployment-1',
}
const sucesso = async (): Promise<ResultadoSondaMultimodal> => ({ estado: 'comprovado', audioVideo: 'desconhecido' })

describe('cache de provas multimodais isolado por combinação efetiva', () => {
  it('compartilha uma sonda simultânea e reusa o resultado até o prazo exato', async () => {
    let agora = 1000
    const cache = new CacheProvasMultimodais(() => agora)
    let concluir!: (resultado: ResultadoSondaMultimodal) => void
    const sonda = vi.fn(() => new Promise<ResultadoSondaMultimodal>(resolve => { concluir = resolve }))
    const a = cache.verificar(chave, sonda), b = cache.verificar(chave, sonda)
    await Promise.resolve()
    expect(sonda).toHaveBeenCalledTimes(1)
    concluir({ estado: 'comprovado', audioVideo: 'desconhecido' })
    expect(await a).toEqual(await b)
    expect(cache.obter(chave)).toEqual({ estado: 'comprovado', audioVideo: 'desconhecido', consultadaEm: 1000, expiraEm: 1801000 })
    agora = 1800999
    expect(cache.obter(chave)?.estado).toBe('comprovado')
    agora++
    expect(cache.obter(chave)).toBeUndefined()
  })
  it('não compartilha prova entre formato, operação, transporte, destino ou revisão', async () => {
    const cache = new CacheProvasMultimodais(() => 1000)
    await cache.verificar(chave, sucesso)
    const diferentes: ChaveProvaMultimodal[] = [
      { ...chave, formato: 'wav' }, { ...chave, operacao: 'transcrever' }, { ...chave, modalidade: 'audio' },
      { ...chave, representacao: 'bytes' }, { ...chave, destino: 'deployment-2' },
      ...(['providerId', 'modelId', 'endpointIdentity', 'protocolo', 'apiRevision', 'configRevision', 'adapterRevision'] as const)
        .map(campo => ({ ...chave, alvo: { ...chave.alvo, [campo]: 'mudou' } })),
    ]
    for (const diferente of diferentes) expect(cache.obter(diferente)).toBeUndefined()
  })
  it('reverificação inconclusiva apaga prova velha; rejeição conclusiva é distinta', async () => {
    const cache = new CacheProvasMultimodais(() => 1000)
    await cache.verificar(chave, sucesso)
    expect(await cache.verificar(chave, async () => { throw new Error('rede') })).toEqual({ estado: 'desconhecido' })
    expect(cache.obter(chave)).toBeUndefined()
    await cache.verificar(chave, async () => ({ estado: 'incompativel' }))
    expect(cache.obter(chave)?.estado).toBe('incompativel')
    cache.invalidar(chave)
    expect(cache.obter(chave)).toBeUndefined()
  })
  it('invalidar durante a sonda impede a publicação tardia e não cria sonda paralela', async () => {
    const cache = new CacheProvasMultimodais(() => 1000)
    let concluir!: (resultado: ResultadoSondaMultimodal) => void
    const sonda = vi.fn(() => new Promise<ResultadoSondaMultimodal>(resolve => { concluir = resolve }))
    const pendente = cache.verificar(chave, sonda)
    await Promise.resolve()
    cache.invalidar(chave)
    const paralela = cache.verificar(chave, sonda)
    expect(sonda).toHaveBeenCalledTimes(1)
    concluir({ estado: 'comprovado' })
    expect(await pendente).toEqual({ estado: 'desconhecido' })
    expect(await paralela).toEqual({ estado: 'desconhecido' })
    expect(cache.obter(chave)).toBeUndefined()
    await cache.verificar(chave, sucesso)
    expect(cache.obter(chave)?.estado).toBe('comprovado')
  })
  it('pool é conjunto canônico, mas composição e destino devem ser comprovados', async () => {
    const cache = new CacheProvasMultimodais(() => 1000)
    const pool = { ...chave, alvo: { ...chave.alvo, pool: { revisao: '1', destinos: ['deployment-1', 'deployment-2'] } } }
    await cache.verificar(pool, sucesso)
    expect(cache.obter({ ...pool, alvo: { ...pool.alvo, pool: { ...pool.alvo.pool, destinos: ['deployment-2', 'deployment-1'] } } })?.estado).toBe('comprovado')
    expect(cache.obter({ ...pool, alvo: { ...pool.alvo, pool: { ...pool.alvo.pool, revisao: '2' } } })).toBeUndefined()
    expect(() => cache.obter({ ...pool, destino: 'estranho' })).toThrow()
  })
  it('rejeita relógio regressivo e limita a quantidade de provas', async () => {
    let agora = 1000
    const cache = new CacheProvasMultimodais(() => agora, 1)
    await cache.verificar(chave, sucesso)
    agora = 999
    expect(cache.obter(chave)).toBeUndefined()
    agora = 1000
    await cache.verificar(chave, sucesso)
    const outra = { ...chave, formato: 'webm' }
    await cache.verificar(outra, sucesso)
    expect(cache.obter(chave)).toBeUndefined()
    expect(cache.obter(outra)?.estado).toBe('comprovado')
  })
})
