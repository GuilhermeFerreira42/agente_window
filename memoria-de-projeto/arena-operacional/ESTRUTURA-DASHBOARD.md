# Estrutura mínima do dashboard operacional — Fatia 15

Este arquivo define **o que o painel precisa ter** para ser considerado válido, e
**quando ele se atualiza sozinho**. Ele é normativo: o verificador
(`verifica-dashboard.js`) recusa o painel que não cumprir.

Criado em 2026-11-06 (D169) a pedido do dono: *"inclua critérios de atualização
automática e defina a estrutura mínima do dashboard"*.

---

## 1. Arquivos e a responsabilidade de cada um

| Arquivo | Papel | Fonte de verdade? |
|---|---|---|
| `status.json` | dados operacionais (requisitos, gates, defeitos, ondas, decisões) | **sim**, para o painel |
| `dashboard.html` | painel; lê `status.json` por HTTP a cada 10 s | não — é visualização |
| `gera-fotografia.js` | gera `painel-foto-<data>.html` a partir dos dois acima | não |
| `painel-foto-<data>.html` | cópia estática com os dados embutidos, para o visualizador sem rede | não |
| `verifica-dashboard.js` | prova que o painel renderiza o JSON real | não — é o juiz |
| `atualiza-dashboard.js` | roda a cadeia inteira e só então confirma | não |

**Regra dura:** a fonte canônica continua sendo `agente_window/docs/` + Git. O
painel é observabilidade. Se os dois divergirem, vale o documento, e o painel
está errado.

---

## 2. Estrutura mínima de dados (`status.json`)

### 2.1 `requisitosMeta` — o vocabulário
Obrigatório. Sem ele o painel não sabe o que é estado válido.

- `estados[]`: lista ordenada de `{id, rotulo, cor, criterio}`. Todo estado usado
  em qualquer requisito **precisa** estar aqui — o verificador rejeita o resto.
  Os cinco canônicos hoje são: `implementado`, `em-andamento`, `pendente`,
  `bloqueado`, `aguardando-homologacao`.
- `ondas[]`: lista ordenada de `{id, titulo}`. O agrupamento do painel é por
  `onda`, e o id tem de ser **estável** (era o defeito: `Onda 2c-ii` e
  `Onda 2c-ii (D152)` viravam dois grupos para a mesma etapa).
- `regrasDeAtualizacao[]`: os critérios de atualização (abaixo).

### 2.2 `requisitos[]` — o núcleo
Campos obrigatórios em cada item:

| Campo | Regra |
|---|---|
| `id` | único; **não pode colidir** com id de gate nem de defeito |
| `titulo` | o que foi pedido, em uma linha |
| `fonte` | SPEC 2I §, ou "ajuste complementar do dono" |
| `onda` | id de `requisitosMeta.ondas` |
| `estado` | id de `requisitosMeta.estados` |
| `criterioDeAceite` | obrigatório — como saberemos que está pronto |
| `provas[]` | tipo, o que foi testado, resultado, evidência, data |
| `pendencia` | `"—"` (nada) ou o que falta, explícito |

### 2.3 `provas[]` — a prova
Cada prova tem cinco campos, todos obrigatórios:

| Campo | Conteúdo |
|---|---|
| `tipo` | `browser` (Playwright real) · `unit` (vitest/jsdom) · `disco` (escrita verificada) · `leitura` (medida em código) |
| `oQueFoiTestado` | o passo concreto, não a intenção |
| `resultado` | o número/o texto medido |
| `evidencia` | caminho do artefato (`.png`, `.mjs`, teste, commit) |
| `data` | `AAAA-MM-DD` |

**Prova sem evidência, sem data ou sem tipo é rejeitada.**

### 2.4 `gates[]` — travas, **não** requisitos
`{id, nome, estado, comando, ultimaMedicao, resultado, nota}`. Um gate em aberto
bloqueia a *declaração de pronto*; ele não "implementa" nada e não se mistura
com requisito.

### 2.5 `defeitos[]` — correções, **não** requisitos
`{id, data, estado, sintoma, causa, correcao, prova}`. Defeito é algo que **já
existia e estava errado**, achado ao rodar os testes. Fica separado para não
virar requisito por engano nem desaparecer sem explicação.

### 2.6 `historicoEstados[]` — append-only
`{data, evento, detalhe}`. Só cresce. Nunca se reescreve uma entrada; acrescenta-se
outra. Preserva o histórico que o dono pediu para manter.

