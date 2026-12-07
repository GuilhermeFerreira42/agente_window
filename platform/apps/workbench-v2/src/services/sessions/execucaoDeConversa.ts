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
  ModoAgir as ModoAgirAlias,
  PedidoFerramenta,
} from '../../bairros/2-inteligencia/casas/agir'
import { enviarAgir, prepararExecucaoAgir } from '../../bairros/2-inteligencia/casas/agir'
import type { ContinuarNoChat, FerramentaNoChat, Session } from '../../types'
import { timeLabel } from '../../domain/appRuntime'
import { marcarVisaoAceita } from './envioVisao'
import { aplicarResultadoVisao } from './resultadosVisao'
import { aplicarResultadoMediado } from './resultadosMediados'
import { aplicarResultadoOriginais } from './resultadosOriginais'
import type { MedicaoContexto, EstadoCompactacao } from '../../domain/usoContexto'

/** Projeção do uso de contexto por resposta — a UI (App) renderiza a partir dela. */
export type UsoPorChatDeRun = { execucao: symbol; medicao?: MedicaoContexto; memoria?: EstadoCompactacao }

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
  /** Atualiza a sessão (o mesmo updateSession do App). */
  atualizarSessao: (sessionId: string, atualizar: (sessao: Session) => Session) => void
  /** Projeta o uso de contexto — a UI fica com a renderização. */
  definirUso: (atualizar: (atual: Record<string, UsoPorChatDeRun>) => Record<string, UsoPorChatDeRun>) => void
  /** Aviso do servidor (ex.: checkpoint inválido) — a UI exibe o toast. */
  avisar: (mensagem: string) => void
  /** Completa o run no estado da sessão (chat working → completed ou working mantido). */
  completarRun: (sessao: Session, chatId: string) => Session
  /** Recarrega o Explorer após escrever/apagar — best-effort. */
  recarregarExplorador?: () => void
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
  /** Ouvintes de UMA resposta — o fluxo "continuar" reabre o MESMO fluxo e usa a mesma criação. */
  criarOuvintes: (sessionId: string, chatId: string, responseId: string, acumuladoInicial: string, aoFluxoMorto?: () => void, aoConcluir?: () => void) => OuvintesAgir
  /** Atualiza os cartões "continuar?" da resposta (mesmo mexedor interno). */
  mexerContinuar: (sessionId: string, chatId: string, responseId: string, mexer: (cartoes: ContinuarNoChat[]) => ContinuarNoChat[]) => void
}

