import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ChatMessage } from '../../types'
import { escolherFonteAnteriorPublicada, fontesAnterioresParaRetomada, escolherOriginaisPublicados, escolherReenvioOriginais, haOriginaisNoPlanoPublicado, indicesOriginaisPlanejados, podeRetomarOriginais } from './reenvioOriginais'

const pedir = vi.hoisted(() => vi.fn())
vi.mock('../../shell/portaDialogos', () => ({ portaDialogos: () => ({ pedir }) }))
const tarefa: ChatMessage = { id: 'tarefa', role: 'user', content: 'Analise o áudio anterior', time: '', resultadosOriginais: [{
  runId: 'run', estado: 'envio-possivel', fontes: [{ messageId: 'origem', artifactId: 'arquivo', nome: 'som.wav', formato: 'wav' }],
}] }
const resumo = { proposta: 'proposta-1', texto: tarefa.content, providerId: 'provedor', modelId: 'modelo', destino: 'deployment-fixo', itens: [
  { nome: 'som.wav', bytes: 42, formato: 'wav', representacao: 'original', perdas: [], observacoes: [] },
] }
const selecao = { tipo: 'explicita' as const, providerId: 'provedor', modelId: 'modelo' }
const entrada = () => ({ sessionId: 'sessao', chatId: 'chat', tarefa, selecao, contextoAtual: () => true })
const resposta = (corpo: unknown, ok = true) => ({ ok, json: async () => corpo }) as Response

