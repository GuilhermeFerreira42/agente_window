---
name: mapa-arquitetura-visual
description: Gera um mapa arquitetural interativo (HTML único offline com árvore expansível em 3 níveis — vocabulário definido pelo projeto via _meta.vocabulario — + vista 3D + vista 2D + painel de detalhes + busca) a partir da análise de um codebase. Funciona para qualquer linguagem e arquitetura. Use para visualizar componentes, contratos públicos, dependências verificadas, fluxos de dados e dívidas concentradas no arquivo principal.
---

# Mapa de Arquitetura Visual

> ⚠️ **AVISO CRÍTICO — LEIA ANTES DE CONTINUAR**
>
> Esta skill é **agnóstica a ambiente**. Ela **não assume**:
> - que o código vem em TXT, ZIP, pasta ou repo
> - que o agente tem Python, Node.js, Playwright, `/mnt/data`, ou qualquer ferramenta específica
> - que o agente consegue ler arquivos soltos, executar scripts, ou instalar dependências
>
> Antes de qualquer coisa, o agente **pergunta** ao usuário (ou lê a declaração inicial) **onde está o código, em qual formato, e o que o agente pode fazer neste ambiente**.
>
> Se o agente não consegue acessar o código no modo declarado, ele **PARA, avisa, e pede outro modo**. Ele **NÃO** finge que leu, **NÃO** finge que gerou ZIP, **NÃO** inventa inventário.
>
> Esta skill **existe para evitar exatamente esse tipo de falsificação**.

## ⚠️ NÃO COPIE O EXEMPLO — ELE É FICTÍCIO

O arquivo `examples/exemplo_ficticio.json` existe apenas para mostrar o FORMATO do inventário.
Ele NÃO contém dados de nenhum projeto real.

**PROIBIDO:**
- Copiar o conteúdo do exemplo e entregar como inventário do seu projeto
- Reutilizar bairros, casas, módulos ou relações do exemplo
- Usar o vocabulário do exemplo (Domínio/Serviço/Endpoint) se não for o vocabulário do projeto que você está analisando

**OBRIGATÓRIO:**
- Sempre produzir um inventário NOVO a partir do codebase que você está analisando
- Usar o vocabulário que faz sentido para o projeto (não o do exemplo)
- Se o projeto não tem "bairros", use o vocabulário que ele usa (camadas, módulos, serviços, etc.)

## Finalidade e alcance

Transforma a análise de um codebase em um **mapa arquitetural interativo** — um único arquivo HTML que abre no navegador com `file://`, sem dependências externas (sem CDN, sem rede, sem bibliotecas).

O mapa combina:

- **Árvore expansível iterativa** (modo principal): clique num bairro → abre as casas; clique numa casa → abre os módulos; clique de novo → fecha. Um nível por vez, sem mostrar tudo de uma vez.
- **Vista 3D navegável**: cena espacial com bairros/casas/módulos posicionados em 3D, órbita com drag, zoom com roda, setas direcionais de fluxo.
- **Vista 2D plana**: hierarquia legível em SVG, com setas e rótulos.
- **Painel de detalhes**: ao selecionar um nó, mostra caminho, responsabilidade, contratos públicos, módulos, relações com evidência.
- **Busca**: filtro por nome/caminho/contrato, com dropdown de resultados clicáveis.

A skill **não é autorização para modificar arquivos, instalar dependências, executar testes com efeitos colaterais ou publicar**. Cada uso precisa de autorização explícita do responsável pelo projeto.

O mapa gerado é **somente leitura** — observação e comunicação. Não altera o codebase analisado.

## Quando usar

- Após terminar uma fatia de desenvolvimento, para documentar visualmente o estado atual
- Ao receber um codebase desconhecido e precisar entendê-lo rapidamente
- Para apresentar arquitetura a stakeholders não-técnicos
- Para identificar dívidas técnicas concentradas no arquivo principal
- Para onboarding de novos desenvolvedores ou IAs
- Como complemento visual a uma documentação canônica escrita

## Quando NÃO usar

- Projetos com menos de ~10 arquivos (um README basta)
- Análise de segurança detalhada (use ferramentas especializadas)
- Auditoria de licenças (não é o foco)
- Substituir diagramas C4 formais (são complementares, não excludentes)
- Projetos onde o código não pode ser lido por razões de confidencialidade

---

## Como receber o código-base — Protocolo de entrada

Esta é a **primeira etapa obrigatória**. O agente não começa a inventariar nada antes de ter esta resposta.

### Passo 1 — Perguntar ao usuário

