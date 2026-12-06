from pathlib import Path

def edit(path, old, new):
    file = Path(path)
    source = file.read_bytes()
    ending = '\r\n' if b'\r\n' in source else '\n'
    old = old.replace('\n', ending).encode()
    new = new.replace('\n', ending).encode()
    assert source.count(old) == 1, (path, old)
    file.write_bytes(source.replace(old, new))

base='src/modules/explorer-search/'
s=base+'core/search/searchService.ts'
edit(s, '  refresh(): void {', '''  clearResults(): void {
    this.cancelPending();
    this.lastResult = null;
  }

  refresh(): void {''')
u=base+'ui/search/SearchPanel.tsx'
edit(u, '    cancelPending(): void;', '    cancelPending(): void;\n    clearResults?(): void;')
edit(u, 'if (pattern.length === 0) { search.cancelPending();', 'if (pattern.length === 0) { if (search.clearResults) search.clearResults(); else search.cancelPending();')
edit(base+'ui/search/SearchResults.tsx', '  useEffect(() => { setCollapsed(new Set()); }, [matches]);\n', '')
i=base+'index.ts'
edit(i, '          service, menus: deps.menus, contextMenu: deps.contextMenu, fs: deps.fs,', '          workspaceRoot: deps.workspaceRoot, service, menus: deps.menus, contextMenu: deps.contextMenu, fs: deps.fs,')
edit(i, '  const searchOptions = { canReplace: (uri: WorkspaceUri) => !editorService.hasDirtyUri(uri) };\n  const searchService = new SearchService(deps.fs, searchOptions);', '')
edit(i, '  const editorService = new EditorService();', '''  const editorService = new EditorService();
  const searchOptions = { canReplace: (uri: WorkspaceUri) => !editorService.hasDirtyUri(uri) };
  const searchService = new SearchService(deps.fs, searchOptions);''')
e=base+'ui/ExplorerView.tsx'
edit(e, 'export interface ExplorerViewProps {', 'export interface ExplorerViewProps {\n  workspaceRoot?: WorkspaceUri;')
edit(e, '  const layout = React.useContext(PaneOrder);', '''  const layout = React.useContext(PaneOrder);
  const [dropOver, setDropOver] = React.useState(false);''')
edit(e, "headerClassName : ''}`}", "headerClassName : ''}${dropOver ? ' pane-drop-target' : ''}`}")
edit(e, "event.dataTransfer.dropEffect = 'move'; } }}", "event.dataTransfer.dropEffect = 'move'; setDropOver(true); } }}")
edit(e, "        onDrop={event => { const from", "        onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDropOver(false); }}\n        onDrop={event => { setDropOver(false); const from")
edit(e, 'export function ExplorerView({ service,', 'export function ExplorerView({ workspaceRoot, service,')
edit(e, '  const [paneOrder, setPaneOrder]', '''  const scope = workspaceRoot ? `:${encodeURIComponent(workspaceRoot)}` : '';
  const orderKey = `explorer-search.paneOrder.v1${scope}`;
  const expansionKey = `explorer-search.paneExpansion.v1${scope}`;
  const visibilityKey = `${VIEWS_VISIBILITY_STORAGE_KEY}${scope}`;
  const [paneOrder, setPaneOrder]''')
edit(e, "localStorage.getItem('explorer-search.paneOrder.v1')", 'localStorage.getItem(orderKey)')
edit(e, "localStorage.setItem('explorer-search.paneOrder.v1', JSON.stringify(paneOrder)); } catch { /* private/quota */ } }, [paneOrder]", 'localStorage.setItem(orderKey, JSON.stringify(paneOrder)); } catch { /* private/quota */ } }, [orderKey, paneOrder]')
edit(e, '''  const [expandedPanes, setExpandedPanes] = React.useState<Record<PaneId, boolean>>({
    folders: true, openEditors: false, outline: false, timeline: false,
  });''', '''  const [expandedPanes, setExpandedPanes] = React.useState<Record<PaneId, boolean>>(() => {
    const defaults = { folders: true, openEditors: false, outline: false, timeline: false };
    try {
      const saved = JSON.parse(localStorage.getItem(expansionKey) ?? 'null') as Partial<Record<PaneId, unknown>> | null;
      for (const id of Object.keys(defaults) as PaneId[]) {
        const value = saved?.[id];
        if (typeof value === 'boolean') defaults[id] = value;
      }
    } catch { /* default */ }
    return defaults;
  });
  React.useEffect(() => {
    try { localStorage.setItem(expansionKey, JSON.stringify(expandedPanes)); } catch { /* private/quota */ }
  }, [expansionKey, expandedPanes]);''')
edit(e, 'getItem(VIEWS_VISIBILITY_STORAGE_KEY)', 'getItem(visibilityKey)')
edit(e, 'setItem(VIEWS_VISIBILITY_STORAGE_KEY, JSON.stringify(viewsVisibility)); } catch { /* storage indisponível */ }\n  }, [viewsVisibility]);', 'setItem(visibilityKey, JSON.stringify(viewsVisibility)); } catch { /* storage indisponível */ }\n  }, [visibilityKey, viewsVisibility]);')
edit(base+'ui/explorer.css', '.explorer-viewlet .monaco-pane-view .pane > .pane-header:focus {', '''.explorer-viewlet .monaco-pane-view .pane > .pane-header.pane-drop-target {
  box-shadow: inset 0 2px var(--vscode-focusBorder);
}
.explorer-viewlet .monaco-pane-view .pane > .pane-header:focus {''')
