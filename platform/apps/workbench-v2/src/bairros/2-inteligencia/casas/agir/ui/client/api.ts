// Casa Agir — cliente do loop no BROWSER. O servidor é autoridade para runId,
// geração, approvals e cancelamento; fechar o fetch sozinho não declara Parar.
import type {
  CategoriaErroAgir,
  DecisaoAprovacao,
  EventoAgir,
  FerramentaId,
  MensagemSimples,
  PedidoFerramenta,
  ModoAgir,
  NivelPermissaoAgir,
} from '../../contract'
import { criarFramerSSE } from '../../server/vizinho'
import type { FonteEntreChats, EscolhaEntreChats } from '../../../../../../domain/consultaEntreChats'

export interface DetalheErroAgir {
  retomavel?: boolean
  iteracoes?: number
  teto?: number
}

export interface OuvintesAgir {
  onMemoryStatus?: (estado: Extract<EventoAgir, { type: 'memory_status' }>) => void
  onCheckpointInvalido?: () => void
  onContextUsage?: (medicao: Extract<EventoAgir, { type: 'context_usage' }>['medicao']) => void
  onVisionAccepted?: (evento: Extract<EventoAgir, { type: 'vision_accepted' }>) => void
  onVisaoResultado?: (evento: Extract<EventoAgir, { type: 'visao_resultado' }>) => void
  onMediadosResultado?: (evento: Extract<EventoAgir, { type: 'mediados_resultado' }>) => void
  onOriginaisResultado?: (evento: Extract<EventoAgir, { type: 'originais_resultado' }>) => void
  onChunk: (texto: string) => void
  onTool: (pedido: PedidoFerramenta) => void
  onToolResult: (id: string, ferramenta: FerramentaId, ok: boolean, resumo: string, efeitoIniciado?: boolean, fontesHistoricas?: FonteEntreChats[], escolhasHistoricas?: EscolhaEntreChats[]) => void
  onApproval: (pedido: PedidoFerramenta, previa?: string, allowSession?: boolean) => void
  onToolProgress?: (id: string, text: string) => void
  onCommandWaiting?: (id: string) => void
  onTeto: (iteracoes: number, teto: number) => void
  onIteracao?: (iteracao: number, teto: number, modelo?: string) => void
  onDone: (modelo?: string) => void
  onError: (code: CategoriaErroAgir, message: string, detalhe?: DetalheErroAgir) => void
}

export async function selecionarModoAgir(sessionId: string, chatId: string, mode: ModoAgir, signal?: AbortSignal): Promise<void> {
  const resposta = await fetch('/api/agir/mode', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId, chatId, mode }),
    signal,
  })
  if (resposta.ok) return
  let mensagem = 'Não foi possível registrar o modo no servidor; a execução não foi iniciada.'
  try { const corpo = await resposta.json() as { message?: string }; if (corpo.message) mensagem = corpo.message } catch { /* fallback local acima */ }
  throw new Error(mensagem)
}

export async function selecionarPermissaoAgir(sessionId: string, chatId: string, permission: NivelPermissaoAgir, automaticDeletes?: boolean, signal?: AbortSignal): Promise<void> {
  const resposta = await fetch('/api/agir/permission', {
    method: 'POST',
    signal,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId, chatId, permission, ...(automaticDeletes !== undefined ? { automaticDeletes } : {}) }),
  })
  if (resposta.ok) return
  let mensagem = 'Não foi possível registrar o nível de permissão no servidor.'
  try { const corpo = await resposta.json() as { message?: string }; if (corpo.message) mensagem = corpo.message } catch { /* mensagem segura */ }
  throw new Error(mensagem)
}

export interface EntradaAgir {
  instructionToken?: string
  vision?: { proposta: string; messageId: string; artifactIds: string[] }
  /** Proposta já apresentada e confirmada; o servidor revalida o escopo. */
  originais?: { proposta: string }
  /** Restrição do turno: não consultar anexos, mesmo se o modelo pedir. */
  somenteGuardarAnexos?: boolean
  /** Escolha explícita de prosseguir só com texto, sem executar ferramentas. */
  somenteTexto?: boolean
  /** Neste turno, apenas a ferramenta de anexos pode ser solicitada. */
  somenteFerramentaAnexos?: boolean
  mensagens: MensagemSimples[]
  modelSelection?: { tipo: 'auto' } | { tipo: 'explicita'; providerId: string; modelId: string }
  fluxo: string
  sessionId: string
  chatId: string
  mode: ModoAgir
}

export async function registrarInstrucaoAgir(sessionId: string, chatId: string, fluxo: string, text: string, signal?: AbortSignal): Promise<string> {
  const resposta = await fetch('/api/agir/instruction', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sessionId, chatId, fluxo, text }), signal })
  const corpo = await resposta.json() as { token?: string; message?: string }
  if (!resposta.ok || !corpo.token) throw new Error(corpo.message ?? 'Não foi possível registrar sua instrução; nenhuma execução foi iniciada.')
  return corpo.token
}

