# SPEC candidata — delegação multiagente

28/12/2026. Base arena@db46292. [Arquitetura](ARQUITETURA.md) e [decisões gerais](COMECE_AQUI.md). Documento de proposta. As escolhas de autoridade e escopo precisam de aprovação antes de implementação.

## Objetivo

O agente principal delega tarefas delimitadas a filhos, acompanha progresso e recebe resultados identificados. O usuário pode inspecionar o trabalho sem deslocar automaticamente seu foco. Multiagente deve continuar isolado por sessão, chat e execução.

## Infraestrutura existente

Caminhos relativos a platform/apps/workbench-v2.

| Dono | Evidência | Reuso |
|---|---|---|
| Agir | src/bairros/2-inteligencia/casas/agir/server/agir.ts, OpcoesAgir e rodarAgir | Mesmo loop, vizinho do provedor, ferramentasPermitidas, executores, aprovação e AbortSignal |
| Registro de runs | agir/server/rotas.ts, ExecucaoAgir e mapas de execução | Extrair porta compartilhada se preciso; não duplicar registro vivo |
| Cancelamento | agir/server/rotas.ts, cancelamento e espera de efeitos | ACK após invalidação de aprovações e término do efeito mutável |
| Autoridade | src/server/session-persistence/agirContext.ts, resolverContextoAgir | Chat pertence ao snapshot persistido; raiz vem do catálogo |
| Cliente | src/services/sessions/execucaoDeConversa.ts | Identidade, ouvintes e decisões por sessão/chat/execução |
| Publicação | src/server/session-persistence/index.ts, gravarExecucaoAgir | Fila e transcript existentes, eventos idempotentes |
| Provedores | Casa Provedores e porta vizinho | Modelo, capacidades e credenciais com o dono atual |
| Ferramentas | agir/contract.ts | Acrescentar delegação pelo contrato/catálogo e política existentes |

Não há uma ferramenta de delegação ou relação pai/filho equivalente nos caminhos examinados. Criar chat comum na UI altera seleção e não cria execução filha válida no servidor. O campo anterior de uma execução significa continuação e não deve ser reutilizado para filiação.

## Referência VS Code 1.151.1

- runSubagentTool.ts, em src/vs/workbench/contrib/chat/common/tools/builtinTools, configura contexto, ferramentas e modelo, aplica aninhamento/cancelamento e aguarda invokeAgent.
- agentSideEffects.ts, em src/vs/platform/agentHost/node, correlaciona subagent_started/completed, chat, turno, chamada do pai e cancelamento.
- Adaptadores codex/claude recebem eventos dos respectivos runtimes.
- openSubagentChat.contribution.ts liga a abertura visual. A superfície não executa o filho.

Os caminhos local e Agent Host não têm comportamento idêntico. Não copiar SDKs ou limites do original como requisitos automáticos do nosso produto.

## Encaixe proposto

Uma unidade de orquestração no dono Agir, ou casa própria quando a revisão justificar, controla exclusivamente as delegações. O loop existente executa cada filho. A prefeitura injeta portas de contexto, catálogo, journal, publicação e provedores. UI recebe projeções e comandos. App só monta e conecta.

Portas conceituais — solicitar delegação idempotente; criar contexto filho; iniciar execução; consultar/publicar estado; cancelar filho ou árvore; persistir resultado e entregá-lo ao pai. Fixar payloads e nomes finais no contrato aprovado da primeira fatia.

## Identidade e dados duráveis

Persistir no mesmo catálogo/journal a identidade da delegação, chave idempotente, sessão/chat/run/geração do pai, pai imediato, chat/run do filho, tarefa, referências de contexto autorizadas, versão da autoridade, modelo resolvido, estado, motivo, identidade do resultado e sua entrega ao pai.

Histórico e eventos continuam no transcript existente. Não manter duas fontes autoritativas do estado. Credenciais e recibos de aprovação não entram no prompt do filho. Gravar quais referências de contexto foram selecionadas, sem duplicar todo o histórico indiscriminadamente.

