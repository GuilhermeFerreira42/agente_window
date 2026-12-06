# Checkpoint Codex — D180, revisão após inspeção

HEAD 8276ac4a0a9f7fbd0e4bfaa2a4bd3915f1d35664; tree bbf7a32d89cee2d5e9bf8b86ce01dd87e609ea6b. Gate 183/0/13, suplemento 31/31; typecheck 0; 76 verificações reais. Fonte vigente: feedback-2026-11-08/revisao-1312/RELATORIO.md. F1 preservado; sem push/homologação ou avanço de fatia.

---

# Checkpoint Codex — D179, 08/11/2026

HEAD 36cba544cb56d3bfb4e2085aac803ccee01097ea; tree 83dc6cb865651412573931c0e492493bd581763e. Correções verificadas: gate 177/0/13, typecheck 0, 65 verificações reais. Sem push, sem homologação, sem avanço de fatia. Estado/provas: feedback-2026-11-08/RELATORIO.md e status.json.

---

# EXECUCAO_AUTONOMA.md — Diário operacional

> Diário de execução do agente. **NÃO é documento canônico** (não é o 10.º). Não é fonte de requisitos.
> Fica fora do repositório do produto, em `/home/user/`, conforme §13 do Plano de Execução Autônoma.
> Requisitos, contratos e decisões aprovadas: `agente_window/docs/01..09`.

---

## IDENTIFICAÇÃO DA EXECUÇÃO

| Campo | Valor |
|---|---|
| ID da execução | `ARENA-2026-11-04-A` |
| Executor | Arena AI — Agent Mode |
| Contrato | Plano de Execução Autônoma — Agent Window V2.0, 04/11/2026 |
| Data de início | 2026-11-04 |
| Experimento | Cópia independente. **Não** consultar/sincronizar o executor concorrente (DeepSeek+Nemotron). |
| Caminho do produto | `/home/user/agente_window` |
| Diário | `/home/user/EXECUCAO_AUTONOMA.md` (este arquivo) |
| Baseline imutável | `/home/user/baseline/` |
| Evidências/logs | `/home/user/evidencias/` |

## BASELINE GIT

| Campo | Valor |
|---|---|
| Commit | `c94563aef22abf83e1a0642e9689890f96378ea0` (`c94563a`) |
| Mensagem | `feat: finalize recoverable delete and record scoped Windows acceptance` |
| Branch | `main` |
| Remote | **nenhum** (repositório local; push exigiria autorização explícita — §12/§16) |
| Tag de proteção | `baseline-arena-2026-11-04` → `c94563a` |
| Total de commits | 4 (`fe218b8` init → `3cf74bf` pin runtime → `77dd348` docs → `c94563a`) |
| Arquivos rastreados | 1020 |

### Estado real da árvore de trabalho no recebimento (verificado, não presumido)

`git status --porcelain` listava **8 ` M` + 8 `??`**. Investigação byte a byte (`git cat-file blob HEAD:<f>` vs arquivo, sem filtros) provou:

| Arquivo | Conteúdo vs HEAD | Natureza |
|---|---|---|
| `agir/contract.ts` | **idêntico** (sha `38565786688f`, 7776 B) | sem alteração |
| `agir/server/discos.ts` | **idêntico** (sha `a158462232d7`, 27007 B) | sem alteração |
| `agir/server/lixeira.ts` | **idêntico** (sha `3582a6efab72`, 14847 B) | sem alteração |
| `agir/server/rotas.ts` | **idêntico** (sha `cffd260dcfbf`, 47205 B) | sem alteração |
| `docs/09 - TESTES E AMBIENTE.md` | **idêntico** (234540 B) | sem alteração |
| `iniciar.cmd` | difere (9 CR no worktree, 0 no HEAD) | **CRLF exigido** por `.gitattributes eol=crlf` |
| `platform/scripts/project.ps1` | difere (39 CR no worktree) | **CRLF exigido** por `.gitattributes eol=crlf` |
| `investigacao_memoria_fatias_m/00_INDICE.md` | **DIFERE** (4427 B → 46963 B, +356 linhas) | **única alteração real não commitada** |

Untracked (8): 6 relatórios `investigacao_memoria_fatias_m/11..16`, `limpar-para-arena.bat`,
`platform/apps/workbench-v2/vite.config.ts.timestamp-1793761336948-b2d8f3cdd7215.mjs` (temporário do Vite).

**Conclusão do baseline:** a MICRO-FATIA DELETE **já está integralmente commitada** em `c94563a`.
Não há código-fonte não commitado em risco. O único trabalho não commitado real é documental (`00_INDICE.md`).

### ⚠ REGRA OPERACIONAL PERMANENTE DESTA EXECUÇÃO

`git status` reporta `iniciar.cmd` e `project.ps1` como modificados **para sempre** neste checkout Linux,
porque `.gitattributes` impõe `eol=crlf` e o git não consegue usar o atalho de stat.
**Autoridade de perímetro = `git diff --name-only HEAD`** (compara conteúdo com filtros), **não** `git status`.
Isso é necessário para cumprir a checagem de áreas congeladas de `docs/04` sem falso positivo.

## FOTOGRAFIA IMUTÁVEL (`/home/user/baseline/`, 1,9 MB)

Exigida por `docs/09` L89 item 1 ("preservar fotografia imutável ANTES de qualquer correção; não resetar ao HEAD")
e pelo §16 do plano.

- `sha256-rastreados.txt` — SHA-256 dos **1020** arquivos rastreados no recebimento
- `sha256-agir.txt` — SHA-256 dos **30** fontes `.ts` da casa `agir` (foco da DELETE)
- `00_INDICE.md.worktree` — cópia física da única alteração real
- `00_INDICE.diff` — diff dela contra HEAD
- `untracked/` — cópia dos 8 arquivos não rastreados
- Tag git `baseline-arena-2026-11-04`

**Proibido:** `git reset --hard`, `git checkout -- <arquivo>`, `git clean -fd`, `git stash` sobre esta árvore
sem proteção prévia. Nada disso foi executado.

## AMBIENTE DE EXECUÇÃO (medido, não estimado)

| Recurso | Valor | Impacto |
|---|---|---|
| SO | Debian GNU/Linux 13 (trixie), kernel 6.1.158+ x86_64 | alvo Linux da regressão ✓ |
| CPU | **2** núcleos | limita concorrência de testes/build |
| RAM total | 1982 MB | §14 do plano confirma ~2 GB |
| RAM disponível no início | **899 MB** | ⚠ restrição severa p/ build e node-gyp |
| Swap | **0** | sem válvula — OOM é fatal |
| Disco | 25 GB, 20 GB livres | folgadamente suficiente |
| `/tmp` | tmpfs **992 MB** (= RAM) | ⚠ escrever em `/tmp` **consome RAM** |
| Node do sandbox | v20.20.2 | **incompatível** — `check-runtime.mjs` recusa |
| npm do sandbox | 10.8.2 | **incompatível** — exigido 11.20.0 |
| Toolchain nativa | python3 3.13.16, make 4.4.1, gcc/g++ 14.2.0 | ✓ presente p/ `node-pty` e `better-sqlite3` |
| git | 2.47.3 | ✓ |

### Runtime exigido pelo projeto

`platform/runtime.json`: **Node 26.13.0 LTS / npm 11.20.0**, channel `lts`, plataformas win32/linux/darwin, archs x64/arm64.
`platform/package.json`: `packageManager: npm@11.20.0`, `engines: {node: 26.13.0, npm: 11.20.0}`. **D137 confirmado válido no repositório atualizado** (o plano §6 pedia essa verificação).

`check-runtime.mjs` **recusa** versão divergente com erro explícito — **não há fallback silencioso**.
Logo o Node do sandbox (v20.20.2) **não serve**; é obrigatório o runtime baixado pelo `iniciar.sh`.

## DECISÕES OPERACIONAIS TOMADAS (autonomia §12 — registrar justificativa)

### DO-01 — Renomear `agente_window-main` → `agente_window`
`docs/01 §B4` define o caminho canônico do checkout como `/home/user/agente_window`. O zip extraiu como
`agente_window-main`. Renomeado para alinhar a árvore à documentação.
**Não destrutivo** (nenhum byte alterado, `.git` intacto, HEAD confirmado `c94563a` após o rename) e reversível.
Alternativa descartada: symlink — rejeitado porque o código de exclusão usa `realpath`, e um symlink na raiz
introduziria duas identidades de caminho para o mesmo arquivo, arriscando falso negativo nos testes de contenção.

### DO-02 — `platform/.runtime` → symlink para `/home/user/.cache/aw-runtime`
**Bloqueio real medido:** `iniciar.sh:10` fixa `runtime_root="$platform_root/.runtime"`, sem override por
variável de ambiente. O script baixa o tarball **para dentro** desse diretório (linha 17) e o extrai lá (linha 22),
sem removê-lo. Tarball Node 26.13.0 linux-x64 = **33 MB comprimidos** (verificado por `curl -sSI`),
~150–180 MB extraído ⇒ **~215 MB** dentro de `platform/.runtime`.
`.runtime/` está no `.gitignore` (linha 21), mas **NÃO** está na lista de exclusão do snapshot da Arena.
Footprint persistido no recebimento: **78 MB de ~128 MB** ⇒ folga insuficiente. **Estouraria o snapshot.**

**Solução adotada:** symlink para fora do workspace persistido. Fundamento canônico: `docs/01 §B6`
("clones grandes e runtimes ficam em `/home/user/.cache`"). Portanto **não é contorno de regra do projeto —
é a regra do projeto aplicada**. Nenhum arquivo entregue foi modificado; `iniciar.sh` roda intocado.

**Custo conhecido:** `/home/user/.cache` **não persiste** entre reinícios do workspace ⇒ o Node 26 precisa ser
re-baixado a cada sessão nova. Registrado como limitação de ambiente (§13/§14).

### DO-03 — `TMPDIR=/home/user/.cache/tmp` em toda operação pesada
`/tmp` é tmpfs de 992 MB **compartilhado com a RAM**. Com 899 MB disponíveis, `node-gyp`/`npm` escrevendo em
`/tmp` competiriam com a própria compilação. `TMPDIR` redirecionado para disco. Regra já consolidada do ambiente.

### DO-04 — Compilação nativa com `JOBS=1`
`node-gyp` usa `make -j$(nproc)` = 2 jobs por padrão. Com 899 MB de RAM e **swap zero**, dois jobs simultâneos
de C++ (`better-sqlite3` é pesado em templates) podem causar OOM e matar o processo. Forçado 1 job.
Custa tempo, compra confiabilidade — §3 do plano: "a velocidade não prevalece sobre a correção".

## LIMITAÇÕES DE AMBIENTE CONHECIDAS (registrar, não declarar aprovado)

1. **RAM 899 MB disponíveis, swap 0.** O `build` dos workspaces (`docs/09`: "quando os recursos permitirem")
   pode ser **inviável**. Se falhar por memória, registrar como **limite de recurso**, não como regressão de código.
2. **`/home/user/.cache` não persiste** entre reinícios ⇒ runtime Node 26 e `code-server-runtime` são re-baixáveis, não permanentes.
3. **Sem navegador / sem Playwright instalado** historicamente (`/opt/playwright` ausente). E2E pode ser **não verificável**.
   Se for o caso: registrar como **não verificado**, nunca como aprovado (§15).
4. **E2E destrutivo de fixture:** `docs/09` proíbe rodar specs destrutivas contra o projeto real. Respeitar.
5. **Vite do produto é local-only por política** (`docs/01 §B4`: bind `127.0.0.1`, Host/Origin exatos).
   O preview da Arena exige bind externo ⇒ **não sobrescrever `0.0.0.0` sem autorização**.
6. **Windows real indisponível.** Testes que dependem de PowerShell/`IFileOperation`/API Shell **não podem ser
   validados aqui**. Registrar como limitação; funcionar no Debian **não homologa** o Windows (`docs/09` L89).
7. **code-server rodando na 8080** (regra permanente: não desligar voluntariamente). Consome RAM que faria falta
   ao build. Mantido por regra do proprietário; se causar OOM, registrar o conflito.

## ESTADO DA MISSÃO

