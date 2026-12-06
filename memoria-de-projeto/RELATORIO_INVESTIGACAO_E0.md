# Agent Window — Relatório Técnico de Investigação E0
## Fatia de Extensibilidade: Agentes, Skills, Instruções, Hooks, MCP, Plugins

**Data:** 12/11/2026  
**HEAD base:** `c4dbff6` (branch `arena`)  
**Status:** INVESTIGAÇÃO CONCLUÍDA — AGUARDA APROVAÇÃO PARA ESPECIFICAÇÃO DEFINITIVA  

---

## Sumário Executivo

Esta investigação mapeou o estado **real** (não apenas documentado) da extensibilidade no Agent Window, confrontando o código em produção com os nove documentos canônicos e as referências externas exigidas (VS Code Agents Window, OpenClaude, OpenCode, Qwen Code, DeepSeek Harness, Ruflo).

**Conclusão principal:** A Fatia 14 (Personalizações) já entrega **v1 funcional** — *Visão geral + Habilidades + Ferramentas* — com descoberta real de skills em disco (`SKILL.md`), liga/desliga persistido, criação de skills, injeção via `/nome` no Agir, e filtragem de ferramentas anunciadas ao modelo. **Não há segunda interface de Personalizações** — a estrutura existente (`bairros/2-inteligencia/casas/personalizacoes`) é a base a evoluir.

As categorias **Agentes, Instruções, Hooks, MCP, Plugins** existem apenas como **navegação visual com mensagem de indisponibilidade honesta** (D182, SPEC 2H v1). Não há runtime, descoberta, instalação, execução nem autorização para nenhuma delas.

---

## 1. Matriz de Funcionalidades — Implementado / Parcial / Ausente / Incompatível

| Funcionalidade | Estado | Evidência (caminho/arquivo) | Classificação |
|---|---|---|---|
| **Descoberta de Skills em disco** (`~/.agente_window/skills` + `<workspace>/.agente/skills`) | ✅ **Implementado** | `personalizacoes/server/skills.ts:128-209` `descobrirSkills()` | **Completo v1** |
| **Leitura/validação SKILL.md** (frontmatter `name`, `description`, corpo) | ✅ **Implementado** | `personalizacoes/server/skills.ts:61-98` `interpretarFrontmatter()` | **Completo v1** |
| **Criação de Skill** (pasta + SKILL.md atômico, `wx`, validação nome) | ✅ **Implementado** | `personalizacoes/server/skills.ts:242-325` `criarSkill()` | **Completo v1** |
| **Liga/desliga de Skills** (persiste em `~/.agente_window/personalizacoes.json`) | ✅ **Implementado** | `personalizacoes/server/estado.ts:66-76` `salvarEstado()` | **Completo v1** |
| **Liga/desliga de Ferramentas por grupo** (Leitura/Escrita/Destrutiva/Execução) | ✅ **Implementado** | `personalizacoes/server/ferramentas.ts:41-71` `projetarFerramentas()`, `ferramentasPermitidas()` | **Completo v1** |
| **Injeção de Skill via `/nome` no Agir** (projeto vence usuário) | ✅ **Implementado** | `personalizacoes/server/skills.ts:221-228` `resolverInvocacao()` + `composicaoContexto.ts:146-157` | **Completo v1** |
| **Filtro de ferramentas no anúncio ao modelo** (RF14-4) | ✅ **Implementado** | `agir/server/vizinho.ts:200` `anunciarFerramentas(protocolo, permitidas)` | **Completo v1** |
| **Instrução de Produto no campo nativo** (system / systemInstruction) | ✅ **Implementado** | `agir/server/dialogo.ts:109-132` `aplicarInstrucoes()` | **Completo v1** |
| **UI Personalizações** (modal, navegação, 3 seções v1, cards overview) | ✅ **Implementado** | `personalizacoes/ui/PersonalizacoesView.tsx`, `PersonalizationsModal.tsx` | **Completo v1** |
| **Navegação categorias futuras** (Agentes, Instruções, Hooks, MCP, Plugins) | ⚠️ **Parcial — só UI** | `personalizacoes/ui/sections.ts:2-11` `available: false` | **Placeholder visual** |
| **Agentes personalizados** (descoberta, criação, execução, composição) | ❌ **Ausente** | Não existe código além de `sections.ts` | **Nada implementado** |
| **Instruções** (`.instructions.md`, `AGENTS.md`, override, escopos) | ❌ **Ausente** | Não existe código | **Nada implementado** |
| **Hooks** (registro por evento, permissão, timeout, isolamento) | ❌ **Ausente** | Não existe código | **Nada implementado** |
| **MCP** (cliente, transporte stdio/SSE, ciclo de vida, segredos, autorização por ferramenta) | ❌ **Ausente** | Não existe código | **Nada implementado** |
| **Plugins de agente** (runtime, compatibilidade, instalação, marketplace) | ❌ **Ausente** | Não existe código | **Nada implementado** |
| **Catálogos externos** (Open VSX, Marketplace, sources próprias) | ❌ **Ausente** | Não existe código | **Nada implementado** |
| **Gestão de versões/atualizações** (provenience, integridade, rollback) | ❌ **Ausente** | Não existe código | **Nada implementado** |
| **Política de autorização central** (hooks, MCP, plugins, agents) | ❌ **Ausente** | Só ferramentas de arquivo têm política (`agir/server/ferramentas.ts:93-103`) | **Incompleto** |
| **Descoberta não destrutiva** (referência externa vs importação) | ❌ **Ausente** | Skills só via disco local | **Nada implementado** |
| **Isolamento workspace/usuário** (skills já têm; faltam para demais) | ⚠️ **Parcial** | Skills: `origem: 'usuario' | 'projeto'` | **Só skills** |

---

## 2. Componentes Existentes Reaproveitáveis (Base Sólida)

