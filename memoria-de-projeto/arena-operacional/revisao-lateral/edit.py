from pathlib import Path

src = Path('platform/apps/workbench-v2/src')
def edit(path, changes):
    file = src / path
    content = file.read_text(encoding='utf-8')
    for old, new in changes:
        assert old in content, (path, old)
        content = content.replace(old, new, 1)
    file.write_bytes(content.replace('\n', '\r\n').encode() if b'\r\n' in file.read_bytes() else content.encode())

module = 'modules/explorer-search/ui/'
edit(module+'search/SearchPanel.tsx', [
    ('replaceOpen: boolean; detailsOpen: boolean;', 'replaceOpen: boolean; detailsOpen: boolean; detailsToggled?: boolean;'),
    ('replaceOpen: v.replaceOpen === true, detailsOpen: v.detailsOpen === true,', 'replaceOpen: v.replaceOpen === true, detailsOpen: v.detailsOpen === true, detailsToggled: v.detailsToggled === true,'),
    ('const [detailsOpen, setDetailsOpen] = useState(persisted?.detailsOpen ?? true);', '''const [detailsToggled, setDetailsToggled] = useState(persisted?.detailsToggled ?? false);
  const [detailsOpen, setDetailsOpen] = useState(() => persisted?.detailsToggled
    ? persisted.detailsOpen
    : Boolean(persisted?.include.trim() || persisted?.exclude.trim() || persisted?.useExcludeSettings === false));
  const toggleDetails = () => {
    setDetailsToggled(true);
    setDetailsOpen(value => !value);
  };'''),
    ('...toggles, replaceOpen, detailsOpen };', '...toggles, replaceOpen, detailsOpen, detailsToggled };'),
    ('replaceOpen, detailsOpen, storageKey]', 'replaceOpen, detailsOpen, detailsToggled, storageKey]'),
    ('onClick={() => setDetailsOpen((v) => !v)}', 'onClick={toggleDetails}'),
    ("e.preventDefault(); setDetailsOpen((v) => !v);", "e.preventDefault(); toggleDetails();"),
])
edit('shell/sideBar/SideBar.tsx', [
    ('resolveDrag, resolveKeyboard, SIDE_BAR_SASH_SIZE', 'resolveDrag, resolveKeyboard'),
    ('className={`side-bar-sash ${side}`}', 'className={`workbench-column-sash side-bar-sash ${side}`}'),
    ('        style={{ width: SIDE_BAR_SASH_SIZE }}\n', ''),
])
edit('styles/app.css', [
    ('''  width: 4px;
  margin-left: -2px;
  margin-right: -2px;
  z-index: 5;''', '''  margin-inline: calc(var(--workbench-sash-hit-width) / -2);
  z-index: 5;'''),
    (''':is(.sidebar-resize-handle, .side-bar-sash) {
  cursor: col-resize;
  touch-action: none;
  background: transparent;
  transition: background 120ms ease;
}

:is(.sidebar-resize-handle, .side-bar-sash):is(:hover, :active, .active, :focus-visible) {
  background: var(--vscode-focusBorder);
}''','''/* Keep the pointer target wider than the painted indicator. */
.workbench-column-sash {
  --workbench-sash-hit-width: 8px;
  --workbench-sash-indicator-width: 4px;
  width: var(--workbench-sash-hit-width);
  cursor: col-resize;
  touch-action: none;
  background: transparent;
}

.workbench-column-sash::before {
  content: '';
  position: absolute;
  inset-block: 0;
  inset-inline-start: var(--workbench-sash-indicator-start, 50%);
  width: var(--workbench-sash-indicator-width);
  transform: translateX(-50%);
  pointer-events: none;
  transition: background-color 120ms ease;
}

.workbench-column-sash:is(:hover, :active, .active, :focus-visible)::before {
  background-color: var(--vscode-sash-hoverBorder, var(--vscode-focusBorder));
}'''),
    ('.sidebar-resize-handle {\n  flex:', '.sidebar-resize-handle {\n  position: relative;\n  flex:'),
])
edit('App.tsx', [('className="sidebar-resize-handle"', 'className="workbench-column-sash sidebar-resize-handle"')])
edit('shell/sideBar/sideBar.css', [
    ('/* sash: 4 px, centrado na fronteira editor/Side Bar (05_01 §2: x = SideBar.x − 2) */','/* Keep the hit area inside the sidebar so neighboring panes cannot clip it. */'),
    ('.side-bar-sash.right { left: -2px; }\n.side-bar-sash.left { right: -2px; }', '''.side-bar-sash.right {
  left: -1px;
  --workbench-sash-indicator-start: calc(var(--workbench-sash-indicator-width) / 2);
}
.side-bar-sash.left { right: calc(var(--workbench-sash-hit-width) / -2); }'''),
])
edit(module+'attach/AttachArea.tsx', [
    ('ATTACH_SASH_WIDTH_PX, ATTACH_WIDTH_CSS_VAR', 'ATTACH_WIDTH_CSS_VAR'),
    ('export const SASH_HOVER_DELAY_MS = 300;\n', ''),
    ('  const [sashHover, setSashHover] = useState(false);\n', ''),
    ('  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);', '  const drag = useRef<{ startX: number; width: number; pointerId: number } | null>(null);'),
    ('''    const startX = e.clientX;
    const startW = store.getWidth();
    setDragging(true);
    const move = (ev: PointerEvent) => { store.setWidth(startW + (ev.clientX - startX)); };
    const up = () => {
      setDragging(false);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
  };
  const onSashEnter = () => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => setSashHover(true), SASH_HOVER_DELAY_MS);
  };
  const onSashLeave = () => {
    if (hoverTimer.current) { clearTimeout(hoverTimer.current); hoverTimer.current = null; }
    setSashHover(false);
  };
  useEffect(() => () => { if (hoverTimer.current) clearTimeout(hoverTimer.current); }, []);''', '''    drag.current = { startX: e.clientX, width: maximized ? maxWidth : store.getWidth(), pointerId: e.pointerId };
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
  };
  const onSashPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = drag.current;
    if (!start || start.pointerId !== e.pointerId || start.startX === e.clientX) return;
    if (store.isMaximized()) store.setMaximized(false);
    store.setWidth(start.width + start.startX - e.clientX);
  };
  const onSashPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (drag.current?.pointerId !== e.pointerId) return;
    drag.current = null;
    setDragging(false);
  };
  const resetWidth = () => {
    store.resetWidth();
    store.setMaximized(false);
  };'''),
    ("store.getWidth() + ATTACH_KEYBOARD_STEP_PX", "store.getWidth() - ATTACH_KEYBOARD_STEP_PX"),
    ("else if (e.key === 'ArrowLeft') { e.preventDefault(); store.setWidth(store.getWidth() - ATTACH_KEYBOARD_STEP_PX); }", "else if (e.key === 'ArrowLeft') { e.preventDefault(); store.setWidth(store.getWidth() + ATTACH_KEYBOARD_STEP_PX); }"),
    ("e.preventDefault(); store.resetWidth();", "e.preventDefault(); resetWidth();"),
    ("className={`explorer-attach-sash${sashHover || dragging ? ' hover' : ''}`}", "className={`workbench-column-sash explorer-attach-sash${dragging ? ' active' : ''}`}"),
    ('''        style={{ width: ATTACH_SASH_WIDTH_PX }}
        onPointerDown={onSashPointerDown}
        onPointerEnter={onSashEnter}
        onPointerLeave={onSashLeave}
        onDoubleClick={() => store.resetWidth()}''', '''        title="Arraste para redimensionar (duplo-clique para restaurar)"
        onPointerDown={onSashPointerDown}
        onPointerMove={onSashPointerMove}
        onPointerUp={onSashPointerUp}
        onPointerCancel={onSashPointerUp}
        onLostPointerCapture={onSashPointerUp}
        onDoubleClick={resetWidth}'''),
])
edit(module+'attach/attach.css', [
    ('.explorer-attach-area.is-dragging * { cursor: ew-resize !important; }', '.explorer-attach-area.is-dragging * { cursor: col-resize !important; }'),
    ('''/* sash.css: 6 px, transparente; hover/ativo pinta `--vscode-sash-hoverBorder`
   após 300 ms (SASH_HOVER_DELAY_MS) — mesmo padrão do sash do terminal. */
.explorer-attach-sash {
  flex: 0 0 6px;
  width: 6px;
  height: 100%;
  cursor: ew-resize;
  background: transparent;
  outline: none;
  touch-action: none;
  z-index: 1;
  transition: background-color 100ms ease-out;
}
.explorer-attach-sash.hover,
.explorer-attach-sash:focus-visible {
  background: var(--vscode-sash-hoverBorder, var(--vscode-focusBorder));
}''','''/* The editor grows toward the chat. Its opposite edge belongs to the sidebar. */
.explorer-attach-sash {
  position: absolute;
  inset: 0 auto 0 0;
  --workbench-sash-indicator-start: calc(var(--workbench-sash-indicator-width) / 2);
  z-index: 2;
  outline: none;
}'''),
])
edit(module+'ExplorerView.tsx', [
    ('  onOpenChanges?: () => void;\n', ''),
    ("const OPEN_CHANGES_ACTION: HeaderAction = { id: 'scm.openChanges', label: 'Open Source Control', icon: 'source-control', testId: 'explorer-open-changes' };\n", ''),
    ('baseUrl, onOpenChanges, activeFile', 'baseUrl, activeFile'),
    ('{ if (id === OPEN_CHANGES_ACTION.id) { onOpenChanges?.(); return; } void menus.execute(id); }, [menus, onOpenChanges]', '{ void menus.execute(id); }, [menus]'),
    ('[...(onOpenChanges ? [OPEN_CHANGES_ACTION] : []), ...FOLDER_ACTIONS].map', 'FOLDER_ACTIONS.map'),
])
edit('modules/explorer-search/index.ts', [('          onOpenChanges: deps.openSourceControl,\n', '')])
edit(module+'explorer.css', [
    ('.explorer-title-action:hover', '.explorer-title-action.codicon { font-size: 16px; }\n.explorer-title-action:hover'),
    ('.explorer-viewlet .monaco-tl-indent > .indent-guide { display: inline-block;', '.explorer-viewlet .monaco-tl-indent { display: flex; }\n.explorer-viewlet .monaco-tl-indent > .indent-guide { flex: none;'),
    ('/* Ícones de arquivo — tema Seti', '''/* Keep the icon box from shrinking to the width of the fallback glyph. */
.explorer-viewlet .explorer-folders-view .monaco-icon-label.file-icon::before {
  box-sizing: content-box;
  justify-content: center;
  padding-right: 6px;
}
.explorer-viewlet .monaco-pane-view .pane > .pane-header .action-label.codicon {
  font-size: 16px;
  justify-content: center;
}

/* Ícones de arquivo — tema Seti'''),
])
