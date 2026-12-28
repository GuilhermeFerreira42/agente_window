// ============================================================================
// shell/useExclusaoDeChat.ts — C-CHATS: exclusão INDIVIDUAL de um chat.
//
// Espelho escopado de useExclusaoDeSessao (S6/R4): a sessão CONTINUA viva;
// só o alvo sai. A REGRA mora em `domain/exclusaoChat.ts`; este hook é o dono
// do ESTADO local (excluindoChats/falhasExclusaoChat) e da orquestração — o
// App só conecta as portas (sem reimplementar regra nem estado).
//
// Depois da confirmação do servidor: lista local atualizada pela regra pura,
// preferências/rascunhos/recibos DO CHAT descartados, timers do chat limpos,
// revisão da sessão adotada da resposta (sem F5 e sem gravação fantasma).
// ============================================================================
import { useState } from 'react'
import type { Session } from '../types'
import { excluirChat, chaveDeExclusaoChat, type ConfirmarDialogo } from '../domain/exclusaoChat'
import { removerChatLocal, proximoChatVisivel } from '../domain/chatsCicloVida'
import { removePersistedChat } from '../services/sessions/sessionsClient'
import { limparRecibosDoChat } from '../domain/rascunhoTransferencia'
import { SessionPersistenceError } from '../services/sessions/sessionsClient'
import type { EstadoCancelamentoAgir } from '../bairros/2-inteligencia/casas/agir'

/** Falha visível da exclusão do chat: mensagem humana + código estável +
 * correlação do servidor — nunca caminhos, nomes ou conteúdo. */
export interface FalhaExclusaoDoChat {
  mensagem: string
  codigo?: string
  correlationId?: string
  /** Revisão do tombstone quando a exclusão ficou PENDENTE no servidor
   * (a retomada vale contra ele — nunca contra a revisão atual do registro). */
  chatDeletionRevision?: number
  titulo?: string
}

export interface PortasExclusaoDeChat {
  getSessions: () => readonly Session[]
  updateSession: (id: string, updater: (session: Session) => Session) => void
  activateChat: (sessionId: string, chatId: string) => void
  limparSelecaoDoChat: (sessionId: string) => void
  confirmar: ConfirmarDialogo
  cancelExecuteDoChat: (sessionId: string, chatId: string) => Promise<Array<{ estado: EstadoCancelamentoAgir }>>
  limparPreferenciasDoChat: (chatKey: string) => void
  limparTimersDoChat: (sessionId: string, chatId: string) => void
  notify: (mensagem: string) => void
  codigoDoErro?: (erro: unknown) => string | undefined
  idDeCorrelacaoDoErro?: (erro: unknown) => string | undefined
}