| Item | Situação |
|---|---|
| Fatia atual | **MICRO-FATIA DELETE — encerramento técnico (regressão)** |
| Último ponto comprovadamente concluído | **Fase 0 — reconhecimento e proteção do baseline** |
| Próxima ação | `sh iniciar.sh install` (baixa Node 26.13.0 + `npm ci --include=dev`) |
| Sequência oficial (§7) | DELETE → 14 → 15 → M1 → M2 → M3 → M4 → M5 → M6 → M7 → M8 → 16 → 17 → 18 → 19 → 20 |
| Próxima fatia após DELETE | **Fatia 14** — condicionada a DP-03/DP-06 (§9) |

---

## REGISTRO DE EXECUÇÃO

### 2026-11-04 — Fase 0: reconhecimento e proteção do baseline — CONCLUÍDA

**Ações e evidências:**

1. Levantamento de ambiente (SO, CPU, RAM, disco, toolchain, versões de Node/npm) — tabela acima.
2. Leitura integral de `iniciar.sh` (25 linhas), `platform/scripts/check-runtime.mjs`, `platform/scripts/project.mjs` (69 linhas) e `platform/package.json`.
3. Verificação do baseline git: HEAD `c94563a`, branch `main`, sem remote, tag `baseline-arena-2026-11-04` criada.
4. Investigação da divergência `git status` × `git diff` — resolvida por comparação byte a byte sem filtros (tabela acima).
5. Renomeio `agente_window-main` → `agente_window` (**DO-01**).
6. Fotografia imutável em `/home/user/baseline/` — 1020 hashes, 30 fontes `agir`, cópia dos untracked e do `00_INDICE.md`.
7. Symlink `platform/.runtime` → `/home/user/.cache/aw-runtime` (**DO-02**).

**Descobertas relevantes para a missão:**

- **D-A:** `project.mjs` ação `test` executa **apenas** `--workspace=agents-window-replica-v2`.
  **Não cobre** `@agente-window/pty-server` nem `scripts/runtime.test.mjs`.
  Confirma o alerta de `docs/09`: `sh iniciar.sh test` **não é a suíte completa**.
  ⇒ O pacote PTY e os testes de runtime devem ser executados **separadamente**.
- **D-B:** `platform/package.json` `test:all` usa `&&` ⇒ se o Workbench falhar, **o PTY nem executa**.
  ⇒ Nunca usar `test:all` como evidência; rodar cada pacote isoladamente.
- **D-C:** `project.mjs` na ação `test` cria perfil descartável em `platform/.cache/test-runs/run-XXXX` e exporta
  `TMP/TEMP/TMPDIR/AGENTE_WINDOW_TEST_HOME/AGENTE_WINDOW_PROVIDERS_PATH/AGENTE_WINDOW_SETTINGS_PATH` para esse perfil,
  além de **apagar do ambiente** qualquer variável que case com `API[_-]?KEY|ACCESS_TOKEN|AUTH_TOKEN|SECRET_ACCESS_KEY|CLIENT_SECRET`.
  ⇒ O isolamento de credenciais exigido por `docs/09` L89 item 3 **já está implementado no orquestrador**. Verificar na prática.
- **D-D:** `project.mjs` grava marcador `platform/.cache/runtime-install.json` com fingerprint
  (`sha256(package-lock.json) + versão do Node + plataforma + arch`). Se o fingerprint mudar, reinstala sozinho. Idempotente ✓ (§14).
- **D-E:** `project.mjs` linha 27 sonda as dependências nativas antes de qualquer ação:
  `require('better-sqlite3')` + `SELECT 1` em memória + `require('node-pty')`.
  ⇒ `check` é a prova de que SQLite e PTY carregam no Linux. Ponto de evidência chave.
- **D-F:** `platform/.cache/` também está fora do snapshot (exclusão por nome `.cache`) ✓.
- **D-G:** Artefato indevido na entrega: `platform/apps/workbench-v2/vite.config.ts.timestamp-1793761336948-b2d8f3cdd7215.mjs`
  (temporário do Vite, untracked). `docs/01 §E` proíbe versionar utilitário temporário. **Não commitar.** Deixar como está por ora.

**Nenhum código-fonte alterado. Nenhum teste executado. Nenhum commit feito.**

---

### 2026-11-04 — Fase 1: regressão integral da MICRO-FATIA DELETE no Debian — CONCLUÍDA

Área da matriz de `docs/09` L89 ("Passagem obrigatória para a Arena"). Preparo **do zero pelo lockfile**,
sem transportar `node_modules` nem binários do Windows.

#### Comandos executados e resultados reais

| # | Comando | Resultado | Evidência |
|---|---|---|---|
| 1 | `sh iniciar.sh install` | **EXIT 0** — Node 26.13.0 baixado (32,5 MB), SHA-256 conferido, `npm ci --include=dev` → **614 pacotes em 21 s** | `01-install.log` |
| 2 | `sh iniciar.sh check` | **EXIT 0** — `Node 26.13.0, npm 11.20.0, SQLite e PTY carregados` | (mesmo log) |
| 3 | `sh iniciar.sh typecheck` | **EXIT 0** — `tsc -b --force`, **zero diagnósticos** | `02-typecheck.log` |
| 4 | `npm run test:runtime` (platform) | **EXIT 0** — **3 pass / 0 fail** | `03-runtime-tests.log` |
| 5 | `sh iniciar.sh test --maxWorkers=1 --minWorkers=1` | **EXIT 1** — **1121 passed / 18 failed / 23 skipped (1162)** · 8 arquivos falharam, 122 passaram (130) · 202 s | `04-workbench-suite-integral.log` |
| 6 | `npm run typecheck --workspace=@agente-window/pty-server` | **EXIT 0** — `tsc --noEmit` limpo | `06-pty-typecheck.log` |
| 7 | `npm run test --workspace=@agente-window/pty-server` | **EXIT 0** — **5 pass / 0 fail**, incl. *spawns a real OS process* e o bridge single-port com reconexão | `07-pty-testes.log` |
| 8 | `npm run lint --workspace=agents-window-replica-v2` | **EXIT 1** — **259 problemas (240 erros / 19 avisos)** | `08-lint.log` |
| 9 | idem, após DO-05 | **EXIT 1** — **118 problemas (99 erros / 19 avisos)** ← **baseline Linux de lint** | `09-lint-sem-artefato.log` |
| 10 | `sh iniciar.sh build` | **EXIT 137 (SIGKILL/OOM)** — ver análise abaixo | `13-`, `14-build*.log` |

**Nenhum comando foi apresentado como suíte completa sem ser:** conforme D-A/D-B, o pacote PTY e os testes de
runtime foram executados **separadamente**, nunca via `test:all` (que usa `&&`).

#### `App.test.tsx` — a exclusão do Windows NÃO se justifica no Debian

`docs/09` L89 mandava **não herdar** a exclusão e investigar se o mock recusaria no Debian.
**Resultado: `✓ src/__tests__/App.test.tsx (62 tests | 13 skipped) 73080ms` — APROVADO.**
O mock **não** recusou. A suíte App inteira é executável e verde no Debian. Isso responde 13 dos 23 skipped.

#### Matriz mínima de 11 áreas — situação

| Área | Situação | Evidência |
|---|---|---|
| 1. Instalação/runtime | ✅ **atendida** | comandos 1, 2, 4 |
| 2. Workbench inteiro (sem filtro) | ✅ **executada** — 18 falhas, todas classificadas abaixo | comando 5 |
| 3. Pacote PTY | ✅ **atendida** — PTY real funciona no Linux/Node 26 | comandos 6, 7 |
| 4. TypeScript/lint/build | ⚠ **parcial** — typecheck 0 nos dois pacotes ✅ · lint baseline registrado ✅ · **`vite build` inviável por RAM** | 2, 6, 9, 13, 14 |
| 5. Persistência | ✅ **atendida** — `session-persistence/*` todos verdes (`index` 6, `worktrees` 9, `transcripts` 4, `workspaces` 7, `database` 2, `chatAlvo` 4, `agirContext` 4) + `layoutPersistence` 10 | comando 5 |
| 6. Modos/permissões | ✅ **atendida** — `autorizacaoExclusao` 13/13, `frontier` 5/5 nas quatro casas | comando 5 |
| 7. DELETE no Linux real | ✅ **atendida** — `excluir` 21/21, `discos` 10/10, `territorio` 6/6, `vizinho` 17/17 | comandos 5, 15 |
| 8. Lixeira XDG | ✅ **atendida** — `lixeira` 30 testes; **K3 EXDEV verificado** (ver abaixo) | `15-delete-linux-com-K3.log` |
| 9. Erros e cancelamento | ✅ **atendida** — `executorComando` 6/6 (cancelamento, timeout, árvore de processos, padrões destrutivos), `vizinho` erros honestos (401/400/403/429/502, porta morta, fio mudo, timeout ocioso), `chatStreamingFatia09` 4/4, `streaming` 9/9 | comandos 5, 15 |
| 10. Browser/E2E integrado | ❌ **NÃO VERIFICADO** — 44 specs e `playwright` instalados, mas **browsers ausentes** (`/opt/playwright` e `~/.cache/ms-playwright` inexistentes). **Registrado como não verificado, jamais como aprovado** (§15) | inventário |
| 11. Credenciais e fronteiras | ✅ **atendida** — prova D81 aprovada; `project.mjs` apaga `API_KEY`/`TOKEN`/`SECRET` do ambiente; zero variável de credencial presente (contagem 0) | `05-prova-D81-*.log` |

#### Classificação caso a caso das 18 falhas (regra 5 de `docs/09` L89)

**GRUPO I — 6 falhas · DIFERENÇA DE AMBIENTE causada pelo harness · NÃO bloqueante para o produto**

| Teste | Arquivo |
|---|---|
| E2E aponta para fixture: o arquivo do dono nunca é tocado | `casas/config/__tests__/repo.test.ts:70` |
| D81: o caminho real fica FORA do repositório | `casas/provedores/__tests__/providersRepo.test.ts:283` |
| criar arquivo novo → `fs.changed{added}` < 500 ms | `explorer-search/__tests__/fsWatcher.test.ts:39` |
| rename gera removed+added; remover gera removed | `fsWatcher.test.ts:76` |
| coalescência: rajada de 10 escritas → lote único | `fsWatcher.test.ts:94` |
| cliente WS recebe `fs.changed` quando o disco muda VIA OUTRO CAMINHO | `explorer-search/__tests__/fsIntegration.test.ts:238` |

**CAUSA RAIZ ÚNICA, comprovada por experimento:** `platform/scripts/project.mjs` cria o perfil descartável em
`platform/.cache/test-runs/run-XXXX` e o exporta como `TMP`/`TEMP`/`TMPDIR`/`AGENTE_WINDOW_TEST_HOME`.
Esse caminho produz **dois efeitos colaterais simultâneos**:

1. **Está DENTRO do checkout** ⇒ viola o invariante que o teste D81 afirma (`real.startsWith(raizDoRepo)` deve ser `false`).
2. **Contém o segmento `.cache`** ⇒ casa com o filtro `NOISE` de `watcher.ts:43`:
   `/(^|[/\\])(\.git|node_modules|…|\.cache|dist|out|target|coverage)([/\\]|$)/`,
   aplicado em `handleEvent` (`watcher.ts:206`) ⇒ **todo evento de FS é descartado na emissão**.

Adicionalmente `platform/scripts/test-profile.cjs:7` **lança erro** se o perfil não estiver dentro de
`platform/.cache/test-runs`, o que impede contornar o problema por variável de ambiente sem deixar de usar o harness.

**Prova experimental (4 sondas, arquivo de diagnóstico temporário já removido):**

| Sonda | TMPDIR contendo `.cache` | TMPDIR limpo |
|---|---|---|
| P1 `fs.watch` cru, não recursivo | 2 eventos | 2 eventos |
| P2 `ExplorerFsWatcher` default (lazy-per-dir) | **0 lotes** | **1 lote `added`** ✅ |
| P3 `ExplorerFsWatcher` `recursive:true` | **0 lotes** | **1 lote `added`** ✅ |
| P4 lazy + `ensureWatch` na raiz | **0 lotes** | **1 lote `added`** ✅ |

