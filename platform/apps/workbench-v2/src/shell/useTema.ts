// R12 — tema claro/escuro. Dono único da preferência (localStorage 'agents-theme')
// e da classe no <html>. O Titlebar alterna; nada mais toca o tema.
import { useCallback, useEffect, useState } from 'react'

export const THEME_STORAGE_KEY = 'agents-theme'

export function useTema() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    if (typeof window === 'undefined') return 'dark'
    return (window.localStorage.getItem(THEME_STORAGE_KEY) as 'dark' | 'light') ?? 'dark'
  })
  useEffect(() => {
    document.documentElement.classList.toggle('theme-light', theme === 'light')
    window.localStorage.setItem(THEME_STORAGE_KEY, theme)
  }, [theme])
  const handleToggleTheme = useCallback(() => {
    setTheme((current) => (current === 'dark' ? 'light' : 'dark'))
  }, [])
  return { theme, handleToggleTheme }
}
