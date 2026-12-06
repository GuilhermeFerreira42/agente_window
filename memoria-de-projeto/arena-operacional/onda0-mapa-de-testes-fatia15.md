# ONDA 0 — Mapa de testes da FATIA 15 (SPEC 2I)

**Data:** 2026-11-05 · **HEAD:** `8816f67` · **Gate:** D144 (`docs/05`)
**Evidência:** `arena-operacional/evidencias/40-onda0-baseline-13-arquivos.log`

Artefato operacional. Vive fora do repositório porque vai mudar a cada onda; o
resumo canônico e as correções de número ficam em `docs/09`.

---

## 0. Correção de um número que eu mesmo publiquei

A D144 registrou **138 testes** como inventário. O número medido é **153**. A
contagem anterior somava linhas que casavam com `^\s*it(` / `^\s*test(` e perdia
casos com recuo diferente. Não é diferença de opinião, é erro de medição meu, e a
correção vai registrada em `docs/09` em vez de reescrever a D144 — registro
anterior não se reescreve.

**Baseline exata dos 13 arquivos, em HEAD `8816f67`:**

| | |
|---|---|
| Testes | **153** |
| Aprovados | 136 |
| Reprovados | **1** — `iconLabels.test.ts:80` "titlebar controls faithful with aria-label and tooltip parity" = **PEND-02, pré-existente** |
| Ignorados | 16 |
| Arquivos | 12 aprovados, 1 reprovado |
| Duração | 73,44 s (o `App.test.tsx` sozinho leva 64 s) |

Nenhum dos 153 foi tocado nesta onda. **Nenhum teste foi ignorado nesta onda** —
ver §1.

---

## 1. Política de quarentena (D79) — o que vale para todas as ondas

1. **Nenhum teste é ignorado antes da hora.** Pular um teste agora, enquanto o
   código que ele protege ainda existe, seria retirar a rede de proteção
   exatamente durante a refactoração. Isso é afrouxar asserção, e está proibido.
2. Um teste só entra em quarentena **no mesmo commit** que remove o código que ele
   protege, nunca antes.
3. Toda quarentena leva um comentário no formato
   `// QUARENTENA D79 — <o que deixou de existir> — <onda> — 2026-11-xx`
   **e** uma linha neste mapa. Apagar em silêncio está proibido.
4. Quarentena não é lixeira: cada entrada diz se o teste **morre** (o comportamento
   deixou de existir) ou **hiberna** (o comportamento volta em outra onda e o teste
   deve ser reativado).
5. Teste **repontado** não é teste reescrito do zero: a propriedade provada é a
   mesma, muda o endereço onde ela mora. Se a propriedade mudar, é teste novo, e o
   antigo entra em quarentena com registro.

---

## 2. Classificação por arquivo

Legenda: **S** sobrevive sem mudança · **R** repontar (mesma propriedade, endereço
novo) · **Q** quarentena (morre ou hiberna) · **N** não é afetado.

### 2.1 `modules/explorer-search/__tests__/editorService.test.ts` — 21 testes

O serviço de editor mora em `core/**`, que a Regra dura 2 declara intocável. Pela
decisão 1 da D144 o módulo é **reposicionado, não reescrito**, então o contrato
dele permanece e estes testes são a prova de que permaneceu.