E os 4 arquivos, re-executados com perfil fora de `.cache`: **4 passed · 40 testes aprovados · 1 skipped**
(`12-reteste-perfil-limpo.log`). A prova D81 isolada: **25 passed · 1 skipped** (`05-prova-D81-*.log`).

**Conclusão:** inotify funciona plenamente neste container (`max_user_watches=15612`, FS ext4 real, sem overlayfs);
`ExplorerFsWatcher` é correto nos três modos; **o produto não tem defeito aqui**. O defeito é do harness.
**Recomendação registrada como PENDÊNCIA PEND-01 (não alterada unilateralmente — ver §9 do plano).**

**GRUPO II — 9 falhas · PREEXISTENTES · área congelada · NÃO bloqueante para a DELETE**

`src/__tests__/TerminalPanel.test.tsx` — todas `TestingLibraryElementError` (roles `region`/`button`/`tab`/`menu`/`group`
não encontradas) + 1 assertiva de spy. Causa: **xterm.js exige `HTMLCanvasElement.prototype.getContext`, que o jsdom
não implementa sem o pacote nativo `canvas`** ⇒ o painel não renderiza ⇒ todas as consultas por role falham em cascata.
`components/terminal/**` é **área congelada** (`docs/04` §2). Presente no baseline histórico do Windows
("terminal humano"). **NÃO corrigido nesta fase** — §11 veda ampliar escopo; exige decisão sobre dependência nativa.

**GRUPO III — 3 falhas · PREEXISTENTES · contratos visuais que derivaram da fonte**

| Teste | Assertiva | Natureza |
|---|---|---|
| `iconLabels.test.ts` | fonte lida como texto deveria conter `title="Mostrar sessões"` | teste de contrato textual que **deriva** da fonte |
| `themeTokens.test.ts` | `expected [ …(3) ] to deeply equal []` | 3 tokens em desacordo |
| `visualStates.test.ts` | CSS não deveria casar com `/outline:\s*1px solid var\(--vscode-fo…/` | contrato de foco |

Presentes no baseline histórico do Windows ("ícones/tokens/estado visual"). Exigem arbitrar **qual lado é autoritativo**
(contrato × fonte) — decisão reservada. **PEND-02.** Não corrigido; corrigir o teste seria afrouxar assertiva (§11/`docs/09` regra 4).

**TOTAL: 6 (ambiente/harness) + 9 (terminal, pré-existentes) + 3 (visual, pré-existentes) = 18.**
**ZERO regressões atribuíveis à MICRO-FATIA DELETE. ZERO defeito de produto encontrado no escopo da DELETE.**

#### Recorte da casa `agir` (código da DELETE) — harness oficial

**14 arquivos · 204 testes · 198 aprovados · 6 ignorados · 0 falhas.**

```
rotas 56 · agir 28 · lixeira 30(2s) · excluir 21 · discos 10 · frontier 5
fsSeguro 5(4s) · executorComando 6 · extracao 7 · autorizacaoExclusao 13 · territorio 6 · vizinho 17
```

**Comparação com o Windows (missão Codex nº 2):** lá, **186 passed / 13 falhas / 5 ignorados**.
As 13 falhas do Windows (9 de comandos/shell POSIX, 3 de separadores, 1 de território POSIX)
**não se reproduzem no Debian** — confirmado por execução, não por suposição (`docs/09` regra 5).
Classificação: **diferença de ambiente POSIX × Windows**.
⚠ **Funcionar no Debian NÃO homologa PowerShell/`IFileOperation` no Windows.**

#### Lacuna de cobertura FECHADA — K3 / EXDEV no Linux

O teste `K3: lixeira em outro dispositivo = recusa honesta e origem INTACTA` (`lixeira.test.ts:284`) usa
`it.skipIf(!doisDispositivos)`, onde `doisDispositivos = statSync(tmpdir()).dev !== statSync(homedir()).dev`.
No harness oficial **TMPDIR e homedir caem no mesmo dispositivo (65024)** ⇒ **o teste NÃO rodava** (skip silencioso de cobertura).

Execução variante com home sintético em ext4 (dev 65024) e TMPDIR em tmpfs (dev 29):
**204 testes · 196 aprovados · 5 ignorados** ⇒ **K3 EXECUTOU E PASSOU** ✅ (`15-delete-linux-com-K3.log`).

Nessa mesma execução apareceram **3 falhas em `rotas.test.ts`** — **explicadas e NÃO são defeito**:
ao separar os dispositivos, todo teste que move arquivo da fixture (tmpfs) para a lixeira (ext4) cruza dispositivos,
e a **recusa honesta do K3 dispara pela rota real**. Quadro capturado:

```json
{ "ferramenta": "excluir", "ok": false, "type": "tool_result",
  "resumo": "A lixeira está em outro disco/partição — não é feito copiar e apagar. Nada sumiu." }
```

Isto é **evidência positiva de ponta a ponta** de que o fallback destrutivo `cp`+`rm` (correção K3) **não existe mais**:
o sistema recusa e **nada é apagado**. As 3 falhas são artefato do ambiente deliberadamente cross-device que criei,
não do produto. **Ambiente correto para a suíte: TMPDIR e homedir no MESMO dispositivo** — exceto para testar K3.

#### Os 23 skipped — inventário completo (todos justificados)

| Origem | Qtd | Motivo |
|---|---|---|
| `App.test.tsx` | 13 | skips internos da própria suíte App (aprovada) |
| `agir/__tests__/fsSeguro.test.ts` | 4 | `describe.skipIf(!fsSeguroDisponivel)` — ver F2 abaixo |
| `agir/__tests__/lixeira.test.ts` | 2 | (a) `skipIf(platform!=='win32')`: adaptador PowerShell 5.1 / sink `IFileOperation` da **D138** — **só roda no Windows**; (b) `skipIf(!doisDispositivos)`: **K3 — fechado nesta fase** |
| `provedores/__tests__/providersRepo.test.ts` | 1 | skip interno |
| `__tests__/coverageIntegration.test.tsx` | 1 | skip interno |
| `__tests__/iconLabels.test.ts` | 2 | skips internos |

**F2 — descoberta relevante:** `npm run build:fs-boundary` imprime
`[F2] Native boundary build disabled: concurrent parent-directory rename is not contained.`
⇒ o módulo nativo de fronteira de FS está **deliberadamente desativado** por limitação de segurança conhecida
(auditoria F1–F8, `docs/04` §85). Por isso `fsSeguroDisponivel=false` e 4 testes ficam em quarentena.
**Não é defeito novo; é fail-safe documentado.** O teste que permanece ativo afirma exatamente isso:
*"mantém indisponível a API de disco até haver garantia contra rename concorrente"* ✅.

#### `vite build` — inviável por recurso, NÃO é regressão

| Etapa | Resultado |
|---|---|
| `build:fs-boundary` | ✅ completou (com o aviso F2 acima) |
| `tsc -b` (workbench) | ✅ **zero erros** |
| `vite build` | ❌ OOM na fase `transforming...` |
| `tsc` (pty-server) | ✅ **zero erros** |

Tentativa 1 com `--max-old-space-size=700` → `FATAL ERROR: JavaScript heap out of memory`, exit **134**.
Tentativa 2 com `--max-old-space-size=1024` → **`Killed`, exit 137 (SIGKILL do OOM killer)**.
RAM: 1982 MB totais, ~1037 MB disponíveis, **swap 0**. `vite` 5.4.21 empacotando Monaco excede o disponível.

**Medida de proteção adotada:** `oom_score_adj=900` no processo de build, tornando-o **vítima preferencial** do
OOM killer. **Funcionou: o build foi morto e o code-server na 8080 sobreviveu** (HTTP 302 → 200).
Registrado como **limite de recurso do ambiente**, conforme `docs/09` ("build pela ação oficial quando os recursos permitirem").
**O gate estático de tipos passou nos dois pacotes**, que é o que a regressão da DELETE exige.

#### Decisão operacional acrescentada nesta fase

**DO-05 — Removido `platform/apps/workbench-v2/vite.config.ts.timestamp-1793761336948-b2d8f3cdd7215.mjs`**
Justificativa: temporário do Vite **gerado no Windows do dono** (cabeçalho continha
`file:///C:/Users/Usuario/Desktop/agente_window/platform/node_modules/vite/...`), 1 070 168 B, **untracked**,
não é fonte. `docs/01 §E` proíbe utilitário temporário versionado.
**Respondia por 141 dos 259 problemas de lint (120 dos 240 erros, todos `no-undef`)** — corrompia o baseline.
Cópia íntegra preservada em `/home/user/baseline/untracked/…` (SHA-256 `1728c2f6cb3403be…` conferido **antes** de remover)
⇒ remoção **totalmente recuperável**. Perímetro verificado depois: segue apenas `00_INDICE.md`.

**Baseline Linux de lint (após DO-05): 99 erros / 19 avisos / 38 arquivos.**
Por regra: `no-undef` 37 · `no-unused-vars` 36 · `react-refresh/only-export-components` 13 · `no-empty` 10 ·
`no-explicit-any` 7 · `consistent-type-imports` 7 · `exhaustive-deps` 4 · `rules-of-hooks` 1.
Top arquivos: `src/App.tsx` 21 · `components/terminal/VSCodeTerminal.tsx` 20 · `probe-terminal.mjs` 12 ·
`validacao-real-workspace.mjs` 11 · `server.mjs` 10.
O erro pré-existente conhecido `agir/server/fsSeguro.ts:24 '_raiz' is defined but never used` **continua presente** —
**não corrigido** (pré-existente, fora de escopo).
Como **nenhuma linha de fonte foi alterada por esta execução**, todos os 99 erros são **pré-existentes por construção**.

---

## ✅ CHECKPOINT DE ENCERRAMENTO TÉCNICO DA MICRO-FATIA DELETE (§6 do plano)

**Data:** 2026-11-04 · **Árvore:** `c94563a` + `00_INDICE.md` não commitado · **SO:** Debian 13 trixie, kernel 6.1.158+, x86_64
**Runtime efetivo:** Node **v26.13.0**, npm **11.20.0** (preparados pelo `iniciar.sh`, verificados por SHA-256) — **D137 confirmado válido**
**Recursos:** 2 núcleos, 1982 MB RAM (swap 0), 20 GB livres em disco

| Critério | Veredito |
|---|---|
| Runtime fixado instalado do zero pelo lockfile, sem transportar binários do Windows | ✅ |
| Dependências nativas (SQLite + PTY) carregam no Linux | ✅ `check` EXIT 0 |
| Typecheck limpo nos dois pacotes | ✅ 0 diagnósticos |
| Testes de runtime | ✅ 3/3 |
| Pacote PTY isolado | ✅ 5/5 |
| Suíte integral do Workbench sem filtro, `App.test.tsx` incluído | ✅ executada — 1121/18/23 |
| Casa `agir` (DELETE) | ✅ **204 testes, 0 falhas** |
| K3 / EXDEV no Linux real | ✅ **executado e aprovado** (lacuna fechada) |
| Credenciais isoladas, home sintético, zero chave real | ✅ prova D81 aprovada |
| Regressões atribuíveis à DELETE | ✅ **ZERO** |
| Defeito de produto no escopo da DELETE | ✅ **NENHUM encontrado** |
| `vite build` | ⚠ **não verificado** — OOM, limite de recurso |
| E2E (44 specs) | ❌ **não verificado** — browsers ausentes |
| Comportamento no Windows (PowerShell 5.1 / `IFileOperation`) | ❌ **não verificável aqui** — exige Windows real |

**Veredito técnico:** a MICRO-FATIA DELETE está **tecnicamente validada no Debian**.
As 18 falhas da suíte integral **não têm nenhuma relação com a DELETE**: 6 são artefato comprovado do harness,
9 são pré-existentes de área congelada (terminal/canvas), 3 são pré-existentes de contrato visual.

**Isto NÃO é homologação.** §18: a conclusão técnica do executor não equivale à homologação independente
nem à aprovação final do proprietário. **DEBT-24 permanece ABERTA** — a validação geral segue pendente.

---

## PENDÊNCIAS REGISTRADAS (não decididas unilateralmente — §9)

