# Barra lateral direita do Agent Window

A implementação foi exercitada em Windows com o VS Code oficial 1.135.0, revisão `08d4889f9ec4a1685d257b9b95de036c8e1ce1e5`, e com um workspace descartável do Agent Window. O aceite humano está pendente. Checkpoint local na branch Arena em `3a18790`.

## Referência e diferenças observadas

O executável portátil Microsoft passou pela verificação da assinatura. A barra primária foi movida para a direita no perfil isolado de referência. O código consultado na revisão inclui `explorerView.ts`, `searchView.ts`, `scmViewPane.ts`, `viewPaneContainer.ts`, `sash.ts` e `extensions/git/src/commands.ts`. O código da aplicação usa os próprios componentes, serviços e tokens já disponíveis. [Versão oficial 1.135.0](https://github.com/microsoft/vscode/releases/tag/1.135.0) · [Revisão oficial](https://github.com/microsoft/vscode/commit/08d4889f9ec4a1685d257b9b95de036c8e1ce1e5)

O comparativo usa o mesmo viewport de 1440 × 900, largura de barra de 296 px e tema escuro. A referência usa cabeçalhos de seção de 28 px e linhas de árvore de 22 px. Os cabeçalhos do Agent Window receberam os espaçamentos correspondentes, e a barra de comandos de Search foi para o cabeçalho. O menu superior do Explorer reutiliza o registro existente de visibilidade dos painéis. O recorte de referência mede 296 × 833, e o do candidato mede 296 × 861 pela diferença da barra de status. [Comparação visual](comparacao.html) · [Medições](comparacao-medidas.log)

## Implementação e arquitetura

- **Explorer.** Reutilizou o serviço de arquivos, a árvore virtualizada e os menus por contexto. Adicionou indicação ao arrastar, redimensionamento das seções flexíveis e armazenamento por workspace da ordem, altura relativa, visibilidade e expansão. A exclusão permanente tem confirmação com cancelamento.
- **Search.** Reutilizou os filtros, resultados e navegação da busca existente. A pesquisa ativa reage ao observador compartilhado, inclusive em diretórios visitados pela busca. O filtro de arquivos ignorados usa o Git do workspace. A substituição em vários arquivos usa os resultados apresentados, pula arquivos com rascunho local e compara a versão em disco antes de gravar.
- **Source Control.** Reutilizou status, stage, unstage, commit, descarte e diff. Acrescentou histórico recente, criação, troca e exclusão segura de branches locais, merge, detecção e cancelamento de conflito e operações remotas HTTPS. As ações rodam no Git do host via argumentos separados, com verificação do diretório e da branch confirmada. O diff existente do Monaco alterna entre linha e lado a lado.
- **Divisória e sincronização.** Os dois lados compartilham cursor, cor e transição. A captura mede 4 px. A largura direita persiste por workspace e o duplo clique restaura seu padrão. A reconexão atualiza a raiz e os diretórios expandidos. A área de Git visível consulta também alterações no índice, que fica fora da observação normal dos arquivos.

## Verificações

- A bateria dirigida ampliada no Windows executou 598 casos. Houve 578 aprovações, 7 falhas e 13 ignorados. As mesmas sete falhas foram reproduzidas na revisão anterior em uma árvore separada. Elas afetam caminhos do Windows em testes de breadcrumbs, FS e Search, a expectativa de LF no Git e o teste simulado de carregamento do Monaco.
- O Typecheck passou. A repetição dirigida final passou em 68 de 68 casos, com sobreposição à bateria ampliada. [Repetição dirigida](direcionado.json)
- Playwright em Chromium verificou arraste, restauração, persistência após recarregar, reorganização e altura dos painéis, operações reais de arquivo e pasta, atualização externa, reconexão, busca com filtros e substituição, proteção de rascunho, diff no Monaco, stage, unstage, commit, branches, merge com conflito e abort. Push, Fetch e Pull foram exercitados pela interface com um remoto Git descartável em HTTPS local.
- O build do frontend e a compilação do adaptador Git/FS passaram. O preview integrado respondeu às rotas de status e histórico no Windows e rejeitou uma raiz externa com HTTP 403.
- [Bateria ampliada](final.json) · [Comparação com a revisão anterior](baseline.json) · [Playwright principal](browser-final.log) · [Explorer](browser-explorer.log) · [Playwright avançado](browser-avancado-final.log) · [Diff com rascunho e tema claro](browser-diff-rascunho.log) · [Preview integrado](preview.log)

## Limites da entrega

- O Graph visual e parte das opções de menus e submenus do VS Code seguem como diferenças. O histórico do Agent Window aparece na lista de ações do repositório. A integração usa um repositório raiz por workspace.
- Operações remotas aceitam HTTPS configurado no Git do servidor. Pull usa avanço rápido. A exclusão Git é de branch local integrada. A interface não oferece reset destrutivo. A exclusão do Explorer é permanente, com confirmação.
- O observador usa o limite existente de diretórios por workspace. Em árvores muito grandes ou pastas fora da cobertura do observador, pode ser necessária uma nova busca. A validação executável ocorreu em Windows. Debian headless, remotos SSH e a suíte integral permanecem sem prova nesta rodada.
- A barra esquerda, Personalizações, histórico de chats, Monaco e persistência de sessões foram exercitados na regressão dirigida. A matriz de fidelidade de todos os menus, atalhos e estados visuais ainda tem lacunas.

## Roteiro de homologação

Use um workspace de teste. O perfil de validação está disponível em [Agent Window local](http://127.0.0.1:5198/), na sessão **Sidebar fixture session**.

1. Passe o mouse na divisória direita. Confira a orientação, o cursor e a cor. Arraste para a esquerda, recarregue e confira a largura. Dê dois cliques e compare com a largura padrão.
2. No Explorer, abra o menu do cabeçalho e mostre Open Editors. Arraste Outline abaixo de Timeline, expanda duas seções, ajuste a altura e recarregue. Em arquivos descartáveis, crie, renomeie, copie, mova e confira o cancelamento da exclusão. Abra o menu de um arquivo, de uma pasta e do cabeçalho para comparar as opções.
3. No Search, digite uma expressão, alterne maiúsculas, palavra inteira e regex, e aplique filtros de inclusão e exclusão. Abra um resultado e confira a linha e a coluna. Faça uma substituição em arquivos descartáveis e deixe uma aba suja para conferir que ela é preservada.
4. No Source Control, modifique um arquivo de teste, abra o diff e alterne entre linha e lado a lado. Faça stage, unstage e commit. Confira o histórico e teste criar, trocar e excluir uma branch de teste. Use um remoto descartável para validar o envio e simule um merge em conflito.
5. Com Explorer ou Search aberto, altere arquivos pelo terminal e por outro processo. Confira a atualização sem F5 e observe seleção, expansão e foco. Reabra a mesma pasta e depois troque de workspace para conferir as preferências.

## Arquivos do aplicativo e testes modificados

- `platform/apps/workbench-v2/package.json`
- `platform/apps/workbench-v2/server.mjs`
- `platform/apps/workbench-v2/server/tsconfig.server.json`
- `platform/apps/workbench-v2/src/App.tsx`
- `platform/apps/workbench-v2/src/modules/explorer-search/__tests__/fsHost.test.ts`
- `platform/apps/workbench-v2/src/modules/explorer-search/__tests__/searchService.test.ts`
- `platform/apps/workbench-v2/src/modules/explorer-search/__tests__/watchClient.test.ts`
- `platform/apps/workbench-v2/src/modules/explorer-search/contract.ts`
- `platform/apps/workbench-v2/src/modules/explorer-search/core/constants.ts`
- `platform/apps/workbench-v2/src/modules/explorer-search/core/editor/editorService.ts`
- `platform/apps/workbench-v2/src/modules/explorer-search/core/fs/browserFsPort.ts`
- `platform/apps/workbench-v2/src/modules/explorer-search/core/git/browserGitPort.ts`
- `platform/apps/workbench-v2/src/modules/explorer-search/core/git/gitService.ts`
- `platform/apps/workbench-v2/src/modules/explorer-search/core/search/searchService.ts`
- `platform/apps/workbench-v2/src/modules/explorer-search/core/watchClient.ts`
- `platform/apps/workbench-v2/src/modules/explorer-search/index.ts`
- `platform/apps/workbench-v2/src/modules/explorer-search/server/fs/fsHost.ts`
- `platform/apps/workbench-v2/src/modules/explorer-search/server/fs/index.ts`
- `platform/apps/workbench-v2/src/modules/explorer-search/server/fs/searchEngine.ts`
- `platform/apps/workbench-v2/src/modules/explorer-search/server/fs/watcher.ts`
- `platform/apps/workbench-v2/src/modules/explorer-search/server/git/gitHost.ts`
- `platform/apps/workbench-v2/src/modules/explorer-search/server/git/index.ts`
- `platform/apps/workbench-v2/src/modules/explorer-search/server/vite-plugin-fs.ts`
- `platform/apps/workbench-v2/src/modules/explorer-search/ui/attach/changes/changes.css`
- `platform/apps/workbench-v2/src/modules/explorer-search/ui/attach/changes/ChangesPane.tsx`
- `platform/apps/workbench-v2/src/modules/explorer-search/ui/attach/changes/RepositoryActions.tsx`
- `platform/apps/workbench-v2/src/modules/explorer-search/ui/attach/diff/diff.css`
- `platform/apps/workbench-v2/src/modules/explorer-search/ui/attach/diff/DiffPane.tsx`
- `platform/apps/workbench-v2/src/modules/explorer-search/ui/explorer.css`
- `platform/apps/workbench-v2/src/modules/explorer-search/ui/ExplorerView.tsx`
- `platform/apps/workbench-v2/src/modules/explorer-search/ui/search/search.css`
- `platform/apps/workbench-v2/src/modules/explorer-search/ui/search/SearchPanel.tsx`
- `platform/apps/workbench-v2/src/modules/explorer-search/ui/search/SearchResults.tsx`
- `platform/apps/workbench-v2/src/shell/layoutState.ts`
- `platform/apps/workbench-v2/src/shell/sideBar/sideBar.css`
- `platform/apps/workbench-v2/src/shell/sideBar/SideBar.tsx`
- `platform/apps/workbench-v2/src/styles/app.css`
