# Build de produção + fix autorizado de rotas.test.ts (34749cf)

Autorização do proprietário (1a, 2026-12-07): correção mínima de tipagem; preservar asserções e lógica.

Diff aplicado (1 linha): em rotas.test.ts:1371
  id: approvalEvent?.pedido?.id            →
  id: (approvalEvent as { pedido?: { id?: string } } | undefined)?.pedido?.id
Type-only (apagado no runtime); no padrão do próprio arquivo (cf. linha 217).

Medido DEPOIS da correção:
- npm26 run typecheck  ⇒ tsc -b --force, ZERO erros (pre-existing TS2339 eliminado)
- npx26 vitest run rotas.test.ts ⇒ 133 passed | 5 failed (os 5 timeouts pré-existentes) | 1 skipped — nada novo
- npm26 run build ⇒ exit 0: prebuild(check-runtime: Node 26.13.0 OK) → build:fs-boundary
  ("[F2] Native boundary build disabled...") → tsc -b OK → vite build ✓ built in 42.66s
  (3170 módulos; dist 14M; index 1,275.12 kB │ gzip 357.73 kB; monaco 3,330.63 kB │ gzip 857.05 kB;
  warnings: chunk >500 kB; VSCodeTerminal "eval" em VSCodeTerminal.tsx(837:23); css minify "-: T;" —
  todos preexistentes/documentados) → build:backend OK (dist-backend/backend.mjs 979.8kb)
- dist/ e dist-backend/ não são versionados (git limpo).
