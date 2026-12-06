from pathlib import Path
s=Path('platform/apps/workbench-v2/src')
def edit(name, pairs):
 p=s/name
 raw=p.read_bytes()
 t=raw.decode().replace('\r\n','\n')
 for a,b in pairs:
  assert a in t,a
  t=t.replace(a,b,1)
 p.write_bytes((t.replace('\n','\r\n') if b'\r\n' in raw else t).encode())
m='modules/explorer-search/'
c=m+'ui/attach/changes/'
edit(m+'__tests__/outlineArquivoAtivo.test.tsx',[('      onOpenChanges={() => {}}\n','')])
edit('App.tsx',[("          openSourceControl: () => layoutRef.current.showView('scm'),\n",'')])
edit(m+'ui/attach/AttachArea.tsx',[
 ('// barra auxiliar (Opção A aprovada 2026-09-26): [anexo][sash 6 px][árvore]','// barra auxiliar: [chat][sash do anexo][anexo][sash da lateral][árvore]'),
 ('//   • sash: role=separator, cursor ew-resize, hover acende após 300 ms\n//     (sash.ts: `hoverDelay`), dblclick = largura padrão, ←/→ = ±10 px;','//   • sash: role=separator, duplo clique restaura largura padrão, ←/→ redimensionam;'),
 ('aria-valuenow={width}', 'aria-valuenow={maximized ? maxWidth : width}'),
])
edit(c+'ChangesPane.tsx',[
 ('const [message, setMessage]', 'const [commitRevision, setCommitRevision] = useState(0);\n  const [message, setMessage]'),
 ("      setMessage('');","      setMessage('');\n      setCommitRevision(value => value + 1);"),
 ('commitBusy={busy}>{changes}', 'commitBusy={busy} commitRevision={commitRevision}>{changes}'),
])
edit(c+'RepositoryActions.tsx',[
 ('onCommit, commitBusy, children', 'onCommit, commitBusy, commitRevision, children'),
 ('commitBusy: boolean; children', 'commitBusy: boolean; commitRevision: number; children'),
 ('if (!menuRef.current?.contains(event.target as Node))', 'if (!confirm && !menuRef.current?.contains(event.target as Node))'),
 ('historyOpen, revision]);', 'historyOpen, revision, commitRevision]);'),
 ('{open && <div className="scm-repository-actions" role="region" aria-label="Git operations">', '{open && <div className="scm-repository-actions" role="region" aria-label="Git operations">'),
])
p=s/(c+'RepositoryActions.tsx')
raw=p.read_bytes()
t=raw.decode().replace('\r\n','\n')
start=t.index('        {error &&')
end=t.index('          </div>}',start)
t=t[:start]+''.join('    '+line if line.strip() else line for line in t[start:end].splitlines(keepends=True))+t[end:]
p.write_bytes((t.replace('\n','\r\n') if b'\r\n' in raw else t).encode())
edit(c+'ChangesList.tsx',[
 ('showProvider: boolean): LogicalRow[]', 'showProvider: boolean, collapsed: ReadonlySet<GitGroupId>): LogicalRow[]'),
 ('    group.items.forEach((item, itemIndex)', '    if (collapsed.has(group.id)) return;\n    group.items.forEach((item, itemIndex)'),
 ('  const rows = useMemo(() => makeRows(groups, loading, showProvider), [groups, loading, showProvider]);', '''  const [collapsed, setCollapsed] = useState<ReadonlySet<GitGroupId>>(() => new Set());
  const rows = useMemo(() => makeRows(groups, loading, showProvider, collapsed), [groups, loading, showProvider, collapsed]);
  const toggleGroup = (id: GitGroupId) => setCollapsed(current => {
    const next = new Set(current);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  });'''),
 ('      const group = row.group;\n      return (', '      const group = row.group;\n      const expanded = !collapsed.has(group.id);\n      return ('),
 ('aria-expanded="true"\n          aria-label={group.label}', 'aria-expanded={expanded}\n          aria-label={group.label}'),
 ('''data-group={group.id} tabIndex={0} style={position}>
          <div className="monaco-tl-row">
            <div className="monaco-tl-twistie codicon codicon-tree-item-expanded collapsible force-twistie" style={{ paddingLeft: 8 }} />''','''data-group={group.id} tabIndex={0} style={position}
          onClick={() => toggleGroup(group.id)}
          onKeyDown={event => {
            if (event.target !== event.currentTarget) return;
            if (event.key === 'Enter' || event.key === ' ' || (expanded ? event.key === 'ArrowLeft' : event.key === 'ArrowRight')) {
              event.preventDefault();
              toggleGroup(group.id);
            }
          }}>
          <div className="monaco-tl-row">
            <div className={`monaco-tl-twistie codicon codicon-chevron-${expanded ? 'down' : 'right'}`} style={{ paddingLeft: 8 }} />'''),
])