export interface IdentidadeExecucaoAgir {
  runId: string
  generation: number
}
export type EstadoCancelamentoAgir = 'cancelled' | 'cancelled_with_effects' | 'already_terminal' | 'pending'

export interface ControleAgir {
  identidade: () => IdentidadeExecucaoAgir | null
  abortar: () => Promise<EstadoCancelamentoAgir>
}

async function bombearFio(
  resposta: Response,
  ouvintes: OuvintesAgir,
  paradaSolicitada: () => boolean,
): Promise<void> {
  let encerrou = false
  try {
    if (!resposta.ok || !resposta.body) {
      let code: CategoriaErroAgir = 'resposta'
      let message = 'O servidor do app não respondeu direito. Recarregue a página e tente de novo.'
      try {
        const corpo = (await resposta.json()) as { code?: CategoriaErroAgir; message?: string }
        if (corpo && typeof corpo.code === 'string') code = corpo.code
        if (corpo && typeof corpo.message === 'string') message = corpo.message
      } catch { /* mantém a mensagem genérica e honesta acima */ }
      if (!paradaSolicitada()) ouvintes.onError(code, message)
      return
    }

    const framer = criarFramerSSE()
    const leitor = resposta.body.getReader()
    const decodificador = new TextDecoder()
    const consumir = (payloads: string[]): boolean => {
      for (const payload of payloads) {
        let evento: EventoAgir
        try { evento = JSON.parse(payload) as EventoAgir } catch { continue }
        if (paradaSolicitada() && evento.type !== 'tool_result') return false
        if (evento.type === 'chunk') ouvintes.onChunk(evento.text)
        else if (evento.type === 'vision_accepted') ouvintes.onVisionAccepted?.(evento)
        else if (evento.type === 'visao_resultado') ouvintes.onVisaoResultado?.(evento)
        else if (evento.type === 'mediados_resultado') ouvintes.onMediadosResultado?.(evento)
        else if (evento.type === 'originais_resultado') ouvintes.onOriginaisResultado?.(evento)
        else if (evento.type === 'context_usage') ouvintes.onContextUsage?.(evento.medicao)
        else if (evento.type === 'memory_status') ouvintes.onMemoryStatus?.(evento)
        else if (evento.type === 'tool') ouvintes.onTool(evento.pedido)
        else if (evento.type === 'tool_result') {
          if (evento.fontesHistoricas?.length || evento.escolhasHistoricas?.length) ouvintes.onToolResult(evento.id, evento.ferramenta, evento.ok, evento.resumo, evento.efeitoIniciado, evento.fontesHistoricas, evento.escolhasHistoricas)
          else ouvintes.onToolResult(evento.id, evento.ferramenta, evento.ok, evento.resumo, evento.efeitoIniciado)
        }
        else if (evento.type === 'approval') ouvintes.onApproval(evento.pedido, evento.previa, evento.allowSession)
        else if (evento.type === 'tool_progress') ouvintes.onToolProgress?.(evento.id, evento.text)
        else if (evento.type === 'command_waiting') ouvintes.onCommandWaiting?.(evento.id)
        else if (evento.type === 'teto') {
          encerrou = true
          ouvintes.onTeto(evento.iteracoes, evento.teto)
          return false
        } else if (evento.type === 'iteracao') ouvintes.onIteracao?.(evento.iteracao, evento.teto, evento.model)
        else if (evento.type === 'error') {
          encerrou = true
          const detalhe: DetalheErroAgir = {}
          if (evento.retomavel !== undefined) detalhe.retomavel = evento.retomavel
          if (evento.iteracoes !== undefined) detalhe.iteracoes = evento.iteracoes
          if (evento.teto !== undefined) detalhe.teto = evento.teto
          ouvintes.onError(evento.code, evento.message, detalhe)
          return false
        } else if (evento.type === 'done') {
          encerrou = true
          ouvintes.onDone(evento.model)
          return false
        }
      }
      return true
    }

    for (;;) {
      const { value, done } = await leitor.read()
      if (done) break
      if (!consumir(framer.entrar(decodificador.decode(value, { stream: true })))) return
    }
    if (!encerrou) consumir(framer.fechar())
    if (!encerrou && !paradaSolicitada()) {
      ouvintes.onError('resposta', 'A conexão terminou antes da confirmação final. Confira os cartões e o disco antes de tentar novamente; operações podem já ter ocorrido.')
    }
  } catch (erro) {
    if ((erro as { name?: string })?.name === 'AbortError' || paradaSolicitada()) return
    if (!encerrou) ouvintes.onError('endereco', 'Não deu para falar com o servidor do app. Verifique e tente de novo.')
  }
}

interface EscopoRun { fluxo: string; sessionId: string; chatId: string }