beforeEach(() => { pedir.mockReset() })
afterEach(() => { vi.unstubAllGlobals() })
it('confirma a imagem em PNG e o original com a mesma decisão para um destino comum', async () => {
  const fontes = [{ messageId: 'tarefa', artifactId: 'arquivo' }, { messageId: 'tarefa', artifactId: 'imagem' }]
  const plano = { itens: [
    { id: 'arquivo', messageId: 'tarefa', estado: 'comprovado', representacao: 'original', destino: resumo.destino },
    { id: 'imagem', messageId: 'tarefa', estado: 'comprovado', representacao: 'imagem-preparada', destino: resumo.destino },
  ] }
  const referencias = fontes.map(({ artifactId, messageId }) => ({ id: artifactId, messageId }))
  expect(indicesOriginaisPlanejados(plano, referencias)).toEqual([0, 1])
  expect(indicesOriginaisPlanejados({ itens: [plano.itens[0], { ...plano.itens[1], destino: 'outro' }] }, referencias)).toEqual([0])
  vi.stubGlobal('fetch', vi.fn(async () => resposta({ ...resumo, itens: [...resumo.itens, {
    nome: 'foto.webp', bytes: 800, formato: 'webp', representacao: 'imagem-preparada', perdas: ['imagem-pode-ser-convertida-ou-reduzida'], observacoes: [],
  }] })))
  pedir.mockResolvedValue('cancelar')
  expect(await escolherOriginaisPublicados({ ...entrada(), fontes })).toBeNull()
  expect(pedir.mock.calls[0][0].detalhe).toContain('foto.webp — WEBP, 800 bytes; representação: imagem PNG')
  expect(pedir.mock.calls[0][0].detalhe).toContain('som.wav — WAV, 42 bytes; representação: original')
  expect(pedir.mock.calls[0][0].detalhe).toContain('Os limites de imagem aplicados são locais.')
  pedir.mockResolvedValue('reenviar')
  expect(await escolherOriginaisPublicados({ ...entrada(), fontes })).toEqual({ proposta: resumo.proposta })
})
it('seleciona texto derivado isolado e mantém visão isolada fora da proposta', async () => {
  const fonte = [{ id: 'arquivo', messageId: 'tarefa' }]
  const texto = { id: 'arquivo', messageId: 'tarefa', estado: 'comprovado', representacao: 'texto-pdf', destino: 'deploy' }
  expect(indicesOriginaisPlanejados({ itens: [texto] }, fonte)).toEqual([0])
  expect(indicesOriginaisPlanejados({ itens: [{ ...texto, destino: '' }] }, fonte)).toEqual([])
  expect(indicesOriginaisPlanejados({ itens: [{ ...texto, representacao: 'imagem-preparada' }] }, fonte)).toEqual([])
  vi.stubGlobal('fetch', vi.fn(async () => resposta({ ...resumo, itens: [{ nome: 'texto.pdf', bytes: 800, formato: 'pdf', representacao: 'texto-pdf', perdas: ['ocr-indisponivel'], observacoes: [] }] })))
  pedir.mockResolvedValue('cancelar')
  expect(await escolherOriginaisPublicados({ ...entrada(), fontes: [{ messageId: 'tarefa', artifactId: 'arquivo' }] })).toBeNull()
  expect(pedir.mock.calls[0][0].detalhe).toContain('original não será enviado')
  pedir.mockResolvedValue('reenviar')
  expect(await escolherOriginaisPublicados({ ...entrada(), fontes: [{ messageId: 'tarefa', artifactId: 'arquivo' }] })).toEqual({ proposta: resumo.proposta })
})
it.each([['texto-pdf', 'pdf', 'texto extraído', 'sem OCR'], ['transcricao', 'wav', 'transcrição', 'erros']] as const)('explica %s e a ausência do original no lote', async (representacao, formato, detalhe, perda) => {
  const fontes = [{ messageId: 'tarefa', artifactId: 'arquivo' }, { messageId: 'tarefa', artifactId: 'derivado' }]
  const plano = { itens: [
    { id: 'arquivo', messageId: 'tarefa', estado: 'comprovado', representacao: 'original', destino: resumo.destino },
    { id: 'derivado', messageId: 'tarefa', estado: 'comprovado', representacao, destino: resumo.destino },
  ] }
  const referencias = fontes.map(({ artifactId, messageId }) => ({ id: artifactId, messageId }))
  expect(indicesOriginaisPlanejados(plano, referencias)).toEqual([0, 1])
  expect(indicesOriginaisPlanejados({ itens: [plano.itens[0], { ...plano.itens[1], destino: 'outro' }] }, referencias)).toEqual([0])
  vi.stubGlobal('fetch', vi.fn(async () => resposta({ ...resumo, itens: [...resumo.itens, { nome: `fonte.${formato}`, bytes: 800, formato, representacao, perdas: ['perda'], observacoes: [] }] })))
  pedir.mockResolvedValue('cancelar')
  expect(await escolherOriginaisPublicados({ ...entrada(), fontes })).toBeNull()
  expect(pedir.mock.calls[0][0].detalhe).toContain(detalhe)
  expect(pedir.mock.calls[0][0].detalhe).toContain(perda)
  expect(pedir.mock.calls[0][0].detalhe).toContain('original não será enviado')
  expect(pedir.mock.calls[0][0].detalhe).toContain('limites de texto aplicados são locais')
  pedir.mockResolvedValue('reenviar')
  expect(await escolherOriginaisPublicados({ ...entrada(), fontes })).toEqual({ proposta: resumo.proposta })
})
it('inclui quadro no lote e informa que vídeo completo e áudio não serão enviados', async () => {
  const fontes = [{ messageId: 'tarefa', artifactId: 'arquivo' }, { messageId: 'tarefa', artifactId: 'video' }]
  const plano = { itens: [
    { id: 'arquivo', messageId: 'tarefa', estado: 'comprovado', representacao: 'original', destino: resumo.destino },
    { id: 'video', messageId: 'tarefa', estado: 'comprovado', representacao: 'quadro', destino: resumo.destino },
  ] }
  expect(indicesOriginaisPlanejados(plano, fontes.map(({ artifactId, messageId }) => ({ id: artifactId, messageId })))).toEqual([0, 1])
  vi.stubGlobal('fetch', vi.fn(async () => resposta({ ...resumo, itens: [...resumo.itens, {
    nome: 'video.mp4', bytes: 800, formato: 'mp4', representacao: 'quadro', perdas: ['sem-audio', 'sem-trechos-nao-amostrados'], observacoes: [],
  }] })))
  pedir.mockResolvedValue('cancelar')
  expect(await escolherOriginaisPublicados({ ...entrada(), fontes })).toBeNull()
  expect(pedir.mock.calls[0][0].detalhe).toContain('quadro selecionado próximo à metade')
  expect(pedir.mock.calls[0][0].detalhe).toContain('áudio')
  expect(pedir.mock.calls[0][0].detalhe).toContain('sem-audio')
  pedir.mockResolvedValue('reenviar')
  expect(await escolherOriginaisPublicados({ ...entrada(), fontes })).toEqual({ proposta: resumo.proposta })
})
describe('retomada de tarefa sem resposta', () => {
  const anexo = { id: 'a', name: 'som.wav', kind: 'local' as const, artifactId: 'arquivo', estado: 'pronto' as const, envioModelo: 'excluido-sem-codec' as const }
  const semRecibo: ChatMessage = { id: 'tarefa', role: 'user', content: 'Analise.', time: '', attachments: [anexo] }
  it('permite cópia pronta com tarefa e recusa referências, itens sem identidade, outros formatos e lotes grandes', () => {
    expect(podeRetomarOriginais(semRecibo)).toBe(true)
    expect(podeRetomarOriginais({ ...semRecibo, content: ' ' })).toBe(false)
    expect(podeRetomarOriginais({ ...semRecibo, role: 'assistant' })).toBe(false)
    expect(podeRetomarOriginais({ ...semRecibo, attachments: [{ ...anexo, mode: 'reference' }] })).toBe(false)
    expect(podeRetomarOriginais({ ...semRecibo, attachments: [{ ...anexo, artifactId: undefined }] })).toBe(false)
    expect(podeRetomarOriginais({ ...semRecibo, attachments: [{ ...anexo, name: 'outro.zip' }] })).toBe(false)
    expect(podeRetomarOriginais({ ...semRecibo, attachments: [anexo, anexo, anexo] })).toBe(false)
  })
  it('permite retomar o último recibo de fonte anterior sem anexo próprio', () => {
    expect(podeRetomarOriginais(tarefa)).toBe(true)
    expect(podeRetomarOriginais({ ...tarefa, content: 'Aguarde instruções.' })).toBe(true)
    expect(podeRetomarOriginais({ ...tarefa, resultadosOriginais: [{ ...tarefa.resultadosOriginais![0], fontes: [] }] })).toBe(false)
    expect(podeRetomarOriginais({ ...tarefa, resultadosOriginais: [{ ...tarefa.resultadosOriginais![0], fontes: [{ ...tarefa.resultadosOriginais![0].fontes[0], artifactId: '../outro' }] }] })).toBe(false)
  })
  it('não promete que visão legada enviada ou incerta era um original não enviado', () => {
    expect(podeRetomarOriginais({ ...semRecibo, attachments: [{ ...anexo, envioModelo: 'pendente' }] })).toBe(false)
    expect(podeRetomarOriginais({ ...semRecibo, attachments: [{ ...anexo, envioModelo: 'enviado' }] })).toBe(false)
    expect(podeRetomarOriginais({ ...semRecibo, attachments: [{ ...anexo, envioModelo: 'pendente' }], resultadosOriginais: tarefa.resultadosOriginais })).toBe(true)
  })
})

