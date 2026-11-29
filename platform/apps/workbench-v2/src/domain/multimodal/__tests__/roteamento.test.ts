import { describe, expect, it } from 'vitest'
import type { ChaveCapacidade, IdentidadeAlvoMultimodal } from '../contrato'
import { planejarRoteamento, type CandidatoRota, type ItemRoteamento } from '../roteamento'

const alvo: IdentidadeAlvoMultimodal = { providerId: 'p', modelId: 'm', protocolo: 'openai-chat', endpointIdentity: 'endpoint-opaco', apiRevision: 'api-1', configRevision: 'cfg-1', adapterRevision: 'adapter-1' }
const agora = Date.parse('2026-11-27T12:00:00Z')
const chave = (modalidade: ChaveCapacidade['modalidade']): ChaveCapacidade => ({ operacao: `analisar-${modalidade}`, direcao: 'entrada', modalidade, representacao: 'inline-base64' })
function candidato(formato: string, modalidade: ChaveCapacidade['modalidade'], representacao: CandidatoRota['representacao'] = 'original'): CandidatoRota {
  const k = chave(modalidade)
  const formatoTransporte = representacao === 'quadro' ? 'png' : formato
  return { formato, representacao, formatoTransporte, ...(representacao !== 'original' && { bytesRepresentacao: 512 }), vinculo: { formatoFonte: formato, formatoTransporte, representacao, destino: 'deploy-1', operacao: k.operacao, modalidade: k.modalidade, transporte: k.representacao }, capacidade: {
    alvo, pedido: k, codec: { chave: k, implementado: true },
    perfil: { alvo, entradas: [{ chave: k, evidencias: [{ alvo, estado: 'suportada', origem: 'teste-do-adaptador', revisao: 'api-1', consultadaEm: new Date(agora - 1000).toISOString() }] }] },
  }, expiraEm: agora + 60000, destino: 'deploy-1', fixacaoComprovada: true, limites: { itemBytes: 4 * 1024 * 1024, totalBytes: 6 * 1024 * 1024, quantidade: 2, corpoBytes: 9 * 1024 * 1024 } }
}
const item = (id: string, formato: string, bytes = 512): ItemRoteamento => ({ id, formato, bytes })
const planejar = (itens: ItemRoteamento[], candidatos: CandidatoRota[], finalidade: 'guardar' | 'analisar' = 'analisar') => planejarRoteamento({ finalidade, itens, alvo, candidatos, agora, bytesCorpoSemMidia: 500 })

