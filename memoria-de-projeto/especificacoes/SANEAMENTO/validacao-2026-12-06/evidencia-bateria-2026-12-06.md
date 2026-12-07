typecheck (npx26 tsc -b):
error TS2339: src/bairros/2-inteligencia/casas/agir/__tests__/rotas.test.ts(1371,117):
  Property 'id' does not exist on type '{}'.
  Comparacao base x corrigido: `diff <(git show fc8f5ec:.../rotas.test.ts) .../rotas.test.ts` = vazio;
  arquivo byte-identico a base => erro pre-existente, persiste identico.

Testes afetados pela rodada (npx26 vitest run, reporter verbose):
limpezaTimers.test.ts 3/3, performance.test.tsx 5/5, frontier.test.ts 7/7 (FT-01 verde),
fechamentoDeAba.test.ts 7/7, e2eIsolationSafety.test.ts 3/3 => 25/25.

Bateria completa na revisao corrigida 8e13ea9 (npx26 vitest run, reporter dot):
Test Files: 3 failed | 277 passed | 6 skipped (286)
Tests:      7 failed | 2933 passed | 83 skipped (3023) — Duration 665.90s
Falhas (todas pre-existentes, reproduzidas identicas na base 577708b):
- rotas.test.ts 5 (todos "Test timed out in 20000ms", idênticos na base:
  "tarefa de descartaveis não autoriza criar", "anuncia conteudo obrigatorio",
  "recupera o conteudo de criar (arquivo existe: false|true)",
  "Parar aguarda mutação já iniciada")
- App.test.tsx 1 — "cancela o request da sessão mesmo após trocar para outro nested chat"
- metadadosPlano.test.ts 1 — "liga plano e autorização ao ledger real antes de enviar mp4 original ao simulador"
Metodo da reproducao na base: git checkout 577708b -- <arquivos>; re-execucao
dos 3 files => mesmos 7; git restore --staged/restore => arvore de volta a 8e13ea9.
Correções da rodada NÃO introduziram regressao; frontier FT-01 e performance 1800
(assinalados na rodada anterior) voltaram a ficar verdes.
