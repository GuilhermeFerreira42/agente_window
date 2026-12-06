from pathlib import Path
r=Path(r'C:\Users\Usuario\Desktop\agente_window\arena\agente_window');src=r/'platform/apps/workbench-v2/src';p=src/'modules/explorer-search/ui/ExplorerView.tsx';s=p.read_text(encoding='utf-8')
s=s.replace('  activeFile?: ExplorerActiveFileApi;', '''  activeFile?: ExplorerActiveFileApi;
  editorList?: {
    entries(): Array<{ uri: WorkspaceUri; groupId: string; dirty: boolean; active: boolean }>;
    onChanged(cb: () => void): () => void;
    activate(groupId: string, uri: WorkspaceUri): void;
    close(groupId: string, uri: WorkspaceUri): void;
    saveAll(): Promise<void>;
  };''')
s=s.replace('const Pane: React.FC<PaneProps> = ({', "const PANE_DND = 'application/x-agente-window-pane';\nconst PaneOrder = React.createContext<{ order: string[]; move(from: string, to: string): void } | null>(null);\n\nconst Pane: React.FC<PaneProps> = ({")
s=s.replace('onHeaderContextMenu }) => (\n  <div className="split-view-view visible" data-pane={id}>', '''onHeaderContextMenu }) => {
  const layout = React.useContext(PaneOrder);
  return <div className="split-view-view visible" data-pane={id} style={{ order: layout?.order.indexOf(id) }}>
''')
s=s.replace('        onClick={onToggle}\n        onKeyDown=', '''        draggable={!!layout}
        title="Arraste para reorganizar; Alt+seta move a seção"
        onDragStart={event => { if ((event.target as Element).closest('a,button,input')) { event.preventDefault(); return; } event.stopPropagation(); event.dataTransfer.setData(PANE_DND, id); event.dataTransfer.effectAllowed = 'move'; }}
        onDragOver={event => { if (event.dataTransfer.types.includes(PANE_DND)) { event.preventDefault(); event.stopPropagation(); event.dataTransfer.dropEffect = 'move'; } }}
        onDrop={event => { const from = event.dataTransfer.getData(PANE_DND); if (from) { event.preventDefault(); event.stopPropagation(); layout?.move(from, id); } }}
        onClick={onToggle}
        onKeyDown=''',1)
s=s.replace("if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onToggle(); }", "if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown') && layout) { e.preventDefault(); const next = layout.order[layout.order.indexOf(id) + (e.key === 'ArrowUp' ? -1 : 1)]; if (next) layout.move(id, next); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onToggle(); }",1)
s=s.replace('  </div>\n);\n\n// ---------------------------------------------------------------------------\n// Toolbar', '  </div>;\n};\n\n// ---------------------------------------------------------------------------\n// Toolbar',1)
s=s.replace('interface OpenEditorEntry { uri: WorkspaceUri }','interface OpenEditorEntry { uri: WorkspaceUri; groupId: string; dirty: boolean; active: boolean }')
s=s.replace('onOpenChanges, activeFile }: ExplorerViewProps)', 'onOpenChanges, activeFile, editorList }: ExplorerViewProps)')
s=s.replace('  // ---- estado local ----', '''  const [paneOrder, setPaneOrder] = React.useState<string[]>(() => {
    const defaults = ['folders', 'openEditors', 'outline', 'timeline'];
    try { const saved: unknown = JSON.parse(localStorage.getItem('explorer-search.paneOrder.v1') ?? 'null'); if (Array.isArray(saved)) return [...new Set([...saved.filter(id => defaults.includes(id)), ...defaults])]; } catch { /* default */ }
    return defaults;
  });
  const movePane = (from: string, to: string) => setPaneOrder(current => {
    if (from === to || !current.includes(from) || !current.includes(to)) return current;
    const result = [...current]; result.splice(result.indexOf(from), 1); result.splice(current.indexOf(to), 0, from); return result;
  });
  React.useEffect(() => { try { localStorage.setItem('explorer-search.paneOrder.v1', JSON.stringify(paneOrder)); } catch { /* private/quota */ } }, [paneOrder]);
  const [outlineSorted, setOutlineSorted] = React.useState(false);
  const [outlineCollapsed, setOutlineCollapsed] = React.useState(false);
  const [timelineFilter, setTimelineFilter] = React.useState('');
  const [timelineFilterOpen, setTimelineFilterOpen] = React.useState(false);
  const [actionError, setActionError] = React.useState('');
  // ---- estado local ----''',1)
s=s.replace("  const [openEditors, setOpenEditors] = React.useState<OpenEditorEntry[]>([]);", """  const [openEditors, setOpenEditors] = React.useState<OpenEditorEntry[]>(() => editorList?.entries() ?? []);
  React.useEffect(() => { const sync = () => setOpenEditors(editorList?.entries() ?? []); sync(); return editorList?.onChanged(sync); }, [editorList]);""")
