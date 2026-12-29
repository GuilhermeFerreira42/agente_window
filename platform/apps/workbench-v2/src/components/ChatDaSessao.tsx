import type { ComponentProps, Dispatch, SetStateAction } from 'react'
import { selecionarPermissaoAgir } from '../bairros/2-inteligencia/casas/agir'
import { ehModoAgir } from '../domain/appRuntime'
import { sameComposerHistoryEntry } from '../domain/composerHistory'
import type { FonteEntreChats } from '../domain/consultaEntreChats'
import { podeEnviar } from '../domain/envioGuardas'
import { chaveDePermissaoDoChat } from '../domain/permissaoDoChat'
import { sessaoSemPasta } from '../domain/sessionState'
import { validarFonteEntreChats } from '../services/sessions/consultaEntreChatsClient'
import type { UsoPorChatDeRun } from '../services/sessions/execucaoDeConversa'
import type { montarEnvio } from '../services/sessions/montagemDeEnvio'
import type { useAprovacaoLocal } from '../shell/useAprovacaoLocal'
import type { useComandosDeExecucao } from '../shell/useComandosDeExecucao'
import type { useMensagemAcoes } from '../shell/useMensagemAcoes'
import type { usePreferenciasPorChat } from '../shell/usePreferenciasPorChat'
import type { Session } from '../types'
import { ChatPanel } from './ChatPanel'
import { chatsVisiveis, chatsFechados } from '../domain/chatsCicloVida'
import { MessageCircle, Plus } from 'lucide-react'

type PropsPainel = ComponentProps<typeof ChatPanel>
type DecisaoDePainel<Args extends unknown[]> = (sessionId: string, ...args: Args) => void

interface Props {
  session: Session
  sessionsRef: { current: Session[] }
  activeChatBySession: Readonly<Record<string, string>>
  fonteHistorica?: FonteEntreChats
  setFonteHistorica: (fonte: FonteEntreChats) => void
  abrirSessao: (id: string) => void
  activateChat: (sessionId: string, chatId: string) => void
  reabrirChatNaSessao: (sessionId: string, chatId: string) => void
  markNestedChatRead: (sessionId: string, chatId: string) => void
  criarChatNaSessao: (sessionId: string) => void
  fecharChatNaSessao: (sessionId: string, chatId: string) => void
  excluirChat: (sessionId: string, chatId: string) => void | Promise<void>
  excluindoChats?: ReadonlySet<string>
  preferenciasPorChat: ReturnType<typeof usePreferenciasPorChat>
  selectedMode: string
  excluindo: ReadonlySet<string>
  possuiPendencia: (sessionId: string) => boolean
  notify: (mensagem: string) => void
  handleSend: ReturnType<typeof montarEnvio>
  handleStop: ReturnType<typeof useComandosDeExecucao>['handleStop']
  handleApprove: ReturnType<typeof useAprovacaoLocal>['handleApprove']
  decidirFerramenta: DecisaoDePainel<Parameters<PropsPainel['onDecidirFerramenta']>>
  decidirAguardarComando: DecisaoDePainel<Parameters<NonNullable<PropsPainel['onDecidirAguardarComando']>>>
  decidirContinuar: DecisaoDePainel<Parameters<PropsPainel['onDecidirContinuar']>>
  autoScrollChat?: boolean
  usoPorChat: Record<string, UsoPorChatDeRun>
  setUsoPorChat: Dispatch<SetStateAction<Record<string, UsoPorChatDeRun>>>
  mensagemAcoes: ReturnType<typeof useMensagemAcoes>
  handleRegenerate: PropsPainel['onRegenerate']
  handleRetomarOriginais: PropsPainel['onRetomarOriginais']
  openBrowser: () => void
  openDiff: (sessionId: string) => void
}

