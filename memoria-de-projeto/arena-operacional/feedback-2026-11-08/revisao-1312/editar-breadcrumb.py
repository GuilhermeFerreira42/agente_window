from pathlib import Path
r=Path(r'C:\Users\Usuario\Desktop\agente_window\arena\agente_window');p=r/'platform/apps/workbench-v2/src/modules/explorer-search/ui/attach/Breadcrumbs.tsx';s=p.read_text(encoding='utf-8').replace("import React from 'react';", "import React, { useEffect, useRef, useState } from 'react';").replace("import type { WorkspaceUri }", "import type { FsPort, WorkspaceUri }").replace("{ uriPath, uriRelative }", "{ uriPath, uriRelative, uriBasename, uriDirname, uriJoinPath }")
# FsPort exact name checked separately by typecheck.
a=s.index('export function Breadcrumbs({');b=s.index('/**\n * Trilha de símbolos',a)
s=s[:a]+'''export function Breadcrumbs({ root, uri, fs, onOpen }: { root: WorkspaceUri; uri: WorkspaceUri; fs?: Pick<FsPort, 'list'>; onOpen?: (uri: WorkspaceUri) => void }) {
  const segs = breadcrumbSegments(root, uri);
  const relative = uriRelative(root, uri);
  const inside = relative !== undefined;
  const decode = (value: string) => { try { return decodeURIComponent(value); } catch { return value; } };
  const parts = inside ? [{ label: decode(uriBasename(root)), uri: root }, ...segs.map((seg, i) => ({ label: decode(seg), uri: uriJoinPath(root, ...segs.slice(0, i + 1)) }))] : segs.map((seg, i) => ({ label: decode(seg), uri: (`file:///${segs.slice(0, i + 1).join('/')}`) as WorkspaceUri }));
  const host = useRef<HTMLDivElement>(null);
  const [directory, setDirectory] = useState<WorkspaceUri | null>(null);
  const [entries, setEntries] = useState<Awaited<ReturnType<FsPort['list']>>>([]);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  useEffect(() => { setDirectory(null); }, [uri]);
  useEffect(() => {
    let alive = true; setEntries([]); setError(''); setQuery('');
    if (directory && fs) void fs.list({ uri: directory }).then(items => { if (alive) setEntries(items.sort((a, b) => a.kind === b.kind ? a.name.localeCompare(b.name) : a.kind === 'directory' ? -1 : 1)); }).catch(e => { if (alive) setError(String(e)); });
    return () => { alive = false; };
  }, [directory, fs]);
  useEffect(() => {
    if (!directory) return;
    const dismiss = (event: PointerEvent) => { if (!host.current?.contains(event.target as Node)) setDirectory(null); };
    document.addEventListener('pointerdown', dismiss); return () => document.removeEventListener('pointerdown', dismiss);
  }, [directory]);
  return <div ref={host} className="breadcrumbs-control" data-testid="attach-breadcrumbs" title={decode(uriPath(uri))}>
    <div className="monaco-breadcrumbs" role="list" aria-label="Breadcrumbs">
      {parts.map((part, i) => <React.Fragment key={part.uri}>
        <div className={`monaco-breadcrumb-item${i === parts.length - 1 ? ' focused' : ''}`} role="listitem">
          <button type="button" className={`breadcrumb-path ${i === parts.length - 1 ? fileIconLabelClasses(part.label) : 'monaco-icon-label'}`} title={decode(uriPath(part.uri))} disabled={!fs || !onOpen} aria-label={`Navegar: ${part.label}`} aria-expanded={!!directory && directory === (i === parts.length - 1 ? uriDirname(uri) : part.uri)} onClick={() => setDirectory(i === parts.length - 1 ? uriDirname(uri) : part.uri)}>{part.label}</button>
        </div>
        {i < parts.length - 1 && <span className="codicon codicon-breadcrumb-separator" aria-hidden="true" />}
      </React.Fragment>)}
    </div>
    {directory && <div className="breadcrumb-picker" role="dialog" aria-label="Navegar pelo caminho" onKeyDown={event => { event.stopPropagation(); if (event.key === 'Escape') setDirectory(null); }}>
      <div className="breadcrumb-picker-heading" title={decode(uriPath(directory))}>{decode(uriPath(directory))}</div>
      <input autoFocus aria-label="Filtrar arquivos do caminho" value={query} onChange={event => setQuery(event.target.value)} />
      {directory !== root && <button type="button" onClick={() => setDirectory(uriDirname(directory))}>.. / Pasta acima</button>}
      {error && <p role="alert">{error}</p>}
      {entries.filter(entry => entry.name.toLocaleLowerCase().includes(query.toLocaleLowerCase())).map(entry => <button key={entry.uri} type="button" onClick={() => { if (entry.kind === 'directory') setDirectory(entry.uri); else { setDirectory(null); onOpen?.(entry.uri); } }}>{entry.kind === 'directory' ? '▸ ' : ''}{entry.name}</button>)}
      <button type="button" onClick={() => setDirectory(null)}>Fechar navegação</button>
    </div>}
  </div>;
}

'''+s[b:]
s=s.replace("export function BreadcrumbsSimbolos({ trilha, onIr }: { trilha: readonly OutlineRow[]; onIr: (row: OutlineRow) => void }) {\n  if (trilha.length === 0) return null;", """export function BreadcrumbsSimbolos({ trilha, onIr, rows = trilha }: { trilha: readonly OutlineRow[]; rows?: readonly OutlineRow[]; onIr: (row: OutlineRow) => void }) {
  const [open, setOpen] = useState(false);
  if (rows.length === 0) return null;""")
