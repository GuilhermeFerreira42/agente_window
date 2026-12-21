import { useLayoutEffect, useRef } from 'react'

export function useEpocaDeNavegacao(
  landing: boolean,
  sessaoId: string,
  chatId: string,
  modelo: string,
  modo: string,
) {
  const assinatura = JSON.stringify([landing, sessaoId, chatId, modelo, modo])
  const navegacao = useRef({ assinatura, epoca: 1, landing })

  useLayoutEffect(() => {
    if (navegacao.current.assinatura !== assinatura) {
      navegacao.current = { assinatura, epoca: navegacao.current.epoca + 1, landing }
    }
  }, [assinatura, landing])

  return navegacao
}