describe('fonte anterior selecionada explicitamente', () => {
  const anexo = { id: 'a', name: 'som.wav', kind: 'local' as const, artifactId: 'arquivo', estado: 'pronto' as const }
  const mensagens: ChatMessage[] = [
    { id: 'origem', role: 'user', content: 'Aguarde.', time: '10:00', attachments: [anexo] },
    { id: 'resposta', role: 'assistant', content: 'Guardado.', time: '10:01' },
    { id: 'nova', role: 'user', content: 'Analise o áudio anterior.', time: '10:02' },
  ]
  it('lista só cópias anteriores válidas e somente para última tarefa sem resposta', () => {
    expect(fontesAnterioresParaRetomada(mensagens)).toMatchObject([{ messageId: 'origem', artifactId: 'arquivo', nome: 'som.wav' }])
    expect(fontesAnterioresParaRetomada([...mensagens, { id: 'r', role: 'assistant', content: 'Feito', time: '' }])).toEqual([])
    expect(fontesAnterioresParaRetomada([...mensagens.slice(0, 2), { ...mensagens[2], content: 'Aguarde instruções.' }])).toEqual(fontesAnterioresParaRetomada(mensagens))
    expect(fontesAnterioresParaRetomada([{ ...mensagens[0], attachments: [{ ...anexo, mode: 'reference' }] }, ...mensagens.slice(1)])).toEqual([])
    expect(fontesAnterioresParaRetomada([...mensagens.slice(0, 2), { ...mensagens[2], attachments: [anexo] }])).toEqual([])
    expect(fontesAnterioresParaRetomada([{ ...mensagens[0], attachments: [{ ...anexo, estado: 'falhou' }] }, ...mensagens.slice(1)])).toEqual([])
  })
  it('seleciona uma fonte sem consultar rede; rejeita fuga e mudança de contexto', async () => {
    const fontes = fontesAnterioresParaRetomada(mensagens), fetcher = vi.fn(); vi.stubGlobal('fetch', fetcher)
    pedir.mockResolvedValueOnce('fonte-0')
    expect(await escolherFonteAnteriorPublicada(fontes, () => true)).toEqual({ messageId: 'origem', artifactId: 'arquivo' })
    expect(pedir.mock.calls[0][0].detalhe).toContain('não autoriza')
    expect(fetcher).not.toHaveBeenCalled()
    pedir.mockResolvedValueOnce(null)
    expect(await escolherFonteAnteriorPublicada(fontes, () => true)).toBeNull()
    let atual = true
    pedir.mockImplementationOnce(async () => { atual = false; return 'fonte-0' })
    expect(await escolherFonteAnteriorPublicada(fontes, () => atual)).toBeNull()
    expect(fetcher).not.toHaveBeenCalled()
  })
  it('restringe lista às oito fontes recentes sem reabrir uma mensagem respondida', () => {
    const origens = Array.from({ length: 10 }, (_, i): ChatMessage => ({ id: `m${i}`, role: 'user', content: 'salvar', time: '', attachments: [{ ...anexo, artifactId: `a${i}`, name: `som${i}.wav` }] }))
    const lista = fontesAnterioresParaRetomada([...origens, mensagens[2]])
    expect(lista).toHaveLength(8)
    expect(lista[0].artifactId).toBe('a9')
    expect(lista.at(-1)?.artifactId).toBe('a2')
  })
})

