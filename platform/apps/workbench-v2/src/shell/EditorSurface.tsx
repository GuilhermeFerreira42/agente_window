// ============================================================================
// shell/EditorSurface.tsx — S5/R8: dona da superfície do editor central e dos
// atalhos de comandos do workbench. Extraída do síndico (`App.tsx`) SEM mudar
// comportamento:
//   - montagem do `EditorArea` via `useStableEditorSurface` (uma única instância
//     reposicionada; o Monaco e os modelos do módulo não remontam ao trocar de
//     layout), incluindo os slots montados por este shell
//     (`CenterCodeEditorSlot` / `CenterChangesSlot` / `CenterSearchSlot`);
//   - o foco da busca do editor (`Ctrl/Cmd+Shift+F`) e `Alt+mod+E`
//     (ocultar/mostrar editor) — o único listener bubble do shell;
//   - o registro de comandos do workbench (`useWorkbenchShortcuts`) — mesmas
//     chaves, mesma ordem de precedência (o listener captura; o corpo do
//     Monaco resolve os próprios acordes).
//
// P-7 (possível atalho duplicado) — conferido em S5 antes de mexer:
//   · `useWorkbenchShortcuts` IGNORA eventos com Alt e não tem entrada para
//     Shift+F; o listener bubble cuida SÓ de Ctrl/Cmd+Shift+F e Alt+mod+E;
//   · nenhum outro listener (módulo, diálogo ou dock) registra essas duas
//     combinações. NÃO há sobreposição — a ligação existente é preservada
//     intacta, sem mudança de chave ou de comando.
//
// O foco da janela do terminal/sessão e a restauração do layout continuam onde
// estavam: o `ResizeObserver`/persistência são donos do `useLayoutDoWorkbench`
// (S4) e não entram aqui.
// ============================================================================
import { useCallback, useEffect, useState, type ComponentProps, type Dispatch, type SetStateAction } from 'react'
import type { CommandRegistryLike, IExplorerSearchModule } from '../modules/explorer-search'
import { CenterChangesSlot, CenterCodeEditorSlot, CenterSearchSlot } from './moduleSlots'
import { dividirIdDoModulo } from './ponteAnexo'
import { EditorArea } from '../components/EditorArea'
import { useStableEditorSurface } from './stableEditorSurface'
import { useWorkbenchShortcuts } from './useWorkbenchShortcuts'
import type { EditorTab, SearchResult } from '../types'
import type { Aba } from './abas'
import type { OpcoesAba } from './useAbasDoEditor'

type PropsEditorArea = ComponentProps<typeof EditorArea>

/** Tudo o que a área recebe pronta do síndico, MENOS o que esta superfície monta. */
export type PropsSuperficieEditor = Omit<
  PropsEditorArea,
  | 'searchSlot'
  | 'onCloseTab'
  | 'onOpenSearchResult'
  | 'onTogglePreview'
  | 'frontierTabs'
  | 'codeEditorSlot'
  | 'changesSlot'
  | 'codeEditorUnavailable'
>

export interface PortasEditorSurface extends PropsSuperficieEditor {
  // derivações do R7 que a montagem consome (já resolvidas pelo síndico)
  readonly abasProjetadasDoModulo: readonly Aba[]
  readonly haAbasDoCorpoCentral: boolean
  readonly moduloMontaCentro: boolean
  readonly moduloMontaChanges: boolean
  readonly codeEditorUnavailable?: string
  // módulo e registro de comandos (o módulo NUNCA toca o shell — LEGO)
  readonly explorerModule: IExplorerSearchModule | null
  readonly explorerMenusRef: { readonly current: CommandRegistryLike }
  // portas de atalho e de ação
  readonly notify: (mensagem: string) => void
  readonly openEditorTab: (type: EditorTab['type'], options: OpcoesAba) => void
  readonly closeEditorTab: (id: string) => void
  readonly handleSplitEditor: () => void
  readonly revealEditor: () => void
  readonly toggleSideBar: () => void
  readonly setTerminalVisible: Dispatch<SetStateAction<boolean>>
  readonly openConfig: () => void
  readonly openSearch: () => void
  readonly handleToggleEditorHidden: () => void
  readonly handleMobileBack: () => boolean
  readonly isPhone: boolean
}