| Componente | Localização | O que faz | Reaproveitamento para E1–E6 |
|---|---|---|---|
| **Casa Personalizações** (contrato, server, UI, cliente) | `bairros/2-inteligencia/casas/personalizacoes/` | Descoberta, estado, UI, API — **padrão LEGO completo** | **Base para TODAS as categorias** — estender `contract.ts`, `server/`, `ui/` |
| **Infraestrutura de Skills** (`SKILL.md`, frontmatter, duas raízes, invocação `/nome`) | `personalizacoes/server/skills.ts` | Descoberta tolerante a erro, criação atômica, precedência projeto>usuário | **Modelo para Instruções, Agentes, Hooks** — mesmo padrão de arquivo+frontmatter |
| **Projeção de Ferramentas** (`ferramentasPermitidas`, `GRUPO_POR_FERRAMENTA`) | `personalizacoes/server/ferramentas.ts` | Filtra catálogo real do Agir por estado persistido | **Estender para MCP tools, Plugin tools, Hook actions** |
| **Composição de Contexto** (`comporContexto`, `nomesInvocados`) | `server/session-persistence/composicaoContexto.ts` | Extrai `/nome` do texto, resolve skills, devolve `instrucoesDeProduto[]` | **Estender para Instruções, Agentes, Hooks** |
| **Injeção no Vizinho** (`aplicarInstrucoes` por protocolo) | `agir/server/dialogo.ts:109-132` | System prompt (OpenAI/Ollama), `system` (Anthropic), `systemInstruction` (Gemini) | **Reutilizar para qualquer instrução injetável** |
| **Estado Persistido Atômico** (`salvarEstado`, `lerEstado`, `sanarEstado`) | `personalizacoes/server/estado.ts` | JSON em `~/.agente_window/personalizacoes.json`, tmp+rename | **Padrão para TODOS os estados de extensibilidade** |
| **Cliente API da Casa** (`carregarPersonalizacoes`, `criarSkillNaTela`, `salvarEstadoPersonalizacoes`) | `personalizacoes/ui/client/api.ts` | Fetch tipado, erros legíveis, identidade via sessionId/chatId | **Copiar para cada nova casa** |
| **Modal Personalizações** (`PersonalizationsModal`, trap focus, ESC, maximize) | `personalizacoes/ui/PersonalizationsModal.tsx` | Portal React, inert app, focus restore | **Reutilizar para modais de Agentes, MCP, Plugins** |
| **Testes de Fronteira LEGO** (`frontier.test.ts` padrão) | `explorer-search/__tests__/frontier.test.ts` | Garante que fora da casa só importa `index.ts` | **Obrigatório para cada nova casa** |
| **Arquitetura Monolito Modular** (Bairros 1–5, Casas, Prefeitura) | `docs/04 §2.2` | Isolamento, porta única, teste próprio | **Onde nascerão Skills, Plugins (Bairro 5), MCP (Bairro 3/4)** |

---

## 3. Análise das Referências Externas

### 3.1 VS Code Agents Window (Referência Principal — 90% Fidelidade)

| Aspecto | Como implementam | Adaptação no Agent Window |
|---|---|---|
| **Personalizações** | Modal editor dedicado (1053×586), nav 200px, overview cards, listas por seção/origem, detail pane com preview/raw/edit/override, tools tree virtualizada | **Já implementado v1** (nav 200px, 3 seções, modal). **Faltam:** overview cards, detail pane, tools tree, New/Browse, Marketplace/MCP/Plugin states |
| **Agentes** | `chatContributions` + Agent Host (processo dedicado AHP) | **Não reproduzir Agent Host** (decisão D66). Agentes = composição de instruções + tools + prompt, rodando no nosso Agent Loop |
| **Skills** | Prompt files `.prompt.md` + skills via extensões | **Nosso `SKILL.md` já é equivalente** — frontmatter + corpo. Manter formato próprio |
| **MCP** | `mcp` extension host, stdio transport, `McpServer` no Extension Host | **Cliente MCP próprio** (stdio primeiro), não depender de Extension Host |
| **Hooks** | `onDidChange*` events no Extension Host | **Hooks leves no nosso processo** — registro por evento, permissão explícita, timeout |
| **Plugins/Extensões** | VSIX + Extension Host (IPC, DI, processos separados) | **Não replicar Extension Host**. Plugins de agente = code que roda no nosso runtime (WASM/JS isolado ou processo filho supervisionado) |
| **Descoberta/Instalação** | VSIX + Marketplace (Open VSX) | **Catálogo próprio para skills/agents/hooks/MCP**; Open VSX só para extensões de editor (quando houver Extension Host) |

**Arquivos de referência medidos:** `docs/arquivo_morto/pesquisa_bruta/especificacao-layout-personalizacoes-2026-10-10.md` (490 linhas com medidas DOM, tokens, ARIA, estados)

### 3.2 OpenClaude (Referência Conceitual — MIT mas proveniência Claude Code)

| Mecanismo | Arquivo/Commit | Adaptação |
|---|---|---|
| **loadSkillsDir** | `src/skills/loadSkillsDir.ts` (fc3be25e) | Varre pasta, lê frontmatter, registra como comando. **Nosso `descobrirSkills` já faz equivalente** |
| **Skills embutidas** | `src/skills/bundledSkills.ts` | Skills built-in do produto. **Manter separadas das do usuário** |
| **MCP Skills** | `src/skills/mcpSkills.ts` + `mcpSkillBuilders.ts` | Converte ferramentas MCP em skills invocáveis. **Modelo para nosso MCP→Skill bridge** |
| **SkillTool** | `src/tools/SkillTool/SkillTool.ts` | Ferramenta única que ativa skill + permissões. **Nosso `/nome` + `resolverInvocacao` é mais simples e direto** |
| **Persistência Híbrida** | SQLite + JSONL + `knowledge.db` | **Já adotamos** (D30): SQLite metadados + JSONL transcripts |
| **Descriptor-first providers** | `src/integrations/descriptors.ts` + `registry.ts` | **Já adotamos** na Casa Provedores (Fatia 08): `descritores/` + `registro.ts` |

