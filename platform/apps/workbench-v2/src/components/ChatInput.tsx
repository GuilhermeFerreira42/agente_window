import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import {
  ArrowLeft,
  AtSign,
  Check,
  ChevronDown,
  FileCode2,
  Mic,
  Paperclip,
  Plus,
  Send,
  Search,
  ShieldAlert,
  Square,
  Sparkles,
  TriangleAlert,
  X,
} from 'lucide-react'
import type { Attachment, ComposerDraft, ComposerHistoryEntry, NestedChat, Session } from '../types'
import { apagarArquivoVivo, guardarArquivoVivo } from '../domain/arquivosVivos'
import { sessaoSemPasta } from '../domain/sessionState'
import { anexoDeResultadoWorkspace, anexoLocal, inserirTextoNoSelecao, normalizarColagem, normalizarDrop } from '../domain/entradaAnexos'
import type { SelecaoModelo } from '../bairros/2-inteligencia/casas/conversa'
import type { NivelPermissaoAgir } from '../bairros/2-inteligencia/casas/agir'
import { ocupacaoContexto, type MedicaoContexto, type EstadoCompactacao } from '../domain/usoContexto'
import { orcamentoContexto } from '../domain/capacidadeContexto'
import { pedidoCompactarContexto, pedidoExclusoesAutomaticas, pedidoPermitirTudo } from '../domain/pedidosPermissao'
import { portaDialogos } from '../shell/portaDialogos'
import { useDitado } from './useDitado'
import type { ResultadoEnvio } from '../services/sessions/enviarComAnexos'
import { usePreviaAnexos } from '../hooks/usePreviaAnexos'

interface ChatInputProps {
  session: Session
  activeChat: NestedChat
  model: string
  mode: string
  permission?: NivelPermissaoAgir
  automaticDeletes?: boolean
  onChangeAutomaticDeletes?: (permitir: boolean) => Promise<void>
  onChangeModel: (model: string) => void
  onChangeMode: (mode: string) => void
  onChangePermission?: (permission: NivelPermissaoAgir) => Promise<void>
  /** C-3a — com anexos devolve Promise: rascunho só limpa após aceitação (R02). */
  onSend: (text: string, attachments: Attachment[], modelSelection: SelecaoModelo) => void | 'abortado' | Promise<ResultadoEnvio>
  onStop: () => void
  onApprove: (chatId?: string) => void
  composerDrafts?: Record<string, ComposerDraft>
  usoContexto?: MedicaoContexto
  estadoCompactacao?: EstadoCompactacao
  onEstadoCompactacao?: (estado: EstadoCompactacao) => void
  onChangeComposerDraft?: (key: string, updater: (current: ComposerDraft) => ComposerDraft) => void
  composerHistory?: Record<string, ComposerHistoryEntry[]>
  onAppendComposerHistory?: (key: string, entry: ComposerHistoryEntry) => void
}

const modes = [
  { id: 'agent', label: 'Agente', description: 'Descreva o que construir' },
  { id: 'edit', label: 'Editar', description: 'Descreva as alterações' },
  { id: 'ask', label: 'Perguntar', description: 'Explore e entenda o código' },
  { id: 'plan', label: 'Planejar', description: 'Descreva o plano de execução' },
]

// C-2: a regra do par (token/par/rotulo) mora no domínio — fonte única,
// compartilhada com a landing. Re-export mantém o contrato antigo do ChatPanel.
export { selecaoDoToken } from '../domain/selecaoModelo'
import { MODEL_AUTO, selecaoDoToken, tokenDoPar } from '../domain/selecaoModelo'
import { useCatalogoModelos } from '../hooks/useCatalogoModelos'

function IndicadorContexto({ medicao, selecao }: { medicao?: MedicaoContexto; selecao: SelecaoModelo }) {
  if (!medicao || (selecao.tipo === 'explicita' &&
    (selecao.providerId !== medicao.providerId || selecao.modelId !== medicao.modelId))) {
    return <span className="context-usage">Contexto não medido</span>
  }
  const ocupacao = ocupacaoContexto(medicao)
  const preventivo = orcamentoContexto(medicao.capacidade, medicao.reservaSaida ?? 2048, medicao.janela?.tokens)
  const orcamentoEntrada = preventivo?.entrada ?? (medicao.janela && medicao.reservaSaida !== undefined
    ? Math.max(0, medicao.janela.tokens - medicao.reservaSaida)
    : undefined)
  const capacidade = medicao.capacidade
  const detalhes = [
    `Última medição reportada por ${medicao.providerId} / ${medicao.modelId}, iteração ${medicao.iteracao}.`,
    medicao.modeloRespondido ? `Modelo informado na resposta: ${medicao.modeloRespondido}. Não garante o próximo destino de um pool.` : '',
    capacidade ? `Identidade do destino: ${capacidade.identidade.estado}; destinos anunciados: ${capacidade.identidade.destinos.join(', ') || 'indisponíveis'}.` : '',
    capacidade ? `Origem dos limites: ${capacidade.fontes.map((f) => `${f.origem} (${f.versao})`).join(', ') || 'desconhecida'}. Consulta: ${new Date(capacidade.consultadaEm).toLocaleString()}.` : '',
    capacidade?.limites.entrada ? `Limite de entrada identificado: ${capacidade.limites.entrada} tokens.` : '',
    capacidade?.limites.saida ? `Limite de saída identificado: ${capacidade.limites.saida} tokens.` : '',
    capacidade?.avisos.length ? `Ressalvas da descoberta: ${capacidade.avisos.join(', ')}.` : '',
    medicao.estimativa ? `Entrada estimada: ${medicao.estimativa.minimo}–${medicao.estimativa.maximo} tokens. Faixa heurística por bytes UTF-8; não é contagem exata do modelo.` : medicao.entrada === undefined ? 'Entrada indisponível.' : `Entrada: ${medicao.entrada} tokens.`,
    medicao.fase === 'enviado' ? 'Solicitação enviada; processamento ainda não confirmado.' : '',
    medicao.saida === undefined ? 'Saída indisponível.' : `Saída: ${medicao.saida} tokens.`,
    medicao.janela ? `${medicao.janela.origem !== 'configuracao' ? 'Janela identificada' : 'Janela configurada'}: ${medicao.janela.tokens} tokens.` : 'Janela desconhecida.',
    capacidade?.limites.entrada ? 'Percentual relativo ao menor teto conhecido de entrada/total; a reserva é considerada separadamente no orçamento.' : '',
    preventivo ? `Orçamento preventivo (75%): ${preventivo.preventivo} tokens de entrada. Reserva considerada no cálculo: ${medicao.reservaSaida ?? 2048}.` : 'Orçamento operacional interno; capacidade do modelo desconhecida.',
    preventivo && medicao.entrada !== undefined ? `Margem até compactação${medicao.estimativa ? ' estimada pelo teto da faixa' : ''}: ${Math.max(0, preventivo.preventivo - medicao.entrada)} tokens.` : '',
    medicao.reservaSaida === undefined ? 'Reserva de saída desconhecida.' : `Reserva de saída: ${medicao.reservaSaida} tokens.`,
    orcamentoEntrada === undefined ? '' : `Orçamento de entrada com reserva: ${orcamentoEntrada} tokens.`,
    orcamentoEntrada !== undefined && medicao.entrada !== undefined ? `Capacidade disponível${medicao.estimativa ? ' estimada pelo teto da faixa' : ''}: ${Math.max(0, orcamentoEntrada - medicao.entrada)} tokens.` : 'Capacidade disponível desconhecida.',
    ocupacao?.alerta === 'critico' ? 'Contexto próximo do limite.' : ocupacao?.alerta === 'alto' ? 'Uso de contexto elevado.' : '',
  ].filter(Boolean).join(' ')
  const label = medicao.estimativa ? `≈ ${medicao.estimativa.minimo}–${medicao.estimativa.maximo} tokens${medicao.janela ? ` / ${medicao.janela.tokens}` : ' · janela desconhecida'}` : ocupacao ? `${ocupacao.percentual}% contexto`
    : medicao.entrada === undefined ? 'Contexto indisponível' : `${medicao.entrada} tokens de contexto`
  return <span className="context-usage" data-alert={ocupacao?.alerta} role="status" aria-label={detalhes} title={detalhes}>{label}</span>
}

