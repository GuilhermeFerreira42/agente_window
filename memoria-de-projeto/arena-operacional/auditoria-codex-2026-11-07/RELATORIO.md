# Complemento de atalhos — estado atual (08/11/2026)

Atalhos integrados por autorização expressa do dono em 08/11/2026, código 5da7ffd. Typecheck EXIT 0; gate final 156 = 143 aprovados / 0 falhas / 13 ignorados, 16 arquivos. Três roteiros Playwright de teclado: 33 verificações; oito roteiros anteriores repetidos: 38 verificações. Sem homologação humana, sem encerramento formal da Fatia 15.

A implementação manteve comandos nativos do Monaco e ligou ações do Workbench aos donos existentes. Limites: dois grupos (sem terceiro), novo arquivo dentro do projeto, Salvar como para destino novo sem sobrescrita, linguagens com provedor, limites de 5.000 arquivos / 200 arquivos de símbolos de 256 KB. Não houve prova individual de toda a tabela nem de macOS físico; abertura de definição ao lado e semântica entre projetos arbitrários não foram demonstradas. Canceled nativo registrado com stacks; não se alega zero pageerror.

A fronteira pegou import externo num teste novo: corrigido sem afrouxar a regra. A regressão pegou foco transitório trocando destino de Abrir ao lado: corrigido para consultar o dono da URI, com teste próprio e fluxo real verde. Logs vermelhos preservados. A integral antiga permanece não verde; não foi reexecutada neste corte.

## Verificações reais de teclado

### atalhos-funcionais.mjs

- Ctrl+P encontra e abre arquivo pelo modulo real
- Alt+Z liga e desliga quebra visual
- F1 e Ctrl+Shift+P abrem paleta nativa
- Ctrl+K Ctrl+S mostra lista filtravel de comandos
- mover linha, desfazer/refazer e Ctrl+S gravam bytes corretos
- duplicar e excluir linha usam comandos nativos
- comentario de linha alterna sem perder conteudo
- Ctrl+F e Ctrl+H abrem localizar e substituir
- Shift+Alt+F formata com provedor TypeScript real
- Ctrl+G e Ctrl+Shift+O usam navegacao nativa
- Ctrl+Shift+S grava copia real e abre destino
- Ctrl+N cria arquivo real sem sobrescrever
- Ctrl+W respeita dirty/Cancelar e fecha limpo sem dialogo
- Ctrl+, abre Configuracoes existente

### atalhos-grupos.mjs

- F12 navega da chamada para definicao TypeScript real
- F2 renomeia simbolo e referencia com provedor real
- Ctrl+T consulta provedor de arquivo fechado e navega ao simbolo
- Ctrl+barra divide; Ctrl+1/2 focam grupos; salvar respeita secundario
- fechar secundario pelo teclado preserva dirty e Cancelar
- atalhos e texto permanecem no split maximizado/restaurado
- Ctrl+B alterna sidebar com foco no editor
- Salvar como recusa destino existente sem sobrescrever
- Ctrl+W funciona no secundario depois de fechar todas as principais

### atalhos-nativos.mjs

- Ctrl+O e Enter abrem primeiro resultado de caminho parcial
- Alt+Z nao cria dirty nem altera bytes; X pelo teclado fecha limpo
- Ctrl+D edita duas ocorrencias com multicursor real
- Ctrl+Shift+L seleciona todas as ocorrencias
- Ctrl+Alt+seta cria cursor na segunda linha
- copiar/colar usa area de transferencia real autorizada no navegador
- Ctrl+K Ctrl+F formata selecao e nao e capturado pelo shell
- substituir tudo atualiza modelo e disco
- Ctrl+crase abre e recolhe terminal existente sem enviar comando
- F11 alterna fullscreen no navegador automatizado

## Auditoria anterior — histórico e limitações preservados

# Auditoria técnica independente — Fatia 15 / Windows

Execução iniciada: 07/11/2026; consolidação: 08/11/2026 · referência: 7ab6a22 · código auditado/corrigido: 22b8a9e08ab8bd19fc38afac04a80b371faa3af4

Candidato para homologação humana dirigida da Fatia 15, com ressalvas explícitas. Não é homologação nem encerramento formal; não avançar no roadmap.

## Resultado quantitativo