**Licença:** MIT mas código derivado de Claude Code proprietário — **somente referência conceitual**, sem cópia de código (D30, `docs/04 §1.5`).

### 3.3 OpenCode (Go/Effect/SQLite — MIT)

| Mecanismo | Arquivo/Commit | Adaptação |
|---|---|---|
| **file-access.ts** | `packages/core/src/file-access.ts` (a5328d2) | Separa resolução e autorização. **Nosso `fsSeguro.ts` + `territorio.ts` já fazem isso** |
| **Compaction/History** | `packages/core/src/session/compaction.ts`, `history.ts`, `context.ts` | Checkpoints, reconstrução de transcript. **M3/M2 já implementam equivalente** |
| **Stack** | Bun, Effect, SQLite/Drizzle | **Não importar** — cria stack paralela. Adaptar princípios/testes apenas |

### 3.4 Qwen Code (TypeScript — Apache-2.0)

| Mecanismo | Arquivo/Commit | Adaptação |
|---|---|---|
| **Atomic file write** | `packages/core/src/utils/atomicFileWrite.ts` | `renameat2(RENAME_NOREPLACE)`. **Nosso `writeFile(..., {flag:'wx'})` já é atômico** |
| **Compaction slimming** | `services/compactionInputSlimming.ts` | Redução/sanitização de payload. **M3 já faz resumo sem ferramentas** |
| **Memory pressure** | `services/memoryPressureMonitor.ts` | Pressão de heap ≠ uso de contexto. **Não aplicar diretamente** |

### 3.5 DeepSeek Harness (MIT — commit 22ddee3)

| Mecanismo | Arquivo/Commit | Adaptação |
|---|---|---|
| **fsio.ts / fs-sandbox** | `packages/fs/fs-local/src/fsio.ts`, `packages/fs/fs-sandbox/src/index.ts` | Canonicalização paths, TOCTOU mitigation, atomic write. **Conceitos válidos, não adicionar dependência** |
| **context-occupancy.ts** | `packages/client/ui-conversation/src/client/context-occupancy.ts` | Ocupação desconhecida. **M1 já mede via provider usage** |
| **checkpoint.ts** | `packages/compaction/compaction/src/checkpoint.ts` | Checkpoints correlacionáveis. **M3 já implementa** |

### 3.6 Ruflo (ruvnet/ruflo — avaliação como MCP opcional)

| Ponto | Investigação necessária |
|---|---|
| **É servidor MCP?** | Verificar se expõe `tools/list`, `tools/call` via stdio/SSE compatível com MCP SDK |
| **Capacidades específicas do Codex** | Quais tools são exclusivas vs genéricas? |
| **Execução supervisionada** | Como gerencia processos filhos, secrets, timeouts? |
| **Licença** | Verificar compatibilidade antes de qualquer integração |
| **Decisão** | **Prova isolada obrigatória** (E4) — nunca `init` no repo principal sem inspeção. Funciona como **integração opcional**, não substitui runtime principal (decisão de produto §3.28) |

---

## 4. Contratos Candidatos (Pós-E0, para fechar na especificação)

### 4.1 Inventário Canônico (Unificado para Skills, Instruções, Agentes, Hooks, MCP, Plugins)

```typescript
interface RecursoExtensivel {
  id: string              // estável: "<categoria>:<origem>:<nome>" ex: "skill:usuario:commit"
  categoria: 'skill' | 'instruction' | 'agent' | 'hook' | 'mcp' | 'plugin'
  origem: 'usuario' | 'projeto' | 'builtin' | 'catalog'  // catálogo = instalado via catálogo
  versao: string          // semver ou hash de integridade
  integridade: string     // SHA-256 do conteúdo
  escopo: 'global' | 'workspace'  // onde vale
  compatibilidade: {      // versão mínima do Agent Window, protocolos suportados
    agentWindowMin: string
    protocolos: string[]
  }
  dependencias: string[]  // IDs de outros recursos requeridos
  permissoes: PermissaoRecurso[]  // o que precisa para rodar
  estado: 'detectado' | 'instalado' | 'habilitado' | 'em_execucao' | 'erro'
  procedencia: {          // rastreabilidade completa
    fonte: 'disco' | 'importado' | 'catalogo' | 'referencia_externa'
    localizacaoOriginal?: string
    dataInstalacao: number
    instaladoPor: 'usuario' | 'sistema' | 'catalogo'
  }
}
```

**Resolução de conflitos:** Precedência documentada — `projeto` > `usuario` > `builtin` > `catalog`; mesmo ID = escolha explícita do usuário.

### 4.2 Descoberta (Adaptadores por Fonte)

| Fonte | Adaptador | Comportamento |
|---|---|---|
| **Disco local** (skills, instructions) | `descobrirNaRaiz()` existente | Varredura não destrutiva, symlink recusado (K1), limite tamanho |
| **Catálogo remoto** (Open VSX, catálogo próprio) | Novo `CatalogoAdapter` | Busca paginada, cache TTL, verificação assinatura/provenience |
| **Referência externa** (Claude Code, OpenCode dirs) | Novo `ReferenciaExternaAdapter` | **Somente leitura** — detecta, mostra, oferece importar cópia |
| **MCP servers** | Novo `MCPAdapter` | `stdio` connect, `tools/list`, `resources/list`, health check |

**Regras:** Descoberta **nunca ativa**; não executa código; diagnóstico de origem ausente.

### 4.3 Instalação/Importação