function CompactarContexto({ sessionId, chatId, model, disabled, onEstado }: {
  sessionId: string; chatId: string; model: string; disabled: boolean; onEstado?: (estado: EstadoCompactacao) => void
}) {
  const [estado, setEstado] = useState<{ ativo: boolean; mensagem?: string }>({ ativo: false })
  const chamada = useRef<AbortController | null>(null)
  useEffect(() => () => chamada.current?.abort(), [])
  async function compactar() {
    if (chamada.current) return
    // Diálogo INTERNO (sem pop-up nativo): cancelar/Esc não gasta chamada ao modelo.
    if (!(await portaDialogos().confirmar(pedidoCompactarContexto()))) return
    const controle = new AbortController()
    chamada.current = controle
    setEstado({ ativo: true })
    onEstado?.({ estado: 'compactando' })
    try {
      const resposta = await fetch('/api/sessions/checkpoint', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: controle.signal,
        body: JSON.stringify({ sessionId, chatId, modelSelection: selecaoDoToken(model) }),
      })
      const corpo = await resposta.json() as { message?: string; ultimaEm?: number }
      setEstado({ ativo: false, mensagem: resposta.ok ? 'Contexto compactado.' : corpo.message ?? 'A compactação falhou.' })
      onEstado?.(resposta.ok ? { estado: 'compactado', ultimaEm: corpo.ultimaEm ?? Date.now() } : { estado: 'falhou' })
    } catch {
      if (!controle.signal.aborted) { setEstado({ ativo: false, mensagem: 'Não foi possível compactar o contexto.' }); onEstado?.({ estado: 'falhou' }) }
    } finally {
      chamada.current = null
    }
  }
  return <>
    <button className="chat-input-tool-button" type="button" title="Compactar contexto" aria-label="Compactar contexto"
      disabled={disabled || estado.ativo} onClick={() => void compactar()}><Sparkles size={14} /></button>
    {(estado.ativo || estado.mensagem) && <span className="context-usage" role="status">{estado.ativo ? 'Compactando…' : estado.mensagem}</span>}
  </>
}

// FATIA 15 Onda 3 (D161): a regra do histórico do compositor estava duplicada
// AQUI e no App.tsx, com nomes diferentes e código idêntico. Agora é uma só, no
// domínio — as duas cópias precisavam concordar para sempre e nada garantia isso.
import {
  COMPOSER_HISTORY_MAX_ENTRIES,
  cloneComposerHistoryEntry,
  sameComposerHistoryEntry,
} from '../domain/composerHistory'

type AttachmentPickerView = 'sources' | 'workspace'

const createEmptyDraft = (): ComposerDraft => ({ text: '', attachments: [] })



function attachmentTypeLabel(attachment: Attachment): string {
  return attachment.kind === 'local' ? 'arquivo local' : 'arquivo do workspace'
}

/** C-3a — estado exibido no chip do rascunho (nunca mente: sem File = falhou). */
function estadoEfetivoRascunho(attachment: Attachment, enviando: boolean): string {
  if (enviando && attachment.estado !== 'pronto' && attachment.estado !== 'referencia') return 'transferindo'
  if (attachment.estado === 'pronto') return 'salvo'
  if (attachment.estado === 'referencia') return 'no workspace'
  if (attachment.estado === 'falhou') return 'falhou'
  if (attachment.estado === 'transferindo') return 'transferindo'
  return 'selecionado'
}

function rotuloEstadoRascunho(attachment: Attachment): string {
  const estado = attachment.estado
  if (!estado || estado === 'legado' || estado === 'selecionado') return ''
  if (estado === 'pronto') return ' · salvo'
  if (estado === 'referencia') return ' · no workspace'
  if (estado === 'transferindo') return ' · transferindo'
  if (estado === 'falhou') return ' · falhou'
  return ''
}

