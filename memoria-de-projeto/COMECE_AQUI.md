# Memória do projeto

## 06/12/2026 — Regressão Agir em produção Windows com provedor real 4001

**Objetivo**: Testar todas as ferramentas do catálogo Agir (listar, buscar, ler, criar, escrever, executar, excluir, anexos, histórico, consulta entre chats) pelo chat de produção no Windows, usando o build real na porta 5174 e o provedor LiteLLM real na porta 4001 (modelo `meu-pool-4001` = Nemotron 3 Nano Omni).

**Estado**: Bloqueado — o servidor de preview não cria o banco de dados no diretório de teste isolado (`AGENTE_WINDOW_DATA_DIR`).

**Causa raiz**: A variável `AGENTE_WINDOW_DATA_DIR` definida no PowerShell (`$env:AGENTE_WINDOW_DATA_DIR = "..."`) não é herdada pelo processo Node.js quando lançado em modo detached/background via ferramenta `powershell`. O backend inicializa `getAppDir()` (lê `process.env.AGENTE_WINDOW_DATA_DIR`) antes que a variável esteja visível ao processo.

**Evidência**:
- Diretório padrão `~/.agente_window` contém `agente_window.db` (262 KB) — criado em execuções anteriores
- Diretório de teste `C:\Users\Usuario\AppData\Local\Temp\agente-window-test-data` permanece vazio
- Health endpoint responde, mas `/api/sessions` retorna `sessions_unavailable` (banco não inicializado)

**Soluções testadas**:
1. Modo detached/background via ferramenta → variável não herdada
2. Dynamic import no `server.mjs` com `dataDir` explícito → backend ainda lê `process.env` no module init
3. Set `process.env.AGENTE_WINDOW_DATA_DIR` antes do dynamic import → mesma ordem de inicialização

**Próximos passos**:
- Opção A: Rodar servidor em foreground (janela PowerShell separada) para teste manual
- Opção B: Modificar `getAppDir()` para aceitar override explícito (`setDataDirOverride`) e chamar após dynamic import
- Opção C: Usar Vite dev server via `e2e-isolado.ps1` que já isola o perfil corretamente

**Playwright**: Testes `agir_producao.spec.ts` prontos (8 cenários cobrindo todo catálogo), mas dependem do servidor com banco isolado.

**Provedor 4001**: Confirmado ativo — LiteLLM com pool `meu-pool-4001` (4 chaves NVIDIA, modelo `nemotron-3-nano-omni-30b-a3b-reasoning`).

---

## 05/12/2026 — Recuperação da ferramenta `criar`

## 05/12/2026 — Retomada do mapa com Nemotron e correção da skill para Windows

A prova real pelo Playwright na pasta do print gerou inventário e HTML do núcleo de Layout, Agir, Sessões e Terminal. Após a correção de codificação na skill, o builder concluiu pelo aplicativo, o verificador passou 12/12 e a sequência offline de árvore, busca, detalhes, 2D e 3D passou. Os arquivos estão na pasta `saida-mapa/verificado` do workspace do print. O próximo passo é o proprietário repetir a jornada e registrar seu aceite. [Provas e escopo no canônico 09](../agente_window/docs/09%20-%20TESTES%20E%20AMBIENTE.md).

## 05/12/2026 — Nemotron 4000 identificado; prova final não repetida

O Vite em 5174 serve `arena` no commit `c82127b`. O serviço em 4000 é LiteLLM: a resposta usa o alias `meu-pool`, que `/model/info` mapeia para `openai/nvidia/nemotron-3-ultra-550b-a55b` na API externa NVIDIA. A investigação só enviou sondas sintéticas; uma chamada curta incluiu os argumentos necessários, mas uma sonda maior ficou inconclusiva. Não repeti a jornada com o código do workspace por essa rota externa. Nenhuma correção de produto foi comprovada; a validação completa segue pendente. Detalhes e evidência em [`09 - TESTES E AMBIENTE`](../agente_window/docs/09%20-%20TESTES%20E%20AMBIENTE.md).

## 05/12/2026 — Validação da skill de mapa bloqueada

