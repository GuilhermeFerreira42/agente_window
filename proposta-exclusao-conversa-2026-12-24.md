# Proposta de melhoria — Falha ao excluir conversas (“Exclusão não concluída: oi”)

**Data:** 2026-12-24 (relógio do sandbox) · **Escopo:** investigação e proposta — **nenhuma correção foi implementada**
**Revisão analisada:** `arena` @ `fa9bdaadc345c030bf215cdf45bab5fa2b069014` (código sob `session-persistence/` **idêntico** ao candidato S12 `ea23a8c` e ao produto validado `8f2fd7c` — `git diff ea23a8c fa9bdaa -- session-persistence/` vazio)
**Evidência:** somente código e documentação canônica. **Não** executei o produto, **não** acessei o perfil real do Windows nem o banco do proprietário, **não** toquei nas duas exclusões antigas registradas em `docs/03` e `docs/06` (MM-I) — continuam fora de escopo e intocadas.

---

## 1. Resumo executivo

A captura do proprietário (Windows) mostra, após confirmar “Excluir conversa” na conversa **“oi”**:

- aviso **“Avisos de exclusão (1)” → “Exclusão não concluída: oi” → “Não foi possível acessar a persistência da sessão.”** com o botão **“Tentar excluir novamente”**;
- a confirmação “Excluir a conversa “oi”? …” reapareceu (fluxo de "Tentar excluir novamente", que repassa pela confirmação).

Essa **mensagem exata** só é produzida pelo catch-all do plugin de persistência (`session-persistence/index.ts:1194`), aplicado a **qualquer exceção que não seja `PersistenceProblem`, `SnapshotGrandeError` ou `WorktreeRequiresGitError`**. Logo, **a causa raiz específica não é demonstrável** com a evidência atual — o servidor **descarta o erro original sem log e sem código**. O que está confirmado por leitura de código:

1. alguma exceção crua ocorreu dentro da rota `DELETE /api/sessions/:id`, na região **não embrulhada** (guardas → `iniciarOuConsultarDelecao` → `registrarPlanoAnexos`);
2. a **preparação da exclusão registra o tombstone antes de preparar o plano de anexos**, sem transação única;
3. uma falha ali deixa o tombstone em `preparado` **sem plano (ou com plano parcial)** — e **nem o retry manual (“Tentar excluir novamente”) nem a retomada automática na listagem refazem o plano**; no limite, a limpeza prossegue apagando o catálogo/ledger **sem jamais mover os anexos privados para a Lixeira**.

## 2. O que a captura mostra (fato observável)

- O texto “Não foi possível acessar a persistência da sessão.” é string única, de `index.ts:1194` — nunca exposta por `PersistenceProblem` (que carrega mensagem e código próprios).
- “Exclusão não concluída: {título}” é o `falha_exclusao` de `SessionPersistenceNotice.tsx`, alimentado pelo `error.message` do `SessionPersistenceError` lançado em `expectOk` (`sessionWriteQueue.ts`) a partir de `message` no corpo HTTP — ou seja, a mensagem exibida é **exatamente** a do corpo 500 do servidor.
- A conversa “oi” aparecia no sidebar com o aviso sobre os dados dela.

## 3. Evidências (código, `arena@fa9bdaa`)

### 3.1 O catch-all que engole a causa — `index.ts:1194`

```
server.middlewares.use((request, response, next) => {
  void handleRequest(...).then(...).catch((error: unknown) => {
    sendJson(response, <500>, {
      code: ... 'session_persistence_error',
      message: ... : 'Não foi possível acessar a persistência da sessão.',
    })
  })
})
```

- Qualquer `Error` cru (p. ex. `SqliteError`, `TypeError`, `URIError`) vira **500 `session_persistence_error`** com mensagem única e **sem registrar nada** (sem código SQLite, sem errno, sem etapa do fluxo, sem id de correlação).
- `PersistenceProblem` (409/410/503…), `SnapshotGrandeError` (413) e `WorktreeRequiresGitError` (400) passam com mensagem própria — logo **não foi o caso** do 409/410 esperados a este fluxo.
- **Não há log** da exceção original em lugar nenhum do caminho (nem `console.error`, nem arquivo). A causa é impossível de reconstruir depois do fato.

