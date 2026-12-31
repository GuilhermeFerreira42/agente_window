import { pedidoDeConfirmacao } from '../domain/dialogoConfirmacao'
import { reorderSessions } from '../domain/dragAndDrop'
import { podeEnviar } from '../domain/envioGuardas'
import { chatsVisiveis } from '../domain/chatsCicloVida'
import type { IExplorerSearchModule } from '../modules/explorer-search'
import { manageHistoryAccess } from '../services/sessions/historyAccessClient'
import type { Session } from '../types'
import { portaDialogos } from './portaDialogos'
import { AVISO_EDICAO_PENDENTE, avaliarAcaoComEdicaoPendente, temEdicaoPendenteNaSessao, type AcaoComEdicaoPendente } from './trocaDeSessao'

export function criarGuardaDeEdicao(
  explorer: IExplorerSearchModule | null | undefined,
  id: string,
  landingVisivel: boolean,
  notify: (texto: string) => void,
) {
  const temDirtyApp = () => Boolean(explorer && temEdicaoPendenteNaSessao(explorer.attach, id))
  const podeComAviso = (acao: AcaoComEdicaoPendente) => {
    const avaliacao = avaliarAcaoComEdicaoPendente(acao, { landingVisivel }, { temEdicaoPendente: temDirtyApp })
    if (avaliacao.autorizado) return true
    notify(avaliacao.aviso ?? AVISO_EDICAO_PENDENTE)
    return false
  }
  return { temDirtyApp, podeComAviso }
}

// S12-retomada (regra residual do síndico): a guarda da troca de contexto da
// landing (chat ↔ pasta de projeto) mora junto da guarda de edição — só lá se
// decide, com o mesmo aviso; o síndico só passa o handler à landing.
export function criarTrocaDeContextoDaLanding(
  podeComAviso: (acao: AcaoComEdicaoPendente) => boolean,
  setLandingContexto: (contexto: 'chat' | 'workspace') => void,
) {
  return (contexto: 'chat' | 'workspace'): void => {
    if (podeComAviso('contexto-landing')) setLandingContexto(contexto)
  }
}

export function criarAcoesDaListaDeSessoes(
  setSessions: (updater: (atual: Session[]) => Session[]) => void,
  notify: (texto: string) => void,
) {
  const updateSession = (id: string, updater: (sessao: Session) => Session) =>
    setSessions(atual => atual.map(sessao => sessao.id === id ? updater(sessao) : sessao))

  return {
    updateSession,
    markNestedChatRead: (id: string, chatId: string) => updateSession(id, sessao => ({
      ...sessao, chats: sessao.chats.map(chat => chat.id === chatId ? { ...chat, unread: false } : chat),
    })),
    handleReorderSessions: (de: string, para: string) => setSessions(atual => reorderSessions(atual, de, para) as Session[]),
    alternarFixada: (id: string) => updateSession(id, sessao => ({ ...sessao, pinned: !sessao.pinned })),
    renomear: (id: string, title: string) => updateSession(id, sessao => ({ ...sessao, title })),
    // N14 (2ª auditoria): rename local de chat filho (título persistido pela projeção).
    renomearChat: (id: string, chatId: string, title: string) => updateSession(id, sessao => ({
      ...sessao, chats: sessao.chats.map(chat => chat.id === chatId ? { ...chat, title: title.trim() || chat.title } : chat),
    })),
    // N13 (2ª auditoria): lida/não lida independente de conclusão e arquivamento.
    alternarLido: (id: string, chatId?: string) => updateSession(id, sessao => chatId
      ? { ...sessao, chats: sessao.chats.map(chat => chat.id === chatId ? { ...chat, unread: !chat.unread } : chat) }
      : { ...sessao, unread: !sessao.unread }),
    gerenciarAcessoAoHistorico(id: string, chatId: string) {
      void manageHistoryAccess(id, chatId, {
        confirm: texto => portaDialogos().confirmar(pedidoDeConfirmacao({
          texto, confirmar: 'Continuar', rotuloAcessivel: 'Confirmar acesso ao histórico',
          testId: 'historico-acesso-confirm',
          detalhe: texto.split('\n').slice(1).join('\n').replace(/\n{2,}/g, '\n\n').trim() || undefined,
        })),
        notify,
      })
    },
  }
}

export function criarNavegacaoDaListaDeSessoes(portas: {
  getSessions: () => Session[]
  abrir: (sessionId: string, chatId?: string) => boolean
  criarChat: (sessionId: string) => void
  excluindo: ReadonlySet<string>
  possuiPendencia: (sessionId: string) => boolean
  notificar: (aviso: string) => void
}) {
  return {
    abrirSessao(sessionId: string) {
      const sessao = portas.getSessions().find(item => item.id === sessionId)
      if (!sessao) return
      portas.abrir(sessionId, chatsVisiveis(sessao).length === 0 ? sessao.mainChatId : undefined)
    },
    criarChatNaSessao(sessionId: string) {
      const sessao = portas.getSessions().find(item => item.id === sessionId)
      if (!sessao || sessao.isDraft || sessao.archived || sessao.section === 'archived') return false
      const guarda = podeEnviar({ excluindo: portas.excluindo.has(sessionId), temPendencia: portas.possuiPendencia(sessionId) })
      if (!guarda.ok) {
        portas.notificar(guarda.aviso)
        return false
      }
      if (!portas.abrir(sessionId)) return false
      portas.criarChat(sessionId)
      return true
    },
  }
}
