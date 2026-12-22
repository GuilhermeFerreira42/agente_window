import { useLayoutEffect, useRef } from 'react'

/** Espelho de um valor já publicado pelo React, para callbacks fora da renderização. */
export function useAtualizarEstadoConfirmado<T>(ref: { current: T }, valor: T) {
  useLayoutEffect(() => { ref.current = valor }, [ref, valor])
}

export function useEstadoConfirmado<T>(valor: T) {
  const ref = useRef(valor)
  useAtualizarEstadoConfirmado(ref, valor)
  return ref
}
