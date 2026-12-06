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
s=b+'server/git/gitHost.ts'
edit(s, "import { readFile, realpath }", "import { lstat, readFile, readlink, realpath }")
edit(s, "this.readWorktree = options.readWorktree ?? ((abs) => readFile(abs, 'utf8'));", '''this.readWorktree = options.readWorktree ?? (async abs => {
      await this.assertWorkspacePath(nodePath.dirname(abs));
      if ((await lstat(abs)).isSymbolicLink()) return readlink(abs);
      return readFile(await this.assertWorkspacePath(abs), 'utf8');
    });''')
edit(s, '''  private async verifiedRepository(repo: WorkspaceUri): Promise<string> {
    const cwd = this.repoPath(repo);
    const [root, resolved] = await Promise.all([realpath(this.rootPath), realpath(cwd)]);''', '''  private async assertWorkspacePath(candidate: string): Promise<string> {
    const [root, resolved] = await Promise.all([realpath(this.rootPath), realpath(candidate)]);''')
edit(s, '''      throw new GitHostError('forbidden_path', 'Repositório fora do workspace.');
    }
    if (!await this.isRepo(repo)) throw new GitHostError('not_a_repo', 'Selecione a raiz do repositório.');
    return resolved;
  }

  async repositoryDetails''', '''      throw new GitHostError('forbidden_path', 'Caminho Git fora do workspace.');
    }
    return resolved;
  }

  validateRepositoryPath(repo: WorkspaceUri): Promise<string> {
    return this.assertWorkspacePath(this.repoPath(repo));
  }

  private async verifiedRepository(repo: WorkspaceUri): Promise<string> {
    const resolved = await this.validateRepositoryPath(repo);
    if (!await this.isRepo(repo)) throw new GitHostError('not_a_repo', 'Selecione a raiz do repositório.');
    return resolved;
  }

  async repositoryDetails''')
edit(s, "      catch { return { content: '' }; }", "      catch (error) { if (error instanceof GitHostError) throw error; return { content: '' }; }")
edit(b+'server/git/index.ts', '        const repo = root as WorkspaceUri;\n        switch', '        const repo = root as WorkspaceUri;\n        await host.validateRepositoryPath(repo);\n        switch')
s=b+'ui/explorer.css'
edit(s, '.explorer-title-action:hover { background: var(--vscode-toolbar-hoverBackground); }', '''.explorer-title-action:hover { background: var(--vscode-toolbar-hoverBackground); }
.part.sidebar .explorer-viewlet .monaco-pane-view {
  box-sizing: border-box;
  padding-inline: var(--vscode-spacing-size80, 8px) var(--vscode-spacing-size40, 4px);
}
.part.sidebar .explorer-viewlet .monaco-pane-view .pane > .pane-header { background: transparent; }
.part.sidebar .explorer-viewlet .monaco-list-row,
.part.sidebar .search-view .monaco-list-row,
.part.sidebar .scm-view .monaco-list-row {
  border-radius: var(--vscode-cornerRadius-small, 4px);
}''')
