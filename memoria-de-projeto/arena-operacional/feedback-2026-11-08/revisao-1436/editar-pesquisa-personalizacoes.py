from pathlib import Path
r=Path(r'C:\Users\Usuario\Desktop\agente_window\arena\agente_window');src=r/'platform/apps/workbench-v2/src'
p=src/'modules/explorer-search/ui/search/SearchPanel.tsx';s=p.read_text(encoding='utf-8').replace('  onOpenMatch?: (m: SearchMatch) => void;', '  onOpenMatch?: (m: SearchMatch) => void;\n  onOpenEditor?: () => void;');s=s.replace('focusRequest, onOpenMatch }: SearchPanelProps)', 'focusRequest, onOpenMatch, onOpenEditor }: SearchPanelProps)').replace("typeof v.pattern !== 'string' || v.pattern.length === 0", "typeof v.pattern !== 'string'");s=s.replace('persisted?.replaceOpen ?? false','persisted?.replaceOpen ?? true').replace('persisted?.detailsOpen ?? false','persisted?.detailsOpen ?? true');s=s.replace("      if (pattern.length === 0) { globalThis.localStorage?.removeItem(SEARCH_STORAGE_KEY); return; }\n",'');s=s.replace("  const [notice, setNotice]", "  const [allCollapsed, setAllCollapsed] = useState(false);\n  const [notice, setNotice]")
s=s.replace("if (e.type === 'search.started') setState", "if (e.type === 'search.started') { setAllCollapsed(false); setState").replace("status: 'searching' }));\n    else if", "status: 'searching' })); }\n    else if")
s=s.replace('      <div className="search-widgets-container">', '''      <div className="search-view-toolbar" role="toolbar" aria-label="Ações da pesquisa">
        <button type="button" title="Atualizar pesquisa" aria-label="Atualizar pesquisa" disabled={!pattern} onClick={() => search.query({ root, query })}><span className="codicon codicon-refresh" /></button>
        <button type="button" title="Limpar pesquisa" aria-label="Limpar pesquisa" onClick={() => { search.cancelPending(); setPattern(''); setNotice(null); setDismissed(new Set()); }}><span className="codicon codicon-clear-all" /></button>
        {onOpenEditor && <button type="button" title="Abrir pesquisa no editor" aria-label="Abrir pesquisa no editor" onClick={onOpenEditor}><span className="codicon codicon-go-to-file" /></button>}
        <button type="button" title={allCollapsed ? 'Expandir resultados' : 'Recolher resultados'} aria-label={allCollapsed ? 'Expandir resultados' : 'Recolher resultados'} onClick={() => setAllCollapsed(value => !value)}><span className="codicon codicon-collapse-all" /></button>
      </div>
      <div className="search-widgets-container">''',1)
s=s.replace('          matches={visible}\n', '          matches={visible}\n          collapseAll={allCollapsed}\n');p.write_text(s,encoding='utf-8')
p=src/'modules/explorer-search/ui/search/SearchResults.tsx';s=p.read_text(encoding='utf-8').replace('  matches: SearchMatch[];', '  matches: SearchMatch[];\n  collapseAll?: boolean;').replace('matches, root, matchLengthOf,', 'matches, root, collapseAll, matchLengthOf,',1).replace('  const [focusIndex, setFocusIndex]', '''  const groupRef = useRef(groups); groupRef.current = groups;
  useEffect(() => { if (collapseAll !== undefined) setCollapsed(collapseAll ? new Set(groupRef.current.map(group => group.uri)) : new Set()); }, [collapseAll]);
  const [focusIndex, setFocusIndex]''');p.write_text(s,encoding='utf-8')
