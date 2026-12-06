from pathlib import Path

def edit(path, old, new):
    file = Path(path)
    source = file.read_bytes()
    ending = '\r\n' if b'\r\n' in source else '\n'
    old = old.replace('\n', ending).encode()
    new = new.replace('\n', ending).encode()
    assert source.count(old) == 1, (path, old)
    file.write_bytes(source.replace(old, new))

s='src/App.tsx'
edit(s, '    let mountedModule: IExplorerSearchModule | undefined', '    let mountedModule: IExplorerSearchModule | undefined\n    let watchClient: ExplorerFsWatchClient | undefined')
edit(s, '        const fs = new BrowserFsPort({ watchClient: new ExplorerFsWatchClient({}) })', '''        if (cancelled) return
        watchClient = new ExplorerFsWatchClient({})
        const fs = new BrowserFsPort({ watchClient })''')
edit(s, '      mountedModule?.dispose()\n    }\n  }, [explorerWorkspacePath])', '      mountedModule?.dispose()\n      watchClient?.dispose()\n    }\n  }, [explorerWorkspacePath])')
s='src/shell/layoutState.ts'
edit(s, '''  const state = useMemo(() => workspace
    ? { ...stored, sideBarWidth: Object.prototype.hasOwnProperty.call(stored.sideBarWidthsByWorkspace ?? {}, workspace) ? stored.sideBarWidthsByWorkspace?.[workspace] ?? null : null }
    : stored, [stored, workspace])''', '''  useEffect(() => {
    if (!workspace) return
    setState(current => current.sideBarWidthsByWorkspace || current.sideBarWidth === null
      ? current
      : { ...current, sideBarWidthsByWorkspace: { [workspace]: current.sideBarWidth } })
  }, [workspace])
  const state = useMemo(() => {
    const widths = stored.sideBarWidthsByWorkspace
    if (!workspace || !widths) return stored
    const sideBarWidth = Object.prototype.hasOwnProperty.call(widths, workspace) ? widths[workspace] : null
    return { ...stored, sideBarWidth }
  }, [stored, workspace])''')