- **Diretórios de dados do Agent Window:** `~/.agente_window/{skills,instructions,agents,hooks,mcp,plugins}/`
- **Área do workspace:** `<workspace>/.agente/{skills,instructions,agents,hooks,mcp,plugins}/`
- **Operações atômicas:** tmp + rename, rollback em falha
- **Importação = cópia independente** (procedência registrada); **Referência = somente leitura**
- **Atualizações:** Explícitas, com diff de permissões, nunca silenciosas

### 4.4 Compatibilidade por Tipo

| Tipo | Formato | Execução | Isolamento | Autorização |
|---|---|---|---|---|
| **Skill** | `SKILL.md` (frontmatter + corpo) | Injeção `system` via `/nome` | Mesma sessão, sem estado próprio | Por skill (liga/desliga) + permissão ferramentas |
| **Instruction** | `.instructions.md` ou `AGENTS.md` | Injeção `system` automática (escopo) | Mesma sessão | Por instruction (liga/desliga) |
| **Agent** | `AGENT.md` (composição: prompt + skills + tools + model) | Nova execução Agir com contexto composto | Sessão filha ou isolada | Por agent + herda skills/tools |
| **Hook** | `HOOK.md` (evento + script/comando + timeout) | Execução supervisionada (subprocesso) | Processo filho, timeout, sem acesso disco rede | Por hook + evento + permissão ferramentas |
| **MCP** | `mcp.json` (comando + args + env + tools permitidas) | Cliente stdio/SSE, ciclo de vida supervisionado | Processo servidor separado | Por ferramenta MCP + conexão |
| **Plugin** | `plugin.wasm` ou `plugin.js` (manifest + export `run`) | WASM sandbox ou worker supervisionado | Memória isolada, capabilities declaradas | Por capability declarada |

### 4.5 MCP — Contrato de Cliente

- **Transporte:** `stdio` primeiro (simples, supervisionado); `SSE` futuro
- **SDK:** `@modelcontextprotocol/sdk` (official) — revisar licença/dependências
- **Ciclo de vida:** Iniciar/parar supervisionado (PID tracking, stdout/stderr capture, timeout)
- **Autorização:** Por ferramenta (`tools/call` → cartão de aprovação se `requiresApproval`)
- **Segredos:** `env` no `mcp.json` — **nunca em histórico/logs**; `env` resolvido no momento da execução
- **Observabilidade:** Eventos `mcp:connect`, `mcp:tool_call`, `mcp:disconnect`, `mcp:error`

### 4.6 Hooks — Contrato de Execução

```typescript
interface HookDefinicao {
  id: string
  evento: 'pre_tool' | 'post_tool' | 'pre_iteration' | 'post_iteration' | 'on_error' | 'on_teto'
  script: string        // comando shell OU função JS (futuro)
  timeoutMs: number     // default 30s, max 5min
  permissoesRequeridas: string[]  // ferramentas que o hook pode chamar
  condicao?: string     // expressão opcional para filtrar quando dispara
}
```

- **Registro:** Explícito na UI, persistido no estado da casa
- **Não executa durante descoberta** — só quando evento ocorre em execução ativa
- **Não eleva permissões** — roda com permissões do hook (subconjunto da sessão)

### 4.7 Política de Autorização Central (Compartilhada)

| Componente | Decisão | Implementação |
|---|---|---|
| **Concessão** | Contextual por operação/recurso | Cartão inline (C3) + grants por sessão/workspace/persistente |
| **Revogação** | Imediata, invalida grants futuros | `revogarGrant(recurso)` remove de estado, próximas chamadas bloqueadas |
| **Escopo** | Workspace + Sessão + Recurso | `Grant { recurso, escopo: 'workspace'|'sessao'|'persistente', expiracao? }` |
| **Negação** | Política de negação explícita | `deny` vence `allow`; `deny` persiste até revogação explícita |
| **Não transitividade** | Permissão de A não passa para B | Cada recurso tem grants próprios |

### 4.8 Configuração — Hierarquia

```
Padrão (código) 
  → Configuração Agent Window (~/.agente_window/*)
    → Workspace (<workspace>/.agente/*)
      → Variável de ambiente (reserva, menor precedência)
```

**Origem do valor efetivo visível** na UI (ex: "salva no app" / "workspace" / "ambiente" / "padrão").

### 4.9 Observabilidade (Eventos Auditáveis)

| Evento | Dados | Retenção |
|---|---|---|
| `discovery:scan` | fonte, duração, contagem, erros | 30 dias |
| `install:start/complete/fail` | recurso, versão, procedência, permissões | 90 dias |
| `execution:start/complete/fail` | recurso, tipo, duração, resultado, aprovado? | 90 dias |
| `permission:grant/deny/revoke` | recurso, escopo, concedidoPor, expiração | 90 dias |
| `mcp:connect/disconnect/tool_call` | servidor, ferramenta, duração, ok? | 90 dias |
| `hook:fire/complete/fail` | hook, evento, duração, ok? | 30 dias |

**Nunca** armazenar segredos, conteúdo de ferramenta, ou transcripts em desacordo com contratos de memória (M1–M8).

---

## 5. Avaliação das Microfatias E1–E6 (Proposta Revisada)

### Ordem Crítica Baseada em Dependências Reais

