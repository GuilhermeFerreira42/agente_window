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
p=Path(b+'core/search/searchService.ts')
s=p.read_bytes()
assert s.count(b'content: r.content, atomic: true') == 2
p.write_bytes(s.replace(b'content: r.content, atomic: true', b'content: r.content, atomic: true, expectedContent: content'))
edit(b+'contract.ts', 'content: string; atomic: true }): Promise<void>;', 'content: string; atomic: true; expectedContent?: string }): Promise<void>;')
edit(b+'core/fs/browserFsPort.ts', '''content: string; atomic: true }): Promise<void> {
    return this.post('/fs/write', { uri: input.uri, content: input.content });''', '''content: string; atomic: true; expectedContent?: string }): Promise<void> {
    return this.post('/fs/write', { uri: input.uri, content: input.content, expectedContent: input.expectedContent });''')
s=b+'server/fs/fsHost.ts'
edit(s, '  readdir,\n  rename,', '  readdir,\n  realpath,\n  rename,')
edit(s, "| 'file_not_found' | 'io';", "| 'file_not_found' | 'file_changed' | 'io';")
edit(s, 'writeFileAtomic(uri: WorkspaceUri, content: string)', 'writeFileAtomic(uri: WorkspaceUri, content: string, expectedContent?: string)')
edit(s, '''      try {
        await nodeWriteFile(tmpPath, content, { encoding: 'utf-8', flag: 'w' });
        await rename(tmpPath, finalPath);''', '''      try {
        if (expectedContent !== undefined) {
          const [root, target] = await Promise.all([realpath(this.rootPath), realpath(finalPath)]);
          const relative = nodePath.relative(root, target);
          if (relative === '..' || relative.startsWith(`..${nodePath.sep}`) || nodePath.isAbsolute(relative)) {
            throw new FsHostError('forbidden_path', 'Arquivo fora do workspace.');
          }
        }
        await nodeWriteFile(tmpPath, content, { encoding: 'utf-8', flag: 'w' });
        if (expectedContent !== undefined && await nodeReadFile(finalPath, 'utf-8') !== expectedContent) {
          throw new FsHostError('file_changed', 'O arquivo mudou no disco. Atualize a pesquisa antes de substituir.');
        }
        await rename(tmpPath, finalPath);''')
s=b+'server/fs/index.ts'
edit(s, "    case 'file_exists':\n      return 409;", "    case 'file_exists':\n    case 'file_changed':\n      return 409;")
edit(s, "await host.writeFileAtomic(needUri(), String(body.content ?? ''));", "await host.writeFileAtomic(needUri(), String(body.content ?? ''), typeof body.expectedContent === 'string' ? body.expectedContent : undefined);")
s=b+'server/git/gitHost.ts'
edit(s, "GIT_TERMINAL_PROMPT: '0', LC_ALL:", "GIT_TERMINAL_PROMPT: '0', GIT_LITERAL_PATHSPECS: '1', LC_ALL:")
edit(s, 'line.split(String.fromCharCode(0))', "line.split('\\0')")
