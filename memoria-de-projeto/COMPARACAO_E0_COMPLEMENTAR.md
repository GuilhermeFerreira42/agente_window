# E0 complementar — confronto e encaminhamentos para E1

12/11/2026 · análise estática · proposta, sem aprovação arquitetural ou implementação.

## Resultado

O relatório complementar reforça a direção de aproveitar Personalizações, compositor e Agir. Seus acréscimos úteis são explicitar procedência, revisão, revogação e os testes de escopo. Entretanto, identidade sem workspace, tratamento de persistência como já transacional e proposta de outro endereço/estrutura para Personalizações precisam ser corrigidos antes de E1. Não há descoberta complementar que justifique outro runtime, interface, bairro ou framework.

Esta comparação precede a elaboração da [especificação candidata E1](ESPECIFICACAO_E1_CANDIDATA.md). Não converte recomendações de qualquer E0 em decisões canônicas. A autorização atual permite somente esta análise e especificação; a consolidação das pastas de trabalho foi autorizada separadamente pelo proprietário.

## Fontes, método e confiança

- **Fato observado:** código local em `6753cb6d015ce37d6b660a40200a12051a928d5b`, branch `arena`, limpo na abertura. Contratos e fluxo de servidor prevalecem sobre descrições dos relatórios.
- **Relatório complementar:** [RELATORIO_INVESTIGACAO_E0.md](RELATORIO_INVESTIGACAO_E0.md), lido integralmente. O pedido o atribui a NVIDIA Nemotron 3 Ultra via DeepSeek Harness; a conversa também o chama de relatório da DeepSeek. A autoria não foi auditada e não interfere no julgamento técnico.
- **Nossa E0:** [relatório](RELATORIO_E0_EXTENSIBILIDADE_AGENT_WINDOW.md), [81 evidências](EVIDENCIAS_E0.md) e [manifesto](MANIFESTO_E0.json). Os nove canônicos foram lidos integralmente na investigação E0. Nesta rodada, os contratos relevantes foram reconferidos; não foi repetida a pesquisa inteira das cinco referências.
- **Contexto recuperado.** A análise consultou o relatório da referência portátil do VS Code, a estrutura do dashboard, o checkpoint da auditoria de 07/11 e os estados M/MC1. A cópia local da referência portátil foi removida depois. A revisão e o relato do ensaio estão no documento canônico 09. Os resultados pertencem às rodadas históricas.
- **Limite:** inspeção estática não demonstra comportamento homologado. Não foram executados testes, builds, modelos, hooks, MCPs ou inicializadores nesta rodada. Os contratos da E1 abaixo são recomendações a implementar e testar futuramente.

O complementar usa `c4dbff6`. `git log c4dbff6..HEAD` mostra `8c5ffa2` e `6753cb6`; as mudanças atingem MC1, autorização de histórico e documentação. Não houve mudança de skills/configuração nesse intervalo, mas a política de despacho deve preservar as guardas MC1 atuais. Não se deve copiar uma versão antiga de `rotas.ts` para implementar E1.

As referências AW/VS/DS/OC/QW/RF nesta tabela são âncoras do índice E0, com arquivos, linhas e commits verificáveis. Para regras canônicas, ver `agente_window/docs/04 - ARQUITETURA E REGRAS DURAS.md` e decisões indicadas em `05 - DECISOES.md`. Os caminhos completos estão no índice; nomes curtos aqui evitam repetir dezenas de endereços.

## Matriz de diferenças relevantes