| # | Teste | | Observação |
|---|---|---|---|
| 1–3 | abas por sessão; mesma URI foca; sessões independentes | **S** | invariante de dono por sessão — a fusão tem de preservar |
| 4–7 | preview único, substituição na posição, pin promove, pinned não duplica | **S** | |
| 8–10 | dirty marca e promove; fechar dirty é bloqueado; dirty não é substituído | **S** | é o coração do RF15-1 (editar+salvar) e do RF15-2 (não perder estado) |
| 11 | fechar a ativa ativa a MRU | **S** | |
| 12 | fechar a última emite `editor.attachCollapsed` | **R** | o EVENTO sobrevive; quem o consome muda. Hoje é o layout escondendo o anexo por `display:none` (Regra 10). Na barra única passa a alimentar a máquina de 2 estados ("tem abas / não tem"). Repontar o consumidor, não o emissor. |
| 13 | `closeAll` fecha só as limpas; com force fecha todas e recolhe | **R** | a parte "recolhe" muda de significado junto com o 12 |
| 14 | `open` com line/column emite `revealRequested` | **S** | |
| 15 | `dispose` limpa estado e para de emitir | **S** | |
| 16 | `markSaved` limpa dirty e emite `editor.saved` | **S** | RF15-1 |
| 17 | `notifyExternalChange` emite por sessão com estado dirty | **S** | |
| 18–21 | aba fixa Changes: primeira, única por sessão, `closeAll` a preserva e "o anexo NÃO recolhe", dirty devolve false | **S** com **R** pontual no 20 | o conceito de "anexo" some; a propriedade (Changes sobrevive a closeAll) fica. Só o vocabulário da asserção muda. |

**Saldo: 19 S, 2 R, 0 Q.** Este arquivo é a principal trava da Onda 2: se ele
continuar verde sem nenhuma linha alterada, o `CodeEditorPane` foi de fato
reposicionado e não reescrito.

### 2.2 `modules/explorer-search/__tests__/editorServiceDiff.test.ts` — 6 testes

Aba fixa Diff: abre não-preview, sem payload não abre, segundo open troca o
payload na mesma aba, posiciona após Changes, imune a Close All, isolada por
sessão.

**Saldo: 6 S.** Mesma lógica do 2.1 — `core/**` intocável, contrato preservado.

### 2.3 `modules/explorer-search/__tests__/editorTabs.test.tsx` — 7 testes

Renderização da tira de abas capaz (`.tab`, `.active`, preview itálico, dblclick
pina, dirty com `codicon-close-dirty`, ✕ em dirty chama `onCloseBlocked` e não
fecha, clique do meio fecha, re-renderiza por evento sem remontar) + Breadcrumbs.

**Saldo: 7 S.** É exatamente o componente que a Onda 2 move para o centro. Se
estes 7 continuarem verdes sem mudança, o movimento foi montagem (`ui/**` só
montagem, Regra 2) e não reescrita.

### 2.4 `modules/explorer-search/__tests__/attachMaximize.test.ts` — 2 testes

`AttachLayoutStore` maximizar: toggle emite `attach.maximizedChanged`, persiste
junto da largura e não altera a largura do usuário; reload restaura maximizado +
largura com teto de 1200 px.

| Teste | | Observação |
|---|---|---|
| toggle emite e persiste sem tocar na largura do usuário | **Q hiberna** | o store do anexo deixa de existir com a coluna. A propriedade "maximizar não sobrescreve a preferência de largura do usuário" é boa e deve renascer no dono novo do layout, se a barra única tiver noção de maximizado. |
| reload restaura maximizado + largura; teto 1200 px | **R** | é literalmente o RF15-4 (F5 restaura). A propriedade migra para o layout da barra única. |

**Saldo: 0 S, 1 R, 1 Q-hiberna.**

### 2.5 `__tests__/sidePane.test.ts` — 9 testes

A máquina de estados do painel, que a SPEC manda ir de **4 estados para 2**.

| Teste | | Observação |
|---|---|---|
| editor+detail quando conteúdo e aux estão visíveis | **Q morre** | o estado `editor+detail` deixa de existir |
| editor-only quando aux está escondida | **Q morre** | idem |
| detail-only quando conteúdo escondido e aux visível | **Q morre** | idem |
| closed (chat-only) quando nem conteúdo nem aux visíveis | **S** | vira um dos 2 estados ("não tem abas") |
| tab bar visível sempre que há abas, mesmo com conteúdo escondido | **S** | é a semente do outro estado ("tem abas") |
| esconde conteúdo do editor quando hidden ou sem abas | **S** | |
| centraliza o chat só quando o side pane está fechado | **R** | o conceito "side pane" some; "chat centralizado quando não há abas" fica |
| esconde o painel de detalhe transitoriamente sob aba Browser | **Q morre** | painel de detalhe é a coluna |
| protege abas gerenciadas Changes/Files de fechar em detail-only | **R** | "detail-only" some, mas a proteção de abas gerenciadas precisa continuar valendo em algum estado |