describe('reenvio de originais já registrados', () => {
  it('apresenta destino, representação e efeito incerto; só confirmação explícita devolve a proposta', async () => {
    const fetcher = vi.fn(async () => resposta(resumo)); vi.stubGlobal('fetch', fetcher)
    pedir.mockResolvedValue('reenviar')
    expect(await escolherReenvioOriginais(entrada())).toEqual({ proposta: 'proposta-1' })
    expect(fetcher).toHaveBeenCalledOnce()
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('/api/agir/proposta-originais')
    expect(JSON.parse(String(init.body))).toEqual({ sessionId: 'sessao', chatId: 'chat', tarefaMessageId: 'tarefa', texto: tarefa.content, modelSelection: selecao,
      itens: [{ messageId: 'origem', artifactId: 'arquivo' }] })
    expect(pedir.mock.calls[0][0].detalhe).toContain('pode ter sido transmitido')
    expect(pedir.mock.calls[0][0].detalhe).toContain('provedor / modelo; rota: deployment-fixo')
    expect(pedir.mock.calls[0][0].detalhe).toContain('som.wav — WAV, 42 bytes; representação: original')
    expect(pedir.mock.calls[0][0].botoes[0]).toMatchObject({ id: 'cancelar', variacao: 'primario' })
  })
  it.each(['cancelar', null])('recusa ou fuga %s não retorna autorização', async escolha => {
    vi.stubGlobal('fetch', vi.fn(async () => resposta(resumo))); pedir.mockResolvedValue(escolha)
    expect(await escolherReenvioOriginais(entrada())).toBeNull()
  })
  it('continuação somente texto exige escolha expressa mesmo com proposta disponível', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => resposta(resumo))); pedir.mockResolvedValue('texto')
    expect(await escolherReenvioOriginais(entrada())).toBe('somente-texto')
  })
  it.each([undefined, { ...resumo, texto: 'alterado' }, { ...resumo, itens: [] }, { ...resumo, itens: [{ ...resumo.itens[0], representacao: 'quadro' }] }])('proposta ausente ou inválida não é enviada nem aceita (%s)', async corpo => {
    vi.stubGlobal('fetch', vi.fn(async () => resposta(corpo))); pedir.mockResolvedValue('reenviar')
    expect(await escolherReenvioOriginais(entrada())).toBeNull()
    expect(pedir.mock.calls[0][0].testId).toBe('originais-reenvio-indisponivel')
  })
  it('permite texto após falha de rede somente com escolha explícita', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('offline') })); pedir.mockResolvedValue('texto')
    expect(await escolherReenvioOriginais(entrada())).toBe('somente-texto')
    expect(pedir.mock.calls[0][0].detalhe).toContain('Nenhum arquivo será enviado')
  })
  it('retomada com recibo pode oferecer somente a ferramenta mediante escolha explícita', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => resposta(undefined, false)))
    pedir.mockResolvedValue('inspecao')
    expect(await escolherReenvioOriginais({ ...entrada(), permitirInspecao: true })).toBe('inspecao-mediada')
    expect(pedir.mock.calls[0][0].detalhe).toContain('confirmação de cada leitura ou envio')
    expect(pedir.mock.calls[0][0].botoes).toContainEqual(expect.objectContaining({ id: 'inspecao' }))
    pedir.mockClear()
    expect(await escolherReenvioOriginais(entrada())).toBeNull()
    expect(pedir.mock.calls[0][0].botoes).not.toContainEqual(expect.objectContaining({ id: 'inspecao' }))
  })
  it('retomada sem recibo não autoriza ferramenta se o contexto mudar durante a escolha', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => resposta(undefined, false)))
    let atual = true
    pedir.mockImplementation(async () => { atual = false; return 'inspecao' })
    expect(await escolherOriginaisPublicados({ ...entrada(), fontes: [{ messageId: 'tarefa', artifactId: 'arquivo' }], planejarPublicados: true,
      permitirInspecao: true, contextoAtual: () => atual })).toBeNull()
  })
  it('cancelamento por contexto alterado antes ou depois do diálogo impede reenvio', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => resposta(resumo)))
    let atual = true
    pedir.mockImplementation(async () => { atual = false; return 'reenviar' })
    expect(await escolherReenvioOriginais({ ...entrada(), contextoAtual: () => atual })).toBeNull()
    pedir.mockClear()
    expect(await escolherReenvioOriginais({ ...entrada(), contextoAtual: () => false })).toBeNull()
    expect(pedir).not.toHaveBeenCalled()
  })
  it('sem recibo ou com fontes duplicadas não consulta o servidor', async () => {
    const fetcher = vi.fn(); vi.stubGlobal('fetch', fetcher)
    expect(await escolherReenvioOriginais({ ...entrada(), tarefa: { ...tarefa, resultadosOriginais: [] } })).toBeNull()
    const recibo = tarefa.resultadosOriginais![0]
    expect(await escolherReenvioOriginais({ ...entrada(), tarefa: { ...tarefa, resultadosOriginais: [{ ...recibo, fontes: [recibo.fontes[0], recibo.fontes[0]] }] } })).toBeNull()
    expect(fetcher).not.toHaveBeenCalled()
  })
  it('inclui aviso independente sobre áudio do MP4 e perdas informadas pelo servidor', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => resposta({ ...resumo, itens: [{ ...resumo.itens[0], nome: 'filme.mp4', formato: 'mp4', perdas: ['detalhe'], observacoes: ['A compreensão do áudio não foi comprovada.'] }] })))
    pedir.mockResolvedValue('reenviar')
    await escolherReenvioOriginais(entrada())
    expect(pedir.mock.calls[0][0].detalhe).toContain('Perdas: detalhe')
    expect(pedir.mock.calls[0][0].detalhe).toContain('A compreensão do áudio não foi comprovada.')
  })
})