O agente pergunta (ou lê a declaração inicial se já vier no pedido):

1. **Onde está o código?** Exemplos: "anexado nesta conversa como TXT", "numa pasta no caminho X", "num repo Git no link Y", "já está aberto no seu ambiente", "vou colar partes no chat".
2. **Qual é o formato?** Exemplos: TXT do Copiador v2.0/v2.1, ZIP normal, pasta solta, repo Git clonável, fragmentos de texto colados.
3. **O que o agente pode e não pode fazer neste ambiente?** Exemplos: "pode ler arquivos", "pode rodar Python", "pode rodar Node.js", "pode instalar dependências", "não pode nada, só ler o que eu colar no chat".

### Passo 2 — Decidir o modo de operação

A skill trabalha em **4 modos**. O agente escolhe o modo conforme a declaração do usuário.

#### Modo A — Código como arquivo anexado (TXT, ZIP, MD)

**Quando usar**: o usuário anexou um arquivo no chat.

**O que o agente faz**:
- Lê o arquivo anexado diretamente
- Se for ZIP: lista conteúdo com `zipfile.ZipFile().namelist()`, lê arquivos específicos com `zipfile.ZipFile().read(caminho)` — **não extrai** tudo solto (estouraria limite de workspace em projetos grandes)
- Se for TXT do Copiador v2.0/v2.1: identifica o cabeçalho `==========================================` (42 iguais), faz parsing para identificar arquivos virtuais dentro do TXT, lê cada um como string
- Se for MD ou outro formato: lê como texto

**O que o agente NÃO faz**:
- Não assume que o arquivo está em `/mnt/data` ou qualquer caminho fixo
- Não exige que o usuário rode `Restore-To-Zip.py` — isso é só uma sugestão para projetos gigantes, se o ambiente permitir Python

**Como provar que leu de verdade**:
- Para ZIP: reporta `len(zipfile.ZipFile(...).namelist())` — número total de arquivos dentro
- Para TXT do Copiador: reporta quantos cabeçalhos de arquivo encontrou
- Para qualquer formato: cita pelo menos 5 caminhos reais que leu (ex: "li `src/modules/pedidos/index.ts`")

#### Modo B — Código como pasta / caminho

**Quando usar**: o usuário informa um caminho no filesystem.

**O que o agente faz**:
- Lista o conteúdo da pasta com `os.listdir()` ou equivalente
- Caminha pela árvore com `os.walk()` ou `pathlib.Path.rglob()`, respeitando `.gitignore` e pastas como `node_modules/`, `.git/`, `dist/`
- Lê arquivos específicos conforme a estratégia de inventário por camadas (seção abaixo)

**O que o agente NÃO faz**:
- Não copia a pasta inteira para outro lugar
- Não executa nada dentro da pasta
- Não modifica nenhum arquivo

**Como provar que leu de verdade**:
- Reporta o número total de arquivos na pasta
- Cita pelo menos 5 caminhos reais que leu

#### Modo C — Código como repo Git / link

**Quando usar**: o usuário informa uma URL de repo Git.

**O que o agente faz**:
- Se o ambiente permitir: clona o repo com `git clone --depth 1 <url>` (shallow clone, mais rápido)
- Depois segue como Modo B (pasta)

**O que o agente NÃO faz**:
- Não clona sem permissão explícita do usuário
- Não clona com `--depth` maior que 1 (desnecessário e lento)
- Não baixa branches diferentes da default

**Como provar que leu de verdade**:
- Reporta o commit hash do HEAD clonado
- Reporta o número total de arquivos
- Cita pelo menos 5 caminhos reais que leu

#### Modo D — Código já aberto no ambiente do agente / colado no chat

**Quando usar**: o usuário colou trechos de código no chat, ou o agente já tem o código carregado no seu ambiente (ex: já está num workspace com os arquivos abertos).

**O que o agente faz**:
- Identifica quais arquivos/trechos tem disponíveis
- Se são só fragmentos: **reconhece a limitação** e avisa que o inventário será parcial
- Marca como `não_verificado` tudo que não conseguiu ler no arquivo real

**O que o agente NÃO faz**:
- **NÃO finge** que tem o código inteiro quando só tem fragmentos
- **NÃO inventa** caminhos ou símbolos que não estão nos fragmentos
- **NÃO gera ZIP** se não tem os arquivos — apenas registra que o código veio colado

**Como provar que leu de verdade**:
- Lista os fragmentos/trechos que recebeu
- Cita os arquivos que conseguiu identificar a partir dos fragmentos
- Marca explicitamente como `não_verificado` tudo que não acessou