**Saldo: 3 S, 2 R, 4 Q-morre.** É o arquivo mais afetado, e é esperado: ele testa
literalmente o que a SPEC aposenta.

### 2.6 `__tests__/layoutController.test.ts` — 6 testes

| Teste | | Observação |
|---|---|---|
| desktop gerencia a aux bar; mobile a omite | **Q morre** | `shouldRenderAuxiliaryBar` deixa de existir |
| desktop apresenta a aux bar conforme o estado da sessão | **Q morre** | idem |
| desktop suprime a aux bar com múltiplas sessões visíveis | **Q morre** | idem |
| mobile NUNCA apresenta a aux bar (R-033) | **Q morre, mas ver §3** | R-033 fica sem objeto. Decisão registrada em §3. |
| mobile preserva o container ativo para o overlay de detalhes | **R** | overlay de detalhes pode sobreviver em single-pane mesmo sem coluna |
| `layoutPlatformFor` mapeia single-pane → mobile | **S** | independente da aux |

**Saldo: 1 S, 1 R, 4 Q-morre.**

### 2.7 `__tests__/dockedAuxiliaryController.test.ts` — 6 testes (R-040)

| Teste | | Observação |
|---|---|---|
| classifica abas acopladas (Changes/Files) e restauráveis | **Q morre** | o controller inteiro se aposenta |
| entrar em Detail-only mantém acopladas, captura restauráveis, descarta o resto | **Q morre** | Detail-only some |
| sem nenhuma aba acoplada não fecha nada (browser-only mantém a tab bar) | **R** | a propriedade "não fechar nada quando não há o que preservar" renasce na máquina de 2 estados |
| não toca em abas de outra sessão | **R** | invariante de isolamento por sessão — **obrigatório** replantar no dono novo |
| mostrar o editor restaura as abas capturadas preservando a ordem | **Q hiberna** | captura/restauração é mecanismo da coluna; a ordem das abas continua importando no modelo único |
| restore não duplica abas já presentes (por id) | **R** | invariantes de identidade — replantar |

**Saldo: 0 S, 3 R, 3 Q (2 morre, 1 hiberna).**
Os três **R** são invariantes que não podem se perder junto com o controller:
isolamento por sessão, não fechar o que não deve, identidade sem duplicação.

### 2.8 `__tests__/editorTabs.test.ts` — 4 testes

Seleção de aba do modelo do App: usa a aba visível pedida e cai na primeira;
ativa a vizinha da direita ao fechar a ativa do meio; cai na anterior ao fechar a
última ativa; mantém a ativa ao fechar uma inativa.

**Saldo: 4 S — e viram núcleo.** É aqui que a Onda 1 funde os modelos: estas
quatro propriedades de seleção são exatamente o que o tipo único precisa
continuar fazendo. Provável destino: absorver as semânticas de MRU do
`editorService` (teste 11 do §2.1), que hoje são duas regras de "qual aba fica
ativa depois de fechar" convivendo no app.

**Isto é um achado da Onda 0:** existem **duas** políticas de sucessão de aba
(vizinha da direita, no modelo do App; MRU, no modelo do anexo). A fusão tem de
escolher uma. Ver §3.

### 2.9 `__tests__/sessionState.test.ts` — 10 testes

Máquina de estados de sessão e **posse** de browser/editor por sessão.

**Saldo: 10 S — e viram trava da Onda 1.** Em particular:
- "enforces browser and editor ownership by session"
- "keeps Browser view and editor tab ownership bidirectional during filtering and cleanup"
- "rejects cross-session Browser links and duplicate tabs instead of allowing ambiguous ownership"
- "removes malformed cross-links when a session owns the stale tab"

O modelo fundido é definido no `06:256` como "uma superfície por tipo, **com dono:
sessão ou global**". Estes quatro testes são a especificação executável dessa
noção de dono. Nenhum deles pode ser afrouxado na fusão.