### 3.2 A rota DELETE e o que NÃO é embrulhado — `index.ts` (rota `match && request.method === 'DELETE'`)

- `readJson` do corpo é embrulhado (falha → `{}` → 400 `invalid_deletion_request`) — **descartada como origem**.
- Dentro de `withSessionPersistenceQueue`:
  - `sessaoEmExecucao(id)` → 409 `session_run_active` (embrulhado em `PersistenceProblem`) — mostraria essa mensagem, não a genérica.
  - `hasPendingWriteIntent(id)` → `getDatabase().prepare('SELECT 1 FROM session_write_intents …')` — **não embrulhado**: `SqliteError` aqui vira 500 genérico.
  - `iniciarOuConsultarDelecao(...)` — **não embrulhado**: inclui `consultarDelecao`, `getSessionRecordRaw`, `INSERT INTO session_deletions …` e **`registrarPlanoAnexos(sessionId)`** (feito em `deletions.ts`).
  - `executarLimpezaDelecao(...)` — embrulhada: não-`PersistenceProblem` → **503 `session_cleanup_failed`** com mensagem própria — mostraria essa, não a genérica.
- O `catch` externo da rota só mapeia `WorktreeDirtyError` → 409 `worktree_dirty`; qualquer outro erro **sobe ao catch-all** (incluindo `PersistenceProblem`? Não — `PersistenceProblem` é tratado no catch-all com status/code/message próprios; apenas erros “crus” caem na mensagem genérica).
- Fluxo observado: a conversa pelo servidor **foi marcada como excluída antes de qualquer destruição** (ver 3.3) e nada foi movido/removido da integridade de dados até a falha.

### 3.3 O tombstone é registrado ANTES do plano de anexos, sem atomicidade — `deletions.ts` / `attachments/limpeza.ts` / `attachments/catalogo.ts`

`iniciarOuConsultarDelecao` (ordem real):

1. `consultarDelecao` (SELECT `session_deletions`);
2. `getSessionRecordRaw` (SELECT `sessions`);
3. `INSERT INTO session_deletions (… 'preparado') ON CONFLICT(session_id) DO NOTHING` — **autocommit, commit imediato**;
4. `registrarPlanoAnexos(sessionId)` — para cada `chat_id` em `SELECT DISTINCT chat_id FROM attachment_artifacts`, itera `listarArtigosChat` e chama `inserirPlanoLimpeza` — **cada INSERT é autocommit e NÃO há transação única cobrindo (3)+(4)**;
5. existência/identidade conferidas depois — mas uma exceção em (4) propaga direto e **o tombstone fica gravado em `preparado`** (com o plano **ausente** ou **parcial**, pois os itens anteriores a um item que falhou já foram commitados).

`executarLimpezaDelecao` nunca chega a rodar nesse cenário (a exceção estoura antes).

### 3.4 O retry NÃO refaz o plano — `deletions.ts` (`iniciarOuConsultarDelecao`, ramo existente)

```
const existente = consultarDelecao(input.sessionId)
if (existente) {
  if (existente.revision !== input.expectedRevision) throw divergente()
  return existente                    // ← registrarPlanoAnexos NÃO é chamado
}
```

