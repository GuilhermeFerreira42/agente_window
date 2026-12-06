from pathlib import Path
r=Path(r'C:\Users\Usuario\Desktop\agente_window\arena\agente_window');src=r/'platform/apps/workbench-v2/src'
p=r/'docs/05 - DECISOES.md';s=p.read_text(encoding='utf-8')+'''\n\n**Complemento D181 antes da alteração da busca central:** o botão nativo de abrir pesquisa no editor deve abrir resultados reais, não reativar o SearchView de demonstração. Reutilizar SearchService e SearchPanel por documento de pesquisa, com consulta independente da lateral, transporte e regras existentes; porta de montagem aditiva, snapshot por sessão e cópia da consulta inicial. Nenhum serviço de FS novo, mock de resultados ou lógica de pesquisa no App. Testar abertura, ocorrência real e navegação ao arquivo, além de conferir que a busca lateral permanece utilizável.\n''';p.write_text(s,encoding='utf-8')
p=src/'bairros/2-inteligencia/casas/personalizacoes/ui/PersonalizacoesView.tsx';s=p.read_text(encoding='utf-8').replace('<button type="button" onClick={() => navigateSection(\'habilidades\')}><Sparkles', '<button type="button" aria-label="Gerenciar habilidades" onClick={() => navigateSection(\'habilidades\')}><Sparkles').replace('<button type="button" onClick={() => navigateSection(\'ferramentas\')}><Wrench','<button type="button" aria-label="Gerenciar ferramentas" onClick={() => navigateSection(\'ferramentas\')}><Wrench');p.write_text(s,encoding='utf-8')
p=src/'modules/explorer-search/ui/search/SearchPanel.tsx';s=p.read_text(encoding='utf-8').replace('  onOpenEditor?: () => void;', "  onOpenEditor?: () => void;\n  storageKey?: string;\n  autoSearch?: boolean;").replace('function loadPersisted():', 'function loadPersisted(storageKey = SEARCH_STORAGE_KEY):').replace('getItem(SEARCH_STORAGE_KEY)','getItem(storageKey)').replace('focusRequest, onOpenMatch, onOpenEditor }: SearchPanelProps)', 'focusRequest, onOpenMatch, onOpenEditor, storageKey = SEARCH_STORAGE_KEY, autoSearch = false }: SearchPanelProps)').replace('useState(() => loadPersisted())','useState(() => loadPersisted(storageKey))').replace('useRef(!persisted || persisted.pattern.length === 0)', 'useRef(autoSearch || !persisted || persisted.pattern.length === 0)').replace('setItem(SEARCH_STORAGE_KEY, JSON.stringify(v))','setItem(storageKey, JSON.stringify(v))').replace('toggles, replaceOpen, detailsOpen]);','toggles, replaceOpen, detailsOpen, storageKey]);');p.write_text(s,encoding='utf-8')
p=src/'modules/explorer-search/contract.ts';s=p.read_text(encoding='utf-8').replace('  unmountSearch(): void;', '''  unmountSearch(): void;
  /** D181: documento de pesquisa real, com consulta independente da lateral. */
  mountSearchEditor?(root: HTMLElement, opts: { sessionId: string; focusRequest: number }): void;
  unmountSearchEditor?(): void;''');p.write_text(s,encoding='utf-8')
