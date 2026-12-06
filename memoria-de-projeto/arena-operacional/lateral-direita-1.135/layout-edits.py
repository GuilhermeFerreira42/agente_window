from pathlib import Path

def edit(path, old, new):
    file = Path(path)
    source = file.read_bytes()
    ending = '\r\n' if b'\r\n' in source else '\n'
    old = old.replace('\n', ending).encode()
    new = new.replace('\n', ending).encode()
    assert source.count(old) == 1, (path, old)
    file.write_bytes(source.replace(old, new))

s='src/shell/layoutState.ts'
edit(s, '  readonly sideBarWidth: number | null', '  readonly sideBarWidth: number | null\n  readonly sideBarWidthsByWorkspace?: Readonly<Record<string, number | null>>')
edit(s, '    return {\n      sideBarWidth:', '''    const rawWidths = p.sideBarWidthsByWorkspace;
    const widths = rawWidths && typeof rawWidths === 'object' && !Array.isArray(rawWidths)
      ? Object.fromEntries(Object.entries(rawWidths).filter(([, value]) => value === null || (typeof value === 'number' && Number.isFinite(value) && value >= SIDE_BAR_MIN_WIDTH)))
      : undefined;
    return {
      ...(widths ? { sideBarWidthsByWorkspace: widths } : {}),
      sideBarWidth:''')
edit(s, 'export function useLayoutState(): LayoutStateApi {\n  const [state, setState]', 'export function useLayoutState(workspace?: string): LayoutStateApi {\n  const [stored, setState]')
edit(s, '    saveLayoutState(state)\n  }, [state])', '''    saveLayoutState(stored)
  }, [stored])
  const state = useMemo(() => workspace
    ? { ...stored, sideBarWidth: Object.hasOwn(stored.sideBarWidthsByWorkspace ?? {}, workspace) ? stored.sideBarWidthsByWorkspace![workspace] : null }
    : stored, [stored, workspace])''')
edit(s, '''  const setSideBarWidth = useCallback((width: number) => setState((s) => (s.sideBarWidth === width ? s : { ...s, sideBarWidth: width })), [])
  const resetSideBarWidth = useCallback(() => setState((s) => (s.sideBarWidth === null ? s : { ...s, sideBarWidth: null })), [])''', '''  const persistSideBarWidth = useCallback((width: number | null) => setState(current => {
    if (!workspace) return current.sideBarWidth === width ? current : { ...current, sideBarWidth: width }
    if (current.sideBarWidthsByWorkspace?.[workspace] === width) return current
    return { ...current, sideBarWidthsByWorkspace: { ...current.sideBarWidthsByWorkspace, [workspace]: width } }
  }), [workspace])
  const setSideBarWidth = persistSideBarWidth
  const resetSideBarWidth = useCallback(() => persistSideBarWidth(null), [persistSideBarWidth])''')
edit('src/App.tsx', '  const layout = useLayoutState()', '  const layout = useLayoutState(explorerWorkspacePath)')
b='src/modules/explorer-search/'
edit(b+'index.ts', '  const offSearch = searchService.onEvent((e) => events.fire(e));', '''  const offSearch = searchService.onEvent((e) => events.fire(e));
  const sidebarSearchStorage = `${SEARCH_STORAGE_KEY}:${encodeURIComponent(deps.workspaceRoot)}`;''')
p=Path(b+'index.ts')
source=p.read_bytes()
old=b'search: searchService, root: deps.workspaceRoot, focusRequest:'
assert source.count(old)==2
p.write_bytes(source.replace(old,b'search: searchService, root: deps.workspaceRoot, storageKey: sidebarSearchStorage, focusRequest:'))
edit(b+'ui/search/SearchPanel.tsx', '''  const [replaceOpen, setReplaceOpen] = useState(true);
  const [detailsOpen, setDetailsOpen] = useState(true);''', '''  const [replaceOpen, setReplaceOpen] = useState(persisted?.replaceOpen ?? true);
  const [detailsOpen, setDetailsOpen] = useState(persisted?.detailsOpen ?? true);''')
edit(b+'ui/search/SearchPanel.tsx', 'useEffect(() => { setReplaceOpen(true); setDetailsOpen(true); searchRef.current?.focus(); searchRef.current?.select(); }, [focusRequest]);', '''useEffect(() => {
    if (focusRequest) { setReplaceOpen(true); setDetailsOpen(true); }
    searchRef.current?.focus();
    searchRef.current?.select();
  }, [focusRequest]);''')
