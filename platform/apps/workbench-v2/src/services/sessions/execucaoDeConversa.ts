// ============================================================================
// services/sessions/execucaoDeConversa.ts — T7 da "Continuação do saneamento".
//
// O coordenador cliente do run (D-C): as execuções são da sessão/chat (não da
// casa Agir, que é transporte). Vive pela instância do Workbench e possui UM
// ÚNICO registro de controles — `map` aqui; o App nunca mantém um segundo.
//
// Contrato (SPEC CONTINUACAO §T7, "Contrato obrigatório do registro"):
//  - o controle entra no registro ANTES da preparação assíncrona;
//  - abortar o run anterior do mesmo runKey acontece antes do novo;
//  - mantém-se "cancelamento antes de abrir o transporte" e "ACK antes do efeito
//    remoto" (primeiro envio);
//  - a identidade local (runKey) diferencia tentativas no mesmo chat; a
//    identidade do servidor (runId/generation) continua usada para cancelar e
//    autorizar — inalterada;
//  - permissões são resolvidas como hoje (default 'manual') e REVALIDADAS no
//    servidor (intocado).
// ============================================================================
import type {
  ControleAgir,
  IdentidadeExecucaoAgir,
  MensagemSimples,
  ModoAgir,
  NivelPermissaoAgir,
  OuvintesAgir,
  ModoAgir as ModoAgirAlias, // fanout de tipo
} from '../../bairros/2-inteligencia/casas/agir'
import { enviarAgir, prepararExecucaoAgir } from '../../bairros/2-inteligencia/casas/agir'
import type { Session } from '../../types'

export interface PedidoOriginaisAgirMin {
  ids: string[]
}
export type SelecaoModeloMin = { tipo: 'auto' } | { tipo: 'modelo'; id: string }

/** Entrada explícita do primeiro envio/chat existente/regeneração. */
export interface EntradaIniciarConversa {
  sessionId: string
  chatId: string
  responseId: string
  historico: MensagemSimples[]
  /** Callback chamado só no encerramento feliz (mesmo papel de hoje). */
  aoConcluir?: () => void
  /** Snapshot do 1º envio (modo/permissão/sessão/visão persistidos). */
  opcoes?: {
    modo?: ModoAgir
    permissao?: NivelPermissaoAgir
    sessao?: Session
    vision?: Parameters<typeof enviarAgir>[0]['vision']
    originais?: Parameters<typeof enviarAgir>[0]['originais']
    somenteGuardarAnexos?: boolean
    somenteTexto?: boolean
    somenteFerramentaAnexos?: boolean
  }
  modelSelection?: Parameters<typeof enviarAgir>[0]['modelSelection']
  instrucaoHumana?: string
}

export interface PortasExecucaoDeConversa {
  /** Estado React do chat (modelo é a ponte com o wrapper existente). */
  resolverModo: (runKey: string) => ModoAgir | undefined
  /** Estado React por sessão/pasta (default 'manual'). */
  resolverPermissao: (permissionKey: string) => NivelPermissaoAgir | undefined
  /** Sessão a preparar — snapshot recém-persistido tem precedência. */
  obterSessao: (sessionId: string) => Session | undefined
  notificar: (mensagem: string) => void
  /** Cria os ouvintes do fio para UMA resposta (T8). */
  criarOuvintes: (sessionId: string, chatId: string, responseId: string, aoConcluir?: () => void) => OuvintesAgir
}

export interface ExecucaoDeConversa {
  /** Registro único — os mesmos Map e identidade de antes (`runKey`). */
  map: Map<string, ControleAgir>
  /** runKey = `${sessionId}:${chatId}`. */
  runKeyDe: (sessionId: string, chatId: string) => string
  /** flux = `${sessionId}:${chatId}:${responseId}`. */
  fluxoDe: (sessionId: string, chatId: string, responseId: string) => string
  iniciar: (entrada: EntradaIniciarConversa) => void
  identidadeDe: (sessionId: string, chatId: string) => IdentidadeExecucaoAgir | null
}

/** Fábrica — uma por instância do Workbench. */
export function criarExecucaoDeConversa(portas: PortasExecucaoDeConversa): ExecucaoDeConversa {
  const map = new Map<string, ControleAgir>()

  const runKeyDe = (sessionId: string, chatId: string): string => `${sessionId}:${chatId}`
  const fluxoDe = (sessionId: string, chatId: string, responseId: string): string => `${sessionId}:${chatId}:${responseId}`
  const identidadeDe = (sessionId: string, chatId: string): IdentidadeExecucaoAgir | null =>
    map.get(runKeyDe(sessionId, chatId))?.identidade() ?? null

  const iniciar = (entrada: EntradaIniciarConversa): void => {
    const { sessionId, chatId, responseId, historico, aoConcluir, opcoes, modelSelection, instrucaoHumana } = entrada
    const runKey = runKeyDe(sessionId, chatId)
    map.get(runKey)?.abortar() // substitui uma corrida em voo
    const modo = (opcoes?.modo ?? portas.resolverModo(runKey) ?? 'agent') as ModoAgirAlias
    // Espelho vivo (não o snapshot do closure) para envios de chat existente;
    // o primeiro envio traz a sessão recém-persistida (mesmo tick).
    const sessaoPreparacao = opcoes?.sessao ?? portas.obterSessao(sessionId)
    if (!sessaoPreparacao) {
      portas.notificar('Sessão não encontrada para preparar a execução.')
      return
    }
    const permissionKey = `${runKey}:${sessaoPreparacao.worktreePath ?? sessaoPreparacao.workspacePath ?? null}`
    const permissao = opcoes?.permissao ?? portas.resolverPermissao(permissionKey) ?? 'manual'
    const fluxo = fluxoDe(sessionId, chatId, responseId)
    const ouvintes = portas.criarOuvintes(sessionId, chatId, responseId, aoConcluir)
    let real: ControleAgir | null = null
    let canceladaAntesDoInicio = false
    const controladorModo = new AbortController()
    const controle: ControleAgir = {
      identidade: () => real?.identidade() ?? null,
      abortar: async () => {
        if (real) return real.abortar()
        canceladaAntesDoInicio = true
        controladorModo.abort()
        return 'cancelled'
      },
    }
    // Registro ANTES da preparação assíncrona (contrato).
    map.set(runKey, controle)
    void prepararExecucaoAgir({
      sessionId,
      chatId,
      fluxo,
      sessao: sessaoPreparacao,
      modo,
      permissao,
      instrucao: instrucaoHumana,
      signal: controladorModo.signal,
    }).then((preparada) => {
      if (canceladaAntesDoInicio) return
      real = enviarAgir({
        instructionToken: preparada.instructionToken,
        vision: opcoes?.vision,
        originais: opcoes?.originais,
        somenteGuardarAnexos: opcoes?.somenteGuardarAnexos,
        somenteTexto: opcoes?.somenteTexto,
        somenteFerramentaAnexos: opcoes?.somenteFerramentaAnexos,
        mensagens: historico,
        modelSelection: modelSelection ?? { tipo: 'auto' },
        fluxo,
        sessionId,
        chatId,
        mode: preparada.modoEfetivo,
      }, ouvintes)
    }).catch((erro: unknown) => {
      if (canceladaAntesDoInicio) return
      ouvintes.onError('configuracao', erro instanceof Error ? erro.message : 'Não foi possível preparar a execução.')
    })
  }

  return { map, runKeyDe, fluxoDe, iniciar, identidadeDe }
}
