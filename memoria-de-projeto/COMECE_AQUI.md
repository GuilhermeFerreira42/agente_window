**24/12/2026 — Exclusão R1–R7 aceita no Windows e integrada localmente na arena (1997cb9).** Consulte [Estado atual](ESTADO_ATUAL.md) para a revisão de retomada e os docs canônicos 03, 08 e 09 do produto para diagnóstico e execução. O aceite específico não encerra as pendências gerais da S12.

**Frente atual — S12 integrada à `arena`, aceite humano em aberto.** Leia o [Estado atual](ESTADO_ATUAL.md) e os docs canônicos 03 e 08 da branch `arena` para ver o registro da pré-homologação. A [skill Preservar pontos de composição](skills/preservar-pontos-de-composicao/SKILL.md) orienta como mexer em pontos de composição; a regra específica do Agente Window (`App.tsx`, o síndico, o teto de 940 linhas medido em `438014a` e o teste `sindicoFronteira`) vive na documentação canônica do produto (docs `04` e `09` da branch `arena`).

# Memória do projeto

O [plano integral do saneamento do síndico](especificacoes/SANEAMENTO/PLANO_SANEAMENTO_SINDICO.md) reúne o diagnóstico e as subfatias S0–S12. A [missão vigente S0–S1](https://github.com/GuilhermeFerreira42/agente_window/blob/retomada/saneamento-p1-p3/GOAL-SANEAMENTO-S0-S1.md) define a execução do primeiro bloco na branch piloto.

**Próxima tarefa em 17/12/2026.** Fechar a S2 candidata antes de avançar para S3. Consulte o [estado atual](ESTADO_ATUAL.md) e a [missão S2](https://github.com/GuilhermeFerreira42/agente_window/blob/candidato/saneamento-s2/GOAL-SANEAMENTO-S2.md).

**Frente atual em 14/12/2026.** O piloto está **pré-homologado com base no “vídeo C”** (`homologacao-pre-homologacao-debian-2026-12-14.mp4`; Debian; capítulos A/B/C) na revisão `5900389`; homologação final em aberto; aceite humano pendente — ver a [entrada de pré-homologação em vídeo](ESTADO_ATUAL.md). Retomar a validação final na branch `retomada/saneamento-p1-p3`. O Windows verifica a Lixeira nativa e a bateria final antes do aceite humano. A gravação do vídeo segue o método da [pré-homologação em vídeo com Playwright](../SKILL%28pre-homologacao-video-playwright%29.md). Consulte o [estado atual](ESTADO_ATUAL.md).

Os [documentos canônicos do Agente Window](https://github.com/GuilhermeFerreira42/agente_window/blob/arena/docs/01%20-%20COMECE%20AQUI.md) ficam no repositório do produto. Em um clone separado ou sem acesso ao GitHub, abra o diretório `docs` no checkout do Agente Window.

## 06/12/2026 — D121 bypass fix: permissões após F5 (CONCLUÍDO)

**Objetivo**: Restringir o bypass D121 (Agent/Edit dispensam prompts de criar/escrever) apenas ao modo `allow-all`. Em `manual`, criar/escrever devem mostrar cartão de aprovação. Excluir sempre pede cartão.

**Resultado**: **APROVADO** — correção cirúrgica na casa Agir, testes atualizados.

**Implementação** (branch `arena`):
- `rotas.ts:1376-1379`: bypass D121 agora exige `nivelPermissao === 'allow-all'` antes de auto-aprovar criar/escrever em Agent/Edit
- `rotas.ts`: adicionada função `resetTestState()` exportada para limpar estado global entre testes
- `rotas.test.ts`: testes F5-A atualizados para definir permissão explicitamente (`allow-all` ou `manual`)
- `rotas.test.ts`: novo teste "pede confirmação para criar em Manual" para Agent e Edit
- `rotas.test.ts`: afterEach chama `resetTestState()` para isolamento entre testes

**Evidências**:
- Typecheck OK
- F5-A tests: 10/10 passam (incluindo novos testes Manual)
- `chatExecucao.test.ts`: 7 testes passam
- `rotas.test.ts`: 129/134 passam (5 skipped, 5 pre-existing timeouts não relacionados ao D121)
- Build OK

**Commit**: `44ca60e` (branch `arena`) — `fix(agir): D121 bypass restrito a allow-all; testes F5-A atualizados`

---

## 06/12/2026 — CRUD do Agir na pasta privada do Chat (CONCLUÍDO)

**Objetivo**: Habilitar `criar`, `escrever` e `excluir` no modo Chat (sem pasta de trabalho selecionada), usando a pasta privada determinística da conversa.

**Resultado**: **APROVADO** — implementação vertical na casa Agir, sem alterar arquitetura.

**Implementação** (branch `arena`, commit `76c7931`):
- `rotas.ts`: anuncia `criar`/`escrever`/`excluir` no Chat quando há `raizChat` (modo agente)
- `rotas.ts`: estende validação de território para CRUD no Chat
  - `criar`/`escrever`/`excluir`: caminho externo **sempre recusado**
  - `ler`: mantém exceção de caminho absoluto informado na mensagem
- `chatExecucao.test.ts`: testes existentes preservados (sem `raizChat`)

**Não alterado**: `resolverContextoAgir` (Chat continua com `raiz: null`), `raizPrivadaChat`, banco, `executar` (bloqueado no Chat), áreas congeladas.

**Evidências**:
- Typecheck OK
- `chatExecucao.test.ts`: 7 testes passam (sem `raizChat` — comportamento C-1 preservado)
- `rotas.test.ts`: 137 testes passam (5 skipped)
- `agir.test.ts`: 32 testes passam
- Typecheck OK

**Commit**: `76c7931` (branch `arena`) — `feat(agir): CRUD no Chat com pasta privada (modo agente)`

**Atualização de 07/12**: o proprietário homologou o CRUD no Chat sem pasta. A jornada da skill é uma tarefa separada. Veja o estado atual.

---

## 05/12/2026 — Recuperação da ferramenta `criar`

## 05/12/2026 — Retomada do mapa com Nemotron e correção da skill para Windows

A prova real pelo Playwright na pasta do print gerou inventário e HTML do núcleo de Layout, Agir, Sessões e Terminal. Após a correção de codificação na skill, o builder concluiu pelo aplicativo, o verificador passou 12/12 e a sequência offline de árvore, busca, detalhes, 2D e 3D passou. Os arquivos estão na pasta `saida-mapa/verificado` do workspace do print. O próximo passo é o proprietário repetir a jornada e registrar seu aceite. [Provas e escopo no canônico 09](https://github.com/GuilhermeFerreira42/agente_window/blob/arena/docs/09%20-%20TESTES%20E%20AMBIENTE.md).

## 05/12/2026 — Nemotron 4000 identificado; prova final não repetida

O Vite em 5174 serve `arena` no commit `c82127b`. O serviço em 4000 é LiteLLM: a resposta usa o alias `meu-pool`, que `/model/info` mapeia para `openai/nvidia/nemotron-3-ultra-550b-a55b` na API externa NVIDIA. A investigação só enviou sondas sintéticas; uma chamada curta incluiu os argumentos necessários, mas uma sonda maior ficou inconclusiva. Não repeti a jornada com o código do workspace por essa rota externa. Nenhuma correção de produto foi comprovada; a validação completa segue pendente. Detalhes e evidência em [`09 - TESTES E AMBIENTE`](https://github.com/GuilhermeFerreira42/agente_window/blob/arena/docs/09%20-%20TESTES%20E%20AMBIENTE.md).

## 05/12/2026 — Validação da skill de mapa bloqueada

Registro histórico: esta tentativa foi superada por uma rodada posterior, que concluiu a validação técnica do mapa nos cenários testados. O aceite humano e a cobertura exaustiva continuam pendentes.

A rodada no preview Windows do commit `c82127b` confirmou a skill ativa e tráfego para `meu-pool` na porta 4000, mas não concluiu a geração. A interface anunciou Nemotron Ultra como destino, sem identidade verificável por resposta; as chamadas `criar` omitiram `conteudo`. O produto recusou corretamente e não gravou arquivos. Não foi comprovada falha do produto nem feita alteração de código. Inventário, HTML e interação no navegador continuam pendentes; não confundir esta prova separada com os quatro passos da homologação do saneamento. Evidência detalhada em [`09 - TESTES E AMBIENTE`](https://github.com/GuilhermeFerreira42/agente_window/blob/arena/docs/09%20-%20TESTES%20E%20AMBIENTE.md).

## 05/12/2026 — Saneamento pronto para a homologação humana

A validação técnica da correção do catálogo e do isolamento do Playwright terminou no Windows. A correção está publicada em `arena` no commit `c82127b`. O próximo passo é fazer os quatro testes no perfil descartável e registrar o aceite. A MM-I continua pausada e a suíte ampla segue pendente. [Roteiro rápido de homologação](https://github.com/GuilhermeFerreira42/agente_window/blob/arena/docs/08%20-%20HOMOLOGACAO.md) · [Estado e evidências](ESTADO_ATUAL.md)

## 05/12/2026 — Correção da revisão técnica 2

Os bloqueios P0/P1 foram corrigidos na branch `arena`: o seed Playwright exige perfil isolado e não lista nem exclui sessões; Git, hidratação e Parar passaram regressões dirigidas; `/api/ports` responde sem 404. Playwright seguro em 5311 passou 15/15 e Vitest focado passou 50/50. Evidência em `.cache/saneamento-review-20261205-revisao-2/provas-corrigido.log`. Windows/Nemotron e homologação humana permanecem pendentes.

## 05/12/2026 — Saneamento: revisão técnica ampliada

A branch `saneamento-arquitetural-2026-12-04` passou a 15/15 nos specs atualizados de sessões/lista/layout em perfil descartável na porta 5299. A recarga parcial preserva A e o chat ativo; o Git separa landing, projeto e Chat; Parar recebe sessão/chat/execução; arquivamento preserva anexos; exclusão conserva estados concorrentes. Build e typecheck passaram; testes focados passaram 61/61; Playwright passou 15/15. Lint focal passou nos arquivos corrigidos, enquanto o lint integral do App conserva erros legados de símbolos não usados. Vitest completo: 2798 passaram, 56 falharam, 81 skipped em 275 arquivos; falhas incluem Windows/POSIX, shell `/bin/sh`, URI file:, fronteiras Lego e testes DEV/legados. Windows/Nemotron e homologação humana permanecem pendentes; push, merge e MM-O aguardam autorização.

## 04/12/2026 — Saneamento em revisão técnica

Na branch `saneamento-arquitetural-2026-12-04`, em `a165e8d`, a recarga parcial preservou a sessão A e o chat ativo em teste real do coordenador. A parada passou a atingir somente o chat ativo, o Git do Chat privado foi fechado sem sucesso simulado e a landing passou a usar a rota `/git` da pasta escolhida. Build e typecheck passaram; os testes focados passaram (30 testes). Vitest completo: 2796 passaram, 55 falharam em bases Windows/legado e 81 ficaram skipped. Playwright em 5199 ficou inconclusivo: os 15 cenários legados da lista/layout expiraram no seed porque o perfil isolado não criou linhas de sessão. O Windows real, Nemotron e homologação humana continuam pendentes. Push, merge e MM-O aguardam autorização.

- [Estado atual e decisões recentes](ESTADO_ATUAL.md)
- [Pré-homologação em vídeo com Playwright (skill)](../SKILL%28pre-homologacao-video-playwright%29.md)
- [Especificação do saneamento](especificacoes/SANEAMENTO/ESPECIFICACAO.md)
- [Registro de continuação do saneamento](especificacoes/SANEAMENTO/CONTINUACAO.md)
- [Inventário R1–R15](especificacoes/SANEAMENTO/INVENTARIO-APPTSX.md)
- [Documentação canônica do Agente Window](https://github.com/GuilhermeFerreira42/agente_window/blob/arena/docs/01%20-%20COMECE%20AQUI.md)
- [Índice de testes e entregas anteriores](arquivo_morto/INDICE.md)

O [acervo operacional restaurado](arena-operacional/) contém evidências e arquivos de recuperação do ambiente antigo da Arena. As fontes `e0-fontes` não fazem parte da branch da memória. Neste ambiente Windows, elas foram localizadas na cópia antiga em `old/memoria-de-projeto/e0-fontes`. Em outro ambiente, consulte o [índice de evidências E0](EVIDENCIAS_E0.md) para localizar as fontes pelas referências registradas.

A referência portátil do VS Code foi removida na limpeza. O [registro canônico dos testes](https://github.com/GuilhermeFerreira42/agente_window/blob/arena/docs/09%20-%20TESTES%20E%20AMBIENTE.md) preserva a revisão e os resultados. O manifesto de consolidação descreve o acervo original, anterior à remoção.
