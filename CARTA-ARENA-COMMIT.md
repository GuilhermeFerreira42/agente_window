# Carta para a outra sessão da Arena — como commitar na branch certa (Agente Window)

Olá! Esta carta registra **exatamente** como os commits foram feitos na sessão que cuida do "Saneamento dos dois bloqueios Playwright" no repositório do Agente Window (duas árvores, um remoto). Não é teoria: são os comandos que funcionaram. Antes de aplicar qualquer coisa aí, **confirme o estado real com os próprios olhos** — o contexto resumido da sessão (branch, commits base) pode estar desatualizado, e o git é a única fonte da verdade.

## 1. Verifique a realidade antes de tudo

```bash
cd /home/user/agente_window              # produto
git branch --show-current                # qual branch você REALMENTE está
git status -sb                           # '## branch...origin/branch [ahead N]'
git fetch origin
git log --oneline -3
git log --oneline HEAD..origin/<branch>  # o remoto avançou? (vazio = você está atualizado)
git log --oneline origin/<branch>..HEAD  # seus commits locais

cd /home/user/memoria-de-projeto        # memória (clone separado da MESMA remote URL)
git branch --show-current                # aqui a branch é 'memoria-de-projeto'
git status -sb
```

Descobrimos aqui que o contexto da sessão dizia "branch `arena/e0c696e0-agente-window`, base `d15cd45`", mas o repositório real estava em **`arena`**, contendo `28f178a` (commit do Nemotron) — e o proprietário mandou "continue na branch arena". Ou seja: **a nota da sessão pode não refletir o checkout**; pergunte/confirme com o proprietário qual branch é a canônica antes de commitar.

## 2. Identidade: o git não tem user.name/user.email configurados

Qualquer commit falha com `Committer identity unknown` / `unable to auto-detect email address`. Resolve por commit, sem gravar config global:

```bash
git -c user.name='Arena Agent' -c user.email='agent@arena.local' commit -m "..."
```

## 3. Staging: caminhos explícitos, nunca às cegas

```bash
git status --short                       # veja o que está realmente modificado/untracked
git add caminho/do/arquivo.tsx caminho/outro.md   # caminhos exatos
git status --short                       # confirme o que será commitado (A/M/D à esquerda)
git diff --cached                        # revise antes de commitar
```

Fora do commit (nunca versionar): `node_modules/`, `dist/`, `dist-backend/`, `dist-fs-server/`, `test-results/`, `playwright-report/`, `.trail/`, lockfiles alterados sem causa comprovada, `*.timestamp-*.mjs`, logs de execução, `saneamento-fatia.html` e `PERGUNTAS-PARA-CODEX.md` (soltos por decisão do proprietário).

## 4. Estrutura de commits: pequenos e temáticos, com razão de ser

Como foi feito, sempre **separado por propósito**:

```bash
git -c user.name='Arena Agent' -c user.email='agent@arena.local' commit -m "fix(terminal): restaura montagem na primeira abertura

- Por que: ... (decisão do proprietário / evidência medida)
- Evidência: typecheck 0, build OK, 27/27 nos arquivos citados
- Escopo: somente o hunk X; PTY/Vite/lockfile intocados"
```

Título com `tipo(escopo): imperativo em pt-BR`; corpo com a **causa**, a **evidência medida** (comando → resultado) e o que ficou de fora. Mensagem diz o porquê, não o "o que o diff faz".

Sequência real desta sessão: `f9b1f60` (limpeza de artefatos) → `1d3697d` (specs e2e) → `5ae9741`/`7bcddc2` (spec fortalecido / contrato) → `cdcffec`/`c22df33`/`eee0cea` (docs) → `eaf63f8` (fix autorizado) → `8950294` (spec).

## 5. Push: buscar, comparar, ff-only, só a sua branch

```bash
git fetch origin
git log --oneline HEAD..origin/<branch>   # se NÃO estiver vazio → o remoto avançou
```
- Se o remoto avançou: **pare**. `git pull --ff-only` só se for fast-forward limpo; se exigir merge/rebase/force → **não faça**; registre os commits (`git log --oneline HEAD..origin/...`) e devolva ao proprietário/Codex.
- Um `fetch` lista as duas árvores (mesma URL remota: `github.com/GuilhermeFerreira42/agente_window.git`) — é esperado, não é erro.
- Empurrando somente com autorização explícita, somente a branch que o proprietário nomeou:
  ```bash
  git push origin <branch>    # ex.: arena, memoria-de-projeto
  ```
- Nunca `push --force`, nunca `reset --hard`, nunca `rebase` de commits já publicados, nunca PR/merge sem autorização nominal.

## 6. Falhas comuns e a saída certa

| Sintoma | Causa provável | Ação |
|---|---|---|
| `Committer identity unknown` | sem `user.name/email` | commit com `-c user.name=... -c user.email=...` (item 2) |
| `nothing to commit` | arquivo não foi adicionado | `git status --short`; `git add <caminho>` |
| commit sai com arquivo errado/artefato | staging amplo | `git reset` (desfaz staging, não o arquivo) → `git add` só o que deve |
| `rejected (non-fast-forward)` | remoto avançou | pare; mostre `git log HEAD..origin/<branch>`; peça direção |
| arquivo sumiu/aparece "M" inesperado | editor/Build/processo mexeu | confira com `git diff`; pergunte antes de descartar (nunca `git checkout --` sem confirmar) |
| " branch não existe" (contexto) | nota da sessão desatualizada | `git branch -a`; confirme com o proprietário qual branch usar |
| lockfile/deps no commit | npm rodou | tire do commit; `git checkout <base> -- <lockfile>` só com autorização |

## 7. Regras deste repositório (não negociáveis)

- Áreas protegidas (`src/components/terminal/**`, `vite-plugin-pty.ts`, `singlePort.ts`, `platform/services/pty-server/**`, `explorer-search/{core,server}`, `EditorArea.tsx`, `App.tsx`): só com autorização e decisão do proprietário, e o diff mínimo possível.
- Nunca commitar `node_modules`, `dist`, logs, `*.timestamp-*.mjs`.
- Homologação é do proprietário (interface, Windows). Teste verde no Linux não é aceite.
- Evidência sempre com comando exato e resultado real (ex.: `playwright test e2e/... → 1 passed`).
- Se algo falhar duas vezes, pare e devolva o erro exato (stderr completo) — não improvise terceira tentativa em área sensível.
- `stash@{0}` aqui guarda a variante 34749cf do bridge (`3f4486b8`) — preservada; não aplicar sem pedido.

## 8. Checklist de bolso

1. `git branch --show-current` + `git status -sb` + `git fetch` → estado real.
2. `git add <caminhos>` → `git status --short` → `git diff --cached` → revisão.
3. Commit com `-c user.name/…` → `git log --oneline -2` → conferir.
4. Antes do push: `git fetch` → confirmar que o remoto não avançou; push só com autorização.
5. Mensagem: porquê + evidência + escopo. SHA reportado ao proprietário/Codex.

Boa sorte! — e se o erro persistir, devolva a saída completa do comando que falhou; alguém por aqui já derrubou um `session_persistence_error` por log temporário de diagnóstico (depois revertido) e um spec com `req.on('close')` que matava o stream. O caminho seguro é sempre: isolar, medir, corrigir o mínimo, comprometer local com mensagem clara.
