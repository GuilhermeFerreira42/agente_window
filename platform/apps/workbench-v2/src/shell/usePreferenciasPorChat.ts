// R1 (recorte modelo/modo) — preferências de execução por chat.
// Dono único do estado em memória + persistência local best-effort. O serviço
// de execução só lê via portas (resolverModo); este hook não decide nada de
// produto: guarda a escolha do dono, persiste e expõe espelhos vivos.
// Fora deste recorte, por decisão do inventário: permissões, rascunhos,
// histórico do compositor e uso — cada um com regras diferentes.
import { useEffect, useRef, useState } from 'react'
import { ehModoAgir } from '../domain/appRuntime'
import type { ModoAgir } from '../bairros/2-inteligencia/casas/agir'

export const MODEL_BY_CHAT_KEY = 'agente-window:model-by-chat:v3'
export const MODE_BY_CHAT_KEY = 'agente-window:mode-by-chat:v1'

/** Lê o modelo escolhido por chat do armazenamento local (teste do recorte R1). */
export function lerModeloDoArmazenamento(obter: (chave: string) => string | null): Record<string, string> {
  try {
    const salvo: unknown = JSON.parse(obter(MODEL_BY_CHAT_KEY) ?? '{}')
    return salvo && typeof salvo === 'object' && !Array.isArray(salvo) ? salvo as Record<string, string> : {}
  } catch {
    return {}
  }
}

/** Lê o modo escolhido por chat do armazenamento local; valores fora do enum e chaves gigantes são descartados. */
export function lerModoDoArmazenamento(obter: (chave: string) => string | null): Record<string, ModoAgir> {
  try {
    const saved: unknown = JSON.parse(obter(MODE_BY_CHAT_KEY) ?? '{}')
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return {}
    const valid: Record<string, ModoAgir> = {}
    for (const [key, value] of Object.entries(saved)) {
      if (key.length > 400) continue
      if (ehModoAgir(value)) valid[key] = value
    }
    return valid
  } catch {
    return {}
  }
}

/** Gravação best-effort; o backend valida de novo a cada execução. */
export function gravarNoArmazenamento(gravar: (chave: string, valor: string) => void, chave: string, valor: unknown): void {
  try { gravar(chave, JSON.stringify(valor)) } catch { /* preferência local é best-effort */ }
}

export interface PreferenciasPorChat {
  modelByChat: Record<string, string>
  setModelByChat: React.Dispatch<React.SetStateAction<Record<string, string>>>
  modeByChat: Record<string, ModoAgir>
  setModeByChat: React.Dispatch<React.SetStateAction<Record<string, ModoAgir>>>
  /** Espelhos vivos (as portas dos serviços leem daqui, sem capturar render antigo). */
  escolhaModeloAtual: React.MutableRefObject<Record<string, string>>
  escolhaModoAtual: React.MutableRefObject<Record<string, ModoAgir>>
  modeByChatRef: React.MutableRefObject<Record<string, ModoAgir>>
}

export function usePreferenciasPorChat(): PreferenciasPorChat {
  const [modelByChat, setModelByChat] = useState<Record<string, string>>(() => lerModeloDoArmazenamento((chave) => localStorage.getItem(chave)))
  useEffect(() => {
    gravarNoArmazenamento((chave, valor) => localStorage.setItem(chave, valor), MODEL_BY_CHAT_KEY, modelByChat)
  }, [modelByChat])

  // Nível de permissões é separado dos quatro modos e não é restaurado como
  // Permitir tudo após recarregar o app: cada nova vida de UI volta a Manual.
  const [modeByChat, setModeByChat] = useState<Record<string, ModoAgir>>(() => lerModoDoArmazenamento((chave) => localStorage.getItem(chave)))
  useEffect(() => {
    gravarNoArmazenamento((chave, valor) => localStorage.setItem(chave, valor), MODE_BY_CHAT_KEY, modeByChat)
  }, [modeByChat])

  const escolhaModeloAtual = useRef(modelByChat); escolhaModeloAtual.current = modelByChat
  const escolhaModoAtual = useRef(modeByChat); escolhaModoAtual.current = modeByChat
  const modeByChatRef = useRef(modeByChat); modeByChatRef.current = modeByChat

  return { modelByChat, setModelByChat, modeByChat, setModeByChat, escolhaModeloAtual, escolhaModoAtual, modeByChatRef }
}