export function ChatDaSessao({
  session, sessionsRef, activeChatBySession, fonteHistorica, setFonteHistorica,
  abrirSessao, activateChat, reabrirChatNaSessao, markNestedChatRead, criarChatNaSessao,
  fecharChatNaSessao, excluirChat, excluindoChats, preferenciasPorChat,
  selectedMode, excluindo, possuiPendencia, notify, handleSend, handleStop, handleApprove,
  decidirFerramenta, decidirAguardarComando, decidirContinuar, autoScrollChat,
  usoPorChat, setUsoPorChat, mensagemAcoes, handleRegenerate, handleRetomarOriginais, openBrowser, openDiff,
}: Props) {
  // C-CHATS — a seleção só vale para chat ABERTO; fechados/excluídos nunca
  // recebem envio, Explorer ou personalizações.
  const visiveis = chatsVisiveis(session)
  // Nenhum chat aberto: a sessão continua viva — mostra o vazio com reabertura.
  if (visiveis.length === 0) {
    return (
      <section className="chat-pane chat-pane-empty" aria-label="Chat da sessão" data-session-id={session.id}>
        <div className="chat-empty-state" role="status">
          <MessageCircle size={20} aria-hidden="true" />
          <h2 className="chat-empty-title">Todos os chats desta sessão estão fechados</h2>
          <p className="chat-empty-text">Fechar apenas oculta — nada foi apagado. Reabra um chat abaixo ou crie um novo.</p>
          <div className="chat-empty-actions">
            {chatsFechados(session).map((chat) => (
              <button key={chat.id} type="button" className="toolbar-text-button" onClick={() => reabrirChatNaSessao(session.id, chat.id)}>
                <MessageCircle size={12} aria-hidden="true" /> {chat.title}
              </button>
            ))}
            <button type="button" className="primary-button" onClick={() => criarChatNaSessao(session.id)}>
              <Plus size={14} aria-hidden="true" /> Novo chat
            </button>
          </div>
        </div>
      </section>
    )
  }
  const pedido = activeChatBySession[session.id] ?? session.mainChatId
  const sessionChatId = visiveis.find((chat) => chat.id === pedido)?.id ?? visiveis[0].id
  const sessionChatKey = `${session.id}:${sessionChatId}`
  const permissionKey = chaveDePermissaoDoChat(session, sessionChatId)
  return (
    <ChatPanel
      session={session}
      mensagemHistorica={fonteHistorica?.sessionId === session.id && fonteHistorica.chatId === sessionChatId ? fonteHistorica : undefined}
      onAbrirFonteHistorica={async referencia => {
        const fonte = await validarFonteEntreChats(session.id, sessionChatId, referencia)
        if (!sessionsRef.current.some(s => s.id === fonte.sessionId && s.chats.some(c => c.id === fonte.chatId && c.messages.some(m => m.id === fonte.messageId)))) throw new Error('Fonte não carregada nesta janela. Recarregue a aplicação e consulte novamente.')
        abrirSessao(fonte.sessionId)
        activateChat(fonte.sessionId, fonte.chatId)
        setFonteHistorica(fonte)
      }}
      activeChatId={sessionChatId}
      model={preferenciasPorChat.obterModelo(sessionChatKey)}
      mode={preferenciasPorChat.obterModo(sessionChatKey) ?? selectedMode}
      permission={preferenciasPorChat.obterPermissao(permissionKey) ?? 'manual'}
      automaticDeletes={preferenciasPorChat.obterAutoDelete(permissionKey) && preferenciasPorChat.obterPermissao(permissionKey) === 'allow-all'}
      onChangeAutomaticDeletes={async (permitir) => {
        // C-1/B2 — Chat não tem exclusões de pasta; a rota recusa com 409.
        if (!sessaoSemPasta(session)) {
          await selecionarPermissaoAgir(session.id, sessionChatId, preferenciasPorChat.obterPermissao(permissionKey) ?? 'manual', permitir)
        }
        preferenciasPorChat.definirAutoDelete(permissionKey, permitir)
      }}
      modoExibicaoGuias={preferenciasPorChat.obterModoExibicaoGuias(session.id)}
      onToggleModoExibicaoGuias={(modo) => preferenciasPorChat.definirModoExibicaoGuias(session.id, modo)}
      modoExibicaoAtividade={preferenciasPorChat.obterModoExibicaoAtividade(sessionChatKey)}
      onToggleModoExibicaoAtividade={(modo) => preferenciasPorChat.definirModoExibicaoAtividade(sessionChatKey, modo)}
      onSelectChat={(chatId) => { reabrirChatNaSessao(session.id, chatId); activateChat(session.id, chatId); markNestedChatRead(session.id, chatId) }}
      onFecharChat={(chatId) => fecharChatNaSessao(session.id, chatId)}
      onReabrirChat={(chatId) => reabrirChatNaSessao(session.id, chatId)}
      onExcluirChat={(chatId) => { void excluirChat(session.id, chatId) }}
      excluindoChats={excluindoChats}
      onCreateChat={() => {
        const guarda = podeEnviar({ excluindo: excluindo.has(session.id), temPendencia: possuiPendencia(session.id) })
        if (guarda.ok) criarChatNaSessao(session.id)
        else notify(guarda.aviso)
      }}
      onChangeModel={(nextModel) => preferenciasPorChat.definirModelo(sessionChatKey, nextModel)}
      onChangeMode={(nextMode) => {
        if (ehModoAgir(nextMode)) preferenciasPorChat.definirModo(sessionChatKey, nextMode)
      }}
      onChangePermission={async (nextPermission) => {
        await selecionarPermissaoAgir(session.id, sessionChatId, nextPermission)
        preferenciasPorChat.definirPermissao(permissionKey, nextPermission)
        if (nextPermission === 'manual') preferenciasPorChat.definirAutoDelete(permissionKey, false)
      }}
      onSend={(text, attachments, modelSelection) => handleSend(text, attachments, { sessionId: session.id, chatId: sessionChatId }, modelSelection)}
      onStop={() => handleStop(session.id, sessionChatId)}
      onApprove={(chatId) => handleApprove(session.id, chatId)}
      onDecidirFerramenta={(chatId, messageId, ferramentaId, decisao) => decidirFerramenta(session.id, chatId, messageId, ferramentaId, decisao)}
      onDecidirAguardarComando={(chatId, messageId, ferramentaId, decisao) => decidirAguardarComando(session.id, chatId, messageId, ferramentaId, decisao)}
      onDecidirContinuar={(chatId, messageId, continuarId, decisao) => decidirContinuar(session.id, chatId, messageId, continuarId, decisao)}
      autoScroll={autoScrollChat}
      usoContexto={usoPorChat[sessionChatKey]?.medicao}
      estadoCompactacao={usoPorChat[sessionChatKey]?.memoria}
      onEstadoCompactacao={(memoria) => setUsoPorChat(current => ({ ...current, [sessionChatKey]: {
        ...current[sessionChatKey], execucao: current[sessionChatKey]?.execucao ?? Symbol(), memoria,
      } }))}
      composerDrafts={preferenciasPorChat.obterTodosRascunhos()}
      onChangeComposerDraft={(key, updater) => {
        const atual = preferenciasPorChat.obterRascunho(key) ?? { text: '', attachments: [] }
        preferenciasPorChat.definirRascunho(key, updater(atual))
      }}
      composerHistory={preferenciasPorChat.obterTodoHistorico()}
      onAppendComposerHistory={(key, entry) => {
        const history = preferenciasPorChat.obterHistorico(key)
        if (sameComposerHistoryEntry(history[history.length - 1], entry)) return
        // O hook já aplica o limite de 50 entradas internamente
        preferenciasPorChat.adicionarAoHistorico(key, { ...entry, attachments: entry.attachments.map((attachment) => ({ ...attachment })) })
      }}
      onCopy={mensagemAcoes.copiarMensagem}
      onCopyAll={(chatId) => mensagemAcoes.copiarTodas(session.id, chatId)}
      onCopyFinalResponse={(chatId, messageId) => mensagemAcoes.copiarRespostaFinal(session.id, chatId, messageId)}
      onRegenerate={handleRegenerate}
      onRetomarOriginais={handleRetomarOriginais}
      onFeedback={(chatId, messageId, vote) => mensagemAcoes.feedback(session.id, chatId, messageId, vote)}
      onReport={(chatId, messageId) => mensagemAcoes.reportar(session.id, chatId, messageId)}
      onOpenBrowser={openBrowser}
      onOpenDiff={() => openDiff(session.id)}
    />
  )
}
