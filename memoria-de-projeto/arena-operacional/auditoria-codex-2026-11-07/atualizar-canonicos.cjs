const fs=require('fs'),path=require('path');const repo=process.cwd(),docs=path.join(repo,'docs');
function prepend(name,text){const p=path.join(docs,name);fs.writeFileSync(p,text.trim()+'\n\n---\n\n'+fs.readFileSync(p,'utf8'));}
prepend('03 - ESTADO ATUAL.md',`# Estado vigente — auditoria Windows, consolidada em 08/11/2026

A Fatia 15 é **candidata à homologação humana dirigida, com ressalvas**. Não está homologada nem formalmente encerrada; não avançar no roadmap. Esta entrada substitui, para estado atual, os retratos históricos abaixo.

A auditoria independente partiu de \`7ab6a22\`. Correções locais, sem push: \`f48fd6d\` (Monaco/fechamento/recolher), \`0d4b30a\` (roteamento Personalizações), \`d7d62cf\` (smoke Git isolado) e \`80be501\` (split, gravação concorrente, navegação Search/SCM e estabilidade das casas nativas). Somente a cópia Arena foi alterada.

**Comprovado:** arquivo limpo fecha sem diálogo; dirty exige Salvar/Não Salvar/Cancelar; erro de escrita preserva texto; Save só fecha após gravar o snapshot correspondente e não limpa outro dono. Recolher/maximizar/alternar preservam modelos e rascunhos. Fechar divisão trata cada dirty; fechar a última aba principal preserva a secundária. Search pode abrir o primeiro arquivo; Changes seleciona o diff. Provedores/Config mantêm rascunhos ao trocar aba/layout/sessão. Personalizações conserva a custom view R-092.

**Medições:** typecheck EXIT 0; gate final 139 = **126 aprovados / 0 falhas / 13 ignorados**, 12 arquivos; oito roteiros Playwright reais com 38 verificações; smoke Git real isolado 1/1 em 11 s. Integral Windows anterior aos últimos ajustes: 1535 = **1469 aprovados / 36 falhas / 30 ignorados**, 156 arquivos. Não é suíte global verde. Falhas e ignorados estão enumerados e classificados no relatório externo. Os 32 ignorados históricos foram reconciliados: dois casos exclusivos Windows executaram aqui. ESLint ampliado conserva 20 erros herdados de App/index; novas superfícies: zero erros, quatro avisos de Fast Refresh (um novo).

**Donos preservados (RNF15-2):** o hook do shell possui abas nativas e MRU; EditorService possui grupos/dirty; a UI do módulo possui recursos Monaco. O portal estável move uma única superfície e preserva o estado interno das casas, sem duplicar gerenciador no App. Core/server congelados do Explorer e terminal não foram modificados. E15-d mantém a rede física de rollback: remoção exige autorização expressa do dono.

**Limites:** F5 restaura abas/modos e conteúdo salvo; rascunhos não salvos não persistem. Não houve validação com chave/provedor real, inferência IA, pacote de produção ou homologação de terminal. Ocorrência histórica de Canceled do Monaco foi preservada; replay atual do layout terminou sem pageerror.

**Próxima ação:** dono inspeciona e decide a homologação, considerando essas ressalvas, e decide E15-d separadamente. O relatório detalhado fica fora do repo em \`../arena-operacional/auditoria-codex-2026-11-07/RELATORIO.md\`; testes/comandos no canônico 09, roteiro humano existente e painel operacional. A instância de inspeção usa perfil próprio em http://127.0.0.1:5174/; testes usam 5199.

## Histórico anterior — não tratar como medição atual`);
const decisions=path.join(docs,'05 - DECISOES.md');fs.appendFileSync(decisions,`\n\n## D177 — Correções técnicas da auditoria Fatia 15, sem homologação (08/11/2026)\n\nA inspeção independente de \`7ab6a22\` comprovou defeitos de ciclo de vida e fechamento. O atendente de fechamento pertence à montagem que o registrou; cleanup antigo não retira um novo. Fechamento limpo consulta EditorService; dirty passa por Save/Don't Save/Cancel. Save só marca o snapshot realmente gravado; texto digitado durante IO e outros donos permanecem dirty. Fechar uma divisão repete a decisão para cada arquivo, sem descarte coletivo implícito.\n\nModelos Monaco são recursos de UI por serviço/sessão, preservados ao desmontar o host e liberados ao fechar de fato ou dispor o módulo. Abas/grupos/dirty continuam no EditorService. O shell move uma instância visual estável por portal, mantendo Provedores/Config donos de seus formulários. Presença é derivada do estado/captura R-040 já existente; não há cópia de estado dos formulários nem novo gerenciador de abas no App.\n\nContexto de sessão e intenção explícita de navegação Search/SCM são aditivos no contrato do módulo. Restauração não emite intenção de navegação nem rouba seleção nativa. O hook do shell continua dono de abas nativas/MRU. Personalizações mantém R-092; apenas a guarda HTTP passa a encaminhar ao handler já existente.\n\nEvidências e limites estão em 03/09 e no relatório operacional externo. Esta decisão técnica não homologa Fatia 15, não autoriza remover a rede E15-d e não abre fatias seguintes. Não houve alteração dos contratos congelados core/server, de segurança ou do terminal.\n`);
prepend('07 - HISTORICO.md',`# 08/11/2026 — consolidação da auditoria independente da Fatia 15

- Base verificada \`7ab6a22\`, trabalho somente na cópia Arena. Commits locais \`f48fd6d\`, \`0d4b30a\`, \`d7d62cf\` e \`80be501\`; sem push. Causas e proprietários registrados em D177.
- Correções comprovadas por regressões vermelhas antes e verdes depois: atendente de X, fechamento limpo, retenção Monaco, split com vários dirty, snapshot de gravação/isolamento entre sessões, erro no segundo painel, primeiro Search, seleção SCM, principal vazio com secundário e rascunhos nativos entre layouts.
- Typecheck final zero diagnósticos; gate final 126/0/13 (139, 12 arquivos); oito roteiros reais, 38 verificações; Git real isolado 1/1. Integral anterior aos últimos ajustes 1469/36/30 (1535, 156 arquivos), com todas as falhas/ignorados preservados e classificados. Não houve novo skip. Comparação de lint confirmou 20 erros herdados em App/index.
- Roteiro perigoso que apagava perfil real foi substituído por perfil/fixture descartáveis. Smoke Git exige raiz externa marcada e conferida pelo HTTP. A instância do dono é separada da automação.
- Estado vigente em 03; medições e limites em 09; relatório/painel fora do repositório. Sem homologação humana, sem encerramento formal, sem avanço do roadmap. E15-d preservada até autorização expressa.`);
prepend('06 - PROXIMAS FASES E DIVIDAS.md',`# Nota vigente — auditoria Fatia 15 em Windows (08/11/2026)

A auditoria não abriu fatias seguintes. Fatia 15 aguarda homologação humana dirigida e decisão expressa sobre E15-d. Ver 03 e D177.

Dívida de portabilidade automatizada: a integral medida teve 36 falhas em fixtures/asserts com POSIX, URI, separadores e CRLF; classificadas individualmente no relatório externo. Corrigir em trabalho próprio autorizado, sem alterar produção congelada apenas para satisfazer testes. Há 30 ignorados históricos ainda sem prova integral substituta (13 App, 9 TerminalPanel, 1 coverageIntegration, 2 iconLabels, 4 Linux, 1 EXDEV); não foram convertidos em aprovados. O legado Git inconclusivo ganhou prova real isolada 1/1; isso não aprova todo E2E antigo.

Lint permanece com 20 erros herdados em App/index, comparados com a base sem mexer no checkout; quatro avisos nas superfícies verificadas, um novo de Fast Refresh. A ocorrência histórica Canceled do Monaco permanece rastreável; o replay final de layout passou sem pageerror. Não há indicação de perda de conteúdo nos fluxos finais.

Limite de produto a considerar no aceite: F5 não persiste texto dirty. Salvar antes de recarregar. Provedor real/IA, terminal humano, sites externos arbitrários e pacote de produção não receberam homologação nesta auditoria.`);
prepend('08 - HOMOLOGACAO.md',`# Situação de aceite — Fatia 15 (08/11/2026)

**Não homologada.** O candidato corrigido passou pelos fluxos dirigidos da auditoria; a suíte integral Windows continua com 36 falhas e 30 ignorados classificados em 09/relatório. A decisão humana é exclusivamente do dono. Não encerrar a Fatia 15 nem avançar o roadmap por inferência dos testes focais.

Usar o roteiro existente de homologação da Fatia 15 em perfil descartável. Conferir fechamento limpo imediato, as três escolhas do dirty, erro de Save, divisão com dois dirty e preservação de rascunhos ao recolher/restaurar. F5 restaura conteúdo salvo; salvar antes de recarregar. Provedores/Config são abas; Personalizações mantém a tela R-092. E15-d exige decisão expressa separada para remover fisicamente a rede de rollback.`);
prepend('09 - TESTES E AMBIENTE.md',`# Auditoria independente Windows — consolidação 08/11/2026

Base \`7ab6a22\`; código final \`80be501\`. Nenhuma homologação humana declarada. Evidências completas fora do repo em \`../arena-operacional/auditoria-codex-2026-11-07/evidencias\`; relatório externo enumera cada falha, teste ignorado, gravidade, impacto e efeito sobre aceite dirigido.

| Verificação | Resultado medido | Limite |
|---|---|---|
| Runtime oficial Node 26.13.0 / npm 11.20.0 | 3/3; SQLite e PTY carregados | download oficial com SHA256 conferido |
| Typecheck final | EXIT 0, zero diagnósticos | typecheck-entrega-final.log |
| Gate final atual | 139 = 126 pass / 0 fail / 13 skip, 12 arquivos | gate-entrega-final.json; skips App herdados |
| Integral Windows anterior às últimas correções | 1535 = 1469 pass / 36 fail / 30 skip, 156 arquivos | integral-final.json; não declarar verde nem medida sobre o último código |
| Playwright real, oito roteiros atuais | 38 verificações passaram | replay-resumo.json e replay-fluxo*.log; não somar aos unitários |
| E2E legado Git isolado | 1/1 em 11 s; stage/unstage/discard reais | fixture externa marcada, raiz HTTP conferida |
| ESLint App/index comparado à base | mesmos 20 erros herdados | lint-baseline-comparison.json; não é lint global verde |
| ESLint superfícies finais | 0 erros / 4 avisos Fast Refresh | lint-superficies-final.log; inclui um novo aviso do portal |

As 36 falhas são: worktrees 1 (CRLF); fsHost 2 e searchEngine 2 (URI); territorio 1 (POSIX); gitHost 10 (mkdir como executável); executorComando 4 e agir/rotas 5 (/bin/sh/comandos POSIX); fronteiras agir 3, config 3, conversa 2, provedores 3 (separadores). Testes/fonte congelada não foram alterados para esconder falhas. Gravidade média de cobertura: impedem declarar suíte global verde; isoladamente não demonstram defeito dos fluxos Fatia 15 auditados. Detalhes e erros originais no relatório/JSON.

Dos 32 skips históricos, dois exclusivos Windows executaram aqui. Restam 30: App 13, TerminalPanel 9, coverageIntegration 1, iconLabels 2, helper Linux 4, EXDEV 1. Não houve skip novo. Execuções com filtro \`-t\` mostram casos não selecionados; esses não foram contados como novas quarentenas.

O teste longo Browser inicialmente atingia 20 s depois de cumprir a navegação até os últimos fechamentos; instrumentação temporária comprovou o percurso e foi removida. Só esse caso recebeu orçamento de 60 s, mantendo todos os asserts; executou integralmente em 24,33 s e passou no gate final. A sonda concorrente de Save usa marcadores únicos: uma repetição com marcador estático falhou por texto já gravado; log da fixture incorreta preservado e repetição válida passou. Não se confunde falha do ensaio com defeito do produto.

Para reproduzir, usar \`platform/scripts/project.ps1\` e \`AGENTE_WINDOW_TEST_ROOT\` fora do repo; limitar Vitest a \`--maxWorkers=1 --minWorkers=1\` nesta máquina. O gate focal inclui centerCodeEditor, centerSaveRouting, modelResources, App, faixaDeAbasProtecao, persistenciaNativas, frontier do Explorer, searchSessionContext, moduleNavigation, centerFrontier, centerFrontierApp e stableEditorSurface. O log guarda a linha completa executada. Os dois servidores usam perfis isolados; não executar testes na instância de inspeção do dono.

RNF15-2: App apenas liga contexto/intenção e posiciona portal. Hook nativo possui abas/MRU; serviço possui grupos/dirty; recursos Monaco ficam na UI do módulo. Sem importação IA nova no Bairro 1. Diretórios congelados core/server e terminal intocados. Rascunhos nativos conservam a instância, sem copiar seu estado para o síndico. Ver D177.

Provas de navegador: clean/dirty nas duas superfícies e divisão; Save/Don't Save/Cancel; bytes e falha HTTP; edição durante IO; sessões com mesma URI; recolher/maximizar/undo; Outline/breadcrumbs; Browser histórico/viewport/reload/F5; ordem nativa; Search primeiro arquivo/seleção SCM; formulários nativos e gravação Config/F5. F5 não persiste texto dirty. Ocorrência histórica Canceled do Monaco registrada, sem supressão; replay atual de layout sem pageerror. Sem chave real, IA, pacote de produção ou homologação terminal.`);
prepend('ENTREGA-CODEX-FATIA15.md',`# Atualização de entrega — 08/11/2026

A auditoria independente da base \`7ab6a22\` foi executada e recebeu correções locais até \`80be501\`. Consultar primeiro o estado vigente em 03 e as medições em 09; o conteúdo anterior abaixo descreve a entrega recebida. O candidato aguarda homologação humana dirigida, com ressalvas explícitas. E15-d não foi removida nem homologada. Relatório e evidências ficam na pasta operacional externa; não avançar o roadmap.`);
prepend('ROTEIRO-HOMOLOGACAO-FATIA15.md',`# Complemento vigente — inspeção do candidato corrigido (08/11/2026)

As medições atuais estão em 09. Nenhuma marca histórica de teste abaixo representa aprovação humana.

1. Abra dois arquivos descartáveis: o X de um arquivo limpo deve fechar imediatamente; o dirty deve oferecer Salvar/Não Salvar/Cancelar. Em Salvar, confira o conteúdo real no disco antes de considerar o fechamento correto. Cancelar conserva o texto.
2. Repita no modo maximizado e na divisão. Com dois arquivos dirty no grupo secundário, fechar a divisão pede decisão para cada um; cancelar o segundo conserva esse arquivo. Fechar a última aba principal mantém a secundária acessível.
3. O X ao lado de maximizar recolhe a superfície inteira. Restaurar deve conservar abas, ativa, texto e dirty. Esse X não fecha os arquivos.
4. Provedores/Config: digite um rascunho descartável, alterne abas, maximize e recolha/restaure. O rascunho deve continuar. Não forneça chave real para este ensaio. Salvar configurações deve persistir no perfil de inspeção.
5. Salve os arquivos antes de F5: o contrato restaura abas/modos e conteúdo salvo; não promete recuperação de rascunho dirty. Busca/Files/Changes continuam acessíveis pela sidebar/cabeçalho, sem botões redundantes no menu do visualizador.

A decisão de aceite e a autorização de remoção física E15-d são do dono. Os resultados técnicos não as substituem.`);
console.log('Documentos existentes atualizados; nenhuma nova fonte canônica criada.');
