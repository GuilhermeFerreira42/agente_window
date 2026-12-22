import { useEffect, useRef, useState } from 'react'
import { updateSessionAndChatStatus } from '../domain/sessionState'
import { agendarConclusaoAprovacao, APROVACAO_LOCAL_SINAL_MS } from '../services/sessions/aprovacaoDeExecucao'
import type { Session } from '../types'

interface PortasAprovacaoLocal {
  sessionsRef: { current: Session[] }
  atualizarSessao: (sessionId: string, atualizar: (session: Session) => Session) => void
  completarRun: (session: Session, chatId: string) => Session
  timers: Map<string, number>
}

export function useAprovacaoLocal({ sessionsRef, atualizarSessao, completarRun, timers }: PortasAprovacaoLocal) {
  const [approved, setApproved] = useState(false)
  const temporizadorDoSinal = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(temporizadorDoSinal.current), [])

  const handleApprove = (sessionId: string, chatId?: string) => {
    const sessao = sessionsRef.current.find(session => session.id === sessionId)
    if (!sessao) return
    const targetChatId = chatId ?? sessao.mainChatId
    atualizarSessao(sessionId, session => {
      const next = updateSessionAndChatStatus(session, targetChatId, 'working')
      return {
        ...next,
        approval: undefined,
        chats: next.chats.map(chat => chat.id === targetChatId ? { ...chat, approval: undefined } : chat),
      }
    })
    setApproved(true)
    window.clearTimeout(temporizadorDoSinal.current)
    temporizadorDoSinal.current = window.setTimeout(() => setApproved(false), APROVACAO_LOCAL_SINAL_MS)
    agendarConclusaoAprovacao(`${sessionId}:${targetChatId}`, {
      timers,
      agendar: (fn, atraso) => window.setTimeout(fn, atraso),
      limpar: timer => window.clearTimeout(timer),
      concluir: () => atualizarSessao(sessionId, session => ({ ...completarRun(session, targetChatId), approval: undefined })),
    })
  }

  return { approved, handleApprove }
}

export function useTemporizadoresDeResposta() {
  const [timers] = useState(() => new Map<string, number>())
  useEffect(() => () => {
    for (const timer of timers.values()) window.clearTimeout(timer)
    timers.clear()
  }, [timers])
  return timers
}
