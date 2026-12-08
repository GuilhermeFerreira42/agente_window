# Evidência de validação — 2026-12-08 (Linux, Arena) — VALIDAÇÃO WINDOWS PENDENTE

**Não é homologação.** O aceite é exclusivo do proprietário, no Windows. Revisão candidata: branch `arena`: `b43476b` (= `28f178a` + `f9b1f60` + `1d3697d`) e **local, sem push**: `5ae9741` (spec B fortalecido), `7bcddc2` (attachments; contrato da casa). Ambiente: Linux, Node 26 (npx26), Chromium local (`/tmp/chromium` + `LD_LIBRARY_PATH=/tmp/al2023/lib`), build de produção (`npm run build`: fs-boundary + `tsc -b` + `vite build` + `build:backend`), servidor `server.mjs` de produção com perfil descartável (`mkdtemp`) por cenário. `platform/package-lock.json` publicado está **idêntico ao de `34749cf`** (confirmado); nenhuma dependência foi regenerada; use `npm ci` se precisar reinstalar.

## Resultados por cenário

| Cenário | SHA | Comando (cwd `platform/apps/workbench-v2`) | Perfil | Resultado |
|---|---|---|---|---|
| Typecheck | candidato | `npx26 tsc -b --force` | — | exit 0 |
| Build produção | candidato | `npm26 run build` | — | exit 0 |
| A — Dois chats com Parar (produção) | `b43476b` | `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/tmp/chromium LD_LIBRARY_PATH=… ../../node_modules/.bin/playwright test e2e/dois_chats_parar.spec.ts --reporter=line` | porta 5232; stub SSE 5299 (`e2e/fixtures/provedorSseDoisChats.cjs`); `AGENTE_WINDOW_DATA_DIR` etc. em `mkdtemp` descartável | **passed** (Beta envia com Alfa trabalhando; Parar só Alfa; Beta conclui; bolha de Alfa contém `/interrompida\|cancelada/i`; F5 e Beta intacto) |
| B — Histórico do terminal (fortalecido) | `5ae9741`/`7bcddc2` | mesmo padrão com `e2e/terminal_historico.spec.ts` | porta 5233; `mkdtemp` descartável | **passed** — PID antes/depois **165522**; mesma linha de saída antes e depois do reabrir (`MARCADOR_1796755400097`); marcador só na saída (comando digitado expande `${ZZZ_UNSET_VAR}`); evidência anexada ao report (`evidencia-terminal-antes/depois.json`) |
| B (variante base 34749cf) | base | mesmo spec (pré-fortalecimento verificado; A/B atual por checkout de arquivo, ver nota) | idem | **passed** — spec não distingue variantes; PIDs e scrollback idênticos |
| Sessão 01 (T1–T5), inclui T3 (seleção + F5) | `b43476b` | servidor próprio em porta dedicada (5219/5221) `AGENTE_WINDOW_DATA_DIR`/`AGENTE_WINDOW_E2E_TOKEN` (64 hex, `[a-f0-9]{64}`) em `mkdtemp`; `PLAYWRIGHT_BASE_URL=http://127.0.0.1:<porta> … playwright test e2e/sessao_01_sessions_core.spec.ts` | perfil descartável | **5/5 passed** |
| AR01 — arquivar com mensagem+anexo, F5, restaurar, F5 | `b43476b` | `… playwright test e2e/sessao_arquivar_f5.spec.ts` | servidor próprio | **passed** |
| Focados ChatInput+App | `b43476b` | `npx26 vitest run --reporter=dot src/__tests__/ChatInput.test.tsx src/__tests__/App.test.tsx` | — | **108/108** (13 skipped) |
| `fechamentoDeAba` (edição pendente, unitário) | `b43476b` | `npx26 vitest run --reporter=dot …fechamentoDeAba.test.ts` | jsdom | **7/7** (dentro de 18/18 com limpezaTimers/perf/e2eIsolationSafety) |
| Suíte Vitest completa | candidato | `npx26 vitest run --reporter=dot` | — | **286 arquivos; 8 reprovados**: 6 pré-existentes pelo nome (rotas.test.ts 5 timeouts 20 s — idênticos na base; metadadosPlano.test.ts 1 multimodal/ledger) + **20 regressões causadas pelo hunk do bridge `28f178a`** em 5 arquivos jsdom/App-render (`centerFrontierApp` 6, `centerCorpoDoModulo` 4, `chatStreamingFatia09` 5, `regeneracaoTrocaConversa` 2, `agirSubstituicaoMesmoChat` 3) — erro `this._parentWindow.matchMedia is not a function` (xterm `CoreBrowserService._updateDpr`); **A/B direto: os 5 arquivos passam 20/20 com `git checkout 34749cf -- …/PlatformTerminalBridge.tsx` e falham 0/20 com o publicado**; `e2eAssertionContract` (1, spec nova) corrigido em `7bcddc2` → 7/7. Base documentada (`validacao-2026-12-06`): 3023 testes/7 falhas (rotas 5 + App 1 renomeado e verde + metadadosPlano 1). |

