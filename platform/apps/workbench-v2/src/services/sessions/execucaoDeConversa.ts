// ============================================================================
// services/sessions/execucaoDeConversa.ts — T7 da "Continuação do saneamento".
// (T11 — as decisões de cartão, decidirFerramenta/decidirAguardarComando/
// decidirContinuar, vivem aqui também: mesmo registro, mesmo mexedor de cartões.).
// (T12 — a regra de limpeza dos timers de resposta pendentes por sessão/chat
// vive aqui: o App injeta o mapa e o clearTimeout; ninguém reimplementa o prefixo.).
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
  DecisaoAprovacao,
  EstadoCancelamentoAgir,
} from '../../bairros/2-inteligencia/casas/agir'
import { continuarAgir, enviarAgir, prepararExecucaoAgir, responderAprovacao, responderAguardarComando } from '../../bairros/2-inteligencia/casas/agir'
import type { ContinuarNoChat, FerramentaNoChat, Session } from '../../types'
import { timeLabel } from '../../domain/appRuntime'
import { updateSessionAndChatStatus } from '../../domain/sessionState'
import { chaveDaSessao } from '../../domain/limpezaDeSessao'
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
  /** T12 — mapa dos timers de resposta pendentes (chave `sessao:chat`); vive no App, a regra de limpeza fica aqui. */
  timers: Map<string, number>
  /** T12 — clearTimeout injetável (window no app; fake nos testes). */
  limparTimer: (timer: number) => void
}

export interface ExecucaoDeConversa {
  /** runKey = `${sessionId}:${chatId}`. */
  runKeyDe: (sessionId: string, chatId: string) => string
  /** flux = `${sessionId}:${chatId}:${responseId}`. */
  fluxoDe: (sessionId: string, chatId: string, responseId: string) => string
  iniciar: (entrada: EntradaIniciarConversa) => void
  identidadeDe: (sessionId: string, chatId: string) => IdentidadeExecucaoAgir | null
  /** Verifica se há execução ativa para o runKey. */
  temExecucao: (runKey: string) => boolean
  /** Obtém todos os controles de uma sessão (para cancelamento em bloco). */
  obterControlesDaSessao: (sessionId: string) => Array<{ runKey: string; controle: ControleAgir }>
  /** Cancela TODAS as execuções de uma sessão; devolve estado de cada uma. Remove do registro as que NÃO ficaram 'pending'. */
  cancelarTodasDaSessao: (sessionId: string) => Promise<Array<{ runKey: string; estado: EstadoCancelamentoAgir }>>
  /** Cancela SÓ as execuções de UM chat; devolve estado de cada uma. Remove do registro as que NÃO ficaram 'pending'. */
  cancelarExecucoesDoChat: (sessionId: string, chatId: string) => Promise<Array<{ runKey: string; estado: EstadoCancelamentoAgir }>>
  /** Remove uma execução específica do registro (usado após cancelamento bem-sucedido). */
  removerExecucao: (runKey: string) => void
  /** Ouvintes de UMA resposta — o fluxo "continuar" reabre o MESMO fluxo e usa a mesma criação. */
  criarOuvintes: (sessionId: string, chatId: string, responseId: string, acumuladoInicial: string, aoFluxoMorto?: () => void, aoConcluir?: () => void) => OuvintesAgir
  /** Atualiza os cartões "continuar?" da resposta (mesmo mexedor interno). */
  mexerContinuar: (sessionId: string, chatId: string, responseId: string, mexer: (cartoes: ContinuarNoChat[]) => ContinuarNoChat[]) => void
  /** Decisão sobre cartão de ferramenta (T11): atualiza o cartão e chama o cliente. */
  decidirFerramenta: (sessionId: string, chatId: string, messageId: string, ferramentaId: string, decisao: DecisaoAprovacao) => void
  /** Resposta ao timeout de comando one-shot (T11). */
  decidirAguardarComando: (sessionId: string, chatId: string, messageId: string, ferramentaId: string, decisao: 'continuar' | 'parar') => void
  /** Decisão do cartão "continuar?" (T11): continuar reabre o MESMO fluxo. */
  decidirContinuar: (sessionId: string, chatId: string, messageId: string, continuarId: string, decisao: 'continuar' | 'parar') => void
  /** T12 — limpa os timers de resposta pendentes de UM chat (chave `sessao:chat`). */
  limparTimersDoChat: (sessionId: string, chatId: string) => void
  /** T12 — limpa os timers de resposta pendentes de TODA a sessão (chaves `sessao:*`). Devolve quantos limpou. */
  limparTimersDaSessao: (sessionId: string) => number
  /** TEST ONLY — registra um controle para testes de integração. */
  registrarControleParaTeste: (runKey: string, controle: ControleAgir) => void
}

