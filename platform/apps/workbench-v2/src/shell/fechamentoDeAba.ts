// Roteador de fecha-aba (T3 da "Continuação do saneamento"). A máquina de abas
// (./abas) NÃO muda; aqui vive só a decisão de QUEM atende o pedido — o módulo
// (attach.requestCloseTab, com a guarda CannotClose) ou o hook nativo do shell
// (closeNativeTab, mesma guarda) — e o comportamento deliberado de não descartar
// nada quando não há corpo central montado (D148 §4 / D147 §5).
import { isTabCloseable, type SidePaneState } from '../domain/sidePane'
import { dividirIdDoModulo } from './ponteAnexo'
import type { Aba } from './abas'
import type { WorkspaceUri } from '../modules/explorer-search/contract'

export interface PortasFechamentoDeAba {
  /** As abas nativas conhecidas do App (para achar a fechada). */
  editorTabs: readonly Aba[]
  /** As abas projetadas do módulo, na faixa central (para guardas do módulo). */
  abasProjetadas: readonly Aba[]
  /** Estado derivado do painel lateral (detail-only ⇒ CannotClose para gerenciadas). */
  sidePaneState: SidePaneState
  /** Há aba de arquivo/diff-arquivo projetada do módulo (corpo central montado). */
  haAbasDoCorpoCentral: boolean
  /** O módulo aceita divisão/corpo montado nesta sessão. */
  moduloMontaCentro: boolean
  /** Porta do módulo — o App injeta a API real (attach), nunca importa o runtime aqui. */
  requestCloseTab?: (entrada: { sessionId: string; uri: WorkspaceUri }) => void
  /** Fecho nativo do shell — nunca setEditorTabs direto. */
  closeNativeTab: (id: string, sessionId: string) => void
  sessaoAtivaId: string
}

/** Fábrica pura das ações de fechamento — testável sem React. */
export function criarFechamentoDeAba(p: PortasFechamentoDeAba) {
  const fecharAba = (id: string): void => {
    // Onda 2c-i (D148 §3): fechar aba de fronteira chama `attach.requestCloseTab` — quem
    // pode salvar ou descartar é o módulo. O shell pede; o CenterCodeEditor executa.
    const partes = dividirIdDoModulo(id)
    if (partes) {
      const uri = partes.uri as WorkspaceUri
      // R-081 preservado: a mesma regra de CannotClose que vale para as nativas.
      const projetada = p.abasProjetadas.find((tab) => tab.id === id)
      if (projetada && !isTabCloseable(projetada, p.sidePaneState)) return
      if (p.haAbasDoCorpoCentral && p.moduloMontaCentro) {
        p.requestCloseTab?.({ sessionId: partes.sessionId, uri })
        return
      }
      // D148 §4 / D147 §5: sem corpo montado o pedido não faz nada e nada é descartado.
      console.warn('[agente-window] fechar aba de fronteira sem corpo central montado — pedido não atendido, nada foi descartado', id)
      return
    }
    const closing = p.editorTabs.find((tab) => tab.id === id)
    if (!closing) return
    // E13/R-081: abas gerenciadas não fecham em detail-only (botão escondido na UI;
    // este guard cobre atalhos/DnD/menu de contexto).
    if (!isTabCloseable(closing, p.sidePaneState)) return
    // R-081: remoção e sucessão de aba NATIVA e seu BrowserView são do hook do shell.
    p.closeNativeTab(id, p.sessaoAtivaId)
  }
  return { fecharAba }
}

/** Hook fino — expõe a fábrica sobre as portas do App; não cria nem guarda estado. */
export function useFechamentoDeAba(portas: PortasFechamentoDeAba) {
  return criarFechamentoDeAba(portas)
}
