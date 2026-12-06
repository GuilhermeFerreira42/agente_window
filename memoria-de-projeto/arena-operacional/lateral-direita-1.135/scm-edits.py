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
s=b+'index.ts'
edit(s, '  const offSearch = searchService.onEvent((e) => events.fire(e));\n', '')
edit(s, '  const searchService = new SearchService(deps.fs, searchOptions);', '  const searchService = new SearchService(deps.fs, searchOptions);\n  const offSearch = searchService.onEvent((e) => events.fire(e));')
edit(s, 'new GitService(new BrowserGitPort())', '''new GitService(new BrowserGitPort(), {
    canChangeWorktree: uris => uris ? !uris.some(uri => editorService.hasDirtyUri(uri)) : !editorService.hasAnyDirty(),
  })''')
edit(s, 'git: gitService, root: deps.workspaceRoot,', 'git: gitService, root: deps.workspaceRoot, repositoryControls: true,')
s=b+'core/editor/editorService.ts'
edit(s, '  hasDirtyUri(uri:', '''  hasAnyDirty(): boolean {
    return Array.from(this.groups.values()).some(group => group.tabs.some(tab => tab.dirty));
  }

  hasDirtyUri(uri:''')
s=b+'core/git/gitService.ts'
edit(s, '  debounceMs?: number;', '  debounceMs?: number;\n  canChangeWorktree?: (uris?: readonly WorkspaceUri[]) => boolean;')
edit(s, 'opts: GitServiceOptions = {})', 'private readonly opts: GitServiceOptions = {})')
edit(s, '      await this.port.repositoryAction(root, action, target);', '''      if (action === 'switch' || action === 'merge' || action === 'abort-merge' || action === 'pull') this.assertWorktreeSafe();
      await this.port.repositoryAction(root, action, target);''')
edit(s, '  discard(uris: WorkspaceUri[]): Promise<void> { return this.op((r) => this.port.discard(r, uris)); }', '''  private assertWorktreeSafe(uris?: readonly WorkspaceUri[]): void {
    if (this.opts.canChangeWorktree?.(uris) === false) {
      throw new Error('Salve ou descarte as alterações abertas no editor antes de modificar a árvore de trabalho pelo Git.');
    }
  }

  discard(uris: WorkspaceUri[]): Promise<void> {
    return this.op((r) => {
      this.assertWorktreeSafe(uris);
      return this.port.discard(r, uris);
    });
  }''')
s=b+'ui/attach/changes/ChangesPane.tsx'
edit(s, "import { CHANGES_STRINGS } from './changesStrings';", "import { CHANGES_STRINGS } from './changesStrings';\nimport { RepositoryActions } from './RepositoryActions';")
edit(s, '  root: WorkspaceUri;', '  root: WorkspaceUri;\n  repositoryControls?: boolean;')
edit(s, 'function ChangesPane({ git, root, onOpenFile, onOpenDiff }', 'function ChangesPane({ git, root, repositoryControls, onOpenFile, onOpenDiff }')
edit(s, '  const [state, setState]', '''  const paneRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!repositoryControls) return;
    // O watcher do Explorer ignora .git. Atualiza o índice quando a view está visível.
    const timer = window.setInterval(() => {
      if (!document.hidden && paneRef.current?.getClientRects().length && !git.getState().loading) void git.refreshNow();
    }, 5000);
    return () => window.clearInterval(timer);
  }, [git, repositoryControls]);
  const [state, setState]''')
edit(s, '<div className="scm-view show-file-icons"', '<div ref={paneRef} className="scm-view show-file-icons"')
edit(s, '        <ChangesListLazy state=', '        {repositoryControls && state.isRepo && git.supportsRepositoryActions() && <RepositoryActions git={git} branch={state.branch} />}\n        <ChangesListLazy state=')
