## 28/12/2026 — Pesquisa coordenada para evolução do chat

Três agentes desta sessão pesquisaram entrada, chats/aparência e multiagente. O Codex consolidou quatro SPECs candidatas e o mapa de integração no monolito modular na memória externa, pacote especificacoes/EVOLUCAO-CHAT. Base db46292 e referência VS Code 1.151.1. Estado em 03, sequência proposta e decisões em 06. Nenhuma implementação, teste funcional, migração, exclusão ou novo aceite nesta preparação.

## Revisão do saneamento de 28/12/2026

Corrigidas as referências de revisão da exclusão e do saneamento, sem apresentar um SHA antigo como topo remoto permanente. Distinguida a S12 já integrada da correção R1–R7 acrescentada pelo merge cd7b221. O arquivo histórico do documento 06 passou a conter o texto completo de 1997cb9, com links relativos ajustados e as redações anteriores preservadas. A skill removeu a ambiguidade restante sobre autorização por limite de linhas. Nenhum código, teste ou aceite foi alterado.

> **Papel deste arquivo:** único lugar de histórico e diário do projeto. Estado vigente em `03`; planejamento e dívidas em `06`; aceites humanos em `08`; provas e ambiente em `09`. Entradas mais recentes no topo. Seções que viviam no `03` e no `06` antes de 28/12/2026 foram arquivadas, com ajustes nos destinos relativos dos links, em `arquivo_morto/03_ESTADO_ATUAL_HISTORICO_2026-11_12.md` e `arquivo_morto/06_PROXIMAS_FASES_HISTORICO_2026-11_12.md` (ver `arquivo_morto/INDICE.md`).

## 28/12/2026 — Regra do `App.tsx` ajustada: contagem como indicador de revisão

Por instrução do proprietário (28/12/2026), a regra do ponto de composição foi ajustada nos canônicos (`04 §1` regra 3, `04 §2.1`, `04 §2.2`; registros em `09` seção 28/12/2026; estado em `03`): `App.tsx` **pode crescer para conectar módulos**; a contagem de linhas serve como **indicador para revisão**, nunca como autorização baseada exclusivamente em um teto fixo; regras de negócio, estado de domínio, persistência e efeitos com lógica pertencem aos módulos responsáveis; a revisão das responsabilidades e as fronteiras existentes (incluindo o `sindicoFronteira`) permanecem vigentes. **Critério de revisão:** *“Ao retirar um módulo, devem restar no `App.tsx` apenas as ligações e a montagem que precisam ser removidas.”* O teto de 940 linhas (convenção de 24/12/2026, revisão `438014a`) foi substituído; medição vigente: 942 linhas físicas em `1997cb9`; o ajuste substitui a exigência de autorização por teto, não a revisão de responsabilidades. A skill `preservar-pontos-de-composicao` (memória do projeto) é alinhada a esta regra na memória do projeto, na mesma rodada. Nenhum código ou teste foi alterado. Commit separado do saneamento documental de 28/12/2026.

## 28/12/2026 — Saneamento documental (produto)

O `03` e o `06` acumulavam entradas datadas (semanas de 11–12/2026) misturadas ao caminho de leitura vigente: estado, planejamento e histórico conviviam no mesmo arquivo, e referências a commits/push/merge/homologação estavam defasadas em relação às evidências (`cd7b221`, `5dd5b99`, `1997cb9`). Nesta rodada: o registro integral dos dois arquivos foi movido, sem alteração de conteúdo, para `arquivo_morto/03_ESTADO_ATUAL_HISTORICO_2026-11_12.md` e `arquivo_morto/06_PROXIMAS_FASES_HISTORICO_2026-11_12.md`; os canônicos `01`, `07` e `08` foram ajustados nos pontos defasados (prioridade vigente, integração à `arena`, link da spec); o `arquivo_morto/INDICE.md` passou a listar os dois novos arquivos. Os nove canônicos foram preservados; nenhuma decisão de produto foi alterada e nenhum aceite novo foi declarado. Detalhes e commits na entrega da rodada.

## 24/12/2026 — Exclusão recuperada no Windows

Integração autorizada pelo proprietário das correções R1–R7 em 47c4c74 e e514c74, acrescida da verificação local check-profile-write.mjs e do registro do runtime oficial em LocalAppData. O proprietário confirmou a exclusão do chat antes travado. Estado em 03, aceite em 08 e causa, verificações e procedimento em 09.

# 12/12/2026 — Retomada do piloto em branch separada

## 14/12/2026 — Bloqueios encontrados na homologação Windows

A tentativa do proprietário expôs a falta de criação de chat na interface, um aviso de conflito de gravação e uma exclusão pendente. Os quatro commits até `9a4f89c` acrescentam Novo chat, ajustes e testes de recuperação, diagnóstico da Lixeira e dispensa do aviso. A revisão identificou que a prova de exclusão confunde sessão ausente da lista com movimentação concluída. O reteste e o aceite seguem pendentes. [Evidências e critérios](09%20-%20TESTES%20E%20AMBIENTE.md)

## 13/12/2026 — Correção e validação do piloto de saneamento

A partir de `12cc39e`, a retomada passou a aplicar confirmação de Parar e eventos terminais somente ao controle que os originou. A exclusão restaurou o comportamento da base para o conjunto terminal, inclusive quando o servidor já havia encerrado uma execução. As provas comparam o payload completo dos três históricos e associam o salvamento do Chat sem raiz à sessão criada. No preview, a resposta de persistência reordenou as chaves do transcript e expôs um falso conflito. A comparação do ACK passou a usar a projeção persistível com as guardas de território e de estado vivo. O verificador Windows aprovou `4aa0c6d` com 202 testes e 13 skips históricos. As três jornadas passaram entre duas execuções do preview. A prova conjunta aguarda correção da abertura do cenário de workspace. Revisões técnicas no [09](09%20-%20TESTES%20E%20AMBIENTE.md).

O commit `d739b5a` preservou os 22 arquivos do candidato auditado sobre `1fd9662`. O commit `3c7dc65` acrescentou testes de regressão e verificação independente dos processos. [Estado e continuidade](03%20-%20ESTADO%20ATUAL.md).

# 10/12/2026 — Aceite funcional do saneamento (`arena@51e0d8b`)

