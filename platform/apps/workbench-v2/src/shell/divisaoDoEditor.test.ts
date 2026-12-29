// T4 — o gate do split no shell: quem conhece single-pane, o layout e as
// capacidades do módulo decide; o App só toca o comando e o aviso.
import { describe, expect, it } from 'vitest'
import { motivoSemDivisao } from './divisaoDoEditor'
import type { AgentWorkbenchLayout } from '../domain/agentWorkbenchLayout'

/** Layout "clássico" (split permitido): o único gatilho é editorSplitDisabled. */
function layout(editorSplitDisabled: boolean): AgentWorkbenchLayout {
  return { editorSplitDisabled } as unknown as AgentWorkbenchLayout
}

describe('motivoSemDivisao (T4)', () => {
  it('recusa quando o módulo não oferece split', () => {
    const motivo = motivoSemDivisao({ singlePane: false, layout: layout(false), moduloTemSplit: false })
    expect(motivo).toBe('Divisão indisponível: o módulo Explorer/Busca desta cópia não oferece split')
  })
  it('single-pane sem canSplitMainEditor recusa', () => {
    const motivo = motivoSemDivisao({ singlePane: true, layout: layout(true), moduloTemSplit: true })
    expect(motivo).toBe('Divisão indisponível: o layout single-pane usa um único grupo de editor')
  })
  it('single-pane com canSplitMainEditor permite', () => {
    const canSplit: AgentWorkbenchLayout = layout(false)
    expect(motivoSemDivisao({ singlePane: true, layout: canSplit, moduloTemSplit: true })).toBeNull()
  })
  it('não single-pane com split permite', () => {
    expect(motivoSemDivisao({ singlePane: false, layout: layout(false), moduloTemSplit: true })).toBeNull()
  })
})