### Passo 3 — Se não consegue acessar o código, PARAR

Se o usuário declarou um modo mas o agente **não consegue executar** aquilo (ex: disse que o código está "na pasta X" mas o ambiente não tem filesystem, ou disse que está "no repo Y" mas o ambiente não tem `git`):

1. **PARAR imediatamente**
2. **Avisar o usuário**: "Você declarou que o código está em X, mas neste ambiente eu não consigo acessar X porque Y. Pode mudar o modo de entrega?"
3. **NÃO fingir** que leu
4. **NÃO gerar** inventário baseado em suposição
5. **NÃO gerar** ZIP falso
6. **Aguardar** o usuário escolher outro modo

Esta regra é **inataegociável**. A skill existe para evitar falsificação.

---

## Regras permanentes

1. **Protocolo de entrada antes de tudo.** Sempre começa perguntando/lendo a declaração de onde está o código. Nunca assume formato.

2. **Para se não consegue acessar.** Nunca finge que leu. Nunca gera ZIP falso. Nunca inventa inventário.

3. **Verdade verificável.** Cada relação declarada no inventário deve citar evidência (arquivo, símbolo, linha ou commit). Relações só em docs mas não no código devem ser marcadas como `doc_apenas`. Símbolos não verificados em `index.ts` devem ser marcados como `contrato_não_verificado`. **Nunca invente relações ou símbolos.**

4. **Um arquivo de saída.** O entregável HTML é sempre um único arquivo offline, sem dependências externas (sem CDN, sem rede). Funciona abrindo com `file://`.

5. **Vocabulário livre, estrutura fixa — e obrigatório customizar.** Os nomes dos níveis são definidos pelo inventário via `_meta.vocabulario` (defaults genéricos: Grupo/Módulo/Componente). **Sempre** customize para o vocabulário do projeto analisado (ex: Sistema/Serviço/Endpoint, Domínio/Agregado/Classe). A estrutura de dados (`bairros`, `casas`) é fixa para o HTML funcionar.

6. **Hierarquia até 5 níveis.** Padrão 3 níveis. Projetos pequenos podem ter 2. Máximo 5 — mais que isso vira bagunça visual.

7. **Cores por função, não por time.** Componente primário, banco/store, serviço externo, dívida técnica, mock/futuro. Mesma paleta em todos os mapas para consistência visual.

8. **Posições 3D calculadas no HTML.** O HTML distribui os nós automaticamente em layout circular. A IA não precisa calcular coordenadas XYZ — só decide a estrutura lógica.

9. **Validação por camadas.** Ver seção "Validação por camadas" abaixo. Nunca fingir que validou.

10. **Sem segredos no mapa.** O HTML gerado não deve conter chaves, tokens, dados pessoais ou conteúdo interno de arquivos — apenas estrutura, nomes públicos, caminhos e relações.

11. **Inventário versionável.** O JSON do inventário deve ser guardado junto com o HTML, para permitir regeneração e diffs ao longo do tempo.

12. **Iterativo, não estático.** O HTML deve abrir mostrando só os bairros. Clique num bairro → expande as casas. Clique numa casa → expande os módulos. Clique de novo → fecha. Um nível por vez. Nunca mostrar tudo de uma vez.

---

## Como inventariar projetos grandes (7.000+ arquivos) sem ler um por um

Projetos grandes têm milhares de arquivos. O agente **não pode** ler todos — estouraria o limite de leitura. Use esta estratégia **por camadas**:

### Camada 0 — Listar estrutura de pastas

Antes de ler qualquer conteúdo, liste a árvore de pastas (apenas nomes, sem conteúdo):

- Modo A (ZIP): `zipfile.ZipFile(...).namelist()` e filtra pastas únicas
- Modo B (pasta): `os.walk()` ou `pathlib.Path.rglob('*')` listando só diretórios
- Modo C (repo clonado): igual Modo B
- Modo D (fragmentos): registre quais pastas aparecem mencionadas nos fragmentos

**Custo**: 1 operação de listagem, sem ler conteúdo. Dá o "índice" do projeto.

### Camada 1 — Escolher pastas importantes para inventariar a fundo

Identifique as pastas que concentram a arquitetura. Para um projeto típico:

- `[raiz]/src/modules/` (ou `services/`, `packages/`, etc)
- `[raiz]/src/shell/`
- `[raiz]/src/server/` ou `backend/`
- `[raiz]/src/services/`
- `[raiz]/src/domain/`
- `[raiz]/docs/` (documentação canônica)
- `[raiz]/arena/` ou similar (skills, memória de projeto)
- Qualquer pasta que apareça frequentemente nas referências dos docs