- “Tentar excluir novamente” (botão do aviso) repete o DELETE completo com **o mesmo** fluxo: o tombstone retornado não agenda o plano.
- `executarLimpezaDelecao` então executa com o plano ausente/parcial:
  - `limparRaizPrivadaDaSessao` pode mover a pasta privada para a Lixeira (ou concluir como no-op se não existir) — **ok por si, mas sem o plano o resto falha silenciosamente**;
  - `executarPlanoAnexos` (`limpeza.ts`) com `planosPendentes(...)` vazio/parcial: itens não listados **não são movidos** e, ao final com zero pendências, a rotina **apaga o ledger por inteiro** (`DELETE FROM attachment_artifacts WHERE session_id = ?` e idem para `attachment_uploads`/`explorer_project_work`) — **inclusive sem nenhuma evidência de propriedade**;
  - `deleteTranscript`/`deleteSessionRecord`/`concluirLimpeza` concluem a exclusão → **conversa some, anexos privados órfãos no disco, sem registro** — exatamente o desfecho que o contrato T27/B06 (plano durável antes de destruir) tenta impedir.
- **Recarregar a aplicação dispara a mesma coisa sem clique**: `listSessions` (`index.ts`), antes de listar o catálogo, chama `deletionsPendentes()` (inclui `preparado` não dispensados) e, **sem** `motivoLimpeza` e **sem** `temAnexosPrivadosPendentes`, chama `executarLimpezaDelecao(atual.sessionId, false)` **automaticamente**. No cenário de plano vazio: completa silenciosamente com ledger destruído e Lixeira intocada.

### 3.5 O que o cliente mostra e oferece

- `useExclusaoDeSessao.falhaDeExclusao` guarda `error.message` → o aviso “Avisos de exclusão” exibe “Exclusão não concluída: oi” + a mensagem recebida do servidor (aqui: a genérica) + botão **“Tentar excluir novamente”** — que repassa pela confirmação e pelo mesmo caminho de DELETE.
- `SessionLoadNotices` (painel “Exclusões pendentes”) aparece quando `listSessions` devolve `unavailable` com `deletionRevision` (caso `session_cleanup_pending`) — nesse estado, o botão seria **“Retomar exclusão”**; o aviso de falha `falha_exclusao` é suprimido nesse caso para não duplicar — a captura mostra que a UI estava no ramo `falha_exclusao`.

### 3.6 Inconsistência visível e risco real de perda silenciosa

| Estado do tombstone | Efeito | Visibilidade |
|---|---|---|
| `preparado`, plano **ausente** (registrarPlanoAnexos falhou na 1ª tentativa) | Nada destruído ainda; conversa responde 410 e **some da lista** em reload; anexos intactos mas **sem limpeza contratada** | aviso “Exclusão não concluída” (se `falhasExclusao` no cliente) ou “Exclusão pendente”/“unavailable” após reload |
| `preparado`, plano **parcial** | Alguns anexos têm linha no plano; o resto não | idem; nada distingue os dois estados para o usuário |
| Retry (“Tentar excluir novamente”) ou **reload** | `executarLimpezaDelecao` conclui com plano incompleto → **ledger apagado, anexos órfãos, Lixeira nunca acionada, tombstone `concluido`** | **silêncio total**: conversa some sem aviso |
| `limpeza_pendente` + `movendo`/`efeito-incerto` | Pendência honesta, retomável | aviso “Exclusão pendente” + “Verificar exclusão” |

Conclusão: **sim — o estado resultante da falha é inconsistente**, com árvore de decisão dependente de o plano ter sido escrito total/parcial/nenhuma vez, e com um caminho (reload ou segundo clique) que **conclui a exclusão destruindo as provas de propriedade sem mover os anexos**.

## 4. Causa confirmada vs. hipóteses restantes

**Confirmado (pela evidência atual):**

- A mensagem da captura vem exclusivamente do catch-all (`index.ts:1194`) ⇒ exceção **não-`PersistenceProblem`** ocorreu dentro do DELETE.
- O erro original é **descartado sem log** — nenhuma evidência adicional pode ser extraída do processo atual.
- A janela de falha que produz exatamente esse ponto é: guardas (`hasPendingWriteIntent`) e/ou `iniciarOuConsultarDelecao`/`registrarPlanoAnexos` (inclui `INSERT INTO session_deletions` e as consultas/INSERTs do plano de anexos).
- Os defeitos de ordenação/atomicidade e de retry (§3.3–3.4) são **prováveis por leitura** e valem mesmo sem conhecer qual foi a exceção.

