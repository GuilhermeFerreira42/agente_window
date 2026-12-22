import { useState } from 'react'
import { createManagementState, discardDraft } from '../domain/sessionsManagement'

export function useGestaoDeRascunhos(provedores: NonNullable<Parameters<typeof createManagementState>[0]>) {
  const [management] = useState(() => ({ current: createManagementState(provedores) }))
  return {
    management,
    descartarRascunho(id: string) {
      management.current = discardDraft(management.current, id)
    },
  }
}
