// ============================================================================
// server/fs/fileFind.ts — busca de ARQUIVO POR NOME (caminho) na árvore.
//
// Por que existe: o compositor (@ menção e seletor "Arquivo do workspace")
// precisa listar arquivos REAIS da raiz ativa, sem varrer o disco a cada
// tecla de forma irrestrita e sem expor nada fora do workspace. Regras:
//   • escopo = raiz do host (a mesma contenção do /fs/search);
//   • excludes CONGELADOS (SEARCH_DEFAULT_EXCLUDES) sempre;
//   • sem ler conteúdo — só nomes/caminhos relativos (case-insensitive,
//     substring);
//   • profundidade e varredura limitadas; `truncated` sinaliza corte —
//     nunca finge completude;
//   • abortável pelo fechamento da requisição (cliente desistiu).
// ============================================================================
import { readdir } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import type { WorkspaceUri } from '../../contract';
import { SEARCH_DEFAULT_EXCLUDES } from '../../core/constants';
import { toFsPath, toWorkspaceUri } from './fsHost';

export interface FileFindOptions {
  maxResults?: number;
  signal?: AbortSignal;
  /** Profundidade máxima a partir da raiz (1 = só o nível da raiz). */
  maxDepth?: number;
  /** Diretórios visitados no total (proteção contra árvores patológicas). */
  maxScan?: number;
}

export interface FileFindMatch {
  uri: WorkspaceUri;
  relativePath: string;
  name: string;
}

export interface FileFindResult {
  matches: FileFindMatch[];
  truncated: boolean;
}

const EXCLUDES: ReadonlySet<string> = new Set(SEARCH_DEFAULT_EXCLUDES);
const DEFAULT_MAX = 40 as const;
const HARD_MAX = 100 as const;
const DEFAULT_MAX_DEPTH = 12 as const;
const DEFAULT_MAX_SCAN = 20000 as const;

export async function runFileFind(
  rootPath: string,
  root: WorkspaceUri,
  pattern: string,
  opts: FileFindOptions = {},
): Promise<FileFindResult> {
  const maxResults = Math.min(Math.max(1, opts.maxResults ?? DEFAULT_MAX), HARD_MAX);
  const maxDepth = opts.maxDepth ?? DEFAULT_MAX_DEPTH;
  const maxScan = opts.maxScan ?? DEFAULT_MAX_SCAN;
  const needle = pattern.trim().toLowerCase();
  const scopePath = toFsPath(rootPath, root);
  if (needle.length === 0) return { matches: [], truncated: false };

  const toRel = (abs: string): string => relative(scopePath, abs).split(sep).join('/');
  const matches: FileFindMatch[] = [];
  let scanned = 0;
  let truncated = false;

  const stack: Array<{ dir: string; depth: number }> = [{ dir: scopePath, depth: 0 }];
  outer: while (stack.length > 0) {
    if (opts.signal?.aborted) break;
    const { dir, depth } = stack.pop()!;
    let dirents;
    try {
      dirents = await readdir(dir, { withFileTypes: true });
    } catch {
      continue;
    }
    scanned += 1;
    if (scanned > maxScan) {
      truncated = true;
      break;
    }
    dirents.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    const subdirs: string[] = [];
    for (const d of dirents) {
      if (opts.signal?.aborted) break outer;
      const abs = join(dir, d.name);
      // Symlinks não são seguidos: isDirectory()/isFile() de um symlink para
      // pasta retornam false no dirent, então eles já saem por aqui.
      if (d.isDirectory()) {
        if (EXCLUDES.has(d.name)) continue;
        if (depth + 1 < maxDepth) subdirs.push(abs);
        continue;
      }
      if (!d.isFile()) continue;
      const rel = toRel(abs);
      if (!rel.toLowerCase().includes(needle)) continue;
      matches.push({ uri: toWorkspaceUri(rootPath, abs), relativePath: rel, name: d.name });
      if (matches.length >= maxResults) {
        truncated = true;
        break outer;
      }
    }
    for (let i = subdirs.length - 1; i >= 0; i--) stack.push({ dir: subdirs[i]!, depth: depth + 1 });
  }

  return { matches, truncated };
}