**Não confirmado — hipóteses da exceção raiz (a serem verificadas só com logging, §6 R1):**

- **H1 — SQLite cru:** `SqliteError` no INSERT do tombstone ou no plano — p.ex. `SQLITE_BUSY`/`SQLITE_LOCKED` (duas instâncias na mesma porta/perfil — o ambiente do proprietário já demonstrou instâncias 5174/5175 simultâneas), `SQLITE_READONLY`/`SQLITE_FULL`/`SQLITE_CORRUPT` (antivírus bloqueando `agente_window.db`/`-wal`, disco cheio, ACL do perfil).
- **H2 — E/S de primeira conexão** (`new Database`, `mkdirSync`): descartada se a lista de sessões carregou na mesma sessão do processo; parcialmente aplicável se a falha ocorreu na primeira conexão.
- **H3 — dados:** linha inválida no ledger fazendo `listarArtigosChat`/`inserirPlanoLimpeza` lançar. Sem evidência; coberta pela necessidade de diagnóstico sanitizado (R1/R6).

**Descartadas pela forma da mensagem:** `PersistenceProblem` (mostrando a própria mensagem), `SnapshotGrandeError` (413), `WorktreeRequiresGitError` (400), `WorktreeDirtyError` (409), `session_save_uncertain` (503 próprio), `session_run_active`/`session_publication_pending` (mensagens próprias).

> **Importante (honestidade):** a causa raiz exata no Windows **permanece desconhecida**; qualquer atribuição específica agora seria invenção. A correção recomendada trata os **defeitos demonstrados** (diagnóstico, ordenação, cobertura, retry) e o H1/H3 de forma defensiva — sem alegar causa Windows.

## 5. Contratos em risco (o que a correção deve preservar)

- Tombstone mínimo no **mesmo SQLite**, sem FK, primeiro a existir; `session_run_active` antes de tudo (PC-R1); 410 para leitura de excluído (PC-R2).
- **Plano de anexos ANTES de destruir o catálogo** (T27); falha de qualquer item ⇒ arquivo e ledger preservados, tombstone `limpeza_pendente`, nunca `concluido` com pendência (B06/H3).
- Lixeira sempre — **nunca** `rm`/exclusão permanente; contenção de escopo; efeito incerto nunca repetido sem prova de destino/identidade.
- Worktree sujo ⇒ 409 com confirmação própria de descarte e rollback `descartarTombstoneSePreparado`.
- **As duas exclusões antigas do perfil real** (estado `limpeza_pendente`/`movendo`, § nota 02/12 em `03`) continuam **fora de escopo e intocadas**.
- Nada de dados reais em testes; o diagnóstico nunca expõe nomes/caminhos/conteúdo.

## 6. Correção recomendada (proposta — **não implementar sem o “OK” do proprietário**)