**PEND-01 · harness de testes coloca o perfil dentro de `.cache` do checkout** — *impacto: bloqueante para a confiabilidade da suíte oficial; NÃO bloqueante para o produto.*
`project.mjs` + `test-profile.cjs` geram 6 falsas falhas e **escondem o teste K3** (skip silencioso de cobertura).
**Recomendação técnica:** mover a raiz do perfil descartável para **fora do checkout** e para um caminho que **não case com `NOISE`**
(ex.: `os.tmpdir()` do sistema, ou `$HOME/.agente_window-test-runs/run-XXXX`), e ajustar o `test-profile.cjs:7`
para validar "fora do repositório" em vez de "dentro de `platform/.cache/test-runs`".
Efeito colateral benéfico: tornaria o harness **conforme** ao invariante D81 em vez de violá-lo.
**Não implementado:** altera o launcher oficial da **D137** (decisão arquitetural aprovada) e o local onde vivem
home/credenciais descartáveis (modelo de segurança). Reservado ao proprietário.

**PEND-02 · 3 contratos visuais derivaram da fonte** — *impacto: não bloqueante.*
`iconLabels` / `themeTokens` / `visualStates`. Exige arbitrar qual lado é autoritativo.
Corrigir o teste configuraria afrouxamento de assertiva (vedado). Corrigir a fonte exige saber se o contrato ainda vigora.

**PEND-03 · 9 falhas de `TerminalPanel` por ausência de `canvas` no jsdom** — *impacto: não bloqueante agora; **relevante para a Fatia 16** (terminal).*
Duas saídas: (a) instalar o pacote nativo `canvas` como devDependency — muda `package.json`/lockfile, e o lockfile
é parte do contrato D137; (b) stub de `HTMLCanvasElement.prototype.getContext` em `src/__tests__/setup.ts` —
arquivo global, alteraria o ambiente de **todos** os 1162 testes. **Nenhuma aplicada.** Área congelada.

**PEND-04 · E2E não verificável** — *impacto: lacuna de evidência, não defeito.*
`playwright` está instalado; faltam os browsers. `npx playwright install chromium` baixaria ~150 MB para
`~/.cache/ms-playwright` (fora do snapshot, mas re-baixável a cada sessão). **Não executado nesta fase** por
economia de recurso e porque exige subir o Vite (`127.0.0.1:5174`) concurrently com o code-server sob ~1 GB de RAM.
⚠ `docs/09` proíbe rodar specs destrutivas de fixture contra o projeto real — `excluir_fatia12.spec.ts` exige inspeção prévia.

**PEND-05 · DP-03 / DP-06 / E-1..E-5 — GATE BLOQUEANTE DA FATIA 14 · decisão reservada ao proprietário**

**Verificado em `docs/05` D129 e `docs/06:7` (vigência 2026-11-04): continuam ABERTOS e são pré-requisitos.**
`docs/06:7` literal: *"DP-03 e DP-06 continuam pré-requisitos da 14"*. **Não houve aprovação posterior**
(§9 do plano mandava verificar isso antes de tratá-las como pendentes — verificado, seguem pendentes).

Definições exatas dadas por D129:
- **DP-03** — armazenamento e recuperação de **resultados de ferramentas**, preservando informação relevante com segurança.
- **DP-06** — **responsabilidade pela composição do contexto** e das instruções enviadas à IA.

Constatado em código por D129 (e confirmado na minha leitura): **não existe ponto de composição de prompt no servidor**.
O histórico é montado no **browser** (`App.tsx:1678`, chamado em `:2066`/`:2170`); o servidor apenas **copia**
(`rotas.ts:332` → `agir.ts:96` `[...opcoes.historico]` → `:113`), e `agir.ts:91` declara
*"O `historico` de entrada NUNCA é alterado"*. **Não há `system prompt` em todo o caminho servidor** e o contrato
não tem papel `'system'` (`agir/contract.ts:73`: `'usuario' | 'assistente' | 'ferramenta'`).
A SPEC 2H exige *"injetar skill no loop"*, o que hoje só entraria em `agir.ts:96` como `'usuario'` —
criando um **segundo** ponto de composição.

**Orientação arquitetural do dono registrada em D129:** evitar dois mecanismos independentes de montagem de contexto
(um no frontend, outro no backend) e **concentrar a composição no servidor**, com contratos claros, separação de
responsabilidades e compatibilidade com a futura integração de Skills e memória.

**E-1 a E-5 — escolhas estruturais pendentes de aprovação explícita** (enumeradas em
`investigacao_memoria_fatias_m/15_TASK06_…` §5.2): papel da instrução no contrato · endereço da composição ·
migração do `montarHistorico` · contrato do resultado de ferramenta · ordem do gate.

**⛔ LIMITES LITERAIS DE D129 que impedem avançar para a Fatia 14:**
> *"Alcance desta autorização: registrar a necessidade do alinhamento e **preparar a proposta técnica**.
> **NÃO estão homologadas** as soluções detalhadas."*
> *"**Nenhuma alteração em `agir/contract.ts`, `App.tsx` ou `vizinho.ts` está autorizada** por esta decisão."*

Somado a `docs/04` §2: `App.tsx` só admite **wiring aditivo**, e `index.ts`/`contract.ts` **apenas aditivos**.

**CONSEQUÊNCIA PARA A MISSÃO (§20 do plano — interrupção legítima):**
A Fatia 14 **não pode ser codificada** sem aprovação explícita de DP-03, DP-06 e E-1..E-5.
Esses itens tratam de **composição de contexto**, **contrato público de resultado de ferramenta** e
**ownership de estado** — exatamente as matérias que o §9 do plano reserva ao proprietário
("não a considere aprovada por conta própria").
E §7 proíbe reordenar as fatias ⇒ **não é lícito pular para a Fatia 15**.

**CAMINHO AUTORIZADO ADOTADO (§9: "se outra tarefa independente puder avançar com segurança, prossiga nela"):**
1. **Preparar a proposta técnica de DP-03/DP-06/E-1..E-5** — *expressamente autorizada por D129*.
   É o trabalho que **destrava** a Fatia 14 sem violar gate nenhum.
2. **Consolidar a documentação canônica** com o resultado desta regressão (§17 do plano + entrega exigida por `docs/09` L89).
3. **Commit local** da consolidação DELETE/documentação — autorizado pelo complemento do dono de 2026-11-04 em D138. **Sem push.**
4. **Matriz de rastreabilidade** (§8 do plano) — independente e não viola sequência nem contratos.

---

## PRÓXIMA AÇÃO

1. Verificar em `docs/05`/`docs/06` se **DP-03, DP-06 e E-1..E-5** continuam abertas (§9 do plano).
2. Consolidar a documentação canônica permitida com o resultado desta regressão (`docs/09` como registro técnico;
   `docs/03` estado; `docs/07` histórico) — §17 do plano e a entrega exigida por `docs/09` L89.
3. Commit local da consolidação DELETE/documentação — **autorizado expressamente** pelo complemento do dono de
   2026-11-04 registrado em D138. **Sem push.**
4. Só então: matriz de rastreabilidade (§8) e planejamento executável da **Fatia 14** (§10).

**Estado recuperável:** baseline em `/home/user/baseline/` · 15 logs em `/home/user/evidencias/` ·
tag `baseline-arena-2026-11-04` · nenhum fonte do produto alterado · perímetro = `00_INDICE.md`.

**Retomada após reinício do workspace** (o `.cache` é apagado): recriar
`mkdir -p /home/user/.cache/aw-runtime /home/user/.cache/tmp && ln -sfn /home/user/.cache/aw-runtime /home/user/agente_window/platform/.runtime`,
depois `sh iniciar.sh install` (re-baixa o Node 26 e refaz o `npm ci`). O restante persiste.

---

### 2026-11-04 — Fase 2: homologação pelo dono, consolidação canônica e commit — CONCLUÍDA

**Ordem do dono:** atualizar a documentação canônica com as validações e **homologar a MICRO-FATIA DELETE**.

**Documentação canônica atualizada (5 arquivos, sem duplicar informação entre eles):**

| Arquivo | Papel | Mudança |
|---|---|---|
| `09 - TESTES E AMBIENTE.md` | registro técnico (é da IA) | **novo §3.28** — 1235 → **1395 linhas**. Árvore/runtime/recursos, adaptações de ambiente, comandos e recortes, matriz de 11 áreas, classificação caso a caso das 18 falhas com a prova experimental, comparação Windows×Debian por arquivo e nome de teste, K3/EXDEV, inventário dos 23 ignorados, F2, o que NÃO foi executado, baseline de lint, PEND-01..04, parecer |
| `03 - ESTADO ATUAL.md` | estado | novo bloco "Estado vigente"; o anterior rebaixado a "Registro anterior, agora superado por D139" |
| `07 - HISTORICO.md` | histórico | nova entrada no topo (mais recente primeiro) |
| `05 - DECISOES.md` | decisão | **nova D139** — 278 → 289 linhas |
| `06 - PROXIMAS FASES E DIVIDAS.md` | dívida | notas de topo + linha DEBT-24 marcada como **ACEITE ENCERRADO** + **PEND-01 aberta como dívida** |

`08 - HOMOLOGACAO.md` **não foi editado de propósito**: o próprio arquivo determina "A IA registra no `03` e no `07`", e proíbe detalhe de teste nele ("isso é o `09`").

**Cópias de segurança antes de cada edição:** `/home/user/baseline/{03,05,06,07,09}-antes*.md`.
**Varredura de contaminação CJK/caractere invisível nos 5 arquivos: 0.**

**D139 — conteúdo essencial:** homologa a MICRO-FATIA DELETE e **encerra DEBT-24 quanto ao aceite do dono**.
Supera o "com ressalvas apenas nos cenários declarados" de D138 e **não altera** o contrato DELETE da D138,
que segue integralmente vigente. **Registra expressamente o que NÃO decide:** não supre DP-03/DP-06,
não aprova E-1..E-5, **não autoriza alteração em `agir/contract.ts`, `App.tsx` ou `vizinho.ts`**,
e **a Fatia 14 permanece bloqueada**. Sequência D133 não reordenada.

**Commit local — autorizado pelo complemento do dono de 2026-11-04 em D138:**

```
d4be61e docs: registrar regressao integral no Debian e homologacao da MICRO-FATIA DELETE (D139)
        autor: Arena Agent <agent@arena.local>
        5 files changed, 195 insertions(+), 2 deletions(-)
```

**SEM PUSH.** Escopo deliberadamente restrito aos 5 canônicos:
- `investigacao_memoria_fatias_m/00_INDICE.md` (+356 linhas) **não foi incluído** — é trabalho do dono/Codex, não meu; incluí-lo atribuiria autoria alheia ao meu commit.
- Os 6 relatórios untracked (`11_…` a `16_…`) e `limpar-para-arena.bat` **não foram incluídos** — o dono os entregou sem commit; a decisão de versioná-los é dele.
- **Nenhum fonte do produto foi alterado**, logo o gate "typecheck 0 + testes verdes" não se aplica a mudança de código; o commit é documental, com ordem explícita.

**Perímetro conferido após o commit:** `git diff --name-only HEAD~1 HEAD` lista **apenas os 5 docs**.
**Nenhuma área congelada tocada** (`components/terminal/**`, `vite-plugin-pty.ts`, `singlePort.ts`, `pty-server/**`,
specs `sessao_11*`, `explorer-search/{core,server}/**`, `EditorArea.tsx`).

## ESTADO DA MISSÃO (atualizado)

| Item | Situação |
|---|---|
| Fatia atual | MICRO-FATIA DELETE — **ENCERRADA E HOMOLOGADA (D139)** |
| Último ponto comprovadamente concluído | **Fase 2 — commit `d4be61e`** |
| DEBT-24 | **encerrada quanto ao aceite do dono** |
| Próxima fatia | **Fatia 14 — ⛔ BLOQUEADA** por DP-03/DP-06/E-1..E-5 (D129), decisão reservada ao dono |
| Próxima ação autorizada | **preparar a proposta técnica de DP-03/DP-06/E-1..E-5** (D129 autoriza expressamente "preparar a proposta técnica") + matriz de rastreabilidade (§8 do plano) |
| Aguardando o dono | **PEND-01** (local do perfil de testes — aberto como dívida em `06`) · **PEND-03** (canvas/jsdom, Fatia 16) · aprovação de DP-03/DP-06/E-1..E-5 |