### 2.10 `__tests__/sessionsManagement.test.ts` — 9 testes

Providers, workspaces e drafts (R-001/002/003/005).

**Saldo: 9 N — falso positivo do inventário.** O arquivo entrou na varredura por
referenciar de raspão um dos símbolos, não por testar anexo ou abas. Registrar
isto importa: prova que os 153 são **limite superior**, não previsão de quebra.

### 2.11 `__tests__/coverageIntegration.test.tsx` — 5 testes (1 já ignorado)

Três de `ChatInput` (menção @, ditado com fallback, popovers com Escape, anexo de
workspace) e um de `ChatPanel` (sugestão do welcome, "+" oculto).

Mais um bloco **já em quarentena com registro**: `describe.skip('P8.2 AuxiliaryBar
— ações de checks e diff (maquete removida na 5.3)')`. É o precedente de formato
que a política §1 segue.

**Saldo: 4 N, 1 Q já registrada (herdada, não criada por esta fatia).** O bloco
herdado vira candidato a remoção definitiva na Onda 3, mantendo o registro — a
maquete que ele testava já não existe desde a 5.3, e a coluna inteira sai agora.

### 2.12 `__tests__/iconLabels.test.ts` — 6 testes (2 já ignorados, 1 já reprovado)

| Teste | | Observação |
|---|---|---|
| every icon-only button an accessible name across surfaces | **R** | enumera superfícies; a lista muda quando a coluna sai |
| titlebar controls faithful with aria-label and tooltip parity | **PEND-02** | **já reprovado antes desta fatia.** Não mexer aqui para não maquiar — ver §4 |
| hover tooltips (skip) · decorative icons aria-hidden (skip) | herdados | já ignorados antes desta fatia |
| terminal icons from lucide-react via subcomponents | **S** | Regra dura 1: terminal intocável |
| at least one title tooltip on each primary toolbar surface | **R** | "primary toolbar surfaces" muda com a barra única |

**Saldo: 1 S, 2 R, 1 PEND-02 intocada, 2 skip herdados.**

### 2.13 `__tests__/App.test.tsx` — 62 testes (49 ativos, 13 ignorados)

**Achado principal da Onda 0.** Dos 13 ignorados, **7 são testes do anexo**, e a
Fatia 15 é justamente a fatia que lhes dá destino. Eles foram postos de lado antes
desta execução; não foram postos de lado por mim, e não podem ser apagados agora.

| Teste ignorado | Destino na Fatia 15 |
|---|---|
| navega pelas tabs por teclado e cria Files, Search e Changes no menu de nova aba | **hiberna → reativar na Onda 3** (as três viram abas centrais) |
| restaura a tab ativa própria da sessão sem remover Search ou arquivos compartilhados | **hiberna → reativar na Onda 1** (é RF15-2/RF15-4) |
| abre Search no Editor com foco, filtra, conta, destaca, mostra vazio e abre arquivo | **hiberna → reativar na Onda 3** (entregável c: Busca roteada) |
| abre Branch Changes como aba do Editor, lista arquivos, seleciona o diff, preserva seleção por sessão | **hiberna → reativar na Onda 3** (entregável c: SCM roteado) |
| executa as ações de Diff por arquivo e em lote com feedback observável e isolamento por sessão | **hiberna → reativar na Onda 3** |
| audita Changes, Files e Checks da barra auxiliar com ações reais e isolamento por sessão | **morre na Onda 3** (a barra auxiliar deixa de existir) — com registro |
| mantém Branch Changes no Editor quando o layout entra em single-pane | **repontar na Onda 1** (single-pane sem coluna) |
| mostra o diff unificado full-screen na aba Detalhes em single-pane | **morre** (aba Detalhes é a coluna) — com registro |
| Toggle Details (Alt+Cmd+L) alterna o detalhe numa aba de diff | **morre** (o atalho perde o objeto) — decidir se o atalho é removido ou remapeado; ver §3 |
| anexa ao chat um arquivo arrastado da árvore do workspace | **S** — drag and drop não é da coluna |
| build the project → changes view + Merge + Abrir terminal (R-060/R-063) | **repontar** — "changes view" muda de endereço; "Abrir terminal" é Regra 1, intocável |
| a Changes pill do cabeçalho abre o diff e revela o editor (E10/R-083) | **repontar** |
| descarta a instância anterior ao trocar de sessão | fora do escopo listado acima |

