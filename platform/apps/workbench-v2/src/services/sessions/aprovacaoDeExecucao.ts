// ============================================================================
// services/sessions/aprovacaoDeExecucao.ts — T9 da "Continuação do saneamento".
//
// O fluxo LOCAL de aprovação (aprovar é local; não chama o servidor — o
// servidor revalida/autoriza por outras rotas intocadas):
//  - o sinal visual (`setApproved(true)` por 1800 ms) fica na apresentação;
//  - o TIMER DE CONCLUSÃO de 4600 ms e sua transição local ("approved" → run
//    concluído) viram dono aqui, com a defesa de timer duplicado de antes
//    (o timer anterior do mesmo runKey é cancelado; o reconhecimento do id
//    evita que um timer velho encerre a sessão nova).
// ============================================================================
export const APROVACAO_LOCAL_SINAL_MS = 1800
export const APROVACAO_LOCAL_CONCLUSAO_MS = 4600

export interface PortasAprovacaoLocal {
  /** Registro por runKey (`${sessionId}:${chatId}`) — o mesmo mapa do App. */
  timers: Map<string, number>
  /** Agenda o encerramento (window.setTimeout/clearTimeout injetáveis p/ teste). */
  agendar: (fn: () => void, atrasoMs: number) => number
  limpar: (timer: number) => void
  /** Transição local executada ao vencer o timer (ex.: completeChatRun + limpar approval). */
  concluir: (runKey: string) => void
}

/**
 * Agenda a conclusão local por runKey. Se o runKey já tinha um timer em voo,
 * ele é cancelado (defesa de duplicidade preservada). A função devolvida pelo
 * timer só executa a conclusão se o registro ainda aponta para ele — um timer
 * que perdeu a corrida não toca no estado da sessão.
 */
export function agendarConclusaoAprovacao(runKey: string, portas: PortasAprovacaoLocal, atrasoMs = APROVACAO_LOCAL_CONCLUSAO_MS): number {
  const anterior = portas.timers.get(runKey)
  if (anterior !== undefined) portas.limpar(anterior)
  const timer = portas.agendar(() => {
    if (portas.timers.get(runKey) !== timer) return
    portas.timers.delete(runKey)
    portas.concluir(runKey)
  }, atrasoMs)
  portas.timers.set(runKey, timer)
  return timer
}