describe('MM-I: decisão única de roteamento sem acesso a conteúdo', () => {
  it('guardar ignora capacidades e não planeja transformação nem envio', () => {
    expect(planejar([item('v', 'mp4')], [candidato('mp4', 'video')], 'guardar').itens[0]).toMatchObject({ id: 'v', representacao: 'armazenado', estado: 'salvo', etapas: [] })
  })
  it('seleciona separadamente original comprovado e alternativa com perdas declaradas', () => {
    const original = candidato('wav', 'audio')
    const quadro = candidato('mp4', 'imagem', 'quadro')
    expect(planejar([item('a', 'wav'), item('v', 'mp4')], [original, quadro]).itens).toMatchObject([
      { id: 'a', estado: 'comprovado', representacao: 'original', destino: 'deploy-1' },
      { id: 'v', estado: 'comprovado', representacao: 'quadro', perdas: expect.arrayContaining(['trechos-nao-amostrados', 'audio-nao-avaliado']) },
    ])
  })
  it('prefere o original comprovado independentemente da ordem dos candidatos', () => {
    const quadro = candidato('mp4', 'imagem', 'quadro'), original = candidato('mp4', 'video')
    expect(planejar([item('v', 'mp4')], [quadro, original]).itens[0].representacao).toBe('original')
  })
  it('mantém o lote em um destino e tenta a alternativa comprovada no mesmo destino', () => {
    const audio = candidato('wav', 'audio'), original = candidato('mp4', 'video'), quadro = candidato('mp4', 'imagem', 'quadro')
    const outroDestino = { ...original, destino: 'deploy-2', vinculo: { ...original.vinculo, destino: 'deploy-2' } }
    const fontes = [item('a', 'wav'), item('v', 'mp4')]
    expect(planejar(fontes, [audio, outroDestino]).itens[1]).toMatchObject({ representacao: 'indisponivel', motivo: 'destino-diferente-no-lote' })
    expect(planejar(fontes, [audio, outroDestino, quadro]).itens[1]).toMatchObject({ representacao: 'quadro', destino: 'deploy-1' })
  })
  it('declaração sem prova e teste expirado nunca autorizam original', () => {
    const anunciado = candidato('wav', 'audio')
    anunciado.capacidade.perfil!.entradas[0].evidencias[0].origem = 'declaracao-manual'
    const expirado = { ...candidato('wav', 'audio'), expiraEm: agora }
    expect(planejar([item('a', 'wav')], [anunciado]).itens[0]).toMatchObject({ estado: 'anunciado', representacao: 'indisponivel' })
    expect(planejar([item('a', 'wav')], [expirado]).itens[0]).toMatchObject({ estado: 'desconhecido', representacao: 'indisponivel' })
  })
  it('não empresta prova a outro formato, identidade, codec ausente ou destino não fixado', () => {
    const c = candidato('wav', 'audio')
    expect(planejar([item('a', 'mp4')], [c]).itens[0].representacao).toBe('indisponivel')
    expect(planejarRoteamento({ finalidade: 'analisar', itens: [item('a', 'wav')], alvo: { ...alvo, configRevision: 'outra' }, candidatos: [c], agora, bytesCorpoSemMidia: 1 }).itens[0].representacao).toBe('indisponivel')
    expect(planejar([item('a', 'wav')], [{ ...c, destino: undefined }]).itens[0].representacao).toBe('indisponivel')
    expect(planejar([item('a', 'wav')], [{ ...c, vinculo: { ...c.vinculo, formatoFonte: 'mp4' } }]).itens[0].representacao).toBe('indisponivel')
    expect(planejar([item('a', 'wav')], [{ ...c, destino: 'deploy-2' }]).itens[0].representacao).toBe('indisponivel')
    expect(planejar([item('a', 'wav')], [{ ...c, fixacaoComprovada: false }]).itens[0].representacao).toBe('indisponivel')
    expect(planejar([item('a', 'wav')], [{ ...c, capacidade: { ...c.capacidade, codec: { ...c.capacidade.codec, implementado: false } } }]).itens[0].representacao).toBe('indisponivel')
  })
  it('distingue rejeição conclusiva, limites por rota e corpo codificado', () => {
    const c = candidato('wav', 'audio')
    const negativo = candidato('wav', 'audio')
    negativo.capacidade.perfil!.entradas[0].evidencias[0].estado = 'nao-suportada'
    expect(planejar([item('a', 'wav')], [negativo]).itens[0].estado).toBe('incompativel')
    expect(planejar([item('a', 'wav', 501)], [{ ...c, limites: { ...c.limites, itemBytes: 500 } }]).itens[0].motivo).toBe('limite-individual')
    expect(planejar([item('a', 'wav', 501)], [c]).itens[0].representacao).toBe('original')
    const perfilLimitado = candidato('wav', 'audio')
    perfilLimitado.capacidade.perfil!.entradas[0].restricoes = [{ medida: 'max-bytes', unidade: 'bytes', valorMaximo: 500 }]
    expect(planejar([item('a', 'wav', 501)], [perfilLimitado]).itens[0].motivo).toBe('limite-individual')
    perfilLimitado.capacidade.perfil!.entradas[0].restricoes = [{ medida: 'max-duracao', unidade: 'ms', valorMaximo: 1000 }]
    expect(planejar([item('a', 'wav', 501)], [perfilLimitado]).itens[0].motivo).toBe('medida-desconhecida')
    expect(planejarRoteamento({ finalidade: 'analisar', itens: [item('a', 'wav', 3)], alvo, candidatos: [c], agora, bytesCorpoSemMidia: c.limites.corpoBytes - 3 }).itens[0].motivo).toBe('limite-conjunto')
  })
  it('não trata limite inexistente como infinito nem excede os limites individuais e agregados', () => {
    const c = candidato('wav', 'audio')
    expect(planejar([item('a', 'wav', 4 * 1024 * 1024 + 1)], [c]).itens[0].representacao).toBe('indisponivel')
    const resultado = planejar([item('a', 'wav', 4 * 1024 * 1024), item('b', 'wav', 3 * 1024 * 1024)], [c])
    expect(resultado.itens[0].representacao).toBe('original')
    expect(resultado.itens[1]).toMatchObject({ representacao: 'indisponivel', motivo: 'limite-conjunto' })
    expect(planejar([item('a', 'wav')], [{ ...c, limites: { ...c.limites, corpoBytes: 0 } }]).itens[0].representacao).toBe('indisponivel')
    const quadro = candidato('mp4', 'imagem', 'quadro')
    expect(planejar([item('v', 'mp4')], [{ ...quadro, bytesRepresentacao: undefined }]).itens[0].motivo).toBe('medida-desconhecida')
  })
  it('propaga o menor limite individual do perfil ao contrato do executor', () => {
    const c = candidato('wav', 'audio')
    c.capacidade.perfil!.entradas[0].restricoes = [{ medida: 'max-bytes', unidade: 'bytes', valorMaximo: 500 }]
    const resultado = planejar([item('a', 'wav', 499)], [c])
    expect(resultado.itens[0]).toMatchObject({ representacao: 'original', limites: { itemBytes: 500 } })
  })
  it('não promete lote que o teto individual comum do executor rejeitaria, em ambas as ordens', () => {
    const audio = candidato('wav', 'audio'), pdf = candidato('pdf', 'arquivo')
    audio.limites.itemBytes = 1000
    pdf.limites.itemBytes = 100
    const resultado = planejar([item('a', 'wav', 900), item('p', 'pdf', 10)], [audio, pdf])
    expect(resultado.itens[0].representacao).toBe('original')
    expect(resultado.itens[1]).toMatchObject({ representacao: 'indisponivel', motivo: 'limite-conjunto' })
    const inverso = planejar([item('p', 'pdf', 10), item('a', 'wav', 900)], [audio, pdf])
    expect(inverso.itens[0].representacao).toBe('original')
    expect(inverso.itens[1]).toMatchObject({ representacao: 'indisponivel', motivo: 'limite-conjunto' })
  })
  it('tenta uma alternativa que respeita o teto comum quando uma rota o reduziria demais', () => {
    const audio = candidato('wav', 'audio'), original = candidato('mp4', 'video'), quadro = candidato('mp4', 'imagem', 'quadro')
    audio.limites.itemBytes = 1000; original.limites.itemBytes = 100; quadro.limites.itemBytes = 1000; quadro.bytesRepresentacao = 100
    const resultado = planejar([item('a', 'wav', 900), item('v', 'mp4', 10)], [audio, original, quadro])
    expect(resultado.itens[1]).toMatchObject({ representacao: 'quadro', limites: { itemBytes: 1000 } })
  })

  it('restrição de duração usa medida da representação de cada fonte, nunca uma medida genérica da rota', () => {
    const c = candidato('wav', 'audio')
    c.capacidade.perfil!.entradas[0].restricoes = [{ medida: 'max-duracao', unidade: 'ms', valorMaximo: 1000 }]
    c.capacidade.pedido = { ...c.capacidade.pedido, medidas: [{ medida: 'max-duracao', valor: 100 }] }
    expect(planejar([item('sem-medida', 'wav')], [c]).itens[0].motivo).toBe('medida-desconhecida')
    const plano = planejar([
      { ...item('curto', 'wav'), medidasRepresentacao: { original: [{ medida: 'max-duracao', valor: 900 }] } },
      { ...item('longo', 'wav'), medidasRepresentacao: { original: [{ medida: 'max-duracao', valor: 1200 }] } },
    ], [c])
    expect(plano.itens[0].representacao).toBe('original')
    expect(plano.itens[1]).toMatchObject({ representacao: 'indisponivel', motivo: 'limite-individual' })
    expect(planejar([{ ...item('duplicado', 'wav'), medidasRepresentacao: { original: [
      { medida: 'max-duracao', valor: 900 }, { medida: 'max-duracao', valor: 1200 },
    ] } }], [c]).itens[0].motivo).toBe('medida-desconhecida')
  })
  it('não empresta medida do original para uma representação derivada', () => {
    const quadro = candidato('mp4', 'imagem', 'quadro')
    quadro.capacidade.perfil!.entradas[0].restricoes = [{ medida: 'max-caracteres', unidade: 'caracteres', valorMaximo: 100 }]
    const fonte: ItemRoteamento = { ...item('v', 'mp4'), medidasRepresentacao: { original: [{ medida: 'max-caracteres', valor: 5 }] } }
    expect(planejar([fonte], [quadro]).itens[0].motivo).toBe('medida-desconhecida')
    fonte.medidasRepresentacao = { quadro: [{ medida: 'max-caracteres', valor: 101 }] }
    expect(planejar([fonte], [quadro]).itens[0].motivo).toBe('limite-individual')
    fonte.medidasRepresentacao = { quadro: [{ medida: 'max-caracteres', valor: 100 }] }
    expect(planejar([fonte], [quadro]).itens[0].representacao).toBe('quadro')
  })

})
