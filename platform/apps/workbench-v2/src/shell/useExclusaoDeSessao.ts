// R4 — arquivamento e exclusão de sessão. Dona do estado local de `excluindo`
// e `falhasExclusao` e da ORQUESTRAÇÃO (promover a vizinha, limpar as chaves
// por chat, recibo honesto, retomada pendente). A regra de risco mora em
// domain/exclusaoConversa; a remoção do servidor continua sendo do client —
// aqui só se ligam as portas, na MESMA ordem de sempre.
import { useState } from 'react'
import type { ControleAgir } from '../bairros/2-inteligencia/casas/agir'
import { excluirConversa } from '../domain/exclusaoConversa'
import { getEditorTabsVisibleForSession } from '../domain/browserOwnership'
import { resolverAbaVisivel } from './abas'
import type { portaDialogos } from './portaDialogos'
import type { EditorTab, Session } from '../types'

/** O que a exclusão precisa dos recursos da sessão (browsers/abas). */
export interface RecursosSessao { editorTabs: EditorTab[] }

export interface PortasExclusaoDeSessao {
  /** Catálogo vivo (ref especular) — a sessão-alvo sai daqui no pedido. */
  sessoesAtuais: () => Session[]
  /** Execuções vivas do alvo: consulta por prefixo e remoção por identidade. */
  execucoesComPrefixo: (prefixo: string) => Array<[chave: string, controle: ControleAgir]>
  removerSeDono: (chave: string, dono: ControleAgir) => boolean
  removerTimersDaSessao: (id: string) => void
  /** Descarta timers e recursos (browsers/abas) da sessão. */
  removerRecursos: (id: string) => RecursosSessao
  removerCopiaDeRecuperacao: (id: string) => void
  /** Management: descarta o rascunho pendente do alvo (no-op se não houver). */
  descartarRascunho: (id: string) => void
  /** Coordenador: remove do catálogo e devolve o id da vizinha ('' = landing) ou undefined. */
  removerDoCatalogo: (id: string) => string | undefined
  esquecerSessao: (id: string) => void
  /** As 9 chaves por sessão (modelo/modo/permissão/rascunhos/histórico/diffs/checks/pastas). */
  limparChavesDaSessao: (id: string) => void
  /** Vizinha promovida: a aba de preferência dela (undefined = cair na landing). */
  abaDaVizinha: (sessaoId: string, recursos: RecursosSessao) => EditorTab | undefined
  ativarAba: (tab: EditorTab | undefined) => void
  definirRecursoAnteriorNoLayout: (id: string | undefined) => void
  definirTerminalVisivel: (visivel: boolean) => void
  notificar: (mensagem: string) => void
  /** Pedido/erro com código conhecido — portas do domínio de exclusão. */
  confirmar: (pedido: Parameters<ReturnType<typeof portaDialogos>['confirmar']>[0]) => ReturnType<ReturnType<typeof portaDialogos>['confirmar']>
  solicitarRemocao: (id: string, opcoes: { force?: boolean; expectedRevision: number; resumeCleanup?: boolean }) => Promise<'concluido' | 'limpeza_pendente'>
  ehSalvamentoIncerto: (erro: unknown) => boolean
  codigoDoErro: (erro: unknown) => string | undefined
  /** R6 — id de correlação devolvido pelo servidor (vincula aviso↔log). */
  idDeCorrelacaoDoErro?: (erro: unknown) => string | undefined
  /** Arquivar/restaurar (coordenador). undefined = nada a fazer. */
  transicaoDeArquivamento: (id: string) => { archived: boolean } | undefined
  sessaoAtivaId: () => string
  abaAtivaId: () => string | undefined
  definirAbaAtiva: (tabId: string | undefined) => void
  /** Grupos: leitura + atualização. */
  sessoes: () => Session[]
  atualizarSessao: (id: string, mexer: (sessao: Session) => Session) => void
  /** Retomada da limpeza pendente: tira o item do carregamento parcial. */
  filtrarCarregamentoParcial: (id: string) => void
}

/** Falha visível da exclusão (R6): mensagem humana + código estável + id de
 * correlação do servidor — nunca caminhos, nomes ou conteúdo. */
export interface FalhaExclusao { mensagem: string; codigo?: string; correlationId?: string }