---

## 3. Regras visuais mínimas do painel

1. Seção **Requisitos** com um cartão por requisito, agrupado por onda, com
   contagem por estado tanto na aba quanto no cabeçalho do grupo.
2. Filtros por estado, com contador; "Todos" sempre presente.
3. Cartão fechado mostra `id · título · fonte · nº de provas · estado`.
   Cartão aberto mostra **critério de aceite**, **tabela de provas** e **pendência**.
4. Requisito com zero provas exibe **"SEM PROVA REGISTRADA"** em vermelho.
   Nunca um check verde.
5. Seções próprias, visualmente separadas, para **gates** e **defeitos**.
6. Estado `implementado` vem sempre acompanhado do aviso de que **não é aprovação** —
   aprovação é ato do dono (D140) e vive na homologação.
7. Rodapé declara se o painel é ao vivo ou fotografia estática.

---

## 4. Critérios de atualização automática

### 4.1 O que se atualiza **sozinho** (sem intervenção)
- **Painel por HTTP:** relê `status.json` a cada **10 s** (`setInterval`) e
  re-renderiza. Se o arquivo mudar, o painel acompanha em até 10 s.
- **Fotografia estática:** *não* se atualiza sozinha por definição — e o rodapé
  diz isso em texto. Ela só muda quando `gera-fotografia.js` roda.

### 4.2 O que **exige** rodar o comando (e os gatilhos)
Rodar `node atualiza-dashboard.js` **obrigatoriamente** quando:

| Gatilho | Por quê |
|---|---|
| fim de cada onda ou ajuste que mude estado de requisito | o estado e a prova têm de entrar juntos |
| qualquer gate medido (tsc, suíte, E2E) | o placar de gate é o que autoriza (ou não) declarar pronto |
| antes de qualquer declaração de "pronto" ao dono | evita declarar com painel vencido |
| retomada de sessão após reset de ambiente | o ambiente já resetou duas vezes |
| mudança em `dashboard.html` | o verificador é o único que pega painel quebrado |

### 4.3 O que o comando faz, em ordem, e para onde para
1. `status.json` parseia — senão **aborta** (nada depois faria sentido).
2. Integridade estrutural: estado fora do canônico, prova incompleta,
   implementado sem prova, id colidindo entre requisito/gate/defeito.
3. `verifica-dashboard.js`: o painel renderiza o JSON de verdade.
4. Regenera a fotografia — **só se 3 passou** ("gerar foto seria fotografar erro").
5. Abre a fotografia **sem rede**, simulando o visualizador da Arena.

Sai com código **0** só quando tudo passa, e imprime
`DASHBOARD CONFIRMADO`.

### 4.4 O que **nunca** é automático
- Mudar o `estado` de um requisito: é decisão registrada com prova, não evento.
- Declarar **aprovado**: é ato do dono.
- Promover foto a fonte de verdade.
- Instalar/atualizar dependência durante a checagem.

---

## 5. Como um requisito muda de estado (procedimento)

1. Produzir a prova **primeiro** (rodar no browser/disco/suíte).
2. Acrescentar a `prova[]` com tipo, medição, evidência e data.
3. Só então mudar `estado`.
4. Acrescentar uma linha em `historicoEstados`.
5. Rodar `atualiza-dashboard.js` até dar `DASHBOARD CONFIRMADO`.

Se a prova não puder ser coletada, o requisito **não sobe** — e a `pendencia`
diz por quê. Ausência de execução nunca aparece como aprovado.

---

## 6. Comandos

```bash
# tudo (o comando normal)
NR=/home/user/agente_window/platform/.runtime/node-v26.13.0-linux-x64/bin
PATH="$NR:$PATH" PLAYWRIGHT_BROWSERS_PATH=/home/user/.cache/ms-playwright \
  node /home/user/arena-operacional/atualiza-dashboard.js

# sem Chromium instalado
PATH="$NR:$PATH" node /home/user/arena-operacional/atualiza-dashboard.js --sem-browser

# só o juiz
PATH="$NR:$PATH" node /home/user/arena-operacional/verifica-dashboard.js

# abrir o painel ao vivo
cd /home/user/arena-operacional && python3 -m http.server 8090 --bind 127.0.0.1
```

Estado em 2026-11-06: **148 grupos de checagem, 0 falhas**; 17 requisitos,
4 gates, 5 defeitos; fotografia abre sem rede.