export function ChatInput({
  session,
  activeChat,
  model,
  mode,
  permission = 'manual',
  automaticDeletes = false,
  onChangeAutomaticDeletes = async () => undefined,
  onChangeModel,
  onChangeMode,
  onChangePermission = async () => undefined,
  onSend,
  onStop,
  onApprove,
  composerDrafts,
  usoContexto,
  estadoCompactacao,
  onEstadoCompactacao,
  onChangeComposerDraft,
  composerHistory,
  onAppendComposerHistory,
}: ChatInputProps) {
  // Drafts are keyed by session and nested chat. This keeps an in-progress edit
  // when the user briefly changes chat, without leaking attachments to another
  // session or chat.
  const draftKey = `${session.id}:${activeChat.id}`
  const [compactacaoPersistida, setCompactacaoPersistida] = useState<{ chave: string; valor: EstadoCompactacao }>()
  const estadoDaCompactacao = estadoCompactacao ?? (compactacaoPersistida?.chave === draftKey ? compactacaoPersistida.valor : undefined)
  useEffect(() => {
    const abort = new AbortController()
    const parametros = new URLSearchParams({ sessionId: session.id, chatId: activeChat.id })
    void fetch(`/api/sessions/checkpoint?${parametros}`, { signal: abort.signal }).then(async (resposta) => {
      if (!resposta.ok) return
      const corpo = await resposta.json() as { compactacao?: EstadoCompactacao }
      if (!abort.signal.aborted && corpo.compactacao?.estado === 'compactado' && Number.isFinite(corpo.compactacao.ultimaEm)) {
        setCompactacaoPersistida({ chave: draftKey, valor: corpo.compactacao })
      }
    }).catch(() => undefined)
    return () => abort.abort()
  }, [session.id, activeChat.id, draftKey])
  const [localDrafts, setLocalDrafts] = useState<Record<string, ComposerDraft>>({})
  // C-3a — preparação assíncrona: edição bloqueada, texto visível (R02).
  const [enviando, setEnviando] = useState(false)
  const drafts = composerDrafts ?? localDrafts
  const draft = drafts[draftKey] ?? createEmptyDraft()
  const text = draft.text
  const attachments = draft.attachments
  const [localHistoryByChat, setLocalHistoryByChat] = useState<Record<string, ComposerHistoryEntry[]>>({})
  const history = composerHistory?.[draftKey] ?? localHistoryByChat[draftKey] ?? []
  const historyCursorRef = useRef<{ key: string; index: number; overlays: Map<number, ComposerHistoryEntry> }>({
    key: draftKey,
    index: history.length,
    overlays: new Map(),
  })
  const pendingHistoryCursorRef = useRef<'start' | 'end' | null>(null)
  const [modeOpen, setModeOpen] = useState(false)
  const [permissionOpen, setPermissionOpen] = useState(false)
  const [permissionBusy, setPermissionBusy] = useState(false)
  const [permissionError, setPermissionError] = useState<string | undefined>()
  const [modelOpen, setModelOpen] = useState(false)
  const [modelQuery, setModelQuery] = useState('')
  // C-2: catálogo compartilhado com a landing (uma fonte, guarda de resposta
  // velha e atualização ao foco/abrir — mesmo comportamento de sempre).
  const { itens: catalogoModelos, atualizar: atualizarCatalogoModelos } = useCatalogoModelos()
  const [attachmentPickerOpen, setAttachmentPickerOpen] = useState(false)
  const [attachmentPickerView, setAttachmentPickerView] = useState<AttachmentPickerView>('sources')
  const [isFileDropTarget, setIsFileDropTarget] = useState(false)
  const [workspaceQuery, setWorkspaceQuery] = useState('')
  // Avisos de gestos de entrada (pastas, MIME inválido, referência sem pasta).
  const [avisoEntrada, setAvisoEntrada] = useState<string | null>(null)
  // @ menção e seletor de arquivo do workspace: porta REAL do workspace ativo
  // (/fs/find do host da sessão). Nunca a lista estática de data.ts (bairro
  // 10 removido desta superfície — SPEC-ENTRADA §1.4/§4).
  const [mencaoResultados, setMencaoResultados] = useState<Array<{ relativePath: string; name: string }>>([])
  const [buscaWorkspace, setBuscaWorkspace] = useState<{
    itens: Array<{ relativePath: string; name: string }>
    buscando: boolean
    erro: string | null
    truncado: boolean
  }>({ itens: [], buscando: false, erro: null, truncado: false })
  const [mencaoBuscando, setMencaoBuscando] = useState(false)
  const buscaSeqRef = useRef(0)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const modeButtonRef = useRef<HTMLButtonElement>(null)
  const modeWrapRef = useRef<HTMLDivElement>(null)
  const permissionButtonRef = useRef<HTMLButtonElement>(null)
  const permissionWrapRef = useRef<HTMLDivElement>(null)
  const modelButtonRef = useRef<HTMLButtonElement>(null)
  const modelWrapRef = useRef<HTMLDivElement>(null)
  const modelPopoverRef = useRef<HTMLDivElement>(null)
  const modelSearchRef = useRef<HTMLInputElement>(null)
  const modelOptionRefs = useRef(new Map<string, HTMLButtonElement>())
  const chipRefs = useRef(new Map<string, HTMLSpanElement>())
  const submitLockRef = useRef(false)

  const isWorking = activeChat.status === 'working'
  const wasWorkingRef = useRef(isWorking)
  const needsInput = Boolean(session.approval || activeChat.approval || session.status === 'needs-input')
  const hasSendableContent = Boolean(text.trim() || attachments.length > 0)
  const currentMode = modes.find((item) => item.id === mode)
  const inputPlaceholder = isWorking
    ? 'Aguarde enquanto o agente trabalha…'
    : currentMode?.description ?? `Pergunte a ${session.workspace}…`
  // Conversa sem pasta: @ e seletor de workspace ficam indisponíveis com
  // motivo honesto (referências exigem raiz do projeto; Chat copia arquivos).
  const semPastaEntrada = sessaoSemPasta(session)
  const explorerBase = `/api/explorer/${encodeURIComponent(session.id)}/${encodeURIComponent(activeChat.id)}`
  const mencaoConsulta = /(^|\s)@([^\s]*)$/.exec(text)?.[2]
  const mentionOpen = mencaoConsulta !== undefined && !semPastaEntrada
  const buscarNoWorkspace = async (consulta: string): Promise<{ itens: Array<{ relativePath: string; name: string }>; truncado: boolean }> => {
    const resposta = await fetch(`${explorerBase}/fs/find?pattern=${encodeURIComponent(consulta)}&max=20`)
    if (!resposta.ok) throw new Error('A busca no workspace falhou.')
    const corpo = await resposta.json() as { matches: Array<{ relativePath: string; name: string }>; truncated: boolean }
    return { itens: corpo.matches ?? [], truncado: Boolean(corpo.truncated) }
  }

  // @ ativa no texto: debounce + descarte de respostas de consulta anterior.
  useEffect(() => {
    if (!mentionOpen || !mencaoConsulta) {
      setMencaoResultados([])
      setMencaoBuscando(false)
      return
    }
    if (mencaoConsulta.length === 0) {
      setMencaoResultados([])
      setMencaoBuscando(false)
      return
    }
    const seq = ++buscaSeqRef.current
    setMencaoBuscando(true)
    const timer = window.setTimeout(() => {
      void buscarNoWorkspace(mencaoConsulta).then(({ itens }) => {
        if (seq !== buscaSeqRef.current) return // consulta velha descartada
        setMencaoResultados(itens.slice(0, 8))
        setMencaoBuscando(false)
      }).catch(() => {
        if (seq !== buscaSeqRef.current) return
        setMencaoResultados([])
        setMencaoBuscando(false)
      })
    }, 180)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mentionOpen, mencaoConsulta, explorerBase])

  // Seletor "Arquivo do workspace": mesma porta, consulta própria.
  useEffect(() => {
    if (!attachmentPickerOpen || attachmentPickerView !== 'workspace') return
    if (semPastaEntrada) return
    const consulta = workspaceQuery.trim()
    if (consulta.length === 0) {
      setBuscaWorkspace({ itens: [], buscando: false, erro: null, truncado: false })
      return
    }
    const seq = ++buscaSeqRef.current
    setBuscaWorkspace((atual) => ({ ...atual, buscando: true, erro: null }))
    const timer = window.setTimeout(() => {
      void buscarNoWorkspace(consulta).then(({ itens, truncado }) => {
        if (seq !== buscaSeqRef.current) return
        setBuscaWorkspace({ itens, buscando: false, erro: null, truncado })
      }).catch(() => {
        if (seq !== buscaSeqRef.current) return
        setBuscaWorkspace({ itens: [], buscando: false, erro: 'A busca no workspace falhou. Tente de novo.', truncado: false })
      })
    }, 180)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attachmentPickerOpen, attachmentPickerView, workspaceQuery, semPastaEntrada, explorerBase])
  const modelOptions = [
    { id: MODEL_AUTO, label: 'Auto', description: 'Resolve o padrão configurado no início de cada execução' },
    ...catalogoModelos.map((item) => ({
      id: tokenDoPar(item.providerId, item.modelId),
      label: item.label,
      description: item.protocol,
    })),
  ]
  const selectedModelLabel = modelOptions.find((item) => item.id === model)?.label ?? (model === MODEL_AUTO ? 'Auto' : `Indisponível — ${model}`)
  // U-1 R03 (defeito pré-existente): ao desativar um provedor, o par escolhido
  // sai do catálogo. A conversa NÃO troca de modelo sozinha — ela diz que o par
  // ficou indisponível e deixa a escolha com o dono (o servidor também recusa,
  // com mensagem própria, em vez de escolher um substituto).
  const selecaoAtual = selecaoDoToken(model)
  const previsoes = usePreviaAnexos(attachments, selecaoAtual, Boolean(text.trim()))
  const parIndisponivel = selecaoAtual.tipo === 'explicita' && !modelOptions.some((item) => item.id === model)
    ? { providerId: selecaoAtual.providerId, modelId: selecaoAtual.modelId }
    : null
  const normalizedModelQuery = modelQuery.trim().toLocaleLowerCase()
  const filteredModels = modelOptions.filter((item) => `${item.label} ${item.description}`.toLocaleLowerCase().includes(normalizedModelQuery))

  const updateDraft = (updater: (current: ComposerDraft) => ComposerDraft) => {
    if (onChangeComposerDraft) {
      onChangeComposerDraft(draftKey, updater)
      return
    }

    setLocalDrafts((currentDrafts) => {
      const current = currentDrafts[draftKey] ?? createEmptyDraft()
      return { ...currentDrafts, [draftKey]: updater(current) }
    })
  }

  const setDraftText = (value: string | ((current: string) => string)) => {
    updateDraft((current) => ({
      ...current,
      text: typeof value === 'function' ? value(current.text) : value,
    }))
  }

  const setDraftAttachments = (value: Attachment[] | ((current: Attachment[]) => Attachment[])) => {
    updateDraft((current) => {
      const attachments = typeof value === 'function' ? value(current.attachments) : value
      return { ...current, attachments }
    })
  }

  const getCurrentHistoryEntry = (): ComposerHistoryEntry => ({
    text,
    attachments: attachments.map((attachment) => ({ ...attachment })),
    model,
    mode,
  })

  const appendHistoryEntry = (entry: ComposerHistoryEntry) => {
    const currentHistory = history
    const nextHistory = sameComposerHistoryEntry(currentHistory[currentHistory.length - 1], entry)
      ? currentHistory
      : [...currentHistory, cloneComposerHistoryEntry(entry)].slice(-COMPOSER_HISTORY_MAX_ENTRIES)

    if (onAppendComposerHistory) {
      onAppendComposerHistory(draftKey, cloneComposerHistoryEntry(entry))
    } else {
      setLocalHistoryByChat((current) => ({ ...current, [draftKey]: nextHistory }))
    }

    historyCursorRef.current = {
      key: draftKey,
      index: nextHistory.length,
      overlays: new Map(),
    }
  }

  const restoreHistoryEntry = (entry: ComposerHistoryEntry | undefined, direction: 'previous' | 'next') => {
    const nextEntry = entry ? cloneComposerHistoryEntry(entry) : createEmptyDraft()
    updateDraft(() => ({ text: nextEntry.text, attachments: nextEntry.attachments }))
    if (entry?.mode && entry.mode !== mode) onChangeMode(entry.mode)
    if (entry?.model && entry.model !== model) onChangeModel(entry.model)
    pendingHistoryCursorRef.current = direction === 'previous' ? 'start' : 'end'
  }

  const navigateHistory = (direction: 'previous' | 'next') => {
    const cursor = historyCursorRef.current
    if (cursor.key !== draftKey) {
      cursor.key = draftKey
      cursor.index = history.length
      cursor.overlays.clear()
    }

    if (direction === 'previous' && cursor.index === 0) return
    if (direction === 'next' && cursor.index >= history.length) return

    const currentEntry = getCurrentHistoryEntry()
    if (currentEntry.text || currentEntry.attachments.length > 0) {
      cursor.overlays.set(cursor.index, currentEntry)
    }

    cursor.index = direction === 'previous'
      ? Math.max(cursor.index - 1, 0)
      : Math.min(cursor.index + 1, history.length)
    restoreHistoryEntry(cursor.overlays.get(cursor.index) ?? history[cursor.index], direction)
  }

  const ditado = useDitado(draftKey, (transcricao) => {
    setDraftText(current => `${current}${current && !/\s$/u.test(current) ? ' ' : ''}${transcricao}`)
    textareaRef.current?.focus()
  })

  // A picker belongs to the active composer target, but the draft itself is
  // retained in the keyed store when changing session or nested chat.
  useEffect(() => {
    setAttachmentPickerOpen(false)
    setAttachmentPickerView('sources')
    setWorkspaceQuery('')
    setModeOpen(false)
    setModelOpen(false)
    setModelQuery('')
    submitLockRef.current = false
    historyCursorRef.current = { key: draftKey, index: history.length, overlays: new Map() }
    pendingHistoryCursorRef.current = null
  }, [draftKey, history.length])

  useEffect(() => {
    if (!modeOpen && !permissionOpen) return

    const wrap = modeOpen ? modeWrapRef.current : permissionWrapRef.current
    const preferido = wrap?.querySelector<HTMLElement>('.unified-modo-permissoes .popover-option.is-selected')
    const primeiro = wrap?.querySelector<HTMLElement>('.unified-modo-permissoes .popover-option:not(:disabled)')
    ;(preferido ?? primeiro)?.focus()
    const handleOutsidePointerDown = (event: PointerEvent) => {
      // Um diálogo de decisão (porta de diálogos) aberta captura o gesto: o
      // clique em Cancelar/Confirmar do diálogo NÃO pode fechar o painel que
      // o abriu (ver teste "exclusões automáticas…").
      if (portaDialogos().aberto()) return
      if (event.target instanceof Element && event.target.closest('[data-dialogo-porta]')) return
      if (modeOpen && !modeWrapRef.current?.contains(event.target as Node)) setModeOpen(false)
      if (permissionOpen && !permissionWrapRef.current?.contains(event.target as Node)) setPermissionOpen(false)
    }
    document.addEventListener('pointerdown', handleOutsidePointerDown, true)
    return () => document.removeEventListener('pointerdown', handleOutsidePointerDown, true)
  }, [modeOpen, permissionOpen, mode, permission])

  // Atualiza ao abrir o seletor: mudanças feitas em Provedores aparecem sem
  // reiniciar a aplicação ou depender de uma troca de foco da janela.
  useEffect(() => {
    if (modelOpen) atualizarCatalogoModelos()
  }, [modelOpen, atualizarCatalogoModelos])

  useEffect(() => {
    if (!modelOpen) return

    modelSearchRef.current?.focus()
    const handleOutsidePointerDown = (event: PointerEvent) => {
      if (!modelWrapRef.current?.contains(event.target as Node)) setModelOpen(false)
    }
    document.addEventListener('pointerdown', handleOutsidePointerDown, true)
    return () => document.removeEventListener('pointerdown', handleOutsidePointerDown, true)
  }, [modelOpen])

  useLayoutEffect(() => {
    const anchor = modelWrapRef.current
    const popover = modelPopoverRef.current
    if (!modelOpen || !anchor || !popover) return

    const position = () => {
      const { left } = anchor.getBoundingClientRect()
      const rightLimit = document.documentElement.clientWidth - 12
      const width = popover.offsetWidth
      const x = Math.max(12, Math.min(left, rightLimit - width))
      popover.style.setProperty('--model-popover-offset', `${x - left}px`)
    }
    position()
    window.addEventListener('resize', position)
    return () => window.removeEventListener('resize', position)
  }, [modelOpen])

  // The workbench editor grows with its content and clamps at a maximum height.
  // Keep the textarea equivalent while retaining native scrolling for long drafts.
  useLayoutEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) return

    textarea.style.height = 'auto'
    const contentHeight = textarea.scrollHeight
    const nextHeight = Math.min(200, Math.max(50, contentHeight))
    textarea.style.height = `${nextHeight}px`
    textarea.style.overflowY = contentHeight > 200 ? 'auto' : 'hidden'

    const cursor = pendingHistoryCursorRef.current
    if (cursor) {
      const position = cursor === 'start' ? 0 : textarea.value.length
      textarea.setSelectionRange(position, position)
      pendingHistoryCursorRef.current = null
    }
  }, [text])

  // A submit clears the draft before the parent necessarily publishes its working
  // state. This lock closes that small event-window without preventing a fresh
  // draft after a mocked callback or after the request completes.
  useEffect(() => {
    if (isWorking) {
      wasWorkingRef.current = true
      return
    }

    if (wasWorkingRef.current || !hasSendableContent) {
      submitLockRef.current = false
      wasWorkingRef.current = false
    }
  }, [hasSendableContent, isWorking])

  const closeAttachmentPicker = () => {
    setAttachmentPickerOpen(false)
    setAttachmentPickerView('sources')
    setWorkspaceQuery('')
  }

  const openAttachmentPicker = () => {
    setAttachmentPickerView('sources')
    setWorkspaceQuery('')
    setAttachmentPickerOpen((current) => !current)
    setModeOpen(false)
    setModelOpen(false)
  }

  const chooseLocalFiles = () => {
    closeAttachmentPicker()
    fileInputRef.current?.click()
  }

  const submit = (event?: FormEvent) => {
    event?.preventDefault()
    if (!hasSendableContent || isWorking || submitLockRef.current || enviando) return
    ditado.cancelar()

    submitLockRef.current = true
    appendHistoryEntry(getCurrentHistoryEntry())
    const copia = attachments.map((attachment) => ({ ...attachment }))
    const resultado = onSend(text.trim(), copia, selecaoDoToken(model))
    // C-3a (R02) — com anexos o envio é assíncrono: o rascunho (texto+chips)
    // permanece visível e intacto até a aceitação; `abortado` preserva tudo.
    if (resultado && typeof (resultado as Promise<ResultadoEnvio>).then === 'function') {
      setEnviando(true)
      void (resultado as Promise<ResultadoEnvio>)
        .then((estado) => {
          setEnviando(false)
          submitLockRef.current = false
          if (estado === 'publicado' || estado === 'preservado') updateDraft(() => createEmptyDraft())
        })
        .catch(() => {
          setEnviando(false)
          submitLockRef.current = false
        })
      return
    }
    if (resultado === 'abortado') {
      submitLockRef.current = false
      return
    }
    updateDraft(() => createEmptyDraft())
  }

  // Referência de projeto (R03): sem File — o servidor valida caminho+fingerprint.
  // `caminho` é o RELATIVO à raiz do workspace (o mesmo que /fs/find devolve).
  const adicionarReferenciaWorkspace = (caminho: string, nome?: string, aoFinal?: () => void) => {
    if (sessaoSemPasta(session)) {
      setAvisoEntrada('Esta conversa não tem pasta de projeto. Anexe o arquivo como cópia local.')
      return
    }
    const anexo = anexoDeResultadoWorkspace({ caminho, nome: nome ?? (caminho.split('/').pop() ?? caminho) })
    setDraftAttachments((current) => current.some((item) => item.id === anexo.id) ? current : [...current, anexo])
    setDraftText((current) => current.replace(/(^|\s)@[^\s]*$/, '$1'))
    aoFinal?.()
  }

  // Estado dos arquivos referenciados DEPOIS de um drop/paste misto.
  const aplicarItensDeEntrada = (itens: ReturnType<typeof normalizarDrop>['itens']) => {
    // O aviso não depende do dedupe: calculamos ANTES do setState (o updater
    // funcional só roda no commit, tarde demais para ler aqui).
    const avisos: string[] = []
    if (itens.some((item) => item.tipo === 'referencia') && sessaoSemPasta(session)) {
      avisos.push('Esta conversa não tem pasta — referências do Explorer não se aplicam. Anexe o arquivo como cópia local.')
    }
    setDraftAttachments((current) => {
      const next = [...current]
      for (const item of itens) {
        if (item.tipo === 'arquivo') {
          const anexo = anexoLocal(item.file)
          if (next.some((entry) => entry.id === anexo.id)) continue
          if (anexo.uploadId) guardarArquivoVivo(anexo.uploadId, item.file)
          next.push(anexo)
          continue
        }
        if (sessaoSemPasta(session)) continue // aviso registrado acima
        const anexo = anexoDeResultadoWorkspace({ caminho: item.caminho, nome: item.nome })
        // Identidade da tentativa: o normalizador já gerou um uploadId estável.
        anexo.uploadId = item.uploadId
        if (next.some((entry) => entry.id === anexo.id)) continue
        next.push(anexo)
      }
      return next
    })
    return avisos
  }

  // Avisos de entrada somem sozinhos; erro nunca some sem o dono ver.
  useEffect(() => {
    if (!avisoEntrada) return undefined
    const timer = window.setTimeout(() => setAvisoEntrada(null), 7000)
    return () => window.clearTimeout(timer)
  }, [avisoEntrada])

  const tiposAceitosNoDrop = ['Files', 'application/vnd.code.tree.explorer', 'application/vnd.code.session.file']
  const dragEventTrazItem = (event: React.DragEvent): boolean =>
    Array.from(event.dataTransfer.types).some((tipo) => tiposAceitosNoDrop.includes(tipo))

  const handleComposerDragOver = (event: React.DragEvent) => {
    if (!dragEventTrazItem(event)) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'copy'
    if (!isFileDropTarget) setIsFileDropTarget(true)
  }

  const handleComposerDragLeave = (event: React.DragEvent) => {
    // Só limpa quando o ponteiro sai de fato do container (não ao cruzar filhos).
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return
    setIsFileDropTarget(false)
  }

  const handleComposerDrop = (event: React.DragEvent) => {
    setIsFileDropTarget(false)
    const resultado = normalizarDrop(event.dataTransfer as unknown as Parameters<typeof normalizarDrop>[0])
    if (resultado.itens.length === 0 && resultado.avisos.length === 0) return
    event.preventDefault()
    const avisos = aplicarItensDeEntrada(resultado.itens)
    const todos = [...resultado.avisos, ...avisos]
    if (todos.length > 0) setAvisoEntrada(todos.join(' '))
  }

  // Colagem preserva texto comum; mídia/arquivo vira anexo (decisão mista) e
  // NUNCA envia a mensagem.
  const handleComposerPaste = (event: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const resultado = normalizarColagem(event.clipboardData as unknown as Parameters<typeof normalizarColagem>[0])
    if (resultado.itens.length === 0) return // só texto: comportamento padrão do campo
    event.preventDefault()
    const avisos = aplicarItensDeEntrada(resultado.itens)
    if (resultado.temTexto) {
      const alvo = event.currentTarget
      const inicio = alvo.selectionStart ?? text.length
      const fim = alvo.selectionEnd ?? text.length
      const colado = event.clipboardData.getData('text/plain')
      const { texto: proximo, cursor } = inserirTextoNoSelecao(text, inicio, fim, colado)
      setDraftText(proximo)
      window.requestAnimationFrame(() => {
        textareaRef.current?.setSelectionRange(cursor, cursor)
      })
    }
    const todos = [...resultado.avisos, ...avisos]
    if (todos.length > 0) setAvisoEntrada(todos.join(' '))
  }

  const removeAttachment = (id: string) => {
    const index = attachments.findIndex((attachment) => attachment.id === id)
    if (index < 0) return

    const nextFocusId = attachments[index + 1]?.id ?? attachments[index - 1]?.id
    const removido = attachments[index]
    if (removido?.uploadId) apagarArquivoVivo(removido.uploadId)
    setDraftAttachments((current) => current.filter((attachment) => attachment.id !== id))

    if (nextFocusId) {
      chipRefs.current.get(nextFocusId)?.focus()
    } else {
      textareaRef.current?.focus()
    }
  }

  const handleAttachmentChipKeyDown = (id: string, event: React.KeyboardEvent<HTMLSpanElement>) => {
    if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault()
      removeAttachment(id)
      return
    }

    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    const index = attachments.findIndex((attachment) => attachment.id === id)
    if (index < 0) return
    const nextIndex = index + (event.key === 'ArrowRight' ? 1 : -1)
    const nextAttachment = attachments[nextIndex]
    if (!nextAttachment) return

    event.preventDefault()
    chipRefs.current.get(nextAttachment.id)?.focus()
  }

  // C-1 (SPEC C §4/§5.3) — Chat sem pasta: Agent/Edit e "Permitir tudo"
  // ficam indisponíveis com motivo honesto; o modo efetivo vira "Perguntar".
  const semPasta = sessaoSemPasta(session)
  const modoEfetivo = semPasta && mode !== 'agent' ? 'ask' : mode
  const MOTIVO_SEM_PASTA = 'Conversa Chat não tem pasta: este modo exige arquivos e comandos de workspace.'

  const selectMode = (nextMode: string) => {
    if (semPasta && nextMode !== 'agent' && nextMode !== 'ask') return
    onChangeMode(nextMode)
    setModeOpen(false)
    setPermissionOpen(false)
    modeButtonRef.current?.focus()
  }

  const selectPermission = async (nextPermission: NivelPermissaoAgir) => {
    if (permissionBusy || nextPermission === permission) {
      setPermissionOpen(false)
      return
    }
    if (nextPermission === 'allow-all') {
      // Texto de risco com UM dono (`domain/pedidosPermissao`); diálogo interno.
      // Cancelar/Esc fecha o menu sem chamar o dono da permissão.
      const aceitou = await portaDialogos().confirmar(pedidoPermitirTudo(semPasta))
      if (!aceitou) { setPermissionOpen(false); return }
    }
    setPermissionBusy(true)
    setPermissionError(undefined)
    try {
      await onChangePermission(nextPermission)
      setPermissionOpen(false)
    } catch (erro) {
      setPermissionError(erro instanceof Error ? erro.message : 'Não foi possível alterar a permissão.')
    } finally {
      setPermissionBusy(false)
    }
  }

  const handlePainelKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      setModeOpen(false)
      setPermissionOpen(false)
      ;(permissionOpen ? permissionButtonRef.current : modeButtonRef.current)?.focus()
      return
    }

    const items = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('.popover-option:not(:disabled), .unified-section-toggle'))
    if (!items.length) return
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      event.stopPropagation()
      items[event.key === 'Home' ? 0 : items.length - 1]?.focus()
      return
    }
    const direction = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0
    if (!direction) return

    event.preventDefault()
    event.stopPropagation()
    const current = items.findIndex((item) => item === document.activeElement)
    const next = current < 0 ? (direction > 0 ? 0 : items.length - 1) : (current + direction + items.length) % items.length
    items[next]?.focus()
  }

  const selectModel = (nextModel: string) => {
    onChangeModel(nextModel)
    setModelOpen(false)
    setModelQuery('')
    modelButtonRef.current?.focus()
  }

  const handleModelMenuKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      setModelOpen(false)
      setModelQuery('')
      modelButtonRef.current?.focus()
      return
    }
    if (filteredModels.length === 0) return

    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      const nextModel = event.key === 'Home' ? filteredModels[0] : filteredModels[filteredModels.length - 1]
      modelOptionRefs.current.get(nextModel.id)?.focus()
      return
    }

    const direction = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0
    if (!direction) return

    event.preventDefault()
    const focusedIndex = filteredModels.findIndex((item) => modelOptionRefs.current.get(item.id) === document.activeElement)
    const selectedIndex = filteredModels.findIndex((item) => item.id === model)
    const startingIndex = selectedIndex >= 0 ? selectedIndex : direction > 0 ? 0 : filteredModels.length - 1
    const nextIndex = focusedIndex < 0
      ? startingIndex
      : Math.min(filteredModels.length - 1, Math.max(0, focusedIndex + direction))
    modelOptionRefs.current.get(filteredModels[nextIndex].id)?.focus()
  }

  const handleComposerKeyDown = (event: React.KeyboardEvent<HTMLFormElement>) => {
    // Mirrors CancelAction's Ctrl/Cmd+Escape binding. The Windows workbench
    // also exposes Alt+Backspace; keeping both here makes cancellation work
    // regardless of which composer control currently owns focus.
    const isPrimaryCancel = (event.ctrlKey || event.metaKey) && event.key === 'Escape'
    const isWindowsCancel = event.altKey && event.key === 'Backspace'
    if (!isWorking || (!isPrimaryCancel && !isWindowsCancel)) return

    event.preventDefault()
    event.stopPropagation()
    onStop()
  }

  const [secaoModoAberta, setSecaoModoAberta] = useState(true)
  const [secaoPermissaoAberta, setSecaoPermissaoAberta] = useState(true)
  const rotuloModoAtivo = modes.find((item) => item.id === modoEfetivo)?.label ?? 'Agente'
  const rotuloPermissaoAtiva = permission === 'allow-all' ? 'Permitir tudo' : 'Manual'
  // P03/P04 — painel ÚNICO com duas seções e resumo da seção fechada. Um só
  // popover é renderizado, sempre ancorado ao botão que o abriu; Esc fecha o
  // painel inteiro e devolve o foco ao gatilho. Os dois painéis antigos de
  // 180 e 320 px não podem mais coexistir.
  // N01 (2ª auditoria): o painel unificado é posicionado de forma fixa e
  // limitado pela área utilizável (janela e trilha do compositor) — nunca sob
  // o Explorer nem fora da tela; a rolagem interna mantém as ações alcançáveis.
  const painelUnificadoRef = useRef<HTMLDivElement>(null)
  const [posicaoPainel, setPosicaoPainel] = useState<{ left: number; bottom: number; width: number } | null>(null)
  const painelAberto = modeOpen || permissionOpen
  useLayoutEffect(() => {
    if (!painelAberto) { setPosicaoPainel(null); return }
    const ajustar = () => {
      const painel = painelUnificadoRef.current
      const ancora = permissionOpen ? permissionButtonRef.current : modeButtonRef.current
      if (!painel || !ancora) return
      const composer = ancora.closest('.chat-composer') as HTMLElement | null
      const trilho = composer?.getBoundingClientRect()
      const limiteDireito = trilho ? Math.min(trilho.right, window.innerWidth) : window.innerWidth
      const limiteEsquerdo = trilho ? Math.max(8, trilho.left + 8) : 8
      const largura = Math.max(220, Math.min(320, limiteDireito - limiteEsquerdo))
      const ancoraRect = ancora.getBoundingClientRect()
      const topo = ancoraRect.top
      let left = Math.min(ancoraRect.left, limiteDireito - largura - 4)
      left = Math.max(limiteEsquerdo, Math.round(left))
      const bottom = Math.max(8, Math.round(window.innerHeight - topo + 8))
      setPosicaoPainel((atual) => (atual && atual.left === left && atual.bottom === bottom && atual.width === largura ? atual : { left, bottom, width: largura }))
    }
    ajustar()
    window.addEventListener('resize', ajustar)
    return () => window.removeEventListener('resize', ajustar)
  }, [painelAberto, permissionOpen])
  const estiloPainelFixo = posicaoPainel
    ? ({ position: 'fixed', left: posicaoPainel.left, bottom: posicaoPainel.bottom, width: posicaoPainel.width, maxHeight: `min(560px, calc(100dvh - 24px))` } as const)
    : undefined
  const painelModoPermissoes = (
    <div className="popover mode-popover permission-popover unified-modo-permissoes" role="menu" aria-label="Selecionar modo e permissões" onKeyDown={handlePainelKeyDown} data-testid="painel-modo-permissoes" ref={painelUnificadoRef} style={estiloPainelFixo}>
      <section className="unified-section" role="group" aria-labelledby="unified-secao-modo">
        <button type="button" className="unified-section-header unified-section-toggle" id="unified-secao-modo"
          aria-expanded={secaoModoAberta} aria-controls="unified-secao-modo-body"
          onClick={() => setSecaoModoAberta((aberta) => !aberta)}>
          <span className="unified-section-title">Modo de agente</span>
          <span className="unified-section-summary">{rotuloModoAtivo}<ChevronDown size={12} aria-hidden="true" className={`unified-section-chevron${secaoModoAberta ? ' is-open' : ''}`} /></span>
        </button>
        {secaoModoAberta && (
        <div id="unified-secao-modo-body" className="unified-section-body">
        {modes.map((item) => {
          const bloqueado = semPasta && item.id !== 'agent' && item.id !== 'ask'
          return (
            <button
              className={`popover-option${item.id === modoEfetivo ? ' is-selected' : ''}`}
              key={item.id}
              type="button"
              aria-pressed={item.id === modoEfetivo}
              aria-disabled={bloqueado || undefined}
              disabled={bloqueado}
              title={bloqueado ? MOTIVO_SEM_PASTA : undefined}
              tabIndex={item.id === modoEfetivo ? 0 : -1}
              onClick={() => selectMode(item.id)}
            >
              <Sparkles size={12} aria-hidden="true" />
              <span>{item.label}</span>
              <span className="popover-option-description">{bloqueado ? MOTIVO_SEM_PASTA : item.description}</span>
              {item.id === modoEfetivo && <Check size={12} aria-hidden="true" />}
            </button>
          )
        })}
        </div>
        )}
      </section>
      <div className="popover-divider" role="separator" aria-hidden="true" />
      <section className="unified-section" role="group" aria-labelledby="unified-secao-permissao">
        <button type="button" className="unified-section-header unified-section-toggle" id="unified-secao-permissao"
          aria-expanded={secaoPermissaoAberta} aria-controls="unified-secao-permissao-body"
          onClick={() => setSecaoPermissaoAberta((aberta) => !aberta)}>
          <span className="unified-section-title" title="Permissão · independente do modo">Permissão</span>
          <span className="unified-section-summary">{rotuloPermissaoAtiva}<ChevronDown size={12} aria-hidden="true" className={`unified-section-chevron${secaoPermissaoAberta ? ' is-open' : ''}`} /></span>
        </button>
        {secaoPermissaoAberta && (
        <div id="unified-secao-permissao-body" className="unified-section-body">
        <button className={`popover-option${permission === 'manual' ? ' is-selected' : ''}`} role="menuitemradio" aria-checked={permission === 'manual'} type="button" onClick={() => void selectPermission('manual')}>
          <span>Permissões manuais</span>
          <span className="popover-option-description">Pede aprovação quando necessária; grants existentes continuam valendo.</span>
          {permission === 'manual' && <Check size={12} aria-hidden="true" />}
        </button>
        <button className={`popover-option permission-risk-option${permission === 'allow-all' ? ' is-selected' : ''}`} role="menuitemradio" aria-checked={permission === 'allow-all'} type="button" disabled={permissionBusy} onClick={() => void selectPermission('allow-all')}>
          <ShieldAlert size={12} aria-hidden="true" />
          <span>Permitir tudo</span>
          <span className="popover-option-description">{semPasta ? 'Em Agente, dispensa o cartão de leitura de arquivos externos que você indicar pelo caminho.' : 'Sem confirmações individuais; limitado à conta do SO. Perguntar/Planejar continuam somente leitura.'}</span>
          {permission === 'allow-all' && <Check size={12} aria-hidden="true" />}
        </button>
        <button className="popover-option permission-risk-option" role="menuitemcheckbox" aria-checked={automaticDeletes} data-testid="permitir-exclusoes-automaticas" type="button" disabled={semPasta || permissionBusy || (permission !== 'allow-all' && !automaticDeletes)} onClick={async () => {
          // Ativar exige escolha explícita em diálogo INTERNO; desativar nunca pergunta.
          if (!automaticDeletes && !(await portaDialogos().confirmar(pedidoExclusoesAutomaticas()))) return
          setPermissionBusy(true)
          setPermissionError(undefined)
          void onChangeAutomaticDeletes(!automaticDeletes).catch((erro: unknown) => setPermissionError(erro instanceof Error ? erro.message : 'Não foi possível alterar a opção.')).finally(() => setPermissionBusy(false))
        }}>
          <span>Permitir exclusões automáticas</span>
          <span className="popover-option-description">Com Permitir tudo, usa a Lixeira nos caminhos indicados na tarefa. Se o escopo não estiver claro, pede confirmação. Desligado por padrão.</span>
          {automaticDeletes && <Check size={12} aria-hidden="true" />}
        </button>
        {permissionError && <div role="alert" className="permission-error">{permissionError}</div>}
        </div>
        )}
      </section>
    </div>
  )
  return (
    <form className="chat-input-stack" onSubmit={submit} onKeyDown={handleComposerKeyDown}>
      {needsInput && (
        <div className="input-stack-banner is-warning">
          <Sparkles size={13} />
          <span>{activeChat.approval ?? session.approval ?? 'Esta sessão está aguardando sua aprovação.'}</span>
          <button className="primary-button" type="button" onClick={() => onApprove(activeChat.id)}>Permitir</button>
        </div>
      )}
      <div
        className={`chat-input-container${isWorking ? ' is-working' : ''}${needsInput ? ' has-stack-banner' : ''}${isFileDropTarget ? ' is-drop-target' : ''}`}
        aria-busy={isWorking || enviando}
        onDragOver={handleComposerDragOver}
        onDragLeave={handleComposerDragLeave}
        onDrop={handleComposerDrop}
      >
        {isFileDropTarget && <div className="chat-input-dropzone" aria-hidden="true">Solte para anexar ao chat</div>}
        {(ditado.fase || ditado.aviso) && <div className="chat-input-dictation-status" role="status">
          {ditado.aviso ?? (ditado.fase === 'gravando' ? 'Gravando…' : ditado.fase === 'preparando'
            ? 'Acessando o microfone…' : ditado.motor === 'parakeet'
              ? 'Transcrevendo localmente… O primeiro uso pode exigir download.' : 'Transcrevendo…')}
        </div>}
        <div className="chat-input-editor-row">
          <textarea
            ref={textareaRef}
            className="chat-input-textarea"
            rows={1}
            value={text}
            readOnly={enviando}
            onChange={(event) => setDraftText(event.target.value)}
            onPaste={handleComposerPaste}
            placeholder={enviando ? 'Preparando os anexos… o texto continua visível.' : inputPlaceholder}
            aria-label="Mensagem para o agente"
            aria-keyshortcuts="Enter Control+Enter Meta+Enter ArrowUp ArrowDown Control+/ Meta+/"
            enterKeyHint="send"
            onKeyDown={(event) => {
              const atStart = event.currentTarget.selectionStart === 0 && event.currentTarget.selectionEnd === 0
              const atEnd = event.currentTarget.selectionStart === event.currentTarget.value.length && event.currentTarget.selectionEnd === event.currentTarget.value.length
              if (event.key === 'ArrowUp' && atStart && history.length > 0) {
                event.preventDefault()
                navigateHistory('previous')
                return
              }
              if (event.key === 'ArrowDown' && atEnd && history.length > 0) {
                event.preventDefault()
                navigateHistory('next')
                return
              }

              if ((event.ctrlKey || event.metaKey) && event.key === '/') {
                event.preventDefault()
                openAttachmentPicker()
                return
              }

              // Chat submits with Enter, Ctrl/Cmd+Enter, or the send button.
              // Shift+Enter remains available for a multiline draft, and an
              // active IME composition must not be interrupted.
              if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault()
                submit()
              }
            }}
          />
        </div>
        {attachments.length > 0 && (
          <div className="attachments-row" role="group" aria-label="Arquivos anexados">
            {attachments.some((attachment) => attachment.kind === 'local') && Boolean(session.workspacePath) && (
              <span className="attachment-modocopia">Arquivos novos serão salvos em uploads/ do projeto.</span>
            )}
            {attachments.map((attachment, index) => (
              <span
                className={`attachment-chip${previsoes[`item-${index}`] ? ' has-previsao' : ''}`}
                key={attachment.id}
                role="group"
                tabIndex={0}
                ref={(element) => {
                  if (element) chipRefs.current.set(attachment.id, element)
                  else chipRefs.current.delete(attachment.id)
                }}
                aria-label={`${attachment.name}, ${attachmentTypeLabel(attachment)}${rotuloEstadoRascunho(attachment)}${attachment.referencia ? `, caminho ${attachment.referencia}` : ''}.${previsoes[`item-${index}`] ? ` ${previsoes[`item-${index}`]}.` : ''} Pressione Delete para remover.`}
                title={`${attachment.name} · ${attachmentTypeLabel(attachment)}${rotuloEstadoRascunho(attachment)}${attachment.referencia ? ` · ${attachment.referencia}` : ''} · não enviado ao modelo${previsoes[`item-${index}`] ? ` · ${previsoes[`item-${index}`]}` : ''}`}
                onKeyDown={(event) => handleAttachmentChipKeyDown(attachment.id, event)}
              >
                <FileCode2 size={11} aria-hidden="true" />
                <span className="attachment-chip-name">{attachment.name}</span>
                <span className="attachment-chip-kind" aria-hidden="true">{attachment.kind === 'local' ? 'local' : 'workspace'}</span>
                <span className="attachment-chip-estado" aria-hidden="true">{estadoEfetivoRascunho(attachment, enviando)}</span>
                <button
                  className="attachment-remove"
                  type="button"
                  tabIndex={-1}
                  aria-label={`Remover ${attachment.name}`}
                  title={`Remover ${attachment.name}`}
                  onClick={() => removeAttachment(attachment.id)}
                >
                  <X size={11} aria-hidden="true" />
                </button>
                {previsoes[`item-${index}`] && <span className="attachment-chip-previsao" aria-hidden="true">{previsoes[`item-${index}`]}</span>}
              </span>
            ))}
          </div>
        )}
        {avisoEntrada && (
          <div className="chat-input-aviso-entrada" role="status">
            <TriangleAlert size={12} aria-hidden="true" />
            <span>{avisoEntrada}</span>
            <button type="button" className="chat-input-aviso-entrada-fechar" aria-label="Fechar aviso" title="Fechar aviso" onClick={() => setAvisoEntrada(null)}><X size={11} aria-hidden="true" /></button>
          </div>
        )}
        <div className="chat-input-bottom-row">
          <div className="input-mode-wrap" ref={modeWrapRef}>
            <button
              ref={modeButtonRef}
              className={`input-mode-button${modeOpen ? ' is-open' : ''}`}
              type="button"
              onClick={() => { const abrir = !modeOpen; setModeOpen(abrir); setPermissionOpen(false); setModelOpen(false); if (abrir) { setSecaoModoAberta(true); setSecaoPermissaoAberta(false) } }}
              aria-haspopup="menu"
              aria-expanded={modeOpen}
            >
              <Sparkles size={12} />
              <span>{modes.find((item) => item.id === modoEfetivo)?.label ?? 'Agente'}</span>
              <ChevronDown size={11} />
            </button>
            {modeOpen && painelModoPermissoes}
          </div>
          <div className="permission-picker-wrap" ref={permissionWrapRef}>
            <button
              ref={permissionButtonRef}
              className={`input-mode-button permission-mode-button${permissionOpen ? ' is-open' : ''}${permission === 'allow-all' ? ' is-risky' : ''}`}
              type="button"
              title={permission === 'allow-all' ? 'Permitir tudo está ativo — clique para revisar/desativar' : 'Permissões manuais'}
              aria-label={permission === 'allow-all' ? 'Permitir tudo ativo' : 'Permissões manuais'}
              aria-haspopup="menu"
              aria-expanded={permissionOpen}
              disabled={permissionBusy}
              onClick={() => { const abrir = !permissionOpen; setPermissionOpen(abrir); setModeOpen(false); setModelOpen(false); if (abrir) { setSecaoModoAberta(false); setSecaoPermissaoAberta(true) } }}
            >
              {permission === 'allow-all' ? <ShieldAlert size={12} /> : <ShieldAlert size={12} />}
              <span>{permission === 'allow-all' ? 'Permitir tudo' : 'Manual'}</span>
              <ChevronDown size={11} />
            </button>
            {permissionOpen && painelModoPermissoes}
          </div>
          <button
            className={`chat-input-tool-button${attachmentPickerOpen ? ' is-active' : ''}`}
            type="button"
            title="Adicionar contexto"
            aria-label="Anexar arquivo"
            aria-haspopup="menu"
            aria-expanded={attachmentPickerOpen}
            aria-keyshortcuts="Control+/ Meta+/"
            onClick={openAttachmentPicker}
            onKeyDown={(event) => {
              if (event.key === 'Escape' && attachmentPickerOpen) {
                event.preventDefault()
                closeAttachmentPicker()
              }
            }}
          >
            <Paperclip size={14} />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            hidden
            onChange={(event) => {
              const files = Array.from(event.target.files ?? [])
              setDraftAttachments((current) => {
                const next = [...current]
                for (const file of files) {
                  const attachment = anexoLocal(file)
                  if (next.some((item) => item.id === attachment.id)) continue
                  // D140 — o File vive no repositório transitório, fora do estado serializado.
                  if (attachment.uploadId) guardarArquivoVivo(attachment.uploadId, file)
                  next.push(attachment)
                }
                return next
              })
              event.target.value = ''
              textareaRef.current?.focus()
            }}
          />
          <button className="chat-input-tool-button" type="button" title={semPastaEntrada ? 'Menção a arquivos exige uma conversa com pasta de projeto' : 'Inserir menção a arquivo do workspace'} aria-label="Inserir menção a arquivo do workspace" aria-disabled={semPastaEntrada || undefined} disabled={semPastaEntrada} onClick={() => setDraftText((current) => `${current}${current ? ' ' : ''}@`)}><AtSign size={14} /></button>
          <button className={`chat-input-tool-button${ditado.fase === 'gravando' ? ' is-active' : ''}`} type="button"
            title={ditado.fase === 'gravando' ? 'Parar e transcrever' : 'Ditado por voz'}
            aria-label={ditado.fase === 'gravando' ? 'Parar e transcrever' : 'Ditado por voz'}
            disabled={enviando || ditado.fase === 'preparando' || ditado.fase === 'transcrevendo'}
            onClick={ditado.fase === 'gravando' ? ditado.parar : ditado.iniciar}>
            {ditado.fase === 'gravando' ? <Square size={14} /> : <Mic size={14} />}
          </button>
          {ditado.fase && <button className="chat-input-tool-button" type="button" title="Cancelar ditado"
            aria-label="Cancelar ditado" onClick={ditado.cancelar}><X size={14} /></button>}
          <div className="input-toolbar-spacer" />
          <IndicadorContexto medicao={usoContexto} selecao={selecaoDoToken(model)} />
          {estadoDaCompactacao && <span className="context-usage" role="status"
            title={estadoDaCompactacao.ultimaEm ? `Última compactação: ${new Date(estadoDaCompactacao.ultimaEm).toLocaleString()}` : undefined}>
            {estadoDaCompactacao.estado === 'compactando' ? 'Compactando contexto…' : estadoDaCompactacao.estado === 'compactado'
              ? 'Contexto compactado' : 'Compactação indisponível'}</span>}
          {!session.isDraft && activeChat.messages.length > 0 &&
            <button type="button" className="chat-input-tool-button" aria-label="Recuperar com o agente"
              title="Recuperar somente neste chat, sem acesso a arquivos" disabled={isWorking || needsInput}
              onClick={() => {
                setDraftText((atual) => /^\/historico\s/iu.test(atual) ? atual : `/historico ${atual}`)
                textareaRef.current?.focus()
              }}><Search size={14} /></button>}
          {!session.isDraft && activeChat.messages.filter(({ role }) => role === 'user').length >= 3 &&
            <CompactarContexto key={draftKey} sessionId={session.id} chatId={activeChat.id} model={model} disabled={isWorking || needsInput} onEstado={onEstadoCompactacao} />}
          <div className="model-picker-wrap" ref={modelWrapRef}>
            <button
              ref={modelButtonRef}
              className={`input-mode-button model-picker-trigger${modelOpen ? ' is-open' : ''}`}
              type="button"
              title="Selecionar modelo"
              onClick={() => { setModelOpen((current) => !current); setModeOpen(false) }}
              aria-haspopup="menu"
              aria-expanded={modelOpen}
              onKeyDown={(event) => {
                if (event.key === 'Escape' && modelOpen) {
                  event.preventDefault()
                  setModelOpen(false)
                  setModelQuery('')
                }
              }}
            >
              <span className="model-picker-current">{selectedModelLabel}</span><ChevronDown size={11} aria-hidden="true" />
            </button>
            {modelOpen && (
              <div ref={modelPopoverRef} className="popover model-popover" role="menu" aria-label="Selecionar modelo" onKeyDown={handleModelMenuKeyDown}>
                <div className="model-picker-heading">
                  <div className="model-picker-title">Modelos</div>
                  <div className="model-picker-search">
                    <Search size={13} aria-hidden="true" />
                    <input
                      ref={modelSearchRef}
                      type="search"
                      value={modelQuery}
                      placeholder="Buscar modelos"
                      aria-label="Buscar modelos"
                      onChange={(event) => setModelQuery(event.target.value)}
                    />
                  </div>
                </div>
                <div className="model-picker-list">
                  {/* O par escolhido, quando saiu do catálogo, continua listado e
                      marcado: sem isso o menu abriria sem explicar o rótulo. */}
                  {parIndisponivel && modelQuery.trim() === '' && (
                    <div className="popover-option is-selected is-unavailable" role="menuitem" aria-disabled="true" tabIndex={-1} data-modelo-fora-do-catalogo>
                      <TriangleAlert size={12} aria-hidden="true" />
                      <span className="model-picker-label">Indisponível — {parIndisponivel.providerId} / {parIndisponivel.modelId}</span>
                      <span className="popover-option-description">fora do catálogo ativo</span>
                    </div>
                  )}
                  {filteredModels.length > 0 ? filteredModels.map((item) => (
                    <button
                      className={`popover-option${item.id === model ? ' is-selected' : ''}`}
                      key={item.id}
                      type="button"
                      aria-pressed={item.id === model}
                      tabIndex={item.id === model ? 0 : -1}
                      ref={(element) => {
                        if (element) modelOptionRefs.current.set(item.id, element)
                        else modelOptionRefs.current.delete(item.id)
                      }}
                      onClick={() => selectModel(item.id)}
                    >
                      <Sparkles size={12} aria-hidden="true" />
                      <span className="model-picker-label">{item.label}</span>
                      <span className="popover-option-description">{item.description}</span>
                      {item.id === model && <Check className="model-picker-check" size={13} aria-hidden="true" />}
                    </button>
                  )) : <div className="model-picker-empty">Nenhum modelo encontrado</div>}
                </div>
              </div>
            )}
          </div>
          {parIndisponivel && (
            <span className="model-unavailable" role="status" data-modelo-indisponivel={`${parIndisponivel.providerId}/${parIndisponivel.modelId}`}
              title={`${parIndisponivel.providerId} / ${parIndisponivel.modelId} não está disponível (provedor desabilitado ou modelo removido). Nada foi trocado automaticamente: escolha outro modelo.`}>
              <TriangleAlert size={12} aria-hidden="true" /> indisponível — escolha outro modelo
            </span>
          )}
          <button
            className={`send-button${isWorking ? ' is-stop' : ''}`}
            type={isWorking ? 'button' : 'submit'}
            aria-label={isWorking ? 'Parar execução' : 'Enviar mensagem'}
            title={isWorking ? 'Parar execução' : 'Enviar'}
            aria-keyshortcuts={isWorking ? 'Control+Escape Meta+Escape Alt+Backspace' : undefined}
            disabled={!isWorking && (!hasSendableContent || enviando)}
            onClick={isWorking ? onStop : undefined}
          >
            {isWorking ? <Square size={11} fill="currentColor" /> : hasSendableContent ? <Send size={12} /> : <Plus size={13} />}
          </button>
        </div>
        {attachmentPickerOpen && (
          <div
            className="popover attachment-picker-popover"
            role="menu"
            aria-label="Adicionar contexto"
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                event.preventDefault()
                closeAttachmentPicker()
              }
            }}
          >
            {attachmentPickerView === 'sources' ? (
              <>
                <div className="popover-title">Adicionar contexto</div>
                <button className="popover-option" type="button" role="menuitem" onClick={chooseLocalFiles}>
                  <Paperclip size={12} aria-hidden="true" />
                  <span>Arquivo local</span>
                  <span className="popover-option-description">Escolher do computador</span>
                </button>
                <button className="popover-option" type="button" role="menuitem" onClick={() => { setAttachmentPickerView('workspace'); setWorkspaceQuery('') }}>
                  <FileCode2 size={12} aria-hidden="true" />
                  <span>Arquivo do workspace</span>
                  <span className="popover-option-description">Pesquisar arquivos</span>
                </button>
              </>
            ) : (
              <>
                <div className="attachment-picker-heading">
                  <button className="attachment-picker-back" type="button" aria-label="Voltar para origens" title="Voltar" onClick={() => setAttachmentPickerView('sources')}>
                    <ArrowLeft size={13} aria-hidden="true" />
                  </button>
                  <span className="popover-title">Arquivo do workspace</span>
                </div>
                <input
                  className="popover-search"
                  type="search"
                  value={workspaceQuery}
                  placeholder="Buscar arquivos"
                  aria-label="Buscar arquivos do workspace"
                  autoFocus
                  onChange={(event) => setWorkspaceQuery(event.target.value)}
                />
                {semPastaEntrada ? (
                  <div className="attachment-picker-empty" role="status">
                    Esta conversa não tem pasta de projeto. Anexe arquivos locais — referências exigem uma pasta.
                    <button type="button" className="popover-option" onClick={chooseLocalFiles}>
                      <Paperclip size={12} aria-hidden="true" />
                      <span>Escolher do computador</span>
                    </button>
                  </div>
                ) : (
                  <div className="attachment-picker-list">
                    {buscaWorkspace.erro && <div className="attachment-picker-empty" role="alert">{buscaWorkspace.erro}</div>}
                    {!buscaWorkspace.erro && buscaWorkspace.buscando && <div className="attachment-picker-empty" role="status">Buscando…</div>}
                    {!buscaWorkspace.erro && !buscaWorkspace.buscando && workspaceQuery.trim().length > 0 && buscaWorkspace.itens.length === 0 && (
                      <div className="attachment-picker-empty" role="status">Nenhum arquivo encontrado</div>
                    )}
                    {!buscaWorkspace.erro && buscaWorkspace.itens.map((file) => (
                      <button className="popover-option" key={file.relativePath} type="button" role="menuitem" title={file.relativePath} onClick={() => { adicionarReferenciaWorkspace(file.relativePath, file.name, () => closeAttachmentPicker()); textareaRef.current?.focus() }}>
                        <FileCode2 size={12} aria-hidden="true" />
                        <span className="attachment-picker-item"><span className="attachment-picker-item-name">{file.name}</span><span className="attachment-picker-item-path">{file.relativePath}</span></span>
                      </button>
                    ))}
                    {!buscaWorkspace.erro && buscaWorkspace.truncado && <div className="attachment-picker-empty" role="status">Mostrando os primeiros resultados — refine a busca.</div>}
                    {workspaceQuery.trim().length === 0 && <div className="attachment-picker-empty" role="status">Digite para buscar na pasta desta conversa.</div>}
                  </div>
                )}
              </>
            )}
          </div>
        )}
        {mentionOpen && (
          <div className="popover mention-popover" role="listbox" aria-label="Arquivos do workspace">
            <div className="popover-title">Arquivos do workspace</div>
            {mencaoBuscando && <div className="attachment-picker-empty" role="status">Buscando…</div>}
            {!mencaoBuscando && mencaoConsulta && mencaoResultados.length === 0 && (
              <div className="attachment-picker-empty" role="status">Nenhum arquivo encontrado</div>
            )}
            {mencaoResultados.map((file) => (
              <button className="popover-option" key={file.relativePath} type="button" role="option" aria-selected={false} title={file.relativePath} onClick={() => { adicionarReferenciaWorkspace(file.relativePath, file.name); textareaRef.current?.focus() }}>
                <FileCode2 size={12} aria-hidden="true" /><span className="attachment-picker-item"><span className="attachment-picker-item-name">{file.name}</span><span className="attachment-picker-item-path">{file.relativePath}</span></span>
              </button>
            ))}
          </div>
        )}
      </div>
    </form>
  )
}