| Ordem | Microfatia | Objetivo | Por que esta ordem |
|---|---|---|---|
| **E1** | **Inventário, Configurações e Autorização Compartilhada** | Unificar identidade, proveniência, escopos, política central de grants/revogação, estado persistido atômico | **Base para TODAS as demais** — sem isso, cada categoria reimplementa autorização/estado |
| **E2** | **Descoberta e Reutilização Não Destrutiva** | Adaptadores (disco, catálogo, referência externa, MCP), importação vs referência, diagnóstico origem ausente | Depende de E1 (inventário, estado). Habilita popular UI antes de executar |
| **E3** | **Integração Funcional Skills/Instruções/Agentes** | Consolidar skills (já funciona), adicionar Instruções (auto-inject por escopo), Agentes (composição prompt+skills+tools+model) | Reusa `comporContexto`, `resolverInvocacao`, `aplicarInstrucoes` — **baixo risco** |
| **E4** | **Cliente MCP com Prova Controlada** | Consumir ferramenta MCP real em cenário isolado, com aprovação, ciclo de vida, erro, teste integração | **Independente** de E3. Só precisa E1 (autorização) + E2 (descoberta MCP). Ruflo teste aqui |
| **E5** | **Hooks e Plugins de Agentes** | Executar eventos suportados com segurança, definir runtime/compatibilidade plugins | Depende E1 (autorização) + E3 (modelo de execução). Plugins precisam runtime definido |
| **E6** | **Catálogos, Versões, Acabamento UI** | Busca/download fontes permitidas, verificação procedência, atualização explícita, desinstalação, fluxos E2E | **Última** — precisa de tudo funcionando. Open VSX condicional a Extension Host real |

### Detalhamento por Microfatia

#### E1 — Inventário, Configurações e Autorização Compartilhada
| Item | Detalhe |
|---|---|
| **Objetivo** | Estabelecer `RecursoExtensivel` unificado, `EstadoExtensibilidade` persistido, `AuthorizationPolicy` central, `GrantManager` |
| **Componentes reaproveitados** | `personalizacoes/server/estado.ts` (padrão atômico), `personalizacoes/contract.ts` (ids estáveis), `agir/server/ferramentas.ts` (grupos, `permiteSessao`) |
| **Componentes novos** | `bairros/5-extensoes/casas/extensibilidade/` (nova casa): `contract.ts`, `server/estado.ts`, `server/autorizacao.ts`, `server/inventario.ts`, `server/catalogo.ts`, `ui/` |
| **Dependências** | Nenhuma (inicia o bairro 5) |
| **Riscos** | Escopo amplo — dividir em etapas: 1) contrato+estado, 2) autorização, 3) inventário, 4) catálogo |
| **Critérios de teste** | Grant concedido/revogado persiste F5; negação vence allow; escopo workspace isolado; auditoria eventos |
| **Homologação humana** | UI de permissões central mostra grants por recurso/escopo; revogação imediata testada |

#### E2 — Descoberta e Reutilização Não Destrutiva
| Item | Detalhe |
|---|---|
| **Objetivo** | `DiscoveryOrchestrator` com adaptadores: `DiscoAdapter` (skills/instructions existentes), `CatalogoAdapter` (remoto), `ReferenciaExternaAdapter` (Claude Code, OpenCode dirs), `MCPAdapter` (stdio connect) |
| **Componentes reaproveitados** | `personalizacoes/server/skills.ts:descobrirNaRaiz()` (padrão descoberta disco), `personalizacoes/ui/client/api.ts` (padrão cliente) |
| **Componentes novos** | `server/descoberta/*.ts`, `ui/DescobertaView.tsx`, `server/catalogo/remote.ts` |
| **Dependências** | E1 (inventário, estado) |
| **Riscos** | Varredura irrestrita — **limitar a raízes conhecidas/configuradas**; symlinks (K1); catálogo remoto — cache TTL, verificação assinatura |
| **Critérios de teste** | Skill externa aparece no inventário mas **não executa** na descoberta; referência nunca modifica origem; importação independente de origem |
| **Homologação humana** | UI mostra "Detectado em ~/.claude/skills/commit" → "Importar cópia" → cópia funciona sem original |

#### E3 — Integração Funcional Skills/Instruções/Agentes
| Item | Detalhe |
|---|---|
| **Objetivo** | Skills: já funciona (consolidar testes). Instruções: `.instructions.md`/`AGENTS.md` auto-injetadas por escopo (projeto/usuario). Agentes: `AGENT.md` compõe prompt base + skills permitidas + tools permitidas + modelo preferido |
| **Componentes reaproveitados** | `composicaoContexto.ts` (estender para instructions/agents), `resolverInvocacao` (skills), `aplicarInstrucoes` (injection), `ferramentasPermitidas` (filtro tools) |
| **Componentes novos** | `server/instructions.ts` (descoberta + auto-inject), `server/agents.ts` (composição + validação), `ui/AgentesView.tsx`, `ui/InstrucoesView.tsx` |
| **Dependências** | E1 (autorização central para tools do agent), E2 (descoberta instructions/agents) |
| **Riscos** | Conflito de precedência instructions vs skills; agent herda permissões — **não elevar** |
| **Critérios de teste** | Instruction projeto injetada automaticamente; Agent executa com tools/skills autorizadas apenas; isolamento contexto |
| **Homologação humana** | Criar instruction → nova conversa injeta automaticamente; Criar agent → aparece na lista, executa com ferramentas certas |

#### E4 — Cliente MCP com Prova Controlada
| Item | Detalhe |
|---|---|
| **Objetivo** | `MCPClient` (stdio), `MCPServerManager` (iniciar/parar/monitorar), `MCPToolBridge` (tools/call → aprovação → resultado), teste com servidor MCP real (ex: filesystem, github) |
| **Componentes reaproveitados** | `agir/server/executorComando.ts` (padrão processo filho supervisionado), `agir/server/ferramentas.ts` (catálogo + aprovação), `personalizacoes/server/estado.ts` (persistência config servidor) |
| **Componentes novos** | `bairros/3-ponte/casas/mcp/` (nova casa): `client.ts`, `server/manager.ts`, `server/bridge.ts`, `ui/MCPServersView.tsx` |
| **Dependências** | E1 (autorização por ferramenta MCP), E2 (descoberta MCP servers) |
| **Riscos** | Processo servidor órfão — **PID tracking + kill tree**; segredos em env — **nunca em logs/histórico**; stdio buffering; timeout/desconexão |
| **Critérios de teste** | MCP simples inicia, apresenta ferramenta, solicita aprovação, retorna resultado, encerra; falha/desconexão tratada; credenciais não em logs |
| **Homologação humana** | Configurar servidor MCP (ex: filesystem) → aparece ferramenta → executa com aprovação → resultado no chat |

