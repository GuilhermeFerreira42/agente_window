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
edit(b+'core/constants.ts', 'export const SEARCH_MAX_FILE_BYTES', "export const SEARCH_STORAGE_KEY = 'explorer-search.search.v1';\nexport const SEARCH_MAX_FILE_BYTES")
edit(b+'index.ts', "import { SearchPanel, SEARCH_STORAGE_KEY } from './ui/search/SearchPanel';", "import { SearchPanel } from './ui/search/SearchPanel';\nimport { SEARCH_STORAGE_KEY } from './core/constants';")
edit(b+'index.ts', 'localStorage.getItem(SEARCH_STORAGE_KEY); if (seed)', 'localStorage.getItem(sidebarSearchStorage); if (seed)')
edit(b+'ui/search/SearchPanel.tsx', "export const SEARCH_STORAGE_KEY = 'explorer-search.search.v1';", "export { SEARCH_STORAGE_KEY } from '../../core/constants';")
edit(b+'ui/search/SearchPanel.tsx', "import { compileSearchQuery }", "import { SEARCH_STORAGE_KEY } from '../../core/constants';\nimport { compileSearchQuery }")
edit(b+'__tests__/watchClient.test.ts', """    s4.fire('open');
    s4.fire('message', { data: 'not-json{' });
    s4.fire('message', { data: JSON.stringify({ op: 'watched' }) });
    expect(events).toEqual([]);""", """    s4.fire('open');
    expect(events).toEqual([{ type: 'fs.changed', changes: [], reconnected: true }]);
    s4.fire('message', { data: 'not-json{' });
    s4.fire('message', { data: JSON.stringify({ op: 'watched' }) });
    expect(events).toHaveLength(1);""")
s=b+'ui/attach/diff/DiffPane.tsx'
edit(s, '  const [ready, setReady] = useState(false);', '  const [ready, setReady] = useState(false);\n  const [sideBySide, setSideBySide] = useState(true);')
edit(s, '    let disposed = false;', '    let disposed = false;\n    let themeObserver: MutationObserver | undefined;')
edit(s, '      const mo = new MutationObserver', '      themeObserver = new MutationObserver')
edit(s, '      mo.observe(document.documentElement', '      themeObserver.observe(document.documentElement')
edit(s, '      return () => mo.disconnect();\n', '')
edit(s, '      disposed = true;\n      // p', '      disposed = true;\n      themeObserver?.disconnect();\n      // p')
edit(s, '  // troca de payload', '''  useEffect(() => {
    if (ready) edRef.current?.updateOptions({ renderSideBySide: sideBySide });
  }, [ready, sideBySide]);

  // troca de payload''')
edit(s, '      <div ref={hostRef}', '''      {!identical && <div className="attach-diff-actions">
        <button type="button" aria-pressed={!sideBySide} onClick={() => setSideBySide(value => !value)}>
          Comparação em linha
        </button>
      </div>}
      <div ref={hostRef}''')