Os 49 ativos: a maioria é **S** ou **N** (fluxos de sessão, chat, browser,
provedores, config, personalizações). Os que tocam anexo/coluna são
identificáveis por `Details`, `auxiliary`, `single-pane`, `Branch Changes` e
`Search no Editor`. A varredura fina dos 49 fica para a Onda 1, quando o endereço
novo já existir para repontar contra — classificar agora, sem destino para
apontar, produziria chute.

---

## 3. Decisões e perguntas que a Onda 0 levantou

A SPEC 2I está fechada (Q&A 100%), mas o inventário expôs quatro pontos que ela
não responde. Pela D140 eu decido e registro, com alternativa rejeitada.

### 3.1 Duas políticas de sucessão de aba convivem no app

Modelo do App (`domain/editorTabs.ts`, §2.8): ao fechar a aba ativa, ativa a
**vizinha da direita**, caindo na anterior. Modelo do anexo (`editorService`,
teste 11 do §2.1): ao fechar a ativa, ativa a **mais recentemente usada (MRU)**,
"como o VS Code".

**Decisão:** o modelo fundido adota **MRU**, porque (i) é o comportamento do VS
Code, que é a referência visual e funcional do produto, (ii) já está implementado e
testado no módulo que a Regra 8 manda reposicionar em vez de reescrever, e (iii) o
`editorService` é o serviço que sobrevive à fusão, enquanto `domain/editorTabs.ts`
é o que será absorvido.

**Consequência honesta:** os testes 2 e 3 do §2.8 ("ativa a vizinha da direita",
"cai na anterior") **vão reprovar de propósito** na Onda 1. Isso não é regressão, é
mudança de contrato deliberada. Eles devem ser repontados no mesmo commit, com a
D144 e esta seção citadas no comentário, para que ninguém leia a reprovação como
defeito.

**Alternativa rejeitada:** manter a vizinha-da-direita. Custo: divergir do VS Code
num comportamento que o usuário sente toda hora, e manter duas implementações de
seleção de aba depois de uma fatia cujo objetivo é justamente ter uma só.

### 3.2 R-033 fica sem objeto

R-033 exige que o mobile **nunca** apresente a aux bar. Se a aux bar deixa de
existir, a regra não tem o que proibir.

**Decisão:** em single-pane/mobile a barra única **aparece** — ela passa a ser a
única barra, e o que R-033 queria evitar (duas barras disputando uma tela
estreita) fica **impossível por construção**, que é o mesmo argumento que a SPEC
usa no entregável (e) para o caso "arquivo aberto + Provedores". A máquina de 2
estados ("tem abas / não tem") já cobre o caso: sem abas, o chat ocupa a tela.

**Alternativa rejeitada:** esconder a barra única no mobile. Custo: o mobile
perderia o acesso a Editor, Busca e SCM, que são justamente o que a Onda 3 ruteia
para a barra.

### 3.3 O atalho Alt+Cmd+L (Toggle Details) perde o objeto

**Decisão:** o atalho é **removido**, não remapeado, nesta fatia. Remapear para
"alternar a barra única" inventaria um comportamento que nenhuma SPEC pede, e a
Regra 9 proíbe iniciar fatia com dívida — criar comportamento novo não
especificado é criar dívida.

**Alternativa rejeitada:** remapear para alternar a Side Bar. Custo: colide com
atalho existente e não está na SPEC.

**Registro para o dono:** se ele quiser um atalho para a barra única, é item novo,
não ajuste da 15.

### 3.4 Onde mora o dono novo da gestão de abas