### Camada 2 — Para cada pasta importante, listar arquivos (sem ler conteúdo)

Para cada pasta escolhida, liste os arquivos `.ts/.tsx/.py/.js/.go/.rs` (conforme a linguagem do projeto):

- Isso dá a **lista de módulos reais** de cada casa — ex: `pedidos/server/rotas.ts`, `pedidos/server/carrinho.ts`, etc.
- Não precisa ler o conteúdo ainda — só saber que o arquivo existe e qual o caminho

### Camada 3 — Ler só os arquivos-chave de cada casa

Para cada casa (módulo do nível 2), leia **só** estes arquivos:

1. `index.ts` (ou `__init__.py`, `index.js`, `mod.rs`, `lib.rs` — barrel equivalente)
2. `contract.ts` (se existir)
3. `README.md` (se existir — explica a responsabilidade da casa)
4. `package.json` (se for monorepo com pacotes)

Esses arquivos são pequenos (geralmente <100 linhas) e dizem exatamente:
- o que a casa **exporta publicamente** (símbolos do barrel)
- qual é a **responsabilidade** declarada da casa
- quais **dependências** a casa tem (imports no `index.ts`)

**Custo**: ~3-5 arquivos pequenos por casa. Para 20 casas, são 60-100 leituras — factível.

### Camada 4 — Marcar o que não foi verificado

Se você não conseguiu ler o `index.ts` de uma casa:

- **NÃO invente** símbolos. Deixe `contratos_publicos: []` (lista vazia).
- Marque `contrato_não_verificado: true` na casa.
- No painel de detalhes do HTML, vai aparecer "Contratos públicos: não verificado".

### Camada 5 — Mapear relações com evidência

Para cada relação entre casas (ex: "casa A importa casa B"):

1. Procure no `index.ts` da casa A por linhas como `import ... from '../B/...'`
2. Essa linha vira a `evidencia` da relação: `"index.ts:7 — import { x } from '../B/contract'"`
3. Se você **não encontrou** a linha mas a documentação diz que a relação existe → marque `tipo: "doc_apenas"`
4. Se você **não tem** nem código nem doc → **não inclua** a relação

### Camada 6 — Inventariar áreas frequentemente ignoradas

Não esqueça de:

- `docs/` (documentação canônica — fonte da verdade arquitetural)
- `arena/` ou pasta de skills/memória
- `tests/` ou `__tests__/` (mostra quais módulos têm cobertura)
- `scripts/` ou ferramentas de build/dev
- Pastas de configuração: `.github/`, `.vscode/`, `platform/`

Mesmo que não viram "casas" no mapa, registrá-las como módulos do bairro apropriado dá contexto.

---

## Como gerar o HTML

Existem **dois caminhos**, dependendo do que vem junto com a skill.

### Caminho 1 — Skill veio com `builder.py` + `template.html`

Se a pasta da skill contém:

- `builder.py`
- `template.html`
- `inventory.schema.json`

Então:

1. Produza o inventário JSON seguindo o schema
2. Rode: `python3 builder.py inventory.json mapa.html`
3. O builder valida o schema e gera o HTML
4. Pule para a seção "Validação por camadas"

**Vantagem**: o template tem 1200+ linhas de código não-trivial (matemática de câmera 3D, projeção em perspectiva, look-at target, renderização de 6 tipos de aresta com cores próprias, setas direcionais com rótulos, sistema de busca com dropdown). Reproduzir isso do zero é propenso a erro.

### Caminho 2 — Skill veio só com `SKILL.md` (sem builder, sem template)

Se a pasta da skill **não** contém `builder.py` e `template.html` (só veio o arquivo de texto da skill):

O agente gera o HTML **direto**, escrevendo o arquivo a partir do inventário JSON. Para isso, o HTML precisa conter **no mínimo** os seguintes elementos (em vanilla JS + CSS, sem CDN):

#### Estrutura obrigatória do HTML

- **Header fixo**: título do projeto, campo de busca, botões `Overview` / `Voltar um nível` / `Fechar tudo` / `Abrir tudo` / `2D` / `3D` / `Fluxo de dados`
- **Main**: área do mapa
- **Aside fixo**: painel de detalhes do nó selecionado
- **Footer fixo**: breadcrumb do nível atual (`Projeto > Domínio de Vendas > Serviço de Pedidos > server/rotas.ts`) + estatísticas

#### Modo Árvore Expansível (principal)

