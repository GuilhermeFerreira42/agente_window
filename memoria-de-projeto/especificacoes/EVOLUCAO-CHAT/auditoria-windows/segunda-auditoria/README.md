# Segunda auditoria • além das capturas enviadas

**Próxima tarefa da Arena.** Corrigir a candidata `candidato/entrada-chats-interface`, base [c6206a8](https://github.com/GuilhermeFerreira42/agente_window/commit/c6206a83b5ac5d0be152300f4f7bd5b730eb15b6) ou descendente verificado. Esta lista complementa os [43 cenários](../README.md) e reabre pontos do [relatório anterior](../RELATORIO-ARENA-2026-12-31.md) que passaram em testes de presença, mas falham em interação. Não desfazer o que o proprietário já aprovou visualmente. A tarefa inclui descobrir outras diferenças.

## Primeiro reproduzir

No Windows, Chromium via Playwright em 5174, perfil de navegador novo, Explorer à direita, lateral aberta. Os 42 testes anteriores passaram. A [prova adicional](auditar.mjs) gerou [16 verificações](execucao.json), 5 passaram e 11 falharam, sendo 5 falhas de geometria em 3 larguras. A amostra não mede a cobertura total. Para reproduzir, importar a função auditar no teste Playwright da Arena e passar a página já carregada. Preparar dados fictícios em servidor descartável. A sessão deve ter duas guias e a primeira estar ativa com quatro perguntas completas, sem histórico paginado anterior. Deixar Explorer à direita e iniciar em 1440 × 900. Não usar conta ou banco reais.

```js
const { auditar } = await import(process.env.AUDITORIA_URL) // URL file:///.../segunda-auditoria/auditar.mjs
const resultados = await auditar(page)
console.table(resultados)
expect(resultados.filter(r => r.status !== 'PASSOU')).toEqual([])
```

Se trocar seletores, ajustar apenas a localização dos controles e preservar as verificações. A sonda atual não cobre todos os novos itens. Criar testes adicionais por comportamento. Normalizar idioma e tema nas medições, sem copiar a paleta do original.

## Correções reproduzidas • primeira entrega

| ID | O que acontece em c6206a8 | Aceite |
|---|---|---|
| N01 | Painéis cobertos pelo Explorer ou fora da janela. | Reposicionar e limitar pela área utilizável. Rolar internamente e manter todas as ações visíveis por teclado. Testar também painel dividido, lateral redimensionada, zoom e altura pequena. |
| N02 | Clicar no marcador fixa a lista de perguntas. Clicar na mensagem ou abrir permissões não a fecha. Os dois painéis se sobrepõem. | Fechar ao sair, clicar fora, trocar guia ou abrir outro menu. Preservar o movimento do ponteiro até a lista. |
| N03 | Enter no marcador abre a lista mas deixa foco no botão. Tab percorre outros pontos. | Um ponto de entrada por teclado. Enter ou Espaço abre e foca a pergunta corrente ou a primeira. |
| N04 | Seta para cima na primeira linha pula à última. | Parar na borda. Se houver histórico anterior, oferecer carregamento real. Home e End mudam de extremo. |
| N05 | Esc dentro de uma pergunta devolve o foco ao BODY. | Devolver ao acionador. Enter na linha salta para o turno e encerra a lista. |
| N06 | Com duas guias, seta direita ou End move foco para a segunda, mas a primeira continua selecionada. | Abrir o chat focado em setas, Home e End. Conferir corpo, rascunho, seleção da lateral e aria-selected juntos. |
| N07 | Nova seta direita na última guia volta à primeira. | Não circular nas bordas. Rolar o necessário para revelar a guia ativa. |
| N08 | Os dois acionadores de modo e permissão abrem ambas as seções. | Abrir expandida apenas a seção acionada, com resumo da outra. Testar alternância, retorno do foco e Esc sem mudança de autorização. |
| N09 | Com foco na linha da sessão, Ctrl+Alt+F e F3 não abriram a busca. | Abrir e focar a busca da lateral apenas nesse contexto. Esc retorna à árvore. Não capturar digitação do compositor ou editor. |
| N10 | Ao procurar por zz-inexistente-zz, permanece uma linha porque a sessão ativa ignora o filtro em domain/sessionsList.ts:184. | Distinguir sessão aberta de correspondência. Mostrar zero resultados e limpar busca sem perder a conversa. Se o contrato local exigir manter a ativa, separá-la e identificá-la como fora do filtro. |
| N11 | Cartão aberto só com mouse permaneceu após Esc com foco no compositor, mas fechou com foco na linha. | Dispensar a dica sem roubar foco nem cancelar outra operação. Verificar scroll, resize, troca rápida de linha e coexistência com menus. |

### Provas e medidas

[Interação e foco](sondagem.json) · [Guias e busca](abas.json) · [Foco na lateral](lateral.json) · [Dimensões locais](compacta.json) · [VS Code ao vivo](orig-live.json) · [Visibilidade dos painéis](visibilidade.json).

Em cada painel, amostrei 32 pontos horizontais no meio da altura com elementFromPoint. Contagem de pontos que atingem o próprio painel, não percentual de pixels. Confirmar também cada botão individualmente.

| Janela | Permissões | Perguntas |
|---|---:|---:|
| 1440 × 900 | 32 | 32 |
| 1024 × 600 | 32 | 32 |
| 850 × 600 | 28 | 32 |
| 720 × 600 | 18 | 26 |
| 610 × 600 | 10 | 18 |

Em 610 px, o painel começa em x≈372 e mede 320 px. Oito pontos caíram fora da janela e 14 sob outra superfície. Rever ancestral com overflow, posicionamento e ordem de empilhamento. Aumentar apenas z-index não resolve a parte fora da tela.

![Painel parcialmente coberto em 610 px](corte610.png)

| Ação | Original ao vivo | Candidata |
|---|---|---|
| Abrir modo | [300 × 200, modo aberto](../controles/original-modo.png) | [320 × 560, ambos abertos](modo.png) |
| Abrir permissões | [300 × 256, permissões abertas](../controles/original-permissoes.png) | [320 × 560, ambos abertos](permissao.png) |

As dimensões são amostras. O idioma e as opções disponíveis variam. Não impor altura fixa, esconder decisões ou inventar permissões. Esc retornou ao botão de permissões na candidata, preservar.

## Diferenças por leitura de código • segunda entrega

Conferidas contra Microsoft VS Code Desktop 1.150.0, revisão c1c08d4bc39acf595a956a93846b9cd257d466af. O alvo 9222 permitiu conferir controles sem login. Os gestos de histórico autenticado no original abaixo vêm do código. Não afirmar execução ao vivo desses gestos. Os números locais partem de platform/apps/workbench-v2/src.

| ID | Como chegar e o que comparar | Referência e destino |
|---|---|---|
| N12 | **Prioridade de segurança.** Na árvore, Delete aciona arquivamento no original. Na réplica a linha chama onDelete. Não testado com dados reais. Verificar em fixture a ação reversível de concluir/arquivar, mantendo exclusão explícita com confirmação. Não apagar via atalho. | [Atalho](https://github.com/microsoft/vscode/blob/c1c08d4bc39acf595a956a93846b9cd257d466af/src/vs/workbench/contrib/sessions/browser/views/sessionsListActions.ts#L2002) e [exclusão separada](https://github.com/microsoft/vscode/blob/c1c08d4bc39acf595a956a93846b9cd257d466af/src/vs/workbench/contrib/sessions/browser/views/sessionsListActions.ts#L2163). SessionSidebar.tsx:269. |
| N13 | Em item elegível verificar Shift+U e Shift+I, menu de lida/não lida, indicador e persistência. Não confundir leitura, conclusão e arquivamento. | [Leitura](https://github.com/microsoft/vscode/blob/c1c08d4bc39acf595a956a93846b9cd257d466af/src/vs/workbench/contrib/sessions/browser/views/sessionsListActions.ts#L833). Verificar capacidade de persistir antes de expor. |
| N14 | Duplo clique em título de sessão ou filho habilitado deve iniciar renomeação local. Escape cancela, Enter confirma uma vez, sem abrir destino errado ou disparar salvamento no blur após cancelar. | [Sessão](https://github.com/microsoft/vscode/blob/c1c08d4bc39acf595a956a93846b9cd257d466af/src/vs/workbench/contrib/sessions/browser/views/sessionsListRenderers.ts#L1582) e [filho](https://github.com/microsoft/vscode/blob/c1c08d4bc39acf595a956a93846b9cd257d466af/src/vs/workbench/contrib/sessions/browser/views/sessionsListRenderers.ts#L831). Aproveitar F2 existente. |
| N15 | Duplo clique e menu de contexto da guia nomeada. Respeitar permissões, evitar ações indevidas em guia provisória. Clique no título simples inicia edição quando permitido. | [Guias](https://github.com/microsoft/vscode/blob/c1c08d4bc39acf595a956a93846b9cd257d466af/src/vs/workbench/contrib/sessions/browser/parts/chatCompositeBar.ts#L693), [título](https://github.com/microsoft/vscode/blob/c1c08d4bc39acf595a956a93846b9cd257d466af/src/vs/workbench/contrib/sessions/browser/parts/sessionHeaderBar.ts#L207). ChatPanel.tsx:733–770. |
| N16 | Botão central fecha o painel principal ou a guia paralela conforme o alvo. Não excluir histórico. Arraste interrompido não pode fechar guia. Testar apenas em fixture. | [Botão central e drag](https://github.com/microsoft/vscode/blob/c1c08d4bc39acf595a956a93846b9cd257d466af/src/vs/workbench/contrib/sessions/browser/parts/chatCompositeBar.ts#L557). Mapear divisão e referência de chat só quando suportadas. |
| N17 | Muitas guias e títulos longos. Verificar truncamento, foco, rolagem, fechamento no hover e encaixe da aba ativa no fundo do painel. A réplica usa sombra inferior de 2 px. | [Barra e estilos](https://github.com/microsoft/vscode/blob/c1c08d4bc39acf595a956a93846b9cd257d466af/src/vs/workbench/contrib/sessions/browser/parts/media/chatCompositeBar.css). Tema moderno é condicional. Conferir app.css:1375–1417. |
| N18 | No painel de perguntas, a réplica usa 320 px, cabeçalho e duas linhas por item de 46 px. A referência usa lista de 260 px, texto em uma linha e detalhes sob demanda. | [Painel](https://github.com/microsoft/vscode/blob/c1c08d4bc39acf595a956a93846b9cd257d466af/src/vs/workbench/contrib/chat/browser/promptTimeline/media/promptTimeline.css#L658), [linhas](https://github.com/microsoft/vscode/blob/c1c08d4bc39acf595a956a93846b9cd257d466af/src/vs/workbench/contrib/chat/browser/promptTimeline/media/promptTimeline.css#L780). Preservar descrição acessível. |
| N19 | Passar rapidamente pelos pontos não deve abrir a lista. Original aguarda 300 ms e amostra até 50 pontos conforme altura. Réplica abre imediatamente e limita a cinco. Verificar 2, 5, 20 e 80 perguntas, início, meio e fim. | [Amostragem](https://github.com/microsoft/vscode/blob/c1c08d4bc39acf595a956a93846b9cd257d466af/src/vs/workbench/contrib/chat/browser/promptTimeline/promptTimelineGutterRail.ts#L28), [foco](https://github.com/microsoft/vscode/blob/c1c08d4bc39acf595a956a93846b9cd257d466af/src/vs/workbench/contrib/chat/browser/promptTimeline/promptTimelineGutterRail.ts#L251), [Esc](https://github.com/microsoft/vscode/blob/c1c08d4bc39acf595a956a93846b9cd257d466af/src/vs/workbench/contrib/chat/browser/promptTimeline/promptTimelineGutterRail.ts#L357), [teclas](https://github.com/microsoft/vscode/blob/c1c08d4bc39acf595a956a93846b9cd257d466af/src/vs/workbench/contrib/chat/browser/promptTimeline/promptTimelineGutterRail.ts#L598). ChatPanel.tsx:938–990. |
| N20 | Busca por palavras em campos diferentes, grupo, pasta, ramo e chat filho. Mostrar onde houve correspondência e realçar termo. Hoje há substring única concatenada. Não fabricar dados de PR ou host. | [Busca](https://github.com/microsoft/vscode/blob/c1c08d4bc39acf595a956a93846b9cd257d466af/src/vs/workbench/contrib/sessions/browser/views/sessionsListSearch.ts#L16), [atalhos](https://github.com/microsoft/vscode/blob/c1c08d4bc39acf595a956a93846b9cd257d466af/src/vs/workbench/contrib/sessions/browser/views/sessionsListActions.ts#L1593). domain/sessionsList.ts:91. |
| N21 | Vista compacta da lateral e densidade por item. Referência distingue sessão normal 54, compacta 28, chat rápido 28 e seção 26 px antes de variações. A réplica mediu 48 px na sessão. Conferir metadados, filhos e ações pendentes. | [Delegado da árvore](https://github.com/microsoft/vscode/blob/c1c08d4bc39acf595a956a93846b9cd257d466af/src/vs/workbench/contrib/sessions/browser/views/sessionsListRenderers.ts#L374), [comando](https://github.com/microsoft/vscode/blob/c1c08d4bc39acf595a956a93846b9cd257d466af/src/vs/workbench/contrib/sessions/browser/views/sessionsListActions.ts#L1449). Não trocar um valor global para todos os casos. |
| N22 | Reabrir C04, C08 e C10. Os modos e guias continuam planos, cabeçalhos repetem avatar e nome, e o erro pode separar dois resumos. Comparar menus aninhados, transições de atividade e turnos curtos e longos. | [Menu](../controles/video-a523c3f9.png), [atividade](../controles/replica-inicial.png). Não ocultar erros, aprovações ou informações de autoria necessárias. |

Para N06 e N07 consultar [seleção e bordas](https://github.com/microsoft/vscode/blob/c1c08d4bc39acf595a956a93846b9cd257d466af/src/vs/workbench/contrib/sessions/browser/parts/chatCompositeBar.ts#L524). Os itens N12–N22 pedem verificação de capacidades, não autorização para instalar serviços, ampliar permissões, trocar o modelo de dados ou importar infraestrutura do VS Code.

## Como encerrar a nova rodada

Usar a lista como ponto de partida. Inspecionar também o que não aparece nas fotos. Percorrer cada região com mouse e teclado, inventariar controles por árvore acessível, abrir menus e submenus, testar vazio, carregando, erro, desabilitado, texto longo, foco, seleção, Escape, clique externo, redimensionamento, zoom, F5 e mudança de chat. Cobrir anexos, menções, seletor de modelo, contexto, rodapé, cópia, busca, rascunhos e atividade ao vivo com provedor falso. Cruzar os 43 cenários com N01–N22 e acrescentar novos IDs para descobertas próprias. Manter Nova sessão e Personalizações, temas locais e proteções de dados. Não acrescentar automações nem multiagente.

Para cada divergência, entregar cenário reproduzível, evidência do original ou referência exata de código, teste que falhou antes e passou depois, capturas comparáveis e SHA. Não usar presença de CSS, existência do botão ou testes verdes como prova de interação. Repetir a matriz de tamanhos com e sem Explorer e com painéis divididos. Registrar os casos inacessíveis como NÃO VERIFICADO. Aplicar limites e ciclos do [plano anterior](../README.md). Não depender de novos prints do proprietário. Não publicar dados reais. Publicar commits de implementação só na candidata e relatório na memória, sem merge ou homologação.
