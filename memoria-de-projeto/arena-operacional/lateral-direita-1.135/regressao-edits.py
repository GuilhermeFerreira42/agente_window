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
edit(b+'__tests__/searchService.test.ts', "  it('segunda query dentro do debounce", """  it('atualiza resultados em segundo plano e não restaura uma pesquisa limpa', async () => {
    const fs = seed();
    const svc = new SearchService(fs);
    const events: ExplorerSearchEvent[] = [];
    svc.onEvent(event => events.push(event));
    svc.query({ root: ROOT, query: { pattern: 'needle' } });
    await vi.advanceTimersByTimeAsync(250);
    fs.files.set(`${ROOT}/src/new.txt`, 'needle');
    svc.refresh();
    await vi.advanceTimersByTimeAsync(250);
    expect(events.filter(event => event.type === 'search.started')).toHaveLength(1);
    expect(events[events.length - 1]).toMatchObject({ type: 'search.finished', background: true, fileCount: 3 });
    svc.clearResults();
    svc.refresh();
    await vi.advanceTimersByTimeAsync(250);
    expect(svc.lastResult).toBeNull();
    expect(events.filter(event => event.type === 'search.finished')).toHaveLength(2);
  });

  it('segunda query dentro do debounce""")
edit(b+'__tests__/fsHost.test.ts', "describe('fsHost — leitura", """it('escrita condicional rejeita uma versão de disco ultrapassada', async () => {
  const file = uri('src/a.txt');
  await host.writeFileAtomic(file, 'beta', 'alfa');
  await expect(host.writeFileAtomic(file, 'gama', 'alfa')).rejects.toMatchObject({ code: 'file_changed' });
  expect((await host.readFile(file)).content).toBe('beta');
});

describe('fsHost — leitura""")
edit(b+'server/git/gitHost.ts', "r.stderr.trim() || `git ${args[0]} falhou (${r.code})`", "r.stderr.trim() || r.stdout.trim() || `Git falhou (${r.code})`")
