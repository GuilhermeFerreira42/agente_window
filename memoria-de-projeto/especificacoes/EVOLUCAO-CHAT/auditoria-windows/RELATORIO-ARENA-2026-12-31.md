# Relatório de execução — Auditoria Windows (Agente Window) — 2026-12-31

Consolida o que a Arena executou na candidata `candidato/entrada-chats-interface`
do repositório `GuilhermeFerreira42/agente_window`, em resposta à
[Auditoria Windows](README.md). **Não substitui a homologação no Windows pelo
proprietário.** A comparação pixel a pixel com as referências originais não foi
reexecutada nesta rodada; onde não há prova, o estado registrado é
NÃO VERIFICADO — nunca aprovado por aproximação.

- **Público:** proprietário da candidata (revisão no Windows, Node 26.13.0).
- **Como citar:** anote o estado por cenário no README da auditoria após
  conferir cada commit no Windows.
- **Dados:** todos os cenários usaram dados descartáveis equivalentes (stub SSE,
  perfil/tmp, sessões sintéticas). Nenhum efeito em dados reais do proprietário.

## 1. Linha de trabalho e SHAs publicados

Branch: `candidato/entrada-chats-interface` (candidata; **não** integrar em
`arena`/`main` sem aceite do proprietário). Base d15cd45.

| SHA | Conteúdo |
|---|---|
| `525ff3b` | S01–S06: faixa da sessão em fluxo com divisor ponta a ponta |
| `4b899a3` | L02: paralelos são filhos — o chat principal não se repete na árvore |
| `9777a54` | P01: painel expansível de perguntas com salto e destaque |
| `19d7ce4` | P02: cartão informativo no hover da linha de sessão (à direita) |
| `ba21d62` | P03/P04: painel unificado de modos e permissões (um painel, duas seções) |
| `58b525c` | L05/C09/L02: agrupar por repositório, duração medida na síntese, expander sem filhos |
| `d67e5b4` | C08/C10/C11: densidade de turno, duração medida por passo, paridade nos três modos |
| `c6206a8` | C12/C13: testes de verificação do rodapé de ações e da resposta formatada |

Capturas comparáveis (Playwright, viewport 1864×959, build de produção sobre
stub SSE): `/home/user/retomada-visual-ciclo4/{antes,depois}/` — 15 estados
`depois-*` (manifesto `manifesto-depois.json`: 4 passos, **0 falhas**, 0 erros
de página) e 10 estados `antes-*`.

## 2. Verificação executada nesta rodada

| Comando / suíte | Resultado |
|---|---|
| `npx vitest run ChatPanel.test.tsx SessionSidebar.test.tsx layoutDensity.test.ts` | verde em cada commit; final **SessionSidebar 14 · ChatPanel 16 · layoutDensity 12** |
| `npx tsc -b --force` | 0 erros |
| `npm run build` | verde (vite + backend 178ms) |
| e2e `especificacao_chats.spec.ts` (perfil descartável, Chromium do sistema) | "Cria chat…" ✓ 5.7s; "Histórico longo…" ✓ 2.1s |
| Captura `capturar.cjs … depois depois` | 4 passos, 0 falha(s), "erros de página — nenhum" |

Observação: a suíte completa do projeto não foi reexecutada nesta rodada (o
foco foi o escopo da auditoria). As suítes citadas cobrem os contratos tocados.
Os avisos de `act(...)` em ChatInput continuam conhecidos e registrados.

## 3. Cenários — estado por cenário

Legenda: **ENTREGUE** = implementado e verificado (teste/captura) nesta ou
rodada anterior · **ENTREGUE — PARCIAL** = implementado, com limitações
declaradas · **NÃO VERIFICADO** = sem prova suficiente nesta rodada ·
**BLOQUEADO** = falta dado/decisão que o proprietário precisa dar ·
**NÃO APLICÁVEL/FORA DE ESCOPO** = depende de capacidade ausente.

### Faixa da sessão e painel de perguntas (S01–S06, P01–P04)
- S01–S06 — faixa com pergunta do trecho, anexos, pontos de navegação, salto e
  divisor — **ENTREGUE** (commits 525ff3b…ba21d62; captura antes/depois 01–06;
  suíte `especificacao_chats` "Histórico longo…" ✓).
- P01 — painel expansível de perguntas (lista, contador, truncagem, Esc,
  salto para a pergunta + destaque) — **ENTREGUE** (9777a54; depois-04b).
- P02 — cartão informativo no hover da linha de sessão, à direita —
  **ENTREGUE** (19d7ce4; depois-11).
