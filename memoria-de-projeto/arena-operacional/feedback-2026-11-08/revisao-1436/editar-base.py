from pathlib import Path
r=Path(r'C:\Users\Usuario\Desktop\agente_window\arena\agente_window');src=r/'platform/apps/workbench-v2/src'
p=src/'App.tsx';s=p.read_text(encoding='utf-8');s=s.replace('        onBrowseWorkspace={() => void handleBrowseActiveWorkspace()}', '''        onFindFile={() => executeEditorCommand('workbench.action.quickOpen')}
        onShowEditor={editorHidden && (visibleEditorTabs.length > 0 || moduloTemDivisao) ? revealEditor : undefined}
        onBrowseWorkspace={() => void handleBrowseActiveWorkspace()}''');s=s.replace('                  {renderEditor()}\n                </div>\n              ) : (', '                  <div style={{ display: \'none\' }} aria-hidden="true">{renderEditor()}</div>\n                </div>\n              ) : (',1);p.write_text(s,encoding='utf-8')
p=src/'components/Titlebar.tsx';s=p.read_text(encoding='utf-8').replace('  Bot,\n', '  Bot,\n  Eye,\n').replace('  onBrowseWorkspace: () => void', '  onFindFile?: () => void\n  onShowEditor?: () => void\n  onBrowseWorkspace: () => void').replace('  onBrowseWorkspace,\n', '  onFindFile,\n  onShowEditor,\n  onBrowseWorkspace,\n').replace('onConfirm={onChangeWorkspace} onBrowse={onBrowseWorkspace}', 'onConfirm={onChangeWorkspace} onBrowse={onBrowseWorkspace} onFindFile={onFindFile}');s=s.replace('        <div className="titlebar-right">', '''        <div className="titlebar-right">
          {onShowEditor && <button className="titlebar-button" type="button" aria-label="Mostrar editor" title="Mostrar editor" onClick={onShowEditor}><Eye size={15} /></button>}''');p.write_text(s,encoding='utf-8')
p=src/'components/TopBar/WorkspaceSwitcher.tsx';s=p.read_text(encoding='utf-8').replace('Check, Folder,', 'Check, ChevronDown, Folder,').replace('  onBrowse?: () => void', '  onFindFile?: () => void\n  onBrowse?: () => void').replace('onConfirm, onBrowse }: WorkspaceSwitcherProps)', 'onConfirm, onBrowse, onFindFile }: WorkspaceSwitcherProps)');s=s.replace("  const [open, setOpen] = useState(false)", "  const [open, setOpen] = useState(false)\n  const [menuOpen, setMenuOpen] = useState(false)\n  const [pathMode, setPathMode] = useState(!onFindFile)\n  useEffect(() => { if (!open && onFindFile) setPathMode(false) }, [open, onFindFile])")
s=s.replace('    if (!open) return\n    const close', '    if (!open && !menuOpen) return\n    const close').replace('setOpen(false); setValue(currentPath) } }', 'setOpen(false); setMenuOpen(false); setValue(currentPath) } }').replace('  }, [currentPath, open])', '  }, [currentPath, open, menuOpen])')
s=s.replace('    <div className="workspace-switcher-control">', '''    {!pathMode && onFindFile ? <div className="workspace-switcher-control command-center-files">
      <button type="button" className="workspace-file-search" aria-label="Pesquisar arquivos no projeto" title={currentPath} onClick={onFindFile}><Search size={14}/><span>{currentPath || 'Pesquisar arquivos'}</span><kbd>Ctrl+P</kbd></button>
      <button type="button" className="workspace-command-menu" aria-label="Opções do projeto" aria-expanded={menuOpen} onClick={() => setMenuOpen(value => !value)}><ChevronDown size={14}/></button>
    </div> : <div className="workspace-switcher-control">''')
s=s.replace('    </div>\n    {open && <div className="workspace-switcher-dropdown"', '''    </div>}
    {menuOpen && <div className="workspace-switcher-dropdown workspace-command-options" role="menu" aria-label="Opções do projeto">
      <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); onFindFile?.() }}>Pesquisar arquivos</button>
      <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); setPathMode(true); setOpen(true); requestAnimationFrame(() => { inputRef.current?.focus(); inputRef.current?.select() }) }}>Digitar caminho de pasta</button>
      {onBrowse && <button type="button" role="menuitem" onClick={() => { setMenuOpen(false); onBrowse() }}>Procurar pasta…</button>}
    </div>}
    {open && <div className="workspace-switcher-dropdown"''');p.write_text(s,encoding='utf-8')
p=src/'modules/explorer-search/ui/center/EditorFileDialog.tsx';s=p.read_text(encoding='utf-8');s=s.replace("  const matches = files.filter(file => file.toLocaleLowerCase().includes(query.toLocaleLowerCase())).slice(0, 100);", '''  const normalized = query.trim().toLocaleLowerCase();
  const glob = normalized.includes('*') ? new RegExp(normalized.split('*').map(part => part.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&')).join('.*'), 'i') : null;
  const matches = files.filter(file => glob ? glob.test(file) : file.toLocaleLowerCase().includes(normalized)).slice(0, 100);''');p.write_text(s,encoding='utf-8')
p=src/'modules/explorer-search/ui/center/editorCommandBridge.tsx';s=p.read_text(encoding='utf-8').replace("      ['workbench.action.quickOpen',", "      ['workbench.action.closeActiveEditor', 'Fechar editor'],\n      ['workbench.action.quickOpen',",1);p.write_text(s,encoding='utf-8')
p=src/'styles/app.css';s=p.read_text(encoding='utf-8')+'''
/* D181: comando de arquivos separado da escolha explícita de pasta. */
.workspace-file-search { display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0; padding: 4px 10px; border: 0; color: inherit; background: transparent; cursor: pointer; }
.workspace-file-search > span { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: left; }
.workspace-file-search kbd { font-size: 10px; opacity: .7; white-space: nowrap; }
.workspace-command-menu { padding: 4px 7px; border: 0; background: transparent; color: inherit; cursor: pointer; }
.workspace-command-options { display: flex; flex-direction: column; padding: 4px; }
.workspace-command-options button { border: 0; padding: 7px 10px; background: transparent; color: inherit; text-align: left; cursor: pointer; }
.workspace-command-options button:hover { background: var(--vscode-list-hoverBackground); }
''';p.write_text(s,encoding='utf-8')