/** Cria os ouvintes de UMA resposta — Symbol() guarda o run obsoleto; ordem só avança. */
function criarOuvintesDoRun(portas: PortasExecucaoDeConversa, map: Map<string, ControleAgir>): {
  criarOuvintesAgir: (sessionId: string, chatId: string, responseId: string, acumuladoInicial: string, aoFluxoMorto?: () => void, aoConcluir?: () => void) => OuvintesAgir
  mexerContinuar: (sessionId: string, chatId: string, responseId: string, mexer: (cartoes: ContinuarNoChat[]) => ContinuarNoChat[]) => void
} {
  let ordemCartao = 0
/** Atualiza os cartões de ferramenta da resposta em voo (fonte única da verdade). */
const mexerFerramentas = (
  sessionId: string,
  chatId: string,
  responseId: string,
  mexer: (cartoes: FerramentaNoChat[]) => FerramentaNoChat[],
): void => {
  portas.atualizarSessao(sessionId, (session) => ({
    ...session,
    chats: session.chats.map((chat) => chat.id === chatId ? {
      ...chat,
      messages: chat.messages.map((message) => message.id === responseId ? {
        ...message,
        ferramentas: mexer(message.ferramentas ?? []),
      } : message),
    } : chat),
  }))
}

/** Numera os cartões do agente na ordem de chegada (ordem cronológica na tela). */
const proximaOrdemCartao = (): number => {
  ordemCartao += 1
  return ordemCartao
}

/** Atualiza os cartões "continuar?" da resposta em voo (FATIA 11). */
const mexerContinuar = (
  sessionId: string,
  chatId: string,
  responseId: string,
  mexer: (cartoes: ContinuarNoChat[]) => ContinuarNoChat[],
): void => {
  portas.atualizarSessao(sessionId, (session) => ({
    ...session,
    chats: session.chats.map((chat) => chat.id === chatId ? {
      ...chat,
      messages: chat.messages.map((message) => message.id === responseId ? {
        ...message,
        continuar: mexer(message.continuar ?? []),
      } : message),
    } : chat),
  }))
}

/**
 * Ouvintes do fio do agente para UMA resposta (FATIA 11): o pedido novo e
 * o "continuar" usam os mesmos — a bolha cresce, os cartões nascem e o teto
 * pausa com o cartão "continuar?". `aoFluxoMorto` = 409 'fluxo' (só o
 * continuar recebe: a retomada venceu e o cartão expira).
 */
const criarOuvintesAgir = (
  sessionId: string,
  chatId: string,
  responseId: string,
  acumuladoInicial: string,
  aoFluxoMorto?: () => void,
  aoConcluir?: () => void,
): OuvintesAgir => {
  const runKey = `${sessionId}:${chatId}`
  const execucao = Symbol()
  portas.definirUso(current => ({ ...current, [runKey]: { execucao } }))
  const atualizarUso = (medicao?: MedicaoContexto) => portas.definirUso(current =>
    current[runKey]?.execucao === execucao ? { ...current, [runKey]: { ...current[runKey], execucao, medicao } } : current)
  let acumulado = acumuladoInicial
  return {
    onContextUsage: atualizarUso,
    onMemoryStatus: (memoria) => portas.definirUso(current => current[runKey]?.execucao === execucao
      ? { ...current, [runKey]: { ...current[runKey], memoria } } : current),
    onCheckpointInvalido: () => portas.avisar('O checkpoint não corresponde mais ao histórico. O agente usou o contexto original.'),
    onChunk: (pedaco) => {
      acumulado += pedaco
      const conteudo = acumulado
      portas.atualizarSessao(sessionId, (session) => ({
        ...session,
        chats: session.chats.map((chat) => chat.id === chatId ? {
          ...chat,
          messages: chat.messages.map((message) => (message.id === responseId && message.running) ? { ...message, content: conteudo } : message),
        } : chat),
      }))
    },
    onTool: (pedido: PedidoFerramenta) => {
      mexerFerramentas(sessionId, chatId, responseId, (cartoes) => [...cartoes, {
        id: pedido.id,
        ferramenta: pedido.ferramenta,
        alvo: String(pedido.argumentos.comando ?? pedido.argumentos.caminho ?? pedido.argumentos.padrao ?? ''),
        status: 'executando',
        ordem: proximaOrdemCartao(),
      }])
    },
    onApproval: (pedido: PedidoFerramenta, previaServidor?: string, allowSession?: boolean) => {
      const bruta = pedido.argumentos.conteudo
      // FATIA 12: a prévia do `excluir` vem do servidor (viu o disco); o resto usa o conteúdo do pedido.
      const previa = previaServidor ?? (typeof bruta === 'string' ? bruta.slice(0, 400) : undefined)
      mexerFerramentas(sessionId, chatId, responseId, (cartoes) => cartoes.map((carta) => carta.id === pedido.id ? { ...carta, status: 'aguardando', allowSession, ...(previa !== undefined ? { previa } : {}) } : carta))
    },
    onToolProgress: (id, texto) => {
      mexerFerramentas(sessionId, chatId, responseId, (cartoes) => cartoes.map((carta) => carta.id === id ? { ...carta, progresso: texto } : carta))
    },
    onCommandWaiting: (id) => {
      mexerFerramentas(sessionId, chatId, responseId, (cartoes) => cartoes.map((carta) => carta.id === id ? { ...carta, status: 'aguardando_continuacao' } : carta))
    },
    onToolResult: (id, ferramenta, ok, resumo, efeitoIniciado, fontesHistoricas, escolhasHistoricas) => {
      mexerFerramentas(sessionId, chatId, responseId, (cartoes) => cartoes.map((carta) => carta.id === id ? {
        ...carta,
        status: ok ? 'ok' : resumo.includes('dono negou') ? 'negado' : 'erro',
        resumo,
        ...(fontesHistoricas?.length ? { fontesHistoricas } : {}),
        ...(escolhasHistoricas?.length ? { escolhasHistoricas } : {}),
      } : carta))
      // O agente escreveu/apagou no disco: o Explorer mostra sem precisar resselecionar.
      if ((ok || efeitoIniciado) && (ferramenta === 'criar' || ferramenta === 'escrever' || ferramenta === 'excluir')) {
        portas.recarregarExplorador?.()
      }
    },
    onTeto: (iteracoes, teto) => {
      map.delete(runKey)
      mexerContinuar(sessionId, chatId, responseId, (cartoes) => [...cartoes, {
        id: `teto-${Date.now()}-${cartoes.length}`,
        status: 'aguardando',
        iteracoes,
        teto,
        ordem: proximaOrdemCartao(),
      }])
      portas.atualizarSessao(sessionId, (session) => {
        const next = portas.completarRun(session, chatId)
        return {
          ...next,
          updated: 'agora',
          chats: next.chats.map((chat) => chat.id === chatId ? {
            ...chat,
            messages: chat.messages.map((message) => (message.id === responseId && message.running) ? {
              ...message,
              content: acumulado,
              running: false,
              time: timeLabel(),
            } : message),
          } : chat),
        }
      })
    },
    onIteracao: (iteracao, teto, modelo) => {
      atualizarUso()
      portas.atualizarSessao(sessionId, (session) => ({
        ...session,
        chats: session.chats.map((chat) => chat.id === chatId ? {
          ...chat,
          messages: chat.messages.map((message) => (message.id === responseId && message.running) ? { ...message, model: modelo ?? message.model, iteracaoAtual: iteracao, tetoAtual: teto } : message),
        } : chat),
      }))
    },
    onDone: (modelo) => {
      map.delete(runKey)
      portas.atualizarSessao(sessionId, (session) => {
        const next = portas.completarRun(session, chatId)
        return {
          ...next,
          updated: 'agora',
          chats: next.chats.map((chat) => chat.id === chatId ? {
            ...chat,
            messages: chat.messages.map((message) => (message.id === responseId && message.running) ? {
              ...message,
              content: acumulado,
              model: modelo ?? message.model,
              running: false,
              time: timeLabel(),
            } : message),
          } : chat),
        }
      })
      aoConcluir?.()
    },
    onError: (code, mensagemErro, detalhe) => {
      if (code === 'limite') atualizarUso()
      if (code === 'fluxo' && aoFluxoMorto) {
        aoFluxoMorto()
        // Expirar o cartão também precisa encerrar o estado de trabalho.
      }
      map.delete(runKey)
      // Erro TRANSITÓRIO com retomada guardada: a bolha mostra o erro E o
      // cartão "continuar de onde parou" (o mesmo Continuar do teto).
      if (detalhe?.retomavel === true) {
        const iteracoes = detalhe.iteracoes ?? 0
        const teto = detalhe.teto ?? 25
        mexerContinuar(sessionId, chatId, responseId, (cartoes) => [...cartoes, {
          id: `retomar-${Date.now()}`,
          status: 'aguardando',
          iteracoes,
          teto,
          ordem: proximaOrdemCartao(),
          titulo: 'A resposta não terminou a tempo',
          motivo: 'Dá para continuar de onde parou — o que já foi feito não se perdeu.',
        }])
      }
      portas.atualizarSessao(sessionId, (session) => {
        const next = portas.completarRun(session, chatId)
        return {
          ...next,
          updated: 'agora',
          chats: next.chats.map((chat) => chat.id === chatId ? {
            ...chat,
            status: 'error',
            messages: chat.messages.map((message) => (message.id === responseId && message.running) ? {
              ...message,
              content: mensagemErro,
              running: false,
              erro: true,
              time: timeLabel(),
            } : message),
          } : chat),
        }
      })
    },
  }
}

  return { criarOuvintesAgir, mexerContinuar }
}

/** Fábrica — uma por instância do Workbench. */
export function criarExecucaoDeConversa(portas: PortasExecucaoDeConversa): ExecucaoDeConversa {
  const map = new Map<string, ControleAgir>()
  const { criarOuvintesAgir, mexerContinuar } = criarOuvintesDoRun(portas, map)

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
    const ouvintes = criarOuvintesAgir(sessionId, chatId, responseId, '', undefined, aoConcluir)
    ouvintes.onVisionAccepted = (evento) => portas.atualizarSessao(sessionId, (sessao) => marcarVisaoAceita(sessao, chatId, evento))
    ouvintes.onVisaoResultado = (evento) => portas.atualizarSessao(sessionId, (sessao) => aplicarResultadoVisao(sessao, chatId, evento))
    ouvintes.onMediadosResultado = (evento) => portas.atualizarSessao(sessionId, (sessao) => aplicarResultadoMediado(sessao, chatId, evento))
    ouvintes.onOriginaisResultado = (evento) => portas.atualizarSessao(sessionId, (sessao) => aplicarResultadoOriginais(sessao, chatId, evento))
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

  return { map, runKeyDe, fluxoDe, iniciar, identidadeDe, criarOuvintes: criarOuvintesAgir, mexerContinuar }
}