p=src/'shell/useWorkbenchShortcuts.ts';s=p.read_text(encoding='utf-8').replace("const ids: Record<string, string> = {", "const ids: Record<string, string> = { 'search-editor': 'workbench.action.openSearchEditor',");p.write_text(s,encoding='utf-8')
p=src/'App.tsx';s=p.read_text(encoding='utf-8').replace("  useWorkbenchShortcuts({", "  useWorkbenchShortcuts({\n    'search-editor': () => openSearch(),",1);p.write_text(s,encoding='utf-8')
p=src/'modules/explorer-search/index.ts';s=p.read_text(encoding='utf-8').replace("import { ExplorerView } from './ui/ExplorerView';", "import { ExplorerView, type ExplorerViewProps } from './ui/ExplorerView';").replace("NonNullable<import('./ui/ExplorerView').ExplorerViewProps['editorList']>","NonNullable<ExplorerViewProps['editorList']>");s=s.replace('root: deps.workspaceRoot, focusRequest: opts?.focusRequest, onOpenMatch', "root: deps.workspaceRoot, focusRequest: opts?.focusRequest, onOpenEditor: () => { void deps.menus.execute('workbench.action.openSearchEditor'); }, onOpenMatch");p.write_text(s,encoding='utf-8')
p=src/'components/SessionSidebar.tsx';s=p.read_text(encoding='utf-8').replace('  onNewSession: () => void', "  onOpenPersonalizations?: (section: 'visao' | 'habilidades' | 'ferramentas') => void\n  onNewSession: () => void",1).replace('  onNewSession,\n', '  onNewSession,\n  onOpenPersonalizations,\n',1);s=s.replace("  const [query, setQuery] = useState('')", """  const [personalizationsCollapsed, setPersonalizationsCollapsed] = useState(() => { try { return localStorage.getItem('workbench.personalizations.collapsed') === 'true' } catch { return false } })
  useEffect(() => { try { localStorage.setItem('workbench.personalizations.collapsed', String(personalizationsCollapsed)) } catch { /* private/quota */ } }, [personalizationsCollapsed])
  const [query, setQuery] = useState('')""",1)
s=s.replace('      <ContextMenu menu={contextMenu}', '''      {onOpenPersonalizations && <section className="personalizations-shortcuts" aria-label="Atalhos de Personalizações">
        <button className="personalizations-shortcuts-header" type="button" aria-expanded={!personalizationsCollapsed} onClick={() => setPersonalizationsCollapsed(value => !value)}><span>Personalizações</span>{personalizationsCollapsed ? <ChevronRight size={13}/> : <ChevronDown size={13}/>}</button>
        {!personalizationsCollapsed && <div>{([{ id: 'visao', label: 'Visão geral' }, { id: 'habilidades', label: 'Habilidades' }, { id: 'ferramentas', label: 'Ferramentas' }] as const).map(section => <button type="button" key={section.id} onClick={() => onOpenPersonalizations(section.id)}>{section.label}</button>)}</div>}
      </section>}
      <ContextMenu menu={contextMenu}''',1);p.write_text(s,encoding='utf-8')
p=src/'App.tsx';s=p.read_text(encoding='utf-8');s=s.replace('  const openCustomizations = useCallback(() => {', "  const [personalizationsRoute, setPersonalizationsRoute] = useState<{ section: 'visao' | 'habilidades' | 'ferramentas'; serial: number }>({ section: 'visao', serial: 0 })\n  const openCustomizations = useCallback(() => {");s=s.replace('<PersonalizacoesView embedded alvo={alvoPersonalizacoes} />', '<PersonalizacoesView embedded alvo={alvoPersonalizacoes} sectionRequest={personalizationsRoute} />').replace('<PersonalizacoesView alvo={alvoPersonalizacoes} />', '<PersonalizacoesView alvo={alvoPersonalizacoes} sectionRequest={personalizationsRoute} />');s=s.replace('          onOpenBeside={isSinglePane ? undefined : openSessionBeside}', "          onOpenPersonalizations={section => { setPersonalizationsRoute(current => ({ section, serial: current.serial + 1 })); openCustomizations() }}\n          onOpenBeside={isSinglePane ? undefined : openSessionBeside}");p.write_text(s,encoding='utf-8')
p=src/'bairros/2-inteligencia/casas/personalizacoes/ui/PersonalizacoesView.tsx';s=p.read_text(encoding='utf-8').replace('  embedded?: boolean', "  embedded?: boolean\n  sectionRequest?: { section: Secao; serial: number }",1).replace('PersonalizacoesView({ embedded = false, alvo }', 'PersonalizacoesView({ embedded = false, alvo, sectionRequest }');s=s.replace("  const [formAberto, setFormAberto]", """  const [activeSection, setActiveSection] = useState<Secao>('visao')
  const navigateSection = (section: Secao) => {
    setActiveSection(section); setCollapsed(current => ({ ...current, [section]: false }));
    requestAnimationFrame(() => document.getElementById(`personalizacoes-section-${section}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' }))
  }
  useEffect(() => { if (sectionRequest && !carregando) navigateSection(sectionRequest.section) }, [sectionRequest, carregando])
  const [formAberto, setFormAberto]""",1)