describe('prévia de prioridade em retomada mista', () => {
  const entrada = { sessionId: 'sessao', chatId: 'chat', tarefa, selecao: { tipo: 'auto' as const }, fontes: [{ messageId: 'tarefa', artifactId: 'arquivo' }] }
  it('prioriza texto derivado comprovado sobre rota visual na retomada', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ itens: [{ id: 'arquivo', messageId: 'tarefa', estado: 'comprovado', representacao: 'texto-pdf', destino: 'deploy' }] })))
    expect(await haOriginaisNoPlanoPublicado(entrada)).toBe(true)
  })
  it('detecta original comprovado e distingue alternativa visual da falha de prévia', async () => {
    const item = { id: 'arquivo', messageId: 'tarefa', estado: 'comprovado', representacao: 'original', destino: 'deploy' }
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(Response.json({ itens: [item] }))
      .mockResolvedValueOnce(Response.json({ itens: [{ ...item, representacao: 'quadro' }] }))
      .mockResolvedValueOnce(Response.json({ itens: [{ ...item, id: 'alheio' }] }))
      .mockResolvedValueOnce(Response.json({ itens: [{ ...item, destino: '' }] }))
      .mockResolvedValueOnce(new Response(null, { status: 503 })))
    expect(await haOriginaisNoPlanoPublicado(entrada)).toBe(true)
    expect(await haOriginaisNoPlanoPublicado(entrada)).toBe(false)
    expect(await haOriginaisNoPlanoPublicado(entrada)).toBeUndefined()
    expect(await haOriginaisNoPlanoPublicado(entrada)).toBeUndefined()
    expect(await haOriginaisNoPlanoPublicado(entrada)).toBeUndefined()
  })
})
