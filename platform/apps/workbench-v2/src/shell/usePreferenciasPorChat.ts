// Preferências por chat (R1 do saneamento).
// Extrai do App.tsx: modelByChat, modeByChat, permissionByChat, automaticDeletesByChat,
// composerDrafts, composerHistoryByChat.
// O modelo e o modo persistem no localStorage; permissão NÃO persiste (volta a 'manual').
// O texto do rascunho sobrevive à recarga na mesma aba. Anexos pendentes e
// histórico do compositor ficam em memória.

import { useRef, useSyncExternalStore } from 'react'
import type { ComposerDraft, ComposerHistoryEntry } from '../types'
import type { ModoAgir, NivelPermissaoAgir } from '../bairros/2-inteligencia/casas/agir'
import { ehModoAgir } from '../domain/appRuntime'

const MODEL_STORAGE_KEY = 'agente-window:model-by-chat:v3'
const MODE_STORAGE_KEY = 'agente-window:mode-by-chat:v1'
const AUTODELETE_STORAGE_KEY = 'agente-window:autodelete-by-chat:v1'
const CHAT_TABS_STORAGE_KEY = 'agente-window:chat-tabs-by-session:v1'
const ACTIVITY_MODE_STORAGE_KEY = 'agente-window:activity-mode-by-chat:v1'
const DRAFT_TEXT_STORAGE_KEY = 'agente-window:composer-draft-text:v1'

type ModoExibicaoGuias = 'multiplo' | 'unico'
export type ModoExibicaoAtividade = 'compacto' | 'detalhado' | 'conversa'

type ChatKey = string // `${sessionId}:${chatId}`
type SessaoId = string

function lerStorage<T>(key: string, padrao: T, origem: 'localStorage' | 'sessionStorage' = 'localStorage'): T {
  try {
    const salvo = globalThis[origem].getItem(key)
    if (!salvo) return padrao
    const parsed = JSON.parse(salvo)
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed as T : padrao
  } catch {
    return padrao
  }
}

function gravarStorage(key: string, valor: unknown, origem: 'localStorage' | 'sessionStorage' = 'localStorage'): void {
  try {
    globalThis[origem].setItem(key, JSON.stringify(valor))
  } catch {
    // best-effort
  }
}

function validarModo(valor: unknown): valor is ModoAgir {
  return typeof valor === 'string' && ehModoAgir(valor)
}

export interface PreferenciasPorChatEstado {
  modelByChat: Record<ChatKey, string>
  modeByChat: Record<ChatKey, ModoAgir>
  permissionByChat: Record<ChatKey, NivelPermissaoAgir>
  automaticDeletesByChat: Record<ChatKey, boolean>
  composerDrafts: Record<ChatKey, ComposerDraft>
  composerHistoryByChat: Record<ChatKey, ComposerHistoryEntry[]>
}

export interface PreferenciasPorChatAcoes {
  // Modelo
  obterModelo: (chatKey: ChatKey) => string
  definirModelo: (chatKey: ChatKey, modelo: string) => void
  // Modo
  obterModo: (chatKey: ChatKey) => ModoAgir | undefined
  definirModo: (chatKey: ChatKey, modo: ModoAgir) => void
  // Permissão
  obterPermissao: (chatKey: ChatKey) => NivelPermissaoAgir | undefined
  definirPermissao: (chatKey: ChatKey, permissao: NivelPermissaoAgir) => void
  // Auto-delete
  obterAutoDelete: (chatKey: ChatKey) => boolean
  definirAutoDelete: (chatKey: ChatKey, valor: boolean) => void
  // Modo de exibição de guias de chat por sessão (Múltiplos/Único)
  obterModoExibicaoGuias: (sessionId: SessaoId) => ModoExibicaoGuias
  definirModoExibicaoGuias: (sessionId: SessaoId, modo: ModoExibicaoGuias) => void
  // Modo de exibição de atividade por chat (Compacto/Detalhado/Conversa)
  obterModoExibicaoAtividade: (chatKey: ChatKey) => ModoExibicaoAtividade
  definirModoExibicaoAtividade: (chatKey: ChatKey, modo: ModoExibicaoAtividade) => void
  // Rascunho do compositor
  obterRascunho: (chatKey: ChatKey) => ComposerDraft | undefined
  definirRascunho: (chatKey: ChatKey, rascunho: ComposerDraft | undefined) => void
  // Histórico do compositor
  obterHistorico: (chatKey: ChatKey) => ComposerHistoryEntry[]
  adicionarAoHistorico: (chatKey: ChatKey, entrada: ComposerHistoryEntry) => void
  limparHistorico: (chatKey: ChatKey) => void
  // Limpeza ao excluir sessão/chat
  limparChavesDaSessao: (sessionId: string) => void
  limparChavesDoChat: (chatKey: ChatKey) => void
  // Mapa completo (para componentes que esperam o record completo)
  obterTodosRascunhos: () => Record<ChatKey, ComposerDraft>
  obterTodoHistorico: () => Record<ChatKey, ComposerHistoryEntry[]>
  // Para refs usadas em portas (execucaoDeConversa) — acesso direto aos mapas.
  _modelByChatMap: () => Record<ChatKey, string>
  _modeByChatMap: () => Record<ChatKey, ModoAgir>
  _permissionByChatMap: () => Record<ChatKey, NivelPermissaoAgir>
  // useSyncExternalStore support
  subscribe: (callback: () => void) => () => void
  getSnapshot: () => number
}