- Runtime: Node 26.13.0 / npm 11.20.0; 3/3 testes de runtime. SQLite e PTY carregados. Typecheck final: EXIT 0.
- Integral Windows: 1535 = 1469 aprovados + 36 falhas + 30 ignorados, 156 arquivos.
- Gate focal posterior: 139 = 126 aprovados + 0 falhas + 13 ignorados, 12 arquivos.
- E2E sessao_14b_git_smoke: 1/1 em 11 s, Git real apenas na fixture marcada; stage/unstage/discard conferidos no disco.
- As sondas abaixo são procedimentos com asserts no navegador real, não foram somadas ao total de unitários nem tratadas como casos E2E da suíte.

Rodada Windows iniciada após proteção dos modelos e antes dos últimos ajustes de split, navegação e superfície estável. O último corte está coberto pelo gate focal posterior e pelas sondas reais. Suíte integral NÃO verde.

## Defeitos corrigidos e causas

| Correção | Causa comprovada | Prova |
|---|---|---|
| X sem resposta após reabrir | cleanup adiado do corpo antigo retirava o atendente novo da mesma sessão | regressao-x-antes.log: 1 falha/11 pass; gate focal e fluxo2-ultimo |
| Confirmação indevida em arquivo limpo | pedido externo sempre abria confirmação, sem consultar o bloqueio real do EditorService | limpa-antes.log: 1 falha/21 pass; fechamento limpo real sem dirty |
| Texto perdido em recolher/maximizar/trocar sessão | ciclo React destruía modelos Monaco, enquanto serviço conservava dirty | fluxo4.log vermelho; cache de recursos Monaco por serviço/sessão; fluxo4-estavel e fluxo7 |
| Changes redundante e ausência de X de recolher | comandos herdados do visualizador | removido Changes do menu; X usa controlador existente; Files/Search já ausentes; sidebar/Git preservados |
| Personalizações recebia HTML | guarda da prefeitura não admitia predicado da casa já existente | personalizacoes-antes.log: HTTP 404; GET/POST/PUT passam e tela carrega JSON |
| Fechar divisão descartava segundo dirty | unsplit(true) após salvar só o primeiro | split-multi-antes.log vermelho; 37/37 focais e fluxo6-final |
| Save limpava outro dono ou edição posterior à escrita | limpeza indiscriminada das sessões e fechamento force | snapshot enviado comparado ao modelo, sem force após save; fluxo7 com IO retido e sessões independentes |
| Falha de Ctrl+S secundário sem mensagem | segundo painel chamava onSave sem fluxo de erro do centro | reaproveitado doSave; erro aparece no painel correto, fluxo6-final |
| Search sem primeiro arquivo / Changes sem selecionar diff | contexto dependia do DOM e intenção de navegação não chegava ao dono nativo | contrato aditivo, sem emissão na restauração; searchSessionContext/moduleNavigation e replay-fluxo8 |
| Última aba principal ocultava divisão secundária | shell considerava só o grupo principal | centerFrontier/centerFrontierApp e replay-fluxo2-borda |
| Rascunhos Provedores/Config perdidos nas trocas | casas nativas desmontadas ao trocar aba/árvore do layout | portal estável sem cópia de estado, stableEditorSurface e replay-fluxo9-completo |

Arquivos principais: EditorArea.tsx; modules/explorer-search/index.ts; ui/attach/CodeEditorPane.tsx e modelResources.ts; ui/center/CenterCodeEditor.tsx e CenterSplitPane.tsx; server/session-persistence/index.ts. Testes relacionados e smoke Git atualizado estão nos commits. Core/server congelados do módulo e terminal não foram modificados.

App.tsx: 2599 linhas no corte final, sem novo dono de abas. As linhas de ligação/portal não transferem a gestão para o síndico.

## Requisitos / evidência real

- RF15-1: edição, dirty, Ctrl+S, bytes reais, seis combinações de Salvar/Não Salvar/Cancelar, falha de escrita e escrita concorrente.
- RF15-2/3: arquivos/Provedores/Config/Browser no contêiner; alternância e sessões isoladas. Personalizações mantém R-092 (custom view); não se inventou aba contrariando o mapa aprovado.
- RF15-4: ordem de abas, split, URL/viewport Browser e recolhido restauram após F5. Texto não salvo não integra o snapshot.
- RNF15-2: App continua sem estado/gerenciador paralelo de abas. Estado nativo é do hook do shell; grupos/dirty são do EditorService; modelos Monaco são recursos do módulo. Nenhuma importação IA foi adicionada ao Bairro 1.
- RNF15-3: esquerda preservada; RNF15-1: quarentenas mantidas com classificação, sem novos skips. E15-d: sem superfície antiga no DOM em anexo/maximizado; rede física preservada por gate humano.

