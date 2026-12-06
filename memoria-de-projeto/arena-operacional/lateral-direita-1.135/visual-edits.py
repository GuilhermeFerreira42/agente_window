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
edit('src/shell/sideBar/SideBar.tsx', '      data-testid="side-bar"', '      data-testid="side-bar"\n      data-active-view={active?.id}')
edit('src/shell/sideBar/sideBar.css', '''  padding-left: 8px;
  padding-right: 8px;''', '''  padding-left: 12px;
  padding-right: 8px;''')
edit('src/shell/sideBar/sideBar.css', '''  font-size: 11px;
  font-weight: 400;
  line-height: 35px;
  text-transform: uppercase;''', '''  font-size: 13px;
  font-weight: 600;
  line-height: 35px;''')
edit('src/shell/sideBar/sideBar.css', '/* título da composite: 35 px, h2 11 px uppercase peso 400, padding-left 8 */', '/* Cabeçalho da vista com o título e os comandos da seção ativa. */')
edit('src/shell/sideBar/sideBar.css', '.part.sidebar > .content {', '''.part.sidebar:not([data-active-view="search"]) .title-actions .search-view-toolbar,
.part.sidebar:not([data-active-view="explorer"]) .title-actions .explorer-title-action {
  display: none;
}

.part.sidebar > .content {''')
s=b+'index.ts'
edit(s, '          workspaceRoot: deps.workspaceRoot, service,', '''          toolbarTarget: root.closest('.part.sidebar')?.querySelector<HTMLElement>('.title-actions') ?? undefined,
          workspaceRoot: deps.workspaceRoot, service,''')
p=Path(s)
data=p.read_bytes()
old=b'root: deps.workspaceRoot, storageKey: sidebarSearchStorage, focusRequest:'
assert data.count(old)==2
p.write_bytes(data.replace(old,b"root: deps.workspaceRoot, storageKey: sidebarSearchStorage, autoSearch: true, toolbarTarget: root.closest('.part.sidebar')?.querySelector<HTMLElement>('.title-actions') ?? undefined, focusRequest:"))
s=b+'ui/search/SearchPanel.tsx'
edit(s, '  storageKey?: string;', '  storageKey?: string;\n  toolbarTarget?: HTMLElement;')
edit(s, 'storageKey = SEARCH_STORAGE_KEY, autoSearch = false', 'storageKey = SEARCH_STORAGE_KEY, autoSearch = false, toolbarTarget')
edit(s, '''  return (
    <div className="search-view explorer-viewlet" data-testid="explorer-search-panel">
      <div className="search-view-toolbar" role="toolbar" aria-label="Ações da pesquisa">''', '''  const toolbar = (
    <div className="search-view-toolbar" role="toolbar" aria-label="Ações da pesquisa">''')
edit(s, '''      </div>
      <div className="search-widgets-container">''', '''    </div>
  );
  return (
    <div className="search-view explorer-viewlet" data-testid="explorer-search-panel">
      {toolbarTarget ? createPortal(toolbar, toolbarTarget) : toolbar}
      <div className="search-widgets-container">''')
s=b+'ui/ExplorerView.tsx'
edit(s, "import React from 'react';", "import React from 'react';\nimport { createPortal } from 'react-dom';")
edit(s, '  workspaceRoot?: WorkspaceUri;', '  workspaceRoot?: WorkspaceUri;\n  toolbarTarget?: HTMLElement;')
edit(s, 'function ExplorerView({ workspaceRoot, service,', 'function ExplorerView({ workspaceRoot, toolbarTarget, service,')
edit(s, '      {actionError &&', '''      {toolbarTarget && createPortal(
        <button type="button" className="explorer-title-action codicon codicon-ellipsis" aria-label="Views and More Actions..." title="Views and More Actions..."
          onClick={event => {
            const anchor = event.currentTarget.getBoundingClientRect();
            contextMenu.open({ x: anchor.left, y: anchor.bottom, items: resolveViewTitleContextMenu('folders', viewsVisibility) });
          }}
        />, toolbarTarget,
      )}
      {actionError &&''')
s=b+'ui/explorer.css'
edit(s, '--pane-header-size: 22px;', '--pane-header-size: 28px;')
edit(s, "flex: 0 0 22px; }\n.explorer-viewlet .split-view-container", "flex: 0 0 var(--pane-header-size); }\n.explorer-viewlet .split-view-container")
p=Path(s)
data=p.read_bytes().replace(b'calc(22px + ',b'calc(var(--pane-header-size) + ')
p.write_bytes(data)
edit(s, '.explorer-viewlet .monaco-pane-view .pane > .pane-header > .title { text-transform: uppercase; }', '''.explorer-viewlet .monaco-pane-view .pane > .pane-header > .title { text-transform: none; }
.explorer-title-action {
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border: 0;
  border-radius: var(--vscode-cornerRadius-small, 4px);
  background: transparent;
  color: var(--vscode-icon-foreground, inherit);
  cursor: pointer;
}
.explorer-title-action:hover { background: var(--vscode-toolbar-hoverBackground); }''')
edit(b+'ui/search/search.css', '.search-view-toolbar button:hover', '.part.sidebar .title-actions .search-view-toolbar { padding: 0; }\n.search-view-toolbar button:hover')