#### E5 — Hooks e Plugins de Agentes
| Item | Detalhe |
|---|---|
| **Objetivo** | `HookEngine` (registro evento → execução supervisionada), `PluginRuntime` (WASM/JS isolado, capabilities declaradas), compatibilidade versionada |
| **Componentes reaproveitados** | `agir/server/executorComando.ts` (supervisão processo), `personalizacoes/server/ferramentas.ts` (filtro tools por grant), `composicaoContexto.ts` (injeção instruções) |
| **Componentes novos** | `bairros/5-extensoes/casas/hooks/`, `bairros/5-extensoes/casas/plugins/` |
| **Dependências** | E1 (autorização), E3 (modelo execução), E4 (padrão subprocesso supervisionado) |
| **Riscos** | Hook não dispara na instalação; plugins não executam código arbitrário; WASM sandbox vs JS worker — **decisão arquitetural** |
| **Critérios de teste** | Hook `pre_tool` bloqueia se retorna erro; plugin expõe `run(input)` tipado; incompatível mostrado como tal |
| **Homologação humana** | Criar hook → executa no evento; instalar plugin → aparece na lista, executa com capabilities declaradas |

#### E6 — Catálogos, Versões, Acabamento UI
| Item | Detalhe |
|---|---|
| **Objetivo** | `CatalogClient` (busca/download Open VSX + catálogo próprio), verificação procedência (assinatura, checksum), atualização explícita (diff permissões), desinstalação limpa, UI polida (estados loading/checking/repairing/uninstalling/error) |
| **Componentes reaproveitados** | `personalizacoes/ui/PersonalizacoesView.tsx` (padrão lista/estados), `providers/server/probe.ts` (padrão test connection), `personalizacoes/server/estado.ts` (persistência) |
| **Componentes novos** | `server/catalogo/client.ts`, `server/catalogo/verificacao.ts`, `ui/CatalogoView.tsx`, `ui/DetalheRecursoView.tsx` |
| **Dependências** | E1–E5 (tudo funcional) |
| **Riscos** | Open VSX — **licenças individuais**, não consumir Visual Studio Marketplace sem verificação; catálogo próprio — governança de publicação |
| **Critérios de teste** | Busca catálogo funciona offline (cache); instalação falha/rede offline → sem estado parcial; atualização não amplia permissões |
| **Homologação humana** | Fluxo completo: buscar → instalar → usar → atualizar → desinstalar → permissões corretas em cada etapa |

---

## 6. Dependências, Riscos, Incompatibilidades e Segurança

### 6.1 Dependências Críticas (Bloqueiam Início)

| Dependência | Onde | Status | Ação |
|---|---|---|---|
| **E1 concluído** | Autorização central, inventário unificado | **Pré-requisito** para E2–E6 | Iniciar E1 imediatamente após aprovação E0 |
| **Testes de fronteira LEGO** | Cada nova casa precisa `frontier.test.ts` | **Obrigatório** por arquitetura | Incluir em SPEC de cada casa |
| **Runtime Node fixado** | `platform/runtime.json` (Node 26.13.0) | **Já resolvido** (D137) | Usar `iniciar.cmd`/`iniciar.sh` |
| **SQLite better-sqlite3** | Já em uso (persistência) | **Disponível** | Reaproveitar padrão `personalizacoes/server/estado.ts` |

### 6.2 Riscos Técnicos

| Risco | Probabilidade | Impacto | Mitigação |
|---|---|---|---|
| **Escopo E1 muito amplo** | Alta | Atraso, dívida técnica | Dividir em 4 etapas com critérios de pronto cada |
| **Symlink/TOCTOU em descoberta disco** | Média | Segurança (escape raiz) | Reaplicar K1 (`lstat` + recusa symlink) em todos adaptadores |
| **Processos MCP órfãos** | Alta | Vazamento recursos, instabilidade | PID tracking + kill tree + timeout obrigatório (padrão `executorComando`) |
| **Segredos em logs/histórico** | Média | Segurança (credenciais) | `env` resolvido no momento da execução; sanitização em `detalheErro` (vizinho.ts:147-156) |
| **Plugins executando código arbitrário** | Alta | Segurança (RCE) | **WASM sandbox** ou **worker supervisionado** com capabilities declaradas — **não `eval`/`Function`** |
| **Conflito de precedência (instructions vs skills vs agents)** | Média | Comportamento inesperado | Precedência documentada + UI mostra origem efetiva |
| **Catálogo Open VSX sem Extension Host** | Baixa | Funcionalidade enganosa | **Condicionar** Open VSX a suporte real de extensões de editor (Fatia 20+) |

### 6.3 Incompatibilidades Identificadas

| Incompatibilidade | Descrição | Decisão |
|---|---|---|
| **VS Code Extension Host** | Processo separado, IPC, DI, VSIX | **Não replicar** — monolito modular, processo único (D70) |
| **OpenClaude SkillTool** | Ferramenta única + permissões integradas | **Nosso `/nome` + `resolverInvocacao` é mais direto** — manter |
| **OpenCode Go/Effect stack** | Bun, Effect, sqlc, Drizzle | **Não importar** — stack paralela (D101, `docs/04 §1.5`) |
| **Ruflo como runtime substituto** | Propõe substituir Agent Loop | **Não** — integração MCP opcional apenas (decisão produto §3.28) |
| **Visual Studio Marketplace** | Licença não clara para consumo automático | **Não consumir** sem verificação jurídica; Open VSX condicional |

