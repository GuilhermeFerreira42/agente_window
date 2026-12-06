# E0 — investigação arquitetural da Fatia de Extensibilidade

**Entrega de investigação · 12/11/2026 · proposta para avaliação do proprietário.** Não é SPEC definitiva, ADR aprovada, décimo documento canônico ou autorização de implementação. Base examinada: `agente_window`, branch `arena`, commit `6753cb6d015ce37d6b660a40200a12051a928d5b`.

## 1. Parecer

O Agent Window já tem a base necessária para incorporar extensibilidade: Casa Personalizações funcional para skills manuais e ferramentas, composição de instruções no servidor, loop Agir, adaptação nativa para quatro protocolos, seleção administrativa de modelos, contexto de sessão/workspace, aprovações, cancelamento e eventos. **A recomendação é ampliar essas peças.** Não há justificativa demonstrada para instalar outro harness, substituir o loop, montar outra interface de Personalizações ou criar um sistema de memória nesta frente.

Ainda não existe uma cadeia funcional completa para agentes personalizados, instruções de projeto, hooks, MCP, plugins e gestão de instalações. Há categorias de interface e modelos puros antigos para alguns desses conceitos; isso não constitui descoberta, instalação ou execução de integrações reais.

Os bloqueios técnicos mais relevantes são:

1. O liga/desliga atual de ferramentas filtra o anúncio ao modelo; não é uma autorização geral conferida no despacho. O catálogo, o extrator e a classificação de efeitos são fechados. Ferramentas MCP exigem integração nesses pontos, não somente uma chamada ao SDK.
2. Identidade de skill de projeto não contém a identidade do projeto; seu estado de desabilitação fica em um arquivo global. É insuficiente para gerenciar instalações locais independentes.
3. A leitura e criação v1 de skills não oferecem toda a semântica de YAML, proveniência, instalação transacional, recursos auxiliares e consentimento de execução que a proposta externa requer.
4. MCP e hooks podem executar programas com os privilégios da conta. Processo filho, `cwd`, timeout e aprovação não fornecem sandbox do SO. Os contratos vigentes D113/D121/D125/D126 não autorizam inventar essa garantia.
5. As referências têm mecanismos aproveitáveis, mas seus runtimes de plugins são diferentes. Cordis/DeepSeek, SDK V2/Effect/OpenCode, extensões Qwen, bundles de agente do VS Code e extensões VSIX não são intercambiáveis.

**Ordem recomendada:** E1 fundamentos mínimos e autoridade existente → E2 descoberta/importação e gestão transacional local → E3 skills/instruções e perfis de agentes → E4 registro dinâmico e cliente MCP, com Ruflo opcional depois da prova simples → E5 hooks e bundles declarativos → E6 catálogos remotos e acabamento integrado. Atualização, remoção e rollback locais começam em E2; segurança e UI acompanham todas as etapas. E3, E4 e E5 precisam de subentregas com aceite próprio.

## 2. Método, autorização e alcance da evidência

### 2.1 Materiais e precedência

Foram lidos os nove documentos canônicos `01`–`09`, o `AGENTS.md`, a proposta revisada e a skill operacional fornecida. A leitura dos canônicos incluiu os registros históricos; prevalecem as decisões posteriores quando explicitamente substituem uma regra anterior. A investigação rastreou código de produção, ligação entre módulos, contratos, dependências e testes-fonte relevantes.

A solicitação atual do proprietário restringe o trabalho à investigação e ao relatório. Portanto, a antiga delegação D140, instruções históricas de execução nos canônicos e as expressões “SPECs executáveis”/“ADRs” da proposta externa **não autorizam implementação, aprovação arquitetural ou atualização canônica nesta E0**. Não foram executadas instruções incidentais contidas em fontes e exemplos dos projetos pesquisados.

A skill `memoria-de-projeto` foi usada somente para a continuidade deste trabalho, em `C:/Users/Usuario/Desktop/arena/memoria-de-projeto/`. A autorização atual impede seu registro nos canônicos nesta rodada. Nenhuma parte dessa skill é requisito funcional do produto. O programa M1–M8 e MC1 permanece separado, com aceite humano pendente; D197 permite avaliação durante o uso posterior sem homologação implícita.

### 2.2 Legenda

- **F — fato estático:** mecanismo observado no código identificado, sem afirmação de execução nesta E0.
- **D — fato documental:** requisito, decisão ou resultado histórico registrado; não comprova sozinho o comportamento atual.
- **H — hipótese/inferência:** consequência provável do fluxo ou questão ainda sem prova prática.
- **R — recomendação:** desenho candidato, sujeito à aprovação posterior.
- **Não testado:** não houve prova prática correspondente nesta investigação.

**Não foram executados testes do produto, builds, servidores de referência, instalação de dependências ou inicializações de frameworks.** Não houve chamada de modelo, experimento com credenciais pessoais ou automação do aplicativo do usuário. Não há benchmark de paridade nem homologação atribuída por este relatório. Os testes-fonte citados mostram contratos exercitados pelo código de teste; seus resultados nesta E0 são “não executados”. Os placares históricos dos canônicos continuam históricos — inclusive as 42 falhas preexistentes registradas na última validação, sem declarar suíte global verde.

Clones de consulta foram obtidos fora do repositório principal, em `memoria-de-projeto/e0-fontes/`. A tentativa de descarte no encerramento, prevista por D77, foi bloqueada pela revisão automática de execução; nenhum descarte ocorreu. Permanecem temporariamente nessa área externa, sem dependência do produto. O índice e os permalinks permitem reconsulta sem depender de sua retenção. Ler fontes e metadados não executou seus programas. A limpeza desses artefatos de pesquisa é a única pendência operacional desta entrega.

### 2.3 Rastreabilidade reproduzível

O [índice de evidências](<C:/Users/Usuario/Desktop/arena/memoria-de-projeto/EVIDENCIAS_E0.md>) contém **81 entradas**, identificadas abaixo por `AW`, `VS`, `DS`, `OC`, `QW` e `RF`: caminho, linha inicial, link local e permalink público no commit examinado. O [manifesto](<C:/Users/Usuario/Desktop/arena/memoria-de-projeto/MANIFESTO_E0.json>) registra commits completos e SHA-256 dos arquivos indexados e dos nove canônicos. As linhas são pontos de entrada; conclusões sobre autorização consideram o fluxo completo descrito neste relatório.

