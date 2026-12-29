// ============================================================================
// shell/sincronizacaoDeLayoutDeSessao.ts — T5 da "Continuação do saneamento".
//
// Instalação do R-030 por sessão (LAYOUT_CONTROLLER.md §2): o autorun que
// detecta a troca real e dispara capturar/restaurar/limpar. A REGRA de
// captura/restaura vive no DOMÍNIO (`domain/sessionLayoutSync.ts`); o que o
// síndico fazia à mão — criar o handle no useEffect, guardar no ref, fazer o
// dispose, e alimentar os efeitos — agora é responsabilidade deste hook. O App
// fica com as portas (refs de layout, observables, restaurar por setter).
// ============================================================================
import { useEffect, useRef, type MutableRefObject } from 'react'
import { createLayoutSync, type LayoutSyncHandle } from '../domain/sessionLayoutSync'
import { loadSessionLayouts, saveSessionLayouts } from '../domain/layoutPersistence'
import {
  captureSessionLayout,
  forgetSessionLayout,
  restoreSessionLayout,
  type SessionLayoutMap,
} from '../domain/sessionLayout'
import { observableValue, transaction } from '../domain/observable'

export interface PortasSincronizacao {
  /** Id inicial do recurso ativo (ex.: BOOT_SESSION_ID) — semeia o `previous`. */
  initialPreviousResource: string
  /** Ref que espelha, a cada render, o layout RENDERIZADO da sessão ativa. */
  liveLayoutRef: MutableRefObject<{ auxiliaryVisible: boolean; activeViewContainerId: 'changes' | 'files' }>
  /** Restaura o container da view da sessão entrante. */
  onRestoreIncoming: (viewContainerId: 'changes' | 'files') => void
  /** Ref para a sessão ativa atual (para o espelho React→observable). */
  getSessaoAtivaId: () => string
  /** Ref para os ids visíveis no grid. */
  getSessoesVisiveis: () => readonly string[]
  /** Chave de re-execução do espelho (ex.: activeSessionId + visibleSessionIds). */
  chaveDoEspelho: unknown
}

/**
 * Instala UM gatilho observável de troca por sessão. Devolve `layoutSyncRef` —
 * quem instala e quem usa `setPreviousResource` (trocas passivas) é o hook; o
 * App só recebe o handle para as trocas passivas.
 */
export function useSincronizacaoDeLayoutDeSessao(portas: PortasSincronizacao) {
  const { getSessaoAtivaId, getSessoesVisiveis, chaveDoEspelho } = portas
  const sessionLayouts = useRef<SessionLayoutMap>(loadSessionLayouts())
  // R-030 — as três células observáveis; o hook é dono do ciclo de vida.
  const activeSessionResourceObs = useRef(observableValue<string | undefined>('activeSessionResource', portas.initialPreviousResource))
  const multipleSessionsVisibleObs = useRef(observableValue('multipleSessionsVisible', false))
  const visibleSessionResourcesObs = useRef(observableValue<readonly string[]>('visibleSessionResources', [portas.initialPreviousResource]))
  const layoutSyncRef = useRef<LayoutSyncHandle | null>(null)

  // Instalação do autorun (uma única vez) + dispose no unmount.
  useEffect(() => {
    const handle = createLayoutSync(
      {
        activeSessionResource: activeSessionResourceObs.current,
        multipleSessionsVisible: multipleSessionsVisibleObs.current,
        visibleSessionResources: visibleSessionResourcesObs.current,
      },
      {
        captureOutgoing: (resource) => {
          sessionLayouts.current = captureSessionLayout(sessionLayouts.current, resource, portas.liveLayoutRef.current)
          saveSessionLayouts(sessionLayouts.current)
        },
        restoreIncoming: (resource) => {
          const restored = restoreSessionLayout(sessionLayouts.current, resource)
          portas.onRestoreIncoming(restored.activeViewContainerId)
        },
        clearVisibleSessionState: (resources) => {
          let map = sessionLayouts.current
          for (const resource of resources) map = forgetSessionLayout(map, resource)
          sessionLayouts.current = map
          saveSessionLayouts(map)
        },
      },
      { initialPreviousResource: portas.initialPreviousResource },
    )
    layoutSyncRef.current = handle
    return () => {
      handle.dispose()
      layoutSyncRef.current = null
    }
    // Instalação única; a chave de re-execução do espelho vem do App.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- instalação única (gatilho de entrada já fixado)
  }, [])

  // Mirror React→observable na transação (o autorun roda no máximo uma vez por lote).
  useEffect(() => {
    transaction(() => {
      multipleSessionsVisibleObs.current.set(getSessoesVisiveis().length > 1)
      visibleSessionResourcesObs.current.set(getSessoesVisiveis())
      activeSessionResourceObs.current.set(getSessaoAtivaId() || undefined)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a chave de re-execução vem do App (mesmo gatilho de hoje)
  }, [chaveDoEspelho])

  /** Apaga a sessão do mapa (exclusão física). */
  const esquecerSessao = (id: string): void => {
    sessionLayouts.current = forgetSessionLayout(sessionLayouts.current, id)
    saveSessionLayouts(sessionLayouts.current)
  }

  return { layoutSyncRef, sessionLayouts, esquecerSessao }
}