## Sondas executadas

### replay-fluxo2-borda.log

- anexo Salvar aba/modelo/disco
- anexo Não Salvar aba/modelo/disco
- anexo Cancelar aba/modelo/disco
- maximizado Salvar aba/modelo/disco
- maximizado Não Salvar aba/modelo/disco
- maximizado Cancelar aba/modelo/disco
- Split: segundo arquivo abre no painel ativo independente
- fechar split dirty -> Cancelar preserva painel
- Split + Ctrl+S + F5: dois arquivos sem duplicacao e disco persistido
- fechar ultima aba principal nao esconde segundo grupo

### replay-fluxo3.log

- Provedores aba central
- Configurações aba central
- Personalizacoes R-092 carregada, sem erro de JSON
- nativas+arquivo F5 ordem preservada [ 'Provedores', 'Configurações', 'Browser', 'codigo.ts' ]
- E15-d DOM: nenhuma superficie antiga

### replay-fluxo4.log

- abertura/trocas/maximizar/restaurar nao sujam; X limpo imediato
- X recolher/reabrir preserva texto dirty e aba ativa
- edicao sessao dois dirty no dono ativo
- volta sessao preserva dirty e conteudo

### replay-fluxo5.log

- Outline real e Breadcrumbs: caminho, simbolos e navegacao por clique
- texto/undo/versao salva sobrevivem maximizar e restaurar
- erro HTTP de escrita: aba/texto/dirty/disco preservados; retry Ctrl+S grava
- Browser navegar/voltar/avancar/reload/mobile + recolher/F5/reabrir preserva URL
- fechar Browser libera view; F5 nao ressuscita aba fechada
- controles Search/Files/Changes ausentes no menu redundante

### replay-fluxo6-final.log

- Abrir ao lado conserva conteudo dirty no split
- Ctrl+S com erro no split preserva texto e mostra erro no painel correto
- fechar split com duas dirty exige decisao para segunda depois de salvar primeira

### replay-fluxo7.log

- salvar sessao dois nao limpa dirty nem substitui conteudo da sessao um
- escrever enquanto Salvar aguarda IO preserva nova alteracao e impede fechamento
- retry grava snapshot novo

### replay-fluxo8.log

- Search real pela lateral: resultados, abrir arquivo e consulta preservada
- Changes central real e diff Monaco preservados sem controle redundante

### replay-fluxo9-completo.log

- rascunho Provedores persiste troca de aba
- rascunho Provedores persiste maximizar/recolher/reabrir
- Provedores global preserva rascunho ao trocar sessoes
- rascunho Configuracoes sobrevive abas/layout/recolher
- Salvar configuracoes e F5 mantem valor real

## Falhas da integral — nenhuma omitida