A RNF15-2 exige que a gestão saia do `App.tsx`, e a salvaguarda da D144 exige que
ela vá para um **dono novo**, não que seja apagada.

**Decisão provisória, a confirmar na Onda 1:** o dono é o **shell**
(`src/shell/`), não uma casa do Bairro 2. Motivo: gestão de abas é layout de
Workbench sem IA — é Bairro 1, e a regra de ouro diz que o **Bairro 1 funciona sem
IA**. Criar uma casa no Bairro 2 para isso faria o layout depender de inteligência,
invertendo a dependência.

**Alternativa rejeitada:** casa nova no Bairro 2. Custo: violaria a regra de ouro
do condomínio (Bairro 1 sem IA).

---

## 4. O que a Onda 0 deliberadamente NÃO fez

- **Não tocou em código de produção.** Nenhuma linha de `src/` fora de testes.
- **Não ignorou nenhum teste.** Nenhum `it.skip` novo foi criado.
- **Não repontou nada ainda.** Repontar exige que o endereço novo exista; fazer
  antes seria apontar os testes para o vazio.
- **Não mexeu em `iconLabels.test.ts:80`.** Está reprovado por PEND-02, que é
  pré-existente e delimitada. Corrigir ali dentro, no meio de uma refactoração de
  layout, misturaria duas causas e arriscaria maquiar. Fica como está, e a Onda 0
  registra que ele **já estava reprovado antes** — para que ninguém atribua a
  falha à Fatia 15.
- **Não classificou um por um os 49 testes ativos do `App.test.tsx`.** Sem o
  endereço novo para comparar, a classificação seria chute. Fica para a Onda 1.

---

## 5. Saldo consolidado

| Destino | Testes | De onde vêm |
|---|---|---|
| **S** — sobrevive sem mudança | **51** | editorService 19, editorServiceDiff 6, editorTabs.tsx 7, sidePane 3, layoutController 1, editorTabs.ts 4, sessionState 10, iconLabels 1 |
| **R** — repontar (mesma propriedade, endereço novo) | **11** | editorService 2, attachMaximize 1, sidePane 2, layoutController 1, dockedAuxiliary 3, iconLabels 2 |
| **Q morre** — o comportamento deixa de existir | **10** | sidePane 4, layoutController 4, dockedAuxiliary 2 |
| **Q hiberna** — volta em outra onda | **2** | attachMaximize 1, dockedAuxiliary 1 |
| **N** — não é afetado (falso positivo do inventário) | **13** | sessionsManagement 9, coverageIntegration 4 |
| Já **reprovado** antes desta fatia (PEND-02) | **1** | iconLabels:80 |
| Já **ignorados** antes desta fatia (herdados) | **16** | App.test.tsx 13, iconLabels 2, coverageIntegration 1 |
| `App.test.tsx` **ativos** ainda por classificar | **49** | varredura fina fica para a Onda 1 — ver §4 |
| **Total** | **153** | |

Os 16 herdados não estão sem destino: o §2.13 dá **destino provisório** para os 13
ignorados do `App.test.tsx` — 5 hibernam e reativam, 3 morrem, 3 repontam, 1
sobrevive (arrastar arquivo da árvore para o chat não é da coluna) e 1 (descartar a
instância anterior ao trocar de sessão) fica para a Onda 1.
Provisório porque reativar ou matar um teste ignorado só se decide com o endereço
novo na frente — confirmar sem ele seria chute. Os outros 3 herdados (2 do
`iconLabels`, 1 do `coverageIntegration`) não são desta fatia.

Os 49 ativos do `App.test.tsx` **não foram classificados um a um**, e o total acima
não finge que foram. Contar 153 e classificar 104 é o estado honesto desta onda.

**Leitura do saldo:** a maior parte do que existe **sobrevive**. O que morre está
concentrado em três arquivos (`sidePane`, `layoutController`,
`dockedAuxiliaryController`), que são exatamente os que testam a coluna que a SPEC
aposenta. Isto é evidência de que a fusão é reposicionamento e não demolição — que
é o que a Regra 8 exige e o que a decisão 1 da D144 prometeu.