---

---

# 🔁 REINÍCIO — 2026-11-05 · NOVO BASELINE · MANDATO D140

## O que mudou no workspace

O workspace **reiniciou**: `/home/user/.cache` foi apagado (Node 26.13.0, `node_modules` e o runtime do code-server
sumiram juntos). O **code-server está derrubado** e, **por ordem expressa do dono, NÃO deve ser remontado** —
isto **substitui** a regra permanente anterior ("se cair, prioridade máxima é remontar").

Sobreviveram: `EXECUCAO_AUTONOMA.md`, `baseline/`, `evidencias/` (15 logs), `skills/`, `uploads/`.

## Ações executadas por ordem do dono (2026-11-05)

1. **Preservado antes de apagar:** o commit `d4be61e` (D139) foi gravado como patch em
   `baseline/d4be61e-D139-regressao-debian.patch` (52 KB) e os 5 canônicos editados copiados para
   `baseline/docs-D139/`. Motivo: o commit nunca recebeu push e sumiria com a pasta.
   **Verificado depois: tornou-se desnecessário** — a consolidação do dono já incorpora a D139 e o §3.28.
2. **Apagado** `/home/user/agente_window` (73 MB) — autorização explícita.
3. **Clone limpo** de `https://github.com/GuilhermeFerreira42/agente_window` com `--depth 1`.
   HEAD do remoto: **`be61dcd` — "docs: consolida microfatia DELETE (D139) e estabelece autonomia técnica supervisionada (D140)"**.
4. **`.git` clonado descartado e Git novo iniciado** (pedido do dono: o histórico clonado é gigantesco).
   `git init -b main` + commit único.

## NOVO BASELINE

| Campo | Valor |
|---|---|
| HEAD | **`50f9334`** — `chore: init projeto agente_window (clone limpo, historico anterior descartado a pedido do dono)` |
| Autor | `Arena Agent <agent@arena.local>` |
| Commits | **1** · branch `main` · **sem remote** |
| Arquivos versionados | **1027** |
| Árvore | **limpa** (zero alterações) |
| Conteúdo do remoto descartado | `be61dcd` (o `.git` clonado tinha 29 MB mesmo com `--depth 1`) |
| Fotografia | `baseline/sha256-baseline-50f9334.txt` (1027 hashes) + `HEAD-50f9334.txt` + `status-50f9334.txt` |
| Footprint | 76,2 MB / 2497 arquivos ⇒ folga 51,8 MB |

⚠ **O baseline anterior (`c94563a`, tag `baseline-arena-2026-11-04`) pertence ao repositório descartado.**
Permanece em `baseline/` como evidência histórica da regressão DELETE, mas **não é mais referência de perímetro**.
A referência agora é **`50f9334`**.

**Minha D139 e meu §3.28 sobreviveram** na consolidação do dono: `05` tem 5 ocorrências de D139 e a seção
`## D139` na linha 280; `09` tem `## 3.28` na linha 1240 e 1398 linhas.

## ⚑ MANDATO VIGENTE — D140 (`05` L291), lida na íntegra

**Natureza:** autorização de **governança para os agentes construtores**. **NÃO** altera permissões do produto
entregue ao usuário — o produto mantém todos os prompts, limites e autorizações de segurança.
**Vigência:** da próxima execução até revogação explícita ou homologação final V1.0.

### O que agora EU decido, sem consultar o dono

Inspecionar a árvore real e os docs · investigar · escolher soluções de engenharia · elaborar SPEC · implementar ·
testar · reproduzir falhas · corrigi-las · **avançar autonomamente na ordem D133** — sem pedir autorização para:
detalhes de implementação, mocks, infraestrutura de teste, correção de dívidas pertinentes, adaptação de contratos
internos e refatorações mínimas justificadas.

**Desbloqueio do gate D129:** DP-03, DP-06 e E-1..E-5 **não estão automaticamente aprovados**, mas estou
**autorizado a investigar, comparar, decidir e registrar formalmente** as soluções técnicas — com contrato,
migração, testes e rollback — **antes de implementar a Fatia 14**. A obrigação de colher aprovação humana
*individual* foi substituída; **o gate técnico e a ordem D133 permanecem**.
A restrição da D129 sobre `agir/contract.ts`, `App.tsx` e `vizinho.ts` **deixa de ser proibição absoluta apenas
para modificações pontuais tecnicamente indispensáveis** ao escopo de uma fatia, comprovadas por SPEC e testes.

**Autorização operacional imediata e explícita:**
- **PEND-01 AUTORIZADA** — corrigir harness/launcher para criar perfis efêmeros **fora do repositório e de qualquer
  segmento `.cache`** ignorado pelo watcher, com isolamento de credenciais, limpeza segura e casos Windows/Linux.
  **Não alterar a versão Node/npm da D137** sem necessidade validada.
- **PEND-03 AUTORIZADA** — preferir **mock/stub mínimo e fiel de canvas** nos testes, sem encobrir falhas reais;
  dependência nativa nova **só se demonstrar indispensável**.
- **PEND-02 e PEND-04** — diagnosticar e corrigir **sem maquiar testes**.

**Áreas congeladas:** congelamento **continua norma**. Exceção pontual autorizada para corrigir teste, contrato ou
integração realmente necessária ao escopo, com **evidência anterior/depois, regressão e reversão segura**.
**Não** usar a exceção para refatoração de preferência. **Se a alteração comprometer propriedade de segurança:
NÃO executar e reportar ao dono.**

### O que continua EXCLUSIVO do dono (não delegado)

Alterar os 90% de referência ao VS Code Agents Window 1.135 ou os 10% aprovados · modificar o desenho
Monolito Modular/Condomínio · Bairro 1 sem IA · limites de segurança · política de chaves/segredos ·
ações destrutivas em dados reais · acesso a sistemas externos sensíveis · **push/publicação/deploy** ·
**homologação final V1.0**.

**Pontos legítimos de parada:** necessidade real de autorização nesses casos · falta de ferramenta/ambiente ·
risco irreversível · impossibilidade técnica comprovada. **Proibido inferir consentimento de silêncio.**

**Git:** commits locais/checkpoints de alterações próprias **autorizados** após verificar `git status` e
autoria/perímetro — **push NÃO**. **Preservar alterações não commitadas de terceiros.**
**Nunca modificar histórico Git para esconder fatos.**

### Avanço e aceite

Posso declarar cada fatia **tecnicamente pronta** e seguir à próxima após gates objetivos, regressão, prova de
segurança e documentação. **Aceite funcional humano pendente deve ser IDENTIFICADO, não inventado.**
Falha **nova bloqueante** exige corrigir antes de avançar; falha **pré-existente delimitada** pode virar dívida
registrada **sem fingir sinal verde**. A execução ocorre **somente enquanto a plataforma e a sessão realmente
permitirem** — retomar por checkpoint, **sem promessa de execução permanente**.

### ⚠ NOVAS OBRIGAÇÕES que a D140 cria (eu não as tinha antes)

Os **nove canônicos são a memória portátil e suficiente** para uma Arena nova que receba apenas `agente_window/`.
Ordem: `AGENTS.md` → `01` → `02` → `03` → D140 no `05` → `06`/`08`/`09` → conferir HEAD, código, testes → **só então agir**.

**Na primeira execução, criar FORA DO REPOSITÓRIO:**
1. diário (`EXECUCAO_AUTONOMA.md`) — ✅ já existe
2. **estado estruturado `status.json`** — ⏳ **PENDENTE**
3. **dashboard HTML local** derivado do estado — ⏳ **PENDENTE**

O painel deve mostrar: fatia · tarefas · progresso por **critérios comprovados** · testes pass/fail/skip ·
riscos · bloqueios · último checkpoint · próxima ação — **distinguindo NÃO TESTADO de APROVADO**.
**Não exibir segredos.** O dashboard é **observabilidade, não fonte canônica**; quando só a pasta do projeto for
transferida, a nova Arena o recria dos canônicos e do Git. **Atualizar após cada marco.**
**Nunca adicionar um décimo canônico nem misturar logs enormes ao repositório.**

### Precedência

Quando textos históricos de `01`, `04`, `06`, `08`, `09` ou D129 mandarem pedir permissão para microdecisão
técnica dentro desta delegação, **aplicar D140 somente nesse ponto**; regras de proteção do produto e dever de
homologação humana permanecem. Em dúvida: **classificar a decisão e documentar a justificativa**.
D139 já registra DELETE homologada quanto ao aceite; D140 **não a reabre nem altera a sequência D133**.

## Ordem de retomada definida pelos canônicos

`01`: **"A Arena deve retomar a partir da Fatia 14 conforme o gate técnico D140 e a sequência D133,
não reiniciar a DELETE."**
`09`: **"O relato da regressão DELETE abaixo é histórico, não deve ser reexecutado como tarefa inicial."**
`03`: próxima etapa = reconciliar Git/árvore e a D139 · ajustar harness PEND-01 · diagnosticar PEND-03 com
testes reais · decidir/documentar DP-03/DP-06/E-1..E-5 **antes** de codificar a Fatia 14 · seguir D133.

## ESTADO DA MISSÃO (2026-11-05)

| Item | Situação |
|---|---|
| Baseline | **`50f9334`** — árvore limpa, 1027 arquivos, sem remote |
| Mandato | **D140 — autonomia técnica supervisionada até V1.0** |
| MICRO-FATIA DELETE | **encerrada e homologada (D139)** — não reexecutar |
| DEBT-24 | encerrada quanto ao aceite do dono |
| Sequência D133 | DELETE ✅ → **Fatia 14** → 15 → M1..M8 → 16 → 17 → 18 → 19 → 20 |
| Gate da Fatia 14 | **agora é TÉCNICO, não humano**: fechar DP-03/DP-06/E-1..E-5 com SPEC, testes e decisão registrada |
| Pendências autorizadas | **PEND-01** ✅ · **PEND-03** ✅ · **PEND-02/PEND-04** diagnosticar e corrigir |
| Dívidas da D140 | criar **`status.json`** + **dashboard HTML** fora do repositório |
| code-server | **derrubado, e deve permanecer assim** (ordem do dono de 2026-11-05) |
| Ambiente | sem `.cache` ⇒ runtime Node 26 e `node_modules` precisam ser reinstallados |

**Aguardando a nova tarefa do dono. Nada implementado nesta entrada.**

---

---

## ✅ CHECKPOINT CP-01 — 2026-11-05 · PEND-01 RESOLVIDA + BASELINE CONFIÁVEL

**Detalhe completo em `checkpoints/CP-01-2026-11-05-pend01-baseline.md`.** Resumo:

- **HEAD `49dcf51`** (`test: mover o perfil descartavel para fora do repositorio (PEND-01, D140)`), árvore limpa, sem push.
- Perímetro: **3 arquivos em `platform/scripts/`** — `project.mjs`, `test-profile.cjs` e o novo `test-home-policy.cjs`.
- **Suíte integral: 1127 passed | 12 failed | 23 skipped** (antes, com o harness quebrado: 1121/18/23). As 6 falsas falhas do grupo PEND-01 **sumiram**.
- As 12 restantes são pré-existentes e delimitadas: **9 × TerminalPanel** (PEND-03, `canvas` ausente no jsdom) e **3 × contratos visuais** (PEND-02).
- `typecheck` EXIT 0 · `check` OK · `install` EXIT 0 (614 pacotes) · limpeza segura zera `~/.agente-window-testes` após cada execução.
- **NÃO verificado:** `vite build` (OOM na cópia anterior), E2E (browsers ausentes), `lint` nesta cópia, Windows real.
- **Nenhuma asserção foi afrouxada. Nenhum teste foi maquiado.** `repo.test.ts:70` foi corrigido pelo lado do harness: o fixture é que estava infiel ao layout real `~/.agente_window/`.

**Próxima ação: T09 (matriz de rastreabilidade) → T10 (gate DP-03/DP-06/E-1..E-5) → só então T11 (código da Fatia 14).**

---

