# Evidência — revisão final do saneamento — 2026-12-08 (Linux, Arena) — ACEITE PENDENTE (Windows)

**Não homologação.** Revisão candidata: branch `arena`: `cdcffec` → **`eaf63f8`** (fix(terminal): restaura montagem na 1ª abertura — revert autorizado do hunk de `28f178a`; diff vazio vs blob `cc9b52e` de `34749cf`) → **`8950294`** (test(e2e): linha COMPLETA do marcador) → **`eee0cea`** (docs 03/09). `ChatInput.tsx:270` mantido (`isWorking = activeChat.status === 'working'`). Ambiente: Linux Node 26, Chromium local; build de produção (`npm run build`); servidor `server.mjs` de produção, perfis descartáveis (`mkdtemp`), portas dedicadas (A: 5232/stub 5299; B: 5233; Sessão 01: porta própria; AR01: servidor próprio).

## Resultado por verificação (Linux, revisão `eee0cea`)

| Verificação | Resultado |
|---|---|
| Typecheck (`npx26 tsc -b --force`) | exit 0 |
| Build de produção | exit 0 |
| 5 suítes comparadas pelo Codex + contrato (e2eAssertionContract) | **27/27** — centerFrontierApp (6), centerCorpoDoModulo (4), chatStreamingFatia09 (5), regeneracaoTrocaConversa (2), agirSubstituicaoMesmoChat (3) |
| Focados ChatInput + App | 108/108 (13 skipped) |
| A — dois chats (produção; alfa/beta; Parar; F5) | **passed** |
| B — histórico do terminal, linha COMPLETA do marcador (`expect.poll` de linha `=== marcador`) | **3/3 rodadas passed** (PID antes/depois idêntico em cada rodada; mesma linha de saída após ocultar/reabrir; sem reexecução). Rodadas de ~2.6–2.7 s. PIDs por rodada: distintos, sempre idênticos antes/depois (attachments `evidencia-terminal-antes/depois.json` no report) |
| Sessão 01 (T1–T5) | **5/5** — inclui T3 (seleção de outra sessão seguida de F5) |
| AR01 — arquivar com mensagem+anexo, F5, restaurar, F5 | **passed** |
| Edição pendente pela interface — T12 de `sessao_14_editor_anexo.spec.ts` | **FAILED — não executável neste Linux**: primeira falha `[data-testid="explorer-view"]` nunca visível com perfil descartável ("Nenhuma pasta aberta. / Abrir pasta" no Explorer após clicar a atividade Explorer; probe headless confirmou `explorerView: 0`). O spec depende de um contexto Explorer com pasta; provável que exija a fixture/perfil do fluxo do Windows. **Complementar (unitário)**: `fechamentoDeAba` 7/7 · `editorAreaDirty` · testes dirty do App. Pendente de reteste no Windows/preview. |
| Lixeira nativa do Windows (`mmi_producao.spec.ts`, caso win32, `test.skip(process.platform !== 'win32')`) | **pendente (win32-only)** — conversa descartável; Linux não cobre |
| Suíte Vitest completa (prévia desta revisão, commit `b43476b`+`5ae9741`+`7bcddc2`) | 6 pré-existentes pelo nome (rotas 5 + metadadosPlano 1) + 20 do hunk revertido (verdes agora) + 1 spec nova corrigida (contrato 7/7) |

## Bridge (área protegida) — estado e decisão

- Revert autorizado pelo proprietário (mensagem 2026-12-08): `eaf63f8` restaura blob `cc9b52e` (`34749cf`). PTY/WS sobe no primeiro toggle; componente mantém-se montado quando oculto depois; App nunca desmonta `TerminalPanel`.
- Stash de referência preservado: `stash@{0}` = `3f4486b8b4efb3cb8d51d22a82e929d8ad4cf40d` ("Bridge-34749cf (área protegida)").
- Custo medido do hunk revertido: 20 de jsdom/App-render (`matchMedia is not a function`) — **resolvidos nesta revisão** (27/27).
- **Causa do sumiço original no Windows: continua sem confirmação.** Windows (Codex): marcador reapareceu com o mesmo PID em **três rodadas por variante** de bridge (base e publicada). Linux (esta revisão): 3/3 com o bridge da base.

## Pendente no Windows (Codex; perfil descartável, porta dedicada, provar perfil antes de enviar fixtures)

1. Repetir **A** e **B** na revisão `eee0cea` (sem `PLAYWRIGHT_CHROMIUM_EXECUTABLE`).
2. **Sessão 01/T3**; Beta-após-F5 no cenário A.
3. **AR01** (`sessao_arquivar_f5`).
4. **Edição pendente pela interface** — fechar a última vista com alterações não salvas; T12 no fluxo Windows com a fixture/perfil adequados (tentativa no Linux falhou no preâmbulo Explorer, ver tabela) ou mesmo comportamento no preview de produção.
5. **Lixeira nativa (win32)** em `mmi_producao.spec.ts`.
6. Falhas: reter `trace.zip` e o primeiro erro; PARAR e devolver cenário+evidência se depender de área protegida ou de decisão do proprietário.
- `preview-isolado.ps1` não substitui esses comandos. Não há mais comparação de variantes (decisão aplicada).
- Lockfile: `platform/package-lock.json` idêntico ao de `34749cf`; usar `npm ci`, sem regenerar.

## Primeiros erros preservados

- Suíte completa (prévia): `matchMedia is not a function` em 5 arquivos jsdom/App-render → causa = hunk do bridge; **revertido nesta revisão (`eaf63f8`)**.
- T12 edição pendente (Linux): `explorer-view` indisponível com perfil descartável; `trace.zip` em `platform/apps/workbench-v2/test-results/sessao_14_editor_anexo-FAT-aea5f-gravar-Salvar-grava-e-fecha/trace.zip`.
- (Histórico) A: stub com `req.on('close')` → `res.on('close')`; seed `providers.json` v4 via `PUT /api/providers`.