**Travas que não podem falhar em onda nenhuma:** `editorService` (21),
`editorServiceDiff` (6), `editorTabs.test.tsx` (7), `sessionState` (10). São 44
testes que devem atravessar as quatro ondas **sem nenhuma linha alterada**, e é
isso que prova que `core/**` não foi tocado e que a noção de dono por sessão foi
preservada.

---

## 6. ONDA 1 — EXECUTADA (commits `b26544c` + `5bf3e1c`, docs `4ed3f37`)

O mapa é artefato vivo: esta seção registra o que a execução fez com a classificação
acima. Decisões e alternativas rejeitadas em `docs/05` **D145**.

### 6.1 Placar medido

| | Onda 0 (baseline) | Onda 1 | Δ |
|---|---|---|---|
| Testes | 153 | **180** | +27 |
| Aprovados | 136 | **163** | +27 |
| Reprovados | 1 (PEND-02) | **1 (PEND-02)** | 0 |
| Ignorados | 16 (herdados) | **16 (herdados)** | 0 |
| Arquivos | 13 | 13 | 0 |

Aritmética: 153 − 4 (`editorTabs.test.ts` absorvido) + 31 (`shell/abas.test.ts`) = 180.
**Zero falha nova, zero skip novo.** `App.test.tsx` 62 verdes (49 + 13 skip).
As **44 travas** atravessaram sem nenhuma linha alterada.

### 6.2 O que aconteceu com cada classificação

| Classe | Previsão | Real |
|---|---|---|
| **S** (51) | sobrevivem | ✅ 51 sobreviveram. As 44 travas + `sidePane` 9, `layoutController` 6, `dockedAuxiliary` 6, `iconLabels` 1 |
| **R** (11) | repontar | ⏳ **nenhum repontado ainda** — repontar exige o endereço novo na tela, que vem nas ondas 2 e 3 |
| **Q morre** (10) | morrer com a coluna | ⏳ adiados para a **Onda 3** (ver §6.3) |
| **Q hiberna** (2) | voltar em outra onda | ⏳ idem |
| **N** (13) | não afetados | ✅ confirmados: `sessionsManagement` 9 e `coverageIntegration` 4 verdes |
| **PEND-02** (1) | não mexer | ✅ continua a única falha, sem mascaramento |
| **herdados** (16) | destino na Onda 3 | ⏳ |
| **App ativos** (49) | classificar na Onda 1 | ✅ **classificados por medição**: todos verdes após a troca de sucessão. Nenhum assertava a política da vizinha da direita |

### 6.3 Duas correções neste mapa

**(a) A previsão do §3.1 estava errada.** Este mapa dizia que os testes 2–3 de
`editorTabs.test.ts` reprovariam **de propósito** na Onda 1. Medido: com MRU vazio o
fallback `tabs[min(idx, len-1)]` devolve os **mesmos valores** da política antiga
(`b→c`, `c→b`). O que muda é endereço e assinatura, não valor esperado. A diferença
real só aparece com histórico de uso e está travada por teste discriminante novo.
Mesma raiz do erro dos 138: **previsão de quebra se mede rodando, não se afirma lendo**.

**(b) Os 4 testes de `editorTabs.test.ts` eram "S" e o correto é "absorvidos".** A
propriedade sobrevive; o arquivo morre porque o módulo que ele testava foi removido e
as quatro propriedades estão re-provadas em `shell/abas.test.ts`. Mapeamento explícito
na mensagem de `5bf3e1c`. Manter os dois arquivos seria duplicar o mesmo contrato.

### 6.4 Mudança de conteúdo entre ondas (D145 §2)

A **máquina 4→2 saiu da Onda 1 e foi para a Onda 3**. Motivo: dois dos três inputs
dela (`editorHidden`, `auxVisible`) só existem por causa da coluna, a saída dela é
classe CSS em quatro sítios do `App.tsx`, e o guard `isTabCloseable(…, 'detail-only')`
é compartilhado por `App.tsx` e `EditorArea.tsx`. Colapsar com a coluna ainda
renderizando exigiria composição transitória por duas ondas. Os dois estados já estão
prontos e testados em `abas.ts` — a Onda 3 só liga.