A rodada no preview Windows do commit `c82127b` confirmou a skill ativa e tráfego para `meu-pool` na porta 4000, mas não concluiu a geração. A interface anunciou Nemotron Ultra como destino, sem identidade verificável por resposta; as chamadas `criar` omitiram `conteudo`. O produto recusou corretamente e não gravou arquivos. Não foi comprovada falha do produto nem feita alteração de código. Inventário, HTML e interação no navegador continuam pendentes; não confundir esta prova separada com os quatro passos da homologação do saneamento. Evidência detalhada em [`09 - TESTES E AMBIENTE`](../agente_window/docs/09%20-%20TESTES%20E%20AMBIENTE.md).

## 05/12/2026 — Saneamento pronto para a homologação humana

A validação técnica da correção do catálogo e do isolamento do Playwright terminou no Windows. A correção está publicada em `arena` no commit `c82127b`. O próximo passo é fazer os quatro testes no perfil descartável e registrar o aceite. A MM-I continua pausada e a suíte ampla segue pendente. [Roteiro rápido de homologação](../agente_window/docs/08%20-%20HOMOLOGACAO.md) · [Estado e evidências](ESTADO_ATUAL.md)

## 05/12/2026 — Correção da revisão técnica 2

Os bloqueios P0/P1 foram corrigidos na branch `arena`: o seed Playwright exige perfil isolado e não lista nem exclui sessões; Git, hidratação e Parar passaram regressões dirigidas; `/api/ports` responde sem 404. Playwright seguro em 5311 passou 15/15 e Vitest focado passou 50/50. Evidência em `.cache/saneamento-review-20261205-revisao-2/provas-corrigido.log`. Windows/Nemotron e homologação humana permanecem pendentes.

## 05/12/2026 — Saneamento: revisão técnica ampliada

A branch `saneamento-arquitetural-2026-12-04` passou a 15/15 nos specs atualizados de sessões/lista/layout em perfil descartável na porta 5299. A recarga parcial preserva A e o chat ativo; o Git separa landing, projeto e Chat; Parar recebe sessão/chat/execução; arquivamento preserva anexos; exclusão conserva estados concorrentes. Build e typecheck passaram; testes focados passaram 61/61; Playwright passou 15/15. Lint focal passou nos arquivos corrigidos, enquanto o lint integral do App conserva erros legados de símbolos não usados. Vitest completo: 2798 passaram, 56 falharam, 81 skipped em 275 arquivos; falhas incluem Windows/POSIX, shell `/bin/sh`, URI file:, fronteiras Lego e testes DEV/legados. Windows/Nemotron e homologação humana permanecem pendentes; push, merge e MM-O aguardam autorização.

## 04/12/2026 — Saneamento em revisão técnica

Na branch `saneamento-arquitetural-2026-12-04`, em `a165e8d`, a recarga parcial preservou a sessão A e o chat ativo em teste real do coordenador. A parada passou a atingir somente o chat ativo, o Git do Chat privado foi fechado sem sucesso simulado e a landing passou a usar a rota `/git` da pasta escolhida. Build e typecheck passaram; os testes focados passaram (30 testes). Vitest completo: 2796 passaram, 55 falharam em bases Windows/legado e 81 ficaram skipped. Playwright em 5199 ficou inconclusivo: os 15 cenários legados da lista/layout expiraram no seed porque o perfil isolado não criou linhas de sessão. O Windows real, Nemotron e homologação humana continuam pendentes. Push, merge e MM-O aguardam autorização.

- [Estado atual e decisões recentes](ESTADO_ATUAL.md)
- [Especificação do saneamento](especificacoes/SANEAMENTO/ESPECIFICACAO.md)
- [Documentação canônica do Agente Window](../agente_window/docs/01%20-%20COMECE%20AQUI.md)
- [Índice de testes e entregas anteriores](arquivo_morto/INDICE.md)

O [acervo operacional restaurado](arena-operacional/) contém as evidências e os arquivos de recuperação do ambiente antigo da Arena. As [fontes de referência](e0-fontes/) ficam separadas. Consulte esses materiais quando precisar investigar o histórico ou comparar arquiteturas.

A referência portátil do VS Code foi removida na limpeza. O [registro canônico dos testes](../agente_window/docs/09%20-%20TESTES%20E%20AMBIENTE.md) preserva a revisão e os resultados. O manifesto de consolidação descreve o acervo original, anterior à remoção.
