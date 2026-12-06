from pathlib import Path
src = Path('platform/apps/workbench-v2/src/modules/explorer-search/ui/attach/changes')
def edit(name, changes):
    file = src / name
    original = file.read_bytes()
    content = original.decode().replace('\r\n', '\n')
    for old, new in changes:
        assert old in content, (name, old)
        content = content.replace(old, new, 1)
    file.write_bytes(content.replace('\n', '\r\n').encode() if b'\r\n' in original else content.encode())

edit('ChangesList.tsx', [
    ('function makeRows(groups: GitResourceGroup[], loading: boolean)', 'function makeRows(groups: GitResourceGroup[], loading: boolean, showProvider: boolean)'),
    ("const rows: LogicalRow[] = [{ kind: 'provider', key: 'provider', index: 0 }];", "const rows: LogicalRow[] = showProvider ? [{ kind: 'provider', key: 'provider', index: 0 }] : [];"),
    ('state, repoName, onRefresh, onOpen, onAction, onGroupAction }: ChangesListProps', 'state, repoName, onRefresh, onOpen, onAction, onGroupAction, showProvider = true }: ChangesListProps'),
    ('export interface ChangesListProps {', 'export interface ChangesListProps {\n  showProvider?: boolean;'),
    ('makeRows(groups, loading), [groups, loading]', 'makeRows(groups, loading, showProvider), [groups, loading, showProvider]'),
])
edit('ChangesPane.tsx', [
    ("  return (\n    <div ref={paneRef}", '''  const hasRepositoryControls = repositoryControls && state.isRepo && git.supportsRepositoryActions();
  const changes = (
    <>
      <CommitInput ref={inputRef} branch={state.branch} value={message} validation={validation} busy={busy}
        onChange={(v) => { setMessage(v); if (validation) setValidation(null); }} onCommit={onCommitRequest} />
      <ChangesListLazy state={state} repoName={repoName} showProvider={!hasRepositoryControls} onRefresh={() => { void git.refreshNow(); }}
        onOpen={onOpen} onAction={onAction} onGroupAction={onGroupAction} />
    </>
  );

  return (
    <div ref={paneRef}'''),
    ('''      ) : (<>
        <CommitInput ref={inputRef} branch={state.branch} value={message} validation={validation} busy={busy}
          onChange={(v) => { setMessage(v); if (validation) setValidation(null); }} onCommit={onCommitRequest} />
        {repositoryControls && state.isRepo && git.supportsRepositoryActions() && <RepositoryActions git={git} branch={state.branch} />}
        <ChangesListLazy state={state} repoName={repoName} onRefresh={() => { void git.refreshNow(); }} onOpen={onOpen} onAction={onAction} onGroupAction={onGroupAction} />
      </>)}''', '''      ) : hasRepositoryControls ? (
        <RepositoryActions git={git} branch={state.branch} onCommit={onCommitRequest} commitBusy={busy}>{changes}</RepositoryActions>
      ) : changes}'''),
])
edit('RepositoryActions.tsx', [
    ("import { useEffect, useState } from 'react';", "import { useEffect, useRef, useState, type ReactNode } from 'react';"),
    ("export function RepositoryActions({ git, branch }: { git: GitService; branch: string | null }) {", '''export function RepositoryActions({ git, branch, onCommit, commitBusy, children }: {
  git: GitService; branch: string | null; onCommit: () => void; commitBusy: boolean; children: ReactNode;
}) {
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [changesOpen, setChangesOpen] = useState(true);
  const [historyOpen, setHistoryOpen] = useState(true);'''),
    ('''  useEffect(() => {
    if (!open) return;''', '''  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || confirm) return;
      setOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('keydown', escape);
    };
  }, [open, confirm]);

  useEffect(() => {
    if (!open && !historyOpen) return;'''),
    ('}, [branch, git, open, revision]);', '''}, [branch, git, open, historyOpen, revision]);

  const refresh = () => {
    setError('');
    setRevision(value => value + 1);
    void git.refreshNow();
  };'''),
    ('''    <details className="scm-repository-actions" open={open} onToggle={event => setOpen(event.currentTarget.open)}>
      <summary>Repository Actions{branch && <> · {branch}</>}</summary>
      {open && <>''', '''    <>
      <div className="scm-section-header">
        <button type="button" className="scm-section-toggle" aria-expanded={changesOpen} onClick={() => setChangesOpen(value => !value)}>
          <span className={`codicon codicon-chevron-${changesOpen ? 'down' : 'right'}`} />Changes
        </button>
        <button type="button" className="scm-toolbar-button codicon codicon-check" title="Commit" aria-label="Commit changes" disabled={commitBusy} onClick={onCommit} />
        <button type="button" className="scm-toolbar-button codicon codicon-refresh" title="Refresh" aria-label="Refresh Source Control" onClick={refresh} />
        <div ref={menuRef} className="scm-repository-menu">
          <button ref={triggerRef} type="button" className="scm-toolbar-button codicon codicon-ellipsis" title="Repository Actions"
            aria-label="Repository Actions" aria-expanded={open} onClick={() => setOpen(value => !value)} />
          {open && <div className="scm-repository-actions" role="region" aria-label="Git operations">'''),
    ('''          <details>
            <summary>History</summary>
            <ol>{details.history.map(commit => <li key={commit.oid} title={commit.oid}><code>{commit.oid.slice(0, 7)}</code> {commit.subject}</li>)}</ol>
          </details>
          <button type="button" disabled={busy} onClick={() => { setError(''); setRevision(value => value + 1); }}>Refresh Repository</button>
        </>}
      </>}''', '''        </>}
          </div>}
        </div>
      </div>
      <div className="scm-changes-body" hidden={!changesOpen}>{children}</div>
      <section className="scm-history" aria-label="Repository History">
        <div className="scm-section-header">
          <button type="button" className="scm-section-toggle" aria-expanded={historyOpen} onClick={() => setHistoryOpen(value => !value)}>
            <span className={`codicon codicon-chevron-${historyOpen ? 'down' : 'right'}`} />History
          </button>
          {branch && <span className="scm-history-branch" title={branch}>{branch}</span>}
          <button type="button" className="scm-toolbar-button codicon codicon-refresh" title="Refresh History" aria-label="Refresh History" onClick={refresh} />
        </div>
        {historyOpen && <div className="scm-history-body">
          {error && <p role="alert">{error}</p>}
          {details && (details.history.length ? <ol>{details.history.map(commit => (
            <li key={commit.oid} title={`${commit.subject} (\${commit.oid})`}>
              <span className="scm-history-marker" aria-hidden="true" /><span className="scm-history-subject">{commit.subject}</span>
              <code>{commit.oid.slice(0, 7)}</code>
            </li>
          ))}</ol> : <p>No commits yet.</p>)}
        </div>}
      </section>'''.replace('\\${commit.oid}', '${commit.oid}')),
    ('    </details>\n  );', '    </>\n  );'),
])