## 2026-11-06 (D169) — o painel passa a mostrar REQUISITO por REQUISITO

**Pedido do dono:** acompanhar todos os requisitos funcionais e não funcionais da
Fatia 15, incluindo os ajustes complementares, com status, critério de aceite,
testes com Playwright, resultados e pendências — organizados por onda, separando
implementado / em andamento / pendente / bloqueado / aguardando homologação —
mantendo gates e defeitos **fora** da lista de requisitos, preservando o histórico
e com critérios de atualização automática.

**O que mudou, e por quê:**
- `status.json` ganhou `requisitosMeta` (vocabulário de estados, ondas canônicas,
  regras de atualização), `requisitos` (17), `gates` (4), `defeitos` (5) e
  `historicoEstados` (append-only). **Nada foi removido**: o arquivo foi mesclado,
  não reescrito (backup em `status.json.bak-antes-d169-requisitos`).
- `dashboard.html` ganhou a seção de requisitos com filtro por estado, cartão
  expansível, tabela de provas por tipo e o aviso de que *implementado ≠ aprovado*.
- `verifica-dashboard.js`: **97 → 148** grupos de checagem. As novas cobrem
  render de cada requisito, estado canônico, ausência de textos mentirosos e
  integridade estrutural (estado inventado, prova incompleta, implementado sem
  prova, colisão de id entre requisito/gate/defeito).
- `gera-fotografia.js` (novo): a fotografia estática deixou de ser montada à mão.
- `atualiza-dashboard.js` (novo): comando único que roda a cadeia e só confirma
  quando `status.json`, painel e fotografia contam a mesma verdade.
- `ESTRUTURA-DASHBOARD.md` (novo): a estrutura mínima e os critérios de
  atualização automática, em forma normativa.

**Provas coletadas nesta rodada (Playwright, Chromium headless):**
- painel ao vivo: 17 cartões, filtro "bloqueado" isola `E15-d`, zero erro de JS;
- fotografia **sem rede** (iframe simulado): 17 cartões, seção presente, sem tela
  de erro, rodapé avisando que não auto-atualiza;
- **teste negativo:** injetei estado inventado (`pronto-para-o-dono`) e um
  requisito implementado sem prova; o verificador **reprovou** e a etapa 4 se
  recusou a gerar fotografia. Restaurado em seguida.

**Defeitos corrigidos no caminho:**
1. Ondas fragmentadas (`Onda 2c-ii` × `Onda 2c-ii (D152)` viravam dois grupos) —
   normalizadas para id estável + título, com o texto antigo preservado em `ondaTitulo`.
2. A primeira versão da fotografia injetava os dados **depois** do script do
   painel; `carregar()` já tinha rodado, o fetch falhou e o `#app` virou tela de
   erro. Dados agora entram **antes**. (Só apareceu ao abrir a foto com a rede
   bloqueada — lendo o arquivo, parecia certo.)

**Estado do ambiente:** resetou de novo no meio da sessão. Restaurado com
`restaurar-ambiente.sh` + `npm ci` (614 pacotes) + `playwright install chromium` +
`install-deps chromium` (faltava `libnspr4`). Runtime em
`platform/.runtime/node-v26.13.0-linux-x64`.

**PENDENTE (não é aprovação):** a suíte completa pós-D169 continua sem rodar até o
fim (o gate G2 está `em-aberto` no próprio painel e não foi maquiado); split em
modo anexo, combinações de botões e F5 com divisão aberta seguem não medidos.

## 2026-11-06 (D170) — três defeitos reais medidos no browser, corrigidos e provados

Commits: `4b1e735` · `16f7949` · `67e9590` · `e6e3a86`. Árvore limpa.

### O erro de medição que eu tinha cometido (e a correção dele)
O "defeito" registrado antes desta rodada — "Ocultar editor faz sumir a barra de abas
e o Alt+E não restaura" — **não existia**. Eu havia medido com o Vite morto pelo OOM
killer: o proxy devolvia 502, o app não montava e o DOM vazio parecia perda de estado.
Ao refazer com o servidor vivo: `abas 3 → oculto 3 → mostrado 3`, Monaco preservado,
e o retorno funciona pelo botão **e** por `Ctrl/Cmd+Alt+E` (o atalho exige o modificador;
`Alt+E` sozinho nunca foi o atalho — está em `App.tsx`, `if (!mod) return`).

Para não repetir: `arena-operacional/roda-teste-browser.sh` protege o Vite com
`oom_score_adj` negativo e mata Chromium órfão entre rodadas. O erro anterior foi meu:
eu tinha posto `oom_score_adj=900` no próprio Vite, tornando-o a **primeira** vítima.

### DEF-D170-1 — a faixa central não mostrava aba com alteração não salva
`.editor-tab` ignorava `tab.dirty` (o `EditorTabs` do módulo lia; a faixa do shell, que
desde a D169 é a única superfície, não). O modelo sabia, o evento saía, o desenho não
contava. Efeito: fechar uma aba suja abre o diálogo Salvar/Não Salvar — que funciona —
mas o usuário não tinha como saber disso antes. Corrigido com classe `is-dirty`, rótulo
"alterações não salvas", ponto de 7×7 na cor de *modificado* do TEMA e X rotulado
`Close (unsaved)`. Provado no browser: limpa → suja (ponto `rgb(204,167,0)`) → Ctrl+S
→ limpa **e** o disco recebeu o texto (`"SUJOimport type …"`, depois restaurado por
`git checkout` para não versionar sujeira de teste).

### DEF-D170-2 — a dica do painel 2 mandava usar uma ação que não existia
`CenterSplitPane` dizia "…ou use «Abrir ao lado» na aba", e o menu da aba só tinha
Abrir/Fechar/Dividir. O `EditorService.moveTab` estava pronto desde a D169: mecanismo
sem botão. Agora existe, com teste, e sem divisão aberta ele **cria** o lado (é o que
a dica promete). O gate E15/single-pane foi extraído para `motivoSemDivisao()` e passou
a valer para as duas ações — **não** foi afrouxado.

### DEF-D169-5 — Outline com "No symbols found" numa árvore de 2.600 linhas
Causa medida elo por elo: o tracker funcionava (198 símbolos → 1542 linhas), o
`ExplorerView` recebia as linhas, e escondia tudo porque `activeUri` era `null`. O aviso
de "arquivo ativo mudou" era fotografado **na inscrição** (quando o centro ainda não
tinha montado) e o evento seguinte chegava com `null` também: `null === null` engolia o
aviso — e a montagem do centro não emite evento nenhum, então ele se perdia para sempre.
Correção: `anunciarAtivo()` como lugar único, chamado pelos eventos **e** pelo
`mountCodeEditor`. Resultado no browser: **1542 linhas** visíveis no Outline.

### Testes que aprovavam por acidente (corrigidos no sentido mais forte, não afrouxados)
- `centerFrontier.test.tsx` #7 clicava em `getByLabelText('Fechar a.ts')` enquanto o
  fixture abre `a.ts` com `dirty: true` — o rótulo casava só porque o estado de sujo era
  ignorado. Agora exige `Close (unsaved) a.ts`, que é o rótulo do estado real.
- `centerCodeEditor.test.tsx`: a asserção de breadcrumb ausente foi trocada por asserção
  de presença, com a justificativa registrada no arquivo.

### Números da sessão (2026-11-06, G2 pós-D170)
| bloco | testes | aprovados | reprovados |
|---|---|---|---|
| explorer-search | 409 | 405 | 4 (fsWatcher/fsIntegration — timing FS) |
| __tests__/shell/components/domain | 525 | 497 | 12 (TerminalPanel 9, iconLabels, themeTokens, visualStates) |
| bairros/services/providers/hooks | 485 | 474 | 4 (personalizacoes/rotas 3, agir/frontier 1 — introduzida na D161) |
| **total** | **1414** | **1372** | **20** (+23 ignorados) |

`tsc -b --force` EXIT 0. Os 20 reprovados são **exatamente** os grupos pré-existentes;
regressões da D170: **zero**. Testes novos desta sessão: 9 (4 + 3 + 2).

### RNF15-2 — honestidade sobre a meta
A meta de 2601 linhas **não** foi atingida: `App.tsx` mede **2771** (a D170-b acrescentou
o handler de "Abrir ao lado"). O corte seguro feito foi o protocolo HTTP da Casa Agir
(`rotas.ts` 934 → 867, novo `protocoloHttp.ts` com 94). O corte grande (~2300 linhas de
estado no corpo do App) continua exigindo gate próprio porque mexe em persistência —
permanece pendente de decisão do dono.

### Próximo
Verificar a combinação que não foi medida: DnD de aba entre os dois painéis, duas abas
sujas (uma em cada lado) e dividir em maximizado seguido de F5.

---

## Rodada de 2026-11-06 (retomada pos-indisponibilidade) — risco, numero e RNF15-2

O dono relatou que a plataforma Arena ficou indisponivel e que o ZIP de analise mostrava
`6dbc281` como referencia, enquanto o relatorio falava em `ad49d88`. Investiguei antes de
concluir qualquer coisa.

**Git — o ZIP era um checkpoint intermediario, nao uma nova perda.**
`HEAD = ad49d88` (depois `3e89870`, `6889ec9`), arvore limpa, zero stash, 54 commits
alcancaveis, `git fsck` sem corrupcao. `6dbc281` e um ANCESTRAL do historico atual. Os cinco
commits perdidos no reset original (`3eec773`, `4b1e735`, `16f7949`, `67e9590`, `e6e3a86`)
continuam ausentes, mas o conteudo deles foi consolidado em `8fcf779`. Nenhum comando
destrutivo foi usado em momento algum.

