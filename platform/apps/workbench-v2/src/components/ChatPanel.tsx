import { indexarTentativasEmOutrasMensagens, rotuloAnexoComResultado, type IndicacaoTentativaHistorica } from '../services/sessions/resultadosOriginais'
import { formatarInstantesVideo, rotuloRepresentacaoMediada } from '../services/sessions/resultadosMediados'
import { podeRetomarVisao } from '../services/sessions/envioVisao'
import { fontesAnterioresParaRetomada, podeRetomarOriginais } from '../services/sessions/reenvioOriginais'
import { useEffect, useMemo, useRef, useState, type ComponentProps, type ReactNode } from 'react'
import { Download,
  Check,
  Clipboard,
  FileCode2,
  Flag,
  Globe2,
  GitBranch,
  GitCompareArrows,
  MessageCircle,
  MoreHorizontal,
  RotateCcw,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react'
import ReactMarkdown, { type Components } from 'react-markdown'
import { CartaoFerramenta, CartaoEtapaCompacta } from './CartaoFerramenta'
import type { FerramentaNoChat } from '../types'
import { MessageParts } from './MessageParts'
import {
  lerEnvelopeParaApresentacao,
  montarApresentacao,
  type CardArtefato,
  type ItemApresentacao,
} from '../domain/apresentacaoMultimodal'
import { sugerirPreviewPorNome, type ClassificacaoPreview } from '../domain/politicaPreview'
import { baixarArtefato, urlDeMidia } from '../services/sessions/artefatosMediaClient'
import { CartaoContinuar } from './CartaoContinuar'
import { AUTOSCROLL_LIMITE_PX, AUTOSCROLL_PADRAO } from '../bairros/2-inteligencia/casas/config'
import remarkGfm from 'remark-gfm'
import type { Attachment, ChatCopyKind, ChatMessage, ChatVote, ComposerDraft, ComposerHistoryEntry, NestedChat, Session } from '../types'
import type { ModoExibicaoAtividade } from '../shell/usePreferenciasPorChat'
import { chatsFechados, chatsVisiveis, capacidadesDoChat } from '../domain/chatsCicloVida'
import { baixarAnexo } from '../services/sessions/anexosClient'
import type { FonteEntreChats } from '../domain/consultaEntreChats'
import { ChatInput, selecaoDoToken } from './ChatInput'
import { BuscaHistorico } from './BuscaHistorico'
import { MemoriaProjeto } from './MemoriaProjeto'
import { RevisaoOperacional } from './RevisaoOperacional'
import type { MedicaoContexto, EstadoCompactacao } from '../domain/usoContexto'
import type { SelecaoModelo } from '../bairros/2-inteligencia/casas/conversa'
import type { NivelPermissaoAgir } from '../bairros/2-inteligencia/casas/agir'

const modeLabels: Record<string, string> = {
  agent: 'Agente',
  edit: 'Editar',
  ask: 'Perguntar',
  plan: 'Planejar',
}

interface ChatPanelProps {
  onAbrirFonteHistorica?: (referencia: string) => Promise<void>
  mensagemHistorica?: FonteEntreChats
  session: Session
  activeChatId: string
  model: string
  mode: string
  permission?: NivelPermissaoAgir
  automaticDeletes?: boolean
  onChangeAutomaticDeletes?: (permitir: boolean) => Promise<void>
  onSelectChat: (chatId: string) => void
  onCreateChat?: () => void
  /** C-CHATS — FECHAR oculta da faixa sem apagar nada (mensagens/execução intactas). */
  onFecharChat?: (chatId: string) => void
  /** C-CHATS — REABRIR restaura a MESMA identidade. */
  onReabrirChat?: (chatId: string) => void
  /** C-CHATS — EXCLUIR remove os dados do chat (o principal é recusado). */
  onExcluirChat?: (chatId: string) => void
  /** Chaves `sessão:chat` cuja exclusão está em andamento (botões desabilitados). */
  excluindoChats?: ReadonlySet<string>
  onChangeModel: (model: string) => void
  onChangeMode: (mode: string) => void
  onChangePermission?: (permission: NivelPermissaoAgir) => Promise<void>
  onSend: (text: string, attachments: Attachment[], modelSelection: SelecaoModelo) => void
  onStop: () => void
  onApprove: (chatId?: string) => void
  onDecidirFerramenta: (chatId: string, messageId: string, ferramentaId: string, decisao: 'permitir' | 'negar' | 'sessao') => void
  onDecidirAguardarComando?: (chatId: string, messageId: string, ferramentaId: string, decisao: 'continuar' | 'parar') => void
  onDecidirContinuar: (chatId: string, messageId: string, continuarId: string, decisao: 'continuar' | 'parar') => void
  autoScroll?: boolean
  onCopy: (chatId: string, messageId: string, kind: ChatCopyKind) => void
  onCopyAll: (chatId: string) => void
  onCopyFinalResponse: (chatId: string, messageId: string) => void
  onRegenerate: (chatId: string, messageId: string) => void
  onRetomarOriginais?: (chatId: string, messageId: string) => void
  onFeedback: (chatId: string, messageId: string, vote: ChatVote) => void
  onReport: (chatId: string, messageId: string) => void
  onOpenBrowser: () => void
  onOpenDiff: () => void
  composerDrafts?: Record<string, ComposerDraft>
  usoContexto?: MedicaoContexto
  estadoCompactacao?: EstadoCompactacao
  onEstadoCompactacao?: (estado: EstadoCompactacao) => void
  onChangeComposerDraft?: (key: string, updater: (current: ComposerDraft) => ComposerDraft) => void
  composerHistory?: Record<string, ComposerHistoryEntry[]>
  onAppendComposerHistory?: (key: string, entry: ComposerHistoryEntry) => void
  /** Modo de exibição de guias de chat: 'multiplo' (cada chat como aba) ou 'unico' (apenas o ativo). */
  modoExibicaoGuias?: 'multiplo' | 'unico'
  onToggleModoExibicaoGuias?: (modo: 'multiplo' | 'unico') => void
  modoExibicaoAtividade?: ModoExibicaoAtividade
  onToggleModoExibicaoAtividade?: (modo: ModoExibicaoAtividade) => void
}

function formatarDuracao(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000))
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}min${String(s % 60).padStart(2, '0')}s`
  return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}min`
}

