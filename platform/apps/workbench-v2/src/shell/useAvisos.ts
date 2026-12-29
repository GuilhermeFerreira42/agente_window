// R12 — avisos transitórios (toast) e cópia para a área de transferência.
// O toast some em 2,6 s (regra da casa). A cópia é opcional por natureza:
// num preview sandboxado o clipboard pode não existir — a falha é silenciosa.
import { useEffect, useState } from 'react'

export const TOAST_DURATION_MS = 2600

/** Cópia isolada do resto: sem dependência de permissão além da API do browser. */
export async function copiarParaAreaDeTransferencia(text: string): Promise<void> {
  try {
    await navigator.clipboard?.writeText(text)
  } catch {
    // Clipboard is optional in a sandboxed preview.
  }
}

export function useAvisos() {
  const [toast, setToast] = useState<string | undefined>()
  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(undefined), TOAST_DURATION_MS)
    return () => window.clearTimeout(timer)
  }, [toast])
  /** Único ponto de escrita do toast (e porta para as portas que avisam). */
  const notify = (message: string) => setToast(message)
  /** Fecha o toast imediatamente (o botão de dispensar). */
  const dismissToast = () => setToast(undefined)
  const copyText = copiarParaAreaDeTransferencia
  return { toast, notify, dismissToast, copyText }
}