- Cada nó mostra: nome + quantidade de filhos, ex: `1 — Domínio de Vendas (4 serviços)` / `Pedidos (8 endpoints)`
- Clique num bairro: **só expande aquele bairro**, outros permanecem como estão (não recolhe outros automaticamente)
- Clique numa casa: **só expande aquela casa**
- Clique de novo no mesmo nó: recolhe
- Breadcrumb no topo mostra o caminho do nó atualmente selecionado
- Botão `Overview`: recolhe tudo, volta ao topo
- Botão `Voltar um nível`: seleciona o pai do nó atual
- Botão `Fechar tudo`: recolhe todos os bairros
- Botão `Abrir tudo`: expande todos os bairros e casas (cuidado em projetos grandes — pode ficar pesado)

#### Vista 3D (navegável)

- Canvas com projeção 3D real (yaw/pitch/perspectiva, NÃO Canvas 2D com rotação simples)
- Sistema de câmera com look-at point (centra no cluster ao expandir)
- Nós como esferas coloridas com labels
- Arestas com 6 tipos visuais diferentes:
  - `contains`: linha cinza fina (hierarquia)
  - `import`: linha verde-água contínua (dependência estática)
  - `wiring`: linha amarela (conexão manual no arquivo principal)
  - `http`: linha azul com seta (rota HTTP)
  - `flow`: linha tracejada laranja com seta (fluxo de dados)
  - `doc_apenas`: linha pontilhada cinza (só em docs)
- Drag para orbitar, roda para zoom
- Auto-rotação opcional (toggle)

#### Vista 2D (SVG hierárquico)

- SVG próprio, **não** o painel lateral reutilizado
- Layout em colunas por bairro, casas em linhas abaixo, módulos em grid compacto
- Mesmas arestas com mesmos tipos visuais
- Setas direcionais com marker-end SVG

#### Toggle 2D/3D

- Botões no header
- Ao trocar: **preserva** seleção atual e grupos abertos
- Não recarrega o inventário

#### Painel de detalhes (sempre visível ao selecionar)

Mostra:
- Nome do nó
- Tipo (Bairro/Casa/Módulo/Dívida)
- Caminho completo
- Responsabilidade (1 frase simples)
- Contratos públicos (badges) — ou "não verificado" se marcado
- Módulos (lista)
- Relações (lista com tipo + evidência + direção)
- Dívida técnica (se for caso)

#### Busca

- Campo no header
- Dropdown com resultados clicáveis (não é só filtro de árvore)
- Filtra por nome, caminho ou contrato

#### Self-check no console

Ao carregar, log no console:
```
✓ Mapa carregado: X bairros, Y casas, Z módulos, W relações
```

#### Sem dependências externas

- Sem CDN (sem React, sem Three.js, sem D3 de URL externa)
- Sem rede
- Sem fontes externas
- Tudo embutido no HTML

### Caminho 3 — Híbrido

Se a skill veio com `builder.py` mas o ambiente do agente **não tem Python**, o agente pode:

1. **Ler** o `template.html` direto (como texto)
2. **Substituir** manualmente os placeholders `{{PROJECT_NAME}}` e `{{INVENTORY_JSON}}` por strings reais
3. **Salvar** o resultado como HTML

Isso é equivalente a rodar o `builder.py`, mas feito à mão pelo agente.

---

## Validação por camadas

A validação é **obrigatória**, mas o método depende do ambiente. **Nunca finja que validou.**

### Camada 1 — Self-check embutido (sempre)

O HTML gerado tem um `console.log` ao carregar:
```
✓ Mapa carregado: X bairros, Y casas, Z módulos, W relações
```

Se essa mensagem não aparecer no console do navegador, há erro de JavaScript. Isso é a validação mínima — sempre possível se o agente (ou o usuário) consegue abrir o HTML num navegador qualquer.

### Camada 2 — Validação manual pelo usuário (sempre que navegador disponível)

Entregar ao usuário um **checklist de 10 cliques** para ele mesmo validar em 2 minutos:

```
[ ] 1. Abri o HTML no navegador (Chrome, Firefox, Edge — qualquer um)
[ ] 2. Console (F12) mostra "✓ Mapa carregado: X bairros, Y casas..."
[ ] 3. Vejo os bairros coloridos como nós no mapa
[ ] 4. Cliquei num bairro → ele expandiu e mostrou as casas
[ ] 5. Cliquei numa casa → ela expandiu e mostrou os módulos
[ ] 6. Cliquei no botão "Overview" → voltou ao estado inicial (só bairros)
[ ] 7. Cliquei no botão "2D" → mudou para vista 2D sem perder o que estava aberto
[ ] 8. Cliquei no botão "3D" → voltou para 3D, seleção preservada
[ ] 9. Digitei na busca → apareceu dropdown com resultados clicáveis
[ ] 10. Selecionei um módulo → painel lateral mostrou caminho, responsabilidade e relações
```