export function useEditorSurface(portas: PortasEditorSurface) {
  const {
    explorerModule, explorerMenusRef, notify, openEditorTab, closeEditorTab, handleSplitEditor,
    revealEditor, toggleSideBar, setTerminalVisible, openConfig, openSearch,
    handleToggleEditorHidden, handleMobileBack, isPhone,
    abasProjetadasDoModulo, haAbasDoCorpoCentral, moduloMontaCentro, moduloMontaChanges, codeEditorUnavailable,
    ...areaProps
  } = portas
  const { activeSessionId, activeTabId } = areaProps

  // Abas de fronteira precisam de um contador de foco para o slot de busca do módulo.
  const [searchEditorFocus, setSearchEditorFocus] = useState(0)

  const executeEditorCommand = useCallback((id: string) => {
    void explorerMenusRef.current
      .execute(id, { sessionId: activeSessionId })
      .catch((error: unknown) => notify(error instanceof Error ? error.message : String(error)))
  }, [explorerMenusRef, activeSessionId, notify])

  // Atalhos de comandos do workbench — mesmas chaves e mesma precedência de sempre.
  useWorkbenchShortcuts({
    'search-editor': () => { setSearchEditorFocus(value => value + 1); openEditorTab('search', { title: 'Search', sessionId: activeSessionId }); revealEditor() },
    p: () => executeEditorCommand('workbench.action.quickOpen'),
    t: () => executeEditorCommand('workbench.action.showAllSymbols'),
    o: () => executeEditorCommand('workbench.action.files.openFile'),
    n: () => executeEditorCommand('workbench.action.files.newFile'),
    s: () => executeEditorCommand('workbench.action.files.save'),
    'shift+s': () => executeEditorCommand('workbench.action.files.saveAs'),
    'shift+p': () => executeEditorCommand('workbench.action.showCommands'),
    f1: () => executeEditorCommand('workbench.action.showCommands'),
    w: () => { if (activeTabId) { if (dividirIdDoModulo(activeTabId)) executeEditorCommand('workbench.action.closeActiveEditor'); else closeEditorTab(activeTabId) } },
    f4: () => { if (activeTabId) { if (dividirIdDoModulo(activeTabId)) executeEditorCommand('workbench.action.closeActiveEditor'); else closeEditorTab(activeTabId) } },
    '\\': handleSplitEditor,
    '1': () => executeEditorCommand('workbench.action.focusFirstEditorGroup'),
    '2': () => executeEditorCommand('workbench.action.focusSecondEditorGroup'),
    b: toggleSideBar,
    '`': () => setTerminalVisible(current => !current),
    ',': openConfig,
    'k s': () => executeEditorCommand('workbench.action.openGlobalKeybindings'),
    f11: () => { void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(error => notify(String(error))) },
  }, explorerMenusRef.current)

  useEffect(() => {
    const handleShortcuts = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing) return
      // (R-077) Escape faz back-navigation mobile: dispensa a camada do topo da
      // MobileNavigationStack antes de qualquer outra coisa.
      if (event.key === 'Escape' && isPhone) {
        if (handleMobileBack()) {
          event.preventDefault()
          return
        }
      }
      const mod = event.ctrlKey || event.metaKey
      if (!mod) return
      const key = event.key.toLocaleLowerCase()
      // Ctrl/Cmd+Shift+F → busca global.
      if (event.shiftKey && key === 'f') {
        event.preventDefault()
        openSearch()
        return
      }
      // ⌥⌘E (Alt+mod+E) → alterna ocultar/mostrar editor.
      if (event.altKey && key === 'e') {
        event.preventDefault()
        handleToggleEditorHidden()
        return
      }
    }

    window.addEventListener('keydown', handleShortcuts)
    return () => window.removeEventListener('keydown', handleShortcuts)
  }, [openSearch, handleToggleEditorHidden, handleMobileBack, isPhone])

  const searchSlot = explorerModule?.mountSearchEditor
    ? <CenterSearchSlot module={explorerModule} sessionId={activeSessionId} focusRequest={searchEditorFocus} />
    : <div role="status">Pesquisa indisponível neste momento.</div>
  const codeEditorSlot = haAbasDoCorpoCentral && moduloMontaCentro && explorerModule
    ? <CenterCodeEditorSlot module={explorerModule} sessionId={activeSessionId} />
    : undefined
  const changesSlot = moduloMontaChanges && explorerModule
    ? <CenterChangesSlot module={explorerModule} />
    : undefined

  const editorSurface = useStableEditorSurface(
    <EditorArea
      {...areaProps}
      activeSessionId={activeSessionId}
      onCloseTab={closeEditorTab}
      searchSlot={searchSlot}
      frontierTabs={abasProjetadasDoModulo}
      codeEditorSlot={codeEditorSlot}
      changesSlot={changesSlot}
      codeEditorUnavailable={codeEditorUnavailable}
      onOpenSearchResult={(result: SearchResult) => openEditorTab('file', { title: result.path.split('/').pop() ?? result.path, path: result.path })}
      onTogglePreview={() => { explorerModule?.attach.setFocusSide?.({ sessionId: activeSessionId, side: 'principal' }); revealEditor(); executeEditorCommand('editor.action.togglePreview') }}
    />,
  )

  return { ...editorSurface, executeEditorCommand }
}
