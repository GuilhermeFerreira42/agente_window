---
name: trail-context-graph
description: Skill para usar o Trail (context graph) no Agents Window. Ensina como construir o grafo, consultar símbolos, rastrear chamadas e navegar o código sem ler arquivos inteiros. Use quando precisar achar definições, chamadores, fluxos de chamada ou entender a arquitetura macro.
---

# Trail Context Graph — Skill para Arena

## O que é

O **Trail** é uma ferramenta que parseia o código TypeScript/JavaScript do projeto e constrói um **grafo de contexto**: símbolos (funções, classes, tipos) + arestas (quem chama quem, quem importa quem). O resultado fica em `~/.trail/` (local) e pode ser consultado via CLI.

**Não é IA** — é um índice estático, determinístico, que comprime ~1,9M tokens do código em ~500 tokens de mapa navegável.

---

## Instalação (uma vez por máquina)

```bash
# No Windows (PowerShell)
npm install -g @trailhq/trail-code
# ou
pnpm add -g @trailhq/trail-code

# Verifica
trail --version
```

> **Nota**: O Trail precisa de Node 18+. No Agents Window, use o runtime do projeto (`platform/.runtime/node-v26.13.0-win-x64/node.exe`).

---

## Comandos principais

| Comando | Para que serve | Exemplo |
|---------|----------------|---------|
| `trail build` | Constrói/atualiza o grafo (roda na raiz do repo) | `cd platform/apps/workbench-v2 && trail build` |
| `trail map` | Visão macro: dirs, contagens, hubs (mais referenciados) | `trail map` |
| `trail callers <símbolo>` | Quem chama o símbolo (use `--direction out` para o que ele chama) | `trail callers getDatabase` |
| `trail grep <padrão>` | Busca semântica no grafo (agrupa por símbolo) | `trail grep "session.*status"` |
| `trail skeleton <arquivo>` | API completa do arquivo em ~200 tokens | `trail skeleton src/components/ChatInput.tsx` |
| `trail ask <pergunta>` | Resposta rankeada com código inline | `trail ask "como funciona o Parar?"` |

---

## Fluxo recomendado na Arena

### 1. Início de sessão / nova feature
```bash
trail map
```
→ Mostra estrutura macro, hubs centrais (`getDatabase` 106 refs, `notify` 37 refs, etc.)

### 2. Antes de editar uma função
```bash
trail callers nomeDaFuncao
```
→ Retorna: arquivo/linha da definição + lista de quem chama + quem importa

### 3. Entender o que uma função chama
```bash
trail callers funcaoInicial --direction out
```
→ Mostra o que a função chama (call graph "out")

### 4. Buscar padrão semântico
```bash
trail grep "padrao"
```
→ Mais preciso que grep textual (entende escopo, imports, tipos)

### 5. Ver API de um arquivo
```bash
trail skeleton src/components/ChatInput.tsx
```
→ Resumo da API do arquivo em ~200 tokens

---

## Exemplo prático (Agents Window)

```bash
# Na raiz do workbench-v2
cd platform/apps/workbench-v2

# 1. Mapa geral
trail map
# → mostra: 809 arquivos, 5126 símbolos, hubs: getDatabase, PersistenceProblem, notify

# 2. Achar onde está 'isWorking' no ChatInput
trail grep "isWorking"
# → src/components/ChatInput.tsx:L270 - const isWorking = activeChat.status === 'working'

# 3. Ver quem chama 'getDatabase'
trail callers getDatabase
# → 106 chamadores em database.ts, catalogo.ts, writeIntents.ts, etc.

# 4. Ver o que 'onStop' chama (via grep + callers)
trail grep "onStop"
# → acha em ChatInput.tsx, App.tsx, testes
trail callers ChatInput
# → chamado por ChatPanel, testes
```

---

## Regras de uso

1. **Build uma vez por sessão** — roda `trail build` no começo. Leva ~30s.
2. **Rebuild após edições grandes** — se mudou assinaturas, moveu arquivos, adicionou exports: `trail build` de novo.
3. **Não versionar `.trail/`** — cada ambiente gera o seu. Adicione `.trail/` no `.gitignore`.
4. **Tokens** — o `trail map` gasta ~500 tokens vs ler 867 arquivos (~1,9M tokens).

---

## .gitignore (já configurado)

```gitignore
# Trail context graph (local build only — each environment regenerates)
.trail/
```

---

## Scripts auxiliares (pasta `scripts/trail/`)

| Script | Função |
|--------|--------|
| `trail-build.ps1` | Build com runtime correto do projeto |
| `trail-find.ps1 <symbol>` | Wrapper para `trail callers` |
| `trail-map.ps1` | Wrapper para `trail map` |

> Veja a pasta `memoria-de-projeto/scripts/trail/` para os arquivos prontos.

---

## Integração com a Arena

Quando a Arena abrir este repo:
1. Lê esta skill (`SKILL(trail-context-graph).md`)
2. Vê que tem Trail configurado
3. Pode pedir pro usuário rodar `trail build` ou rodar ela mesma (se tiver shell)
4. Usa `trail callers/grep/skeleton/map` para navegar o código sem ler arquivos inteiros

---

## Limitações

- **Não substitui leitura** de lógica complexa, tipos, fluxo de dados
- **Índice estático** — não sabe contexto de negócio, decisões de arquitetura
- **Precisa rebuild** após mudanças significativas
- **Só TypeScript/JavaScript** — não parseia Python, Rust, etc.

---

## Referência rápida (cola na memória)

```
trail build                    # constrói grafo (~30s)
trail map                      # visão macro + hubs
trail callers X                # quem chama X
trail callers X --direction out # o que X chama
trail grep "regex"             # busca semântica
trail skeleton arquivo.tsx     # API do arquivo
trail ask "pergunta"           # resposta com código
.trail/ no .gitignore
```