Se algum item falhar, o usuário reporta qual falhou e o agente corrige.

### Camada 3 — Playwright automatizado (se disponível)

Se o ambiente do agente tem Node.js + Playwright + Chromium instalados, rode:

```bash
node validate-optional.js mapa.html
```

O script roda 19+ testes automatizados cobrindo: carregamento sem erros, expansão de bairros, expansão de casas, detalhes preenchidos, navegação 2D/3D preservando estado, toggle de fluxo, busca, zoom, drag, reset.

**Importante**: o script `validate-optional.js` deve vir junto com a skill. Se não veio, o agente pode escrever um equivalente seguindo o padrão dos testes acima.

### Camada 4 — Verificação anti-regressão

Antes de entregar, o agente verifica (rodando comandos simples ou inspeção visual):

- HTML tem mais de 30KB (template + dados)
- HTML contém `const INVENTORY =` (marca que o inventário foi embutido)
- HTML **NÃO** contém `{{INVENTORY_JSON}}` ou `{{PROJECT_NAME}}` (placeholders não substituídos)
- HTML contém função de projeção 3D (yaw/pitch, não só rotação 2D)
- HTML contém sistema de câmera com look-at
- HTML contém marker-end SVG (setas direcionais na vista 2D)
- HTML contém self-check no console

Se algum falhar, **não entregue** — corrija antes.

### Se nada está disponível

Se o agente está num ambiente sem navegador, sem Playwright, sem nada:

1. **Entregar** o HTML + JSON + checklist manual
2. **Marcar claramente**: "Não validado neste ambiente. Por favor, abra o HTML no seu navegador e siga o checklist de 10 cliques."
3. **NÃO escrever** "validado" ou "testado" no resumo de entrega

---

## O que é obrigatório entregar

Sempre, em qualquer modo:

1. **HTML** — único arquivo offline, abre com `file://`
2. **Inventário JSON** — para versionar e regenerar depois
3. **Prova de leitura do código** — número de arquivos lidos, ou citação de 5 caminhos reais
4. **Checklist manual de validação** — 10 cliques para o usuário confirmar em 2 minutos
5. **Honestidade sobre limitações** — lista do que **NÃO** foi validado, do que **não** foi verificado no código

## O que é opcional

- **Screenshot** do mapa renderizado
- **Playwright completo** (se ambiente tem Node + Chromium)
- **ZIP restaurado** (só se aplicável ao modo de entrada — não obrigatório em Modo D)
- **Arquivo separado de validação** (se ambiente permite rodar scripts)

---

## Antipadrões PROIBIDOS

Antes de entregar, leia esta lista. Se o seu output tiver qualquer um desses traços, você fez errado:

- ❌ **Fingir que leu o código** sem ter acessado de verdade
- ❌ **Fingir que gerou ZIP completo** quando só gerou inventário
- ❌ **Inventar relações** que não estão no código nem nos docs
- ❌ **Inventar símbolos** de `index.ts` que você não leu
- ❌ **Marcar como "verificado"** algo sem citar arquivo/linha
- ❌ **Escrever HTML do zero** quando o `builder.py` está disponível
- ❌ **Usar Canvas 2D sem projeção 3D real** — precisa de yaw/pitch/perspectiva
- ❌ **Reutilizar o painel esquerdo como "vista 2D"** — vista 2D é SVG próprio
- ❌ **Inventar campos no inventário** fora do schema (ex: `modulos`, `detalhe`, `notas`)
- ❌ **Gerar HTML menor que 30KB** (template + dados mínimos = 30KB+)
- ❌ **Usar emoji nos rótulos dos nós** (🏘️ 🏠 🧩) — não é profissional
- ❌ **Usar um único tipo de aresta laranja** para todas as relações
- ❌ **Pular a validação** — sempre valide pelo menos com self-check + checklist manual
- ❌ **Deixar placeholders `{{...}}` no HTML final**
- ❌ **Entregar só o HTML sem o JSON do inventário**
- ❌ **Dizer que validou com Playwright se não validou**
- ❌ **Incluir conteúdo interno de arquivos** no mapa (caminho sim, conteúdo não)
- ❌ **Incluir chaves, tokens ou dados pessoais** no HTML