## Ciclo de vida candidato

Estados conceituais — solicitado, aguardando capacidade/autoridade, registrado, executando, aguardando aprovação, cancelando, concluído, falhou ou interrompido. A implementação deve fechar transições e motivos compatíveis com o registro atual.

1. Validar o pai vivo, geração, ferramenta, contexto e capacidade de modelo.
2. Registrar a delegação idempotente e o contexto autorizado antes de executar.
3. Iniciar pelo executor existente sem segurar a fila durante modelo/ferramentas.
4. Emitir eventos vinculados ao filho e à chamada do pai. Navegação da UI não altera o destino.
5. Persistir resultado ou motivo terminal e marcar a entrega ao pai uma única vez.
6. Cancelamento invalida aprovações e aguarda efeitos. Resultado atrasado não ressuscita execução.
7. Reinício mantém a relação e informa interrupção/revisão conforme a recuperação atual. Não refazer chamadas ou efeitos automaticamente.

Uma delegação só pode usar ferramentas e recursos que a autoridade efetiva permite ao filho. Autoridade do pai é teto, não cópia automática de cartões ou grants. O servidor revalida cada efeito.

## Primeira entrega recomendada para discussão

Delegação de nível único com tarefas delimitadas e retorno ao pai. Provar duas tarefas distintas com conclusão fora de ordem, navegação simultânea e falha/cancelamento individual.

Recomendação inicial de validar pesquisa/leitura antes de edição concorrente. Essa recomendação não é uma restrição aprovada. Se o proprietário pedir edição já na primeira entrega, a SPEC deve acrescentar coordenação de escrita ou worktree por tarefa e provas de conflito. Chats diferentes não isolam o disco.

Filhos que criam filhos, comunicação posterior ao filho e trabalho destacado do pai podem ser fases próprias. Definir concorrência e orçamento por configuração aprovada, sem inventar números.

## Matriz de aceite futura

| Cenário | Resultado esperado |
|---|---|
| Duas tarefas, término invertido | Resultados corretos e uma entrega de cada resultado ao pai |
| Navegar para outro chat | Nenhum progresso, aprovação ou resposta migra de dono |
| Pai/filho/geração forjados | Recusa no servidor |
| Filho tenta recurso além do escopo | Recusa; nenhuma ampliação por delegação |
| Aprovação do pai transplantada | Não autoriza o efeito do filho |
| Cancelamento e decisão tardia | Sem reinício ou efeito adicional |
| Retry da mesma delegação | Um filho lógico, sem duplicação |
| Falha de um filho | Os demais estados continuam corretos |
| Reinício em voo | Relação recuperável e interrupção honesta, sem replay automático |
| Exclusão do chat ou sessão | Tratar filhos ativos conforme política aprovada; sem órfãos |
| Modelo incompatível | Indisponibilidade explícita |
| Uso e custo | Separar medido, estimado e indisponível |
| Edição, se aprovada | Conflito por arquivo/worktree comprovadamente tratado |

## Decisões bloqueantes

- Ferramentas de leitura somente ou edição já na primeira fase.
- Concorrência configurável, padrão e limites de orçamento.
- Seleção de contexto e visibilidade de dados compartilhados.
- Modelo herdado ou seleção independente autorizada.
- Parar o pai cancela a árvore ou admite filhos destacados.
- Filho como chat reabrível, execução inspecionável ou ambas as superfícies.
- Modos e autorizações em que delegação é anunciada.
- Tratamento de filho ativo ao fechar/excluir pai e ao desligar a função.

## Compatibilidade e reversão

Campos/eventos aditivos; ausência de filiação significa chat comum. Desabilitar a criação de filhos não apaga registros anteriores. Relações pendentes continuam inspecionáveis e canceláveis. Migração é versionada no SQLite existente. Cliente anterior não pode reclassificar filho como chat executável comum.

O detalhamento da tabela/journal e da compatibilidade deve preceder a implementação. Esta pesquisa não executou produto, testes ou migração e não comprova prontidão funcional.