function abrirFio(url: string, corpo: unknown, escopo: EscopoRun, ouvintes: OuvintesAgir): ControleAgir {
  let identidade: IdentidadeExecucaoAgir | null = null
  let paradaFoiSolicitada = false
  let resolverIdentidade: (valor: IdentidadeExecucaoAgir | null) => void = () => undefined
  const identidadePronta = new Promise<IdentidadeExecucaoAgir | null>((resolve) => { resolverIdentidade = resolve })
  let resolveuIdentidade = false
  const publicarIdentidade = (valor: IdentidadeExecucaoAgir | null): void => {
    if (resolveuIdentidade) return
    resolveuIdentidade = true
    identidade = valor
    resolverIdentidade(valor)
  }
  const fetchController = new AbortController()
  let cancelamentoEmAndamento: Promise<EstadoCancelamentoAgir> | null = null

  const cancelarNoServidor = async (): Promise<EstadoCancelamentoAgir> => {
    paradaFoiSolicitada = true
    if (cancelamentoEmAndamento) return cancelamentoEmAndamento
    cancelamentoEmAndamento = (async () => {
      let timer: ReturnType<typeof setTimeout> | undefined
      const esperado = await Promise.race([
        identidadePronta,
        new Promise<null>((resolve) => { timer = setTimeout(() => resolve(null), 5000) }),
      ])
      if (timer !== undefined) clearTimeout(timer)
      if (!esperado) return 'pending'
      const controlador = new AbortController()
      const timeout = setTimeout(() => controlador.abort(), 5000)
      try {
        const resposta = await fetch('/api/agir/cancel', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...escopo, ...esperado }),
          signal: controlador.signal,
        })
        if (!resposta.ok) return 'pending'
        const corpoResposta = await resposta.json() as { status?: unknown }
        if (corpoResposta.status === 'cancelled') return 'cancelled'
        if (corpoResposta.status === 'cancelled_with_effects') return 'cancelled_with_effects'
        if (corpoResposta.status === 'already_terminal') return 'already_terminal'
        return 'pending'
      } catch {
        return 'pending'
      } finally {
        clearTimeout(timeout)
      }
    })()
    try {
      return await cancelamentoEmAndamento
    } finally {
      cancelamentoEmAndamento = null
    }
  }

  void (async () => {
    let resposta: Response
    try {
      resposta = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(corpo),
        signal: fetchController.signal,
      })
    } catch (erro) {
      publicarIdentidade(null)
      if ((erro as { name?: string })?.name === 'AbortError' || paradaFoiSolicitada) return
      ouvintes.onError('endereco', 'Não deu para falar com o servidor do app. Verifique e tente de novo.')
      return
    }
    const runId = resposta.headers.get('x-agir-run-id')
    const generation = Number(resposta.headers.get('x-agir-generation'))
    if (resposta.headers.get('x-agir-checkpoint') === 'invalido') ouvintes.onCheckpointInvalido?.()
    publicarIdentidade(runId && Number.isSafeInteger(generation) && generation > 0 ? { runId, generation } : null)
    await bombearFio(resposta, ouvintes, () => paradaFoiSolicitada)
  })()

  return { identidade: () => identidade, abortar: cancelarNoServidor }
}

export function enviarAgir(entrada: EntradaAgir, ouvintes: OuvintesAgir): ControleAgir {
  return abrirFio('/api/agir', {
    instructionToken: entrada.instructionToken,
    ...(entrada.vision ? { vision: entrada.vision } : {}),
    ...(entrada.originais ? { originais: entrada.originais } : {}),
    ...(entrada.somenteGuardarAnexos ? { somenteGuardarAnexos: true } : {}),
    ...(entrada.somenteTexto ? { somenteTexto: true } : {}),
    ...(entrada.somenteFerramentaAnexos ? { somenteFerramentaAnexos: true } : {}),
    messages: entrada.mensagens,
    modelSelection: entrada.modelSelection ?? { tipo: 'auto' },
    fluxo: entrada.fluxo,
    sessionId: entrada.sessionId,
    chatId: entrada.chatId,
    mode: entrada.mode,
  }, { fluxo: entrada.fluxo, sessionId: entrada.sessionId, chatId: entrada.chatId }, ouvintes)
}

export function continuarAgir(sessionId: string, chatId: string, fluxo: string, ouvintes: OuvintesAgir): ControleAgir {
  return abrirFio('/api/agir/continuar', { sessionId, chatId, fluxo }, { fluxo, sessionId, chatId }, ouvintes)
}

export async function responderAguardarComando(
  sessionId: string,
  chatId: string,
  fluxo: string,
  id: string,
  decisao: 'continuar' | 'parar',
  identidade: IdentidadeExecucaoAgir | null,
): Promise<boolean> {
  if (!identidade) return false
  try {
    const resposta = await fetch('/api/agir/command-wait', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, chatId, fluxo, id, decisao, ...identidade }),
    })
    return resposta.ok
  } catch {
    return false
  }
}

export async function responderAprovacao(
  sessionId: string,
  fluxo: string,
  id: string,
  decisao: DecisaoAprovacao,
  identidade: IdentidadeExecucaoAgir | null,
): Promise<boolean> {
  if (!identidade) return false
  try {
    const resposta = await fetch('/api/agir/aprovar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, fluxo, id, decisao, ...identidade }),
    })
    return resposta.ok
  } catch {
    return false
  }
}