s=s.replace("      ))}\n    </>\n  );\n}", """      ))}
      <button type="button" className="breadcrumb-symbol" aria-label="Navegar pelos símbolos" aria-expanded={open} onClick={() => setOpen(value => !value)}>…</button>
      {open && <div className="breadcrumb-picker" role="dialog" aria-label="Símbolos do arquivo" onKeyDown={event => { if (event.key === 'Escape') setOpen(false); }}>
        {rows.map(row => <button key={row.id} type="button" onClick={() => { onIr(row); setOpen(false); }}>{row.name}</button>)}
        <button type="button" onClick={() => setOpen(false)}>Fechar símbolos</button>
      </div>}
    </>
  );
}""")
p.write_text(s,encoding='utf-8')
for name in ['CenterCodeEditor','CenterSplitPane']:
 p=r/f'platform/apps/workbench-v2/src/modules/explorer-search/ui/center/{name}.tsx';s=p.read_text(encoding='utf-8');s=s.replace('<BreadcrumbsSimbolos trilha={trilha}', '<BreadcrumbsSimbolos rows={outline?.rows()} trilha={trilha}');p.write_text(s,encoding='utf-8')
p=r/'platform/apps/workbench-v2/src/modules/explorer-search/ui/center/center.css';s=p.read_text(encoding='utf-8')+'''
.center-breadcrumbs { position: relative; flex: 0 0 auto; min-width: 0; }
.breadcrumb-path { display: inline-flex; align-items: center; background: transparent; border: 0; color: inherit; cursor: pointer; padding: 2px 4px; white-space: nowrap; font: inherit; }
.breadcrumb-path:hover, .breadcrumb-path:focus-visible { background: var(--vscode-list-hoverBackground); outline: 1px solid var(--vscode-focusBorder); }
.breadcrumb-picker { position: absolute; top: 100%; left: 0; z-index: 100; display: flex; flex-direction: column; width: min(420px, 100%); max-height: 380px; overflow: auto; padding: 5px; background: var(--vscode-quickInput-background, var(--vscode-editor-background)); border: 1px solid var(--vscode-widget-border, var(--vscode-panel-border)); box-shadow: 0 4px 12px var(--vscode-widget-shadow); }
.breadcrumb-picker button { text-align: left; min-height: 25px; flex: 0 0 auto; border: 0; background: transparent; color: inherit; padding: 3px 8px; cursor: pointer; font: inherit; }
.breadcrumb-picker button:hover, .breadcrumb-picker button:focus-visible { background: var(--vscode-list-hoverBackground); }
.breadcrumb-picker input { padding: 5px; border: 1px solid var(--vscode-focusBorder); background: var(--vscode-input-background); color: var(--vscode-input-foreground); }
.breadcrumb-picker-heading { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; padding: 5px; }
''';p.write_text(s,encoding='utf-8')