### 6.4 Questões de Segurança (Devem constar na SPEC)

1. **Autorização central não contornável** — toda execução (skill, agent, hook, MCP tool, plugin) passa por `AuthorizationPolicy.check(recurso, operacao, contexto)`
2. **Não transitividade de grants** — permissão de skill não passa para agent que a usa; cada recurso tem grants próprios
3. **Revogação imediata** — `revoke()` invalida grants futuros; execuções em andamento completam mas não renovam
4. **Segredos fora de logs/histórico/transcript** — `env` resolvido no momento; `detalheErro` sanitiza; `Cache-Control: no-store` em reveal
5. **Isolamento de execução** — hooks/plugins/MCP em subprocessos supervisionados com capabilities declaradas; sem acesso a disco/rede não declarados
6. **Integridade de recursos** — SHA-256 verificado na instalação e antes de cada execução (cache invalidado em modificação)
7. **Procedência rastreável** — todo recurso instalado tem `procedencia {fonte, localizacaoOriginal, dataInstalacao, instaladoPor}`

---

## 7. Decisões Pendentes (Requerem Deliberação do Dono)

| Decisão | Opções | Recomendação Técnica |
|---|---|---|
| **Formato de Instruções** | `.instructions.md` (próprio) vs `AGENTS.md` (padrão Claude Code) | **Suportar ambos**: `.instructions.md` auto-injetado por escopo; `AGENTS.md` lido como instrução de projeto |
| **Formato de Agentes** | `AGENT.md` com frontmatter (prompt, skills[], tools[], model?) | **Frontmatter + corpo**: `prompt`, `skills`, `tools`, `model`, `description` — composição no servidor |
| **Runtime de Plugins** | WASM (wasmtime) vs JS Worker (vm2/isolated-vm) vs Subprocesso | **WASM preferido** (isolamento forte, portável); JS Worker fallback; subprocesso só para MCP |
| **Transporte MCP** | stdio apenas vs stdio + SSE | **stdio primeiro** (simples, supervisionado); SSE futuro se necessário |
| **Catálogo próprio vs Open VSX** | Catálogo próprio (skills/agents/hooks/MCP/plugins) + Open VSX (editor extensions) | **Dois catálogos separados** — Open VSX condicional a Extension Host real |
| **Versionamento de recursos** | Semver vs Hash de conteúdo vs Data | **Semver + Hash** — `versao: "1.2.3", integridade: "sha256:..."` |
| **Precedência imports/references** | Projeto > Usuário > Builtin > Catálogo | **Documentar e expor na UI** — escolha explícita em conflito |

---

## 8. Evidências Verificáveis (Código → Documento)

| Afirmação | Arquivo/Linha | Verificável |
|---|---|---|
| Skills descobertas em duas raízes com precedência projeto | `personalizacoes/server/skills.ts:199-209` | ✅ `descobrirSkills()` |
| Frontmatter torto marca erro, não derruba lista | `personalizacoes/server/skills.ts:175-188` (test) | ✅ RF14-3 |
| Criação atômica `wx` + validação path traversal | `personalizacoes/server/skills.ts:280-310` | ✅ K1/K2/K3 aplicados |
| Liga/desliga persiste em `personalizacoes.json` tmp+rename | `personalizacoes/server/estado.ts:66-76` | ✅ Atômico |
| Injeção `/nome` via `comporContexto` → `instrucoesDeProduto[]` | `composicaoContexto.ts:146-157` | ✅ D141/E-1 |
| Instrução injetada no campo nativo por protocolo | `agir/server/dialogo.ts:109-132` | ✅ OpenAI/Anthropic/Gemini/Ollama |
| Ferramentas filtradas no anúncio por `ferramentasPermitidas` | `agir/server/vizinho.ts:200` | ✅ RF14-4 |
| UI Personalizações: 3 seções v1, modal, navegação, cards overview | `personalizacoes/ui/PersonalizacoesView.tsx`, `PersonalizationsModal.tsx` | ✅ D182/SPEC 2H v1 |
| Categorias futuras só UI com mensagem indisponibilidade | `personalizacoes/ui/sections.ts:2-11` `available:false` | ✅ Placeholder honesto |
| Casa Personalizações segue LEGO (barrel único, fronteira) | `personalizacoes/index.ts:1-54` | ✅ `frontier.test.ts` padrão |
| Estado skills/ferramentas projetado do servidor (não UI) | `personalizacoes/server/ferramentas.ts:41-71` | ✅ Fonte única |
| Symlink recusado na descoberta (lição K1) | `personalizacoes/server/skills.ts:142` | ✅ `entrada.isSymbolicLink()` |
| Tamanho arquivo limitado antes de ler (256KB) | `personalizacoes/server/skills.ts:158-160` | ✅ `LIMITE_ARQUIVO_SKILL_BYTES` |
| Nome skill vira `/comando` (regex valida) | `personalizacoes/contract.ts:42-45` | ✅ `PADRAO_NOME_SKILL` |
| Projeto vence usuário na invocação | `personalizacoes/server/skills.ts:225-226` | ✅ `resolverInvocacao` |

---

## 9. Comparação de Referências — Tabela Síntese

