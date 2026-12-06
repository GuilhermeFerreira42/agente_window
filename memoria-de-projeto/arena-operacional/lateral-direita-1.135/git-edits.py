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
s=base+'core/git/gitService.ts'
edit(s, 'export interface GitPortLike {', '''export type GitRepositoryAction = 'create' | 'switch' | 'delete' | 'merge' | 'abort-merge' | 'fetch' | 'pull' | 'push';

export interface GitRepositoryDetails {
  branches: string[];
  remotes: string[];
  history: Array<{ oid: string; subject: string }>;
  merging: boolean;
}

export interface GitPortLike {
  repositoryDetails?(root: WorkspaceUri): Promise<GitRepositoryDetails>;
  repositoryAction?(root: WorkspaceUri, action: GitRepositoryAction, target?: string): Promise<void>;''')
edit(s, '  init(): Promise<void>', '''  supportsRepositoryActions(): boolean { return !!this.port.repositoryDetails && !!this.port.repositoryAction; }
  async repositoryDetails(): Promise<GitRepositoryDetails> {
    if (!this.root || !this.port.repositoryDetails) throw new Error('Operações do repositório indisponíveis.');
    return this.port.repositoryDetails(this.root);
  }
  repositoryAction(action: GitRepositoryAction, target?: string): Promise<void> {
    return this.op(async root => {
      if (!this.port.repositoryAction) throw new Error('Operações do repositório indisponíveis.');
      await this.port.repositoryAction(root, action, target);
    });
  }

  init(): Promise<void>''')
s=base+'core/git/browserGitPort.ts'
edit(s, 'import type { GitPortLike,', 'import type { GitRepositoryAction, GitRepositoryDetails, GitPortLike,')
edit(s, '  status(root: WorkspaceUri)', '''  repositoryDetails(root: WorkspaceUri): Promise<GitRepositoryDetails> { return this.post('repository', { root }); }
  repositoryAction(root: WorkspaceUri, action: GitRepositoryAction, target?: string): Promise<void> { return this.post('repository-action', { root, action, target }); }

  status(root: WorkspaceUri)''')
