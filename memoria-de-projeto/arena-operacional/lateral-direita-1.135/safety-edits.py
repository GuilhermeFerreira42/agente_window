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
s=b+'server/fs/index.ts'
edit(s, "import { createReadStream } from 'node:fs';", "import { createReadStream } from 'node:fs';\nimport { realpath } from 'node:fs/promises';\nimport { isAbsolute, relative, sep } from 'node:path';")
edit(s, '  toWorkspaceUri,', '  toFsPath,\n  toWorkspaceUri,')
edit(s, '          const scope = toFsPath(host.rootPath, root);', '''          const [workspace, scope] = await Promise.all([realpath(host.rootPath), realpath(toFsPath(host.rootPath, root))]);
          const scopeRelative = relative(workspace, scope);
          if (scopeRelative === '..' || scopeRelative.startsWith(`..${sep}`) || isAbsolute(scopeRelative)) {
            throw new FsHostError('forbidden_path', 'Escopo de pesquisa fora do workspace.');
          }''')
edit(b+'server/fs/fsHost.ts', 'export function mapNodeError(e: unknown, uri: WorkspaceUri): FsHostError {', 'export function mapNodeError(e: unknown, uri: WorkspaceUri): FsHostError {\n  if (e instanceof FsHostError) return e;')
s=b+'server/git/gitHost.ts'
edit(s, 'async repositoryAction(repo: WorkspaceUri, action: unknown, target: unknown)', 'async repositoryAction(repo: WorkspaceUri, action: unknown, target: unknown, expectedBranch: unknown)')
edit(s, '''        if (!urls.length || urls.some(url => !/^https:\\/\\/[^/@\\s]+(?:\\/|$)/i.test(url))) {''', '''        if (!urls.length || urls.some(value => {
          try {
            const url = new URL(value);
            return url.protocol !== 'https:' || !url.hostname || !!(url.username || url.password || url.search || url.hash);
          } catch {
            return true;
          }
        })) {''')
edit(s, "        try {\n          if (action === 'fetch')", """        const branch = action === 'fetch' ? null : (await this.run(cwd, ['symbolic-ref', '--quiet', 'HEAD'])).trim();
        if (branch && branch !== `refs/heads/${expectedBranch}`) {
          throw new GitHostError('invalid_action', 'A branch ativa mudou. Confira o estado antes de repetir a operação.');
        }
        try {
          if (action === 'fetch')""")
edit(s, "            const branch = (await this.run(cwd, ['symbolic-ref', '--quiet', 'HEAD'])).trim();\n", '')
edit(s, "if (action === 'fetch') {\n            await", "if (!branch) {\n            await")
edit(b+'server/git/index.ts', 'body.action, body.target)', 'body.action, body.target, body.expectedBranch)')
s=b+'core/git/gitService.ts'
edit(s, 'repositoryAction?(root: WorkspaceUri, action: GitRepositoryAction, target?: string)', 'repositoryAction?(root: WorkspaceUri, action: GitRepositoryAction, target?: string, expectedBranch?: string)')
edit(s, '  repositoryAction(action: GitRepositoryAction, target?: string)', '  repositoryAction(action: GitRepositoryAction, target?: string, expectedBranch?: string)')
edit(s, 'await this.port.repositoryAction(root, action, target);', 'await this.port.repositoryAction(root, action, target, expectedBranch);')
s=b+'core/git/browserGitPort.ts'
edit(s, 'action: GitRepositoryAction, target?: string): Promise<void> { return this.post(\'repository-action\', { root, action, target }); }', "action: GitRepositoryAction, target?: string, expectedBranch?: string): Promise<void> { return this.post('repository-action', { root, action, target, expectedBranch }); }")
s=b+'ui/attach/changes/RepositoryActions.tsx'
edit(s, 'target?: string; message:', 'target?: string; expectedBranch?: string; message:')
edit(s, 'const run = async (action: GitRepositoryAction, target?: string)', 'const run = async (action: GitRepositoryAction, target?: string, expectedBranch?: string)')
edit(s, 'await git.repositoryAction(action, target);', 'await git.repositoryAction(action, target, expectedBranch);')
edit(s, "run('pull', selectedRemote)", "run('pull', selectedRemote, branch ?? undefined)")
edit(s, "action: 'push', target: selectedRemote, message:", "action: 'push', target: selectedRemote, expectedBranch: branch ?? undefined, message:")
edit(s, 'run(confirm.action, confirm.target)', 'run(confirm.action, confirm.target, confirm.expectedBranch)')