/** Fábrica pura — testável sem React. */
export function criarPreferenciasPorChat(): PreferenciasPorChatAcoes {
  // Estado interno (reidratado do localStorage onde aplicável)
  let modelByChat: Record<ChatKey, string> = lerStorage(MODEL_STORAGE_KEY, {})
  let modeByChat: Record<ChatKey, ModoAgir> = lerStorage(MODE_STORAGE_KEY, {})
  let permissionByChat: Record<ChatKey, NivelPermissaoAgir> = {}
  let automaticDeletesByChat: Record<ChatKey, boolean> = lerStorage(AUTODELETE_STORAGE_KEY, {})
  let chatTabsBySession: Record<SessaoId, ModoExibicaoGuias> = lerStorage(CHAT_TABS_STORAGE_KEY, {})
  let activityModeByChat: Record<ChatKey, ModoExibicaoAtividade> = lerStorage(ACTIVITY_MODE_STORAGE_KEY, {})
  const textosDosRascunhos = lerStorage<Record<ChatKey, string>>(DRAFT_TEXT_STORAGE_KEY, {}, 'sessionStorage')
  const composerDrafts: Record<ChatKey, ComposerDraft> = Object.fromEntries(
    Object.entries(textosDosRascunhos)
      .filter(([, text]) => typeof text === 'string' && text !== '')
      .map(([key, text]) => [key, { text, attachments: [] }]),
  )
  let composerHistoryByChat: Record<ChatKey, ComposerHistoryEntry[]> = {}
  let version = 0
  const subscribers = new Set<() => void>()

  const persistirModelos = () => gravarStorage(MODEL_STORAGE_KEY, modelByChat)
  const persistirModos = () => gravarStorage(MODE_STORAGE_KEY, modeByChat)
  const persistirAutoDeletes = () => gravarStorage(AUTODELETE_STORAGE_KEY, automaticDeletesByChat)
  const persistirChatTabs = () => gravarStorage(CHAT_TABS_STORAGE_KEY, chatTabsBySession)
  const persistirActivityMode = () => gravarStorage(ACTIVITY_MODE_STORAGE_KEY, activityModeByChat)
  const persistirTextosDosRascunhos = () => gravarStorage(DRAFT_TEXT_STORAGE_KEY, textosDosRascunhos, 'sessionStorage')

  const limparChavesPorPrefixo = (prefixo: string) => {
    const chaves = new Set([
      ...Object.keys(modelByChat), ...Object.keys(modeByChat), ...Object.keys(permissionByChat),
      ...Object.keys(automaticDeletesByChat), ...Object.keys(composerDrafts),
      ...Object.keys(composerHistoryByChat), ...Object.keys(activityModeByChat),
      ...Object.keys(textosDosRascunhos),
    ].filter((k) => k.startsWith(prefixo)))
    for (const k of chaves) {
      delete modelByChat[k]
      delete modeByChat[k]
      delete permissionByChat[k]
      delete automaticDeletesByChat[k]
      delete composerDrafts[k]
      delete textosDosRascunhos[k]
      delete composerHistoryByChat[k]
      delete activityModeByChat[k]
    }
    persistirModelos()
    persistirModos()
    persistirAutoDeletes()
    persistirActivityMode()
    persistirTextosDosRascunhos()
  }

  const notifyChange = () => {
    version++
    subscribers.forEach((cb) => cb())
  }

  const subscribe = (callback: () => void) => {
    subscribers.add(callback)
    return () => subscribers.delete(callback)
  }

  const getSnapshot = () => version

  return {
    // Modelo
    obterModelo: (chatKey: ChatKey) => modelByChat[chatKey] ?? 'Auto',
    definirModelo: (chatKey: ChatKey, modelo: string) => {
      modelByChat[chatKey] = modelo
      persistirModelos()
      notifyChange()
    },

    // Modo
    obterModo: (chatKey: ChatKey) => modeByChat[chatKey],
    definirModo: (chatKey: ChatKey, modo: ModoAgir) => {
      modeByChat[chatKey] = modo
      persistirModos()
      notifyChange()
    },

    // Permissão (NÃO persiste)
    obterPermissao: (chatKey: ChatKey) => permissionByChat[chatKey],
    definirPermissao: (chatKey: ChatKey, permissao: NivelPermissaoAgir) => {
      permissionByChat[chatKey] = permissao
      notifyChange()
    },

    // Auto-delete
    obterAutoDelete: (chatKey: ChatKey) => automaticDeletesByChat[chatKey] === true,
    definirAutoDelete: (chatKey: ChatKey, valor: boolean) => {
      automaticDeletesByChat[chatKey] = valor
      persistirAutoDeletes()
      notifyChange()
    },
    // Modo de exibição de guias de chat por sessão
    obterModoExibicaoGuias: (sessionId: SessaoId): ModoExibicaoGuias =>
      chatTabsBySession[sessionId] ?? 'multiplo',
    definirModoExibicaoGuias: (sessionId: SessaoId, modo: ModoExibicaoGuias) => {
      chatTabsBySession[sessionId] = modo
      persistirChatTabs()
      notifyChange()
    },
    // Modo de exibição de atividade por chat (Compacto/Detalhado/Conversa)
    obterModoExibicaoAtividade: (chatKey: ChatKey): ModoExibicaoAtividade =>
      activityModeByChat[chatKey] ?? 'conversa',
    definirModoExibicaoAtividade: (chatKey: ChatKey, modo: ModoExibicaoAtividade) => {
      activityModeByChat[chatKey] = modo
      persistirActivityMode()
      notifyChange()
    },

    // Rascunho do compositor
    obterRascunho: (chatKey: ChatKey) => composerDrafts[chatKey],
    definirRascunho: (chatKey: ChatKey, rascunho: ComposerDraft | undefined) => {
      if (rascunho) composerDrafts[chatKey] = rascunho
      else delete composerDrafts[chatKey]
      if ((textosDosRascunhos[chatKey] ?? '') !== (rascunho?.text ?? '')) {
        if (rascunho?.text) textosDosRascunhos[chatKey] = rascunho.text
        else delete textosDosRascunhos[chatKey]
        persistirTextosDosRascunhos()
      }
      notifyChange()
    },

    // Histórico do compositor
    obterHistorico: (chatKey: ChatKey) => composerHistoryByChat[chatKey] ?? [],
    adicionarAoHistorico: (chatKey: ChatKey, entrada: ComposerHistoryEntry) => {
      const atual = composerHistoryByChat[chatKey] ?? []
      // Mesmo COMPOSER_HISTORY_MAX_ENTRIES do domain/composerHistory.ts
      const MAX = 50
      const novo = [entrada, ...atual].slice(0, MAX)
      composerHistoryByChat[chatKey] = novo
    },
    limparHistorico: (chatKey: ChatKey) => {
      delete composerHistoryByChat[chatKey]
    },

    // Limpeza
    limparChavesDaSessao: (sessionId: string) => {
      limparChavesPorPrefixo(`${sessionId}:`)
      delete chatTabsBySession[sessionId]
      delete activityModeByChat[sessionId]
      persistirChatTabs()
      persistirActivityMode()
    },
    limparChavesDoChat: (chatKey: ChatKey) => {
      // C-CHATS — chaves de permissão/auto-delete carregam o sufixo de pasta
      // (`sessão:chat:<path|null>`, ver domain/permissaoDoChat) — o prefixo
      // cobre esse formato E o formato simples, sem tocar nos vizinhos.
      const chaves = new Set([chatKey,
        ...Object.keys(permissionByChat).filter((k) => k.startsWith(`${chatKey}:`)),
        ...Object.keys(automaticDeletesByChat).filter((k) => k.startsWith(`${chatKey}:`))])
      for (const k of chaves) {
        delete modelByChat[k]
        delete modeByChat[k]
        delete permissionByChat[k]
        delete automaticDeletesByChat[k]
        delete composerDrafts[k]
        delete textosDosRascunhos[k]
        delete composerHistoryByChat[k]
        delete activityModeByChat[k]
      }
      notifyChange()
      persistirModelos()
      persistirModos()
      persistirAutoDeletes()
      persistirActivityMode()
      persistirTextosDosRascunhos()
    },

    // Mapa completo (para componentes que esperam o record completo)
    obterTodosRascunhos: () => ({ ...composerDrafts }),
    obterTodoHistorico: () => {
      const copia: Record<ChatKey, ComposerHistoryEntry[]> = {}
      for (const [k, v] of Object.entries(composerHistoryByChat)) copia[k] = [...v]
      return copia
    },

    // useSyncExternalStore support
    subscribe,
    getSnapshot,

    // Mapas para refs (execucaoDeConversa)
    _modelByChatMap: () => modelByChat,
    _modeByChatMap: () => modeByChat,
    _permissionByChatMap: () => permissionByChat,
  }
}

/** Hook React — expõe a fábrica e força re-render quando rascunhos mudam via useSyncExternalStore. */
export function usePreferenciasPorChat(): PreferenciasPorChatAcoes {
  // A fábrica é estável (usa estado em closure). O hook a expõe e usa
  // useSyncExternalStore para forçar re-render síncrono quando a versão dos rascunhos muda.
  const acoesRef = useRef<PreferenciasPorChatAcoes | null>(null)
  if (!acoesRef.current) {
    acoesRef.current = criarPreferenciasPorChat()
  }
  const acoes = acoesRef.current

  // useSyncExternalStore — subscreve à fábrica e força re-render síncrono quando a versão muda
  // getSnapshot retorna a versão atual; subscribe permite que a fábrica notifique mudanças
  useSyncExternalStore(acoes.subscribe, acoes.getSnapshot, acoes.getSnapshot)

  return acoes
}