| Arquivo / teste | Causa / impacto | Gravidade | Impede homologação dirigida? |
|---|---|---|---|
| src/server/session-persistence/worktrees.test.ts: createWorktree cria branch e worktree no destino sanitizado | Git converte LF em CRLF na fixture; comparação de bytes espera LF. | média, cobertura | não; impede declarar suíte global verde |
| src/modules/explorer-search/__tests__/fsHost.test.ts: fsHost — leitura (list/stat/read/binário) list e stat com mtime/size/kind/readonly | Fixture/assert constrói URI POSIX ou caminho absoluto POSIX; expectativa diverge da URI file:///C:/... no Windows. | média, cobertura | não; impede declarar suíte global verde |
| src/modules/explorer-search/__tests__/fsHost.test.ts: fsHost — guarda de path traversal (congelada 04_10 §2.1) normaliza e aceita caminhos legítimos (dentro da raiz) | Fixture/assert constrói URI POSIX ou caminho absoluto POSIX; expectativa diverge da URI file:///C:/... no Windows. | média, cobertura | não; impede declarar suíte global verde |
| src/modules/explorer-search/__tests__/gitHost.test.ts: GitHost — git real em tmpdir pasta sem repo → isRepo:false; init cria; status vazio após commit base | Fixture chama mkdir como executável POSIX (ENOENT no Windows); operações Git reais passaram no E2E isolado. | média, cobertura | não; impede declarar suíte global verde |
| src/modules/explorer-search/__tests__/gitHost.test.ts: GitHost — git real em tmpdir subpasta de um repo pai NÃO conta como repo (toplevel ≠ pasta) | Fixture chama mkdir como executável POSIX (ENOENT no Windows); operações Git reais passaram no E2E isolado. | média, cobertura | não; impede declarar suíte global verde |
| src/modules/explorer-search/__tests__/gitHost.test.ts: GitHost — git real em tmpdir status: M/D/?/A com uris absolutas + branch | Fixture chama mkdir como executável POSIX (ENOENT no Windows); operações Git reais passaram no E2E isolado. | média, cobertura | não; impede declarar suíte global verde |
| src/modules/explorer-search/__tests__/gitHost.test.ts: GitHost — git real em tmpdir stage → index; unstage → worktree (com HEAD) e untracked (sem HEAD usa rm --cached) | Fixture chama mkdir como executável POSIX (ENOENT no Windows); operações Git reais passaram no E2E isolado. | média, cobertura | não; impede declarar suíte global verde |
| src/modules/explorer-search/__tests__/gitHost.test.ts: GitHost — git real em tmpdir discard: rastreado restaura, deletado volta, untracked apagado; staged+modificado volta ao index | Fixture chama mkdir como executável POSIX (ENOENT no Windows); operações Git reais passaram no E2E isolado. | média, cobertura | não; impede declarar suíte global verde |
| src/modules/explorer-search/__tests__/gitHost.test.ts: GitHost — git real em tmpdir commit: mensagem vazia → invalid_message; sem staged → nothing_to_commit | Fixture chama mkdir como executável POSIX (ENOENT no Windows); operações Git reais passaram no E2E isolado. | média, cobertura | não; impede declarar suíte global verde |
| src/modules/explorer-search/__tests__/gitHost.test.ts: GitHost — git real em tmpdir guarda de travessia: uri fora do workspace → forbidden_path; repo fora → forbidden_path | Fixture chama mkdir como executável POSIX (ENOENT no Windows); operações Git reais passaram no E2E isolado. | média, cobertura | não; impede declarar suíte global verde |
| src/modules/explorer-search/__tests__/gitHost.test.ts: GitHost — git real em tmpdir show: HEAD / index / worktree; ausente → "" (untracked, deletado, sem HEAD) | Fixture chama mkdir como executável POSIX (ENOENT no Windows); operações Git reais passaram no E2E isolado. | média, cobertura | não; impede declarar suíte global verde |
| src/modules/explorer-search/__tests__/gitHost.test.ts: GitHost — git real em tmpdir 5.6 log: 2 commits do arquivo, mais novo primeiro, com pais/autor/epoch ms; untracked/sem repo → []; show(sha) devolve a versão do commit | Fixture chama mkdir como executável POSIX (ENOENT no Windows); operações Git reais passaram no E2E isolado. | média, cobertura | não; impede declarar suíte global verde |
| src/modules/explorer-search/__tests__/gitHost.test.ts: GitHost — git real em tmpdir show: uri fora do repo → forbidden_path | Fixture chama mkdir como executável POSIX (ENOENT no Windows); operações Git reais passaram no E2E isolado. | média, cobertura | não; impede declarar suíte global verde |
| src/modules/explorer-search/__tests__/searchEngine.test.ts: searchEngine encontra matches 1-based com preview da linha (sem \r); ignora node_modules/.git/binário/vazio | Fixture/assert constrói URI POSIX ou caminho absoluto POSIX; expectativa diverge da URI file:///C:/... no Windows. | média, cobertura | não; impede declarar suíte global verde |
| src/modules/explorer-search/__tests__/searchEngine.test.ts: searchEngine include/exclude do usuário | Fixture/assert constrói URI POSIX ou caminho absoluto POSIX; expectativa diverge da URI file:///C:/... no Windows. | média, cobertura | não; impede declarar suíte global verde |
| src/bairros/2-inteligencia/casas/agir/__tests__/executorComando.test.ts: executor de comando one-shot (shell real, comandos seguros) usa shell novo, retorna stdout, stderr e código de saída | Fixture fixa /bin/sh e comandos POSIX; não valida o executor PowerShell. Área da Fatia 13 não alterada. | média, cobertura | não; impede declarar suíte global verde |
| src/bairros/2-inteligencia/casas/agir/__tests__/executorComando.test.ts: executor de comando one-shot (shell real, comandos seguros) retorna o código diferente de zero sem esconder o stderr | Fixture fixa /bin/sh e comandos POSIX; não valida o executor PowerShell. Área da Fatia 13 não alterada. | média, cobertura | não; impede declarar suíte global verde |
| src/bairros/2-inteligencia/casas/agir/__tests__/executorComando.test.ts: executor de comando one-shot (shell real, comandos seguros) aplica o limite de tempo e respeita a decisão de parar de aguardar | Fixture fixa /bin/sh e comandos POSIX; não valida o executor PowerShell. Área da Fatia 13 não alterada. | média, cobertura | não; impede declarar suíte global verde |
| src/bairros/2-inteligencia/casas/agir/__tests__/executorComando.test.ts: executor de comando one-shot (shell real, comandos seguros) cancela o processo one-shot e a sua árvore via AbortSignal | Fixture fixa /bin/sh e comandos POSIX; não valida o executor PowerShell. Área da Fatia 13 não alterada. | média, cobertura | não; impede declarar suíte global verde |
| src/bairros/2-inteligencia/casas/agir/__tests__/frontier.test.ts: Fronteira da Casa Agir (LEGO) FT-01: fora da casa, ninguém importa abaixo do barrel — exceto a prefeitura no server/** | Separadores Windows: o teste procura server/ e recebe server\. Falso positivo de fronteira; não se alterou a produção dessas casas. | média, cobertura | não; impede declarar suíte global verde |
| src/bairros/2-inteligencia/casas/agir/__tests__/frontier.test.ts: Fronteira da Casa Agir (LEGO) FT-02: dentro da casa ninguém escapa; outra casa só pelo barrel; deps allowlist | Separadores Windows: o teste procura server/ e recebe server\. Falso positivo de fronteira; não se alterou a produção dessas casas. | média, cobertura | não; impede declarar suíte global verde |
| src/bairros/2-inteligencia/casas/agir/__tests__/frontier.test.ts: Fronteira da Casa Agir (LEGO) FT-05: as URLs da casa moram SÓ na rota e no cliente (segredo de casa) | Separadores Windows: o teste procura server/ e recebe server\. Falso positivo de fronteira; não se alterou a produção dessas casas. | média, cobertura | não; impede declarar suíte global verde |
| src/bairros/2-inteligencia/casas/agir/__tests__/rotas.test.ts: Fatia 13 — permission level e comando one-shot Continue do cartão de timeout retoma a mesma execução one-shot | Fixture fixa /bin/sh e comandos POSIX; não valida o executor PowerShell. Área da Fatia 13 não alterada. | média, cobertura | não; impede declarar suíte global verde |
| src/bairros/2-inteligencia/casas/agir/__tests__/rotas.test.ts: Fatia 13 — permission level e comando one-shot Allow all suprime prompts individuais inclusive para padrão de alto risco, em fixture isolada | Fixture fixa /bin/sh e comandos POSIX; não valida o executor PowerShell. Área da Fatia 13 não alterada. | média, cobertura | não; impede declarar suíte global verde |
| src/bairros/2-inteligencia/casas/agir/__tests__/rotas.test.ts: Fatia 13 — permission level e comando one-shot Manual respeita grant de sessão server-side para comandos seguros posteriores | Fixture fixa /bin/sh e comandos POSIX; não valida o executor PowerShell. Área da Fatia 13 não alterada. | média, cobertura | não; impede declarar suíte global verde |
| src/bairros/2-inteligencia/casas/agir/__tests__/rotas.test.ts: Fatia 13 — permission level e comando one-shot Allow all explícito omite approval individual e executa só dentro do workspace ativo | Fixture fixa /bin/sh e comandos POSIX; não valida o executor PowerShell. Área da Fatia 13 não alterada. | média, cobertura | não; impede declarar suíte global verde |
| src/bairros/2-inteligencia/casas/agir/__tests__/rotas.test.ts: Fatia 13 — permission level e comando one-shot revogar Allow all para Manual cancela a execução one-shot em curso | Fixture fixa /bin/sh e comandos POSIX; não valida o executor PowerShell. Área da Fatia 13 não alterada. | média, cobertura | não; impede declarar suíte global verde |
| src/bairros/2-inteligencia/casas/agir/__tests__/territorio.test.ts: Resolução de caminhos locais (posix) aceita caminho absoluto fora e travessia explícita para outro projeto | Fixture/assert constrói URI POSIX ou caminho absoluto POSIX; expectativa diverge da URI file:///C:/... no Windows. | média, cobertura | não; impede declarar suíte global verde |
| src/bairros/2-inteligencia/casas/config/__tests__/frontier.test.ts: Fronteira da Casa Config (LEGO) FT-01: fora da casa, ninguém importa abaixo do barrel — exceto a prefeitura no server/** | Separadores Windows: o teste procura server/ e recebe server\. Falso positivo de fronteira; não se alterou a produção dessas casas. | média, cobertura | não; impede declarar suíte global verde |
| src/bairros/2-inteligencia/casas/config/__tests__/frontier.test.ts: Fronteira da Casa Config (LEGO) FT-02: dentro da casa ninguém escapa; outra casa só pelo barrel; deps allowlist | Separadores Windows: o teste procura server/ e recebe server\. Falso positivo de fronteira; não se alterou a produção dessas casas. | média, cobertura | não; impede declarar suíte global verde |
| src/bairros/2-inteligencia/casas/config/__tests__/frontier.test.ts: Fronteira da Casa Config (LEGO) FT-05: a URL '/api/config' mora SÓ em server/rotas.ts + ui/client/api.ts | Separadores Windows: o teste procura server/ e recebe server\. Falso positivo de fronteira; não se alterou a produção dessas casas. | média, cobertura | não; impede declarar suíte global verde |
| src/bairros/2-inteligencia/casas/conversa/__tests__/frontier.test.ts: Fronteira da Casa Conversa (LEGO) FT-01: fora da casa, ninguém importa abaixo do barrel — exceto a prefeitura no server/** | Separadores Windows: o teste procura server/ e recebe server\. Falso positivo de fronteira; não se alterou a produção dessas casas. | média, cobertura | não; impede declarar suíte global verde |
| src/bairros/2-inteligencia/casas/conversa/__tests__/frontier.test.ts: Fronteira da Casa Conversa (LEGO) FT-02: dentro da casa ninguém escapa; outra casa só pelo barrel; deps allowlist | Separadores Windows: o teste procura server/ e recebe server\. Falso positivo de fronteira; não se alterou a produção dessas casas. | média, cobertura | não; impede declarar suíte global verde |
| src/bairros/2-inteligencia/casas/provedores/__tests__/frontier.test.ts: Fronteira da Casa Provedores (LEGO) FT-01: fora da casa, ninguém importa abaixo do barrel — exceto a prefeitura no server/** | Separadores Windows: o teste procura server/ e recebe server\. Falso positivo de fronteira; não se alterou a produção dessas casas. | média, cobertura | não; impede declarar suíte global verde |
| src/bairros/2-inteligencia/casas/provedores/__tests__/frontier.test.ts: Fronteira da Casa Provedores (LEGO) FT-02: dentro da casa ninguém escapa; deps externas são allowlist | Separadores Windows: o teste procura server/ e recebe server\. Falso positivo de fronteira; não se alterou a produção dessas casas. | média, cobertura | não; impede declarar suíte global verde |
| src/bairros/2-inteligencia/casas/provedores/__tests__/frontier.test.ts: Fronteira da Casa Provedores (LEGO) FT-04: na pasta da casa, `as unknown as` está confinado a rotas.ts | Separadores Windows: o teste procura server/ e recebe server\. Falso positivo de fronteira; não se alterou a produção dessas casas. | média, cobertura | não; impede declarar suíte global verde |

## Ignorados atuais e reconciliação dos 32 antigos

Nenhum skip novo. Os 32 históricos incluíam dois casos exclusivos Windows (Lixeira/Provedores) que executaram nesta máquina; por isso a integral atual tem 30. Os 13 App mesclam superfície obsoleta e capacidades vivas com cobertura substituta/parcial; os 9 TerminalPanel são quarentena de dublê/contrato fora da Fatia 15; coverageIntegration e iconLabels são legado de UI; 4 openat2 são Linux; EXDEV exige outro dispositivo. Não transformar ignorado em aprovado.

- src/__tests__/App.test.tsx: App session flows navega pelas tabs por teclado e cria Files, Search e Changes no menu de nova aba
- src/__tests__/App.test.tsx: App session flows restaura a tab ativa própria da sessão sem remover Search ou arquivos compartilhados
- src/__tests__/App.test.tsx: App session flows abre Search no Editor com foco, filtra, conta, destaca, mostra vazio e abre arquivo
- src/__tests__/App.test.tsx: App session flows abre Branch Changes como aba do Editor, lista arquivos, seleciona o diff e preserva a seleção por sessão
- src/__tests__/App.test.tsx: App session flows executa as ações de Diff por arquivo e em lote com feedback observável e isolamento por sessão
- src/__tests__/App.test.tsx: App session flows audita Changes, Files e Checks da barra auxiliar com ações reais e isolamento por sessão
- src/__tests__/App.test.tsx: App session flows build the project → changes view (package.json/build.ts/index.ts) + Merge + Abrir terminal (R-060/R-063)
- src/__tests__/App.test.tsx: App session flows mantém Branch Changes no Editor quando o layout entra em single-pane
- src/__tests__/App.test.tsx: App session flows mostra o diff unificado full-screen na aba Detalhes em single-pane
- src/__tests__/App.test.tsx: App session flows abre Search pelo atalho Ctrl ou Cmd mais Shift mais F
- src/__tests__/App.test.tsx: App session flows a Changes pill do cabeçalho abre o diff e revela o editor (E10/R-083)
- src/__tests__/App.test.tsx: App session flows anexa ao chat um arquivo arrastado da árvore do workspace
- src/__tests__/App.test.tsx: App session flows Toggle Details (Alt+Cmd+L) alterna o detalhe numa aba de diff
- src/__tests__/coverageIntegration.test.tsx: P8.2 AuxiliaryBar — ações de checks e diff (maquete removida na 5.3) abre diff de arquivo, multi-diff, re-executa check e abre check no GitHub
- src/__tests__/iconLabels.test.ts: P7.3 icon and label contracts adds hover tooltips to the previously title-less icon controls
- src/__tests__/iconLabels.test.ts: P7.3 icon and label contracts marks decorative icons as aria-hidden in the titlebar brand and status counts
- src/__tests__/TerminalPanel.test.tsx: TerminalPanel (QUARENTENADO — ver QUARENTENA-UNITARIOS.md) abre o terminal, limpa a saída ativa, maximiza/restaura e fecha pelo callback
- src/__tests__/TerminalPanel.test.tsx: TerminalPanel (QUARENTENADO — ver QUARENTENA-UNITARIOS.md) alterna abas Saída/Problemas e volta ao Terminal
- src/__tests__/TerminalPanel.test.tsx: TerminalPanel (QUARENTENADO — ver QUARENTENA-UNITARIOS.md) seleciona o shell pelo seletor de perfis reais
- src/__tests__/TerminalPanel.test.tsx: TerminalPanel (QUARENTENADO — ver QUARENTENA-UNITARIOS.md) abre um novo terminal em aba, alterna o PID ativo e limpa só a instância focada
- src/__tests__/TerminalPanel.test.tsx: TerminalPanel (QUARENTENADO — ver QUARENTENA-UNITARIOS.md) divide o terminal, limpa a divisão focada e fecha a split
- src/__tests__/TerminalPanel.test.tsx: TerminalPanel (QUARENTENADO — ver QUARENTENA-UNITARIOS.md) fecha a instância secundária pela aba
- src/__tests__/TerminalPanel.test.tsx: TerminalPanel (QUARENTENADO — ver QUARENTENA-UNITARIOS.md) abre o menu de contexto do terminal e dispara selecionar tudo / encerrar processo
- src/__tests__/TerminalPanel.test.tsx: TerminalPanel (QUARENTENADO — ver QUARENTENA-UNITARIOS.md) mostra banner de erro quando a sessão PTY entra em falha
- src/__tests__/TerminalPanel.test.tsx: TerminalPanel (QUARENTENADO — ver QUARENTENA-UNITARIOS.md) descarta a instância anterior ao trocar de sessão
- src/bairros/2-inteligencia/casas/agir/__tests__/fsSeguro.test.ts: helper F2 — openat2, sem fallback pathname lê/lista com descritor fixado e não segue symlinks
- src/bairros/2-inteligencia/casas/agir/__tests__/fsSeguro.test.ts: helper F2 — openat2, sem fallback pathname nega traversal, caminho absoluto, links finais e hardlinks
- src/bairros/2-inteligencia/casas/agir/__tests__/fsSeguro.test.ts: helper F2 — openat2, sem fallback pathname cria em subpastas sem substituir e reescreve por staging + renameat2
- src/bairros/2-inteligencia/casas/agir/__tests__/fsSeguro.test.ts: helper F2 — openat2, sem fallback pathname não atravessa uma troca concorrente de diretório por symlink
- src/bairros/2-inteligencia/casas/agir/__tests__/lixeira.test.ts: lixeira — correções DEBT-24 (riscos comprovados na auditoria F2) K3: lixeira em outro dispositivo = recusa honesta e origem INTACTA

## Limitações e gates

- **média (dívida herdada):** ESLint ampliado: 20 erros já presentes em App/index no baseline 7ab6a22, comparação independente preservada em lint-baseline-comparison.json. Não há selo de lint global verde. **Impacto:** Não impede inspeção dirigida; a dívida permanece explícita e não se remove rollback para satisfazer lint.
- **gate humano:** E15-d: rede de rollback preservada; remoção física depende de autorização expressa do dono. **Impacto:** Impede baixa formal de E15-d; não impede o dono de inspecionar/homologar os fluxos.
- **média:** 36 falhas de fixtures/asserts Windows/POSIX; suíte integral não aprovada. **Impacto:** Impede selo de suíte global verde. Não são prova de regressão da Fatia 15; ver todas as falhas abaixo.
- **média:** 30 testes ignorados existentes: 13 App, 9 TerminalPanel, 1 coverageIntegration, 2 iconLabels, 4 helper Linux, 1 EXDEV. **Impacto:** Cobertura incompleta; terminal e cenários POSIX fora desta fatia não recebem homologação por inferência.
- **baixa:** Monaco 0.52.2 pode emitir Canceled no WordHighlighter/Delayer ao trocar rapidamente de modelo/host. Stack preservado em fluxo4-estavel.log; não foi suprimido. **Impacto:** Não bloqueia homologação dirigida; texto, dirty e undo passaram. Replay atual de layout passou com errors=[] após superfície estável; preservar ocorrência histórica sem alegar zero pageerror em todas as execuções.
- **limite funcional documentado:** F5 restaura abas/modos e conteúdo salvo. Rascunhos não salvos não são persistidos; salvar antes de recarregar. **Impacto:** A decisão de aceitar esse limite permanece com o dono; não é prova de recuperação de texto dirty após F5.
- **fora do escopo comprovado:** Sem provedor/chave real, sem inferência IA, sem validação exaustiva de sites externos, terminal humano ou pacote de produção. **Impacto:** Não impede homologação dirigida de abas/Monaco; não constitui aceite dessas capacidades.
- **baixa:** Regressões E2E antigas que exigem a coluna removida permanecem classificadas em QUARENTENA.md; não foram contadas como verdes. **Impacto:** RNF15-1 tem registro e cobertura viva, mas não há alegação de suíte E2E legada inteira aprovada.

## Abrir e reproduzir

- Inspeção do dono: http://127.0.0.1:5174/ — perfil/fixture próprios, sem automação nessa instância após preparo.
- Auditoria: 5199 — perfil e fixture separados. Não apontar estes testes para dados reais.
- Reiniciar perfis: powershell.exe -NoProfile -ExecutionPolicy Bypass -File "C:\Users\Usuario\Desktop\agente_window\arena\arena-operacional\auditoria-codex-2026-11-07\iniciar-perfil.ps1" -Perfil inspecao -Porta 5174
- Evidências completas: C:\Users\Usuario\Desktop\agente_window\arena\arena-operacional\auditoria-codex-2026-11-07\evidencias. Scripts fluxo*.mjs estão preservados nesta pasta.
- Smoke Git exige E2E_WORKSPACE_ROOT externo ao checkout e marcador .agent-window-e2e-fixture com conteúdo disposable; servidor precisa usar a mesma raiz.
- Sem push, sem acesso/alteração do backup original. Conteúdo dos dois scripts .sh preservado; core.filemode=false local evita tratar modos Unix importados como edições Windows.

## Consolidação final

- Código funcional final: 80be501; documentação: 22b8a9e08ab8bd19fc38afac04a80b371faa3af4. Árvore Git limpa, commits locais sem push.
- ESLint das superfícies finais: zero erros / quatro avisos Fast Refresh, um novo do portal; dívida de 20 erros App/index preservada e comparada à base.
- O primeiro replay da sonda de gravação concorrente reutilizou marcador estático já existente em disco; log preservado em replay-fluxo7-marcador-repetido.log. Repetição com nonce por execução passou as três verificações; resumo preserva essa distinção.
- Os oito roteiros atuais totalizam 38 verificações. Imagem final nativas-estaveis.png foi inspecionada visualmente.

- Painel offline verificado no Chromium sem rede: medições e ressalvas atuais visíveis, sem pageerror (dashboard-offline-final.log). G3 atualizado.


Checkpoint final após documentação: b3d845bcab113f232904ff3771fbd91c5dbda660. Árvore limpa; commits locais, sem push. Ponto de recuperação e hashes no LEIA-ME existente de recuperacao-2026-11-06; sem cópia redundante. Instância de inspeção verificada em http://127.0.0.1:5174/.