- P03 — um painel, duas seções, resumo da fechada — **ENTREGUE** (ba21d62;
  depois-08/09). Decisão preservada: mesmo conjunto de opções; apenas
  condensação de layout/affordance. Esc fecha e devolve o foco ao gatilho.
- P04 — sobreposição 180/320px + Esc deixando o menu visível — **ENTREGUE**
  (mesmo commit; Esc fecha e para a propagação; fora-de-clique fecha;
  seta/Home/End com wrap).

### Conversa e navegação (C01–C14)
- C01 (título + menu de ações no topo) — **ENTREGUE — PARCIAL**: acesso ao
  menu existe; a correspondência linha a linha com os atalhos permanentes do
  original **não foi reverificada pixel a pixel** — registrar NÃO VERIFICADO no
  aceite final até comparação no Windows.
- C02 (guia ativa ponta a ponta, métricas da guia) — **ENTREGUE** (d1079d3 +
  faixa ponta a ponta; depois-12; `layoutDensity` trava `height: 35px` e
  `max-width` da guia).
- C03 (estado vazio do chat paralelo) — **ENTREGUE — PARCIAL**: guia paralela
  abre com campo e dica; confirmar com o proprietário que a dica cobre
  "projeto" como no original — **NÃO VERIFICADO** campo a campo.
- C04 (menu da conversa; Múltiplos/Único; Compacto/Detalhado/Conversa; setas,
  Esc, persistência) — **ENTREGUE — PARCIAL**: opções expostas planas (o
  original usa submenus). Teclado + persistência cobertos pelos testes
  existentes; refatoração para submenus fica como decisão do proprietário.
- C05 (ações da sessão no menu: não lida, concluir, fixar, copiar link,
  renomear, abrir em janela, continuar em outro ambiente) — **ENTREGUE —
  PARCIAL**: há equivalentes no menu lateral e no menu de contexto; "abrir em
  janela"/"continuar em outro ambiente" não têm destino real no produto e por
  isso **não foram criados** (regra "não criar ações sem destino"). Lista
  completa do original não conferida — pedir conferência no Windows.
- C06 (faixa de perguntas com prévia e contador) — **ENTREGUE** (P01; depois-
  02/03/04).
- C07 (voltar ao fim; acompanhar novas respostas sem roubar leitura) —
  **ENTREGUE** (botão "Ir para o fim" fora do fim; captura depois-06;
  comportamento de não-roubar-leitura preservado pelo autoscroll existente).
- C08 (pergunta à direita, resposta em fluxo; rever altura, espaçamento entre
  turnos, largura da coluna) — **ENTREGUE**: cabeçalho de turno 20→18px,
  margem 8→4px preservando a coluna centrada (`--session-view-centered-content-max-width`)
  e o tema (d67e5b4; depois-01/10). Visão "avatar + nome" exige decisão de
  produto para remover texto de identidade — não alterado.
- C09 (recolher atividade → uma linha com quantidade e duração quando
  disponível) — **ENTREGUE**: duração = medicação real no cliente
  (`inicioEm/fimEm` no cartão, gravados em `onTool`/`onToolResult`,
  persistidos pela projeção como números simples). Grupo mostra `em Xs` só se
  **todos** os cartões foram medidos; senão omite (C10). Evidência:
  depois-10 ("Concluiu 3 etapas em 33s/48s"); testes ChatPanel 16.