/** Cria os ouvintes de UMA resposta — Symbol() guarda o run obsoleto; ordem só avança. */
function criarOuvintesDoRun(portas: PortasExecucaoDeConversa, map: Map<string, ControleAgir>): {
  criarOuvintesAgir: (sessionId: string, chatId: string, responseId: string, acumuladoInicial: string, aoFluxoMorto?: () => void, aoConcluir?: () => void, controleDoRun?: () => ControleAgir) => OuvintesAgir
  mexerContinuar: (sessionId: string, chatId: string, responseId: string, mexer: (cartoes: ContinuarNoChat[]) => ContinuarNoChat[]) => void
  mexerFerramentas: (sessionId: string, chatId: string, responseId: string, mexer: (cartoes: FerramentaNoChat[]) => FerramentaNoChat[]) => void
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
  controleDoRun?: () => ControleAgir,
): OuvintesAgir => {
  const runKey = `${sessionId}:${chatId}`
  const capturado = map.get(runKey)
  const pertenceAoRun = () => map.get(runKey) === (controleDoRun ? controleDoRun() : capturado)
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
        inicioEm: Date.now(),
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
        fimEm: Date.now(),
        ...(fontesHistoricas?.length ? { fontesHistoricas } : {}),
        ...(escolhasHistoricas?.length ? { escolhasHistoricas } : {}),
      } : carta))
      // O agente escreveu/apagou no disco: o Explorer mostra sem precisar resselecionar.
      if ((ok || efeitoIniciado) && (ferramenta === 'criar' || ferramenta === 'escrever' || ferramenta === 'excluir')) {
        portas.recarregarExplorador?.()
      }
    },
    onTeto: (iteracoes, teto) => {
      if (!pertenceAoRun()) return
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
      if (!pertenceAoRun()) return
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
      if (!pertenceAoRun()) return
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

  return { criarOuvintesAgir, mexerContinuar, mexerFerramentas }
}

