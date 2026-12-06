from pathlib import Path

def edit(path, old, new):
    file = Path(path)
    source = file.read_bytes()
    ending = '\r\n' if b'\r\n' in source else '\n'
    old = old.replace('\n', ending).encode()
    new = new.replace('\n', ending).encode()
    assert source.count(old) == 1, (path, old)
    file.write_bytes(source.replace(old, new))

b='src/modules/explorer-search/'
s=b+'ui/ExplorerView.tsx'
edit(s, 'const PaneOrder = React.createContext<{ order: string[]; move(from: string, to: string): void } | null>(null);', '''const PaneOrder = React.createContext<{
  order: string[];
  resizable: PaneId[];
  weights: Partial<Record<PaneId, number>>;
  move(from: string, to: string): void;
  resize(id: PaneId, previous: PaneId, weights?: [number, number]): void;
} | null>(null);

const defaultPaneWeight = (id: PaneId) => id === 'folders' ? 2 : 1;''')
edit(s, '  id: string;\n  title: string;', '  id: PaneId;\n  title: string;')
edit(s, '''  const [dropOver, setDropOver] = React.useState(false);
  return <div className="split-view-view visible" data-pane={id} style={{ order: layout?.order.indexOf(id) }}>
''', '''  const [dropOver, setDropOver] = React.useState(false);
  const paneRef = React.useRef<HTMLDivElement>(null);
  const drag = React.useRef<{ y: number; upper: number; lower: number; minUpper: number; minLower: number; totalWeight: number }>();
  const index = layout?.resizable.indexOf(id) ?? -1;
  const previous = index > 0 ? layout?.resizable[index - 1] : undefined;
  const weight = layout?.weights[id] ?? defaultPaneWeight(id);
  return <div ref={paneRef} className="split-view-view visible" data-pane={id} style={{ order: layout?.order.indexOf(id), flexGrow: index >= 0 ? weight : undefined }}>
    {previous && layout && <div className="explorer-pane-sash" role="separator" aria-orientation="horizontal"
      aria-label={`Redimensionar ${title}`} title="Arraste para redimensionar (duplo-clique para restaurar)"
      onPointerDown={event => {
        const upper = paneRef.current?.parentElement?.querySelector<HTMLElement>(`[data-pane="${previous}"]`);
        const lower = paneRef.current;
        if (event.button !== 0 || !upper || !lower) return;
        event.preventDefault();
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = {
          y: event.clientY, upper: upper.offsetHeight, lower: lower.offsetHeight,
          minUpper: parseFloat(getComputedStyle(upper).minHeight) || 0,
          minLower: parseFloat(getComputedStyle(lower).minHeight) || 0,
          totalWeight: (layout.weights[previous] ?? defaultPaneWeight(previous)) + weight,
        };
      }}
      onPointerMove={event => {
        const start = drag.current;
        if (!start || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
        const delta = Math.max(start.minUpper - start.upper, Math.min(start.lower - start.minLower, event.clientY - start.y));
        const ratio = (start.upper + delta) / (start.upper + start.lower);
        const upperWeight = start.totalWeight * ratio;
        layout.resize(id, previous, [start.totalWeight - upperWeight, upperWeight]);
      }}
      onLostPointerCapture={() => { drag.current = undefined; }}
      onDoubleClick={() => layout.resize(id, previous)}
    />}
''')
edit(s, "  const expansionKey =", "  const weightsKey = `explorer-search.paneWeights.v1${scope}`;\n  const expansionKey =")
edit(s, '  const [outlineSorted, setOutlineSorted]', '''  const [paneWeights, setPaneWeights] = React.useState<Partial<Record<PaneId, number>>>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(weightsKey) ?? '{}') as Record<string, unknown>;
      return Object.fromEntries(Object.entries(saved).filter(([id, value]) =>
        ['folders', 'outline', 'timeline'].includes(id) && typeof value === 'number' && Number.isFinite(value) && value > 0));
    } catch { return {}; }
  });
  React.useEffect(() => {
    try { localStorage.setItem(weightsKey, JSON.stringify(paneWeights)); } catch { /* private/quota */ }
  }, [weightsKey, paneWeights]);
  const resizePane = (id: PaneId, previous: PaneId, weights?: [number, number]) => {
    setPaneWeights(current => ({ ...current, [id]: weights?.[0], [previous]: weights?.[1] }));
  };
  const [outlineSorted, setOutlineSorted]''')
edit(s, '  return (\n    <PaneOrder.Provider value={{ order: paneOrder, move: movePane }}>', '''  const resizable = (paneOrder as PaneId[]).filter(id => id !== 'openEditors' && viewsVisibility[id] && expandedPanes[id]);
  return (
    <PaneOrder.Provider value={{ order: paneOrder.filter(id => viewsVisibility[id as PaneId]), resizable, weights: paneWeights, move: movePane, resize: resizePane }}>''')
s=b+'ui/explorer.css'
edit(s, '.explorer-title-action:hover { background: var(--vscode-toolbar-hoverBackground); }', '''.explorer-title-action:hover { background: var(--vscode-toolbar-hoverBackground); }
.explorer-pane-sash {
  position: absolute;
  inset: 0 0 auto;
  height: 4px;
  z-index: 2;
  cursor: row-resize;
  touch-action: none;
  transition: background 120ms ease;
}
.explorer-pane-sash:is(:hover, :active) { background: var(--vscode-focusBorder); }''')
s=b+'core/search/searchService.ts'
edit(s, '    this.cancelPending(); // última busca vence', '    this.cancelPending(); // última busca vence\n    if (!background) this.lastResult = null;')