- **R1 — Diagnóstico observável e sanitizado:** no catch-all e nos embrulhos do DELETE, registrar log local estruturado do processo (p. ex. `stderr` estruturado ou `<perfil>/.agente_window/logs/server-<data>.log`, **fora do repositório**), com: `deletionId` (ou digest estável dele), `sessionId`/digest truncado (decidir com o proprietário se hasheado), **etapa estável do fluxo** (`guarda_execucao` → `intent_publicacao` → `registrar_tombstone` → `registrar_plano_anexos` → `limpeza_privada` → `plano_anexos` → `ledger` → `transcript` → `registro`), `code` sanitizado (código SQLite/errno ou `persistence_problem:<code>`), sem mensagens cruas. Adicionar `correlationId` na resposta (496/500) vinculando aviso↔log. Vocabulário fechado, no padrão já usado em `motivoDaRecusa` (MM-I).
- **R2 — Fim do 500 genérico nesta fase:** embrulhar guardas + `iniciarOuConsultarDelecao` + `registrarPlanoAnexos` em `PersistenceProblem` com códigos estáveis e mensagens acionáveis (p. ex. `deletion_guard_run_active`, `deletion_guard_publication_pending`, `deletion_plan_failed` — status 503), mantendo-se 409/410 para os casos próprios.
- **R3 — Atomicidade tombstone+plano:** executar (INSERT tombstone + SELECT chats + SELECTs de artigos + INSERTs do plano) numa **única transação** `better-sqlite3 .transaction().immediate()` — sem I/O dentro — de forma que falha provoque **rollback total**: ou nada é registrado (cliente recebe erro estável e pode repetir), ou o par completo é commitado. Elimina o tombstone órfão e o plano parcial.
- **R4 — Retomada com cobertura completa:** no ramo existente de `iniciarOuConsultarDelecao` e na auto-retomada de `listSessions`, verificar **cobertura 100%** (todo artefato em `attachment_artifacts` do dono tem linha no plano); faltando, re-registrar idempotentemente (`inserirPlanoLimpeza` já é `ON CONFLICT DO UPDATE`) antes de prosseguir — ou recusar com 503 `deletion_plan_incomplete` mantendo o aviso. **Nunca** prosseguir para a destruição do ledger sem cobertura.
- **R5 — Cobertura como pré-condição de apagar o ledger** (`executarPlanoAnexos`): só apagar `attachment_artifacts`/`attachment_uploads`/`explorer_project_work` quando todos os alvos privados estiverem `concluido` (referência/workspace-copy não impedem); artefato sem linha no plano ≠ sucesso — devolver `false` com pendência estável.
- **R6 — UI honesta e acionável:** o aviso “Exclusão não concluída” passa a exibir **fase** + **motivo sanitizado** (vocabulário fechado) + **correlationId** copiável (“Copiar detalhes técnicos (código/id)”) — sem caminhos, nomes, títulos de arquivo ou conteúdo; botão “Tentar excluir novamente” só quando a retomada é segura pós-R4; caso contrário, mensagem dizendo o que falta (p. ex. “prepare o plano novamente pelo servidor” / “contate o suporte com o código …”).
- **R7 — Preservar contratos:** PC-R1/PC-R2, T27/B06, Lixeira sempre, worktree→409+rollback, efeito incerto nunca repetido sem prova; **as duas exclusões reais antigas NÃO são tocadas**; `.db` do usuário intocado; nada de exclusão permanente.
- **R8 — Causa Windows pendente de R1:** após R1, uma rodada do proprietário (perfil **descartável**) + logs fecham a causa H1/H3. Sem logs, nenhuma alegação de causa.

**Sequência sugerida:** R1+R2 (diagnóstico e mensagens) → R3+R4+R5 (atomicidade e cobertura) → R6 (UI) → R7 (regressões) → R8 (rodada descartável no Windows).

## 7. Arquivos envolvidos (pela proposta)

Servidor: `src/server/session-persistence/index.ts` (rota DELETE, catch-all, `listSessions` auto-retomada) · `deletions.ts` (par tombstone+plano atômico; ramo existente) · `attachments/limpeza.ts` (`registrarPlanoAnexos` transacional; `executarPlanoAnexos` com cobertura) · `attachments/catalogo.ts` (contagem artefatos↔plano) · `persistenceErrors.ts` (novos códigos estáveis) · possivelmente `attachments/schemaAnexos.ts` (só se faltar índice de apoio à cobertura; evitar).

Cliente: `services/sessions/sessionWriteQueue.ts` (propaga code/correlationId) · `shell/useExclusaoDeSessao.ts` (mapa código→mensagem mínima) · `services/sessions/SessionPersistenceNotice.tsx` + `AvisosDasSessoes.tsx` (fase/motivo/correlationId; ação segura) · `domain/exclusaoConversa.ts` (inalterado na semântica).

