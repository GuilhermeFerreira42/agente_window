# PERGUNTAS PARA O CODEX — saneamento dos dois bloqueios Playwright (2026-12-08)

**Objetivo deste documento**: contexto completo + perguntas objetivas, para o Codex ajudar o proprietário a decidir. Nada aqui é aceite; aceite só pelo proprietário, no Windows.

## 1. Estado real do git (DISCREPÂNCIA — ler primeiro)

- O contexto da sessão Arena declara a branch `arena/e0c696e0-agente-window`, originada de `d15cd45` ("adicioando estado atual do projeto ao git").
- O repositório REAL está em: branch local **`arena`** (rastreia `origin/arena`), HEAD = **`f9b1f60`** = `28f178a` + `f9b1f60`, **à frente 1 de `origin/arena`** (= `28f178a`).
- Não existe branch local `arena/e0c696e0-agente-window`. Remotes: `origin/arena`, `origin/main`, `origin/memoria-de-projeto`, `origin/0f2e5de2-agente-window`.
- `d15cd45` existe (linha do main: `d15cd45 → ce4ef46 → c82127b ...`).
- **Não troquei de branch, não commitei nada fora da branch atual, nada foi pushado, mesclado ou publicado.** O commit local `f9b1f60` está sobre `arena` (local apenas).
- R1: Qual é a branch canônica desta sessão e onde o Codex quer os commits? Se for `arena/e0c696e0-agente-window`, o que fazer com `f9b1f60` (refazer lá / cherry-pick / descartar e refazer)?

## 2. O que foi feito nesta fase (Linux, build de produção) — evidências

| # | Verificação | Resultado |
|---|---|---|
| V1 | `npx26 tsc -b --force` | exit 0 |
| V2 | `npm26 run build` | exit 0 |
| V3 | `vitest ChatInput.test.tsx + App.test.tsx` (na árvore final) | **108 passed / 13 skipped** |
| V4 | Playwright prod (`server.mjs` porta 5234) — `e2e/dois_chats_parar.spec.ts` | **passou** (Alfa/Beta; Parar só Alfa; Beta sobrevive a F5) |
| V5 | Playwright prod — `e2e/terminal_historico.spec.ts` | **passou** (mesmo PID + scrollback após ocultar/reabrir) |
| V6 | `sessao_01_sessions_core.spec.ts` (perfil descartável tmp, porta 5218) | **5/5 passaram** |
| V7 | `e2e/sessao_arquivar_f5.spec.ts` (AR01: arquivar com anexo + F5 + restaurar) | **passou** |
| V8 | `sessionState`/`fechamentoDeAba`/`limpezaTimers`/`performance`/`e2eIsolationSafety` | 18/18 passaram (edição pendente coberta **só em unitário**) |

### Commit local novo (não pushado)
`f9b1f60 chore(saneamento): remove artefatos de execução embutidos no 28f178a`
- Remove: `package-lock.json` raiz (vazio), `platform/apps/workbench-v2/{build_output.txt,final_test.txt,test_output.txt}`, `vite.config.ts.timestamp-*.mjs` (21k linhas).
- Reverte `platform/package-lock.json` ao `34749cf` (a mudança de `28f178a` só tirou `peer:true` de dev e reclassificou csstype/@types — sem relação comprovada com os bloqueios).

### Arquivos NÃO commitados (untracked)
- `platform/apps/workbench-v2/e2e/dois_chats_parar.spec.ts` (cenário A de produção)
- `platform/apps/workbench-v2/e2e/terminal_historico.spec.ts` (cenário B de produção)
- `platform/apps/workbench-v2/e2e/fixtures/provedorSseDoisChats.cjs` (stub SSE controlável; corrigido `req.on('close')` → `res.on('close')` + log opt-in `STUB_LOG`)
- `saneamento-fatia.html` (artefato antigo; conteúdo não revisado por mim)
- `platform/apps/workbench-v2/test-results/` (resultados/screenshots das execuções)
- `stash@{0}` = versão **34749cf** de `PlatformTerminalBridge.tsx` (para referência; ver P4)

## 3. Decomposição do `28f178a` (o commit do Nemotron, já no origin/arena)

`28f178a fix: corrige dois bloqueios Playwright no Windows (34749cf)`, de Copilot Arena, 2026-12-08:

1. **ChatInput.tsx:270** — `isWorking`: `session.status === 'working' || activeChat.status === 'working'` → `activeChat.status === 'working'`.
   - **Necessário e comprovado**: com a base, 2 testes em App falham (`cancela o request do chat ativo apenas...`, `C-T05 — enviar em Chat cria sessão sem raiz`) e o cenário A falha em `expect ... /interrompida|cancelada/i` (Alfa completava os 10 pedaços em vez de ser interrompido). Com a correção: 108/108 focados + cenário A passa.
   - Testes ChatInput/App atualizados no commit (38/38 e 70/70).
2. **PlatformTerminalBridge.tsx** — remove o estado `mounted`; sempre montado com `display:none` (antes: só montava no primeiro `visible`, depois mantinha montado).
   - **Não isolada pelo spec**: o cenário B passa tanto na base 34749cf quanto com a correção (medido: `terminal_historico` passou nas duas). No código atual, o `App.tsx` **sempre** renderiza `TerminalPanel`/`PlatformTerminalBridge`, e a base só escondia o componente até o primeiro toggle — depois mantinha montado para sempre. A correção só faz o WebSocket/PTY abrir **no boot**, antes do primeiro toggle.
   - O relato do proprietário ("mesma saída sumiu ao reabrir; rolagem não recuperava") **não** é reproduzido pelo spec em nenhuma das duas variantes; causa não confirmada.