- C10 (expandir atividade; sequência, conectores, ícones, rótulos curtos;
  não inventar) — **ENTREGUE**: checagem por passo com a mesma medição
  (`2s`, `13s`, `15s`); erro intercalado continua cartão próprio ("Não
  executou") e nunca vira resumo silencioso; prévia de `excluir` mantém aviso
  de lixeira; conteúdo de ok de `executar` permanece "Conteúdo disponível
  somente durante a execução." (projeção honesta, herdada da C-3a).
  Trilho/conectores: `border-left` com token do tema já existia; mantido.
- C11 (alternar apresentação; mesmos eventos nos três modos; erro,
  interrupção, aprovação, saída longa) — **ENTREGUE**: teste de paridade
  fixa erro + aprovação decidível nos três modos (compacto/detalhado/conversa);
  executado (ChatPanel 16 ✓). **NÃO VERIFICADO**: comparação lado a lado do
  mesmo turno com saída longa real (exige execução ao vivo no Windows).
- C12 (hover na resposta → ações; quais ficam fixas; foco e teclado;
  distância e posição da hora) — **ENTREGUE** (verificação + testes novos em
  `layoutDensity.test.ts`): rodapé revela por `hover`, por
  `focus-within` e **sempre** na última resposta (`.is-response:last-child`);
  hora à direita em `tabular-nums`. Nenhuma ação nova foi "fixada" sem
  contraparte no original — a escolha atual está registrada.
- C13 (resposta formatada; links, código, listas, blocos) — **ENTREGUE —
  PARCIAL**: `pre` rola (`overflow: auto`), `a` usa o par de tokens
  link/ativo, tabela com `border-collapse: separate`, citação com a borda do
  tema; bloco de código tem cópia com reveal por hover/focus. **NÃO
  VERIFICADO**: comparação com texto idêntico ao do original — pendente no
  Windows.
- C14 (fechar última guia → voltar pela lateral; rascunho, histórico, seleção,
  ausência de tela bloqueante) — **ENTREGUE**: coberto pelo e2e
  `especificacao_chats.spec.ts` (perfil e dados descartáveis): fechar as duas
  guias, estado vazio sem tela bloqueante, reabrir pela linha, rascunho
  restaurado após reload, seleção e histórico intactos. ✓ (passa nesta
  rodada; seletor de reabertura ajustado ao contrato L02.)

### Lateral (L01–L13)
- L01 (grupos e estados; manter Nova sessão e Personalizações; fora Automações) —
  **ENTREGUE — PARCIAL**: lista exclui `automation` por contrato; grupos por
  data/workspace; recuos/contagens retrabalhados (0a3a762, 55bb11b, 13fd27c).
  Revisão final de altura/guias no Windows.
- L02 (expandir sessão; principal não se repete; paralelos filhos) — **ENTREGUE**
  (4b899a3) + correção desta rodada: expander da linha só com paralelos
  (58b525c). e2e alinhado ao contrato (reabrir = clique na linha).
- L03 (hover: criação de chat + ações contextuais; original com + e marca de
  conclusão) — **ENTREGUE — PARCIAL**: hover revela +/fixar/arquivar/renomear/
  excluir; alvo de 20px; foco visível; exclusão permanece (decisão visual
  herdada, registrada). "Marca de conclusão" do original não conferida —
  **NÃO VERIFICADO**.
- L04 (ordem: criação/atualização) — **ENTREGUE** (menu "Ordem manual / por
  criação / por atualização").
- L05 (agrupar: tempo, workspace **ou repositório**) — **ENTREGUE** (58b525c):
  nova opção **Agrupar por repositório**. Identidade = `workspacePath` (repoRoot
  git gravado na criação do workspace; worktrees do mesmo repo compartilham o
  repoRoot). Rótulo = basename; homônimos desambiguados pelo caminho completo;
  sessões chat (sem raiz) caem em **Sem repositório**; ícone GitBranch; aria com
  a raiz. Grupos de repositório mantêm `repo:<root>` mesmo sob projeção de
  contextos. Limitação registrada: catálogo **não tem URL remota** — clones
  distintos do mesmo repositório formam grupos próprios; pastas não-git são
  agrupadas pela pasta registrada.
- L06 (mostrar recentes/todas/concluídas; automações fora) — **ENTREGUE —
  PARCIAL**: filtro Leitura (Todas/Não lidas/Lidas) existente; recorte
  "recentes"/"concluídas" **não** equivalente ao original;
  `automation` segue excluída. Pendente decisão de produto.
- L07 (filtrar ambiente computador/nuvem) — **BLOQUEADO**: sem execução
  remota comprovada no produto. Nada simulado.
- L08 (filtrar origem da sessão) — **BLOQUEADO**: exige metadado de origem
  inexistente; `workspacePath` não substitui origem. Nada inventado.
- L09 (filtrar motor/harness) — **ENTREGUE — PARCIAL/NÃO EQUIVALENTE**: filtro
  local por provedor existe e tem outra finalidade; não rotulado como
  equivalente ao "harness" do original.
- L10 (sessões externas, janela de tempo) — **BLOQUEADO/NÃO APLICÁVEL**:
  depende de existência de sessões externas.
- L11 (mais ações: vista compacta, recolher grupos, ambientes, worktrees) —
  **ENTREGUE — PARCIAL**: "Recolher todos os grupos" existe no menu de
  opções; **vista compacta não implementada**; gestão remota/worktrees e
  limpeza exigem decisão independente do proprietário (não executadas).
- L12 (busca: campo, fechar, vazio, sem correspondência, Esc, teclado) —
  **ENTREGUE**: busca com Esc devolve foco ao botão; e2e filtra
  "sem sessão correspondente" mantendo a ativa visível; seleção por teclado
  existente nas linhas.
- L13 (clique direito em sessão/filho) — **ENTREGUE — PARCIAL**: menus de
  contexto distintos por alvo existem; lista completa e atalhos iguais aos do
  original **não conferidos** (sem sessão "ao vivo" no Windows original para
  comparação).

### Compositor (E01–E06)
- E01 (modo Interativo/Plano/Autopilot vs Agente/Editar/Perguntar/Planejar) —
  **BLOQUEADO/decisão do proprietário**: contratos próprios; nada renomeado.
- E02 (permissões manual/assistida-recomendada/permitir tudo/configuração;
  preservar confirmações) — **ENTREGUE — PARCIAL**: painel unificado P03/P04
  preserva o conjunto de opções e as confirmações existentes; **Assistida
  exige avaliação real de risco** — assistida não foi ativada nem simulada;
  nenhuma opção de risco foi substituída por "Permitir tudo".
- E03 (isolamento de terminal; exclusão automática ≠ isolamento) — **ENTREGUE
  — PARCIAL**: exclusão automática local preservada com o mesmo significado;
  **isolamento de terminal não ativado nem simulado**; verificação do link de
  ajuda e do rótulo exato — **NÃO VERIFICADO**.
- E04 (+ pesquisa: agente, arquivos, pasta, sessão, issue, PR) — **ENTREGUE —
  PARCIAL**: + existente com fontes suportadas (@-mention, anexos, etc.);
  inventário completo das fontes do original (issue/PR) **não implementado**
  por falta de integração — nenhuma fonte falsa criada.
- E05 (modelo: grupos, busca, detalhes, foco, seleção) — **ENTREGUE —
  PARCIAL**: lista pesquisável existe; painel de detalhes/navegação vs piloto
  anterior **NÃO VERIFICADO**.
- E06 (barra inferior; contexto, modelo, voz, envio; alvos e agrupamento) —
  **ENTREGUE — PARCIAL**: ordenação/alinhamento revistos nesta rodada foram
  limitados ao que os testes travam; **gravação/envio de voz não executados**;
  comparação fina = **NÃO VERIFICADO**.

## 4. Decisões e limitações (declaradas)
- **Duração (C09/C10):** só quando medida no cliente ou persistida de uma
  medição anterior. Nada inferido por heurística; histórico anterior a este
  recurso simplesmente não exibe duração.
- **Repositório (L05):** sem URL remota no catálogo; agrupamento por
  `workspacePath` (repoRoot). Homônimos desambiguados; "Sem repositório" para
  chats. Se o proprietário quiser identidade remota (fetch/parse de `origin`),
  é trabalho novo e não foi feito.
- **Projeção de persistência (herdada):** cartões de `executar` com status ok
  persistem alvo/Resumo como "Comando"/"Conteúdo disponível somente durante a
  execução." — intencional desde a C-3a; a duração agora atravessa a projeção
  (números simples, sem conteúdo sensível).
- **Esc/áreas de clique/foco:** Esc fecha os painéis com retorno de foco
  (P03/P04); menus contextuais param a propagação; ausência de vazamento para
  a árvore.
- **Ações sem destino não foram criadas** (C05, E04). **Nada foi simulado**
  (E03 isolamento; E02 assistida).
- **Réplica × réplica não é paridade com o original** — este relatório não
  alega paridade pixel a pixel em nenhum cenário.

## 5. Pendências conhecidas (pós-rodada)
1. Homologação no Windows pelo proprietário (aceite, integração em
   `arena`/`main`, comparação visual com as referências).
2. C03 (campo/dica do paralelo), C05 (lista do menu), C12/C13 (comparação com
   texto idêntico), C11 (saída longa ao vivo), E06 (barra/voz) — verificações
   que exigem o Windows e o original lado a lado.
3. Menus em submenus (C04) e vista compacta (L11) — decisões de produto.
4. Metadados de origem/motor (L08/L09) e execução remota (L07) — fora do
   produto hoje.
5. `e2e/especificacao_chats.spec.ts` "Cria chat…" roda completo em ~6s mas o
   tempo total do spec com os outros 2 testes excedeu o timeout de 180s nesta
   máquina — registrar para execução fracionada (`-g`) no Windows.
6. Avisos de `act(...)` em ChatInput em testes — conhecidos; sem novos.

## 6. Como conferir
```sh
cd platform/apps/workbench-v2
node ../../node_modules/vitest/vitest.mjs run src/__tests__/ChatPanel.test.tsx \
  src/__tests__/SessionSidebar.test.tsx src/__tests__/layoutDensity.test.ts \
  --minWorkers=1 --maxWorkers=1
# esperado (30/12 + esta rodada): SessionSidebar 14+, ChatPanel 16, layoutDensity 12
npx tsc -b --force && npm run build
```

---
*Produzido em 2026-12-31 (UTC). Estados NÃO VERIFICADO aguardam prova no
Windows; não interpretar ausência de falha como homologação.*
