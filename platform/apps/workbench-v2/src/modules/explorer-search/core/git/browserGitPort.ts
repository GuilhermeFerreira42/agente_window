// ============================================================================
// modules/explorer-search/core/git/browserGitPort.ts — GitPortLike via fetch.
// 4.7-b c1: fala com /git/* do Single Port (04_21 §4). Erros carregam `code`.
// PURO (FT-07): só globals web.
// ============================================================================
import type { WorkspaceUri } from '../../contract';
import type { GitCommitChanges, GitRepositoryAction, GitRepositoryDetails, GitPortLike, GitShowRef, GitStatus } from './gitService';

export class BrowserGitError extends Error {
  constructor(readonly code: string, message: string, readonly status: number) {
    super(message);
    this.name = 'BrowserGitError';
  }
}

export class BrowserGitPort implements GitPortLike {
  constructor(private readonly base?: string) {}

  private async post<T>(op: string, body: Record<string, unknown>): Promise<T> {
    if (!this.base) throw new BrowserGitError('git_unavailable', 'Git não está disponível para este contexto.', 403)
    const base = this.base.replace(/\/+$/, '')
    const url = base === '/git' ? `/git/${op}` : `${base}/git/${op}`
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      let code = 'io';
      let message = res.statusText;
      try {
        const data = (await res.json()) as { code?: string; message?: string };
        code = data.code ?? code;
        message = data.message ?? message;
      } catch { /* corpo não-JSON */ }
      throw new BrowserGitError(code, message, res.status);
    }
    const text = await res.text();
    return (text.length > 0 ? JSON.parse(text) : undefined) as T;
  }

  async repositoryDetails(_root: WorkspaceUri): Promise<GitRepositoryDetails> { if (!this.base) throw new BrowserGitError('git_unavailable', 'Git não está disponível para este contexto.', 403); return this.post('repository', { root: _root }); }
  commitChanges(_root: WorkspaceUri, _oid: string): Promise<GitCommitChanges> { if (!this.base) throw new BrowserGitError('git_unavailable', 'Git não está disponível para este contexto.', 403); return this.post('commit-changes', { root: _root, oid: _oid }); }
  async repositoryAction(_root: WorkspaceUri, _action: GitRepositoryAction, _target?: string, _expectedBranch?: string): Promise<void> { if (!this.base) throw new BrowserGitError('git_unavailable', 'Git não está disponível para este contexto.', 403); return this.post('repository-action', { root: _root, action: _action, target: _target, expectedBranch: _expectedBranch }); }

  async status(_root: WorkspaceUri): Promise<GitStatus> { if (!this.base) return { isRepo: false, branch: null, entries: [] }; return this.post('status', { root: _root }); }
  async init(_root: WorkspaceUri): Promise<void> { if (!this.base) throw new BrowserGitError('git_unavailable', 'Git não está disponível para este contexto.', 403); return this.post('init', { root: _root }); }
  async stage(_root: WorkspaceUri, _uris: WorkspaceUri[]): Promise<void> { if (!this.base) throw new BrowserGitError('git_unavailable', 'Git não está disponível para este contexto.', 403); return this.post('stage', { root: _root, uris: _uris }); }
  async unstage(_root: WorkspaceUri, _uris: WorkspaceUri[]): Promise<void> { if (!this.base) throw new BrowserGitError('git_unavailable', 'Git não está disponível para este contexto.', 403); return this.post('unstage', { root: _root, uris: _uris }); }
  async discard(_root: WorkspaceUri, _uris: WorkspaceUri[]): Promise<void> { if (!this.base) throw new BrowserGitError('git_unavailable', 'Git não está disponível para este contexto.', 403); return this.post('discard', { root: _root, uris: _uris }); }
  async commit(_root: WorkspaceUri, _message: string): Promise<{ oid: string }> { if (!this.base) throw new BrowserGitError('git_unavailable', 'Git não está disponível para este contexto.', 403); return this.post('commit', { root: _root, message: _message }); }
  async show(root: WorkspaceUri, uri: WorkspaceUri, ref: GitShowRef): Promise<string> { if (!this.base) throw new BrowserGitError('git_unavailable', 'Git não está disponível para este contexto.', 403); return (await this.post<{ content: string }>('show', { root, uri, ref })).content ?? ''; }
}