---

## Checklist final — confirme antes de entregar

```
ENTRADA
[ ] Perguntei (ou li) onde está o código, em qual formato, e o que o agente pode fazer
[ ] Identifiquei o modo (A/B/C/D) e confirmei que consigo executar
[ ] Se não consigo executar: PAREI e pedi outro modo

INVENTÁRIO
[ ] Listei a estrutura de pastas antes de ler conteúdo
[ ] Escolhi pastas importantes para inventariar a fundo
[ ] Para cada casa, listei os módulos reais (arquivos .ts/.py/etc)
[ ] Para cada casa, li index.ts/contract.ts/README.md quando disponíveis
[ ] Marquei contrato_não_verificado quando não li o barrel
[ ] Cada relação tem evidência (arquivo+linha) OU está marcada como doc_apenas
[ ] Não inventei símbolos nem relações

HTML
[ ] Gerei via builder.py se disponível, OU escrevi direto seguindo a estrutura obrigatória
[ ] HTML tem mais de 30KB
[ ] HTML não contém {{INVENTORY_JSON}} nem {{PROJECT_NAME}} (placeholders substituídos)
[ ] HTML tem árvore expansível iterativa com breadcrumb
[ ] HTML tem vista 3D com projeção real (yaw/pitch/perspectiva)
[ ] HTML tem vista 2D SVG própria (não painel reutilizado)
[ ] HTML tem 6 tipos de aresta diferenciados
[ ] HTML tem busca com dropdown
[ ] HTML tem painel de detalhes com tudo preenchido
[ ] HTML tem self-check no console
[ ] HTML não tem CDN nem dependência externa

VALIDAÇÃO
[ ] Self-check aparece no console
[ ] Entreguei checklist manual de 10 cliques
[ ] Se Playwright disponível: rodei validate-optional.js
[ ] Marquei claramente o que NÃO foi validado

ENTREGA
[ ] Entreguei HTML + JSON
[ ] Entreguei prova de leitura (nº de arquivos ou 5 caminhos reais)
[ ] Não fingi nada que não fiz
```

Se qualquer item falhar, **NÃO entregue** — corrija antes.

---

## Tipos de relação

### 6 tipos base (sempre disponíveis)

| Tipo | Quando usar | Visual no mapa |
|---|---|---|
| `contains` | Hierarquia pai→filho (bairro contém casa) | linha fina cinza |
| `import` | Dependência estática de código (import/require/use) | linha contínua verde-água |
| `wiring` | Conexão manual no arquivo principal (App.tsx, main.py) | linha amarela |
| `http` | Comunicação por rota/endpoint HTTP | linha azul com seta |
| `flow` | Fluxo de dados direcional (SSE, evento, fila) | linha tracejada laranja com seta |
| `doc_apenas` | Descrita em docs mas não confirmada no código | linha pontilhada cinza |

### Customizáveis

Projetos com mensageria (RabbitMQ/Kafka), eventos (EventBridge), filas (SQS), etc, podem declarar tipos próprios em `relacoes_customizadas`:

```json
"relacoes_customizadas": [
  {
    "tipo": "rabbitmq",
    "cor": "#FF6B6B",
    "estilo": "tracejado",
    "seta": true,
    "rotulo_padrao": "mensagem assíncrona"
  }
]
```

---

## Formato do inventário JSON

```json
{
  "_meta": {
    "titulo": "Nome do Projeto",
    "subtitulo": "subtítulo opcional",
    "raiz_codigo": "caminho/relativo",
    "vocabulario": {
      "nivel_1": "Domínio",
      "nivel_2": "Serviço",
      "nivel_3": "Endpoint",
      "projeto": "Nome do Projeto",
      "arquivo_principal": "Arquivo principal",
      "divida": "Dívida técnica"
    }
  },
  "bairros": [
    {
      "id": "b1-nome",
      "nome": "Nome do Bairro",
      "posicao": [0, 0, 0],
      "cor": "#65dbc9",
      "responsabilidade": "uma frase explicando o bairro",
      "casas": [
        {
          "id": "casa-nome",
          "nome": "Nome da Casa",
          "bairro": "b1-nome",
          "caminho": "modules/...",
          "responsabilidade": "uma frase explicando a casa",
          "contratos_publicos": ["Símbolo1", "Símbolo2"],
          "contrato_nao_verificado": false,
          "modulos_reais": ["server/rotas.ts", "server/lixeira.ts"],
          "dependencias_verificadas": [
            {"alvo": "casa-outra", "tipo": "import", "evidencia": "index.ts:7"}
          ],
          "relacoes_documentadas_apenas": []
        }
      ]
    }
  ],
  "relacoes": [
    {"origem": "casa-x", "destino": "casa-y", "tipo": "import", "evidencia": "..."}
  ],
  "fluxo_de_dados": [
    {"origem": "UI", "destino": "rota", "rotulo": "POST ...", "tipo": "HTTP"}
  ],
  "responsabilidades_concentradas": [
    {"nome": "...", "arquivo": "...", "descricao": "..."}
  ],
  "relacoes_customizadas": []
}
```

