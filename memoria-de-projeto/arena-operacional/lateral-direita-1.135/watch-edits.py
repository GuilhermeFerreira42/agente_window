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
s=b+'core/watchClient.ts'
edit(s, "  type: 'fs.changed';", "  type: 'fs.changed';\n  reconnected?: true;")
edit(s, '  private reconnectAttempts = 0;', '  private reconnectAttempts = 0;\n  private hasConnected = false;')
edit(s, "    socket.addEventListener('open', () => {\n      this.openFlag", "    socket.addEventListener('open', () => {\n      if (this.socket !== socket || this.disposed) return;\n      this.openFlag")
edit(s, '      for (const ready of this.readyListeners.splice(0)) ready();', '''      if (this.hasConnected) {
        for (const cb of [...this.listeners]) cb({ type: 'fs.changed', changes: [], reconnected: true });
      }
      this.hasConnected = true;
      for (const ready of this.readyListeners.splice(0)) ready();''')
edit(s, "    socket.addEventListener('message', (arg) => {\n      try", "    socket.addEventListener('message', (arg) => {\n      if (this.socket !== socket || this.disposed) return;\n      try")
edit(s, '    const handleDown = () => {\n      this.openFlag', '    const handleDown = () => {\n      if (this.socket !== socket || this.disposed) return;\n      this.openFlag')
edit(b+'contract.ts', "onEvent(cb: (e: { type: 'fs.changed'; changes:", "onEvent(cb: (e: { type: 'fs.changed'; reconnected?: true; changes:")
s=b+'index.ts'
edit(s, '    const dirs = new Set<WorkspaceUri>();\n    for (const change', '''    const dirs = new Set<WorkspaceUri>();
    if (e.reconnected) {
      dirs.add(deps.workspaceRoot);
      for (const { item } of service.getVisibleRows()) {
        if (item.isDirectory && service.isExpandedUri(item.resource)) dirs.add(item.resource);
      }
    }
    for (const change''')
s=b+'server/fs/searchEngine.ts'
edit(s, '  signal?: AbortSignal;', '  signal?: AbortSignal;\n  onDirectory?: (uri: WorkspaceUri) => void;')
edit(s, '    dirents.sort((a, b)', '    opts.onDirectory?.(toWorkspaceUri(rootPath, dir));\n    dirents.sort((a, b)')
s=b+'server/fs/index.ts'
edit(s, "maxFiles: num('maxFiles'), signal: ac.signal });", "maxFiles: num('maxFiles'), signal: ac.signal, onDirectory: uri => watcher.ensureWatch(uri, true) });")
s=b+'server/fs/watcher.ts'
edit(s, '  private dirInodes = new Map', '  private readonly searchDirectories = new Set<string>();\n  private dirInodes = new Map')
edit(s, '  ensureWatch(uri: WorkspaceUri): void {', '  ensureWatch(uri: WorkspaceUri, fromSearch = false): void {')
edit(s, '      stat = fs.statSync(fsPath);', '      if (!this.isInside(fs.realpathSync(fsPath))) return;\n      stat = fs.statSync(fsPath);')
edit(s, '    this.watchDir(fsPath, stat.ino);', '''    if (!fromSearch) {
      this.searchDirectories.delete(fsPath);
      if (!this.dirWatchers.has(fsPath) && this.dirWatchers.size >= this.maxWatchers) {
        const searchDirectory = this.searchDirectories.values().next().value;
        if (searchDirectory) this.dropDirWatcher(searchDirectory);
      }
    }
    const alreadyObserved = this.dirWatchers.has(fsPath);
    this.watchDir(fsPath, stat.ino);
    if (fromSearch && !alreadyObserved && this.dirWatchers.has(fsPath)) this.searchDirectories.add(fsPath);''')
edit(s, '    this.dirWatchers.delete(fsPath);', '    this.dirWatchers.delete(fsPath);\n    this.searchDirectories.delete(fsPath);')
edit(s, '    this.dirWatchers.clear();', '    this.dirWatchers.clear();\n    this.searchDirectories.clear();')
edit(s, '      this.dirWatchers.delete(fsDirPath);', '      this.dirWatchers.delete(fsDirPath);\n      this.searchDirectories.delete(fsDirPath);')
