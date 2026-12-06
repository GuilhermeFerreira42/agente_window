from pathlib import Path

def edit(path, old, new):
    file = Path(path)
    source = file.read_bytes()
    ending = '\r\n' if b'\r\n' in source else '\n'
    old = old.replace('\n', ending).encode()
    new = new.replace('\n', ending).encode()
    assert source.count(old) == 1, (path, old)
    file.write_bytes(source.replace(old, new))

base='src/modules/explorer-search/'
edit(base+'contract.ts', "truncated: boolean }\n  | { type: 'search.cancelled'", "truncated: boolean; background?: true }\n  | { type: 'search.cancelled'")
edit(base+'contract.ts', 'export interface SearchReplaceSummary { files: number; replacements: number; }', 'export interface SearchReplaceSummary { files: number; replacements: number; failures?: Array<{ uri: WorkspaceUri; message: string }>; missed?: number; }')
s=base+'core/search/searchService.ts'
edit(s, '  transport?: SearchTransportLike;', '  transport?: SearchTransportLike;\n  canReplace?: (uri: WorkspaceUri) => boolean;')
edit(s, '  private pending:', '  private refreshQueued = false;\n  private pending:')
edit(s, 'opts: SearchServiceOptions = {})', 'private readonly opts: SearchServiceOptions = {})')
edit(s, '  cancelPending(): void {\n    if', '  cancelPending(): void {\n    this.refreshQueued = false;\n    if')
edit(s, '  query(input:', '''  refresh(): void {
    if (this.pending) {
      this.refreshQueued = this.pending.timer === null;
      return;
    }
    if (this.lastResult) this.query(this.lastResult, true);
  }

  private assertReplaceAllowed(uri: WorkspaceUri): void {
    if (this.opts.canReplace?.(uri) === false) {
      throw new Error('O arquivo tem alterações não salvas no editor. Salve ou descarte o rascunho antes de substituir.');
    }
  }

  query(input:''')
edit(s, '}) => void }): SearchHandle {', '}) => void }, background = false): SearchHandle {')
edit(s, "      this.events.fire({ type: 'search.started', id });", "      if (!background) this.events.fire({ type: 'search.started', id });")
edit(s, "this.events.fire({ type: 'search.finished', id, matches: r.matches, fileCount: r.fileCount, truncated: r.truncated });", "this.events.fire({ type: 'search.finished', id, matches: r.matches, fileCount: r.fileCount, truncated: r.truncated, ...(background ? { background: true } : {}) });")
edit(s, '        if (this.pending === entry) this.pending = null;', '''        if (this.pending === entry) {
          this.pending = null;
          if (this.refreshQueued) {
            this.refreshQueued = false;
            this.refresh();
          }
        }''')
for marker in ['const r = replaceInContent', 'const r = replaceMatchesInContent']:
    edit(s, '        const { content } = await this.fs.readFile({ uri });\n        '+marker, '        this.assertReplaceAllowed(uri);\n        const { content } = await this.fs.readFile({ uri });\n        this.assertReplaceAllowed(uri);\n        '+marker)
e=base+'core/editor/editorService.ts'
edit(e, '  hasDirty(sessionId: string)', '''  hasDirtyUri(uri: WorkspaceUri): boolean {
    return Array.from(this.groups.values()).some(group => group.tabs.some(tab => tab.uri === uri && tab.dirty));
  }

  hasDirty(sessionId: string)''')
i=base+'index.ts'
edit(i, '  const searchService = new SearchService(deps.fs);', '''  const searchOptions = { canReplace: (uri: WorkspaceUri) => !editorService.hasDirtyUri(uri) };
  const searchService = new SearchService(deps.fs, searchOptions);''')
edit(i, 'new SearchService(deps.fs); searchDocuments', 'new SearchService(deps.fs, searchOptions); searchDocuments')
edit(i, '    if (gitService.getRoot()) gitService.handleFsChanged();', '''    if (gitService.getRoot()) gitService.handleFsChanged();
    searchService.refresh();
    for (const document of searchDocuments.values()) document.refresh();''')
u=base+'ui/search/SearchPanel.tsx'
edit(u, '    else if (e.type === \'search.finished\') { setState({ matches: e.matches, fileCount: e.fileCount, truncated: e.truncated, status: \'done\' }); setDismissed(new Set()); setNotice(null); }', '''    else if (e.type === 'search.finished') {
      setState({ matches: e.matches, fileCount: e.fileCount, truncated: e.truncated, status: 'done' });
      if (!e.background) { setDismissed(new Set()); setNotice(null); }
    }''')
edit(u, '''      await search.replaceMatches({ query, replacement, matches: ms, preserveCase: toggles.preserveCase });
      drop(ms);''', '''      const result = await search.replaceMatches({ query, replacement, matches: ms, preserveCase: toggles.preserveCase });
      const failed = new Set(result.failures?.map(failure => failure.uri));
      if (!result.missed) drop(ms.filter(match => !failed.has(match.uri)));
      if (result.failures?.length || result.missed) {
        setNotice([...result.failures?.map(failure => failure.message) ?? [], ...(result.missed ? ['O conteúdo mudou desde a busca. Confira os resultados novamente.'] : [])].join(' '));
      }''')
edit(u, 'const doIt = dismissed.size === 0 || !search.replaceMatches', 'const doIt = !search.replaceMatches')
edit(u, '''          setNotice(replaceDoneMessage(r.replacements, r.files, rep));
          setState''', '''          const summary = replaceDoneMessage(r.replacements, r.files, rep);
          if (r.failures?.length || r.missed) {
            const details = r.failures?.map(failure => failure.message).join(' ') ?? '';
            setNotice(`${summary} ${details} ${r.missed ? 'Alguns resultados mudaram desde a busca.' : ''}`.trim());
            return;
          }
          setNotice(summary);
          setState''')
edit(u, 'replacement, dismissed.size, search, root, query', 'replacement, search, root, query')
edit(u, '        <SearchResults\n', '        <SearchResults\n          key={JSON.stringify(query)}\n')
edit(base+'ui/search/SearchResults.tsx', '''  // nova busca → estado de colapso zera (o modelo é recriado no upstream); o
''', '')
