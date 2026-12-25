import { removePersistedSession, SessionPersistenceError } from '../services/sessions/sessionsClient'
import { removeSessionRecovery } from '../services/sessions/sessionRecovery'
// ============================================================================
// shell/useExclusaoDeSessao.ts — S6/R4: arquivar, agrupar e excluir conversa.
//
// Extraído do síndico (`App.tsx`) SEM mudar comportamento:
//   - arquivar/restaurar descarta recursos da sessão e a aba ativa cai na
//     primeira aba visível da sessão (ou some com a sessão);
//   - atribuir/remover grupo customizado;
//   - exclusão com confirmação de alvo+consequência, `excluindo` suspenso até a
//     confirmação, cancelamento de execuções ANTES do DELETE, falha visível e
//     retomável, e `limpeza_pendente` que nunca vira sucesso silencioso.
//
// A REGRA do fluxo de exclusão mora em `domain/exclusaoConversa.ts`; o cancelamento
// em bloco mora em `execucaoDeConversa.cancelarTodasDaSessao` (P3). Este hook é o
// dono do ESTADO local (`excluindo`/`falhasExclusao`) e da orquestração da
// limpeza local; o App só conecta as portas (sem reimplementar regra nem estado).
// ============================================================================
import { useState } from 'react'
import type { EditorTab, Session } from '../types'
import { excluirConversa } from '../domain/exclusaoConversa'
import type { PedidoDialogo } from '../domain/dialogoConfirmacao'
import { getEditorTabsVisibleForSession } from '../domain/browserOwnership'
import { resolverAbaVisivel } from './abas'

export type EstadoCancelamentoDeExecucao =
  | 'cancelled'
  | 'cancelled_with_effects'
  | 'already_terminal'
  | 'pending'

export interface OpcoesRemocaoPersistida {
  force?: boolean
  expectedRevision: number
  resumeCleanup?: boolean
}

export interface PortasExclusaoDeSessao {
  /** Lista atual (para nomes de grupo e render do handler). */
  readonly sessions: readonly Session[]
  /** Leitura viva no disparo (o alvo/captura não pode vir de render antigo). */
  readonly getSessions: () => readonly Session[]
  readonly updateSession: (id: string, updater: (session: Session) => Session) => void
  readonly toggleSessionArchived: (id: string) => { archived: boolean } | undefined
  readonly activeSessionId: string
  readonly activeTabId: string | undefined
  readonly setActiveTabId: (id: string | undefined) => void
  readonly setTerminalVisible: (visible: boolean) => void
  readonly notify: (message: string) => void
  /** Recursos da sessão (T12/abas/browsers) descartados ao arquivar/excluir. */
  readonly limparTimersDaSessao: (id: string) => number
  readonly removerRecursosDaSessao: (id: string) => { editorTabs: EditorTab[] }
  /** Portas externas do fluxo (diálogo, persistência, execução e limpeza local). */
  readonly confirmar: (pedido: PedidoDialogo) => Promise<boolean>
  readonly removerPersistida: (
    id: string,
    opcoes: OpcoesRemocaoPersistida,
  ) => Promise<'concluido' | 'limpeza_pendente'>
  readonly cancelarTodasDaSessao: (id: string) => Promise<Array<{ estado: EstadoCancelamentoDeExecucao }>>
  readonly codigoDoErro: (erro: unknown) => string | undefined
  /** R6 — id de correlação devolvido pelo servidor (vincula aviso↔log). */
  readonly idDeCorrelacaoDoErro?: (erro: unknown) => string | undefined
  /** Devolve a mensagem quando o erro é `session_save_uncertain`; senão `undefined`. */
  readonly mensagemSaveIncerta: (erro: unknown) => string | undefined
  readonly removerRecuperacao: (id: string) => void
  readonly descartarRascunho: (id: string) => void
  readonly removerSessao: (id: string) => string | undefined
  readonly esquecerSessao: (id: string) => void
  readonly limparPreferenciasDaSessao: (id: string) => void
  readonly limparEstadoLocalDaSessao?: (id: string) => void
  /** Aba preferida da sessão promovida (faixa de abas, S7/R7). */
  readonly abaPreferidaDaSessao: (editorTabs: EditorTab[], sessionId: string) => EditorTab | undefined
  readonly ativarAbaDoEditor: (tab: EditorTab | undefined) => void
  /** Recurso anterior para a sincronização de layout por sessão. */
  readonly definirRecursoAnterior: (sessionId: string | undefined) => void
  readonly removerPendenciaDeCarregamento: (id: string) => void
}