Testes: `attachments/ajustes.test.ts`, `attachments/recovery.test.ts`, `attachments/gerados.test.ts`, `__tests__/App.test.tsx` (avisos), `shell/useExclusaoDeSessao.test.ts` — além de novos testes de injeção de falha cobrindo T1–T6 abaixo.

## 8. Critérios de teste (aceite da implementação futura)

- **T1.** Injetar falha em `registrarPlanoAnexos` (fixture/porta que rejeita o INSERT) → resposta **503 com código estável** (nunca 500 genérico); par tombstone+plano **atômico** (rollback total) OU plano completo — conforme R3; aviso com fase; repetição conclui com anexos sintéticos na Lixeira (porta injetada).
- **T2.** Plano interrompido no meio (um chat planejado, outro falha) → retry/retomada detecta a falta de cobertura, re-registra, move **todos** e só então apaga o ledger; artefato sem linha ⇒ recusa honesta.
- **T3.** Reload da página com tombstone `preparado` e plano ausente/parcial → **nenhuma conclusão silenciosa**: aviso “Exclusão pendente” com `deletionRevision`; “Retomar exclusão” só após re-registro completo (ou recusa `deletion_plan_incomplete`).
- **T4.** Corrida: artefato vinculado ao catálogo **depois** do plano ⇒ limpeza recusa concluir; zero órfãos silenciosos.
- **T5.** Regressões preservadas: worktree sujo → 409 + `descartarTombstoneSePreparado`; efeito incerto → sem repetição; “Dispensar aviso”; 410; PC-R1/PC-R2; as duas exclusões antigas (fixtures sintéticas) intocadas.
- **T6.** Logs/aviso **sem** caminhos, nomes de arquivos, títulos ou conteúdo (testes de allowlist/sanitização); `correlationId` presente e igual no aviso e no log.
- **T7.** Windows: perfil descartável + IFileOperation quando disponível; registrar como validação separada — **não** alegar causa sem logs (R8).

## 9. Diagnóstico sem expor dados pessoais/sensíveis

- Logs: vocabulário fechado (etapas/códigos), identificadores opacos (digest/correlationId), **nunca** mensagens cruas de erro de E/S (carregam caminhos), nomes, títulos, conteúdo, caminhos de pastas do usuário.
- Aviso na UI: apenas fase + motivo sanitizado + código/id de correlação; detalhes ficam no log local do perfil.
- Retenção curta (p. ex. 7 dias ou N arquivos), opt-out claro (variável de ambiente), nunca enviados a lugar nenhum — somente debug local quando autorizado pelo proprietário.

## 10. O que foi feito (e não foi)

- Feito: leitura integral do fluxo (UI → DELETE → SQLite → plano/Lixeira → aviso), destaque dos defeitos demonstrados, classificação honesta da causa (confirmada vs. hipóteses), proposta R1–R8 e critérios T1–T7.
- **Não** foi feito: nenhuma alteração de código, teste, banco ou perfil; nenhuma exclusão real executada ou simulada sobre dados do proprietário; as duas exclusões antigas (MM-I) **não** foram tocadas; nenhuma causa Windows inventada; **o remoto e o repositório canônico** (`arena@fa9bdaa`) não foram alterados; nada será implementado antes do “OK” do proprietário.

## 11. Perguntas para o proprietário (não bloqueiam a proposta)

1. Qual a revisão do produto no Windows onde a captura foi feita (e a janela/instância: havia 5174 e 5175 abertas ao mesmo tempo sobre o mesmo perfil)?
2. A conversa “oi” tinha anexos privados (imagens/arquivos do Explorer)? Vale checar somente por leitura, sem tocar a árvore.
3. Antivírus ativo sobre `%USERPROFILE%\.agente_window` (ou sobre a pasta do perfil usada)?
4. Autoriza R1–R7 para implementação, ou só R1+R2 (diagnóstico) para fechar a causa antes?
5. Onde prefere os logs (`stderr` vs. arquivo em `.agente_window/logs/`) e qual a retenção?

*Fim da proposta — aguardando revisão do proprietário antes de qualquer implementação.*
