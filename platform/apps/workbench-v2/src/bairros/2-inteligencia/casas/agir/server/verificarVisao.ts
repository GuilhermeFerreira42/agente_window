import { createHash, randomInt } from 'node:crypto'
import { codificarPNG } from '../../../../../server/codecRasterVisao'
import type { AlvoConversa, IniciarChamadaModelo } from '../../conversa'
import { construirProvaVisao, provaVisaoDoSimulador, type FonteVisao } from './admissaoVisao'
import { identidadeVisao, type RevisoesVisao } from './capacidadeVisao'
import { construirCorpoVisaoOpenAI, LIMITES_LOCAIS_VISAO } from './limitesVisao'
import { criarVizinhoReal, ErroVizinho } from './vizinho'
import { ehEndpointDiretoOficial, ehNemotronOmniIdentificado } from '../../provedores/server'
import { reservarSondaMultimodal } from './limiteSondasMultimodais'
import { imagemLegivelDaSonda } from './fixturesMultimodais'

const REVISOES: RevisoesVisao = { configuracao: 'provedores-v1', api: 'openai-chat-completions-v1' }
const TTL = 30 * 60_000
const provas = new Map<string, { ate: number; consultadaEm: string; destinoLiteLLM?: string }>()
export type ResultadoVerificacaoVisao = 'comprovada' | 'configuracao-indisponivel' | 'limite-sondas' | 'sonda-inconclusiva' | 'destino-nao-fixado' | 'destino-recusado' | 'falha-provedor' | 'invalidada'
const verificacoes = new Map<string, Promise<ResultadoVerificacaoVisao>>()
const invalidadasDuranteVerificacao = new Set<string>()

/** Um destino divergente invalida também prova sintética que esteja em curso. */
export function invalidarProvaVisao(alvo: AlvoConversa): void {
  const id = chave(alvo)
  if (!id) return
  provas.delete(id)
  if (verificacoes.has(id)) invalidadasDuranteVerificacao.add(id)
}

function podeVerificarVisao(alvo: AlvoConversa): boolean {
  if (alvo.protocolo !== 'openai-chat' || !alvo.configRevision || !alvo.apiKey || !alvo.baseUrl) return false
  const url = URL.parse(alvo.baseUrl)
  return Boolean(url && (url.protocol === 'https:' || url.protocol === 'http:') &&
    !url.username && !url.password && !url.search && !url.hash)
}

function chave(alvo: AlvoConversa): string | undefined {
  const identidade = podeVerificarVisao(alvo) && identidadeVisao(alvo, REVISOES)
  return identidade ? JSON.stringify(identidade) : undefined
}

export function identidadeVerificacaoVisao(alvo: AlvoConversa): string | undefined {
  const identidade = chave(alvo)
  return identidade ? createHash('sha256').update(identidade).digest('hex') : undefined
}

/** Apenas diagnóstico; não autoriza uma chamada e não revela a identidade. */
export function estadoProvaVisao(alvo: AlvoConversa): 'vigente' | 'prova-ausente' | 'prova-expirada' | 'configuracao-indisponivel' {
  if (provaVisaoDoSimulador(alvo)) return 'vigente'
  const identidade = chave(alvo)
  if (!identidade) return 'configuracao-indisponivel'
  const prova = provas.get(identidade)
  return !prova ? 'prova-ausente' : prova.ate <= Date.now() ? 'prova-expirada' : 'vigente'
}

export const fonteDeVisao: FonteVisao = (alvo) => {
  const fixture = provaVisaoDoSimulador(alvo)
  if (fixture) return fixture
  const atual = chave(alvo)
  const prova = atual ? provas.get(atual) : undefined
  if (!prova || prova.ate <= Date.now()) return undefined
  const comprovada = construirProvaVisao(alvo, REVISOES, prova.consultadaEm)
  return comprovada && { ...comprovada, destinoLiteLLM: prova.destinoLiteLLM }
}

const DIGITOS = [
  '111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001',
  '111100111001111', '111100111101111', '111001001001001', '111101111101111', '111101111001111',
]

function imagemDaProva(texto: string): Buffer {
  const escala = 12
  const largura = (texto.length * 4 + 1) * escala
  return codificarPNG(largura, 7 * escala, pixels => {
    pixels.fill(255)
    for (let posicao = 0; posicao < texto.length; posicao++) {
      const desenho = DIGITOS[Number(texto[posicao])]
      for (let i = 0; i < desenho.length; i++) {
        if (desenho[i] !== '1') continue
        for (let dy = 0; dy < escala; dy++) {
          const linha = (Math.floor(i / 3) + 1) * escala + dy
          const inicio = (linha * largura + (i % 3 + 1 + posicao * 4) * escala) * 4
          for (let x = inicio; x < inicio + escala * 4; x += 4) pixels.fill(0, x, x + 3)
        }
      }
    }
  })
}