/** Falha visível da exclusão (R6): mensagem humana + código estável + id de
 * correlação do servidor — nunca caminhos, nomes ou conteúdo. */
export interface FalhaExclusao { mensagem: string; codigo?: string; correlationId?: string }

type PortasDePersistencia = 'removerPersistida' | 'codigoDoErro' | 'mensagemSaveIncerta' | 'removerRecuperacao'

export function useExclusaoDeSessao(portas: Omit<PortasExclusaoDeSessao, PortasDePersistencia> & Partial<Pick<PortasExclusaoDeSessao, PortasDePersistencia>>) {
  const {
    sessions, getSessions, updateSession, toggleSessionArchived,
    activeSessionId, activeTabId, setActiveTabId, setTerminalVisible, notify,
    limparTimersDaSessao, removerRecursosDaSessao,
    confirmar, removerPersistida = removePersistedSession, cancelarTodasDaSessao,
    codigoDoErro = erro => erro instanceof SessionPersistenceError ? erro.code : undefined,
    idDeCorrelacaoDoErro,
    mensagemSaveIncerta = erro => erro instanceof SessionPersistenceError && erro.code === 'session_save_uncertain' ? erro.message : undefined,
    removerRecuperacao = removeSessionRecovery, descartarRascunho, removerSessao, esquecerSessao,
    limparPreferenciasDaSessao, limparEstadoLocalDaSessao,
    abaPreferidaDaSessao, ativarAbaDoEditor, definirRecursoAnterior,
    removerPendenciaDeCarregamento,
  } = portas

  // P-C §2 — identidades em exclusão (suspensão de autosaves/envio) e falhas
  // visíveis: o alvo não sai da lista como sucesso antes da confirmação.
  const [excluindo, setExcluindo] = useState<ReadonlySet<string>>(new Set())
  const [falhasExclusao, setFalhasExclusao] = useState<Map<string, FalhaExclusao>>(new Map())

  // T12 — limpeza de recursos de UI ao arquivar/excluir a sessão ativa: timers
  // do coordenador (T7) e recursos do shell (abas/browsers/layout).
  const descartarRecursosDaSessao = (id: string) => {
    limparTimersDaSessao(id)
    return removerRecursosDaSessao(id)
  }

  // R4/R7 (retomada S12): a seleção da aba a ativar após a exclusão — a aba
  // preferida da sessão promovida (ou nenhuma, na exclusão da última) — mora no
  // fluxo de exclusão, não no síndico. Terminal oculto e recurso anterior da
  // sincronização de layout acompanham a promoção, como sempre.
  const promoverSessaoAposExclusao = (promovida: string, editorTabs: EditorTab[]) => {
    const nextTab = promovida ? abaPreferidaDaSessao(editorTabs, promovida) : undefined
    ativarAbaDoEditor(nextTab)
    setTerminalVisible(false)
    definirRecursoAnterior(promovida || undefined)
  }

  const handleToggleArchived = (id: string) => {
    const transition = toggleSessionArchived(id)
    if (!transition) return
    if (transition.archived) {
      const nextResources = descartarRecursosDaSessao(id)
      if (activeSessionId === id) {
        setActiveTabId(resolverAbaVisivel(getEditorTabsVisibleForSession(nextResources.editorTabs, id), activeTabId))
        setTerminalVisible(false)
      }
      notify('Sessão arquivada e browsers descartados')
    } else {
      notify('Sessão restaurada')
    }
  }

  // (R-012) Atribui ou remove sessão de grupo customizado.
  const handleAssignGroup = (id: string, groupId: string) => {
    updateSession(id, (session) => ({ ...session, customGroup: groupId }))
    notify(`Sessão atribuída ao grupo "${groupId}"`)
  }
  const handleRemoveGroup = (id: string) => {
    const session = sessions.find((s) => s.id === id)
    const groupName = session?.customGroup ?? ''
    updateSession(id, (s) => ({ ...s, customGroup: undefined }))
    notify(`Sessão removida do grupo "${groupName}"`)
  }

  const limparExcluindo = (id: string) => {
    setExcluindo((current) => { const next = new Set(current); next.delete(id); return next })
  }
  const marcarExcluindo = (id: string) => setExcluindo((current) => new Set(current).add(id))
  const limparFalhaExclusao = (id: string) => setFalhasExclusao((current) => { const next = new Map(current); next.delete(id); return next })
  const falhaDeExclusao = (id: string, error: unknown) => {
    limparExcluindo(id)
    const message = error instanceof Error && error.message
      ? error.message
      : 'Não foi possível concluir a exclusão da conversa. Tente novamente.'
    const codigo = codigoDoErro(error)
    const correlationId = idDeCorrelacaoDoErro?.(error)
    setFalhasExclusao((current) => new Map(current).set(id, {
      mensagem: message,
      ...(codigo ? { codigo } : {}),
      ...(correlationId ? { correlationId } : {}),
    }))
    notify(message)
  }

  const concluirExclusaoLocal = (id: string, preservarRecuperacao = false) => {
    limparExcluindo(id)
    // Aviso de storage entra no MESMO recibo final: a exclusão concluiu e a
    // falha de limpeza local não pode sumir atrás de um "sucesso" genérico.
    let avisoLocal: string | undefined
    if (!preservarRecuperacao) {
      try {
        removerRecuperacao(id)
      } catch {
        avisoLocal = 'Sessão excluída; não foi possível limpar a cópia de recuperação no navegador.'
      }
    }
    // (R-003) Excluir um draft abandonado descarta o rascunho pendente do
    // Management (deleteNewSession dispose — SESSIONS.md §Drafts).
    descartarRascunho(id)
    // P-C §6 — o coordenador remove do catálogo atual e decide a promoção.
    const promoted = removerSessao(id)
    const nextResources = descartarRecursosDaSessao(id)
    esquecerSessao(id)
    // Registros por sessão (chave === id ou `id:` + chat/caminho): a regra de
    // chave mora em `domain/limpezaDeSessao` — um lugar só, sem 9 cópias.
    limparPreferenciasDaSessao(id)
    limparEstadoLocalDaSessao?.(id)
    // Promove a vizinha (ao excluir a ÚLTIMA, cai na landing: promoted = '').
    if (promoted !== undefined) {
      promoverSessaoAposExclusao(promoted, nextResources.editorTabs)
    }
    notify(avisoLocal ?? 'Sessão excluída')
  }

  // P-C §2 / P-T08 — a REGRA do fluxo mora em `domain/exclusaoConversa.ts`
  // (alvo e consequência antes da solicitação; worktree sujo com confirmação
  // própria; execução viva cancelada antes do DELETE; `limpeza_pendente`
  // retomável). Aqui só conectamos as portas — nenhuma decisão de risco no App.
  const handleDelete = async (id: string) => {
    if (excluindo.has(id)) return
    const alvo = getSessions().find((s) => s.id === id)
    if (!alvo) return
    // Só marca e limpa falhas após o aceite; captura execuções naquele momento,
    // não antes do diálogo assíncrono, e conserva controles não terminais.
    const resultado = await excluirConversa(
      { id, titulo: alvo.title, persistenciaRevisao: alvo.persistenceRevision ?? 0 },
      {
        confirmar,
        comecar: () => { limparFalhaExclusao(id); marcarExcluindo(id) },
        solicitarRemocao: (opcoes) => removerPersistida(id, opcoes),
        cancelarExecucoes: async () => {
          const resultados = await cancelarTodasDaSessao(id)
          return resultados.map(({ estado }) => estado)
        },
        concluir: () => concluirExclusaoLocal(id),
        // `session_save_uncertain`: nada foi pedido; a mensagem do dono da fila basta.
        falhar: (erro) => {
          const mensagem = mensagemSaveIncerta(erro)
          if (mensagem !== undefined) {
            limparExcluindo(id)
            notify(mensagem)
          } else {
            falhaDeExclusao(id, erro)
          }
        },
        codigoDoErro,
      },
    )
    if (resultado === 'cancelada') limparExcluindo(id)
  }

  const retomarLimpezaExclusao = async (id: string, revision: number) => {
    if (excluindo.has(id)) return
    marcarExcluindo(id)
    limparFalhaExclusao(id)
    try {
      const estado = await removerPersistida(id, { expectedRevision: revision, resumeCleanup: true })
      if (estado !== 'concluido') throw new Error('A limpeza dos anexos continua pendente.')
      concluirExclusaoLocal(id, true)
      removerPendenciaDeCarregamento(id)
    } catch (error) {
      falhaDeExclusao(id, error)
    }
  }

  return {
    excluindo,
    falhasExclusao,
    handleToggleArchived,
    handleAssignGroup,
    handleRemoveGroup,
    handleDelete,
    retomarLimpezaExclusao,
  }
}