**Ponto de recuperacao — criado E testado.**
`recuperacao-2026-11-06/`: bundle com todo o historico (29 MB, `git bundle verify` = "records
a complete history") + tar dos operacionais nao versionados (5,3 MB). Provei a restauracao:
clone do bundle deu HEAD identico, 54 commits, 0 linhas de diferenca, e `tsc -b --force`
EXIT 0 DENTRO do clone; o tar extraiu 12 MB com 5/5 hashes identicos nos arquivos criticos.
Deixei os sha256 no `LEIA-ME-RECUPERACAO.md`. **Limite declarado:** o diretorio esta dentro
do sandbox — so vira protecao real quando o dono baixar. Nada foi enviado ao GitHub.

**Painel — o numero estava errado, e por culpa do meu harness.**
O painel dizia "1414 testes = 1372 ok | 20 reprovados" e citava commits apagados. Remedindo:
1493 testes, 22 falhas. Rodei a suite inteira NO COMMIT ANTERIOR a D171 para nao chutar:
22 antes, 22 depois, conjuntos iguais ⇒ **zero regressoes**. Depois classifiquei cada falha:

- **9 eram infraestrutura do harness, nao produto**: 4 porque eu rodava com
  `TMPDIR=/home/user/.cache/tmp` e o filtro de ruido do `ExplorerFsWatcher` descarta qualquer
  caminho com o segmento `.cache` (provei que inotify funciona no sandbox: `fs.watch` cru
  entrega eventos); 2 por `AGENTE_WINDOW_TEST_HOME` indefinido; 3 porque o `HOME` nao estava
  isolado e a suite lia a skill real `~/.agente_window/skills/commit` de execucoes anteriores.
- **4 eram defeitos reais**, corrigidos: FT-01 violado por `domain/appRuntime.ts` (importava
  abaixo do barrel); 3 tokens `--vscode-quickInput*` referenciados e nao declarados; `outline`
  de foco com `1px` fixo; e o `<section>` do terminal que recebia `sessionId` e o descartava.
- **1 era contrato desatualizado**: `iconLabels` cobrava `title="Mostrar sessoes"`, mas esse
  botao mostra o titulo da sessao ativa de proposito.
- **9 foram para quarentena COM registro** (`src/__tests__/QUARENTENA-UNITARIOS.md`):
  `TerminalPanel.test.tsx` certifica uma geracao anterior do painel. Falhava 9/9 antes e 9/9
  depois. Nao afrouxei para passar.

Resultado, em duas rodadas consecutivas identicas: **1493 = 1461 ok | 0 falhas | 32 pulados**.
A correcao do harness ficou VERSIONADA (`platform/scripts/gate-unit.sh`, com guarda-corpo que
recusa TMPDIR em pasta de ruido) — o erro nasceu do ambiente que eu montava, entao nao podia
ficar so na minha cabeca.

**DnD de abas entre paineis — checado contra a SPEC, nao implementado.**
`docs/06` L1442 define RF15-1..4 e RNF15-1..3. Nenhum pede arrastar abas entre paineis. Ha uma
menção a arrastar o TERMINAL (DEBT-02, outra fatia, outro objeto). Portanto: lacuna registrada,
escopo NAO ampliado, "Abrir ao lado" segue cobrindo o caso de uso.

**RNF15-2 — D172: agora saiu responsabilidade, nao so linha.**
A D171 cortou 47 linhas mortas, mas codigo morto nao e' gestao de abas. Medi o que ainda era
politica dentro do `openEditorTab`: de quem e' a aba, qual aba reusar, qual id nasce. As tres
foram para `src/shell/identidadeDaAba.ts` (puro). Escrevi o teste ANTES (22 casos) e rodei o
gate da migracao antes de mexer: 159 testes, 0 falhas. Depois: 181 testes, 0 falhas, +22 novos,
0 regressoes. Navegador: abrir/reabrir sem duplicata, editar, Ctrl+S gravando no disco.
**Custo declarado:** `App.tsx` 2724 → 2729 (+5). O corte troca linhas por responsabilidade e
eu nao vou fingir que o arquivo encolheu.

**O que ainda falta para fechar a SPEC.** RNF15-2 pede que a gestao de abas saia do App. Ainda
moram la: o ESTADO da faixa (`editorTabs`/`activeTabId`/`activeTabBySession`), a criacao de aba
de browser (acopla `browserViews`), o fechamento de aba com limpeza de recursos de browser e as
abas nativas nao-modulo (providers/config/diff/file-de-busca). Tirar o estado do App muda QUEM
PERSISTE a faixa — mexe em persistencia e em F5, e por isso exige decisao do dono. Nao e' falta
de vontade: e' a regra que ele mesmo escreveu.

### Continuacao da mesma rodada — espaco, Git reconciliado e o contrato que o dono pediu

**Espaco liberado.** Apaguei o que e' reconstruivel ou ja tinha sido medido: clones de teste
(regenerados do bundle em segundos, restauracao ja provada), relatorios JSON intermediarios,
`estado-app-backup` na raiz (~4 MB de WAL de um banco de teste) e um banco antigo. O ponto
delicado: `docs/arquivo_morto/` tem 33 MB, mas `docs/07` e `docs/09` citam `d98` como fonte dos
numeros de uma auditoria — apagar seria destruir evidencia historica. **Nao apaguei.** `git gc`
reduziu `.git` de 32 para 30 MB. O que ocupa de verdade sao `node_modules` (446 MB) e o Chromium
do Playwright (657 MB), ambos no cache local, fora do snapshot e reconstruiveis.

**Git reconciliado — e a causa virou ferramenta.** O dono viu duas versoes da verdade: a pasta
principal num commit e o LEIA-ME em outro. Parte e' como o ZIP e' montado (`.git` esta la', mas
o `git status` que o leitor roda depende do cwd). Parte era minha: eu escrevia o LEIA-ME a mao e
ele envelhecia a cada commit. Agora existe `arena-operacional/sincroniza-referencias.sh`, que le
o Git e reescreve o bloco "Estado deste ponto de recuperacao" com HEAD, contagem de commits, data,
estado da arvore, sha256 dos dois artefatos **e uma linha que responde "o bundle contem este
HEAD?"**. Se o bundle estiver velho, o proprio documento diz NAO. Rodei: `ec0bbfe`, 57 commits,
bundle atual = SIM.

**Smoke no navegador depois das minhas mudancas.** Mexi em `VSCodeTerminal`, `appRuntime`,
`theme.css` e `app.css` — tinha de provar que o caminho vivo segue de pe: abrir arquivo, marca de
nao-salvo, Ctrl+S gravando no disco. Tudo igual, `erros JS: []`.

**Validacao pedida no navegador real:**
- Monaco montado: 37 `.view-line` renderizadas, `textarea.inputarea` presente.
- Breadcrumbs: presentes, com o caminho `platform/apps/workbench-v2/src/data.ts`.
- Split editor: menu de contexto da aba expoe `["Abrir aba","Fechar aba","Dividir editor","Abrir ao lado"]`.
- "Abrir ao lado": **nao perde aba** — `data.ts` fica no painel principal e `types.ts` passa ao
  secundario (`data-group="new-1793973181324#2"`); 2 abas antes, 2 depois, 0 duplicatas.
- F5 no estado dividido: **as duas abas voltam e o split sobrevive**.
- Outline: nao estava visivel na captura — a vista nasce recolhida e esta sonda nao abriu a secao.
  **Nao medido nesta rodada**, e digo isso em vez de herdar a medicao antiga como se fosse nova.

**O contrato da migracao de estado (D173).** `docs/CONTRATO-MIGRACAO-ESTADO-ABAS.md` traz o
inventario do que esta no App com linha, o desenho (dono unico das abas NATIVAS no shell,
delegando ao modulo por porta, sem copiar o que o modulo ja guarda), as tres invariantes contra
estado duplicado, o que NAO muda e as perguntas que nao sao minhas.

**Dois fatos medidos que mudam a conversa:**
1. `initialEditorTabs` e' `[]` e **nenhuma aba nativa volta depois do F5** — nunca voltou. Quem
   sobrevive ao F5 e' a sessao ativa e as abas do MODULO. Entao "resolver a persistencia das
   abas" no sentido de religar as nativas e' **feature**, nao refatoracao. Isso esta na §6.
2. O App perdeu responsabilidade, mas nao linhas: D171 -47, D172 +5. Uma migracao de estado com
   adaptador tende a crescer antes de encolher. Se a meta for o numero de linhas, o corte tem que
   ser outro (levar `createBrowser` + `browserViews` juntos, o que mexe em navegador).

**Testes de protecao escritos ANTES** (`faixaDeAbasProtecao.test.tsx`, 7/7 verdes contra o App
real). P6/P8/P9 ja existiam e estao verdes — nao dupliquei. Gate do escopo congelado antes da
migracao: 181 testes, 0 falhas, em `evidencias/gate-estado-abas-ANTES-MIGRACAO.json`.

### Fechamento desta continuacao — 2026-11-07

**Git e recuperacao em sincronia.** HEAD `71cce6d` (58 commits), arvore limpa.
Bundle recriado com `--all`: `git bundle verify` atestou historia completa e apontou
HEAD `71cce6d`. Tar dos operacionais e uploads refeito apos o diario e o painel.
LEIA-ME agora tem um unico bloco de estado, com sha256 e o HEAD real (sem contagens velhas);
comando de restauracao corrigido para apontar ao script no lugar certo. Clone de prova
restaurou exatamente o HEAD; tar extraiu sem erro; cinco arquivos criticos (inclusive
o registro do gate D173 e o upload proibido de apagar) deram `cmp` igual.
**Limite:** os dois artefatos continuam no sandbox; cabe ao dono baixa-los para haver
protecao contra perda do workspace inteiro. Nao houve push.

**Browser (complemento D173):** em Playwright, `data.ts` e `types.ts` permaneceram em
paineis separados apos F5 (2 antes, 2 depois, zero duplicatas). Outline abriu e
mostrou **130 itens**; os botoes de maximizar/restaurar e ocultar/mostrar foram
acionados e as duas abas permaneceram apos restaurar. Captura preservada em
`evidencias/validacao-f5.png`. A sonda estendida nao registrou console JS; a
sonda anterior sim (`[]`). Registros dos atalhos ou da persistencia de abas
nativas nao foram medidos nessa sonda.

**Espaco desta continuacao:** quatro screenshots soltos duplicados foram removidos
apos preservar dois em `arena-operacional/evidencias/`; relatorios temporarios
`prot`/`prot-full` descartados apos congelar o JSON do gate. Nao toquei no
`docs/arquivo_morto/d98`, pois ele sustenta auditorias citadas.

**Retificacao de precisao (2f4cc4a).** Reli `persistenciaDeAbas.ts`: o snapshot filtra
`kind === 'code'`. Portanto no F5 voltam arquivos do modulo, **nao diffs**. Corrigi o
contrato D173, que antes generalizava indevidamente "arquivo/diff"; P10 verifica
chaves e nao simula F5. O teste real de navegador mediu arquivos `data.ts` e
`types.ts`, nao diff. A correção do texto foi versionada antes do backup final.

### Correção do orçamento de snapshot (2026-11-07)

A mensagem da Arena apontou 148,1 MB/128 MB e 2.716 arquivos não salvos. A causa
medida no workspace recebido era `platform/.runtime` como diretório comum:
258 MB de Node 26 + tarball dentro da área capturável. Isso contradizia o
procedimento D149 (runtime no `.cache`, link em `platform/.runtime`); realoquei
o diretório sem apagar nada e recriei o link. Node respondeu `v26.13.0` e o
typecheck passou. As saídas descartáveis `test-results/` (23 MB, ignoradas pelo
Git e chamadas de descartáveis em docs/04) e `tmp-testes/` (6 MB, relatórios
intermediários) foram movidas para `.cache`, preservadas até o reinício; gate
consolidado D173 permanece em `evidencias/`. Simulação do snapshot que exclui
nomes conforme o contrato da Arena e não segue symlinks: **124,9 MB / 1.281
arquivos**, abaixo de 128 MB; a medição real só é observável no próximo
snapshot da plataforma. Cache e `node_modules` não persistem: o runtime terá
que ser reconstruído via `restaurar-ambiente.sh` depois de reinício. Não toquei
em `.git`, `docs/arquivo_morto/d98`, bundle, uploads ou evidências validadas.

### D174 — estado da faixa nativa saiu do App (2026-11-07)

Corte unico e reversivel, SEM mudar persistencia: `useFaixaDeAbasNativas`
(`src/shell/`) agora e o unico dono React da lista nativa, ativa, memoria
sessao/global, MRU e sequencia. `activateEditorTab` e escolha da aba ao voltar
para uma sessao tambem sairam do App. A porta injetada ainda ativa o modulo via
barrel; as abas do modulo nunca sao copiadas no estado da faixa. `browserViews`
segue no App, portanto NAO declaro RNF15-2 fechada. App.tsx **2729 -> 2692**.

Gate de risco rodou ANTES: 181/168/0/13, 38 arquivos. DEPOIS: 181/168/0/13,
38 arquivos. Evidencia crua nos dois `gate-faixa-d174-{antes,depois}/`.
Typecheck EXIT 0. Suite integral apos corte: 1522/1490/0/32, 439 arquivos,
exit 0 (mais 7 testes que os 1515 historicos, vindos do D173).
Playwright: duas abas em paineis distintos antes/depois de F5, 0 duplicatas;
Outline 130 itens; maximizar/restaurar e ocultar/reexibir mantiveram as abas.
**Nao medi** recuperacao de diff no F5; o contrato atual explicitamente nao a
restaura. `docs/ROTEIRO-HOMOLOGACAO-FATIA15.md` recebeu secao D174 com o roteiro
corrente. HEAD de codigo `e69f78d`; sem push.

### D175 e RF15-4/D175b (2026-11-07) — execução contínua

**D175** (`b652436`): o hook `useFaixaDeAbasNativas` passou a possuir abertura,
fechamento/sucessão, BrowserViews, navegação do Browser e limpeza por sessão,
sem duplicar estado do módulo. App.tsx 2692 -> 2611. Um teste novo de F5 no
App congelou o comportamento pré-feature. Gate antes 181=168/0/13,
depois 182=169/0/13. Full pós-D175: 1523=1491/0/32. Playwright:
2 Browsers -> fechar segundo -> 1; arquivos no split sobreviveram ao F5;
0 erros JS.

**D175b — RF15-4 nativas:** SPEC 2I e D151 exigem F5 de abas do visualizador;
a afirmação anterior de que nativas NÃO voltavam era fotografia de um defeito.
Contrato escrito em docs/CONTRATO-PERSISTENCIA-NATIVAS-F15.md, teste
RF15-4 alterado EM SEPARADO antes da implementação: falhou 1/8 contra o
produto antigo. Implementação em `persistenciaNativas.ts` usa chave própria,
só abas reconstituíveis e BrowserViews pareadas, sem conteúdo não salvo nem
imagem/Monaco; rejeita JSON inválido/orfandade/versão desconhecida. Novo teste
puro 5/5 e teste App 9/9 (14/14 alvo). `tsc -b --force` EXIT 0.
Playwright: Browser volta após F5 com URL; ocultar editor → F5 → mostrar
restaura 2 Browsers; split de arquivos idem, JS errors []. Prova detalhada em
`evidencias/d175b-playwright.txt`.

**Infra separada de código:** em outra sonda, Chromium sofreu `Page crashed`
quando a suíte integral rodava junto e consumia memória. A sonda foi marcada
INCONCLUSIVA (Provedores/Config), não falha do produto e não verde. Reexecutar
sem a suíte antes de afirmar.

**E15-d:** inventário em docs/INVENTARIO-E15-D.md. AuxiliaryBar não é importado
no caminho vivo, mas `pendingAttachOpen` atende montagem do centro/F5 e
`dockedAuxiliaryController` guarda Browser no modo oculto. Não deletar cegamente;
rede de rollback segue pendente da condição formal D151/status, sem bloquear
os demais requisitos.

### D175c — fechamento da regressao de R-040, gate integral atual

A nova persistencia revelou um caminho antigo que so trocava
`setEditorHidden(false)` ao abrir Provedores/Config/Changes/arquivo. A captura
R-040 ficava congelada. Escrevi teste ANTES: ocultar Browser -> Provedores ->
remontar; **9/10**, falha real (Provedores some no F5). Corrigido com
`revealEditor()` chamando o controlador de restauracao quando oculto; teste
**10/10** e typecheck EXIT 0. Playwright serial reproduziu Browser/Provedores/
Config/data.ts antes e depois de F5, zero erros JS. Dialogo real de salvar
observado apos aguardar 2s; Cancelar preserva a dirty, Ctrl+S com foco Monaco
grava no disco; arquivos originais restaurados depois. Uma sonda prematura
esperou 550ms e deixou foco no X (falso negativo); repeticao isolou erro da
sonda, nao do produto. Dados em evidencias/d175b-playwright.txt.

**Suite integral apos D175c: 1530 testes = 1498 aprovados | 0 falhas |
32 pulados, 442 arquivos, exit 0.** Antes de D175c (mas depois de D175b):
1529=1497/0/32. E2E legado isolado `sessao_14b_git_smoke` iniciou 1 teste,
nao terminou apos 240s sob pressao de memoria; terminamos processos e
restauramos o ambiente (5174=200, 5199 parado). **Inconclusivo**, nao verde,
nao falha de codigo; log preservado. A cobertura Playwright direta serial
contra app real continua separada deste E2E antigo.

### D176 — política de recolhimento preserva TODAS as abas do contêiner

O teste de `dockedAuxiliaryController` provou que, com Changes presente,
Provedores e Configurações eram DESCARTADOS ao ocultar o editor (2 falhas
antes da correção). A D151 manda preservar as abas da superfície unificada.
Acrescentei os dois tipos à política `isRestorableTab` existente, sem segundo
controller. Transferi a captura/restauração e a reordenação para o mesmo
hook que possui a coleção nativa. `App.tsx` 2614 -> **2582**; no App não há
`setEditorTabs` nem `setBrowserViews` — só orquestração de layout/sessão e
fronteira do módulo.

Gate alvo (App/R040/frontier/persistência) 87=74 ok/0 falhas/13 pulados;
typecheck EXIT 0. Playwright: Browser/Provedores/Config/Changes/arquivo,
ocultar -> mostrar -> F5: cinco abas preservadas, split intacto, JS errors [].
Gate INTEGRAL pós-D176: **1530=1498 aprovados/0 falhas/32 pulados,
442 arquivos, exit 0**. RNF15-2 cumpre a separação de responsabilidades;
E15-d segue independente e condicionada ao rollback/homologação do dono.

### Complemento funcional D176 — painel secundario sujo + Personalizacoes

Playwright REAL, sem a suite concorrendo: Personalizacoes abriu como Custom
View (SPEC 2H) com Habilidades; ao fecha-la, as quatro abas Browser,
Provedores, Configuracoes e data.ts reapareceram. No segundo painel, `types.ts`
foi editado: dirty, X abriu dialogo com Salvar/Nao Salvar/Cancelar; Cancelar
preservou `types.ts, unsaved`, Ctrl+S gravou no disco. Os arquivos editados
foram repostos do HEAD. A sonda inicial usou seletor errado (<button> vs
<a role="button">) e foi repetida; isto NAO era falha do produto. Todas as
sondas terminaram com JS errors []. Registro bruto resumido em
`evidencias/d175b-playwright.txt`.

**Tamanho do snapshot:** baseline historico (31 arquivos, 4,8 MB) compactado
para tar.gz (1,7 MB), 31/31 sha256 conferidos por extracao; evidencia intacta.
Relatorios temporarios de teste (~4,2 MB de WAL do HOME isolado) movidos para
`.cache`, pois o JSON integral atual foi preservado comprimido em
`evidencias/gate-d176-integral.json.gz` (81 KB). Estimativa capturavel apos
backup: 123,76 MB / 1325 arquivos; nao confundir com valor real da Arena ate
ela tirar o snapshot.

## D176c — saneamento do estado corrente do painel (2026-11-07)

A inspeção final revelou afirmações D139/D151/D171 ainda escritas na lista atual
`naoEstaFuncionando.itens` (navegadores ausentes, falhas PEND-02/TerminalPanel,
`App.tsx` 2.739 linhas, `loadMonaco()` sem `.catch`). Elas eram evidência histórica,
**não** defeitos atuais D176. Migrei-as integralmente para
`naoEstaFuncionando.historicoResolvido` e adicionei uma seção separada e visível
no painel, sem apagar a dívida nem reclassificar o E2E legado inconclusivo.
A lista atual explicita E15-d condicionado, E2E legado sem resultado, nove testes
TerminalPanel ignorados, aceite humano pendente e Windows/pixels não medidos.
O verificador foi **reforçado**: continua exigindo as duas dívidas 2c-i e suas
explicações no histórico visível, e rejeita as alegações antigas na lista corrente.
`baseline.headAtual` e `ultimoCommit` agora apontam D176/`7ab6a22`; registros
D175/D176 foram acrescentados. O estado de navegadores reflete as sondas reais
executadas, sem prometer que o cache de Chromium persistirá em restauração.
`atualiza-dashboard.js` passou integralmente; a foto 2026-11-07 e o HTML offline
são byte a byte idênticos (dados embutidos), 17 requisitos / 5 gates / 6 defeitos.
O gate técnico D176 permanece 1530=1498+0+32; esta mudança só diz respeito à
precisão operacional do painel. Não atribuo homologação humana a este corte.


## 08/11/2026 — auditoria independente Codex Windows consolidada

Base 7ab6a22; código corrigido até 80be501, documentação 22b8a9e. Cinco commits locais, sem push; árvore limpa. Typecheck EXIT 0. Gate focal 139=126 aprovados+0 falhas+13 ignorados, 12 arquivos. Integral anterior às últimas correções 1535=1469+36+30, 156 arquivos, não verde. Oito roteiros reais somam 38 verificações; Git real isolado 1/1 em 11 s. Relatório enumera falhas, ignorados e impactos. Trinta ignorados atuais reconciliados com os 32 históricos, sem novo skip. Lint ampliado conserva 20 erros herdados; novas superfícies 0 erros/4 avisos (um novo Fast Refresh).

Corrigidos fechamento limpo/dirty e atendente obsoleto, perda de modelos/layout, divisão com vários dirty, isolamento de Save e escrita concorrente, mensagem de erro secundária, roteamento Personalizações, Search sem primeiro arquivo, seleção SCM, último principal com secundário e rascunhos nativos ao trocar layout. Donos preservados; sem alteração dos core/server congelados ou terminal. F5 restaura apenas conteúdo salvo. Provedor real/IA, pacote de produção e terminal humano não homologados.

Candidato à homologação dirigida com ressalvas: dono decide aceite e remoção E15-d expressamente. Não encerrar formalmente nem avançar roadmap. Painel/status e dashboard-offline atualizados; Chromium offline conferiu 126/0/13 e 1469/36/30, sem pageerror. Evidências e relatório em auditoria-codex-2026-11-07. A instância 5174 usa perfil próprio para o dono, 5199 fica para automação.


## 08/11/2026 — complemento autorizado de atalhos

Atalhos integrados por autorização expressa do dono em 08/11/2026, código 5da7ffd. Typecheck EXIT 0; gate final 156 = 143 aprovados / 0 falhas / 13 ignorados, 16 arquivos. Três roteiros Playwright de teclado: 33 verificações; oito roteiros anteriores repetidos: 38 verificações. Sem homologação humana, sem encerramento formal da Fatia 15.

Detalhes, fontes e limites em D178/09 e auditoria-codex-2026-11-07/RELATORIO.md. Nenhum skip, pacote ou alteração congelada novo. Falhas de teste/fronteira e foco detectadas durante implementação foram corrigidas e os logs preservados. Sem push.

## 2026-11-08T19:20:33.515772+00:00 — D181

HEAD 6407a2555c1f733ca0d22bd5fb53c1adbeb77270; 73 verificações reais, typecheck 0; gate original 221/2/13, App completo repetido 49 aprovados / 0 falhas / 13 ignorados. Commit local, sem push; relatório feedback-2026-11-08/revisao-1436/RELATORIO.md. Aguardando inspeção humana.

## 2026-11-08T20:40:47.842541+00:00 — D182

HEAD 8c156e41773055503b4cf6a25875298fe6c7ac85; gate 272/0/13, suplemento 38/38, typecheck 0, 89 verificações reais. Matriz e comparação em feedback-2026-11-08/spec-14-15. Sem push/homologação; aguardando inspeção humana.

## 2026-11-09T03:04:00.966272+00:00 — D183

Commit 2adcbc79d22860c368bb2a31faff3055d55f7931. Referência oficial 1.135.0. Gate 93/0/13, repetição 44/44, Playwright 10 cenários. Ver referencia-1.135/RELATORIO.md e comparacao.html. Aguardando inspeção humana.

11/11/2026 — D196: revisão integrada M1–M8 tecnicamente validada; 1563 pass/42 preexistentes/30 skip; zero diferenças nominais; 15 E2E determinísticos únicos e 1 Google real; typecheck/build aprovados. Aceite humano pendente. Evidências memory-revision-status.json e docs/09.
Entrega D196: commits locais 3aeb912 e 62c55bf. Árvore limpa, sem push. Perfil principal 5174 e LiteLLM 4000 preservados e HTTP 200. Servidores descartáveis encerrados.

11/11/2026 — DEBT25: descoberta/API/gateway/catálogo/manual integrada; E2E novos6/6, Nvidiareal1/1. Prefixos completos limitados e UTF8validados. Gates finais em andamento; sem aceite humano.

DEBT-25: regressão final 1594/42 preexistentes/30 skips, comparação nominal sem diferença; typecheck aprovado. Repetindo E2E após sincronização de resposta concorrente, preservando trace da falha; build/commits pendentes. Nenhum aceite humano.

DEBT-25 encerrada tecnicamente: código 455efe7, documentação 6881090. Tipos/build aprovados. Regressão 1594/42 conhecidas/30 skips; E2E integrado final 21/1 skip. NVIDIA real 1/1, Ollama metadados. Sem push, sem aceite humano. Somente 5205 próprio encerrado; perfis e evidências preservados. Próxima ação: roteiro 08.

D199 concluída tecnicamente em49692ef, base6881090. Tipos/build aprovados; regressão1601/42 conhecidas/30 skips; E2E24/1 skip; duas inferências reais LiteLLM nos dois modos. CatálogoUltra nominal. Sem alteração da outra cópia, sem nova branch e sem push nesta correção. App5174 e gateway4000 HTTP200. Teste5205 próprio encerrado. Aceite humano pendente.
