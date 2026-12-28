// /fs/find — busca de ARQUIVO POR NOME na raiz do host. A busca acontece
// dentro da raiz, ignora os excludes congelados, não lê conteúdo e respeita
// o cancelamento pelo fechamento da requisição.
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { runFileFind } from '../server/fs/fileFind';
import { toWorkspaceUri } from '../server/fs/fsHost';
import type { WorkspaceUri } from '../contract';

let base: string;
let root: WorkspaceUri;

beforeEach(() => {
  base = mkdtempSync(join(tmpdir(), 'file-find-'));
  mkdirSync(join(base, 'src', 'nested'), { recursive: true });
  mkdirSync(join(base, 'docs'), { recursive: true });
  mkdirSync(join(base, 'node_modules', 'pacote'), { recursive: true });
  writeFileSync(join(base, 'src', 'um.ts'), '');
  writeFileSync(join(base, 'src', 'nested', 'dois.ts'), '');
  writeFileSync(join(base, 'docs', 'notas.md'), '');
  writeFileSync(join(base, 'node_modules', 'pacote', 'tres.ts'), '');
  root = toWorkspaceUri(base, base);
});

afterEach(() => {
  rmSync(base, { recursive: true, force: true });
});

describe('runFileFind', () => {
  it('encontra por substring case-insensitive no caminho relativo', async () => {
    const resultado = await runFileFind(base, root, 'nested/dois');
    expect(resultado.matches).toHaveLength(1);
    expect(resultado.matches[0]?.relativePath).toBe('src/nested/dois.ts');
  });

  it('nunca devolve arquivos de pastas ignoradas (node_modules)', async () => {
    const resultado = await runFileFind(base, root, 'tres');
    expect(resultado.matches).toEqual([]);
  });

  it('limite de resultados marca truncated — nunca finge completude', async () => {
    writeFileSync(join(base, 'src', 'a1.ts'), '');
    writeFileSync(join(base, 'src', 'a2.ts'), '');
    writeFileSync(join(base, 'src', 'a3.ts'), '');
    const resultado = await runFileFind(base, root, '.ts', { maxResults: 2 });
    expect(resultado.matches).toHaveLength(2);
    expect(resultado.truncated).toBe(true);
  });

  it('padrão vazio não percorre nada', async () => {
    const resultado = await runFileFind(base, root, '   ');
    expect(resultado.matches).toEqual([]);
    expect(resultado.truncated).toBe(false);
  });

  it('URIs devolvidas apontam para dentro da raiz (file:// absoluto)', async () => {
    const resultado = await runFileFind(base, root, 'notas');
    expect(resultado.matches[0]?.uri.startsWith('file://')).toBe(true);
    expect(resultado.matches[0]?.uri).toContain('/docs/notas.md');
  });

  it('symlink para fora da raiz não é seguido', async () => {
    const fora = mkdtempSync(join(tmpdir(), 'file-find-fora-'));
    writeFileSync(join(fora, 'segredo.txt'), 'x');
    try {
      symlinkSync(fora, join(base, 'link-fora'), 'dir');
    } catch {
      rmSync(fora, { recursive: true, force: true });
      return; // plataforma sem symlink: condição inalcançável, não falha o teste
    }
    const resultado = await runFileFind(base, root, 'segredo');
    expect(resultado.matches).toEqual([]);
    rmSync(fora, { recursive: true, force: true });
  });
});