| Capacidade | VS Code Agents Window | OpenClaude | OpenCode | Qwen Code | DeepSeek Harness | **Agent Window (Atual)** | **Agent Window (Alvo E1–E6)** |
|---|---|---|---|---|---|---|---|
| **Skills** | Prompt files + extensions | `loadSkillsDir`, `SkillTool` | N/A | N/A | N/A | **SKILL.md completo v1** | Estender + Instruções + Agentes |
| **Instruções** | `.instructions.md` | N/A | N/A | N/A | N/A | **Ausente** | Auto-inject por escopo |
| **Agentes** | Agent Host (AHP) | N/A | Sub-sessões | N/A | N/A | **Ausente** | Composição prompt+skills+tools |
| **Hooks** | Extension Host events | N/A | N/A | N/A | N/A | **Ausente** | Registro evento + execução supervisionada |
| **MCP** | Extension Host MCP | `mcpSkills.ts` | N/A | N/A | N/A | **Ausente** | Cliente stdio próprio |
| **Plugins** | VSIX + Extension Host | `pluginIdentifier.ts` | N/A | N/A | N/A | **Ausente** | WASM/Worker sandbox |
| **Descoberta** | Marketplace + workspace | Disco + catálogo | Projeto `.opencode` | N/A | Disco + sandbox | **Disco (skills)** | Multi-fonte + referência externa |
| **Instalação** | VSIX install | Copia skills | N/A | N/A | N/A | **Criação local** | Atômica, importação, catálogo |
| **Autorização** | Per-tool + workspace | `permissions/` + doomLoop | Server-side auth | N/A | Sandbox policy | **Ferramentas arquivo** | Centralizada p/ todos recursos |
| **Isolamento** | Processo separado (AHP) | Mesmo processo | Mesmo processo | N/A | Sandbox fs | **Mesmo processo** | Subprocesso supervisionado p/ hooks/MCP/plugins |

---

## 10. Recomendações Arquiteturais Finais

### 10.1 Princípios Norteadores (Já Decididos, Reafirmar)
- **Monolito Modular** — Bairro 5 Extensões nasce como casas (`skills`, `instructions`, `agents`, `hooks`, `mcp`, `plugins`) com porta única
- **Casa Personalizações é a base** — estender seu contrato/server/UI, não criar paralela
- **Processo único** — subprocessos supervisionados apenas para hooks/MCP/plugins (executor one-shot padrão Fatia 13)
- **Offline-first** — descoberta/instalação/descoberta funcionam sem rede; catálogo remoto é opcional
- **Segurança por padrão** — autorização central, não transitividade, revogação imediata, segredos fora de logs

### 10.2 Estrutura de Pastas Alvo (Pós-E1)

```
src/bairros/
  5-extensoes/casas/
    extensibilidade/      # E1: contrato unificado, estado, autorização, inventário, catálogo
    skills/               # E3: já existe em 2-inteligencia → mover para 5-extensoes na fatia que mexer
    instrucoes/           # E3: nova casa
    agentes/              # E3: nova casa
    hooks/                # E5: nova casa
    mcp/                  # E4: nova casa (bairro 3-ponte ou 5-extensoes? → 3-ponte faz sentido)
    plugins/              # E5: nova casa
```

> **Nota:** `personalizacoes` hoje está em `2-inteligencia` por decisão histórica (Fatia 14). Quando o Bairro 5 abrir de verdade, **migrar para `5-extensoes/casas/skills`** seguindo regra "casa muda de endereço quando a fatia mexer nela" (D69).

### 10.3 Sequência de Implementação (Confirmada)

1. **E1** — Casa `extensibilidade` (contrato, estado, autorização, inventário, catálogo base)
2. **E2** — Descoberta multi-fonte (adaptadores) + UI de descoberta/importação
3. **E3** — Instruções (auto-inject) + Agentes (composição) — **baixo risco, reusa muito**
4. **E4** — MCP Client (stdio) + prova controlada — **independente, risco médio**
5. **E5** — Hooks + Plugins (runtime WASM/Worker) — **maior risco, por último**
6. **E6** — Catálogos + UI final + Open VSX (condicional)

---

## 11. Conclusão e Próximos Passos

### O que está PRONTO (Não Reimplementar)
- ✅ Descoberta/criação/liga-desliga de **Skills** (`SKILL.md`)
- ✅ Injeção via `/nome` no Agent Loop com precedência projeto/usuário
- ✅ Filtro de ferramentas anunciadas ao modelo (`ferramentasPermitidas`)
- ✅ Instrução de Produto injetada no campo nativo por protocolo
- ✅ Estado persistido atômico (`personalizacoes.json`)
- ✅ UI Personalizações v1 (modal, 3 seções, navegação, cards overview)
- ✅ Arquitetura LEGO + fronteira + testes de contrato

### O que PRECISA SER DESENVOLVIDO (E1–E6)
- ❌ Inventário unificado + Autorização central (E1)
- ❌ Descoberta multi-fonte + Importação vs Referência (E2)
- ❌ Instruções (auto-inject) + Agentes (composição) (E3)
- ❌ Cliente MCP + Ciclo de vida + Autorização por ferramenta (E4)
- ❌ Hooks (eventos) + Plugins (runtime sandbox) (E5)
- ❌ Catálogos + Atualização + UI completa + Open VSX condicional (E6)

### Próxima Ação Requerida
**Aprovação deste relatório E0** → **Especificação definitiva E1** (1 página: objetivo, arquivos, critérios testáveis, o que NÃO fazer) → **Implementação E1** com homologação humana → E2 → E3 → E4 → E5 → E6.

---

## 12. Classificação de Afirmações (Para Rastreabilidade)

| Tipo | Marcador | Exemplos neste Relatório |
|---|---|---|
| **Fato Verificado** | ✅ | Código lido, testes existem, comportamento confirmado |
| **Parcial / Placeholder** | ⚠️ | UI existe mas sem backend; navegação categorias futuras |
| **Ausente / Não Implementado** | ❌ | Nenhum código além de declaração visual |
| **Hipótese / Recomendação** | 💡 | Contratos candidatos, ordem microfatias, runtime plugins |
| **Decisão Pendente** | ❓ | Formato Agentes, Runtime Plugins, Catálogo Open VSX |

---

**Fim do Relatório de Investigação E0**  
**Aguardando aprovação para prosseguir à especificação definitiva E1.**