marker='    <section className="customizations-view" aria-label="Personalizações">\n      <header';assert marker in s;s=s.replace(marker, '''    <section className="customizations-view personalizations-manager" aria-label="Personalizações">
      <nav className="personalizations-navigation" aria-label="Seções de Personalizações">
        <span className="personalizations-navigation-title">Personalizações</span>
        {SECOES.map(section => <button type="button" key={section.id} aria-current={activeSection === section.id ? 'page' : undefined} onClick={() => navigateSection(section.id)}>{section.icone}{section.rotulo}</button>)}
      </nav>
      <div className="personalizations-manager-content">
      <header''',1)
s=s.replace('<span className="customizations-section-label">{secao.rotulo}</span>', "<span className=\"customizations-section-label\">{secao.id === 'visao' ? 'Resumo' : secao.id === 'habilidades' ? 'Habilidades instaladas' : 'Ferramentas disponíveis'}</span>")
s=s.replace('className="customizations-section" key={secao.id}', 'className="customizations-section" id={`personalizacoes-section-${secao.id}`} key={secao.id}')
i=s.rfind('    </section>');s=s[:i]+'      </div>\n'+s[i:];p.write_text(s,encoding='utf-8')
p=src/'styles/app.css';s=p.read_text(encoding='utf-8')+'''
.personalizations-shortcuts { flex: 0 0 auto; border-top: 1px solid var(--vscode-panel-border); padding: 6px 8px; }
.personalizations-shortcuts button { display: flex; align-items: center; width: 100%; padding: 5px 9px; border: 0; background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.personalizations-shortcuts button:hover { background: var(--vscode-list-hoverBackground); }
.personalizations-shortcuts .personalizations-shortcuts-header { justify-content: space-between; font-weight: 600; }
.personalizations-shortcuts > div { padding-left: 8px; }
.customizations-view.personalizations-manager { display: grid; grid-template-columns: 190px minmax(0, 1fr); padding: 0; min-height: 0; overflow: hidden; }
.personalizations-navigation { display: flex; flex-direction: column; gap: 3px; padding: 18px 8px; border-right: 1px solid var(--vscode-panel-border); background: var(--vscode-sideBar-background); }
.personalizations-navigation-title { padding: 4px 10px 14px; font-weight: 600; }
.personalizations-navigation button { display: flex; align-items: center; gap: 9px; padding: 8px 10px; border: 0; border-radius: 4px; font: inherit; color: inherit; background: transparent; cursor: pointer; text-align: left; }
.personalizations-navigation button[aria-current=page] { background: var(--vscode-list-activeSelectionBackground); color: var(--vscode-list-activeSelectionForeground); }
.personalizations-manager-content { min-width: 0; min-height: 0; overflow: auto; padding: 20px 28px; }
.personalizations-manager-content .customizations-tree { overflow: visible; }
.personalizations-manager-content .customizations-section { margin-bottom: 18px; border: 1px solid var(--vscode-panel-border); border-radius: 5px; scroll-margin-top: 10px; }
.personalizations-manager-content .customizations-resumo { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
@media (max-width: 720px) { .customizations-view.personalizations-manager { grid-template-columns: 135px minmax(0, 1fr); } .personalizations-manager-content { padding: 12px; } }
''';p.write_text(s,encoding='utf-8')
p=src/'modules/explorer-search/ui/search/search.css';s=p.read_text(encoding='utf-8')+'''
.search-view-toolbar { display: flex; justify-content: flex-end; gap: 2px; padding: 3px 8px; flex: 0 0 auto; }
.search-view-toolbar button { width: 24px; height: 24px; display: inline-flex; align-items: center; justify-content: center; border: 0; background: transparent; color: inherit; cursor: pointer; }
.search-view-toolbar button:hover { background: var(--vscode-toolbar-hoverBackground); }
.search-view-toolbar button:disabled { opacity: .4; cursor: default; }
''';p.write_text(s,encoding='utf-8')