Guilherme confirmou o aceite funcional do saneamento após testar o Agente Window no Windows. A revisão de referência é [`51e0d8b`](https://github.com/GuilhermeFerreira42/agente_window/commit/51e0d8b): ela mantém a base `eee0cea` validada no Windows e corrige a prova de edição pendente para abrir o arquivo pela interface normal do Explorer, removendo o helper global de teste do `App.tsx`. A rodada Linux/Arena de 10/12/2026 de edição pendente passou 3/3 (Cancelar/ESC, Não Salvar e Salvar/Enter), sem provedor simulado; isso é evidência técnica complementar e não substitui o teste manual do proprietário. Vídeos/traces e arquivos temporários ficaram fora do Git. As evidências anteriores permanecem com os SHAs de cada rodada no canônico 09 e no registro de aceite do canônico 08. A execução da próxima rodada será encaminhada separadamente; o encapsulamento do registro será detalhado depois do resultado. A MM-I segue pausada com aceite em aberto e a MM-O aguarda decisão posterior.

# 08/12/2026 — Inventário de responsabilidades do App.tsx

Inventário R1–R15 preservado na memória e referenciado no [histórico do 06](arquivo_morto/06_PROXIMAS_FASES_HISTORICO_2026-11_12.md#inventário-de-responsabilidades-do-apptsx). O estado da homologação e a ordem da próxima rodada estão em [03](03%20-%20ESTADO%20ATUAL.md).

# 08/12/2026 — Preparação da próxima rodada de saneamento

Spec de histórico e investigação de Parar/Continuar publicada no [histórico do 06](arquivo_morto/06_PROXIMAS_FASES_HISTORICO_2026-11_12.md#spec-da-próxima-rodada-de-saneamento-do-apptsx). Estado vigente em [03](03%20-%20ESTADO%20ATUAL.md), evidência Windows em [09](09%20-%20TESTES%20E%20AMBIENTE.md) e aceite em [08](08%20-%20HOMOLOGACAO.md).

# 07/12/2026 — Saneamento, continuação (T7–T10)

Continuando `e7c0d7d`, o ciclo de execução da conversa migrou para `services/sessions/execucaoDeConversa.ts` (coordenador cliente do run: registro único, ouvintes, anti-obsoleto por Symbol(), ordem de cartões; T9 extraiu o timer de conclusão local; T10 extraiu as guardas puras de envio em `domain/envioGuardas.ts`). Restam da T10: o diálogo de confirmação do reenvio mediado e a orquestração de `handleRegenerate`; T11 (decisões de cartão) e T12 (criação/arquivamento) seguem pendentes. Nenhum teste verde virou vermelho; a única falha de App.test.tsx reproduz na base; o comportamento visível e o contrato MM-I não mudaram.

# 07/12/2026 — Saneamento, continuação (T1–T6)

A continuação do saneamento sobre `arena` entregou T1/T2 (navegação e guarda da edição pendente), T3 (fecha-aba), T4 (gate de split + projeção) e T5 (sincronização de layout por sessão), com T6 encerrado como verificação de fronteira (os booleanos de visibilidade são composição local; persistência segue no domínio `workbench.sessions.layout.v1`; ocultar/reabrir o terminal conserva a montagem — `key={persistedActiveSession.id}` intacto, PTYs intocáveis). Commits: `0b8fa28`, `3b6113c`, `82f046e`, `5bfcf7f`, `09364bc`. Um teste pré-existente e alheio (`App.test.tsx` → "cancela o request…") reproduz na base `cff0192` e não é desta entrega.

## 07/12/2026 — Aceite manual do CRUD na pasta privada do Chat

O proprietário homologou o CRUD e os botões de aprovação. A tentativa de escrita no Desktop ficou bloqueada conforme a regra vigente. Aceite em `08` e pauta futura sobre terminal e escrita externa em `06`.

## 06/12/2026 — Regressão Agir em produção Windows com provedor real 4001 (BLOQUEADO)

**Objetivo**: Testar todas as ferramentas do catálogo Agir (listar, buscar, ler, criar, escrever, executar, excluir, anexos, histórico, consulta entre chats) pelo chat de produção no Windows, usando o build real na porta 5174 e o provedor LiteLLM real na porta 4001 (modelo `meu-pool-4001` = Nemotron 3 Nano Omni).

**Estado**: **BLOQUEADO** — o servidor de preview não cria o banco de dados no diretório de teste isolado (`AGENTE_WINDOW_DATA_DIR`).

**Causa raiz**: A variável `AGENTE_WINDOW_DATA_DIR` definida no PowerShell (`$env:AGENTE_WINDOW_DATA_DIR = "..."`) não é herdada pelo processo Node.js quando lançado em modo detached/background via ferramenta `powershell`. O backend inicializa `getAppDir()` (lê `process.env.AGENTE_WINDOW_DATA_DIR`) antes que a variável esteja visível ao processo.

**Evidência**:
- Diretório padrão `~/.agente_window` contém `agente_window.db` (262 KB) — criado em execuções anteriores
- Diretório de teste `C:\Users\Usuario\AppData\Local\Temp\agente-window-test-data` permanece vazio
- Health endpoint responde, mas `/api/sessions` retorna `sessions_unavailable` (banco não inicializado)

**Soluções testadas (falharam)**:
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

## 06/12/2026 — Regressão automatizada completa das ferramentas do Agir (Windows, provedor simulado)

---

## 05/12/2026 — Investigação da rota Nemotron e bloqueio de reexecução

O Vite em 5174 serve o checkout `arena` no commit `c82127b`. A porta 4000 responde como LiteLLM; `/model/info` mapeia `meu-pool` para `openai/nvidia/nemotron-3-ultra-550b-a55b` e informa base externa NVIDIA. A resposta da API expõe o alias, não uma identidade por chamada. Sonda sintética curta: HTTP 200, tool `criar` com `caminho` e `conteudo`; sonda sintética maior: sem resposta HTTP, inconclusiva. Não foi enviada fonte de projeto nesta investigação. A jornada completa não foi repetida e nenhum ajuste de código foi feito; a evidência está em `provider-identidade-e-probes-20261205.json`.

## 05/12/2026 — Jornada da skill de mapa interrompida

Com `c82127b` em preview Windows isolado, a habilidade ficou ativa e a conversa usou `meu-pool` na porta 4000; a interface anunciou Nemotron Ultra como destino, sem identidade por resposta. O provedor enviou chamadas `criar` sem `conteudo`; o produto recusou antes de gravar. A repetição orientada voltou incompleta e foi cancelada. Nenhum código foi alterado; inventário, mapa e validação visual não foram concluídos. Evidências e limites em `09`.

## 05/12/2026 — Correção do catálogo e preparo E2E

Resolvidas as duas regressões observadas após `3715841`. O preparo E2E verifica o perfil efetivo do servidor antes de criar as sessões sintéticas. Estado em `03`, roteiro humano em `08` e evidências em `09`.

## 05/12/2026 — Correção dos bloqueios P0/P1 da revisão 2

O seed Playwright foi removido de toda operação destrutiva e isolado por perfil/pastas temporárias. Corrigidas URLs Git, hidratação concorrente, origem do Parar e `/api/ports`. Playwright isolado em 5311 passou 15/15; Vitest dirigido passou 50/50; build e typecheck passaram. Evidência em `.cache/saneamento-review-20261205-revisao-2/provas-corrigido.log`. Homologação Windows/Nemotron ainda pendente.

## 05/12/2026 — Reteste Playwright 15/15 e checkpoint técnico

Atualizados os três specs legados de sessão/lista/layout com seed UUID, perfil descartável e controles vigentes. O reteste em 5299 passou 15/15. Corrigidos e testados recarga parcial, Git por contexto, parada por chat, arquivamento com anexo e exclusão concorrente. Vitest focado passou 61/61; build e typecheck passaram. Vitest completo terminou com 2798 verdes, 56 falhas e 81 skips em 275 arquivos. Commit `dd58b2b` criado e publicado na branch `saneamento-arquitetural-2026-12-04`; merge e homologação ainda não foram feitos.

## 04/12/2026 — Correções do saneamento e nova revisão técnica

Nesta rodada, a recarga parcial ganhou teste real pelo hook e passou a conservar a seleção local e o chat ativo. O botão Parar passou o `chatId` ativo e ganhou teste para que um chat só seja interrompido quando outro na mesma sessão continua. O Git do Chat privado deixou de simular init/commit; operações sem contexto rejeitam com erro claro. A landing passou a apontar Git para `/git` da pasta escolhida e a sessão projeto preserva sua rota contextual.

Build e typecheck passaram. Vitest completo terminou em 2796 verdes, 55 falhas e 81 skips. Testes focados do saneamento passaram 30/30. Playwright em 5199 ficou inconclusivo por ausência de seed: 15 cenários não chegaram ao corpo por `.session-row` ausente. Windows real e Nemotron permanecem pendentes. Nenhum commit, push ou merge foi executado.

## 04/12/2026 — Continuidade e revisão das quatro entregas do saneamento

Na branch `saneamento-arquitetural-2026-12-04`, preservadas todas as alterações locais anteriores. Foram extraídos para `useSessionCoordinator` seleção ativa/visível, chat ativo, peer, criação publicada e recuperação; `sessionsManagement` recebeu a transição de arquivamento e o merge idempotente de criação. O App deixou de escrever diretamente os estados ativos/visíveis/chat. Foi corrigido o Explorer de sessões Chat: `gitBaseUrl` passa a ser omitido nesse contexto e `BrowserGitPort` responde não-repo sem rede. A suíte da própria test fixture teve timeout em chat corrigido por timeout explícito compatível (45 s). Build final verde; typecheck verde; lint verde nos módulos/tese alterados; 115 testes focados verdes. Browser Windows em build de produção na porta 5199 com perfil descartável: criação pela landing, F5, troca A→B→A e arquivamento/F5 passaram. Playwright legado teve 7/15 verdes após seed sintética e 8 falhas por expectativas antigas/de perfil; os specs de conversa/agir dependem de stub/provider externo não preparados nesta rodada. Nenhum commit, publicação, merge ou homologação.



Consolidadas no documento 06 as quatro entregas com seus contratos, testes, critérios de avanço, parada e devolução. A revisão do código cabe ao Codex após a execução e o aceite funcional cabe ao proprietário. Esta rodada produziu documentação.

## 04/12/2026 — Pausa da MM-I e priorização do saneamento arquitetural

O proprietário pausou a MM-I com aceite em aberto e priorizou o **Saneamento Arquitetural do Condomínio Modular** antes da MM-O. A rodada real do checkpoint `79123bf` registrou falhas na busca automática sem horário e no envio do lote misto. A mudança desta rodada é documental. Ver `03` para o estado vigente, `06` para o plano e `09` para a evidência.

## MM-I — integração da busca local de trechos

A busca visual de candidatos e as janelas de transcrição local foram integradas à resolução de fonte, autorização, transporte fixado e recibos. O servidor resolve os índices de quadros/fala para horários e apresenta os resultados medidos. Foram acrescentados cenários sintéticos de cena curta, apresentador, fala, ausência e negativas, por caminho e por anexo disponível; ver testes e limites na `09`. O simulador não demonstra interpretação ou escolha autônoma de ferramentas pelo Nemotron. Homologação Windows e aceite do proprietário continuam pendentes; nenhuma pendência real de exclusão foi acessada e MM-O não foi iniciada.

## MM-I — continuação: concorrência, áudio e matriz simulada

A regressão do hash reproduz a falha na base e passa após a correção; JPEG intermitente foi instrumentado como publicação concorrente antes do fetch e recebeu retentativa única segura somente antes de qualquer transmissão, com espera e revalidação fora do mutex. A guarda inicial também foi sincronizada. Foram cobertos MP3 e WAV, Manual, bloqueio de modelo só texto, panorama parcial e recorte após F5/reinício. Suíte simulada e limites em `09`; homologação Windows e aceite permanecem abertos.

## MM-I — checkpoint parcial Linux: publicação concorrente

Reproduzido cancelamento preventivo intermitente do MP4 por `session_publication_pending` após hash; espera segura adicionada também à guarda pós-sonda, com revalidação posterior. Regressões e limitações em `09`; trabalho ainda não homologado nem concluído. Sem ações nas pendências reais do proprietário.

## 03/12/2026 — Releitura de vídeo e recorte temporal

Restaurada a leitura normal de arquivos após corrigir a sintaxe da rota. O identificador histórico passou a abrir a fonte e pedir nova representação. O quadro direcionado passou a ser codificado em PNG com proporção preservada. O PDF textual ganhou seleção de páginas. O ensaio de produção no Windows com LiteLLM real distinguiu a cor visível perto de 1:13 após F5 e reinício do servidor.

## 03/12/2026 — MM-I: zoom temporal + panorama 3×3 para MP4 + leitura por caminho absoluto (D121)

**Entregas:**
1. **Zoom temporal e panorama 3×3 para MP4** — estendido `amostrasVideo.ts`:
   - **Modo panorama** (padrão): grade 3×3 com 9 quadros distribuídos uniformemente (10%, 20%... 90%), cada um 256×256, com timestamps legíveis e transcrição de áudio por trecho (intervalos ±6s). Legenda SVG com numeração 1-9.
   - **Modo zoom** (parâmetro `inicioSegundos`): busca quadro-chave anterior ao instante solicitado, decodifica a partir dele e seleciona quadro pelo PTS. Entrega quadro único em alta resolução (1024×1024) + transcrição do trecho ±6s. Validação de intervalo real e erro claro para valor inválido.
   - Parâmetro `inicioSegundos` adicionado à ferramenta `ler` (ex.: 73 para 1:13). A seleção temporal pode vir do usuário ou de um instante que o agente localizou no panorama.

2. **Segunda instância LiteLLM na porta 4001** — `meu-pool-4001` (Nemotron 3 Nano Omni 30B multimodal) rodando independentemente da porta 4000 (`meu-pool` / Nemotron 3 Ultra 550B). Configuração preservada: 4 chaves NVIDIA, balanceamento usage-based, capacidades vision/audio/video declaradas. Scripts criados: `multimodal-nemotron-3-nano-omni-30b-a3b-reasoning-4001.yaml` + `litellm_multimodal-nemotron-3-nano-omni-30b-a3b-reasoning-4001.ps1`.

3. **Provedor `meu-pool-4001` cadastrado no sistema** — descritor `openaiCompat4001` adicionado (`descritores/nativos.ts` + `registro.ts`), configurado em `~/.agente_window/providers.json` apontando para `http://127.0.0.1:4001`. Aparece na UI, selecionável, comunicação confirmada com visão (PNG) e texto.

4. **Leitura de arquivo por caminho absoluto fora do workspace (D121)** — ajustado `rotas.ts`:
   - `encaminharLeitura` aceita `caminhoPermitido` (dentro do workspace OU absoluto fora)
   - `arquivoPrivadoDisponivel` permite arquivos fora do workspace quando explicitamente solicitados
   - Testado com vídeo local `/C:/Users/Usuario/Desktop/a/...mp4`: extração de 3 quadros com timestamps + transcrição de áudio sincronizada, resposta em PT-BR.

5. **TypeScript config** — adicionado `ignoreDeprecations: "6.0"` no `tsconfig.app.json` para silenciar aviso de `baseUrl` depreciado.

**Validação:** ambas instâncias LiteLLM simultâneas e independentes; provedor original intacto; novo provedor funcional com multimodal; testes MM-I passando (propostaOriginais, agir, personalizacoes, provedores — 93 testes). Testes de território: 1 falha POSIX no Windows (comportamento esperado).

**Commits:** `370d841` (zoom temporal + panorama 3×3 + inicioSegundos), `d932747` (docs), `b11e6b8` (D121 + provedor 4001), `59b244b` (TS config), `939526e` (ajustes ferramentas MM-I), `0d471e9` (skills no repo principal).

---

## 03/12/2026 — Rodada real da MM-I no Windows

Corrigida a espera de aprovação que podia durar indefinidamente quando o cartão perdia o contexto ou ficava sem resposta. Uma decisão vencida não inicia a ferramenta. O reenvio de uma decisão consumida continua sendo recusado.

As faixas persistentes de exclusão foram substituídas por controles recolhíveis. O diagnóstico por conversa e as ações de retomada e verificação ficaram no painel, com confirmação e proteção de dados preservadas.

A análise por amostragem passou a marcar os quadros no painel e identificar as duas fontes visuais no lote. O diagnóstico do Nemotron separou transmissão HTTP bem-sucedida, resposta final ausente por limite de saída e erro de identificação da fonte visual. O ensaio completo com MP4 de 300 MiB, PNG, MP3 e formato guardado demonstrou a resposta esperada, o recibo e a integridade do download. O aceite continua com o proprietário.

## 02/12/2026 — Vídeo amostrado no lote misto

O lote multimodal passou a aceitar duas partes visuais com texto derivado no mesmo turno. MP4 grande usa extração seletiva e transcrição local após confirmação. Arquivos cujo tipo o navegador desconhece podem ser guardados como binários. Limites e resultados em `03` e `09`.

## 02/12/2026 — Lixeira do Windows e mídia recebida

Reproduzida a falha da Lixeira com o monitor do Explorer no Windows. A correção fecha o Explorer privado na fila de exclusão e faz o download aguardar o encerramento do stream. A MM-I passou a propor a transcrição de MP3 e outros formatos comprimidos e ampliou a extração de um quadro de MP4. O estado atual e as verificações estão em `03` e `09`.

## 02/12/2026 — Permitir tudo no Chat sem projeto

O seletor passou a sincronizar Manual e Permitir tudo com a Casa Agir em ambos os tipos de conversa. A autorização do rascunho fica vinculada ao contexto e ao caminho da pasta, quando houver. O servidor aplica a escolha somente à conversa indicada. O Playwright verificou seleção na tela inicial, primeiro envio, exibição na conversa e volta para Manual.

## 02/12/2026 — MM-I, autorização em duas etapas, vídeo por caminho e Lixeira

Após sincronizar com `776eb97`, o Codex assumiu a continuação local. A autorização inicial da ferramenta usa metadados, sem abrir o conteúdo. A etapa seguinte processa ou transmite apenas a fonte e a versão confirmadas. O fluxo de MP4 por caminho passou a prever confirmação da representação e a registrar a transmissão de um quadro de vídeo quando a rota de visão for usada.

A limpeza passou a registrar a identidade dos anexos antes de acionar a Lixeira. A reconciliação usa a origem ausente e o destino registrado, sem repetir a movimentação. Os ensaios no Windows expuseram perda de precisão ao comparar inodes do NTFS com números JavaScript. A publicação e as verificações de identidade relevantes passaram a usar `bigint`. Evidências da rodada em `09`.

## MM-I — diagnóstico de quadro para arquivo por caminho

Teste sintético mostra que o plano escolhe quadro de MP4 sob prova de visão, mas a ponte de originais recusa essa alternativa isolada e não envia ao provedor. O teste preserva a recusa até existir autorização específica da representação; não conclui que esta foi a causa na máquina do proprietário. Evidências em `09`; sem push/merge.

## MM-I — restringe preparação privada a cada fonte

Testes descartáveis demonstraram que a leitura de uma fonte migrava outros anexos, assim como a publicação de item extraído. A preparação agora é individual nesses dois caminhos. A aprovação prévia à abertura da fonte selecionada ainda não foi implementada; detalhes e validação em `09`. Sem push ou merge.

## MM-I — listagem sem efeitos de migração ou recuperação

Após `d5c4646`, testes descartáveis reproduziram que listar fontes migrava conteúdo privado e concluía movimentos pendentes. A listagem passa a consultar metadados e apresentar `trabalho_nao_verificado` quando a versão de trabalho ainda não pode ser identificada, sem fazer essas operações. Validação e lacunas em `09`. Continua parcial, sem push/merge e sem aceite Windows.

## MM-I — investigação adicional de vídeo e Lixeira

Após o handoff do proprietário, iniciada correção local sobre `602ca70`: `ler` orienta `analisar_video` para MP4 e a limpeza preserva intenção incerta sem retry cego, inclusive para anexos. Ainda não é entrega para homologação; há pendências de autorização anterior à leitura, cobertura de fonte sem vínculo e Windows real. Resultados em `09`. Sem push, merge ou alteração das entradas reais.

## MM-I — documentação de passagem para homologação

Após o checkpoint de código `76bd993`, corrigido o aviso antigo do roteiro que bloqueava o início da rodada. O proprietário fará pessoalmente a homologação no Windows; aceite permanece pendente, PR sem merge e MM-O não iniciada. Resultados, falhas anteriores e limites permanecem em `09`; não operar nas exclusões pendentes do perfil real sem decisão explícita e verificação segura.

## MM-I pós-teste — diagnóstico visual e concorrência

Sonda e interface agora distinguem motivos fechados e sanitizados quando conhecidos. Ensaios reproduziram publicação pendente durante revalidação de contexto e após leitura por caminho; espera limitada e cancelável antecede nova validação sem segurar a fila na chamada externa. JPEG repetido 32/32 e integração Linux 51/51, sem declarar causa real Windows nem homologação; evidências e limitações em `09`.

## MM-I pós-teste — continuação técnica

Além do checkpoint anterior, a retomada humana explícita de registros antigos `movendo` exige origem com identidade íntegra e confirmação do destino; efeito incerto não é repetido automaticamente. Avisos sanitizados sobrevivem ao F5. Foram ampliadas as regressões de JPEG, troca de Auto, Lixeira, arquivos anteriores, vídeo e reenvio. Os ensaios são Linux/simulador e não comprovam a causa real no Windows nem substituem o aceite. Detalhes e lacunas em `09`.

# 01/12/2026 — Retorno do teste do proprietário da MM-I

O teste manual encontrou JPEG indisponível por anexo e por caminho, além de duas exclusões pendentes. Diagnóstico, plano e critérios de aceite nos documentos 03, 06 e 09.

# 01/12/2026 — MM-I, envio inicial e leitura por caminho

Envio inicial sem checkbox de anexos e com aviso no cartão quando a mídia fica local. Modo Agente disponível em Chat, com leitura por caminho e autorização individual para transmitir mídia de disco. Estado atual em 03, evidência em 09 e roteiro único no documento de homologação Windows.

# 30/11/2026 — Verificação do Nemotron Omni com LiteLLM real

Adaptadas as sondas do Omni para fala sintética em inglês, dígitos legíveis em imagem e cores em sequência no vídeo. Corrigida a janela de leitura da capacidade na prévia. A validação com perfil separado no Windows confirmou bloqueio textual e leitura de PNG, WAV e MP4 H.264 pela interface, com recibos após F5 e preservação dos arquivos baixados. O aceite segue com o proprietário.

# 30/11/2026 — Descoberta e configuração multimodal

A continuação do Nemotron ligou a leitura de capacidades declaradas pelo gateway ao plano. A configuração manual foi preservada por modalidade, a negativa explícita bloqueia mídia e o fluxo recuperou a gravação do recibo completo. WAV e MP4 usam tetos locais identificados quando a rota tem capacidade positiva e prova vigente. Resultados de testes em `09`.

# 30/11/2026 — Replanejamento da MM-I

O proprietário aprovou a decisão de compatibilidade por modalidade a partir dos metadados da rota, com configuração manual quando a informação faltar e aviso junto ao chat quando o envio estiver bloqueado. O replanejamento mantém o armazenamento, a confirmação, os recibos e ferramentas de análise sob demanda. Escopo vigente em `06`. Implementação e homologação seguem pendentes.

# MM-I — fonte anterior com plano real

A jornada de fonte PDF anterior completou o percurso de produto sem interceptar plano/proposta/SSE; condição de tarefa sem resposta foi criada pela API. Evidências e limites em `09`.

# MM-I — validade de prova visual por capacidade

Corrigida promoção indevida por evidência de outra capacidade em perfil composto. Teste vermelho/verde e regressões em `09`.

# MM-I — jornada independente de WAV

A transcrição isolada percorreu produto em produção Linux com Whisper real local e provedor simulado; detalhes e ausência de teste Windows em `09`.

# MM-I — texto derivado isolado

Alternativa de PDF/transcrição agora pode usar destino fixado por prova nativa ou visual, sem original no lote; prévia, confirmação, execução e recibos integrados. Evidências e limites em `03`/`09`. Não é homologação nem prova de limites remotos.

# MM-I — lote de original com texto PDF ou transcrição

Ligações ao plano, proposta, confirmação, execução e recibos foram implementadas para o caso com original elegível e destino comum. Resultados sintéticos e lacunas em `03` e `09`; MM-I permanece aberta.

# MM-I — núcleo privado para texto derivado

Preparados transporte, extração autorizada e vínculo do nome da fonte no escopo; ainda não ligados ao plano ou interface. Limites remotos e homologação continuam abertos.

# MM-I — original e quadro no mesmo lote

Plano com destino comum, confirmação, extração autorizada e recibo distinguem quadro de vídeo e original. Provas e limites nativos usados no ensaio são sintéticos; recortes e lacunas em `03`, `06` e `09`.

# MM-I — codec fixado ao envelope de vídeo

Executor verifica MPEG-4 para `file` e H.264 para `video_url` antes da intenção, com aviso no plano e recusa honesta; provas em `09`. MM-I continua aberta.

# MM-I — transporte LiteLLM de vídeo e quadro H.264

Adicionado `video_url` por prova sintética e destino fixo, com revalidação de envelope e inspeção local do codec antes da transmissão; alternativa de quadro aceita H.264. Evidências em `09`; não comprova limites remotos e a MM-I segue aberta.

# 30/11/2026 — Lote com original e imagem preparada

O fluxo de originais ganhou suporte a uma imagem preparada em PNG no mesmo destino, com confirmação e recibo por fonte. Os testes cobrem a publicação antes da confirmação, o transporte de PDF e PNG no mesmo pedido e a recusa de mudança de destino. A MM-I segue em andamento.

# 30/11/2026 — Planejamento WAV e lotes nativos

O planejador passou a admitir WAV de duração limitada quando o tamanho registrado permite provar um limite superior suficiente. A duração efetiva continua verificada sobre os bytes autorizados. Lotes nativos preservam o teto individual por formato. Perfis Playwright de produção passaram a isolar a configuração de provedores e preferências do Windows. Estado e evidências em `03` e `09`.

# MM-I — extração de coordenação e bateria geral

Retomada e parada foram extraídas do App sem elevar o limite arquitetural; fixtures antigas de editor e Monaco foram alinhadas aos contratos atuais. A bateria geral passou com skips e a regressão de produção Linux passou 38/38. Medidas, provas e limites em `03`, `06` e `09`; MM-I continua aberta.

# MM-I — regressões de streaming, anexo e landing

Foi investigada a diferença com a base da branch: o mock antigo de streaming não devolvia o ACK exigido pela fila atual; os testes agora verificam confirmação antes de run e bloqueio com ACK inválido. Testes de acessibilidade respeitam rascunho não armazenado; landing usa seletor atual e verifica árvore com fixture. Evidências em `09`; MM-I continua aberta.

# MM-I — identidade ambígua, provedores e auditoria E2E

IDs colidentes recebem aviso conservador, verificação em provedor com lista ausente falha fechada, e a trava textual E2E reconhece declarações no topo e parametrizadas. A primeira bateria geral foi comparada com `e1ba265`; falhas remanescentes e limitações em `09`. MM-I segue aberta.

# MM-I — histórico, retomada e diagnóstico de reinício

A retomada ganhou suporte ao último recibo de fonte anterior; fontes anteriores sinalizam tentativas em outras mensagens e os três tipos de recibo exigem identidade consistente ao projetar terminais. Uma falha de reinício foi reproduzida e separada entre gravação confirmada e backup ainda pendente; o teste preserva a recuperação explícita. Evidências e ressalvas em `03`, `06` e `09`. MM-I continua aberta.

# MM-I — seleção de fonte anterior

A retomada explícita de uma tarefa textual sem resposta ganhou seleção de uma fonte anterior, sem reutilizar consentimento ou upload. Recorte, limites e evidências em `03`, `06` e `09`; MM-I permanece aberta.

# MM-I — medição conservadora no executor

Foi acrescentada revalidação local de duração de WAV PCM canônico nos bytes autorizados e fixados pelo hash; variantes ambíguas fecham a rota. A fotografia mantém as restrições da prova. Isso não habilita originais nem substitui medição no planejamento ou prova de limites reais. Evidências em `09`.

# MM-I — restrições da prova chegam ao plano

Foi reproduzido que a ponte de planejamento descartava restrições adicionais da prova. Agora encaminha-as à validação conservadora por item; propostas são revalidadas antes da transmissão. Os dados de prova dos novos testes são sintéticos; limites remotos e medição real continuam pendentes. Evidências em `09`.

# MM-I — proteção antes do primeiro envio

Foram reproduzidos retornos tardios que reabriam sessão ou iniciavam run após navegação. A tentativa passa a capturar contexto no submit e revalidá-lo nas etapas assíncronas, preservando identidade/recibos para retry. Jornada de prévia no chat também foi coberta. Detalhes e limites em `03` e `09`.

# MM-I — navegação no primeiro envio

Teste reproduziu reaparecimento de proposta antiga ao sair e voltar durante primeiro envio da landing. Época da sessão recém-criada foi sincronizada antes do ACK; regressões em `09`.

# MM-I — navegação invalida decisão pendente

Teste reproduziu diálogo fora de contexto ao abrir a landing sem mudar ID; proteção de navegação foi acrescentada e retestada inclusive para saída e retorno. Ver `09`.

# MM-I — regressão integrada após retomada

Bateria de produção com simulador passou 29/29 após os checkpoints de limites e retomada; ressalvas e dados sintéticos em `09`. MM-I segue aberta.

# MM-I — medidas por fonte e representação

O planejador não empresta medidas de duração ou caracteres de um candidato para outras fontes; prévia HTTP remove medidas fornecidas pelo browser. Medição e revalidação reais continuam pendentes; detalhes em `09`.

# MM-I — aviso na ferramenta visual

A confirmação individual de análise de quadro também informa que a sonda foi pequena e os limites remotos de imagem não foram comprovados. Isso não substitui a implementação do gate de limites.

# MM-I — regressão do gate de originais

Sondas sintéticas, plano e propostas publicados foram exercitados em produção: sem limites comprovados, WAV/PDF/MP4 não são habilitados nem com prévia forjada. Sem prova remota nova.

# MM-I — alternativa mediada na retomada

A retomada explícita de originais guardados oferece a ferramenta quando o plano original é indisponível ou parcial, sem conceder as autorizações individuais. Ver `09`; não é execução mista unificada.

# MM-I — limites coerentes no plano

Corrigida propagação do limite individual do perfil e a verificação do teto comum do executor em lotes assimétricos. Sem ampliar limites nem habilitar formatos; ver `09`.

# MM-I — limites remotos de visão não comprovados

Revisão identificou que a prova de exemplo pequeno associa tetos locais à visão sem demonstrar máximos do destino. Cartão e confirmação direta informam a lacuna; aplicação de limites por rota continua pendente. Evidências em `09`.

# MM-I — prioridade na retomada parcial

Prévia publicada conserva prioridade a originais comprovados em retomada mista; alternativa visual só é oferecida quando a prévia válida não seleciona original. Não equivale a execução conjunta.

# MM-I — retomada visual sem novo upload

Tarefa sem resposta pode tentar novamente imagem ou quadro guardado após F5, com nova proposta vinculada e confirmação explícita. Lotes mistos continuam pendentes; evidências em `09`.

# MM-I — confirmação visual após tarefa publicada

Confirmação de visão passou a ocorrer após publicação e vínculo à tarefa, inclusive na regeneração. Cancelamento preserva o que foi guardado; evidências e limites em `03` e `09`. MM-I permanece aberta.

# 28/11/2026 — Checkpoint de continuidade da MM-I

A publicação da tarefa passou a aguardar confirmação antes de iniciar o agente. A recuperação mantém o mesmo ID se a confirmação se perder. O roteamento ganhou proposta para o subconjunto de originais comprovados do lote, e a proposta de visão passou a exigir vínculo com a versão publicada. Os recibos mediados identificam a fonte autorizada. Os resultados e as pendências da entrega integrada estão em `03`, `06` e `09`. O roteiro Windows segue em preparação para o aceite do proprietário.

# Passagem de trabalho anterior — MM-I parcialmente implementada

A pedido do proprietário, o checkpoint parcial e o roteiro para continuidade foram consolidados nos canônicos e publicados na branch corrente, sem declarar a MM-I concluída nem mesclar o PR. A SPEC consultada externamente foi preservada em `06` para o próximo checkout; estado, riscos e passos estão em `03`, evidências em `09`.

# MM-I — recibos de representações mediadas

A ferramenta registra intenção durável por fetch, incluindo quadro de vídeo, e conclusão ou incerteza sem guardar payload. Tarefas textuais aguardam ACK antes do run; regeneração alerta sobre possível reenvio. Evidências e lacunas em `03` e `09`. Ainda sem conclusão ou aceite da MM-I; MM-O permanece bloqueada.

# MM-I — proteção intermediária da ferramenta de anexos

Confirmação de PDF considera assinatura mesmo sob extensão enganosa. Após aprovação, o destino é revalidado na fronteira do fetch; redirecionamento e retentativa automática de `stream_options` são bloqueados. Falha ou cancelamento após o início sinaliza possível transmissão. Naquela etapa, esses sinais ainda não eram recibos duráveis nem concluíam a integração ao plano único; a etapa posterior de recibos está acima.

# MM-I — recibos de visão direta

A visão direta passou a gravar intenção antes do fetch e resultado depois, distinguindo imagem original, cópia preparada e quadro de vídeo. A recuperação de backup local preserva apenas recibos correspondentes à tarefa e aos arquivos confirmados pelo servidor. Naquela etapa, a ferramenta de anexos e demais alternativas ainda não tinham recibos; a etapa posterior está acima. Resultados e limites em `03` e `09`; sem homologação nem MM-O.

# MM-I — recibo ao vivo e roteiro em preparação

A projeção ao vivo de originais exige intenção e não aceita resultado terminal com fontes ou destino divergentes. A matriz de homologação Windows foi iniciada como rascunho e aponta explicitamente os bloqueios restantes; não é aceite nem solicitação de teste. Evidências e limites em `03` e `09`.

# MM-I — proteção de concorrência e retomada parcial

O envio de anexos passou a conferir contexto vivo, preservando alterações paralelas em outros chats; propostas de originais também revalidam uma assinatura do histórico publicado. Uma tarefa salva sem resposta pode ser tentada novamente sem repetir mensagem ou upload, mediante nova decisão. Testes, limites e pendências em `03` e `09`; não há aceite humano nem habilitação de originais baseada apenas em sondas sintéticas.

# 26/11/2026 — ditado do microfone e retorno do teste manual

O checkout local ganhou a escolha entre reconhecimento do navegador e Parakeet Ultra. O proprietário testou e confirmou que o Parakeet transcreveu corretamente. No navegador, relatou duplicação de palavras e frases. Pediu indicadores animados para gravação e transcrição nos dois modos e deixou a conversa na etapa de alinhamento com a Arena. Estado da árvore em `03`, critérios em `06` e evidências em `09`.

---

# MM-I — cancelamento, espera e dois chats

Após `01c6742`, a decisão de cancelar/publicar o item ZIP foi serializada com a recuperação; espera reconhecida não anuncia nem executa ferramentas e não envia anexos; testes cobrem uso posterior sem reenvio e escopo entre chats da mesma sessão. Áudio/vídeo continuam pendentes por ausência de runtime/modelo local ou capacidade comprovada de provedor para esse fluxo. Resultados, lacunas e comparação de auditoria em `09`; roteiro único em `VALIDACAO_MM-I_WINDOWS.md`. Não foi dado aceite humano e MM-O não foi iniciada.

---

# MM-I — integração para avaliação, com ressalvas

Integrados preparação de imagens pela fronteira, Fontes por conversa e ferramenta de inspeção com autorização individual, ZIP privado e PDF local limitado; áudio e vídeo retornam motivo de indisponibilidade. O shell e caminhos externos permanecem. Testes locais com simulador, lacunas e risco de publicação ZIP em `09`; roteiro único para o proprietário em `VALIDACAO_MM-I_WINDOWS.md`. Não há aceite humano nem autorização para MM-O.

---

# 26/11/2026 — portabilidade Windows e movimento exclusivo na MM-I

Validação da instalação dos componentes multimídia no Windows, correção do rastreamento de movimentação no NTFS e verificação de destino no próprio movimento de diretório. Corrigida a portabilidade dos testes de fronteira e centralizado o acesso aos codecs de imagem no servidor. Evidências em `09`.

---

# 25/11/2026 — escopo integrado da MM-I

O proprietário confirmou a leitura de um PNG no Windows pelo LiteLLM e definiu uma única homologação após a entrega integrada. O planejamento reúne normalização de imagens, fontes por conversa no Explorer e inspeção dos anexos. A MM-O reaproveitará o Explorer para apresentar os resultados produzidos. Critérios em `06`.

---

# 24/11/2026 — visão da MM-I pelo LiteLLM

Adicionada verificação de um destino interno da rota LiteLLM para o envio de imagens. O aplicativo mantém o alias selecionado e pede consentimento específico antes de transmitir anexos. Estado em `03` e evidências em `09`.

---

# 24/11/2026 — integração da visão no fluxo real da MM-I

O checkpoint da Arena em `3f794cd` foi conectado ao envio de PNG/JPEG, com prova de alvo, confirmação separada e retentativa explícita. O teste com simulador percorreu o aplicativo no Windows. Estado em `03` e evidências em `09`.

---

# MM-I — checkpoints de implementação parcial

Após o checkpoint isolado `5d344e1`, acrescentados um gate de capacidade ainda sem fonte/integração e um simulador HTTP local para provas. Corrigida a confirmação de envio sem mídia na landing e para anexos já prontos; o diálogo nomeia os arquivos guardados. Playwright cobriu esse fallback e cancelamento nas duas entradas, não o envio de visão. Ainda não constitui a entrega de visão; estado em `03` e provas e pendências em `09`.

---

# 24/11/2026 — aceite da U-1 e dos diálogos e preparação da MM-I

O proprietário aprovou as duas entregas e adiou o ajuste de foco no chat. Aceite em `08`, situação e pendência em `03` e `06`. O plano da MM-I foi preparado contra a base `6a895ff`.

---

# 24/11/2026 — correção da exclusão de conversas

A correção do commit `fix(sessions): usa revisão confirmada e retoma limpeza por ação explícita` foi validada pelo proprietário. Estado em `03`, testes em `09` e padronização dos diálogos registrada em `06` como pendência antes da próxima fatia.

---

# 19/11/2026 — sequência de microfatias consolidada antes da Fatia 16

A pedido do proprietário, corrigida a portabilidade do planejamento: 06 reúne ordem, objetivo, situação e dependências P-A→persistência/centro/multimodalidade/configurações→extensibilidade→retomada da Fatia 16; 01 aponta para essa fonte e deixa de apresentar C-1 como próxima; 03 identifica ponto atual e precedência das entradas históricas. Esclarecido o caráter progressivo de MM-I/MM-O, a discussão reservada e a ausência de aceite humano explícito próprio localizado para P-B/C-2. Sem novas decisões de produto, aceites inferidos, código alterado ou testes repetidos. Nenhum décimo documento canônico criado. Publicação autorizada pelo proprietário nesta conversa.

---

# 19/11/2026 — registro do aceite humano da C-3a

Proprietário informou pull concluído e processo homologado após os ajustes da Arena (`693051a` e `a49cc6c`). Conferidos HEAD, árvore inicialmente limpa e presença do nome original no destino/checkbox na landing. Aceite registrado em `08`, estado/limites em `03`/`06`/`09`. Nenhuma implementação, teste automatizado, commit, push, merge ou início da C-3b nesta rodada. A revisão Windows anterior cobriu `8af269e`; os gates Debian da usabilidade são relatados pela Arena e não foram tratados como execução local.

---

# 19/11/2026 — C-3a: ajustes de usabilidade (nome original + opção na tela inicial)

Dois ajustes de usabilidade pedidos antes da homologação. **Ajuste 1:** a cópia explícita no projeto passa a preservar o nome original (`uploads/relatorio final.txt`) em vez de `<artifactId>-<nome>`; colisão vira `arquivo (1).ext` na publicação, sem sobrescrever, e arquivos já existentes **não** foram renomeados. Reprodução vermelha antes em `ajustes.test.ts` A1/A2 (e nos dois casos de `lifecycle.test.ts` que replicavam a fórmula antiga — agora leem o caminho do produto). **Ajuste 2:** a landing ganhou o checkbox "Salvar cópia na pasta do projeto", desmarcado por padrão, só com Pasta selecionada, respeitado no primeiro envio e preservado na retentativa pelo estado do anexo (`modoCopia`). Gates Linux/Node 26.13.0: ajustes 5/5, SessionLanding 18/18, anexos 79/79, persistência 321/1 pulado, foco 207/0/0, ampla 2111 (3 nominais, 33 pulados), E2E C-3a 15/15 + C-1 6/6 + C-2 17/17, tipos 0, lint dos alterados 0/0, build ok. Sondas não reexecutadas; Windows não executado nesta rodada. Sem merge, sem C-3b, sem homologação; `08` intacto.

# 19/11/2026 — C-3a: U4 corrigido; U1/U2/U3 confirmados

A revisão independente de `b5cb48d` confirmou U1 (identidade por dono), U2/W3 (PUT aguarda a operação ativa da fila; GET lia registro commitado; explicação corrigida) e U3 (retomada adota a cópia materializada), e apontou um bloqueio restante: **U4**. A reserva inicial do `newId` ignorava o retorno de `gravarProgresso` antes de copiar — uma falha nessa primeira gravação materializava a cópia sem vínculo durável e, após reabrir o banco, o retry duplicava o arquivo. Correção localizada no chamador: reserva inicial indispensável recusa com `503 recovery_progress_pending` sem copiar; atualização posterior continua recuperável e adota a cópia pelo mesmo id (U3). A procedência do id vindo do plano é a prova de durabilidade — sem campo, tabela ou job novo.

Reprodução confirmada antes (1 cópia com `mapa:null`; **2** após o retry) e depois (0 → 1 → 1, mapa estável). Gates no Linux/Node 26.13.0: reteste 13/13, anexos 79/79, persistência 318/1 pulado, foco 204/0/0, ampla 2103 com `newFailures=[]`/`newSkips=[]`, E2E C-3a 10/10, tipos 0, lint dos alterados 0/0, build ok. E2E C-1/C-2 e sondas não reexecutados; Windows não executado nesta rodada. Sem merge, sem C-3b, sem homologação; `08` intacto.

---

# 19/11/2026 — C-3a: U1/U3 e U2 corrigidos após segundo reteste

O reteste independente sobre `bb96389` reconheceu o progresso (foco 202/202 no Windows, anexos 81/81, E2E 10/10, S01–S05 5/5) e manteve dois bloqueios de dados e uma pendência de explicação. **U1**: a identidade do artefato derivava só do `uploadId` do cliente, e o upsert global atualizava locator/bytes sem conferir o dono — o mesmo `uploadId` em duas conversas fazia A ler os bytes de B. Correção: dono na derivação da identidade e `WHERE` de dono no `ON CONFLICT`. **U3**: falha na gravação do progresso depois de materializar a cópia selava o plano; o retry devolvia mapa vazio com o arquivo pronto. Correção: adoção da cópia já materializada pelo mesmo `newId`, gravação de progresso que não propaga falha e selo do plano apenas quando tudo está durável. **U2**: o trace de `554f400` foi de **PUT**, não de GET; a resolução de dono rodava fora da fila e uma publicação viva vencia a corrida, devolvendo 503 sem esperar. Correção: resolução de escrita dentro da fila do próprio dono, com pendência abandonada ainda recusando 503. O relato anterior de “causa comprovada do E05” foi corrigido: o GET era um defeito real e distinto, mas não explicava o PUT.

Cada achado foi reproduzido vermelho antes (U1 e U3 com `expected [] to have a length of 1`; U2 com `expected 'session_publication_pending' not to be ...`) e verificado de novo revertendo a correção. Gates no Linux/Node 26.13.0: reteste 12/12, anexos 78/78, persistência 317/1 pulado, foco 204/0/0, ampla 2102 com `newFailures=[]`/`newSkips=[]`, E2E C-3a 10/10 + C-1 6/6 + C-2 17/17, tipos 0, lint dos alterados 0/0, build ok. Sondas não reexecutadas; Windows não executado nesta rodada. Sem merge, sem C-3b, sem homologação; `08` intacto.

---

# 19/11/2026 — C-3a: correção de R1–R5 e W1/W2/W3 após reteste

Reteste independente sobre `554f400` reprovou a C-3a: cinco reprodutores (R1 identidade por nome/tamanho; R2 disputa de escritor; R3 limpeza por chat sem efeito e apagando a sessão; R4 confirmação simultânea duplicando cópia; R5 origem tombstoned ainda servindo bytes) e três achados W1–W3. As cinco reproduções foram portadas para `attachments/reteste.test.ts` e **falharam antes** das correções; depois, 10/10.

Correções: identidade do artefato derivada da tentativa (`uploadId`) com `ON CONFLICT` atualizando locator/bytes/sha (R1); claim atômico do escritor antes do primeiro `await`, 409 para o perdedor e nenhum `unlink` alheio (R2); `chat_id` no plano de limpeza com seleção por ownership do catálogo e remoções restritas ao chat (R3); `confirmRecovery` sob a fila existente, progresso durável por item e `newId` estável (R4); revalidação de lifecycle da origem no confirm e por item (R5). W1: caminho nativo do vitest (a suíte de store não coletava no Windows). W2: Lixeira injetada no `lifecycle.test.ts`, sem seletor de plataforma. W3: **causa comprovada** do 503 `session_publication_pending` do E05 — a leitura de anexo herdava o journal de publicação de outra operação; a hipótese de autosave não era a causa, e a correção não usou espera nem retry.

Gates no Linux/Node 26.13.0: `reteste.test.ts` 10/10, anexos 74/74, foco 202/0/0 (era 177/2 com `store.test.ts` sem coletar), ampla 2097 com `newFailures=[]`/`newSkips=[]`, E2E C-3a 10/10 (E05 e E07 na suíte completa) + C-1 6/6 + C-2 17/17, tipos 0, lint dos alterados 0/0, build ok, sondas 13/13 na cópia portátil (10/13 no runner canônico por defeito do template). Windows não executado; comando isolado e esperados na entrega extensa. Sem merge, sem C-3b, sem homologação; canônicos 03/06/07/09 atualizados, `08` intacto.

---

# 19/11/2026 — C-3a reentregue após parecer REPROVADA

Parecer independente sobre `df86f6d` reprovou a C-3a: 13 sondas vermelhas (B01–B11) e cinco falhas de foco no Windows (T14–T17 e T32). Corrigido o núcleo servidor (dono/contexto do catálogo, fila por dono, transação única estado+ledger com intenção durável, Lixeira como porta única, contenção canônica, admissão atômica com stage no volume do destino e `flags:'wx'`, recuperação com plano durável) e o cliente (recibo antes do `File`, prontos preservados, chip “salvo sem mensagem”). As 13 sondas viraram regressões do projeto em `attachments/probes.test.ts` (19 casos); T15/T28/T29/T36 foram corrigidos no cenário em vez de oficializar o defeito; T14–T17 passaram a interromper escritor real e reconciliar em processo novo.

Durante a rodada apareceu defeito fora do parecer: leitura de anexo em Pasta offline devolvia 409 e quebrava C-1/F5; `GET` agora degrada com lista honesta e escrita continua 409 (H1d). Gates no Linux/Node 26.13.0: anexos 61/61, foco 199/0/0 com `missingCriteria=[]`, ampla 2085 com `newFailures=[]`/`newSkips=[]`, E2E C-3a 10/10 + C-1 6/6 + C-2 17/17, tipos 0, lint novos 0 (84 = base), build ok, sondas 13/13. Windows não executado: launcher e teardown corrigidos e runner `.ps1` entregue; validação permanece pendente. Sem merge, sem C-3b, sem homologação; canônicos 03/06/07/09 atualizados, 08 intacto, evidências externas em `memoria-de-projeto/C-3a/reentrega-2026-11-18/`.

---

# 17/11/2026 — consolidação do encerramento técnico C-2 e publicação documental

Após o autocomplete de pastas, proprietário pediu conferir se restava algo dos ajustes, atualizar documentação e subir tudo ao GitHub. Conferida árvore limpa em24bfd55 e envio anterior do código; consolidado encerramento da implementação C-2 em03/06, pronta para aceite humano final. Não adicionadas funcionalidades nem executados testes novos nesta alteração documental. Referenciados resultados reais da última entrega:141 aprovados/13 pulados, E2E17+6 e tipos/build/lint do perímetro0. Autopilot/assistência/sandbox/anexos continuam fora do recorte. Sem merge, homologação inferida ou início de próxima fatia; estados de memória e dívida C1 preservados.

---

# 17/11/2026 — autocomplete de diretórios da landing

Implementada sugestão de diretórios conforme caminho digitado, por pedido do proprietário. Reutilizado listSessionWorkspaceDirectories/GETapi/fs/list, com AbortSignal opcional compatível. Hook próprio trata debounce180ms, listagem exata, prefixo incompleto pelo pai, erros e concorrência; App intocado. UI lista subpastas separadas das recentes e permite explorar por clique/teclado sem ativar destino. Confirmação continua na validação existente; drive sem barra aponta consistentemente para raiz.

Testes: regressão141 aprovados/13 pulados (nove arquivos), C2E2E17/17 e C1E2E6/6, tipos/build/lint do perímetro0. J17 com filesystem sintético real comprova duas descidas, filtro de arquivos, negativa de permissão, rascunho preservado, ausência de validação/LLM ao explorar e confirmação final única. Hook testado contra resposta antiga após abort. Docs03/06/07/09 atualizados,08 intacto; sem ampla/API externa/dados reais/aceite/avanço de fase. Evidências na memória operacional externa.

---

# 17/11/2026 — corrigidos tema claro, caminho, Explorer, F5 e Nova sessão

Proprietário trouxe cinco capturas/comportamentos. Reprodução integrada J16 com conversa já existente confirmou fundo escuro nos dois composers, input vazio apesar da pasta selecionada, árvore antiga após escolher Chat, F5 abrindo conversa anterior e Nova sessão reabrindo Explorer fechado. Corrigidos tokens centrais claros, prefill/busca do menu e transição para Chat; extraído `useLandingContext` com destino booleano best-effort e sem persistir pastas/grants. App perdeu duas linhas; removida abertura forçada do Explorer, acrescentado apenas wiring do guarda existente de arquivos não salvos.

J16 verde e captura clara conferida; regressão135/13/0 (oito arquivos), C2E2E16/16 e C1E2E6/6, tipos/build0, lint perímetro0 e mesmas17 mensagens do App na comparação nominal com a base. Sem dados reais, APIs externas, ampla nova, aceite ou próxima fatia. Canônicos03/06/07/09 atualizados,08 preservado; publicação na mesma branch conforme autorização vigente.

---

# 17/11/2026 — menus descendentes e crescimento real do input

Proprietário pediu menus para baixo e corrigir expansão do input, além de esclarecer opções futuras. Reproduzido J15 contra o código anterior: após sete linhas, card permaneceu86px (esperado>136). Removida altura fixa do card, mantido mínimo86px; textarea não é comprimido por flex e continua com teto200px/área útil. Recalcula quando largura/viewport mudam. LandingExecutionControls ancora o portal abaixo do botão e limita sua altura, preservando rolagem. App/backend intactos.

J15 verde com crescimento, texto colado, rolagem, redução e viewport menor; J14 verifica explicitamente a direção para baixo nos três menus. Foco36/36, E2EC2 15/15, tipos/build/lint0. Explicado ao dono: Autopilot, assistência de permissões e sandbox são capacidades não implementadas, não erros de clique. Canônicos03/06/07/09 atualizados,08 preservado; publicação no mandato existente, sem merge/aceite/avanço de fatia.

---

# 17/11/2026 — corrigido bloqueio dos menus em Chat

Proprietário apontou nova captura com Chat selecionado. Causa: o bloqueio global de semPasta em LandingExecutionControls impedia abrir menus, embora a rodada anterior provasse os controles em Pasta. Separado bloqueio de envio do bloqueio por opção; menus abrem em Chat, mas escolhas restritas continuam desabilitadas e guardadas também nos callbacks. Projeções efetivas ask/manual e raiz nula preservadas, sem tocar App/backend. Teste T11 atualizado e novo teste de interação+snapshot; J4 integrado passa a abrir os três menus em Chat. Foco36/36, C2E2E14/14 e tipos/build/lint0, perfis sintéticos. Documentação atualizada, publicação sob autorização vigente, sem merge/aceite/avanço de fase.

---

# 17/11/2026 — controles reais da barra da landing; commit/push autorizados

Após o menu único de contexto, proprietário apontou Agente/Interativo/permissões e autorizou publicação na branch de trabalho. Extraído `LandingExecutionControls`: Interativo antes era span, agora seletor; Planejar usa o modo existente, permissões usam o nível existente com confirmação para Permitir tudo. Menu único alterna seções de execução e permissões, enquanto o seletor de modos preserva os quatro modos atuais. Popups portados ao body evitam corte por ancestrais; posicionamento acima da barra, teclado e foco verificados. Nenhum novo estado/regra no App, backend ou armazenamento paralelo.

Usuário confirmou por resposta explícita: + fica desabilitado até C-3. Recursos não implementados da referência continuam indisponíveis; sem upload antecipado, novos grants ou Autopilot. Foco35/35, regressão130/13/0, E2E C2 14/14 e C1 6/6, tipos/build/lint do perímetro0, perfis sintéticos e fixture HTTP local. 03/06/07/09 atualizados,08 intocado, sem merge ou próxima fatia. Evidências externas na pasta operacional do ajuste.

---

# 17/11/2026 — Codex: menu único da landing e correção de controles

Base local recebida limpa em `bb6857a`. Proprietário autorizou implementar menu único Chat/pastas, histórico e caminho manual dentro do menu, retirada de dicas e correção dos controles. Criado `LandingContextMenu`; adicionada porta cliente para o endpoint de recentes já existente, sem novo backend/storage. Retirado o antigo formulário externo da landing. Corrigida detecção de clique fora do seletor inferior de modelos, e travados os seletores durante envio.

App.tsx preservado byte a byte nesta rodada. Testes C-1/C-2 adaptados ao novo fluxo, mantendo provas de Chat sem filesystem, validação pendente, falha de criação/publicação e rascunho preservado. Novo cenário integrado prova histórico real após F5, escolha de recente, retorno a Chat e viewport pequeno. Capturas revelaram corte por ancestral e, depois, medição desatualizada após mudança responsiva; correção limita à coluna e observa seu redimensionamento. Evidência final em 09 e na memória operacional externa. Sem commit/push/merge, aceite humano ou avanço de fatia.

---

# 13/11/2026 (6) — C-2 implementada; achados RV01–RV08 do parecer corrigidos; gates verdes; aguarda homologação

Implementação da C-2 na branch `0f2e5de2-agente-window` a partir do pacote `memoria-de-projeto/C-2/C-2/` e do parecer independente (`parecer/PARECER_C_2.md`, RV01–RV08). Duas etapas: **`7b0292e`** (landing do centro com seletor LLM real no lugar do Copilot, rascunho do App no composer, adaptação 800×600, sem "This Computer", PT-BR) e a **correção dos oito achados do parecer** no mesmo working tree — RV01 seleção explícita de provedor/modelo/permissão/mode confirmada no primeiro envio; RV02 `esperarPublicacao` publica ANTES de iniciar o run, com retry na MESMA sessão via banner `Tentar novamente`; RV03 rascunho do landing é fonte única e preservado em recusa/erro; RV04 `Chats` e grupos de projeto separados na lateral com contagem; RV05 menus e foco do composer; RV06 chip `Contexto não medido`; RV07 composição da referência (título 26/600, faixa colada ao card 800×86, tip box abaixo); RV08 jornadas T19–T30 implementadas em `e2e/c2_centro.spec.ts`.

**Gates (Debian/Arena, Node 26 canônico):** typecheck 0 · FOCO (26 arquivos do `VALIDAR_C2_WINDOWS.ps1`) **422/13/0** · ampla diff nominal **0/0** vs baseline · lint **111 = 111** · build exit 0 · **E2E C-2 12/12 (J1–J12)**. Evidências em `memoria-de-projeto/execucao-c2/` (`e2e-c2-jornadas.md` e JSONs). **Atualizados 03/06/07/09; `08` intocado (nenhum aceite inferido); Windows do `VALIDAR_C2_WINDOWS.ps1` não executado (pendência); sem merge (PR #1 OPEN); U-1/C-3/MM-I/MM-O não iniciadas.** Comparação de screenshots com as referências do parecer e homologação são o passo seguinte.

---

# 16/11/2026 (5) — MM-0 homologada pelo proprietário; publicação autorizada

O proprietário confirmou expressamente o aceite da MM-0 e solicitou push. Registrados escopo, origem do relato de teste das sete ferramentas, sucesso remoto informado do Chat Google e ressalvas técnicas no 08. Correção Google/LiteLLM sem ferramentas em **055bbd4** (140/140, tipos/lint, testes HTTP locais reais contra fixture); não implementa mídia. Atualizados 03/06/08/09 e este histórico, sem modificar os registros de testes anteriores nem inferir aceite de outras frentes. Sem merge e sem iniciar C-2.

A pedido do proprietário, verificada a documentação da próxima fatia: C-2 está prevista na SPEC geral C, seção 5, matriz C-T05–08/15/16 e planejamento F/H, mas não há pacote específico consolidado contra o estado pós-C-1/MM-0. É necessária preparação documental antes da implementação, sem reabrir G1/G2 nem acrescentar responsabilidade no App.

---

# 16/11/2026 (4) — correção autorizada: Chat sem ferramentas e Google/LiteLLM

Sobre d1dd69d, o proprietário relatou 400 `Function calling config is set without function_declarations` no Google via LiteLLM e autorizou a correção. Regressões de transporte HTTP local reproduziram a rejeição antes do ajuste (2/2 vermelhas). `agir/server/vizinho.ts` agora só envia `tool_choice: auto` se houver ferramentas efetivamente anunciadas; `agir/server/anuncio.ts` omite o anúncio Gemini quando o filtro deixa zero funções. Preservados ferramentas de Pasta, Chat sem tools, seleção de provedor e ausência de retry/fallback. Nenhuma mudança no App, MM-0 ou geração de mídia. Bateria 140/140, typecheck/lint exit 0. Provedores remotos não acionados; sem ampla/build/E2E novos. Fonte e documentação permanecem locais, sem commit/push/merge.

Consolidado também o reteste Windows anterior da MM-0 em d1dd69d: foco 99/99, sondas originais 7/7, build/tipos/lint aprovados; ampla 1894/44/31 contra base 1797/42/31, duas diferenças de timeout App aprovadas no reteste 2/2, com ressalva explícita. Nenhuma homologação humana inferida. Evidências no diretório externo memoria-de-projeto, pastas correcao-google-sem-tools-2026-11-16 e reteste-MM0-2026-11-16.

---

# 16/11/2026 (3) — MM-0: parecer independente (6 achados) corrigido e revalidado

Parecer do revisor independente (Windows, sobre `47c9a77`): **REPROVADA para homologação** com seis achados — nenhum deles indicava mídia ligada à UI (o domínio segue sem transporte), mas consolidaria contratos incorretos para as próximas fatias. Correções aplicadas na mesma branch, sem avançar C-2/C-3/MM-I/MM-O:

- **MM0-A1 (alto)** — `capacidades.ts`: restrição conhecida com medida ausente passava como `disponivel` (a regra 4 da SPEC: "limite/medida necessário mas desconhecido → desconhecida") e a interseção do pool filtrava dimensões ausentes, apagando teto conhecido de um destino. **Correção:** cada limite exige sua medida para ser considerado satisfeito (`limite-desconhecido` na ausência); no pool, conjuntos de medidas assimétricos mantêm o resultado desconhecido. Negativos novos: medida omitida (alvo único e pool) + dimensões assimétricas; positivo 10+20→10 preservado.
- **MM0-A2 (alto)** — `entradas.find` considerava só a primeira entrada da combinação: uma negativa na segunda era ocultada pela ordem. **Correção:** TODAS as entradas correspondentes participam (evidências achatadas; restrições em união com o MENOR teto). Negativos com as duas ordens + conflito de tetos (8 passa, 15 falha).
- **MM0-A3 (alto)** — o avaliador público aceitava identidade de pool (inclusive `destinos: []`) como deployment individual. **Correção:** identidade com `pool` sempre responde `desconhecida` com `pool-exige-composicao` — a disponibilidade de pool só sai de `comporCapacidadeDePool` (que continua com as guardas T18).
- **MM0-A4 (médio)** — `ehObjetoPlano` aceitava qualquer objeto não-array: `Object.create(alvo)` confirmava identidade e `messageId` herdado entrava no DTO do artefato. **Correção:** objeto genuinamente plano (protótipo `Object.prototype` ou `null`) em todos os validadores/montagens. Testes: identidade herdada recusada + positivo de dado plano; artefato com opcional herdado recusado + positivo com opcional próprio.
- **MM0-A5 (médio)** — `adaptarMensagemLegada` substituía o ID legado por hash derivado. **Correção:** `messageId` preserva o ID opaco da ChatMessage verbatim (SPEC 01 §2.2); só `partId` deriva. T03 reescrito (preservação sem normalização/truncamento; par mesmo-id×índices documentado) + asserção no fixture real T21 (`envelope.messageId === mensagem.id`).
- **MM0-A6 (médio)** — fronteira de imports usava `startsWith(MULTIMODAL + "/")` e classificava os 7 imports internos como fuga no Windows (`\`). **Correção:** relação portável com `relative`/`isAbsolute`/`sep`; assert mantido (não removido, não condicionado a Linux).

**Sondas do revisor incorporadas:** `__tests__/sondas-revisao.test.ts` com as 7 reproduções literais (import relativo) — **antes 7/7 falhavam, agora 7/7 passam**. Meta-teste T24 atualizado para contar 5 arquivos de teste (4 originais + sondas).

**Gates Debian desta rodada:** foco **99/99/0/0**; regressão (lista do runner) **204/191/0/13** (11 arquivos); agir rotas+chatExecucao **63/63**; typecheck **0**; lint **0**; ampla **1969/1932/4/33** com **diff nominal 0 novas/0 resolvidas** vs `baseline-nominal.json` (mesmas 4 pré-existentes; `comparacao-rev.json`); E2E C-1 **6/6 (43,6 s)**. Uma primeira execução da regressão com Node do sistema (`v22`) falhou por ABI do `better-sqlite3` (`Module did not self-register`) — reexecutada com o runtime canônico `node v26.13.0`: 204/191/0/13 (falha ambiental, não do produto).

**Pendências declaradas:** reexecução Windows do foco corrigido (99 esperados) + execução final do runner v1.1 do revisor (errata do runner é externa ao repositório); `vite build` OOM no sandbox (limitação de ambiente); homologação humana (`08` intocado). Commits `d0e63d8`+`47c9a77` já publicados; correções desta rodada seguem commit/push na mesma branch, sem merge.

---

# 16/11/2026 (2) — MM-0 implementada: contratos neutros multimodais (commit local `d0e63d8`)

Ordem do proprietário ("pode começar") após entrega do pacote SPEC `memoria-de-projeto/MM-0/` (base `775e4a6`; manifesto conferido **38/38** íntegros; ordem de leitura 00→07+referências seguida; canônicos 01/02/03 e D140/G2 relidos). Trabalho todo na branch `0f2e5de2-agente-window`.

- **Núcleo puro** em `src/domain/multimodal/` (5 arquivos + 4 suítes): envelope v1 com partes ordenadas e IDs opacos; adaptador legado com ID determinístico (hash estável, pré-imagem comprimento-prefixada — sem relógio/aleatoriedade/crypto); projeção de texto sem trim com falha explícita para parte não textual; validador de escrita estrito (versão/tipo/campo desconhecido = diagnóstico com caminho, sem ecoar payload, sem sucesso descartando campos); artefato sem autoridade (`pronto` exige bytes+sha256 canônicos no runtime E no typecheck; proibidos url/path/apiKey/headers/base64); capacidade efetiva na ordem obrigatória (negativo/codec → identidade/perfil/evidência → manual nunca confirma → limites com unidade (zero real, desconhecido nunca vira infinito) → disponível só com verificável+atual+codec exato+limites); pool por **interseção** (mínimo comum;10+20→10).
- **Portas:** Conversa/Agir/Provedores reexportam os MESMOS tipos pelos `contract.ts` e barrels (+54 linhas, só tipo); fixture de integração prova atribuição mútua sem imports internos. **Nenhum payload ativo ganhou `parts`; App.tsx e UI intocados** (teste: nenhum `.tsx` importa o domínio).
- **Matriz T01–T26** coberta com 82 testes (nomes exatos na entrega). Autoauditoria adversária: mídia sem texto, endpoint trocado com mesmo modelId, pool parcial, versão futura, SHA ausente, byte no limite, campo secreto, CRLF congelado, import que carregaria servidor — todos com teste. **Mutação "avaliar sempre disponível" → 24 falhas → restaurado** (suíte não é vazia). Dois bugs internos eram de AUTORIA de teste (cenário T12 invertido; meta-teste T24 casando com os próprios rótulos) — corrigidos; nenhum defeito do produto encontrado.
- **Gates Debian (execução real):** foco **82/82/0/0**; regressão (lista do runner Windows) **204/191/0/13**; agir rotas+chatExecucao **63/63**; typecheck **0**; lint **0**; build oficial: `fs-boundary`+`tsc -b` OK, **`vite build` OOM (exit 137) no sandbox de 3,9 GB** — limitação de ambiente reproduzível (2 tentativas); ampla baseline **1870/1833/4/33** → pós **1952/1915/4/33** com **diff nominal 0 novas/0 resolvidas** (4 = themeTokens×2/editorTabs/monacoLoadFailure, pré-existentes); E2E C-1 **6/6 (43,1 s)**.
- **Condição:** **PRONTA PARA GATE WINDOWS** (`VALIDAR_MM0_WINDOWS.ps1` — não executado; sem simulação de plataforma). Entrega: `/home/user/memoria-de-projeto/execucao-mm0/ENTREGA_MM_0.md`. Canônicos 03/04/06/07/09 atualizados; **`08` não tocado (sem aceite humano)**. **Commit local `d0e63d8` sem push (a SPEC não autoriza push por si só), sem merge, sem avanço automático para C-2/C-3/MM-I/MM-O.**

---

# 16/11/2026 — Proprietário homologa C-1, aceita dívida da primeira exclusão e autoriza publicação

Após uso manual, o proprietário confirmou o encerramento da C-1 e autorizou commit/push na branch de trabalho. Relatou aviso de revisão alterada na primeira exclusão, resolvido ao recarregar e tentar novamente; pediu manter como dívida para ajuste posterior. Registro **C1-EXCLUSAO-01** em `06`, aceite com ressalva em `08`, estado em `03`. Nenhuma correção de exclusão foi implementada nesta rodada. Sem merge na base ou avanço MM-0.

---
# 16/11/2026 — Codex corrige R2-1/R2-2 da C-1 e valida o runner original no Windows

Autorização do proprietário: corrigir diretamente e atualizar a documentação do estado real. Sobre `7ac8260`, a revisão confirmou perda do primeiro texto quando a criação falhava enquanto outro rascunho era digitado, e falso negativo do E2E ao comparar caminhos dentro de JSON bruto.

- `hooks/useLandingSubmission.ts` assume rascunho e serialização da criação; a landing mantém texto visível e somente leitura durante confirmação, anuncia a espera e impede botão/Enter concorrentes. Recusa/erro liberam retentativa mantendo o texto; só aceitação limpa. **App.tsx não alterado**; dívida geral de responsabilidades preservada.
- Spec E2E compara `path`/`cwd` decodificados e ganha cenário de criação com falha 500, tentativa de edição/reenvio, preservação do texto, retentativa única e F5. Runner Windows passa de cinco para seis cenários.
- Gates locais Windows: **91 aprovados/13 pulados**, **6/6 integrados** pelo runner e fontes do repositório, **build exit 0** (TypeScript + Vite), **lint exit 0** nos quatro TS/TSX alterados. Perfis descartáveis e provedor local controlado, sem dados pessoais. Suíte ampla não repetida. Artefatos e limites em `09`.
- Canônicos 03/04/06/07/09 atualizados; `08` não alterado, pois **homologação humana C-1 permanece pendente**. Sem commit/push/merge desta correção e sem MM-0. Os registros anteriores abaixo descrevem rodadas históricas, não o gate vigente.

---
# 16/11/2026 — Reteste do Codex da C-1 (aprovado com ressalvas) → rodada2: envio durante validação bloqueado visível + e2e Windows (.ps1)

O reteste independente do Codex sobre `50386ad`, comunicado pelo proprietário, **aprovou B1–B3 e F4 tecnicamente com ressalvas** (B1/B2/F4 confirmados no Windows; B3 confirmado pela correção em Chat; 155 testes verdes e 4 cenários integrados). As ressalvas foram respondidas nesta rodada (commit **`6db61d1`**, push `50386ad..6db61d1`, **PR #1 segue OPEN, sem merge, sem MM-0**):

- **Ressalva 1 — envio antecipado em Pasta, causa não isolada:** causa **isolada no handshake da landing** — o texto era apagado *antes* do resultado das guardas e `workspacePickerPending`/`workspaceChangePending` recusavam em silêncio (perda irreversível). Correção: `SessionLanding.submit` só limpa o campo no duplo-Enter e **devolve o texto** quando a landing recusa ou o submit falha; `handleLandingSubmit` passa a `Promise<boolean>` com **aviso visível** em cada recusa (escolha/validação em voo, sem pasta escolhida, arquivo não salvo, falha) e o envio só é aceito com workspace selecionado. **Nada trata corridas verdes posteriores como explicação da ocorrência.**
- **Cenário determinístico (prova da ressalva):** teste unitário e teste E2E **seguram a validação real** (`aoValidarWorkspace` gate / `page.route` em `POST /api/workspaces/validate`): envio durante a validação → **aviso visível + texto mantido + zero `/api/worktrees`**; ao liberar → workspace selecionado → **reenvio aceito e concluído** (`Resposta do modelo em Pasta.`). **RED** com a correção revertida: o aviso nunca aparecia. Sem espera arbitrária.
- **Ressalva 2 — runner/spec Linux-only:** novo **`platform/scripts/e2e-c1.ps1`** (PowerShell: servidor na porta 5211, **Chrome local** do Windows, mesmos 5 cenários) e o spec passou a ser **portável**: `tmpdir()`, normalização de separador de caminho e botão por `'Workspace atual'` (sem regex do caminho bruto). O `.ps1` **não foi executado nesta sessão Debian** — executado pelo avaliador em Windows.
- **Ressalva 3 — dívida do App (2845 → 2875 linhas, +30):** tratada **explicitamente** nos `06` (parágrafo de dívida da C-1) e `04` (regra: não acrescentar regras no App sem extração). O crescimento é o handshake desta correção; `preparacao.ts` continua a extração legítima de B2; criação de sessão, coordenação de execução e montagem do Explorer permanecem como dívida declarada, com extração futura preservando comportamento e contratos testados.

Gates Debian da rodada2: typecheck **0** · foco **106/84/0/22** · ampla **1867/1830/4/33** (4 = baseline `themeTokens`×2/`editorTabs`/`monacoLoadFailure`, **reconfirmadas com stash**) · lint delta **0** · **E2E 5/5** (backend controlado; provedor real não declarado). Documentação canônica 03/04/06/09 atualizada nesta mesma entrega. **Homologação continua com o proprietário; MM-0 não autorizado.**

# 15/11/2026 — Revisão do Codex da C-1: correções B1/B2/B3/F4 implementadas e reentregues

A revisão independente (`DIAGNOSTICO_C1_REVISAO.md`, aprovada pelo proprietário) apontou quatro defeitos na C-1; o dono autorizou a implementação sem nova aprovação de mapa. Correções entregues em três commits na branch `0f2e5de2-agente-window` (base `0c5dc0f`, **sem merge, PR #1 OPEN, sem MM-0**):

- **B1 (`31f318c`)** — migração do rebuild `sessions`: `legacy_alter_table=ON` + `foreign_keys=OFF` fora da transação com **leitura de volta** (abort antes de qualquer RENAME), `PRAGMA foreign_key_check` **dentro** das transações de 064a e C-1 (violação = rollback), `finally` restaurando os pragmas, pós-região com `console.warn` para perfil pré-corrompido (reparo fora de escopo). Sonda RED: `foreign_key_check` = 5 violações na base legada preenchida → GREEN `3/3` (pasta `session-persistence` 240/239/0/1).
- **B2 (`4653f55`)** — causa-raiz do 409 indevido: preparação do run chamava `permission`/`instruction` incondicionalmente (e `onChangePermission`/`onChangeAutomaticDeletes` da ChatPanel idem). Modalidade passou a resolver as políticas: predicado único `sessaoSemPasta` em `domain/sessionState.ts` + `prepararExecucaoAgir` na casa Agir (`agir/ui/client/preparacao.ts`) — Chat = só modo efetivo `ask`, sem `POST /api/agir/permission|instruction`; Pasta = sequência histórica intacta; servidor/guards intocados. RED: `to not include '/api/agir/permission'` → GREEN.
- **B3 (`4653f55`)** — `explorerEnabled = !!explorerWorkspacePath`: em Chat o módulo não sobe (sem `/fs/workspace`, sem `discoverRoot`, sem Git), vista no estado vazio existente e botão “Abrir pasta” **só na landing** (decisão registrada; a confirmar na homologação). RED: `['/fs/root'] to deeply equal []` → GREEN.
- **F4 (`4653f55`)** — terminal sem workspace: contrato `workspace` de `string` para `string|null|undefined` na cadeia TerminalPanel→Bridge→VSCodeTerminal (o `''` era fachada de raiz), estado honesto `data-pty-status="sem-workspace"`, instância inicial e `open` de PTY **não nascem** sem raiz; em Pasta inalterado (`open` com cwd real). REDs: `expected '' to be null` e `data-pty-status` → GREENs.
- **Testes integrados (`9dad771`)** — `e2e/c1_correcoes.spec.ts` com servidor Vite **real** spawnado (roteira m7), banco **legado plantado** e Chromium real: **4/4** (migração+cascatas; Chat completo sem 409/permission/instruction/`/fs`/`/git` e terminal sem `open`; Pasta com permission/`/fs/workspace`/`cwd` real; reboot real + `409 session_context_immutable`). **Backend controlado** (fixture SSE local) — **não** é E2E com provedor real; esta **não é declarada executada**. Runner `platform/scripts/e2e-c1.sh` (Chromium do ambiente; CDN Playwright fora da lista de hosts).

Gates Debian da reentrega: focos **3/3**, **240/239/0/1**, **91/69/0/22**, **239/233/0/6** · ampla **1866/1829/4/33** (mesmas 4 pré-existentes, confirmadas com stash) · typecheck **0** · lint delta **0** · E2E **4/4** (log: `/home/user/memoria-de-projeto/execucao-c1/rev-c1-gates.log`; reentrega: `ENTREGA_C_1_REENTREGA.md`, §§1–10). Windows não executado. Nenhum aceite inferido; homologação continua com o proprietário após a revisão do Codex.

# 15/11/2026 — C-1 implementada e entregue para homologação (`d589179`)

Com a **autorização expressa do proprietário** (“Autorizo a implementação da fatia C-1, conforme a especificação vigente… respeite os contratos existentes, não faça merge na branch principal e apresente os testes e as evidências para homologação humana”), a fatia **C-1 (Chat e workspace imutáveis)** foi implementada a partir de `5720ca2` na branch `0f2e5de2-agente-window`, no commit **`d589179`** (29 arquivos, +1.228/−186) e publicada (push `5720ca2..d589179`; **PR #1 segue OPEN, sem merge**). SPEC governante: `C_SPEC_TELA_CENTRAL_E_ANEXOS.md` (§2/§3/§4/§5.3/§8), com `SPEC_PERSISTENCIA.md` como regra de compatibilidade/migração.

O que a fatia entregou: **modalidade explícita** Chat/Pasta na landing (default **Chat**, sem fallback `workspace-local`), **raiz nula de Chat** persistida com migração aditiva (`context_kind`, legado permanece `workspace`; digitação E5 preservada — digest antes do enriquecimento), **imutabilidade** no servidor (`POST/PUT/change-workspace` forjados → `409 session_context_immutable`, mesma raiz = no-op, chat inacessível → 404; `other-chat-source` → 403; `project-memory` → 409) e **execução Chat sem tools de workspace** no Agir (`ferramentasPermitidas: []`, `criarExecutores` nunca chamada, guarda honesta na primeira ferramenta forjada, `instruction`/`permission` → 409, modo efetivo `Perguntar`, `lerPermissaoEfetiva(null) = manual`). No cliente: ChatInput desabilita **Agente/Editar** e **“Permitir tudo”** com motivo na própria opção; captura de 409 orienta “Iniciar outra conversa nesta pasta”.

Testes: sondas **RED 9/9** antes do GREEN em `sessionContext.test.ts` (final **11/11** com negativos MC1/M5), `chatExecucao.test.ts` **4/4** (C-T04 + negativos Agir), SessionLanding **14/14** (3 C-T05 + 6 testes legados ajustados à modalidade), App **77** (64 pass/0 fail/13 skip — 4 C-T05: default Chat, envio sem worktree, pasta sem escolha, erro nativo), ChatInput **35/35** (4 C-T08), fatia07 **3/3**. Gates Debian: **foco 636/0/20** · **ampla 1823/4/33** (mesmas 4 pré-existentes `themeTokens`×2/`editorTabs`/`monacoLoadFailure`) · **typecheck 0** · **lint delta 0** (23 = 23; arquivos novos 0). Evidências em `/home/user/memoria-de-projeto/execucao-c1/`.

Aprovação técnica ≠ homologação humana: a **homologação da C-1 é do proprietário** (entrega + roteiro em `/home/user/memoria-de-projeto/execucao-c1/ENTREGA_C_1.md`); **nenhum aceite é inferido** e nada é atribuído a M1–M8/DEBT-25/MC1 (D197). **Windows não foi executado** nesta sessão (receitas na entrega). Próxima fatia: **MM-0**, somente após homologação e nova autorização.

# 15/11/2026 — P-C homologada pelo proprietário após validação Windows

O proprietário registrou o **aceite humano da P-C** após validar, com o Codex no **Windows**, a versão **`69f4510`**: aviso **“Cópia salva”** ao salvar a cópia da identidade excluída, confirmação **preservada após F5**, retentativa **sem duplicação**, conteúdo local **preservado** e identidade original **ainda excluída**. Os **30 testes focados** dessa rodada passaram. Resultado **comunicado pelo proprietário**: esta sessão não executou os testes Windows e os artefatos externos do Codex não estão neste ambiente. As correções **PC-R1/PC-R2** já haviam sido confirmadas na rodada anterior. Aprovação técnica ≠ homologação humana; nenhum aceite é atribuído a M1–M8/DEBT-25/MC1 (D197). **C-1** é a próxima fatia planejada e **segue sem autorização de implementação**. Consolidação documental nesta rodada (canônicos `01`/`03`/`06`/`07`/`08`/`09`, memória operacional, entrega da P-C e estado estruturado), **somente documentação, sem alteração de código e sem merge na base**.

# 15/11/2026 — P-C: ressalva de comunicação corrigida (`69f4510`)

O reteste independente (Debian) aprovou a reentrega **com uma ressalva**: após salvar a cópia da identidade excluída a UI mantinha o aviso genérico de “alterações locais não salvas”. Correção em **`69f4510`** (4 arquivos, +131/−12): recibo estruturado `copyConfirmed?: boolean` + constantes `MENSAGEM_EXCLUIDA_CONTEUDO_PRESERVADO`/`MENSAGEM_EXCLUIDA_COPIA_SALVA`; `projetarRecovery` escolhe texto fixo por `kind==='excluida'`+flag (mensagem gravada nunca vira UI); `recover()` grava o recibo somente no ACK e o preserva no ciclo intermediário de cópia. Testes novos: projeção (`sessionRecovery.test`) e **UI completa** no cenário do parecer (410 → clique → ACK troca o aviso → F5 → retentativa sem novo POST e exatamente 1 cópia). Gates Debian: foco **98/0/13** · ampla **1797/4/33 (1834; 186 arq — mesmas 4 pré-existentes)** · typecheck **0** · lint delta **0**. Push `6feef9f..69f4510`.

# 14/11/2026 — entrega da P-C e correções PC-R1/PC-R2

Entrega inicial em **`269e9e0`** (tombstone de exclusão idempotente e guardas de ciclo de vida), **`a445fab`** (contrato de exclusão com identidade e estados honestos na UI) e **`d7a69f7`** (cenários de exclusão, retomada e proteção contra recriação); base `c581bfa`; entrega em `/home/user/memoria-de-projeto/execucao-pc/ENTREGA_P_C.md` (fotografia imutável). O parecer independente reprovou com dois achados P1: **PC-R1** (exclusão seguia sob `abortar()`→`pending`/throw; faltava a guarda server-side `session_run_active`) e **PC-R2** (o 410 apagava a cópia de recuperação em vez de marcá-la `excluida`). Correções em **`6feef9f`** (9 arquivos, +203/−32) com sondas RED registradas antes; reentrega em `/home/user/memoria-de-projeto/execucao-pc/ENTREGA_P_C_REENTREGA.md`. Gates Debian da reentrega: foco **108/0/13** · combinado **314/0/14 (328; 29 arq)** · ampla **1795/4/33 (1832; 186 arq)** · typecheck **0** · lint **22 = 22** do baseline.

# 14/11/2026 — P-A e P-B concluídas tecnicamente no programa de persistência

Contexto do encerramento da P-C: **P-A** (`09a28f3`, `e0b337c`) concluída tecnicamente, com **aceite humano confirmado** pelo proprietário; **P-B** (`d399ee5` … `c581bfa`) concluída tecnicamente com as rodadas H1–H5 e as verificações B1/B2 — **o teste original B1 passou 6/6 em `c581bfa`, informado pelo proprietário** — e **sem aceite humano declarado**. Entregas: `memoria-de-projeto/execucao-pa-2026-11-13/ENTREGA_P_A.md` e `/home/user/memoria-de-projeto/execucao-pb/ENTREGA_P_B.md` (+ `status.json`). P-B **não** é registrada como pendente de execução Windows.

---

# 12/11/2026 — Autorizada publicação da correção MC1, sem aceite humano

Correção em `8c5ffa2`; o proprietário autorizou push na branch existente `arena`. Relatou sucesso inicial em chat limpo e manteve expressamente os aceites pendentes, avaliando as memórias durante o uso nas próximas alterações/fatias conforme D197. Print da tentativa anterior “tente novamente” mostrou consulta ao histórico do chat atual; esse caso fica registrado como limitação de continuidade ainda não corrigida/validada, sem invalidar ou ampliar o escopo dos testes executados. Nenhuma alteração funcional adicional nesta consolidação documental.

# 12/11/2026 — MC1 corrige renomeação, recusa e autorização específica de legado

Base `c4dbff6`, somente `agente_window`, branch `arena`. O primeiro uso humano revelou conversa anterior à MC1, corretamente renomeada `memoria`, sem identidade histórica comprovada. Corrigidos acentos e o encerramento que permitia ao modelo dizer “não encontrei” diante de recusa. D201 acrescenta consentimento humano separado da proveniência, revogável por chat/projeto e protegido contra recibos antigos, troca de raiz, digest e incarnação. A ação reutiliza o menu e a persistência existentes; não altera permissões de ferramentas nem libera outros legados.

Após validação isolada e autorização expressa, concedido acesso somente à conversa indicada: um novo consentimento, nenhum anterior alterado, transcript e origem bruta preservados. Playwright MC1 11/11, integração 24/um opcional ignorado, focados/benchmark 90/90, regressão 1.673/42 preexistentes/31 ignorados sem diferenças nominais; tipos/build e comparação de lint aprovados. Prova NVIDIA com dados sintéticos e revisão independente estática em 09. M1–M8/DEBT-25/MC1 continuam sem aceite humano. A entrega anterior `9a86353`/`c4dbff6` já havia sido publicada por pedido do proprietário; esta correção recebe commit local, sem novo push solicitado.

# 12/11/2026 — MC1 integra consulta controlada entre chats

Base `49692ef`, branch `arena`, somente cópia `agente_window`. Proveniência por incarnação/perfil/raiz efetiva e física, catálogo SQLite existente, busca lexical limitada, três ferramentas somente consulta e fontes navegáveis nos cartões. Ambiguidade exige nova mensagem/seleção humana; Continuar não renova a autoridade MC1. Legado sem prova permanece indisponível para consulta cruzada; M6 continua restrita ao chat atual. A prova de interrupção motivou preservar timestamps publicados no salvamento normal M2, com teste vermelho/verde. Inspeção visual corrigiu largura dos botões de fonte/escolha, sem alterar o chassi.

Revisão independente estática dos contratos e testes levou a correções de escopo, referências, escolhas/TOCTOU, varredura incompleta e retomada. O proprietário substituiu Google por NVIDIA após indisponibilidade do ensaio e autorizou retomá-lo; provas reais NVIDIA/LiteLLM aprovadas com dados sintéticos e fontes, sem acesso a chaves. Decisão D200, SPEC final em 06, evidências/gates/limites em 09 e roteiro de homologação em 08. Nenhum aceite humano de MC1/M1–M8/DEBT-25 foi atribuído; nenhuma extensibilidade antecipada. Código versionado no commit local **`9a86353` — `feat(memory): MC1 scoped retrieval across project chats`**; consolidação posterior apenas documental, sem push desta microfatia.

# 11/11/2026 — D199 corrige o uso dos modos de contexto

Base `6881090`, somente cópia `agente_window`, branch `arena`. Automático exibe limites somente leitura, origem/ausência e reserva operacional, sem usar campos manuais antigos como descoberta. Manual 128.000/saída 204.800 funciona com reserva reduzida e explicada, preservando a preferência. Regra de modo legado compartilhada por UI/preparação/fetch; troca de modelo exige confirmar janela. Limites locais impossíveis recebem erro de configuração, sem falsa continuação de timeout. O LiteLLM atual anunciou Ultra, não Lightning; catálogo `.2` acrescenta seu ID oficial exato com 1M nominal, sem afirmar teto confirmado do deployment.

Tipos/build aprovados, regressão 1.601/42 preexistentes/30 ignorados sem diferença nominal, Playwright integrado 24 aprovados/um opcional ignorado, duas inferências reais nos dois modos em perfil separado. Revisão estática independente e limitações registradas em 09. Nenhuma alteração em credenciais/conversas reais, nenhuma nova branch ou modificação na outra cópia. Aceite humano permanece pendente.

# 11/11/2026 — DEBT-25 integra descoberta de limites ao sistema de memória

Implementação/contratos/testes em **`455efe7` — `feat(providers): discover model limits and budget memory safely`**, base `ca99af4`, branch `arena`. D198 implementa metadados de API/gateway/Ollama, catálogo exato versionado com validade, restrição manual vinculada ao modelo, cache e identidade de destino. O mesmo orçamento alimenta indicador, compactação automática e recuperação limitada; limites de entrada não descontam saída duas vezes. Prefixos grandes avançam por checkpoints limitados, sem apagar fonte ou ampliar chamadas por gatilho. Corrigida a perda do sinal remoto de revisão operacional no recovery local, com teste vermelho/verde e interrupção real.

Tipos/build aprovados; regressão 1.594/42 falhas preexistentes/30 ignorados, sem diferença nominal; Playwright integrado 21 aprovados/um opcional ignorado. NVIDIA/LiteLLM real 1/1 e metadados Ollama verificados separadamente das simulações. Revisão independente estática, resultados, falhas intermediárias e limitações em 09. DEBT-25 tecnicamente encerrada; homologação humana das memórias permanece pendente conforme D197. Sem extensibilidade, alteração de credenciais ou novo push nesta microfatia.

# 11/11/2026 — Avaliação de M1–M8 pelo uso e publicação autorizada

Registrada D197: o proprietário mantém os aceites humanos M1–M8 pendentes e os avaliará ao utilizar o Agent Window no desenvolvimento das próximas fatias. Atualizados estado e roteiro, sem modificar código ou critérios de segurança. Autorizados commit da documentação pendente (incluindo DEBT-25) e push da branch `arena`, abrangendo a implementação `3aeb912` e a consolidação `62c55bf`. Nenhuma homologação humana foi atribuída.

# 11/11/2026 — Registrada dívida de descoberta automática de limites

Sobre `62c55bf`, registrada a DEBT-25 em 06 por solicitação do proprietário, para evolução futura. Sem alteração de código, configuração de provedores ou aceites humanos.

# 11/11/2026 — Revisão D196 integra continuidade automática e uso explícito

Commit de implementação, contratos, arquivo e testes: **`3aeb912` — `feat(memory): integrate automatic continuity and honest context usage`**. Consolidação verificável da entrega: `docs(memory): consolidate validated handoff and acceptance guide`. Sem novo push nesta rodada.

Base `2ac978d`. Evoluídos os componentes existentes M1–M8: medição/estimativa identificadas no compositor, compactação automática e manual com resumo validado, recuperação histórica nativa e memórias confirmadas selecionadas, uma recuperação de limite sem replay de ferramentas e nova aprovação individual após efeitos. Mantida a arquitetura modular; estudos da raiz arquivados integralmente. Typecheck/build aprovados, regressão nominal sem falha nova, bateria integrada e prova real Google/LiteLLM executadas. Decisão em D196, resultados e limites em 09, estado em 03, roteiro humano em 08. Nenhum aceite humano foi atribuído.

# 11/11/2026 — M8 conclui validação técnica integrada das memórias

> Entrada inicial preservada. A revisão posterior D196, sobre `2ac978d`, acrescenta automação e medição explícita; estado vigente em 03 e evidências em 09. Não implica homologação humana.

Commit `fix(memory): harden durable metadata and validate integrated flows`. A projeção compartilhada restringe metadados duráveis, preserva recovery seguro e limita corpos de persistência. As provas incluem catálogo legado, fonte corrompida, volume e jornadas M1–M7 integradas. D195 registra as decisões; 09 consolida commits, evidências, limites e comparação nominal das 42 falhas preexistentes. A homologação humana permanece pendente em 08.

---

# 11/11/2026 — M7 integra revisão operacional após interrupção

Commit `feat(memory): review interrupted tasks without replaying effects`. O painel relaciona estado a recibos, verifica o ambiente e permite confirmar um novo planejamento. Decisão D194 e evidências em 09.

---

# 10/11/2026 — M6 integra recuperação histórica explícita

Commit `feat(memory): recover cited history within an authorized chat`. O agente consulta e cita o transcript do chat atual por execução explícita sem ferramentas externas. Decisão D193 e evidências em 09.

---

# 10/11/2026 — M5 integra memória confirmada de projeto

Commit `feat(memory): manage confirmed project memories`. Guarda fatos, decisões e preferências com proveniência, revisão e escopo de projeto. O controle do chat permite inspecionar, revisar, exportar e excluir. Decisão D192 e evidências em 09.

---

# 10/11/2026 — M4 busca o histórico do chat

Commit `feat(memory): search the original active chat transcript`. O controle no cabeçalho consulta o transcript do chat atual e leva à mensagem original. Decisão D191 e evidências em 09.

---

# 10/11/2026 — M3 integra a compactação manual ao chat

Commit `feat(memory): compact completed turns with durable checkpoints`. O checkpoint preserva a cauda recente, recompõe o contexto enviado e mantém o histórico original. Decisão D190 e evidências em 09.

---

# 10/11/2026 — M2 integra eventos ao histórico de Agir

Commit `feat(memory): persist and restore structured agent turns`. Registra eventos com sequência e referências no JSONL e recompõe pares de ferramenta nos turnos subsequentes. Decisão D189 e provas em 09.

---

# 10/11/2026 — M2 inicia a projeção segura de snapshots

Commit `feat(memory): sanitize persisted conversation snapshots`. JSONL e recuperação local usam a mesma projeção para campos transitórios de ferramentas e anexos. Estado em 03 e provas em 09.

---

# 10/11/2026 — M1 integrada ao uso reportado

Commit `feat(memory): measure provider context usage`. Conversa e Agir normalizam o uso do provedor, com um evento por requisição e iteração. O compositor mostra a entrada da última medição, a saída e a reserva separadas nos detalhes e os alertas de 75% e 90% quando a janela é conhecida. Registro técnico em 09 e roteiro de homologação em 08.

---

# 10/11/2026 — Início de M1

Após a publicação de `7a78b5a`, o primeiro corte de M1 substituiu o percentual derivado do rascunho pela indicação de contexto não medido. Escopo e próximos critérios em 06.

---

# 10/11/2026 — Reconciliação dos canônicos com a branch arena

Registro do aceite informado pelo proprietário para as Fatias 14 e 15 e revisão da documentação frente à base `bf64d30`. Estado em 03, homologação em 08 e validação técnica em 09.

---

# 09/11/2026 — Pauta de voz após as fatias de memória

O dono testou a conversa por voz no Qwen Audio Agent e pediu para retomar a discussão de integração depois de M1–M8. Evidência e referências em 06.

---

# 09/11/2026 — Favicon do Agent Window

A identidade visual enviada pelo proprietário foi incorporada às guias do aplicativo. Referências em 02 e prova em 09.

---

# 09/11/2026 — Explorer e Monaco na sessão vazia

O rascunho começa sem pasta e abre arquivos no Monaco após selecionar o workspace. Estado em 03 e provas em 09.

---

# 09/11/2026 — D185, altura do diff do Source Control

A comparação do Monaco preenche o grupo de edição ao abrir um diff pelo Source Control. Estado em 03 e prova em 09.

---

# 09/11/2026 — D185, apresentação do Graph e diff

Revisão em vídeo dos rótulos de branches, atalhos do Graph, caminho do arquivo e quebra de linha no Monaco. Estado em 03 e prova em 09.

A verificação seguinte corrigiu a troca automática para o modo em linha quando o espaço fica estreito. A comparação respeita o modo escolhido na barra do diff.

---

# 09/11/2026 — D185, clique nos commits do Graph

Os commits do Graph abrem a lista de arquivos alterados e reutilizam o Monaco para o diff histórico. Estado em 03 e prova em 09.

---

# 09/11/2026 — D185, correções da barra lateral direita

Revisão da homologação D184 no workbench padrão do VS Code 1.135.0. Ajustes em Explorer, Search, Source Control, Graph e divisórias. Estado em 03, roteiro em 08 e provas em 09.

---

# 09/11/2026 — D184, barra lateral direita

Entrega local `feat(workbench): refine and validate the right sidebar`. Ajustes em Explorer, Search, Source Control e divisória com prova funcional em workspace descartável. Estado em 03, roteiro em 08 e provas em 09.

---

# 09/11/2026 — D183

Lateral e Personalizações refinadas pela Agents Window oficial 1.135.0. Verificados busca inline, filtros reais, agrupamento persistido, caixa do modal, resize, navegação, campos adaptativos e tema. Gate 93/0/13, repetição final 44/44, Playwright 10 cenários. Decisão em 05 e evidências em 09. Entrega para homologação do proprietário.

---

# 08/11/2026 — D182, pacote complementar do proprietário

Conferido ZIP de SPEC RF-A..G, cinco PNG e HTML contra HEAD 6407a25. Baseline confirmou ausência de histórico e Personalizações full-surface. Implementados modal comum preservando superfícies, categorias futuras honestamente indisponíveis, histórico interno separado do Browser, Quick Open superior, pasta/menu, lateral compacta e Search reaberto expandido. Corrigida mensagem de filtro Timeline vazio. Testes detectaram nomes ambíguos de Voltar e remoção do seletor de sessões: corrigidos com rótulos contextuais e acesso na marca. Gate final 272/0/13, suplemento 38/38, typecheck 0 e 89 verificações reais. Commit local «fix(workbench): implement reference modal and internal navigation», sem push. Limites no 03/06/09; não encerra Fatia 15.

---

# 08/11/2026 — D181, revisão da gravação 14:36 e mockup fornecido

Análise local dos 10min02s e transcrição, sem upload da gravação. Texto incidental não foi tratado como ordem. Ajustados ocultação completa preservando donos, command center com busca de arquivos/menu de pastas, Search Editor real, ações de pesquisa, Open Editors real, reordenação do Explorer, controles de Outline/Timeline e navegação visual de Personalizações v1. Preservado F1 aprovado. SPEC e reforço da experiência VS Code no 05, provas no 09. Commit local «fix(workbench): align editor visibility and search workflows», sem push. Não encerra Fatia 15.

---

# 08/11/2026 — D180: revisão após inspeção manual

A entrega «fix(editor): size the real surface and support successive groups» corrige o defeito que a medição externa de D179 deixou passar. Monaco passa a ter caixa completa no layout normal e maximizado; o conjunto de vistas é ocultado sem fechar abas. Reaproveitados EditorService, CodeEditorPane e CenterSplitPane para grupos sucessivos. Caminho passou a navegar; corrigidas URIs internas e posse do rastreador de símbolos após foco/dispose. F1 preservado como aprovado visualmente.

SPEC registrada antes do código em D180; medições vermelhas e de regressão preservadas fora do repo. Gate anterior interrompido durante alteração de fontes não foi contado como aprovado; gate completo posterior passou. Provas e estado atuais estão no 09/03, sem homologação da fatia.

---

# 08/11/2026 — correções de uso do editor (D179)

Entrega local «fix(editor): preserve shared views and address Windows feedback», partindo de b3d845b, sem push. Corrigidos fechamento de grupos, divisão do arquivo atual, preview, maximização, paleta/ajuda e proteção de binários. A SPEC D179 foi registrada antes da implementação; provas vermelhas foram preservadas. O teste de fronteira detectou dependência de renderização entrando diretamente no módulo: corrigida por porta injetada, sem afrouxar a regra. Ajustado somente o assert legado que exigia principal vazio; agora exige promoção do arquivo restante sem perda.

Estado e contagens atuais no 03; comandos e provas no 09. Houve correção de caminho de fixture no replay externo e repetição aprovada. Documentação, painel e recuperação foram consolidados na mesma entrega, sem converter resultado técnico em homologação.

---

# 08/11/2026 — atalhos solicitados pelo dono (D178)

Atalhos integrados por autorização expressa do dono em 08/11/2026, código 5da7ffd. Typecheck EXIT 0; gate final 156 = 143 aprovados / 0 falhas / 13 ignorados, 16 arquivos. Três roteiros Playwright de teclado: 33 verificações; oito roteiros anteriores repetidos: 38 verificações. Sem homologação humana, sem encerramento formal da Fatia 15.

Alt+Z foi reproduzido vermelho antes e verde depois. Ligados paleta, ajuda de teclas, arquivos, grupos, sidebar, terminal, configurações e símbolos no projeto. Foram conferidos bytes, dirty, clipboard autorizado, multicursor, formatação de documento/seleção, F2/F12, erro de Save e proteção contra sobrescrita. A regressão detectou e corrigiu Abrir ao lado usando foco transitório em vez do dono da aba. Fronteira LEGO detectou import externo em um teste novo: corrigido com porta de teste local, sem relaxar regra nem criar skip. Os logs vermelhos foram preservados.

Registros anteriores não são homologação. A integral global anterior continua não verde; Canceled nativo registrado; somente Windows/Chromium medido.

---

# 08/11/2026 — consolidação da auditoria independente da Fatia 15

- Base verificada `7ab6a22`, trabalho somente na cópia Arena. Commits locais `f48fd6d`, `0d4b30a`, `d7d62cf` e `80be501`; sem push. Causas e proprietários registrados em D177.
- Correções comprovadas por regressões vermelhas antes e verdes depois: atendente de X, fechamento limpo, retenção Monaco, split com vários dirty, snapshot de gravação/isolamento entre sessões, erro no segundo painel, primeiro Search, seleção SCM, principal vazio com secundário e rascunhos nativos entre layouts.
- Typecheck final zero diagnósticos; gate final 126/0/13 (139, 12 arquivos); oito roteiros reais, 38 verificações; Git real isolado 1/1. Integral anterior aos últimos ajustes 1469/36/30 (1535, 156 arquivos), com todas as falhas/ignorados preservados e classificados. Não houve novo skip. Comparação de lint confirmou 20 erros herdados em App/index.
- Roteiro perigoso que apagava perfil real foi substituído por perfil/fixture descartáveis. Smoke Git exige raiz externa marcada e conferida pelo HTTP. A instância do dono é separada da automação.
- Estado vigente em 03; medições e limites em 09; relatório/painel fora do repositório. Sem homologação humana, sem encerramento formal, sem avanço do roadmap. E15-d preservada até autorização expressa.

---

# 07 - HISTORICO — Agente Window

## 2026-11-05 — D141: gate técnico da Fatia 14 fechado e PEND-01 resolvida pela Arena

- **Novo baseline reconciliado de forma não destrutiva:** cópia clonada do remoto `be61dcd` e consolidada no commit local `50f9334` (1027 arquivos versionados, árvore limpa, sem remote). O histórico anterior foi descartado **a pedido expresso do dono**; antes disso foi preservada cópia recuperável (`git format-patch` do commit não pushed `d4be61e` e os cinco docs editados) fora do repositório. Nenhum `reset` destrutivo, `clean` forçado ou exclusão em massa foi executado nesta passagem.
- **Memória operacional criada fora do repositório**, como D140 determina: pasta própria do harness com diário `EXECUCAO_AUTONOMA.md`, `status.json` (fonte única de dados do painel), `dashboard.html` servido por servidor local, `evidencias/` e `checkpoints/`. Nenhum décimo canônico foi criado; nenhum log grande foi incorporado ao repositório.
- **PEND-01 corrigida (commit local `49dcf51`, sem push):** perfil descartável de testes movido de `platform/.cache/test-runs` para `~/.agente-window-testes`, validado por módulo de política único contra dois invariantes — fora do repositório (D81) e fora de segmento ignorado pelo `NOISE` do watcher. `project.ps1` delega para `project.mjs`, então **Windows e Linux são cobertos pela mesma correção**. Acrescentadas poda de perfis antigos e limpeza ao final da execução.
- **Baseline de testes estabelecido:** suíte integral **1127 aprovados / 12 reprovados / 23 ignorados**, contra 1121/18/23 da cópia anterior com o harness quebrado — as 6 falsas falhas do grupo PEND-01 desapareceram. `typecheck` zero diagnósticos. As 12 falhas restantes são pré-existentes (PEND-02 e PEND-03) e permanecem registradas como dívida, **sem fingir sinal verde**.
- **Gate DP-03/DP-06/E-1..E-5 fechado pela D141**, com contrato aditivo, migração em etapas, testes e rollback registrados **antes** de qualquer código da Fatia 14 — na forma que a D129 exigiu e a D140 delegou. Detalhes em `05` D141 e `06` PARTE 2H-G.
- **Divergência código × documentação reportada:** a nota DEBT-24/D128 em `06` afirmava que `excluir` não executa nada; o código atual desmente. A nota foi preservada como histórico e recebeu correção datada, em vez de ser reescrita.
- **Nenhuma homologação foi declarada nesta rodada.** O aceite funcional humano permanece exclusivo do dono.

## 2026-11-04 — D140: dono delega autonomia técnica e retomada sem contexto

- O dono aprovou uma nova regra vigente: Arena como executora decide detalhes técnicos, corrige testes/ambiente, fecha DP-03/DP-06/E-1..E-5 com SPEC e provas, e segue D133 até V1.0 nos limites D140. Não há autorização para mudar produto/segurança, executar operações destrutivas em dados reais, fazer push ou declarar homologação final humana.
- Documentação de governança atualizada nesta **cópia de transferência**, sem alterar código, executar testes nem afirmar que Fatia 14 foi iniciada. Anotações da Arena e dashboard deverão ser criados/atualizados **fora do repositório** na sessão nova; os nove canônicos e Git são a base portátil. Detalhe normativo no `05` D140, estado em `03` e operacional no `09`.


## 2026-11-04 — regressão integral no Debian pela Arena e homologação da MICRO-FATIA DELETE (D139)

- A Arena executou a "Passagem obrigatória para a Arena" em Debian 13 com o runtime fixado pela D137 (Node 26.13.0 / npm 11.20.0), preparado do zero pelo lockfile, sem transportar `node_modules` nem binários do Windows. Placar da suíte integral sem filtro: **1121 aprovados / 18 falhas / 23 ignorados**; casa `agir` **204 testes sem falha**; typecheck zerado nos dois pacotes; runtime 3/3; PTY 5/5. Registro técnico completo, com comandos, recortes e classificação caso a caso, em `09` §3.28.
- **Nenhuma regressão atribuível à MICRO-FATIA DELETE e nenhum defeito de produto no seu escopo.** As 18 falhas decompõem-se em 6 causadas pelo harness de testes, 9 pré-existentes em área congelada (terminal/canvas no jsdom) e 3 pré-existentes de contrato visual. Nenhum skip criado, nenhum assert afrouxado, nenhuma quarentena histórica removida.
- **O dono homologou a MICRO-FATIA DELETE** com base nesse resultado somado ao aceite manual já registrado no Windows. **DEBT-24 encerrada quanto ao aceite do dono.** A homologação **não** supre o gate da D129: **DP-03, DP-06 e E-1 a E-5 continuam pendentes de aprovação explícita e a Fatia 14 permanece bloqueada**; a sequência D133 não foi reordenada.
- Registradas as pendências técnicas PEND-01 a PEND-04. **PEND-01 aguarda autorização do dono**: o perfil de testes mora em `platform/.cache/test-runs`, dentro do checkout e casando com o filtro `NOISE` do watcher, o que produz 6 falsas falhas e impedia o teste K3 de rodar. A correção altera o launcher oficial da D137, portanto não foi aplicada unilateralmente.
- **Nenhum fonte do produto foi alterado nesta tarefa.** A única mudança na árvore foi a remoção de um temporário do Vite gerado no Windows (`vite.config.ts.timestamp-…mjs`, untracked, 1 MB), que respondia por 141 dos 259 problemas de lint; cópia com SHA-256 conferido preservada antes da remoção. Perímetro final: apenas `docs/arquivo_morto/investigacao_memoria_fatias_m/00_INDICE.md`, nenhuma área congelada tocada.

## 2026-11-04 — homologação humana com ressalvas e commit da consolidação DELETE autorizado

- O dono declarou sucesso manual em exclusão com as novas permissões e em exclusão fora da pasta da conversa e determinou registrar a MICRO-FATIA DELETE como **homologada com ressalvas nesses cenários**. Não declarou ter cumprido os outros itens do roteiro, nem especificou todas as combinações/tipos de alvo. Registro de alcance em `08`.
- Autorizou seguir para regressão integral pela Arena no Debian; não repetir agora toda a lista manual como condição para essa passagem. Validação geral e DEBT-24 continuam pendentes nos seus alcances; nenhuma Fatia 14 iniciada ou pré-requisito DP-03/DP-06 dispensado.
- Autorizou commit desta consolidação, superando a proibição da carta inicial nesse perímetro. Mensagem de rastreabilidade: **`feat: finalize recoverable delete and record scoped Windows acceptance`**. Integra código/testes DELETE e registros canônicos pertinentes, incluindo correções anteriores necessárias já presentes na árvore; pesquisas e temporários alheios permanecem fora. Sem push.

## 2026-11-04 — encaminhamento do dono: regressão integral na Arena/Debian após Windows

- O dono confirmou que, após concluir sua etapa Windows, pedirá à Arena a validação de todo o sistema no Debian, considerando a troca de Node já registrada em D137 e a ampliação do escopo DELETE. Não basta repetir os testes focais da ferramenta.
- Estado/pendência em `03`/`06`; matriz de validação, falhas a reavaliar, isolamento e formato de evidência em `09`; gate do aceite humano em `08`. Este registro é somente documental: nenhum código alterado, nenhum teste Linux executado, nenhum commit/push.
- Aguardam-se resultados técnicos e aceite do dono; DEBT-24 aberta. Fatia 13 e sequência D133 preservadas; sem autorização automática para Fatia 14 e sem dispensar DP-03/DP-06.

## 2026-11-04 — missão Codex nº 2: conclusão técnica DELETE / D138

- Ordem expressa do dono autorizou investigar, implementar, corrigir e testar todo este escopo, sem commit/push e sem homologação oficial. Preservadas as alterações anteriores e os nove canônicos. Base local: `77dd348` (registro documental do runtime); nenhum commit desta missão.
- Removida a dependência de contagem/leitura integral da árvore para a apresentação. Assinatura técnica iterativa por metadados, identidade e reconfirmação preservadas, com prazo/cancelamento e falha de preparo antes do cartão. Instrução específica e opção automática reusam a fronteira local e as permissões existentes; externos autorizados, escopo literal conservador, revogação e modos read-only. Contrato formal em `05` D138.
- Adaptador Windows usa IFileOperation com reciclagem, sink e destino/identidade conferidos. Erros de contexto/HTTP/ferramenta são explícitos; continuação preserva resultados e não reexecuta uma tool já concluída. Exceção com efeito desconhecido não produz ACK de cancelamento limpo. Proteção focal de canônicos impede criar/escrever por task de descartáveis sem pedido específico; shell continua sem sandbox.
- Windows real e Chrome isolado exercitados; a régua histórica XDG foi atualizada, mas não executada no Windows. Harness de teste usa Storage do jsdom em Node 26; transporte HTTP de Agir usa ambiente Node real. Arquivos, resultados, falhas anteriores e cenários não comprovados estão em `09`; roteiro manual em `08`. DEBT-24 e o aceite final ficam com o dono; nenhuma fatia posterior iniciada.
- Fechamento: reproduzido e corrigido o estado de trabalho preso após retomada expirada; fluxo focal final 4/4. Parecer **pronta com ressalvas**, sem homologação oficial. Placar ampliado, diferença de harness/home no baseline e limites permanecem em `09`; não tratar redução de falhas como correções integrais de DELETE. Aguardar validação do dono.

## 2026-11-03 — padronização do runtime e inicialização reproduzível (D137)

- Autorização do dono: versão estável mais nova, preparação completa, checagens e documentação; o próprio dono fará seu ZIP. Posteriormente restringiu o fechamento ao trabalho de runtime e deixou os testes gerais para a Arena. Também autorizou commit para rastreabilidade.
- Node 26.13.0 LTS / npm 11.20.0 fixados, com engines, lockfile e arquivos de gerenciadores coerentes. Scripts e inicializadores usam distribuição oficial verificada por SHA-256, instalação pelo lockfile e checagens de módulos nativos. Scripts de dependências autorizados somente nas quatro versões necessárias já presentes no lockfile; nenhuma versão de biblioteca foi atualizada. Node global preservado.
- Verificado neste Windows x64: instalação real pelo inicializador; recusa do Node antigo; configuração 3/3; SQLite gravar/reabrir; PTY nativo e integrado com comando seguro; abertura em Chrome sem erro JavaScript. Não confundir o probe SQLite com homologação de todas as operações de conversas.
- Suíte geral, regressão ampla, provedores reais e E2E não executados nesta tarefa por escopo acordado; pendências e receita em 09. Sem homologação oficial DELETE, encerramento de DEBT-24 ou avanço de fatia.
- Commit de implementação `3cf74bfec37a8635c16ecc5d70525eba3909d1a0` — `chore: pin Node runtime and add reproducible project launchers`. Alterações preexistentes de DELETE/UI/documentação foram preservadas fora do commit de runtime; não houve push.

## 2026-11-03 — correção da tela cinza ao abrir o aplicativo

- Causa reproduzida no Chrome: o barrel público de Agir carrega o loop, cujo novo import `node:crypto` era externalizado pelo Vite e interrompia a montagem de React.
- Correção focal em `agir/server/agir.ts`: usar `globalThis.crypto.randomUUID()` para os IDs de reconfirmação, preservando compatibilidade com navegador e Node e o novo aceite por alvo alterado.
- Acrescentado teste de reconfirmação com ID distinto. Loop 21/21, typecheck e lint focal passaram. Abertura real antes: raiz vazia e erro JavaScript; depois: raiz montada, 46 botões e nenhum erro JavaScript. Sem chamadas ao modelo ou exclusão de arquivos nesse smoke.
- HEAD local `fe218b8`, sem novo commit/push. Esta correção não constitui homologação da MICRO-FATIA DELETE.

## 2026-11-03 — correções da MICRO-FATIA DELETE após reprovação independente

- Missão expressamente autorizada pelo dono para corrigir identidade da aprovação, cancelamento, falhas de registro e concorrência XDG, testes de plataforma e roteiro seguro. Sem nova investigação arquitetural; SPEC 2F e D97/D121/D132–D136 preservadas nos seus escopos.
- Identidade e conteúdo da árvore observados no servidor; mudança exige cartão novo e não aceita reaproveitar resposta antiga. Excluir integra o acompanhamento de efeitos mutáveis. Registro XDG exclusivo e sincronizado antes de mover elimina o rollback que poderia mentir ou sobrescrever a origem; falhas posteriores informam o destino e propagam o efeito à UI/modelo/Explorer.
- Roteiro `08` passa a usar somente temporários e restauração seletiva. E2E XDG exige raiz temporária com marcador e lixeira dentro dela; não foi executado nesta missão. Resultados, prova do defeito antigo e limites em `09 §3.26`.
- **Sem commit/push, sem homologação, DEBT-24 não encerrada.** Entrega para nova auditoria independente; Fatia 13 e sequência D133 preservadas, Fatia 14 não iniciada.

## 2026-10-31 — MICRO-FATIA DELETE implementada (D132–D136) — código de produção alterado, homologação manual pendente

- **Primeira missão desde a Fatia 13 que altera código de produção.** O dono aprovou a opção **R1** e autorizou restaurar a exclusão de **arquivo e pasta** para a **lixeira do SO** conforme **SPEC 2F + D97**, resolvendo **DEBT-24** (regressão sobre a Fatia 12 homologada). Decisões em `05 §18` (**D132** a **D136**); relatório em `docs/arquivo_morto/investigacao_memoria_fatias_m/16_TASK07_MICRO_FATIA_DELETE_IMPLEMENTACAO_E_SEQUENCIA.md`; roteiro manual em `08`; placares em `09 §3.25`.
- **Reaproveitamento em vez de reescrita.** O histórico oficial **está acessível** no repositório público `GuilhermeFerreira42/agente_window`, lido por clone em `/home/user/.cache` (`git show <sha>:<caminho>`). A cadeia de `agir/server/lixeira.ts` tem exatamente três commits: `44bbd67` (C1, 21/10) → **`90fe21d` (C4, versão homologada por D97)** → **`f850fc5` (*"confinar operações Agir no Linux e falhar fechado"* — o esvaziamento)**. A restauração partiu de `90fe21d`. **O `.git` do workspace não foi tocado, o histórico oficial não foi substituído e o repositório não foi reinicializado.**
- **Arquivos alterados (cinco, todos dentro de `bairros/2-inteligencia/casas/agir/`):** `server/lixeira.ts` (corpo restaurado + correções **K1** `lstat`/recusa de link · **K2** identidade `dev:ino` · **K3** remoção do fallback destrutivo `cp` + `rm(recursive, force)` em EXDEV) · `server/discos.ts` (executor `excluir` real, `resolverAlvoExclusao`, `normalizaCaminho`, prévia real em `descreverAlvoExcluir`) · `__tests__/excluir.test.ts` 3→13 · `__tests__/lixeira.test.ts` 3→19 · `__tests__/rotas.test.ts` 40→41. **Nenhuma área congelada foi tocada. Nenhuma dependência nova. Nenhum serviço paralelo.**
- **Testes executados em ambiente controlado Linux, só com temporários (`mkdtemp`) — nenhum arquivo real:** suíte `agir` **11 arquivos · 137 passaram · 4 skipped · 0 falharam**; `tsc -b --force` **exit 0**; `eslint` nos cinco arquivos **exit 0**. **Prova de não-regressão:** a suíte completa rodou **antes e depois** — **14 testes falharam nas duas rodadas**, os mesmos cinco arquivos, **nenhum em `agir`** (totais 1069 → 1096 testes, +27, todos novos passando).
- **NÃO testado, e não declarado como testado:** o E2E `e2e/excluir_fatia12.spec.ts` **não foi executado** (falta `uploads/stub_agir.cjs`, não há browsers do Playwright, e `/tmp` × `$HOME` são dispositivos diferentes no fixture) e a **Lixeira real do Windows não foi testada** (não há Windows aqui). Limitação e roteiro objetivo de 8 passos em `08`. **4 erros de lint pré-existentes** em `agir/server/fsSeguro.ts` (`_raiz` não usado) e `agir/__tests__/fsSeguro.test.ts` (três `catch {}` vazios) **foram verificados como já presentes no HEAD oficial `cea60d5`** e **não foram corrigidos** — estão fora do escopo autorizado.
- **Contradição de testes resolvida pela restauração, não por máscara.** O E2E sempre afirmou exclusão **real** e estava certo; os que abençoavam a regressão eram `excluir.test.ts`, `lixeira.test.ts` e o bloco F2 de `rotas.test.ts` — os três voltaram ao comportamento homologado, com a nota explicativa preservada dentro do próprio teste. **Preservadas as homologações históricas de D97 (Fatia 12) e da Fatia 13**, com a correção da regressão registrada **separadamente**.
- **Sem commit e sem push.** **CRUD completo continua NÃO homologado** — aguarda homologação manual do dono no Windows real. Fatias 14, 15, M1–M8 e 16–20 **não foram iniciadas**. **Exclusão permanente continua fora** (DEBT-23 separada).

## 2026-10-31 — nova sequência oficial: M1–M8 entre a Fatia 15 e a Fatia 16 (D133)

- Sequência oficial vigente: **MICRO-FATIA DELETE → 14 → 15 → M1 → M2 → M3 → M4 → M5 → M6 → M7 → M8 → 16 → 17 → 18 → 19 → 20**. Decisão de **planejamento**: **não autoriza** implementar nenhuma dessas etapas.
- **Substitui expressamente** três posições anteriores, registradas uma a uma em **D133**: a *"Sequência vigente (2026-10-29)"* de `06:624` (que punha **16–20 no fluxo principal após a 15** e rebaixava M a *"planejamento posterior"*, com M5–M8 *"não encaixadas em execução"*); a cláusula de **D127** que deixava a ordem das 16–20 *"a confirmar nos canônicos"* (agora confirmada); e a linha deste arquivo em `07` (*"planejamento M1–M4 e Fatias 16–20"*), que recebe nota aditiva abaixo. **D127 não foi apagada** — permanecem *"sem renumeração"* e *"sem antecipação da implementação"*.
- **Gate D129 continua obrigatório** antes da codificação da Fatia 14 (**DP-03** + **DP-06**), e **E-1 a E-5 permanecem pendentes** — as diretrizes da carta não as homologam. Os **14 pontos metodológicos seguem adiados** (D131).

## 2026-10-31 — Task 06: diagnóstico da regressão da exclusão e alinhamento de sequência (documental, D127–D131)

- Missão **documental**: nenhum código alterado, nenhum teste executado, nenhuma exclusão executada, nenhum commit ou push. Verificou em código a divergência apontada pelo dono e **corrigiu a causa declarada**: a exclusão **não estava "bloqueada por decisão anterior"** — foi implementada e homologada (**D97**, Fatia 12) e desligada como medida temporária no episódio fail-closed F2, condicionada ao **helper de handles que D121 aposentou** ⇒ **precondição órfã + regressão não registrada**.
- Decisões **D127** a **D131** em `05 §17`; criada **DEBT-24** em `06`; nota de alcance aditiva em `08` (D97 e Fatia 13 preservadas, alcance explicitado); nota de correção em `09:165` (régua 23/23 → 18/18 até resolver). Diagnóstico em `docs/arquivo_morto/investigacao_memoria_fatias_m/15_TASK06_DIAGNOSTICO_FATIA13_EXCLUIR_E_ALINHAMENTO.md`. Seis canônicos atualizados (`03`, `04`, `05`, `06`, `08`, `09`); `01`, `02` e `07` ficaram intocados naquela missão — **esta entrada preenche a lacuna de registro em `07`**.

## 2026-10-30 — correção H01/H02/H03 da Task 01 de persistência

- A auditoria independente anterior reprovou perda de mensagens em change-workspace, EPERM no writer direto Windows e ausência de indicação/recuperação após 409. Os três caminhos foram corrigidos, com regressões antes/depois e teste funcional Edge sobre dados descartáveis. Detalhes/evidências em `09 §3.24`; estado de aceite em `03`; SPEC/registro técnico em `docs/arquivo_morto/investigacao_memoria_fatias_m/CORRECAO_PERSISTENCIA.md`.
- Alterações anteriores da Task 01 preservadas. Sem nova dependência, migração SQLite, alteração de roadmap, Task 02 ou M1–M8. Sem commit/push e sem homologação oficial. Materiais temporários da auditoria anterior foram preservados; a limpeza bloqueada por política não foi novamente tentada.

## 2026-10-30 — correção da descoberta dos modelos Ollama Cloud

- Evidência enviada pelo dono no Windows: `GET http://localhost:11434/api/tags` retorna somente `hermes3:3b`, `digitsflow/bonsai-8b:latest`, `qwen3-coder:480b-cloud` e `deepseek-v4-pro:cloud`; a resposta não contém Gemma4. Em seguida, `POST /api/show` reconheceu `gemma4:31b-cloud` e `gemma4:cloud`. Isso confirmou que o cliente estava mostrando a resposta do catálogo local, e não apenas retendo estado antigo da interface.
- A documentação oficial separa o catálogo local e o catálogo Cloud; a leitura pública nesta sessão em `https://ollama.com/api/tags` trouxe 23 entradas, incluindo `gemma4:31b`. A descoberta Ollama agora consulta tanto o endpoint configurado (`{baseUrl}/api/tags`) como o catálogo público Cloud. Nomes Cloud com tag são convertidos para alias local com `-cloud` (ex.: `gemma4:31b` → `gemma4:31b-cloud`); nomes sem tag recebem `:cloud`. Filtro por família evita duplicar um alias Cloud que já veio do endpoint local.
- Não foi alterado o endereço base configurado para inferência (`http://localhost:11434` no caso testado); a consulta extra é somente leitura de catálogo e não envia chave. Se a consulta Cloud falhar, a lista local permanece e a interface informa que o resultado é parcial. Configuração, modelos habilitados e seleção/default não são apagados nem trocados automaticamente.
- A regressão cobre snapshots sequenciais locais, catálogo Cloud, mapping de Gemma4, deduplicação por família e falha parcial. Vitest de provedores: **54 passaram, 1 ignorado**; typecheck e ESLint focal passaram. O dono posteriormente informou que já homologou manualmente o fix no aplicativo. O aceite é declaração do dono; os passos e cenários específicos não foram detalhados nesta atualização, e não se atribui verificação Windows independente ao agente. Esta informação substitui a nota anterior de que o aplicativo atualizado ainda não havia sido retestado.
- Fixes locais: `71c8de7` (`fix: refresh Ollama model discovery results`) e `ecdab7c` (`fix: include Ollama Cloud models in discovery`). A documentação foi atualizada em commit local separado. Branch `main`, sem remote, sem push.

## 2026-10-29 — consolidação documental da Fatia 13 (D126; sem alteração de produção)
- Baseline local antes da edição: branch `main`, HEAD `6223f26`, árvore limpa e sem remote configurado. O estado do GitHub oficial não foi verificado nem tratado como inventário comparável.
- Revisados e reconciliados os nove documentos canônicos `01`–`09`. Estados correntes, D122/D125, D126/opção A, separação entre PTY humano e executor one-shot, modos versus permissões e limites técnicos foram corrigidos sem apagar decisões históricas; snapshots anteriores continuam identificados como história.
- `05` registra D126/opção A; `04`/`06` descrevem o contrato observado e seus limites. A tool `excluir` permanece bloqueada e independente da execução shell. Credenciais continuam fora do projeto/Git, sem exposição normal de chaves e sem alegar isolamento contra outros usuários da máquina.
- `08` registra separadamente como declaração do dono a homologação manual Windows dos casos relatados: conversa, leitura/criação/edição, PowerShell real, `Rename-Item` com conteúdo preservado, Manual/Permitir tudo nos cenários testados, Perguntar/Planejar sem criação, `Parar` durante espera de 30 s e terminal humano operacional. Não há atribuição desses cenários a testes automatizados nem alegação de cobertura universal.
- Validação técnica Linux desta missão: 132 testes focados passaram em 11 arquivos; os dois testes de banco/grants foram executados separadamente com HOME temporário e passaram 2/2; typecheck passou; ESLint focal em 13 arquivos passou; `git diff --check` passou na revisão final. Nenhum arquivo de produção foi alterado. Não foram executados suite global, build, Playwright, Windows/PowerShell ou provedor real nesta missão. Falhas históricas e build Linux por OOM permanecem registradas sem reatribuição.
- `npm ci --ignore-scripts` + rebuild de `better-sqlite3` foram apenas preparo do ambiente; 10 advisories foram reportados, sem `npm audit fix`. Sem remote, sem push e sem iniciar Fatia 14/M.
- As verificações finais e o hash do commit documental local ficam no estado corrente/relatório da entrega; nenhuma comparação com base oficial foi inventada.

## 2026-10-29 — snapshot da abertura da Fatia 13 após fechamento do Gate D98 (superado pela entrada acima)
- O dono declarou o Gate D98 concluído/homologado no Windows, incluindo REG-01–REG-06. O aceite está registrado em `08`; Gate fechado por decisão do dono.
- DEBT-23 decidida: quatro modos preservados e separados do nível de permissões Manual/Permitir tudo; aviso e ativação explícita; Ask/Plan permanecem read-only; Allow all respeita privilégios do SO e fronteiras same-origin/servidor; Autopilot completo fica fora. Registro em `05` e `06`.
- Git local medido: `.git` 72 MB, projeto fora dele 38 MB, total aproximado 110 MB. `git remote -v` vazio e GitHub não verificável nesta sessão; o `.git` antigo foi preservado conforme condição do dono. `.gitignore` ampliado; sem remoção de código/docs, sem push.
- Componentes existentes inventariados: Agir loop/tool catalog/SSE/approvals/cancel; grants e contexto server-side de sessão/workspace; quatro modos no ChatInput; `PtyManager` e `wsHandler` do `platform/services/pty-server`; terminal React/xterm já persistente. Nenhum segundo sistema foi criado.
- **Snapshot daquele momento, superado por D126:** havia divergência entre a SPEC 2G (executor one-shot separado do PTY interativo) e a leitura inicial da ordem; a opção A foi posteriormente selecionada, sem integrar o executor ao PTY humano. A decisão final e seu contrato estão em `05`/`04`/`06`.

## 2026-10-29 — regressões pós-homologação D98: correções localizadas
- O dono confirmou manualmente no Windows o desempenho do Explorer e os seis fluxos REG-01–REG-06.
- Diagnóstico/origem Git: `sessionsClient.ts` (mutations picker e DELETE sem body/Content-Type, introduzido em `1f12a93`) colidia com a fronteira local estrita → REG-01/03; `App.tsx` em `62cf055` aplicava `selectedWorkspace` do Explorer apenas sem sessões e usava a pasta da sessão na landing → REG-04/06; o mesmo `62cf055` colocou workspace na key do `TerminalPanel`, desmontando WebSocket/PTYs em trocas → REG-05. REG-02 passou com pasta fictícia; defeito de produção não confirmado.
- Fix em `8ec2dda`: mutations same-origin enviam JSON; Explorer segue o contexto pendente da landing; terminal conserva painel/WS/PTYs abertos e cria PTY no workspace confirmado; erro do picker é mostrado. Testes em `8793b9e`: regressões E2E e testes do client; `fatia07_destravar` alinhado ao contrato de preservar painéis/sessões (3/3).
- Validação Linux: typecheck; Vitest focal 11 arquivos/93; REG 6/6; SCM e Explorer 1/1 cada em fixture 1k. Vitest geral 991/1030; as 12 falhas restantes reproduzidas no baseline `3f5c33c`. ESLint 39/3, mesmas contagens; build oficial abortou por OOM. Documentação D98 em `0413148`; sem push. Detalhes em `09 §3.8.5`.

## 2026-10-29 — D98-SCM e D98-Explorer implementadas em commits locais separados
- Etapa A/SCM preservada em `4f277db`; Etapa B/Explorer concluída após A em `29b1399`, sem push. Explorer usa fila compartilhada com batching interno limitado e `/fs/statBatch`, preserva a interface `FileSystemPortLike`, gera/descarta resultados por geração, coalesce repaints por frame e virtualiza a janela sem truncar a árvore.
- Validações Linux: 0 e 1 arquivo, 3 repetições cada; 1k e 5k, 7/7 cada; expansão máxima observada 266 ms (1k) e 997,5 ms (5k), timer 32,5/94,4 ms, long-task máxima 59 ms (<150 ms). E2E funcional seletivo 6/6; upload/DnD permaneceu 403 na fronteira local, sem mudança de F1–F4.
- Typecheck e ESLint dirigido passaram; Vitest focal 80/80. Global 989 passou, 12 falhou, 27 skipped; build Vite não concluiu por OOM/timeout. O lote de 64 difere do limite proposto de 16 operações; A/B pareado, build verde, upload browser e Windows permanecem pendentes. Não declarar homologação. Detalhes e comandos para Codex/Windows em `09 §3.8.4` e `arquivo_morto/auditorias_2026-10-28/d98/linux/Explorer-implementation-2026-10-29.md`.

## 2026-10-28 — continuação D98: SPECs candidatas e profiling final do Explorer
- Baseline `70eba74`; somente documentação e diagnósticos. SPECs propostas no 06, estado no 03 e medições adicionais no 09 §3.8.2; pacote `d98/windows/continuacao`. Sem implementação de produção, aprovação de SPEC, homologação, push, Fatia 13 ou iniciativas M.

## 2026-10-28 — validação independente D98 no Windows, sem mudança de produção
- Baseline `fd913db`; diagnóstico real e protótipos temporários preservados em `arquivo_morto/auditorias_2026-10-28/d98/windows/`. Estado em 03; método, resultados, falhas, proposta mínima e critérios candidatos em 09 §3.8.1. Gate aberto; sem implementação, Fatia 13, iniciativas M, push ou homologação.

## 2026-10-28 — investigação D98 iniciada/continuada (Gate aberto; sem produção)
- Ordem explícita do dono dispensou somente o antigo pré-gate de validação documental. Em fixtures descartáveis e Vite 5175, coletados traces CDP do SCM 1k e da expansão Explorer 1k; Explorer 5k expirou antes de a UI inicial carregar (`ERR_INSUFFICIENT_RESOURCES`), sem `/fs/list`/`/fs/stat` e sem medida de expansão.
- Git isolado: `GitHost.status` mediana 20,116 ms/5k e 33,308 ms/10k; `buildGroups` 3,059/5,319 ms; parser 0,290/0,611 ms. API `/git/status` 36,376/53,514 ms; Git CLI 6,169/9,999 ms — etapas distintas, não atribuir como comparáveis.
- `ChangesList` real isolado: 1k = 20.052 nós DOM/182 ms de React Profiler; 5k = 100.052 nós/998 ms, duas long tasks ~1.037 e 793 ms. Protótipo temporário virtualizado 1k/5k/10k manteve 370 nós/commit inicial ~13 ms; evidência exploratória, não mudança de produção nem SPEC.
- Hipótese causal reforçada: fan-out ilimitado de stats na expansão e renderização eager; sem causa-raiz exclusiva fechada. Gate D98 segue aberto, sem SPEC quantitativa/aprovação, mudança de produção, Fatia 13, iniciativas M ou push. Detalhes, limitações, trace e JSON: `09 §3.8` e `docs/arquivo_morto/auditorias_2026-10-28/d98/`.

## 2026-10-28 — reteste Windows e correção estreita de reaplicação da ACL
- Baseline `24d1054`/`253d8e1` auditado; correção de ACL, reforço de teste Windows e consolidação documental no mesmo grupo funcional. Relatório auxiliar preservado em arquivo morto. Estado em 03, resultados e evidências em 09; sem push, homologação, D98 ou Fatia 13.

## 2026-10-27 — Continuidade F1–F5-B (D119), sem push ou homologação
- F1 atualizado em `b2c49b4`: rotas locais sensíveis exigem Fetch Metadata nas leituras sem Origin; mutações exigem Origin exato e JSON. Unit `localBoundary` 6/6, typecheck e diff-check passaram; E2E/preview continuam pendentes.
- F3 teste atualizado em commit separado `3d8695d`: claim único de aprovação agora é validado com addon nativo disponível ou indisponível; rotas+Agir 43/43. A falha anterior era pressuposto desatualizado sobre F2, não quebra do claim.
- Achado impeditivo para alegação ampla F2: harnesses observaram `createExclusive` publicar em `outside/slot` e `readFile` ler `OUTSIDE-SECRET` durante rename concorrente do diretório-pai. A primitiva C++ segue sem correção; mitigação fail-closed commit `787b987` desativou o wrapper/build e bloqueia ler/listar/buscar/criar/escrever sem fallback. F2 incompleta. Windows não testado; exclusão fail-closed.
- F5-B: documentação oficial DeepSeek confirma tool calls em thinking mode, porém exige replay de `reasoning_content`; adaptador atual não o preserva e não desabilita thinking. Mantém `unknown`/fail-closed; sem chamadas reais/credenciais. Fontes e detalhes em `03`, `06` e `09`.
- Regressão de 12 arquivos: 175 passou / 17 skipped / 1 falhou em App regeneração; teste isolado passou. Sem baseline integral novo, causalidade inconclusiva. `npm audit`: 9 dev alertas (3 critical/2 high/4 moderate), produção zero; sem upgrades.
- Worktree temporário de comparação removido; sem novos serviços, E2E navegador, push ou homologação. Status/commits rastreáveis em `03`.

## 2026-10-26 — F2 parcial Linux: helper handle-relative; exclusão/plataformas não validadas bloqueadas
- Investigação avaliou previamente `@cocalc/openat2@0.2.0` (Linux, sem enumeração necessária) e `fs-safe@0.25.0` (superfície maior, mas sem prova suficiente das garantias concorrentes e com fallback/complexidade incompatíveis). Sob a autorização D119 do dono, foi implementado addon N-API C++ integrado no processo; nenhum serviço/processo adicional.
- Linux: root handle + `openat2` com resolução beneath/no symlinks/no magiclinks/no-cross-device; leitura, listagem, busca, criação exclusiva e escrita em staging. Exclusão/lixeira e prévia ficam fail-closed: nenhum path-based access; Windows/macOS recebem stub indisponível, sem fallback.
- Build helper `npm run build:fs-boundary` passou em Linux x64, Node 20.20.2/kernel 6.1.158; `npm run typecheck` passou; 5 suítes focadas passaram **38/38** (22 nos quatro arquivos de filesystem/lixeira/excluir e 16 rotas), incluindo symlink, hardlink, traversal, busca sem seguir links e worker concorrente substituindo diretório por symlink durante read/create/write. Fixtures temporárias; nenhuma credencial, configuração global ou serviço real.
- Limites: sem testes Windows/junction/reparse; sem exclusão real, homologação ou bateria integral; execução N-API síncrona; write substitui inode com modo 0600, sem preservar ACL/modo; sem garantia de durabilidade após queda. F2 permanece parcial e não homologada. F4 ainda terá de validar versão de conteúdo.
- Suíte global após a frente: 934 passou / 13 falharam / 22 skip; falhas em `App.test.tsx` (regen), `TerminalPanel.test.tsx` (9, já no baseline histórico) e contratos visuais `iconLabels`/`themeTokens`/`visualStates` (3); não foi reproduzido o baseline integral nesta rodada. Nenhuma falha nos testes focados F2.
- Commit F2 parcial: `f850fc5` (`feat: confinar operações Agir no Linux e falhar fechado`); sem push.

## 2026-10-26 — Implementação F1 (em revisão final; sem homologação)
- Implementado boundary local em Vite e `server.mjs`, binds loopback, Host/Origin estritos e rejeição de upgrade WebSocket sem origem autorizada; credenciais/serviços externos não foram usados.
- Grants SQLite por sessão + workspace substituem `localStorage` como autoridade; as rotas Agir resolvem sessão/conversa/raiz/grants persistidos e revalidam contexto antes do provider e imediatamente antes de executar ferramenta. Sessões novas são persistidas antes do primeiro run.
- Typecheck passou; suíte focada (5 arquivos) 43/43; `App.test.tsx` 46 passou / 13 skipped. Vite com fixtures em `/tmp`: GET same-origin 200, cross-origin PUT 403, POST sem Origin 403, Host inválido 403, tentativa WebSocket PTY de origem hostil rejeitada; override Vite para bind externo recusado (exit 1, sem listener).
- `npm run build` falhou por limite de heap do Node durante `vite build`; nenhum diagnóstico de erro de código. Windows, E2E de browser, preview `server.mjs` em runtime, PTY standalone, rede externa real, provedor real e homologação humana não executados. F2 ainda não começou.
- Sem alterar os serviços operacionais; sem push. Commit F1: `e90bc90` (`feat: fechar fronteira local F1 e autoridade de sessão`).

## 2026-10-26 — F2 pausada antes de alteração (estado anterior à autorização posterior do dono)
- Revisão do escopo F2 confirmou que `territorio.ts` usa `path.resolve` lexical e `discos.ts` passa paths a `stat/readFile/writeFile/rename`; isso não demonstra contenção contra symlink/junction/reparse point nem TOCTOU.
- As APIs path-based atuais não permitem provar a contenção de handles exigida pela SPEC F2. Não foi alterado código, instalação, configuração ou serviço para F2; nenhuma tentativa mutável foi executada.
- Naquele momento, foi registrada a necessidade de autorização arquitetural para helper nativo handle-relative. O dono autorizou depois a opção 1 com investigação prévia e sem processo novo; esse bloqueio foi então removido e a implementação parcial F2 consta na entrada cronologicamente mais recente. F3 ainda segue a sequência D119.

## 2026-10-26 — Aprovação formal D118–D119 e início autorizado F1–F5 (preparo documental)
- Baseline desta missão verificado: branch `docs/capacidades-d102-alinhamento`, HEAD `8b2f90e28a061017eeaa378903624bef0a4d2557`, árvore inicialmente limpa; nove canônicos lidos e rastreabilidade das seis SPECs revisada.
- `05` registra D118 (remoção administrativa normal segue D117: in-flight pode terminar; chamadas futuras no mesmo run bloqueadas, sem fallback, preservando resultados e informando motivo) antes de qualquer implementação F5-B; D119 aprova formalmente, para implementação somente nesta missão, F1–F4/F5-A/F5-B em commits separados. `06` preserva os contratos das SPECs e atualiza apenas seus estados de aprovação.
- Autorização não equivale a teste nem homologação. D98, Fatias 13–20, F6–F8 e M1–M8 fora de execução; sem push. Nesta etapa de registro, nenhuma alteração de código, teste, build, servidor, provedor real ou homologação ocorreu; implementação ainda não começou.
- Commit documental de D118/D119 e status será registrado após validação Git; hashes de implementação e evidências serão acrescentados por frente.

## 2026-10-26 — D116–D117 e fechamento de seis SPECs candidatas (somente documentação)
- Estado inicial conferido: branch `docs/capacidades-d102-alinhamento`, HEAD `ccad9c806fe43f0100db4319c5b8009a42aaa949`, árvore limpa, nove docs canônicos. Nenhuma alteração preexistente foi descartada.
- `05` recebeu D116 (`Auto` resolve padrão Provedores no início de cada execução, fixa e exibe o par efetivo, sem router/fallback) e D117 (chamada upstream já iniciada pode concluir; toda chamada ainda não iniciada, inclusive no mesmo run, é revalidada/bloqueada após disable). D103–D115 preservadas; decisões não afirmam implementação, teste ou homologação.
- `06` fecha como **SPEC candidata finalizada — aguardando aprovação do dono** F1–F4/F5-A/F5-B. Auto usa `ativo+modelo` como default v2 compatível; v3 proposto habilita catálogo por provedor/modelo e mantém default. F5-B fixa alvo por run, autoriza chamada por chamada com gate/mutex compartilhado com salvamento administrativo, preserva resultado parcial e não troca modelo. F1 recomenda Vite integrado single-port em loopback para perfil produto local; preview `server.mjs`, code-server e PTY standalone ficam separados/inalterados. F3 define Parar com endpoint/ACK, invalidação de approvals e claim único; F2/F4 falham fechados se primitive por SO não provar contenção/atomicidade/CAS.
- Compatibilidade conferida estaticamente: `session-persistence/chatAlvo.ts` já resolve alvo antes de abrir SSE (compatível com o momento de Auto), mas o payload atual não transmite seleção explícita/Auto. Agir reutiliza o mesmo `AlvoConversa`/closure em todas as iterações e não revalida habilitação entre `fetch`es (incompatibilidade com D117); precisa de gate por chamada numa etapa futura. `providers.json` atual é v2, sem flags de enabled/lista persistente; `/api/providers/models` descobre, mas a UI guarda candidatos localmente. Nenhuma chamada foi reproduzida.
- Segunda leitura crítica documentada em `06`: F1/Host-Origin/CSRF/sessão, F2/F4 TOCTOU e limites por plataforma, F3 Parar/ACK/approval race, F5-A/B modos e disable concorrente, DEBT-14, D99/IC-08 e roadmap. É autorrevisão interna, **não** revisão externa nem aprovação; o dono ainda precisa avaliar as seis SPECs. D98, Fatias 13–20 e M1→M2→M3→M4 não foram iniciados/reordenados; M5–M8 continuam só planejamento.
- Resumos atualizados nos docs `01`, `02`, `03`, `04`, `08`, `09`; este registro fica no `07`, sem novo arquivo (nove canônicos mantidos). `git diff --check` passou. Nenhum teste/build/benchmark/servidor/provedor real/trace/homologação/push foi executado; código e configurações operacionais não foram alterados.
- Commit principal (decisões + SPECs, somente `05` e `06`): `6da9e4e0db8df9f71da307adb1234e43c86b0c3c` (`docs: finalizar candidatas F1-F5 e D116-D117`). Atualização final de estado/histórico e índices é outro commit documental rastreado no relatório de entrega.

## 2026-10-26 — D113–D115 aprovadas; SPECs candidatas F1–F5 (somente documentação)
- Estado inicial conferido: branch `docs/capacidades-d102-alinhamento`, HEAD `043b4dcdb1178eff1678aba56fc074592fc280f1`, árvore limpa; nove documentos canônicos já existentes. Nenhum código/configuração operacional foi editado.
- Inspeção exclusivamente estática dos contratos e fluxos de `ChatInput.tsx`, `App.tsx`, API/rota Agir, Casa Provedores (`contract`, `providersRepo`, tela, busca de modelos) e `session-persistence/chatAlvo.ts`: o seletor fixo/local não é enviado; a execução resolve o provedor/modelo ativo. A lista descoberta em Provedores é estado temporário da tela; `providers.json` v2 guarda um `modelo` por provedor. Nada foi reproduzido nem testado.
- Mapeados, sem iniciar processos: Vite `0.0.0.0`/`allowedHosts: true`, E2E em `127.0.0.1:5174`, `server.mjs` de preview estático (sem rotas IA/sessão), PTY integrado/standalone e script externo code-server `0.0.0.0:8080 --auth none`. O code-server e homologações existentes permanecem intocados; não houve listener/processo observado nem alterado.
- `05` registra D113–D115 (local-only simples; quatro modos preservados com mapeamento no servidor; seleção exata provedor+modelo e Provedores como autoridade). `06` contém SPECs candidatas F1–F4 e F5-A/F5-B completas, além de avaliação F6–F8. F5-B fica vinculada à DEBT-14 dentro do documento existente, sem criar iniciativa/fatia nem mover o roadmap.
- Revisão de consistência com D108, D99/Central de Diagnósticos, DEBT-14, M1→M2→M3→M4 e IC-08: a Central permanece futura, M1 não é antecipada, IC-08 não recebe catálogo de provedores. Gate D98 → Fatias 13–20 e posição M1–M4 preservados; M5–M8 somente planejamento. F1–F5 continuam candidatas, aguardando revisão independente/aprovação; nenhuma SPEC definitiva, implementação ou homologação foi autorizada.
- Documentos atualizados ao final: `01`, `02`, `03`, `04`, `05`, `06`, `07`, `08`, `09`; exatamente nove canônicos, sem novo arquivo. `git diff --check` passou; nenhum teste, build, trace, benchmark, serviço, provedor real, push ou mudança operacional foi executado.
- Revisão final pós-commit: corrigida uma referência residual `PROP-F3` para a candidata F3 e atualizada a nota do alinhamento histórico D102 para apontar que D113–D115 são vigentes; preservada a sequência histórica e o escopo aprovado. Busca final não encontrou referência `PROP-*` remanescente em `06`.
- Commit documental principal (sete documentos): `91087bfefe6aee99d99ee0b4b3a24ef0d7b6902e` (`docs: preparar SPECs candidatas F1-F5`). Os commits finais de estado/histórico e consistência são posteriores e constam no relatório de entrega.

## 2026-10-26 — Auditoria técnica F1–F8 e propostas aguardando aprovação (somente documentação)
- Inspecionados os handlers da prefeitura/session-persistence, Casa Agir (`rotas.ts`, `agir.ts`, `territorio.ts`, `discos.ts`), testes-fonte correspondentes, Vite host config, Explorer `vite-plugin-fs.ts`/`FsHost`, cliente do Agir, `App.tsx`/ChatInput e rotas/repositório de provedores. Distinguida evidência estática de comportamento não reproduzido.
- `06` recebeu PROP-F1 (autoridade, workspace/sessão e local-only), PROP-F2 (symlink/junction/reparse/TOCTOU), PROP-F3 (cancelamento invalida approvals e claims concorrentes) e PROP-F4 (`criar` exclusivo, `escrever` versionado e sem fallback direto), todas explicitamente **propostas aguardando aprovação**. Incluída avaliação F5–F8 com evidência confirmada, riscos/hipóteses, dependências, testes, critérios, regressão/rollback e limites. Registradas decisões indispensáveis abertas sobre confiança local, mapeamento de modos e picker de modelo.
- Revisão cruzada com D103–D112, D68/D69, D37, D93/D94, D97, Fatia 13 §2G/DEBT-23, M1–M8, Gate D98 e regras de fixture. D98 não foi iniciado/concluído; sequência Gate D98 → 13 → 14 → 15 e M1→M2→M3→M4 preservada. Nenhuma homologação histórica 07–12 foi reaberta.
- Atualizados `03`, `04`, `08` e `09` para refletir estado, arquitetura e o caráter apenas planejado dos testes; permanecem exatamente nove documentos canônicos. Código, configuração operacional, testes, processos, portas, binds e ambiente permaneceram intocados; sem push.
- Baseline Git desta rodada: `2312fb2087639277b86a089df5a4a95290e2e254`, branch `docs/capacidades-d102-alinhamento`. Commit documental principal desta revisão: `0c3b178` (`docs: propor hardening técnico F1-F4 e avaliar F5-F8`), árvore apenas documental; o registro deste hash foi consolidado em commit documental subsequente.

## 2026-10-26 — Alinhamento pós-auditoria D102 (D103–D112; documentação e planejamento)
- Incorporadas individualmente as dez decisões aprovadas pelo dono em `05` D103–D112: autoridade do servidor, permissões por workspace, acesso local, semântica criar/escrever, cancelamento, modos, sequência M1–M4, fronteiras IC, prioridade F1–F4 e gate comparativo/SPEC D101.
- `03` atualiza o estado; `04` registra contratos futuros sem afirmá-los como código; `06` consolida F1–F8, fronteiras IC e rastreabilidade de todas as CAP; `08`/`09` registram critérios preliminares e cenários de teste futuros. `02` preserva objetivos CAP e metodologia D101 com ponte para as decisões novas; `01` atualiza o handoff.
- Corrigida a sugestão D102 de especificar M1/M2 em paralelo; sequência aprovada M1→M2→M3→M4 preservada. IC-07 absorvida sob Central de Diagnósticos D99; IC-08 delimitada a teste pelo agente; IC-09 reclassificada como governança D101; IC-02 dividida em trilhas de arquivos e produção documental. Nenhuma Fatia 13–20 foi renumerada ou reescopada.
- F1–F8 continuam pendências: inspeção estática, sem reprodução, correção, teste, homologação ou SPEC definitiva. D98 permanece aberto e não concluído (relatório preliminar arquivado, sem trace do produto real); Fatia 13 não iniciada.
- Código, configuração operacional, portas e binds inalterados; sem testes/build/trace/benchmark/provedor real ou push. Commit documental atômico desta revisão: `docs: alinhar decisões pós-auditoria D102` (hash registrado no relatório de entrega).

## 2026-10-26 — D102: decisões D1–D6 e preparação para auditoria independente da Arena (somente docs)
- Aprovação do dono: M5–M8 formalizadas **para planejamento**; IC-01–IC-09 propostas sem numeração de fatias; Gate D98 e Fatias 13–20 preservados; segurança restritiva; comparação por código, especificações e testes; SPECs definitivas após auditoria independente e correções aprovadas.
- `05` registra D102; `06` é fonte única de iniciativas, dependências e questões abertas; `02`, `03`, `08`, `09` ajustados com referências e gates. Nenhuma CAP declarada entregue, nenhuma SPEC aprovada, nenhuma ação de produção, benchmark, instalação ou push autorizada por esta decisão.
- Git: commit documental herdado anterior separado do(s) commit(s) D102 para rastreabilidade. Próxima atividade = **Arena audita e contradiz**, depois dono decide correções. Sem encerrar D98.


## 2026-10-25 — Auditoria documental CAP-01–CAP-20 e alinhamento do roadmap (sem código)
- **Pedido do dono:** conferir e atualizar o ZIP completo para que CAP, fatias numéricas e iniciativas M estejam rastreáveis, antes de qualquer implementação. Trabalho exclusivamente documental sobre cópia do workspace enviado; **sem commit/push e sem execução de código de produção ou testes do app**.
- `02`: ponte explícita para a matriz sem duplicar visão D100/D101. `06`: matriz CAP-01–20 com base existente, responsáveis **candidatos**, lacunas, dependências, cenário e evidência esperada. `03`: registro da auditoria e diferenciação do D98 preliminar posterior. `08`: roteiro humano dos cinco cenários. `09`: protocolo técnico para evidências CAP/SPEC/teste/aceite.
- **Sem decisões novas ou escopo aprovado:** Fatias 13–20 preservadas (D95); M1–M4 continuam aprovadas só para planejamento (D99); M5–M8 continuam propostas históricas; não houve aprovação de tools Git/web, planner, plugins/MCP completos, retomada, memória ou Central de Diagnósticos.
- **D98:** relatório isolado anterior arquivado como evidência preliminar; trace real, baseline oficial e SPEC quantitativa continuam pendentes. As medições não comprovam correção do gargalo. A aprovação do dono para qualquer etapa executiva continua necessária.
- Evidências auxiliares arquivadas em `arquivo_morto/auditorias_2026-10-25/`. **Aguardar revisão humana** do alinhamento e deliberação sobre destinos; nenhuma fatia iniciada.


> Único lugar de histórico (changelog + diário de sessão). Entradas mais novas no topo, com data e commits. O diário detalhado de set/out 2026 (antigo `12`, 1.700 linhas) está íntegro em `docs/arquivo_morto/12-DOCUMENTACAO-VIVA.md`; o antigo `16` (handoff da IA executora) em `docs/arquivo_morto/16-…`.

## 2026-10-24 — Diretriz D101 e atualização comparativa dos canônicos (documental)
- Formalizada em `02 §1.6` e `05` D101 a diretriz aprovada de buscar paridade funcional e desempenho/eficiência/estabilidade/experiência equivalentes ou superiores somente quando comprovados por avaliações reproduzíveis, por cenário. A CAP-01–CAP-20 e os cinco cenários de D100 permanecem limites; sem metas numéricas inventadas, mudança de roadmap ou autorização de implementação.
- `04 §1.5` registra commits, mecanismos, usos potenciais, custos, limites, proveniência/licenças e condições para eventual avaliação dos cinco projetos investigados. OpenClaude fica conceitual por restrição de proveniência; Qwen Code corrigido para Apache-2.0 conforme o snapshot, sem reutilização autorizada. `03`, `06`, `08` e `09 §3.10` atualizados para estado, ordem, aceitação humana e protocolo comparativo reproduzível; resultados classificados por critério/cenário como superior, equivalente, inferior, inconclusivo, não testado ou não comparável.
- Preservadas decisões e contratos existentes, a sequência D98 → 13 → 14 → 15 → planejamento M1–M4 e Fatias 16–20, os estados históricos de homologação e alterações locais preexistentes em `02`, `05` e `08`. Nenhum documento novo foi criado; arquivos históricos/fora do escopo permaneceram intocados.
  > ⚠️ **NOTA ADITIVA — D133 (2026-10-31).** A linha acima é preservada como registro histórico, mas **a posição relativa que ela descreve foi substituída**: as iniciativas de memória **M1 a M8 ficam imediatamente após a homologação da Fatia 15 e ANTES da Fatia 16**, e a ordem **16 → 17 → 18 → 19 → 20** foi confirmada pelo dono. Sequência oficial vigente: **MICRO-FATIA DELETE → 14 → 15 → M1…M8 → 16 → 17 → 18 → 19 → 20** (`05` **D133**).
- Nenhum código, dependência, configuração, teste, benchmark, trace, provedor real, homologação, commit ou push foi executado. D98 permanece sem início e aguardando a avaliação do dono deste pacote documental. HEAD local observado antes das edições: `261b0a6b538bfd2f769a1703cd8fd4fa08b44eb9`.

## 2026-10-23 — Consolidação documental D99 (sem código nem testes)
- Atualizados pontualmente os nove canônicos `01`–`09`: decisões aprovadas e limites de autorização; gate de validação antes da confirmação D98; revisão D91 opção C; Central de Diagnósticos como futuro sujeito a SPEC; M1–M4 como planejamento não numerado, M5–M8 posteriores; princípios de privacidade; dependências estáticas M1–M4 × Fatias 13–15 sem mudar ordem oficial. Corrigidas referências à carta PERF para seu caminho real em `/home/user/notas_temporarias/`.
- Relatório único: `docs/arquivo_morto/RELATORIO_CONSOLIDACAO_DOCUMENTAL_2026-10-23.md`.
- Nenhum código, build, teste, trace D98, implementação, renumeração, merge, push ou commit executado. Baseline Git permanece `b7d51cfc698c93ee6d469d6601c8f5d701ae0763`; aguardando validação do dono antes de iniciar a confirmação D98.

## 2026-10-21 — Handoff: canônicos auditados p/ outra IA assumir (pedido do dono, sem código)
- **Objetivo:** qualquer IA que pegar o workspace saber o que aconteceu, o que está pronto e os próximos passos. Nenhuma linha de código tocada.
- **Corrigido:** `01` §5 (dizia 11 pendente → 11+12 homologadas + PERF) + faixa D1–D98 + exceções D98 no perímetro (§E) e intocáveis (§F) · `02` §4 (roadmap pré-D95 → pós-D95) + §3 (mapa externo `registro_alinhamento/`+`uploads/`) · `03` (placar 935✓/23/23, provado até a 12, canônica +12, foco = PERF) · `04` §2.1 (nota pré-D95 na ordem de migração) · `06` (STATUS 13 + DEBT-23) · `09` §3.7 (título +12) + §3.8 nova (receita da confirmação PERF) · `README` (estado 21/10, baseline 935, D98, roadmap 07–20).
- **Regra dos 9 mantida:** nenhum canônico criado; externos seguem fora do repo (carta PERF em `/home/user/notas_temporarias/`, nota DEBT-23 em `registro_alinhamento/`).

## 2026-10-21 — Micro-fatia PERF DECIDIDA (D98) — antes da 13, SCM+Explorer, miolo autorizado, confirmação antes
- **Respostas do dono:** Q1=(a) micro-fatia dedicada antes da 13 · Q2=(a) SCM + Explorer juntos · Q3=(a) miolo autorizado dentro do escopo fechado (só no que a confirmação provar necessário; explicação ampla dada — miolo = `core`/`server` do explorer-search, NÃO o `App.tsx`) · Q4=(a) confirmação antes da obra.
- **Base:** carta do outro chat (`/home/user/notas_temporarias/carta_contexto_chat_arena_bug_desempenho.md`): Git em ms, UI com milhares de linhas DOM = gargalo, Explorer 1k stats, 5k inconclusivo; receita VS Code = virtualizar + limite 10k + cancelar de verdade. Recon neste chat: arquivos existem sob `platform/apps/workbench-v2/src/modules/explorer-search/`; virtualização = zero no projeto (lib nova ou motor à mão).
- **Registro:** roadmap `06` (PERF entre 12 e 13, sem renumerar) + STATUS da 12 corrigido p/ homologada + `05` D98 + `03` (próximo passo = confirmação Q4a). Pergunta 1 do outro chat respondida: 12 homologada (D97).
- **Próximo passo registrado à época (21/10):** confirmação isolada (trace CDP + protótipo em fixture) → SPEC mínima. **Atualização D99 (23/10):** esse passo está condicionado à validação do pacote documental pelo dono; em seguida, medição e SPEC quantitativa aguardam aprovação antes de qualquer mudança de produção. A conversa do teto-na-Config segue pendente.

## 2026-10-21 — FATIA 12 HOMOLOGADA (D97) — declaração do dono + DEBT-23 anotada (→ FATIA 13)
- **Palavras dele:** *"a fatia 12 ja esta homologada"* + *"(a) junto da 13"* (destino da dívida de acesso total/YOLO/lixeira-permanente).
- **Cobre:** FATIA 12 (C1–C5, 21/10: `excluir` → lixeira do SO + cartão reforçado + RF12-3 + território = pasta) + os 2 fixes do teste real (C4 switch PowerShell + detalhe do Windows; C5 território canônico no Windows). Provas: tsc 0 · unit 935✓/12✗ pré/16skip · régua 23/23 · E2E excluir 5/5. Travas de regressão: `09` §nova (tabela F12).
- **Registro honesto:** retest Windows real dos C4+C5 não confirmado neste chat (homologação por declaração, padrão D94). Se ele confirmar o retest, completar o `08`.
- **DEBT-23 anotada (não é obra):** acesso da IA a qualquer pasta + ajuste lixeira × permanente + modo YOLO → desenhar junto da FATIA 13. Respostas: Q1=(a) dívida · Q2=(a) na 13 · Q3=(a) padrão seguro de fábrica · Q4=(a) no YOLO excluir-permanente vale sem cartão. Pesquisa indústria: Claude Code (pasta + opt-in por caminho, `rm` permanente, `bypassPermissions`) + Cline (toggles projeto × todos, YOLO com aviso). Reabre D72-parcial (território) e SPEC 2F §6 (nunca-permanente) — só com ordem expressa na abertura da 13. Nota de contexto (fechado × aberto) guardada fora do repo: `/home/user/registro_alinhamento/2026-10-21_debt23_acesso_yolo_lixeira_para_fatia13.md` (pasta movida de `uploads/` para a raiz do workspace a pedido do dono, 21/10).
- **Performance SCM/Explorer:** chegou a carta do outro chat (`/home/user/notas_temporarias/carta_contexto_chat_arena_bug_desempenho.md`, fora do repo): com Git + pasta gigante (vscode-main, 23k arquivos) o app congela; medição indica UI (milhares de linhas DOM), não o Git. Destino (micro-fatia? 15? ordem p/ área congelada?) em discussão — NENHUMA mudança de código/plano até alinhar.
- **Pós-homologação:** conversar o ajuste do teto na Config (pedido dele) → FATIA 13 por ordem dele.

## 2026-10-21 — FATIA 12 (DELETE MICRO) IMPLEMENTADA (C1–C3) — aguarda homologação
- **Autorização do dono:** *"se já estiver tudo alinhado, pode começar a 12 inteira"* + desenho da lixeira no servidor confirmado (*"1 sim"*: Linux = pasta XDG feita pelo app, restaurar no servidor = pelo terminal, sem botão no app). SPEC 2F já estava 100% fechada (20/10). A conversa do teto-na-Config ficou para depois da 12.
- **C1 `44bbd67` — servidor:** `excluir` no catálogo + anúncio 4 canais (`anuncio.ts`) + `ehMexida` + `permiteSessao` (RF12-3) + `lixeira.ts` nova (Windows = Lixeira real via PowerShell+FileSystem; Linux = XDG `~/.local/share/Trash` à mão com `.trashinfo`; resto = erro honesto) + executor em `discos.ts` (território, raiz nunca alvo, contagem antes de mover) + `descreverAlvoExcluir` (prévia do cartão) + negação *"nada sumiu"* no loop + rota (sessão nunca auto-libera, `sessao` p/ excluir = 400, prévia no `approval`). Provas: tsc 0 · casa Agir **91/91** (23 novos: lixeira 12 + excluir 8 + rotas 3) · suíte 929✓/12✗ pré (vizinho 5→6 ferramentas no anúncio).
- **C2 `133affa` — cliente + E2E:** cartão reforçado (aviso sem-desfazer + prévia/contagem, SEM botão de sessão) + prévia do servidor no fio (`onApproval` com 2.º arg) + Explorer atualiza pós-excluir (RNF12-2: App.tsx +2 linhas de fiação). Stub 4610 ganhou cenários `EXCLUIR_*` (fora do repo). E2E `excluir_fatia12` **5/5** (T1 arquivo+pasta na lixeira real com bilhete · T2 negar · T3 sessão-não-cobre · T4 ../fora · T5 regressão 10). Régua 08+09+10+11+12 **23/23**.
- **Lições de ambiente (21/10, viraram receita no `09 §3.7`):** (1) a lista de sessões é o `.db` + memória do Vite — `rm *.jsonl` NÃO limpa; sobras agent-mode com /tmp apagado quebram a 09 (clica 1.ª linha → 409 workspace). (2) NUNCA zerar o banco: `resetApp` exige ≥1 `.session-row` (falha em massa). (3) seed via `PUT /api/sessions` com corpo mínimo QUEBRA o boot da UI — semear só pela UI (landing + Enter + 3 s, §3.6).
- **C5 (teste real do dono, print 2):** `vscode-main` DENTRO da pasta recusado como "fora" — causa: a raiz chega via realpath (caixa do disco, às vezes prefixo `\\?\`) e o modelo digita caixa "bonita"/barras `/` → comparação exata falhava. Fix: canônico no Windows (minúsculas + sem `\\?\`) + tolera `/C:/...`. Provas: tsc 0 · território 15/15 · suíte 935✓/12✗ pré (flake conecta-regenerar: falhou 2×, passa com e sem C5, zero refs a território — pré-existente).
- **C4 (teste real do dono, print):** excluir no Windows falhava sempre — causa: switch `-NonFatal` INVENTADO (não existe no powershell.exe 5.1, confirmado na doc oficial) → trocado por `-NonInteractive`; de quebra, a recusa agora traz o detalhe do Windows (nunca mais cega) + teto de 3 min no PowerShell. Provas: tsc 0 · casa 92/92 · suíte 930✓/12✗ pré.
- **Pendente:** homologação do dono (roteiro no `08` — Lixeira real no Windows) → depois: conversa do teto-na-Config → FATIA 13 por ordem dele.

## 2026-10-21 — FATIA 11 HOMOLOGADA (D96) — declaração do dono após testar o C7 no Windows
- **Palavras dele:** *"fiz os testes e parece que foi resolvido. acho tbm ja esta homologada a fatia 11."*
- **Cobre:** FATIA 11 (C1–C4, 20/10: teto 1–250 + Continuar/Parar + aba Config + auto-scroll) + pós-11 C1–C7 (21/10: timeouts, retomada, progresso, textos, Explorer, iterações, fix do diff). Provas: tsc 0 · unit 906✓/12✗ pré/16skip · régua 18/18 (08 6/6 + 09 5/5 + 10 5/5 + 11 2/2) · trava C7 3/3.
- **Travas de regressão do que foi tratado (detalhe no `09`):** timeouts (vizinho: ocioso-não-dispara + rede-absoluta) · retomada transitória vs definitiva (agir+rotas) · teto/continuar (teto_fatia11 T1+T2 + agir/rotas) · Config salva+F5 (T2 + ConfigView) · auto-scroll só-no-fim (ChatPanel) · textos honestos (discos 10/10) · Explorer pós-escrita (E2E 7/7 + prova viva A) · diff re-clicado (diff_sem_travar 3/3). Honesto: C2 (progresso/cartões) e o evento `refreshed` (C4) não têm teste dedicado — guardados pela suíte App + régua + provas vivas.
- **Pós-homologação:** conversar o ajuste do teto na Config (pedido dele) → FATIA 12 (DELETE, SPEC 2F fechada) aguarda ordem de início.

## 2026-10-21 — LIMPEZA DO WORKSPACE (ordem do dono) — raiz só com `agente_window/` + `uploads/`
- **Deletado (lista dele):** os 2 vídeos `.mp4` de validação · `validacao_fatia07/` · `validacao_fatia08/` · `validacao_fatia09/` (incl. 238 `.bak`) · `validacao_fatia10/` · `entrega_ia/` (carta) · `design_fatia08/` · geral ("coisas antigas não utilizadas"): `video_analysis/` + `video_analysis2/` (frames+áudios) · `ferramentas_analise/` · `e2e_saida.txt` · `LISTA_POR_FATIA.md` (números pré-D95, errados) · `LEIA-ME_DOWNLOAD.txt` (manifesto de pacote ausente).
- **Preservado → `uploads/`:** os 2 stubs E2E (`stub_agir.cjs` v3 + `stub_provider.cjs`) + `providers_fixture.json` (infra de teste — sem eles não há E2E futuro) · `midia_16-10/` + `midia_fatia08/` (análises em texto) · `registro_alinhamento/` · `condominio_*.svg`. "Pasta de download" = `uploads/` (não existe outra).
- **Refs atualizadas:** comentários das 4 specs E2E + `09 §3.7` (receita da régua) + `08` roteiro C + `06` SPEC 2C + 1 comentário de código. Registros datados (07/08-evidence/06-diagnósticos) mantêm os caminhos da época (precedente 16/10) com nota da remoção onde o dono lê (`08`).
- **Intocado:** `.agente_window/` (dados vivos do app) · conteúdo pré-existente de `uploads/` · `arquivo_morto`.

## 2026-10-20 — FATIA 11 (TETO + CONTINUAR + CONFIG) IMPLEMENTADA (C1–C4) — aguarda homologação
- **Autorização do dono:** *"pode começar fatia 11"* (20/10) + *"quero a fatia 11 inteira, testada e validada"* — revoga a proibição do 19/10 só p/ a 11. Pedido dele registrado p/ DEPOIS da homologação: personalizar o teto na tela de Configurações (já está na SPEC v1 — slider 1–250; revisar junto na homologação).
- **C1 `b614deb` — casa Config + teto + Continuar:** nova casa `config` (`~/.agente_window/settings.json`, env `AGENTE_WINDOW_SETTINGS_PATH` p/ testes, GET/PUT `/api/config`, teto 1–250 def 25 + autoScroll); loop Agir recebe teto por parâmetro (era `MAX_VOLTAS=10` fixo); erro `voltas` virou evento `teto` (pausa, não erro) + `mensagensParaRetomar`; rota `POST /api/agir/continuar` (mesmo fluxo, orçamento cheio, retomadas cap 20, pedido novo descarta a velha); `CartaoContinuar` (Continuar/Parar/continuado/parado/expirado) + fiação App/ChatPanel; `lerTeto` por DI na prefeitura. Provas: tsc 0 · 78/78 agir+config · suíte sem regressão.
- **C2 `5c434d2` — aba Config + auto-scroll:** `ConfigView` (slider+número do teto, interruptor do auto-scroll, Salvar explícito com eco grampeado) em aba `config` no editor central via Conta > Configurações; ChatPanel com auto-scroll só-no-fim (≤120px, `AUTOSCROLL_LIMITE_PX`); App carrega a config e atualiza ao salvar. Provas: tsc 0 · 25/25 config+ChatPanel · suíte 900✓/12✗ pré (mesmos 4 arquivos).
- **C3 `ab7b532` — E2E + régua 18/18:** `e2e/teto_fatia11.spec.ts` (T1: teto 2 pausa/continua +2/para limpo; T2: Config salva teto+rolagem e sobrevive ao F5) + stub 4610 **v3** (FORA do repo — cenário `TETO_INFINITO`: buscar infinito, args únicos por volta). Régua canônica 08→09→10→11: **6/6 + 5/5 + 5/5 + 2/2 = 18/18**, zero regressão.
- **Achado da C3 (não é regressão — é flaw pré-existente):** specs 08/09 se poluem pelo armazém persistente de sessões (sem fixture): a T4 da 09 semeou 24 bolhas "Chave inválida (erro 401)" que quebravam a T4 da 08 (assert página-inteira; provado inocente: passa com dados limpos em QUALQUER árvore + "15/15" do 19/10 corrobora), e sobras AGIR/TETO com pasta apagada quebravam a 09. Higienizado (jsonl neutralizado + sobras apagadas) → **DEBT-21** (`06`). Ordem canônica + fixtures documentadas no `03`.
- **Lição de ferramenta (20/10):** `edit_file` paralelos no MESMO arquivo = last-write-wins (só 1 sobrevive, todos dizem "success") — mesma-arquivo sempre sequencial (1 script python com asserts). Prejuízo: zero (typecheck acusou, tudo refeito antes do commit).
- **Pendente:** homologação do dono (roteiro no `08`) → depois: conversa do teto-na-Config → FATIA 12 (DELETE, SPEC 2F fechada).

## 2026-10-19 — FATIA 10 (AGIR) IMPLEMENTADA (C1–C5) — a obra do MVP termina; homologação pendente (dono)
- **5 de 5 commits da PARTE 2D §7:** `547729e` a casa Agir (contrato, loop no servidor, extratores nativos ×4 — Q4b; 21 testes) · `8b93c05` mãos de arquivo de verdade (território = pasta ativa, escrita atômica, anúncio de ferramentas, diálogo, tolerância a disco cheio; 49/49) · `c1b6518` o cartão no chat (rota SSE `/api/agir` + cartão **[Permitir] [Negar] [Permitir na Sessão]**; lições: barrel = porta fina, senão o app inteiro não monta; `done` carimbado com o modelo efetivo) · `1c4945d` memória e travas (anti-loop 3× idênticas → `loop_bloqueado`; F5 sana cartões `aguardando`→`expirado` no cliente E no servidor) · C5 = E2E da própria fatia + 2 consertos de sessão + docs (esta entrada).
- **Provas de fechamento:** tsc **0** · unit **872✓ / 12✗ (todas pré-existentes) / 16skip** · E2E `agir_fatia10` **5/5** (stub 4610 com tool_calls NATIVOS e argumentos fragmentados; território REAL em `/tmp` — **o disco é a régua**) · regressão das fatias 08+09+10 **15/15** · contrato anti-trapaça **6/6**.
- **O que a prova ensinou (lições da C5):** (1) no boot o app auto-seleciona uma sessão antiga — a bateria E2E passou a criar sessão PRÓPRIA (marcador único no título) e **nunca toca nas outras**; (2) sessões novas só persistem no `pagehide` → trocar a pasta antes disso dava **404 silencioso** e o agente seguia na pasta antiga (o cenário exato do teste manual do dono!) — consertado persistindo antes de trocar; (3) o fluxo pergunta aprovação **sequencialmente** (uma mexida por vez; a 2.ª herda a sessão); (4) o "fluxo" virou `sessão:chat:resposta` — aprovações não vazam entre trocas.
- **Pendência única para fechar o MVP:** homologação pelo dono — roteiro novo no `08` (FATIA 10), com o aviso Q4b: se o `gemma` do Ollama não tiver canal nativo de ferramentas, o Agir mostra o aviso honesto e a validação de agir precisa de provedor com o canal (consequência aceita no D93).
- **Relatório CRUD do dono (19/10, Windows, `teste_crud/`):** CREATE (`criar`) + READ (`ler`) + UPDATE (`escrever`) confirmados com escrita atômica; DELETE confirmado **ausente** — não é bug: a SPEC 2D fechou o conjunto em 5 ferramentas, sem exclusão; registrado como **fora do escopo do MVP** (`06 §9`). Resposta do dono no mesmo dia: (1) os cartões **apareceram e foram aprovados** (criar ×2 + escrever ×1) — fluxo de permissão validado em uso real no Windows com **Nemotron da NVIDIA via LiteLLM** (canal nativo OK com modelo real; critérios §6 n.º 2, 3 e Q1a). A dúvida Q4b sobre o gemma/Ollama **continua aberta** (o teste não foi nele); homologação pode seguir no Nemotron. (2) destino do DELETE **decidido: opção C** — registrado como **DEBT-16** (`06`).
- **Docs de acompanhamento (19/10, a pedido do dono):** `03` (handoff + Status Atual) e `08` (progresso do roteiro) atualizados para contar o feito — **homologação NÃO declarada**: sai só com a palavra dele após os passos restantes (1, 3, 4, 5, 7, 8).
- **Repriorização do dono (19/10, conversa — nada executado):** (1) terminar a barra lateral **ESQUERDA** (ele corrigiu: não a direita) → personalizações → skills — **sem conflito com a D90** (que aposenta a coluna da DIREITA); fatias 11–16 viram "polimento" e vão por último (reordenação a deliberar com SPEC); (2) **limite do agente será CONFIGURÁVEL** (decisão dele) + **aba de Configurações em deliberação** (o que colocar nela — conversa em andamento); (3) **"lupa" não é painel de alterações** (palavra dele contra o registro do `06`) → **DEBT-17** criada para ele verificar depois; os 5 candidatos do handoff passam a **18–22** (brief da IA local: numeração nova começa na 18).
- **Teto do agente — pesquisa + deliberação (19/10):** original VS Code TEM teto: `chat.agent.maxRequests` **padrão 25** (era 15, subiu), configurável, e **pergunta "Continue to iterate?"** em vez de morrer (Cursor: 25; Cline/Roo: ~20 ou ilimitado, pausa e pede continuar; Claude Code: ilimitado no interativo). Nosso 10 foi escolha da IA na SPEC, sem referência. Decisões do dono: **auto-scroll entra na v1** da aba Configurações junto com o teto; **padrão de fábrica pendente** (recomendação da IA: 25 igual ao original); comportamento ao bater (morrer × perguntar "continuar?") a deliberar na SPEC da entrega.
- **Customizações/skills/poderes do agente (19/10, conversa + print do original):** dono DECIDIU **teto 25 + perguntar "continuar?"** ao bater (fecha a pendência); declarou necessidade de **DELETE (CRUD completo)** — opção C **em revisão**, desenho (lixeira? pastas? cartão reforçado?) e fatia a deliberar; declarou necessidade de **terminal para o agente** ("mesmas habilidades da Arena") — a deliberar (encosta na D72/FATIA 12); print da tela "Agent Customizations" + **HTML extraído do VS Code** (`arquivo_morto/pesquisa_bruta/personalizacoes/vscode_agents_mockup_interativo (1).html`, 3,1 MB, `customization-management-editor`) como régua da **barra lateral esquerda** + visão central. Nada executado — só conversa.
- **MVP HOMOLOGADO E FECHADO (D94, 19/10):** dono declarou (*"vou considerar que já está homologado... vou confiar nos testes que você fez"*) — cobre bateria automatizada + CRUD real; passos 1,3,4,5,7,8 não executados manualmente (registro honesto no `08`/`05`). **MVP = 07+08+09+10, todas homologadas.** Próxima fatia em deliberação (D90 em revisão). Docs da virada: `01` (fase) · `03` (handoff/status) · `05` (D94) · `08` (roteiro carimbado).
- **D95 (19/10): ordem A + renumeração decididas** — novas 11–14 (teto/Config, DELETE, terminal-agente, barra/skills); velhas 11–16 → 15–20. Passada de renumeração nos planos vivos (`01/03/06/09` + comentários de código); histórico antigo mantém números da época. SPECs 11–15 (PARTES 2E–2I) em escrita; implementação proibida.
- **SPECs 11–15 RASCUNHADAS (19/10):** `06` §0 (mapa D95 + matriz de dependências/conflitos/riscos) + PARTES 2E (teto/Config) · 2F (DELETE) · 2G (terminal-agente) · 2H (barra/skills) · 2I (abas/DEBT-12, executa §8.7). Todas com objetivo/entregáveis/RF/RNF/dependências/limites/aceite/testes/riscos + perguntas abertas. **Falta o Q&A com o dono** — implementação segue proibida.
- **Q&A-1 SPECs (19/10): 7 fechadas** — Q11-3 auto-scroll LIGADO · Q11-4 `settings.json` · Q11-5 Continuar=orçamento cheio · Q12-1 `excluir` · Q12-3 sem esvaziar · Q13-1 `executar` · Q13-6 negação sim · Q11-1 parcial (sim aba própria; ONDE no Q&A-2). Rumos: Q11-2 quer original + modo "até finalizar" (observ. Arena: sem teto + stop); Q14 todas pedem contexto mais simples; pesquisa pedida p/ Q13-3 (timeout) e Q13-5 (sessão nas refs).
- **Q&A-2 parcial (20/10): +6 fechadas** — Q11-2 teto **250** (era 200) + dono quer modo "continuar até terminar" (acha que é GOAL; verifica se é skill ou outra coisa) · Q12-2 sim · Q13-2 sim (mesmo shell do app) + "como os outros fazem?" · Q13-3 op **(b)** 2min+perguntar · Q13-5 sim · Q15-1 sim. Pesquisa 20/10: GOAL é **MODO** (/goal Claude Code 2.1.139+/Codex: condição verificável, checagem por turno, pausa/retoma/limpa, teto continua valendo) — existe também skill comunitária que imita; shell: indústria usa padrão do SO (PowerShell no Win, bash/zsh no Unix) = nossa SPEC. Abertas: Q11-1 onde · Q13-4 (20KB) · Q14-1..5 (dono pediu ELI5) · GOAL: escopo (na 11 ou futura?).
- **Q&A-2 parte 2 (20/10): GOAL futuro + Q14 quase fechada** — GOAL fica para DEPOIS (fora da 11) · Q14-1 sim (3 prateleiras) · Q14-2 sim (SKILL.md) · Q14-3 sim (só manual) + dono pergunta quando vem a v2-auto (se após as 7 prateleiras — rec: logo após a 14, sem esperar) · Q14-4 sim (2 gavetas) · Q14-5 questionada: "porque na 17?" (explicação: Command Center mora no topo/Pesquisa — DEBT-11/D73 — mesma região dos refinamentos; 14 é lateral esquerda; alternativas apresentadas). Abertas: Q11-1 onde · Q13-4 (20KB) · Q14-5 · v2-auto timing.
- **Q&A-2 parte 3 (20/10): +2 fechadas, 2 re-explicações** — Q14-5 **(a)** mantém na 17 · Q11-1 sim (central, ao lado de Provedores) · dono pediu re-explicar v2-auto ("esse 14 sem contexto é o quê?") e Q13-4. Abertas finais: v2-auto timing · Q13-4 (20KB cauda).
- **Q&A-2 parte 4 (20/10): Q13-4=(a), v2-auto com rec pedida** — Q13-4 sim, 20KB de cauda + aviso "cortada" · dono pediu rec+motivo p/ v2-auto (entregue: (a) logo após a 14 — auto só precisa das Habilidades; MCP/Plugins atrasariam; manual valida, auto escala; Instruções junto). Aberta FINAL: v2-auto timing.
- **Q&A-2 parte 5 FINAL (20/10): v2-auto=(a) — SPECs 11–15 100% FECHADAS** — v2-auto: (a) logo após a 14 (+ Instruções junto) · `06` §0 + PARTES 2E–2I carimbadas FECHADAS · 20/20 perguntas decididas (Q&A-1: 7 + Q&A-2: 13). Implementação segue proibida — aguarda autorização do dono p/ Fatia 11.
- **Alinhamento total pós-D95 (20/10, aval do dono — "pode corrigir tudo"):** auditoria nos 9 docs achou 12 furos + 8 stragglers; tudo corrigido: números perigosos (PTYs/polish→16, DEBT-11→17, worktree→19, polimento→20, D2.72→18, D90→15); roadmap ganhou §§11–14 (apontam p/ SPECs 2E–2H); §15 reescrita p/ SPEC 2I (só abas; SCM/file-ops/Browser-real = a reagendar; E4 encerrado); §17 Sessões→14; Browser/Changes §8.4 = a reagendar; STATUS 08/09/10 (D89/D92/D94); 03 próximo-passo = aval p/ 11; 01 fase. Histórico datado mantém números da época (nota pré-D95 onde perigoso).
- **DEBT-18/19/20 criadas (20/10, pedido do dono — revisar após 11–15):** resto do "Conferir" vira dívida (18 = SCM real · 19 = Explorer botão-direito · 20 = Browser real). Confirmado no chat: 11–15 andam SEM elas (não bloqueiam: 11 loop/config · 12 tool lixeira · 13 terminal · 14 lateral/skills · 15 abas sem conteúdo; só dívida bloqueante trava — regra da casa).
- **DELETE DECIDIDO (19/10, 4 respostas do dono):** 1-**lixeira** (recuperável, padrão das referências) · 2-**pasta também** (contra a recomendação da IA, que sugeria arquivo primeiro — vale a palavra dele; o recursivo vai à lixeira) · 3-**cartão reforçado sim** (sempre pergunta: "sem desfazer direto" + caminho + o que vai) · 4-**micro-fatia própria**. DEBT-16 atualizada de "opção C" para "desenho fechado"; falta SPEC + posição na ordem das próximas fatias.

## 2026-10-18 — FATIA 09 (Conversar) HOMOLOGADA pelo dono (D92) — abre a FATIA 10 (Agir)
- **Palavras do dono (canônicas):** *"09 homologada. começe a 10"*.
- **O que a homologação cobre:** a prova automatizada da fatia (tsc **0** · unit **813✓/12✗ pré-existentes/16skip** · E2E `conversa_fatia09` **5/5 ×4** · contrato anti-trapaça **6/6**) e a **validação dele com serviço real** (2 vídeos de 17/10, Ollama local `gemma4:31b-cloud` — 1º vídeo: erro honesto por falta de ativar a bolinha, lição registrada; 2º: streaming, Markdown completo, Parar, rodapé com o modelo efetivo). O roteiro `08` **PARTE D** fica registrado como o roteiro de referência da fatia.
- **Efeito:** a **fase ativa passa a ser a FATIA 10 — Agir** (última do MVP). No mesmo dia a **SPEC da FATIA 10** foi escrita (`06` **PARTE 2D**, fim do arquivo), com **decisões Q1–Q4 propostas ao dono** — e o dono **respondeu todas no mesmo dia** (registro **D93**): Q1=(a) só olhar de graça · Q2=(a) permissão vale enquanto durar a conversa · Q3=(a) cartão com caminho + prévia · **Q4=(b) canal nativo por serviço** (escolha dele, seguindo o VS Code/Claude Code, contra a recomendação da IA — consequência aceita: modelo sem canal nativo não usa o Agir). SPEC fechada e **execução autorizada** ("começe a 10").

## 2026-10-17 — FATIA 09 (Conversar) IMPLEMENTADA E VALIDADA EM VÍDEO — documentação de fechamento (C5)
- **5 de 5 commits da PARTE 2C §8:** `5968b70` (casa Conversa nasce + rota `/api/chat` com erros honestos 409/400 e chave só no servidor) · `9e2c703` (streaming no servidor: fio SSE por protocolo, Parar aborta no servidor, réguas de tempo) · `c0af6fe` (ligação no chat: `handleSend` real, mock de 1 s saiu, rodapé do modelo efetivo, `+` oculto por Q5b, aviso de anexo Q4a — 12 arquivos) · `90f75c8` (E2E 5 provas + 3 consertos de F5/histórico) · **C5 = documentação** (esta entrada).
- **Provas:** tsc **0** · unit **813✓ / 12✗ (todas pré-existentes) / 16skip** + contrato anti-trapaça **6/6** · E2E `conversa_fatia09` **5/5 em 4 rodadas seguidas** (T1×3 e T3×3 isolados verdes) contra o stub local 4599 (fio padrão **600 ms por pedaço** para dar janela observável; cenário LENTO=700 ms detectado pelo **último** pedido do usuário). Evidências fora do repo: `~/validacao_fatia09/` — `c3_*` (prova ao vivo da C3) + `f09_T1..T5` (prints da spec, copiados do test-results antes da faxina).
- **Bugs REAIS achados e consertados na prova (C4):** (1) o F5 reabria a primeira sessão da lista (a sessão ativa não era persistida → chave `workbench.sessions.active.v1`); (2) um F5 instantâneo perdia a mensagem recém-enviada (o save com atraso de 150 ms morria no reload → descarga no `pagehide` com `keepalive`); (3) status `working` ficava **órfão** para sempre após F5 (sanar `working → completed` na restauração do servidor).
- **Validação do DONO com serviço real (2 vídeos em 17/10):** no **1º**, todas as mensagens caíram em *"Nenhum provedor está ativo"* — causa: a bolinha **"usar este provedor no chat"** não estava marcada (o app agiu honesto; ele mesmo concluiu *"esqueci que tinha a selecionar aqui"*); o Testar conexão do Ollama passou (198 ms, 5 modelos). No **2º**, **tudo funcionando**: *"Olá!"*, hino do Brasil inteiro em **Markdown**, rodapé **`gemma4:31b-cloud`** (modelo efetivo), selo "provedor ativo do chat" persistindo. Análises por transcrição + quadros (método `09 §11`); artefatos fora do repo em `~/video_analysis` e `~/video_analysis2`.
- **Sugestões do dono ANOTADAS (nada implementado):** **DEBT-14** — o seletor de modelos do composador deve listar **os modelos do provedor ativo** (hoje lista fixa Auto/Claude/GPT-5 e o chip não acompanha quem respondeu) · **DEBT-15** — a bolinha do provedor ativo é fácil de esquecer (registro da observação do 1º vídeo). Ambas na tabela de dívidas do `06`.
- **Estado:** fatia **concluída** em código + provas; **homologação formal aguarda** o dono (roteiro curto em `08` **PARTE D** — ou declaração com base nos vídeos). Próxima fase: **FATIA 10 — Agir**.

## 2026-10-17 — Diagnóstico do chat antes da FATIA 09 (o que existe, o que é simulado, o que falta) + veredito da raspagem
- **Pedido do dono:** entender a implementação do chat, o isolamento entre sessões e a comunicação com provedores em linguagem simples, e saber se a **raspagem do VS Code** já basta.
- **Achados medidos:** o envio é **100% simulado** (`App.tsx:1578`, resposta fixa após 1 s); o **Markdown é real** (`ChatPanel.tsx:193`); o **composer é completo** (13 testes); a **persistência existe** (metadados no SQLite + `.jsonl` por sessão com `chatId`, `running` não é gravado) mas **não tem teste** de round-trip; os provedores da 08 sabem **testar conexão e listar modelos** em 4 protocolos, mas **não existe rota de conversa**.
- **5 lacunas novas registradas em `06 §9.2`:** **G1** anexos só vão pelo nome (conteúdo nunca é lido) · **G2** lista de modelos fixa no composer, não ligada ao provedor ativo · **G3** "novo chat" é simulado (o **+** envia uma mensagem) · **G4** sem teste de F5 nem de isolamento entre sessões · **G5** sem contagem de contexto (estouro virará erro honesto).
- **Veredito da raspagem (`06 §9.3`):** **suficiente para a 09** — `04F` (contrato `ChatTurnInput`/`ChatEvent`) e `04G` (fluxos) já dão o desenho, e `ERRO_HANDLING` já lista os 4 cenários de erro da fatia. **Não** é preciso raspar o VS Code de novo: a lacuna real é o **protocolo de fio de cada provedor** (API pública, não arquitetura do VS Code) e o `probe.ts` já traz o andaime de URL/cabeçalho. Nova consulta só valeria na **FATIA 10** (ferramentas/permissões).
- **Decidido pela IA (sem perguntar, por ser técnica):** G2 → na 09 o modelo efetivo vem do **provedor ativo**; G4 → vira **critério de prova**; G5 → MVP envia o histórico do chat atual e o estouro vira **erro honesto**.
- **Novas perguntas ao dono:** **Q4** (anexos: só nomes agora × conteúdo real) e **Q5** (segunda conversa real agora × adiar). Nenhum código escrito.
- **As 5 decisões fecharam em 17/10 (tabela `06 §4`):** **Q1** Ollama ou LiteLLM+Nemotron (escolha no dia) · **Q2** histórico/F5 na fatia · **Q3** formatação completa · **Q4 (a)** anexo = referência, jeito do original, sem pasta uploads (pesquisa em `06 §9.5`) · **Q5 (b)** segunda conversa adiada e "+" falso oculto. **SPEC da FATIA 09 pronta; aguarda "pode começar".**
- **Pesquisa de referência para Q4/Q5 (a pedido do dono), gravada em `06 §9.5`:** o **original (VS Code) e o OpenClaude NÃO têm pasta de uploads** — anexo é referência de contexto e quem lê é o agente pela ferramenta (FATIA 10); **não existe botão "limpar conversa"** — só Nova Conversa/Retomar, com dois "+" (sala nova × sessão nova no projeto), histórico em `.jsonl` e seletor de sessões (FATIA 13). O "+" de verdade nosso está especificado em `RESET_SESSAO.md`/`SESSION_PICKER.md`.
- **DEBT-13 registrada (a pedido do dono, na mesma conversa):** controle de memória de contexto — medidor de uso, limpar/recomeçar e compactação. Referências para a discussão futura: **OpenClaude/Claude Code** (o dono indicou que já tratam disso) e o original via `ERRO_HANDLING` (413/`compact_boundary`). **Só registro — não implementar sem deliberação.**

## 2026-10-17 — Faxina do workspace + `manual_evidence` movido + ÍNDICE do arquivo_morto
- **Limpeza do workspace (pedido do dono: "está muito cheio, deve ter lixo"):** apagados **lixo derivado comprovado** — dump de código de 14/10 (7,7 MB, regenerável), **vídeo do anúncio de 17/10 + 30 quadros + áudio + folha de contato** (~36 MB; a análise em texto ficou), `test-results/` (497 KB) e o pacote `.zip` de 17/10 (5,5 MB; o dono confirma que já baixou). **122 MB → 66 MB.** Preservados: prints de evidência das fatias 07/08, mockups, registro de alinhamento e as análises em texto.
- **`manual_evidence/` (3,5 MB, FATIA 03) saiu do código e foi para o arquivo morto:** `platform/apps/workbench-v2/manual_evidence/` → **`docs/arquivo_morto/manual_evidence_fatia03/`**, via `git mv` (histórico preservado). Continha 18 prints + 1 vídeo de 08/09/2026 provando a homologação do terminal (mesmo PID ao reabrir, zero erro de página). Ordem do dono: *"Somente mova ele para o arquivo morto."*
- **ÍNDICE do arquivo morto criado — `docs/arquivo_morto/INDICE.md`:** antes só existia o `README.md` (aviso de 3 linhas) e o `28_INVENTARIO_OBSOLETOS` (de 29/09, com caminhos da era pré-migração). O índice novo mapeia **8 pastas + 37 arquivos soltos**, com coluna "serve quando…" e tabela **assunto → onde olhar** (terminal, layout, chat, editor, regras de IA, obsoletos, migração, decisões antigas). Regra registrada: **história ≠ norma**; evidência de homologação não se descarta.
- **Nota:** o histórico do Git (49 MB) guarda mídia de versões antigas; reduzir isso exigiria reescrever a história — **não feito**, por ser irreversível e sem ganho no pacote que o dono baixa.

## 2026-10-17 — SPEC da FATIA 09 (Conversar) escrita — nenhum código
- **Terreno medido antes de especificar:** o **Markdown já está pronto** (`ChatPanel.tsx:193`, `react-markdown` + `remark-gfm` com cópia de código); o **`running`** da bolha já existe (`types.ts:19`); o **Parar** existe (`App.tsx:1657`, hoje só limpa timers); o provedor ativo/chave/modelo vêm prontos da 08; as **sondas por protocolo** já existem (`casas/provedores/server/probe.ts`) e serão **reusadas**; o **histórico já é gravado** em `.jsonl` (`server/session-persistence/transcripts.ts`). **Falta de verdade:** rota de conversa (não existe `/api/chat*`) e a chamada real com streaming.
- **SPEC registrada em `06` PARTE 2C:** 10 critérios testáveis, 3 decisões para o dono (provedor de prova = **Ollama local** recomendado; histórico **entra**; Markdown **completo**), "o que NÃO fazer" (nada de ferramentas — FATIA 10; nada de mexer em Provedores; nada de abas — DEBT-12), plano de prova com provedor simulado em pedaços + 4 casos de erro, e riscos com mitigação.
- **Decisões da IA registradas na SPEC:** casa nova `bairros/2-inteligencia/casas/conversa` (2.º módulo extraído, D69/D76, com cartão e teste de fronteira) · rota no padrão da casa Provedores · transporte por **SSE** na porta única (fallback WebSocket, já instalado).
- **Nenhuma linha de código escrita.** Aguardando aprovação.

## 2026-10-17 — FATIA 08 HOMOLOGADA + DEBT-12 aberta (janela única de abas na FATIA 11)
- **Homologação (D89):** palavras do dono — *"vamos concluir a fatia número 8. Eu já homologuei ela, já tá funcionando corretamente"*. A PARTE 2B foi marcada **✅ HOMOLOGADA**; pendências **D85** (número de tokens) e **A4** (layout do LiteLLM) seguem como **refinamento**, sem bloquear. **Fase ativa passa a ser a FATIA 09 — Conversar.**
- **Dívida registrada (D90 → DEBT-12):** o dono escolheu a **opção B** da avaliação `§8.7` — a unificação ("janela única de abas") entra como **primeiro trabalho da FATIA 11**, sem interromper o MVP. Classificação explicada a ele: **é dívida técnica no efeito** (dois modelos de aba, `search`/`diff`/`changes` duplicados, coluna inteira a aposentar), **mas a origem é uma decisão de desenho** (exceção autorizada da FATIA 04), não descuido.
- **Nenhuma linha de código alterada** neste passo — registro e documentação apenas.

## 2026-10-17 — Avaliação de arquitetura: "janela única de abas" (editor de código + Provedores + Browser)
- **Pedido do dono:** juntar editor de código, Provedores e Browser numa única janela com abas (conceito do VS Code), porque o Monaco está "dividido em duas partes".
- **Diagnóstico (código):** confirmado, com correção de endereço — **Provedores e Browser já são abas do centro**; quem vive fora é o **editor de código** (coluna direita). Dois modelos concorrentes (`EditorTab` × `AttachTab`), com `search`/`diff`/`changes` duplicados. A separação **não é limite técnico**: foi **exceção autorizada da FATIA 04** (4.7 c4, comentada em `App.tsx:1083-1087`).
- **Diferença de capacidade:** o editor do centro **não salva**; o da direita **salva** (atômico), tem `dirty`, preview/pinned, breadcrumbs e outline — por isso a fusão deve trazer o editor capaz para o centro, não o contrário.
- **Escopo técnico e riscos registrados** em `06 §8.7`, com 5 opções (A–D) e recomendação **B** (abrir a FATIA 11 por aqui, depois de fechar 09/10). **Nenhuma linha de código alterada** — avaliação apenas.

## 2026-10-17 — A1 + D88 IMPLEMENTADOS (o "sobe pro topo" morreu; o modo do editor é lembrado)
- **A1 (o pulo da landing):** causa era CSS — `.session-landing` tinha `min-height: 0`, então a seção só ocupava a altura do conteúdo e dependia do pai para centralizar; com aba de editor aberta o pai vira o painel do split (bloco, sem centralização) e ela colava no topo. Fix: `min-height: 100%` — agora ela preenche a coluna em qualquer pai e o próprio `align-items:center` centraliza. **Medição:** desvio do centro **29 px** com Provedores aberto (antes, conteúdo no topo).
- **D88 (memória do modo):** `centerEditorMaximized` entrou no `ShellVisibility` (`layoutPersistence`) e o `useState` do App lê no boot e grava no efeito de layout. Layout antigo migra silenciosamente para **anexo**. **Não** toquei no `layout.state.editorMaximized` (o homônimo da coluna anexa, 5.7/RF-07).
- **Trava nova (a que faltava no DEBT-04):** `e2e/fatia08_modo_abertura.spec.ts` — **T1** geometria da landing com aba aberta (ratio > 0,9 e desvio < 80 px) · **T2** editor maximizado → Provedores abre maximizado · **T3** reload preserva o último modo · **T4** padrão de fábrica = anexo. **4/4 verde.**
- **Regressões:** nenhuma. tsc **0**; unit **767✓/12✗/16 skip** (12 = pré-existentes, provadas por A/B com `git stash`: 12 antes e 12 depois, nos mesmos 4 arquivos); E2E FATIA 08 **6/6** (com o stub 4599 no ar).
- **Achado incidental corrigido na prova:** a fixture `/tmp/prov-fixture/providers.json` estava no formato v1 e o app mostrava "Formato não reconhecido"; recriada em **v2** (`{"versao":2,...}`). Vale para qualquer sessão futura.
- **Achado de processo (registrado sem "consertar"):** o contrato anti-trapaça exige `test(` com **2 espaços**; minha primeira versão da spec não seguia e o próprio contrato pegou (`e2eAssertionContract.test.ts`) — a rede funcionou.

## 2026-10-17 — D88: regra de abertura decidida (segue o modo do editor) + achado dos dois "maximizados"
- **Decisão do dono (D88):** a superfície abre no **modo do editor** — se o editor está **aberto**, no modo em que está; se está **fechado**, no **último modo** que o usuário deixou; **padrão de fábrica = anexo**; o caso **"arquivo aberto + Provedores ao mesmo tempo" vai para a FATIA 11** (escolha explícita do dono, junto do trabalho de abas).
- **Achado técnico (leitura de código):** convivem **dois "maximizados"** — `layout.state.editorMaximized` (**persistido**, maximiza a **coluna anexa**, recurso 5.7/RF-07, `App.tsx:2075`) × `editorMaximized` **local** (`useState(false)`, `App.tsx:550`, ramo de `App.tsx:2136` + botão "Maximizar editor", **não persistido**). O modo que o dono quer é o **segundo**. Logo: **o "último modo" não é lembrado hoje**, e qualquer implementação precisa **separar os dois** para não maximizar a coluna errada. A parte "editor já maximizado → Provedores abre maximizado" **já funciona** (o toggle não é resetado ao abrir superfície).
- **Nenhuma linha de código alterada** — decisão e achado registrados; A1 e a memória do modo aguardam a ordem de início.

## 2026-10-17 — Autoavaliação "em que nível estamos" (vídeo de 3 níveis) + cobertura nunca medida
- **Vídeo do dono (60 s, 720×1280, anúncio de curso):** descreve 3 níveis — vibe coding · configurações (skills/rules/MCP) · workflow assistido (spec antes do código, testes no loop, code review que bloqueia deploy, contexto por grafos, loop engineering, métricas de qualidade). Método: `file`/ffprobe → 30 frames + 12 dirigidos → Whisper `small` (pt p=1,00) → termos conferidos na tela. Análise em `/home/user/midia_16-10/ANALISE_VIDEO_16-10.md` (fora do repo).
- **Veredito:** **nível 2 sólido com um pé no nível 3 ("2,5")** — spec/decidões/evidências = nível 3; automação bloqueante e métricas = nível 2 (ou ausentes). Registro completo em `06 §8.5`.
- **Achado medido no próprio projeto (17/10):** a **meta de cobertura 90/90/85/90 existe** em `vitest.config.ts`, mas `test:coverage` **nunca entrou na rotina**; rodando a suíte completa, **o relatório não sai** (só com subconjunto verde, ex. 1 arquivo → 0,1% e erro de threshold). Ou seja: **cobertura é desconhecida na prática**. Placar: 765✓/12✗/16 skip e 763✓/14✗/16 skip (flaky). Não há CI, hook de pre-commit, complexidade ciclomática nem checagem de dependências (candidatos só anotados).
- **Nenhuma linha de código alterada** — autoavaliação e registro apenas; decisão de rumo (virar fatia de qualidade ou entrar na 13/16) fica com o dono.

## 2026-10-16 — DEBT-04 reaberto: terminologia corrigida, diagnóstico fechado ao vivo (D87)
- **O dono corrigiu a terminologia e reabriu o débito:** o certo é **visualizador legado × editor moderno** (Monaco/Webview), e o **DEBT-04 da FATIA 07 não foi 100% expurgado** — Provedores, Browser e Branch Changes abrem na coluna estreita em vez do editor moderno centralizado. Palavras dele: *"esse débito passou sem eu verificar o teste. E passou pelo seu testes também. Então eu errei e você também errou."*
- **Erro meu, registrado:** a verificação do DEBT-04 na FATIA 07 procurou **componente legado** (e achou nada — correto), mas a régua era **onde/como a superfície abre**; a sonda do DEBT-09 afirmava "abre no editor novo" e só checava aba visível + console; a bateria da FATIA 08 idem. Régua errada = débito escapou. A trava que faltava entra junto do fix.
- **Prova ao vivo (16/10, app rodando, 4 prints em `validacao_fatia08/prova_debt04_*.png`):** Conta ▸ Provedores abre em `section.editor-pane` (editor moderno) com **chat 471 | editor 471** (`side-pane-editor-only`); clicando **"Maximizar editor"** o chat **some** e o editor vai a **942 px** no centro (`editor-maximized`); "Restaurar" volta. **Nenhum componente legado no código** (a pasta `legacy/` segue removida).
- **Conclusão:** débito **de padrão de abertura**, não de componente. Opções A (fix pequeno agora) / B (regra geral na FATIA 11) / C (só registrar) em `06 §8.3` — **decisão do dono pendente**. O A2 ("a tela sobe") é o mesmo mecanismo e desaparece quando o editor abre maximizado.
- **Causa do "sobe pro topo" medida (16/10, 2 prints):** `section.session-landing` (altura = conteúdo) é centralizada pelo pai (`side-pane-closed`, `align:center`); ao abrir Provedores o chat vai para um **painel redimensionável** (`display:block`, `align:normal`) e a tela fica no topo (y=36 em vez de y=333). **Sem código legado envolvido** (não existe `legacy/` nem `components/legacy/`). Vocabulário: **"modo anexo"** × **"modo maximizado"**. Descarte honesto: o `DockedAuxiliaryBarController` (R-040) parecia código morto — **está em uso** pelo App; não remover.
- **Classificação das dívidas (16/10, em conversa):** DEBT-04 nasceu nas fatias 4/6 e era item do escopo da FATIA 07 — a verificação da 07 usou a régua errada e **por isso** o débito passou (é o "erro de verificação" da 7, não a origem). **Browser e Branch Changes não são dívidas**: são funcionalidades da FATIA 11 (Conferir) e **foram medidos ao vivo**: abrem no **editor moderno** (abas no `EditorArea`), em **modo anexo** (chat 471 | editor 471) — prints `aba_browser.png`/`aba_branch_changes.png`; as specs antigas deles (17/09) seguem em quarentena (D80), expectativa morta. Resta para as três a **mesma decisão de posicionamento**. **A2 reformulado pelo dono** ("abertura baseada no estado do editor; sem pulo no modo anexo") — registrado **em conversa** (`06 §8.4`), sem decisão: a parte do pulo = A1; a regra de modo segue em aberto.
- Nenhuma linha de código alterada (ordem: apenas conversar).

## 2026-10-16 — Validação do dono com serviço REAL (vídeo) + achados A1–A4 registrados (D85/D86)
- **Origem:** o dono gravou um vídeo (2min33s, 15/10 21h21) testando no computador dele e pediu a análise. Método do `GUIA_ANALISE_DE_VIDEOS`: rename + `file` (o upload veio como `.mp4.txt`), ffprobe (1912×1076, H.264+AAC), Whisper `small` pt (p=1,00) e frames periódicos/cena/dirigidos. **Segunda opinião:** o dono levou um comando escrito por nós para uma **IA com visão de vídeo** e trouxe a resposta; as duas análises foram cruzadas e as divergências resolvidas com **recortes ampliados** (números dos ajustes = 14 e 17 dígitos, não "999/1000"; o rodapé do chat **tem** "Claude Sonnet 4").
- **O que o vídeo PROVA (aceite com serviço real):** "Conexão aprovada. O serviço respondeu em **209 ms** e mostrou **5 modelos**" (Ollama local) e "**158 ms** e **4 modelos**" (genérico → pool **LiteLLM** na porta 4000, apelido `meu-pool`); chave **mascarada o tempo todo**; **nenhum erro**. Veredito do dono: "o código também foi muito bom. Porém tem essas pequenas coisas que precisa de ajuste" → **homologação ainda não declarada**.
- **Esclarecimentos do dono (D85):** os valores gigantes dos Ajustes avançados foram **digitados de propósito** (trabalho com código ⇒ entrada/saída podem ser enormes; ele **ainda vai decidir** o número que usa). **Não é bug**; nada de teto artificial. Anotado para a FATIA 09: recusa de valor pelo provedor = **mensagem honesta**, não erro genérico.
- **Achados do vídeo (D86, pendentes, sem código):** **A1** "Provedores/Browser/Branch Changes abrem no visualizador antigo — têm que vir pro novo" (definição do dono pendente; provável FATIA 11) · **A2** tela de Provedores **gruda no topo** enquanto a tela de **novo chat** é centralizada (causa conferida no código: `.providers-view{height:100%}` ancora no topo) · **A3** "o chat ainda responde automático" = **esperado**, é a FATIA 09 (Conversar) · **A4** "copiar o layout do LiteLLM" futuro — ordem: **"vamos apenas conversar por enquanto"**.
- **A2 fechado (16/10):** o dono mandou duas imagens marcando a área e respondeu **"B"** — o que "sobe" é a **tela central do chat** (landing), não a tela de Provedores. Causa encontrada no código: `isChatCentered = (resolveSidePaneState === 'closed')`; a landing só é centralizada enquanto o painel lateral está "closed" e, ao abrir a **aba global** de Provedores (DEBT-09), o estado vira `'editor-only'` e a classe `chat-centered` sai → conteúdo ancora no topo. Três saídas registradas em `06 §8.2` (P2) — nenhuma executada (ordem: apenas conversar).
- **Higiene:** vídeo, áudio e frames **apagados** em 16/10 a pedido do dono (31 MB → 20 KB). Ficou só texto: `midia_fatia08/ANALISE_VIDEO_15-10.md` + `transcricao/transcricao.txt` — **fora do repositório**. Nenhum código alterado.

## 2026-10-15 — FATIA 08 (Conectar/Provedores): casa nova, tela aprovada e prova rodando de verdade
- **Commits (no repo `agente_window`; sem push):** `f18b0f8` SPEC na PARTE 2B · `47340de` D81–D84 · `b133f1c` D82a · `f87981c` **casa nasce** (contrato + descritores + registro) · `2b371c2` **corte vertical** (servidor + tela + fiação; remoção dos 4 arquivos legados) · `fde5f0f` **bateria E2E + 2 correções reais**. Cada commit com typecheck 0 + testes antes.
- **Decisões do dono implementadas (D81–D84/D82a):** chave em **arquivo local 0600 fora do repo** + `.gitignore` como **segunda tranca** (com teste) · **"olhinho"** revela a chave inteira sob clique (`POST /api/providers/reveal`, `Cache-Control: no-store`) · **arquivo manda, ambiente é reserva** (a tela diz a origem) · **7 nativos + 1 genérico** (D82a: 1 slot, troca de serviço quando quiser).
- **Arquitetura (D68/D69 — 1.º módulo extraído):** `App.tsx` fala com a casa **só pelo barrel**; o plugin do dev server delega as rotas por `rotaPertenceAoModulo` (D71); teste de fronteira LEGO próprio (`frontier.test.ts`, 5 travas).
- **Prova (Playwright contra o app real na 5174 + fixture em `/tmp`):** `e2e/provedores_fatia08.spec.ts` **6/6** (32 s) com um **stub local** de provedor (`validacao_fatia08/stub_provider.cjs`): lista/formulário dos 8 · conexão de verdade (200 + 5 modelos) + buscar modelos + F5 · máscara e olhinho · falhas honestas (401 e endereço inalcançável) · serviço sem catálogo (405 + modelo à mão) · provedor ativo com chip sobrevivendo ao F5.
- **Dois defeitos REAIS achados só porque a validação foi rodando de verdade** (não presumida): (1) **"Salvar provedores" montava a lista nova e enviava a antiga** (`{provedores:{}}`) — nada era gravado; o mesmo defeito no "usar este provedor no chat" perdia a escolha no F5; (2) ao remontar o pacote, o **`nome` do serviço genérico não era copiado do que já estava salvo** → o 2.º salvamento apagava o nome e o servidor recusava. Corrigidos em `fde5f0f`, agora cobertos pela bateria.
- **Unit:** typecheck **0** · `vitest run` → **765✓ / 12✗ / 16 skip (793)**; as 12 falhas são **exatamente** as mesmas pré-existentes; o `pass` subiu 730 → 765 (**+37** da casa **−2** do `src/server/providers.test.ts`, removido com o legado). Casa: **37/37** (registro 6, repositório 13, sonda 13, fronteira 5). O contrato anti-trapaça da suíte E2E `e2eAssertionContract.test.ts` **reprovou** a spec nova na 1.ª passagem (faltava a convenção de 2 espaços) — corrigida, verde.
- **Limitação honesta registrada:** a prova automatizada usa **serviço simulado**; a validação com **provedor real** (chave NVIDIA gratuita) é o **roteiro do dono** (`08` PARTE C). A migração do arquivo v1 do dono será exercitada no primeiro uso real (este sandbox não tem o arquivo dele).
- **E2E completo (regressão):** rodado após o commit para comparar com a régua — resultado no §"Bateria" do `09 §13` (mesmas falhas pré-existentes, +6 novos verdes).
- **Commits (no repo `agente_window`; sem push):** `a69137d` **DEBT-09** (Provedores abre pela Conta na landing) · `62cf055` **DEBT-06** (troca de pasta atômica: Explorer já na landing + terminal na pasta nova) · `9985b9e` **D74 onda 1** (13 E2E mortos em `test.skip` + contrato anti-trapaça aceita quarentena documentada — **D79**). Cada commit com typecheck 0 + testes antes.
- **DEBT-04:** nada a expurgar — busca no código não encontra resquício do visualizador legado (sem `legacy/`; `ProvidersView` é a única via, por `providersSurface`).
- **DEBT-06 — caminho C (escolha do dono):** o terminal **renasce já na pasta nova** em vez de receber `cd` num shell vivo; a decisão fina "cd real × renascer" fica para a **FATIA 12**, contra o code-server (8080). **Achado honesto:** o sintoma **não** se reproduziu no estado anterior sob as condições testadas (troca com sessão+terminal ~250 ms nos dois estados; 6 trocas seguidas 0 falhas; corrida de boot 0 falhas) — fica registrado como limitação, **sem** declarar o estado anterior quebrado. Mecanismo observado: a WS do PTY fecha (1005/1006) e reconecta com `open`/`cwd` novos; os PTYs antigos ficam **órfãos até o idle de 30 min** (anotado no código para a FATIA 12).
- **Evidência Playwright (3 sondas em `validacao_fatia07/` — pasta externa ao repo):** 01 Conta→Provedores na landing (aba `data-tab-type="providers"`, `.providers-view` visível, 0 erros de console); 02 troca de pasta na landing (árvore na hora, sem F5, sem sessão criada); 03 troca com sessão + terminal (**PID novo + `readlink /proc/<pid>/cwd` = pasta nova**). Aviso React no console = **pré-existente** (6 avisos idênticos com/sem as mudanças; origem `explorer-search/index.ts`).
- **Triagem E2E (34 specs):** as "18 falhas" iniciais eram **banco de sessões vazio** — `resetApp` espera `.session-row`. Receita de seed corrigida e documentada em `09 §3.6` (5 sessões, **mesma pasta dentro da raiz do 5174**, espera de ~2,5 s antes de fechar o navegador). Com o seed certo: `sessao_11*`+`sessao_05` = **13✓ / 7 skip / 2✗**; `sessao_08`+`sessao_10` = **3✓ / 6 skip / 2✗**; `sessao_01`+`sessao_09` = **8✓ / 2✗**. **Todas as ✗ foram conferidas no A/B em `e02e486`** (falham idênticas nos dois estados) → **pré-existentes, zero regressão da FATIA 07**. Os `403` de `GET /fs/list` que apareceram no meio eram artefato do seed em `/tmp` (a raiz ativa é a pasta da sessão ativa) — não é bug.
- **Unit:** `vitest run` → **730✓ / 12✗ / 16 skip**; as 12 falhas são pré-existentes (9 P4 do terminal + `iconLabels` + `themeTokens` + `visualStates`, provadas com `git stash`); typecheck **0**.
- **Investigação dos 2 suspeitos da Aux (ordem do dono, opção C):** `sessao_10 T1` e `sessao_05 T2` foram investigados ao vivo (`sonda_05_aux_bar.cjs`) + código + decisões homologadas. **Veredito: expectativa morta, não bug.** Hoje a `.auxiliary-bar` é a **casca do Editor Anexo** (sempre montada, largura 0 px quando recolhida — homologação 5.7 + Regra 10); a coluna "Detalhes" foi **removida de vez** na 5.8-c1 (02/10, D2.50) e `auxiliaryVisible` virou constante `false` (D2.72, limpeza na FATIA 14). "Abrir alterações" abre **aba** "Branch Changes" (E10/R-083); "Abrir navegador" abre **aba** Browser e a casca **não desmonta**. Os dois specs são de **17/09** — anteriores à remoção. **Decisão do dono (D80, "só os 2"): marcados em quarentena `test.skip` com nota** (skips 19 → 21); os 5 restantes **seguem vermelhos** e registrados (dois podem ser problema real: `sessao_09 T5` e `sessao_01 T3`), para decisão na fatia da área (12/13).
- **Pendências registradas:** 5 falhas E2E pré-existentes **fora** da lista §2.4 (`09 §2.6` — dois podem ser problema real: `sessao_09 T5` e `sessao_01 T3`; decisão na fatia da área, 12/13); PTYs órfãos até a FATIA 12; 12 falhas unit pré-existentes; DEBT-06 sem reprodução do sintoma no estado anterior.
- **HOMOLOGAÇÃO (15/10):** o dono homologou a **FATIA 07** ("funcionou perfeitamente") e autorizou o início da **FATIA 08**. SPEC da 08 escrita na **PARTE 2B do `06`** (com decisões propostas D81/D82 aguardando OK); **nenhuma linha de código da 08 antes do OK**.
- **SPEC da FATIA 08 revisada com o dono (mesmo dia, D81–D84):** chave em **arquivo local fora do repo** (0600) + **segunda tranca no `.gitignore`** (com teste) · **"olhinho"** revela a chave sob clique (`no-store`; nunca em log/URL) · **arquivo manda sobre ambiente** (tela mostra a origem) · escopo = **7 nativos + "Compatível com OpenAI"**. Nenhuma linha de código ainda — implementação aguarda o sinal do dono.

## 2026-10-14 — Pacote de handoff: auditoria da porta de entrada e correções (antes de entregar o projeto)
- **Auditoria completa (somente leitura, a pedido do dono):** todos os caminhos e ponteiros citados nos canônicos foram verificados. **Os canônicos estavam consistentes** (9 arquivos, D1–D78, roadmap 07–16 + ENCERRAMENTO, dicionário, referências no lugar). Os defeitos estavam na **porta de entrada** — justamente o que um recém-chegado lê primeiro.
- **Correções feitas:**
  1. **`README.md` da raiz reescrito** — apontava para documentos de endereço antigo (`docs/00_COMECE_AQUI.md`, `24`–`27`) e mostrava números de teste defasados; agora traz o mapa do condomínio, os 9 canônicos corretos, comandos, números atuais, portas e áreas congeladas.
  2. **Caminho truncado corrigido no `04 §2.2`** (tabela do vocabulário, linha "Prédio"): agora aponta para `referencias/vs-code-1.135/01_os_cinco_predios.md`.
  3. **`platform/apps/workbench-v2/README.md` reescrito** — citava pastas inexistentes (`/home/user/projeto_restaurado/…`) e números velhos; agora traz "real × simulado" conferido no código + ponteiros para os canônicos.
  4. **`platform/README.md`**: ponteiro para o antigo `docs/12` corrigido para o arquivo morto (`12-DOCUMENTACAO-VIVA.md`).
  5. **`07`**: sinalizado que `registro_alinhamento/` é pasta **externa ao repositório**.
- **Nenhum código alterado; nenhuma decisão ou regra mudou.** Com isto, o projeto passa no teste "recebe o repositório e continua o desenvolvimento sem explicações adicionais".

## 2026-10-14 — Raspagem Total dos projetos de referência + língua de três lugares (D76–D78)
- **O que foi feito:** a pedido do dono (carta da Meta processada, com ressalvas ajustadas na conversa), foi feita a **Raspagem Total** antes da FATIA 07 — cobrindo **MVP + Condomínio Robusto numa rodada só**. Fontes: **VS Code 1.135.0** (pacote do tag, sem histórico — 50 MB), **OpenClaude** `Twigpine` (commit `fc3be25e`), **Cline** (main `789f79e46d3b`; só os arquivos da tela de Provedores, **sem clonar**) e a lista de **Arquitetura Limpa** (que não existia em nenhum material — foi **criada** na pesquisa). Downloads descartados ao fim; **nenhum código de terceiros guardado**.
- **Onde ficou:** `docs/arquivo_morto/referencias/` — **índice + 12 notas destiladas** (`00_INDICE.md`): 5 do VS Code (5 prédios, Extension Host/IPC, Monaco, terminal/PtyHost, comandos/DI/layout), 4 do OpenClaude (loop/ferramentas, skills, permissões/sessões, provedores "descritor primeiro"), 1 do Cline (tela de Provedores, campo a campo) e 2 de Arquitetura Limpa (lista curada + receita "porta única + fiscal de imports"). Cada nota traz **para qual fatia serve** e a **prova de origem**.
- **Achados que mudam o mapa:** (1) o **Agent Host está no código aberto da 1.135** (`src/vs/platform/agentHost/`, com `AgentHostProcessManager` criado pelo `app.ts`) — a nota dos 5 prédios agora tem fonte primária; (2) na 1.135 o **agente também roda terminal** (`agentHostTerminalService.ts`, `ahpTerminalCommandSource.ts`) — exatamente a fronteira que a **D72** deixou fora do MVP; (3) o padrão "porta única" tem nome de mercado (**barrel file**) e **fiscal automático** (dependency-cruiser) — registrado como candidato do ENCERRAMENTO/Robusto.
- **Decisões registradas (`docs/05`):** **D76** nomes oficiais dos bairros + **língua em três lugares** (dicionário/pastas/cartão por casa) + regra do registro de termos novos; **D77** raspagem única, econômica e descartável + notas no arquivo morto; **D78** documento em dois tempos (obra = 9 canônicos; entrega = pacote enxuto) + **etapa ENCERRAMENTO** separada da FATIA 16.
- **Canônicos atualizados:** `01` (§0.1 — língua de três lugares + apelidos), `04 §2.2` (dicionário detalhado com equivalente técnico + "quem fala com quem" + três lugares + apelidos), `05` (D76–D78), `06` (referências por fatia + etapa ENCERRAMENTO), `03` (estado).
- **Nada de código alterado no projeto.** FATIA 07 continua aguardando a ordem de início.

## 2026-10-14 - 2.ª rodada com a IA colaboradora (Meta): arquitetura "Condomínio", régua 1.135 e recortes do MVP (D68–D75)
- **Decisões registradas (`docs/05`):** **D68** arquitetura oficial **Monolito Modular "Condomínio"** + vocabulário (condomínio/bairro/casa/móvel/corredor/síndico/prefeitura/prédio) · **D69** estrutura `src/bairros/<n>-<nome>/casas/<casa>/…`, migração casa-a-casa ("a casa muda de endereço quando a fatia mexer nela"), endereços congelados, apelidos `@…`, 2 testes automáticos (fronteira + condomínio) · **D70** escolhas estruturais do MVP (caderneta de comandos, mesmo prédio, Titlebar=corredor, Bairro 1 independente) + **Condomínio Robusto** com **DEBT-ROBUST-01..04** (gatilhos e custos) · **D71** régua do VS Code fixada em **1.135** (posterior = refinamento) · **D72** no MVP o agente mexe **só em arquivos** (terminal → FATIA 12) · **D73** a Pesquisa/centro de comando **volta ao lugar** com a troca de pasta como **seletor dentro** (DEBT-11 → FATIA 13) · **D74** faxina de testes em **2 ondas** (skip dos 13 mortos na 07; conserto das 9 falhas na 12) · **D75** fonte única = **canônicos deste repositório** (zips da IA colaboradora = cópias de trabalho); numeração **07–16** oficial.
- **Canônicos atualizados no mesmo dia:** `01` (dicionário curto do condomínio), `02` (régua 1.135), `04 §2.2` (arquitetura oficial + justificativas "Escolha → Por quê → Quando revisitar" + gatilhos de migração + Registro das Casas), `05` (D68–D75), `06` (fatias 12–16 reconstruídas com **função + casa**; donos anotados nos itens dos vídeos; PARTE 4 com a faxina em 2 ondas), `03` (estado), `09` (ondas de teste).
- **Fluxo da rodada:** carta avulsa à IA colaboradora (`/home/user/entrega_ia/CARTA_PARA_IA_COLABORADORA.md`, **fora do repo** — D67) + tabela mestra no chat; retorno da Meta (export lido em `/home/user/uploads/meta_chat_2026-10-14_17-02.md`) analisado; **as decisões dela foram incorporadas por encaixe nos nossos canônicos** — os docs paralelos dela **não** substituem os nossos (D75).
- **Limpeza do workspace (14/10, a pedido do dono):** apagadas as mídias que não são mais usadas — Gravar (vídeo 1, 16,8 MB), Record (vídeo 2, 36 MB), pastas `video_analysis/` e `video_analysis2/` (áudios + frames, 33 MB), produção do podcast (roteiro final e gênero preservados em `registro_alinhamento/`) e o RAR duplicado das skills. Total: **142 MB → 62 MB**. Conteúdo das análises preservado em `registro_alinhamento/2026-10-12_13_analises_de_video_arquivadas.md` *(pasta **fora do repositório**, no espaço de trabalho da IA — quem receber só o repositório não a terá; o essencial está neste histórico e o método no `09 §11`)*.
- **Nenhuma linha de código alterada:** código intocado; aguardando a ordem de início da FATIA 07.

## 2026-10-13 - Reordenação aprovada, referência oficial e registro canônico completo (D64–D67)
- **Decisões registradas (`docs/05`):** **D64** renumeração das fatias ("6.1" → **FATIA 07**; numeração reta até 16; dívidas mantêm o nome) · **D65** **MVP redefinido = FATIAS 07→10** (conectar → responder → agir com permissão) · **D66** **projeto de referência oficial = a "Agents Window" do VS Code** (90/10; régua 8080; material raspado do `arquivo_morto` é fonte de fidelidade; infra do Agent Host não será reproduzida; estratégia: agora compreender, depois clonar o VS Code quando autorizado) · **D67** **kit de contexto para IA colaboradora** (carta avulsa fora do repo + registro das conversas fora do repo; a regra dos 9 documentos segue intacta).
- **Diagnóstico de modularização (pedido do dono):** confirmado que `modules/explorer-search` segue a receita que funciona (contrato + barrel + `frontier.test.ts`; **zero violações** na auditoria) e que o PTY é pacote separado — mas o **`App.tsx` (2.247 linhas)** é a cola central e chat/provedores/editor ainda são pastas por tipo. Diagnóstico + rumo proposto (a deliberar): `04 §2.1`.
- **Pesquisa do "Agent Window" (internet) e do mockup rasgado:** linha do tempo do recurso (1.115 preview → 1.120 Stable → 1.129/1.130 Agent Host + AHP → 1.135/1.136 consolidação) registrada no `02 §1`; o DOM do mockup (`arquivo_morto/pesquisa_bruta/personalizacoes/vscode_agents_mockup_interativo (1).html`) foi inspecionado — barra lateral esquerda = **"Sessões"** (contador, Ctrl+N, Chats, agrupamentos) + **"Personalizações"** (atalhos com contadores); alvo de fidelidade anotado no `06`.
- **Estado real do código verificado (só leitura):** o chat responde **mock** (`App.tsx::handleSend`) — nenhuma IA é chamada; servidor de arquivos **completo** (`/fs/*` com escrita atômica); terminal, providers, git e SCM/diff reais; breadcrumbs puramente visual (D2.23). Tudo registrado no `03`.
- **Documentos canônicos atualizados nesta rodada:** `01` (kit de contexto + estado em uma linha), `02` (referência oficial + roadmap renumerado), `03` (fase ativa FATIA 07, estado real do código, perguntas abertas Q1–Q6), `04` (§2.1 modularização), `05` (D64–D67), `06` (SPEC da FATIA 07 na Parte 2, roadmap 07–16 + conversão de numeração + material raspado + D2.23 na Parte 4), `07` (esta entrada). Commit local (D62).
- **Nada de código alterado.**

## 2026-10-13 - Decisões do usuário: ordem MVP-first (D63) e Trilha de Navegação identificada
- **D63 registrada (`docs/05`):** ordem de trabalho = **(1) DEBT-06** (troca atômica de pasta) → **(2) DEBT-04 + DEBT-09** (destravar Provedores) → **(3) FATIA 09** (Provedores estilo Cline) → **(4) FATIA 10** (Agente Loop / streaming) = **MVP testável**. Os refinamentos da 6.1 (DEBT-07, DEBT-11, DEBT-01, DEBT-05) saem do caminho crítico → proposta **"6.2 — Refinamentos"** (a deliberar). Dependência dura: FATIA 09 exige DEBT-04+DEBT-09 fechadas.
- **"Negócio navegável" identificado pelo usuário:** é a **Trilha de Navegação (breadcrumbs)** do topo do editor. Verificado no código: `Breadcrumbs.tsx` monta os segmentos e **não tem clique/dropdown** — é o débito histórico **D2.23 (4.7-c)**, citado no próprio comentário do componente. Registrado no `06` (itens do vídeo de 13/10).
- **Em aberto:** sequência pós-MVP (voltar às Fatias 07/08 × seguir para a 11) e a forma da DEBT-11. O usuário pediu **mais conversa** antes do papel — a SPEC do primeiro item aguarda ordem.
- Nada de código alterado; documentação + commit local (autorização D62).

## 2026-10-13 - Análise do 2.º vídeo do usuário (8min01s): prioridade MVP e correção da DEBT-03
- Vídeo `Record_2026_10_13_10_46_49_271 - Copia.mp4` (1880×1036, H.264 30fps, AAC, 8min01s) recebido dentro de `.rar` (renomeado e extraído; **o `.rar` foi apagado a pedido do usuário**). Analisado com o método do `docs/09 §11` (transcrição faster-whisper small, pt, prob. 1.00, 46 segmentos; 24 frames periódicos, 9 de cena, 20 dirigidos).
- **O que o vídeo é:** comparação do **code-server em GitHub Codespaces** (a régua) com o nosso na 5174 — Explorer (seções, hover, resize, menu ⋯), Pesquisa, Controle do Código-Fonte, terminal (aparência + comportamentos), Provedores. No fim, o usuário abre a tabela de fatias num preview de Markdown para comentá-la.
- **10 itens novos registrados no `06`** (resize das seções do Explorer, botões de hover, menu ⋯ do Outline, botões da Pesquisa, seção completa do SCM — já com dono na FATIA 08 —, transplante do terminal com Ctrl+C/Ctrl+V e arrastar-arquivo, aba Portas, foco ao clicar, animação do drop e Provedores navegável).
- **Correção registrada:** a DEBT-03 ("painel inferior ausente") estava desatualizada — o painel **existe** no código (`PanelTabs.tsx`, `ViewsPanel.tsx`) e aparece no vídeo; o que falta é verificar a "realidade" das abas. O código manda (regra do `docs/01 §0`).
- **Prioridade declarada pelo usuário:** "quero avançar logo para as próximas fatias, para a gente já colocar os **Provedores** e já fazer funcionar e colocar o **Agente Loop** para a gente já testar" — registrada como **a deliberar** em `docs/03`; se aprovada, exige revisão da ordem da FATIA 6.1 (e nova decisão no `05`).
- **Nada de código alterado.** Documentação + commits locais (autorização D62).

## 2026-10-12 - Habilidade de podcast adotada; Episódio 01 "Estado da Obra" gerado como texto
- Pacote **`skills_podcast 4.0.1 (Greenforged Edition)`** recebido em `.rar` (renomeado e extraído; `inicializador.txt` lido). Conteúdo mantido em `uploads/` — **fora do repositório**.
- **Episódio 01** produzido: *"Onde a obra parou e como fechar a Fatia 6.1"* — 134 falas, 8 segmentos, **50 disfluências**, balanceamento ≤ 20 % em todos os segmentos, ~5.100 palavras, em linguagem simples (regra da casa: termo técnico sempre traduzido). **Áudio dispensado** pelo usuário nesta rodada; `roteiro_podcast.json` fica pronto para geração futura.
- Validação adaptada (agente único; MARCH cego multiagente não é executável aqui): **35/35 afirmações confirmadas** contra os arquivos do repositório — `_resultado_validacao.json`.
- Gênero novo `GENERO_ESTADO_DA_OBRA.md` (8 segmentos) e método registrado em `docs/09 §12`. Artefatos em `/home/user/podcast/` (fora do repo).
- **Autorização nova do usuário (D62):** a IA passa a commitar cada mudança no sandbox para reversibilidade.

## 2026-10-12 - Limpeza de espaço: 194 arquivos de mídia removidos do arquivo_morto (46 MB)
- A pedido do usuário, removidos **194 arquivos** de `docs/arquivo_morto/`: prints das Fatias 04/05 (prints, raspagens `04_17` e `05_01`, auditorias `c1`–`c5.8`), `comparacao-terminal/`, `historico_homologacao/evidencias/`, `referencias_visuais/` e resíduos de `platform-residuos/` (inclusive o arquivo vazio `tsc`).
- Resultado: repositório de **107 MB → 61 MB** (46 MB liberados; 23 pastas que esvaziaram foram removidas). **Nada foi perdido:** os arquivos continuam no **histórico do Git** (restauráveis via `git restore`).
- Ponteiros que ficaram sem destino foram anotados em `docs/03` e `docs/04`. **Commits locais do sandbox criados em 2026-10-12** (`chore(arquivo_morto): remover 194 mídias obsoletas` e `docs: análise do vídeo…`), a partir da autorização registrada em `docs/05` D62. No GitHub os hashes diferem (ver `docs/01 §E`).

## 2026-10-12 - Análise do vídeo do usuário (4min02s): DEBT-11 aberta e método de leitura de vídeo documentado
- Vídeo `Gravar_2026_10_11_20_00_45_554.mp4` (1904×1076, H.264 30fps, AAC, 4min02s) analisado por transcrição + frames: faster-whisper **small** (pt, prob. 1.00, 25 segmentos), 16 frames periódicos (timestamps calibrados por MSE), 4 de cena, 17 dirigidos e folhas de contato. Fala e imagem cruzadas em todos os achados.
- **O vídeo confirma dívidas já registradas:** DEBT-05 (janela de seleção de pasta no clique), DEBT-06 (troca "não atômica" — "tinha que ser atômico, muda na hora"), DEBT-07 (lista de recentes do original, t=97 s), DEBT-09 (Provedores não abre na landing vazia), DEBT-04 (Provedores no visualizador legado) e DEBT-10 (referência Cline: Ollama, URL custom, Plan/Act, contexto, timeout). O **terminal não aparece** na gravação: DEBT-01/02/03 sem evidência nova.
- **Achado novo → `DEBT-11`:** a faixa de caminho + "Usar esta pasta" ocupou o lugar da **pesquisa / centro de comando** no topo; o usuário quer a troca de pasta **integrada dentro da pesquisa** ("era integrar essa função dentro da pesquisa… mas a pesquisa some"). Registrada como **a deliberar** (entra na 6.1 ou vira fatia futura).
- **Também registrados no `06` (não fatiados):** pedido de "raspar o código original", página "Personalizações" do original, histórico de chats na sidebar de Sessões, diferença de chips da Landing e o "botão que abre navegador" ainda **não identificado** (usuário mostrará depois).
- Método de análise de vídeo documentado em `docs/09 §11`, incluindo o **fallback NumPy** para o erro de PyAV (`metadata_errors`) e o cuidado de não confundir o VS Code original com o clone.
- **Nenhum código alterado; nenhum commit.** Registro apenas documental, autorizado pelo usuário. Relatório auxiliar (fora do repo): `/home/user/video_analysis/RELATORIO_ANALISE.md`.

## 2026-10-11 - Transição oficial para Spec-Driven / Stream Coding & Criação da Fatia 6.1
- **Carta Oficial do Usuário:** Recebida e aprovada formalmente. Encerramento definitivo do modo "vibe coding".
- **Adoção do Padrão Spec-Driven:** 40 % de esforço focado em especificação prévia antes de codar; fatias verticais; tolerância zero a dívidas técnicas empurradas com a barriga.
- **Auditoria do Vídeo:** Identificadas 10 dívidas técnicas (DEBT-01 a DEBT-10) consolidadas na Matriz Canônica de Dívidas em `docs/06 - PROXIMAS FASES E DIVIDAS.md`.
- **Criação da FATIA 6.1 — Fechamento de Dívidas Críticas:** Escopo focado nas 4 dívidas bloqueantes (sincronização atômica de workspace, purga do visualizador legado, abertura de Provedores na landing e fix do buffer do terminal). A Fatia 07 não inicia sem homologação da 6.1.
- **Replanejamento do Roadmap (Fatias 6.1 a 14):** Estruturação do roadmap sob a régua 90 % VS Code / 10 % customizado.
- **Canônicos mantidos:** Atualizados os 9 arquivos canônicos sem criação de arquivos extras soltos na raiz.

## 2026-10-11 - Workspace Switcher na Title Bar e sincronia real
- Adicionado campo estilo Command Palette no topo; endpoint FS retorna contrato path/realpath/parent/folders e estados permission/vazio.
- Troca identificada por sessionId persiste sessão simples, recentes e sincroniza Explorer + PTY; Playwright confirmou `/tmp` em `/fs/root`, título e `pwd`, zero page errors.
- Checkpoints: `ace0811` backend, `00eda23` barra superior e `1f531ce` cwd PTY. Relatório não-canônico em `arquivo_morto/relatorio_fatia06_final.md`.

## 2026-10-11 - Correção final 06.4c/Fatia 06 — autocomplete Linux e PWD real
- Criado `GET /api/fs/list?path=`: resolve a pasta no servidor, lista somente subdiretórios reais e os ordena. A landing usa combobox/listbox com debounce; `/` lista a raiz e selecionar `home` permite navegar em seguida por `/home/`.
- A confirmação continua passando por `realpath` + diretório; o `workspacePath` confirmado chega à sessão e ao terminal pelo wiring existente. TerminalPanel, xterm e PTY permaneceram sem alterações.
- Picker Windows passou a expor explicitamente `CommonOpenFileDialog` com `IsFolderPicker=true`, implementado sobre `IFileOpenDialog/FOS_PICKFOLDERS` e PowerShell STA; não há `FolderBrowserDialog`.
- Playwright real no Debian: navegou `/` → `/home/` → `/home/user/`, criou sessão, executou `pwd` no xterm e encontrou `/home/user`; abriu Conta > Provedores, encontrou 3 cards e zero page errors.
- Gates: typecheck 0; SessionLanding 11/11; App 46 pass/13 skip; workspace 7/7; providers 2/2.

## 2026-10-11 - FATIA 06 consolidada (06.4a–06.5), correções Windows/Linux
- Substituído `FolderBrowserDialog` pelo `IFileOpenDialog` moderno com `FOS_PICKFOLDERS`, ainda via `powershell.exe -STA`; `TerminalPanel.tsx`, xterm e PTY não foram editados.
- Linux ganhou entrada manual de pasta na landing, validada no servidor por `realpath` + diretório, sem bloquear a criação quando o picker nativo não existe.
- Provedores foi confirmado como fluxo independente e multiplataforma: menu da conta > aba no editor, GET/PUT reais, gravação atômica em `~/.agente_window/providers.json`, env vars sem segredo persistido e Ollama configurável.
- Comparação com `microsoft/vscode main` identificou como dívida de fidelidade para a Fatia 12 o picker unificado interno com busca/grupos/remoção de recentes e opção Chat/sem workspace das versões posteriores; não substituir a decisão atual de picker de pasta.
- Gates locais finais: typecheck 0; WorkspaceSwitcher 3/3; SessionLanding 11/11; App 46 pass/13 skip; providers 2/2; workspaces 7/7. API real no Debian comprovou os contratos entregues; após uma tentativa bloqueada por `libnspr4.so`, o Playwright Linux real passou para `/`, `/mnt/` vazia e `/tmp`, com Explorer, título e `pwd` sincronizados e zero `pageerror`.

## 2026-10-10 - FATIA 06.4c implementada localmente
- Menu da conta ganhou “Provedores”, abrindo uma aba na área principal sem alterar a Activity Bar nem o chassi da Fatia 05.
- Tela com cards OpenAI, Gemini e Ollama local; GET/PUT `/api/providers` leem e gravam atomicamente `~/.agente_window/providers.json`. OpenAI/Gemini usam somente variáveis de ambiente, exibem status mascarado e nunca persistem `apiKey`; Ollama aceita URL HTTP(S).
- Sem chamada real, teste de conexão ou uso no chat; esses itens continuam nas Fatias 08/09/13. Typecheck verde; testes focados do domínio de configuração 2/2.
- Próximo gate: homologação da 06.4c no Windows real 5174.

## 2026-10-10 - FATIA 06.4b homologada no Windows real 5174
- Usuário homologou Empty State 768 px centralizado, `autoFocus`, realce `focus-within` com token e transição ao histórico após o primeiro envio.
- Gates informados: typecheck 0; `SessionLanding.test.tsx` 11/11; `App.test.tsx` 44 pass / 1 falha P4 preexistente / 13 skip; `git diff --check` apenas LF/CRLF; 9 canônicos consistentes.

## 2026-10-10 - FATIA 06.4b implementada localmente
- Reutilizado `SessionLanding.tsx` no Empty State já centralizado com `max-width: 768px`; composer ganhou foco inicial e borda de foco por token do VS Code.
- O teste de integração agora comprova a transição: o primeiro envio desmonta a região “Nova sessão”, cria a sessão e exibe a mensagem inicial no histórico flexível.
- Gates: typecheck verde; `SessionLanding.test.tsx` 11/11; teste focado de transição em `App.test.tsx` 1/1. Uma execução ampla de `App.test.tsx` também expôs uma falha intermitente preexistente no cancelamento entre nested chats; a asserção nova foi corrigida e passou isoladamente.
- Próximo gate: homologação da 06.4b no Windows real 5174; 06.4c não iniciada.

## 2026-10-10 - FATIA 06.4a homologada com ressalvas no Windows
- Usuário homologou a 06.4a: vídeo comprovou itens 1, 3, 4 e 5 do roteiro (`Downloads`, `Imagens`, `Desktop`, PWD direto, Explorer acompanhando a troca e F5 restaurando). Itens 2, 6 e 7 não foram gravados e foram aceitos com base nos testes locais.
- Duas dívidas visuais registradas: seletor atual pequeno e restrito a pastas → Fatia 12; texto/apresentação da landing deve ser alinhado ao original → Fatia 12.
- **06.4b liberada** como próximo passo. Nenhum código foi alterado neste registro.

## 2026-10-10 - Coerência canônica de estado, roadmap e homologação
- Alinhados `01`–`09` ao estado real da Fatia 06: 06.4a aguarda homologação Windows e bloqueia o início da 06.4b. O roteiro humano está no `08`; estado, roadmap e decisões pendentes ficam no `03` e `06`.
- D39–D55 saíram do arquivo de decisões fechadas e passaram a “Decisões a deliberar” em `06 §2.3`. A Fatia 13 permanece proposta até deliberação D55. Especificação de layout e inventário de gaps continuam em `pesquisa_bruta/`.
- Skills/Instruções e caminhos foram verificados no `microsoft/vscode main` commit `cc3fec8`; o comportamento no VS Code 1.135 **não foi confirmado**. Pastas de pesquisa 07–10 foram marcadas como numeração antiga.

## 2026-10-09 - Auditoria documental e referência bruta de Personalizações
- Recebido e preservado em `docs/arquivo_morto/pesquisa_bruta/personalizacoes/` o mockup `vscode_agents_mockup_interativo (1).html` como ideia estrutural do usuário, sem tratá-lo como prova do VS Code original.
- Corrigidas divergências entre a numeração antiga e a tabela oficial 06–12: removidos do estado atual o bloco obsoleto 06.3–06.6 e a ordem de criar `SESSION_PICKER.md`; Command Menu + Theme, Hardening e Release foram absorvidos pela Fatia 12, e Browser Runtime IA/CDP pela Fatia 09. Detalhes e mapeamento ficam no `06 §2.1`.
- Naquele momento, Skills e Instruções no VS Code 1.135 ficaram **não verificadas**. A auditoria posterior confirmou caminhos no `microsoft/vscode main` commit `cc3fec8`, mas o comportamento no 1.135 continua não confirmado; as propostas resultantes estão no `06`, não no arquivo de decisões fechadas.

## 2026-10-07 - FATIA 06.4a — correção de rota para workspace simples
- Fluxo padrão passou a aceitar qualquer diretório com ou sem Git; `useWorktree=false`, sem branch/cópia, `worktree_path=NULL`, terminal direto e recentes em `~/.agente_window/recent-workspaces.json`.
- Migração automática remove `NOT NULL` de `worktree_path`; exclusão sem worktree remove apenas persistência. `useWorktree=true` sem Git retorna HTTP 400 `worktree_requires_git`; implementação 06.2/06.3 foi preservada para a Fatia 11.
- D38 autorizou alteração aditiva mínima no servidor FS: `POST /fs/workspace { path }` valida `realpath` e diretório, troca a raiz e recarrega Explorer/Search/SCM por sessão sem alterar componentes visuais.
- Documentação reorganizou Fatias 07–12 sem implementar escopo futuro; referência de worktree arquivada em `docs/arquivo_morto/fatia-06-worktree/`.
- Gates locais: typecheck 0; alvo 71 pass; suíte 722 pass + 9 falhas antigas de TerminalPanel; Playwright terminal 3/3; loop 5174 comprovou pastas Git/não-Git, PWD, Explorer, troca, F5, SQLite, exclusão e ausência de worktrees/branches.

## 2026-10-06 - FATIAS 06.1 e 06.2 homologadas no Windows real
- **06.1 homologada pelo usuário no Windows real, porta 5174:** persistência SQLite + JSONL e restauração após F5 comprovadas; commits `c9e1f0c` e reparo de respostas transitórias `9ba48db`.
- **06.2 homologada pelo usuário no Windows real, porta 5174, por vídeo 12:06:** commit `f1afebd`; `+` abriu a landing sem divisão; duas sessões exibiram `pwd` em worktrees distintos; a troca pelo picker alterou automaticamente o cwd do terminal; F5 restaurou worktrees e sessões.
- **06.3 implementada localmente e aguardando homologação Windows:** inspeção confirmou Vite puro, sem Tauri; decisão registrada em `docs/04`: `powershell.exe -STA` + `System.Windows.Forms.FolderBrowserDialog`, sem `FileSystemDirectoryHandle`.
- Acrescentados validação server-side da raiz Git, criação a partir de outros repositórios, origem persistida separada do worktree e exclusão protegida/idempotente. Worktree sujo retorna 409, permanece íntegro e exige confirmação explícita para force.
- Loop 5174 com repo-a/repo-b: PWD limpo e distinto, troca por sessão, F5, exclusão limpa e suja, SQLite/branches/diretórios zerados no fim. Gates: typecheck 0; backend 14/14; UI 11/11; App 45 pass; suíte 721 pass + 9 falhas antigas do terminal; Playwright terminal 3/3.
- `worktree_path` persistido no SQLite; terminal ligado pela prop pública `workspace={activeSession.worktreePath ?? activeSession.workspace}` e remontado na troca de sessão para aplicar o novo cwd.
- Landing sem divisão de cor, seletor de outros repositórios desabilitado até 06.3 e inspeção visual 1400×900 concluída.
- Validação local: typecheck verde; App 45/45 executados; worktrees 3/3; suíte Vitest 704 pass / 9 falhas preexistentes de `TerminalPanel.test.tsx` / 16 skip; Playwright terminal real 3/3; SQLite, `git worktree list`, diretórios, `pwd`, troca de sessão e F5 comprovados.

## 2026-10-05 - Arquivamento da Pesquisa Bruta OpenClaude em fatia-06-chat/ e Limpeza (Antigravity)
- Raspagem profunda do repositório `openclaude` em `C:\Users\Usuario\Desktop\ARENA\a\openclaude\` (TypeScript/Bun).
- Todo o conteúdo de pesquisa foi arquivado em `docs/arquivo_morto/pesquisa_bruta/fatia-06-chat/`:
  - `PERSISTENCIA_OPENCLAUDE.md`, `PERSISTENCIA_OPENCODE.md`, `WORKTREE_OPENCLAUDE.md`, `PERMISSOES.md`, `ERRO_HANDLING.md`, `RESET_SESSAO.md`, `WORKSPACE_VAZIO.md`, `GUI_PROVEDORES_CLONE.md`, `PROVIDERS_EXEMPLO.json`.
  - O índice geral foi integrado ao `README.md` da pasta de pesquisa com links relativos.
  - Pasta temporária `docs_atualizada/` na raiz apagada (zero arquivos soltos fora do padrão).
- Regra dos 9 arquivos oficiais mantida rigorosamente.
- `04 - ARQUITETURA E REGRAS DURAS.md`: documentada compatibilidade nativa de stack TypeScript/Bun do OpenClaude com o workbench React+Vite+TS (D30).
- `05 - DECISOES.md`: consolidadas decisões D30–D35 (persistência híbrida SQLite+JSONL, worktree git + symlink + pty switch, permissões Allow/Deny/Allow-session + doomLoop, sem Clear Chat, providers.json estilo Cline, workspace vazio 768px + untitled auto).
- `PERMISSOES.md` atualizado com o CSS e HTML exatos do card `.perm-card` de `chatRenderer.js` para replicação pela Arena na Fatia 08.
- **Status:** Fatia 06 pausada aguardando autorização para início de código.



## 2026-10-04 - Alinhamento da Fatia 6 com a máquina real (VS Code 1.135.0)
- Recalibração da documentação da Fatia 6 (`docs/arquivo_morto/pesquisa_bruta/fatia-06-chat/`):
  - Referência oficial travada no **VS Code 1.135.0 (perfil Janela Agentes no Windows 11)**, eliminando referências obsoletas a 1.140.0.
  - Zonas sagradas travadas: chassi direito (`Side Bar` 274px, `Activity Bar` 48px, Explorer, Busca, Git) e `TerminalPanel` (PTY real inferior) são **INTOCÁVEIS** (zero linhas alteradas). Removida qualquer menção a colunas paralelas de "Alterações".
  - Regra do Empty State centralizado (768px): tela vazia centralizada; ao enviar mensagem ou selecionar sessão, transita automaticamente para histórico flex com input ancorado no rodapé.
  - Planejamento de remoção de mocks em `src/data.ts` (`initialSessions`, `setupMessages`, etc.) para conexão com o serviço real de sessões.
- Atualizados `docs/03 - ESTADO ATUAL.md` e `docs/05 - DECISOES.md` (D26–D29).

## 2026-10-03 - Documentação reorganizada: Engenharia de Contexto HÍBRIDA (9 arquivos em `docs/`)
- Decisão do dono (conversa Meta + Arena): manter o ganho da migração (um lugar só para cada coisa) mas voltar para **pasta única `docs/` numerada**, por causa do fluxo por voz com várias IAs. Mapeamento completo e motivo no `01 §0–§2`.
- Raiz: só `AGENTS.md` de 1 linha. Removidos da raiz (conteúdo absorvido): `PROJECT-STATE.md`→`03`, `DECISIONS.md`→`05`, `CHANGELOG.md`→`07`, `CLAUDE.md`, `.cursorrules`; pastas `memory-bank/` e `context/` → `docs/arquivo_morto/`.
- Tudo movido com `git mv` (histórico preservado); nenhum arquivo apagado; `platform/` sem código tocado.

## 2026-10-02 - Pausa para verificação de arquitetura + Teste de capacidade Arena

**Status: PROJETO PAUSADO**

**Teste de capacidade Arena concluído** (resultados relatados pelo usuário a partir de sessões próprias; não reproduzidos neste repositório):

- OpenVSCode Server 1.109.5: compila fácil (sem auth, sem yarn, sem proxy), roda na 8080, 200 OK, serve filesystem real. Serve como régua para comparação byte-a-byte.
- VS Code oficial Microsoft 1.140.0 serve-web: compila mas serve sem Agente Window dedicada. A Agente dedicada só existe em: VS Code Desktop 1.120+ com `--agents` ou insiders.vscode.dev/agents + tunnel (exige login GitHub). Testado com Agente fake: extensão aparece mas não tem barra lateral dedicada no web, só no Desktop.
- Limitação Arena: workspace 128 MB / 10 000 arquivos — runtime deve ficar em `~/.local`.
- Fix necessário: proxy para corrigir `X-Frame-Options: SAMEORIGIN`, que deixa tela cinza no Preview da Arena. Usar node proxy 8081 → 8080 reescrevendo o header para `ALLOWALL`.
- Conclusão: Agente Window dedicada hoje SÓ no Desktop/tunnel. Web (serve-web) não tem ainda.

**Próximo passo:** iniciar novo chat limpo com docs em Context Engineering + zip do projeto para raspagem da Fatia 6 (agrupamento de chats por pasta, empty state 768 px, sync com Explorer, badge "N conversas").

## 2026-10-02 - Migração da documentação para Context Engineering (Etapas 2 e 3) — CONCLUÍDA

- **Etapa 2 `aa1167e` — archive não-destrutivo:** criado `docs/arquivo_morto/` (README explica cada item). Movidos: `FATIA-05_LAYOUT_BYTE_A_BYTE/`, `docs/00_COMO_LER`, `12-DOCUMENTACAO-VIVA`, `14`, `15`, histórico do terminal (`ANALISE_…`, `CORRECAO_…`, `comparacao-terminal/`, `historico_migracao_temporaria/`), resíduos `platform/apps/workbench-v2/tsc` (vazio) e `test-results-debug/` (versionado por engano). **Não movidos (decisão do usuário):** 13 E2E mortos + 9 unitários `TerminalPanel.test.tsx` — listados em `docs/28 §2` como INTOCÁVEIS (docs/18). `shot.tmp.mjs` não existia; `legacy/` já não existe.
- **Etapa 3 `25b3a3b` — docs/ enxuto:** `docs/` passou de **373 → 6 arquivos** (`00` ponteiro para `AGENTS.md`, `07`, `08`, `26`, `27`, `28`). Arquivados `01, 02, 03A, 06, 09, 10, 11 (Kanban), 25, CHECKLIST, README`; `engenharia_reversa/01–10 + FATIA-04_VIDEO_COMPLETO` e `referencias_visuais/` → `docs/arquivo_morto/engenharia_reversa/`; `16`, `17`, `historico_homologacao/` → `docs/arquivo_morto/`. Links antigos (`docs/24`, `docs/18`, `docs/12`, `docs/11`, `engenharia_reversa/FATIA-05_LAYOUT`) reescritos em `26`, `27`, `28`; nota de migração em `07`, `08`.
- **Validação:** typecheck 0 · `sessao_15_activity_bar` 21/21 ×2 na 5175 (1ª rodada abortou na partida fria do Vite — não é regressão) · `platform/` com 0 linhas de código tocadas · 374 arquivos preservados em `memory-bank/ + context/` (nada apagado).

## 2026-10-02 - Migração da documentação para Context Engineering (Etapa 1)

- Criados na raiz: `AGENTS.md` (canônico), `CLAUDE.md` (`@AGENTS.md`), `.cursorrules`, `docs/03 - ESTADO ATUAL.md`, `docs/05 - DECISOES.md` (D1–D25 + A0.1/A0.6/A0.7 + O13/O14), este `docs/07 - HISTORICO.md`.
- Criadas `memory-bank/{context,planning,architecture}/` e `context/raw/`; movidos (git mv, histórico preservado): `FATIA-05_LAYOUT/` completa e `04_17` + `raspagem_04_17` → `docs/arquivo_morto/engenharia_reversa/`; `05_BACKLOG_MESTRE`, `24_PLANO_FATIA-05` → `memory-bank/planning/`; `03`, `04`, `13`, `18` → `docs/arquivo_morto/`.
- Divergências encontradas (código/repo manda): `docs/` tinha **373 arquivos** (não 172); `legacy/` **já não existe** no repo (removida pelo usuário); `docs/24` tem D1–**D25** (confirmado).

## 2026-10-02 - FATIA-05 100 % homologada no Windows
- `e93031d` docs v1.3 (5.8 "misto") · `d0c2a8d` 5.8-c1 coluna "Detalhes" removida de vez · `4ee0ed8` 5.8-c3 16 tokens sem fallback adicionados · `2dc832a`/`c2dc674` docs de fechamento.
- Maximizado `[lista 300][EDITOR 767][Side Bar 274][AB 48]` (D6 v1.2); T39; bateria §9 ×2 verde.

## 2026-10-01 - 5.7 editor fino default + maximizar/restaurar (`9a11319`, fixes `a9a73f4`/`0a8ce9a`/`d0a2f81`); homologada por vídeo 08:37:34 em 2026-10-02.
## 2026-09-30 - 5.4 `7bd528b` · 5.5 `1f1ed79`+`4e10381` · 5.6 `7d05c7d` (A0.1, A0.6, A0.7).
## 2026-09-29/30 - Gate 0 aprovado · 5.1 `3fcc913`/`fd05507`/`1e9978f` · 5.2 `22a1523` · 5.3 `2bd6cc3`.


## 2026-10-29 — Correção F5-B: Agir sem pré-verificação obrigatória (D122)

- O dono substituiu a barreira `verified`/canary: modelos habilitados, inclusive com capability desconhecida, são enviados diretamente com ferramentas nativas no pedido normal.
- Resposta textual sem chamada de ferramenta passa como conclusão válida. Rejeição upstream real é erro HTTP legível com detalhe sanitizado; sem persistir incompatibilidade, bloquear tentativas futuras, fallback ou troca silenciosa.
- Removidos interface/cliente/rota/serviço/persistência exclusivos do canary e o status de capability no catálogo/alvo. Campo legado em arquivo v4 é tolerado/ignorado e deixará de ser escrito em salvamentos normais.
- Preservados Auto/par explícito, seletor, validação de habilitação, modos, permissões e separação read-only; endereço/porta inalterados. Nenhuma arquitetura de Fatia 13 foi reaberta e nenhuma homologação foi declarada.
- Implementação local na branch `main`, base `40fdac6`, commit funcional `9f5cde4`, sem remote/push. Typecheck e lint focal passaram; testes focados 119/1 skip; global 1001 pass/12 fail/27 skip em 126 arquivos. Falhas globais permanecem nos quatro arquivos históricos, nenhum alterado; detalhes em `03`/`09`. Sem credenciais/provedor real ou homologação.

## 2026-10-29 — D123: abertura resiliente do painel Provedores, sem atribuição indevida a D122

- Diff de D122 comparado com seu pai: remoção do canary não alterou `GET /api/providers`, `lerArquivo` nem o fluxo de ACL; portanto não foi encontrada regressão causal introduzida por D122. Evidência anterior de catálogo HTTP em 5.295 ms é compatível com custo ACL, mas não prova a causa da intermitência inteira. Windows ainda não reproduzido nesta sessão.
- A UI agora abre mostrando valores locais padrão imediatamente, hidrata as configurações persistidas em paralelo e diferencia status, erro e timeout de 10 s; oferece retry e não permite salvar, revelar chave, testar conexão, buscar modelos ou definir ativo enquanto a leitura não terminou. Após erro, o formulário permanece visível, sem loader infinito.
- GET continua exclusivamente local; não dispara chamada de modelo, descoberta, teste de conexão ou validação de tool calling. Os v4 existentes continuam lidos sem reescrita; teste preserva ativo, chave, modelo habilitado e parâmetros.
- No caminho Windows, ACL de arquivo principal, `.bak-*` e `.tmp-*` continua protegida contra links e verificada, mas o conjunto é reaplicado/validado com uma invocação PowerShell em lote, não uma invocação sequencial por arquivo. Dados e permissões não foram relaxados.
- Testes Linux focados: UI/repo/rotas, **23 passaram, 1 skip (ACL Windows)**; `npm run typecheck` e ESLint focal passaram. Nenhum teste Windows real, rede de provedor, credencial real ou homologação. Sem alterar endereço/porta, modos/permissões, Auto/seleção explícita, arquitetura Fatia 13 ou homologação. Código/testes no commit local `6c42b24`; documentação registrada separadamente em `main`; árvore limpa, sem remote/push.

## 2026-10-29 — D124: correção do falso negativo na validação da ACL Windows

- Investigação do bloqueio após D123 isolou a diferença: a rotina idempotente passou a exigir `GetOwner(...) == SID atual` além da DACL privada. Um arquivo legado com herança desabilitada e uma única ACE explícita Allow/FullControl para a conta atual era marcado inválido só por ter outro owner; o fluxo tentava alterar o owner e podia falhar sem privilégio de conta padrão. Isso é um erro de validação, não evidência de que a DACL estava aberta. D122 não mudou o código ACL.
- A validação agora decide pela DACL (herança protegida, uma ACE atual, Allow, FullControl e não herdada), sem exigir propriedade do arquivo. A regra continua fail-closed; DACLs realmente diferentes continuam no caminho de reparo/verificação. A mensagem separa falha de inspeção (não conclui que ACL esteja desprotegida), reparo e validação pós-reparo; não inclui chave ou conteúdo.
- Teste Windows temporário e fictício cobre DACL válida com owner diferente, verificando leitura da chave de fixture, bytes do arquivo e owner inalterados. Pula somente quando o runner não tem privilégio para atribuir o owner de fixture. O teste existente cobre gravação/reparo de arquivo preexistente com herança e backups.
- Linux: Vitest focado 3 arquivos, **23 passaram/2 skips Windows**; typecheck e ESLint focal passaram. Windows/PowerShell não existe neste runner; a correção real da máquina do dono ainda requer confirmar após o commit. Nenhuma chave real, host/porta, canary, seleção Auto/explícita, permissões ou modos alterados; código/testes commit local `80425d0`, documentação local separada; sem push ou homologação da Fatia 13.

## 2026-10-29 — D125: remoção da ACL obrigatória no armazenamento dos provedores

- Por decisão do dono, removidos do runtime `providersRepo` o script PowerShell e toda inspeção/reparo/normalização ACL/owner; o GET não varre mais arquivo principal, `.bak-*` e `.tmp-*` para ACL. Leitura usa o acesso normal da conta do SO; leitura/gravação em Windows não dependem de ACL privada específica. Arquivos existentes não são tocados em leitura. POSIX conserva modo 0600 em novas gravações; backups/temporários são exclusivos e publicação continua por rename atômico.
- Configuração permanece em `~/.agente_window/providers.json`, fora do repositório. A resposta GET continua mascarada, chave inteira só pela rota reveal explícita; mensagens de erro não incluem conteúdo. Fronteiras locais/Host-Origin do servidor, seleção/modos/permissões e carregamento imediato com timeout/retry preservados.
- Teste Windows que exigia/alterava DACL foi substituído por teste temporário de ler/salvar v4 com chave fictícia através das permissões normais do SO, checando backup, chave preservada e modelo; novo teste de leitura inválida assegura erro de filesystem sem repetir conteúdo da chave.
- Linux: Vitest focal **24 passaram/1 skip Windows**, typecheck, ESLint focal e diff-check passaram. Nenhuma configuração ou credencial real acessada. PowerShell não disponível para execução Windows local; nenhuma alegação de homologação. D122 permanece: sem canary, sem `verified`; sem mudança de endpoint/porta e sem push. Código/testes no commit local `bf79a3f`; documentação em commit local separado; Fatia 13 não declarada homologada.

## 2026-11-20 — C-3b: apresentação e respostas multimodais persistentes

- **Interface:** imagem/áudio/vídeo aparecem na conversa com card único (`ArtifactCard`); a decisão do que desenhar vem da **modalidade publicada pelo servidor**, nunca da extensão do nome. `falso.png` que é HTML continua arquivo com download. PDF/Office/ZIP/EXE/HTML/SVG/XML e desconhecido nunca viram visualizador ativo (a rota responde 415 `preview_unsupported` e o download permanece).
- **Leitura de mídia:** `GET|HEAD /api/sessions/:sid/chats/:cid/attachments/:artifactId/media` com `Range`/`HEAD`/`416`, `Accept-Ranges: bytes`, `nosniff`, `private, no-store`, `Content-Disposition: inline`, mesmo resolver de dono/contenção/integridade da C-3a. O vídeo **não** é baixado inteiro em Blob.
- **Ordem e persistência:** envelope MM-0 opcional com `partes` ordenadas; `projetarMensagemPersistida` o preserva (só IDs, ordem e modalidade — nunca bytes/URL/path). Mensagem só de artefatos é válida. Mensagens legadas da C-3a continuam idênticas: o caminho novo só é usado quando o envelope é válido.
- **Porta interna de saída:** `publicarArtefatoGerenciado` grava em `getAppDir()/artifacts/<sid>/<cid>/<artifactId>/<nomeSeguro>`, reusando writer/ledger/quota/journal/limpeza da C-3a. Nenhuma rota pública aceita path, URL ou run alegado pelo navegador.
- **Defeito real corrigido pelo E2E:** replay de uma transferência já publicada respondia `409 upload_already_finalized`. O cliente que perde o ACK reenvia o corpo; agora o servidor confere SHA-256 e tamanho — idêntico devolve **o mesmo recibo**, divergente é `409 upload_payload_conflict` (R09).
- **Prova:** 12 jornadas Playwright na porta 5216 com **decodificação real** (`naturalWidth=8`, WAV `duration≈0.5` com `currentTime` avançando, WebM `videoWidth=64` com seek e `Range`), 112 asserções novas de unidade, e o produtor de teste injetado na porta real de servidor via `vite.config.ts` (recusa em produção, inalcançável por rota). Gate foco 426/0/0; ampla sem nenhuma falha ou skip novo. **Homologação humana pendente** — esta fatia não se declara homologada.
- **Não executado:** Windows. Nenhuma interpretação/geração por IA foi conectada.

## 2026-11-13 — U-1: um único modal de configurações

Implementadas as dez exigências da U-1 sobre a base `24d686a`: uma porta de entrada
para Configurações/Provedores/Personalizações, menu de 13 categorias em 3 grupos,
painéis hospedados com rascunho próprio, confirmação de descarte com escrita em voo
bloqueando o fechamento, tradução das abas legadas e do `aiCustomizations` antes de
montar, foco devolvido ao acionador e categorias futuras sem ação fictícia.

O App **não** recebeu um gerenciador paralelo: o wiring vive em
`src/shell/useConfiguracoesUnificadas.ts`, a composição dos painéis em
`src/shell/usePaineisConfiguracoes.tsx` e a montagem em
`src/shell/ConfiguracoesUnificadasHost.tsx`; `App.tsx` terminou com 2885 linhas
(teto do C-2: 2889).

Provas: `u1ConfiguracoesShell` (22), `u1ConfiguracoesPaineis` (17),
`e2e/u1_configuracoes_unificadas.spec.ts` (7), comparação nominal com a baseline
sem nenhuma falha nova. **Entrega para revisão e homologação do proprietário —
sem merge e sem iniciar a próxima fatia.**

## 2026-11-13 — U-1, revisão da reentrega (6 ajustes)

A revisão independente passou as 7 jornadas no Windows mas reproduziu perda de
rascunho fora dos cenários cobertos, e o proprietário encontrou layouts quebrados.
Sobre `0fb29d0`, seis contratos foram acrescentados, cada um com jornada E2E própria:

1. **Tamanho do modal lembrado** — primeira abertura expandida, depois o último modo,
   inclusive após F5 (`persistenciaModoModal.ts`; U1-E08).
2. **Layout de todos os painéis medido no DOM** — Salvar e Fechar dentro da caixa,
   sem corte nem sobreposição, em 1400×900/1024×700/800×600 × claro/escuro ×
   expandido/restaurado: **180 cenários, 0 problemas**; cores 100% por token (o texto
   de Geral ficava invisível no tema claro) (`U1-E09`, `28-layout-final`).
3. **Desativar/reativar provedor** preserva nome, endereço, modelos e chave; sai do
   catálogo/Auto; a conversa existente mostra "Indisponível"; reativar é um clique
   (`U1-E10`, `ChatInput.tsx`).
4. **Fechar olha todos os painéis**, inclusive os ocultos, e salvamento em voo manda
   aguardar (`decidirFechamentoDePaineis`, `algumPainelSalvando`; `U1-E11`).
5. **Ver ≠ editar** — o reveal não suja o formulário, não volta no PUT e é descartado
   quando a resposta chega atrasada (`U1-E12`).
6. **Abas antigas** saneadas no boot sem roubar a aba ativa; a aba `file` volta sem
   conteúdo/`isRealFile` (`U1-E13`).

Provas desta rodada: E2E U-1 **13/13** (5218), foco **227/0/13**, ampla
**2284 aprovadas / as mesmas 3 falhas da base / 33 skips**, nominais
`provedores_fatia08` 6/6, `c1` 6/6, `c2` 17/17, `c3b` 12/12, `tsc` 0, lint igual à
base, `App.tsx` em **2887** linhas. **Entrega para revisão/homologação — sem merge.**
A correção da exclusão de chats permanece **depois** da U-1.