| ID | Afirmação ou diferença do complementar | Disposição | Evidência e consequência para E1 |
|---|---|---|---|
| C01 | Base `c4dbff6` tratada como estado vigente | **Adaptar** | Atualizar a referência para `6753cb6`; D201 e `agir/server/rotas.ts` incluem consentimento de histórico separado e guardas MC1. Não reabrir M1–M8 nem incorporar seus consentimentos aos grants de tools. |
| C02 | Identidade `<categoria>:<origem>:<nome>` seria estável e suficiente | **Descartar** essa fórmula | AW01/AW03: duas skills `projeto:revisar` compartilham a chave de liga/desliga em projetos distintos. Categoria extra não resolve. E1 precisa incluir escopo canônico de workspace e separar ID de revisão de conteúdo. |
| C03 | `origem = usuario/projeto/builtin/catalog` | **Adaptar** | AW01/VS06/VS07: usuário/projeto são escopos; nativo/arquivo são fontes; catálogo é canal de distribuição. Campos independentes impedem precedência acidental por instalador. Catálogo não tem execução em E1. |
| C04 | `versao` como semver ou hash; data de instalação para todo recurso | **Adaptar** | Arquivos v1 não declaram semver nem instalação. Digest identifica bytes, não autenticidade. Versão declarada e data de instalação devem ser opcionais; revisão técnica é campo próprio. |
| C05 | Um enum detectado/instalado/habilitado/em_execucao/erro | **Adaptar** | AW01/AW07: uma skill pode estar descoberta, desligada e inválida simultaneamente. Separar presença, validade, preferência, efetividade e atividade; não inventar lifecycle para categorias ausentes. |
| C06 | Criação atual de skill seria operação atômica completa; K1/K2/K3 aplicados | **Descartar** essa garantia | AW02, `criarSkill`: `mkdir(pasta)` seguido de `writeFile(..., wx)`; a própria falha informa pasta criada sem SKILL.md. Exclusividade evita sobrescrita, não dá transação de diretório. Gestão transacional de instalação fica em E2; E1 não reescreve instalador. |
| C07 | `tmp + rename` atual tornaria o estado suficientemente seguro | **Adaptar** | AW03: ler→mesclar listas→`tmp-${pid}`→rename, sem revisão/CAS/fila. Há perda de atualização e colisão de temporários no mesmo processo. Reutilizar validação e porta da Casa, não alegar concorrência resolvida. E1 propõe transações no SQLite existente. |
| C08 | Skills já teriam isolamento de workspace e recusa geral de symlinks | **Descartar** essa generalização | AW01/AW02: raiz é contextual, ID/estado não; descoberta usa entradas de diretório e leitura/stat do arquivo, sem provar toda cadeia livre de links. D121 não promete sandbox. Identidade por raiz real é isolamento de política, não de SO. |
| C09 | `territorio`/`fsSeguro` seriam isolamento reutilizável genérico | **Descartar** | D121 aposentou o helper de handles e mantém caminhos externos sob permissões do SO. D138 restringe DELETE de modo específico. Não ressuscitar sandbox nem aplicar automaticamente contenção DELETE às ferramentas irmãs. |
| C10 | Grants limitados a arquivo; novo Permission/GrantManager resolveria tudo | **Adaptar** | `database.ts` já persiste grants de `criar/escrever` e `executar` em tabelas existentes; AW16 guarda modos por chat. Reaproveitar essas autoridades via portas. Centralizar decisão/validação não significa outro repositório de grants. |
| C11 | Deny sempre persiste até revogação | **Adaptar** | AW10/AW11: botão Negar resolve um pedido, não constitui banimento permanente. Desabilitar recurso é política persistente; negar cartão é recusa pontual. E1 distingue ambas e nunca converte texto/modelo em concessão. |
| C12 | Persistir concessões e modos genericamente após F5 | **Descartar** como regra universal | AW16 e `database.ts`: grants de sessão são persistidos; seleção de modo/permissão ampla é volátil. DELETE tem recibos e opção específica. E1 preserva durações atuais e não cria grants permanentes globais de execução. |
| C13 | Revogação permitiria a conclusão de qualquer ação já iniciada | **Adaptar** | D117 descreve caso de provedor; não autoriza ignorar cancelamento ou revogação DELETE. E1 define admissão de cada efeito, invalida aprovações pendentes e bloqueia chamadas futuras; efeito do SO já disparado não é desfeito retroativamente. Contratos específicos continuam superiores. |
| C14 | Criar Bairro 5, migrar Personalizações para `skills`, MCP para outra Casa/bairro | **Descartar** nesta proposta | AW20, D68–D70 e pedido atual: composição existente por portas/Prefeitura; não criar bairro/subsistema sem necessidade. Personalizações permanece na Casa atual e hospeda seu inventário. Endereço de futuros adaptadores só será decidido na respectiva fatia. |
| C15 | Copiar cliente API para cada nova Casa | **Descartar** como padrão | AW04/AW07/AW20: existe porta e UI de Personalizações. Evoluir contrato/cliente existentes, sem Casa para cada formato de arquivo e sem interface paralela. |
| C16 | Overview cards ainda faltam; modal 1053×586 seria referência atual | **Descartar** | AW07 e D183; evidência operacional da referência oficial 1.135 mede 1152×692 em viewport 1440×900 e nav 200. Há overview. E1 acrescenta escopo/diagnóstico na estrutura existente, sem redesenho dimensional. D186 registra aceite das Fatias 14/15. |
| C17 | VS Code skills seriam `.prompt.md`; hooks seriam `onDidChange*`; plugins seriam apenas VSIX | **Adaptar** | VS04/VS06/VS09/VS12/VS13 distinguem prompt files, SKILL.md, bundles de agentes, hooks de execução e extensões VSIX. Adaptar projeção/capacidades/enablement; não importar Extension Host nem usar eventos genéricos de editor como contrato de hooks. |
| C18 | N/A em agentes/skills/MCP/plugins de algumas referências | **Descartar** como prova de ausência | DS01–DS11, OC01–OC12 e QW01–QW13 trazem módulos concretos no índice. Lacuna de levantamento não é ausência de implementação. Nossa E0 já contém as fontes; não é preciso repetir os cinco estudos nesta etapa. |
| C19 | Qwen usaria `renameat2(RENAME_NOREPLACE)` e isso equivaleria ao nosso `wx` | **Descartar** a equivalência | O [utilitário real](https://github.com/QwenLM/qwen-code/blob/70a487be84b2a14daae21b9c2369b0ad243646dd/packages/core/src/utils/atomicFileWrite.ts#L60), reconferido nesta rodada, usa `fs.rename` com retry e documenta fallbacks sem atomicidade de crash. Não sustenta generalizar syscall Linux a Windows ou ao nosso conjunto pasta+arquivo. Para estado E1, usar transação existente. |
| C20 | E2 faria `stdio connect/tools/list` sem executar nada na descoberta | **Adaptar** | VS10/VS11, QW10 e DS06/DS07: iniciar stdio inicia processo. E2 limita-se a descoberta estática e gestão local; conexão e listagem remota autenticada pertencem à E4, com autorização prévia. |
| C21 | Rollback/remoção só em E6 | **Adaptar** | E2 passa a possuir importação/cópia: não pode instalar antes de ter falha recuperável, atualização e retirada coerentes. E6 consolida UX/distribuição/compatibilidade, não corrige tardiamente um instalador inseguro. Nossa E0 já propõe essa correção. |
| C22 | WASM/worker/vm2/isolated-vm seriam runtime preferido de plugins | **Investigar depois** | Não existe runtime aprovado no produto. Worker/timeout não bloqueia rede/disco da conta do SO; capabilities declaradas não são enforcement. E5 deve decidir ameaça, dependências e compatibilidade. Nada disso é pré-requisito de E1. |
| C23 | Todo MCP deveria ser convertido em skill | **Investigar depois** | DS/OC/QW e protocolo separam tools e instruções. Ponte opcional pode ser útil, mas obrigá-la duplica identidade e autorização. E4 integra tools ao despacho existente; E1 deixa categorias futuras não suportadas. |
| C24 | Ruflo como backend de extensibilidade | **Descartar** como dependência; **investigar depois** como MCP | RF01–RF09 mostram CLI/SDK/runtime próprios. Ruflo é integração MCP opcional em E4, sem substituir o loop Agir nem instalar framework no produto. |
| C25 | Retenção de eventos em 30/90 dias e auditoria abrangente | **Investigar depois** quanto à retenção; **adaptar** diagnóstico mínimo | D188 limita conteúdo durável; E1 não cria Central de logs nem persiste argumentos, tokens, corpos de skills ou comandos. Registra apenas metadados necessários à revisão/migração e motivos de decisão na UI/evento já existente. Prazos exigem necessidade e decisão explícita. |
| C26 | Hierarquia ambiente→usuário→projeto aplicável a toda configuração | **Adaptar** | AW19, D84 e `paths.ts`: desvios de dados/testes e fallback de provedor têm contratos próprios. Não transformar env em permissão nem dar a arquivo do projeto poder para conceder execução. Workspace E1 é preferência local chaveada pela raiz, não configuração confiável fornecida pelo repositório. |
| C27 | Identidade/procedência, negação superior a concessão, instalação diferente de execução | **Aproveitar**, com contratos específicos | São requisitos úteis, coerentes com VS07/VS10/OC de permission e nossa E0. Materializam-se em ID com escopo, revisionamento e decisão em cada despacho. Nenhuma descoberta ou instalação concede autorização transitiva. |
| C28 | Testar offline, duas origens, F5 e revogação | **Aproveitar** e ampliar | AW21/AW22 comprovam testes-fonte existentes, não execução nesta rodada. E1 acrescenta concorrência, migração ambígua, resposta tardia do modelo, aprovação obsoleta e perfis de teste separados. |

## Revisão crítica da nossa própria E0

A E0 anterior acertou o problema e os pontos de integração, mas deixou decisões que uma implementação não pode adivinhar: identidade canônica no Windows, conflito de escrita, tratamento dos IDs legados de projeto, duração exata das concessões e ponto de revogação no despacho. Ela também não era um contrato HTTP/SQLite, nem uma homologação de segurança. A especificação E1 resolve tecnicamente esses pontos como **candidatos**; mudanças de persistência e comportamento precisam do aceite do proprietário.

Também não basta adicionar `bloquearFerramenta` genérico se o executor puder ser chamado por outro caminho ou se o estado ilegível voltar ao catálogo completo. A E1 precisa conferir o caminho real de produção, substituir esse fallback permissivo no novo fluxo e exigir a dependência da política. Não se declarará suporte a tools dinâmicas enquanto a união fechada/extratores e seus adaptadores não forem evoluídos na E4.

## Consequências consolidadas para E1–E6

| Microfatia | Encaminhamento e dependência |
|---|---|
| **E1** | Inventário das skills e tools realmente existentes; identidade, preferências globais/workspace, persistência revisionada e decisão compartilhada aplicada ao anúncio **e** despacho. Sem novo runtime. Especificação detalhada separada. |
| **E2** | Descoberta estática de formatos externos e referência/cópia; gestão local recuperável desde a primeira instalação. Depende de E1; não inicia MCP para “descobrir”. Importação não concede execução. |
| **E3** | Instruções e agentes personalizados, subdivididos conforme E0; usam compositor/política existentes. Dependem de identidade, configuração e revisão de E1 e dos formatos/gestão necessários de E2. |
| **E4** | MCP: conexão stdio/transporte aprovado, catálogo efetivo, despacho, lifecycle e consentimento de definição. Depende de E1 e E2; pode ter execução independente de E3 se não precisar de agentes personalizados. Ruflo é prova opcional. |
| **E5** | Hooks e plugins em subentregas, com eventos/capacidades/isolamento demonstrados. Não exige WASM a priori. Depende de E1/E2 e das superfícies concretas de execução que usar. |
| **E6** | Consolidação de gestão, diagnósticos, distribuição/compatibilidade e UX na mesma Personalizações. Não adiar para cá garantias básicas de instalação/autorização. |

Essa é uma ordem de dependências, não aprovação de uma sequência cega E1→E6. E3 e E4 não precisam depender uma da outra por numeração; dependências reais serão confirmadas antes de suas especificações. O programa M1–M8/MC1 permanece separado e com aceite humano próprio.

## Entrega e próximo passo

Confronto concluído. A [ESPECIFICACAO_E1_CANDIDATA.md](ESPECIFICACAO_E1_CANDIDATA.md) é o resultado técnico seguinte, com contratos, mudanças observáveis, riscos, testes e decisões para avaliação. Nenhuma recomendação deste documento autoriza implementação ou atualização canônica.