### Campos importantes

- `_meta.vocabulario`: **obrigatório customizar** para o projeto analisado. Nunca entregue o mapa com os defaults genéricos (Grupo/Módulo/Componente) nem com vocabulário de outro projeto. O builder imprime um aviso quando o vocabulário não está definido.

- `contratos_publicos`: lista de strings com os exports do barrel (`index.ts`/`__init__.py`/equivalente). **Lista vazia se não leu o barrel.**
- `contrato_nao_verificado`: booleano. `true` se não conseguiu ler o `index.ts`. Aparece como aviso no painel de detalhes.
- `modulos_reais`: lista de strings com os caminhos dos arquivos `.ts/.py/etc` dentro da casa. **Caminhos reais lidos do ZIP/filesystem, não inventados.**
- `evidencia` em `dependencias_verificadas`: **obrigatório** — arquivo:linha ou símbolo. Sem evidência, mude a relação para `relacoes_documentadas_apenas` com `tipo: "doc_apenas"`.
- `descricao` em `responsabilidades_concentradas` (NÃO `detalhe`).

### Campos PROIBIDOS

- ❌ `modulos` em nível de casa — use `contratos_publicos` OU `modulos_reais`
- ❌ `detalhe` em `responsabilidades_concentradas` — use `descricao`
- ❌ `evidencia` em nível de casa (campo solto) — evidência vai dentro de `dependencias_verificadas` ou em `relacoes`
- ❌ `notas` no fim do inventário — não há campo para notas
- ❌ `doc_apenas` booleano em nível de casa — é um tipo de relação, vai em `relacoes` com `"tipo": "doc_apenas"`

---

## Referência de arquivos da skill (quando vêm juntos)

Esta skill **pode** vir acompanhada dos seguintes arquivos na mesma pasta:

- `builder.py` — gera o HTML a partir do inventário JSON. Valida o schema.
- `template.html` — template HTML com placeholders `{{PROJECT_NAME}}` e `{{INVENTORY_JSON}}`.
- `inventory.schema.json` — schema JSON do formato do inventário.
- `validate-optional.js` — script Playwright para validação automatizada.
- `check-builder-used.py` — teste anti-regressão (verifica que o HTML foi gerado pelo builder).
- `examples/exemplo_ficticio.json` — exemplo **FICTÍCIO** de inventário JSON, apenas para mostrar o formato. **Não copie** — veja o aviso "NÃO COPIE O EXEMPLO" no topo deste arquivo.

**Se esses arquivos vierem juntos**, use-os (Caminho 1).

**Se não vierem** (só o `SKILL.md`), gere o HTML direto seguindo a estrutura obrigatória descrita em "Caminho 2" acima.

**Em qualquer caso**, a estrutura do inventário JSON e as regras de validação são as mesmas.

---

## Diferença para outras skills do conjunto

- **investigar-especificar-entregar**: metodologia geral de investigação. Esta skill **usa** essa metodologia na etapa de inventário.
- **documentacao-canonica**: organiza docs textuais. Esta skill produz um artefato visual complementar.
- **execucao-autonoma-por-fatias**: conduz entregas. Esta skill é uma entrega específica.
- **memoria-de-projeto**: mantém estado entre sessões. O inventário JSON desta skill pode ser versionado no Git como parte da memória do projeto.

---

## Passagem de contexto entre sessões

Ao terminar uma sessão que usou esta skill, registrar na memória do projeto:

- Onde está o inventário JSON (caminho)
- Quando foi gerado e contra qual versão do codebase
- Quantos bairros/casas/módulos foram mapeados
- Dívidas técnicas importantes encontradas (concentradas em qual arquivo)
- Limitações conhecidas (relações não verificadas, módulos não mapeados, contratos não verificados)
- Modo de entrada usado (A/B/C/D) e por quê

Para regenerar o mapa após mudanças no código, basta atualizar o JSON e gerar o HTML novamente — não é preciso refazer toda a análise.