/** Fábrica — uma por instância do Workbench. */
export function criarExecucaoDeConversa(portas: PortasExecucaoDeConversa): ExecucaoDeConversa {
  const map = new Map<string, ControleAgir>()
  const { criarOuvintesAgir, mexerContinuar, mexerFerramentas } = criarOuvintesDoRun(portas, map)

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
    const ouvintes = criarOuvintesAgir(sessionId, chatId, responseId, '', undefined, aoConcluir, () => controle)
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
      if (canceladaAntesDoInicio || map.get(runKey) !== controle) return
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
      if (canceladaAntesDoInicio || map.get(runKey) !== controle) return
      ouvintes.onError('configuracao', erro instanceof Error ? erro.message : 'Não foi possível preparar a execução.')
    })
  }

  /** T11 — o dono respondeu um cartão; o servidor grava grants de sessão após validar o contexto. */
  const decidirFerramenta = (sessionId: string, chatId: string, messageId: string, ferramentaId: string, decisao: DecisaoAprovacao): void => {
    const sessao = portas.obterSessao(sessionId)
    const chat = sessao?.chats.find((item) => item.id === chatId)
    const carta = chat?.messages.find((item) => item.id === messageId)?.ferramentas?.find((item) => item.id === ferramentaId)
    if (!sessao || !carta || carta.status !== 'aguardando') return
    const marcar = (status: FerramentaNoChat['status']): void => {
      mexerFerramentas(sessionId, chatId, messageId, (cartoes) => cartoes.map((uma) => uma.id === carta.id ? { ...uma, status } : uma))
    }
    marcar('executando')
    const identidade = map.get(runKeyDe(sessionId, chatId))?.identidade() ?? null
    void responderAprovacao(sessionId, `${sessionId}:${chatId}:${messageId}`, carta.id, decisao, identidade).then((aceita) => {
      if (!aceita) marcar('expirado') // o fluxo já não esperava (recarregou/terminou)
    })
  }

  /** T11 — resposta ao timeout de um processo one-shot (não usa nem altera PTY humano). */
  const decidirAguardarComando = (sessionId: string, chatId: string, messageId: string, ferramentaId: string, decisao: 'continuar' | 'parar'): void => {
    const sessao = portas.obterSessao(sessionId)
    const carta = sessao?.chats.find((chat) => chat.id === chatId)?.messages.find((item) => item.id === messageId)?.ferramentas?.find((item) => item.id === ferramentaId)
    if (!sessao || !carta || carta.status !== 'aguardando_continuacao') return
    mexerFerramentas(sessionId, chatId, messageId, (cartoes) => cartoes.map((item) => item.id === ferramentaId ? { ...item, status: 'executando' } : item))
    const fluxo = `${sessionId}:${chatId}:${messageId}`
    const identidade = map.get(runKeyDe(sessionId, chatId))?.identidade() ?? null
    void responderAguardarComando(sessionId, chatId, fluxo, ferramentaId, decisao, identidade).then((aceita) => {
      if (aceita) return
      mexerFerramentas(sessionId, chatId, messageId, (cartoes) => cartoes.map((item) => item.id === ferramentaId ? { ...item, status: 'expirado', resumo: 'A espera do comando expirou; ele não foi retomado.' } : item))
    })
  }

  /** T11 — o dono respondeu o cartão "continuar?" (FATIA 11): continuar reabre o fio no MESMO fluxo; parar morre limpo. */
  const decidirContinuar = (sessionId: string, chatId: string, messageId: string, continuarId: string, decisao: 'continuar' | 'parar'): void => {
    const sessao = portas.obterSessao(sessionId)
    const mensagem = sessao?.chats.find((item) => item.id === chatId)?.messages.find((item) => item.id === messageId)
    const pausa = mensagem?.continuar?.find((item) => item.id === continuarId)
    if (!sessao || !mensagem || !pausa || pausa.status !== 'aguardando') return
    const marcar = (status: ContinuarNoChat['status']): void => {
      mexerContinuar(sessionId, chatId, messageId, (cartoes) => cartoes.map((uma) => uma.id === pausa.id ? { ...uma, status } : uma))
    }
    if (decisao === 'parar') {
      marcar('parado')
      return
    }
    marcar('continuado')
    // Reabre a corrida na MESMA bolha: o texto continua de onde parou.
    const runKey = runKeyDe(sessionId, chatId)
    map.get(runKey)?.abortar()
    portas.atualizarSessao(sessionId, (session) => {
      const next = updateSessionAndChatStatus(session, chatId, 'working')
      return {
        ...next,
        chats: next.chats.map((chat) => chat.id === chatId ? {
          ...chat,
          messages: chat.messages.map((uma) => uma.id === messageId ? { ...uma, running: true } : uma),
        } : chat),
      }
    })
    const controle = continuarAgir(
      sessionId,
      chatId,
      `${sessionId}:${chatId}:${messageId}`,
      criarOuvintesAgir(sessionId, chatId, messageId, mensagem.content, () => marcar('expirado'), undefined, () => controle),
    )
    map.set(runKey, controle)
  }

  /** T12 — a regra "qual timer pertence à sessão" mora em domain/limpezaDeSessao; aqui só a limpeza do mapa injetado. */
  const limparTimersDoChat = (sessionId: string, chatId: string): void => {
    const chave = runKeyDe(sessionId, chatId)
    const timer = portas.timers.get(chave)
    if (timer !== undefined) { portas.limparTimer(timer); portas.timers.delete(chave) }
  }
  const limparTimersDaSessao = (sessionId: string): number => {
    let limpos = 0
    for (const [chave, timer] of portas.timers) {
      if (chaveDaSessao(chave, sessionId)) { portas.limparTimer(timer); portas.timers.delete(chave); limpos += 1 }
    }
    return limpos
  }

  /** P3 — verifica se há execução ativa para o runKey (sem expor o Map). */
  const temExecucao = (runKey: string): boolean => map.has(runKey)

  /** P3 — obtém todos os controles de uma sessão (para cancelamento em bloco). */
  const obterControlesDaSessao = (sessionId: string): Array<{ runKey: string; controle: ControleAgir }> => {
    const prefixo = `${sessionId}:`
    const resultado: Array<{ runKey: string; controle: ControleAgir }> = []
    for (const [runKey, controle] of map) {
      if (runKey.startsWith(prefixo)) resultado.push({ runKey, controle })
    }
    return resultado
  }

  /** P3 — cancela TODAS as execuções de uma sessão; devolve estado de cada uma.
   * Captura os pares chave/controle no início; aguarda todas as respostas.
   * Trata rejeição individual como 'pending'.
   * Se qualquer uma ficar 'pending', preserva TODO o conjunto (não remove nada).
   * Quando TODAS forem terminais (não 'pending'), remove SOMENTE os controles
   * ainda idênticos aos capturados (protege substituição durante a espera). */
  const cancelarTodasDaSessao = async (sessionId: string): Promise<Array<{ runKey: string; estado: EstadoCancelamentoAgir }>> => {
    // Captura snapshot dos controles no início (protege contra substituição durante a espera)
    const snapshot = obterControlesDaSessao(sessionId).map(({ runKey, controle }) => ({ runKey, controle }))
    if (snapshot.length === 0) return []

    const resultados = await Promise.all(snapshot.map(async ({ runKey, controle }) => {
      try {
        return { runKey, estado: await controle.abortar() }
      } catch {
        return { runKey, estado: 'pending' as EstadoCancelamentoAgir }
      }
    }))

    if (resultados.every(({ estado }) => estado !== 'pending')) {
      for (const { runKey, controle } of snapshot) {
        if (map.get(runKey) === controle) map.delete(runKey)
      }
    }
    return resultados
  }

  /** C-CHATS — mesma semântica da versão da sessão, restrita ao runKey do chat. */
  const cancelarExecucoesDoChat = async (sessionId: string, chatId: string): Promise<Array<{ runKey: string; estado: EstadoCancelamentoAgir }>> => {
    const runKey = `${sessionId}:${chatId}`
    const snapshot = obterControlesDaSessao(sessionId).filter(({ runKey: chave }) => chave === runKey)
    if (snapshot.length === 0) return []
    const resultados = await Promise.all(snapshot.map(async ({ controle }) => {
      try {
        return { runKey, estado: await controle.abortar() }
      } catch {
        return { runKey, estado: 'pending' as EstadoCancelamentoAgir }
      }
    }))
    if (resultados.every(({ estado }) => estado !== 'pending')) {
      for (const { runKey: chave, controle } of snapshot) {
        if (map.get(chave) === controle) map.delete(chave)
      }
    }
    return resultados
  }

  /** P3 — remove uma execução específica do registro (usado após cancelamento bem-sucedido). */
  const removerExecucao = (runKey: string): void => {
    map.delete(runKey)
  }

  /** TEST-ONLY — registra um controle diretamente no mapa (para testes unitários dos deciders). */
  const registrarControleParaTeste = (runKey: string, controle: ControleAgir): void => {
    map.set(runKey, controle)
  }

  return { runKeyDe, fluxoDe, iniciar, identidadeDe, temExecucao, obterControlesDaSessao, cancelarTodasDaSessao, cancelarExecucoesDoChat, removerExecucao, registrarControleParaTeste, criarOuvintes: criarOuvintesAgir, mexerContinuar, decidirFerramenta, decidirAguardarComando, decidirContinuar, limparTimersDoChat, limparTimersDaSessao }
}