export function useExclusaoDeSessao(p: PortasExclusaoDeSessao) {
  // P-C §2 — identidades em exclusão (suspensão de autosaves/envio) e falhas
  // visíveis: o alvo não sai da lista como sucesso antes da confirmação.
  const [excluindo, setExcluindo] = useState<ReadonlySet<string>>(new Set())
  const [falhasExclusao, setFalhasExclusao] = useState<Map<string, FalhaExclusao>>(new Map())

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
    const codigo = p.codigoDoErro(error)
    const correlationId = p.idDeCorrelacaoDoErro?.(error)
    setFalhasExclusao((current) => new Map(current).set(id, {
      mensagem: message,
      ...(codigo ? { codigo } : {}),
      ...(correlationId ? { correlationId } : {}),
    }))
    p.notificar(message)
  }

  /** Timers do coordenador (T7) + recursos do shell (abas/browsers). Nenhum dono é reimplementado. */
  const descartarRecursosDaSessao = (id: string): RecursosSessao => {
    p.removerTimersDaSessao(id)
    return p.removerRecursos(id)
  }

  const concluirExclusaoLocal = (id: string, preservarRecuperacao = false): void => {
    limparExcluindo(id)
    // Aviso de storage entra no MESMO recibo final: a exclusão concluiu e a
    // falha de limpeza local não pode sumir atrás de um "sucesso" genérico.
    let avisoLocal: string | undefined
    if (!preservarRecuperacao) {
      try { p.removerCopiaDeRecuperacao(id) } catch { avisoLocal = 'Sessão excluída; não foi possível limpar a cópia de recuperação no navegador.' }
    }
    // (R-003) Excluir um draft abandonado descarta o rascunho pendente do
    // Management (deleteNewSession dispose — SESSIONS.md §Drafts).
    p.descartarRascunho(id)
    // P-C §6 — o coordenador remove do catálogo atual e decide a promoção.
    const promoted = p.removerDoCatalogo(id)
    const nextResources = descartarRecursosDaSessao(id)
    p.esquecerSessao(id)
    // Registros por sessão — a regra de chave mora em `domain/limpezaDeSessao`.
    p.limparChavesDaSessao(id)
    // Promove a vizinha (ao excluir a ÚLTIMA, cai na landing: promoted = '').
    if (promoted !== undefined) {
      const nextTab = promoted ? p.abaDaVizinha(promoted, nextResources) : undefined
      p.ativarAba(nextTab)
      p.definirTerminalVisivel(false)
      // R-030 — excluir a sessão ativa é transição passiva: rebaseia o previous
      // para não capturar a sessão excluída (o que a re-adicionaria ao mapa após
      // o forget) e não restaurar layout ao promover a vizinha.
      p.definirRecursoAnteriorNoLayout(promoted || undefined)
    }
    p.notificar(avisoLocal ?? 'Sessão excluída')
  }

  const retomarLimpezaExclusao = async (id: string, revision: number): Promise<void> => {
    if (excluindo.has(id)) return
    marcarExcluindo(id)
    limparFalhaExclusao(id)
    try {
      const estado = await p.solicitarRemocao(id, { expectedRevision: revision, resumeCleanup: true })
      if (estado !== 'concluido') throw new Error('A limpeza dos anexos continua pendente.')
      concluirExclusaoLocal(id, true)
      p.filtrarCarregamentoParcial(id)
    } catch (error) {
      falhaDeExclusao(id, error)
    }
  }

  const handleToggleArchived = (id: string) => {
    const transition = p.transicaoDeArquivamento(id)
    if (!transition) return
    if (transition.archived) {
      const nextResources = descartarRecursosDaSessao(id)
      if (p.sessaoAtivaId() === id) {
        p.definirAbaAtiva(resolverAbaVisivel(getEditorTabsVisibleForSession(nextResources.editorTabs, id), p.abaAtivaId()))
        p.definirTerminalVisivel(false)
      }
      p.notificar('Sessão arquivada e browsers descartados')
    } else {
      p.notificar('Sessão restaurada')
    }
  }

  // (R-012) Atribui ou remove sessão de grupo customizado.
  const handleAssignGroup = (id: string, groupId: string) => {
    p.atualizarSessao(id, (sessao) => ({ ...sessao, customGroup: groupId }))
    p.notificar(`Sessão atribuída ao grupo "${groupId}"`)
  }
  const handleRemoveGroup = (id: string) => {
    const session = p.sessoes().find((s) => s.id === id)
    const groupName = session?.customGroup ?? ''
    p.atualizarSessao(id, (s) => ({ ...s, customGroup: undefined }))
    p.notificar(`Sessão removida do grupo "${groupName}"`)
  }

  // P-C §2 / P-T08 — a REGRA do fluxo mora em `domain/exclusaoConversa.ts`
  // (alvo e consequência antes da solicitação; worktree sujo com confirmação
  // própria; execução viva cancelada antes do DELETE; `limpeza_pendente`
  // retomável). Aqui só conectamos as portas — nenhuma decisão de risco no App.
  const handleDelete = async (id: string) => {
    if (excluindo.has(id)) return
    const alvo = p.sessoesAtuais().find((s) => s.id === id)
    if (!alvo) return
    // Só marca e limpa falhas após o aceite; captura execuções naquele momento,
    // não antes do diálogo assíncrono, e conserva controles não terminais.
    const resultado = await excluirConversa(
      { id, titulo: alvo.title, persistenciaRevisao: alvo.persistenceRevision ?? 0 },
      {
        confirmar: (pedido) => p.confirmar(pedido),
        comecar: () => { limparFalhaExclusao(id); marcarExcluindo(id) },
        solicitarRemocao: (opcoes) => p.solicitarRemocao(id, opcoes),
        cancelarExecucoes: async () => {
          const emVoo = p.execucoesComPrefixo(`${id}:`)
          const estados = await Promise.all(emVoo.map(async ([, controle]) => {
            try { return await controle.abortar() } catch { return 'pending' as const }
          }))
          if (estados.every((estado) => estado !== 'pending')) for (const [chave, controle] of emVoo) p.removerSeDono(chave, controle)
          return estados
        },
        concluir: () => concluirExclusaoLocal(id),
        // `session_save_uncertain`: nada foi pedido; a mensagem do dono da fila basta.
        falhar: (erro) => {
          if (p.ehSalvamentoIncerto(erro)) {
            limparExcluindo(id)
            p.notificar(erro instanceof Error ? erro.message : String(erro))
            return
          }
          falhaDeExclusao(id, erro)
        },
        codigoDoErro: (erro) => p.codigoDoErro(erro),
      },
    )
    if (resultado === 'cancelada') limparExcluindo(id)
  }

  return {
    excluindo, falhasExclusao,
    limparExcluindo, marcarExcluindo, limparFalhaExclusao, falhaDeExclusao,
    handleDelete, handleToggleArchived, handleAssignGroup, handleRemoveGroup,
    retomarLimpezaExclusao, concluirExclusaoLocal, descartarRecursosDaSessao,
  }
}