## Incidentes observados e corrigidos no caminho

1. Stub SSE matava o stream após o 1º chunk (`req.on('close')`; 65 bytes; UI presa em "iteração 1 de 25") → `res.on('close')` + log opt-in `STUB_LOG`; stream completo verificado por `curl` (10 pedaços + `[DONE]`). Spec A passou.
2. Seed do perfil gravava `providers.json` sem `versao: 4` → `lerArquivo` rejeitava → `/api/agir` 500 `session_persistence_error`. Seed migrado para `PUT /api/providers` após `/health 200` (HTTP 200; formato normalizado e validado pelo repositório).
3. Orfãos de runs anteriores escutando portas 5217–5398 (server.mjs com cwd em `/tmp`, já removidos) e o stub 5296 — matados; nenhuma porta colide com os specs (A: 5232/5299; B: 5233).
4. `Sessão 01` falhou duas vezes por token fora de `[a-f0-9]{64}` (erro "Os testes de sessão exigem …"); com token válido: 5/5.

## Bridge (área protegida) — preservação e decisão

- `stash@{0}` = commit `3f4486b8b4efb3cb8d51d22a82e929d8ad4cf40d` (tree `55329b603d82e71927b01ae2f504e5acca0f0f0a`), descrição "Bridge-34749cf (área protegida)", contém **somente** `src/components/terminal/PlatformTerminalBridge.tsx` na versão da base. **Não aplicado**; trabalho de referência.
- Blobs do bridge: base `cc9b52e1f967` (`34749cf`) · publicado `9859356668d7` (`28f178a`/`b43476b`).
- O App **sempre** renderiza `TerminalPanel`/`PlatformTerminalBridge`; a base só atrasava a montagem até o primeiro toggle, mantendo-a depois. A hipótese de correção por "montar sempre" não é demonstrada pelo spec; e o hunk custa 20 testes unitários + antecipa o boot do WS/PTY. Decisão final: proprietário (área protegida).
- Plugin `STUB_LOG` (`appendFileSync`) é opt-in por env; não versiona.

## Trail (apoio de investigação — fora do commit)

CLI `0.30.5` usada localmente (`/tmp/trailpkg`, `trail build --dir $(mktemp -d)`, 812 arquivos, 5946 nós, 16236 arestas; `.trail/` não versionado). Chamadas: `grep 'isWorking' --in src/components/ChatInput.tsx` · `callers PlatformTerminalBridge` (← só `TerminalPanel`) · `callers TerminalPanel` (← App L2258, `TerminalPanel.test.tsx`) · `callers pararExecucoes` (← `App.tsx handleStop` L1621, chamador de Parar por chat; efeito: só a chave `${sessionId}:${chatId}` ativa). Achados confirmados lendo o código (paths e linhas conferidos). Grafo descartável; nada do Trail foi adicionado ao repositório.

## Pendente no Windows (Codex executa; perfil descartável, porta dedicada; provar perfil antes de enviar fixtures)

1. Cenários **A** e **B** (comandos acima, sem `PLAYWRIGHT_CHROMIUM_EXECUTABLE`).
2. **Sessão 01/T3** (seleção de outra sessão seguida de F5); a prova de Beta após F5 continua no cenário A.
3. **AR01** (`sessao_arquivar_f5`) com mensagem e anexo.
4. **Edição pendente pela interface**: tentar fechar a última vista com alterações não salvas e conferir a proteção — caso T12 de `sessao_14_editor_anexo.spec.ts` com a fixture isolada, ou o mesmo comportamento no preview de produção (unitário `fechamentoDeAba` complementar).
5. **Lixeira nativa do Windows**: somente no caso `mmi_producao.spec.ts`, com conversa descartável.
6. Comparação do bridge: (i) publicado → build → B; (ii) `git checkout 34749cf -- platform/apps/workbench-v2/src/components/terminal/PlatformTerminalBridge.tsx` → build → B; (iii) `git checkout HEAD -- …` → build. Registrar os PIDs e a linha de saída nos dois passos. Resultado decide o arquivo protegido.
- `preview-isolado.ps1` roda só `agir_producao.spec.ts`; **não** substitui esses comandos.
- Ordem sugerida: build (`npm ci` em `platform` se preciso, sem regenerar lockfile) → typecheck → focados → suíte completa (comparar por nome) → A e B → Sessão 01 → AR01 → edição pendente → Lixeira → comparação do bridge.

## Primeiro erro observado (preservado)

`test-results/dois_chats_parar-produção--0ce23-e-Beta-Beta-sobrevive-ao-F5/error-context.md` mostrou `AgenteTrabalhando — iteração 1 de 25 · há 9s` persistente no primeiro run (stub morto). Após o fix do stub: **passed**. Em qualquer falha nos runs do Windows, reter `trace.zip` do `test-results/` e anexar o primeiro erro, sem tentar contornar.
