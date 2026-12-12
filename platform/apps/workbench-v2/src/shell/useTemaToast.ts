// Tema e Toast (R12 do saneamento).
// Extrai do App.tsx: estado do tema (claro/escuro), persistência no localStorage,
// aplicação no documentElement, e o sistema de toast (aviso temporário).

import { useCallback, useEffect, useRef, useState } from 'react'

const THEME_STORAGE_KEY = 'agents-theme'

/** Estado exposto pelo hook useTemaToast. */
export interface TemaToastEstado {
  /** Tema atual: 'dark' ou 'light'. */
  theme: 'dark' | 'light'
  /** Toast atual (undefined = nenhum). */
  toast: string | undefined
}

/** Ações expostas pelo hook useTemaToast. */
export interface TemaToastAcoes {
  /** Alterna entre tema claro e escuro. */
  handleToggleTheme: () => void
  /** Define o toast (aviso temporário). */
  notify: (mensagem: string) => void
  /** Limpa o toast manualmente. */
  limparToast: () => void
}

/**
 * Hook para gerenciar tema e toast.
 * Encapsula:
 * - Leitura/escrita do tema no localStorage
 * - Aplicação da classe CSS no documentElement
 * - Estado do toast com auto-limpeza após 2.6s
 */
export function useTemaToast(): TemaToastEstado & TemaToastAcoes {
  // Tema: lido do localStorage uma vez no mount
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    if (typeof window === 'undefined') return 'dark'
    return (window.localStorage.getItem(THEME_STORAGE_KEY) as 'dark' | 'light') ?? 'dark'
  })

  // Toast: estado simples com auto-limpeza
  const [toast, setToast] = useState<string | undefined>()

  // Ref para o timer do toast (evita closures stale no cleanup)
  const toastTimerRef = useRef<number | undefined>(undefined)

  // Efeito: aplica tema no documentElement e persiste no localStorage
  useEffect(() => {
    document.documentElement.classList.toggle('theme-light', theme === 'light')
    window.localStorage.setItem(THEME_STORAGE_KEY, theme)
  }, [theme])

  // Efeito: auto-limpa o toast após 2600ms
  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(undefined), 2600)
    toastTimerRef.current = timer
    return () => window.clearTimeout(timer)
  }, [toast])

  // Handler estável para alternar tema
  const handleToggleTheme = useCallback(() => {
    setTheme((current) => (current === 'dark' ? 'light' : 'dark'))
  }, [])

  // Notifica (define toast)
  const notify = useCallback((mensagem: string) => {
    setToast(mensagem)
  }, [])

  // Limpa toast manualmente
  const limparToast = useCallback(() => {
    setToast(undefined)
  }, [])

  return {
    theme,
    toast,
    handleToggleTheme,
    notify,
    limparToast,
  }
}