# Sete falhas pré-existentes — registradas SEPARADAMENTE (bateria de 2026-12-06, revisão 8e13ea9)

Todas as sete falharam também na base 577708b (comparação re-executada arquivo a arquivo
com `git checkout 577708b -- <arquivos>` + `git restore`). Nenhuma é causada pelo commit
8e13ea9 nem pelo 34749cf (este último só troca uma tipagem; runtime idêntico).

| # | Arquivo | Teste | Sintoma | Na base 577708b | Após 8e13ea9 | Após 34749cf |
|---|---------|-------|---------|------------------|--------------|---------------|
| 1 | bairros/2-inteligencia/casas/agir/__tests__/rotas.test.ts | "Missão 2 — consentimento de exclusão no backend > tarefa de descartáveis não autoriza criar documento canônico; pedido específico pode autorizá-lo" | timeout 20000ms | falha | falha | falha (roda igual, tipos só) |
| 2 | " " | "rotas — POST /api/agir > anuncia conteúdo obrigatório e preserva chamada criar incompleta até a recusa segura" | timeout 20000ms | falha | falha | falha |
| 3 | " " | "rotas — POST /api/agir > recupera o conteúdo de criar sem mudar o destino (arquivo existe: false)" | timeout 20000ms | falha | falha | falha |
| 4 | " " | "rotas — POST /api/agir > recupera o conteúdo de criar sem mudar o destino (arquivo existe: true)" | timeout 20000ms | falha | falha | falha |
| 5 | " " | "F3 — cancelamento terminal e claims de geração > Parar aguarda mutação já iniciada e não confirma antes da publicação" | timeout 20000ms | falha | falha | falha |
| 6 | src/__tests__/App.test.tsx | "App session flows > cancela o request da sessão mesmo após trocar para outro nested chat" | TestingLibraryElementError: não achou /Execução interrompida antes da resposta/ | falha | falha | falha |
| 7 | src/server/session-persistence/attachments/metadadosPlano.test.ts | "metadados publicados para plano multimodal > liga plano e autorização ao ledger real antes de enviar mp4 original ao simulador" | AssertionError: spy esperado não foi chamado (Number of calls: 0) | falha | falha | falha |

Bateria na revisão com as três correções: Test Files 3 failed | 277 passed | 6 skipped (286);
Tests 7 failed | 2933 passed | 83 skipped (3023) — ~666s (npx26 vitest run --reporter=dot).
Typecheck (após 34749cf) = ZERO erros; antes da correção autorizada: único erro = rotas.test.ts(1371,117) TS2339,
arquivo byte-idêntico à base fc8f5ec (diff vazio) antes da edição de 34749cf.

Autorização desta rodada (4a): NÃO corrigir as sete aqui — registrar em separado; se qualquer
uma aparecer na prática em um fluxo de homologação, devolver o cenário e a evidência ANTES
de considerar a versão pronta. Correção mínima já aplicada nesta rodada (fora desses sete):
rotas.test.ts(1371) TS2339 — type-only, asserções intactas.