### 6.5 Dívida de honestidade aberta

**RNF15-2: `App.tsx` cresceu 15 linhas nesta onda (2725 → 2740).** Não foi maquiado.
O requisito é do fim da fatia; se ao final o `App.tsx` não estiver abaixo de 2724
linhas, será registrado como **NÃO ATENDIDO**.

### 6.6 Saldo para as ondas restantes

Repontar: **11** · Quarentena (morre): **10** · Quarentena (hiberna): **2** ·
Herdados com destino na Onda 3: **16** · Travas que continuam sem linha alterada: **44**.

---

## 7. ONDA 2 — desenho levantado antes de codar (investigação, nada implementado)

**O nó.** `CodeEditorPane` (277 L, `ui/attach/`) exige três coisas que o módulo
**não expõe**: `editor: EditorService`, `sessionId` e `fs` (um `FileSystemPortLike`
com `readFile`/`readFileBinary`). O contrato público `IExplorerSearchModule`
(`contract.ts:195-219`) expõe só `explorer`, `search`, `attach: IEditorAttachApi` e
os mounts imperativos `mount`/`mountSearch`/`mountAttach`/`mountScm`. O
`EditorService` é instanciado **dentro** da fábrica (`index.ts:101`) e o `04_10 §1`
diz que "o App.tsx nunca instancia serviços internos".

**Opção A — escolhida: `mountCodeEditor(root, {sessionId, onSaveRequest})`.**
Acrescentar ao módulo um quarto mount, no mesmo padrão dos três que já existem
("Só DOM dentro de `root`"), e o centro dá o slot. É **aditivo** em `contract.ts` e
`index.ts`, que é exatamente o que a regra dura 2 permite. Mantém `EditorService` e
`fs` internos, e é montagem — não reescrita (Regra 8).
*Rejeitada — Opção B:* exportar `EditorService` e o port `fs` para o `EditorArea`
renderizar `<CodeEditorPane>` como componente React. Faria o shell depender de
interno do módulo, contrariando o `04_10 §1`, e criaria duas portas onde o módulo já
tem o padrão de slot.

**A consequência que precisa de decisão na hora de codar.** O `CodeEditorPane` é
movido pelo estado do **`EditorService`** (por sessão, por uri), enquanto a aba
`file` do centro é movida pelo estado do **App** (`editorTabs`). Montar o editor
capaz no centro significa que abrir aba de arquivo no centro tem de passar a
alimentar também o serviço do módulo — o que é, na prática, o roteamento da Onda 3.
**Risco de duplicação transitória:** entre a Onda 2 e a Onda 3 o mesmo arquivo pode
aparecer na coluna e no centro. Duas saídas possíveis, a decidir com o código na
frente: (i) fazer a Onda 2 já rotear o clique do Explorer para o centro, antecipando
parte da Onda 3; (ii) manter as duas superfícies e aceitar a duplicação por uma onda,
registrando-a. A opção (i) é mais limpa para o dono e encurta a janela em que o app
tem dois lugares para o mesmo arquivo.

**Trava da Onda 2:** `editorService` 21 + `editorServiceDiff` 6 + `editorTabs.test.tsx`
7 verdes sem nenhuma linha alterada. `core/**` continua intocável — o mount novo vive
em `index.ts` (aditivo) e em `ui/**` (só montagem).

**O que a SPEC manda (docs/06, item 2 do escopo técnico):** a aba `file` do centro
passa a renderizar o editor capaz (salvar, dirty, preview/pinned, breadcrumbs,
outline) no lugar do Monaco simples de `EditorArea.tsx` — que hoje está nas linhas
655-661, um `<Editor>` do `@monaco-editor/react` com `value={activeTab.content}` e
**nenhum caminho de salvamento**. É isso que torna RF15-1 (editar+salvar sem F5) o
critério-mãe da fatia.
