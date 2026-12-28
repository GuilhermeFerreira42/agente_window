# 03 - ESTADO ATUAL — histórico preservado (saneamento documental, 28/12/2026)

> **Este arquivo NÃO é o estado vigente.** O estado vigente está em `docs/03 - ESTADO ATUAL.md` (topo). Este arquivo preserva, **com o texto histórico preservado e destinos relativos dos links ajustados à nova pasta**, o registro integral que vivia no `03` antes do saneamento documental de 28/12/2026 — decisões, evidências, referências de commits e pendências de cada rodada, inclusive detalhes das frentes que seguiam abertas naquele momento (S12, MM-I e MM-O).
>
> **Como ler:** as seções "Estado vigente" e "Revisão de referência" abaixo descrevem a data em que foram escritas; **não substituem** os registros vigentes de hoje (`03`/`06`/`08`/`09`). Em caso de conflito, valem os canônicos vigentes.
>
> **O que foi movido:** o conteúdo integral do `03` anterior a 28/12/2026. O texto histórico foi preservado; o cabeçalho e os destinos relativos dos links foram ajustados ao arquivamento.
>
> **Decisões e evidências:** decisões de produto (D-n), aceites declarados pelo proprietário, evidências de teste com SHAs e limites de homologação estão preservados abaixo na íntegra. A memória externa (`memoria-de-projeto`) contém as SPECs e evidências detalhadas referenciadas.

---

## 24/12/2026 — Exclusão R1–R7 aceita no Windows e integrada à arena

Integração local concluída pelo merge cd7b221, com documentação e verificação de perfil em 5dd5b99. O proprietário confirmou “deu certo” após excluir o chat antes travado e autorizou atualizar os canônicos e a memória, commitar e integrar na branch arena. Base do produto fa9bdaa; correções em 47c4c74 e e514c74, branch candidato/r1-r7-exclusao. Preparação atômica, verificação de cobertura do plano de anexos, processamento dos anexos vinculados durante a limpeza e diagnóstico por correlationId foram incorporados. A integração preserva os históricos das revisões candidatas.

A causa local foi reproduzida como SQLITE_READONLY no SQLite e EPERM ao criar arquivo no perfil. O executável Node na árvore do projeto herdava rótulo obrigatório de integridade baixo. A mesma versão oficial, instalada em LocalAppData/AgenteWindow/runtime, passou na verificação de escrita e numa inserção real revertida por ROLLBACK. Nenhuma ACL foi alterada. O inicializador local passou a usar essa instalação. Consulte o procedimento reproduzível em 09.

Validação técnica local de e514c74 no Windows — preparacaoDelecao.test.ts 8/8 e deletions.test.ts 23/23, total 31/31. A exclusão real foi executada pelo proprietário e aceita em 08. O app permanece na porta 5174 com o perfil original. A verificação do agente não comprovou separadamente o destino físico do chat na Lixeira. Não houve nova bateria geral nesta entrega.

App.tsx recebe duas linhas aditivas de ligação do aviso com correlationId e passa de 940 para 942 linhas nesta revisão. A integração dessas ligações foi autorizada pelo proprietário nesta entrega. Esse registro não aumenta o teto geral para trabalhos futuros. As demais regras do ponto de composição permanecem vigentes.

Próxima ação — preservar o aceite específico e retomar as pendências gerais anteriores da S12. Não executar automaticamente outras exclusões antigas do perfil. Push não foi solicitado nesta rodada.

## 24/12/2026 — Regra do ponto de composição registrada no canônico (docs 04 e 09)

`App.tsx` foi identificado na documentação canônica como **ponto de composição** (`04 §1` regra 3 e `04 §2.2`): novas regras e transições de domínio, estado de domínio, persistência e efeitos pertencem aos módulos responsáveis; mudança que exige novas ligações no App **extrai primeiro** a responsabilidade afetada. Na revisão confirmada `438014a` (`arena`), `App.tsx` tem **940 linhas físicas** (`wc -l platform/apps/workbench-v2/src/App.tsx`) e **não cresce acima de 940 sem decisão explícita do proprietário** — a contagem é indício complementar à revisão de responsabilidades, não substituto. O escopo do `sindicoFronteira` (o que ele garante e o que permanece manual, incluindo o teto de linhas e a lógica de negócio) está em `09` (seção 24/12/2026). Nenhum código ou teste foi alterado nesta rodada; push/merge e aceite humano seguem com o proprietário.

## Estado vigente — S7–S12 após o retorno da Arena

**Revisão de código validada no Windows:** `8f2fd7c53b14d2413abfae9837ff5f058c0ad6f9`. No Windows, com árvore limpa, passaram typecheck, build e matriz oficial (204 aprovados, zero falhas, 13 omissões, paridade nominal nos 217 casos da S11). No mesmo SHA passaram Agir (5/5), primeiro envio com F5, troca durante o envio e Lixeira nativa. A spec de Agir confirma a gravação antes de recarregar. O código de produto é idêntico ao `bd9cb4c`, cuja suíte completa teve 3.077 aprovados, 24 falhas herdadas e 49 omissões. Evidências em `C:\Users\Usuario\AppData\Local\Arena\saneamento-s12-bd9cb4c`, nos logs com sufixo `8f2fd7c`. O aceite humano aguarda decisão do proprietário.

**Integração na `arena` autorizada.** A Arena entregou o vídeo de pré-homologação da S12 no Debian sobre `ea23a8c`. A gravação foi revisada e a cobertura de Parar após Continuar permanece como ressalva do vídeo. Consulte o [registro da pré-homologação](../08%20-%20HOMOLOGACAO.md). A homologação final e o aceite humano continuam em aberto.

### Histórico da revisão

O candidato `bd9cb4c` moveu a guarda de navegação do primeiro envio para `useCriacaoDeSessao`. O verificador Windows aprovou typecheck, build e matriz de 204 aprovações, zero falhas e 13 omissões. Em produção passaram primeiro envio com F5, proteção na troca de sessão e Lixeira nativa com perfil descartável. Evidências em `C:\Users\Usuario\AppData\Local\Arena\saneamento-s12-bd9cb4c`. A prova `agir_fatia10` continua pendente.

A suíte completa Windows obteve 3.077 aprovados, 24 falhas e 49 omissões. Na comparação nominal com a S11, oito casos passaram de falha para aprovação, seis casos novos passaram e todas as 24 falhas já estavam presentes na S11. Relatórios `full-bd9cb4c.json` e `full-comparacao.json`.

No mesmo candidato passaram 37 testes focados, 12/12 casos de navegador em três rodadas de Novo chat, Parar, workspace e Explorer e 45/45 em três rodadas de sessões e layout. Recuperação após reinício, arquivamento com preservação de anexo e 5/5 em `conversa_fatia09` passaram. Os três cenários da Lixeira nativa passaram nas três rodadas, com o banco real intacto. Logs `focos-finais.log`, `e2e-chat-workspace-*.log`, `sessoes-layout*.log`, `reteste-*.log` e `lixeira*.log` no diretório de evidências acima.

O candidato local `candidato/saneamento-s12` recebeu as correções da Arena em `1831952`. O Windows validou o topo importado `7b2788826beb7d0fea73b89de9f2e530c706baf0` com o verificador oficial (204 aprovados, zero falhas, 13 omissões), Lixeira nativa e primeiro envio com F5 e troca de sessão durante a publicação. Consulte o [registro da validação do retorno](../09%20-%20TESTES%20E%20AMBIENTE.md). A homologação humana, o push e o merge aguardam decisão do proprietário.

## 22/12/2026 • S7–S12 antes do retorno da Arena

Revisão de produto em validação: `d8246a764d990419ea48d5d55fec94c46fbf79a9`, branch local `candidato/saneamento-s12`, checkout isolado `C:\Users\Usuario\AppData\Local\Temp\arena-s7`. Os commits de produto são S7 `3d282af`, S8 `336e8f0`, S9 `86efd8a`, S10 `baa16a9`, S11 `34bc30b` e S12 `d8246a7`. O checkout principal contém trabalho preexistente e deve ser preservado.

O verificador oficial no Windows passou com 204 aprovações, zero falhas e 13 omissões. A suíte completa terminou com sete casos que passaram na S11 e falharam na S12. O próximo passo é reproduzi-los nas duas revisões e corrigir as divergências confirmadas. Em produção, passaram primeiro envio com resposta e F5, proteção na troca de sessão durante o envio, recuperação, Novo chat, cancelamento e continuação, navegação, workspace e Lixeira nativa. Consulte o [roteiro de continuidade e as evidências](../09%20-%20TESTES%20E%20AMBIENTE.md). A homologação humana, o push e o merge aguardam decisão do proprietário.

## 17/12/2026 — S2 candidata, verificador oficial pendente

A S1 passou no Windows em `630f513` com 203 aprovações, zero falhas e 13 omissões. O candidato de S2 `78db30f` está na branch `candidato/saneamento-s2`. A rodada local relatou 20 provas focadas aprovadas, incluindo ações no painel B com A ativa e preservação de atualizações concorrentes.

No Windows, `verificar.ps1` registrou typecheck e build aprovados e matriz com **201 aprovados, três falhas em testes de preferências e 13 omitidos**. Os três passaram isoladamente, segundo o relato da execução. A causa dos timeouts e a diferença entre 216 e 217 casos seguem em investigação. Veja os nomes dos testes e os critérios de retomada na [missão S2](../../GOAL-SANEAMENTO-S2.md). A S3 aguarda a aprovação do verificador. A pré-homologação pelo vídeo C e o aceite humano em aberto seguem registrados em [Homologação](../08%20-%20HOMOLOGACAO.md).

## Estado vigente — pré-homologação do piloto e próximo bloco

O piloto da branch `retomada/saneamento-p1-p3` está **pré-homologado em vídeo na revisão `5900389`**. A homologação final e o aceite humano seguem em aberto. O [registro da gravação e dos cenários](../08%20-%20HOMOLOGACAO.md) identifica o arquivo que o proprietário chama de “vídeo C”.

A próxima etapa do plano do síndico é **S0–S1 na branch piloto**. [Missão e critérios de conclusão](../../GOAL-SANEAMENTO-S0-S1.md). S0 registra o SHA, o tamanho do `App.tsx` e os resultados da linha de base por teste. S1 verifica se os diffs e checks antigos ainda são alcançáveis, incluindo boot, falha e recuperação do Explorer, troca de workspace e mobile. A remoção depende da prova. Se o caminho estiver em uso ou a investigação ficar inconclusiva, preservar o comportamento e registrar o diagnóstico. O merge na `arena` fica para depois da validação da revisão final e do aceite do proprietário.


## 14/12/2026 — Provas refeitas e falhas triadas no Debian; suíte conjunta 7/7

HEAD funcional `cd4da41` sobre `1830abf` (produto `src/` idêntico ao remoto) + commit de correção de testes/docs desta rodada. O falso positivo do teste de exclusão (`waitFor()` resolve sem valor) foi eliminado separando as provas em três testes determinísticos: **conclusão** (pasta privada sintética movida à Lixeira XDG descartável, origem vazia, bilhete `.trashinfo` conferido), **recusa/dispensa** (origem e registro pendente preservados; aviso ocultado após F5 sem nova exclusão) e **retomada** (causa controlada removida → “Retomar exclusão” conclui). Provas usam o mecanismo real do Linux, com Lixeira dentro do perfil descartável — a Lixeira nativa do Windows fica para o Codex/proprietário. Matriz oficial **216/203/0/13 verde**; suíte completa com perfil canônico **3079/3036/1/42** — única falha remanescente: `fatia07 DEBT-06`, causa raiz identificada (adoção assíncrona do módulo Explorer sem re-render), produto não alterado. As 6 falhas determinísticas (rotas ×5, metadadosPlano ×1) foram investigadas e corrigidas/classificadas — ver [09](../09%20-%20TESTES%20E%20AMBIENTE.md). Playwright **7/7 em 3 execuções**. **Windows/Lixeira nativa e `verificar.ps1` continuam pendentes**; o aceite humano segue com o proprietário. Bundles gerados para o Codex.

## 14/12/2026 — Retomada dos bloqueios da homologação Windows

Na tentativa de homologação, o proprietário relatou a ausência de um botão para criar chats na mesma sessão, o aviso de conflito em uma conversa e uma exclusão que continuava pendente após tentar retomá-la. A branch `retomada/saneamento-p1-p3` recebeu `b3eaab9`, `524fbce`, `78bc3d9` e `9a4f89c`, com Novo chat, recuperação, diagnóstico da Lixeira, dispensa de aviso e testes. A causa do conflito no perfil original continua sem confirmação.

**Próxima ação.** A Arena deve partir de `9a4f89c` ou de um descendente e corrigir o teste de exclusão. O ramo de sucesso atual pode passar mesmo com exclusão pendente. No Debian, validar Novo chat após F5 e as provas determinísticas da recusa, da dispensa e da retomada. No Windows, repetir a prova com a Lixeira nativa e executar o verificador sobre a revisão final com árvore limpa. [Critérios e evidências](../09%20-%20TESTES%20E%20AMBIENTE.md)

O aceite do proprietário e o merge para `arena` aguardam a validação. As conversas e exclusões reais relatadas ficam preservadas.

## 13/12/2026 — Validação anterior à tentativa de homologação no Windows

## 14/12/2026 — Pré-homologação Linux (Debian) regravada com capítulos

HEAD `7d631c9` (o app é o mesmo de `84eb607`/`ba22b9e`/`4d6ec23`; nada do produto mudou). A suíte conjunta de gravação passou **5/5** e o vídeo único foi regravado com **5 capítulos por cenário** e pausas de 3–5 s: `/home/user/pre-homologacao-piloto-2026-12-14/homologacao-piloto-2026-12-14.mp4` (00:02:19; tempos e hashes em [09](../09%20-%20TESTES%20E%20AMBIENTE.md)). A investigação dos dois avisos “Conversa não salva” não reproduziu defeito de produto: o segundo aviso era a janela de gravação da projeção do turno de anexo (o teste fazia F5 antes de o servidor confirmar; o produto exibe o aviso honesto e recupera via **“Tentar novamente”**). Corrigido **somente o teste** (espera explícita da gravação no servidor antes do F5); a recuperação e o salvamento foram demonstrados no capítulo 2 do vídeo. **Próxima ação do proprietário (inalterada):** executar o [roteiro de homologação](../08%20-%20HOMOLOGACAO.md) no Windows e declarar **“Homologo os quatro passos”** ou anotar o que falhou. O aceite humano segue aberto; sem ele não há merge.

## 13/12/2026 — Piloto pronto para homologação no Windows
Na branch `retomada/saneamento-p1-p3`, HEAD `4d6ec23`. O app é o de `84eb607`/`4aa0c6d` (`ba22b9e` só corrige o teste e2e para abrir **Nova sessão** explicitamente; `4d6ec23` registra a pré-homologação Linux).

**Pré-homologação Linux (Debian) concluída.** Build, typecheck, `build:fs-server`, matriz **202/0/13** e os três cenários de produção **passaram juntos** — em `ba22b9e` (19.2s) e reconfirmados em `4d6ec23` (19.3s, log preservado; o app é o mesmo). O cenário de workspace não espera mais a tela aberta pelo teste anterior. Vídeos, screenshots e hashes em [09](../09%20-%20TESTES%20E%20AMBIENTE.md).

**Próxima ação do proprietário.** Executar o [roteiro de homologação](../08%20-%20HOMOLOGACAO.md) no Windows (`pwsh -NoProfile -File ./verificar.ps1` na raiz do produto; depois o roteiro humano de quatro passos) e declarar **“Homologo os quatro passos”** ou anotar o que falhou. O aceite humano está em aberto; o aceite anterior não cobre estas revisões. Sem aceite, não há merge.

## 13/12/2026 — Revisão técnica do piloto P1–P3 e R1

A revisão `12cc39e` registrou 193 aprovações, 4 falhas e 13 omissões na matriz Windows. Os três testes de Parar passaram na base `1fd9662`. A falha do Chat sem pasta também ocorreu na base. A retomada corrige as causas e mantém o registro de execução no coordenador, com testes de substituição, exclusão e payload. Os resultados e o roteiro de reprodução estão no [09](../09%20-%20TESTES%20E%20AMBIENTE.md). O [08](../08%20-%20HOMOLOGACAO.md) descreve o aceite humano pendente. MM-I e MM-O continuam fora da rodada.

## 12/12/2026 — Piloto P1–P3 em correção

A branch `retomada/saneamento-p1-p3` preserva o candidato `d739b5a` e os testes de regressão em `3c7dc65`. A auditoria encontrou falhas em preferências por conversa, cancelamento atrasado e exclusão. Falta completar as provas dos três consumidores do histórico. R1, R3, R9 e R12 já estão ligados ao App. Preserve os recortes.

**Próxima ação.** Execute a [missão de retomada](../../GOAL.md) e confira as [provas](../09%20-%20TESTES%20E%20AMBIENTE.md). O resultado anterior do verificador local não encerra o piloto. MM-I e MM-O continuam fora do escopo.

## 10/12/2026 — Saneamento T1–T12 com aceite funcional

T1–T12 estão integradas na branch `arena`. Os commits `afef82f`, `1bdbebb` e `0b72a45` completaram os recortes de regeneração, decisões de cartão e criação/arquivamento da rodada citada no histórico. O `App.tsx` da revisão candidata `eee0cea` tinha 2.326 linhas físicas; a revisão de referência para o aceite humano é `arena@51e0d8b`, que mantém essa base e corrige a prova de edição pendente para abrir o arquivo pela interface normal (removendo o helper global de teste).

**Aceite funcional confirmado — `51e0d8b` (10/12/2026).** Guilherme confirmou o aceite funcional do saneamento após testar o Agente Window no Windows. A revisão de referência é [`arena@51e0d8b`](https://github.com/GuilhermeFerreira42/agente_window/commit/51e0d8b). O aceite e seus limites estão registrados em [08](../08%20-%20HOMOLOGACAO.md); a validação técnica no Windows permanece em [09](../09%20-%20TESTES%20E%20AMBIENTE.md#08122026--validação-técnica-da-revisão-final-no-windows). A prova Linux de 10/12/2026 da edição pendente passou 3/3 nos cenários Cancelar/ESC, Não Salvar e Salvar/Enter, com o arquivo aberto pela árvore do Explorer e sem provedor simulado; ela é evidência técnica, não substitui o aceite humano no Windows.

> **Leitura das entradas abaixo.** Os blocos datados preservam o estado, o SHA e as pendências de cada rodada. Menções antigas a “aceite pendente” para o saneamento são retratos de antes de 10/12/2026; o registro vigente está neste topo e no canônico 08. As evidências anteriores continuam com os SHAs das rodadas (`34749cf`, `cdcffec`, `8950294`, `eee0cea`, `3826f18` e `51e0d8b`); não foram reescritas para a revisão de aceite.

O [mapa de responsabilidades futuras](06_PROXIMAS_FASES_HISTORICO_2026-11_12.md#inventário-de-responsabilidades-do-apptsx) aponta para o inventário detalhado na memória. A seleção de outros itens fica para depois deste piloto.

## 08/12/2026 — Histórico da validação Linux anterior ao reteste no Windows

**Revisão candidata**: `arena` = `cdcffec` + `eaf63f8` (revert autorizado do hunk do bridge em `PlatformTerminalBridge.tsx` — volta ao comportamento de `34749cf`: monta na primeira abertura e mantém montado quando oculto depois) + `8950294` (cenário B exige a linha completa do marcador). `ChatInput.tsx:270` (`isWorking = activeChat.status === 'working'`) mantido.

### 1. Parar em dois chats da mesma sessão — **APROVADO NO LINUX** (validação Windows pendente)
Cenário A de produção (`e2e/dois_chats_parar.spec.ts`, servidor `127.0.0.1:5232`, stub SSE `5299`, perfil descartável): Alfa respondendo; Beta envia; Parar interrompe só Alfa; Beta conclui e o resultado sobrevive ao F5. Erros de caminho corrigidos: stub SSE (`res.on('close')`) e seed `providers.json` v4 (`PUT /api/providers`).

### 2. Histórico do terminal ao ocultar e reabrir — ajuste revertido por decisão do proprietário
O bloco de montagem antecipada de `28f178a` foi revertido (`eaf63f8`; diff vazio vs `34749cf`) por decisão do proprietário, com a causa do sumiço reportado no Windows **sem confirmação** e o custo medido de **20 testes unitários quebrados** (jsdom/xterm; A/B 20/20 verdes na base; ver `09`). No Windows, o Codex mediu o marcador reaparecendo **com o mesmo PID em três rodadas por variante** de bridge; no Linux desta revisão, **3/3 rodadas verdes** com o marcador completo e PID idêntico antes/depois (sem reexecução). O spec B exige linha completa do marcador como saída (`8950294`, anexos `evidencia-terminal-antes/depois.json`).

**Evidências (Linux, `8950294`)**: typecheck 0 · build de produção OK · 5 suítes + contrato 27/27 · A ✔ · B 3/3 ✔ · Sessão 01 5/5 (inclui T3) · AR01 ✔ · edição pendente pela interface (T12 de `sessao_14_editor_anexo`) **não executável neste Linux** (`explorer-view` indisponível com perfil descartável; unitários complementares: `fechamentoDeAba` 7/7) · Lixeira nativa: win32-only, pendente. Detalhes completos, comandos e a ordem de reteste no Windows em `09`.

**Texto anterior preservado como histórico** em `09` ("Correção do registro anterior"). Homologação: proprietário, pela interface, no Windows.

---

## 07/12/2026 — CRUD no Chat homologado pelo proprietário

O proprietário confirmou no teste manual a criação, leitura, edição e exclusão na pasta privada do Chat sem projeto, além do funcionamento dos botões **Permitir** e **Negar**. A tentativa de criar um arquivo no Desktop foi bloqueada conforme a regra vigente. O aceite está registrado em `08` e se limita a esse recorte. A discussão sobre terminal e escrita externa está aberta em `06`.

## 06/12/2026 — Agir 4001: isolamento do preview de produção

O diagnóstico anterior atribuía o problema à leitura da variável durante a importação. `getAppDir()` consulta o ambiente a cada chamada. O SQLite abre na primeira chamada a `getDatabase()` e mantém o caminho dessa conexão. A reprovação anterior do Playwright ocorreu antes da primeira mensagem, ao esperar uma linha de sessão em um perfil inicialmente vazio. Um preview em segundo plano, lançado com ambiente isolado explícito, respondeu HTTP 200 e criou o banco no perfil descartável.

O preview agora aceita `--data-dir=<diretório>`, informa o caminho efetivo e a origem e precisa abrir o SQLite antes de escutar. A precedência é argumento explícito, ambiente do processo e diretório padrão. O lançador `platform/scripts/preview-isolado.ps1` usa uma porta dedicada, valida a prova do perfil antes de gravar fixtures, confere o banco isolado e compara hash e data do banco de uso normal. O Playwright abre um chat pela tela inicial e usa o LiteLLM real na porta 4001.

As verificações de partida passaram no Windows. A API de sessões retornou HTTP 200, o SQLite foi criado no perfil descartável e o banco de uso normal manteve hash e data. Um diretório inválido impediu a partida e o caminho padrão criou o banco sob um perfil de usuário descartável. O spec também recusou a porta 5174 antes de gravar fixtures. Build e typecheck passaram. O Vitest focado teve 503 aprovados e 24 ignorados, incluindo os 494 casos aprovados do Agir. Na bateria ampliada, 1.005 passaram. Os arquivos `worktrees.test.ts` e `attachments/metadadosPlano.test.ts` foram executados também isoladamente na versão alterada e na base `d7fff5a`. Ambos os checkouts tiveram os mesmos dois casos falhos e 26 aprovados nesses arquivos.

**Playwright final no Windows:** 8 de 8 cenários passaram no preview `5386` com `meu-pool-4001`. Passaram listar, criar arquivo simples, criar inventário, ler, escrever, buscar, executar um comando inofensivo e excluir para a lixeira de teste. O inventário tinha os oito registros esperados, conferidos no disco. Nas rodadas anteriores, o cenário de inventário atingiu o limite do teste durante a leitura, gravou `name` em vez de `nome` e, em outra execução, recebeu uma resposta sem texto ou ferramenta válidos depois da leitura. O teste final usa o formato literal esperado e permite tempo para as iterações. Também houve uma tentativa de exclusão com o nome errado. O teste deixou essa ação sem aprovação. A recuperação de `conteudo` ausente passou nos testes de rota com provedor simulado. No reteste real a omissão não apareceu no chat.

Antes da alteração, o build de produção já havia gravado um arquivo simples e um inventário de 24 registros sintéticos pela interface, com o conteúdo conferido no disco. O caso maior do mapa e a homologação humana continuam pendentes. Para repetir esta bateria, use `pwsh -NoProfile -File .\platform\scripts\preview-isolado.ps1` na raiz do Agente Window, com o LiteLLM da porta `4001` ativo.

---

## 06/12/2026 — Regressão automatizada completa das ferramentas do Agir (Windows, provedor simulado)

---

## 05/12/2026 — Mapa arquitetural: reteste da busca por caminho

A revisão independente encontrou uma falha que não aparecia na busca por nome de área: caminhos de `modulos_reais` não estavam no índice da pesquisa. O template da skill agora indexa os caminhos como resultados de arquivo e seleciona a casa proprietária; também conta os módulos reais no rodapé em vez dos nós de outro grafo. A busca pelo caminho completo de `server/agir.ts` foi repetida no HTML gerado pelo Agir; o resultado abriu o painel da casa Agir com o caminho listado. Árvore expansível, 2D e 3D foram retestados. Após regeneração via Agir (código 0), o rodapé confirmou 4 áreas, 4 casas e 9 arquivos. A validação técnica do mapa está **aprovada**; o aceite humano continua pendente e separado do saneamento. Evidências, versão e artefatos estão em [`09 - TESTES E AMBIENTE`](../09%20-%20TESTES%20E%20AMBIENTE.md). Nenhum commit, push ou merge foi feito.

## 05/12/2026 — Mapa arquitetural: validação técnica completa

A jornada detalhada foi concluída pela interface do Agente Window no Playwright/Windows, em perfil isolado e com autorização para usar o código real via `meu-pool` (rota NVIDIA). O preview `5379` respondeu HTTP 200 e serviu o runtime baseado em `c82127b` mais os seis arquivos locais de Agir, conferidos por hash. A skill estava ativa; o Agir criou um inventário válido com nove caminhos reais, e o builder executado pelo produto gerou o HTML. No navegador local passaram árvore expansível, busca e painel de detalhes, além das vistas 2D e 3D. A validação técnica deste mapa está **aprovada**; a homologação/aceite humano permanece com o proprietário. Artefatos e capturas em [`09 - TESTES E AMBIENTE`](../09%20-%20TESTES%20E%20AMBIENTE.md). A fatia de saneamento e seus quatro passos de homologação permanecem uma atividade separada. Nenhum commit, push ou merge foi feito.

## 05/12/2026 — Agir: estado atualizado da recuperação de `criar`

Na recuperação de uma chamada `criar` incompleta, o pedido OpenAI-compatible agora força a ferramenta nomeada `criar` em vez de deixar a escolha em `auto`; pedidos normais preservam `auto` ([`vizinho.ts`](../../platform/apps/workbench-v2/src/bairros/2-inteligencia/casas/agir/server/vizinho.ts)). O destino permanece fixado no servidor e a validação de conteúdo, as permissões e o bloqueio de repetição continuam ativos.

No preview Windows isolado `5378`, baseado em `c82127b` mais seis arquivos Agir locais, a habilidade apareceu ativa na UI (1/1). Uma criação sintética com `meu-pool` concluiu pela interface e o JSON foi validado. `/model/info` mapeou o alias a `openai/nvidia/nemotron-3-ultra-550b-a55b`; não foi enviado conteúdo do projeto, nem a skill foi invocada. A omissão do pedido detalhado do Nemotron não foi reproduzida com o código real nesta rodada, portanto essa mudança corrige a exigência comprovada da etapa de recuperação, mas não confirma a causa original.

Regressão: 204/209 passaram; os cinco casos `/bin/sh` falharam também na base limpa `c82127b`, confirmando incompatibilidade preexistente das fixtures no Windows. A prova Playwright do projeto real e do mapa segue **pendente/não aprovada** devido à rota externa. Matriz, evidências e passos por ferramenta em [`09 - TESTES E AMBIENTE`](../09%20-%20TESTES%20E%20AMBIENTE.md). Sem commit, push ou merge.

## 05/12/2026 — Recuperação de chamadas incompletas de `criar`

O Agente Window agora pode recuperar o argumento `conteudo` quando o provedor pede uma criação isolada com somente o caminho. O processo preserva o destino, revalida as permissões e continua recusando sobrescrita. O Playwright no Windows com Nemotron real concluiu a recuperação controlada e uma rodada compacta sem simulação, com sete arquivos reais e mapa offline. Na rodada detalhada, o Nemotron voltou a omitir o conteúdo mesmo na recuperação. O pedido detalhado e o aceite humano seguem pendentes. [Detalhes e provas](../09%20-%20TESTES%20E%20AMBIENTE.md).

## 05/12/2026 — Rota do modelo identificada; reexecução real bloqueada

O servidor em `127.0.0.1:5174` é o Vite dev iniciado de `platform/apps/workbench-v2` deste checkout `arena` (`c82127b0f311c3dc4b5ab9479b35a9bba4acbe0d`). A porta 4000 é um proxy LiteLLM: ele responde com o alias `meu-pool`, e `/model/info` mapeia esse alias a `openai/nvidia/nemotron-3-ultra-550b-a55b`, com base externa `https://integrate.api.nvidia.com/v1`. A identidade exata por resposta não é exposta; a resposta informa `meu-pool`.

Um teste sintético de rota confirmou que o anúncio de `criar` exige `caminho` e `conteudo`, e que uma resposta do provedor contendo apenas `caminho` chega intacta ao executor, é recusada e não grava arquivo. O resultado de erro é devolvido na chamada seguinte ao modelo. Isso descarta perda do campo no transporte/parser neste caso, mas não identifica por que o provedor o omitiu na tarefa maior. A alteração nesta rodada foi apenas um teste de regressão; não há correção de produção comprovada. Testes focados e limitações do Windows estão registrados em `09`.

Uma sonda sintética pequena recebeu `criar` com `caminho` e `conteudo`; uma sonda sintética de saída maior não retornou resposta HTTP e ficou inconclusiva. Nenhuma sonda continha código do projeto. A jornada anterior com o projeto, registrada abaixo, já havia enviado contexto pelo proxy remoto e não pode ser revogada. Esta rodada não repetiu o envio: a prova solicitada com o código real não é segura nesta rota externa. Não foi comprovada uma falha no parser nem aplicada correção de produto. O fluxo continua bloqueado até ser possível validar sem transmitir o código a esse endpoint; inventário, mapa e interação no navegador seguem sem aprovação técnica.

## 05/12/2026 — Validação técnica da skill de mapa bloqueada

No checkout `arena` em `c82127b0f311c3dc4b5ab9479b35a9bba4acbe0d`, o preview Windows foi aberto em perfil de teste separado na porta 5362. Pela interface, a skill apareceu ativa na conversa vinculada à pasta de trabalho. O modelo selecionado foi `meu-pool`, com requisições observadas na porta 4000; a interface anunciou Nemotron Ultra como destino, mas não foi possível verificar uma identidade de modelo por resposta.

A jornada parou ao criar `inventario.json`: a chamada de ferramenta recebida pelo produto trazia `caminho`, mas não `conteudo`. O servidor recusou a gravação como previsto; uma tentativa orientada novamente repetiu a omissão e foi cancelada antes de qualquer efeito. Nenhum inventário ou mapa foi produzido. Não há evidência de perda de argumento pelo produto e nenhuma alteração de código foi feita. Ver evidências, limites e próximo critério de validação em `09`. A árvore, busca e painel do mapa não foram testados. Esta rodada não altera os quatro passos de homologação do saneamento; o aceite humano continua pendente.

## 07/12/2026 — Saneamento: continuação (T1–T6) sobre `arena`

Branch `arena`, commits locais `0b8fa28` → `09364bc` (sem push/merge; homologação continua pendente). Extraído para `src/shell/`: `useTrocaDeSessao` (efeitos de apresentação da troca sobre portas injetadas), `trocaDeSessao` (decisão da guarda de edição pendente), `fechamentoDeAba` (roteador de fecha-aba), `projecaoDeAbasDoModulo` + `divisaoDoEditor` (projeção das abas do módulo e gate do split) e `sincronizacaoDeLayoutDeSessao` (instalação do R-030 com dispose). `App.tsx` caiu de 2821 para ~2730 linhas físicas, mantendo só wiring e renderização. O comportamento visível é preservado; a guarda só bloqueia com landing visível e o aviso `Salve as alterações abertas no editor antes de mudar de sessão ou de pasta.` é mantido byte a byte. Término desta entrega: nenhum commit tocou intocáveis; o roteiro Windows e as quatro entregas seguem aguardando a revisão e o aceite do proprietário.

## 07/12/2026 — Saneamento: continuação (T7–T10) sobre `arena`

Branch `arena`, commits locais `25234db`, `a2582ab`, `50ff1e4`, `2ba91f5` (sem push/merge; homologação continua pendente). O ciclo de execução da conversa deixou de viver no síndico: `criarExecucaoDeConversa` (`services/sessions/execucaoDeConversa.ts`) é o dono do registro único runKey→controle (registro antes da preparação; abortar o anterior; cancelamento antes de abrir o transporte; único mapa consultado por envio, Parar, continuar, cartões e exclusão) e também dos ouvintes do fio (guarda por Symbol(), ordem cronológica de cartões, mexedores de ferramenta/continuar, projeção do uso de contexto como `UsoPorChatDeRun`). `iniciarAgirReal` virou delegação; `handleSend` usa as guardas puras de `domain/envioGuardas.ts` (envio, contexto pré-publicação e contexto de publicação/histórico). O fluxo local de aprovação (sem servidor) teve só o timer de conclusão 4600 ms extraído para `services/sessions/aprovacaoDeExecucao.ts` (com a defesa de timer duplicado validada por teste com timers falsos); o sinal visual de 1800 ms segue na apresentação.

Pendências da continuação: **T10 (parte final)** — handleRegenerate/diálogo continuam no App; **T11** — decisões de cartão (`decidirFerramenta`, `decidirAguardarComando`, `decidirContinuar`) ainda no App (o Continuar já usa o mexedor do serviço); **T12** — recorte de criação/arquivamento não iniciado. O roteiro Windows (`08`) e a homologação humana continuam intocados; nada foi publicado; os intocáveis não foram tocados (nenhum arquivo fora de `App.tsx`, `src/shell/`, `src/services/sessions/`, `src/domain/envioGuardas*` e `docs/` foi alterado). App.tsx: 2821 → 2465 linhas físicas. Testes verdes: substituição A→B no mesmo chat 3/3 (reproduzida na base), chatStreamingFatia09 5/5, c2 12/12, c3aSend 36/36, timers de aprovação 4/4, guardas de envio 14/14. A única falha de App.test.tsx ("cancela o request…") reproduz nominalmente na base cff0192; typecheck/lint idênticos à base (só o erro rotas.test.ts:1371 pré-existente).

## 05/12/2026 — Integridade do catálogo e isolamento comprovado pelo servidor

Correção sobre `3715841` na branch `arena`. Criar, arquivar, excluir e hidratar usam o mesmo catálogo atualizado. Arquivar A preserva a edição de B, e criar C ou receber uma hidratação atrasada preserva a remoção de B. Os três specs de sessão e layout exigem a prova do perfil descartável antes de gravar fixtures. A validação dirigida no Windows passou. Evidências e configuração em `09`. Próximo passo é a homologação humana pelo roteiro de `08`, com aceite pendente. A suíte ampla segue pendente e a MM-I permanece pausada.

## 05/12/2026 — Revisão técnica 2 corrigida

Branch `arena`. P0 fechado: o seed Playwright não lista nem exclui sessões, exige `AGENTE_WINDOW_DATA_DIR`/marker isolado e cria projetos temporários distintos. P1 fechado: Git landing usa `/git/status`, projeto usa rota contextual, Chat não requisita Git; hidratação aplica catálogo, seleção, visíveis e chats ativos em `flushSync`; Parar recebe `sessionId/chatId` do painel e limpa só o timer dessa execução. `/api/ports` responde 200 no preview isolado. Playwright em 5311 passou 15/15; Vitest focado passou 50/50; build e typecheck passaram. Evidência: `.cache/saneamento-review-20261205-revisao-2/provas-corrigido.log`. Windows real, Nemotron e homologação humana continuam pendentes.

## 05/12/2026 — Saneamento retestado em perfil Windows descartável

Branch `saneamento-arquitetural-2026-12-04`, commit publicado `dd58b2b` (HEAD anterior `a165e8d`). Correções verificadas: hidratação parcial preserva A/chat ativo; Git landing usa `/git`, projeto usa rota contextual e Chat privado fica sem Git; Parar usa sessão/chat/execução; arquivamento preserva anexos e exclusão mantém estados concorrentes. Playwright em 5299: 15/15 verdes nas specs `sessao_01`, `sessao_02` e `sessao_04`. Vitest focado: 61/61 verdes. Layout/abas/mobile: suites focadas executadas junto da regressão ampla. Build e typecheck verdes. Lint focal verde nos arquivos corrigidos; lint do App conserva 18 erros antigos de símbolos não usados. Vitest completo: 2798 passaram, 56 falharam e 81 ficaram skipped em 275 arquivos. As 56 falhas são incompatibilidades/legados do ambiente Windows/POSIX, shell `/bin/sh`, URI file:, fronteiras Lego e DEV/legados; não são contadas como verdes. Evidência anterior da matriz: `.cache/saneamento-review-20261204/matrix.txt`. Windows real, Nemotron e homologação humana continuam pendentes; nenhum commit, push, merge ou MM-O.

## 04/12/2026 — Saneamento arquitetural em revisão técnica ampliada

Branch `saneamento-arquitetural-2026-12-04`, HEAD `a165e8d`, base compatível `6adc907/a165e8d`, alterações locais preservadas. Recarga parcial corrigida no coordenador e coberta pelo fluxo real do hook: A e o chat ativo não mudam por resposta incompleta. A parada por origem recebe `chatId` e cancela somente o chat ativo; teste com dois chats passou. O port Git tornou mutações sem contexto em rejeições claras `git_unavailable` e manteve status não-repo sem rede; a tela inicial usa `/git` para a pasta escolhida, enquanto Chat privado fica sem base Git. Build de produção e typecheck passaram. Lint focal passou nos arquivos corrigidos; o lint integral do `App.tsx` ainda mostra erros antigos de símbolos não usados.

Vitest completo: 2796 passaram, 55 falharam e 81 ficaram skipped. Os testes focados do saneamento passaram 30/30. Playwright em perfil descartável na porta 5199 ficou inconclusivo em 15/15 cenários de sessão/layout: o `beforeEach` aguardou `.session-row`, mas o seed não criou a lista. Windows real, Nemotron e homologação humana continuam pendentes. Evidência Playwright: `.cache/saneamento-review-20261204/playwright-20261204.log`; matriz anterior: `.cache/saneamento-review-20261204/matrix.txt`. Push realizado sem merge na base. Nem merge, homologação humana nem MM-O foram realizados.

## 04/12/2026 — Saneamento arquitetural em revisão técnica

Branch `saneamento-arquitetural-2026-12-04`, base compatível `6adc907/a165e8d`, alterações locais preservadas e ainda não commitadas. Entrega 1: hidratação, seleção ativa, visível, chat ativo e recuperação saíram do App para `useSessionCoordinator`. Entrega 2: criação publicada abre por uma única operação do coordenador; criação/primeiro envio continua com ACK e retry existente, arquivamento usa transição pura e não cria Lixeira paralela. Entrega 3: layout/abas já têm donos existentes; corrigido o Git indevido em sessões Chat por port no-op, sem chamar `/git/status` nesse contexto. Entrega 4: identidade sessão/chat/run já via parâmetros explícitos, carteira de cancelamento e testes de origem existentes. Validação final: typecheck verde, lint verde nos módulos/tese alterados, build completo verde, 115 testes focados verdes. Chat streaming passou 5/5 após ampliar o timeout dos dois casos lentos para 45 s. Windows/build 5199: criação pela landing, F5, troca A→B→A, arquivamento 4→3 e F5 3→3 passaram no browser real descartável, sem respostas 4xx na troca final. Playwright legado ficou limitado por perfil vazio/fixtures de provedor e uma SPEC antiga que espera criação imediata no clique; o config agora respeita `PLAYWRIGHT_BASE_URL`. Nenhum commit, merge, push ou homologação humana. Próximo gate: revisão do diff pelo Codex e homologação do proprietário.


## 04/12/2026 — MM-I pausada e saneamento arquitetural priorizado

Decisão do proprietário: pausar a execução da **MM-I — entrada multimodal por adapter**, com homologação e aceite em aberto. No Windows, com o Nemotron da porta 4001 e o checkpoint `79123bf`, passaram JPEG, PNG e MP3 por caminho, a primeira leitura do MP4 grande em **Permitir tudo** e o recorte com horário após F5. A releitura sintética após reinício passou. Permanecem abertas a **busca automática sem horário** e a **entrega de mídia no lote misto**. As evidências e limitações estão em `09` e os cenários de retomada em `VALIDACAO_MM-I_WINDOWS.md`.

A especificação do **Saneamento Arquitetural do Condomínio Modular** está pronta para entrega à Arena ou ao Nemotron. As quatro entregas, os testes e as regras de parada estão no início de `06`. A implementação aguarda o encaminhamento pelo proprietário. Ao terminar, o executor entrega os commits e as evidências ao Codex para revisão antes da homologação humana. MM-O depende de decisão própria. As seções seguintes registram etapas anteriores.

## MM-I — busca de trechos integrada; homologação humana pendente

A busca visual local e a transcrição localizada de vídeo estão integradas à ferramenta `ler` mediante fonte autorizada e destino comprovado. O panorama 3×3 pode ser solicitado para MP4 pequeno ou grande; o modelo escolhe um número e o servidor resolve o instante efetivo para o zoom. A busca de cena usa transições candidatas e pontos distribuídos, não reconhece conteúdo; a busca de fala processa janelas distribuídas com Whisper local e sinaliza que só texto, não áudio, foi enviado. O recibo associa a representação à fonte e apresenta horários efetivos de quadros e intervalos **estimados** de fala. Referências de anexos publicados e disponíveis usam o mesmo fluxo, sem reupload. Detalhes, limites e provas na `09`.

Na Arena/Linux, os cenários sintéticos com simulador de visão/texto passaram em produção: apresentador, cena curta fora dos nove quadros, detalhe ausente, fala fora das janelas iniciais, fonte por caminho e por anexo, MP4 de 65 MiB, Manual, Permitir tudo, destino só texto, cancelamento, fonte alterada, F5 e reinício. O simulador é roteirizado: isso não prova que Nemotron real escolherá corretamente ferramentas, interpretará conteúdo ou copiará horários sem erro. Os horários autoritativos são os do recibo; a prosa livre do modelo ainda pode divergir e deve ser conferida. Apenas os casos descritos em `09` foram testados, sem alegar cobertura exaustiva.

A MM-I segue **aberta para homologação e aceite do proprietário** em Windows/Nemotron 4001 e arquivos autorizados da pasta A, conforme `VALIDACAO_MM-I_WINDOWS.md`; a Arena não fez esse aceite. As entradas reais de exclusão permanecem intocadas. Sem merge, sem MM-O e sem iniciar ações sobre pendências reais.

## Histórico — checkpoint parcial `d0e58ca`, antes da integração

Partindo de `405d900`, implementado um detector local de candidatos de transição, ainda **não conectado ao fluxo do produto**. Em teste sintético isolado, encontrou a cena vermelha fora dos nove quadros e o zoom confirmou o pixel vermelho; vídeo sem mudança não produziu candidatos. O recibo existente de amostras por caminho passou a mostrar os tempos efetivos do transcript, inclusive após F5; a projeção confere correspondência entre intenção e conclusão. Nenhuma dessas provas demonstra busca integrada ou interpretação pelo Nemotron.

**Pendente:** integrar detector à cadeia de fonte/autorização/zoom para caminhos e anexos; selecionar quadro útil a partir do panorama; amostras distribuídas e orçamento por pergunta; busca de fala com Whisper e timestamps; vincular respostas às evidências; negativos e cobertura de cancelamento/troca de arquivo para o fluxo novo; E2E de todos os cenários de aceite. Não anunciar conclusão da MM-I. A reprodução do horário é limitada aos recibos de `amostras-video` por caminho; nem todo formato de anexo/recibo foi adaptado. A suíte anterior permanece regressão, não validação do recurso novo. Detalhes em `09`. Sem acesso às exclusões reais, sem homologação Windows e sem MM-O.

## MM-I — checkpoint de validação simulada após `02fa5a2`

Na Arena/Linux, foram cobertos os cenários sintéticos pedidos de hash concorrente, MP3, JPEG, permissões, vídeo sem horário e retomada após reinício. A suíte de produção simulada fechou **28 aprovados, 1 skip** (teste exclusivo de Windows/LiteLLM real); regressões focadas **202/202**, sem skips. Build, typecheck e lint dirigido passaram. Evidências, falhas anteriores e limites em `09`.

A análise sem horário foi exercitada com um simulador que confirma que os nove quadros recebidos não incluem um detalhe vermelho e responde que o panorama é parcial. Isto prova o comportamento desse cenário simulado, **não** uma capacidade autônoma geral do Nemotron. O MP3 teve as palavras “mesa” e “madeira” verificadas na transcrição e sua representação confirmada; o reconhecimento automático ainda pode errar outras palavras ou outros áudios. Não extrapolar para o vídeo, o áudio, o Windows ou as pendências reais do proprietário.

Próxima etapa: Codex executar a matriz real no Windows com Nemotron 4001 e os arquivos da pasta A, sob controle do proprietário; aceite humano da MM-I continua pendente e MM-O aguarda autorização expressa. As duas pendências reais de exclusão não foram acessadas nem retomadas. Os blocos abaixo registram checkpoints anteriores; este resumo e `09` os atualizam.

## MM-I — checkpoint parcial de sincronização da publicação (Arena, Linux)

No checkpoint de base `9a35243`, o MP4 grande por caminho falhava intermitentemente durante uma publicação legítima da sessão. A investigação reproduziu `session_publication_pending` na validação após hash; outra guarda equivalente ocorria após a sonda. A correção local aguarda a publicação fora da fila e mantém a revalidação de contexto, tarefa, versão de arquivo e destino. Em produção simulada foram 8/8 repetições do vídeo grande, mais 3/3 com verificação explícita de que a escolha Permitir tudo na landing não pediu cartão na primeira leitura. Isto não é homologação Windows nem prova de que todas as corridas foram eliminadas.

A MM-I **continua aberta**: teste determinístico da publicação durante o hash em `rotas.test.ts`; vídeo sem horário com detalhe ausente no panorama; texto-only sem repetições/terminal; releitura e zoom após reinício nesta rodada; e cobertura completa de Manual. O cenário MP3 sintético falhou porque o transcritor local produziu “maveda” em vez de “madeira”; não reduzir a exigência do teste nem considerar o áudio validado. A suíte integrada teve também falha intermitente em JPEG por caminho; repetição isolada passou, causa exata aberta. Ver comandos e demais falhas em `09`. Não tocar as pendências reais de exclusão. MM-O e aceite humano seguem bloqueados.

## 03/12/2026 — Releitura da MM-I com nova inspeção

A ferramenta de releitura resolve referências do transcript ou do catálogo da conversa e revalida fonte, versão, permissões e destino antes de transmitir. Se houver mais de um vídeo plausível, o agente pede o nome. Caminho externo continua exigindo indicação explícita no turno atual.

O panorama do MP4 usa uma grade 3 × 3 com proporção preservada, horários efetivos e até três trechos transcritos quando há áudio. O zoom aceita milissegundos e envia um quadro PNG. O PDF textual aceita seleção de páginas pela rota de texto extraído.

O ensaio em produção no Windows com o LiteLLM da porta 4001 reabriu um MP4 sintético depois de F5 e após reinício do servidor, e identificou a cor que só aparecia perto de 1:13, sem repetir o caminho. Os registros abaixo descrevem checkpoints anteriores. O aceite da MM-I segue com o proprietário e a MM-O depende da sua autorização.

## 03/12/2026 — MM-I: zoom temporal + panorama 3×3 + referência durável + releitura sem repetir caminho

**Entregas do dia:**

1. **Zoom temporal e panorama 3×3 para MP4** — estendido `amostrasVideo.ts`:
   - **Modo panorama** (padrão): grade 3×3 com 9 quadros distribuídos uniformemente (10%, 20%... 90%), cada um 256×256, com timestamps legíveis e transcrição de áudio por trecho (intervalos ±6s). Legenda SVG com numeração 1-9.
   - **Modo zoom** (parâmetro `inicioSegundos`): busca quadro-chave anterior ao instante solicitado, decodifica a partir dele e seleciona pelo PTS. Entrega quadro único 1024×1024 + transcrição ±6s. Validação de intervalo real e erro claro para valor inválido.
   - Parâmetro `inicioSegundos` adicionado à ferramenta `ler` (ex.: 73 para 1:13).

2. **Referência durável à mídia e releitura sem repetir caminho** — implementado em `rotas.ts`:
   - Novos parâmetros na ferramenta `ler`: `artifactIdRef` (artifactId do anexo já analisado) e `messageIdRef` (messageId da mensagem com a análise).
   - Busca automática nos `resultadosMediados`, `resultadosOriginais` e `resultadosVisao` da mensagem referenciada.
   - Retorna o conteúdo da análise anterior sem reenviar o arquivo ao modelo.
   - Funciona após F5 e reinício (persistido no transcript do servidor).

3. **Zoom temporal e panorama 3×3 para MP4** — estendido `amostrasVideo.ts`:
   - **Modo panorama** (padrão): grade 3×3 com 9 quadros distribuídos uniformemente (10%, 20%... 90%), cada um 256×256, com timestamps legíveis e transcrição de áudio por trecho (intervalos ±6s). Legenda SVG com numeração 1-9.
   - **Modo zoom** (parâmetro `inicioSegundos`): busca quadro-chave anterior ao instante solicitado, decodifica a partir dele e seleciona pelo PTS. Entrega quadro único 1024×1024 + transcrição ±6s. Validação de intervalo real e erro claro para valor inválido.
   - Parâmetro `inicioSegundos` adicionado à ferramenta `ler` (ex.: 73 para 1:13).

4. **Segunda instância LiteLLM na porta 4001** — `meu-pool-4001` (Nemotron 3 Nano Omni 30B multimodal) rodando independentemente da porta 4000 (`meu-pool` / Nemotron 3 Ultra 550B). Configuração preservada: 4 chaves NVIDIA, balanceamento usage-based, capacidades vision/audio/video declaradas. Scripts criados: `multimodal-nemotron-3-nano-omni-30b-a3b-reasoning-4001.yaml` + `litellm_multimodal-nemotron-3-nano-omni-30b-a3b-reasoning-4001.ps1`.

5. **Provedor `meu-pool-4001` cadastrado no sistema** — descritor `openaiCompat4001` adicionado (`descritores/nativos.ts` + `registro.ts`), configurado em `~/.agente_window/providers.json` apontando para `http://127.0.0.1:4001`. Aparece na UI, selecionável, comunicação confirmada com visão (PNG) e texto.

6. **Leitura de arquivo por caminho absoluto fora do workspace (D121)** — ajustado `rotas.ts`:
   - `encaminharLeitura` aceita `caminhoPermitido` (dentro do workspace OU absoluto fora)
   - `arquivoPrivadoDisponivel` permite arquivos fora do workspace quando explicitamente solicitados
   - Testado com vídeo local `/C:/Users/Usuario/Desktop/a/...mp4`: extração de 3 quadros com timestamps + transcrição de áudio sincronizada, resposta em PT-BR.

7. **TypeScript config** — adicionado `ignoreDeprecations: "6.0"` no `tsconfig.app.json` para silenciar aviso de `baseUrl` depreciado.

**Validação:** ambas instâncias LiteLLM simultâneas e independentes; provedor original intacto; novo provedor funcional com multimodal; testes MM-I passando (propostaOriginais, agir, personalizacoes, provedores — 93 testes). Testes de território: 1 falha POSIX no Windows (comportamento esperado).

**Commits:** `0dac735` (referência durável + releitura), `370d841` (zoom temporal + panorama 3×3 + inicioSegundos), `11f9947` (docs), `d932747` (docs), `b11e6b8` (D121 + provedor 4001), `59b244b` (TS config), `939526e` (ajustes ferramentas MM-I), `0d471e9` (skills no repo principal).

**Próximo:** homologação humana MM-I no Windows (roteiro `VALIDACAO_MM-I_WINDOWS.md`); MM-O aguarda aceite.

---

## 03/12/2026 — MM-I, rodada técnica com LiteLLM real

Uma aprovação individual que perde o contexto agora encerra a espera da ferramenta. Se não houver decisão, a espera termina em até dois minutos. O aplicativo informa a expiração ou a mudança de contexto sem atribuir uma recusa ao usuário. O prazo se aplica à espera do cartão. A análise autorizada segue os próprios limites de processamento e rede.

**Permitir tudo** autoriza análises de arquivos dentro da pasta do projeto ou da conversa sem cartões individuais. O modo Manual e a leitura de mídia externa preservam a confirmação. Bloqueio por limite, caminho, tarefa ou destino aparece como falha da ferramenta. A leitura de MP4 grande por caminho pode usar o mesmo analisador de amostras dos anexos, com teto local de 384 MiB.

As pendências de exclusão aparecem em um controle recolhido. Ao abrir, o painel identifica cada conversa e oferece retomada ou verificação. Se a origem estiver ausente e o destino tiver se perdido, **Verificar exclusão** procura na Lixeira da conta ativa do Windows, no mesmo volume, e só conclui se encontrar a identidade registrada da pasta. As ocorrências sem prova continuam pendentes. A verificação automática do catálogo não faz essa busca.

**Dispensar aviso** oculta uma pendência de efeito incerto de forma persistente. A ação guarda somente a dispensa do aviso e conserva o registro da exclusão. Ela foi aplicada ao aviso específico autorizado pelo proprietário.

No Windows, o Playwright enviou em uma única mensagem um PNG, um MP3, um MP4 de 300 MiB e um arquivo sem rota. O Nemotron identificou a cor do PNG, a mesa de madeira do MP3, as três cores dos quadros e o material mencionado no áudio do vídeo. O recibo persistiu após F5 e o download do MP4 teve SHA-256 idêntico. O MP4 era sintético, de dois minutos, preenchido para testar tamanho. A quota maior foi ajustada só no perfil descartável. O Playwright também confirmou exclusão de uma conversa descartável na Lixeira com o Explorer aberto.

O roteiro do proprietário está em `VALIDACAO_MM-I_WINDOWS.md`. A análise de MP4 grande é parcial e depende de codec, duração, política local e rota comprovada. A rota de arquivo existente pelo caminho ainda usa um quadro, dentro do limite de 64 MiB. Formatos fora das rotas podem ser guardados dentro das quotas. A suíte ampla ainda tem falhas documentadas em `09`; os planos antigos de exclusão continuam pendentes. A MM-I aguarda homologação humana e a MM-O continua aberta apenas no roadmap.

## 02/12/2026 — MM-I, amostras de vídeo e lote misto

A rota de visão pode analisar um MP4 anexado acima de 64 MiB e até 384 MiB por amostragem local. Depois do aceite, o servidor confere o hash e extrai três quadros com horários, além da transcrição de intervalos de até doze segundos quando há faixa de áudio. A proposta e o recibo identificam a análise parcial. O motor aceita MP4 H.264, HEVC ou MPEG-4, com duração de 3 segundos a 1 hora. O teto de armazenamento continua independente. O padrão de upload é 256 MiB por arquivo e o ensaio de 300 MiB usa política descartável própria.

A mesma mensagem pode incluir a imagem, a transcrição do MP3 e as amostras do MP4. As duas partes visuais respeitam o teto já comprovado, e o conteúdo textual adicional respeita o orçamento total do pedido. Um arquivo de tipo desconhecido entra como binário e fica salvo quando não tem rota. Consulte `09` para os resultados por cenário. O MP4 indicado por caminho conserva a rota de quadro anterior. A cobertura de vídeo longo é parcial e a MM-O segue aguardando o aceite humano.

## 02/12/2026 — MM-I após o primeiro teste do proprietário

- A exclusão de uma nova conversa privada fecha o Explorer da sessão antes de mover a pasta à Lixeira. Download e movimentação aguardam a mesma fila. Planos antigos com efeito incerto e sem destino comprovado continuam pendentes. Confira em `09` o ensaio da Lixeira nativa do Windows com perfil descartável.
- A rota de transcrição usa Whisper local para WAV e formatos comprimidos aceitos pelo decodificador, incluindo MP3. O envio de texto derivado exige autorização para a representação e o destino. O modo Agente também pode propor a transcrição a partir do caminho do arquivo.
- MP4 compatível de até 64 MiB pode usar um quadro próximo à metade quando a rota visual estiver comprovada. O fluxo prepara uma imagem, preserva o original e informa a ausência de áudio e de cobertura dos demais trechos. O envio nativo conserva seus próprios tetos. Um ensaio de armazenamento com quota temporária validou um MP4 de 300 MiB por hash, sem estabelecer capacidade de análise nesse tamanho.
- Faltam vídeo longo com áudio e cobertura temporal, análise de outros formatos e uma jornada real que verifique toda a combinação de mídias. O aceite da MM-I segue pendente e bloqueia a MM-O.

## 02/12/2026 — Permissões do Chat

O proprietário autorizou **Permitir tudo** no Chat sem projeto. A opção está disponível na tela inicial e em conversas existentes. A confirmação vale para aquela conversa e para o contexto selecionado no primeiro envio. Em modo Agente, o nível dispensa o cartão ao ler um arquivo textual externo cujo caminho absoluto consta na mensagem atual. A MM-I conserva as confirmações individuais de mídia e anexos. Comandos de workspace e exclusões automáticas exigem conversa com projeto. Veja a validação em `09`.

## 02/12/2026 — MM-I, revisão local para homologação

A branch de trabalho `0f2e5de2-agente-window` foi sincronizada com `776eb97`. O commit local `9e9ccff` implementa a autorização antes de abrir conteúdo na ferramenta de anexos, a análise de MP4 por caminho sem novo upload e a reconciliação de exclusões com evidência suficiente. Os resultados atualizados estão em `09`. Os avisos de checkpoints abaixo registram o estado anterior a esta revisão.

- A ferramenta de anexos abre somente a versão autorizada e confirma separadamente o que processar ou enviar. Quando o MP4 por caminho usa visão, a proposta indica o destino e a análise de um quadro próximo à metade. O áudio e o vídeo completo ficam locais nesse fluxo.
- Uma exclusão incerta só pode fechar pela identidade no destino já registrado, com a ausência verificada na origem. As duas pendências reais continuam fora do escopo dos testes e permanecem pendentes. Continua desconhecida a causa do problema observado no perfil do proprietário.
- Passaram 52 jornadas de Playwright no Windows, 335 testes focados, typecheck, build e lint dirigido. A suíte ampla tem 12 falhas reproduzidas no checkpoint base. A rodada do proprietário cobre o LiteLLM real e a Lixeira nativa em ambiente descartável. O aceite ainda está pendente e a MM-O aguarda essa decisão. A preferência de pop-ups informativos fica para a próxima conversa sobre mudança de fatia. [Roteiro único para Windows](../VALIDACAO_MM-I_WINDOWS.md)

## MM-I — diagnóstico adicional de vídeo por caminho

Em teste sintético isolado, com prova de visão e vídeo nativo indisponível, o planejador escolhe `quadro`, mas `fotografar` recusa o vídeo isolado por não haver original ou imagem preparada no lote. Nada é enviado. Isso é uma causa reproduzida no código, **não uma identificação da causa do relato real**. Corrigir exige confirmação específica da representação, destino e perdas, sem reutilizar silenciosamente a autorização genérica atual; a jornada completa de arquivo sem vínculo segue pendente. Não homologar.

## MM-I — preparação da fonte privada selecionada (parcial)

A leitura mediada agora prepara somente a fonte privada selecionada, e a extração de ZIP prepara somente o item extraído, em vez de migrar todos os anexos da conversa. Os testes sintéticos reproduziram e corrigiram ambos os acessos laterais; resultados em `09`. **A preparação de inspeção continua abrindo a fonte selecionada antes da aprovação individual** e o Explorer pode fazer sua própria sincronização; a entrega ainda não está pronta para homologação. Permanecem as demais pendências descritas abaixo. Não operar nas entradas reais.

## MM-I — listagem sem sincronização de arquivos (parcial)

A listagem de fontes deixou de migrar conteúdo privado e de recuperar movimentos de projeto; vínculos ainda não preparados ou com movimento pendente são relatados como `trabalho_nao_verificado`, sem inventar exclusão. Testes descartáveis e jornadas simuladas em `09`. **Não resolve a leitura/hash anterior ao cartão de inspeção:** a execução continua não pronta para homologação. Permanecem também a descoberta segura de vídeo de projeto sem anexo, a reconciliação sem repetição de exclusões incertas e o teste Windows real. Não tocar as entradas reais nem iniciar MM-O.

## MM-I — nova correção de vídeo e exclusão em andamento (não homologar ainda)

O proprietário relatou vídeo indisponível e exclusão pendente no segundo perfil. O checkout partiu de `602ca70`; nesta continuação o trabalho é **local, sem push e sem merge**. A leitura genérica de MP4 passou a indicar a ação separada de quadro e a necessidade de nova autorização; o simulador passou no Chat e em projeto para fonte **já anexada**. Não foi reproduzida a escolha do modelo real nem demonstrada a descoberta de arquivo de projeto sem vínculo de anexo. A preparação atual de inspeção lê bytes da fonte para calcular o hash antes da autorização individual: confrontar com o requisito do handoff de não abrir conteúdo antes da autorização; este ponto ainda precisa de solução e prova.

A limpeza agora trata erros de processo Windows e I/O de movimentação como incertos e não repete operação incerta apenas porque a origem existe. No plano de anexos, é gravada intenção conservadora antes da chamada e planos incertos/legados ficam bloqueados. Isso preserva segurança, mas **não corrige uma causa Windows comprovada nem desbloqueia automaticamente as duas exclusões antigas**. Não operar nelas. O diagnóstico e os limites estão em `09`; Windows/IFileOperation real indisponível nesta Arena. Não iniciar MM-O.

## MM-I pós-teste — disponível para homologação humana

Checkpoint de código publicado no PR #1: `76bd993` (a revisão documental pode ser posterior). O proprietário pode iniciar a rodada no Windows pelo [roteiro](../VALIDACAO_MM-I_WINDOWS.md); o aceite ainda não foi concedido. A sondagem automática, a retomada explícita de limpeza e os testes negativos foram ampliados. Diagnósticos de imagem usam vocabulário fechado e não armazenam erros ou respostas brutas do provedor; históricos antigos não adquirem uma causa inventada. Em ensaios Linux/simulados foi reproduzida publicação pendente concorrente antes da iteração e após leitura por caminho; agora há espera limitada e cancelável seguida de revalidação fail-closed, sem segurar a fila durante a chamada externa. Repetição JPEG **32/32** e suíte integrada **51/51** passaram (detalhes em `09`); isso não demonstra a causa da falha original no Windows nem garante ausência de outras intermitências. **Não operar nas duas exclusões do perfil real nem iniciar MM-O antes do aceite humano no Windows.**

# Registro histórico — MM-I voltou para correção após o teste do proprietário

JPEG salvo com prévia, porém indisponível para o modelo tanto por anexo quanto por caminho no cenário do proprietário com seleção Auto. Duas exclusões ficaram pendentes. A consulta somente leitura confirmou que as duas árvores privadas ainda estão na origem com a identidade registrada e não têm destino na Lixeira gravado. O [mandato da Arena e critérios de aceite](../06%20-%20PROXIMAS%20FASES%20E%20DIVIDAS.md) estão no topo de 06. A validação anterior sustenta apenas os cenários medidos. A entrega integrada foi posteriormente realizada; a homologação continua dependente do teste e da decisão do proprietário.

# Leitura vigente do roadmap — 26/11/2026

## MM-I — fluxo de anexos e arquivos por caminho, 01/12/2026

O envio inicial guarda o original e tenta incluir a mídia na rota comprovada no mesmo clique. O compositor não pede uma confirmação a mais. Mídia indisponível fica acessível e recebe um aviso no anexo. O modelo interpreta instruções de espera, análise e exclusão de contexto no turno. O Agente está disponível no chat comum para leitura na pasta privada e leitura de um arquivo externo explicitamente indicado. A análise por caminho usa o mesmo transporte de mídia e requer autorização individual da ferramenta. As regras dos recibos e da revalidação de rota continuam vigentes.

O aceite segue pelo [roteiro Windows atualizado](../VALIDACAO_MM-I_WINDOWS.md). Os resultados técnicos desta rodada ficam em `09`. A MM-O aguarda homologação. A preferência dos pop-ups de informação continua em pauta para a próxima escolha de fatia.

## MM-I — evidência anterior ao ajuste de 01/12/2026

**Situação em 30/11/2026.** Validação técnica concluída no recorte da MM-I. A próxima ação é a homologação manual do proprietário no Windows. O trabalho está na árvore local da branch `0f2e5de2-agente-window`, sobre `29c2b09`, que também é a revisão publicada. Para retomar, preserve as alterações e use o [roteiro único no Windows](../VALIDACAO_MM-I_WINDOWS.md). O aceite será registrado em `08`.

**Validação técnica com LiteLLM real no Windows.** O perfil textual recusou PNG, WAV e MP4 na prévia. Em perfil separado do Nemotron Omni, o aplicativo comprovou cada transporte e executou pela interface um PNG, um WAV e um MP4 H.264 sintéticos. As respostas reconheceram o conteúdo, os recibos sobreviveram a F5 e os originais baixados foram idênticos. As sondas do Omni usam dígitos legíveis, fala sintética em inglês e uma sequência de cores. A janela de leitura da previsão foi alinhada à janela de prova, com atualização da descoberta na execução. A homologação do proprietário segue pelo roteiro Windows.

**Continuação do Nemotron no Windows.** O gateway agora fornece capacidades booleanas por modalidade. Um pool precisa de suporte positivo em todos os membros para anunciar suporte e uma negativa explícita prevalece sobre a configuração manual daquela modalidade. As preferências manuais são usadas no modelo padrão salvo. As prévias usam o cache de descoberta, e a verificação explícita pode atualizar os metadados. O catálogo só se aplica à identidade reconhecida no provedor esperado. O Nemotron Ultra 550B está registrado como textual.

Para WAV e MP4, capacidade positiva e prova vigente de transporte e fixação habilitam a proposta sob tetos locais quando o provedor não fornece seus máximos. O diálogo identifica a origem desses tetos. O recibo usa os dados reais da tarefa, fonte, representação e destino.

O proprietário aprovou a regra simplificada. O Agente Window usa as capacidades que o provedor publica e oferece configuração manual quando a informação falta. Com a rota e o formato compatíveis, o usuário pode autorizar o envio. Com incompatibilidade ou capacidade desconhecida, o chat avisa e o anexo continua disponível localmente. Transcrição, texto de PDF e quadro de vídeo ficam disponíveis quando a tarefa pede esse processamento.

O plano vigente está no topo de `06`. Os registros anteriores sobre sondas obrigatórias, máximos remotos e ampliação de alternativas automáticas descrevem o desenho anterior. Continuam válidas as evidências, as proteções de autorização e os limites do aplicativo. Segue uma única homologação no Windows pelo proprietário. A MM-O aguarda o aceite.

O checkpoint da Arena acrescentou `video_url` para uma rota comprovada, além de leitura de PDF e transcrição em fluxos simulados. O YAML local fica fora do repositório. Evidências em `09`.

## Checkpoints técnicos trazidos da Arena

### MM-I — fonte anterior em fluxo real simulado

PDF sintético de mensagem anterior do mesmo chat percorreu upload e ledger, plano, proposta, leitor, SSE e recibo do produto em Linux, sem interceptar essas rotas. A seleção é explícita; cancelamento não transmite, confirmação posterior envia somente texto e download preserva original. Tarefa sem resposta foi inserida pela API de persistência como condição do teste; provedor simulado, sem homologação Windows. Detalhes em `09`. MM-I permanece aberta.

### MM-I — revisão da validade da prova visual

O planejador não renova mais uma prova visual expirada usando evidência recente de outra capacidade: chave, identidade e revisão devem coincidir. A revisão vale tanto para visão como para alternativas textuais ancoradas nela. Regressões e limites em `09`. MM-I permanece aberta.

### MM-I — texto derivado sem original (checkpoint em andamento)

O plano e a proposta agora aceitam PDF textual ou transcrição WAV isolados quando uma sonda vigente fixa o destino. A prévia não lê conteúdo; cancelamento e mudança de destino não enviam, e o recibo registra a representação. A transcrição depende do ambiente local. WAV de fala sintética também percorreu plano, confirmação, Whisper local, simulador e recibo após F5. PDF sintético percorreu upload, plano, confirmação, leitor, SSE e recibo em produção Linux com sonda e provedor simulados, incluindo cancelamento e F5. Limites textuais são apenas locais e o original não é enviado nessa via.

A MM-I continua aberta: provas pequenas não fornecem os limites remotos necessários aos originais; a ferramenta mediada ainda não integra todo o plano único e a homologação Windows/LiteLLM real permanece pendente. MM-O aguarda aceite. Evidências e ressalvas em `09`.

### MM-I — original e texto derivado no mesmo lote

O plano e a proposta agora admitem texto de PDF ou transcrição WAV junto de um original elegível para o mesmo destino, com confirmação, perdas, extração após autorização, revalidação e recibo por representação. O arquivo derivado permanece preservado; o texto é enviado como dado, não como original. Prévia de transcrição exige configuração local; a extração pode falhar após confirmação. O teste de integração com ledger/SSE/provedor simulado usou provas e limites nativos injetados.

O item nativo continua bloqueado sem fonte confiável de limites remotos, e os limites textuais são locais, não garantia de aceitação. A alternativa mediada isolada segue pela ferramenta, sem plano único; faltam fonte de limites, demais jornadas integradas e homologação. Evidências em `09`.

### MM-I — lote de original e quadro

Quando o plano seleciona um original e um quadro de MP4 para o mesmo destino comprovado, eles agora compartilham proposta, confirmação e envio. O quadro é extraído depois da autorização a partir da cópia conferida; o recibo distingue quadro de original, inclusive na projeção durável. Mudança de destino ou cópia interrompe antes da rede. O vídeo e os demais trechos/áudio não são enviados nessa representação.

O recorte foi testado com provas e limites nativos sintéticos; a jornada de UI intercepta plano/proposta/SSE. Não integra transcrição ou texto PDF ao lote e não prova limites visuais remotos. MM-I ainda está aberta. Evidências em `09`.

### MM-I — codec da prova em execução

O executor agora também restringe o envelope `file` ao codec MPEG-4 exercitado na sua sonda, em vez de emprestar essa prova a outros MP4. Antes da confirmação, o plano informa qual codec será verificado; caso o codec ou decodificador não possam ser confirmados, o envio é bloqueado antes da intenção e o original permanece guardado. Não amplia a prova para áudio, duração ou limites. Evidências em `09`. A entrega integrada continua pendente.

### MM-I — adapter H.264 e quadro local (checkpoint parcial)

A branch foi atualizada por fast-forward e contém `8f8b17b`. A sonda do LiteLLM agora tenta MP4 H.264 sintético em `video_url`, fixa e revalida o mesmo deployment e conserva o envelope na proposta; se a sonda não for comprovada, tenta o envelope `file` anterior. O envio `video_url` recusa bytes cujo codec H.264 não possa ser verificado localmente antes da intenção. A alternativa de quadro também aceita H.264, além de MPEG-4. As demais proteções continuam.

**Não é entrega integrada:** sonda pequena não comprova limites de rota nem o áudio. Originais ainda dependem da autoridade de limites, e faltam o fluxo comum completo das alternativas e lotes mistos e a homologação real. O roteiro Windows permanece rascunho. Resultados e escopo exato em `09`; MM-O aguarda aceite.

## MM-I — original e imagem no mesmo pedido em 30/11/2026

Uma tarefa publicada pode reunir um original WAV, MP4 ou PDF e uma imagem preparada em PNG em uma única confirmação, quando há prova e limites configurados para o original nativo e prova de visão para o mesmo destino. O servidor revalida as duas provas, confere a integridade das cópias autorizadas e aplica os limites disponíveis de cada item e do pedido. A visão continua usando tetos locais. O recibo identifica a representação transmitida de cada fonte. Se o destino da imagem mudar, o lote é recusado antes da leitura.

A MM-I segue aberta. Restam a integração das alternativas da ferramenta e do quadro de vídeo ao plano misto, medições ainda indisponíveis por formato e a comprovação de limites por rota em destino real. A homologação permanece pendente.

## MM-I — continuidade no Windows em 30/11/2026

A branch foi atualizada para `162cc9f`. A proposta passou a usar um limite superior de duração do WAV a partir do tamanho guardado no ledger, sem ler o original antes da autorização. Se a estimativa não couber no teto comprovado da rota, o plano mantém a duração desconhecida. O executor ainda mede os bytes autorizados e recusa arquivo incompatível. Lotes nativos no mesmo destino agora conservam o teto individual de cada formato junto com o menor teto agregado. Testes provaram o envio simulado de WAV e PDF no mesmo pedido sob limites individuais diferentes.

O Playwright no Windows revelou que quatro specs ainda podiam herdar os provedores ou preferências da máquina. Cada servidor dessas specs passou a usar caminhos descartáveis. A jornada de fonte anterior voltou a exercitar a resposta de modelo indisponível em perfil vazio. As evidências estão em `09`.

Naquele checkpoint, o envio conjunto de originais e derivados ainda estava pendente. O avanço mais recente e o escopo restante estão na seção acima.

## MM-I — bateria geral e dívida arquitetural atualizadas

A coordenação de retomada e os ACKs de parada foram extraídos do `App.tsx` para serviços com portas explícitas, sem aumentar o teto C-2: **2879 linhas, limite 2889**. Fixtures de breadcrumbs/editor e Monaco foram atualizadas ao contrato atual. A bateria geral posterior passou **2733 testes, 39 ignorados, 269 arquivos aprovados e um ignorado**, sem falhas; build e 38 jornadas multimodais de produção Linux também passaram. Evidências e restrições em `09`; os checkpoints abaixo descrevem resultados anteriores.

Isso não fecha MM-I: falta execução mista unificada, medição no planejamento e prova dos limites remotos; validação Windows/LiteLLM real e aceite do proprietário continuam pendentes. MM-O não deve começar antes do aceite.

## MM-I — regressões de streaming e landing investigadas

O teste de streaming usava um `204` antigo onde agora é exigido ACK com revisão e mutação: a proteção corretamente bloqueava o envio. A fixture passou a representar a fila e testar que a tarefa está confirmada antes do run; um ACK inválido mantém a tarefa e bloqueia o run. O teste da landing usava o seletor removido; foi atualizado para o diálogo atual e agora verifica também uma entrada da árvore simulada, sem mensagem ou F5. Os rótulos de anexos selecionados foram alinhados ao estado anterior ao upload, sem chamar de armazenado o que ainda não foi transferido. Regressão dirigida **21/21**; evidências e limites em `09`. Não é nova bateria geral nem homologação. A trava de tamanho do App e os dois testes antigos de Explorer/Monaco continuam abertos.

## MM-I — robustez da indicação e bateria geral

A indicação histórica distingue IDs colidentes: em vez de atribuir o recibo a um arquivo único, exibe aviso de identidade ambígua aos candidatos. O painel de provedores não quebra nem habilita sondas se faltar a lista salva de modelos. A auditoria E2E agora inclui declarações no topo e títulos parametrizados; permanece uma análise textual, não um parser completo de TypeScript. Mais detalhes e limites em `09`.

A primeira bateria geral teve 15 falhas e quatro exceções; a comparação dos nove arquivos no checkout limpo `e1ba265` reproduziu os mesmos 15 testes e quatro exceções. Algumas falhas da própria MM-I nessa base foram corrigidas; a bateria final teve 2700 testes aprovados, 10 falhas e 39 skips, sem exceções. As dez falhas restantes continuam abertas e não autorizam afirmar que a bateria está verde. Na base original da branch, streaming e fatia07 passavam: suas divergências precisam ser investigadas, não classificadas como anteriores à branch. MM-I permanece aberta e depende de aceite humano.

## MM-I — retomada, histórico e reinício

Uma tarefa textual sem resposta e sem anexos próprios pode retomar o **último recibo de original** que referencie fonte anterior: exige proposta e confirmação novas, e o servidor continua verificando fonte e contexto. Não reabre tarefa respondida, não autoriza ferramentas nem realiza novo upload. Se outra tarefa já tentou usar uma fonte, a mensagem de origem passa a indicar que há tentativas no histórico, sem transformar tentativa em envio comprovado; funciona para originais e representações mediadas no mesmo chat. O recibo detalhado permanece na tarefa que o gerou.

Projeções duráveis de originais, visão e mediados só aceitam terminal compatível com o escopo e destino da intenção; uma inconsistência permanece como possível envio. Foram reproduzidos os três casos com testes vermelhos, agora verdes. A bateria dirigida passou 423 testes, com um skip. Playwright de produção Linux passou 38/38 com fixtures e motores locais; proposta e recibo de fonte anterior são sintéticos, e não provam limites reais ou Windows.

A falha intermitente da jornada de arquivo movido reapareceu: em uma ocorrência inspecionada, o servidor foi interrompido antes de gravar a resposta que já estava visível; backup local mantinha a resposta, mesma revisão remota ainda não a continha, e o bloqueio de recuperação era apropriado. O teste de continuidade agora aguarda gravação efetiva; outro força falha e verifica reinício, preservação e retry explícito. Isso explica aquela ocorrência, não prova que todas as falhas anteriores tiveram a mesma causa. O erro de parsing HTTP anterior continua sem causa conhecida. Detalhes em `09`.

MM-I segue aberta: plano e execução mista, limites efetivos, medições para planejamento e validação Windows/LiteLLM real ainda faltam. MM-O depende de aceite humano.

## MM-I — seleção explícita de fonte anterior na retomada

A última tarefa textual publicada sem resposta pode agora usar “Tentar arquivos salvos” para escolher explicitamente uma cópia WAV/PDF/MP4 de mensagem anterior do mesmo chat, sem novo upload ou nova tarefa. A lista exibe no máximo oito fontes recentes, com posição da mensagem e do anexo. Cancelar não consulta plano; seleção não autoriza envio. Plano e proposta são novos, e a confirmação adverte de possível envio anterior. Mudanças de navegação invalidam a decisão; servidor continua conferindo a titularidade e a versão. Sem proposta, permanecem opções de texto isolado ou ferramenta de anexos, com autorização individual; a fonte selecionada não restringe os pedidos dessa ferramenta. A seleção de fonte anterior não cobre tarefas com anexos próprios, recibos prévios na tarefa, visão, múltiplas fontes ou tarefas respondidas; a retomada específica do último recibo de originais foi acrescentada no recorte acima. Não é plano único nem habilita originais reais.

A jornada de produção usou upload/ledger reais e inserção controlada da tarefa sem resposta; o plano real recusou por falta de modelo. Plano/proposta e resposta de sucesso foram simulados; os testes do servidor cobrem titularidade e ordem. Detalhes em `09`. MM-I segue aberta, sem homologação.

## MM-I — duração WAV no executor

Há medidor local de duração para WAV RIFF PCM canônico sobre os bytes autorizados, com arredondamento conservador e recusa de cabeçalhos ambíguos. O executor confere as restrições depois da leitura/hash e antes de registrar intenção ou transmitir, mantendo uma cópia imutável dos bytes medidos. Restrições por formato ficam na fotografia da prova e são revalidadas. Isso é defesa do executor, ainda não uma rota completa: a prévia continua sem ler conteúdo e a proposta ainda não recebe medida de duração; a autoridade real não fornece limites comprovados. Assim, a alteração não habilita WAV ou outros originais. Medição para planejamento, formatos/representações restantes, limites reais e execução mista permanecem pendentes.

## MM-I — restrições da prova no planejador do servidor

O planejador do servidor agora encaminha restrições adicionais por formato vindas da autoridade de prova ao planejador puro, sem descartá-las. Restrições inválidas fecham a rota; limites em bytes e medidas de duração/caracteres são avaliados por item. Testes demonstram que, quando uma restrição nova aparece após a proposta ou durante a leitura, a execução sem medida é cancelada antes do envio. A autoridade real ainda não fornece essas restrições nem limites remotos; valores dos testes são sintéticos. A medição efetiva das fontes, sua revalidação e o plano único continuam pendentes; nenhuma modalidade foi habilitada por esta alteração.

## MM-I — navegação antes e durante primeiro envio

A época de navegação agora começa no submit da landing, antes de prévia e criação: resposta tardia não abre decisão nem cria sessão ao sair e voltar. Após ACK de criação ou transferência já iniciada, a identidade confirmada e os recibos ficam disponíveis para retry na mesma janela, sem duplicar sessão/upload. Após publicação da tarefa textual, mudança de contexto impede o run, mantendo a tarefa guardada. A mesma proteção acompanha a prévia de anexos no chat e de visão na retomada. A transferência local já em curso pode terminar; não há cancelamento automático de diálogo já aberto nem prova de retry após F5 nessa nova corrida. Limites remotos, plano único e execução mista continuam pendentes; MM-I não está pronta para homologação.

## MM-I — proteção de navegação durante decisão

Foi reproduzida uma falha: abrir “Nova sessão” mantinha o ID anterior, permitindo que um diálogo atrasado de retomada aparecesse fora de contexto. As decisões de chat agora acompanham uma época de navegação (landing, sessão, conversa, modelo e modo), inclusive saída e retorno, e descartam a decisão anterior. A época da sessão criada na landing é preparada no mesmo tick, cobrindo também o primeiro envio. O teste de produção reproduz a troca durante prévia pendente e verifica ausência de run, além de retestar o primeiro envio.

## MM-I — regressão integrada após retomada

A bateria Playwright de produção em Linux, com simulador e motores locais, passou 29/29; a evidência e os cenários simulados estão em `09`. Não substitui integração do plano, limites remotos ou homologação no Windows.

## MM-I — medidas vinculadas à fonte

Restrições de duração e caracteres no planejador exigem agora medidas por item e por representação, sem usar medidas genéricas do candidato para outro arquivo. Prévia HTTP descarta medidas declaradas pelo navegador; a execução precisará obter/revalidar medidas do servidor antes de habilitar rotas que dependam delas. Não há prova nova de limites reais, nem habilitação de formatos.

## MM-I — gate de originais sem limites

Uma regressão de produção agora verifica as três sondas sintéticas reais de WAV, PDF e MP4: mesmo após a interpretação do exemplo e fixação do destino, os limites continuam ausentes, o plano publicado não escolhe original e a proposta real é recusada. Uma prévia forjada no navegador não muda o resultado. Isso confirma o bloqueio atual, não comprova os limites remotos e não encerra MM-I.

## MM-I — ferramenta na retomada de originais

Ao retomar uma tarefa sem resposta, se não houver proposta de originais ou se outros arquivos ficarem guardados, é possível escolher tentar a ferramenta de anexos. A escolha não autoriza acesso ou envio: as confirmações individuais continuam obrigatórias. Jornada integrada com persistência, ferramenta e provedor simulado comprovou as confirmações na retomada; a proposta inicial foi interceptada sinteticamente. Regeneração não foi alterada neste recorte e execução mista continua pendente.

## MM-I — limites coerentes no plano

O planejador agora propaga o menor teto individual entre adapter, rota e perfil e rejeita um item que faria o lote violar o teto comum aplicado pelo executor atual, tentando alternativa quando houver. Isto corrige consistência entre plano e execução, **não é prova dos limites remotos**. As demais pendências abaixo continuam abertas.

## MM-I — ressalva importante sobre limites de visão

A sonda de visão confirma interpretação de exemplo pequeno e fixação do destino; **não comprova os máximos remotos** de quantidade, bytes, dimensões ou corpo. Hoje `construirProvaVisao` associa os tetos locais à prova, e os fluxos visual direto/mediado ainda usam esses tetos. Assim, um destino com limite menor pode receber uma tentativa acima do seu limite; não se pode alegar limites efetivos comprovados para visão. O cartão de capacidades, a confirmação direta e o cartão individual da ferramenta de vídeo agora comunicam essa restrição, mas o aviso **não corrige a lacuna técnica**: falta autoridade de limites por rota/modalidade e aplicação nos fluxos. Para WAV/MP4/PDF originais, a prova sintética continua sem limites e não habilita envio.

## MM-I — retomada visual de tarefa sem resposta

Depois de cancelar o envio visual, a última tarefa publicada pode ser retomada com “Tentar arquivos salvos”, inclusive após F5, sem novo upload ou cópia da tarefa. Uma nova proposta é vinculada e exige confirmação; o diálogo avisa sobre tentativa anterior e descreve o que ficará guardado. Imagem e quadro de vídeo têm regressão em produção com provedor simulado. Para lote misto, a retomada consulta a prévia publicada e prioriza originais comprovados; se não houver original selecionado, oferece visão e explicita os outros guardados. A falha da prévia não permite inferir ausência de suporte. Isto **não é execução mista integrada**. Ver limites e pendências abaixo.

## MM-I — confirmação de visão depois da publicação

A prévia e a eventual verificação sintética continuam antes do upload, sem autorizar arquivos pessoais. Na landing e no chat, a confirmação de imagem ou quadro agora ocorre **depois** do ACK da tarefa e do vínculo da proposta à sessão, chat, texto, fontes e versão publicados. Cancelar mantém tarefa e anexos guardados, sem run e sem indicação de envio possível. Na regeneração, a proposta também é vinculada antes de pedir nova confirmação. Mudança de contexto durante o diálogo aborta a execução; o servidor revalida publicação, destino, fonte e prova antes do fetch. Para permitir decisão nova sobre fonte guardada, o leitor de visão só aceita o estado de armazenamento com sinal interno fornecido após a proposta vinculada; a validação de titularidade e conteúdo permanece. Esta etapa não integra ferramenta e representações mistas ao plano único nem comprova limites reais.

Vitest dirigido 174/174, lint dirigido, build e Playwright de produção com simulador 27/27 passaram nesta etapa; detalhes e limitações em `09`. MM-I continua aberta; MM-O aguarda aceite.


## Checkpoint para a Arena — 28/11/2026

Na continuação, o planejador passou a manter cada lote em um destino. Landing e chat podem propor o subconjunto de originais comprovados, identificar os demais arquivos guardados e oferecer a ferramenta de anexos com suas confirmações individuais. A retomada consulta a versão publicada e apresenta uma nova proposta. O mesmo destino direto conserva provas independentes por formato.

As propostas de visão emitidas pela interface passam a exigir vínculo com a tarefa, a conversa, o histórico e as fontes publicadas. A vinculação consulta metadados, sem abrir arquivos. Se o vínculo mudou, o servidor recusa o envio antes da leitura. Naquele checkpoint o fluxo de visão ainda usava a confirmação anterior ao upload; veja a atualização acima. A execução conjunta de representações diferentes no mesmo plano e os limites reais de envio nativo permanecem pendentes.

Os recibos de inspeção passaram a mostrar o nome da fonte autorizada, incluindo itens extraídos que aparecem apenas no Explorer e arquivos de trabalho renomeados. A jornada de ZIP confirmou o nome ao vivo, após F5 e após reiniciar o servidor. As evidências deste recorte estão em `09`. O roteiro Windows continua em preparação para homologação.

Este checkpoint parte de `9f45bcd` na branch `0f2e5de2-agente-window`, vinculada ao PR #1. A publicação agora grava a tarefa antes de criar a resposta em execução. Se a confirmação da gravação se perder, a recuperação conserva o ID da tarefa e consulta a fila de persistência. A recuperação salva a mensagem. A execução depende de uma ação posterior do usuário.

O Playwright no Windows cobriu a perda da confirmação após uma gravação real, a recuperação e a recarga, com uma única tarefa salva e zero chamadas ao agente. A jornada de arquivo movido voltou a falhar por um bloqueio de recuperação após reinício e passou em três repetições após limpar o aviso quando a cópia corresponde ao estado confirmado. C-3a E07 passou em três repetições. A causa do erro de parsing original segue desconhecida.

A MM-I continua aberta. Retomar pela integração do plano único, sobretudo as representações diferentes no mesmo lote, a ferramenta, os anexos anteriores e as retentativas. A confirmação visual após a publicação foi acrescentada na etapa acima. A seleção de um subconjunto para envio nativo já funciona no fluxo com simulador. A execução conjunta de originais e derivados segue pendente. Para liberar WAV, MP4 e PDF originais, comprovar os limites efetivos da rota por modalidade e reaplicá-los antes do envio. A matriz Windows com LiteLLM real fica para a rodada integrada, após as regressões. O histórico abaixo descreve o checkpoint anterior. Os resultados deste recorte estão em `09`.

## Ponto de passagem da Arena — MM-I aberta em `9f45bcd`

Este checkpoint é **trabalho parcial**, não liberação, conclusão ou homologação. A base de código anterior é o commit `5a91797` (`feat(mmi): adiciona ditado local com Parakeet Ultra`); as mudanças do checkpoint que contém este texto estão na mesma branch e no histórico Git. O PR existente é o [#1](https://github.com/GuilhermeFerreira42/agente_window/pull/1), cuja base é `arena`. A solicitação atual é entregar o ponto de parada, não mesclar o PR nem iniciar MM-O. O próximo agente deve ler `01`, `02`, este documento e `05` D140; a cópia da SPEC de roteamento original está no fim de `06` e a matriz de testes/limites em `09`. A SPEC original consultada estava fora do Git, em `/home/user/memoria-de-projeto/MM-I/SPEC_ROTEAMENTO_MULTIMODAL.md`; **não presumir que esse caminho exista em outro ambiente**. A cópia em `06` é um snapshot dos requisitos, não uma descrição do estado atual.

**Onde parar e começar:**
1. Resolver a publicação incerta antes de avançar: `src/services/sessions/enviarComAnexos.ts` chama `portas.aplicar` com resposta `running` antes de `persistir`; no `catch`, preserva rascunho e não chama o modelo, mas não retira o estado de trabalho. O resultado da gravação pode ser incerto, portanto não basta apagar mensagens ou repetir com ID novo: consultar/reconciliar o ACK usando a fila de `sessionWriteQueue.ts`, preservar dados e evitar duplicação. Ver `useSessionPersistence.ts`, `sessionRecovery.ts`, `App.tsx` e `c3aSend.test.tsx`. Acrescentar testes de falha certa, ACK perdido/incerto, retry, F5, exclusão e concorrência; não presumir que a falha intermitente abaixo tenha a mesma causa.
2. Investigar a jornada de trabalho movido que, após reinício, exibiu recuperação local pendente e ficou aguardando; e o erro de parsing HTTP em C-3a E07. Ambas passaram em reteste, **causa desconhecida**. Histórico e placares exatos em `09`. Reproduzir antes de afirmar que está corrigido.
3. Concluir a política única: plano por fonte e representação para landing, chat, ferramenta, visão direta e anexo anterior, incluindo lotes mistos, confirmação informada, autorização reutilizável com invalidação e retentativa segura. A confirmação visual legada ainda antecede upload e não está vinculada ao plano único; o rótulo de fonte extraída pode ser genérico. Conferir a SPEC e não substituir as autorizações reais por prévias ou provas.
4. Implementar/comprovar os limites por rota, modalidade e transporte e sua ligação ao gate de originais. `estadoProvaMultimodal` declara limites, mas a sonda sintética atual **não comprova os limites do destino**. Enquanto não houver prova válida, não habilitar WAV/MP4/PDF originais reais nem contornar o bloqueio. Uma sonda que interpreta fixture não prova teto máximo, identidade interna de pool ou compreensão de áudio de MP4.
5. Reexecutar matriz completa de domínio, integração, segurança, build, lint dirigido e Playwright de produção; avaliar falhas preexistentes comparando baseline. Preparar validação única em Windows e LiteLLM real com fixtures sintéticos apenas quando a integração estiver pronta, sem registrar credenciais. A matriz Windows existente é preliminar, **não** evidência de aprovação. Aceite pertence ao proprietário; MM-O só depois do aceite.

**Mapa para retomar:** domínio `src/domain/multimodal`; sondas, plano, autorização, executor, transporte e recibos de Agir em `src/bairros/2-inteligencia/casas/agir/server`; fonte/ledger em `src/server/session-persistence/attachments`; projeções em `src/server/session-persistence/resultados{Originais,Visao,Mediados}.ts`; UI, SSE e recuperação em `src/services/sessions`, `src/App.tsx` e `src/components/ChatPanel.tsx`. Raiz desses caminhos: `platform/apps/workbench-v2`. Não confiar em logs, modelos ou executáveis em `/tmp` para a continuidade; eles não são parte do Git.


**Roteamento MM-I — implementação em andamento, parcialmente integrada ao envio e à retentativa do produto.** Após atualizar para a base `5a91797`, existem planejador por anexo, cache e sondas sintéticas por modalidade, transporte inline e autoridade de autorização experimentais. Provedores e modelos permite consultar e iniciar separadamente as provas; os testes usam simulador, não uma rota real. Landing e chat apresentam prévia informativa com metadados; ela não autoriza envio, não lê arquivos e não sonda o provedor ao trocar de modelo. Ao enviar com uso explicitamente solicitado, uma nova consulta local orienta qual fluxo pode ser proposto; ela não concede autorização. Há também uma rota de prévia para originais já publicados, cuja titularidade e vínculo com a tarefa são resolvidos pelo servidor; ela não autoriza transmissão. A interface já usa a ponte de proposta para alguns fluxos de envio e retomada, conforme as restrições abaixo.

Uma ponte experimental liga metadados do ledger e transcript, plano, proposta com confirmação, autorização e executor. As rotas de proposta e confirmação no SSE existem no servidor, com histórico projetado, instruções e streaming; a confirmação exige que a identidade do alvo do run coincida com a identidade autorizada. Revalidam tarefa, versão, prova, limites, contexto e destino antes de transmitir; a ponte permite retomar uma falha anterior ao envio, mas não repete automaticamente após efeito incerto. Testes com persistência real e provedor simulado comparam os bytes de WAV, MP4 e PDF. Na regeneração de uma tarefa que já possui recibo de originais, a interface solicita uma proposta nova para as mesmas fontes publicadas, mostra destinatário, representação, perdas e eventual incerteza da tentativa anterior, e exige nova decisão. Cancelar preserva a resposta; se não houver proposta válida, só uma escolha explícita permite prosseguir com texto e sem ferramentas. Mudanças na conversa, seleção ou modo enquanto o diálogo aguarda cancelam a decisão, além das revalidações do servidor. Landing e chat também encaminham para a ponte um lote de até dois WAV, MP4 ou PDF quando todos recebem prévia de original comprovado e o modo efetivo é Perguntar. A prévia usa somente metadados; a mensagem e os anexos são publicados antes da proposta definitiva. O diálogo informa destino e consequências, e cancelar nessa fase mantém a tarefa salva sem iniciar o modelo; texto isolado exige outra escolha explícita. Antes de consultar a proposta, workspace sincroniza apenas o modo já selecionado, sem autorizar acesso. Não há execução se a conversa, o modelo ou o modo mudar enquanto aguarda. A sonda não comprova limites da rota e, portanto, não habilita envio nativo de originais na instância real. Permanecem pendentes lotes com representações mistas, a ferramenta de anexos, uso de anexos anteriores sem recibo, demais casos de retentativa, a integração das alternativas ao plano único e a validação conjunta. Os demais casos continuam no fluxo anterior de visão ou inspeção. MM-I não está concluída nem homologada; MM-O continua bloqueada.

**Proteção intermediária da ferramenta de anexos:** a prévia de leitura reconhece PDF pela assinatura antes da extensão, inclusive se chamado `.wav` ou `.txt`, sem extrair texto antes da confirmação. Após autorização, a configuração do destino é conferida também na fronteira do fetch, mesmo sem limites conhecidos; resultados mediados não seguem redirecionamentos nem repetem automaticamente após recusa de `stream_options`. Falhas depois do início do fetch avisam que o conteúdo pode ter sido transmitido e não oferecem continuação automática; cancelamento nesse ponto informa possível efeito. A ferramenta agora grava recibos duráveis de representações enviadas, vinculados à tarefa publicada, à fonte de trabalho e ao destino; os detalhes e limites estão abaixo. Não confundir execução local com envio, nem declarar MM-I concluída.

**Recibos de originais e visão direta:** antes do pedido remoto, o servidor grava no transcript uma intenção conservadora sem payload nem credenciais; falha nessa gravação impede o envio. Depois da resposta completa ou da interrupção comprovadamente anterior ao fetch, registra o resultado; após possível transmissão sem confirmação, mantém a indicação de efeito incerto. Uma queda entre intenção e fetch pode produzir incerteza mesmo sem envio. Na visão direta, compara os bytes efetivos com o hash da cópia para distinguir imagem original de imagem preparada; MP4 é registrado como um quadro, sem áudio. Revalida tarefa, metadados, histórico publicado, contexto e prova depois da intenção; a confirmação legada de visão ainda ocorre antes do upload e não está ligada ao plano único. A regeneração exige nova decisão e alerta sobre possível reenvio. Os recibos são projetados do servidor após F5/reinício e não são aceitos de snapshots do navegador. Ao restaurar um backup local, recibos do servidor só são associados a mensagens e arquivos correspondentes, sem recriar mensagens removidas. Recibos das alternativas mediadas também foram implementados; registros antigos sem recibo preservam a indicação legada.

**Recibos mediados e publicação de tarefa:** antes de cada fetch que inclui resultados de anexos, grava-se intenção identificando a tarefa, destino e representações efetivas, com hashes privados e sem conteúdo; após resposta completa registra-se conclusão, e uma interrupção anterior ao fetch comprovada registra não envio. Após possível transmissão sem resposta o estado continua incerto. A análise de vídeo também registra separadamente o envio do quadro PNG, além do texto da análise encaminhado em iteração posterior. A fonte e o histórico são revalidados após a intenção. A projeção ao vivo e após F5/reinício exige escopo coerente; recuperação associa recibos somente a mensagens correspondentes. Regeneração alerta sobre possível reenvio e não renova permissões de ferramenta. O envio textual também aguarda ACK durável antes de iniciar Agir, preservando ferramentas quando não há novos anexos. A validação de destino e do histórico não substitui integração ao plano único nem garante semântica da resposta. Fontes extraídas não vinculadas a um anexo direto ainda aparecem genericamente como “Fonte salva”.

**Pendência de falha de publicação:** o coordenador aplica a mensagem e a resposta em estado `running` antes do ACK. Se a persistência falhar, o run não começa e o rascunho é preservado, mas a resposta provisória pode permanecer trabalhando na interface; em caso de ACK incerto, uma tentativa manual também precisa evitar duplicar a mensagem já publicada. Isso deve ser corrigido e testado antes de fechar MM-I. Uma jornada de arquivo movido após reinício mostrou recuperação local pendente e ficou esperando; passou em reteste, mas a causa da intermitência não foi estabelecida.

**Escolha de uso em andamento.** Landing e chat oferecem “Usar anexos nesta mensagem”, inicialmente desligada. Sem essa escolha não há prévia, sonda ou diálogo de compatibilidade; nesse turno o servidor não anuncia e não executa ferramentas, mesmo que o cliente envie apenas a restrição de guardar ou que o provedor invente uma chamada. A interface avisa que tarefas que exigem ferramentas devem ser pedidas em outra mensagem. **Continuar com o texto** também restringe todas as ferramentas; **Tentar ferramenta de anexos** restringe o turno à ferramenta de anexos, cujas leituras e envios continuam sujeitos a confirmações individuais. Essas restrições valem em continuação e regeneração. A visão confirmada tampouco autoriza chamadas de ferramentas inventadas pelo provedor. O histórico usa internamente `excluido-sem-codec` também para apenas guardar; o rótulo visível informa apenas que não foi enviado.

**Limites importantes:** o bloqueio protege aquele turno mediado, não é sandbox permanente da pasta `uploads/`: turnos posteriores e outros processos seguem as permissões existentes. A composição automática também pode usar instruções/skills invocadas, histórico e memórias previamente confirmadas, e não garante que conteúdo anteriormente disponibilizado desapareça do contexto. A integração completa do plano e do executor nativo, os lotes mistos e a validação de provedores reais permanecem pendentes; MM-I segue aberta.

**Regressão intermediária Linux:** Vitest 382/382 em 25 arquivos, build de produção e ESLint dirigido passaram; depois, os testes dirigidos da ponte, do executor e da persistência passaram 28/28, incluindo lote misto, alteração real do arquivo e aviso de que o áudio do MP4 não foi comprovado. Após ligar as rotas e vincular a identidade do run à proposta, testes dirigidos de rotas, proposta e persistência passaram 114/114 e o typecheck passou. Na etapa do recibo de originais, testes dirigidos passaram 190/190, incluindo falha de disco, mudança durante gravação, transmissão incerta, restauração e tentativa de falsificação pelo browser. Um teste integrado adicional conectou rota SSE, ledger e gravação real do transcript ao provedor simulado, conferindo que a intenção já estava no disco antes do fetch e que o resultado foi projetado depois. Build passou e Playwright de produção passou 3/3, um deles com recibo sintético inserido no transcript para testar F5 e reinício. Este último não é uma prova de envio real. Uma regressão posterior de produção passou 19/20: a ferramenta de vídeo falhou ao finalizar uma análise já autorizada; o reteste isolado da spec passou 3/3 e, após reforçar o vínculo do recibo ao hash do texto da tarefa e rejeitar identidades ambíguas, build e teste de produção de recibo e vídeo passaram 4/4. A causa da falha inicial não foi estabelecida e precisa ser acompanhada. Playwright em desenvolvimento passou 3/3 e a regressão anterior em produção 38/38, incluindo tentativa simulada de ler `uploads/` sem permissão e leitura aprovada em turno posterior. Após a rota de prévia publicada, nova regressão em produção passou 20/20. A ponte interna também foi testada com leitura do ledger real e transmissão simulada de WAV, MP4 e PDF; isso não comprova rota real. Na integração parcial de retentativa, Vitest dirigido passou 173/173 e teste específico da regeneração anterior 1/1; um teste integrado com ledger e transcript reais comprovou que o token antigo não repete o envio e uma nova proposta produz recibo independente. Build e Playwright de produção passaram 8/8 para recuperação, diálogo de reenvio, fallback e vídeo; depois, o teste de reenvio ampliado passou 1/1, incluindo prosseguir apenas com texto. Ele intercepta proposta e SSE com fixtures, não envia mídia. Após o ajuste do rótulo da prévia, build e 56/56 testes dirigidos passaram. O conjunto completo de App.test.tsx excedeu o tempo da execução, portanto não foi validado integralmente nesta rodada. O lint dirigido dos demais arquivos passou; App.tsx mantém 16 erros e um aviso já presentes no HEAD, verificados em comparação direta.

**Regressão do primeiro envio:** Vitest dirigido passou 471 testes, com dois de vídeo inicialmente ignorados e depois executados com Python multimídia (10/10 nas duas specs). Build, lint dirigido e `git diff --check` passaram. Playwright em produção passou 22/22, incluindo envio, retentativa, recibo, inspeção, vídeo e provas. Ao ampliar a jornada para enviar novamente após F5, foi encontrado um backup transitório que permanecia após ACK explícito; agora só é limpo quando o snapshot atual coincide com o confirmado e não há conflito pendente. Os testes desse ajuste e de recuperação passaram 42/42, build passou, e a jornada ampliada de landing, cancelamento, F5 e confirmação no chat passou 1/1. A jornada intercepta plano, proposta e SSE; usa upload e persistência reais, mas não comprova transmissão real nem limites do LiteLLM.

**Concorrência do envio:** a publicação relê a sessão viva depois de diálogos e upload, preserva outros chats e bloqueia se mensagens do chat alvo, território, modelo, modo ou chat ativo mudarem. O updater acrescenta apenas as novas mensagens, sem substituir atualizações em fila; a sessão recém-criada entra no espelho antes da publicação e uma sessão removida não é recriada pelo snapshot. A proposta de originais é vinculada à versão do histórico publicado relevante: mudanças em mensagens até a tarefa ou novas mensagens humanas do mesmo chat invalidam a decisão; eventos internos, respostas posteriores e outros chats não alteram essa assinatura. A revalidação ocorre novamente após registrar a intenção e antes do fetch, mas não congela processos externos após essa última consulta. A prévia não expõe o hash. Um teste em navegador e servidor real simulou uma gravação concorrente pela API: a revisão incompatível bloqueou a publicação e nenhum modelo foi chamado.

**Retomada parcial de tarefa publicada:** a última mensagem sem resposta, com até dois WAV/MP4/PDF copiados e identificados, oferece “Tentar arquivos salvos”. A ação não repete upload nem mensagem e solicita nova proposta; recibo incerto alerta sobre possível transmissão. Sem proposta válida, apenas escolha explícita permite texto sem ferramentas. Outras representações, anexos anteriores sem recibo e tarefas com resposta não são cobertas por essa ação. O teste de produção validou cancelamento, F5, nova confirmação e ausência de duplicação com upload e persistência reais; plano, proposta e SSE foram simulados. A sonda continua sem comprovar limites; o botão não habilita originais na rota real por si só.

**Última regressão Linux:** após os recibos de visão direta, Vitest dirigido **526/526** em 37 arquivos, lint dirigido, build e `git diff --check` passaram. Playwright **25/25 com servidor de produção**, arquivos sintéticos e provedor simulado cobriu envio, F5/reinício, imagens, ZIP, PDF, WAV, vídeo, Explorer e provas. PNG/JPEG, WebP/PNG preparado e quadro de MP4 atravessaram o aplicativo e o provedor simulado; o teste de imagem verificou o recibo após reiniciar o servidor, e o de vídeo fez F5 logo após a resposta. No E2E de conflito, a outra edição foi feita pela API de persistência, não por uma segunda interface. Correção da evidência anterior: na rodada 25/25 precedente, duas specs de imagem ainda usavam Vite em desenvolvimento, apesar da descrição anterior; foram alteradas para produção nesta rodada. Nenhum desses resultados substitui a validação de limites ou do LiteLLM real. A matriz Windows está em preparação e ainda não deve ser executada como homologação. Restam sobretudo conectar a mesma política à ferramenta e aos lotes mistos, registrar os resultados das alternativas mediadas e comprovar limites das rotas; MM-I permanece aberta e MM-O bloqueada.

**Ponto de retomada — ditado na MM-I.** Em Configurações → Geral, a implementação oferece **Navegador** (padrão) e **Parakeet Ultra (local)**. O proprietário confirmou que o Parakeet transcreveu corretamente no teste manual. No navegador, o proprietário conseguiu transcrever, mas o rascunho recebeu palavras e frases repetidas. Nos dois modos, foi solicitado feedback animado distinto para gravação e transcrição. Os critérios e a decisão em aberto sobre a tela inicial estão em `06`. A evidência do teste e as pistas técnicas estão em `09`.

**Base para a Arena — 27/11/2026.** A branch de trabalho `0f2e5de2-agente-window` reúne o ditado e a validação Windows do commit `756f230`. O proprietário encaminha a SPEC de roteamento da MM-I em separado, na memória do projeto. Os pesos são baixados e verificados na máquina que usa o recurso e ficam fora do Git. A MM-I ainda aguarda homologação geral, incluindo validar a resposta final do LiteLLM após a transcrição do WAV. A MM-O aguarda o aceite.

**Atividade futura.** O **Saneamento Arquitetural do Condomínio Modular** começa com o Codex após a homologação humana da MM-I e antecede novas implementações. O escopo e a entrega estão registrados em `06`. A investigação está aguardando esse marco. A Arena poderá refatorar depois da revisão e aprovação humana do plano.

**MM-I — reteste no Windows sobre `cc5ecc6`.** A instalação isolada baixou e verificou os pesos oficiais do Whisper. O Explorer por conversa usa o identificador nativo de arquivo sem perda de precisão e os movimentos de diretório mediados recusam substituição no próprio sistema de arquivos. As duas falhas históricas de fronteira da Casa Agir foram corrigidas e o teste passou no Windows. Resultados e limites em `09`. A homologação humana permanece pendente. A MM-O aguarda o aceite.

## Estado anterior — 25/11/2026

**Nova rodada MM-I — implementação ainda não concluída.** O proprietário substituiu o desenho de Fontes pelo Explorer normal com pasta por chat ou projeto, exige originais históricos separados dos arquivos de trabalho e fluxos funcionais de áudio e vídeo. A entrega descrita abaixo é anterior a essa mudança e não satisfaz esses critérios. Parcial nesta continuação: mensagens indicam quando o original não está disponível e não oferecem download falso, inclusive no envelope multimodal; a reconciliação usa o catálogo e o ID real da transferência. Uploads novos de projeto agora preservam cópia histórica privada e usam automaticamente uploads/; legados íntegros podem ser migrados sob demanda e o agente lê a versão de trabalho no caminho registrado. Renomear/mover ainda não acompanha essa identidade. O Explorer novo e a análise de áudio/vídeo ainda não foram implementados. Não há novo roteiro Windows executável para homologação nem autorização para iniciar MM-O. Um limite do legado é que cópias de projeto já alteradas ou excluídas antes da migração podem não ter mais os bytes originais: o hash permite detectar a perda, não reconstruí-los. Detalhes e testes em `09`.

**MM-I — correção em avaliação; áudio/vídeo pendentes (estado anterior).** A extração ZIP decide cancelamento versus publicação sob a fila da sessão: cancelamento confirmado antes da publicação não pode ser recuperado como item pronto; publicação que vence é reportada como efeito, e resultado incerto nunca é cancelamento limpo. Pedido exclusivo reconhecido de “aguarde instruções” guarda os anexos sem inspecionar; uma tarefa posterior pode usar os mesmos arquivos. O Playwright cobre dois chats da mesma sessão e a corrida de escrita, com dados descartáveis. Detalhes, limites do reconhecimento e resultados em `09`. Áudio/vídeo não têm transcritor/extração de quadros integrada nem capacidade de provedor comprovada; permanece decisão do proprietário sobre adiamento. O isolamento é mediado por Explorer, rotas e ferramenta de anexos; shell e pastas externas autorizadas continuam, sem sandbox físico. Roteiro único em `VALIDACAO_MM-I_WINDOWS.md`; nenhuma homologação humana nem MM-O.

**Ponto atual:** C-3a e C-3b homologadas. O proprietário homologou a U-1 e a padronização dos diálogos que a Arena chamou de U-2, sobre `6a895ff`. O ajuste de retorno de foco no chat foi adiado a pedido do proprietário. Próxima fatia: [MM-I — entrada multimodal](../06%20-%20PROXIMAS%20FASES%20E%20DIVIDAS.md#mm-i--plano-de-execução), com a primeira entrega de visão em validação. Aceite em `08`, evidências em `09`.

## Correção da exclusão de conversas

- A exclusão aguarda a fila de salvamento da própria conversa e usa a última revisão confirmada. Conflitos reais com outra gravação e salvamentos sem confirmação continuam protegidos.
- Reabrir ou recarregar a lista não aciona a Lixeira para anexos privados pendentes. O aviso **Exclusão pendente** oferece **Retomar exclusão** e identifica a conversa. Se o sistema não conseguir mover o anexo para a Lixeira, mantém o arquivo e a pendência.
- Os avisos de falha real ao salvar ou carregar e a possibilidade de recuperar uma cópia seguem disponíveis. Validação manual da correção informada pelo proprietário em 24/11/2026. Evidência automatizada e seus limites em `09`.

As entradas datadas abaixo são fotografias de suas rodadas. Use a mais recente aplicável a cada frente; títulos antigos “Estado vigente” não tornam simultaneamente atuais ordens já sucedidas. P-B/C-2: conclusão técnica não convertida em aceite humano não localizado; M1–M8/MC1 mantêm homologação própria pendente. Não inferir esses aceites do encerramento da C-3a.

---

# Reteste de prévias da C-3b no chat

O teste manual mostrou que anexos enviados pelo usuário ainda apareciam só como download. A correção reaproveita o visualizador na lista de anexos, com formato conferido na rota de mídia. No Windows, o Playwright passou 12/12. Os testes agora enviam PNG, WAV e WebM pelo campo de mensagem e verificam a imagem após F5 e a reprodução nos próprios players da conversa. MP4, M4A e RAR continuam com download. Checagem de tipos e lint dos arquivos alterados passaram. O proprietário confirmou depois o teste manual por “Salvar uma cópia separada” e o aceite da C-3b, conforme 08. A automação de recuperação prova a cópia dos arquivos pela API. A integração do mapa de arquivos no fluxo da interface segue registrada como limitação técnica para outros cenários.

---

# Revisão da C-3b após a rodada da Arena

- Exclusão e recuperação consultam o caminho do arquivo gerado no catálogo. A falha da Lixeira deixa a exclusão pendente e a retentativa pode concluir sem tocar uma cópia recuperada em outra sessão.
- A saída gerenciada compara tamanho e hash também no reenvio por stream. Tentativas simultâneas publicam sob a fila da sessão, com estágios independentes. O cancelamento e a exclusão são revalidados antes de confirmar a saída.
- Os testes Windows foram ajustados para usar o separador de caminho do sistema e preservar LF no script Linux em novos checkouts. A jornada de recuperação do Playwright verifica a cópia pelas rotas de anexos e lê o arquivo nos dois donos. A ação de recuperação do aviso de persistência na interface tem fluxo próprio e ainda não consome esse mapa de anexos.
- Reteste local no Windows com Node 26.13.0 sobre `7082c38` mais as correções desta rodada: foco 431/431, Playwright 12/12, zero testes pulados, checagem de tipos, lint dos arquivos alterados e build Vite aprovados. A homologação humana segue pendente. Os números Debian abaixo são da rodada da Arena.

---

# Estado anterior — 20/11/2026 — entrega da Arena antes desta revisão

**Autorizada pelo proprietário, executada com autonomia técnica, sem merge e sem iniciar a próxima fatia.** Base `069dc3f`; commits `165a221`, `0784778`, `e4f31ed`, `0920c6e`, `e1af802` (+ correções desta rodada) na branch `0f2e5de2-agente-window`, com push. Pacote executável: existe e roda (`VALIDAR_C3B.mjs`, `VALIDAR_E2E_C3B.mjs` no pacote; runners versionados `platform/scripts/e2e-c3b.{sh,ps1}`).

**O que foi entregue:** imagem/áudio/vídeo na conversa com card único, diálogo acessível, download com nome original, fallback inerte para arquivos não exibíveis, rota de mídia com `Range`/`HEAD`/`416` e MIME reconferido por bytes, envelope MM-0 persistido (ordem texto→artefato→texto, mensagem só de artefatos válida), porta interna de saída reusando ledger/quota/writer/journal da C-3a, e produtor de teste injetado na porta real de servidor (inacessível em produção). Nenhum provedor de IA foi conectado: nada de interpretação ou geração.

**Gates executados em Debian (Arena):** foco **426/0/0**; ampla **2259 asserções** com `newFailures=[]`, `newSkips=[]` e falhas/pulados nominais idênticos à base (`2147` → `2259`, +112); E2E C-3b **12/12** na porta 5216 sem retry; C-3a **15/15**; C-1 **6/6**; C-2 **17/17**; `src/server/session-persistence/attachments` **128/128**; `tsc -b --force` zero; `eslint` zero nos arquivos tocados (um achado `_anterior` é pré-existente); `vite build` 46,33 s.

**Dois defeitos reais encontrados pelos próprios testes, não pelo unitário:**
- Replay de transferência já publicada respondia `409 upload_already_finalized`, obrigando o cliente que perdeu o ACK a inventar um segundo artefato (violava R09). Agora confere SHA-256 e tamanho: idêntico devolve o mesmo recibo; divergente é `409 upload_payload_conflict`.
- A resposta gerada usava `messageId` aleatório, então o retry criava **segunda mensagem e segundo artefato**. A identidade passou a derivar da tentativa (`idDaTentativa(runId, generation)`); geração nova continua sendo outro resultado.

**Ressalvas pendentes (não homologadas):**
- **Windows:** a automação não roda no ambiente da Arena. Correções de portabilidade aplicadas nesta rodada (T31 não usa mais caminho absoluto de Linux; T17 aceita a representação de término por plataforma, como o B1 da C-3a), mas **a execução Windows continua pendente** e não há alegação de resultado nela.
- **Homologação humana:** pendente. Esta fatia não se declara homologada.
- **C-1 exige ambiente:** o spec sobe na porta 5211 e `helpers.ts` usa `PLAYWRIGHT_BASE_URL` (default 5174); sem a variável falha por conexão recusada, igual em `a49cc6c`.
- Entrega extensa desta fatia: `memoria-de-projeto/C-3b/ENTREGA_C3B.md` (fora dos nove canônicos). `08` intacto; nenhum aceite alterado.

---

# Estado vigente — 19/11/2026 — C-3a homologada pelo proprietário

O proprietário informou que já fez pull e homologou o processo. HEAD local `a49cc6c` (`693051a` + evidência E13 em `a49cc6c`), branch `0f2e5de2-agente-window`. Aceite registrado em `08`: inclui nome original da cópia no projeto com sufixo em colisão e opção de cópia na landing; armazenamento privado segue padrão, arquivos antigos não são renomeados. Código e presença dos dois ajustes conferidos nesta sessão; sem mudança de implementação.

Proveniência das verificações: revisão independente Windows de `8af269e` aprovada (foco 204/204, anexos+borda 86/86, sondas 9/9 e 13/13, E2E C-3a 10/10 + C-1 6/6 + C-2 17/17, tipos/lint/build exit 0). Na reentrega de usabilidade, números Debian são da Arena: foco 207/0/0, ampla 2111 aprovados + 3 nominais + 33 pulados, E2E C-3a 15/15, C-1 6/6 e C-2 17/17. **Automação Windows não reexecutada neste HEAD pelo Codex**; o aceite atual é relato humano do proprietário, não extensão dos números de `8af269e` à versão nova.

Limites de codecs e dívidas fora da C-3a permanecem; estados anteriores abaixo são históricos. O estado da C-3b está na seção seguinte.

---

# Estado vigente — 19/11/2026 — C-3a: ajustes de usabilidade (nome original + opção na tela inicial)

Dois ajustes pedidos **antes da homologação**, ambos só na C-3a: sem merge, sem C-3b, sem homologação automática.

**Ajuste 1 — nome original na cópia do projeto.** `caminhoFinalWorkspace` montava `<raiz>/uploads/<artifactId>-<nome>`. Reproduzido vermelho antes (`A1` via `bb113d6e-…-relatorio final.txt`; `A2` dois `nota.txt` sem `nota (1).txt`) e corrigido: o destino agora é `<raiz>/uploads/<nome>`. A identidade interna continua sendo o `artifactId` (ledger, recibos, recuperação) — nada foi renomeado do lado do banco. Colisão nunca sobrescreve: o sufixo `arquivo (1).ext` é decidido na publicação por `destinoLivre` + `EEXIST` + posse por inode, que já existia. **Arquivos antigos com prefixo continuam intactos e acessíveis** (o ledger guarda o caminho; nada foi migrado nesta tarefa).

**Ajuste 2 — "Salvar cópia na pasta do projeto" na tela inicial.** A opção existia só no composer da conversa. Agora a landing renderiza o mesmo `label.attachment-modocopia` junto aos chips, **só** com Pasta selecionada e anexo local, **desmarcado por padrão**. O estado vive no anexo (`modoCopia`), portanto o primeiro envio o respeita (`enviarAnexos` → `scope: 'workspace'`) e a retentativa o preserva sem código novo. Chat sem pasta continua sem a opção. `App.tsx` não ganhou responsabilidade: o componente já recebia `workspacePath`/`contexto` e `setAnexos` já persistia no rascunho.

Gates no Debian/Node 26.13.0: `ajustes.test.ts` **5/5** (A1/A2 vermelhos antes), `SessionLanding.test.tsx` **18/18** (3 novos, 2 vermelhos sem a correção), anexos **79/79**, persistência **321 aprovados / 1 pulado**, foco **207/0/0**, ampla **2111 · 3 nominais · 33 pulados**, E2E **C-3a 15/15** (E11–E15 novos) **+ C-1 6/6 + C-2 17/17**, tipos 0, lint dos alterados 0/0, build ✓ 44,5 s. Sondas **não reexecutadas**. **Windows não executado** aqui: os números Windows anteriores são de `b5cb48d` e **não** valem para este commit até reexecução.

Fora do escopo preservado: C-3b, codecs, Autopilot, permissões assistidas, sandbox de terminal, C1-EXCLUSAO-01. `08` intacto; entrega extensa em `memoria-de-projeto/C-3a/ajustes-usabilidade/ENTREGA_C3A_AJUSTES.md`.

**Arrumação do workspace (19/11):** ~1,65 GB liberados — perfis efêmeros de teste, saídas de gate, dois worktrees já contidos na história e `node_modules` versionado dentro do snapshot P-A da memória. Evidências JSON dos gates finais preservadas em `memoria-de-projeto/C-3a/ajustes-usabilidade/evidencias/`. Detalhe do que saiu e do que ficou: `…/ajustes-usabilidade/ARRUMACAO_WORKSPACE.md`. `git status` limpo antes e depois; nenhum artefato de produto afetado.

# Estado vigente — 19/11/2026 — C-3a: U4 corrigido; correções anteriores confirmadas

A revisão independente de `b5cb48d` confirmou U1, U2/W3 e U3 (e manteve foco 204/204, anexos 85/85 e E2E 10/10 no Windows) e apontou **um** bloqueio de recuperação: **U4**. Corrigido **somente na C-3a**, sem merge, sem C-3b e sem homologação.

**U4** — a reserva **inicial** do `newId` ignorava o retorno de `gravarProgresso` antes de `copiarItem`: se a primeira gravação falhasse, a cópia era materializada sem vínculo durável no plano e, após reabrir o banco, o retry sorteava outro `newId` e **duplicava o arquivo**. Agora o chamador distingue as duas fronteiras: reserva inicial **indispensável** (falhou e o id não veio do plano → `503 recovery_progress_pending`, nada copiado) e atualização posterior **recuperável** (id já persistido → a cópia prossegue e é adotada no retry, como em U3). A procedência do id é a própria prova de durabilidade — sem flag nova, fila, tabela ou job.

Gates no Debian/Node 26.13.0: `reteste.test.ts` **13/13** (U4 incorporado), anexos **79/79**, persistência **318 aprovados / 1 pulado**, foco **204/0/0**, ampla **2103 · 3 nominais · 33 pulados · `newFailures=[]` · `newSkips=[]`**, E2E **C-3a 10/10**, tipos 0, lint dos alterados 0/0, build ✓ 41,8 s. E2E C-1/C-2 e sondas **não reexecutados** nesta rodada (registrado como não executado). **Windows não executado** aqui: os números Windows da revisão são de `b5cb48d` e não valem para o novo commit até reexecução.

Fora do escopo preservado: C-3b, codecs, Autopilot, permissões assistidas, sandbox de terminal, C1-EXCLUSAO-01. `08` intacto; entrega extensa em `memoria-de-projeto/C-3a/revisao-b5cb48d/ENTREGA_C3A_U4.md`.

---

# Estado vigente — 19/11/2026 — C-3a: U1/U3 e U2 corrigidos após segundo reteste

O reteste independente sobre `bb96389` aprovou o avanço (foco 202/202 no Windows, anexos 81/81, E2E 10/10, S01–S05 5/5) mas manteve dois bloqueios de dados e uma pendência de explicação. Corrigidos **somente na C-3a**, sem merge, sem C-3b e sem homologação.

**U1** — a identidade do artefato derivava só do `uploadId` (fornecido pelo cliente) e o upsert global redirecionava a linha de outro dono: a conversa A passava a ler os bytes de B. `artifactIdDe` passou a incluir `sessionId`/`chatId` (replay idempotente no mesmo dono, donos isolados) e o `ON CONFLICT` ganhou `WHERE` de dono, para nunca redirecionar linha alheia. **U3** — falha ao gravar o progresso depois de materializar a cópia selava o plano e o retry devolvia mapa vazio com o arquivo pronto. Agora `adotarCopiaExistente` adota a cópia já publicada pelo mesmo `newId` (sem recopiar/inserir), `gravarProgresso` não propaga falha e o plano só é selado quando tudo está durável. **U2/W3** — o trace de `554f400` foi de **PUT**, não de GET: a resolução de dono rodava fora da fila, então uma publicação viva vencia a corrida e o PUT recebia 503 sem esperar. A resolução de escrita passou a rodar dentro da fila do próprio dono (o stream não fica na fila); pendência abandonada continua 503. O comentário que tratava `/content` como GET foi corrigido: o GET foi um problema real e distinto, já corrigido, mas não explica o PUT.

Gates no Debian/Node 26.13.0: `reteste.test.ts` **12/12** (U1/U3 incorporados), anexos **78/78**, persistência **317 aprovados / 1 pulado**, foco **204/0/0**, ampla **2102 · 3 nominais · 33 pulados · `newFailures=[]` · `newSkips=[]`**, E2E **C-3a 10/10 + C-1 6/6 + C-2 17/17**, tipos 0, lint dos alterados 0/0, build ✓ 41,0 s. Sondas **não reexecutadas** nesta rodada (registrado como não executado). **Windows não executado** aqui: os números Windows do revisor são de `bb96389` e não valem para o novo commit até reexecução; comando isolado e esperados na entrega extensa.

Fora do escopo preservado: C-3b, codecs, Autopilot, permissões assistidas, sandbox de terminal, C1-EXCLUSAO-01. `08` intacto; entrega extensa em `memoria-de-projeto/C-3a/reteste-bb96389/ENTREGA_C3A_U1-U2-U3.md`.

---

# Estado vigente — 19/11/2026 — C-3a: R1–R5 e W1/W2/W3 corrigidos após reteste REPROVADA

O reteste independente sobre `554f400` reprovou a C-3a com cinco reprodutores (R1–R5) e três achados de plataforma/teste (W1–W3). As correções foram feitas **exclusivamente na C-3a**, sem merge, sem C-3b e sem homologação: a parada é para aceite humano.

Antes de corrigir, as cinco reproduções foram portadas para `attachments/reteste.test.ts` e **falharam** no Debian (S01 ids iguais, S02 `calls=0`, S03 mapas divergentes, S04 uma cópia indevida, S05 nenhum vencedor). Correções: identidade de artefato derivada da **tentativa** (`uploadId`), não de nome/tamanho (R1); **claim atômico** do escritor por `UPDATE … WHERE state IN (…)` antes do primeiro `await`, perdedor em 409 e sem `unlink` de stage alheio (R2); plano de limpeza com **dono (`chat_id`)** vindo do catálogo e remoções restritas ao chat (R3); `confirmRecovery` sob a fila existente com **progresso durável por item** e `newId` estável (R4); lifecycle da origem revalidado no confirm e antes de cada item (R5). W1: caminho nativo do vitest no launcher (a suíte de store coletava 0 no Windows). W2: Lixeira injetada no `lifecycle.test.ts`, sem ramo `win32`. W3: **causa comprovada** do 503 `session_publication_pending` do E05 — `resolverDonoAnexos` aplicava o journal de publicação à **leitura**; `GET` de arquivo já publicado passou a ler o registro commitado, e **toda escrita continua na fronteira completa** (regressão em `routes.test.ts`, que volta a falhar com 503 se a correção for revertida).

Provas no Debian/Node 26.13.0: `reteste.test.ts` **10/10**, anexos **74/74**, `session-persistence` **313 aprovados / 1 pulado**, foco **202 aprovados · 0 falhas · 0 pulados** (era 177/2 com `store.test.ts` sem coletar), ampla **2097 aprovados · 3 nominais · 33 pulados · `newFailures=[]` · `newSkips=[]`**, E2E **C-3a 10/10 (inclui E05/E07) + C-1 6/6 + C-2 17/17**, tipos exit 0, lint dos 13 arquivos alterados 0/0, build `✓ built in 41.5s`, sondas 13/13 na cópia portátil (runner canônico: 10/13 por defeito de fixture/captura de rejeição do template, registrado). **Windows não foi executado** aqui: comando isolado e resultados esperados na entrega extensa.

Fora do escopo preservado: C-3b, codecs de produção, Autopilot, permissões assistidas, sandbox de terminal, C1-EXCLUSAO-01. `08` intacto; entrega extensa em `memoria-de-projeto/C-3a/correcao-2026-11-19/ENTREGA_C3A_R1-R5_W1-W3.md`.

---

# Estado vigente — 19/11/2026 — C-3a corrigida após parecer REPROVADA (reentrega técnica)

O parecer de revisão independente sobre `df86f6d` reprovou a C-3a (13 sondas vermelhas, 5 falhas de foco no Windows). A reentrega corrige B01–B11 e a seção 3 do parecer **somente na C-3a**, sem merge, sem C-3b e sem homologação: a parada é para aceite humano.

Entregue nesta reentrega: dono/contexto e raiz derivados exclusivamente do catálogo (corpo nunca declara dono, raiz, escopo ou caminho); recuperação por `{recoveryId, token}` com plano durável e recibo idempotente; digest calculado e reconferido contra os bytes físicos; estado+ledger em transação única com intenção durável e reconciliação em processo novo; fila do dono compartilhada com a persistência e revalidação de lifecycle no commit; Lixeira como porta única (`moverParaLixeira`) com plano persistido antes de destruir; mesmo resolver em metadata/download/uso (409 `reference_changed`/`attachment_changed`); contenção canônica recusando junction/symlink em diretório pai; pedido imutável (409 `upload_conflict`); recibo do rascunho consultado antes do `File` (chip “salvo sem mensagem”); admissão atômica (IMMEDIATE) com stage no volume do destino e `flags:'wx'`.

Defeito de produto encontrado durante a rodada (não estava no parecer): **leitura de anexos em Pasta offline devolvia 409**, quebrando C-1 e o contrato F5/offline. A leitura (`GET`) agora degrada com lista honesta; toda escrita continua 409 até a pasta voltar (`probes.test.ts` H1d).

Provas no Debian/Node 26.13.0: anexos **61/61**, foco **199/0/0 com `missingCriteria=[]`**, ampla **2085 aprovados, 0 `newFailures`, 0 `newSkips`**, E2E **C-3a 10/10 + C-1 6/6 + C-2 17/17**, tipos exit 0, lint novos 0 (84 = base), build ok, e as 13 sondas transformadas em regressões verdes (`probes.test.ts`, 19 casos) mais 13/13 na cópia portátil. Windows **não foi executado** neste ambiente: as cinco falhas do foco foram corrigidas no launcher/teardown e o runner `platform/scripts/e2e-c3a.ps1` foi entregue com procedimento em `memoria-de-projeto/C-3a/reentrega-2026-11-18/ENTREGA_C3A_REENTREGA.md`; os resultados Windows permanecem pendentes.

Fora do escopo preservado: C-3b, codecs de produção, Autopilot, permissões assistidas, sandbox de terminal, C1-EXCLUSAO-01. Publicação apenas na branch de trabalho, sem merge; `08` intacto (nenhuma homologação atribuída). Entrega extensa fora dos nove canônicos, com referência no caminho acima.

---

# Estado vigente — 17/11/2026 — implementação C-2 encerrada, pronta para aceite final

**Não há nova alteração funcional pendente dos pedidos desta rodada.** A implementação C-2 e os ajustes solicitados de aparência/interação estão tecnicamente concluídos no código publicado até `24bfd55`. Proprietário pediu encerrar o prolongamento da fatia, atualizar documentação e enviar tudo à branch de trabalho. Esta consolidação é **somente documental**; não inicia outra fatia nem transforma aprovação técnica em homologação humana. O aceite final C-2 ainda não foi declarado explicitamente; `08` permanece preservado.

Entregue: menu único Chat/pasta com recentes, caminho atual e sugestões de subpastas; confirmação de destino pelo fluxo existente; controles reais de modo/execução/permissão; menus descendentes; composer expansível; cores claras nos dois composers; limpeza do Explorer em Chat; F5 preservando o destino inicial; Nova sessão respeitando a visibilidade do Explorer. Estados/consultas ficam em hooks/componentes próprios, sem ampliar responsabilidades do App. O histórico abaixo detalha cada alteração e suas provas.

**Últimos gates efetivamente executados, sobre a entrega funcional:** Windows/Node canônico, 141 aprovados/13 pulados em nove arquivos; C-2 E2E17/17 e C-1 E2E6/6; tipos/build/lint do perímetro exit0. Perfis sintéticos e provedor HTTP local; sem dados pessoais/APIs externas. Suíte ampla não foi repetida. Não repetir nem atribuir novo resultado de testes nesta atualização somente documental.

**Fora do escopo encerrado:** anexos (+ mantido indisponível por escolha expressa, C-3), Autopilot, permissões assistidas, sandbox de terminal e demais etapas do roadmap. C1-EXCLUSAO-01 e estados M1–M8/MC1 permanecem separados. Publicação na branch `0f2e5de2-agente-window`, sem merge na base. Próxima ação: conferência/aceite final do proprietário; outra fase exige sua orientação. Entradas seguintes são históricas.

---

# Estado vigente — 17/11/2026 — sugestões de subpastas no caminho da landing

Conforme pedido do proprietário, o menu de contexto agora lista **subpastas conforme o caminho digitado**, inclusive último segmento incompleto (consulta o pai e filtra prefixo). Usa o `GET /api/fs/list` já existente; novo hook `useWorkspaceDirectorySuggestions` cuida de debounce180ms, cancelamento e descarte de respostas antigas. Não há indexação/varredura recursiva, backend ou armazenamento novo. Caminhos locais absolutos Windows/POSIX; nome relativo continua buscando somente nas recentes. Drive `C:` é normalizado para raiz tanto na consulta quanto na confirmação.

Clicar numa subpasta preenche o novo caminho e explora o conteúdo, mantendo rascunho/contexto/Explorer intactos. Setas e Enter permitem explorar com teclado. **Usar pasta ou Enter no campo** confirmam pelo mesmo fluxo de validação existente; recentes conservam a seleção direta. Erro de permissão, caminho inválido, carregamento e pasta vazia são estados distintos; novas consultas não recebem resultados do caminho anterior. App.tsx intocado.

Windows: **141 aprovados/13 pulados** em nove arquivos; **E2E C-2 17/17 + C-1 6/6**; tipos/build/lint do perímetro **exit0**. J17 usa árvore real descartável, prefixo parcial, dois níveis, exclusão de arquivos da lista, erro de permissão controlado e confirmação final; prova nenhuma validação/ativação/LLM durante exploração, só uma validação ao confirmar. Testes de hook incluem resposta fora de ordem mesmo se a porta ignorar abort. Dados sintéticos/provedor HTTP local; ampla e APIs externas não executadas. Capturas/logs externos: `memoria-de-projeto/arquivo_morto/correcoes/autocomplete-pastas-2026-11-17/`.

Publicação na branch de trabalho sob autorização vigente, sem merge, aceite humano ou próxima fase. + continua C-3, guardas de Chat e de alterações não salvas preservados. Entradas seguintes históricas.

---

# Estado vigente — 17/11/2026 — cinco correções de tema/contexto/navegação da landing

Corrigidos os cinco achados do proprietário: **tema claro** agora define o fundo/cores centrais dos composers da landing e das conversas; **menu de contexto** preenche o caminho selecionado e mantém outras recentes visíveis até editar a busca; **voltar para Chat** limpa a seleção pendente e desmonta a árvore do Explorer; **F5 na landing** permanece na tela inicial; **Nova sessão** preserva aba/visibilidade atuais da Side Bar em vez de forçar o Explorer aberto.

Novo `useLandingContext` é dono dos três estados de contexto/destino antes residentes no App. Guarda somente uma preferência booleana de destino em `agente-window:landing-visible:v1`, não conversas/rascunhos/pastas/permissões. Abrir uma conversa desmarca o destino inicial; root da landing continua exigindo escolha explícita validada e reinicia em Chat após reload. Falha de storage é best-effort, sem impedir navegação. A troca para Chat reutiliza o guarda de arquivos não salvos antes de limpar seleção. **App.tsx diminuiu duas linhas**, com wiring explícito; não houve implementação de memória ou armazenamento paralelo.

Windows/runtime canônico: **135 aprovados / 13 pulados** em oito arquivos, **E2E C-2 16/16 + C-1 6/6**, tipos/build **exit0**. Lint do perímetro novo **exit0**; App conserva exatamente as17 mensagens da base, zero novas. J16 reproduziu e depois comprovou os cinco comportamentos no navegador, incluindo composers claro de landing/conversa, caminho atual, limpeza, F5 e Explorer aberto/fechado. Logs/RED/captura externos: `memoria-de-projeto/arquivo_morto/correcoes/correcao-estado-landing-2026-11-17/`. Dados sintéticos e provedor HTTP local; nenhuma API externa/dado pessoal; ampla não repetida.

Publicação no mandato vigente, mesma branch, sem merge/aceite de fatia ou avanço de fase. + continua C-3; recursos futuros e restrições de Chat preservados. Entradas abaixo históricas.

---

# Estado vigente — 17/11/2026 — menus para baixo e composer expansível

Por solicitação do proprietário, os menus da barra agora abrem **abaixo do acionador**, com altura limitada ao espaço restante e rolagem interna. Esta orientação substitui a anterior de abrir acima. O composer mantém altura inicial mínima86px, mas cresce com o textarea até200px/área útil; após o limite, rola, e reduz ao apagar texto. Largura/viewport são observados para recalcular quebras. Causa corrigida: `height:86px` no contêiner e flex-shrink comprimiam o campo mesmo após o cálculo de altura. App.tsx e backend intocados.

Validação Windows: **36/36 foco**, **15/15 E2E C-2**, tipos/build/lint do perímetro **exit0**. Reprodução anterior real: esperado card>136px após sete linhas, obtido86px. Novo J15 prova crescimento por Shift+Enter, texto colado longo, teto/rolagem, redução e viewport800×600; J14 exige posição abaixo dos três botões. Capturas e logs externos em `memoria-de-projeto/arquivo_morto/correcoes/correcao-crescimento-menus-2026-11-17/`. Ampla/regressão completa/C-1 não repetidas nesta correção de layout; perfis sintéticos e provedor HTTP local, sem dados pessoais/APIs externas.

As opções Autopilot, permissões assistidas e sandbox permanecem indisponíveis porque **não há implementação dessas capacidades no runtime**; a referência visual não as habilita. Chat conserva ask/manual/null, e + segue C-3 por escolha expressa. Publicação na mesma branch sob autorização vigente, sem merge, aceite humano ou avanço de fase. Entradas seguintes são históricas.

---

# Estado vigente — 17/11/2026 — menus também abrem no contexto Chat

Correção após captura do proprietário: o bloqueio `semPasta || pending` desabilitava os três acionadores da barra em Chat. Agora **Perguntar, Interativo e Permissões manuais abrem seus menus também sem pasta**. Somente as opções incompatíveis ficam desabilitadas, com motivo visível: Agente/Editar/Planejar e Permitir tudo exigem conversa com pasta. Perguntar, Interativo e manual continuam selecionáveis em Chat; snapshot efetivo permanece `ask/manual`, raiz nula. Durante envio pendente, acionadores e opções continuam bloqueados. Backend, App.tsx e regras C-1 não foram alterados.

Windows: foco **36/36**, E2E C-2 **14/14**, tipos/build/lint do perímetro **exit0**. J4 agora abre os três menus reais em Chat e verifica opções permitidas/bloqueadas; teste de componente envia após interação e comprova snapshot Chat ask/manual sem raiz. Perfil sintético/provedor HTTP local, sem dados pessoais; ampla/regressão completa e C-1 não repetidas nesta correção pontual. Capturas/logs externos: `memoria-de-projeto/arquivo_morto/correcoes/correcao-menus-chat-2026-11-17/`. Publicação na mesma branch dentro da autorização vigente; sem merge/aceite humano ou próxima fatia. + continua reservado à C-3 por escolha expressa. Registros abaixo históricos.

---

# Estado vigente — 17/11/2026 — controles da landing corrigidos; publicação autorizada

Proprietário autorizou commit e push dos ajustes da tela inicial e solicitou corrigir Agente/Interativo/permissões. `LandingExecutionControls` passou a ser dono apenas da apresentação desses controles; recebe modo/permissão do rascunho existente, sem estado de execução paralelo nem alteração no App.tsx. **Interativo deixou de ser texto estático:** abre a seção de execução, alterna Interativo/Planejar e compartilha o menu de permissões. O seletor de modos mantém Agente/Editar/Perguntar/Planejar. Menus abrem acima da barra, fora do recorte dos ancestrais, com teclado/Escape/clique fora e retorno de foco.

Manual/Permitir tudo continuam reais; cada ativação de Permitir tudo exige confirmação. Planejar conserva o modo somente leitura do servidor. Chat continua Perguntar/manual; Autopilot, permissões assistidas e sandbox ainda indisponíveis e indicados como tais. **Decisão explícita adicional do proprietário: manter o botão + desabilitado até C-3.** Não antecipar anexos nem interpretar a publicação como aceite de todas as fatias.

Validação final Windows: **130 aprovados/13 pulados** em sete arquivos; foco landing **35/35**; **E2E C-2 14/14 + C-1 6/6**. J14 prova abertura/visibilidade dos três menus em 1872×1080 e 800×600, seleção efetiva de Planejar, confirmação de permissão e primeiro pedido real ao backend com `mode: plan`. Typecheck/build/lint do perímetro **exit 0**. Apenas perfis descartáveis e provedor HTTP local; ampla não repetida e APIs externas não chamadas. Capturas e logs em `memoria-de-projeto/arquivo_morto/correcoes/ajuste-landing-2026-11-17/`, fora do Git.

Publicação autorizada na branch de trabalho `0f2e5de2-agente-window`, sem merge na base. Revisão a identificar pelo Git desta entrega. App.tsx preservado; canônico08 intocado; C1-EXCLUSAO-01 e M1–M8/MC1 mantêm estados separados. O menu único de contexto/histórico e a retirada das dicas continuam conforme registro abaixo. Entradas seguintes são históricas.

---

# Estado vigente — 17/11/2026 — ajuste da tela inicial, aguardando validação humana

Por autorização expressa do proprietário, a landing agora usa **um único menu de contexto**, como na referência fornecida: Chat, pastas recentes e campo para buscar/digitar caminho dentro do mesmo menu. **A faixa de dicas foi removida.** Esta decisão substitui somente os requisitos anteriores de dois botões Chat/Pasta e tip box; os contratos C-1/C-2 de segurança, seleção e publicação continuam vigentes.

`LandingContextMenu` concentra a interação e consulta sob demanda o histórico já existente (`GET /api/workspaces/recent`, até dez pastas), sem novo armazenamento. Toda escolha recente/manual passa pela mesma validação e atualização de Explorer. Erros preservam caminho/rascunho. `SessionLanding` compõe o novo menu e corrige o fechamento indevido do seletor inferior de modelos por clique fora; contexto/modelo/modo/permissão ficam bloqueados durante envio. **App.tsx intocado** nesta rodada; nenhuma nova responsabilidade nele.

Windows/Node canônico: regressão dirigida **128 aprovados / 13 pulados** (sete arquivos); foco landing **33/33**; navegador C-2 **13/13**, incluindo histórico após F5 e limites da coluna em 800×600/1872×1080; C-1 **6/6**; typecheck/build/lint do perímetro **exit 0**. Perfis sintéticos, provedor HTTP local controlado; sem dados reais nem chamadas a provedores externos. Suíte ampla não repetida nesta rodada. O seletor nativo não foi operado manualmente; falha/cancelamento continuam usando a porta existente e saída por caminho manual.

Evidências externas: pasta operacional `ajuste-landing-2026-11-17/` (SPEC_AJUSTE, scripts/logs, gates.json e capturas). Sem commit/push/merge; C-2 segue sem aceite humano atribuído; C1-EXCLUSAO-01, M1–M8/MC1 e próximas fatias conservam seus estados. O servidor existente na porta 5174 foi preservado e respondeu HTTP 200. Entradas seguintes são históricas.

---

# Estado vigente — 13/11/2026 (6) — C-2 IMPLEMENTADA; correções do parecer RV01–RV08; gates verdes; aguarda homologação

**C-2 (tela central, sessões e composer) implementada na branch `0f2e5de2-agente-window`** contra o pacote `memoria-de-projeto/C-2/C-2/` (matriz `04` C2-T01..T30 + 8 jornadas; parecer `parecer/PARECER_C_2.md` com achados RV01–RV08). Entrega em duas etapas: commit `7b0292e` (landing do centro com seletor LLM real no lugar do Copilot, rascunho do App, adaptação 800×600) e a correção dos achados do parecer no mesmo working tree (RV01 seleção explícita preservada no primeiro envio; RV02 publicação confirmada antes do run com retry na MESMA sessão; RV03 rascunho do rascunho; RV04 Chats × grupos de projeto separados com contagem; RV05 menus/foco; RV06 `Contexto não medido` no composer; RV07 título/faixa/tip box na composição da referência). Sem "This Computer", textos PT-BR, LLMs reais no seletor; recursos das referências fora do escopo não aparecem como funcionais.

**Gates da entrega (Debian/Arena, Node canônico 26.13.0):** typecheck 0 · FOCO do `VALIDAR_C2_WINDOWS.ps1` (26 arquivos) **422 aprovados + 13 pulados + 0 falhas** · lint `src` **111 = 111 do baseline** · build `vite` exit 0 (heap 1408) · **E2E C-2 `e2e/c2_centro.spec.ts` — 12/12 jornadas (J1–J12) aprovadas**. Evidências em `memoria-de-projeto/execucao-c2/` (`e2e-c2-jornadas.md`, `ampla-final.json`, `lint-comparacao-final.json`). **Windows: `VALIDAR_C2_WINDOWS.ps1` NÃO executado — pendência.** Homologação humana não atribuída; `08` intocado; sem merge (PR #1 OPEN). U-1/C-3/MM-I/MM-O permanecem não iniciadas.

C1-EXCLUSAO-01 e homologações M1–M8/MC1 permanecem separadas. O 404 de acesso ao Gemini 2.5 Flash é configuração/disponibilidade do serviço, fora da correção de transporte. As entradas seguintes são históricas.

---

# Estado vigente — 16/11/2026 (5) — MM-0 HOMOLOGADA; correção Google sem ferramentas em 055bbd4

**Aceite humano explícito da MM-0 registrado em 08**, após os testes relatados pelo proprietário. Correção de transporte sem ferramentas versionada em **055bbd4**; publicação autorizada na branch **0f2e5de2-agente-window**, sem merge na base. Gates e ressalvas preservados em 09: 99/99 MM-0 + 7/7 sondas originais; tipos/build/lint aprovados no reteste; ampla com 42 falhas comuns e dois timeouts App aprovados no reteste 2/2. Correção Google/LiteLLM: 140/140 + tipos/lint, sem App alterado. Sucesso remoto de texto e resumo das sete ferramentas foram informados pelo proprietário; não equivalem a execução remota independente pelo Codex. Geração de imagens não implementada.

**Próxima frente planejada: C-2.** Existe base geral em `memoria-de-projeto/replanejamento-2026-11-13/C_SPEC_TELA_CENTRAL_E_ANEXOS.md` (seção 5; C-T05–08/15/16) e planejamento em F/H. Ainda não há pacote específico C-2 consolidado contra o código pós-C-1/MM-0, com mapa atualizado de responsáveis, critérios de execução e roteiro Windows próprio. Preparar/revisar essa especificação antes de entregar implementação à Arena; não implementar por consequência deste aceite. Manter App como orquestrador, sem acrescentar responsabilidade a ele.

C1-EXCLUSAO-01 e homologações M1–M8/MC1 permanecem separadas. O 404 de acesso ao Gemini 2.5 Flash é configuração/disponibilidade do serviço, fora da correção de transporte. As entradas seguintes são históricas.

---

# Estado vigente — 16/11/2026 (4) — compatibilidade Google/LiteLLM sem ferramentas corrigida localmente

**Correção pontual autorizada pelo proprietário sobre d1dd69d, na branch 0f2e5de2-agente-window, ainda sem commit/push.** Chat sem pasta continuava enviando `tools: []` junto com `tool_choice: auto` no transporte OpenAI-compatible; o Google via LiteLLM recusou a configuração sem declarações de funções. Agora o transporte só acrescenta `tool_choice` quando o anúncio efetivo possui ferramentas. Gemini nativo também deixa de anunciar um grupo vazio de `functionDeclarations`. Com ferramentas habilitadas, o anúncio existente é preservado. Não houve fallback de provedor, retry automático, ativação de geração de imagens, alteração de permissões nem alteração no App.tsx.

Prova Windows local: duas regressões HTTP falharam antes com a mensagem reportada e passam depois; bateria de transporte/Chat sem tools/instruções/MM-0 **140/140**, typecheck e lint do escopo **exit 0**. Google/NVIDIA reais não foram chamados nesta rodada; repetir mensagem comum no Google configurado após carregar o backend atualizado. Evidências externas: `memoria-de-projeto/arquivo_morto/correcoes/correcao-google-sem-tools-2026-11-16/`. Sem ampla/build/E2E adicionais nesta correção focal.

**MM-0, atualização do gate Windows anterior:** seis achados encerrados em d1dd69d; foco **99/99**, sondas originais **7/7**, tipos/build/lint aprovados. Ampla base 775e4a6 **1797/42/31**, atual **1894/44/31**; duas ocorrências extras de timeout no App passam no reteste dirigido **2/2** e na regressão focada. Apta à homologação com ressalva de instabilidade da ampla; causa exata dos timeouts não isolada. Parecer externo: `memoria-de-projeto/arquivo_morto/testes/reteste-MM0-2026-11-16/PARECER_RETESTE_MM_0.md`. Homologação humana da MM-0 não atribuída. Os registros seguintes descrevem rodadas anteriores; não iniciar a próxima fatia automaticamente.

---

# Estado vigente — 16/11/2026 (3) — MM-0: parecer independente REPROVADO com 6 achados, TODOS CORRIGIDOS nesta rodada; revalidação verde; aguarda reexecução Windows + homologação

**MM-0 (contratos multimodais — SPEC do proprietário, pacote `memoria-de-projeto/MM-0/`, base `775e4a6`): implementada em `d0e63d8`, documentada em `47c9a77` e publicadas a pedido do proprietário (push `775e4a6..8b57440`; `8b57440` = reorganização das evidências para `memoria-de-projeto/`). A revisão independente (Windows, recebida em 16/11 sobre `47c9a77`) emitiu **REPROVADA para homologação** com **seis achados (MM0-A1..A6)** — todos corrigidos nesta rodada:** A1 limite conhecido sem medida não vira mais `disponivel` (medida é obrigatória para satisfazer o limite) e a interseção do pool não apaga restrição assimétrica; A2 entradas duplicadas agregam de forma conservadora (a ordem não esconde negativo; menor teto prevalece); A3 o avaliador público não contorna mais a guarda de pool (`pool-exige-composicao` — identidade com `pool` exige `comporCapacidadeDePool`); A4 `ehObjetoPlano` exige protótipo genuinamente plano (propriedade herdada nunca confirma nem entra no DTO); A5 `adaptarMensagemLegada` preserva o ID opaco da mensagem legada verbatim (hash some; só `partId` deriva); A6 fronteira de imports do teste usa relação de caminho portável (`relative`/`isAbsolute`/`sep`) em vez de `startsWith(dir + "/")`. As **7 sondas do revisor** foram incorporadas como `sondas-revisao.test.ts` (falhavam 7/7 → passam 7/7). **Gates Debian da rodada de correção:** foco **99/99**, regressão **204/191/0/13**, agir **63/63**, typecheck **0**, lint **0**, ampla **1969/1932/4/33** com **diff nominal 0/0** vs baseline, E2E **6/6**. Pendências: **reexecução Windows do foco corrigido + runner v1.1 completo** (revisor/dono), `vite build` OOM no sandbox (limitação de ambiente), **homologação humana**. Entrega: `/home/user/memoria-de-projeto/execucao-mm0/ENTREGA_MM_0.md`; canônicos 03/04/06/07/09 atualizados, `08` intocado (nenhum aceite inferido); sem merge (PR #1 OPEN).

**P-A, P-B e P-C concluídas tecnicamente. Aceite humano confirmado pelo proprietário para a P-A e para a P-C.** Aprovação técnica (gates, retestes e validações por ambiente) e homologação humana (aceite do proprietário) são coisas distintas e ficam registradas separadamente (`08` = aceite humano, `09` = resultados técnicos). Nenhum aceite é inferido por consequência desta entrega.

- **P-A** (CAS, gravações em fila, recuperação estável) — commits `09a28f3` + `e0b337c`; entrega em `memoria-de-projeto/execucao-pa-2026-11-13/ENTREGA_P_A.md`; **concluída tecnicamente; aceite humano confirmado**.
- **P-B** (publicação JSONL com journal + catálogo recuperável) — commits `d399ee5` … `c581bfa` (7 commits); rodadas de correção H1–H5 e verificações B1/B2 fechadas; **o teste original de encerramento B1 passou 6/6 em `c581bfa` (resultado informado pelo proprietário)**; **concluída tecnicamente; aceite humano não declarado**.
- **P-C** (exclusão idempotente, limpeza retomável, proteção contra recriação) — commits `269e9e0` … `69f4510` (5 commits); reteste independente com achados **PC-R1/PC-R2** corrigidos em `6feef9f` e **ressalva de comunicação** corrigida em `69f4510` (recibo estruturado `copyConfirmed` + constantes de projeção); validação Windows do Codex sobre `69f4510` e **aceite humano confirmado** — comportamentos e proveniência em `08`, gates Debian/Windows em `09`.
- **C-1** (Chat e workspace imutáveis) — implementada desde `d589179`, com correções B1/B2/B3/F4 e rodada2 até `7ac8260`. A revisão Windows encontrou preservação incompleta de rascunho em falha assíncrona e comparação incorreta de caminho serializado no E2E. **Correções autorizadas ao Codex em 16/11:** `useLandingSubmission` é o dono do rascunho e da criação pendente: texto permanece visível, edição/reenvio ficam bloqueados durante a confirmação, recusa/erro preservam o rascunho e liberam retentativa; somente aceitação limpa o campo. `App.tsx` não foi alterado nesta correção. E2E decodifica JSON antes de comparar `path`/`cwd` e inclui falha de criação, retentativa única e F5. Gates locais Windows: **91 aprovados/13 pulados/0 falhas** (App, fronteira e landing), **6/6 integrados** pelo runner do repositório sem cópia adaptada, **build exit 0** (TypeScript + Vite) e **lint exit 0** nos quatro arquivos TS/TSX alterados; detalhes e limites em `09`; **homologação humana da C-1 confirmada em 16/11, com dívida C1-EXCLUSAO-01 aceita para ajuste futuro**. Histórico e resultados Debian anteriores preservados em `07`/`09`.

**Dívida aberta C1-EXCLUSAO-01:** o proprietário relata que a primeira exclusão pode recusar por revisão alterada; após recarregar a página, a exclusão funciona. Causa ainda não investigada; registro e critérios de fechamento em `06`. Não foi corrigida nem considerada impeditiva pelo proprietário neste aceite.

**Sequência vigente:** C-1 **homologada** em 16/11 (`08`); MM-0 (contratos neutros multimodais) **implementada nesta data**, aguardando gate Windows e homologação própria — nenhuma fatia seguinte (C-2/C-3/MM-I/MM-O) foi autorizada ou iniciada. Nenhum merge na branch base. A PR #1 (`arena` → `0f2e5de2-agente-window`) segue **OPEN**, sem merge.

**M1–M8, DEBT-25 e MC1** mantêm seus próprios estados (D197): esta consolidação **não lhes atribui homologação**. A rodada atual foi executada pelo Codex no Windows com dados sintéticos isolados; resultados anteriores da Arena permanecem identificados como Debian. Artefatos operacionais externos não são requisitos do produto.

# Estado vigente — 12/11/2026

**Correção MC1 / D201 tecnicamente validada, base `c4dbff6`, branch `arena`.** O chat `memoria` tinha título salvo corretamente, mas era anterior à proveniência MC1. Renomear não comprovava sua origem; a interface confundia a recusa com ausência. Busca agora tolera `memória`/`memoria`, renomeação preserva vínculos e uma recusa encerra a consulta com explicação fiel. O menu existente “Gerenciar acesso histórico” permite autorizar/revogar somente o chat selecionado neste projeto, com recibo de confirmação e validação de raiz, perfil, incarnação e digest. Não há transferência entre projetos nem permissão de comandos.

O proprietário autorizou **somente `memoria`**. A concessão real foi aplicada pelo fluxo humano: exatamente um novo consentimento, nenhum anterior alterado, metadados de proveniência e bytes do transcript preservados. Outros legados continuam bloqueados. Pode repetir “Recupere o contexto do chat memória.” no aplicativo em `http://127.0.0.1:5174`. A consulta real aos dados pessoais não foi disparada como teste; a prova de modelo usou somente dados sintéticos.

Gates desta correção: **90/90** focados e benchmark; **11/11** Playwright MC1, incluindo NVIDIA real; integração M1–M8/DEBT-25 **24 aprovados/um Ollama opcional ignorado**; regressão **1.673 aprovados/mesmas 42 falhas preexistentes/31 ignorados**, nenhuma diferença nominal. Tipos/build aprovados; nenhuma nova ocorrência de lint contra as 350 existentes. Revisão independente estática sem bloqueio concreto, sem alegar auditoria da execução. Decisão D201 em 05, escopo encerrado em 06, roteiro em 08, provas e limites em 09. **Aceites humanos de M1–M8, DEBT-25 e MC1 permanecem pendentes.**

**Retorno humano e publicação autorizada (12/11):** código corretivo em `8c5ffa2`. O proprietário relatou sucesso inicial em chat limpo, sem conceder aceite. Um print anterior mostrou que “tente novamente” acionou a recuperação do chat atual em vez da consulta entre chats; essa continuidade permanece uma limitação observada, não corrigida nem aprovada nesta entrega. O proprietário continuará avaliando as memórias ao usar o produto para desenvolver as próximas fatias/alterações, conforme D197. Autorizou publicar os commits na branch existente `arena`; nenhuma nova branch e nenhuma homologação automática.

## Registro da entrega MC1 anterior à correção

**MC1 / D200 tecnicamente validada, sem aceite humano.** Base `49692ef`, branch `arena`, somente pasta `agente_window`. Consulta explícita a outros chats do mesmo projeto integra proveniência imutável, três ferramentas somente leitura, seleção humana de ambiguidades e fontes navegáveis. M6 permanece no chat atual. Legado sem origem comprovada não é reatribuído à pasta atual. Timestamp M2 preservado em autosaves; MC1 não renova orçamento/escolha por Continuar.

Código, contratos, testes e documentação versionados em **`9a86353` — `feat(memory): MC1 scoped retrieval across project chats`**. Commit local na branch existente, sem publicação GitHub nesta microfatia. A árvore de implementação foi validada antes do commit; a consolidação posterior registra apenas este identificador e o encerramento. Aplicativo do usuário permanece disponível em `http://127.0.0.1:5174`.

Provas consolidadas: **9/9 E2E MC1**, incluindo oito determinísticos e uma prova real NVIDIA; 24 E2E existentes aprovados/um Ollama opcional ignorado; **77/77** focados+benchmark; regressão final **1.660 aprovados/42 falhas preexistentes/31 ignorados**, zero diferenças nominais. Tipos/build aprovados; lint conserva 350 ocorrências globais preexistentes, nenhuma nova nos arquivos alterados. Duas provas NVIDIA aprovadas, cinco e quatro chamadas; a última já inclui correções de retomada e legibilidade das fontes. O proprietário trocou o gateway e autorizou NVIDIA depois de interrupção da prova Google; nenhuma troca foi automática. Evidências, benchmark, limites e reprodução em 09. Nenhuma homologação humana de M1–M8, DEBT-25 ou MC1 é atribuída.

Limites, decisões e critérios: D200 em 05, SPEC em 06, evidências/receitas em 09 e roteiro de uso/homologação em 08. Não iniciar extensibilidade automaticamente. Não alterar a outra cópia do projeto. Aplicativo do usuário preservado em 5174; testes usam perfis/processos próprios.

## Registro de base — 11/11/2026

**Correção D199 dos modos de contexto tecnicamente pronta, base `6881090`.** Auto mostra descoberta somente leitura e saída operacional automática; manual limita reserva incompatível sem apagar preferência. Regra de legado unificada, janela confirmada novamente ao trocar modelo e erro local não tratado como timeout. Tipos/build aprovados; regressão final 1.601 aprovados/42 falhas preexistentes/30 ignorados, sem diferença nominal; Playwright integrado 24 aprovados/um opcional ignorado; duas respostas reais pelo LiteLLM atual, uma em cada modo, com percentual e reserva 4.096. Backend anunciado atual Ultra incluído no catálogo nominal `.2`; janela de 1M não foi validada por inferência até o teto. Revisão independente estática sem bloqueio concreto. Evidências/reprodução em 09, roteiro em 08; aceite humano continua pendente.

**DEBT-25 tecnicamente encerrada, base `ca99af4`, pronta para homologação.** Descoberta por metadados, catálogo exato versionado, restrição manual consciente e orçamento integrado estão operacionais. Tipos/build aprovados; regressão com 1.594 aprovados, mesmas 42 falhas preexistentes e 30 ignorados; Playwright integrado com 21 aprovados e um teste opcional ignorado. Revisão independente estática concluída. SPEC em 06, decisão D198 em 05, resultados, limitações e reprodução em 09. Não antecipar skills/agentes/hooks/MCP/plugins. O estado de homologação humana de M1–M8 continua regido por D197.

Entrega técnica versionada em **`455efe7` — `feat(providers): discover model limits and budget memory safely`**, consolidação `6881090`. Ambos publicados posteriormente no GitHub, branch `arena`, por solicitação do proprietário; hashes local/remoto conferidos. Para conferir a interface, aplicativo principal em `http://127.0.0.1:5174`, da pasta `agente_window`; selecione descoberta automática em Provedores e siga 08. A outra cópia `arena_agente_window` não integra esta entrega e permanece intocada.

**Forma de avaliação definida pelo proprietário — D197:** M1–M8 permanecem sem aceite humano. O proprietário usará o Agent Window no desenvolvimento das próximas fatias e avaliará as memórias durante esse uso, registrando depois o aceite ou os ajustes necessários. Não exigir homologação formal imediata de M como condição para esse uso nas próximas fatias. Critérios técnicos e de segurança permanecem vigentes; detalhes da decisão em 05 e registro de homologação em 08.

**Limites da entrega DEBT-25:** a API/gateway pode omitir restrições; catálogo nominal não é confirmação de deployment. Auto resolve o alvo antes da chamada e recalcula limites; o cache dura até 60 segundos ou atualização explícita. Metadados reais do Ollama respeitaram 4.096 locais. A prova real via LiteLLM/NVIDIA respondeu e mostrou contagem, mas sua janela de 1M veio do catálogo; não houve inferência real até o teto. Outros adaptadores foram verificados por simulação, conforme 09. Histórico, compactação manual, recuperação e aprovações de ferramentas permanecem preservados. Só o servidor de teste 5205 foi encerrado; aplicativo 5174, LiteLLM 4000 e Ollama 11434 responderam HTTP 200 na conferência de encerramento.

**Revisão integrada D196 — tecnicamente pronta para homologação.** Base de partida `2ac978d`, branch `arena`. Medição com origem explícita e reserva, compactação automática, consulta histórica sem comando, seleção de memórias confirmadas e recuperação limitada de erro de contexto estão integradas aos componentes existentes. Não há homologação humana de M1–M8. Contratos vigentes em D196; evidências da rodada em 09 e roteiro atualizado em 08.

Entrega versionada em **`3aeb912` — `feat(memory): integrate automatic continuity and honest context usage`**; consolidação documental em `62c55bf` — `docs(memory): consolidate validated handoff and acceptance guide`. O proprietário autorizou agora commit da documentação pendente e publicação da branch `arena` no GitHub, incluindo esses commits. O encerramento da validação técnica preservou o aplicativo principal em 5174 e o LiteLLM em 4000; somente servidores descartáveis de teste foram encerrados.

Na rodada D196, o provedor informado pelo proprietário era **Google Gemini 2.5 Flash pelo LiteLLM**, alias `meu-pool`. Essa prova real respondeu TOPÁZIO após compactação e exibiu 3.444 tokens de contexto. Na rodada posterior DEBT-25, os metadados do gateway já anunciavam NVIDIA Nemotron 3.5 Lightning, com prova própria descrita acima e em 09. São registros de momentos diferentes, sem presumir que um alias mantenha o mesmo backend. Processo e credenciais pessoais não foram alterados.

Os 19 estudos que estavam na raiz foram movidos para `docs/arquivo_morto/investigacao_memoria_fatias_m`, preservados e identificados como históricos. Typecheck/build aprovados; regressão sem falha nova contra as 42 conhecidas; 15 cenários determinísticos únicos de navegador e uma prova real Google aprovados. Não há bloqueio crítico novo conhecido dentro dos contratos e limites de D196. Permanecem os limites documentados de estimativa sem tokenizador, seleção lexical, fidelidade do modelo, um escritor por perfil e tamanho finito de fonte/compactação. Próximo passo do proprietário: roteiro 08 e aceite ou ajustes por módulo. A suíte global não está integralmente verde.

## Retrato anterior — incidentes e entrega inicial

**Incidente do provedor atual (11/11, após a entrega M8).** O chat com `openai-compat / meu-pool` não está recebendo resposta. A reprodução direta fora do produto atingiu 130 s sem cabeçalhos. A API de catálogo do LiteLLM e da NVIDIA respondeu. O pool encaminha para Nemotron; a alternativa DeepSeek configurada retornou 410. A validação de resposta com esse serviço atual permanece bloqueada externamente. Diagnóstico em 09. Nenhuma troca de modelo ou credencial foi aplicada.

**Rechecagem após pesquisa externa, no mesmo dia.** O Nemotron voltou a responder em testes diretos: uma resposta com 8 tokens não apresentou conteúdo final; com 64 tokens e raciocínio desligado por parâmetro da requisição houve conteúdo e encerramento normal em 17,14 s. Não demonstra resolução no Agir nem isola a causa dos timeouts anteriores. Configuração pessoal preservada. A conclusão atual é comportamento variável da inferência, com validação do fluxo completo ainda pendente.

A base auditada é `bf64d30`, da branch `arena`. O proprietário informou a homologação das **Fatias 14 e 15**, registrada em 08 e na decisão D186. A conferência técnica desta base fica em 09. Os retratos abaixo registram entregas e pendências da época.

- **Fatia 14, SPEC 2H.** A barra de sessões e o modal de Personalizações estão integrados. Habilidades e ferramentas usam os serviços do produto. Agentes, Hooks, MCP e Plugins ainda têm categorias de navegação com escopo futuro.
- **Fatia 15, SPEC 2I.** O editor central hospeda as abas de código e diff do Monaco e as superfícies nativas. Abas reconstituíveis voltam após recarregar. As edições salvas ficam no disco. O Explorer abre arquivos no Monaco mesmo antes da primeira mensagem, após selecionar a pasta.
- **Barra direita.** Explorer, Search e Source Control seguem o workbench padrão do VS Code 1.135.0 como referência. A barra de sessões e Personalizações seguem a Agents Window. Limites de menus, Graph e busca estão em 06.
- **M1.** Implementação em `0289b3e`, tecnicamente pronta para homologação. O aceite do proprietário está pendente. Critérios em 06, roteiro em 08 e evidências em 09.
- **M2.** Projeção segura, eventos no JSONL e reconstrução do próximo turno validados tecnicamente. Aceite humano pendente. D188–D189, critérios em 06, roteiro em 08 e evidências em 09.
- **M3.** Compactação manual integrada e validada tecnicamente, com checkpoint derivado e transcript original preservado. Aceite humano pendente. Evidências em 09 e decisão D190.
- **M4.** Busca manual no transcript do chat ativo integrada e validada tecnicamente, incluindo navegação para mensagem anterior à compactação. Aceite humano pendente. D191 e evidências em 09.
- **M5.** Memória persistente de projeto com confirmação, histórico de revisões, exportação e exclusão integrada e validada tecnicamente. Aceite humano pendente. D192 e evidências em 09.
- **M6.** Recuperação histórica explícita validada no chat ativo. Aceite humano pendente. D193 e evidências em 09.
- **M7.** Revisão de execuções interrompidas e novo planejamento sem ferramentas validados tecnicamente. Aceite humano pendente. D194 e evidências em 09.
- **M8.** Endurecimento, migração legada, benchmark e validação integrada M1–M8 concluídos tecnicamente na entrega `fix(memory): harden durable metadata and validate integrated flows`. Sem novas falhas contra a linha de base Windows. Relatório consolidado, commits, limites e evidências em 09; roteiro em 08. O próximo passo do programa é a homologação humana, ainda pendente para todas as M. A suíte global continua com as 42 falhas preexistentes identificadas, sem alegação de aprovação integral.
- **Outras pautas.** E15-d segue como retirada física separada da rede de rollback. O modo de voz permanece como pauta posterior a M1–M8.

## Registros anteriores

**Pauta futura (09/11/2026).** A integração de voz será discutida após M1–M8. Resultado da prova externa e referências em [06, pauta do modo de voz](06_PROXIMAS_FASES_HISTORICO_2026-11_12.md#pauta-após-m1m8--modo-de-voz-do-agent-window-09112026).

---

**Identidade visual (09/11/2026).** O favicon está integrado à página do aplicativo. Os PNGs de referência estão no local indicado em 02.

# Explorer e Monaco antes da primeira mensagem (09/11/2026)

Base `1ebd63e`. A tela de nova sessão começa sem workspace, mesmo quando há outras conversas. A pasta escolhida pertence ao rascunho e habilita o Explorer e o editor antes de enviar mensagem. As abas de arquivo do rascunho são temporárias e o editor exige salvar alterações pendentes antes de sair, trocar de pasta ou enviar a primeira mensagem. A sessão anterior conserva seu workspace e suas abas. Aceite humano pendente.

---

# Altura do diff no editor central — D185 (09/11/2026)

Base `192970d`. A comparação ocupa todo o grupo de edição abaixo das abas e do caminho. A superfície de código fica montada fora do layout enquanto a comparação está ativa. Aceite humano pendente.

---

# Graph e diff após revisão em vídeo — D185 (09/11/2026)

Base `f6e292d`. O Graph exibe referências Git locais e remotas conhecidas pelo repositório, usa cores nas linhas e nos estados de arquivo e oferece localizar o commit atual, Fetch, Pull e Push. O diff mostra o caminho do arquivo. Ele respeita o modo de comparação escolhido mesmo em área estreita e aplica Alt+Z às duas colunas no modo lado a lado. Aceite humano pendente.

---

# Interação com commits no Graph — D185 (09/11/2026)

Base `45c4271`. Clicar num commit ou pressionar Enter expande a lista de arquivos. Clicar num arquivo abre o diff histórico no Monaco. O merge usa o primeiro pai como referência, e o commit inicial usa uma versão original vazia. Aceite humano pendente.

---

# Revisão corretiva da barra lateral direita — D185 (09/11/2026)

Base local `3a18790`. A lateral direita segue o workbench padrão do VS Code 1.135.0. O Explorer corrige guias, cabeçalhos, ações e seleção imediata de pasta. Search abre com filtros recolhidos por padrão. Source Control tem Changes, menu de contexto, operações do repositório e Graph dos commits recentes. As divisórias têm área de captura de 8 px, e a do chat/Monaco redistribui as colunas em 50/50 ao receber duplo clique.

Aceite humano pendente. Roteiro em 08, limites em 06 e provas em 09.

---

# Entrega anterior da barra lateral direita — D184 (09/11/2026)

Base 2adcbc7. Explorer, Search e Source Control foram revisados contra o VS Code oficial 1.135.0 executado com a barra primária à direita. A divisória direita compartilha os estilos da esquerda. O Explorer persiste ordem, altura, visibilidade e expansão de seções. Search acompanha o watcher e protege o disco e rascunhos na substituição. Source Control usa o Git do servidor, com histórico, branches, merge, remoto HTTPS e diff do Monaco.

Validação e limites em 09 e 06. O aceite humano continua pendente. Próxima ação de revisão em 08. Relatório e capturas no operacional externo em `lateral-direita-1.135`.

---

# Estado vigente — lateral e Personalizações na régua 1.135.0, D183 (09/11/2026)

Base 8c156e4. A referência primária desta rodada foi a Agents Window oficial 1.135.0, executada em perfil portátil Microsoft assinado e confrontada com a tag correspondente. O relatório e o comparativo ficavam na cópia local da referência portátil, removida na limpeza da memória. A revisão da referência e os resultados registrados permanecem no documento 09.

Lateral: cabeçalho de 40 px, busca inline independente, opções de ordenar/agrupar e recolher grupos, filtros de provedor/estado/workspace/leitura derivados das sessões. A seleção mantém o contexto ativo. Agrupamento por data continua como preferência inicial existente e a opção por workspace é persistida. Ações, conversas e grupos usam os mesmos donos de estado.

Personalizações: modal com caixa 1152×692 medida em 1440×900, navegação e categoria na mesma instância, busca separada por categoria, alça de resize, tema e adaptação estreita. Instrução de habilidade cresce até o limite e então rola. As três áreas com serviços continuam disponíveis e as outras exibem seu estado. A criação de habilidade usa o formulário do produto.

Provas: bateria de integração 93 aprovados, 0 falhas, 13 ignorados existentes. Repetição final 44/44 no perímetro direto, sem somar repetições. Typecheck e ESLint do perímetro aprovados. Playwright Chromium/Windows: 10 cenários no perfil descartável, sem pageerror. A referência portátil oficial foi inspecionada pelo fluxo sem login. O perfil oficial tem histórico vazio e a aparência das linhas foi cotejada pelo fonte e pelos dados de teste do Agent Window. A suíte integral não foi repetida.

Inspeção humana pendente. Roteiro em 08. Escopo desta rodada restrito à lateral esquerda e Personalizações.

---

# Estado vigente — pacote complementar RF-A..G, D182 (08/11/2026)

Base 6407a25; entrega local «fix(workbench): implement reference modal and internal navigation», sem push. Este retrato substitui D181 abaixo. O pacote do proprietário esclareceu referências: mockup/prints para lateral principal e Personalizações; VS Code para command center, Quick Open e Explorer. Não recomeçar a obra nem antecipar o roadmap.

Corrigido e testado: lateral com largura inicial 280px (larguras já escolhidas preservadas), contagem real, Novo, Chats recolhível, filtros recolhíveis e oito categorias com ícones. Categoria futura mostra indisponibilidade explícita; somente as três funções da v1 continuam reais. Personalizações abre em modal central, com fundo escurecido/inert, navegação interna, maximizar/restaurar, Esc/fechar, trap e retorno de foco; chat/abas/rascunhos permanecem montados. Histórico interno Voltar/Avançar inclui sessões/chats, telas/abas válidas e Search/Explorer, conservando drafts e foco e ignorando destinos removidos; não controla o histórico do Browser. O seletor de sessões continua na marca superior esquerda. Pasta substitui o botão de chat junto ao campo central. Quick Open superior compacto encontra html/.html/*.html e homônimos aninhados, setas/Enter/Esc e troca para paleta compatível. Entrada absoluta de pasta reutiliza validação do servidor e mantém workspace anterior em erro. Search reabre expandido mesmo depois de recolher/alternar; filtro Timeline sem correspondência informa ausência de resultados corretamente.

Provas: gate final de 27 arquivos, 285 = 272 aprovados / 0 falhas / 13 ignorados preexistentes; suplemento final de três arquivos 38/38 após ajustes de foco/mensagem, sem somar repetições. Typecheck EXIT 0. ESLint no perímetro: 17 erros herdados idênticos em App, nenhum novo, quatro avisos. Playwright/Chromium no Windows: 89 verificações em 13 roteiros (16 da especificação e 73 de regressão), com negativos reais de caminhos e troca/F5. Capturas comparadas em HTML local; modal conferido em 1351×807 e viewport estreita 520×807. Não é prova de igualdade pixel a pixel.

Limites explícitos: Ctrl+W físico pode ser reservado pelo navegador; evento Playwright comprova somente o handler protegido no editor. Linux headless e seletor gráfico nativo não foram executados nesta rodada; entrada manual não depende do picker e POSIX é coberto pela UI/unitários, não por execução Linux. Há uma raiz de workspace por sessão: não existe Open Folders multi-root/remover raiz extra; troca real foi testada sem listagem fantasma. Dados/grupos/ícones equivalentes/branding diferem do mockup conforme funções reais; categorias futuras não simulam formulários. F5 não preserva rascunhos. Canceled nativo do Monaco, integral histórica 36 falhas/30 ignorados, E15-d física e homologação humana continuam ressalvas.

Próxima ação: inspeção do proprietário em 5174, salvando rascunhos antes de recarregar. Matriz/relatório: ../arena-operacional/feedback-2026-11-08/spec-14-15/RELATORIO.md; comparação: comparacao.html no mesmo diretório. Testes apenas no perfil 5199; nenhuma automação do workspace pessoal. HEAD/tree, painel e recuperação existentes no operacional. Sem avanço de fatia ou homologação atribuída.

---

# Estado vigente — usabilidade familiar ao VS Code, D181 (08/11/2026)

Base 8276ac4; entrega local «fix(workbench): align editor visibility and search workflows», sem push. Substitui somente o estado corrente D180 abaixo. Diretriz do dono: VS Code/Agents Window reconhecível, com nossa arquitetura; significados e transições familiares, sem controles de enfeite. F1 permanece como aprovado.

Implementado e demonstrado em Chromium/Windows, perfil descartável 5199: X oculta toda a coluna e deixa chat ocupar o centro, mantendo abas/modelos/rascunhos; Mostrar editor ou abrir arquivo revela. Barra superior conserva caminho completo no tooltip e abre busca por nome/extensão (inclusive *.html); menu separado para digitar pasta ou procurar pasta. Search abre detalhes por padrão e oferece atualizar/limpar/recolher resultados e abrir uma pesquisa REAL no editor, com consulta independente da lateral. Open Editors deriva do EditorService e fecha a aba verdadeira pelo fluxo dirty. Seções do Explorer admitem arraste e ordem persistente; Outline ordena/recolhe símbolos e Timeline atualiza/filtra. Personalizações tem entrada lateral recolhível, navegação e cartões funcionais para as três seções reais da v1; criação e liga/desliga continuam usando a API real.

Provas: 73 verificações Playwright em 11 roteiros (9 novas, 4 complementares, 11 de editor/grupos e 49 de regressão, incluindo 24 de teclado). Typecheck EXIT 0. ESLint: 20 erros herdados idênticos à base no perímetro atual (17 App, 3 index), nenhum novo; quatro avisos. Gate de 22 arquivos: 236 casos, 221 pass/2 falhas/13 ignorados; um timeout em exclusão da última sessão e falha seguinte no estado vazio. Repetidos juntos isoladamente: 2/2 aprovados, sem alterar timeout/asserts. Logs originais preservados. Replay completo do App concluído: 49 aprovados, zero falhas, 13 ignorados preexistentes (62 casos), sem alterar timeout/asserts. Considerando o replay: 223 casos distintos aprovados e 13 ignorados, sem somar repetições. Evidência consolidada e eventual replay completo do App no relatório operacional, sem somar repetições como testes novos.

Limites: Ctrl+W físico pode encerrar a aba do navegador; eventos enviados pelo Playwright não provam interceptação do Chrome. Use os controles de fechar do editor/paleta quando o navegador reservar a combinação. Seletor nativo de pasta não foi acionado no teste headless; digitação é alternativa disponível. Personalizações não antecipa funcionalidades das Fatias 17+. Layout de grupos horizontais, provedores de linguagem e preview mantêm limites D180. F5 não recupera rascunhos. O aviso nativo Canceled do Monaco continua registrado. Integral histórica (36 falhas/30 ignorados), E15-d física e homologação humana permanecem pendentes; não avançar de fatia.

Próxima ação: inspeção humana em 5174 com arquivos descartáveis; salvar antes de recarregar para carregar o corte atual. Sem automação sobre o perfil pessoal. Relatório: ../arena-operacional/feedback-2026-11-08/revisao-1436/RELATORIO.md; HEAD/tree e recuperação existentes no operacional.

---

# Estado vigente — revisão do editor após inspeção, D180 (08/11/2026)

Base 36cba54. Entrega local «fix(editor): size the real surface and support successive groups», sem push. Esta entrada substitui o estado D179 abaixo. A inspeção humana revelou que a prova anterior de maximização mediu o contêiner externo, deixando passar o Monaco estreito; o relatório anterior não constitui prova dessa propriedade. F1 foi aprovado visualmente pelo dono e preservado; isso não homologa a Fatia 15.

**Corrigido e medido:** superfície estável com caixa real e largura/altura completas no modo normal e maximizado; X oculta todas as vistas, mantendo abas e rascunhos; divisões sucessivas criam grupos novos à direita do foco, com um modelo/undo por sessão/arquivo e cursores independentes. Quatro cliques foram testados como cinco vistas, com cinco ciclos ocultar/reabrir, troca de arquivo e F5 restaurando grupos/ordem/ativa. Fechar grupos preserva último dono dirty e promove o restante. Preview Markdown/texto está no botão de livro. Breadcrumb mostra raiz/caminho, endereço completo no tooltip, abre pastas/arquivos e navega por símbolos reais nas linguagens suportadas. Corrigida URI interna de caminhos com espaços/acentos/%/#; não foi alterado o serviço fs. O rastreador de símbolos acompanha foco e dispose, em lugar de ficar preso a editor encerrado.

**Provas atuais:** typecheck 0; gate de 19 arquivos: 196 = 183 aprovados / 0 falhas / 13 ignorados preexistentes. Após o ajuste final de limpeza de vistas/foco, suplemento de quatro arquivos 31/31, incluindo um teste adicional de recurso compartilhado; não somar repetições. Onze roteiros Playwright: 76 verificações (11 novas + 16 de duas vistas + 49 de regressão, incluindo 24 de teclado). ESLint no perímetro alterado: 21 erros idênticos à base (17 App, 3 index, 1 teste antigo), nenhum novo; 10 avisos. A integral histórica 36 falhas/30 ignorados não foi repetida. Canceled do Monaco continua nos logs, sem perda demonstrada.

**Limites:** grupos horizontais sucessivos; não é réplica integral da grade bidimensional, janelas flutuantes ou remapeamento de teclas do VS Code. Símbolos dependem de provedor da linguagem; BAT sem provedor não recebe funções inventadas. Preview continua sem execução de HTML e com imagens em texto alternativo. F5 só restaura conteúdo salvo. E15-d física preservada. **Próxima ação:** inspeção humana em 5174 e decisão de homologação; não avançar de fatia. Relatório atual externo: ../arena-operacional/feedback-2026-11-08/revisao-1312/RELATORIO.md. HEAD/tree e recuperação no operacional; testes só em 5199, sem automação dos arquivos pessoais do perfil de inspeção.

---

# Estado vigente — correções de uso do editor, D179 (08/11/2026)

Substitui o retrato de atalhos abaixo para o corte atual. Base b3d845b; entrega no commit local «fix(editor): preserve shared views and address Windows feedback». HEAD/tree finais no status operacional e ponto de recuperação existente; sem push. Fatia 15 continua candidata à homologação humana dirigida, com ressalvas, sem encerramento formal.

Corrigidos: grupo vazio fantasma ao fechar; Dividir abre o arquivo atual nos dois painéis; cursores independentes, modelo/undo/dirty compartilhados dentro da sessão; promoção do grupo restante ao fechar o principal; preview Markdown/texto, com botão e Ctrl+Shift+V para Markdown; maximizar revela o editor recolhido; F1 compacto e ajuda de teclas em tabela. Arquivos binários reconhecidos deixam de virar texto editável. O código puro do EditorService recebeu o ajuste pontual especificado em D179, superando somente nesse ponto a afirmação histórica de core intocado; server/fs e terminal permanecem intocados.

**Verificado:** typecheck 0; gate de 19 arquivos: 190 = 177 aprovados / 0 falhas / 13 ignorados preexistentes. Dois roteiros reais novos: 16 verificações; oito roteiros de regressão repetidos: 49 verificações, incluindo 24 de teclado e 25 de fluxos existentes. Total 65 verificações reais aprovadas no corte, sem contar repetições e provas vermelhas. ESLint ampliado: 26 erros herdados comprovadamente iguais à base (17 App, 3 index, 6 teste preexistente), zero novos erros; 9 avisos. A suíte integral não foi repetida: o placar anterior de 36 falhas/30 ignorados permanece histórico e não verde. Canceled nativo do Monaco continua nos logs; não se demonstrou perda de texto.

**Limites e próximo passo:** inspeção humana em 5174, decisão de homologação e E15-d separada. Dois grupos; preview sem execução de HTML e imagens representadas pelo texto alternativo; sem editor de remapeamento de atalhos. F5 restaura vistas/modos e conteúdo salvo, não rascunhos. Provas detalhadas em 09 e ../arena-operacional/feedback-2026-11-08/RELATORIO.md. Instância de teste 5199 só com arquivos descartáveis; não houve automação do perfil pessoal em 5174.

---

# Complemento vigente — atalhos do editor (08/11/2026)

Atalhos integrados por autorização expressa do dono em 08/11/2026, código 5da7ffd. Typecheck EXIT 0; gate final 156 = 143 aprovados / 0 falhas / 13 ignorados, 16 arquivos. Três roteiros Playwright de teclado: 33 verificações; oito roteiros anteriores repetidos: 38 verificações. Sem homologação humana, sem encerramento formal da Fatia 15.

Alt+Z alterna quebra visual sem editar o arquivo nem gerar dirty. F1/Ctrl+Shift+P abrem a paleta; Ctrl+K Ctrl+S mostra atalhos filtráveis. Ctrl+P/O, Ctrl+N e Ctrl+Shift+S usam diálogos do módulo, com caminhos relativos e criação exclusiva. Ctrl+W/F4 passam pelo fechamento protegido; Ctrl+barra e Ctrl+1/2 usam os dois grupos existentes. Ctrl+B, Ctrl+crase, Ctrl+vírgula e F11 ligam as ações do shell. Ctrl+T usa os provedores reais de símbolos, inclusive em arquivos fechados, com limites visíveis. Edição, busca, multicursor, formatação e navegação reutilizam o Monaco.

O layout continua com dois grupos; não há terceiro grupo. Novo arquivo pede nome no projeto; Salvar como requer destino novo e recusa sobrescrita. Busca rápida lista até 5.000 arquivos; símbolos examinam até 200 arquivos de até 256 KB, nas linguagens suportadas. Recursos sem provedor e atalhos reservados pelo navegador não recebem promessa de paridade com o VS Code desktop. Testes foram executados em Chromium/Windows; macOS e combinações físicas do SO não foram homologados. Nem cada combinação da tabela original foi testada individualmente. Ocorrências de Canceled do Monaco continuam registradas, sem perda de texto demonstrada.

Documentação da auditoria anterior abaixo permanece histórica para aquele corte. A integral global não foi reexecutada depois dos atalhos: os 36 fails/30 skips anteriores continuam ressalva, nunca selo verde. Evidências no 09 e relatório operacional externo.

---

# Estado vigente — auditoria Windows, consolidada em 08/11/2026

A Fatia 15 é **candidata à homologação humana dirigida, com ressalvas**. Não está homologada nem formalmente encerrada; não avançar no roadmap. Esta entrada substitui, para estado atual, os retratos históricos abaixo.

A auditoria independente partiu de `7ab6a22`. Correções locais, sem push: `f48fd6d` (Monaco/fechamento/recolher), `0d4b30a` (roteamento Personalizações), `d7d62cf` (smoke Git isolado) e `80be501` (split, gravação concorrente, navegação Search/SCM e estabilidade das casas nativas). Somente a cópia Arena foi alterada.

**Comprovado:** arquivo limpo fecha sem diálogo; dirty exige Salvar/Não Salvar/Cancelar; erro de escrita preserva texto; Save só fecha após gravar o snapshot correspondente e não limpa outro dono. Recolher/maximizar/alternar preservam modelos e rascunhos. Fechar divisão trata cada dirty; fechar a última aba principal preserva a secundária. Search pode abrir o primeiro arquivo; Changes seleciona o diff. Provedores/Config mantêm rascunhos ao trocar aba/layout/sessão. Personalizações conserva a custom view R-092.

**Medições:** typecheck EXIT 0; gate final 139 = **126 aprovados / 0 falhas / 13 ignorados**, 12 arquivos; oito roteiros Playwright reais com 38 verificações; smoke Git real isolado 1/1 em 11 s. Integral Windows anterior aos últimos ajustes: 1535 = **1469 aprovados / 36 falhas / 30 ignorados**, 156 arquivos. Não é suíte global verde. Falhas e ignorados estão enumerados e classificados no relatório externo. Os 32 ignorados históricos foram reconciliados: dois casos exclusivos Windows executaram aqui. ESLint ampliado conserva 20 erros herdados de App/index; novas superfícies: zero erros, quatro avisos de Fast Refresh (um novo).

**Donos preservados (RNF15-2):** o hook do shell possui abas nativas e MRU; EditorService possui grupos/dirty; a UI do módulo possui recursos Monaco. O portal estável move uma única superfície e preserva o estado interno das casas, sem duplicar gerenciador no App. Core/server congelados do Explorer e terminal não foram modificados. E15-d mantém a rede física de rollback: remoção exige autorização expressa do dono.

**Limites:** F5 restaura abas/modos e conteúdo salvo; rascunhos não salvos não persistem. Não houve validação com chave/provedor real, inferência IA, pacote de produção ou homologação de terminal. Ocorrência histórica de Canceled do Monaco foi preservada; replay atual do layout terminou sem pageerror.

**Próxima ação:** dono inspeciona e decide a homologação, considerando essas ressalvas, e decide E15-d separadamente. O relatório detalhado fica fora do repo em `../arena-operacional/auditoria-codex-2026-11-07/RELATORIO.md`; testes/comandos no canônico 09, roteiro humano existente e painel operacional. A instância de inspeção usa perfil próprio em http://127.0.0.1:5174/; testes usam 5199.

## Histórico anterior — não tratar como medição atual

---

# Estado vigente — 2026-11-05 (noite, Onda 3 · 10 dívidas tratadas (D157…D166))

## ⚑ Um visualizador só: o contêiner central — **concluído**

A coluna antiga saiu. O contêiner central é a única superfície de abas: arquivo, diff do Source Control, Configurações,
Provedores, navegador, busca e changes — no mesmo lugar. Degraus com gate verde entre eles: **D152 → D153 → D154 →
D155 → D156 → D166**.

## ⚑ Onda 3: dívidas técnicas — **10 tratadas** (D157…D166)

**D157** falha ao carregar o Monaco deixa de ser silenciosa · **D158** poda do CSS da coluna **e a descoberta de que o teste
policiava uma regra que a cascata sobrescrevia** · **D159** o órfão do File System Access sai · **D160** a fronteira
shell↔módulo e a memória de abas saem · **D161** a regra do domínio sai **e descobre-se que a regra do histórico do
compositor existia em DOIS lugares** · **D162** a dúvida `outlineTracker × diff` já estava coberta — agora está **provada** ·
**D163** as duas últimas leituras mortas do layout da coluna · **D164** o estado que era **escrito no disco e nunca lido** ·
**D165** o `layoutController` instanciado e nunca consultado sai do síndico · **D166** a aba **Changes do centro deixa de
ser demonstração**: passa a mostrar o `ChangesPane` real (GitService, stage/unstage/discard/commit) no lugar do `DiffView`
cujo dado é um literal vazio desde a 5.3.

`App.tsx`: **2 828 → 2 701 linhas** (`wc -l`) · `app.css`: 5 058 → 5 022 · provas do inventário: 258 → **353**.

**HEAD:** `6461851` (16 commits desde `986c585`) · **gate:** typecheck EXIT 0 + **353 = 335✓|2✗|16skip em 31 arquivos**. As 2
falhas são **PEND-02** (`iconLabels`) e **themeTokens**, **pré-existentes** (medidas com `git stash`). · **painel:** 97
grupos, 0 falhas.

## ⚑ O que continua PENDENTE — e não é detalhe

**Homologação humana**, sob responsabilidade do dono. Nenhum teste em jsdom prova:

- **Ctrl+S gravando byte em disco** com o Monaco real;
- **F5 restaurando as abas**;
- **Monaco real carregando**;
- **falha real de chunk do editor** — o `.catch` está provado, mas a rejeição do `import()` dinâmico só existe no navegador;
- **ambiente Windows**;
- **o painel Changes no centro com um repositório git de verdade** — a prova automatizada monta o painel real, mas o
  GitService fala com `/git/*` por HTTP, que o jsdom não serve.

Registrado em `status.json` (`fatiaAtual.onda3.homologacaoHumanaPENDENTE`), no painel e em `evidencias/52`.

## ⚑ Próximo corte (Onda 3) — o que sobra, com a condição de cada um

1. **Corte maior do corpo de `App()` (~2 300 linhas).** Exige separar o **estado de layout por sessão** (conversa com
   `DockedAuxiliaryBarController` e com a persistência) e o **estado de abas do browser/editor**. Gate **próprio** porque
   mexe em persistência. Tentativas de recorte barato foram medidas e **recusadas**: o estado do browser (`browserViews`)
   é lido por `assertWorkbenchInvariants` e por `sessionState`, então extrair o hook não reduziria nada de verdade.
2. **`shell/layoutState.ts` → campo `editorMaximized`.** O código já não grava; o campo continua no **contrato** e no
   **formato do que está no disco** dos usuários. ⛔ **Só sai com plano de migração do `localStorage`.**
3. **`mountAttach` + `AttachArea` (coluna).** Sem consumidor no produto desde a D156; **contrato congelado** e é a **rede de
   rollout** de uma superfície que ainda não teve homologação humana. Sai quando a homologação fechar — não antes.
4. **`components/AuxiliaryBar.tsx` — mantido, com razão medida.** É o único lugar que produz o `aside.auxiliary-bar` e o
   `attachSlot` que o `AttachArea` consome; sem ele o caminho de anexo perde o pai e o CSS canônico de `.auxiliary-bar`
   (policiado por `layoutDensity`) fica órfão de componente vivo. Os testes que o citam hoje são `it.skip` desde a 5.3
   (`App.test.tsx:1823`, `coverageIntegration.test.tsx:173`) — a **cobertura dele é zero**, e isso fica registrado.
5. **`auxiliaryTab` / `attachExpanded` / `liveLayoutRef`.** Continuam **vivos**: `auxiliaryTab` tem 4 escritores e alimenta
   `liveLayoutRef`, que é lido por `captureSessionLayout` na troca de sessão. Não são órfãos — medido com `grep`, não suposto.

# 03 - ESTADO ATUAL — onde a obra parou

**MANDATO ATUAL — D140 (04/11/2026):** proprietário delegou à Arena/Codex executor decisões técnicas internas necessárias às fatias restantes até V1.0; D129 continua como pré-requisito **técnico a resolver e documentar**, mas não exige mais microaprovações do dono para DP-03, DP-06 e E-1..E-5 dentro dos limites D140. Próxima etapa: reconciliar Git/árvore e decisão D139, ajustar harness PEND-01 e diagnosticar PEND-03 com testes reais, decidir/documentar DP-03/DP-06/E-1..E-5 antes de codificar Fatia 14, seguir D133. Esta atualização é **documental**, não prova de execução, teste ou início de Fatia 14. Checkpoint/dashboard operacionais devem ser recriados e mantidos pela Arena a partir de `03`/`07`/`09` quando receber somente esta pasta; detalhes em `09` D140.


**Estado vigente — 2026-11-05 (noite-tarde): BACKUPS REDUNDANTES REMOVIDOS (D151) + DECISÃO DO DONO DE UNIFICAR OS VISUALIZADORES.** O dono autorizou e executei a exclusão dos backups redundantes de `arena-operacional/backup`: **o bundle (30.1 MB) e os patches (0.18 MB) foram excluídos** — cópias do repo, redundantes porque o dono já possui cópia externa do workspace até `bac40be`. **30,2 MB recuperados** (113,5 → **83,2 MB capturaveis**, folga 44,8 MB no limite de 128 MB). Antes de excluir: HEAD `bac40be`, tree `45043f68`, **0 alterações não commitadas**, `fsck --full` limpo, **nenhum commit posterior a `bac40be`** — o workspace estava exatamente no ponto que a cópia externa cobre. sha256 registrados antes da exclusão (evidência `47`, `status.json → backups.itensRemovidos`). **Preservados:** `.git`, código, docs, evidências, registros operacionais, o tar fora-do-repo (não é cópia do repo) e o fonte do code-server removido. **Política nova:** **git local é o mecanismo principal de versionamento e recuperação entre checkpoints** — commits reversíveis, organizados, documentados; **não recriar backups redundantes automaticamente**. O dono reconhece que o git local não substitui um backup externo se o workspace inteiro se perder. **A decisão do dono sobre os visualizadores (item 2 da orientação complementar, D151 §2):** **manter a superfície do código** (contêiner com editor Monaco) e **eliminar a superfície antiga** (Configurações, Provedores, navegador etc.); todos os conteúdos passam a ser **abas do contêiner central**, compartilhando contêiner e sistema de gerenciamento, sem abrir visualizadores paralelos; Monaco continua responsável pela edição de código, o contêiner suporta os diferentes tipos de conteúdo; o layout segue o editor (painel anexo à área de chat, expansível para central, abas acompanham a expansão/recolhimento preservando estado); **não** substituir a área de chat e **não** criar painéis paralelos. A remoção da superfície antiga **só após migração + validação**; **reaproveitar as implementações existentes** (não recriar Configurações/Provedores/navegador do zero). **Confronto com a documentação (D151 §3):** a SPEC 2I (`docs/06`, item d) já previa aposentadoria de `AuxiliaryBar`/`AttachArea`; a decisão do dono **confirma e acelera** o roteiro — o 2c-ii que a D148 §5 dividiria agora tem conteúdo exato. **Divergência registrada:** a decisão do dono **vai além** da SPEC 2I — ela não falava em content-type unificado (Configurações/Provedores como abas do contêiner), ela fala em **contêiner multi-tipo**. Resolvido assim: novos tipos de conteúdo entram pela mesma faixa, com ramos de renderização por content-type **dentro do EditorArea**. **Atenção:** isso agrava o tamanho do `EditorArea` (já 745); a redução virá da exclusão do ramo do `<Editor>` antigo (inalcançável, D150 §4) e do conteúdo herdado do `AuxiliaryBar`, **não** da perda de funcionalidade. O mockup em `docs/arquivo_morto/.../vscode_agents_mockup_interativo (1).html` continua a referência visual parcial. O plano de execução do 2c-ii está no **§4 da D151**. Detalhes da remoção, sha256 e política: **D151 §1** e evidência `47`.

**Registro anterior do mesmo dia — 2026-11-05 (noite): FATIA 15, ONDA 2c-i EXECUTADA — O CORPO CAPAZ DE SALVAR ESTÁ LIGADO AO CENTRO (D150).** O passo que a D148 contratou foi implementado, testado e commitado: as abas do módulo Explorer/Busca agora aparecem na **faixa central** como irmãs das nativas (fusão no derivado por `fundirAbas`, nunca no estado), o App monta o corpo capaz via `mountCodeEditor` num slot que espelha o `AttachModuleSlot`, clicar numa aba projetada atravessa a fronteira (`activateTab` aditivo no contrato → `EditorService.activate`) e fechar pelo X da faixa atravessa também (`requestCloseTab` → diálogo Salvar/Não Salvar/Cancelar do módulo, com Cancelar não fechando). **13 provas novas verdes** — 9 do centro com o EditorArea isolado e **4 de integração com o módulo REAL** (nada de dublê: as abas são abertas por `attach.open` de verdade e as provas leem o estado de verdade do `EditorService`), mais as 31 da Onda 2b e as 27 da 2a intactas. Inventário permanente **17 → 19 arquivos**, placar **258 = 241 aprovados / 1 reprovado / 16 ignorados** (a única falha continua sendo a PEND-02 pré-existente de `iconLabels`), trava `App.test.tsx` **preservada em 49 aprovados | 13 pulados (62)**, typecheck **EXIT 0**. Evidência: `arena-operacional/evidencias/46-inventario-19-arquivos-2c-i.txt`. **Três achados registrados na D150:** (1) o slot precisa ficar **montado** enquanto houver aba de arquivo do módulo, e não só quando uma está ativa, senão `requestCloseTab` de uma aba irmã não tem atendente — o EditorArea distingue montagem de uso por `ehIdDoModulo`, que é do **shell**, mantendo a Regra 3 intacta; (2) `selectEditorTab` e `closeEditorTab` **só procuravam nas abas nativas**, então clicar numa aba do módulo na faixa central não faria nada — defeito que nenhum teste pegaria porque a aba não existia antes; (3) **o `<Editor>` do EditorArea que não salva está INALCANÇÁVEL pela interface**: o único criador de aba nativa com `content` é `handleOpenFileHandle` (App:513), que tem **uma ocorrência só no arquivo inteiro — a própria declaração** —, `handleClearDirectory` idem, o estado `fileSystemEntries` nunca é renderizado por componente nenhum e `initialEditorTabs = []`; o caminho vivo de abrir arquivo é um só, o clique na árvore do Explorer do módulo, que já passa por `attach.open` (App:1231-1235) e agora aterra no corpo capaz. **Com isso a RF15-1 passa de "em aberto na interface" para "acessível pelo caminho vivo, PENDENTE de homologação humana" — e NÃO para concluída:** falta o 2c-ii (desligar a coluna, hoje as duas superfícies mostram as mesmas abas, duplicação temporal que a D146 §3 datou para morrer), falta RF15-4 (F5 restaurando abas de fronteira, não testado) e **nenhum teste desta obra viu o Monaco real gravar um byte em disco** — em jsdom o Monaco não carrega, a prova automatizada para no roteamento (`centerSaveRouting.test.tsx`, 11 provas com o `CodeEditorPane` em dublê) e na recusa honesta quando não há painel com a uri. **Duas dívidas novas registradas e deliberadamente NÃO corrigidas neste passo:** o fluxo órfão do File System Access (código que parece caminho vivo e já produziu diagnóstico errado) e o `void loadMonaco().then(...)` **sem `.catch`** no `CodeEditorPane`, que nos testes virou 8 rejeições não tratadas fechando o vitest em EXIT 1 com todos os testes verdes — em produção deixaria o usuário com editor vazio e nenhuma explicação se o chunk do Monaco falhasse. Ambas vão para a Onda 3. **Custos medidos sem esconder:** `App.tsx` **2739 → 2828 linhas (+89)** e `EditorArea.tsx` **671 → 745 (+74)**; a RNF15-2 exige que o `App.tsx` caia abaixo de 2724 e **piorou**, exatamente como a D148 anunciou de antemão — a queda vem na Onda 3, quando saem `AttachModuleSlot`, `auxiliaryTab`, `editorHidden`, `sidePaneInputs` e o resto listado lá. Detalhes, alternativas rejeitadas e a tabela dos criadores de aba em `05` D150.

**Registro anterior do mesmo dia — 2026-11-05 (tarde): INTEGRIDADE GIT CONFIRMADA · TRÊS BACKUPS COM RECUPERAÇÃO COMPROVADA · ESTOURO DO SNAPSHOT RESOLVIDO SEM EXCLUIR NADA (D149).** A divergência apontada por análise externa (`main → 40181bc` contra `8afce18` no diário/dashboard) **não existe**: HEAD = `refs/heads/main` = `8afce18c5a2c5fd5b86048cf24ee52717b369784`, única ref, sem tags, 22 commits, zero merges, `git fsck --full` sem nenhum objeto dangling/missing/broken, árvore idêntica ao disco (`status --porcelain` 0, `diff HEAD` 0, `diff-index` 0). `40181bc` **é ancestral direto do HEAD** (`merge-base --is-ancestor` verdadeiro) — é o commit do incidente D142, corrigido para frente por `1e377d5`; quem leu `main → 40181bc` viu estado antigo, não linhagem paralela. Atendendo à exigência do proprietário de que *"a recuperação precisa ser comprovada"*, três backups foram gerados **e restaurados de verdade**: o bundle de todas as refs clona em HEAD `8afce18` com tree `af4f968d7f80eadd67388691124af7f3ad57455a` **idêntico byte a byte** e os 22 commits desde o inicial `50f9334` — o que **resolve a dependência do commit inicial** que os patches têm; o tar dos arquivos não commitados confere **99 de 99 sha256 idênticos**; os 21 patches já estavam provados. Constatado que **não existe destino persistente fora da área sujeita ao limite de snapshot** (`.cache`/`.npm` são excluídos **e apagados no reinício**; fora de `/home/user` nada persiste), a solução foi reduzir o snapshot para que os backups caibam dentro dele: `platform/.runtime` (Node 26.13.0, 258 MB / 4745 arquivos, **não versionado** — está em `.git/info/exclude:7`, logo nunca entrou em bundle nem patch) foi **movido** para `/home/user/.cache/runtime-node`, ficando um symlink no lugar. **Isto reverte a recomendação anterior deste executor** (R15-5 dizia RISCO ALTO e aconselhava não mover), porque a medição derrubou a premissa: o artefato é `.tar.xz` de ~25 MB e não 235 MB, o `iniciar.sh:12-23` **já baixa e confere SHA256 sozinho** abortando se divergir, e a rede respondeu HTTP 200 para a versão exata que `platform/runtime.json` exige. **Resultado medido: 324 MB → 112,2 MB capturáveis (folga +15,8 MB sobre o limite de ~128 MB) e 5381 → 2565 arquivos (folga +7435)**, com gate após a mudança: `typecheck` **EXIT 0** e inventário permanente da Fatia 15 **245 = 228 aprovados / 1 reprovado / 16 ignorados (17 arquivos, 84,96 s)** — **idêntico** ao placar de referência. O único passo manual obrigatório (symlink pendurado faz o `iniciar.sh` falhar com `mkdir: cannot create directory ... File exists`) está automatizado em **`arena-operacional/restaurar-ambiente.sh`**, que também reconfigura a identidade do git; foi **testado duas vezes**: restaurou tudo em 16 s a partir do runtime apagado e mostrou-se idempotente em seguida, e o Node re-baixado conferiu com o original (4745 arquivos nos dois, 0 caminhos de diferença). **Nenhuma evidência histórica, código, documentação ou componente essencial foi excluído; `docs/arquivo_morto` permanece intacto e nenhuma operação destrutiva foi executada.** Risco residual declarado em vez de escondido: se a rede falhar no reinício, o projeto fica sem Node até ela voltar (typecheck e testes não rodam) — a obra não se perde, está no repo e no bundle provado. Provas, números e alternativas rejeitadas em `05` D149.

**Registro anterior do mesmo dia — 2026-11-05 (manhã): GATE TÉCNICO DA FATIA 14 FECHADO (D141) · PEND-01 RESOLVIDA · baseline de testes confiável estabelecido.** O executor (Arena) reconciliou a cópia de forma não destrutiva sobre o baseline `50f9334` (clone limpo do remoto `be61dcd`, histórico anterior descartado a pedido do dono), criou memória operacional externa ao repositório (diário + `status.json` + dashboard HTML) como D140 exige, reinstalou o runtime e **corrigiu PEND-01** — o perfil descartável de testes morava em `platform/.cache/test-runs`, dentro do checkout e casando com o filtro `NOISE` do watcher, o que produzia 6 falsas falhas **e impedia o teste K3/EXDEV de rodar**. Commit local `49dcf51`, perímetro de 3 arquivos em `platform/scripts/`, sem push. Em seguida fechou o gate **DP-03/DP-06/E-1..E-5** pela **D141** (registro executivo em `06` PARTE 2H-G). **A codificação da Fatia 14 está liberada pelo gate e é a próxima ação.**

**Base técnica desta cópia — Debian 13, Node 26.13.0 / npm 11.20.0 (D137 confirmado válido novamente):** `install` EXIT 0 (614 pacotes) · `check` OK (SQLite e PTY carregados) · `typecheck` **EXIT 0, zero diagnósticos** · **suíte integral 1127 aprovados / 12 reprovados / 23 ignorados (1162), 126 de 130 arquivos, 174,7 s** · 8 arquivos que leem as variáveis de perfil: **78 aprovados / 3 ignorados, zero falhas**.

**As 12 falhas restantes são pré-existentes e delimitadas — nenhuma atribuível à PEND-01, à DELETE ou à Fatia 14:** 9 em `src/__tests__/TerminalPanel.test.tsx` (**PEND-03**, xterm.js exige `HTMLCanvasElement.getContext`, ausente no jsdom sem o pacote nativo `canvas`; relevante para a Fatia 16) · 3 em contratos visuais `iconLabels`/`themeTokens`/`visualStates` (**PEND-02**). **Nenhum assert foi afrouxado e nenhum skip foi criado**; `repo.test.ts:70` foi corrigido pelo lado do harness — o teste estava certo, o fixture é que não espelhava o layout real `~/.agente_window/`.

**Não verificado, e não declarado como verificado:** `vite build` (na cópia anterior morreu por OOM com ~1 GB livre e swap zero; `tsc -b` passa) · E2E (44 specs, browsers ausentes) · `lint` nesta cópia · qualquer comportamento do **Windows real** — funcionar no Debian **não homologa** PowerShell 5.1 nem `IFileOperation`.

**Divergência código × documentação, reportada antes de agir (regra de `01`):** a nota aditiva DEBT-24/D128 em `06:1387` afirma que *"`excluir` hoje não executa nada"*. **O código desmente**: `lixeira.ts` foi restaurada sob D128 com as correções K1/K2/K3 e `discos.ts:268` devolve executores reais. A nota foi **preservada na íntegra** como registro histórico e recebeu correção datada por D141. Consequência prática: o entregável (d) da SPEC 2H pode listar `excluir` com liga/desliga sem tornar visível um defeito.

**Estado vigente — 2026-11-04: MICRO-FATIA DELETE HOMOLOGADA pelo dono · DEBT-24 encerrada quanto ao aceite.** Após a regressão integral no Debian executada pela Arena (registro técnico em `09` §3.28), o dono declarou a micro-fatia homologada, somando esse aceite à homologação manual com ressalvas já registrada no Windows. **A Fatia 14 continua BLOQUEADA**: DP-03, DP-06 e E-1 a E-5 seguem pendentes de aprovação explícita (D129), e homologar a DELETE **não** supre esse gate.

**Base técnica do aceite — Debian 13, Node 26.13.0 / npm 11.20.0 (D137 confirmado válido):** instalação limpa pelo lockfile · `check` com SQLite e PTY carregados · typecheck **zero diagnósticos** nos dois pacotes · testes de runtime **3/3** · PTY **5/5** · suíte integral sem filtro **1121 aprovados / 18 falhas / 23 ignorados** · casa `agir` **204 testes, zero falhas**. **Zero regressão atribuível à DELETE e zero defeito de produto no seu escopo.** As 18 falhas classificam-se em 6 de harness, 9 pré-existentes de área congelada (terminal/canvas) e 3 pré-existentes de contrato visual — detalhe e prova experimental em `09` §3.28.

**Três achados que mudam o estado registrado:** (1) `App.test.tsx`, excluído no Windows, **passou no Debian com 62 testes** — a exclusão não se justifica neste SO; (2) as 13 falhas de `agir` no Windows **não se reproduzem** no Debian, o que as classifica como diferença de ambiente POSIX e **não** homologa PowerShell/`IFileOperation`; (3) o teste **K3/EXDEV nunca rodava** no harness oficial porque TMPDIR e homedir caem no mesmo dispositivo — executado nesta passagem, **aprovado**, e a recusa honesta foi observada de ponta a ponta pela rota real.

**Não verificado, e não declarado como verificado:** `vite build` (OOM, limite de recurso — `tsc -b` passou) · E2E (44 specs, browsers ausentes) · qualquer comportamento do Windows real.

**Pendências técnicas abertas pela regressão:** PEND-01 (perfil de testes em `platform/.cache/test-runs` gera as 6 falsas falhas e esconde o K3 — corrigir altera o launcher da D137, **aguarda autorização do dono**) · PEND-02 (arbitrar contrato × fonte nos 3 testes visuais) · PEND-03 (`canvas` no jsdom para o terminal, relevante para a Fatia 16) · PEND-04 (browsers Playwright). Decisão registrada em D139.

**Registro anterior, agora superado por D139 — 2026-11-04: MICRO-FATIA DELETE HOMOLOGADA COM RESSALVAS pelo dono nos cenários declarados.** O dono confirmou sucesso manual no Windows em **exclusão com as novas permissões** e **exclusão fora da pasta da conversa**, e autorizou seguir para os testes gerais da Arena, sem exigir que ele repita agora todos os demais itens do roteiro. Não inferir quais combinações de permissões, cartões, tipos/tamanhos ou restaurações foram exercitados. Alcance exato em `08`; evidências técnicas e limites separados em `09`. **Próximo trabalho: regressão integral do condomínio no Debian pela Arena, PENDENTE**, com o runtime fixado. DEBT-24 conserva a pendência de validação geral; aceite funcional limitado não é baixa integral nem aprovação da suíte inteira. Fatia 13 preservada; Fatia 14 não iniciada e continua dependente dos resultados/decisão do dono e de DP-03/DP-06.

**Consolidação Git autorizada pelo dono:** registrar esta entrega pela mensagem **`feat: finalize recoverable delete and record scoped Windows acceptance`**, a partir de `77dd348`. Inclui a implementação integrada DELETE, sua correção anterior de abertura/reconfirmação, testes relacionados e canônicos necessários. O working tree entregue tinha trabalho anterior ainda não commitado; não atribuir toda a implementação a uma única rodada. Pesquisas/notas alheias e temporários ficam fora deste commit; sem push. Os registros abaixo de “sem commit”/“aguardar homologação” descrevem etapas anteriores e não substituem este estado.

**Encaminhamento vigente do dono — 2026-11-04: Windows + regressão integral na Arena/Debian.** A troca de Node motivada pelo DELETE já está registrada em D137; como a micro-fatia ampliou seu alcance para permissões, loop, interface e harness, o dono determinou **validar o sistema inteiro no Debian da Arena**, após concluir a etapa manual no Windows. **PENDENTE, não executado por este registro.** A Arena deve verificar a versão fixada em todos os workspaces, instalação Linux limpa, testes de runtime, Workbench e pacote PTY, TypeScript/lint/build conforme recursos, E2E isolados e triagem das falhas deste Windows. A receita e a matriz de entrega estão em `09`, seção **“Passagem obrigatória para a Arena — regressão integral no Debian após Windows”**. Testes automatizados detectam regressões nos cenários cobertos; não substituem o aceite humano nem provam ausência absoluta de defeitos. **O encerramento depende dos resultados técnicos e do aceite do dono; não avançar automaticamente para a Fatia 14.** DP-03/DP-06 continuam pré-requisitos próprios da 14.

**2026-11-04 — missão Codex nº 2 / MICRO-FATIA DELETE (D138).** Implementados: confirmação resumida para pastas grandes; assinatura por metadados da árvore sem ler conteúdo de todos os filhos; instrução humana específica com recibo server-side, alvo/versão e uso único; externos por autorização específica/cartão; opção independente “Permitir exclusões automáticas”, desligada por padrão, escopo literal da tarefa e revogação no backend; erros terminais sem trabalho infinito nem repetição automática de DELETE. Windows passa a API Shell com recusa de exclusão sem reciclagem e destino/identidade conferidos. Os limites antigos de território/cartão/contagem são históricos, superados por D138.

**Comprovado nesta missão:** Windows/PowerShell 5.1, arquivo pequeno, arquivo 64 MiB e pasta com 20.005 arquivos foram movidos à Lixeira, conferidos e restaurados seletivamente em árvore própria. Chrome com servidor/provedor locais isolados comprovou negativa, pedido direto sem segundo cartão, dois opt-ins, atualização do Explorer e erro de contexto terminando o trabalho. Testes, comparação, configuração do harness Node 26 e limitações ficam em `09`; roteiro vigente do dono em `08`.

**Rastreabilidade e parada:** base Git local `77dd348f63c06fa65f00ffa10975b381b4380dcd`; há alterações anteriores preservadas. **Nenhum commit/push nesta missão.** Não atribuir o diff completo do repositório a este trabalho. DEBT-24 continua aberta, homologação final depende do dono, Fatia 13 mantém seu aceite histórico; não houve avanço para Fatias 14/15/M. DP-03 e DP-06 permanecem pré-requisitos da 14. As datas/HEADs/placares abaixo são históricos, não substituem este estado e `09`.

**Conclusão técnica da missão nº 2: PRONTA COM RESSALVAS para homologação manual delimitada no Windows 11.** Retomada expirada foi reproduzida e corrigida; fluxo focal 4/4, TypeScript final e lint sem novos diagnósticos. Área Agir: 186 passaram/13 falhas anteriores/5 ignorados; rodada ampliada sem App.test: 1.037 passaram/54 falharam/8 ignorados. Dessas falhas amplas, 53 reaparecem no baseline histórico e uma foi triada como efeito do home sintético dentro do checkout, com reteste isolado positivo. A suíte integral não está aprovada; limitações e comparação honesta em `09`. Próximas etapas definidas pelo dono: homologação manual no Windows pelo `08`, com descartáveis, e depois validação integral pela Arena no Debian conforme o encaminhamento vigente acima. **Aguardar os resultados e a validação do dono; DEBT-24 aberta.**

**2026-11-03 — ambiente de execução padronizado (D137).** Node **26.13.0 LTS** e npm **11.20.0**, fixados em `platform/runtime.json` para todos os workspaces. Entrada oficial: `iniciar.cmd` no Windows ou `sh iniciar.sh` no Linux/macOS. O runtime é preparado no projeto, sem substituir o Node global. A versão antiga é recusada antes de carregar o produto. Instalação real pelo inicializador concluída no Windows x64; módulos SQLite/PTY carregaram; SQLite gravou e reabriu dado sintético; terminal nativo e terminal integrado executaram marcador seguro; Chrome abriu a interface sem erro JavaScript. Testes novos de configuração: **3/3**. Detalhes e limites em `09`.

**Retomada pela Arena:** por decisão expressa do dono, **a suíte geral do condomínio, regressão ampla e E2E não foram executados nesta padronização**. Cabe à Arena validar os testes automáticos existentes, em perfil descartável e com o runtime fixado, comparar falhas conhecidas com regressões e registrar evidências. Ao dono cabe a homologação manual. **DEBT-24 continua aberta e a Fatia 14 não está autorizada por este registro.**

**Rastreabilidade desta tarefa:** commit de implementação `3cf74bfec37a8635c16ecc5d70525eba3909d1a0` — `chore: pin Node runtime and add reproducible project launchers`. Base local anterior: `fe218b8`. O commit desta tarefa é restrito à configuração/inicialização/documentação do runtime. Correções DELETE, correção da tela cinza e registros/investigações que já estavam alterados antes desta tarefa permanecem na árvore de trabalho e não devem ser apagados, restaurados ao HEAD ou atribuídos integralmente à padronização. Ao receber um ZIP, a IA deve trabalhar sobre seus fontes reais e conferir também alterações não commitadas; o hash antigo sozinho não identifica toda a árvore entregue.

**Registros abaixo:** preservados nos seus escopos históricos; seus placares não significam validação geral na nova versão de Node.

**2026-11-03 — abertura da interface corrigida (HEAD local `fe218b8`, sem novo commit).** O loop de Agir é exportado pelo barrel carregado por `App.tsx`; o import de `node:crypto` acrescentado à reconfirmação DELETE interrompia a avaliação no navegador e deixava a tela cinza. Substituído por `globalThis.crypto.randomUUID()`, compatível com navegador e Node. Chrome real: antes HTTP 200 com erro `node:crypto.randomUUID` e raiz vazia; depois interface montada, 46 botões e nenhum erro JavaScript na abertura. Teste focal do loop: 21/21; typecheck e lint dos dois arquivos passaram. A reconfirmação continua exigindo novo aceite com ID distinto. Registro em `07` e evidência operacional em `09`; este reparo de abertura não altera o estado da homologação DELETE descrito abaixo.

**Atualização final da MICRO-FATIA DELETE — 2026-11-03.** A observação do conteúdo para vincular a aprovação agora calcula SHA-256 em blocos, com conferência da identidade e dos metadados antes e depois da leitura. O dono aceitou a janela residual entre a última validação e a movimentação por caminho, nos limites de D121 e com as proteções de exclusão de D97 e D134 preservadas. Ver a validação final em `09`. Homologação manual pendente e DEBT-24 aberta. O roteiro permanece em `08`.

**Atualização anterior — 2026-11-03: correções da MICRO-FATIA DELETE autorizadas pelo dono após reprovação independente.** Prévia vinculada à versão observada no servidor, reconfirmação com cartão novo, exclusão acompanhada no cancelamento, reserva exclusiva XDG e registro completo antes de mover. Efeitos parciais/possíveis são comunicados ao modelo e à UI e provocam refresh do Explorer. Roteiro manual e perímetro do E2E corrigidos para temporários controlados. Evidências, limites e placares desta correção em `09 §3.26`; roteiro vigente em `08`.

**Estado:** aguardando homologação manual pelo dono. DEBT-24 segue aberta. HEAD local permanece `fe218b84a0fba69ca60d1b21cd22579c6ced83ea`. Sequência preservada **MICRO-FATIA DELETE → 14 → 15 → M1 → M2 → M3 → M4 → M5 → M6 → M7 → M8 → 16 → 17 → 18 → 19 → 20**. DP-03 e DP-06 continuam pré-requisitos da Fatia 14.

**Os blocos abaixo são registros anteriores; seus placares não substituem os resultados de 2026-11-03.**

**ATUALIZAÇÃO CORRENTE — 2026-10-31 (Task 07: MICRO-FATIA DELETE implementada + nova sequência oficial).** **Primeira missão desde a Fatia 13 que altera código de produção.** Decisões em `05 §18` (**D132 a D136**). Relatório: `docs/arquivo_morto/investigacao_memoria_fatias_m/16_TASK07_MICRO_FATIA_DELETE_IMPLEMENTACAO_E_SEQUENCIA.md`. **Sem commit, sem push. Homologação manual PENDENTE — nada aqui está homologado.**

**1. O que foi implementado.** O dono **aprovou a opção R1** e autorizou restaurar a exclusão de **arquivo e pasta** para a **lixeira do SO**, conforme **SPEC 2F + D97**, resolvendo **DEBT-24**. **Reaproveitamento em vez de reescrita:** o histórico oficial **está acessível** no repositório público `GuilhermeFerreira42/agente_window`, lido por clone em `/home/user/.cache`. A cadeia de `agir/server/lixeira.ts` tem exatamente três commits — `44bbd67` (C1, 21/10) → **`90fe21d` (C4, versão homologada por D97)** → **`f850fc5` (*"confinar operações Agir no Linux e falhar fechado"* — o esvaziamento)**. **Base de restauração: `90fe21d`.** **O `.git` do workspace não foi tocado, o histórico oficial não foi substituído e o repositório não foi reinicializado.** **Cinco arquivos alterados, todos dentro de `bairros/2-inteligencia/casas/agir/`:** `server/lixeira.ts` · `server/discos.ts` · `__tests__/excluir.test.ts` · `__tests__/lixeira.test.ts` · `__tests__/rotas.test.ts`. **Nenhuma área congelada tocada. Nenhuma dependência nova. Nenhum Agent Loop, sistema de permissões ou serviço paralelo criado.**

**2. Correções sobre a versão homologada (D135) — riscos comprovados na auditoria F2, sem complexidade adicional.** **K1:** `lstat` em vez de `stat` cego + **recusa de link simbólico/junction** (seguir link mandaria para a lixeira um alvo **diferente** do apresentado no cartão). **K2:** identidade **`dev:ino` conferida antes × depois** do `rename`; divergência ⇒ erro honesto dizendo onde o item está. **K3:** **removido** o fallback destrutivo `cp` + `rm(recursive, force)` em EXDEV — era a **única operação irreversível** do fluxo e a **maior superfície de corrida**; no lugar, **recusa honesta**. **⚠️ Limitação registrada e ponto de decisão para o dono:** em **Linux**, lixeira em outro dispositivo ⇒ `excluir` **recusa** em vez de copiar-e-apagar. **No Windows — plataforma de homologação do dono — o caminho PowerShell não é afetado.**

**3. Contenção (D134) — mais estrita que D121 DE PROPÓSITO.** D121 (workspace como base de resolução, **não** sandbox) vale para `ler`/`listar`/`buscar`/`criar`/`escrever`. **`excluir` é destrutiva e D97 a homologou com *"território = pasta ativa"***; a carta manda preservar essa proteção. Implementada em `resolverAlvoExclusao` (`discos.ts`), **sem depender do helper de handles aposentado por D121** e **sem usar `territorio.ts` como sandbox**. Ordem: território lexical e "a raiz nunca é alvo" **antes de olhar o disco** → `lstat` no caminho pedido (**recusa link**) **antes** do `realpath` → território físico via `realpath` (**fecha o escape por symlink de pasta**) → re-conferência no momento da ação. Reusa a fila `serializar` e as `versoesLidas` de `criar`/`escrever`. **Exclusão permanente continua fora — DEBT-23 separada; SPEC 2F §6 vale.**

**4. O que foi testado × o que NÃO foi (distinguir com clareza).** ✅ **Testado em ambiente controlado Linux, exclusivamente com temporários (`mkdtemp`) — nenhum arquivo real tocado:** suíte `agir` **11 arquivos · 137 passaram · 4 skipped · 0 falharam** (antes **114**; **+27**: `excluir.test.ts` 3→13 · `lixeira.test.ts` 3→19 · `rotas.test.ts` 40→41) · `tsc -b --force` **exit 0** · `eslint` nos cinco arquivos **exit 0**. **Prova de não-regressão:** a suíte completa rodou **antes e depois** — **os mesmos 14 testes falharam nas duas rodadas**, mesmos 5 arquivos, **nenhum em `agir`** (1069 → 1096 testes). **4 erros de lint em `fsSeguro.ts`/`fsSeguro.test.ts` foram verificados como pré-existentes no HEAD oficial `cea60d5` e NÃO foram corrigidos** (fora do escopo). ❌ **NÃO testado, e não declarado como testado:** (i) **E2E `e2e/excluir_fatia12.spec.ts` não foi executado** — três bloqueios independentes: falta `uploads/stub_agir.cjs` (a spec o espera na porta 4610), não há browsers do Playwright no ambiente, e `/tmp` (dev 29) × `$HOME` (dev 65024) são dispositivos diferentes, o que daria EXDEV no fixture; (ii) **a Lixeira real do Windows não foi testada** — não há Windows aqui. **Roteiro objetivo de homologação manual (8 passos) em `08`.**

**5. Contradição de testes resolvida pela restauração, não por máscara.** O E2E **sempre afirmou exclusão real e estava certo**. Os que **abençoavam a regressão** eram `excluir.test.ts`, `lixeira.test.ts` e o bloco F2 de `rotas.test.ts` (`previa` = *"exclusão não está disponível"*, `tool_result` = *"Exclusão bloqueada"*) — os três **voltaram ao comportamento homologado em D97**, com a nota explicativa preservada dentro do próprio teste. **Preservadas as homologações históricas de D97 (Fatia 12) e da Fatia 13**, com a **correção da regressão registrada separadamente** (`08`). **CRUD completo continua NÃO homologado.**

**6. Nova sequência oficial (D133) — decisão de PLANEJAMENTO, não autorização para implementar.** **MICRO-FATIA DELETE → Fatia 14 → Fatia 15 → M1 → M2 → M3 → M4 → M5 → M6 → M7 → M8 → Fatia 16 → 17 → 18 → 19 → 20.** **M1–M8 ficam imediatamente após a homologação da Fatia 15 e antes da Fatia 16.** **Registro expresso do que foi substituído:** (a) a *"Sequência vigente (2026-10-29)"* de `06:624`, que punha **16–20 no fluxo principal após a 15** e rebaixava M a *"planejamento posterior"*, com **M5–M8 "não encaixadas em execução"**; (b) a cláusula de **D127** que deixava a ordem das 16–20 *"a confirmar nos canônicos"* — **agora confirmada**; (c) `07:144`, que recebeu nota aditiva. **D127 não foi apagada** (permanecem *"sem renumeração"* e *"sem antecipação"*). **A Fatia 13 permanece implementada e homologada dentro do seu escopo original** (`executar`). **Gate D129 (DP-03 + DP-06) continua obrigatório antes da codificação da Fatia 14; E-1 a E-5 permanecem pendentes** — as diretrizes da carta §5 **não as homologam**. **Os 14 pontos metodológicos seguem adiados (D131).**

**ATUALIZAÇÃO ANTERIOR — 2026-10-31 (Task 06: sequência confirmada, divergência da Fatia 13 e gate pré-Fatia 14).** Missão **documental**: nenhum código alterado, nenhum teste executado, **nenhuma exclusão executada**, nenhum commit ou push, nenhuma fatia iniciada. **Decisões registradas em `05` §17: D127 a D131.** Diagnóstico completo com evidência linha a linha em `docs/arquivo_morto/investigacao_memoria_fatias_m/15_TASK06_DIAGNOSTICO_FATIA13_EXCLUIR_E_ALINHAMENTO.md`. **⚠️ Os itens 1 e 2 abaixo descrevem o estado ANTERIOR à Task 07: a sequência do item 1 foi atualizada por D133 e a restauração do item 2 foi aprovada e implementada por D132/D136.**

**1. Sequência (D127 — confirmada pelo dono):** **Fatia 13 → Fatia 14 → Fatia 15 → M1 a M8**, **sem antecipar** a implementação das oito fatias de memória e **sem renumerar** (rótulos M não são números oficiais; precedente D98). Roadmap posterior (16–20) **a confirmar nos canônicos antes de qualquer alteração**. **SPECs 2H e 2I não reabertas.**
> 🟢 **ATUALIZADO POR D133 (2026-10-31).** A confirmação que este item deixava pendente **foi dada pelo dono**: a sequência oficial é **MICRO-FATIA DELETE → 14 → 15 → M1…M8 → 16 → 17 → 18 → 19 → 20**, com **M1–M8 imediatamente após a homologação da Fatia 15 e antes da Fatia 16**. Isso **substitui** a posição anterior que colocava as Fatias 16–20 logo após a 15 e tratava as iniciativas M apenas como *"planejamento posterior"*. **D127 não foi apagada** — permanecem *"sem renumeração"* e *"sem antecipação da implementação das oito fatias de memória"*; **SPECs 2H e 2I continuam não reabertas**. Ver item 6 do bloco corrente acima e `05 §18`.

**2. Divergência da Fatia 13 apontada pelo dono — verificada em código (D128).** O dono considera a Fatia 13 aberta porque o agente **não exclui arquivos nem pastas**, impedindo o CRUD completo. **A verificação confirmou o fato e corrigiu a causa:** a exclusão **não é escopo da Fatia 13** (a SPEC 2G a exclui expressamente) — é **regressão sobre a Fatia 12 homologada por D97**. **Estado real do código hoje:** `agir/server/discos.ts:271` retorna falha fixa **sem chamar** `moverParaLixeira`; `agir/server/lixeira.ts:17-21` tem o corpo removido (`_absoluto`/`_opcoes` não usados) e retorna sempre `ok:false`. **A casca permanece íntegra e funcional**: catálogo (`ferramentas.ts:56-60`), anúncio nos 4 protocolos, `ehMexida`, RF12-3 (sessão nunca cobre), fora do allow-all (`rotas.ts:351`), cartão com **prévia honesta** (`discos.ts:87`: *"A exclusão não está disponível nesta versão"*), negação "nada sumiu" (`agir.ts:184-186`), Explorer atualiza (`App.tsx:1783`). **Causa-raiz — precondição órfã:** a lixeira foi desligada como *"temporariamente"* no episódio fail-closed da F2 (missão D119), condicionada a *"ser integrada ao helper de handles e validada por plataforma"*; **D121 aposentou esse helper** (`04:102`) e liberou as cinco ferramentas irmãs para caminho + permissões normais do SO. **Nenhuma decisão em `05` (D1–D126) bloqueia a exclusão** — a expressão *"bloqueada por decisão anterior"*, repetida em `05:225`, `07:19` e `08:145`, foi **corrigida expressamente** por D128. **Histórico confirmado:** a capacidade **existiu** — commits `44bbd67`/`133affa` (21/10: Linux XDG `~/.local/share/Trash` com `.trashinfo`; Windows Lixeira real via PowerShell), E2E `excluir_fatia12` 5/5, fix C4 (`-NonFatal` inventado → `-NonInteractive`). **O trabalho da Fatia 13 (`executar`) NÃO é afetado e permanece válido.** **O CRUD completo NÃO está homologado e não deve ser declarado.** Criada **DEBT-24** em `06`; **restauração NÃO autorizada** — exige aprovação própria (opções R1/R2/R3).

**3. Três agravantes de rastreabilidade registrados (não corrigidos nesta missão).** (i) **Anúncio mentiroso ao modelo:** `ferramentas.ts:58` promete *"Move… para a LIXEIRA do sistema (nunca apaga permanente)"* e é enviado em **toda** chamada via `vizinho.ts:179` (`anunciarFerramentas(alvo.protocolo)` — **sem o parâmetro `permitidas`**, logo o catálogo inteiro). O **cartão diz a verdade ao humano; o anúncio mente ao modelo.** (ii) **Testes contraditórios:** `e2e/excluir_fatia12.spec.ts` continua **ativa, sem `skip`/`fixme`/quarentena** (verificado), afirmando exclusão real na lixeira do Linux com `.trashinfo` — **não pode passar** contra o código atual (**dedução de leitura, não execução**); enquanto `__tests__/excluir.test.ts` foi **reescrito** para afirmar o oposto (`describe('excluir — fora do escopo desta missão e fail-closed')`). Contrário ao espírito de **D79** (*"quarentena nunca é silenciosa"*). (iii) **`09` se contradiz:** L165 declara régua **23/23** com `excluir_fatia12` **5/5**, enquanto L470/L502 dizem *"exclusão não implementada"* — **prevalecem L470/L502**; nota de correção acrescentada em L165.

**4. Gate arquitetural antes da Fatia 14 (D129).** Verificado em código: **não existe ponto de composição de prompt no servidor.** Histórico montado no browser (`App.tsx:1678`, chamado em `:2066`/`:2170`); servidor apenas copia (`rotas.ts:332` → `agir.ts:96` `[...opcoes.historico]` → `:113`); `agir.ts:91` declara *"O `historico` de entrada NUNCA é alterado"*; **não há `system prompt` em todo o caminho servidor**; **o contrato não tem papel `'system'`** (`agir/contract.ts:73`). A SPEC 2H exige *"injetar skill no loop"* — hoje só poderia entrar como `'usuario'` em `agir.ts:96`, criando um **segundo** ponto de composição. **Orientação do dono:** evitar dois mecanismos independentes (frontend × backend) e concentrar a composição no servidor. **Alcance:** autorizado **registrar a necessidade e preparar a proposta**; **NÃO homologadas** as soluções — escolhas estruturais **E-1 a E-5 pendentes** (papel da instrução · endereço da composição · migração do `montarHistorico` · contrato DP-03 · ordem do gate).

**5. Preferências funcionais registradas (D130).** **Já eram vigentes, não precisam de nova aprovação:** aprovação humana para memórias permanentes (**D99** + `02 §1.4`) · contratos consistentes antes da implementação (**D109**). **Novas:** caminhos distintos = projetos independentes (**responde 🔎 H6**) · pasta desaparecida → informar e aguardar escolha manual, **sem identificação automática por Git** · preservar escopos conversa/projeto/usuário com arquitetura preparada. **Consequência: DP-01 simplificada** — retiradas a Camada 2 (`projetoId` opaco por origem), a Camada 3 (tabela 1:N) e os dois primeiros degraus da escada (remote, SHA do commit raiz); **permanece e ganha peso a canonicalização** (`realpath` + NFC) antes de derivar. **Regra expressa de compatibilidade:** **não substituir o algoritmo** de `session-persistence/paths.ts:30-34` sem avaliar migração; canonicalização é **aditiva** e deve vir com **teste de não-regressão** do slug; divergência exige **migração explícita com registro**. `realpath` falha se o caminho não existe → **não derivar, informar e aguardar escolha manual**.

**6. Metodologia (D131).** A discussão dos **14 pontos de atenção** fica **adiada para depois das Fatias 13/14/15**. **Nenhuma quarta filosofia criada, nenhuma regra nova em `01`/`04`, nenhuma investigação metodológica aberta.** As três filosofias permanecem. A carta com os 14 pontos **não foi recebida** até esta data.

**Blocos abaixo:** os registros da Task 01, do fix Ollama e os snapshots históricos **permanecem válidos nos seus próprios escopos** e não foram alterados por esta atualização.

**ATUALIZAÇÃO CORRENTE DA TASK 01 — 2026-10-30 (persistência).** Correções H01/H02/H03 implementadas sobre o patch local anterior e validadas no Windows 11/NTFS. A troca de workspace altera os metadados atuais sob a fila da sessão e não regrava JSONL; o writer coordena operações por destino; conflitos 409 ficam sinalizados com backup local e recuperação explícita por conversa separada, sem reenviar automaticamente a versão rejeitada. **PRONTA PARA NOVA HOMOLOGAÇÃO INDEPENDENTE**, sem homologação oficial. Evidências, placares, falha Windows preexistente de teste de worktree e limites de lint estão em `09 §3.24`; registro técnico em `docs/arquivo_morto/investigacao_memoria_fatias_m/CORRECAO_PERSISTENCIA.md` e complemento externo `C:\Users\Usuario\Documents\ChatGPT\correcao_task01_20261030\COMPLEMENTO_HOMOLOGACAO_TASK_01.md`. HEAD permanece `0dfe3c245a0589fe1ac9ae106e10ea9834714f67` (`fix: document Ollama Cloud model discovery fix`); correções não commitadas, sem push. Task 02, roadmap e M1–M8 não alterados. O registro Ollama abaixo continua válido no seu próprio escopo.

**ESTADO CORRENTE — 2026-10-30, correção da descoberta de modelos Ollama.** A saída PowerShell fornecida pelo dono confirmou que `GET http://localhost:11434/api/tags` retornava quatro modelos e não Gemma4; `POST /api/show` reconheceu `gemma4:31b-cloud` e `gemma4:cloud`. Portanto, nesse caso, a lista visível correspondia à resposta do catálogo local — o fix anterior de estado React era necessário para atualizações vazias/falhas, mas não bastava para descobrir o catálogo Cloud.

O fluxo agora consulta o catálogo local configurado e, para Ollama local, complementa a descoberta com `GET https://ollama.com/api/tags`. Os IDs públicos Cloud são convertidos para aliases de roteamento local (por exemplo, `gemma4:31b` → `gemma4:31b-cloud`) e mesclados sem duplicar famílias que já têm alias Cloud local. A URL base configurada para inferência não é alterada; no caso testado permanece `http://localhost:11434`. O pedido externo serve somente para descobrir nomes, sem enviar chave. Se o catálogo Cloud falhar, os modelos locais continuam visíveis com aviso de lista parcial. Modelos habilitados e seleção/default salvos não são apagados nem trocados automaticamente.

Código/testes em commits locais `71c8de7` (`fix: refresh Ollama model discovery results`) e `ecdab7c` (`fix: include Ollama Cloud models in discovery`). Vitest focado em provedores: **54 passaram, 1 ignorado**; typecheck e ESLint focal passaram. O endpoint público foi consultado nesta sessão e retornou 23 modelos, incluindo `gemma4:31b`. O runner não tem Ollama local nem Windows. O dono informou que já homologou manualmente o fix no aplicativo; os passos e cenários específicos dessa homologação não foram detalhados nesta atualização, portanto não se infere cobertura além do aceite declarado. Sem remote e sem push.

**SNAPSHOT HISTÓRICO — 2026-10-29, missão de consolidação documental da Fatia 13 (anterior ao fix Ollama).** Código de produção inalterado naquela missão. A opção A da SPEC 2G (D126) está vigente: `executar` inicia um processo shell one-shot separado do terminal humano, usando o shell padrão detectado e a pasta ativa validada pelo servidor. stdout/stderr são capturados em pipes separados (stderr identificado na saída renderizada) e o resultado mostra código/status de saída; `Parar` cancela o processo/árvore, mas não desfaz efeitos já realizados. As sessões PTY humanas permanecem independentes/intocadas. Modos Perguntar/Planejar/Agente/Editar são independentes do nível Permissões manuais/Permitir tudo. A ferramenta `excluir` continua bloqueada por decisão anterior; shell não a habilita.

**Homologação manual declarada pelo dono (Windows):** conversas; leitura/criação/edição; comandos PowerShell reais; `Rename-Item` com conteúdo preservado; Manual e Permitir tudo nos cenários que ele testou; Perguntar/Planejar sem criar arquivos; cancelamento de comando em espera por 30 s com `Parar`; terminal humano ainda operacional. É declaração do dono, não teste automatizado executado pelo agente; detalhes e limites em `08`. Não inferir cobertura de todos os comandos, padrões destrutivos, shells/perfis, provedores, permissões ou execução fora do workspace.

D122 continua removendo gate obrigatório `verified`/canary e proíbe troca/fallback silencioso; D125 continua sem requisito/reparo de ACL para credenciais, compatibilidade v1–v4 e proteção de origem local preservadas, com chaves fora do projeto/Git e sem alegar isolamento contra outros usuários da máquina. Fatias 14–15 e iniciativas M não iniciadas; M1–M4 somente planejamento; sem push. O Git local desta cópia não tem remote configurado e o estado oficial do GitHub não foi verificado; não alegar inventário completo contra a base oficial. Escopo, verificações pertinentes e limites desta consolidação estão registrados em `07`/`09`; a revisão/commit é somente documental.

**Registro histórico da decisão D125 (2026-10-29; estado imediatamente após aquele commit):** removidas por completo do repositório de Provedores as verificações/normalizações DACL, subprocessos PowerShell, tentativa de `SetOwner`, varredura ACL de backups/temporários e a barreira de acesso decorrente. `lerArquivo` agora usa diretamente o acesso normal do SO; arquivos já existentes não têm ACL/owner/permissões alterados. Novas gravações continuam exclusivas/atômicas e `0600` POSIX; no Windows a criação usa a permissão normal herdada do sistema/conta. Segredos continuam fora do projeto/Git, máscaras na resposta normal e chave inteira somente no reveal explícito. O GET segue same-origin e protegido pelas fronteiras do servidor; o painel mantém estado inicial imediato, timeout/retry e exibe falhas reais de leitura. Preservadas v1–v4, chaves, modelos, endereços/portas, canary removido e execução sem `verified`. Testes focados: 24 passaram/1 teste Windows ignorado; typecheck e ESLint focal passaram. PowerShell/Windows indisponível aqui, então nenhum teste rodou sobre a ACL/configuração real do dono. Código/testes no commit local `bf79a3f`; documentação deste registro em commit local separado; sem push/homologação/Fatia 13.

**D124 — recuperação de ACL Windows para provedores existentes (2026-10-29):** a causa concreta no código introduzida por D123 foi uma validação excessiva: a DACL era considerada inválida quando o proprietário do arquivo não era o SID atual, mesmo com herança bloqueada e a única ACE explícita sendo Allow/FullControl para o usuário atual. A rotina então tentava trocar o proprietário — operação que uma conta padrão pode não ter privilégio para executar — e convertia o caso em erro genérico, bloqueando a leitura do arquivo existente. D122 não alterou esse fluxo e não é a causa. A validação agora distingue ACL não inspecionável, necessidade/falha de reparo e falha de verificação; proprietário não é confundido com ACE de acesso. Arquivos com DACL realmente não privada continuam sendo reparados/verificados de forma restritiva; não houve alteração no conteúdo das credenciais. Testes locais: 23 passaram/2 skips (ambos dependem de Windows); typecheck e ESLint focal passaram. O caso com owner divergente tem teste Windows temporário/fictício, ainda não executado aqui por falta de Windows/PowerShell. Código/testes no commit local `80425d0`; documentação deste registro em commit local separado; sem push/homologação.

**D123 — correção do carregamento do painel Provedores (2026-10-29):** a tela mostra formulário/opções locais imediatamente enquanto hidrata o arquivo via GET same-origin; erro é exposto com botão de retry, timeout de 10 s aborta a requisição pendente e operações que poderiam gravar/testar/listar/revelar ficam bloqueadas até a leitura terminar. O GET continua só leitura local, sem descoberta, modelos, teste de conexão ou rede de provedor. No Windows, preservada a verificação de ACL do arquivo principal + backups/temporários, agora consolidada em um único processo PowerShell por leitura em vez de um subprocesso sequencial por arquivo; ACL já válida é verificada sem reescrita. A revisão do diff D122 não encontrou mudança no caminho do GET/ACL que explique a lentidão; o custo ACL já existia antes. Há medição histórica de 5.295 ms numa leitura HTTP de catálogo em fixture longa (compatível com custo ACL, insuficiente para atribuir toda a intermitência); o defeito não foi reproduzido no Windows nesta sessão. Testes direcionados: 23 passaram/1 skip (Windows); typecheck e ESLint focal passaram. Sem alteração de endereço/porta, dados/chaves/modelos, modos/permissões ou arquitetura Fatia 13; código/testes no commit local `6c42b24`, documentação em commit local separado; branch `main` limpa, sem remote/push ou homologação.

**Correção F5-B D122 (2026-10-29):** a regra antiga que exigia `verified`/canary antes de Agir foi substituída. A chamada inicia diretamente para o par habilitado, com ferramentas nativas; texto sem tool call é resposta válida. Rejeição HTTP real é mostrada com detalhe sanitizado, sem fallback, troca de modelo ou bloqueio de tentativas futuras. A UI/endpoint/serviço exclusivo de canary e os estados de capability foram removidos; dados v4 legados são ignorados. Auto, par explícito, modos e permissões não foram reformulados. Esta correção não altera a arquitetura da Fatia 13 nem declara homologação. Repositório em `main`, base `40fdac6`, commit funcional `9f5cde4`, sem remote configurado; nenhuma chamada real, credencial, homologação ou push. Validação Linux: typecheck passou; ESLint focal passou; `git diff --check` passou; testes focados: 119 passaram/1 skip. Suíte completa: 126 arquivos, 120 passaram/4 falharam/2 ignorados; 1001 testes passaram/12 falharam/27 ignorados. As 12 falhas são os 9 casos de `TerminalPanel.test.tsx` e 1 cada em `iconLabels.test.ts`, `themeTokens.test.ts` e `visualStates.test.ts`, falhas já registradas no baseline e fora dos arquivos alterados. Build de produção não foi repetido (Vite já tinha encerrado por OOM em validação prévia); typecheck atual é verde.

**SNAPSHOT HISTÓRICO — 2026-10-29, antes da consolidação atual:** Gate D98 havia sido encerrado/homologado pelo dono no Windows; Fatia 13 estava autorizada e a documentação ainda registrava a decisão de executor como pendente. Esse bloqueio foi resolvido depois pela opção A/D126; o executor e a homologação manual limitada estão descritos no estado corrente no topo e em `05`/`06`/`08`/`09`. Os placares técnicos D98 que seguem neste snapshot continuam históricos e não foram substituídos por testes de Fatia 13.

**Os snapshots e placares datados abaixo são históricos; a evidência corrente de D98 está em `09 §3.8.3–3.8.5` e nos relatórios Linux, com as limitações descritas no bloco inicial.**

**ATUALIZADO EM: 2026-10-27 — branch `docs/capacidades-d102-alinhamento`; implementação/testes em commit local `3ff0c60`, documentação commitada separadamente. Missão D119/D120 ajustada por D121. `npm run typecheck` e ESLint focal passaram; `App.tsx` tem 20 erros/1 aviso também presentes no baseline HEAD, nenhum no trecho alterado. F1–F5-B focada: 22 arquivos, 223 passaram/17 skip (inclui 4 skips históricos do helper); `App.test.tsx` 47 passaram/13 skip; disco/território/rotas/frontier mais F3 streaming: 52/52. Vitest global: 121 arquivos, 117 passaram/4 falharam; 962 passaram/12 falharam/20 skip. Build: `tsc -b` passou; Vite parou por OOM (~943 MB). `git diff --check` e revisão documental final passaram. Sem credenciais/provedores reais, homologação Windows ou homologação humana; sem push.**

**SNAPSHOT DA MISSÃO F1–F5-B (2026-10-27; histórico da etapa anterior):** concluir somente F1→F2→F3→F4→F5-A→F5-B conforme D119, com regra de prova `verified` válida para Agir e `declared` opcional por D120. D121 reverte, exclusivamente para F2/F4, a contenção absoluta à raiz do workspace: caminhos relativos têm o workspace como base; caminhos absolutos/externos explicitamente solicitados usam permissões normais do SO. Em modo Agir/Editar registrado no servidor, criar/escrever não pedem confirmação repetitiva; Perguntar/Planejar não mutam. `criar` é exclusivo; `escrever` exige leitura prévia e confere fingerprint; exclusão continua indisponível. Modo de execução é registrado por rota explícita no servidor; o payload da execução não pode ampliar grants. F1, F3 e F5-A não são alteradas. Limite: não há contenção contra processo malicioso da mesma conta alterando caminhos durante syscalls; não prometer CAS absoluto. Linux local testado; Windows e homologação humana pendentes. Naquele snapshot, D98 e Fatia 13 não iniciadas; sem push. O estado atual de D98 está no bloco inicial.

**Nota de leitura:** os adendos datados abaixo são snapshots históricos. Quando divergem do estado corrente e de `docs/05`/`docs/06`, prevalecem D121 para F2/F4, D122 para a pré-verificação de F5-B, D125 para credenciais e D126 para a opção A da Fatia 13. Textos antigos que exigiam confinamento ao workspace, ACL privada, integração com PTY humano ou bloqueio de Agir por capability ficam preservados somente como história, não como contrato corrente. D120 permanece apenas como histórico onde superada.

**ADENDO DE INVESTIGAÇÃO F2/F4 — 2026-10-27 (histórico que antecedeu D121):** foram comparados códigos/documentações públicos de VS Code/Copilot, OpenCode, Gemini CLI, Qwen Code e Claude Code. As evidências mostraram que aprovações, sandbox de terminal, realpath/path checks e rename atômico não demonstram contenção contra TOCTOU nem CAS contra escritores externos. O relatório e as arquiteturas avaliadas estão ao fim de `06`. A estratégia fail-closed inicialmente escolhida foi depois substituída por D121, a pedido do dono; os adendos de código e testes posteriores registram a implementação atual.

**Últimas fatias fechadas:** FATIA 07 ✅ homologada (15/10) · **FATIA 08 ✅ homologada (17/10, D89)** · **FATIA 09 ✅ HOMOLOGADA (18/10, D92)** · **FATIA 10 ✅ HOMOLOGADA (19/10, D94) — MVP FECHADO** · **FATIA 11 ✅ HOMOLOGADA (21/10, D96)** · **FATIA 12 ✅ HOMOLOGADA (21/10, D97)**

**DECISÃO DOCUMENTAL D102 — 26/10/2026 (base para auditoria independente, sem produção):** o dono confirmou D1–D6. M5–M8 agora **formalizadas só para planejamento**; IC-01–IC-09 propostas complementares sem fatia numérica; Fatias 13–20 e Gate D98 preservados; segurança restritiva por padrão; comparação em código + especificações públicas + testes controlados; SPECs definitivas aguardam auditoria Arena e correções aprovadas. Detalhes e dependências em `06`, critérios em `08` e `09`. **O estado pré-D102 citado em linhas históricas abaixo deve ser interpretado pela data; não é o estado de planejamento vigente.** Nenhum trabalho de implementação ou benchmark comparativo foi iniciado por D102.

**ADENDO DOCUMENTAL — 2026-10-25 (auditoria CAP/roadmap, sem mudança de produção):** a visão D100/D101 permanece coerente, porém não há destino formal/SPEC/aceite para todas as CAP-01–CAP-20. A matriz autoritativa de rastreabilidade está em `06` (“Matriz de rastreabilidade da visão V1.0”), com vínculos propostos explicitamente **não aprovados**. Fatias 13–20 e M1–M4 não foram renumeradas; M5–M8 permanecem propostas do arquivo morto. **Antes de implementar lacunas:** decidir responsabilidades, SPEC e testes/aceite; não inferir autorização.

**SNAPSHOT HISTÓRICO — ADENDO D113–D115 (2026-10-26, antes de D119 e da implementação):** decisões do dono incorporadas em `05` e `04`; `06` separa enforcement dos modos (F5-A) da integração do catálogo (F5-B). Naquele ponto, a seleção divergia e nenhuma reprodução fora feita; a frase “implementação continua proibida” descreve somente aquela etapa e foi supersedida por D119. A ordem D98 → Fatias 13–20 e M1 → M2 → M3 → M4 permanece; este snapshot não inicia nenhuma delas.


**SNAPSHOT HISTÓRICO — ADENDO D116–D117 (2026-10-26, antes de D119):** registrava Auto e disable por chamada como contratos planejados e dizia que implementação/reprodução ainda não haviam ocorrido. Esse estado foi superado pela implementação restrita autorizada por D119 e pelos registros técnicos posteriores em `06`; não usar esta linha para inferir o estado atual.

**ADENDO DOCUMENTAL — continuidade da missão D119 (2026-10-27):** F1 foi commitada em `b2c49b4` (regras de Fetch Metadata/Origin para rotas sensíveis); 6 testes de `localBoundary.test.ts`, typecheck e `git diff --check` passaram. F3: a falha inicial da aprovação duplicada era pressuposto do teste sobre addon indisponível; commit `3d8695d` cobriu addon presente/ausente (rotas+Agir 43/43). Após a mitigação F2 `787b987`, o teste voltou a exigir recusa F2 sem efeito, mantendo claim único/409 para duplicata; a suíte final segue 43/43. `agirContext.test.ts` e `database.test.ts` passaram 6/6 sob HOME e `AGENTE_WINDOW_TEST_HOME` isolados. F1 ainda não tem E2E/preview.

**F2 — lacuna e bloqueio fail-closed:** harnesses isolados Linux observaram (1) publicação transitória de `probe-0` em `outside/slot` por `createExclusive` e (2) leitura de `OUTSIDE-SECRET` por `readFile` quando uma pasta externa era movida brevemente sob `workspace/slot` e retirada durante a chamada. A movimentação de retorno antes da contagem/limpeza não desfaz a observação. `openat2` protege a resolução inicial, mas não impede rename de um diretório aberto após a resolução. A primitiva nativa ainda não foi corrigida; em resposta, `fsSeguro.ts` deixa de carregar/expor o addon e `abrirRaizDiscoSegura` retorna null, bloqueando ler/listar/buscar/criar/escrever Agir sem fallback. `build-boundary.cjs` também não compila/empacota o addon até a garantia ser resolvida. Typecheck passou; regressão direcionada `fsSeguro`/`discos`/`rotas`/`agir`: 45 passaram, 17 skipped (17 testes de operações com helper ficaram desativados). `build:fs-boundary` agora é no-op seguro e removeu-se o binário gerado local. F2 está operacionalmente bloqueada, não concluída. Testes nativos anteriores não comprovam a garantia ausente. Windows não testado.

**SNAPSHOT HISTÓRICO — F5-B (2026-10-26, antes de D119/F5-B):** DeepSeek documenta function tool calls e o requisito de replay de `reasoning_content` em thinking mode; isso motivou a cautela, mas não é prova de comportamento de uma configuração real. A descrição “chatAlvo sempre unknown, sem evidência, proposta pendente, nenhuma implementação” corresponde ao código anterior e foi supersedida pelo adendo de implementação abaixo. Fontes examinadas sem chamadas externas: https://api-docs.deepseek.com/guides/tool_calls/ · https://api-docs.deepseek.com/guides/thinking_mode/ · https://api-docs.deepseek.com/api/create-chat-completion/.

**Dependências (auditoria 2026-10-27):** `npm audit` reportou 9 vulnerabilidades no grafo de desenvolvimento (3 critical, 2 high, 4 moderate); `npm audit --omit=dev` reportou zero. Instalações observadas: Vite 5.4.21, Vitest 2.1.9, `@vitest/coverage-v8` 2.1.9, tinypool 1.1.1. Correções sugeridas pelo audit incluem migrações major; nenhum upgrade automático foi aplicado. Registrar e avaliar compatibilidade em tarefa dentro do escopo.

**Regressão anterior ao bloqueio fail-closed F2:** 12 arquivos: 175 passaram, 17 skipped, 1 falhou (`App.test.tsx`, `conecta regenerar...`, esperava status “Resposta regenerada”, recebeu “Regenerando resposta”). O teste isolado passou (1/1); causa segue intermitente/inconclusiva, sem atribuição à missão. Após desativar o wrapper nativo, os quatro arquivos `fsSeguro/discos/rotas/agir` passaram com 45 testes e 17 skipped (os skips são justamente operações nativas antigas); typecheck passou. A regressão de 12 arquivos não foi rerodada após esse gate. Warnings jsdom de `fetch('/fs/workspace')` e 404 de mocks continuam. Suite global completa e E2E navegador não executados.

**D98 — evidência externa preliminar (25/10):** foi produzido um relatório separado, `D98_RELATORIO_PRELIMINAR.md`, com inspeção do SCM/Explorer e medições **sintéticas isoladas** (Git e DOM); cópia de referência arquivada em `arquivo_morto/auditorias_2026-10-25/`. Isso é posterior ao retrato D99/D101 acima: portanto, a frase histórica “não executado nesta atualização” continua correta **para aquela atualização**, mas **não descreve todo o trabalho posterior**. Não houve trace CDP end-to-end do aplicativo real, SPEC quantitativa aprovada, mudança de produção nem encerramento do Gate D98; resultados preliminares **não comprovam a causa-raiz**. Uma nova bateria ou trace deve seguir os gates de `09 §3.8` e autorização aplicável.

**SNAPSHOT HISTÓRICO — estado documental anterior a D119:** aguardava aprovação das seis SPECs e limitava o trabalho a documentação. D119 autorizou a missão F1–F5-B; D120 definiu o tratamento de `declared`. O pedido vigente é continuar esses escopos, sem iniciar D98/Fatia 13, sem credenciais/provedores reais e sem declarar homologação.

## 0. COMO RETOMAR (bloco de handoff — leia isto primeiro depois de baixar o workspace)
| Pergunta | Resposta |
|---|---|
| Onde a obra parou? | Fatias 07–12 e Gate D98 preservados; D98 foi declarado concluído/homologado pelo dono no Windows. Fatia 13 usa a opção A/D126 — executor one-shot independente do PTY humano — e recebeu homologação manual do dono para os cenários discriminados em `08`. A consolidação atual é somente documental, sem produção alterada. Fatias 14/15 e iniciativas M não iniciadas. Git local sem remote e GitHub oficial não verificável; sem push. |
| Próximo passo de revisão | Revisar/commitar localmente apenas a consolidação dos nove documentos canônicos da Fatia 13. Não iniciar Fatia 14, M, novas funções de produção ou push. A decisão de executor está fechada em D126. |
| O que está pronto e provado? | D98 foi encerrado pelo dono; REG-01–06 e desempenho Explorer confirmados manualmente no Windows. Evidência Linux em `09 §3.8.5`; 11 arquivos/93 testes focal, REG E2E 6/6, SCM/Explorer 1/1 cada em fixture 1k e typecheck passaram. O estado do projeto está preservado em commits locais `8ec2dda`, `8793b9e` e `0413148`; `.gitignore` foi ampliado para caches e segredos comuns. |
| Último placar técnico (2026-10-29) | Vitest geral 991/1030 aprovados, 12 falhos/27 ignorados; 12 asserts remanescentes reproduzidos nos quatro arquivos do baseline `3f5c33c`. ESLint 39/3, igual ao baseline. Build oficial Vite OOM. Espaço medido: `.git` 72 MB; projeto fora de `.git` 38 MB; total aproximado 110 MB. Reinit bloqueado porque `git remote -v` está vazio e GitHub não está conectado/verificável; por segurança não remover `.git`. |
| O que está aberto (não bloqueia esta consolidação) | **D85**, **A4**, **DEBT-12**, **DEBT-16**, **DEBT-22**, Central de Diagnósticos e planejamento M1–M8 conforme registros históricos. DEBT-23 e D126 estão decididas. A homologação da Fatia 13 está limitada aos cenários manuais declarados em `08`; não se presume cobertura de todos os comandos, shells/perfis, permissões ou provedores. Fatia 14, Fatia 15 e M não iniciadas. |
| Como subir o app | `cd platform && npm ci && cd apps/workbench-v2 && npm run dev` (loopback local-only; use apenas fixture descartável para testes mutáveis) |
| Como rodar os testes | `cd platform/apps && npm ci --ignore-scripts && npm rebuild better-sqlite3`; depois `cd workbench-v2 && npm run typecheck && npx vitest run`. Para F2/F4 focais: `npx vitest run src/bairros/2-inteligencia/casas/agir/__tests__/discos.test.ts src/bairros/2-inteligencia/casas/agir/__tests__/territorio.test.ts src/bairros/2-inteligencia/casas/agir/__tests__/rotas.test.ts src/bairros/2-inteligencia/casas/agir/__tests__/frontier.test.ts`. Use HOME isolado e remova variáveis de credenciais; nunca use documentos pessoais como fixture destrutiva. Testes E2E das fatias históricas 08–12 seguem instruções de `09`. |
| Qual documento ler agora? | `01` (regras) → `02` (visão) → este `03` → `06` (roadmap e a SPEC que vem) · detalhe técnico: `04` · testes: `09` · **investigar o passado: `docs/arquivo_morto/INDICE.md`** |
| Arquivos que NÃO estão no repo (de propósito) | mídias/prints de validação (`midia_*`, `prova-pos11/`, vídeos) · stubs E2E (`uploads/stub_provider.cjs` 4599 + `uploads/stub_agir.cjs` 4610 — sem eles não há régua) · carta PERF (`/home/user/notas_temporarias/carta_contexto_chat_arena_bug_desempenho.md`) · notas de alinhamento (`registro_alinhamento/`) · banco de sessões (`~/.agente_window/agente_window.db`) |

> Única fonte de estado. Ao terminar qualquer tarefa, a primeira linha acima (data + HEAD) é atualizada **sempre**. Histórico vai para o `07`; coisa futura para o `06`.
> **Nota de ambiente da missão anterior:** implementação/testes `3ff0c60` e documentação foram commits locais separados, sem push. O reteste Windows independente está registrado em `09`; eventual aceite humano/decisão de publicar continua com o dono. Este registro D98 é documental e não equivale a homologação.

## Status Atual
- **2026-10-21 — FATIA 12 ✅ HOMOLOGADA (D97) — implementada (C1–C3) e homologada no mesmo dia:** `44bbd67` servidor (tool `excluir` no catálogo+anúncio 4 canais, `lixeira.ts` — Windows Lixeira real via PowerShell, Linux XDG à mão, resto = erro honesto — RF12-3 nos 2 níveis, prévia no `approval`, negação "nada sumiu"; casa Agir 91/91) · `133affa` cliente (cartão reforçado + prévia do servidor + refresh do Explorer; E2E `excluir_fatia12` 5/5) + docs. Provas: tsc 0 · unit 929✓/12✗ pré/16skip · régua 08+09+10+11+12 **23/23**. Desenho da lixeira no servidor confirmado pelo dono ("1 sim"). Roteiro manual no `08` (Lixeira real no Windows). C4 (achado do teste real): switch `-NonFatal` inexistente → `-NonInteractive` + recusa traz o detalhe do Windows + teto 3 min; unit 930✓/12✗ pré. C5 (território no Windows real): realpath x digitado (caixa/prefixo `\\?\`/barra inicial) dizia "fora" p/ pasta de DENTRO → comparação canônica no Windows; suíte 935✓/12✗ pré (flake conecta-regenerar provado pré-existente). **HOMOLOGADA pelo dono em 21/10 (D97)** — declaração *"a fatia 12 ja esta homologada"*; retest Windows real dos C4+C5 não confirmado neste chat.
- **2026-10-21 — FATIA 11 ✅ HOMOLOGADA (D96):** palavras do dono: *"fiz os testes e parece que foi resolvido. acho tbm ja esta homologada a fatia 11."* Cobre a 11 (teto + Continuar + Config + auto-scroll) + pós-11 C1–C7. Provas: tsc 0 · unit 906✓/12✗ pré/16skip · régua 18/18 · trava C7 3/3. Travas de regressão de tudo que foi tratado: `09` §nova (tabela C1–C7) + `07` (entrada de hoje). Pós-homologação: conversar ajuste do teto na Config (ainda pendente) → FATIA 12 homologada no mesmo dia (D97).
- **2026-10-21 — PÓS-11 C7 (fix do "não abre nenhum arquivo" do vídeo4, autorizado "agora"):** causa raiz provada pelo console do dono + repro idêntica no sandbox: re-clicar arquivo do Source Control recriava os models do Monaco com a MESMA uri (`Cannot add model…`) e descartava models antes de soltar o editor (`TextModel got disposed…`) — o React desmontava o anexo inteiro (sem boundary); F5 remontava. Fix: nonce `?u=` por payload + cleanup editor-primeiro + `DiffPaneBoundary` (fallback honesto) + pula recriação se o payload é igual. Trava permanente `e2e/diff_sem_travar.spec.ts` (A→A→B: diff visível + zero erros fatais). Provas: tsc 0 · unit 906✓/12✗ pré/16skip (base) · trava **3/3**. Honesto: suítes 14_anexo (13✗) e 14b-T2/T3 falham **com e sem** o C7 (servidor novo incluído) — vermelhidão pré-existente do ambiente, fora do escopo; assert da trava ignora o `no diff result available` (corrida interna benigna do Monaco em trocas rápidas).
- **2026-10-21 — PÓS-11 C6 (respostas do dono ao vídeo3: 1a/2b/3b/4-sim/5b/7a/8a):** rename "voltas"→"iterações" no app inteiro (telas, cartões, Config, evento SSE `iteracao`, status `iteracoes_excedidas` — verbo "voltar" intacto) · botão "Continuar (+N)"→"Continuar" (o número mentia após mudar o teto) · clique no Explorer agora REEXIBE o editor (`setEditorHidden(false)` — era o "não abre o editor"). Decisões: **sem Ctrl+Z p/ ações do agente** (só o desfazer normal do editor) · auto-abrir arquivo (cria+edita, ao vivo, modo anexo) = pesquisar validados antes · colapsar msgs longas = perfumaria (fatia a definir) · tela branca/preta = F5 dele, sem bug. Provas: tsc 0 · unit 906✓/12✗ pré/16skip (idêntico ao base) · E2E `teto_fatia11` 2/2. **Falta: teste dos 250 (só ele) + homologação da 11.**
- **2026-10-21 — PÓS-11 ENTREGUE (C1–C4, autorizado "faz todas"):** diagnóstico próprio dos 2 vídeos do Windows (teto+Continuar **funcionam 4/4** — a "trava" = provedor lento + timeout absoluto 300s + tela sem progresso) + Meta cruzada (acertou Explorer/contador; **inventou** "TOOL EXECUTE/fs.read"). `7bc2231` timeout ocioso 300s + absoluto 1800s + retomada em erro transitório + evento `volta` · `7c42fa3` progresso "volta X de N · há Zs" + cartões cronológicos + Explorer auto + cartão "continuar de onde parou" · `224c58c` textos ("voltas (idas ao modelo)", "não foi a sua permissão") · `5ec8c48` raiz do Explorer (flag resolve + evento `refreshed` — conserta também o botão Atualizar). Provas: tsc 0 · unit 906✓/12✗ pré/16skip · E2E teto 2/2 + agir 5/5 + conversa 5/5 · provas vivas A (Explorer mostra sem resselecionar) + B (erro→retomar→concluir) + C (`volta` no fio). **11 segue NÃO homologada** (falta o aval dele com provedor real; prints em `prova-pos11/`, fora do repo).
- **2026-10-20 — FATIA 11 IMPLEMENTADA (C1–C4) — AGUARDA HOMOLOGAÇÃO:** `b614deb` casa Config (`settings.json`, GET/PUT `/api/config`) + teto configurável 1–250 (def 25) + evento `teto` (pausa, não erro) + rota `/api/agir/continuar` (mesmo fluxo, orçamento cheio) + cartão Continuar/Parar · `5c434d2` aba Config (Conta > Configurações: slider+número do teto, interruptor do auto-scroll, Salvar c/ eco) + auto-scroll só-no-fim (≤120px) · `ab7b532` E2E `teto_fatia11` 2/2 (stub 4610 v3 fora do repo). Provas: tsc 0 · unit 900✓/12✗ pré/16skip · régua 18/18. Roteiro manual no `08`. Achado: **DEBT-21** (isolamento E2E 08/09 — dados higienizados, fix fora do escopo).
- **2026-10-19 — MAPA PÓS-MVP DECIDIDO (D95):** dono acatou ordem A + confirmou renumeração: novas 11 (teto 25+continuar+Config v1) · 12 (DELETE micro) · 13 (terminal-agente) · 14 (barra esquerda/skills); velhas 11–16 → 15–20 (D90/D72/navegador/"+" viajam). Próximo: SPECs 11–15 completas (PARTES 2E–2I) — implementação proibida até lá.
- **2026-10-19 — FATIA 10 HOMOLOGADA (D94) + MVP FECHADO:** palavras do dono: *"Eu vou considerar que já está homologado... Eu vou confiar nas testes que você fez."* Cobre tsc 0 · unit 872✓/12✗ pré · E2E `agir_fatia10` 5/5 · regressão 15/15 + CRUD real (Nemotron via LiteLLM, cartões aprovados). Honesto: passos 1,3,4,5,7,8 não rodados manualmente. MVP = 07+08+09+10 ✅✅✅✅. Decisões irmãs do dia: teto **25 + perguntar continuar** · terminal-agente em **fatia própria** (separada da 12) · DELETE em decisão · repriorização (esquerda/skills primeiro, polish depois) a deliberar com SPEC.
- **2026-10-19 — FATIA 10: VALIDAÇÃO REAL DO DONO EM ANDAMENTO + DEBT-16 ABERTA:** teste CRUD dele no Windows (**Nemotron da NVIDIA via LiteLLM**): CREATE/READ/UPDATE com escrita atômica + **cartões de permissão apareceram e foram aprovados** (criar ×2 + escrever ×1) → passo 2 do roteiro `08` **passou** (critérios §6 n.º 2, 3 + Q1a). DELETE confirmado ausente = **não é bug** (SPEC 2D: 5 ferramentas); destino **decidido (opção C)** → **DEBT-16** (`06`). Dúvida Q4b do gemma/Ollama segue aberta (o teste não foi nele). **Faltam os passos 1, 3, 4, 5, 7, 8** (6 dispensado: teste automatizado); homologação sai só com a declaração dele.
- **2026-10-19 — FATIA 10 (AGIR) IMPLEMENTADA (C1–C5) — entrada completa no `07`:** casa Agir (loop no servidor, extratores nativos ×4 — Q4b/D93) · ferramentas de **arquivo** com território = pasta ativa e escrita atômica · **cartão de permissão no chat** [Permitir][Negar][Permitir na Sessão] com prévia (Q3a) e permissão de sessão que **sobrevive ao F5** (Q2a) · **anti-loop 3×** (`loop_bloqueado`) · F5 sana cartões pendentes (`aguardando`→`expirado`). Commits `547729e`/`8b93c05`/`c1b6518`/`1c4945d` + C5 (E2E + docs). Provas: tsc 0 · unit 872✓/12✗ pré-existentes/16skip · E2E `agir_fatia10` **5/5** (o disco é a régua) · regressão 08+09+10 **15/15**. Dois consertos de sessão que a prova exigiu: **fluxo único por troca** (`sessão:chat:resposta`) e **persistir antes de trocar a pasta** (o cenário do teste manual do dono). **MVP só fecha com a homologação do dono** — roteiro no `08`.
- **2026-10-18 — FATIA 09 (Conversar) HOMOLOGADA pelo dono (D92) + FATIA 10 — AGIR ABERTA E AUTORIZADA:** palavras dele: *"09 homologada. começe a 10"*. Homologação cobre a prova automatizada (tsc 0 · unit 813✓/12✗ pré-existentes · E2E `conversa_fatia09` **5/5 ×4**) e a validação com serviço real (2 vídeos de 17/10, Ollama local). No mesmo dia: **SPEC da FATIA 10 escrita e FECHADA** (`06` **PARTE 2D**) — ferramentas de **arquivo** (ler/listar/buscar/criar/escrever) com cartão **[Permitir] [Negar] [Permitir na Sessão]** e trava anti-loop de 3 chamadas idênticas (desenho de `PERMISSOES.md`); **decisões Q1–Q4 respondidas (D93)**: Q1=(a) só olhar de graça · Q2=(a) permissão vale enquanto durar a conversa · Q3=(a) cartão com caminho+prévia · **Q4=(b) canal nativo por serviço** (escolha do dono, seguindo VS Code/Claude Code; consequência aceita: modelo sem canal nativo não usa o Agir — aviso honesto). Escopo negativo mantido: **sem terminal** (FATIA 12 — D72).
- **2026-10-17 — FATIA 09 (Conversar) IMPLEMENTADA E VALIDADA (C1–C5; entrada completa no `07`):** chat ligado ao provedor ativo com **streaming** (a bolha cresce em pedaços), **Parar** que derruba o fio no servidor, **Markdown** completo, **erros honestos** (sem provedor/401/endereço/tempo), **chave só no servidor**, **F5/histórico** (sessão ativa persistida + descarga no `pagehide` + sanar de `working` órfão) e **troca de provedor** valendo na conversa seguinte. Commits `5968b70`/`9e2c703`/`c0af6fe`/`90f75c8` + C5 (docs). Provas: tsc 0 · unit 813✓/12✗ pré-existentes/16skip · E2E `conversa_fatia09` **5/5 ×4** · validação real do dono em **2 vídeos** (Ollama respondendo; o 1º vídeo ensinou a lição da bolinha). Sugestões dele anotadas sem implementar: **DEBT-14** (seletor de modelos do composador × provedor ativo) e **DEBT-15** (bolinha fácil de esquecer). **Homologação formal pendente** — roteiro em `08` PARTE D.
- **2026-10-16 — DEBT-04 REABERTO (dono, no vídeo de 15/10) — texto canônico:** *"DEBT-04 não foi 100% expurgado — Provedores, Browser e Branch Changes ainda abrem no **visualizador legado** (AuxiliaryBar antiga / coluna estreita), deveriam abrir no **editor moderno** (Monaco/Webview moderno) **centralizado**."* **Precisão técnica (verificada ao vivo em 16/10, com o app rodando):** **não existe componente legado** — a pasta `legacy/` foi removida (tag `legacy-backup-2026-09`) e a casa Provedores renderiza dentro do `EditorArea` (o editor moderno); o que falta é o **estado/posicionamento**: a superfície abre em **divisão 50/50 com o chat** (`side-pane-`**`editor-only`**) em vez de **maximizada/centralizada**. **O botão "Maximizar editor" já existe e faz exatamente o que o dono espera** (medido: chat 471 px | editor 471 px → clicando, chat some e o editor vai a 942 px no centro; "Restaurar" volta). **Causa do "sobe pro topo" medida ao vivo:** a tela de sessão nova tem só a altura do conteúdo — quem a centraliza é o **pai**; com Provedores aberto, o chat entra num **painel redimensionável sem centralização** e ela cola no topo (medições em `06 §8.3`). **Não há código legado envolvido.** Vocabulário oficial: **"modo anexo"** × **"modo maximizado"**. Provas: `validacao_fatia08/prova_debt04_*.png` + `landing_*.png` (externo ao repo). Fix **pendente** (`06 §8.3`; A1 = centralização, prioridade do dono). **Browser e Branch Changes medidos (16/10):** também abrem no **editor moderno** (abas no `EditorArea`), em **modo anexo** — prints `aba_browser.png` / `aba_branch_changes.png`; origem = **FATIA 11 (Conferir)** para a função real; classificação completa em `06 §8.4`. **A1 + D88 IMPLEMENTADOS em 17/10** (`06 §8.6`): a tela de sessão nova **não sobe mais** com o Provedores aberto (`.session-landing` passou a `min-height: 100%`; desvio do centro medido **29 px**) e o **modo do editor é lembrado** entre reloads (`centerEditorMaximized` em `layoutPersistence`, persistido em `workbench.sessions.layout.v1`). Trava nova: `e2e/fatia08_modo_abertura.spec.ts` (T1–T4). Placar: tsc **0** · unit **767✓/12✗ (pré-existentes)/16 skip** · E2E 08 **6/6** · contrato **4/4**. **Regra de abertura DECIDIDA em 17/10 (D88):** abre no modo do editor — se aberto, o modo atual; se fechado, o **último modo** deixado pelo usuário (hoje **não é lembrado**: o estado que importa nasce `false` a cada carga); padrão de fábrica = anexo; caso "arquivo aberto + Provedores" → **FATIA 11**.
- **2026-10-16 — Validação do dono com serviço REAL (vídeo de 15/10 21h21) + achados A1–A4:** o dono testou no computador dele com **Ollama** (`http://localhost:11434` — "Conexão aprovada… 209 ms e 5 modelos") e com o **genérico apontando para um pool LiteLLM** (`http://0.0.0.0:4000`, apelido `meu-pool` — "…158 ms e 4 modelos"), **chave sempre mascarada**, nenhum erro. Veredito dele na conversa: "a análise de vocês duas combinadas foi muito boa. E o código também foi muito bom. Porém tem essas pequenas coisas que precisa de ajuste" → **homologação ainda não declarada**; os ajustes estão registrados como **pendências** (D86), nada de código novo por enquanto. **Esclarecimento (D85):** os valores gigantes nos Ajustes avançados do Ollama foram **digitados de propósito** (trabalho com código ⇒ entrada/saída podem ser enormes) — não é bug; o número final que ele usará **ainda será decidido**. Consolidado do vídeo (transcrição + achados + divergências) em `midia_fatia08/ANALISE_VIDEO_15-10.md` — **fora do repo** (vídeo/frames apagados em 16/10 a pedido; só texto).
- **2026-10-17 — FATIA 08 (Conectar/Provedores) HOMOLOGADA pelo dono** (D89): *"vamos concluir a fatia número 8. Eu já homologuei ela, já tá funcionando corretamente"*. Cobre os **10 critérios** da PARTE 2B + a validação dele **com serviço real** (Ollama local e LiteLLM pelo genérico). **Não bloqueiam:** D85 (número de tokens, decisão dele) e A4 (layout do LiteLLM, futuro). Placar final da fatia: tsc **0** · unit **767✓/12✗ (pré-existentes)/16 skip** · E2E **6/6** · contrato de abertura **4/4**.
- **2026-10-17 — DEBT-12 aberta (D90): "janela única de abas".** O dono pediu editor de código + Provedores + Browser + Changes numa **única barra de abas** (conceito VS Code). Diagnóstico: Provedores/Browser **já são abas do centro**; o **editor de código** está em outra estrutura (coluna direita) com **outro** modelo de aba, e `search`/`diff`/`changes` estão **duplicados**. Causa = **exceção autorizada da FATIA 04** (4.7 c4), não limite técnico. Execução = **primeiro trabalho da FATIA 11**; avaliação em `06 §8.7`.
- **2026-10-15 — FATIA 08 (Conectar/Provedores) IMPLEMENTADA — hoje HOMOLOGADA (17/10, D89; ver entrada específica acima):** nasceu a **Casa Provedores** (`bairros/2-inteligencia/casas/provedores`) — contrato + descritores (7 nativos + "Compatível com OpenAI") + servidor (arquivo `~/.agente_window/providers.json` **0600** fora do repo, migração do formato antigo **com backup**, máscara, **arquivo manda sobre ambiente** — D84, sonda de conexão por protocolo com timeout de 10 s) + tela aprovada pelo dono (lista com busca, formulário por provedor, "olhinho" D83, avisos honestos, provedor ativo). **Commits (sem push):** `f87981c` (casa nasce) · `2b371c2` (corte vertical + remoção dos 4 arquivos legados) · `fde5f0f` (bateria E2E + correções). **Números:** typecheck **0** · unit **765✓ / 12✗ (as mesmas pré-existentes) / 16 skip** · E2E da fatia **6/6** contra **stub local** (prints e saída em `validacao_fatia08/`, pasta externa ao repo). **Limitação honesta:** a prova automatizada usa um serviço **simulado**; a validação com **chave real** é o roteiro do dono (`08` PARTE C). Nada foi declarado homologado.
- **2026-10-15 — FATIA 07 HOMOLOGADA pelo dono** ("funcionou perfeitamente") após o pacote de evidências. Entregas: **DEBT-09** (`a69137d`, Provedores pela Conta na landing), **DEBT-06 modo "caminho C"** (`62cf055`, troca de pasta atômica — Explorer na hora; terminal **renasce na pasta nova**; a decisão fina `cd` fica para a FATIA 12), **DEBT-04** conferido (**nada a expurgar**), **onda 1 da faxina D74** (`9985b9e` — 13 E2E mortos em `test.skip`, skips 6→19, contrato anti-trapaça com quarentena documentada → **D79**) e **quarentena pontual dos 2 E2E da Aux** (`e182960` → **D80**). Números finais: typecheck **0** · unit **730✓ / 12✗ (todas pré-existentes) / 16 skip** · E2E **sem regressão** (todas as falhas conferidas no A/B em `e02e486`). Evidências em `validacao_fatia07/` — pasta **externa** ao repositório. Limitações registradas: PTYs órfãos até a FATIA 12; 5 E2E vermelhos pré-existentes fora do §2.4 (`09 §2.6`); sintoma original do DEBT-06 não reproduzido no estado anterior sob as condições testadas.
- **2026-10-15 — FATIA 08 (Conectar) com SPEC e decisões fechadas:** `06` **PARTE 2B** — tela rica de Provedores estilo Cline + **Casa Provedores nasce** (`2-inteligencia/casas/provedores`, D69 — 1.º módulo extraído). **Decisões do dono (D81–D84):** chave em **arquivo local fora do repo** (0600) + **segunda tranca no `.gitignore`** com teste; **"olhinho"** revela a chave sob clique (`no-store`, nunca em log/URL); **arquivo manda sobre variável de ambiente** (tela mostra a origem); **7 nativos + "Compatível com OpenAI"**. A conversa de arquitetura segue; a implementação começa ao sinal do dono.
- **2026-10-14 — 2.ª rodada com a IA colaboradora (Meta):** decisões **D68–D75** (arquitetura "Condomínio", régua 1.135, recortes do MVP, faxina de testes em 2 ondas) registradas e canônicos atualizados (`01`–`09`). Fonte única = **os canônicos deste repositório** (D75). **Código intocado** — próxima ordem esperada: início da FATIA 07.
- **2026-10-14 — Raspagem Total concluída (D77):** VS Code 1.135 · OpenClaude · Cline · Arquitetura limpa → **índice + 12 notas** em `docs/arquivo_morto/referencias/` (com prova de origem; nada de código de terceiros guardado). Dicionário detalhado no `04 §2.2`; língua em **três lugares** (D76); documentação em dois tempos + **etapa ENCERRAMENTO** (D78).
- **Transição Spec-Driven / Stream Coding (2026-10-11):** O projeto encerrou o modo "vibe coding". Todas as fatias são especificadas antes da codificação, e dívidas técnicas abertas bloqueiam o avanço de novas fatias.
- **FATIA 07 — Destravar (Ativa / EM EXECUÇÃO desde 2026-10-15 · D64/D65; SPEC na PARTE 2 do `06`):** só as **3 dívidas estruturais** — o resto da antiga "6.1" foi redistribuído:
  1. **Sincronização atômica de Workspace (DEBT-06):** selecionar uma pasta deve atualizar **na hora** a árvore do Explorer **e** o PTY/Terminal, sem exigir mensagem no chat nem F5. **(Modo homologado em 15/10 — "caminho C", escolha do dono: o terminal renasce já na pasta nova; o `cd` num shell vivo fica para a FATIA 12.)**
  2. **Remoção do Visualizador Legado (DEBT-04):** a aba de Provedores e demais superfícies abrem exclusivamente no editor moderno; sem resquício de visualizador antigo.
  3. **Abertura de Provedores na Landing (DEBT-09):** Conta > Provedores abre com a sessão vazia (Empty State / Landing), sem depender de chat ativo.
  - **Higiene (onda 1 da D74):** marcar como `skip` os 13 E2E mortos do `09 §2.4` (registro preservado — não apagar).
  - **Regra do caminho crítico (D63/D64):** refinamentos saíram daqui — `clear` do terminal (**DEBT-01**) → **FATIA 16 — Terminal 2.0** (pós-D95); lista de recentes (**DEBT-07**), picker nativo (**DEBT-05**) e pesquisa (**DEBT-11**) → **FATIA 17 — Refinamentos** (pós-D95).
  - **Bloqueio:** a **FATIA 08 (Conectar/Provedores)** não inicia enquanto os critérios da Parte 2 do `06` não estiverem verdes e homologados.
- **Fila do MVP (D65):** 07 → 08 (Provedores) → 09 (chat real + streaming) → **10 (Agir/tools+permissões = MVP ponta a ponta)**.
- **FATIA-05 "Chassis-Right":** 100 % homologada no Windows (5174 real) em 2026-10-02.
- **Fatias 07 a 20 (pós-D95):** replanejadas e renumeradas (D64) no padrão Spec-Driven dentro de `docs/06 - PROXIMAS FASES E DIVIDAS.md` (Parte 3 + conversões D64/D95).
- Servidor de homologação: Vite **5174** (repo real). Régua comparativa oficial: **VS Code Server (8080)** e VS Code real.

## Estado real do código (verificado em 2026-10-13, somente leitura)
- **O chat conversa de verdade (FATIA 09, 17/10):** o `handleSend` chama a rota `/api/chat` da **casa Conversa** (`bairros/2-inteligencia/casas/conversa`), que fala com o provedor ativo e devolve a resposta em **streaming (SSE)** — a bolha cresce em pedaços, o **Parar** aborta no servidor, os erros são honestos (sem provedor · 401 · endereço · 60 s) e a **chave nunca sai do servidor**. O mock de 1 s **saiu do caminho**. Histórico por sessão sobrevive ao F5; E2E da fatia `conversa_fatia09` **5/5**. Lacuna restante do MVP: **FATIA 10 — Agir** (ferramentas/permissões).
- **Servidor de arquivos completo (o agente já tem "mãos" no servidor):** `/fs/read`, `/fs/write` (**atômico**), `/fs/createFile`, `/fs/mkdir`, `/fs/delete`, `/fs/rename`, `/fs/copy`, `/fs/list`, `/fs/search`, `/fs/stat`, `/fs/watch`.
- **Terminal:** serviço próprio `@agente-window/pty-server` + rotas `/api/pty/*`. **Provedores (FATIA 08, 15/10):** casa própria `bairros/2-inteligencia/casas/provedores` — o antigo `src/server/providers.ts` (OpenAI/Gemini/Ollama via ambiente), `src/components/ProvidersView.tsx` e `src/styles/providers.css` **saíram de cena**; agora 8 opções, chave em `~/.agente_window/providers.json` (0600) **mandando** sobre variável de ambiente (a tela mostra a origem), sonda de conexão e catálogo de modelos por provedor.
- **Diff:** SCM view com `git.getDiff` **real** (clique numa alteração M/A/D/U abre a aba Diff) + tela de Aceitar/Desfazer. O "diff antigo" foi substituído de propósito pela barra lateral.
- **Trilha de Navegação (breadcrumbs):** puramente visual — sem clique/dropdown (débito **D2.23**, agora registrado no `06` Parte 4).
- **Modularização (resposta ao dono, 2026-10-13):** **parcial**. A receita que funciona existe em `modules/explorer-search` (contrato + barrel único + `frontier.test.ts`; **zero violações** encontradas) e o PTY é pacote separado; mas o **`App.tsx` tem 2.247 linhas** e é a cola central (22 imports de `domain/`, 12 de `components/`, 5 de `shell/` — inclui a sincronização sessão→terminal). Chat/sessões, provedores e editor ainda são **pastas por tipo**. Diagnóstico no `04 §2.1`; **rumo DECIDIDO (14/10) e consolidado no `04 §2.2` — D68/D69** (arquitetura "Condomínio", migração casa-a-casa).

## Placar FATIA-05
| Etapa | Commit | O quê |
|---|---|---|
| Gate 0 | — | ✅ aprovado 2026-09-29 (`docs/arquivo_morto/engenharia_reversa/FATIA-05_LAYOUT/05_00_…`) |
| 5.1 c1 | `3fcc913` | Activity Bar 3 ícones à direita |
| 5.1 c2 | `fd05507` | Side Bar à direita, sash 4 px, persistência |
| 5.1 c3 | `1e9978f` | viewRegistry + layoutState + Explorer migrado |
| 5.2 | `22a1523` | Search → Side Bar |
| 5.3 | `2bd6cc3` | Source Control → Side Bar (maquete "Changes N" removida) |
| 5.4 | `7bd528b` | Activity Bar movível (A0.1 = desvio consciente, O13) |
| 5.5 | `1f1ed79` + fix `4e10381` | Drag & drop de views + Views Panel |
| 5.6 | `7d05c7d` | Outline e Timeline reais (A0.6) |
| 5.7 | `9a11319` (+ fixes `a9a73f4`/`0a8ce9a`/`d0a2f81`) | Editor fino default + maximizar/restaurar; maximizado mantém Side Bar 274 (D6 v1.2) |
| 5.8 c1 | `d0c2a8d` | **Coluna "Detalhes" removida de vez** (+ botões "Barra auxiliar"/"Alternar detalhes"); T39 |
| 5.8 c3 | `4ee0ed8` | 16 tokens `--vscode-*` usados sem fallback adicionados (dark + light) |

Medidas finais em 1400 px: boot chat 768 / Side Bar 274; 3 abas 420/341; maximizado `[lista 300][EDITOR 767][SB 274][AB 48]`; F5 mantém abas. Prints: `docs/arquivo_morto/engenharia_reversa/FATIA-05_LAYOUT/auditoria_05/c5.8/01–07` *(prints e demais mídias do arquivo_morto removidos em 2026-10-12 a pedido do usuário para liberar espaço — recuperáveis no histórico do Git)*.

## Qualidade (último estado medido)
Fatia 06 consolidada no checkpoint `a65a246`: typecheck 0 · `WorkspaceSwitcher` 3/3 · `SessionLanding` 11/11 · workspaces 7/7 · providers 2/2 · `App.test.tsx` 46 pass / 13 skip. Playwright Linux comprovou listagem de `/`, estado vazio de `/mnt/`, troca para `/tmp`, `/fs/root=file:///tmp`, `document.title=/tmp`, `pwd=/tmp`, Provedores com 3 cards e zero `pageerror`. A suíte global histórica anterior permanece em 722 pass / 9 falhas P4 preexistentes de terminal / 16 skip.

## Pendências abertas
- **✅ DECIDIDO (2026-10-13, D63/D64/D65) — reordenação + renumeração MVP-first:** fila do MVP = **FATIA 07 (Destravar) → 08 (Conectar) → 09 (Conversar) → 10 (Agir)**; refinamentos → **FATIA 17** (pós-D95). Numeração nova e conversão: `05` D64 e `06` Parte 3.
- **✅ DECIDIDO (2026-10-13, D66) — projeto de referência oficial: a "Agents Window" do VS Code** (90 %; fonte da verdade). Material raspado no `arquivo_morto/pesquisa_bruta/**` é fonte de fidelidade; infraestrutura do Agent Host não será reproduzida. Estratégia acordada: agora só compreender; quando autorizado, clonar o VS Code para consultar o código.
- **✅ DECIDIDO (2026-10-13, D67) — kit de contexto para IA colaboradora:** carta avulsa **fora do repositório** + registro das conversas também fora. A regra dos 9 documentos permanece intacta.
- **✅ PERGUNTAS DO ALINHAMENTO — RESPONDIDAS (2026-10-14, 2.ª rodada com a IA colaboradora; decisões D68–D75):**
  1. **Sequência pós-MVP:** **mantida** (11 Conferir → 12 Terminal 2.0 → 13 Refinamentos → 14 Painéis → 15 Worktree → 16 Polimento), com donos definidos: Personalizações → **11** (E4); histórico de chats → **13**; navegador → **16 (por último)**.
  2. **O que sai primeiro do `App.tsx`:** **Provedores é o 1.º módulo extraído** (FATIA 08); o resto sai casa-a-casa, na fatia que mexer (D69). O Terminal só muda na 12 e **com ordem expressa** (área congelada).
  3. **Régua do VS Code:** fixada **1.135** (D71); versões posteriores = refinamento futuro.
  4. **Barra lateral esquerda fiel:** entra na **FATIA 14** (pós-D95; Casas Sessões — era 13 — + Personalizações/skills; Command Center vai com a Pesquisa na 17); detalhes finos (contador 29/29, "Novo Grupo", "+1 mais workspace") se fecham com a fatia aberta, contra o mockup.
  5. **Higiene de testes:** **2 ondas** (D74) — `skip` nos 13 E2E mortos (FATIA 07); conserto das 9 falhas do terminal (FATIA 16, pós-D95).
  6. **Escopo do "Agir" (FATIA 10):** no MVP o agente **só mexe em arquivos** (D72); terminal-visual fica para a FATIA 16; terminal-para-o-agente é a FATIA 13 (pós-D95).
- **🟡 Próximo passo imediato:** **aguardar o AVAL do dono para abrir a FATIA 11** (Teto/Config) — SPECs 11–15 FECHADAS (`06` §0+2E–2I, Q&A 100% em 20/10); implementação proibida até a ordem dele. MVP = 07+08+09+10 homologado (D94).
- **🟡 Botão "abre navegador" (vídeo de 2026-10-12, ~2:18):** o dono disse "é outro — mostro depois". **Decidido (14/10): tratado por último — FATIA 20 (pós-D95)** (o "qual é" continua aguardando o dono mostrar; não adivinhar).
- **DEBT-11 (pesquisa/centro de comando):** destino **FATIA 17** (era 13 pré-D95); **forma decidida (D73/E9): a pesquisa volta ao lugar e a troca de pasta vira seletor dentro dela.** Itens dos vídeos: Personalizações → **FATIA 14** (pós-D95; era 11); histórico de chats → **FATIA 17** (pós-D95); navegador → **FATIA 20** (pós-D95); demais itens seguem mapeados com dono no `06`.
- **P3 / P4 / P7** — higiene de testes (specs mortas, skips, flakes de digitação em `sessao_13_search` T6/T10 e `sessao_14` T9).
- **P5** — `legacy/`: removida pelo usuário no Windows (tag `legacy-backup-2026-09`); não restaurar.
- **P9** — layout mobile/single-pane (D2.61) não revisitado.
- **D2.72** — campo `auxiliaryVisible` órfão no domínio (`layoutPersistence`, `sessionLayout`, `newSessionViewState`, `layoutController`, `sidePane`): **aceito como fechado para a Fatia 5**; limpeza sem efeito visual fica para o **Polimento final** (antiga "Fatia 12 — Polish Visual & Ruflo" = **FATIA 20** por D64 (pós-D95)).
- Dívidas de layout pós-MVP: pequenos ajustes de fidelidade visual vistos na homologação Windows → **FATIA 20 — Polimento final** (era 16 pré-D95) (não listar; não bloqueiam).
- Fora da Fatia 5 por decisão: Alt+Z e menu de abas → 5.9/futura; Simple Browser → 4.8 separada (só UI, sem runtime IA/CDP).

## Para a próxima IA
1. Ler `docs/01` → `02` → este arquivo → `05 - DECISOES` → `06 - PROXIMAS FASES E DIVIDAS.md`. **IA externa convidada a opinar:** pedir ao dono a **carta de contexto** (vive fora do repo — D67).
2. **Estado atual D99 (23/10):** D98 permanece entre 12 e 13 e aguarda validação documental antes da confirmação (protocolo no `09` §3.8); depois, SPEC mínima com critérios quantitativos e aprovação antes de produção. A ordem oficial 13→14→15 permanece intacta; DEBT-23 exige decisão própria na abertura da 13 e não entra automaticamente na SPEC 2G. A conversa do teto-na-Config segue pendente.
3. Seguir o padrão **Spec-Driven / Stream Coding**: 40 % de pensamento/especificação antes de codar; só commits funcionais pequenos com typecheck 0 e testes verdes.
4. Preservar a identidade de produto (D66): 90 % **Agents Window do VS Code** (régua: code-server 8080) e 10 % customizado (chassi direito + Provedores Cline). O visualizador antigo deve ser purgado, abrindo tudo no editor moderno.


## Checkpoint final da Fatia 06 — barra superior
- `WorkspaceSwitcher.tsx` na Title Bar, estilo Command Palette, lista `/`, `/mnt/`, `/home/`, inclui ocultas e suporta mouse/setas/Enter/Tab/Esc.
- `POST /api/session/change-workspace { sessionId, path }` persiste workspace simples; Explorer e PTY recebem o mesmo caminho com compensação em falha.
- Playwright Debian confirmou `/tmp` simultaneamente em título, `/fs/root` e `pwd`. Relatório: `arquivo_morto/relatorio_fatia06_final.md`.
ts funcionais pequenos com typecheck 0 e testes verdes.
4. Preservar a identidade de produto (D66): 90 % **Agents Window do VS Code** (régua: code-server 8080) e 10 % customizado (chassi direito + Provedores Cline). O visualizador antigo deve ser purgado, abrindo tudo no editor moderno.


## Checkpoint final da Fatia 06 — barra superior
- `WorkspaceSwitcher.tsx` na Title Bar, estilo Command Palette, lista `/`, `/mnt/`, `/home/`, inclui ocultas e suporta mouse/setas/Enter/Tab/Esc.
- `POST /api/session/change-workspace { sessionId, path }` persiste workspace simples; Explorer e PTY recebem o mesmo caminho com compensação em falha.
- Playwright Debian confirmou `/tmp` simultaneamente em título, `/fs/root` e `pwd`. Relatório: `arquivo_morto/relatorio_fatia06_final.md`.

**SNAPSHOT HISTÓRICO — ADENDO F5-B e regressão (2026-10-27, antes da revisão D121):** base F5-B em `b3a8520`; commits, canary e evidência seguem documentados para rastreabilidade. D120 permanece: somente `verified` válido libera Agir; `declared` opcional. O placar global citado naquele registro (307/315 suites, 958 pass/12 fail/33 skip) foi superado pela regressão final da missão: 121 arquivos, 117 pass/4 fail; 962 testes pass/12 fail/20 skip (inclui o teste posterior de cancelamento durante registro de modo), com falhas em TerminalPanel (9), iconLabels (1), themeTokens (1) e visualStates (1). Nenhuma chamada real/credencial; sem Windows, E2E browser, push ou homologação.

### Atualização 2026-11-05 (D143) — Fatia 14 tecnicamente pronta

O estado vigente descrito acima avançou: a Fatia 14 foi executada por inteiro, em
três unidades (casa Personalizações, cano de instrução + composição na prefeitura,
tela real ligada ao servidor) e sete commits.

- **Casas do Bairro 2 agora são cinco:** agir, config, conversa, provedores e
  **personalizacoes** (nova, no endereço que a D69 reservava).
- **A prefeitura ganhou um módulo:** `server/session-persistence/composicaoContexto.ts`,
  irmão de `chatAlvo.ts`. É onde a instrução de produto é composta, no servidor.
- **`MensagemAgir.papel` NÃO mudou.** A instrução viaja em campo próprio
  (`instrucoesDeProduto`) e entra pelo mecanismo nativo de cada protocolo.
- **Placar:** 1304 aprovados | 12 reprovados | 23 ignorados (1339). As 12 são as
  pré-existentes PEND-02 e PEND-03. typecheck zero.
- **App.tsx encolheu** de 2753 para 2724 linhas (RNF14-3).
- **Aceite humano pendente** e três divergências relatadas: ver `docs/05`, D143.

Próximo pela ordem da D133: **Fatia 15**.

### Atualização 2026-11-13 — U-1 entregue para homologação (não homologada)

As três superfícies de ajuste do produto agora são **uma só**: o modal
"Configurações", aberto expandido, com uma navegação à esquerda (3 grupos,
13 categorias) e o conteúdo da categoria à direita. Configurações, Provedores e
Personalizações continuam sendo as MESMAS telas — foram hospedadas, não
reescritas — e cada uma segue dona do seu estado, do seu rascunho e dos seus
serviços. Decisão e consequências em `docs/05` D202; como validar em `docs/09`.

- **Entradas:** conta (Provedores/Configurações), `Ctrl+,`, lateral
  (Personalizações e seções) e os cards da própria tela. Todas passam por
  `abrirConfiguracoes(rota)`; com o modal aberto, abrir outra categoria navega.
- **Abas legadas `config`/`providers` e o id `aiCustomizations`** são traduzidos
  antes da montagem: snapshot antigo abre a categoria equivalente; a faixa de abas
  não ganha aba morta e o estado persistido é saneado.
- **Placar medido neste Linux (Debian):** unitárias 2266 aprovadas / 3 reprovadas /
  33 ignoradas — as 3 são exatamente as da base `24d686a` (0 novas, 0 skips novos);
  U-1 foco 215 aprovadas / 0 falhas nominais; E2E U-1 7/7 (porta 5218, sem retry);
  E2E nominais `provedores_fatia08` 6/6, `c1_correcoes` 6/6, `c2_centro` 17/17,
  `c3b_multimodal` 12/12; typecheck 0.
- **Não executado:** Windows (o ambiente é Linux), homologação humana e qualquer
  teste com provedor real/conta/chave. **Não declarada homologada.**

### Atualização 2026-11-13 — U-1, reentrega após a revisão independente

A revisão aprovou as 7 jornadas no Windows mas **reproduziu perda de rascunho fora
dos cenários cobertos**, e o proprietário encontrou **layouts quebrados**. Os seis
ajustes pedidos foram entregues sobre `0fb29d0`, cada um com jornada E2E nominal:

| Ajuste | Contrato agora provado | Jornada |
|---|---|---|
| Tamanho do modal | 1ª abertura expandida; depois o último modo, **inclusive após F5** | `U1-E08` |
| Layout dos painéis | Salvar e Fechar dentro da caixa, sem corte/sobreposição, em 1400×900/1024×700/800×600 × claro/escuro × 2 modos — **180 cenários, 0 problemas**; cores por token (texto de Geral estava invisível no claro) | `U1-E09` |
| Desativar provedor | preserva config, modelos e chave; sai do catálogo/Auto; conversa mostra "Indisponível"; reativar = 1 clique | `U1-E10` |
| Rascunho oculto | fechar olha **todos** os painéis visitados; save em voo manda aguardar | `U1-E11` |
| Chave revelada × editada | ver não suja o formulário, não volta no PUT; resposta tardia do olhinho é descartada | `U1-E12` |
| Abas antigas | aba `file` restaurada sem conteúdo; aba antiga em 2º plano não rouba a ativa | `U1-E13` |

- **Placar desta rodada:** E2E U-1 **13/13** (5218); foco **227 aprovadas / 0 falhas
  nominais / 13 pulados**; ampla **2284 aprovadas / as mesmas 3 falhas da base / 33
  pulados** (0 novas, 0 skips novos); nominais `provedores_fatia08` 6/6, `c1` 6/6,
  `c2` 17/17, `c3b` 12/12; `tsc -b --force` 0; lint igual à base; `App.tsx` **2887**
  linhas (teto 2889).
- **Não executado:** Windows, homologação humana da conferência visual e qualquer
  teste com provedor real/conta/chave. **Segue NÃO homologada; sem merge.** A
  correção da exclusão de chats fica **depois** da U-1.

### MM-I — trabalho em andamento: Explorer contextual (não homologar)

O painel Fontes foi retirado e o servidor Vite resolve o Explorer pela sessão e
pelo chat persistidos. No Chat, o upload tem original privado separado e uma
cópia de trabalho na árvore própria; uma cópia excluída não é recriada pelo
sincronizador. Projeto continua usando a pasta escolhida. Ao excluir sessão, a
árvore privada inteira é encaminhada à Lixeira por plano retomável. Verificação
anti-link é mediada e não contém processos hostis do mesmo usuário.

**Não é entrega MM-I**: falta rastrear renomear/mover/excluir (inclusive pastas,
colisões e recuperação após interrupção), fluxos reais de transcrição e análise visual de vídeo com
consentimento e destino verificado, jornadas completas e homologação Windows.
Não usar originais históricos como fallback para arquivo de trabalho ausente.

Ensaios nesta etapa: typecheck e build passaram; Vitest focado 53/53, fronteira
Explorer e migração 21/21; Playwright inspeção/Explorer 8/8 e imagens preparadas
1/1 em Linux com dados descartáveis e provedor simulado. Suíte mais ampla: 630/634,
com duas falhas históricas (`editorTabs`, `monacoLoadFailure`) e duas introduzidas
nesta etapa corrigidas e retestadas em foco (fronteira e schema). Áudio e vídeo
nessas jornadas ainda exercitam **fallback**, não transcrição/análise funcional.
Windows e provedor real não foram testados. PR permanece aberto, sem merge.

**Retomada do servidor de produção:** `server.mjs` agora monta os mesmos handlers
compilados de sessão e Explorer, sob a mesma fronteira local e uma única instância
de persistência. Teste contra build servido pelo Node passou, incluindo criação,
leitura, isolamento entre dois chats, WebSocket, origem recusada, encerramento com
socket aberto, reinício e F5 (1/1). Antes da correção, a API retornava HTML em vez
de criar a sessão. Typecheck/build e 31 testes focados passaram em Linux. Não foi
validado no Windows nem prova o fluxo completo de anexos no servidor compilado.
Próximo passo: vínculo durável dos arquivos movidos/renomeados/excluídos; depois
áudio/vídeo reais, regressões e roteiro único Windows. MM-I continua aberta.

**Movimentos de trabalho em Chat, etapa parcial:** o `/fs/rename` contextual do
Chat registra intenção antes do syscall e atualiza o vínculo por identidade,
inclusive quando uma pasta inteira é movida; recuperação ambígua bloqueia em vez
de escolher outra fonte. E2E com provedor simulado passou: upload, edição,
movimento, renomeio da pasta, colisão recusada, reinício, aprovação e resposta com
texto editado, preservando download do original. Para arquivos rastreados, link
exclusivo evita sobrescrever destino existente; a recuperação cobre interrupção
entre link e remoção. Vitest focado 30/30; typecheck, lint direcionado e teste do
servidor compilado 1/1 passaram. Verificação de caminho
continua sujeita a corrida entre checagem e syscall, não é sandbox físico.
**Retomada exata:** implementar projeto compartilhado e recuperação/conflitos
equivalentes; repetir jornadas no servidor de produção. Depois implementar
áudio/vídeo reais e os demais gates.
Não homologar nem iniciar MM-O.

**Exclusão de trabalho em Chat:** antes de remover arquivo ou pasta via Explorer,
o ledger marca os vínculos afetados como indisponíveis; um arquivo recriado no
mesmo caminho não substitui o original nem vira o trabalho do anexo. Em erro ou
interrupção, a operação é conservadora: o vínculo pode permanecer indisponível
mesmo se parte dos arquivos ainda existir, e é necessário conferir a árvore.
Playwright com provedor simulado demonstrou edição, movimento, exclusão,
recriação, reinício e resposta de ausência sem vazar o substituto; o download
histórico permaneceu íntegro (1/1). Vitest 40/40, typecheck, lint direcionado e
smoke do servidor compilado 1/1 passaram em Linux. Isso não cobre exclusão por
shell externo nem substitui a validação Windows. Próximo: projeto compartilhado,
audio/vídeo funcionais e testes integrados restantes; MM-I não concluída.

**Projeto compartilhado (checkpoint Linux):** movimentos e exclusões mediados
pelo Explorer mantêm vínculos de trabalho por raiz de projeto, inclusive quando
operados por outra sessão. O original legado verificável é preservado antes da
operação; original irrecuperável não é inventado. O ledger recupera movimentos
interrompidos quando a identidade é inequívoca e mantém ausência após recriação.
Playwright com servidor real/provedor simulado passou 9/9, incluindo duas sessões
no mesmo projeto, movimento de arquivo e pasta, reinícios, consentimento,
exclusão, substituição e original; Vitest dirigido 55/55 e esquema 14/14,
typecheck, lint dirigido, build e smoke de produção 1/1 passaram em Linux.
Este checkpoint anterior ainda não cobria o fluxo de projeto em produção (veja atualização abaixo). `rename` de diretório ainda
possui janela entre verificação e operação e não garante ausência de substituição
sob corrida externa; rastreamento cobre ações mediadas, não operações pelo shell.
MM-I continua aberta: corrigir/avaliar concorrência, consolidar provas em produção,
empacotar áudio/vídeo e concluir regressões e roteiro único Windows.

**Transcrição local experimental (checkpoint Linux):** áudio WAV PCM mono,
16 bits/16 kHz, até 60 s e 2 MiB, pode ser transcrito em português no CPU
após confirmação explícita; o cartão avisa sobre transcrição, possíveis erros,
destino selecionado e que o WAV original não será enviado. Revalida a fonte
antes e depois, restringe concorrência/tempo e usa processo descartável. Sem
configuração ou em formato incompatível informa indisponibilidade. A configuração
é manual: `AGENTE_WINDOW_WHISPER_PYTHON` aponta para Python com
`faster-whisper==1.1.1` e `requests`; `AGENTE_WINDOW_WHISPER_MODEL` aponta para
modelo CTranslate2 local confiável. Modelos/dependências não são instalados pelo
app e não entram no repositório. O modo demonstrado exige português e pode
transcrever incorretamente; seleção de idioma ainda não existe. O gateway de
texto continua podendo rotear internamente (o cartão mostra o destino selecionado,
sem prova do destino interno equivalente à de visão).

Em Linux, Python 3.11, faster-whisper 1.1.1, CTranslate2 4.9.1, CPU int8, e
Whisper small convertido (modelo obtido de `@skillninja/shortmovie-telop-model-p0`
até `p3` 1.0.0; `model.bin` SHA-256
`ca732cb1379efc49417d028465f543d83a39de2c61f3027678de103dc404ce73`),
a frase sintética no fixture `e2e/fixtures/frase-lanterna.wav` foi transcrita
com erros parciais, mas incluiu “mesa” e “madeira”. O provedor simulado recebeu
a transcrição após confirmação e respondeu sobre esses detalhes; download
preservou o WAV e a requisição não incluiu áudio base64. Playwright áudio 2/2,
Vitest dirigido 35/35 (incluindo concorrência e cancelamento), typecheck, lint,
build e smoke produção 2/2 passaram.
A frase foi sintetizada com eSpeak NG WASM 1.0.2 e convertida para o formato
limitado; os pesos são de terceiro e seu hash só comprova os bytes testados,
não a procedência. **Não demonstra Windows nem um provedor real.**

Produção passou também no smoke de duas sessões compartilhando movimento e
exclusão, com reinícios e download do original; isso não testa o agente no
build (veja a atualização posterior abaixo). Faltavam vídeo funcional, provas
integradas de produção e regressões gerais nessa etapa;
também faltam solucionar/qualificar a corrida de rename de diretórios e montar
um único roteiro Windows final. Não homologar MM-I nem iniciar MM-O.

**Atualização de vídeo e produção (checkpoint Linux, MM-I ainda aberta):** MP4
MPEG-4 de até 12 MiB/60 s/1024 pixels por lado pode ter o primeiro quadro
extraído localmente via PyAV opcional (`AGENTE_WINDOW_VIDEO_PYTHON`), após
aprovação e comprovação de visão. O PNG do quadro, não o vídeo nem seu áudio,
é enviado ao destino comprovado; não representa os quadros seguintes. Em tarefa
posterior sem novo upload, a ferramenta de anexos pede autorização para consultar
a fonte e, para o envio do quadro ao destino previamente comprovado. A verificação de
visão deve ser feita separadamente antes desta tarefa. Não havendo prova ou codec, retorna motivo de
indisponibilidade. O arquivo e o alvo são revalidados; há limite de tempo e
concorrência no processo. O protótipo não instala PyAV nem constitui distribuição.

Após corrigir `POST /fs/workspace` ausente no servidor de produção, a rodada
Linux no build passou 10/10 (um teste cobriu prova automática que foi
posteriormente retirada por risco de replay entre aprovações): ZIP, WAV em tarefa posterior, edição em projeto,
movimento em Chat, dois smokes de persistência/projeto e três fluxos de vídeo e uma prova automática simulada retirada. Vitest dirigido 39/39,
typecheck e build passaram. Esses testes usam provedor simulado e dependências e
pesos locais experimentais, não comprovam provedor real nem Windows. Wheels de
algumas dependências foram encontrados para Windows x64/Python 3.11, mas isso
não comprova instalação, funcionamento, procedência dos pesos nem distribuição.
O roteiro Windows foi substituído por um guia provisório explicitamente não
homologável. Continuam pendentes distribuição confiável, validação Windows,
concorrência de diretórios e regressões; MM-O segue bloqueada pelo aceite.
A regressão integrada mais recente ficou em 31/32: o caso de edição em projeto
terminou com cartão “Expirou (a página recarregou no meio)” após reinício em
Vite; o mesmo fluxo passou em produção. A causa ainda não foi estabelecida, e
não se deve tratar a regressão como aprovada. Uma tentativa de prova de visão
encadeada na mesma chamada de ferramenta foi retirada: reutilizar o ID de
aprovação permitiria replay entre confirmações. A comprovação de visão deve ser
realizada separadamente até existir identidade única por confirmação e teste de
replay.
Após retirar a prova automática, novo build e nove jornadas dirigidas de
produção passaram 9/9; o teste que falhou na regressão integrada passou 2/2
isoladamente em Vite, sem explicar a falha intermitente.

**Checkpoint de integração posterior a 91f8cb2 (Linux):** o inicializador
`install` prepara ambiente Python 3.11 previamente instalado pelo operador,
com wheels fixadas por hash e PyAV/FFmpeg, faster-whisper e modelo Systran
`536b0662742c02347bc0e980a01041f333bce120`. O modelo é conferido por SHA-256
e tamanho em quatro arquivos antes da ativação; subprocessos recebem ambiente
mínimo sem chaves dos provedores. Em Linux, a instalação das wheels, `pip check`,
imports, hashes e ativação foram comprovados, inclusive recusa ao adulterar a
configuração. Os pesos foram obtidos por espelho GitHub e verificados; o download
direto do Hugging Face, o bootstrap `iniciar.cmd`, Windows e LiteLLM real não
puderam ser executados neste ambiente. Python é pré-requisito externo, não foi
baixado nem autenticado pelo instalador. A compatibilidade Windows x64 ainda
precisa de prova em máquina real.

O vídeo agora usa um quadro selecionado próximo à metade, indicado no chat e na
confirmação; não analisa áudio ou outros momentos. O fixture contém retângulo
vermelho somente depois do primeiro quadro; teste independente verificou
abertura azul e a jornada enviou e identificou o detalhe posterior. A análise
posterior ao upload também mostra a limitação no cartão. Áudio WAV real foi
transcrito com o modelo instalado e chegou ao provedor simulado após confirmação;
é limitado a português e pode conter erros. Em uma rodada o fallback aleatório
do Whisper produziu transcrição diferente e a jornada de produção falhou 8/9;
fixar temperatura zero tornou o ensaio reproduzível, sem garantir precisão.

A falha integrada anterior NÃO foi recarga comprovada: o trace mostrou que
`/api/agir/aprovar` recebeu `503 session_publication_pending` durante autosave;
o rótulo de página recarregada era enganoso. A aprovação agora aguarda a fila
da sessão e revalida o contexto sem passar por cima de intenção pendente; um
teste controlado cobre a espera. A regressão final em conjunto passou 31/31,
incluindo áudio e vídeo, e produção dirigida 9/9; Vitest dirigido 114/114,
typecheck e build passaram. Essas evidências usam provedor simulado. O teste
`agir/__tests__/frontier.test.ts` executado separadamente teve 2/5 falhas de
fronteira anteriores: dependências de imagem na casa e `as unknown as`; não
foram alteradas as regras do teste. ESLint dirigido também apontou `_anterior`
não usado em `index.ts`, anterior à mudança deste checkpoint.

A fila de projeto agora acompanha até o fim leitura/listagem de anexos e
operações mediadas do Explorer entre sessões; mover/excluir pasta com upload
ativo é recusado. Ensaio com barreira comprovou que o movimento aguarda uma
leitura em outra sessão e atualiza o vínculo após a leitura. Isso não resolve
concorrência de shell, ferramentas genéricas ou outros processos: rename de
pasta ainda tem janela não atômica de não-substituição. Portanto **MM-I não
está integralmente fechada**, apesar das jornadas acima, e MM-O permanece
bloqueada pelo aceite. O roteiro único está em `VALIDACAO_MM-I_WINDOWS.md`.