s=base+'server/git/gitHost.ts'
edit(s, "import { readFile } from 'node:fs/promises';", "import { readFile, realpath } from 'node:fs/promises';\nimport { devNull } from 'node:os';\nimport type { GitRepositoryDetails } from '../../core/git/gitService';")
edit(s, "GIT_OPTIONAL_LOCKS: '0', LC_ALL: 'C'", "GIT_OPTIONAL_LOCKS: '0', GIT_TERMINAL_PROMPT: '0', LC_ALL: 'C'")
edit(s, " | 'invalid_message' | ", " | 'invalid_message' | 'invalid_action' | ")
edit(s, '  async init(repo: WorkspaceUri): Promise<void> {', '''  private async verifiedRepository(repo: WorkspaceUri): Promise<string> {
    const cwd = this.repoPath(repo);
    const [root, resolved] = await Promise.all([realpath(this.rootPath), realpath(cwd)]);
    const relative = nodePath.relative(root, resolved);
    if (relative === '..' || relative.startsWith(`..${nodePath.sep}`) || nodePath.isAbsolute(relative)) {
      throw new GitHostError('forbidden_path', 'Repositório fora do workspace.');
    }
    if (!await this.isRepo(repo)) throw new GitHostError('not_a_repo', 'Selecione a raiz do repositório.');
    return resolved;
  }

  async repositoryDetails(repo: WorkspaceUri): Promise<GitRepositoryDetails> {
    const cwd = await this.verifiedRepository(repo);
    const [branches, remotes, head, merging] = await Promise.all([
      this.run(cwd, ['for-each-ref', '--format=%(refname:short)', 'refs/heads/']),
      this.run(cwd, ['remote']),
      this.exec(cwd, ['rev-parse', '--verify', 'HEAD']),
      this.exec(cwd, ['rev-parse', '--verify', 'MERGE_HEAD']),
    ]);
    const log = head.code === 0 ? await this.run(cwd, ['log', '-n', '30', '--format=%H%x00%s']) : '';
    return {
      branches: branches.trim().split(/\\r?\\n/).filter(Boolean),
      remotes: remotes.trim().split(/\\r?\\n/).filter(Boolean),
      history: log.trim().split(/\\r?\\n/).filter(Boolean).map(line => {
        const [oid, subject = ''] = line.split(NUL);
        return { oid, subject };
      }),
      merging: merging.code === 0,
    };
  }

  async repositoryAction(repo: WorkspaceUri, action: unknown, target: unknown): Promise<void> {
    const cwd = await this.verifiedRepository(repo);
    const settings = ['-c', `core.hooksPath=${devNull}`, '-c', 'submodule.recurse=false'];
    if (action === 'abort-merge') {
      await this.run(cwd, [...settings, 'merge', '--abort']);
      return;
    }
    if (typeof target !== 'string' || !target || target.startsWith('-')) {
      throw new GitHostError('invalid_action', 'Selecione uma branch ou um remoto válido.');
    }
    switch (action) {
      case 'create':
      case 'switch':
      case 'delete':
      case 'merge': {
        const checked = await this.exec(cwd, ['check-ref-format', '--branch', target]);
        if (checked.code !== 0 || checked.stdout.trim() !== target) throw new GitHostError('invalid_action', 'Nome de branch inválido.');
        if (action !== 'create') await this.run(cwd, ['show-ref', '--verify', `refs/heads/${target}`]);
        const commands = {
          create: ['branch', '--', target],
          switch: ['switch', '--no-guess', '--', target],
          delete: ['branch', '-d', '--', target],
          merge: ['merge', '--no-edit', '--', `refs/heads/${target}`],
        };
        await this.run(cwd, [...settings, ...commands[action]]);
        return;
      }
      case 'fetch':
      case 'pull':
      case 'push': {
        const names = (await this.run(cwd, ['remote'])).trim().split(/\\r?\\n/);
        if (!names.includes(target)) throw new GitHostError('invalid_action', 'Remoto não configurado.');
        const urls = (await this.run(cwd, ['remote', 'get-url', '--all', ...(action === 'push' ? ['--push'] : []), target])).trim().split(/\\r?\\n/);
        if (!urls.length || urls.some(url => !/^https:\\/\\/[^/@\\s]+(?:\\/|$)/i.test(url))) {
          throw new GitHostError('invalid_action', 'Use um remoto HTTPS configurado sem credenciais na URL.');
        }
        const options = [...settings, '-c', 'protocol.allow=never', '-c', 'protocol.https.allow=always'];
        try {
          if (action === 'fetch') {
            await this.run(cwd, [...options, 'fetch', '--no-recurse-submodules', '--', target]);
          } else {
            const branch = (await this.run(cwd, ['symbolic-ref', '--quiet', 'HEAD'])).trim();
            const command = action === 'pull'
              ? ['pull', '--ff-only', '--no-recurse-submodules', '--', target, branch]
              : ['push', '--recurse-submodules=no', '--', target, `${branch}:${branch}`];
            await this.run(cwd, [...options, ...command]);
          }
        } catch {
          throw new GitHostError('io', 'A operação remota falhou. Confira as permissões, a conectividade e o estado das branches no servidor.');
        }
        return;
      }
      default:
        throw new GitHostError('invalid_action', 'Operação Git desconhecida.');
    }
  }

  async init(repo: WorkspaceUri): Promise<void> {''')
s=base+'server/git/index.ts'
edit(s, "    case 'invalid_message': return 400;", "    case 'invalid_message':\n    case 'invalid_action': return 400;")
edit(s, "          case 'init':", '''          case 'repository':
            sendJson(res, 200, await host.repositoryDetails(repo));
            return true;
          case 'repository-action':
            await host.repositoryAction(repo, body.action, body.target);
            res.statusCode = 204; res.end();
            return true;
          case 'init':''')
