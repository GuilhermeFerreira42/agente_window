import { useRef } from 'react'
import type { ModoAgir } from '../bairros/2-inteligencia/casas/agir'
import { resolveActiveChatId } from '../domain/sessionState'
import type { ExecucaoDeConversa } from '../services/sessions/execucaoDeConversa'
import { pararExecucoes } from '../services/sessions/pararExecucoes'
import { criarRegeneracaoDeConversa, type PortasRegeneracaoDeConversa } from '../services/sessions/regeneracaoDeConversa'
import { retomarAnexos } from '../services/sessions/retomarAnexos'
import type { Session } from '../types'

interface PortasComandosDeExecucao {
  sessaoId: string
  chatId: string
  sessionsRef: { current: Session[] }
  navegacaoEnvio: { current: { epoca: number; landing: boolean } }
  hydrationView: { current: { activeSessionId: string } }
  activeChatRef: { current: Readonly<Record<string, string>> }
  obterModelo: (chave: string) => string
  obterModo: (chave: string) => ModoAgir | undefined
  modeloAtual: PortasRegeneracaoDeConversa['modeloAtual']
  modoAtual: PortasRegeneracaoDeConversa['modoAtual']
  execucao: Pick<ExecucaoDeConversa, 'temExecucao' | 'obterControlesDaSessao' | 'removerExecucao' | 'limparTimersDoChat'>
  excluindo: ReadonlySet<string>
  atualizarSessao: PortasRegeneracaoDeConversa['atualizarSessao']
  iniciarRun: PortasRegeneracaoDeConversa['iniciarRun']
  timers: Map<string, number>
  tempo: PortasRegeneracaoDeConversa['tempo']
  notificar: PortasRegeneracaoDeConversa['notificar']
}

export function useComandosDeExecucao(portas: PortasComandosDeExecucao) {
  const pendentes = useRef(new Set<string>()).current
  const obterSessao = (id: string) => portas.sessionsRef.current.find(sessao => sessao.id === id)
  const epoca = () => portas.navegacaoEnvio.current.epoca
  const landingVisivel = () => portas.navegacaoEnvio.current.landing
  const sessaoAtiva = () => portas.hydrationView.current.activeSessionId
  const { modeloAtual, modoAtual, execucao, atualizarSessao, iniciarRun, tempo, notificar } = portas

  const regeneracao = criarRegeneracaoDeConversa({
    obterSessao,
    chatAtivo: sessao => resolveActiveChatId(sessao, portas.activeChatRef.current),
    sessaoAtiva,
    landingVisivel,
    epoca,
    modeloAtual,
    modoAtual,
    temExecucaoEmVoo: execucao.temExecucao,
    atualizarSessao,
    limparTemporizadorPendente: chave => {
      const timer = portas.timers.get(chave)
      if (timer !== undefined) {
        window.clearTimeout(timer)
        portas.timers.delete(chave)
      }
    },
    tempo,
    notificar,
    pendentes,
    iniciarRun,
  })

  const handleStop = (sessionId = portas.sessaoId, chatId = portas.chatId) =>
    pararExecucoes(sessionId, {
      chatId,
      execucaoDeConversa: execucao,
      atualizar: atualizarSessao,
      limparTemporizadores: execucao.limparTimersDoChat,
      tempo,
      notificar,
    })

  const handleRetomarOriginais = (chatId: string, messageId: string) => {
    const sessionId = portas.sessaoId
    const chave = `${sessionId}:${chatId}`
    return retomarAnexos({
      sessionId, chatId, messageId,
      modo: portas.obterModo(chave) ?? 'agent',
      token: portas.obterModelo(chave),
      portas: {
        obterSessao,
        epoca,
        contexto: () => ({ landing: landingVisivel(), sessaoAtiva: sessaoAtiva(), chatsAtivos: portas.activeChatRef.current }),
        modeloAtual,
        modoAtual,
        ativa: execucao.temExecucao,
        excluindo: id => portas.excluindo.has(id),
        pendentes,
        atualizarSessao,
        iniciar: ({ sessionId, chatId, responseId, historico, selecao, opcoes }) =>
          iniciarRun(sessionId, chatId, responseId, historico, undefined, selecao, undefined, opcoes),
        tempo,
        notificar,
      },
    })
  }

  const handleRegenerate = (chatId: string, messageId: string): void => {
    void regeneracao.regenerar(portas.sessaoId, chatId, messageId)
  }

  return { handleStop, handleRetomarOriginais, handleRegenerate }
}