/** Solicitação explícita. A prova usa um desafio sintético gerado aqui, sem dados do usuário. */
export function verificarVisao(alvo: AlvoConversa, iniciar: IniciarChamadaModelo): Promise<ResultadoVerificacaoVisao> {
  const identidade = chave(alvo)
  if (provaVisaoDoSimulador(alvo)) return Promise.resolve('comprovada')
  if (!identidade || !alvo.providerId || !alvo.modelId) return Promise.resolve('configuracao-indisponivel')
  const pendente = verificacoes.get(identidade)
  if (pendente) return pendente
  const liberar = reservarSondaMultimodal(false)
  // Se o limite impedir a reverificação, não apresentar a prova antiga como
  // resultado da ação recém solicitada.
  if (!liberar) { provas.delete(identidade); return Promise.resolve('limite-sondas') }
  // Reverificação explícita perde a prova anterior até a nova confirmação.
  provas.delete(identidade)
  const promessa = executarVerificacao(alvo, iniciar, identidade).finally(() => { liberar(); verificacoes.delete(identidade); invalidadasDuranteVerificacao.delete(identidade) })
  verificacoes.set(identidade, promessa)
  return promessa
}

async function executarVerificacao(alvo: AlvoConversa, iniciar: IniciarChamadaModelo, identidade: string): Promise<ResultadoVerificacaoVisao> {
  const modelId = alvo.modelId!
  try {
    const oficial = ehEndpointDiretoOficial(alvo.baseUrl)
    const nemotron = ehNemotronOmniIdentificado(alvo)
    let divergenciaDestino = false
    const consultar = async (modelo: string, descoberta: boolean) => {
      const esperado = String(randomInt(10000, 100000))
      const imagem = nemotron ? imagemLegivelDaSonda(esperado) : imagemDaProva(esperado)
      let destino: string | null = null
      const resposta = await criarVizinhoReal(alvo, {
        primeiroByteMs: 30_000, totalMs: 30_000, ociosoMs: 30_000, limiteRespostaBytes: 64 * 1024,
        descobrirDestinoSintetico: descoberta,
        aoReceberCabecalhosSinteticos: res => {
          destino = res.headers.get('x-litellm-model-id')
          if (!oficial && !descoberta && res.ok && destino !== modelo) divergenciaDestino = true
        },
        prepararCorpoVisao: (atual, corpo) => {
          if (chave(atual) !== identidade) throw new Error('O destino mudou antes da verificação.')
          const roteado = oficial ? corpo : { ...corpo, model: modelo, disable_fallbacks: true }
          const pedido = nemotron ? { ...roteado, chat_template_kwargs: { enable_thinking: false } } : roteado
          return construirCorpoVisaoOpenAI(pedido, [imagem], LIMITES_LOCAIS_VISAO).corpo
        },
      }, iniciar)([{ papel: 'usuario', conteudo: nemotron ? 'Read the five digits shown. Reply only with the digits, without spaces.'
        : 'Leia os cinco dígitos escritos na imagem. Responda só com os cinco dígitos, sem espaços.' }], { ferramentasPermitidas: [] })
      if (resposta.texto.trim() !== esperado || resposta.pedidos.length) return undefined
      return { destino }
    }
    const inicial = await consultar(modelId, !oficial)
    if (!inicial) return 'sonda-inconclusiva'
    const destinoLiteLLM = oficial ? undefined : inicial.destino ?? undefined
    // A credencial do alias também precisa aceitar chamadas pelo ID interno.
    if (!oficial) {
      if (!destinoLiteLLM || destinoLiteLLM === modelId) return 'destino-nao-fixado'
      let fixada: Awaited<ReturnType<typeof consultar>>
      try { fixada = await consultar(destinoLiteLLM, false) }
      catch (erro) {
        if (divergenciaDestino) return 'destino-nao-fixado'
        // Só relatamos recusa da chamada fixada quando o serviço de fato
        // respondeu com um status de rejeição; não preservamos o corpo.
        return erro instanceof ErroVizinho && erro.httpStatus !== undefined && [400, 401, 403, 404, 422].includes(erro.httpStatus)
          ? 'destino-recusado' : 'falha-provedor'
      }
      if (!fixada) return 'sonda-inconclusiva'
      if (fixada.destino !== destinoLiteLLM) return 'destino-nao-fixado'
    }
    if (invalidadasDuranteVerificacao.has(identidade)) return 'invalidada'
    const agora = Date.now()
    for (const [id, prova] of provas) if (prova.ate <= agora) provas.delete(id)
    if (provas.size >= 32) provas.clear()
    provas.set(identidade, { ate: agora + TTL, consultadaEm: new Date(agora).toISOString(), destinoLiteLLM })
    return 'comprovada'
  } catch { return 'falha-provedor' /* Nunca propagar detalhe, credencial ou corpo do provedor. */ }
}
