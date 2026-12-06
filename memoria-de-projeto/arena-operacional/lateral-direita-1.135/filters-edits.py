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
s=b+'contract.ts'
edit(s, 'export interface SearchQuery {', 'export interface SearchQuery {\n  useIgnoreFiles?: boolean;')
s=b+'ui/search/SearchPanel.tsx'
edit(s, "      && (last.query.isRegExp", "      && (last.query.useIgnoreFiles !== false) === persisted.useExcludeSettings\n      && (last.query.isRegExp")
edit(s, '    pattern, isCaseSensitive:', '    pattern, useIgnoreFiles: toggles.useExcludeSettings, isCaseSensitive:')
edit(s, '[pattern, toggles.isCaseSensitive,', '[pattern, toggles.useExcludeSettings, toggles.isCaseSensitive,')
edit(s, "title: 'Use Exclude Settings and Ignore Files'", "title: 'Use Git Ignore Files'")
s=b+'server/fs/searchEngine.ts'
edit(s, '  onDirectory?: (uri: WorkspaceUri) => void;', '  onDirectory?: (uri: WorkspaceUri) => void;\n  includeFile?: (relativePath: string) => boolean;')
edit(s, '      if (!fileMatchesQuery(compiled, rel)) continue;', '      if (opts.includeFile?.(rel) === false || !fileMatchesQuery(compiled, rel)) continue;')
s=b+'server/fs/index.ts'
edit(s, "import { ExplorerFsWatcher, type FsChangedBatch } from './watcher';", """import { ExplorerFsWatcher, type FsChangedBatch } from './watcher';
import { nodeGitExec } from '../git/gitHost';""")
edit(s, "            pattern: typeof q.pattern === 'string' ? q.pattern : '',", "            pattern: typeof q.pattern === 'string' ? q.pattern : '',\n            useIgnoreFiles: q.useIgnoreFiles !== false,")
edit(s, "          const gen = runSearch(host.rootPath, root, query, { maxResults: num('maxResults'), maxFiles: num('maxFiles'), signal: ac.signal, onDirectory: uri => watcher.ensureWatch(uri, true) });", '''          const scope = toFsPath(host.rootPath, root);
          const trackedAndVisible = query.useIgnoreFiles
            ? await nodeGitExec(scope, ['ls-files', '--cached', '--others', '--exclude-standard', '-z', '--', '.'])
            : undefined;
          const visibleFiles = trackedAndVisible?.code === 0 ? new Set(trackedAndVisible.stdout.split('\\0')) : undefined;
          const gen = runSearch(host.rootPath, root, query, {
            maxResults: num('maxResults'), maxFiles: num('maxFiles'), signal: ac.signal,
            onDirectory: uri => watcher.ensureWatch(uri, true),
            includeFile: visibleFiles ? path => visibleFiles.has(path) : undefined,
          });''')
s=b+'server/git/gitHost.ts'
edit(s, "GIT_TERMINAL_PROMPT: '0', GIT_LITERAL_PATHSPECS", "GIT_TERMINAL_PROMPT: '0', GCM_INTERACTIVE: 'never', GIT_LITERAL_PATHSPECS")
s=b+'ui/search/SearchResults.tsx'
edit(s, '  }, [focusRequest, rows.length]);', '  }, [focusRequest, rows.length]);')
edit(s, "      if (focusRequest === undefined", "      if (focusRequest === undefined") if False else None
edit(s, "    const el = listRef.current?.querySelector<HTMLElement>('.monaco-list-row.focused');", "    if (!listRef.current?.contains(document.activeElement)) return;\n    const el = listRef.current.querySelector<HTMLElement>('.monaco-list-row.focused');")
