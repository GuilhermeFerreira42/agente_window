import { pedidoDeConfirmacao } from '../domain/dialogoConfirmacao'
import { reorderSessions } from '../domain/dragAndDrop'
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