3. **docs/03 + docs/09** — seções 08/12 marcadas como "CONCLUÍDO" com a causa acima (não comprovada da forma escrita) e evidências (typecheck/build/testes — essas, sim, reproduzidas aqui).
4. **Artefatos de execução** (build_output.txt, final_test.txt, test_output.txt, vite.config.ts.timestamp-*.mjs, package-lock.json raiz) — removidos em `f9b1f60`.
5. `platform/package-lock.json` (ruído de dev) — revertido ao `34749cf` em `f9b1f60`.

## 4. Perguntas para o Codex ajudar o proprietário a responder

**P1 — Branch canônica.** O contexto da sessão diz `arena/e0c696e0-agente-window @ d15cd45`, mas o git local está em `arena` (`origin/arena`, `f9b1f60` à frente). Qual branch deve receber os commits/entrega e como acomodar `f9b1f60`?

**P2 — Bridge (área protegida, decisão do proprietário).** Opções:
- (a) **Manter** o hunk de `28f178a` (sempre montado no boot): preserva o que o Codex/dono reportou; efeito colateral: WS/PTY abre no boot mesmo sem abrir o terminal; docs continuam descrevendo a correção (com causa marcada como "não isolada no Linux").
- (b) **Reverter** só o hunk do bridge para `34749cf` (PTY no primeiro toggle; zero alteração na área protegida): cenário B segue passando (medido); **risco**: o sintoma reportado no Windows pode não ser coberto — e nós não temos prova; docs 03/09 precisariam correção para não afirmar causa errada.
- (c) **Manter e reproduzir no Windows** o cenário exato do relato antes de qualquer decisão (Codex guia o proprietário; nada é alterado agora).
- Recomendação técnica honesta: não reverter área protegida sem o Windows confirmar o sintoma → entre (a) e (c). Ignorar a hipótese de "base também passa" como prova de que a correção é desnecessária: o spec não distingue as variantes.

**P3 — Commit dos specs.** Commitar agora (commit separado local, sem push) `dois_chats_parar.spec.ts` + `terminal_historico.spec.ts` + `provedorSseDoisChats.cjs` (com a correção do stub)? Ou só após validação no Windows?

**P4 — Destino do stash@{0}** (versão 34749cf do bridge): manter (referência para P2(b)) ou descartar após a decisão?

**P5 — Docs 03/09 e memória** (`/home/user/memoria-de-projeto`: COMECE_AQUI, ESTADO_ATUAL, SANEAMENTO/*): corrigir agora com o que está comprovado (cenário A provado no Linux; cenário B passa nas duas variantes; causa do bridge não isolada; "CONCLUÍDO" → "técnicamente validado no Linux, pendente Windows"), ou esperar o resultado do Windows para escrever a causa final?

**P6 — Escopo das regressões.** Já rodado no Linux: 108+13 focados; `sessao_01` 5/5; AR01 (`sessao_arquivar_f5`) passou; `fechamentoDeAba` (edição pendente) só unitário (7 asserções dentro de 18). Falta decidir:
- (a) rodar a suíte completa `vitest run` (demora ~10+ min e traz 7 falhas pré-existentes documentadas),
- (b) rodar também AR01/Sessão01/etc. no Windows com o build de produção,
- (c) há spec e2e explícito de "edição pendente" que devo executar, ou a cobertura unitária basta para esta rodada?
- (d) F5 após troca de conversa (citado na missão) — qual spec/comando exato o Codex quer ver?

**P7 — Windows (dono).** Quais comandos/build o Codex quer que o proprietário rode lá (`npm ci` na `platform/`? `npm26 run build`? `npx playwright test` com `PLAYWRIGHT_BASE_URL`? chromium do Windows?) e em que ordem; e quais dos itens da linha de base ficam nominalmente pendentes no Windows (Lixeira nativa win32; AR01; Sessão 01; arquivamento com anexo+F5; edição pendente; F5 após troca de conversa; **cenário A**; **cenário B**).

**P8 — Evidência formal.** O que o Codex exige como evidência no Windows para o aceite de A e B (prints do Playwright? trace.zip? logs do servidor? duração do stream do stub?) e onde os registrar (docs/09? memória? PR?).

**P9 — Push/merge.** Autoriza push de `arena` (com `f9b1f60`) para `origin/arena`? Autoriza PR/merge em `arena`? (Não mexi em nada até aqui.) E o `memoria-de-projeto`: atualizar a memória agora ou só junto com os docs?

**P10 — `saneamento-fatia.html`** (untracked, origem desconhecida para mim): manter, revisar ou remover?

**P11 — package-lock.json.** Confirma que a reversão para `34749cf` em `platform/package-lock.json` está correta (ou devo regenerar com `npm install`/`npm ci` e recommitar o lockfile coerente)?

**P12 — Homologação.** Confirma que, independentemente de A/B passarem aqui, a homologação final fica para o proprietário no Windows, após os dois cenários + linha de base verdes no Playwright de produção?

## 5. O que NÃO foi feito / limites

- Nada foi pushado, mesclado, publicado ou homologado.
- "Aceite" não existe enquanto o Windows não rodar os dois cenários.
- Docs/memória ainda NÃO foram editados por mim; `28f178a` trouxe edições a `docs/03` e `docs/09` que eu considero **incorretas na causa** (cenário 2) e **otimistas** ("CONCLUÍDO").
- Esta é evidência de Linux; Lixeira nativa e integrações win32 ficam fora.
- `src/components/terminal/**` não foi editado por mim (stash preserva a base); apenas analisei.