p=src/'modules/explorer-search/index.ts';s=p.read_text(encoding='utf-8').replace("import { SearchPanel }", "import { SearchPanel, SEARCH_STORAGE_KEY }");i=s.index('  // 5.3 — Source Control View');s=s[:i]+'''  const searchDocuments = new Map<string, SearchService>();
  const searchDocumentRequests = new Map<string, number>();
  let searchDocumentRoot: Root | null = null;
  let searchDocumentContainer: HTMLElement | null = null;
  const unmountSearchEditor = () => {
    const previous = searchDocumentRoot; searchDocumentRoot = null;
    searchDocumentContainer?.remove(); searchDocumentContainer = null;
    if (previous) setTimeout(() => previous.unmount(), 0);
  };
'''+s[i:]
i=s.index('    mountSearch(root:');s=s[:i]+'''    mountSearchEditor(root, opts): void {
      let service = searchDocuments.get(opts.sessionId);
      if (!service) { service = new SearchService(deps.fs); searchDocuments.set(opts.sessionId, service); }
      const storageKey = `${SEARCH_STORAGE_KEY}.editor.${opts.sessionId}`;
      if (searchDocumentRequests.get(opts.sessionId) !== opts.focusRequest) {
        try { const seed = localStorage.getItem(SEARCH_STORAGE_KEY); if (seed) localStorage.setItem(storageKey, seed); } catch { /* private/quota */ }
        searchDocumentRequests.set(opts.sessionId, opts.focusRequest);
      }
      if (!searchDocumentRoot || searchDocumentContainer?.parentElement !== root) {
        unmountSearchEditor();
        searchDocumentContainer = root.ownerDocument.createElement('div');
        searchDocumentContainer.style.display = 'contents'; root.appendChild(searchDocumentContainer);
        searchDocumentRoot = createRoot(searchDocumentContainer);
      }
      searchDocumentRoot.render(createElement(SearchPanel, { key: `${opts.sessionId}:${opts.focusRequest}`, search: service, root: deps.workspaceRoot, storageKey, autoSearch: true, focusRequest: opts.focusRequest, onOpenMatch }));
    },
    unmountSearchEditor,

'''+s[i:];s=s.replace('      editorListListeners.clear();','      unmountSearchEditor(); for (const document of searchDocuments.values()) document.dispose(); searchDocuments.clear(); searchDocumentRequests.clear();\n      editorListListeners.clear();');p.write_text(s,encoding='utf-8')
p=src/'shell/moduleSlots.tsx';s=p.read_text(encoding='utf-8')+'''
/** D181: uma consulta de pesquisa real por sessão; a lateral conserva sua consulta. */
export function CenterSearchSlot({ module, sessionId, focusRequest }: { module: IExplorerSearchModule; sessionId: string; focusRequest: number }) {
  const host = useRef<HTMLDivElement>(null)
  useEffect(() => { if (host.current) module.mountSearchEditor?.(host.current, { sessionId, focusRequest }) }, [module, sessionId, focusRequest])
  useEffect(() => () => module.unmountSearchEditor?.(), [module])
  return <div ref={host} style={{ display: 'contents' }} data-testid="center-search-slot" />
}
''';p.write_text(s,encoding='utf-8')
p=src/'App.tsx';s=p.read_text(encoding='utf-8');s=s.replace('import { CenterChangesSlot,', 'import { CenterSearchSlot, CenterChangesSlot,') if 'import { CenterChangesSlot,' in s else s
# Import order is intentionally matched to the existing public slot barrel.
if 'import { CenterSearchSlot,' not in s:
 s=s.replace("import { EditorCommandsSlot,", "import { CenterSearchSlot, EditorCommandsSlot,")
if 'import { CenterSearchSlot,' not in s:
 s=s.replace("from './shell/moduleSlots'", "from './shell/moduleSlots'",1)
 lines=s.splitlines();idx=next(i for i,line in enumerate(lines) if "from './shell/moduleSlots'" in line);lines.insert(idx,"import { CenterSearchSlot } from './shell/moduleSlots'");s='\n'.join(lines)+'\n'
s=s.replace("  const executeEditorCommand =", "  const [searchEditorFocus, setSearchEditorFocus] = useState(0)\n  const executeEditorCommand =",1).replace("'search-editor': () => openSearch(),", "'search-editor': () => { setSearchEditorFocus(value => value + 1); openEditorTab('search', { title: 'Search', sessionId: activeSession.id }); revealEditor() },")
s=s.replace('      searchQuery={searchQuery}', '''      searchSlot={explorerModule?.mountSearchEditor ? <CenterSearchSlot module={explorerModule} sessionId={activeSession.id} focusRequest={searchEditorFocus} /> : <div role="status">Pesquisa indisponível neste momento.</div>}
      searchQuery={searchQuery}''',1);p.write_text(s,encoding='utf-8')
