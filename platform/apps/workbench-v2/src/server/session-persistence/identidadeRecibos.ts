// Terminais só resolvem a intenção com a mesma identidade registrada. A
// ausência dos dois lados preserva recibos legados; valor malformado não é
// tratado como ausência e não pode resolver uma intenção.
import type { EventoGravado } from './historicoAgir'

type IdentidadeRegistro = Pick<EventoGravado, 'escopo' | 'alvo'>

export function mesmaIdentidadeRecibo(a: IdentidadeRegistro, b: IdentidadeRegistro): boolean {
  if (a.escopo !== b.escopo || (a.escopo !== undefined && (typeof a.escopo !== 'string' || !a.escopo))) return false
  if (a.alvo === undefined || b.alvo === undefined) return a.alvo === undefined && b.alvo === undefined
  const valido = (alvo: EventoGravado['alvo']): alvo is NonNullable<EventoGravado['alvo']> => !!alvo &&
    typeof alvo.providerId === 'string' && alvo.providerId.trim().length > 0 && alvo.providerId.length <= 200 &&
    typeof alvo.modelId === 'string' && alvo.modelId.trim().length > 0 && alvo.modelId.length <= 200
  return valido(a.alvo) && valido(b.alvo) && a.alvo.providerId === b.alvo.providerId && a.alvo.modelId === b.alvo.modelId
}
