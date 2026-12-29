// ============================================================================
// shell/divisaoDoEditor.ts — T4 da "Continuação do saneamento".
//
// O gate de "Dividir editor"/"Abrir ao lado" (E15/R-039) num lugar só. Antes
// vivia no App (`motivoSemDivisao`); agora o predicado é do shell — quem
// conhece single-pane, `canSplitMainEditor` e as capacidades do módulo. O que
// fica no App são os comandos (chamar `attach.split`/`duplicateToSide`/`moveTab`)
// e a renderização do aviso, exatamente como a ficha permite.
// ============================================================================
import { canSplitMainEditor, type AgentWorkbenchLayout } from '../domain/agentWorkbenchLayout'

export interface PortasDivisaoDoEditor {
  /** Modo de arranjo atual (single-pane vs normal). */
  singlePane: boolean
  /** Layout de arranjo corrente, para `canSplitMainEditor`. */
  layout: AgentWorkbenchLayout
  /** O módulo oferece split (attach.split)? */
  moduloTemSplit: boolean
}

/** Devolve o motivo da recusa, ou null quando a divisão é permitida. */
export function motivoSemDivisao({ singlePane, layout, moduloTemSplit }: PortasDivisaoDoEditor): string | null {
  if (!moduloTemSplit) return 'Divisão indisponível: o módulo Explorer/Busca desta cópia não oferece split'
  if (singlePane && !canSplitMainEditor(layout)) return 'Divisão indisponível: o layout single-pane usa um único grupo de editor'
  return null
}