s=s.replace("    if (e.type === 'explorer.fileOpened') {\n      setOpenEditors((prev) => (prev.some((o) => o.uri === e.uri) ? prev : [...prev, { uri: e.uri }]));\n    }\n", '')
s=s.replace('const outlineVisibleRows = activeUri ? outlineRows : [];', "const outlineVisibleRows = activeUri ? [...outlineRows].filter(row => !outlineCollapsed || row.depth === 0).sort((a, b) => outlineSorted ? a.name.localeCompare(b.name) : a.line - b.line) : [];\n  const visibleTimeline = timeline.filter(item => `${item.label} ${item.author}`.toLocaleLowerCase().includes(timelineFilter.toLocaleLowerCase()));")
a=s.index('  return (\n    <div\n      className="composite viewlet');s=s[:a]+s[a:].replace('  return (\n    <div', '  return (\n    <PaneOrder.Provider value={{ order: paneOrder, move: movePane }}><div',1)
idx=s.rfind('    </div>\n  );');assert idx!=-1;s=s[:idx]+s[idx:].replace('    </div>\n  );','    </div></PaneOrder.Provider>\n  );',1)
s=s.replace('      <input ref={uploadInputRef}', '      {actionError && <div className="pane-message" role="alert">{actionError}</div>}\n      <input ref={uploadInputRef}',1)
s=s.replace('headerExtra={<div className="open-editors-dirty-count-container" />}', '''headerExtra={<div className="open-editors-dirty-count-container">{openEditors.filter(entry => entry.dirty).length || ''}</div>}
                actions={editorList && <HeaderActions actions={[{ id: 'save-all', label: 'Salvar todos os arquivos', icon: 'save-all' }, { id: 'close-active', label: 'Fechar editor ativo', icon: 'close' }]} onRun={id => { if (id === 'save-all') void editorList.saveAll().catch(error => setActionError(String(error))); else { const entry = openEditors.find(item => item.active); if (entry) editorList.close(entry.groupId, entry.uri); } }} />}''')
s=s.replace('<div key={o.uri} className="monaco-list-row"', '<div key={`${o.groupId}:${o.uri}`} className={`monaco-list-row${o.active ? \' selected focused\' : \'\'}`}')
s=s.replace('onClick={() => openRow(o.uri)}', 'onClick={() => editorList?.activate(o.groupId, o.uri)}')
s=s.replace("onClick={(ev) => { ev.stopPropagation(); setOpenEditors((prev) => prev.filter((x) => x.uri !== o.uri)); }}", "tabIndex={0} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); editorList?.close(o.groupId, o.uri); } }} onClick={(ev) => { ev.stopPropagation(); editorList?.close(o.groupId, o.uri); }}")
s=s.replace('<a className="label-name">{name}</a></span>','<a className="label-name">{name}{o.dirty ? \' •\' : \'\'}</a></span>',1)
s=s.replace("onHeaderContextMenu={onPaneHeaderContextMenu('outline')}>", "onHeaderContextMenu={onPaneHeaderContextMenu('outline')} actions={<HeaderActions actions={[{ id: 'sort', label: 'Ordenar símbolos por nome', icon: 'sort-precedence' }, { id: 'collapse', label: outlineCollapsed ? 'Expandir símbolos' : 'Recolher símbolos', icon: 'collapse-all' }]} onRun={id => id === 'sort' ? setOutlineSorted(value => !value) : setOutlineCollapsed(value => !value)} />}>")
s=s.replace("onHeaderContextMenu={onPaneHeaderContextMenu('timeline')}>", "onHeaderContextMenu={onPaneHeaderContextMenu('timeline')} actions={<HeaderActions actions={[{ id: 'refresh', label: 'Atualizar histórico', icon: 'refresh', disabled: !activeUri }, { id: 'filter', label: 'Filtrar histórico', icon: 'filter' }]} onRun={id => { if (id === 'filter') setTimelineFilterOpen(value => !value); else if (activeUri && activeFile) void activeFile.timeline.load(activeUri).then(setTimeline).catch(error => setActionError(String(error))); }} />}>")
s=s.replace('<div className="timeline-pane">', '<div className="timeline-pane">\n                  {timelineFilterOpen && <input aria-label="Filtrar histórico" value={timelineFilter} onChange={event => setTimelineFilter(event.target.value)} />}')
s=s.replace('timeline.length === 0','visibleTimeline.length === 0').replace('timeline.length * ROW_HEIGHT','visibleTimeline.length * ROW_HEIGHT').replace('timeline.map((t, i)', 'visibleTimeline.map((t, i)')
p.write_text(s,encoding='utf-8')
p=src/'modules/explorer-search/index.ts';s=p.read_text(encoding='utf-8');i=s.index('  // 5.3 — Source Control View');s=s[:i]+'''  const editorListListeners = new Set<() => void>();
  const editorList: NonNullable<import('./ui/ExplorerView').ExplorerViewProps['editorList']> = {
    entries: () => {
      const sid = sessionIdDaSuperficie();
      return sid ? editorService.groupIds(sid).flatMap(groupId => editorService.getTabs(groupId).filter(tab => tab.kind === 'code').map(tab => ({ uri: tab.uri, groupId, dirty: tab.dirty, active: tab.active && editorService.focusedGroupId(sid) === groupId }))) : [];
    },
    onChanged: cb => { editorListListeners.add(cb); const off = editorService.onEvent(() => cb()); return () => { off(); editorListListeners.delete(cb); }; },
    activate: (groupId, uri) => { const sid = sessionIdDaSuperficie(); if (!sid) return; editorService.activate({ sessionId: groupId, uri }); events.fire({ type: 'editor.navigationRequested', sessionId: sid, uri: editorService.getActive(sid)?.uri ?? uri }); },
    close: (groupId, uri) => { const sid = sessionIdDaSuperficie(); if (sid) centerCloseRequesters.get(sid)?.({ sessionId: sid, groupId, uri }); },
    saveAll: async () => { for (const uri of new Set(editorList.entries().filter(tab => tab.dirty).map(tab => tab.uri))) await attachSave(uri); },
  };
'''+s[i:];s=s.replace('          activeFile: activeFileApi, // 5.6','          activeFile: activeFileApi, editorList, // EditorService owns the list')
# Session context is a UI notification, not another list of editor state.
s=s.replace('sessionContext = sessionId;', 'sessionContext = sessionId; for (const cb of editorListListeners) cb();')
s=s.replace('      offOutlineFocus(); centerEditors.clear();','      editorListListeners.clear();\n      offOutlineFocus(); centerEditors.clear();')
p.write_text(s,encoding='utf-8')