export function useExclusaoDeChat({
  getSessions, updateSession, activateChat, limparSelecaoDoChat,
  confirmar, cancelExecuteDoChat, limparPreferenciasDoChat, limparTimersDoChat, notify,
  codigoDoErro = erro => (erro instanceof SessionPersistenceError ? erro.code : undefined),
  idDeCorrelacaoDoErro = erro => (erro instanceof SessionPersistenceError ? erro.correlationId : undefined),
}: PortasExclusaoDeChat) {
  const [excluindoChats, setExcluindoChats] = useState<ReadonlySet<string>>(new Set())
  const [falhasExclusaoChat, setFalhasExclusaoChat] = useState<ReadonlyMap<string, FalhaExclusaoDoChat>>(new Map())

  const limpar = (chave: string) => setExcluindoChats((atual) => {
    if (!atual.has(chave)) return atual
    const proximo = new Set(atual); proximo.delete(chave); return proximo
  })
  const marcar = (chave: string) => setExcluindoChats((atual) => new Set(atual).add(chave))
  const limparFalha = (chave: string) => setFalhasExclusaoChat((atual) => {
    if (!atual.has(chave)) return atual
    const proximo = new Map(atual); proximo.delete(chave); return proximo
  })
  const falhaDeExclusao = (chave: string, erro: unknown, titulo?: string) => {
    limpar(chave)
    const mensagem = erro instanceof Error && erro.message
      ? erro.message
      : 'Não foi possível concluir a exclusão desta conversa. Tente novamente.'
    const codigo = codigoDoErro(erro)
    const correlationId = idDeCorrelacaoDoErro?.(erro)
    const chatDeletionRevision = erro instanceof SessionPersistenceError ? erro.deletionRevision : undefined
    setFalhasExclusaoChat((atual) => new Map(atual).set(chave, {
      mensagem,
      ...(codigo ? { codigo } : {}),
      ...(correlationId ? { correlationId } : {}),
      ...(chatDeletionRevision !== undefined ? { chatDeletionRevision } : {}),
      ...(titulo ? { titulo } : {}),
    }))
    notify(mensagem)
  }

  const concluirExclusaoLocal = (sessionId: string, chatId: string, revision?: number) => {
    const chave = chaveDeExclusaoChat(sessionId, chatId)
    limpar(chave)
    limparFalha(chave)
    const alvo = getSessions().find((session) => session.id === sessionId)
    const proximo = alvo ? proximoChatVisivel(alvo, chatId) : undefined
    // Lista local pela regra pura (outros chats intactos) + revisão adotada
    // da resposta comprometida — sem F5 e sem gravar de novo o que o
    // servidor acabou de publicar.
    updateSession(sessionId, (session) => {
      const semChat = removerChatLocal(session, chatId)
      return revision !== undefined ? { ...semChat, persistenceRevision: revision } : semChat
    })
    limparTimersDoChat(sessionId, chatId)
    limparRecibosDoChat(sessionId, chatId)
    limparPreferenciasDoChat(chave)
    if (proximo) activateChat(sessionId, proximo)
    else limparSelecaoDoChat(sessionId)
    notify('Conversa excluída')
  }

  const handleDeleteChat = async (sessionId: string, chatId: string) => {
    const chave = chaveDeExclusaoChat(sessionId, chatId)
    if (excluindoChats.has(chave)) return
    const sessao = getSessions().find((session) => session.id === sessionId)
    const alvo = sessao?.chats.find((chat) => chat.id === chatId)
    if (!sessao || !alvo) return
    if (sessao.mainChatId === chatId) {
      notify('O chat principal não é excluído individualmente — use “Excluir conversa”.')
      return
    }
    let revisionConhecida: number | undefined
    const resultado = await excluirChat(
      { sessionId, chatId, titulo: alvo.title, persistenciaRevisao: sessao.persistenceRevision ?? 0 },
      {
        confirmar,
        comecar: () => { limparFalha(chave); marcar(chave) },
        solicitarRemocao: (opcoes) => removePersistedChat(sessionId, chatId, opcoes).then((resposta) => {
          revisionConhecida = resposta.revision
          return resposta.estado
        }),
        cancelarExecucoes: async () => {
          const resultados = await cancelExecuteDoChat(sessionId, chatId)
          return resultados.map(({ estado }) => estado)
        },
        concluir: () => concluirExclusaoLocal(sessionId, chatId, revisionConhecida),
        falhar: (erro) => falhaDeExclusao(chave, erro, alvo.title),
      },
    )
    if (resultado === 'cancelada') limpar(chave)
  }

  /** Retomada EXPLÍCITA de uma exclusão pendente (reinício interrompeu alguma
   * fronteira): a revisão esperada é a do TOMBSTONE — saves posteriores de
   * outros chats não a invalidam; nada é retomado implicitamente. */
  const retomarExclusaoDeChat = async (sessionId: string, chatId: string, revision: number) => {
    const chave = chaveDeExclusaoChat(sessionId, chatId)
    if (excluindoChats.has(chave)) return
    limparFalha(chave)
    marcar(chave)
    try {
      const resposta = await removePersistedChat(sessionId, chatId, { expectedRevision: revision, resumeCleanup: true })
      if (resposta.estado === 'limpeza_pendente') {
        falhaDeExclusao(chave, new Error('A exclusão foi registrada, mas a limpeza ainda não concluiu. Tente retomar novamente.'))
        return
      }
      concluirExclusaoLocal(sessionId, chatId, resposta.revision)
    } catch (erro) {
      const titulo = getSessions().find((session) => session.id === sessionId)?.chats.find((chat) => chat.id === chatId)?.title
      falhaDeExclusao(chave, erro, titulo)
    }
  }

  return {
    excluindoChats,
    falhasExclusaoChat,
    handleDeleteChat,
    retomarExclusaoDeChat,
  }
}
