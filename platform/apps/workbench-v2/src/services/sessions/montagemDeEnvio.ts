import type { Attachment, Session } from '../../types'
import { contextoAntesPublicarBate, contextoOriginaisBate, podeEnviar } from '../../domain/envioGuardas'
import { tokenDaSelecao } from '../../domain/selecaoModelo'
import type { SelecaoModelo } from '../../bairros/2-inteligencia/casas/conversa'
import { commitDraft, type SessionsManagementState } from '../../domain/sessionsManagement'
import { resolveActiveChatId, updateSessionAndChatStatus } from '../../domain/sessionState'
import type { usePreferenciasPorChat } from '../../shell/usePreferenciasPorChat'
import { enviarMensagemComAnexos, portasEnvioApp, type PortasEnvioAnexos } from './enviarComAnexos'
import { isSessionDeletionPending, persistSession } from './sessionsClient'

type Destino = { sessionId: string; chatId: string }
type EntradaPublicacao = Parameters<typeof enviarMensagemComAnexos>[0]
type PortasPublicacao = Parameters<typeof portasEnvioApp>[0]

interface PortasMontagemDeEnvio {
  destinoAtivo: Destino
  navegacaoEnvio: { current: { epoca: number; landing: boolean } }
  sessionsRef: { current: Session[] }
  hydrationView: { current: { activeSessionId?: string } }
  activeChatRef: { current: Readonly<Record<string, string>> }
  modeloAtual: (chave: string) => string
  modoAtual: (chave: string) => string
  temExecucao: (chave: string) => boolean
  excluindo: ReadonlySet<string>
  possuiPendencia: (sessionId: string) => boolean
  registrarFalha: PortasEnvioAnexos['registrarFalha']
  confirmarSalvamento: (sessao: Session) => void
  setSessions: PortasPublicacao['setSessions']
  preferenciasPorChat: Pick<ReturnType<typeof usePreferenciasPorChat>, 'obterTodosRascunhos' | 'definirRascunho'>
  management: { current: SessionsManagementState }
  notify: PortasPublicacao['notify']
  iniciarAgirReal: PortasPublicacao['iniciarAgirReal']
  timeLabel: PortasPublicacao['timeLabel']
  selectedMode: PortasPublicacao['selectedMode']
}

export function montarEnvio(portas: PortasMontagemDeEnvio) {
  return (
    text: string,
    attachments: Attachment[],
    target = portas.destinoAtivo,
    modelSelection: SelecaoModelo = { tipo: 'auto' },
    opcoes?: EntradaPublicacao['opcoes'],
  ) => {
    const { sessionId, chatId } = target
    const chave = `${sessionId}:${chatId}`
    const epocaEnvio = opcoes?.epocaEnvio ?? portas.navegacaoEnvio.current.epoca
    const guarda = podeEnviar({
      excluindo: portas.excluindo.has(sessionId),
      temPendencia: portas.possuiPendencia(sessionId),
    })
    if (!guarda.ok) {
      portas.notify(guarda.aviso)
      return 'abortado' as const
    }

    const obterSessoesAtuais = () => portas.sessionsRef.current
    const contextoAtual = (selecao: SelecaoModelo, modo: PortasPublicacao['selectedMode']) => {
      const sessaoAtual = obterSessoesAtuais().find(sessao => sessao.id === sessionId)
      const navegacao = portas.navegacaoEnvio.current
      return {
        sessaoAtual,
        landing: navegacao.landing,
        epocaEnvio,
        epocaAtual: navegacao.epoca,
        sessaoAtivaHidratacao: portas.hydrationView.current.activeSessionId,
        sessaoAlvo: sessionId,
        chatAtivoAtual: sessaoAtual ? resolveActiveChatId(sessaoAtual, portas.activeChatRef.current) : undefined,
        chatAlvo: chatId,
        modeloEscolhido: portas.modeloAtual(chave),
        modeloEsperado: tokenDaSelecao(selecao),
        modoEscolhido: portas.modoAtual(chave),
        modoEsperado: modo,
        temExecucaoEmVoo: portas.temExecucao(chave),
      }
    }

    return enviarMensagemComAnexos({
      sessionId, chatId, text, attachments, modelSelection, opcoes,
      portas: portasEnvioApp({
        sessionId, chatId, obterSessoesAtuais, sessions: obterSessoesAtuais(),
        setSessions: portas.setSessions,
        persistir: async sessao => {
          const salva = await persistSession(sessao)
          portas.confirmarSalvamento(sessao)
          return salva
        },
        notify: portas.notify,
        setComposerDrafts: atualizar => {
          const rascunhos = atualizar(portas.preferenciasPorChat.obterTodosRascunhos())
          for (const [key, value] of Object.entries(rascunhos)) portas.preferenciasPorChat.definirRascunho(key, value)
        },
        management: portas.management,
        commitDraft,
        updateSessionAndChatStatus,
        iniciarAgirReal: portas.iniciarAgirReal,
        timeLabel: portas.timeLabel,
        selectedMode: portas.selectedMode,
        registrarFalha: portas.registrarFalha,
        sessaoDisponivel: () => !isSessionDeletionPending(sessionId),
        contextoOriginais: (sessaoPublicada, selecao, modo) =>
          contextoOriginaisBate({ ...contextoAtual(selecao, modo), sessaoPublicada }),
        contextoAntesPublicar: (selecao, modo) => contextoAntesPublicarBate(contextoAtual(selecao, modo)),
      }),
    })
  }
}