| Fonte | Revisão fixada | Licença na raiz examinada | Limite |
|---|---|---|---|
| Agent Window | `6753cb6d015ce37d6b660a40200a12051a928d5b` | Projeto local | Árvore examinada sem alterações de produto |
| [VS Code 1.135.0](https://github.com/microsoft/vscode/tree/08d4889f9ec4a1685d257b9b95de036c8e1ce1e5) | `08d4889f9ec4a1685d257b9b95de036c8e1ce1e5` | MIT | Régua canônica; checkout esparso dos subsistemas pertinentes |
| [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness/tree/e8f7b93a344964de3dca1ace9e72b6e4d6de87cb) | `e8f7b93a344964de3dca1ace9e72b6e4d6de87cb` | MIT | Manifesto raiz `0.2.2-rc.2`; hooks consultados em `experimental` |
| [OpenCode](https://github.com/anomalyco/opencode/tree/9bc30594ab90d1adb2489ecf5443b1e7d685b465) | `9bc30594ab90d1adb2489ecf5443b1e7d685b465` | MIT | Árvore atual usa `packages/core`; SDK plugin V2 `2.2.7` |
| [Qwen Code](https://github.com/QwenLM/qwen-code/tree/70a487be84b2a14daae21b9c2369b0ad243646dd) | `70a487be84b2a14daae21b9c2369b0ad243646dd` | Apache-2.0 | Recursos dependem de modo, confiança e backend |
| [Ruflo](https://github.com/ruvnet/ruflo/tree/cee502244be3c180a48a830c59a512cdce4f6fa5) | `cee502244be3c180a48a830c59a512cdce4f6fa5` | MIT | Raiz ainda nomeia `claude-flow`; CLI `3.76.1`; nomes não provam artefato publicado |

Licença da raiz não é auditoria de todas as dependências, binários, modelos ou pacotes distribuídos. Nesta E0 não houve cópia de implementação para o produto. Uma futura incorporação de código ou dependência precisa conferir a licença do arquivo/pacote efetivamente escolhido, notices e distribuição. O código MIT do VS Code não torna automaticamente reutilizáveis todas as extensões Microsoft ou seus serviços.

## 3. Contratos canônicos que delimitam a solução

| Regra vigente | Aplicação nesta investigação |
|---|---|
| D66/D71, D181–D183 | VS Code **1.135** como régua; mesma Personalizações, foco, navegação e estados verdadeiros. Versões posteriores são pesquisa de refinamento. |
| D68–D70/D76 | Monolito modular, composição na prefeitura, portas e testes de fronteira; Bairro 1 funciona sem IA. Sem migração de pastas por conveniência ou criação de bairros vazios. |
| D103/D104/D113 | Backend resolve sessão/workspace e concessões; cliente e conteúdo de arquivos não são autoridade. Uso local e confiança na mesma conta do SO são limites aceitos. |
| D114–D118/D122 | Modos e permissões independentes; alvo exato/Auto administrativo; sem fallback de modelo e sem restaurar canary obrigatório. |
| D121/D125/D126 | Workspace é base de resolução; não é sandbox. Helper nativo aposentado permanece desativado. Não reintroduzir ACL privada obrigatória ou usar PTY humano para MCP/hooks. |
| D138/D139 | Exclusão tem contrato próprio atual; não usar o antigo “sempre cartão/dentro do workspace” como descrição corrente. Extensibilidade não o enfraquece nem o reimplementa. |
| D141/D143 e SPEC 2H | Instruções de produto em campo separado; compositor no servidor; skills v1 manuais. O comentário antigo de histórico no browser é retrato da etapa inicial, não desenho a reinstalar. |
| D182/D186 | Categorias futuras podem estar visíveis sem serviço. Fatias 14/15 têm aceite em seus escopos, sem homologar CAP-15 completa ou remover E15-d automaticamente. |
| D188/D189 e contratos posteriores de M | Eventos/resultados não podem passar a persistir comandos, segredos, argumentos ou saídas brutas por conveniência do MCP/hook. Reusar a projeção existente e estendê-la sob contrato. |
| D133/D197/IC-06 | E1–E6 são identificadores candidatos desta frente; não renumeram 16–20. M1–M8/MC1 continuam pendentes de aceite humano e fora da obra proposta. |

**Divergências documentais relevantes (D):** ainda existem tabelas antigas que chamam Personalizações de casa futura do Bairro 1 ou skills de futura casa do Bairro 5. O código atual já as implementa no Bairro 2. Também há retratos antigos que negam composição no servidor e descrevem todas as skills como futuras. O relatório usa as decisões posteriores e o código atual, sem reescrever o histórico ou os canônicos.

## 4. Inventário do Agent Window no HEAD examinado

Nesta seção, os caminhos `personalizacoes/` e `agir/` pertencem a `C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/bairros/2-inteligencia/casas/`. Outros caminhos indicados por `src/` partem do mesmo workbench. Endereços completos e linhas estão nas evidências `AW01`–`AW23`.

| Capacidade | Estado demonstrado | Evidência e funcionamento | Reaproveitamento / lacuna |
|---|---|---|---|
| Personalizações | **Existente (F)** | `ui/PersonalizacoesView.tsx`, `ui/sections.ts`, integração/modal no shell (`AW06/07/18`). Visão geral, Habilidades, Ferramentas reais; outras cinco categorias explicitamente indisponíveis. | Evoluir a mesma instância/modal e descritores. Nenhuma nova tela concorrente. |
| Skills locais | **Existente, limitada (F)** | `contract.ts`, `server/skills.ts` (`AW01/02`): usuário `~/.agente_window/skills/`, projeto `<raiz>/.agente/skills/`; criar, listar, erro por item e ligar/desligar. | Preservar caminhos e compatibilidade; falta inventário com procedência, versões e recursos completos. |
| Invocação manual | **Existente (F)** | `src/server/session-persistence/composicaoContexto.ts` (`AW08`) detecta `/nome`, resolve skill habilitada e injeta `InstrucaoDeProduto`; prioridade projeto sobre usuário válido/habilitado. | Reusar compositor. Não confundir intenção de v2 automática registrada com código implementado. |
| Parser SKILL.md | **Parcial/incompatível com YAML geral (F)** | Parser manual de duas chaves (`name`, `description`), não parser YAML completo; descrição em bloco e estruturas opcionais não têm semântica geral. | Schema e parser delimitados; não anunciar compatibilidade total com Agent Skills ou dialetos de harness. |
| Skills automáticas e arquivos auxiliares | **Ausentes na integração v1 (F)** | Sem catálogo progressivo/loader funcional e sem `resourceBase` no contrato injetado (`AW02/08/09`). Corpo atual é texto de instrução. | Novo carregamento explícito de recursos e seleção; scripts só por ferramenta autorizada. |
| Instruções de projeto/usuário | **Categoria futura (F); intenção documentada (D)** | `instrucoes` indisponível; composição nativa de skill já existe. Não foi identificado loader ativo de `AGENTS.md`/rules ligado ao Agir. | Adicionar fontes ao compositor existente; ler um AGENTS.md pelo agente construtor não significa que o produto o carrega. |
| Agentes personalizados | **Categoria futura (F)** | Sem seleção funcional de perfil/custom agent no runtime. Quatro modos atuais não equivalem a perfis personalizados. | Perfis podem compor instrução/modelo/toolset sobre o Agir atual; subagentes são escopo adicional. |
| Ferramentas nativas | **Existentes (F)** | Sete tools de arquivo/comando e tools de consulta histórica com contratos próprios (`AW09/12`). | Reusar executores e loop; não expor automaticamente ferramentas de memória em plugins. |
| Liga/desliga de ferramentas | **Existente para anúncio; parcial como barreira (F/H)** | `server/ferramentas.ts`, `anuncio.ts`, `agir.ts` (`AW05/10/14`): filtro model-facing, despacho não verifica genericamente essa lista. | Para extensibilidade, alinhar catálogo e execução à mesma decisão server-side. Isso altera contrato; não fingir que já existe. |
| Aprovação, modos e cancelamento | **Existentes, especializados (F)** | `agir/server/rotas.ts`, `modos.ts`, callbacks do loop (`AW10/11/16`): sessão/raiz, grants, aprovações e política por ferramenta fixa. | Extrair/estender política nesses donos; IDs de recursos e ações dinâmicos ainda faltam. |
| Configuração | **Existente, restrita (F)** | Casa Config v1: teto e auto-scroll; Personalizações: listas globais de desabilitados (`AW03/19`). Provedores é dono do alvo/segredos atuais. | Não há hierarquia genérica de configuração efetiva para extensões; adicionar sem duplicar Provedores/Config. |
| Descoberta externa/importação | **Ausente funcionalmente (F)** | Descoberta real atual limitada às duas raízes de skills. | Adaptadores de fontes autorizadas, referência e cópia, diagnósticos e limites. |
| Instalação/versão/remoção | **Ausente como gerenciador (F)** | Criar uma pasta de skill não é instalar pacote com plano, revisão, rollback e propriedade de arquivos. | Gestão transacional local deve preceder bundles e catálogos. |
| MCP | **Ausente funcionalmente (F)** | Categoria indisponível; sem SDK MCP direto no `package.json`, sem cliente ativo no fluxo inspecionado (`AW06/23`). | Cliente novo por porta, integrado ao loop e à política existentes. |
| Hooks | **Ausentes funcionalmente (F)** | Categoria indisponível e sem dispatcher de hooks externos no fluxo Agir. | Eventos e executor supervisionado novos, sem execução na descoberta. |
| Plugins de agentes | **Modelo puro parcial, runtime ausente (F)** | `src/domain/agentPlugins.ts` agrega/prioriza/projeta dados; `agentPluginsData.ts` fornece demonstrações. `App.tsx` documenta desconexão (`AW17/18`). | Aproveitar algoritmos/contratos que passarem revisão. Não religar mocks nem tratar agregação como instalador/runtime. |
| Extensões VS Code/VSIX | **Incompatibilidade estrutural atual (F/H)** | Monaco + React não fornecem extension host/API `vscode`, activation events e isolamento do VS Code. | Catálogo Open VSX não resolve a falta do host. Excluir execução VSIX da primeira entrega E. |
| Offline | **Base local reutilizável (F), cenário E ainda não testado** | Skills/configuração/disco locais; chamadas a modelo dependem do provedor escolhido. | Extensões instaladas devem funcionar sem catálogo online; integrações remotas e modelos remotos têm dependências explícitas. |

### 4.1 Fluxo existente e ponto de inserção

```text
Personalizações atual → API da casa → descoberta/estado local
                                       ↓
Sessão/chat → prefeitura resolve raiz, alvo e contexto
             → comporContextoDePersonalizacoes
             → Agir → anúncio/tradução nativa → provedor
                    → extrair tool call conhecida
                    → bloquearFerramenta → aprovação aplicável
                    → validar contexto → executor → resultado/eventos
```

`AW20` comprova a injeção das dependências pela prefeitura. A proposta deve preservar esse caminho. Para uma ferramenta dinâmica, não basta pendurar uma rota `/mcp`: é necessário representá-la no catálogo, traduzir seu schema para cada protocolo, aceitar seu ID validado no extrator, impor política e despachar para o cliente MCP pelo mesmo loop.

### 4.2 Limites concretos que afetam o planejamento

**F1 — identidade e estado.** `SkillId = origem:nome`. `projeto:revisao` tem a mesma chave em duas pastas diferentes; `personalizacoes.json` é global. **H:** desligar esse nome em A também projeta desligamento em B. É consequência estática do esquema, não reprodução de UI. Recomendação: identidade por recurso e escopo canônico, com migração explícita do legado; não alterar a chave de histórico/projeto de D130 por conveniência.

**F2 — concorrência do estado.** O writer faz leitura–modificação–gravação com temporário por PID e rename, sem fila ou revisão de escrita. **H:** operações concorrentes podem perder uma atualização ou colidir no temporário. Reusar o padrão de fila/revisão já existente onde adequado; não equiparar rename a transação concorrente universal.

**F3 — limites de entrada e descoberta.** A rota Personalizações usa leitor próprio que acumula o corpo sem teto explícito; o limite de 16 MiB do leitor de persistência não é aplicado automaticamente ao dispatch dessa casa (`AW04/20`). A descoberta usa tamanho observado antes de `readFile`; não é leitura limitada por stream. Erros ao ler raiz viram lista vazia, perdendo a distinção ausente/negada/indisponível. São pontos a corrigir antes de downloads/importação ampla, com limites definidos e testados pela futura SPEC.

**F4 — links e recursos externos.** Diretórios filhos simbólicos são ignorados no scan atual, mas `stat(SKILL.md)` segue link de arquivo; não há contenção física universal de raiz/ancestrais. Isso não constitui violação demonstrada do modelo D121 para arquivos locais confiáveis. **R:** importador de pacote não confiável precisa de regras próprias contra traversal, links, hardlinks e substituição de destino; não reutilizar a descoberta v1 como extrator seguro de arquivos.

**F5 — falha de configuração.** O compositor informa falhas e usa estado padrão habilitado quando a leitura falha (`AW08`). Esse comportamento é tolerância do anúncio v1, **não uma política segura para executar recursos externos**. A nova autorização deve negar operação cuja permissão/revisão não possa ser verificada, sem obrigar o chat inteiro a parar.

**F6 — execução e permissões dinâmicas.** `ehMexida`, `permiteSessao`, `FerramentaId`, argumentos e extrator são finitos. A guarda de produção não bloqueia genericamente uma tool nativa apenas por não constar em `ferramentasPermitidas`. **H:** um provedor que solicite uma tool conhecida ocultada poderá alcançar sua política normal de modo/aprovação/executor. Não foi explorado nesta E0. O contrato v1 promete retirar anúncio; para E, é preciso decidir expressamente que desabilitação também impede despacho e chamadas seguintes.

**F7 — executor de comando.** `executorComando.ts` herda `process.env`, inicia shell one-shot e retorna cauda de saída; não é transporte persistente de JSON-RPC. Reusar padrões de cancelamento/encerramento por plataforma após testes, não rodar MCP por essa tool nem compartilhar PTY humano. Um ambiente reduzido para processos externos é novo requisito, sem alegação de isolamento contra o próprio usuário do SO.

## 5. Comparação das referências

### 5.1 VS Code Agents Window 1.135 — principal referência

| Mecanismo verificado (F) | Arquivos / evidências | Funcionamento e aproveitamento |
|---|---|---|
| Personalizações por harness | `sessions/.../customizationHarnessService.ts`; `chat/common/customizationHarnessService.ts`; `aiCustomizationManagementSectionRegistry.ts` (`VS01–03`) | A janela usa serviços compartilhados e declara quais seções/ações cada harness suporta. **Adaptar:** o descritor da categoria no Agent Window deve refletir suporte efetivo, razões de incompatibilidade e estado. Não importar DI, observables ou o workbench inteiro. |
| Agentes/skills/instruções | `promptFileLocations.ts`, `promptsServiceImpl.ts`; parser compartilhado de plugins (`VS04/05/09`) | Arquivos e metadados têm tipos diferentes; agentes carregam informações como modelo/ferramentas, skills são recursos próprios e instruções têm escopo. **Adaptar:** loaders por tipo e seleção de perfil, sem tratar todos os Markdown como system prompt universal. |
| Descoberta e plugins | `agentPluginServiceImpl.ts`, `agentPluginEnablement.ts` (`VS06/07`) | Descobertas configuradas/marketplace/CLI/extensão são agregadas; identidade canônica relaciona origens e enablement. O serviço espera resultados iniciais das descobertas. **Adaptar com limite:** uma fonte indisponível precisa concluir com diagnóstico; não deixar toda a Personalizações esperando indefinidamente. |
| Formatos e composição | `platform/agentPlugins/common/pluginParsers.ts` (`VS09`) | Reconhece Agent Plugin, Copilot, Claude e OpenPlugin; normaliza componentes, hooks e MCP. `resolveComponentDirs` limita caminhos configurados; alguns leitores também verificam realpath. **Adaptar:** componentes declarativos validados, com suporte por campo. Não afirmar contenção uniforme de todos os formatos só porque um caminho tem check. |
| Instalação e confiança | `browser/pluginInstallService.ts` (`VS08`) | Diferencia fonte local, Git e pacotes; marketplace passa por trust/negação administrativa antes de instalar. Fonte local de plugin pode ser referência configurada. **Adaptar:** fonte detectada, registro, instalação e autorização são estados separados. **Não incorporar:** remoção de diretórios instalados pelo CLI externo — embora exista upstream, o proprietário proibiu alterar esses programas. |
| MCP | `mcpRegistry.ts`, `mcpServerConnection.ts` (`VS10/11`) | Antes de resolver/iniciar há trust de workspace/definição; revisão/nonce de configuração afeta confiança. A conexão tem início, parada e descarte. **Adaptar:** revisão da definição e reconsentimento após mudança, credenciais resolvidas no backend e lifecycle explícito. Não reproduzir Agent Host/AHP. |
| Hooks e execução | `hookTypes.ts`, `node/copilot/copilotPluginConverters.ts` (`VS12/13`) | Eventos suportados variam por destino. No adaptador Copilot, comandos passam por shell, timeout padrão de 30 s, stdin JSON, ambiente herdado mais overrides; falhas são não fatais nesse caminho. **Adaptar:** tabela evento→contrato→destino. **Não copiar:** ambiente inteiro, buffers sem teto explícito nesse trecho e silenciamento de falha de hook que o produto pretenda usar como bloqueante. |
| Isolamento/autorização | Serviços acima e adaptador específico | UI e parsers não provam sandbox. Há fronteiras de trust e serviços próprios de execução; as garantias dependem do destino/runtime. **Adaptar padrões**, sem atribuir ao Agent Window isolamento do VS Code por semelhança visual. |

**R:** manter a UX já homologada e preencher categorias progressivamente. O modelo puro `agentPlugins.ts` do Agent Window já preserva algumas ideias de agregação, mas simplifica a referência: a fonte 1.135 separa identidade de colisão, seleção/enablement e contribuições; os números/semântica de prioridade não devem ser transplantados por comentário. Revisar antes de reaproveitar.

### 5.2 DeepSeek Harness — bons contratos de capacidades, runtime diferente

| Mecanismo verificado (F) | Arquivos / evidências | Funcionamento, recomendação e limite |
|---|---|---|
| Skills | `skill/skill`, `skill-filesystem`, `tool-skill` (`DS01–03`) | Registro de fontes com ranks, metadados e `resourceBase` de diretório/URL/opaco; distingue invocação por modelo e usuário. A ferramenta confere disponibilidade ao carregar. **Adaptar:** catálogo de metadados + carregamento do corpo quando necessário, origem e caminho-base preservados. |
| Descoberta | `skill-filesystem/src/index.ts` (`DS02`) | Raízes `.dsh/skills`, `.agents/skills`, fontes de usuário/custom/bundled; YAML real e erros por fonte. **Adaptar:** leitores de localizações explícitas, não cópia automática da precedência ou trust bundled. Leitura não deve executar scripts. |
| Instruções | `context/agent-instructions/src/{config,files}.ts` (`DS04`) | Reconhece AGENTS/CLAUDE e overlays locais; leitura limitada/cancelável distingue presente, ausente e indisponível. **Adaptar:** ordem documentada e diagnóstico; seguir symlinks deliberadamente no upstream não define nossa política de importação. |
| Agentes | `preset/agent-preset-registry/src/{definition,mount,session}.ts` (`DS05`) | Presets compõem árvores de plugins Cordis, retêm revisões e auditam serviços publicados/pending. **Adaptar o princípio:** perfil seleciona composição e revisão. **Não incorporar:** árvores Cordis, realms/fibers e service locator externo no monolito atual. Isolamento de serviços em memória não é sandbox de SO. |
| MCP | `mcp/mcp-client/src/{transport,generation}.ts` (`DS06/07`) | Cliente oficial com stdio/Streamable HTTP; ambiente pai reduzido; geração própria com AbortController, liquidação de pendências e resultado do fechamento. **Adaptar:** conexões por contexto de autorização e geração; impedir resultado antigo de reaparecer após remoção/reconfiguração. |
| Hooks | `experimental/hook-protocol/src/{runner,events,types,codec}.ts` (`DS08`) | Bridges usam executor shell compartilhado, sinal da operação e saída estruturada ligada ao evento; timeout padrão de referência de 600 s e falhas infra não bloqueantes. **Adaptar:** codec e correlação. **Não copiar:** tempo/semântica de falha sem contrato próprio. É área experimental no snapshot. |
| Plugins/instalação | `boot/plugin-manager/src/{operations,build-approval}.ts` (`DS09/10`) | Pacotes/perfis com verificações antes/depois e restauração; scripts de build exigem nomes explicitamente aprovados em `allowBuilds`. Aprovar entrada não executa o build. **Adaptar:** separar aquisição, ativação e scripts. **Não incorporar:** pnpm ou gestor de perfis DeepSeek. |
| Autorização | `interaction/{permission-presets,user-approval}` (`DS11`) | Sandbox mode e approval policy são controles independentes, aplicados pelos setters canônicos. Ausência de resposta disponível não vira aprovação. **Adaptar:** separar modo, habilitação, consentimento e isolamento na política existente. |

Custos de transplante: Cordis e pacotes próprios, schemas/serviços, Node e gerenciador de pacotes upstream, integrações nativas e lifecycle distintos. Compatibilidade de linguagem TypeScript não significa compatibilidade de arquitetura. **Decisão candidata: adaptar contratos e algoritmos pequenos; não adotar o harness.**

### 5.3 OpenCode — integração de ferramentas e política como referência forte

| Mecanismo verificado (F) | Arquivos / evidências | Funcionamento, recomendação e limite |
|---|---|---|
| Agentes | `core/src/config/plugin/agent.ts`, `plugin/agent.ts` (`OC01`) | Markdown/configuração geram agentes com sistema, modelo, modo e permissões; há migração V1/V2 e builtins distintos. **Adaptar:** perfil declarativo com validação e ferramentas restritas, sem importar subagents/runtime integral. |
| Skills | `config/plugin/skill.ts`, `skill/instructions.ts`, `tool/plugin/skill.ts` (`OC02–04`) | Fontes configuradas/diretórios, watch e rescan serializado; catálogo filtrado por permissão; ativação passa por `permission.assert`, corpo e recurso-base separados. **Adaptar:** mesmo conjunto efetivo para anunciar e executar. |
| Instruções | `config/plugin/instruction.ts`, `instruction-discovery.ts` (`OC05`) | AGENTS global, ancestrais e fontes configuradas; estado indisponível/remoção e ordem explícita. Pode buscar instruções remotas na carga de config. **Adaptar:** proveniência, limites e atualização; **não copiar** rede automática para o primeiro corte offline. |
| Download/instalação de skills | `skill/discovery.ts` (`OC06`) | Índice HTTP, validação de paths e origem, concorrência limitada e publicação versionada com staging/backup/rename. **Adaptar:** plano e publicação transacional. Não assumir que toda variante, inclusive download sem versão, entrega rollback integral. |
| Ferramentas MCP | `tool/mcp.ts` (`OC07`) | Ferramentas entram no registro, recebem identidade própria/schema, passam por autorização antes de `callTool` e respondem a mudanças de catálogo. **Adaptar:** registro dinâmico no Agir e política única. É o padrão mais diretamente útil para fechar a lacuna atual. |
| Transporte e isolamento | `mcp/stdio.ts` (`OC08`) | Spawner do ambiente Effect e transporte próprio implementando a interface do SDK oficial, fila limitada, frame até 16 MiB, encerramento com espera/escalada e drenagem de stderr. **Adaptar:** limites e supervisão; não copiar limites sem medição nem log bruto de servidor como se fosse sanitizado. Processo supervisionado não é prova de sandbox. |
| Autorização | `permission.ts` (`OC09`) | Regras configuradas são consultadas; deny resolvido bloqueia antes de somar allows persistidos; requisições por sessão/agente e lista de recursos; pending approvals têm finalização. **Adaptar:** negação aplicável não pode ser superada por concessão antiga. O hook de avaliação é código confiado dentro do runtime upstream, não deve virar poder de elevação para hook externo no Agent Window. |
| Plugins e hooks | `plugin/hooks.ts`, `plugin/src/{README,source.node,runtime}.ts` (`OC10–12`) | SDK V2 registra transformações, hooks por domínio e cleanup por posse. Node carrega módulos no processo com resolução própria; módulos do host são compartilhados. **Adaptar:** contratos e disposal. **Não incorporar:** execução arbitrária de plugins JS/Effect dentro do servidor atual. |

O snapshot está em transição de contratos; exemplos antigos em `packages/opencode/src/...` não são evidência suficiente para a árvore estudada. O SDK plugin V2, o modelo Effect e ferramentas nativas OpenCode criam custo de adaptação elevado. **Decisão candidata: adaptar registro/autorização, instalação e descarte; não carregar plugins OpenCode diretamente.**

### 5.4 Qwen Code — instalação, confiança e falhas de transporte

| Mecanismo verificado (F) | Arquivos / evidências | Funcionamento, recomendação e limite |
|---|---|---|
| Skills | `skills/skill-manager.ts` (`QW01`) | Precedência projeto→usuário→extensão→bundled; YAML, `allowed-tools`, hooks, modelo e controles de invocação. **Adaptar:** metadados tipados, fonte e compatibilidade por campo. `allowed-tools` solicitado por arquivo não pode conceder poder no Agent Window. |
| Descoberta/ativação | `skill-paths.ts`, `symlinkScope.ts`, `skill-activation.ts` (`QW02–04`) | Pending fora da descoberta normal; regras por paths condicionam oferta de skill; diretórios de usuário linkados podem apontar para fora. **Adaptar:** quarentena e carregamento progressivo; **não copiar** trust de symlink ou ativação automática de recurso detectado. |
| Instruções | `config/rulesDiscovery.ts`, `memory/memoryDiscovery.ts` (`QW06/07`) | QWEN.md/AGENTS e regras glob condicionais; o nome da pasta upstream `memory` também abriga descoberta de instruções. Aqui foi analisado apenas esse mecanismo, sem propor programa paralelo de memória. **Adaptar:** escopo por arquivo e raiz, sem herdar direitos de execução. |
| Agentes/subagentes | `subagents/subagent-manager.ts` (`QW05`) | Configura tools, modelo, permission/approval mode, hooks e MCP por agente; alguns backends sandbox/container recusam combinações de executores/MCP/hooks não suportadas. **Adaptar:** compatibilidade explícita por backend e perfil. **Não copiar:** modos de bypass/importação de grants. Perfil AW inicial pode usar o mesmo loop sem engine de subagentes. |
| Hooks | `hooks/{hookRegistry,hookRunner}.ts` (`QW08/09`) | Fontes/scope de agente, gate de confiança para config de projeto, comandos via processo, ambiente tratado, saída limitada e cancelamento por plataforma; Linux pode usar recursos de processo/cgroup e Windows tem caminho próprio. **Adaptar:** origem, limites e término. Não prometer isolamento Windows por teste Linux. |
| MCP e confiança | `config/mcp-server-config.ts`, `tools/mcp-client-manager.ts`, `mcp-tool.ts` (`QW10/11`) | Config de projeto depende de aprovação antes da conexão; catálogo/cliente tem lifecycle. Trust do servidor e pasta influencia confirmação. **Adaptar:** aprovação da definição não equivale a autorizar cada ferramenta. Não copiar confiança implícita de configuração de usuário/sistema. |
| Desconexão/replay | `mcp-tool.ts` (`QW11`) | Reconexão/replay depende de trust e hints de idempotência/leitura, com tratamento de execução possivelmente concluída e guarda de tentativa concreta. **Adaptar o cuidado com efeito incerto; R:** primeiro cliente AW não deve repetir automaticamente chamadas externas com efeito ambíguo. Hints do servidor não são prova de segurança. |
| Extensões/instalação | `extension/extensionManager.ts`, `archive-safety.ts` (`QW12/13`) | Preparação, validação de identidade antes de commit, publicação e avisos se reload falhar depois do commit. Remove `trust` autodeclarado do MCP contribuído. Validação de arquivo aborda links, paths e tamanho/quantidade. **Adaptar:** prepare→confirm→commit e estado “instalado com falha de ativação”. Alguns limites de extração são opcionais upstream; no AW devem ser obrigatórios para entradas não confiáveis. |

Dependências: runtime/configuração Qwen, ferramentas, schemas, gerenciador de extensões e backends específicos. **Decisão candidata: adaptar transação, trust e lifecycle; não embutir o CLI.** Uma extensão Qwen é bundle do harness, não extensão do Monaco nem VSIX executável.

### 5.5 Ruflo — candidato a servidor MCP externo opcional

| Mecanismo verificado (F) | Arquivos / evidências | Funcionamento, recomendação e limite |
|---|---|---|
| Entrada MCP | `cli/bin/mcp-server.js`, `cli/src/mcp-server.ts` (`RF01/03`) | Há entrada stdio própria, capacidades e métodos MCP; depende de módulos compilados em `dist`. O servidor TypeScript também contempla outros transportes. **H:** integração por protocolo é plausível; compatibilidade do artefato distribuído não foi testada. |
| Tools e agentes | `cli/src/mcp-tools/agent-tools.ts` (`RF09`) | Orquestração/agentes são funcionalidades do serviço externo expostas por tools, não executores nativos AW. **R:** tratar como capacidades remotas/opcionais, sem substituir seleção de modelo, loop ou controle de permissões do produto. |
| Skills/instruções/configuração | `cli/src/commands/init.ts`, pacote `codex` (`RF04/06`) | Inicialização materializa instruções/skills/configurações e integrações de hosts. O adaptador Codex possui binário próprio. **Não incorporar:** `init`, geração de AGENTS/.agents/.claude e configuração automática dentro do repositório principal. Não são requisitos do cliente MCP AW. |
| Hooks | `hooks/src/{registry,executor}/index.ts`, `cli/src/commands/hooks.ts` (`RF07`) | Registro e execução próprios; comandos podem chamar tools de hook. Timeout do executor observado resolve/rejeita a espera, mas não demonstra cancelamento físico de todo handler JS. **Não usar** esse executor como supervisor genérico de hooks do Agent Window. |
| Plugins | `plugins/src/index.ts`, `cli/src/services/host-plugin-manager.ts` (`RF05/08`) | SDK próprio e gerenciador que atua nos hosts Claude/Codex; sync aditivo pode modificar suas instalações. **Não incorporar:** gestão desses hosts; conflita com o requisito de não modificar programas externos. |
| Autorização | `mcp-tools/policy-enforcer.ts` (`RF02`) | Enforcement é opt-in por variável; verifica policy válida, orçamento de chamadas e escrita obrigatória de audit quando configurada. Não demonstra aplicação universal de todos os campos de intenção de segurança nem confinamento de filesystem/rede. Não delegar autorização AW a essa policy. |
| Catálogo versus despacho | `cli/src/mcp-server.ts` (`RF01`) | `tools/list` aplica `filterAdvertisedMcpTools`; no dispatch examinado `tools/call` consulta existência e policy opcional, sem reutilizar esse filtro como allowlist universal. **R:** cliente AW precisa bloquear tool fora da seleção autorizada mesmo se souber o nome. |
| Instalação/isolamento | Manifestos raiz/CLI e entradas citadas | Pacotes e dependências próprios, inclusive componentes opcionais/nativos. Processo externo pode escrever dados no cwd/perfil e acionar rede. **Não testado:** instalação limpa, startup, tamanho, logs, acesso real, offline e cancelamento Windows/Linux. |

**Parecer:** candidato opcional para um experimento após MCP simples funcionar; não é dependência obrigatória nem substituto de runtime. Não há razão técnica nesta E0 para importar seu swarm, SDK de plugins ou sistemas de memória. O marketing e os comentários de desempenho não foram usados como medição.

**Prova futura proposta, não executada:** selecionar artefato exato e conferir scripts/dependências; instalar fora do checkout em perfil descartável; usar entrada MCP stdio efetiva com `dist` correspondente, `cwd` sintético e ambiente reduzido; inicializar, listar, autorizar uma tool previamente inspecionada e observar arquivos/rede/processos. Um nome como `status` não prova ausência de escrita — `system-tools.ts`, por exemplo, tem estado em `.claude-flow`. Testar negar, adulterar nome, mudar definição, revogar, parar e encerrar árvore; remover integração e demonstrar Agent Window funcionando sem Ruflo. Sem `npx ...@latest`, `init`, configuração de outros harnesses ou dados pessoais.

### 5.6 Referências complementares e protocolo

O [padrão Agent Skills](https://agentskills.io/specification) descreve metadados e organização de recursos; não concede autorização para executar scripts. As extensões de frontmatter dos harnesses devem ser reconhecidas por adaptador e versão, com campos incompatíveis visíveis. Compatibilidade estrutural de `SKILL.md` não garante mesma execução, shell, tools ou eventos.

A documentação oficial atual do [MCP TypeScript SDK V2](https://ts.sdk.modelcontextprotocol.io/v2/) identifica a linha estável para o protocolo `2026-07-28`, com pacotes separados de cliente/servidor. **R:** avaliar o cliente oficial, fixar versão exata e protocolo negociado na SPEC E4; não copiar automaticamente exemplos antigos de `@modelcontextprotocol/sdk` V1 ou instalar a versão mais recente sem matriz de compatibilidade. O SDK resolve protocolo/transporte, não a autorização específica do Agent Window.

Como complemento documental, [Claude Code Skills](https://code.claude.com/docs/en/skills) também separa catálogo de corpo carregado sob uso; [Hooks](https://code.claude.com/docs/en/hooks) tem contratos de entrada/saída por evento e diferentes handlers. Isso sustenta adaptadores explícitos, sem presumir acesso ao código proprietário ou prometer compatibilidade completa com a configuração Claude.

O [Open VSX](https://github.com/eclipse-openvsx/openvsx/wiki/) oferece registro/API de extensões. Sua eventual utilização exige compatibilidade de host, API e licença de cada extensão. **R:** manter fora do escopo funcional E1–E6 a execução de extensões VS Code tradicionais até decisão arquitetural própria; nem Monaco nem um download VSIX substituem o extension host.

## 6. Arquitetura candidata: ampliar os donos existentes

Todas as propostas desta seção são **R**, não decisões fechadas. Nomes de tipos/campos são vocabulário de contrato, não arquivos novos a criar automaticamente.

### 6.1 Responsabilidades e dependências

| Dono existente | Evolução candidata | O que evitar |
|---|---|---|
| Casa Personalizações | Inventário, origem, disponibilidade, importação/instalação e estado administrativo das categorias. Serviços internos com contratos próprios à medida que forem necessários. | Segunda Personalizações; usar dados de demonstração; uma tela fingir que iniciou um servidor. |
| Casa Config | Preferências efetivas de extensibilidade, defaults e origem dos valores, por porta pública. Personalizações pode hospedar o formulário relativo ao recurso. | Um novo app de configurações; misturar segredo com valor publicável ou criar `.env`. |
| Prefeitura/session-persistence | Resolver identidade/raiz do contexto, compor as capacidades via portas, conectar catálogo, política e execução. | Regras de instalação/parser/transportes dentro de `App.tsx` ou middleware central gigantesco. |
| Compositor existente | Instruções estáticas e skills selecionadas, com origem/revisão e orçamento; perfil de agente como entrada validada. | Segundo montador de prompt no browser; mudar `MensagemAgir.papel` sem necessidade. |
| Casa Agir | Registro efetivo de ferramentas nativas/dinâmicas, validação, anúncio, despacho e ciclo de chamada; política por modo e operação na mesma fronteira. | Novo Agent Loop ou allowlist só no prompt; classificar tools externas como leitura pelo nome. |
| Aprovações/grants/recibos atuais | Estender identidade e ações onde necessário, mantendo uma autoridade e revogação server-side. | Store concorrente de permissões dentro do cliente MCP, plugin ou UI. |
| Provedores | Continuar dono de seleção de modelo, protocolos e credenciais existentes. Integrações pedem acesso específico ao segredo necessário por mecanismo backend aprovado. | Copiar chave de provedor para env de MCP; criar outro catálogo de modelos dentro de perfis. |
| Shell/UI | Navegação, modal e eventos visuais já existentes; wiring aditivo. | Dar ao Bairro 1 dependência de SDK/harness IA ou mudar terminal/Explorer congelados. |

Um cliente MCP é um módulo de protocolo/supervisão, não um novo “prédio” obrigatório da aplicação. O processo filho pertence ao servidor MCP externo; o Agent Window continua monolito modular. A fronteira de código deve ser escolhida pela responsabilidade real: serviço interno da casa ou módulo com estado/contrato/teste. **Não criar antecipadamente `5-extensoes` e mover implementações atuais** somente porque um mapa antigo o previa. Se uma nova casa se justificar, sua porta deve ser injetada pela prefeitura, sem import entre bairros e sem expor dependência Node pelo barrel consumido no browser.

### 6.2 Inventário, identidade e estados

Um recurso precisa carregar, no mínimo: identidade estável, tipo, rótulo, fonte/procedência, escopo, raiz proprietária, modo de vinculação, revisão/integridade, compatibilidade, dependências declaradas e capacidades solicitadas. **Nome exibido, caminho e ID de ferramenta no fio são identidades diferentes.**

Separar:

- **Fonte externa detectada:** não pertence ao instalador AW. Referência é somente leitura; remover referência não apaga a origem. Atualização observada não deve ser ativada silenciosamente.
- **Recurso gerenciado pelo AW para o usuário:** pertence aos dados do aplicativo e pode estar disponível em duas pastas; não é instalação global do SO.
- **Recurso gerenciado por workspace:** identidade inclui a raiz canônica conforme o contrato vigente de projeto. Worktree/caminho distinto não herda consentimento por ter o mesmo Git remote.

“Instalado”, “habilitado”, “compatível”, “autorizado” e “em execução” são eixos. Um pacote instalado pode estar incompatível; um MCP habilitado pode estar parado; um recurso detectado pode ter erro de leitura. A revisão de um recurso deve mudar quando seu conteúdo executável/manifesto/dependências relevantes mudar. Hash detecta alteração, **não autentica editor ou torna um pacote confiável**.

Para recursos referenciados, recomendar snapshot de metadados e revisão aprovada; revalidar imediatamente antes de usar. Alteração externa implica estado “alterado/revisar” e invalida concessões vinculadas à revisão. A cópia importada é independente dos bytes da origem; dependências de shell/binário/serviço continuam declaradas, não desaparecem com a cópia.

Conflitos devem ficar visíveis. A precedência projeto→usuário pode continuar para o comando curto compatível, com origem efetiva indicada; seleção por identidade explícita resolve ambiguidades. Decidir o fallback atual quando a cópia local está desligada/inválida antes de estendê-lo a bundles: escolher outra origem silenciosamente pode surpreender. Migração de IDs v1 deve preservar preferências sem fazer grants globais virarem grants em todos os projetos.

### 6.3 Configuração e autorização

Recomendar a hierarquia **default → preferência AW → workspace** para valores comuns, com origem do valor efetivo. Não aplicá-la como “workspace pode sobrescrever segurança global”: negação aplicável, revogação, contexto, limites de modo e consentimento não podem ser relaxados pelo manifesto do próprio recurso.

Proposta de decisão efetiva para uma chamada:

```text
contexto de sessão/chat/raiz ainda válido
∩ recurso existente, íntegro, habilitado e compatível
∩ capacidade admitida para esse tipo/modo
∩ política/grants atuais aplicáveis à operação e revisão
∩ argumentos e destino que foram autorizados
→ aprovar/solicitar consentimento/negar antes do efeito
```

Não é necessário construir um motor genérico completo em E1. Primeiro tornar essa decisão um contrato na fronteira já existente e cobrir as tools atuais; cada categoria adiciona suas ações quando entra. Exemplo: instalar pacote, iniciar programa, carregar instrução e chamar tool são operações diferentes. Uma única aprovação de instalação não aprova todas as chamadas futuras.

Concessão candidata: recurso/revisão, ação/capacidade, tool quando aplicável, sessão/chat/workspace, argumentos ou classe de destino, expiração e uso único quando necessário. Não incluir segredo no recibo. Para consentimento persistente, definir armazenamento e revogação na autoridade já existente, sem reutilizar o simples arquivo de enablement como prova. As aprovações antigas no transcript continuam evidência expirada.

**Ponto de produto pendente:** alcance de “Permitir tudo” em novas categorias. O atual contrato cobre ferramentas existentes; não se deve estendê-lo automaticamente a instalação, startup de programas, hooks ou novas ferramentas de efeito desconhecido. A recomendação é consentimento de habilitação/start específico para código externo, independente do modo de trabalho, com chamadas submetidas à política aprovada. Isso precisa ser apresentado ao proprietário, sem alterar retroativamente o contrato das tools atuais.

### 6.4 Skills, instruções e perfis de agentes

Adotar subconjunto versionado de frontmatter com parser YAML mantido, schema, limites e erros por item. Não desenvolver parser YAML artesanal. Pacote de parsing/validação só deve ser escolhido após conferir compatibilidade com Node/npm/empacotamento e custo; `yaml` é utilizado nas referências, mas ainda não foi incorporado ao Agent Window.

O leitor deve distinguir metadados, corpo e recursos do diretório. Listar uma skill não precisa carregar todos os corpos nem arquivos auxiliares. Na seleção automática candidata, o modelo recebe catálogo limitado de skills habilitadas/compatíveis e usa um loader autorizado; o usuário mantém `/nome`. Flag de invocação automática não concede direito a executar shell. Substituições de comando no corpo, como contextos dinâmicos de outros harnesses, ficam incompatíveis até contrato específico — não são interpoladas na descoberta.

Instruções devem informar fonte e escopo, por exemplo preferências do usuário, projeto e subdiretório aplicável ao arquivo. Ordem e globs são critérios de resolução, não autorização. Uma instrução fornecida pelo projeto é conteúdo não confiável em relação à política do aplicativo. O compositor continua único; o orçamento/contexto existente é consumido por sua porta, sem reformar M1–M8 nesta fatia.

O primeiro agente personalizado pode ser **perfil declarativo selecionável**: nome/descrição, instrução, seleção de modelo compatível com Provedores e restrição de ferramentas. A seleção de tools do perfil é uma interseção com a política atual, nunca um grant. Perfil não inicia outro runtime, não habilita hooks/MCP sozinho e não herda histórico de outra conversa. Delegação/subagentes com tarefas concorrentes, recursão e orçamento próprio exigem entrega separada; as referências não tornam isso necessário para o primeiro perfil útil.

### 6.5 MCP no loop existente

Recomendar **stdio como primeiro transporte**, pela ausência de listener remoto/OAuth no caminho mínimo e pela supervisão local previsível. É uma escolha candidata fundamentada, não imposição aprovada. Registrar configuração em disco é descoberta estática; `initialize`/`tools/list` em stdio requer iniciar um programa. Em HTTP também há comunicação com terceiro. A interface deve deixar essa diferença explícita.

Antes do transporte, o registro dinâmico deve representar identidade namespaced, origem/revisão, schema, descrição, executor e classificação conservadora de efeitos. Tool desconhecida ou descriptor desatualizado não pode chegar ao executor. Mapear nome do provedor a ID estável sem colisão/truncamento; registrar o mapping por run. Validar argumentos no backend e testar os quatro protocolos com schemas compatíveis, falhas e respostas fragmentadas. Não enviar schemas incompatíveis silenciosamente nem trocar o modelo por causa deles.

O supervisor MCP precisa de início/parada por contexto de autorização, geração, timeout, negociação/capabilities, paginação e limite de catálogo, mudanças de lista, cancelamento, limites de frame/resultado e descarte. A conexão pode durar além de uma chamada, mas não deve ser compartilhada entre contextos de autorização por conveniência. Threads/chats não ganham recursos/segredos de outro escopo por usar o mesmo pacote global.

Ambiente mínimo com acréscimos aprovados, executável/argv separados, caminhos e revisão definidos, janela oculta no Windows, canais stdout de protocolo e stderr limitado/sanitizado. Não persistir logs brutos por padrão. O próprio servidor, após autorizado a rodar, pode ler arquivos/rede disponíveis à conta — esse limite precisa estar no consentimento; uma allowlist de `tools/call` não impede sozinho efeitos de startup ou código malicioso do servidor.

Na primeira entrega: tools reais e resultados textuais limitados. Resources/prompts, conteúdo multimodal executável, sampling/elicitation e extensões do protocolo não são automaticamente habilitados; suporte ou recusa devem ser explícitos. Não interpretar URI remota como autorização de filesystem nem inserir prompt do servidor como nova regra de segurança.

Após desconexão, chamada pode ter produzido efeito. Preservar estado “resultado incerto”; não repetir automaticamente operação porque a Promise falhou. Cancelar/revogar bloqueia chamadas futuras e encerra a conexão conforme política; não promete desfazer efeito ou recuperar dados já enviados. Isso adapta `DS07`, `OC07/08` e `QW11` aos contratos de Agir.

### 6.6 Hooks e plugins

Começar com eventos que o Agir já observa, por exemplo antes/depois de uma chamada e encerramento de run. Cada evento exige instante definido, payload mínimo, resultado aceito e política de falha. Não prometer todos os eventos VS Code/Claude/Qwen; eventos de compactação ficam fora desta tarefa.

Um pre-hook com capacidade de bloquear deve ser executado após admitir o próprio hook e antes da autorização final do efeito. Se puder mudar argumentos, o pedido resultante deve ser validado e autorizado novamente. Um hook externo nunca concede grant, muda modo ou reabilita recurso. Post-hook não desfaz a tool já executada; sua falha deve aparecer separadamente. Evitar recursão hook→tool→mesmo hook, duplicação em retry e tarefas órfãs.

**Decisão necessária sobre isolamento:** é possível entregar somente hooks de código explicitamente confiado, com consentimento, subprocesso limitado, ambiente reduzido e encerramento, assumindo os privilégios normais da conta. Isso **não satisfaz uma exigência de contenção rígida de todo comando arbitrário**. Se o requisito for executar código não confiável sem acesso além de capacidades delimitadas, E5 só pode avançar depois de SPEC/prova de isolamento do SO por plataforma. Não embutir sandbox/framework adicional sem essa decisão e não prometer segurança por timeout.

Para plugins, recomendar inicialmente **bundle declarativo**: manifesto com componentes de skills, instruções, agentes, MCP e hooks. O instalador registra a propriedade de cada contribuição; cada componente passa pelo loader, política e executor já responsáveis por seu tipo. Assim o plugin não constitui um segundo runtime. Campos desconhecidos são incompatibilidade/diagnóstico, não ignorados quando mudariam segurança. Um bundle com componente não suportado não deve aparecer como “totalmente funcional”.

Plugins JS em processo, SDK OpenCode, árvore Cordis, SDK Ruflo e VSIX não entram por essa porta. Se forem necessários no futuro, exigem API de host, versionamento e isolamento próprios. A semântica de desativação/remoção de um bundle precisa retirar contribuições futuras e encerrar seus processos, preservando resultados e arquivos do usuário.

### 6.7 Instalação, atualizações, offline e observabilidade

O ciclo local começa em E2: inspecionar fonte → preparar em staging próprio → validar caminhos, manifesto, dependências, limite e revisão → apresentar plano → publicar → registrar propriedade. Estado instalado e estado ativado são distintos. Falha antes de publicar conserva a versão anterior; falha de ativação depois do commit informa “instalado, indisponível”, sem mentir que nada ocorreu.

Importar skill exige copiar os recursos necessários do bundle, não apenas SKILL.md com links quebrados. Arquivo externo referenciado nunca é atualizado/desinstalado pelo AW. Atualização manual e rollback de recurso gerenciado devem existir antes do catálogo remoto; E6 acrescenta aquisição remota, fontes permitidas, integridade e UX de atualização, sem scripts pós-instalação automáticos. Extração precisa recusar traversal, caminhos absolutos/UNC/drives, links não permitidos, arquivos especiais e bombas de quantidade/tamanho/profundidade; testar Windows e Linux separadamente.

Offline significa listar/configurar/importar/usar conteúdo local sem catálogo ou download de startup. Um MCP que usa rede ou modelo remoto continua sujeito a essa dependência. Não inicializar consulta de marketplace, atualização de pacote ou tentativa de autenticação ao abrir Personalizações. Fixar versões/artefatos; cache não se confunde com instalação e falha de rede não apaga estado anterior.

Eventos locais mínimos: recurso/revisão, escopo, ação, decisão e motivo, início/fim, status e duração, correlação run/tool. Não gravar corpo de instrução, stdout, stdin, argumentos sensíveis, tokens ou cabeçalhos completos por padrão. Reusar eventos, cartões e projeção durável existentes; uma Central de Diagnósticos completa continua sob D99/SPEC própria. Metas de latência e volume devem vir de fixtures/medições futuras; não foram inventados números de desempenho nesta E0.

## 7. Decisões de reaproveitamento

| Recomendação | Origem e arquivos comprovados | Adaptação no Agent Window | Por que / alternativa rejeitada |
|---|---|---|---|
| R01 — preencher a UI por capacidade real | VS01–03; AW06/07/18 | Mesmo modal, mesmas categorias, suporte/erro por recurso | Evita outra Personalizações e preserva D183; importar Workbench/DI seria excessivo. |
| R02 — inventário com procedência e colisões | VS06/07; AW17; QW01 | Identidade por escopo/revisão e contribuição | Nome sozinho e mock agregado não gerenciam instalações independentes. |
| R03 — catálogo progressivo de skills | DS01–03; OC02–04 | Estender compositor e adicionar loader no registro atual | Evita todos os corpos no prompt e recursos sem base; manter apenas parser v1 não suporta o contrato externo. |
| R04 — instruções com fonte e indisponibilidade | DS04; OC05; QW06/07 | Fontes limitadas no compositor do servidor | Evita segundo montador e “lista vazia” indistinguível de acesso negado. |
| R05 — perfil de agente sobre runtime atual | VS05/09; OC01; DS05; QW05 | Instrução + alvo Provedores + toolset restrito | Resolve agente personalizado inicial sem engine concorrente. |
| R06 — catálogo e despacho sujeitos à mesma política | OC07/09; AW10/11 | Estender guarda/grants/receipts existentes | Filtro de anúncio não é autorização; policy só no MCP criaria autoridade paralela. |
| R07 — supervisor MCP por geração | DS06/07; OC08; VS10/11 | Cliente oficial por porta, conexão e ambiente explícitos | One-shot e PTY humano têm contrato incompatível. |
| R08 — lidar com efeito incerto sem replay | QW11; DS07; AW10/11 | Não repetir chamada externa após falha ambígua | Hints de idempotência fornecidos pelo servidor não substituem autorização ou observação do efeito. |
| R09 — instalação transacional desde E2 | OC06; QW02/12/13; DS09/10 | Preparação/publicação/propriedade por recurso | Adiar rollback/remoção para E6 deixaria importações anteriores sem contrato de gestão. |
| R10 — hook por evento com saída limitada | VS12/13; DS08; QW08/09 | Eventos Agir e executor admitido pela mesma autoridade | Não importar semântica permissiva de falha/env e não alegar sandbox. |
| R11 — plugin declarativo por componentes | VS09; QW12; AW17 | Bundle utiliza loaders/executores de cada categoria | Evita incorporar SDKs incompatíveis ou JS arbitrário no servidor. |
| R12 — Ruflo por MCP opcional | RF01–09 | Experimento isolado após E4b; allowlist no cliente | Não executar init/sync de hosts nem instalar swarm/memória como fundação AW. |

“Adaptar” significa reimplementar a integração mínima sob os contratos do Agent Window ou reaproveitar algoritmo pequeno revisado com atribuição/licença aplicável. Não significa copiar a árvore de dependências dos projetos de origem.

## 8. Riscos e condições de segurança

| Risco / natureza | Consequência | Tratamento proposto e gate |
|---|---|---|
| Habilitação usada como grant (F/H) | Modelo chama tool ocultada ou pacote amplia direitos | E1: negar no despacho quando desabilitada; testar provedor que emite chamada fora do catálogo. |
| Colisão de escopo v1 (F/H) | Preferência e futura permissão contaminam outro projeto | E1: identidade canônica e migração testada; nenhum grant legado ampliado. |
| Fonte externa muda depois do aceite (H) | Revisão diferente executa sob consentimento antigo | E2/E4/E5: fingerprint, geração e revalidação; mudança exige revisão aplicável. Residual TOCTOU documentado sob D121. |
| Pacote/arquivo malicioso (H) | Escape de extração, sobreposição ou execução indireta | E2: staging próprio, caminhos/links/tetos, sem scripts; E6: fontes e revisão pinadas. |
| MCP/hook autorizado tem privilégios da conta (F estrutural) | Acesso a arquivos/rede/segredos do host | Consentimento específico e env mínimo reduzem exposição; isolamento rígido exige decisão e mecanismo SO. Não prometer contenção. |
| Metadados MCP não confiáveis (F estrutural) | Prompt injection, schema excessivo, tool spoofing | E4: origem/revisão, IDs namespaced, limites, validação de schema, política independente de descrição/hints. |
| Abort não implica rollback (F estrutural) | Tool termina após Parar ou resultado fica incerto | E4/E5: estado honesto, geração, término supervisionado e ausência de replay automático. |
| Hook muda argumentos depois da aprovação (H) | Humano aprova A e executa B | E5: nova validação/autorização final, vedada elevação pelo hook. |
| Compartilhamento indevido de conexão/credencial (H) | Outro chat usa direito de workspace anterior | E4: conexão por contexto autorizado; chave inclui revisão/escopo; revogar antes de nova chamada. |
| Logs e persistência (H) | Comando/chave/texto sensível persistido por integração | Cada fatia: projeção atual, metadados mínimos, canários sintéticos em SSE/log/transcript. |
| Trust de dependência (H) | Instalação dispara scripts ou busca `latest` | E2/E6: instalação e ativação separadas; versão exata e scripts analisados; build opt-in distinto. |
| Compatibilidade de SO/provedor (não testada) | Cmd quoting, path/links ou schema se comportam diferente | Matriz Windows/Linux e quatro protocolos; outros ambientes explicitamente não verificados. |
| Escopo excessivo de E1 (risco de planejamento) | Criar framework genérico antes de entrega útil | E1 só contrato e integração mínima; tipos novos entram quando utilizados, sem novas casas vazias. |

Não foram identificadas e reproduzidas vulnerabilidades de exploração nesta E0. A tabela distingue limites observados e consequências inferidas; não é auditoria de segurança completa dos seis projetos.

## 9. Microfatias revisadas e gates de homologação

### 9.1 Avaliação crítica da divisão original

| Proposta original | Parecer e ajuste |
|---|---|
| E0 com ADRs/SPECs executáveis | Entregar investigação, contratos candidatos e questões; solicitação atual reserva especificação definitiva/canônicos para depois da aprovação. |
| E1 inventário/configuração/autorização | Confirmada como base; limitar a autoridade e identidade realmente necessárias. Não construir um framework completo de extensibilidade em uma única entrega. |
| E2 descoberta/reutilização | Confirmada; trazer gestão transacional local, revisão, atualização manual e remoção para cá, porque importação já cria posse e estados duráveis. |
| E3 skills/instruções/agentes | Ampla demais para um aceite: separar E3a conteúdo/ativação e E3b perfis de agentes. |
| E4 cliente MCP/prova/Ruflo | Separar E4a registro dinâmico, E4b transporte/prova simples e E4c experimento Ruflo opcional. Sem E4a, não há integração completa de MCP no loop atual. |
| E5 hooks/plugins | Separar E5a hooks e E5b bundles; bundle usa serviços das categorias, não os reinventa. Hook executável depende de política e supervisor. |
| E6 catálogos/versões/UI | Catálogos online ficam aqui; instalação/rollback e UI funcional começam antes. Open VSX/VSIX executável não vira promessa de E6. |

Fluxo candidato de dependência: `E1 → E2 → E3a → E3b → E4a → E4b → [E4c opcional] → E5a → E5b → E6`. E4a tecnicamente precisa de E1 e contratos existentes de Agir, não da seleção automática de skills; E3b precisa do compositor/instruções, não de MCP. Não há dependência técnica que torne Ruflo pré-requisito de E5. Preservar ordem sequencial proposta para reduzir conflitos de integração e exigir aceite individual; não é reordenação unilateral do roadmap numérico.

### E1 — identidade, configuração efetiva e autoridade mínima

- **Objetivo/escopo:** tornar recurso/escopo/revisão e decisão de uso verificáveis; distinguir enablement de grant e aplicar desabilitação no despacho. Definir migração de IDs de skills. Não habilitar novos executáveis.
- **Reaproveitar:** Personalizações, Casa Config, raiz resolvida na prefeitura, política `bloquearFerramenta`, modos/grants/approvals/recibos atuais e catálogo nativo. Referências R01/R02/R06.
- **Componentes novos:** descritor mínimo de recurso, resolução de configuração com origem, ações/capacidades e revisão vinculada ao consentimento; extensão mínima do armazenamento autoritativo existente. Não criar segundo banco de permissões.
- **Dependências/riscos:** aprovação de semântica de desabilitação, consentimento persistente e alcance Allow all; migração não pode ampliar grant ou misturar projetos. Serializar publicação de estado e tratar configuração ilegível.
- **Testes de conclusão:** v1 legível; dois workspaces com mesmo nome de skill não compartilham estado local novo; global disponível sem grant transferido; corrida de salvamento preserva atualizações ou retorna conflito; tool desabilitada solicitada por stub não executa; Ask/Plan, DELETE e cancelamento mantêm contrato; tipos e fronteiras aprovados.
- **Homologação humana:** no mesmo modal, conferir fonte/escopo, alterar preferência em A, abrir B, negar e revogar uma operação sintética; comprovar ausência de efeito após bloqueio. Aceite explícito E1 antes da próxima implementação.

### E2 — descoberta, referência, importação e gestão local

- **Objetivo/escopo:** descobrir somente raízes conhecidas/configuradas; inspecionar sem executar; referenciar origem somente leitura e importar cópia independente; incluir desde já atualização manual, remoção própria, staging e rollback.
- **Reaproveitar:** discovery/criação de skills e API/UI Personalizações; identidade/política E1. Referências DS02/04, OC06, QW02/12/13, VS06/08.
- **Componentes novos:** adaptadores de fonte/plataforma, diagnóstico de leitura, plano de importação, pacote de arquivos/dependências, staging/commit e registro de propriedade. Priorizar skill/instrução local; manifestos MCP/hook podem ser detectados como inativos.
- **Dependências/riscos:** E1; caminhos de dados e regra de links aprovados. Distinguir pasta versionada de recursos do workspace dos binários/dados gerenciados. Nenhum leitor executa shell ou expande comandos dinâmicos.
- **Testes de conclusão:** missing/permission/parse error distintos; cancelamento/limites; traversal/link/junction/arquivo especial; mesmo nome em fontes distintas; hash alterado após plano exige revisão; falha antes/depois de publicação tem estado honesto; cópia funciona removendo fonte sintética; remover referência preserva origem; remover instalação toca apenas arquivos de propriedade AW; tudo local funciona sem rede.
- **Homologação humana:** detectar skill de fixture, usar por referência sem alterar bytes; importar, mover origem descartável e usar cópia; atualizar/voltar versão e remover; conferir que outro harness e outro workspace não mudaram. Aceite E2.

### E3a — skills e instruções funcionais ampliadas

- **Objetivo/escopo:** preservar `/nome`; parser/schema e recursos auxiliares; catálogo/carregamento progressivo para seleção automática aprovada; instruções por escopo com fonte visível. Não executar scripts na leitura.
- **Reaproveitar:** compositor do servidor, `InstrucaoDeProduto`, tradutores nativos, tools existentes, orçamento por porta atual, UI de Habilidades e categoria Instruções. Referências R03/R04.
- **Componentes novos:** leitor YAML/schema delimitado, loader de recurso-base, seleção/ativação com flags de invocação e resolvedor de instruções aplicáveis; ampliar contrato de origem sem duplicar histórico.
- **Dependências/riscos:** E1/E2; ordem de instruções e precedência de nomes decididas. Conteúdo não concede grants; corpo/recurso tem limites. Sintaxes dependentes de shell, subagent ou hook externo ficam incompatíveis até suporte próprio.
- **Testes de conclusão:** BOM/CRLF/YAML multilinha/duplicação/invalidade isolada; recursos relativos e caminhos com espaço; flags usuário/modelo; source ausente/alterada; skill desligada não é carregada nem executada; duas raízes não se contaminam; quatro protocolos recebem instrução no mecanismo correto; cenários históricos de consulta restrita continuam sem skills adicionais; budget sem nova função de memória.
- **Homologação humana:** invocar manualmente, pedir tarefa que selecione skill automática e conferir origem; desligar e repetir; inspecionar instruções aplicáveis e incompatibilidade de sintaxe. Validar que scripts só ocorrem se chamados e autorizados por tool. Aceite E3a.

### E3b — agentes como perfis sobre o Agir

- **Objetivo/escopo:** criar/importar/selecionar um perfil com instrução, alvo opcional e toolset restritivo; executar no loop atual. Delegação e agentes paralelos fora do primeiro contrato.
- **Reaproveitar:** E3a/compositor, Provedores/seletor, identidade de chat, modos, política e cartões. Referências VS05/09, OC01, DS05, QW05.
- **Componentes novos:** schema/adaptador de agente, catálogo e seleção contextual de perfil, composição da restrição de tools e indicação do perfil/revisão efetivos.
- **Dependências/riscos:** E1/E2/E3a; perfil pede modelo inexistente/desabilitado deve informar erro e não trocar silenciosamente. `tools: '*', permissionMode` ou equivalente externo não elevam permissões.
- **Testes de conclusão:** perfil inválido isolado; colisão/nome/scope; seleção sem herdar contexto de outro chat; ferramenta solicitada fora do perfil negada no executor; alvo exato/Auto; alteração de perfil em run não muda revisão silenciosamente; F5 restaura seleção permitida, não grants expirados.
- **Homologação humana:** comparar dois perfis na mesma fixture, conferir modelo/instrução/toolset efetivos, tentar efeito proibido e trocar chat/workspace. Aceite E3b.

### E4a — registro dinâmico no loop existente

- **Objetivo/escopo:** permitir descritores dinâmicos validados no anúncio, extração e despacho do Agir, antes de introduzir transporte MCP. Prova com executor inerte de fixture.
- **Reaproveitar:** catálogo, `anuncio`, `extracao`, `vizinho`, loop, guardas e eventos; E1. Referência principal OC07/09.
- **Componentes novos:** registry por contexto/revisão com descriptor/schema/efeito/executor, mapping de nomes do fio e tratamento de ID desconhecido/revogado. Nativas continuam no mesmo catálogo efetivo.
- **Dependências/riscos:** E1 e compatibilidade dos contratos públicos de Agir; não precisa de Ruflo. Alterar união/argumentos estáticos afeta quatro protocolos, classificação de efeitos e projeção durável; validar migração aditiva em vez de forçar tudo a string sem schema.
- **Testes de conclusão:** colisão entre nativa e dinâmica, nomes longos/inválidos, schema incompatível, args extras/tipos inválidos, tool forjada/não anunciada/revisão antiga; negar antes de executor; retorno/erro/cancelamento nos quatro protocolos; nativas e aprovações preservadas; sem contornar consultas restritas MC1/M6.
- **Homologação humana:** tool sintética aparece em Ferramentas com origem real, pede aprovação aplicável, deixa de executar ao desligar; nenhuma mudança de loop/interface paralela. Aceite E4a.

### E4b — MCP simples, supervisionado e autorizado

- **Objetivo/escopo:** cliente oficial com stdio como candidato inicial; iniciar/listar/chamar/parar um servidor mínimo de fixture e integrar resultado real ao Agir. HTTP/OAuth e capabilities adicionais ficam com suporte explícito ou adiados.
- **Reaproveitar:** registro E4a, política E1, inventário/instalação E2, eventos/cartões e padrões de término existentes. Referências VS10/11, DS06/07, OC07/08, QW10/11.
- **Componentes novos:** adaptador SDK versionado, supervisor/conexão por geração e contexto, resolvedor backend de env/segredos específicos, limites de protocolo/resultado, reconciliação de catálogo e UI na categoria MCP atual.
- **Dependências/riscos:** E4a; versão/protocolo, executáveis e semântica de start/call aprovados. Startup pode produzir efeitos; autorização do processo não prova sandbox. Não fazer probe automático na descoberta.
- **Testes de conclusão:** initialize/list/call/close reais em perfil isolado; startup e chamada negados separadamente; env canário não herdado; stdout inválido, stderr grande, frame/schema/lista excessivos e capabilities recusadas; falha parcial/paginação; timeout, disconnect e cancelamento; processo sem encerrar; revisão/revogação/raiz trocada; zero replay de efeito incerto; nenhuma conexão compartilhada entre contextos sem contrato. Quatro protocolos com a tool simples e regressão nativa.
- **Homologação humana:** em Windows, configurar, conectar conscientemente, chamar tool de fixture, negar, desligar/revogar e conferir processos encerrados/erro honesto; reiniciar AW e confirmar que instalar não equivale a executar. Linux tem gate técnico próprio; não inferir aprovação nele. Aceite E4b.

### E4c — experimento Ruflo opcional

- **Objetivo/escopo:** comprovar ou rejeitar compatibilidade de um artefato fixado via MCP, com uma capacidade pequena inspecionada. Não é requisito para concluir MCP geral ou avançar E5.
- **Reaproveitar:** E4b integralmente; nenhum adaptador de runtime Ruflo dentro de AW.
- **Componentes novos:** somente descriptor/fixture de integração e roteiro de compatibilidade; instalação externa isolada, sem init/sync de hosts.
- **Dependências/riscos:** E4b e escolha de artefato/scripts/dependências. Catálogo amplo não vira permissão; processo pode acessar disco/rede. Não usar prefixo de nome como garantia de leitura.
- **Testes de conclusão:** plano de §5.5; versão/protocolo e tool real; tentativa fora da allowlist negada pelo AW; offline/falha de dependência, cancelamento/encerramento e revogação; inventário de arquivos criados no perfil; AW opera sem Ruflo antes/depois. Resultado permitido: compatível no cenário, incompatível ou inconclusivo, com evidência.
- **Homologação humana:** proprietário decide se a capacidade testada é útil e aceita sua instalação externa opcional. Aceite limitado E4c não autoriza o catálogo inteiro nem as capacidades de memória/swarm.

### E5a — hooks com contrato de evento

- **Objetivo/escopo:** subset de eventos do Agir, sem disparar na descoberta/instalação; consentimento do hook, input/output mínimos e modo de falha explícito. Não incluir hooks de compactação nesta frente.
- **Reaproveitar:** fronteira de autorização E1, supervisor/padrões de processo de E4b, lifecycle/eventos de Agir, UI Hooks já existente. Referências VS12/13, DS08, QW08/09.
- **Componentes novos:** schema de evento/registro, dispatcher sem reentrância, executor supervisionado próprio para hook, codec limitado e revisão/configuração aprovadas.
- **Dependências/riscos:** E1/E2 e decisão de isolamento de §6.6; E4b fornece base operacional, embora MCP não seja requisito semântico de um hook shell. Nenhum hook concede autorização; mutação de args exige novo gate final. Falha de post-hook não apaga efeito confirmado.
- **Testes de conclusão:** instalar/scan não executa; evento fora do subset incompatível; negar/revogar/alterar revisão bloqueia; args alterados não reutilizam consentimento antigo; timeout/cancelamento/saída malformada/filho órfão; falha bloqueante e informativa distintas; zero recursão/duplicação; payload/log não expõem segredo ou histórico integral; modos read-only não ganham mutação indireta.
- **Homologação humana:** hook sintético com marcador em pasta descartável, fluxo negativo, revogação e Parar; verificar mensagem de limite de isolamento e significado de falha. Se for exigida sandbox rígida, homologar mecanismo real antes de habilitar código não confiável. Aceite E5a.

### E5b — plugins declarativos por contribuições

- **Objetivo/escopo:** instalar um bundle versionado que contribui tipos já funcionais; cada componente continua sob seu dono e consentimento. Formatos externos aceitos apenas no subset comprovado.
- **Reaproveitar:** inventário/instalador E2, loaders E3, MCP E4 e hooks E5a; algoritmos puros úteis AW17 após revisão; parser de componentes VS09 e modelo QW12.
- **Componentes novos:** manifesto/schema versionado, adaptadores delimitados, vínculo de propriedade/revisão de contribuições e ativação/remoção coordenada. Sem loader de JS arbitrário ou extension host.
- **Dependências/riscos:** categorias contribuintes prontas; bundle não herda trust para todos os componentes. Dependências/ciclos/conflitos e componentes parcialmente compatíveis devem ter estado próprio.
- **Testes de conclusão:** paths fora do bundle, revisões alteradas, dependência ausente/ciclo, colisões e contribuição duplicada; instalar não inicia hook/MCP; componente não suportado não fica funcional; desabilitar/atualizar/remove bloqueia novas chamadas e encerra processos próprios; rollback preserva dados anteriores e não remove origem externa.
- **Homologação humana:** usar bundle de fixture com skill+perfil+MCP+hook, aprovar componentes individualmente, remover e conferir inventário/processos/arquivos; importar formato incompatível e verificar explicação. Aceite E5b.

### E6 — fontes remotas e validação integrada

- **Objetivo/escopo:** catálogo de fontes permitidas para os tipos já suportados, download explícito, integridade, comparação de versões/permissões e acabamento da mesma UI. Não executar extensões VSIX tradicionais.
- **Reaproveitar:** instalador/revisões/rollback desde E2, compatibilidade/autoridade das etapas anteriores; referências VS08, DS09, OC06 e QW12/13.
- **Componentes novos:** adaptador de catálogo/download, cache limitado, manifesto de aquisição pinada, apresentação de diferenças e fluxo explícito de atualização. Assinatura, se adotada, requer raiz de confiança definida; hash sozinho não a substitui.
- **Dependências/riscos:** E2–E5; definição de fontes, política de atualização e licenças por pacote. Falha de rede não apaga instalações; aumento de capacidades invalida consentimento aplicável. Nenhum update/postinstall de startup automático.
- **Testes de conclusão:** catálogo indisponível/offline, versão removida, hash divergente, redirect/fonte inesperada, pacote truncado, download cancelado e extração adversarial; update com aumento de privilégio, rollback e ownership; E2E completo descobrir→importar/instalar→configurar→autorizar→usar→revogar→remover, sem alterar outro harness; regressão funcional adjacente, fronteiras, tipos/build e comparação nominal das falhas conhecidas.
- **Homologação humana:** usar e gerenciar integrações no modal em Windows, offline após instalação, atualização aceita/recusada e remoção; confirmar sobrevivência dos fluxos existentes de chat/editor/terminal. Aceite E6 não homologa M1–M8/MC1 ou paridade global da V1.

### 9.2 Regras comuns de teste e entrega

Cada subentrega deve produzir SPEC aprovada, diff revisável, verificações apropriadas e roteiro humano antes de iniciar a seguinte. Essa ordem de homologação individual vem da solicitação atual, não é substituída pela delegação histórica D140.

Usar perfis descartáveis fora do checkout e fora de caminhos filtrados como ruído pelo watcher; nunca reaproveitar `5174`/dados pessoais para teste mutável. Fixtures locais substituem catálogos/provedores externos nos negativos determinísticos. Chamadas reais precisam do ambiente e autorização aplicáveis; resultados de modelo, overhead do harness e estado do filesystem são evidências distintas. Não afrouxar asserts ou quarentenar falha nova para fechar gate.

A regressão de memória será apenas proteção dos fluxos já existentes que intersectem a mudança: consulta restrita não ganha tools extras; source histórica não concede autorização; projeção não passa a guardar conteúdo proibido. Falha descoberta nesse domínio deve ser registrada e tratada no seu escopo, sem transformar E em redesenho de M.

## 10. Decisões reservadas para a aprovação posterior

As seguintes alternativas já estão concretas para revisão; nenhuma requer interromper a E0 para perguntar detalhes de implementação.

| Decisão | Recomendação desta investigação | Consequência |
|---|---|---|
| Limite do primeiro agente personalizado | Perfil no mesmo Agir; delegação posterior | Entrega útil menor, sem runtime/orquestrador paralelo. |
| Primeira compatibilidade de plugin | Bundle declarativo versionado, por subset | Plugins JS/SDK e VSIX ficam explicitamente incompatíveis. |
| Desabilitação e revisão | Impedir anúncio **e** despacho de chamadas futuras; mudança executável exige revisar consentimento | Amplia deliberadamente o contrato v1, com migração e teste; efeito já iniciado tem estado honesto. |
| Identidade/migração v1 | Scope canônico + fonte/recurso; preservar origem legada sem converter em grants | Resolve colisão de projeto, sem trocar algoritmo de histórico de D130. |
| Precedência de nomes | Comando curto com origem efetiva visível; acesso por identidade explícita | Decidir fallback para cópia local desativada/inválida e colisão de bundles. |
| Alcance Allow all | Aprovação específica para habilitar/iniciar código externo; política por chamada conforme capacidade | Instalar um recurso não expande automaticamente o poder já aceito das tools nativas. |
| Persistência de consentimento | Só na autoridade existente; escopo/revisão/duração e revogação explícitos | Não usar enablement global como grant; ausência/erro não vira permissão. |
| Caminhos de dados | Preservar raízes v1; definir área própria de instalações e staging, separada do código do aplicativo | Workspace pode conter recurso versionado, sem misturar cache/binário gerenciado ao código-fonte do produto. |
| Primeiro MCP | Stdio, cliente oficial fixado e capabilities mínimas | HTTP/OAuth ficam para contrato separado ou extensão posterior, sem impedir conteúdo local offline. |
| Execução de hooks externos | Somente código explicitamente confiado sob privilégios normais, ou exigir sandbox real antes | Escolha muda custo e garantias de E5; não há solução por prompt/timeout. |
| Atualizações | Manuais com revisão/diff de capacidades desde E2; catálogo remoto em E6 | Sem `latest` ou autoativação silenciosa. |
| Ruflo | Experimento opcional E4c, sem init/sync/runtime embutido | Pode ser rejeitado sem bloquear extensibilidade nativa. |
| Inserção da frente E no roadmap | Proprietário valida posição sem renumerar 16–20 | E0 não transforma proposta externa em roadmap canônico. |

Escolha técnica de pacote YAML/validador e versão exata do SDK deve ser fechada na SPEC pertinente, após conferir distribuição, manutenção, lockfile e matriz de protocolos. Não precisa virar decisão humana de baixo nível, desde que respeite os limites aprovados.

## 11. O que esta E0 comprova e o que permanece aberto

**Comprova por inspeção estática:** o inventário e o fluxo de integração descritos; ausência de implementação funcional das cinco categorias futuras no caminho atual; pontos de reuso; contratos incompatíveis com ferramentas dinâmicas; diferenças concretas de mecanismos e dependências das referências nos commits fixados. Há evidência verificável para recomendar evolução do monolito e subdivisão dos gates.

**Não comprova:** comportamento executado de todas as referências, eficácia de sandbox, instalação de pacote publicado Ruflo, round-trip MCP no Agent Window, qualidade de seleção automática por modelo, portabilidade universal, ausência de vulnerabilidades, paridade/superioridade ou aceites humanos. Resultados de performance presentes nos fontes/comentários não foram convertidos em métricas desta E0.

**Questões para provas posteriores:** tamanho e tempo de scan em fontes grandes; parser/schema e dialetos efetivamente aceitos; latência e término de processos em Windows/Linux; licença/dependências do artefato distribuído; protocolo negociado com versões de servidor; privacidade de stderr/resultados; efeitos de startup e limites reais de cada integração. Todos têm gates nas microfatias, sem depender de instalar um harness externo no repositório principal.

**Encerramento:** entrega E0 concluída como relatório investigativo, com propostas e decisões pendentes. Código, configuração operacional e os nove canônicos permanecem sem alteração. Não há implementação de E1, aprovação de arquitetura definitiva ou homologação de M1–M8/MC1. **Parar após esta entrega e aguardar aprovação expressa do proprietário.**