/** Contador "há Xs" do pedido do dono (pós-11): pulsa a cada segundo enquanto corre. */
function TempoDecorrido({ inicio, correndo }: { inicio: number; correndo: boolean }): ReactNode {
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => {
    if (!correndo) return
    const timer = setInterval(() => setAgora(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [correndo, inicio])
  return <>{formatarDuracao(agora - inicio)}</>
}

function MessageActions({
  message,
  onCopy,
  onCopyAll,
  onCopyFinalResponse,
  onFeedback,
  onRegenerate,
  onReport,
  canRegenerate,
}: {
  message: ChatMessage
  onCopy: (messageId: string, kind: ChatCopyKind) => void
  onCopyAll: () => void
  onCopyFinalResponse: () => void
  onFeedback: (messageId: string, vote: ChatVote) => void
  onRegenerate: (messageId: string) => void
  onReport: (messageId: string) => void
  canRegenerate: boolean
}) {
  const [copied, setCopied] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const copiedTimer = useRef<number | undefined>(undefined)
  // Limpa o timer de "Copiado" ao desmontar para evitar setState pós-unmount.
  useEffect(() => () => window.clearTimeout(copiedTimer.current), [])
  const copy = async () => {
    try {
      await navigator.clipboard?.writeText(message.content)
    } catch {
      // Clipboard is optional in a sandboxed preview.
    }
    setCopied(true)
    onCopy(message.id, 'message')
    window.clearTimeout(copiedTimer.current)
    copiedTimer.current = window.setTimeout(() => setCopied(false), 1200)
  }
  return (
    <div className="chat-message-toolbar" aria-label="Ações da mensagem">
      <button className="message-action" type="button" aria-label="Copiar" title={copied ? 'Copiado' : 'Copiar'} onClick={copy}>{copied ? <Check size={13} /> : <Clipboard size={13} />}</button>
      {message.role === 'assistant' && <>
        {canRegenerate && <button className="message-action" type="button" aria-label="Regenerar" title="Regenerar resposta" disabled={message.running} onClick={() => onRegenerate(message.id)}><RotateCcw size={13} /></button>}
        <button className={`message-action${message.vote === 'up' ? ' is-active' : ''}`} type="button" aria-label="Útil" title="Marcar como útil" aria-pressed={message.vote === 'up'} onClick={() => onFeedback(message.id, 'up')}><ThumbsUp size={13} /></button>
        <button className={`message-action${message.vote === 'down' ? ' is-active' : ''}`} type="button" aria-label="Não útil" title="Marcar como não útil" aria-pressed={message.vote === 'down'} onClick={() => onFeedback(message.id, 'down')}><ThumbsDown size={13} /></button>
        <button className={`message-action${message.reported ? ' is-active' : ''}`} type="button" aria-label="Relatar problema" title={message.reported ? 'Problema relatado' : 'Relatar problema'} aria-pressed={message.reported === true} onClick={() => onReport(message.id)}><Flag size={13} /></button>
        <button className="message-action" type="button" aria-label="Mais ações" title="Mais ações" aria-haspopup="menu" aria-expanded={menuOpen} onClick={() => setMenuOpen((current) => !current)}><MoreHorizontal size={13} /></button>
        {menuOpen && <div className="chat-message-action-menu" role="menu" aria-label="Mais ações da resposta">
          <button type="button" role="menuitem" onClick={() => { onCopyAll(); setMenuOpen(false) }}>Copiar tudo</button>
          <button type="button" role="menuitem" onClick={() => { onCopyFinalResponse(); setMenuOpen(false) }}>Copiar resposta final</button>
        </div>}
      </>}
    </div>
  )
}

function MarkdownCode({ className, children, node: _node, onCopy, ...props }: ComponentProps<'code'> & { node?: unknown; onCopy?: () => void }) {
  const rawCode = String(children)
  const isBlock = Boolean(className || rawCode.endsWith('\n'))
  const code = rawCode.replace(/\n$/, '')
  void _node
  const [copied, setCopied] = useState(false)
  const copiedTimer = useRef<number | undefined>(undefined)
  // Limpa o timer de "Copiado" ao desmontar para evitar setState pós-unmount.
  useEffect(() => () => window.clearTimeout(copiedTimer.current), [])

  if (!isBlock) return <code {...props}>{children}</code>

  const copy = async () => {
    try {
      await navigator.clipboard?.writeText(code)
    } catch {
      // Clipboard is optional in a sandboxed preview.
    }
    setCopied(true)
    onCopy?.()
    window.clearTimeout(copiedTimer.current)
    copiedTimer.current = window.setTimeout(() => setCopied(false), 1200)
  }

  return (
    <span className="chat-code-block">
      <button className={`chat-code-block-copy${copied ? ' is-copied' : ''}`} type="button" aria-label="Copiar código" title={copied ? 'Código copiado' : 'Copiar código'} onClick={copy}>
        {copied ? <Check size={12} /> : <Clipboard size={12} />}
      </button>
      <code className={className} {...props}>{children}</code>
    </span>
  )
}

function createMarkdownComponents(onCopy: () => void): Components {
  return {
    code: (props) => <MarkdownCode {...props} onCopy={onCopy} />,
  }
}

function rotuloEstadoAnexo(estado: NonNullable<Attachment['estado']>): string {
  if (estado === 'pronto') return ' · salvo'
  if (estado === 'referencia') return ' · no workspace'
  if (estado === 'transferindo') return ' · transferindo'
  if (estado === 'falhou') return ' · indisponível (original)'
  if (estado === 'selecionado') return ' · selecionado'
  return ''
}

function estadoAnexoLabel(attachment: Attachment): string {
  if (!attachment.artifactId && (!attachment.estado || attachment.estado === 'legado')) return ' · original indisponível'
  return attachment.estado && attachment.estado !== 'legado' ? rotuloEstadoAnexo(attachment.estado) : ''
}

/** Download real do bytes armazenados (E01 — hash conferido no E2E). */
async function baixarAnexoComNome(sessionId: string, chatId: string, artifactId: string, name: string): Promise<void> {
  const blob = await baixarAnexo(sessionId, chatId, artifactId)
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

/**
 * C-3b — itens de apresentação de UMA mensagem.
 *
 * A ORDEM vem do domínio (`montarApresentacao`); aqui só traduzimos anexo →
 * card. Card sem `estado` conhecido assume `pronto`: a C-3a já gravou o estado
 * real no anexo, e inventar "ausente" esconderia arquivo que existe.
 */
/**
 * Modalidade publicada pelo servidor → classificação de preview.
 *
 * `texto`/`arquivo`/ausente nunca viram mídia: o fallback honesto é o card de
 * arquivo com download (R05). Isto não reabre a política: a rota de mídia
 * reconfere os BYTES e responde 415 quando a assinatura não bate (R06), então
 * um `falso.png` marcado como imagem ainda seria recusado lá.
 */
function modalidadeParaPreview(modalidade: Attachment['modalidade'] | undefined): ClassificacaoPreview {
  if (modalidade === 'imagem') return { ok: true, tipo: 'imagem', mime: 'image/png', modalidade: 'imagem' }
  if (modalidade === 'audio') return { ok: true, tipo: 'audio', mime: 'audio/wav', modalidade: 'audio' }
  if (modalidade === 'video') return { ok: true, tipo: 'video', mime: 'video/webm', modalidade: 'video' }
  return { ok: false, motivo: 'formato_nao_exibivel' }
}

function itensDaMensagem(mensagem: ChatMessage): {
  itens: ItemApresentacao[]
  envelopeValido: boolean
  diagnostico?: string
} {
  const leitura = lerEnvelopeParaApresentacao(mensagem.multimodal)
  // Só usa o caminho novo quando o envelope é VÁLIDO; qualquer outro estado
  // cai no legado, que já funciona (inclusive `desconhecido`, com diagnóstico).
  const envelope = leitura.estado === 'valido' ? leitura.envelope : undefined
  const diagnostico = leitura.estado === 'desconhecido' ? leitura.diagnostico : undefined

  const cardPara = (artifactId: string): CardArtefato => {
    const anexo = mensagem.attachments?.find((a) => a.artifactId === artifactId)
    // O DTO de mensagem NÃO carrega bytes (decisão da C-3a: nunca bytes no
    // histórico). Quem já classificou foi o SERVIDOR, na publicação: a
    // modalidade gravada no anexo é a autoridade. A extensão do nome é
    // ignorada de propósito — `falso.png` que é HTML continua `arquivo`.
    const classificacao = modalidadeParaPreview(anexo?.modalidade)
    return {
      artifactId,
      name: anexo?.name ?? 'arquivo',
      bytes: anexo?.bytes,
      modalidade: anexo?.modalidade ?? 'arquivo',
      // `pronto`/`referencia` = bytes servíveis. `transferindo`/`selecionado`
      // ainda não têm arquivo final; `legado` já existia antes da C-3a.
      estado: anexo?.estado === 'pronto' || anexo?.estado === 'referencia'
        ? 'pronto'
        : 'indisponivel',
      preview: classificacao,
    }
  }

  return {
    itens: montarApresentacao({
      conteudo: mensagem.content,
      anexos: (mensagem.attachments ?? []).map((a) => ({
        id: a.artifactId ?? a.id,
        name: a.name,
        bytes: a.bytes,
        estado: a.estado === 'referencia' ? 'pronto' : (a.estado as 'pronto' | 'ausente' | undefined),
      })),
      ...(envelope ? { envelope } : {}),
      cardPara: (artifactId: string) => cardPara(artifactId),
    }),
    // Envelope válido = caminho novo. Qualquer outro estado usa o legado,
    // que a C-3a já entregou e continua igual.
    envelopeValido: envelope !== undefined,
    ...(diagnostico ? { diagnostico } : {}),
  }
}

type CartaoDeAtividade = {
  id: string
  ordem: number
  no: ReactNode
}

type ItemDeAtividade = CartaoDeAtividade & { comandoConcluido: boolean; carta?: FerramentaNoChat }

function agruparCartoes(cartoes: ItemDeAtividade[]) {
  const grupos: { comandos: boolean; cartoes: ItemDeAtividade[] }[] = []
  for (const cartao of cartoes.sort((a, b) => a.ordem - b.ordem)) {
    const ultimo = grupos.at(-1)
    if (cartao.comandoConcluido && ultimo?.comandos) {
      ultimo.cartoes.push(cartao)
    } else {
      grupos.push({ comandos: cartao.comandoConcluido, cartoes: [cartao] })
    }
  }
  return grupos
}

function MessageRow({
  onAbrirFonteHistorica,
  onEscolherHistorico,
  sessionId,
  chatId,
  message,
  modoExibicaoAtividade,
  fontesEmOutrasTentativas,
  onCopy,
  onCopyAll,
  onCopyFinalResponse,
  onFeedback,
  onRegenerate,
  onReport,
  onDecidirFerramenta,
  onDecidirAguardarComando,
  onDecidirContinuar,
  canRegenerate,
  onRetomarOriginais,
}: {
  onAbrirFonteHistorica?: (referencia: string) => Promise<void>
  onEscolherHistorico?: (referencia: string) => void
  /** C-3a — dono para download do artefato armazenado. */
  sessionId?: string
  chatId?: string
  message: ChatMessage
  modoExibicaoAtividade: ModoExibicaoAtividade
  fontesEmOutrasTentativas?: ReadonlyMap<string, IndicacaoTentativaHistorica>
  onDecidirFerramenta: (ferramentaId: string, decisao: 'permitir' | 'negar' | 'sessao') => void
  onDecidirAguardarComando: (ferramentaId: string, decisao: 'continuar' | 'parar') => void
  onDecidirContinuar: (continuarId: string, decisao: 'continuar' | 'parar') => void
  onCopy: (messageId: string, kind: ChatCopyKind) => void
  onCopyAll: () => void
  onCopyFinalResponse: () => void
  onFeedback: (messageId: string, vote: ChatVote) => void
  onRegenerate: (messageId: string) => void
  onReport: (messageId: string) => void
  canRegenerate: boolean
  onRetomarOriginais?: () => void
}) {
  // C-3b — memo do que desenhar. `montarApresentacao` é puro e barato; o memo
  // evita refazer a classificação a cada tecla digitada no composer.
  const apresentacao = useMemo(() => itensDaMensagem(message), [message])
  return (
    <article className={`chat-message ${message.role === 'user' ? 'is-request' : 'is-response'}${message.running ? ' is-running' : ''}${message.cancelled ? ' is-cancelled' : ''}`} data-message-id={message.id} tabIndex={0}>
      <div className="chat-message-header">
        <div className="chat-message-user">
          <span className="chat-avatar" aria-hidden="true">{message.role === 'user' ? 'U' : <Sparkles size={11} />}</span>
          <span className="chat-message-name">{message.role === 'user' ? 'Você' : 'Agente'}</span>
          {message.role === 'user' && <span className="chat-message-time">{message.time}</span>}
          {message.role === 'user' && message.model && <span className="chat-message-time">· {message.model}</span>}
          {message.role === 'user' && message.mode && <span className="chat-message-time">· {modeLabels[message.mode] ?? message.mode}</span>}
        </div>
      </div>
      <div className="chat-message-body">
        {/* A mensagem com envelope segue a ordem das partes. Os anexos das outras
            mensagens mantêm a lista original e ganham prévia quando compatíveis. */}
        {apresentacao.envelopeValido ? (
          <MessageParts
            itens={apresentacao.itens.filter((item) => item.tipo !== 'texto' || item.texto.length > 0)}
            urlPara={(artifactId) => urlDeMidia(sessionId ?? null, chatId ?? null, artifactId) ?? ''}
            aoBaixar={(card) => {
              if (!sessionId || !chatId) return
              void baixarArtefato(sessionId, chatId, card.artifactId, card.name)
            }}
            {...(apresentacao.diagnostico ? { diagnosticoEnvelope: apresentacao.diagnostico } : {})}
          />
        ) : message.attachments && message.attachments.length > 0 && (
          <div className="chat-message-attachments" role="list" aria-label="Anexos enviados">
            {message.attachments.map((attachment) => {
              const { artifactId, name, bytes, estado } = attachment
              const preview = sugerirPreviewPorNome(name)
              const emOutraMensagem = artifactId ? fontesEmOutrasTentativas?.get(artifactId) : undefined
              const situacao = rotuloAnexoComResultado(attachment, message, emOutraMensagem)
              if (preview.ok && sessionId && chatId && artifactId && (estado === 'pronto' || estado === 'referencia')) {
                const card: CardArtefato = { artifactId, name, bytes, estado: 'pronto', modalidade: preview.modalidade, preview }
                return (
                  <div key={attachment.id} role="listitem" data-artifact-id={artifactId} aria-label={`${name} — ${rotuloAnexoComResultado(attachment, message, emOutraMensagem)}`}>
                    <MessageParts
                      itens={[{ tipo: 'artefato', chave: artifactId, card }]}
                      urlPara={() => urlDeMidia(sessionId, chatId, artifactId)}
                      aoBaixar={() => { void baixarAnexoComNome(sessionId, chatId, artifactId, name) }}
                    />
                    {(emOutraMensagem || attachment.envioModelo || message.resultadosVisao?.some(r => r.fontes.some(f => f.artifactId === attachment.artifactId)) || message.resultadosOriginais?.some(r => r.fontes.some(f => f.messageId === message.id && f.artifactId === attachment.artifactId)) || message.resultadosMediados?.some(r => r.representacoes.some(f => f.artifactId === attachment.artifactId))) && <small className="chat-message-attachment-estado">{rotuloAnexoComResultado(attachment, message, emOutraMensagem)}</small>}
                  </div>
                )
              }
              return <span
                className="chat-message-attachment"
                key={attachment.id}
                role="listitem"
                data-artifact-id={attachment.artifactId ?? undefined}
                aria-label={`${attachment.name}, ${attachment.kind === 'local' ? 'arquivo local' : 'arquivo do workspace'}${estadoAnexoLabel(attachment)} — ${rotuloAnexoComResultado(attachment, message, emOutraMensagem)}`}
                title={`${attachment.name} · ${attachment.kind === 'local' ? 'local' : 'workspace'}${estadoAnexoLabel(attachment)} · ${rotuloAnexoComResultado(attachment, message, emOutraMensagem)}`}
              >
                <FileCode2 size={11} aria-hidden="true" />
                <span>{attachment.name}</span>
                {(emOutraMensagem || situacao.startsWith('Arquivo salvo.')) && <span className="chat-message-attachment-estado">{situacao}</span>}
                {estadoAnexoLabel(attachment) && (
                  <span className="chat-message-attachment-estado" aria-hidden="true">{estadoAnexoLabel(attachment)}</span>
                )}
                {sessionId && chatId && attachment.artifactId
                  && (attachment.estado === 'pronto' || attachment.estado === 'referencia') && (
                  <button
                    className="chat-message-attachment-download"
                    type="button"
                    aria-label={`Baixar ${attachment.name}`}
                    title="Baixar o arquivo armazenado"
                    onClick={() => { void baixarAnexoComNome(sessionId, chatId, attachment.artifactId!, attachment.name) }}
                  ><Download size={11} aria-hidden="true" /></button>
                )}
              </span>
            })}
          </div>
        )}
        {apresentacao.envelopeValido && (message.attachments ?? []).filter(a => a.artifactId && fontesEmOutrasTentativas?.has(a.artifactId)).map(a => (
          <div className="chat-message-attachment-estado" role="note" key={a.id}>{a.name}: {rotuloAnexoComResultado(a, message, a.artifactId ? fontesEmOutrasTentativas?.get(a.artifactId) : undefined)}</div>
        ))}
        {onRetomarOriginais && <button type="button" className="secondary-button" onClick={onRetomarOriginais}>Tentar arquivos salvos</button>}
        {!!message.resultadosMediados?.length && (
          <div className="chat-message-resultados-originais" role="list" aria-label="Resultados mediados de anexos">
            {message.resultadosMediados.map(resultado => (
              <div key={`${resultado.runId}:${resultado.tentativaId}`} role="listitem" className="chat-message-attachment-estado">
                {resultado.representacoes.map(rotuloRepresentacaoMediada).join('; ')} — {resultado.estado === 'concluido'
                  ? 'envio ao modelo confirmado (resposta recebida)' : resultado.estado === 'nao-enviado' ? 'envio não iniciado nesta tentativa' : 'envio não confirmado — o conteúdo pode ter sido transmitido'}
                {resultado.instantesVideoMs?.length ? ` · Horários efetivos dos quadros: ${formatarInstantesVideo(resultado.instantesVideoMs)}` : ''}
                {resultado.intervalosFalaMs?.length ? ` · Intervalos estimados de fala transcrita localmente: ${resultado.intervalosFalaMs.map((v, i) => `${i + 1}: ${formatarInstantesVideo([v.inicioMs])}–${formatarInstantesVideo([v.fimMs])}`).join('; ')}` : ''}
                {resultado.destino && ` · ${resultado.destino.providerId} / ${resultado.destino.modelId}`}
              </div>
            ))}
          </div>
        )}
        {!!message.resultadosVisao?.length && (
          <div className="chat-message-resultados-originais" role="list" aria-label="Resultados de visão">
            {message.resultadosVisao.map(resultado => (
              <div key={resultado.runId} role="listitem" className="chat-message-attachment-estado">
                {resultado.fontes.map(fonte => `${fonte.nome}: ${fonte.representacao === 'quadro' ? 'um quadro próximo à metade, sem áudio' : fonte.representacao === 'imagem-original' ? 'imagem original' : 'imagem preparada (pode ter sido convertida ou reduzida)'}`).join('; ')} — {resultado.estado === 'concluido'
                  ? 'envio ao modelo confirmado' : resultado.estado === 'nao-enviado' ? 'envio não iniciado' : 'envio não confirmado — o conteúdo pode ter sido transmitido'}
                {resultado.destino && ` · ${resultado.destino.providerId} / ${resultado.destino.modelId}`}
              </div>
            ))}
          </div>
        )}
        {!!message.resultadosOriginais?.length && (
          <div className="chat-message-resultados-originais" role="list" aria-label={message.resultadosOriginais.some(resultado =>
            resultado.fontes.some(fonte => fonte.formato === 'imagem' || fonte.formato === 'quadro' || fonte.formato === 'amostras-video' || fonte.formato === 'texto-pdf' || fonte.formato === 'transcricao')) ? 'Resultados do lote de anexos' : 'Resultados de anexos originais'}>
            {message.resultadosOriginais.map(resultado => (
              <div key={resultado.runId} role="listitem" className="chat-message-attachment-estado">
                {resultado.fontes.map(fonte => fonte.formato === 'imagem' ? `${fonte.nome} (imagem PNG)` : fonte.formato === 'quadro' ? `${fonte.nome} (quadro próximo à metade, sem áudio)` : fonte.formato === 'amostras-video' ? fonte.nome + ' (amostras de vídeo com horários e transcrição de trechos)' : fonte.formato === 'texto-pdf' ? `${fonte.nome} (texto extraído de PDF, sem OCR ou conteúdo visual)` : fonte.formato === 'transcricao' ? `${fonte.nome} (transcrição local, sujeita a erros)` : fonte.nome).join(', ')} — {resultado.estado === 'concluido'
                  ? (resultado.fontes.some(fonte => fonte.formato === 'imagem' || fonte.formato === 'quadro' || fonte.formato === 'amostras-video' || fonte.formato === 'texto-pdf' || fonte.formato === 'transcricao') ? 'lote enviado ao modelo' : 'original enviado ao modelo')
                  : resultado.estado === 'nao-enviado' ? 'envio não iniciado' : 'envio não confirmado — o conteúdo pode ter sido transmitido'}
                {resultado.destino && ` · ${resultado.destino.providerId} / ${resultado.destino.modelId}`}
                {resultado.fontes.filter(fonte => fonte.formato === 'mp4').map(fonte => (
                  <div key={`${fonte.messageId}:${fonte.artifactId}`}>
                    {fonte.nome}: {fonte.audioVideo === 'comprovado' ? 'áudio comprovado em teste sintético' : 'compreensão do áudio não comprovada'}.
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
        {(message.ferramentas?.length ?? 0) + (message.continuar?.length ?? 0) > 0 && (
          <div role="list" aria-label="Cartões do agente">
            {agruparCartoes([
              ...(message.ferramentas ?? []).map((carta) => ({
                id: carta.id,
                comandoConcluido: carta.ferramenta === 'executar' && carta.status === 'ok',
                ordem: carta.ordem ?? 0,
                carta,
                no: (
                  <CartaoFerramenta
                    key={carta.id}
                    carta={carta}
                    onAbrirFonte={onAbrirFonteHistorica}
                    onEscolherHistorico={onEscolherHistorico}
                    onDecidir={carta.status === 'aguardando' ? (decisao) => onDecidirFerramenta(carta.id, decisao) : undefined}
                    onDecidirContinuacao={carta.status === 'aguardando_continuacao' ? (decisao) => onDecidirAguardarComando(carta.id, decisao) : undefined}
                  />
                ),
              })),
              ...(message.continuar ?? []).map((carta) => ({
                id: carta.id,
                comandoConcluido: false,
                ordem: carta.ordem ?? 0,
                no: (
                  <CartaoContinuar
                    key={carta.id}
                    carta={carta}
                    onDecidir={carta.status === 'aguardando' ? (decisao) => onDecidirContinuar(carta.id, decisao) : undefined}
                  />
                ),
              })),
            ]).map(({ comandos, cartoes }) => {
              if (!comandos || modoExibicaoAtividade === 'detalhado') return cartoes.map((cartao) => cartao.no)
              const quantidade = cartoes.length
              return (
                <details key={`${modoExibicaoAtividade}:${cartoes[0].id}`} className="chat-grupo-comandos">
                  <summary><Check size={12} className="chat-grupo-comandos-icone" aria-hidden="true" /><span>Executou {quantidade} {quantidade === 1 ? 'comando' : 'comandos'}</span></summary>
                  <ol className="chat-steps" aria-label="Etapas executadas">
                    {cartoes.map((cartao) => (
                      <li key={cartao.id} className="chat-steps-item">
                        {cartao.carta
                          ? <CartaoEtapaCompacta carta={cartao.carta} />
                          : cartao.no}
                      </li>
                    ))}
                  </ol>
                </details>
              )
            })}
          </div>
        )}
        <ReactMarkdown remarkPlugins={[remarkGfm]} components={createMarkdownComponents(() => onCopy(message.id, 'code'))}>{message.content}</ReactMarkdown>
        {message.running && <div className="chat-progress"><Sparkles size={13} /><span>Trabalhando</span>{message.iteracaoAtual !== undefined && message.tetoAtual !== undefined && <span> — iteração {message.iteracaoAtual} de {message.tetoAtual}</span>}{message.inicioEm !== undefined && <span> · há <TempoDecorrido inicio={message.inicioEm} correndo={message.running === true} /></span>}<span className="chat-progress-dots">...</span></div>}
      </div>
      {!message.running && (
        <div className="chat-message-footer">
          <MessageActions
            message={message}
            onCopy={onCopy}
            onCopyAll={onCopyAll}
            onCopyFinalResponse={onCopyFinalResponse}
            onFeedback={onFeedback}
            onRegenerate={onRegenerate}
            onReport={onReport}
            canRegenerate={canRegenerate}
          />
          {message.role === 'assistant' && <span className="chat-message-footer-details">{message.cancelled && 'Cancelada · '}{message.time}{message.model && ` · ${message.model}`}</span>}
        </div>
      )}
    </article>
  )
}

function ChatWelcome({ onPrompt }: { onPrompt: (prompt: string) => void }) {
  const prompts = [
    'Mostre as alterações desta sessão',
    'Abra o navegador no editor',
    'Explique o layout single-pane',
    'Revise os checks de CI',
  ]
  return (
    <div className="chat-welcome">
      <div className="chat-welcome-icon"><MessageCircle size={32} /></div>
      <div className="chat-welcome-title">Como posso ajudar?</div>
      <p className="chat-welcome-message">Converse com o agente, reveja alterações e abra ferramentas como Browser e Search diretamente na área do editor.</p>
      <div className="suggested-prompts">
        <span className="suggested-prompts-title">Sugestões</span>
        {prompts.map((prompt) => <button className="suggested-prompt" key={prompt} type="button" onClick={() => onPrompt(prompt)}><Sparkles size={12} />{prompt}</button>)}
      </div>
    </div>
  )
}

export function ChatPanel({
  onAbrirFonteHistorica,
  mensagemHistorica,
  session,
  activeChatId,
  model,
  mode,
  permission = 'manual',
  automaticDeletes = false,
  onChangeAutomaticDeletes,
  onSelectChat,
  onCreateChat,
  onFecharChat,
  onReabrirChat,
  onExcluirChat,
  excluindoChats,
  onChangeModel,
  onChangeMode,
  onChangePermission = async () => undefined,
  onSend,
  onStop,
  onApprove,
  onDecidirFerramenta,
  onDecidirAguardarComando = () => undefined,
  onDecidirContinuar,
  autoScroll,
  onCopy,
  onCopyAll,
  onCopyFinalResponse,
  onRegenerate,
  onRetomarOriginais,
  onFeedback,
  onReport,
  onOpenBrowser,
  onOpenDiff,
  composerDrafts,
  usoContexto,
  estadoCompactacao,
  onEstadoCompactacao,
  onChangeComposerDraft,
  composerHistory,
  onAppendComposerHistory,
  modoExibicaoGuias = 'multiplo',
  onToggleModoExibicaoGuias,
  modoExibicaoAtividade = 'conversa',
  onToggleModoExibicaoAtividade,
}: ChatPanelProps) {
  const activeChat: NestedChat = session.chats.find((chat) => chat.id === activeChatId) ?? session.chats[0]
  const tentativasEmOutrasMensagens = useMemo(() => indexarTentativasEmOutrasMensagens(activeChat.messages), [activeChat.messages])
  const lastAssistantMessageId = [...activeChat.messages].reverse().find((message) => message.role === 'assistant')?.id
  const isEmpty = activeChat.messages.length === 0
  const seguir = autoScroll ?? AUTOSCROLL_PADRAO
  const listaRef = useRef<HTMLDivElement>(null)
  const noFimRef = useRef(true)
  const [reabrirFechadosAberto, setReabrirFechadosAberto] = useState(false)
  const [maisAcoesAberto, setMaisAcoesAberto] = useState(false)
  const abrirResultado = (id: string): boolean => {
    const elemento = Array.from(listaRef.current?.querySelectorAll<HTMLElement>('[data-message-id]') ?? [])
      .find((mensagem) => mensagem.dataset.messageId === id)
    if (!elemento) return false
    noFimRef.current = false
    elemento.scrollIntoView({ block: 'center' })
    elemento.focus({ preventScroll: true })
    return true
  }
  useEffect(() => {
    if (mensagemHistorica) abrirResultado(mensagemHistorica.messageId)
  }, [mensagemHistorica, activeChat.id])
  const aoRolar = (): void => {
    const el = listaRef.current
    if (!el) return
    noFimRef.current = el.scrollHeight - el.scrollTop - el.clientHeight <= AUTOSCROLL_LIMITE_PX
  }
  // Auto-scroll só-no-fim (FATIA 11): só acompanha sozinho quem já estava no
  // fim (≤120px); quem subiu para ler não é puxado de volta.
  useEffect(() => {
    const el = listaRef.current
    if (seguir && noFimRef.current && el) el.scrollTop = el.scrollHeight
  }, [activeChat.messages, seguir])
  return (
    <section className="chat-pane" aria-label="Chat da sessão" data-session-id={session.id}>
      <div className="chat-pane-header">
        <div className="pane-title">
          <Sparkles size={14} /><span>Chat</span><span className="pane-title-subtle">· {session.workspace}</span>
          {(session.diffAdded > 0 || session.diffRemoved > 0) && (
            <button
              className="changes-pill"
              type="button"
              title="Abrir alterações da branch no editor"
              aria-label={`Abrir alterações: +${session.diffAdded} −${session.diffRemoved}`}
              onClick={onOpenDiff}
            >
              <GitBranch size={12} aria-hidden="true" />
              <span className="changes-pill-branch">{session.branch}</span>
              <span className="session-diff-added">+{session.diffAdded}</span>
              <span className="session-diff-removed">−{session.diffRemoved}</span>
            </button>
          )}
        </div>
        <div className="sessions-header-actions">
          {onCreateChat && !session.isDraft && !session.archived &&
            <button className="toolbar-text-button" type="button" title="Criar outro chat nesta sessão"
              onClick={onCreateChat}>Novo chat</button>}
          {!session.isDraft && <RevisaoOperacional key={JSON.stringify(['operacional', session.id, activeChat.id])} sessionId={session.id}
            chatId={activeChat.id} interrompida={activeChat.revisaoOperacional} ocupada={activeChat.status === 'working'}
            planejar={(runId) => onSend(`/retomar ${runId}`, [], selecaoDoToken(model))} />}
          {!session.isDraft && !isEmpty && <BuscaHistorico key={JSON.stringify(['busca', session.id, activeChat.id])} sessionId={session.id} chatId={activeChat.id} abrir={abrirResultado} />}
          {!session.isDraft && session.workspacePath && <MemoriaProjeto key={JSON.stringify([session.id, activeChat.id, session.workspacePath, session.worktreePath])}
            sessionId={session.id} chatId={activeChat.id} messages={activeChat.messages} />}
          <button className="toolbar-button" type="button" title="Abrir navegador no editor" aria-label="Abrir navegador" onClick={onOpenBrowser}><Globe2 size={14} /></button>
          <button className="toolbar-button" type="button" title="Revisar alterações" aria-label="Revisar alterações" onClick={onOpenDiff}><GitCompareArrows size={14} /></button>
          {onToggleModoExibicaoGuias && (
            <div className="sessions-header-actions-mais-acoes">
              <button className="toolbar-button" type="button"
                title="Mais ações do chat" aria-label="Mais ações do chat" aria-haspopup="menu" aria-expanded={maisAcoesAberto}
                onClick={() => setMaisAcoesAberto((v) => !v)}>
                <MoreHorizontal size={14} aria-hidden="true" />
              </button>
              {maisAcoesAberto && (
                <div className="chat-mais-acoes-menu" role="menu" aria-label="Mais ações do chat">
                  <button role="menuitem" type="button"
                    className={`chat-mais-acoes-item${modoExibicaoGuias === 'multiplo' ? ' is-checked' : ''}`}
                    onClick={() => { onToggleModoExibicaoGuias('multiplo'); setMaisAcoesAberto(false) }}>
                    <Check size={12} aria-hidden="true" />
                    <span>Múltiplos</span>
                  </button>
                  <button role="menuitem" type="button"
                    className={`chat-mais-acoes-item${modoExibicaoGuias === 'unico' ? ' is-checked' : ''}`}
                    onClick={() => { onToggleModoExibicaoGuias('unico'); setMaisAcoesAberto(false) }}>
                    <span>Único</span>
                  </button>
                  {onToggleModoExibicaoAtividade && (
                    <>
                      <hr className="chat-mais-acoes-divisor" />
                      <span className="chat-mais-acoes-item-title">Exibição da atividade</span>
                      <button role="menuitem" type="button"
                        className={`chat-mais-acoes-item${modoExibicaoAtividade === 'compacto' ? ' is-checked' : ''}`}
                        onClick={() => { onToggleModoExibicaoAtividade('compacto'); setMaisAcoesAberto(false) }}>
                        <span>Compacto</span>
                      </button>
                      <button role="menuitem" type="button"
                        className={`chat-mais-acoes-item${modoExibicaoAtividade === 'detalhado' ? ' is-checked' : ''}`}
                        onClick={() => { onToggleModoExibicaoAtividade('detalhado'); setMaisAcoesAberto(false) }}>
                        <span>Detalhado</span>
                      </button>
                      <button role="menuitem" type="button"
                        className={`chat-mais-acoes-item${modoExibicaoAtividade === 'conversa' ? ' is-checked' : ''}`}
                        onClick={() => { onToggleModoExibicaoAtividade('conversa'); setMaisAcoesAberto(false) }}>
                        <span>Conversa</span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      {(modoExibicaoGuias === 'multiplo' && (chatsVisiveis(session).length > 0 || chatsFechados(session).length > 0)) && (
        <div className="chat-group-tabs" role="tablist" aria-label="Chats desta sessão">
          {chatsVisiveis(session).map((chat) => {
            const ativo = chat.id === activeChat.id
            const capacidades = capacidadesDoChat(session, chat.id)
            const excluindoEste = excluindoChats?.has(`${session.id}:${chat.id}`) ?? false
            return (
              <div className={`chat-group-tab-wrapper${ativo ? ' is-active' : ''}`} key={chat.id}>
                <button className={`chat-group-tab${ativo ? ' is-active' : ''}`} type="button" role="tab" aria-selected={ativo} onClick={() => onSelectChat(chat.id)}>
                  <MessageCircle size={12} /><span className="chat-group-tab-title">{chat.title}</span>{chat.status === 'needs-input' && <span className="unread-dot" />}
                </button>
                {onFecharChat && (
                  <button className="chat-group-tab-acao" type="button"
                    title={`Fechar chat “${chat.title}” (oculta sem apagar)`}
                    aria-label={`Fechar chat ${chat.title}`}
                    disabled={excluindoEste}
                    onClick={() => onFecharChat(chat.id)}>
                    <X size={11} aria-hidden="true" />
                  </button>
                )}
                {capacidades.podeExcluir
                  ? (onExcluirChat && (
                    <button className="chat-group-tab-acao chat-group-tab-excluir" type="button"
                      title={`Excluir chat “${chat.title}”`}
                      aria-label={`Excluir chat ${chat.title}`}
                      disabled={excluindoEste}
                      onClick={() => onExcluirChat(chat.id)}>
                      <Trash2 size={11} aria-hidden="true" />
                    </button>
                  ))
                  : (
                    <button className="chat-group-tab-acao" type="button" disabled
                      title={capacidades.motivoExclusao}
                      aria-label={`Exclusão individual indisponível: ${capacidades.motivoExclusao}`}>
                      <Trash2 size={11} aria-hidden="true" />
                    </button>
                  )}
              </div>
            )
          })}
          {chatsFechados(session).length > 0 && (
            <div className="chat-group-fechados">
              <button className="chat-group-fechados-botao" type="button" aria-haspopup="menu" aria-expanded={reabrirFechadosAberto}
                aria-label={`Chats fechados (${chatsFechados(session).length})`} onClick={() => setReabrirFechadosAberto((valor) => !valor)}>
                <MessageCircle size={12} aria-hidden="true" /><span>Fechados ({chatsFechados(session).length})</span>
              </button>
              {reabrirFechadosAberto && (
                <div className="chat-group-fechados-menu" role="menu" aria-label="Reabrir chat">
                  {chatsFechados(session).map((chat) => (
                    <button key={chat.id} role="menuitem" type="button" className="chat-group-fechados-item"
                      onClick={() => { onReabrirChat?.(chat.id); setReabrirFechadosAberto(false) }}>
                      <MessageCircle size={12} aria-hidden="true" />
                      <span className="chat-group-fechados-titulo">{chat.title}</span>
                      <span className="chat-group-fechados-acao">Reabrir</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
      <div className="chat-content">
        <div className="chat-messages" ref={listaRef} onScroll={aoRolar} data-modo-atividade={modoExibicaoAtividade}>
          {isEmpty ? <ChatWelcome onPrompt={(prompt) => onSend(prompt, [], { tipo: 'auto' })} /> : activeChat.messages.map((message) => (
            <MessageRow
              key={message.id}
              sessionId={session.id}
              chatId={activeChat.id}
              message={message}
              modoExibicaoAtividade={modoExibicaoAtividade}
              fontesEmOutrasTentativas={tentativasEmOutrasMensagens.get(message.id)}
              onAbrirFonteHistorica={onAbrirFonteHistorica}
              onEscolherHistorico={activeChat.status === 'working' ? undefined : referencia => onSend(`/chats selecionar ${referencia}`, [], selecaoDoToken(model))}
              onCopy={(messageId, kind) => onCopy(activeChat.id, messageId, kind)}
              onCopyAll={() => onCopyAll(activeChat.id)}
              onCopyFinalResponse={() => onCopyFinalResponse(activeChat.id, message.id)}
              onFeedback={(messageId, vote) => onFeedback(activeChat.id, messageId, vote)}
              onRegenerate={(messageId) => onRegenerate(activeChat.id, messageId)}
              onRetomarOriginais={onRetomarOriginais && activeChat.status !== 'working' && activeChat.messages.at(-1) === message && (podeRetomarOriginais(message) || podeRetomarVisao(message) || fontesAnterioresParaRetomada(activeChat.messages).length > 0)
                ? () => onRetomarOriginais(activeChat.id, message.id) : undefined}
              onReport={(messageId) => onReport(activeChat.id, messageId)}
              onDecidirFerramenta={(ferramentaId, decisao) => onDecidirFerramenta(activeChat.id, message.id, ferramentaId, decisao)}
              onDecidirAguardarComando={(ferramentaId, decisao) => onDecidirAguardarComando(activeChat.id, message.id, ferramentaId, decisao)}
              onDecidirContinuar={(continuarId, decisao) => onDecidirContinuar(activeChat.id, message.id, continuarId, decisao)}
              canRegenerate={message.id === lastAssistantMessageId}
            />
          ))}
        </div>
        {(session.approval || activeChat.approval) && (
          <div className="chat-approval-banner">
            <WrenchIcon />
            <span>{activeChat.approval ?? session.approval}</span>
            <button className="primary-button" type="button" onClick={() => onApprove(activeChat.id)}>Permitir</button>
          </div>
        )}
        <div className="chat-composer">
          <ChatInput
            session={session}
            activeChat={activeChat}
            model={model}
            mode={mode}
            permission={permission}
            automaticDeletes={automaticDeletes}
            onChangeAutomaticDeletes={onChangeAutomaticDeletes}
            onChangeModel={onChangeModel}
            onChangeMode={onChangeMode}
            onChangePermission={onChangePermission}
            onSend={onSend}
            onStop={onStop}
            onApprove={onApprove}
            composerDrafts={composerDrafts}
            usoContexto={usoContexto}
            estadoCompactacao={estadoCompactacao}
            onEstadoCompactacao={onEstadoCompactacao}
            onChangeComposerDraft={onChangeComposerDraft}
            composerHistory={composerHistory}
            onAppendComposerHistory={onAppendComposerHistory}
          />
        </div>
      </div>
    </section>
  )
}

function WrenchIcon() {
  return <FileCode2 size={14} aria-hidden="true" />
}

