import { useState } from 'react'
import { completeChatRun } from '../domain/sessionState'
import type { IExplorerSearchModule } from '../modules/explorer-search'
import { criarExecucaoDeConversa, type UsoPorChatDeRun } from '../services/sessions/execucaoDeConversa'
import type { Session } from '../types'
import { useTemporizadoresDeResposta } from './useAprovacaoLocal'
import { useEstadoConfirmado } from './useEstadoConfirmado'
import type { usePreferenciasPorChat } from './usePreferenciasPorChat'

interface Portas {
  sessionsRef: { current: Session[] }
  preferenciasPorChat: ReturnType<typeof usePreferenciasPorChat>
  notify: (mensagem: string) => void
  updateSession: (id: string, atualizar: (sessao: Session) => Session) => void
  explorerModuleRef: { current: IExplorerSearchModule | null | undefined }
}

export function useExecucaoDoWorkbench(portas: Portas) {
  const atuais = useEstadoConfirmado(portas)
  const pendingResponseTimers = useTemporizadoresDeResposta()
  const [usoPorChat, setUsoPorChat] = useState<Record<string, UsoPorChatDeRun>>({})
  const [execucaoDeConversa] = useState(() => criarExecucaoDeConversa({
    resolverModo: runKey => atuais.current.preferenciasPorChat._modeByChatMap()[runKey],
    resolverPermissao: key => atuais.current.preferenciasPorChat._permissionByChatMap()[key],
    obterSessao: id => atuais.current.sessionsRef.current.find(sessao => sessao.id === id),
    notificar: mensagem => atuais.current.notify(mensagem),
    atualizarSessao: (id, atualizar) => atuais.current.updateSession(id, atualizar),
    definirUso: setUsoPorChat,
    avisar: mensagem => atuais.current.notify(mensagem),
    completarRun: completeChatRun,
    recarregarExplorador: () => {
      const modulo = atuais.current.explorerModuleRef.current
      if (modulo) void modulo.explorer.refresh().catch(() => undefined)
    },
    timers: pendingResponseTimers,
    limparTimer: timer => window.clearTimeout(timer),
  }))

  return { execucaoDeConversa, usoPorChat, setUsoPorChat, pendingResponseTimers }
}
