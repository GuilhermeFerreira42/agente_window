## 24/12/2026 — Exclusão R1–R7 no Windows e runtime com integridade baixa

**Revisão exercitada** — e514c74542ad9b09845d7c11b6a6f750eca2839d, sobre 47c4c74 e fa9bdaa. O produto foi executado numa cópia local de e514c74 em Desktop/arena/teste-exclusao-execucao. O checkout arena permaneceu limpo durante a investigação.

### Causa reproduzida

No runtime Node 26.13.0 situado em platform/.runtime, uma tentativa transacional de INSERT no banco original retornou SQLITE_READONLY. A criação de um arquivo de verificação no perfil retornou EPERM. O arquivo do banco não estava marcado como somente leitura. A leitura de icacls e whoami /groups mostrou rótulo obrigatório baixo herdado pelo executável e processo com integridade baixa. Abrir o inicializador pelo Explorador também falhou, conforme resultado enviado pelo proprietário.

A mesma versão oficial foi instalada em %LOCALAPPDATA%/AgenteWindow/runtime/node-v26.13.0-win-x64. O ZIP foi obtido de https://nodejs.org/dist/v26.13.0/ e seu SHA-256 conferido com SHASUMS256.txt da mesma distribuição. A instalação sem o rótulo baixo passou na verificação do perfil. Uma inserção real de verificação em session_deletions foi revertida por ROLLBACK. Nenhum ajuste de ACL ou de proteção do Windows foi realizado.

### Execução reproduzível

Se o runtime herdou o rótulo baixo da árvore, prepare a distribuição oficial exata em uma pasta normal de aplicativos do usuário, conferindo o checksum como no inicializador oficial. Não reduzir a proteção do perfil, não apagar o banco e não substituir por outra versão do Node.

Com a distribuição verificada e dependências preparadas pelo lockfile, em PowerShell, a partir da raiz do produto

```powershell
$node = "$env:LOCALAPPDATA/AgenteWindow/runtime/node-v26.13.0-win-x64/node.exe"
& $node ./platform/scripts/check-profile-write.mjs
if ($LASTEXITCODE -ne 0) { throw 'Perfil sem acesso de gravação' }
Set-Location ./platform/apps/workbench-v2
& $node ../../node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5174 --strictPort
```

O helper check-profile-write.mjs verifica criação/remoção de um arquivo próprio e uma transação de escrita sem alteração de registros no SQLite existente. Falha impede a abertura de uma instância enganosa com perfil sem escrita. O helper não executa migrações nem exclusões de conversas.

Inicializador local usado na homologação — Desktop/arena/Iniciar Agente Window - exclusao.cmd. Instância na porta 5174, loopback, perfil padrão. Versões anteriores nas portas 5174/5175 foram encerradas.

### Resultados e limites

- Executados localmente no Windows em e514c74 — preparacaoDelecao.test.ts 8/8 e deletions.test.ts 23/23, total 31/31. Perfis e temporários de teste isolados.
- Typecheck local repetido com tsc -b --force terminou sem erros. Os 31 testes foram repetidos com o runtime oficial instalado em LocalAppData, novamente 31/31. Log externo em Desktop/arena/teste-exclusao-verificacao/testes-r1-r7.log.
- Interface HTTP 200. Gravação no perfil original confirmada com rollback. Aceite humano da exclusão registrada em 08.
- Bateria geral e verificador completo da S12 não foram reexecutados nesta entrega. Relatos anteriores da Arena não são uma nova execução local.
- A tentativa de exclusão na cópia sob o runtime antigo ficou pendente de comprovação da movimentação à Lixeira. Posteriormente, uma tentativa combinada de iniciar e excluir na cópia foi bloqueada pela revisão automática do ambiente sem motivo detalhado. O agente não confirmou o destino físico na Lixeira do chat real.
- Cópias consistentes de diagnóstico foram criadas fora dos repositórios Git, em Desktop/arena/diagnostico-exclusao-temporario. A limpeza foi bloqueada pela revisão automática e elas permaneceram locais. Contêm dados do perfil e não devem ser publicadas.
- Logs operacionais locais do servidor ficam em %LOCALAPPDATA%/AgenteWindow/servidor-out.log e servidor-err.log. Falhas de exclusão são registradas em <perfil>/logs/exclusao.log quando o processo consegue escrever.
- Pendências gerais da S12 e exclusões antigas não são encerradas por este aceite específico.

## 28/12/2026 — Regra do `App.tsx` ajustada: a contagem é indicador de revisão, não teto de autorização

**Ajuste por instrução do proprietário (28/12/2026).** A exigência de 24/12/2026 ("o `App.tsx` não cresce acima de 940 linhas sem decisão explícita do proprietário") foi substituída **nos canônicos** (`04 §1` regra 3, `04 §2.1`, `04 §2.2`):

- `App.tsx` **pode crescer para conectar módulos**;
- a contagem de linhas serve como **indicador para revisão**, nunca como autorização baseada exclusivamente em um teto fixo;
- regras de negócio, estado de domínio, persistência e efeitos com lógica pertencem aos módulos responsáveis;
- **critério de revisão:** *“Ao retirar um módulo, devem restar no `App.tsx` apenas as ligações e a montagem que precisam ser removidas.”*;
- a revisão das responsabilidades e as fronteiras existentes (incluindo o `sindicoFronteira` e o processo “extrair primeiro”) permanecem vigentes.

**Medição vigente:** **942 linhas físicas** em `1997cb9` (`wc -l platform/apps/workbench-v2/src/App.tsx`; era 940 em `438014a`; +2 linhas aditivas da ligação do aviso com `correlationId`, autorizadas pelo proprietário em 24/12/2026). O registro de 24/12/2026 abaixo é preservado como histórico do que foi medido e decidido naquela data; a regra vigente é a acima. Nenhum código ou teste foi alterado nesta rodada.

## 24/12/2026 — `App.tsx` como ponto de composição: o que `sindicoFronteira` garante (e o que permanece manual)

**Revisão de referência (24/12/2026):** `438014ab789f030aa9f5c1e83c8b48f030c41b20` (`arena`). Medição do teto naquela rodada: `wc -l platform/apps/workbench-v2/src/App.tsx` → **940 linhas físicas** (inclui comentários e linhas em branco — a métrica é sempre esta). **Medição vigente (28/12/2026): 942 linhas físicas em `1997cb9`.** Para conferir outra revisão sem trocar de checkout: `git show <sha>:platform/apps/workbench-v2/src/App.tsx | wc -l`.

**Regra registrada no canônico** (`04 §1` regra 3 e `04 §2.2`) — **ajustada em 28/12/2026 (ver seção acima):** `App.tsx` é **ponto de composição** — novas regras e transições de domínio, estado de domínio, persistência e efeitos pertencem aos módulos responsáveis; mudança que exige novas ligações no `App.tsx` extrai **primeiro** a responsabilidade afetada. *(Texto de 24/12/2026, substituído: “O `App.tsx` não cresce acima de 940 linhas sem decisão explícita do proprietário.”)* A contagem é indício complementar à revisão das responsabilidades — não a substitui. O ajuste de 28/12/2026 mantém a revisão das responsabilidades e eleva a contagem a indicador de revisão; não cria teto. Se divergir do esperado em uma revisão, registrar **SHA, medida e causa do crescimento** e revisar as responsabilidades das novas linhas. O crescimento para montagem e ligações não exige autorização por contagem. Esta rodada foi exclusivamente de documentação: nenhum teste ou código foi alterado.

**O que o teste `platform/apps/workbench-v2/src/__tests__/sindicoFronteira.test.ts` (`describe('fronteira da composição do workbench')`) verifica automaticamente:**

1. Em `src/App.tsx`, `src/shell/WorkbenchShell.tsx` e `src/shell/WorkbenchMain.tsx` (checagem léxica, arquivo a arquivo):
   - nenhum import de `sessionsClient`, `historyAccessClient` ou `sessionRecovery`;
   - nenhuma chamada a `useEffect(`, `useLayoutEffect(`, `addEventListener(`, `setTimeout(`, `clearTimeout(` ou `fetch(`;
   - nenhuma ocorrência de `window.localStorage`, `navigator.clipboard` ou `crypto.randomUUID`;
   - nenhuma atribuição de `.current =` (exceto comparações `.current ===`).
2. Em `src/App.tsx`, os `useState` declarados são exatamente `fonteHistorica` e `auxiliaryTab`; o único `useRef` é `editorContentVisibleRef`; e não há import de `modules/explorer-search/`.
3. Em `WorkbenchShell.tsx` e `WorkbenchMain.tsx`, nenhuma ocorrência de `useState`, `useReducer` ou `useRef` — o shell visual não guarda estado próprio.

**O que `sindicoFronteira` NÃO verifica — permanece dependente de revisão (ou de decisão do proprietário sobre novo gate):**

1. **Nenhuma medida de tamanho.** Nenhum teste mede o tamanho de `App.tsx`; um arquivo de 3.000 linhas com dois `useState` passaria intacto. A antiga convenção de 940 linhas (`04 §1` regra 3, 24/12/2026) foi substituída em 28/12/2026 por **contagem como indicador de revisão**, sem teto de autorização — ver a seção de 28/12/2026 acima. Nenhum gate automatizado existe; criar um exige decisão explícita do proprietário.
2. **Lógica de negócio em geral.** A checagem é léxica (regex sobre o texto-fonte). Regras puras, derivações, condicionais, composição de JSX, handlers que só delegam e qualquer regra que não use as APIs listadas **não são detectadas** — acrescentar regra de negócio ao `App.tsx` sem estado/efeitos/imports novos não reprova a suíte. A revisão das responsabilidades continua obrigatória e complementar à contagem.
3. **Escopo de arquivos.** Só os três arquivos de composição são conferidos; barris, `moduleSlots.tsx`, superfícies auxiliares e outros pontos de ligação ficam de fora.
4. **Fronteiras de import além de `explorer-search`** no `App.tsx`, e além dos três clientes listados no perímetro.
5. **O processo “extrair primeiro”.** A obrigação de mover a responsabilidade para o dono antes de ligar a mudança no App é disciplina de revisão — não há gate que a comprove.
6. **Falsos positivos/negativos.** Sendo regex, um literal em comentário pode reprovar (ex.: `setTimeout(` em comentário) e um alias (`window['localStorage']`) pode passar; o teste documenta convenção, não prova formal. Alterá-lo exige a mesma revisão de composição.

**Resumo operacional:** `sindicoFronteira` garante a fronteira de I/O, efeitos, armazenamento e estado **nominal** do App e o shell sem estado. A contagem de linhas (indicador de revisão desde 28/12/2026, sem teto de autorização) e a ausência de lógica de negócio fora dos padrões acima dependem de revisão humana (e de decisão do proprietário sobre gates). Nenhum dos dois é substituído pelo outro; a contagem complementa a revisão.

## Validação Windows do retorno da Arena — S12

Bundle e relatório Debian conferidos por SHA-256. O checkout isolado `arena-s7` avançou de `a0f98c1` para `7b27888` por fast-forward. `1831952` é o commit de código e testes da Arena. O relatório Debian registra 3.107 aprovados, uma falha em DEBT-06 e 42 omissões. Os sete casos que divergiram na rodada anterior do Windows constam como aprovados nesse relatório.

- **Windows em `7b27888` com árvore limpa:** `verificar.ps1` aprovou typecheck, matriz (204 aprovados, zero falhas, 13 omissões) e build. A matriz repetiu os 217 resultados da S11 por nome e status. `build:fs-server` passou.
- **Produção:** Lixeira nativa aprovou conclusão, recusa, dispensa e retomada. O banco real permaneceu intacto. Primeiro envio completou no chat certo e persistiu após F5. A troca durante a criação preservou o rascunho e impediu envio ao outro chat.
- **Provas focadas:** 74/74 em nove suítes, incluindo os gates de arquitetura, layout, promoção após exclusão e streaming sem `done`. Log `focos.log`.
- **Conversa em produção:** 5/5 com fixture SSE local e perfil atestado. A spec passou a exigir a mensagem de provedor indisponível e a reconhecer a redação vigente de credencial inválida com HTTP 401. O T4 passou também pela falha de conexão. Log `conversa-fatia09-reteste.log`.
- **Composição:** o retorno extraiu a troca de contexto da tela inicial, a maximização e a escolha de aba após exclusão. O App tem 940 linhas e ainda contém a checagem da validade da navegação de um primeiro envio em `capturarContexto`.
- **Pendências:** `agir_fatia10` ainda precisa de fixture local na porta 4610. Faltam a comparação da suíte completa no Windows com o candidato pós-Arena e a revisão da guarda restante no App.
- **Evidências:** `C:\Users\Usuario\AppData\Local\Arena\saneamento-s12-retorno-7b27888` e `platform/.cache/piloto/3ed9c9b714bd4ae4a2706124e1c184ea` no checkout isolado.

## 22/12/2026 — Saneamento S7–S12 • evidências e continuidade

**Revisão de produto:** `d8246a764d990419ea48d5d55fec94c46fbf79a9` em `candidato/saneamento-s12`. Checkout isolado no Windows em `C:\Users\Usuario\AppData\Local\Temp\arena-s7`. A atualização documental é posterior e preserva o código testado.

| Prova em Windows | Resultado no SHA de produto |
|---|---|
| `pwsh -NoProfile -File ./verificar.ps1` em árvore limpa | Typecheck e build aprovados. Vitest 204 aprovados, zero falhas e 13 omitidos. Usado um worker com `VITEST_MIN_FORKS`, `VITEST_MAX_FORKS`, `VITEST_MIN_THREADS` e `VITEST_MAX_THREADS` iguais a 1, sem alterar os limites de teste |
| Comparação nominal da matriz S11 × S12 | 217 casos em cada revisão e zero diferenças por arquivo, nome e status, incluindo as 13 omissões. Registro `matriz-s11-s12-comparacao.txt` |
| Suíte completa, perfil descartável, Python com PyAV e um worker | S11 `34bc30b`: 3.144 casos, 3.063 aprovados, 32 falhas e 49 omissões. S12 `d8246a7`: 3.150 casos, 3.062 aprovados, 39 falhas e 49 omissões. A comparação nominal encontrou sete transições de aprovado para falha e seis novos casos de fronteira aprovados. Relatórios `full-s11.json`, `full-s12.json` e `full-comparacao.json` |
| `npm run build:fs-server` | Aprovado com Node 26.13.0. Log `build-fs-server.log` |
| Provas focadas S12 | 50 aprovadas, incluindo seis verificações de fronteira da composição |
| Playwright em produção, perfil descartável | 12/12 em três rodadas de Novo chat e F5, Parar em Alfa sem interromper Beta, Parar na continuação após ACK antigo e workspace/Explorer. Logs `e2e-final-1.log` a `e2e-final-3.log` |
| Playwright em produção, sessões e layout | `sessao_01`, `sessao_02` e `sessao_04`: 15/15 nas três rodadas com perfil atestado. Logs `e2e-sessoes-producao*.log` |
| Recuperação em produção, carga parcial simulada na resposta HTTP | Diagnóstico visível, lista saudável preservada, retentativa recuperou Beta, troca A → B → A manteve os históricos separados, e F5 e reinício do servidor restauraram A. Também passou com perfil sintético originado na S11 e reaberto na S12. Logs `e2e-recuperacao-reinicio.log` e `e2e-recuperacao-perfil-s11.log` |
| `sessao_arquivar_f5`, perfil descartável | 1/1 no servidor Vite da própria spec e três aprovações da prova direta do mesmo fluxo em produção com perfil atestado. Arquivamento, restauração, histórico e identidade do anexo conferidos com F5. Logs `e2e-arquivar*.log` |
| `conversa_fatia09` em produção com fixture SSE local | 4/5 tanto na S11 quanto na S12. T4 para na mesma frase legada de provedor ausente. A aplicação exibe o aviso atual com instrução de abrir Provedores. Logs `e2e-conversa-fatia09-2.log` e `e2e-conversa-fatia09-s11.log` |
| Primeiro envio em produção com provedor local controlado | Uma sessão, resposta completa no chat de origem e mensagem e resposta após F5 |
| Troca de sessão durante primeiro envio em produção | Atraso controlado no POST de criação, troca para outra sessão enquanto aguarda, aviso visível e mensagem ausente do destino. Rascunho preservado e zero requisições de geração. Log `e2e-troca-primeiro-envio.log` |
| Workspace em produção, perfil descartável | 1/1 com seleção explícita da sessão: pasta, recuperação de falha, Explorer, tema e workspace imutável. Log `workspace-prova.log` |
| Navegação em produção | Voltar e avançar, dock, redimensionamento e gesto lateral aprovados |
| Lixeira nativa em produção, perfil descartável | Conclusão, recusa e retomada, dispensa com pendência preservada após F5 nas três rodadas. Banco real conferido por hash antes e depois. Logs `s12-lixeira-nativa.log` e `lixeira-repeticao-2.log` e `lixeira-repeticao-3.log` |
| ESLint focal | Arquivos tocados fora do App sem diagnósticos. O `App.tsx` caiu de 27 para seis diagnósticos, quatro erros e dois avisos já registrados nominalmente na S11. Log `eslint-comparacao.txt` |

O `App.tsx` passou de 2.182 para 942 linhas. `WorkbenchShell` e `WorkbenchMain` renderizam a interface. Avisos e persistência, execução, Explorer, layout e navegação mantêm estado e efeitos nos módulos responsáveis. As verificações de fronteira permitem apenas o estado visual nominal do App.

| Responsabilidade | Dono na revisão de produto | Prova registrada |
|---|---|---|
| Primeiro envio e identidade da sessão (S7, R2) | `useCriacaoDeSessao`, `useSessionCoordinator` e `primeiroEnvio` | 19 testes focados na etapa e resposta completa após F5 em produção |
| Guardas do envio, aprovação e comandos de execução (S8, R5) | `montagemDeEnvio`, `useEpocaDeNavegacao`, `useAprovacaoLocal` e `useComandosDeExecucao` | 107 focados na etapa, interrupção isolada e na continuação em produção |
| Ligações de ações e preferência por chat (S9, R10) | `ChatDaSessao`, `permissaoDoChat` e `usePreferenciasPorChat` | 41 focados na etapa e Novo chat após F5 em produção |
| Navegação mobile e histórico (S10, R11) | `useNavegacaoMobile` e `useHistoricoDeNavegacao` | 36 focados na etapa e quatro cenários de navegador |
| Menus, invariantes e temporizadores (S11) | Hooks de menu e invariantes do shell, `useExecucaoDoWorkbench` e serviço de execução | 45 focados na etapa |
| Composição, Explorer, persistência e recursos (S12, R15) | `WorkbenchShell`, `WorkbenchMain`, `useExplorerDoWorkbench`, `useSessionPersistence`, `AvisosDasSessoes` e `useGestaoDeRascunhos` | 50 focados na etapa, incluindo `sindicoFronteira`, e prova direta de workspace |

**Arquivos locais de evidência:** `C:\Users\Usuario\AppData\Local\Arena\saneamento-s7-s12-d8246a7`. Inclui `verificador/resultado.txt`, `verificador/vitest.json`, `lixeira-nativa/resultado-final.json`, logs de navegador e scripts de prova. O caso de workspace do spec legado expirou na mesma chamada em S10 e S11. O arquivo `s12-workspace-prova.spec.ts` contém um fixture de reteste com seleção explícita da sessão. Os artefatos ficam fora do Git.

**Retomada para a Arena no Debian:**

1. Parta de `candidato/saneamento-s12` e compare com a S11 `34bc30b` usando o mesmo ambiente descartável e os sete nomes de `full-comparacao.json`. Em `App.test.tsx`, quatro casos excederam 20 s e a restauração da preferência exata falhou ao localizar o seletor de modelo. Em `chatStreamingFatia09.test.tsx`, o fluxo sem `done` excedeu 20 s. Classifique comportamento, fixture e instabilidade com reprodução nominal na base e no candidato.
2. Verifique primeiro `layoutDensity.test.ts`. A asserção procura o primeiro `Panel` em `App.tsx`, enquanto a superfície mudou para `WorkbenchMain.tsx`. Confira que medição, limites e split continuam iguais antes de ajustar a localização da asserção. Preserve as garantias do teste.
3. Na revisão de composição, confirme os oito gates do plano. O App ainda contém a guarda de contexto da tela inicial, a decisão de maximizar/revelar o editor e a seleção de aba após exclusão. Caso confirme regras residuais, leve cada uma ao módulo responsável e preserve as provas de primeiro envio, layout e exclusão. Existe apenas um checkout exploratório limpo no Windows em `C:\Users\Usuario\AppData\Local\Arena\saneamento-s12-composicao`, sem commit nem correção a transportar.
4. Termine o T4 de `conversa_fatia09` após o aviso de provedor ausente e rode `agir_fatia10` com provedor local controlado e workspace sintético exclusivo por execução. A spec legada de Agir usa `/tmp/agir-e2e-ws` fixo e faz limpeza recursiva. Adapte o fixture para um caminho exclusivo dentro do perfil comprovadamente descartável antes da execução.
5. Rode a matriz oficial, a suíte completa e as provas relevantes em produção no candidato, compare por nome e devolva os SHAs, logs e pendências. A validação final do novo SHA com `verificar.ps1` e Lixeira nativa é no Windows. Preserve o checkout principal. A publicação Git, o merge e o aceite humano aguardam decisão do proprietário.

## 22/12/2026 — Retomada Debian: composição extraída, gates repostos e suíte limpa (candidato-local)

**Base:** `a0f98c1` (`candidato/saneamento-s12`, Debian). **Commit local desta rodada:** `1831952` (sem push; publicação/merge/aceite aguardam o proprietário). Windows permanece o árbitro final (`verificar.ps1` + Lixeira nativa).

### O que foi feito
1. **Extração de composição (item 3 da retomada):** as três regras residuais saíram do síndico para o dono do módulo:
   - guarda da troca de contexto da landing → `shell/acoesDaListaDeSessoes.ts` (`criarTrocaDeContextoDaLanding`, ao lado da guarda de edição);
   - decisão maximizar ⇒ revelar o editor → `shell/useLayoutDoWorkbench.ts` (`handleToggleEditorMaximized`);
   - seleção de aba após exclusão → `shell/useExclusaoDeSessao.ts` (`promoverSessaoAposExclusao`, com portas `abaPreferidaDaSessao`/`ativarAbaDoEditor`/`definirRecursoAnterior`).
   O síndico (`App.tsx`) só injeta portas. Nenhum estado, listener, timer, storage, clipboard ou I/O em `WorkbenchShell`/`WorkbenchMain` (gates 7–8 conferidos por inspeção). `sindicoFronteira` e as provas de primeiro envio/layout/exclusão seguem verdes.
2. **Gates de texto-fonte legados (pré-existentes, falhavam igualmente na S11 `34bc30b` e no HEAD Debian) — relocalizados preservando as garantias:**
   - `c3aArchitecture.test.tsx` (C3A-T35): o ponto único de wiring é `services/sessions/montagemDeEnvio.ts` (`enviarMensagemComAnexos` chamado exatamente uma vez, com `portasEnvioApp`); o App só delega a `montarEnvio({`; a reconciliação F5 (`useFusaoAnexos({`) vive em `shell/useCriacaoDeSessao.ts`.
   - `e2eIsolationSafety.test.ts`: o cartão com `onStop={() => handleStop(session.id, sessionChatId)}` mora em `components/ChatDaSessao.tsx`; o mapa `limparTemporizadores: execucao.limparTimersDoChat` mora em `shell/useComandosDeExecucao.ts`.
   - `performance.test.tsx`: as superfícies com listeners são `terminalView/splitSash/xtermHook` + os seis hosts do shell (`useLayoutDoWorkbench`, `useMenusDoWorkbench`, `useNavegacaoMobile`, `useWorkbenchHistory`, `useWorkbenchShortcuts`, `EditorSurface`) — todos balanceiam add/remove; os timers de resposta/aprovação são conferidos nos donos (`shell/useAprovacaoLocal.ts`, `shell/useExecucaoDoWorkbench.ts`). O literal `APROVACAO_LOCAL_SINAL_MS = 1800` segue no serviço. Nova asserção de higiene: o App não registra `addEventListener`.
   - `useExclusaoDeSessao.test.ts`: asserções de promoção migradas para o novo contrato de portas (aba preferida → ativação → terminal oculto → recurso anterior); cancelamento na última sessão continua sem tocar na faixa de abas.
   - `layoutDensity.test.ts`: asserção de `Panel` relocada para `WorkbenchMain.tsx` (medição, limites 34/28 e split intactos) — aprovada na rodada anterior.
3. **FT-01 (fronteira LEGO):** `shell/useCriacaoDeSessao.test.ts` importava tipos abaixo do barrel (`.../agir/contract`); passou a importar do barrel (`.../agir`). Violação pré-existente, herdada da S11 — corrigida pelo único import legal.
4. **Ambiente de vídeo:** `numpy 2.4.6` instalado no venv PyAV do piloto (`AGENTE_WINDOW_VIDEO_PYTHON=/home/user/s12/venv-av/bin/python`), hash conferido contra `multimidia-requirements.txt` (que já o fixa). As provas de anexo de vídeo (`buscaCenasVideo`, `quadroSelecionadoVideo`, `fixturesMultimodais`, `verificarMultimodal` ×3) passam com a variável exportada — estavam vermelhas por ambiente, não por produto.
5. **Specs E2E (não executadas):** `agir_fatia10.spec.ts` — território exclusivo por execução (`mkdtempSync` dentro do `AGENTE_WINDOW_DATA_DIR` do perfil), `FORA` único por execução, atestado de perfil pré-voo com `Origin`/`Sec-Fetch-Site` e `rmSync` restrito ao território. `conversa_fatia09.spec.ts` — T4 permanece pendente; a asserção legada de provedor ausente migrou para o contrato atual (erro honesto + instrução “Provedores”). **Nem uma execução:** faltam `stub_provider.cjs`/`stub_agir.cjs` (fora do repo, perdidos no sandbox novo) e nenhum Chromium está disponível (`cdn.playwright.dev` bloqueado; sem browser de sistema). Ver pendências.

### Resultados (Debian, Node 26.13.0, um worker, `AGENTE_WINDOW_VIDEO_PYTHON` = venv PyAV)
- Matriz oficial (15 suítes) — **217 casos, 204 aprovados, 0 falhas, 13 omitidos, `success: true`** (idêntica à Windows). Relatório `platform/.cache/piloto/debian-s12/vitest.json`.
- Suíte completa — **3150 casos: 3107 aprovados, 1 falha (`fatia07_destravar.test.tsx` — DEBT-06, herdada do Windows e fora do escopo), 42 omitidos; `success: false` exclusivamente por ela.** Vale destacar: todos os gates relocalizados ficaram verdes (`c3aArchitecture`, `e2eIsolationSafety`, `performance` ×2, `frontier` FT-01) e as provas de vídeo passaram com o venv PyAV. Relatório `platform/.cache/piloto/debian-s12-full/vitest.json` (startTime 1797983157725); log `/home/user/s12/full-suite-debian-2.log`. Uma rodada anterior, contaminada por leitura intermediária durante a extração, foi descartada (movida para `full-suite-debian-contaminada.log`) antes desta execução.
- Os sete nomes de `full-comparacao.json` — passaram os sete, por nome, nesta árvore: (1) `App.test.tsx` — R1 “recarrega o par modelo e modo…”; (2) “cancela o request do chat ativo apenas…”; (3) “persiste a preferência exata por sessão…”; (4) “persiste o modo selecionado por sessão…”; (5) “restaura Perguntar após recarga…”; (6) `chatStreamingFatia09.test.tsx` — §3.7 “fio que termina sem done vira erro honesto…”; (7) `layoutDensity.test.ts` — “matches the restored chat header, input clamp, and first editor split”. Fonte: `debian-s12-full/vitest.json` e `debian-s12/vitest.json` (matriz).
- `chatStreamingFatia09.test.tsx` e `layoutDensity.test.ts` — verdes nesta árvore (44 s isolados).

### Pendências
- T4 de `conversa_fatia09` e `agir_fatia10`: bloqueados neste Debian (stubs e Chromium ausentes; rede só alcança github/npmjs/pypi). Exigem ambiente com stubs + browser (Windows ou Debian com `/opt/playwright/browsers`).
- `fatia07_destravar.test.tsx` DEBT-06: falha conhecida também no Windows; não corrigida por desenho.
- `fatia07`, timeouts herdados de `App.test.tsx`/`chatStreamingFatia09` no Windows: passam no Debian (217/204/0 e suíte completa). Comportamento x fixture x instabilidade: no Windows foram TIMEOUTS (>20 s) com a árvore limpa; no Debian a mesma árvore passa — a diferença é de tempo de máquina, não de produto. Nenhuma alteração de limite de teste foi feita.
- Validação final do novo SHA no Windows (`verificar.ps1`, Lixeira nativa): pendente com o proprietário. Publicação Git, merge e aceite humano aguardam decisão.


## 17/12/2026 — S2 candidata, verificador oficial pendente

A S1 passou no Windows em `630f513` com 203 aprovações, zero falhas e 13 omissões. O candidato de S2 `78db30f` está na branch `candidato/saneamento-s2`. A rodada local relatou 20 provas focadas aprovadas, incluindo ações no painel B com A ativa e preservação de atualizações concorrentes.

No Windows, `verificar.ps1` registrou typecheck e build aprovados e matriz com **201 aprovados, três falhas em testes de preferências e 13 omitidos**. Os três passaram isoladamente, segundo o relato da execução. A causa dos timeouts e a diferença entre 216 e 217 casos seguem em investigação. Veja os nomes dos testes e os critérios de retomada na [missão S2](../GOAL-SANEAMENTO-S2.md). A S3 aguarda a aprovação do verificador. A pré-homologação pelo vídeo C e o aceite humano em aberto seguem registrados em [Homologação](08%20-%20HOMOLOGACAO.md).

## 14/12/2026 — Investigação das falhas restantes no Debian: rotas 139/139, metadadosPlano 19/19, completa canônica 3036/1

**Escopo.** A pedido do proprietário, as falhas remanescentes no HEAD desta branch foram reproduzidas em isolamento e triadas. Nenhuma alteração em `src/` de produto; somente testes e docs.

**Causas e correções (logs em `platform/.cache/piloto/arena-linux-20261214-*/`):**

1. **`agir/__tests__/rotas.test.ts` ×5 (timeouts de 20 s) — corrigida a suíte; produto inalterado.** Os 5 testes (“tarefa de descartáveis não autoriza criar documento canônico”, “anuncia conteúdo obrigatório…”, “recupera o conteúdo de criar (arquivo existe: false|true)” e “Parar aguarda mutação já iniciada”) executam a ferramenta `criar` de verdade em modo `agent`. No comportamento **atual e deliberado** do produto, ferramentas que mudam disco exibem cartão no modo Manual e só executam com decisão do dono ou com **Permitir tudo** (`rotas.ts`: `nivelPermissao === 'allow-all'` libera `criar`/`escrever` sem cartão; em Manual, o cartão aguarda `deps.tempoMaximoAprovacaoMs ?? 120_000`). Os testes nunca concediam a permissão nem aprovavam o cartão — ficavam pendurados e estouravam o timeout. Correção: concessão explícita de `allow-all` no setup dos 5 testes (helper `concederTudo()`, mesmo padrão dos testes vizinhos “dois opt-ins…”). Nenhuma asserção enfraquecida; o produto não mudou. **139/139 aprovados** (`…-rotas2/vitest.json`). Arquivo idêntico entre `84eb607` e o HEAD antes do fix — era expectativa desatualizada herdada, não regressão dos commits de homologação.
2. **`attachments/metadadosPlano.test.ts` ×1 (mp4) — ambiente, não defeito.** O mp4 inline exige codec comprovado pelo decodificador local (`verificarCodecVideo.ts`): sem `AGENTE_WINDOW_VIDEO_PYTHON` para um Python com PyAV, o fluxo cancela antes da transmissão e o spy `antesDeTransmitir` nunca é chamado. O procedimento documentado (docs/09:453 e :1121) exige a variável. Com `AGENTE_WINDOW_VIDEO_PYTHON=platform/.runtime/multimidia/venv/bin/python` (PyAV 18.1.1): **19/19 aprovados** (`…-plano/vitest.json`), incluindo a asserção `audioVideo: 'nao-comprovado'` para mp4. Sem a variável, a falha é o fail-closed correto do produto.
3. **`e2eAssertionContract.test.ts` ×1 — corrigida na rodada anterior** (console.log removido do spec); trava verde **7/7** (`…-contrato/vitest.json`).
4. **`fatia07_destravar.test.tsx` ×1 (“exemplo.txt”) — causa raiz identificada; NÃO corrigida nesta rodada (fora do escopo; produto não alterado).** O Explorer é criado de forma assíncrona por `shell/useExplorerBoot.ts`; a adoção do módulo para o estado React acontece num segundo `useEffect` que só roda quando um render aleatório ocorre após a criação (no app real, eventos de git/background re-renderizam). Em jsdom, após o Enter na landing não há mais renders; o painel fica em “Nenhuma pasta aberta.” (`side-bar-view-empty`) e o teste de DEBT-06 falha de forma determinística. **Não é regressão dos commits desta rodada** (useExplorerBoot/ExplorerView intocados; o teste está fora da matriz oficial). Correção provável (não aplicada): adotar o módulo sincronamente no fim de `criarEfeitoBoot` — decisão do proprietário, por tocar o comportamento do Explorer.
5. **As “6 failedSuites sem asserção” não diagnosticadas — resolvidas pelo perfil canônico.** As suítes gated por `AGENTE_WINDOW_TEST_HOME` (acessoHistorico, agirContext, database, databaseMigration, origensChats) autoignoram sem a variável e abortavam a coleta quando o perfil ficava incompleto. Com o perfil canônico documentado (`HOME`/`AGENTE_WINDOW_TEST_HOME` em diretório descartável + `NODE_OPTIONS=--require=platform/scripts/test-profile.cjs`), todas executam e passam: suíte completa **3079 testes / 3036 aprovados / 1 falha (fatia07) / 42 skips** (`…-completa3/vitest.json`). O agregador reporta `numFailedTestSuites=2`; a lista detalhada mostra apenas `fatia07_destravar.test.tsx` com asserções falhas — inconsistência do contador do reporter a confirmar na execução oficial do Windows (`verificar.ps1`).

**Resultados desta rodada (Debian, runtime oficial Node 26.13.0 / npm 11.20.0):**
- `node platform/scripts/project.mjs typecheck` ✓ (0 erros; inclui o fix de teste).
- Matriz oficial (15 suítes de `platform/scripts/piloto-suites.json`) com perfil canônico + `AGENTE_WINDOW_VIDEO_PYTHON`: **216/203/0/13, `success: true`** (`…-matrix2/vitest.json`).
- Suíte completa (perfil canônico + PyAV): **3079/3036/1/42** (`…-completa3/vitest.json`).
- Playwright produção **7/7** (3 execuções consecutivas — `arena-linux-20261214/playwright.log`); e2eAssertionContract **7/7**.
- `build` e `build:fs-server` aprovados em rodadas anteriores desta branch (produto `src/` sem alterações nesta rodada; somente testes e docs).
- `verificar.ps1` **não** executado (PowerShell 7 indisponível no Debian) — gate obrigatório do Windows.

Linux verde ≠ aceite; o aceite humano segue com o proprietário.

**Bundle Git.** Nenhum commit desta branch foi enviado ao remoto. O bundle `/home/user/agente_window-retomada-saneamento-p1-p3-20261214.bundle` foi gerado a partir do HEAD final desta rodada com `git bundle create … retomada/saneamento-p1-p3` e verificado com `git bundle verify` (histórico completo; a saída imprime o ref `refs/heads/retomada/saneamento-p1-p3` e o SHA exato). Para consumir: `git clone <arquivo> -b retomada/saneamento-p1-p3 <destino>`. Scripts de gravação da homologação (`e2e/homologacao_producao.spec.ts`, `e2e/homologacao_roteiro.spec.ts`, `playwright.homologacao.config.ts`) permanecem fora do Git por decisão anterior (ferramenta de gravação do piloto).

## 14/12/2026 — Provas de exclusão da Lixeira separadas no Debian; suíte conjunta 7/7

**Baseline.** A pedido do proprietário, o checkout do piloto foi atualizado para `1830abf` (descendente de `9a4f89c`): `git pull --ff-only` **não** era possível — a branch local divergiu (docs/registro de 13/12). As revisões locais foram preservadas com `git rebase` sobre o remoto (conflitos só em docs; o conflito de `dois_chats_parar.spec.ts` manteve a versão do remoto). Backups: `backup/piloto-7d631c9-13b0918` (antes do rebase) e `backup/memoria-34d72de-pre-homologacao` (repositório da memória). Branch final antes destes registros: `1830abf` + `da3a744` + `8aab524` + `e35624b` + `86592a2` + `cd4da41`. **SHA efetivamente testado: `cd4da41`** (produto `src/` idêntico a `1830abf`; `da3a744` só removeu uma declaração no spec, corrigida em `cd4da41`).

**Correção do falso positivo (item 3 da retomada).** `locator.waitFor()` resolve sem valor quando o aviso aparece; o código anterior interpretava isso (e também o timeout do `.catch(() => false)`) como ausência do aviso e entrava no ramo de sucesso. O teste combinado foi substituído por **três testes independentes**, cada um com assertivas explícitas; a sessão sumir da lista deixou de ser prova de movimentação (a conclusão prova origem e destino no FS).

**Provas separadas (items 3–4 da retomada), com dados descartáveis — perfil tmp + Lixeira XDG dentro dele (`XDG_DATA_HOME=<perfil>/xdg`):**
- **Conclusão** — cria uma sessão descartável com **pasta privada sintética** (`<perfil>/workspaces/chats/<sha256(sid)>/<sha256(chatId)>/marcador-privado.txt`), exclui pela UI e comprova: sem aviso; sessão fora da lista; origem inexistente; `…/Trash/files/<sha256(sid)>/<sha256(chatId)>/marcador-privado.txt` presente; bilhete `<Trash>/info/<sha256(sid)>.trashinfo` presente. **Mecanismo real do Linux do produto** (`moverXdg`), não simulado; não tocou na Lixeira real do usuário.
- **Recusa e dispensa** — recusa **controlada e determinística** (arquivo no lugar do diretório `<Trash>/files`, dentro do perfil descartável). Comprova: falha honesta imediata (“Avisos de exclusão (1)”, “Exclusão não concluída”); após F5 a hidratação mostra “Exclusões pendentes (1)”; origem e registro pendente preservados; **Dispensar aviso** oculta o aviso; após segundo F5 o aviso não reaparece; origem intacta; nenhuma entrada na Lixeira (o Dispensar não dispara exclusão). A sessão com exclusão pendente fica fora da sidebar por projeto (`App.tsx` filtra por `deletionRevision`).
- **Retomada** — mesma recusa controlada; depois de **remover a causa** (`<Trash>/files` recriado como diretório + `info/`), “Retomar exclusão” conclui: aviso some, sessão sai, origem some, marcador e bilhete presentes na Lixeira.

**O que é real e o que é controlado.** As três provas exercitam o caminho real do produto no Linux (Agir → `moverParaLixeira` → XDG Trash + `.trashinfo`), com perfil descartável e `XDG_DATA_HOME` interno a ele. **Nenhuma prova usa mock do produto.** A única condição artificial é a recusa (arquivo bloqueando `Trash/files`), removível pelo próprio teste. A Lixeira **nativa do Windows** (PowerShell + IFileOperation, destino `$Recycle.Bin`) **não foi exercitada aqui** — é a etapa do Windows, com a recusa real (premissa do proprietário) ou condição controlada análoga. Sessões sintéticas não têm anexos privados: o plano de anexos executa vazio (a pasta privada sintética substitui o “conteúdo privado” a mover).

**Resultados (Debian, runtime oficial Node 26.13.0 + npm 11.20.0 via shim `node26`/`npm26`; `node` do sistema = 26.13.0 com npm 10.9.8, fora do runtime exigido para scripts npm; `build:fs-server` executado com `npm26`):**
- `node platform/scripts/project.mjs typecheck` — aprovado (`tsc -b --force`, 0 erros).
- `node platform/scripts/project.mjs build` — aprovado (`dist/index.html`, `dist-backend/backend.mjs`, pt-server build).
- `npm run build:fs-server` — aprovado (`dist-fs-server/server/fs/index.js`).
- Matriz oficial `platform/scripts/piloto-suites.json` (15 suítes) via `project.mjs test --reporter=json <15 arquivos>` — **203 aprovados / 0 falhas / 13 skips históricos de `App.test.tsx` (total 216), `success: true`**. Relatório: `platform/.cache/piloto/arena-linux-20261214/vitest.json`.
- Suíte **completa** executada (fora do critério oficial, sem `--outputFile` na 1ª vez): 3079 testes, **8 falhas** — 1 causada por `console.log` num spec de teste desta rodada (falha em `e2eAssertionContract`, corrigida; a trava passou 7/7 em seguida — `arena-linux-20261214-contrato/vitest.json`); 6 restantes reproduzidas em isolamento e **triadas na seção “Investigação das falhas restantes no Debian”, no topo deste arquivo**: `agir/rotas.test.ts` ×5 → **corrigidas (testes)**; `attachments/metadadosPlano.test.ts` ×1 → **ambiente (PyAV), verde**; `fatia07_destravar.test.tsx` ×1 → **causa raiz identificada, não corrigida (fora do escopo)**. Logs: `platform/.cache/piloto/arena-linux-20261214-completa/`, `…-falhas2/`, `…-rotas2/`, `…-plano/`, `…-completa2/`, `…-completa3/`.
- Playwright `e2e/dois_chats_parar.spec.ts`, build de **produção**, `--workers=1`, perfil descartável com prova HMAC (`atestarPerfil`), portas 5232/5299, Lixeira XDG descartável: **7/7 aprovados em 3 execuções consecutivas** (33,9 s; 35,6 s; **35,1 s** — `platform/.cache/piloto/arena-linux-20261214/playwright.log`):
  1. Alfa responde; Beta pode enviar; Parar em Alfa não interrompe Beta; Beta sobrevive ao F5 (8,6 s)
  2. selecionar pasta, recuperar falha 503, Explorer, tema, workspace imutável 409 (13,8 s) — precisou da declaração `sidebar` restaurada (ver commit `cd4da41`)
  3. **Novo chat** pela interface a partir de **uma única aba**; Chat 2 criada e selecionada; histórico original preservado; **F5 mostra ambas as abas e o histórico** (2,2 s)
  4. exclusão concluída — pasta privada sai da origem e chega à Lixeira descartável (1,4 s)
  5. recusa da Lixeira — origem e registro pendente preservados; dispensa oculta aviso após F5 sem nova exclusão (2,7 s)
  6. retomada da exclusão após remover a causa controlada (2,7 s)
  7. Parar alcança a execução da continuação depois de um ACK antigo (2,3 s)

**Pendências (Windows — do proprietário/Codex):** repetir os três ensaios de exclusão com a **Lixeira nativa do Windows** (recusas reais quando aplicável) e `pwsh -NoProfile -File ./verificar.ps1` com árvore limpa na revisão final; conferir os commits devolvidos; o aceite humano continua sendo do proprietário. **MM-I/MM-O** fora do escopo; sem push, merge ou intervenção em conversas reais. Traces não existem (tudo passou; `retain-on-failure`); contexto de falha regenerado só em falhas anteriores.

## 14/12/2026 — Auditoria das provas de `9a4f89c`

O executor reportou typecheck e build aprovados, matriz Vitest de 15 suítes com 203 aprovações e 13 skips, e Playwright 5/5. O mesmo relato menciona um timeout em `App.test.tsx` e não registra saída do verificador oficial para esse SHA. A instalação do Codex no Windows confirmou PowerShell 7.7.0. A aprovação oficial anterior cobre `4aa0c6d`.

Em `e2e/dois_chats_parar.spec.ts`, `locator.waitFor()` resolve sem valor ao encontrar o aviso. A condição atual trata tanto esse retorno quanto o timeout como ausência do aviso e entra no ramo de sucesso. A sessão sumir da lista não comprova movimentação da pasta privada.

- **Debian:** com perfil descartável, separar testes para conclusão, recusa e dispensa após F5, e retomada após remover a causa controlada de recusa. Na recusa, conferir os arquivos, o registro pendente e a ausência de nova tentativa ao dispensar. Na retomada, conferir a conclusão e o destino da pasta descartável. Identificar a falha injetada ou a Lixeira da plataforma usada em cada prova. Exercitar Novo chat pela UI partindo de uma única aba, com histórico original e ambas as abas após F5. Preservar as regressões de workspace e de Parar.
- **Windows:** repetir as provas com a Lixeira nativa e executar `pwsh -NoProfile -File ./verificar.ps1` com árvore limpa no SHA final. Identificar no log se houve timeout, em qual rodada e em qual revisão. Preservar matriz e skips históricos. A tentativa do proprietário fica pendente de aceite.

## 14/12/2026 — Pré-homologação Linux (Debian) regravada — aviso "Conversa não salva", capítulos e suíte conjunta

**Contexto.** O proprietário pediu para investigar os dois avisos “Conversa não salva” exibidos no vídeo de 13/12 (~00:23 e ~00:36), confirmar a persistência após F5 e corrigir se fosse falha do produto (escopo do piloto); se fosse esperado, demonstrar a recuperação e o salvamento. Em seguida, regravar a rodada com **1 capítulo por cenário** e pausas de 3–5 s, cobrindo: preferências antes/depois do F5; retomada de anexo concluída; ALFA cancelada × BETA conclui + permanece após F5; workspace e Explorer; resultado de Parar após Continuar.

**O que foi investigado (anexos).** A gravação de anexo envia a mensagem do usuário imediatamente, mas a **projeção persistida da resposta do assistente** do turno de anexo chega poucos segundos depois do fim do stream SSE. O spec de gravação checava `expect(ultimaBolha).toContainText('pedaco 10')` imediatamente após o SSE — a asserção passava por falso positivo (o `.chat-message.last()` ainda apontava para a 1ª resposta) e o **F5 era feito antes da projeção ser gravada**. Nesse estado, o chat pós-F5 mostra só 3 mensagens (pergunta / 1ª resposta / anexo) e o banner **“Conversa não salva”** é o caminho honesto do produto quando há trabalho local não confirmado — **não se reproduziu defeito de produto**: com espera explícita da gravação no servidor (`expect.poll` em `GET /api/sessions` até constar a 4ª mensagem com papel `assistant`), a retomada de anexo concluiu, o aviso foi recuperado com **“Tentar novamente”** e o F5 confirmou as 4 mensagens persistidas com a resposta completa (pedaços 1–10). A correção aplicada foi **somente no teste de gravação** (nenhuma alteração em `src/`; a recuperação do aviso e o salvamento foram demonstrados no vídeo, capítulo 2).

**Diagnóstico dos dois avisos do vídeo de 13/12.** (1) O aviso próximo a 00:23 corresponde à falha de `PUT /api/sessions` injetada para demonstrar a recuperação (“Conversa não salva” → **Tentar novamente** → aviso some → F5 confirma persistência) — cenário intencional do teste. (2) O aviso próximo a 00:36 é o mesmo caminho honesto do produto, disparado pela janela de gravação da projeção do turno de anexo (race do teste com o SSE, descrita acima) — recuperado pelo mesmo fluxo; a repetição controlada com espera confirmou persistência após F5. Sem evidência de perda de conteúdo confirmado.

**Gravado e verificado nesta rodada (14/12).**
- Suíte conjunta de gravação, **5/5 aprovados** (2 `homologacao_roteiro.spec.ts` + 3 `homologacao_producao.spec.ts`, `--workers=1`, build de **produção**, `server.mjs`; portas 5234/5301 e 5235/5298; env `LD_LIBRARY_PATH=/tmp/al2023-153/lib`, `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/tmp/chromium-153` (Chromium 153); vídeo 1400×900 @25fps, `slowMo 175`):
  - ALFA cancelada; BETA conclui e permanece após F5 (21,8s)
  - selecionar pasta, recuperar falha, abrir Explorer, trocar tema e workspace imutável (29,0s)
  - Parar alcança a execução da continuação depois de um ACK antigo (13,1s)
  - preferências por conversa — antes e depois do F5 (26,5s)
  - retomada de anexo, exclusão e aviso “Conversa não salva” com recuperação (50,3s)
- MP4 único com **5 capítulos reais (marcação `CHAPTER` embutida, faststart)**: `/home/user/pre-homologacao-piloto-2026-12-14/homologacao-piloto-2026-12-14.mp4` — 1400×900, h264/yuv420p, **00:02:19,13** (2 min 19 s), 3,9 MB. Integridade conferida com `ffmpeg -v error -i … -f null -` (sem erros). sha256 `aef36a57736111ddc33ea99a52af67594237f54518d8b80915918e7aed2b0489`. Cada clipe teve os 0,35 s iniciais cortados (frame preto de abertura); `concat` re-encodado com libx264 CRF 20.
  - Capítulos (tempos reais): **1 Preferências por conversa — antes e depois do F5 — 00:00,00 → 00:25,05**; **2 Retomada de anexo — concluída e persistida (com recuperação de aviso) — 00:25,05 → 01:15,50**; **3 ALFA cancelada × BETA conclui e permanece após F5 — 01:15,50 → 01:35,67**; **4 Workspace e Explorer — tema, seleção de pasta e workspace imutável — 01:35,67 → 02:05,48**; **5 Parar após Continuar — execução da continuação interrompida — 02:05,48 → 02:19,13**.
  - Auxiliares fora do Git: `/home/user/pre-homologacao-piloto-2026-12-14/clips/01..05-*.webm`, `concat.txt`, `capitulos.ffmetadata`, `ffmpeg-merge.log`, `frames/` (1 frame por capítulo). Nenhum `trace.zip` gerado (tudo passou).
- **SHA testado:** o app em teste é o de HEAD `7d631c9` (árvore do app idêntica a `84eb607`/`ba22b9e`/`4d6ec23`; esta rodada não alterou `src/` nem testes commitados). Os scripts de gravação (`e2e/homologacao_*.spec.ts`, `playwright.homologacao.config.ts`) permanecem **fora do Git** por decisão anterior (ferramenta de gravação do piloto; alterações só nesses arquivos nesta rodada). O commit de registro abaixo altera apenas docs.
- **Windows/F5 real e PowerShell 7 não foram executados nem declarados como executados nesta rodada.** A validação Windows (`pwsh -NoProfile -File ./verificar.ps1` na raiz do produto) e o aceite humano (P1–P3, R1, R3, R9 e R12) seguem **pendentes e são do proprietário**. O vídeo **não é aceite**; MM-I e MM-O estão fora do escopo; sem aceite não há merge.

## 13/12/2026 — Pré-homologação Linux (Debian) do piloto — revisões e resultados

**Revisões usadas, com precisão:**
- Gravação do vídeo (app): `84eb607`. A árvore dos arquivos do app é idêntica em `84eb607`, `ba22b9e` e `4d6ec23` — `ba22b9e` só altera o spec e2e `dois_chats_parar.spec.ts` e `4d6ec23` só docs. Nenhum comportamento exibido no vídeo mudou depois da gravação; por isso ele não foi regravado.
- Build (typecheck, `project.mjs build`, `build:fs-server`), matriz de 15 suítes, preview de loopback e rodada Playwright conjunta: **`ba22b9e`**.
- Confirmação final dos três cenários juntos, com log preservado, em **`4d6ec23`** (árvore do app = `ba22b9e`): `platform/.cache/piloto/arena-final-20261213/playwright-trio-4d6ec23.log` → **3 passed (19.3s)**.
- Os resultados abaixo ficam consolidados neste registro; commits posteriores de refineamento documental não alteram o app.

Ambiente: Debian (sandbox Linux da Arena); Node 26.13.0 e npm 11.20.0 via shim `node26`; Chromium 153.0.0 (pacote npm `@sparticuz/chromium`, extraído em `/tmp/chromium-153`; `LD_LIBRARY_PATH=/tmp/al2023-153/lib`; `PLAYWRIGHT_CHROMIUM_EXECUTABLE`); `ffmpeg` n9.0.2 (Playwright `ffmpeg-1011`) para mesclagem e verificação. **PowerShell 7 não estava disponível** e não foi usado; o comando oficial Windows (ver abaixo) **não foi declarado como executado** aqui. Isso não bloqueia a pré-homologação Linux; o Windows segue como gate obrigatório.

Resultados (reproduzidos nesta rodada, salvo indicação):
- `node platform/scripts/project.mjs typecheck` — aprovado (0 erros).
- `node platform/scripts/project.mjs build` — aprovado; `dist/index.html` e `dist-backend/backend.mjs` presentes.
- `npm run build:fs-server` — aprovado; `dist-fs-server/server/fs/index.js` presente.
- Matriz de `platform/scripts/piloto-suites.json` (15 suítes) via `project.mjs test --reporter=json` — **202 aprovados / 0 falhas / 13 skips históricos de `App.test.tsx` (total 215)**. Relatórios: `platform/.cache/piloto/arena-linux-20261213/vitest.json` (rodada anterior) e `platform/.cache/piloto/arena-final-20261213/vitest.json` (em `ba22b9e`).
- `npx playwright test e2e/dois_chats_parar.spec.ts --workers=1` (build de **produção**, `server.mjs`; perfil descartável comprovado por HMAC em `beforeAll` e por teste — `atestarPerfil`; porta 5232, stub SSE 5299; perfil apagado no `afterAll`) — **3/3 aprovados** em `ba22b9e` (19.2s; saída só no log da sessão, não preservada em arquivo) e **reconfirmado em `4d6ec23` (19.3s; log preservado no caminho acima)**. Os três cenários — Parar em dois chats (Alfa/Beta, F5), selecionar pasta/Explorer/tema/503/409, Parar após Continuar com ACK atrasado — passaram **juntos** após o ajuste de Nova sessão (`ba22b9e`). Screenshots fora do Git em `…/pre-homologacao-piloto-2026-12-13/screenshots-final/`.
- Gravação do roteiro 08 (`homologacao_roteiro.spec.ts`; config de vídeo 1400×900, slowMo 175; arquivo de gravação removido do índice ao final) — 1/1 aprovado (28.0s), contra o app em `84eb607`.
- Preview de produção descartável: `server.mjs` em loopback 5231 + provedor de teste SSE na 5300; perfil descartável em `/tmp/piloto-preview-2026-12-13`; prova HMAC de `/api/e2e/profile` (`proof_matches true`); catálogo `Stub Local Preview — stub-modelo-preview | Stub Local Preview — stub-modelo-alternativo` servido após `PUT /api/providers`. Preview e provedor encerrados; o diretório temporário foi **removido ao fim da coleta**. **Sem publicação.**
- Vídeo de pré-homologação: `/home/user/pre-homologacao-piloto-2026-12-13/homologacao-piloto-p1-p3-r1.mp4` — 1400×900, 25 fps, h264/yuv420p, **54,52 s**, 2,5 MB. Integridade conferida com `ffmpeg -v error -i … -f null -` (sem erros). sha256 `2d9b77f2d46c6aecd3059582be96e5c388f07a1de4cd30d8b2ed314ed53de336`. Cada clipe teve os 0,35 s iniciais cortados (frame preto de abertura); `concat` re-encodado com libx264 CRF 20.
  - Capítulos (tempos reais): **01 Preferências por conversa, envio, regeneração, retomada de anexo, exclusão — 00:00:00 → 00:00:28** (clipe 01: 28,48 s); **02 Parar em dois chats — 00:00:28 → 00:00:38** (clipe 02: 10,48 s); **03 Explorer, tema, recuperação após 503 simulado, workspace imutável com 409 — 00:00:38 → 00:00:50** (clipe 03: 12,24 s); **04 Parar após Continuar com ACK atrasado — 00:00:50 → 00:00:55** (clipe 04: 04,76 s; fim em 00:00:54,52).
  - Auxiliares fora do Git: `clips/01..04-*.webm`, `screenshots-final/`, `concat.txt`, `ffmpeg-merge.log`. Nenhum `trace.zip` gerado (`trace: retain-on-failure`, tudo passou); os `video.webm` duplicados foram removidos após a cópia dos clipes.
  - A evidência Windows referenciada em “Validação independente de `4aa0c6d`” (`platform/.cache/piloto/22e7aa7b…/resultado.txt`) foi produzida na sessão Windows do proprietário e **não existe neste checkout Linux**; não foi reexecutada aqui.

**Comando oficial Windows — a partir da raiz do produto:**
```powershell
pwsh -NoProfile -File ./verificar.ps1
```
Bateria Windows já aprovada nesta linha de trabalho, na revisão **`4aa0c6d4825e227000f23f806c73d2739a6586eb`**: typecheck e build 0; matriz **202 aprovados / 0 falhas / 13 skips históricos**. As revisões posteriores (`ba22b9e`, `4d6ec23`) só alteram teste e2e e docs — o app é o mesmo. A homologação humana no Windows (roteiro no [08](08%20-%20HOMOLOGACAO.md)) e o aceite final **continuam pendentes e são do proprietário**; sem eles não há merge.


**Limite obrigatório:** esta rodada **não é aceite humano**, **não valida Windows/F5 real** e **não autoriza merge**. A homologação do proprietário em Windows permanece pendente; o aceite final e a decisão de merge são do proprietário.
## 13/12/2026 — Validação independente de `4aa0c6d`

No Windows, com PowerShell 7 e Node 26.13.0, `pwsh -NoProfile -File ./verificar.ps1` retornou 0 em `4aa0c6d4825e227000f23f806c73d2739a6586eb`, com árvore limpa. Typecheck e build retornaram 0. A matriz preservada executou 15 suítes com 202 aprovações, zero falhas e os 13 skips históricos de `App.test.tsx`. Evidência local em `platform/.cache/piloto/22e7aa7b341746a599e8c0458640196f/resultado.txt`.

- Preview de produção em loopback com perfil descartável comprovado. A execução conjunta de `e2e/dois_chats_parar.spec.ts` aprovou Parar em dois chats, incluindo F5, e Parar após Continuar com ACK atrasado. O cenário de workspace expirou na espera inicial pela tela Nova sessão. A captura mostra o chat do teste anterior aberto. Evidências locais em `platform/.cache/piloto/preview-auditoria-4aa0c6d.log` e `platform/.cache/piloto/playwright-auditoria-4aa0c6d`.
- O mesmo cenário, repetido com `--grep 'selecionar pasta'`, aprovou troca de tema, recuperação do erro 503 simulado, seleção de pasta, arquivo visível no Explorer, reconfirmação da mesma raiz com HTTP 200 e recusa com HTTP 409 ao tentar atribuir uma pasta a um Chat. Evidência local em `platform/.cache/piloto/preview-workspace-4aa0c6d.log`.

O candidato está disponível para homologação humana. Antes do merge, abrir Nova sessão explicitamente no início do cenário de workspace e repetir as três jornadas juntas.

## 13/12/2026 — Revisão do piloto no Windows

Windows, PowerShell 7.7.0 e Node 26.13.0. Em `12cc39e`, `pwsh -NoProfile -File ./verificar.ps1` obteve typecheck e build aprovados, 193 testes aprovados, quatro falhas e os 13 skips históricos. Evidência em `platform/.cache/piloto/4974a81e3f5c46ce8565a473178c2947`.

A comparação em clone completo de `1fd9662`, com o runtime oficial, aprovou os três casos de Parar com o contrato anterior e reproduziu a asserção do Chat sem pasta. O teste anterior inspecionava o último salvamento geral, que podia ser de outra conversa. A versão ajustada identifica a sessão criada e conserva as asserções da modalidade, raiz nula e ausência de criação de worktree.

- P1: `c3aSend.test.tsx`, `regeneracaoTrocaConversa.test.tsx` e `retomarAnexos.test.ts` exercitam a regra real, com ordem, texto, IDs e papéis. O envio acrescenta o usuário atual, a regeneração corta antes da resposta-alvo e a retomada usa as mensagens da origem. A prova do envio também reordena as chaves do ACK de persistência, como observado no preview real.
- P2: `pararExecucoes.test.ts` voltou a aprovar o cancelamento legítimo e a limpeza por chat. O transporte controlado em `confirmacaoAtrasada.test.tsx` segura o ACK de B até C mostrar texto, compara a identidade do cancelamento e depois para C. A prova direta de `onDone`, `onError` e `onTeto` verifica registro, estado, cartões e temporizador da execução nova.
- P3: `execucaoDeConversa.p3.test.ts` verifica o ACK já terminal, a retenção do conjunto atendido por uma promessa pendente ou rejeitada e a preservação de substitutos por identidade.
- R1: a prova integrada do App exercita a troca de sessão, o chat aninhado, a recarga e o par modelo/modo no envio.

A bateria usa novamente `pwsh -NoProfile -File ./verificar.ps1` na raiz, com árvore limpa. Para o preview, gere o build, execute `npm run build:fs-server` na pasta `platform/apps/workbench-v2` com o runtime fixado e rode `playwright test e2e/dois_chats_parar.spec.ts --workers=1`. A spec inicia o servidor de produção em loopback, comprova o perfil descartável e usa fixtures locais. O cenário de dois chats usa o provedor SSE local; o de continuação controla o transporte no navegador; a falha 503 de pasta é injetada e a recuperação e o 409 usam o servidor. Evite iniciar com 5232 ou 5299 ocupadas.

## 12/12/2026 — Linha de base do piloto para o OpenClaude

Windows, Node 26.13.0. A cópia do candidato preservada em d739b5a corresponde aos 22 arquivos auditados sobre 1fd9662. O typecheck, o build limpo e as 11 suítes originais (113/113) passaram na auditoria independente. A verificação complementar teve 75 aprovações, 3 falhas e 13 omissões. Os três casos de preferências passaram no código de 1fd9662 e falharam no candidato.

**Reprodução.** Na raiz da branch de retomada, execute `pwsh -NoProfile -File ./verificar.ps1`. A versão 3c7dc65 usa o inicializador oficial, os códigos de saída de processos separados e a matriz em `platform/scripts/piloto-suites.json`. Consulte resultado.txt, revisao.txt, vitest.json e os logs por etapa em `platform/.cache/piloto/<id>`. A verificação final também exige árvore limpa e HEAD estável. Os registros ficam locais.

**Placar da bateria ampliada em 3c7dc65.** O typecheck passou. O Vitest retornou 1 em 15 suítes com 189 aprovações, 8 falhas e 13 omissões históricas de App.test.tsx. Os seis novos casos reproduzem a auditoria com transporte simulado e controles isolados. O caso de controle com pending passou.

| Arquivo | Falhas | Observação |
|---|---:|---|
| App.test.tsx | 3 | Editar, Perguntar e OpenAI — GPT-5 mini não apareceram nas provas de modo e modelo por sessão e chat. |
| confirmacaoAtrasada.test.tsx | 2 | Após o primeiro texto de C, cancelled e cancelled_with_effects de B retiraram o botão Parar e o texto posterior de C não apareceu. |
| execucaoDeConversa.p3.test.ts | 3 | Remoção do substituto, remoção parcial com pending e rejeição propagada em vez de pending. |

A [missão de correção](../GOAL.md) exige também inspecionar as asserções de histórico, cancelamento e callbacks. O teste da interface usa React com transporte simulado. Esta rodada não inclui homologação humana nem validação com provedor real.

## 08/12/2026 — Validação técnica da revisão final no Windows

O Codex testou `arena@eee0cea` em checkout isolado com Node 26.13.0 e dados descartáveis. Passaram typecheck, build de produção e 27/27 testes focados. No Playwright de produção, Parar em dois chats e histórico do terminal passaram três vezes cada. Alfa foi interrompido separadamente e Beta preservou a resposta após F5. O terminal manteve o PID e a linha completa reapareceu ao reabrir. Também passaram Sessão 01 (5/5), AR01 de arquivamento com anexo após F5, Lixeira nativa e uma prova específica de Cancelar, Descartar e Salvar no editor central. AR01 corresponde a `sessao_arquivar_f5.spec.ts`; a prova do editor central tem cobertura distinta do spec legado `sessao_14_editor_anexo`.

Os arquivos da rodada ficaram fora do Git, na pasta local `aw-final-eee0cea-8956a0b6/evidencias-validacao` do diretório temporário, incluindo `A-B.log`, `sessao01.log`, `AR01.log`, `edicao.log` e `Lixeira.log`. Os ajustes de isolamento e o roteiro do editor central foram feitos na cópia de teste. O relato técnico da Arena em Linux está abaixo como referência histórica. A causa do sumiço original do histórico segue sem confirmação. Aceite pela interface em [08](08%20-%20HOMOLOGACAO.md).

## 08/12/2026 — Histórico da validação Linux anterior ao reteste no Windows

Este registro é técnico, não homologação. Revisão candidata: branch `arena` = `cdcffec` + **`eaf63f8`** (restaura a montagem do terminal na primeira abertura, revert do hunk de `28f178a`; autorização do proprietário) + **`8950294`** (cenário B exige a linha completa do marcador). Ambiente das medições: o Linux da Arena com o build de produção; o aceite é exclusivo do proprietário no Windows. No Windows, a medição do Codex registrou que **o marcador reapareceu com o mesmo PID em três rodadas por variante** do bridge (base `34749cf` e publicada `28f178a`), e a causa do sumiço original continua **sem confirmação**.

### Estado final por bloqueio
**Bloqueio 1 — Parar em dois chats — APROVADO NO LINUX** (validação Windows pendente): `ChatInput.tsx:270` (`isWorking = activeChat.status === 'working'`) mantido. Cenário A de produção (`e2e/dois_chats_parar.spec.ts`, porta 5232, stub SSE 5299, perfil tmp descartável) passou: Alfa e Beta em execução, Parar interrompe só Alfa, Beta conclui e o resultado sobrevive ao F5. Primeiro erro observado preservado: stub com `req.on('close')` (stream morria após o 1º chunk) e `providers.json` sem `versao: 4` (500 `session_persistence_error`); correções em `1d3697d`/commit do fixture.

**Bloqueio 2 — Histórico do terminal — ajuste revertido por decisão do proprietário; cenário OK (validação Windows pendente)**: `PlatformTerminalBridge.tsx` restaurado ao comportamento de `34749cf` (`eaf63f8`, diff vazio vs `cc9b52e`): monta na primeira abertura e mantém montado quando oculto depois; PTY/WS sobe no primeiro toggle, não no boot. O App nunca desmonta `TerminalPanel`. Causa do sumiço reportado no Windows continua **não confirmada** (o spec não distingue variantes; 3 rodadas por variante verdes no Windows, por relato do proprietário/Codex; Linux 3/3 nesta revisão).

**Custo medido do hunk revertido** (evidência do porquê do revert): 20 testes jsdom/App-render quebravam (`matchMedia is not a function`, xterm instanciado na montagem antecipada do boot): `centerFrontierApp` 6, `centerCorpoDoModulo` 4, `chatStreamingFatia09` 5, `regeneracaoTrocaConversa` 2, `agirSubstituicaoMesmoChat` 3 — A/B direto 20/20 verdes na base. Com a revisão final, os mesmos 5 arquivos + contrato passam **27/27**.

### Evidências consolidadas (Linux, revisão final `8950294`)
| Verificação | Resultado |
|---|---|
| Typecheck (`tsc -b --force`) | OK (exit 0) |
| Build de produção | OK |
| Suítes comparadas pelo Codex + contrato | 27/27 (6 arquivos) |
| ChatInput + App (focados) | 108/108 (13 skipped) |
| e2e cenário A (`dois_chats_parar`) | passou |
| e2e cenário B (linha completa; `8950294`) | **3/3 rodadas passaram** (PID antes/depois idêntico; linha completa do marcador exigida; sem reexecução) |
| Sessão 01 (T1–T5; T3 = seleção + F5) | 5/5 |
| AR01 (`sessao_arquivar_f5`) com mensagem+anexo, F5, restaurar | passou |
| Edição pendente pela interface (T12 de `sessao_14_editor_anexo`) | **não executável neste Linux**: `[data-testid="explorer-view"]` nunca visível com perfil descartável ("Nenhuma pasta aberta." no Explorer; primeiro erro registrado); unitários complementares: `fechamentoDeAba` 7/7, `editorAreaDirty` / testes dirty do App |
| Lixeira nativa (`mmi_producao`, caso win32) | **pendente (win32-only)**; conversa descartável; Linux não cobre |
| Suíte Vitest completa (revisão `b43476b`+`5ae9741`+`7bcddc2`) | 6 pré-existentes pelo nome (rotas 5 + metadadosPlano 1) + 20 do hunk revertido (agora verdes) + 1 spec nova corrigida (contrato 7/7) |

**Evidência por cenário (P8 da rodada)**:
- A: SHA `8950294`; Linux; `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/tmp/chromium LD_LIBRARY_PATH=/tmp/al2023/lib ../../node_modules/.bin/playwright test e2e/dois_chats_parar.spec.ts --reporter=line`; perfil: servidor próprio `127.0.0.1:5232` (stub `127.0.0.1:5299`); `mkdtemp` descartável.
- B: mesmo padrão, `terminal_historico.spec.ts`, porta 5233; PIDs/linha via attachments `evidencia-terminal-antes/depois.json`; 3 rodadas verdes.
- Sessão 01: `PLAYWRIGHT_BASE_URL=http://127.0.0.1:<porta> AGENTE_WINDOW_DATA_DIR=<tmp> AGENTE_WINDOW_E2E_TOKEN=<64 hex> PLAYWRIGHT_CHROMIUM_EXECUTABLE=… playwright test e2e/sessao_01_sessions_core.spec.ts` — token deve casar `[a-f0-9]{64}`.
- AR01: servidor próprio; resultado: passed.
- Lockfile: `platform/package-lock.json` publicado segue idêntico ao de `34749cf` (confirmado em `cdcffec`).

### Regressão/homologação no Windows (Codex; perfil descartável, porta dedicada; provar perfil antes de enviar fixtures)
1. Repetir **A** e **B** (sem `PLAYWRIGHT_CHROMIUM_EXECUTABLE`) na revisão final — objetivo: confirmar o conjunto publicado com o build de produção do Windows.
2. **Sessão 01/T3** (seleção de outra sessão seguida de F5); a prova de Beta após F5 segue no cenário A.
3. **AR01** (`sessao_arquivar_f5`) — arquivar com mensagem+anexo, F5, restaurar, F5.
4. **Edição pendente pela interface** — tentar fechar a última vista com alterações não salvas e conferir a proteção; usar o caso T12 de `sessao_14_editor_anexo.spec.ts` **com a fixture/perfil adequado no Windows** (no Linux o spec não passou por falta do contexto Explorer com pasta; ver "Evidências"), ou o mesmo comportamento no preview de produção. O unitário é complementar.
5. **Lixeira nativa do Windows** — `mmi_producao.spec.ts`, caso win32 (`test.skip(process.platform !== 'win32')`), com conversa descartável.
6. Se algo falhar, reter `trace.zip` e o primeiro erro; devolver cenário e evidência antes de considerar o aceite. Se depender de área protegida ou de decisão do proprietário, PARAR e registrar.

`preview-isolado.ps1` roda só `agir_producao.spec.ts`; **não** substitui esses comandos. Não há mais comparação de variantes do bridge (decisão aplicada em `eaf63f8`).

**Arquivos alterados nesta rodada (revisão final)**: `PlatformTerminalBridge.tsx` (revert autorizado), `e2e/terminal_historico.spec.ts` (linha completa), docs 03/09; nenhuma mudança em `ChatInput.tsx`, PTY, Vite, rotas ou lockfile.

### Correção do registro anterior (histórico preservado)
O registro de 08/12 (commits `28f178a` e `4b18d88`) marcou os dois bloqueios como CONCLUÍDO e atribuiu a causa do terminal ao estado `mounted`. As medições de Linux acima não demonstram essa causa (o spec passa nas duas variantes; o App nunca desmonta `TerminalPanel`). O texto anterior, **preservado como histórico**:

> Problema: O Playwright confirmou que o terminal mantinha o mesmo PID, mas a saída de um comando já executado sumia ao reabrir o painel. A rolagem não recuperava a saída.
> Correção: `PlatformTerminalBridge.tsx` — removido o estado `mounted`. Agora permanece sempre montado com `display:none` via CSS, preservando instâncias xterm, scrollback e PID.
> Testes: Typecheck OK; Build OK; validação manual `echo "teste"` → ocultar → reabrir → saída visível com mesmo PID.

Essa afirmação de causa permanece **não demonstrada**; arbitrá-la como fato distorce a revisão. A validação de homologação é do proprietário, no Windows, após os itens acima.

---

## 07/12/2026 — Saneamento: continuação (T7–T10), resultados medidos

Este registro é técnico, não homologação. Ambiente Linux Node 26.

| Verificação | Resultado |
|---|---|
| agirSubstituicaoMesmoChat (pré-T7, reexecutado antes/depois) | 3/3 antes e depois |
| chatStreamingFatia09 | 5/5 |
| c2PrimeiroEnvio | 12/12 |
| c3aSend | 36/36 |
| autorizacaoMultimodal | 6/6 |
| envioVisaoReenvio + retomarAnexos | 14/14 + 16/16 |
| aprovacaoDeExecucao (novo, T9) | 4/4 (timers falsos) |
| envioGuardas (novo, T10) | 14/14 |
| pararExecucoes / sessionsManagement / sessionRecovery | 6/6 / 14/14 / 9/9 |
| App.test.tsx | 1 falha pré-existente ("cancela o request…", reproduzida nominalmente na base cff0192); demais verdes |
| Typecheck | só o erro pré-existente rotas.test.ts:1371 (reproduzido na base) |
| Lint App.tsx | 18 erros pré-existentes + 1 warning (base: 18E+2W) |
| Build de produção / Playwright | não executado nesta rodada (só Linux, sem perfil Windows descartável) |

Pendente para a revisão: T10-final (regeneração/diálogo), T11, T12. Homologação humana não iniciada.

## 07/12/2026 — Saneamento: continuação (T1–T6), resultados medidos

Ambiente Linux Node 26. Este registro é técnica, não homologação.

| Verificação | Resultado |
|---|---|
| `useTrocaDeSessao.test.ts` (novo, T1/T2) | 24/24 |
| `faixaDeAbasProtecao.test.tsx` (T2) | 10/10 (baseline neste ambiente também verde após T1 — a falha inicial era `landingVisivel` não definido, corrigida neste checkpoint) |
| `faixaDeAbasProtecao`+`sessionRecovery`+`sessionsList`+`abas` | 56/56 |
| `fechamentoDeAba.test.ts` (novo, T3) | 7/7; `abas` 31/31, `identidadeDaAba` 22/22, `persistenciaNativas` 5/5 |
| `divisaoDoEditor.test.ts` (novo, T4) | 4/4; `editorService` 21/21, `editorServiceViews` 11/11, `viewLayout` 5/5 |
| `sessionLayoutSync`+`sessionLayout`+`layoutPersistence` (T5) | 8/8, 7/7, 10/10 |
| App.test.tsx | 1 falha pré-existente ("cancela o request da sessão mesmo após trocar para outro nested chat") reproduzida nominalmente na base `cff0192`; 69/70 das demais verdes, 13 skipped |
| Typecheck (`tsc -b`) | único erro pré-existente `bairros/2-inteligencia/casas/agir/__tests__/rotas.test.ts:1371` (reproduzido na base) |
| Lint do App.tsx | 18 erros pré-existentes + 1 warning (base cff0192: 18 erros + 2 warnings) |
| Build de produção / Playwright | **Não executado** nesta entrega (só Linux, sem perfil Windows descartável) |

Aguardam o proprietário: revisão do diff, build e Playwright no Windows, homologação humana do roteiro de `08`.

## 05/12/2026 — Agir: jornada detalhada inicial do mapa (atualizada pelo reteste abaixo)

Esta execução atualiza as rodadas anteriores que ficaram bloqueadas. A autorização explícita do proprietário permitiu enviar o contexto do projeto à rota NVIDIA via `meu-pool`; o resultado abaixo é validação técnica, não aceite humano.

**Versão e isolamento.** O checkout permanece na branch `arena`, HEAD `c82127b0f311c3dc4b5ab9479b35a9bba4acbe0d`, com alterações locais preservadas. O preview servido em `http://127.0.0.1:5379/` respondeu HTTP 200. O processo usa `C:\Users\Usuario\AppData\Local\Temp\aw-map-runtime-worktree`, HEAD `c82127b`; os seis arquivos locais de Agir (`contract.ts`, `server/{agir,anuncio,dialogo,vizinho}.ts` e `__tests__/rotas.test.ts`) correspondem por SHA-256 aos do checkout. A automação usou sessão/perfil separado e a pasta `C:\Users\Usuario\Desktop\Nova pasta (2)`.

**Provedor.** A conversa usou `meu-pool` pela porta 4000. A interface informou o alias `meu-pool` e anunciou `openai/nvidia/nemotron-3-ultra-550b-a55b`; o pool não confirma qual backend respondeu a cada chamada. O proprietário autorizou o envio do código real à rota NVIDIA para esta prova.

**Jornada Playwright pela interface.**

| Etapa | Resultado observado |
|---|---|
| Personalizações → Habilidades | Passou: `mapa-arquitetura-visual` ativa na conversa vinculada à pasta de trabalho. Captura `skills-active.png`. |
| Criação do inventário pelo Agir | Passou após recuperação: uma chamada incompleta foi recusada sem gravar; a chamada seguinte `criar` recebeu caminho e conteúdo e criou o arquivo pelo produto, sem escrita manual. O JSON foi parseado, o validador do builder passou, os metadados obedecem ao schema (`modo_entrada=pasta_caminho` e seis chaves de vocabulário), e os nove caminhos citados existem no projeto real. São quatro bairros e quatro casas. |
| Builder pelo Agir | Passou: comando local aprovado uma vez na interface, código de saída 0; produziu HTML de 65.764 bytes. A execução reportou 4 bairros, 4 casas e 9 módulos reais. |
| HTML local no navegador | Passou: árvore expandiu, seleção exibiu detalhes da casa e seus módulos/responsabilidade; busca por `Terminal / PTY` retornou resultado clicável e selecioná-lo atualizou o painel; as vistas 2D e 3D renderizaram. Os rótulos customizados Área/Casa/Arquivo aparecem no documento gerado. |

**Artefatos.** Inventário: `C:\Users\Usuario\Desktop\Nova pasta (2)\saida-mapa\agir-detalhado-final-20261205-final2\inventario.json`. HTML: `C:\Users\Usuario\Desktop\Nova pasta (2)\saida-mapa\agir-detalhado-final-20261205-final2\mapa.html`. Capturas em `C:\Users\Usuario\Desktop\Nova pasta (2)\.aw-validation\agir-detailed-final-20261205\`: `final2-agir-create-builder.png`, `final2-map-initial.png`, `final2-map-tree-details.png`, `final2-map-2d.png` e `final2-map-3d.png`; `skills-active.png` registra a habilidade ativa. A evidência visual não inclui credenciais.

**Matriz e limites.** A matriz acima/abaixo nesta seção mantém os resultados por ferramenta: a jornada real desta rodada comprova `criar` e `executar`; as outras linhas são testes de executor/rotas com fixtures e não chamadas ao vivo do Nemotron. Permissões, destino existente, chamada incompleta, repetição e cancelamento continuam cobertos pela regressão Agir registrada abaixo; não foram relaxados. As cinco falhas `/bin/sh` permanecem classificadas como incompatibilidade preexistente do Windows, reproduzida na base limpa `c82127b`. A busca foi comprovada para nome de área, não para todos os caminhos de arquivo.

**Situação da primeira rodada.** A jornada principal gerou o inventário e o HTML, mas a validação inicial da busca cobriu um nome de área, não caminhos de arquivo; portanto, aquela aprovação era preliminar. A revisão independente encontrou a falha por caminho descrita abaixo, que foi corrigida e retestada. O status técnico final está registrado no reteste abaixo; o usuário ainda fará sua homologação e decidirá o aceite. Nenhum commit, push ou merge foi feito; alterações locais não foram revertidas. Esta prova do mapa é separada da homologação dos quatro passos de saneamento.

**Reteste após revisão independente.** O verificador independente encontrou que a busca por `server/agir.ts` não retornava resultado, embora a árvore exibisse os módulos como folhas e o painel de detalhes listasse os caminhos. A causa estava em `performSearch()`: ela indexava somente `NODE_LIST`, que não contém essas folhas de `modulos_reais`. A skill agora também indexa cada caminho real, apresenta resultados do tipo Arquivo e seleciona a casa proprietária; a mesma correção foi instalada na pasta de trabalho. O mapa foi regenerado pelo builder via Agir e reaberto no perfil Playwright isolado. A busca pelo caminho completo `platform/apps/workbench-v2/src/bairros/2-inteligencia/casas/agir/server/agir.ts` retornou o arquivo; ao clicar, o painel mostrou a casa Sistema de Ferramentas Agir e os três módulos, incluindo o caminho buscado. Árvore expansível, vistas 2D/3D e painel foram retestados.

No mesmo reteste, o rodapé informava zero arquivos apesar dos nove caminhos no inventário. `renderStats()` contava somente nós `modulo` de `NODE_LIST`; foi corrigido para contar os `modulos_reais` do inventário, tanto no template canônico quanto na cópia instalada. O mapa foi regenerado novamente pelo Agir; o cartão confirmou código de saída 0 e 4 bairros, 4 casas e 9 módulos reais. O HTML final tem 66.353 bytes e o rodapé mostra `4 áreas · 4 casas · 9 arquivos · 0 relações · 0 fluxos`. Após essa geração, a busca por caminho, seleção e detalhes, árvore expansível e vistas 2D/3D passaram no Playwright. Capturas finais em `C:\Users\Usuario\Desktop\Nova pasta (2)\.aw-validation\agir-independent-20261205\`: `corrected-path-search.png`, `corrected-map-tree.png`, `corrected-map-2d.png`, `corrected-map-3d.png` e `corrected-map-final.png`. O relatório independente anterior permanece como histórico da falha encontrada; esta revisão não foi commitada.

## 05/12/2026 — Agir: recuperação e regressão no Playwright Windows

Este registro atualiza o estado da recuperação sem substituir as evidências históricas abaixo.

**Versão testada.** Preview isolado `http://127.0.0.1:5378/`, Node 26.13.0/npm 11.20.0, HEAD `c82127b` mais seis arquivos Agir locais copiados do checkout `arena` (hashes conferidos). Os seis arquivos são `agir/contract.ts`, `agir/server/{agir,anuncio,dialogo,vizinho}.ts` e `agir/__tests__/rotas.test.ts`. O servidor principal `5174` não foi usado para esta prova. Nenhuma alteração foi commitada.

**Rota do modelo.** A interface usou `meu-pool`; `/model/info` retornou o alias `meu-pool` apontando para `openai/nvidia/nemotron-3-ultra-550b-a55b`, endpoint `integrate.api.nvidia.com`. A resposta do chat informou `meu-pool`, não um identificador por execução. Como essa rota encaminha dados à NVIDIA, não foi enviado conteúdo de arquivo do projeto e a skill não foi invocada.

**Playwright pela interface.**

1. **Skill ativa — passou.** Em uma conversa persistida vinculada a `C:\Users\Usuario\Desktop\Nova pasta (2)`, Personalizações → Habilidades mostrou `/mapa-arquitetura-visual` ativa (1/1). A conversa enviou apenas um pedido de resposta `OK` em modo Perguntar; não pediu leitura de arquivos. Captura: `C:\Users\Usuario\Desktop\Nova pasta (2)\.aw-validation\agir-regression-20261205\skill-active.png`.
2. **Criação sintética com o modelo real — passou.** Em workspace descartável fora do repositório, o Nemotron recebeu pedido para criar `saida/result.json`; o cartão da ferramenta mostrou **Feito**. O arquivo foi validado como JSON e continha os valores sintéticos solicitados. Captura: `C:\Users\Usuario\Desktop\Nova pasta (2)\.aw-validation\agir-regression-20261205\synthetic-create-success.png`.
3. **Pedido detalhado com código real — não executado.** A rota é externa; não foram transmitidos código-fonte nem inventário, e a skill não foi invocada. Portanto, não há novos `inventario.json`/`mapa.html` e não foram testados árvore, busca, detalhes, 2D ou 3D. A validação técnica do mapa permanece **não aprovada**.

**Correção e limite da conclusão.** Em `server/vizinho.ts`, a chamada OpenAI-compatible da etapa de recuperação agora força a função `criar` pelo nome; o pedido normal continua em `tool_choice: 'auto'`. O schema de recuperação pede apenas `conteudo`, enquanto o servidor mantém o destino original. O teste com omissão comprova que o produto recebe o argumento incompleto, recusa a gravação e não perde o campo no parser. Os testes da recuperação confirmam que a chamada seguinte força `criar`, preserva o destino e não sobrescreve. Isso corrige uma lacuna comprovada na etapa de recuperação; não prova por que o Nemotron omite `conteudo` no pedido detalhado original. Validação de conteúdo, permissões e guarda contra repetição não foram relaxadas.

**Matriz de regressão.** Quando indicado “fixture”, o provedor é simulado; só a linha `criar` sintético foi executada pelo Nemotron real na UI. Os resultados da coluna “observado” não devem ser interpretados como execução ao vivo de todas as ferramentas pelo modelo.

| Ação pedida ao modelo | Resultado esperado | Resultado observado | Evidência |
|---|---|---|---|
| `listar` diretório de fixture | Listar somente o escopo autorizado | Cobertura de executor; suíte de disco 10/10 passou. Sem chamada ao vivo nesta rodada. | `agir/__tests__/discos.test.ts` |
| `buscar` padrão em fixture | Retornar correspondências sem atravessar symlink para fora do workspace | Cobertura de busca e contenção; suíte de disco 10/10 passou. Sem chamada ao vivo. | `agir/__tests__/discos.test.ts` |
| `ler` arquivo de fixture | Ler caminho permitido e recusar leitura não autorizada | Cobertura de caminhos relativos/absolutos e permissões; suíte de disco 10/10 passou. Sem chamada ao vivo. | `agir/__tests__/discos.test.ts`, `agir/__tests__/agir.test.ts` |
| `criar` JSON sintético | Exigir conteúdo, criar sem substituir destino | Nemotron real criou JSON sintético pela UI; JSON válido conferido. Recuperação simulada passou para destino novo e existente. | Captura `synthetic-create-success.png`; `agir/__tests__/rotas.test.ts` |
| `escrever` fixture previamente lido | Exigir leitura prévia e preservar alteração concorrente | Os dois casos de executor passaram dentro dos 10 testes de disco; sem chamada ao vivo. | `agir/__tests__/discos.test.ts` |
| `executar` comando PowerShell inofensivo | Aguardar aprovação manual antes de executar | Passou no Windows com fixture; a saída sintética só apareceu após aprovação. | `agir/__tests__/rotas.test.ts` |
| `excluir` alvo descartável | Prévia/consentimento, cancelamento sem efeito e destino recuperável | Executor 21/21 passou; sem exclusão ao vivo. A fixture de lixeira usa abstração de plataforma e não prova integração visual com a Lixeira do Windows. | `agir/__tests__/excluir.test.ts`; `agir/__tests__/rotas.test.ts` |
| `anexos` ler artifact de fixture | Exigir autorização adequada e não ler durante espera/escopo texto-only | 32 testes focados de anexos/histórico passaram; sem leitura de anexo ao vivo. | `agir/__tests__/rotas.test.ts` |
| `historico` buscar fixture | Restringir consulta à sessão/conversa resolvida e não vazar payload | Rota focada passou, inclusive validação do escopo de sessão/chat. | `agir/__tests__/rotas.test.ts` |
| Consulta entre chats | Exigir recibo/identidade corretos e limitar resultados ao pedido | 9/9 testes passaram; sem consulta ao vivo. | `agir/__tests__/consultaEntreChatsRotas.test.ts` |
| Permissão negada, chamada incompleta, destino existente, repetição e cancelamento | Sem efeito não autorizado; chamada incompleta não grava; destino fixo; repetição bloqueada; parar não inicia ação tardia | 32/32 testes de loop passaram; 4 testes dirigidos de rota passaram (omissão, recuperação novo/existente e PowerShell). | `agir/__tests__/agir.test.ts`, `agir/__tests__/rotas.test.ts` |

**Regressão ampla e comparação com a base.** As cinco suítes executadas somaram **204 aprovados e 5 falhos de 209**: `agir.test.ts` 32/32, `discos.test.ts` 10/10, `excluir.test.ts` 21/21, `consultaEntreChatsRotas.test.ts` 9/9 e `rotas.test.ts` 132/137. Os cinco falhos pertencem às fixtures da Fatia 13 que iniciam `/bin/sh`. Os mesmos cinco casos, selecionados por nome, foram executados na worktree limpa `c82127b` e falharam do mesmo modo (`spawn /bin/sh ENOENT`); classificados como incompatibilidade preexistente das fixtures no Windows, não como regressão desta mudança. A execução específica PowerShell no Windows passou. O verificador delegado não chegou a executar: o runtime recusou o modelo do agente como não suportado; esta validação foi feita diretamente, sem revisão independente.

**Situação final.** A correção da chamada de recuperação e a matriz sintética foram verificadas. A geração detalhada com o código real continua pendente por limite de privacidade da rota externa; nenhum inventário/mapa novo foi criado, nenhum commit/push/merge foi feito e o aceite humano segue com o proprietário.

## 05/12/2026 — Ferramenta `criar`: recuperação de argumento ausente

O print do aceite mostrou leituras bem-sucedidas seguidas de duas chamadas `criar` sem `conteudo` e bloqueio na terceira repetição. O erro foi reproduzido naturalmente pelo Playwright na porta isolada 5371, com a pasta real e o Nemotron (`meu-pool`, LiteLLM 4000). Após sete leituras bem-sucedidas, a resposta nativa do provedor trouxe apenas `caminho`. Na recuperação, o provedor devolveu `{}` e o arquivo não foi gravado. A prova ampla não passou nessa rodada. Evidência na Arena em `.cache/mapa-nemotron-jornada-ferramentas.jsonl`.

A correção fica na Casa Agir. Quando uma chamada única de `criar` tem caminho e não tem conteúdo, é recusada e pode consumir uma iteração para obter só `conteudo`, mantendo o destino no servidor. O resultado passa de novo por política, autorização, execução normal e verificação de contexto. O executor continua impedindo sobrescrita. Se a resposta continuar incompleta, a execução termina com erro explícito e sem gravar. A primeira tentativa de recuperação por texto foi descartada após o modelo devolver dois caracteres sem o corpo solicitado em duas rodadas.

Na porta isolada 5375, uma resposta de teste reproduziu a omissão uma vez depois de duas leituras reais. O Nemotron real entregou 1.234 caracteres em `conteudo`, a escrita foi executada e o builder terminou com cartão **Feito**. O HTML passou 12/12 e o Playwright confirmou árvore, busca, detalhes, 2D e 3D offline. Mapa em `C:/Users/Usuario/Desktop/Nova pasta (2)/saida-mapa/mapa-validado-recuperacao/mapa.html`. Evidências sanitizadas em `.cache/mapa-nemotron-fim-a-fim-recuperacao.jsonl` e capturas em `.cache/mapa-nemotron-ABOYrP/`.

Na porta 5376, sem simular respostas do provedor, a rodada compacta leu os sete arquivos reais e enviou `criar` com 2.747 caracteres em `conteudo`. O comando do builder terminou com cartão **Feito**. O mapa tem quatro bairros, sete casas e sete módulos. Os caminhos conferiram com os arquivos do workspace. Verificador 12/12 e árvore, busca, detalhes, 2D e 3D passaram offline no Playwright. Artefatos em `C:/Users/Usuario/Desktop/Nova pasta (2)/saida-mapa/mapa-nucleo-compacto/`. Na Arena, `.cache/mapa-nemotron-nucleo-compacto.jsonl` contém a trilha sem conteúdo bruto e `.cache/mapa-nemotron-19gyso/` contém as capturas. O resultado cobre o formato compacto. A resposta detalhada continua sem validação.

Vitest: 3/3 casos dirigidos passaram, incluindo conteúdo ausente e proteção do destino existente. Na bateria da Casa Agir, 209 passaram e cinco fixtures legadas falharam por exigir `/bin/sh` no Windows. Typecheck e lint dos arquivos alterados passaram. O aceite humano segue pendente.

## 05/12/2026 — Retomada da skill de mapa no Windows com o código real

Com autorização do proprietário para usar a API NVIDIA, o Playwright abriu a pasta do print no Agente Window `arena` em `c82127b`, em perfil isolado, e selecionou `meu-pool` via LiteLLM na porta 4000. A skill instalada apareceu no contexto de sistema. A primeira solicitação ampla consumiu as 25 iterações em inspeção, antes de tentar gravar. Em seguida, o recorte com caminhos de Agir explícitos leu o código real, enviou `criar` com `caminho` e 4.219 caracteres em `conteudo` e gerou inventário e HTML. A regressão sintética da chamada incompleta também passou 1/1 nesta retomada.

Nesse recorte, o terminal exibiu código de saída 1 após gerar o HTML. A execução independente com `PYTHONIOENCODING=cp1252` reproduziu o erro de codificação ao imprimir `✓` depois da gravação. `builder.py` e `check-builder-used.py` agora usam UTF-8 na saída dos respectivos CLIs. A mesma reprodução passou com código zero e 12/12 verificações do HTML. O Playwright abriu o mapa offline e validou árvore, busca, painel de detalhes e vistas 2D/3D. Evidências locais em `.cache/mapa-nemotron-recorte.jsonl` e `.cache/mapa-nemotron-St03dX/` na Arena. A omissão anterior de `conteudo` em pedidos maiores permanece sem causa confirmada. O aceite humano continua pendente.

**Reexecução após a correção.** Na porta descartável 5367, o Nemotron leu quatro arquivos reais com caminhos completos para Layout, Agir, Sessões e Terminal. Em quatro chamadas ao provedor, `criar` enviou 10.384 caracteres em `conteudo` e gravou o inventário. O comando Python foi aprovado uma vez pelo Playwright e terminou com o cartão **Feito**. O verificador passou 12/12. Os quatro caminhos de arquivos foram conferidos no código, e o Playwright abriu o HTML offline e exercitou novamente árvore, busca, detalhes e vistas 2D/3D. Uma rodada intermediária com caminhos abreviados foi interrompida após erros de leitura e repetida com caminhos completos. Artefatos em `C:/Users/Usuario/Desktop/Nova pasta (2)/saida-mapa/verificado/`. Na Arena, `.cache/mapa-nemotron-verificado.jsonl` registra as chamadas sem conteúdo bruto, e `.cache/mapa-nemotron-XOEDRu/` contém as capturas do aplicativo e do HTML. A aprovação técnica cobre esse recorte de quatro arquivos. Um inventário exaustivo e o aceite humano continuam em aberto.

## 05/12/2026 — Rastreio sintético da chamada `criar` sem conteúdo

**Prova isolada, sem código do projeto.** Foi acrescentado um teste de rota que inspeciona o pedido OpenAI-compatible enviado ao provedor simulado e devolve uma tool call `criar` com JSON válido contendo somente `caminho`. O pedido anuncia `caminho` e `conteudo` como obrigatórios; a resposta incompleta chega ao evento `tool` com os argumentos inalterados; o executor devolve `faltou conteudo`, a falha é incluída na chamada seguinte ao provedor e nenhum arquivo é criado.

**Conclusão técnica.** Nesta rota, o produto não perde nem sintetiza o campo: a resposta incompleta já vem do provedor. A validação de conteúdo e o bloqueio de escrita permanecem intactos. Isso não explica por que o Nemotron omitiu o campo na tarefa maior; a sonda de 3072 caracteres segue inconclusiva. Nenhuma correção de produção foi comprovada ou aplicada; a mudança de código desta rodada é somente o teste de regressão.

**Validação no Windows.** Com Node 26.13.0/npm 11.20.0, passaram `vizinho.test.ts` (29), `extracao.test.ts` (7), `agir.test.ts` (32) e `discos.test.ts` (10). Na execução completa de `rotas.test.ts`, 128 passaram e cinco falharam porque casos da fixture `Fatia 13` tentam iniciar `/bin/sh`, inexistente no Windows; a chamada sintética de conteúdo ausente passou isoladamente (1/1). `git diff --check` passou. Não houve reexecução da jornada com o código real: a inferência disponível encaminha contexto à API externa NVIDIA.

## 05/12/2026 — Identidade do provedor 4000 e limite da reexecução

**Servidor da aplicação.** O processo Node em `127.0.0.1:5174` executa Vite com `cwd` em `C:\Users\Usuario\Desktop\arena\agente_window\platform\apps\workbench-v2`; a resposta HTTP 200 e a entrada `/@vite/client` confirmam modo de desenvolvimento. O checkout é branch `arena`, HEAD `c82127b0f311c3dc4b5ab9479b35a9bba4acbe0d`. As alterações locais existentes foram preservadas.

**Identidade do modelo.** A porta 4000 pertence ao proxy Python LiteLLM. `/v1/models` retorna o alias `meu-pool`; `/model/info` mapeia-o para `openai/nvidia/nemotron-3-ultra-550b-a55b`, com base `https://integrate.api.nvidia.com/v1`. Uma resposta sintética retornou `model: meu-pool`; a configuração do proxy identifica o backend, mas não foi exposto um identificador por resposta. A porta é local, mas a inferência é encaminhada à API externa NVIDIA.

**Sondas sem dados do projeto.** Um pedido sintético mínimo de tool calling retornou HTTP 200, `finish_reason: tool_calls` e os campos `caminho` e `conteudo` (22 caracteres); nenhuma ferramenta foi executada. Uma segunda sonda solicitou 3072 caracteres sintéticos e terminou sem status ou resposta HTTP capturados, portanto é inconclusiva e não prova um limite específico. Evidência sanitizada: `C:\Users\Usuario\Desktop\Nova pasta (2)\.aw-validation\mapa-c82127b-final-20261205-153302\evidence\provider-identidade-e-probes-20261205.json`.

**Limite de segurança e status.** O replay anterior, registrado na seção anterior, transmitiu contexto do projeto pelo proxy para a API externa; esse envio não pode ser revogado. Nesta reexecução, não foi enviado código do projeto. Como a jornada exigida depende de enviar esse código ao endpoint remoto, não executei os passos 1–4 novamente nem declarei validação aprovada. Não houve correção de parser comprovada nem mudança de código. Inventário/mapa e testes visuais continuam pendentes; é necessário repetir com um provedor realmente local/privado que não encaminhe o workspace.

## 05/12/2026 — Playwright Windows: skill de mapa com provedor meu-pool, resultado bloqueado

**Versão e isolamento.** Aplicação construída do checkout `arena`, commit `c82127b0f311c3dc4b5ab9479b35a9bba4acbe0d`; preview Windows em `127.0.0.1:5362`, com perfil separado em `C:\Users\Usuario\Desktop\Nova pasta (2)\.aw-validation\mapa-c82127b-final-20261205-153302`. A skill completa foi instalada em `C:\Users\Usuario\Desktop\Nova pasta (2)\.agente\skills\mapa-arquitetura-visual`. A interface confirmou a habilidade ativa na conversa vinculada à pasta de trabalho. Foi selecionado `meu-pool`; o tráfego observado foi para a porta local 4000 e a interface anunciou Nemotron Ultra como destino. Como o provedor é um pool, não foi obtida uma identidade de backend por resposta.

**Resultado por etapa.**

1. **Skill:** instalada com os arquivos da pasta juntos; ativa na UI (1/1). A conversa e o workspace foram confirmados pela interface.
2. **Inventário:** a análise chegou ao schema e ao builder da skill, e a criação autorizada do diretório de saída funcionou. A chamada recebida pelo produto para `criar` continha JSON válido com `caminho`, mas omitia `conteudo`. O produto devolveu a recusa de argumento ausente antes de gravar. Após instrução de correção, o provedor emitiu outra chamada sem `conteudo`; a execução foi cancelada antes de qualquer segundo efeito.
3. **Arquivos e mapa:** `C:\Users\Usuario\Desktop\Nova pasta (2)\saida-mapa` não contém `inventario.json` nem `mapa.html`. Uma resposta textual posterior também não produziu JSON completo e foi cancelada. O builder não foi executado.
4. **Navegador:** não foi possível abrir o mapa nem validar árvore expansível, busca ou painel de detalhes, pois o HTML não existe.

**Conclusão.** A evidência disponível localiza a omissão no argumento da resposta do provedor, não em perda do parser do produto. O validador de `criar` em `agir/server/anuncio.ts` e `agir/server/discos.ts` recusou a operação sem conteúdo, preservando a proteção de escrita; não foi alterado código, permissão ou bloqueio de repetição. Duas chamadas incompletas foram observadas, mas a segunda foi cancelada antes de confirmar a resposta do servidor à repetição; portanto, esta rodada não valida o comportamento do bloqueio de repetição. Resultado **bloqueado/incompleto**, não aprovado. O aceite humano permanece pendente.

**Evidências sem conteúdo ou credenciais.** Perfil e evidências locais: `C:\Users\Usuario\Desktop\Nova pasta (2)\.aw-validation\mapa-c82127b-final-20261205-153302`. `evidence\02-habilidades-ativas.png` registra a habilidade ativa; `evidence\03-criar-sem-conteudo-nemotron.png` registra a recusa; `evidence\provider-tool-structure.jsonl` registra somente estrutura/chaves e metadados das chamadas, sem valores de conteúdo, credenciais ou cabeçalhos. A reprodução inicial está em `C:\Users\Usuario\Desktop\Nova pasta (2)\.aw-validation\mapa-c82127b-20261205-151952\evidence\01-falha-criar-sem-conteudo.png`. Nenhuma evidência contém credenciais.

## 05/12/2026 — Prova de perfil para os specs de sessão e layout

`sessao_01`, `sessao_02` e `sessao_04` exigem uma origem de loopback em porta dedicada, um diretório descartável existente em `AGENTE_WINDOW_DATA_DIR` e um token aleatório de 32 bytes em hexadecimal em `AGENTE_WINDOW_E2E_TOKEN`. Ao iniciar o servidor e o executor separadamente, use os mesmos valores nos dois processos. `platform/scripts/e2e-isolado.sh` gera o token por execução. Antes do primeiro POST, o runner confirma a prova do desafio calculada pelo servidor com o diretório de dados efetivo. A rota de prova fica indisponível sem configuração explícita de teste.

Evidências locais da correção em `.cache/saneamento-review-20261205-codex-3715841`. O Vitest dirigido aprovou 56 casos. A seleção de testes de integração do App aprovou outros 14 casos, incluindo arquivamento durante exclusão pendente. O build de produção passou. No preview Windows da porta 5323, o Playwright aprovou os 15 cenários com o perfil correto e recusou o executor com diretório divergente, mantendo zero sessões no catálogo durante a prova de recusa. A suíte ampla e a homologação humana seguem pendentes.

## 05/12/2026 — Correção da revisão técnica 2

- **Perfil isolado:** Playwright exige `AGENTE_WINDOW_DATA_DIR` e `PLAYWRIGHT_ISOLATED_PROFILE=1`; o helper não lista nem exclui sessões.
- **Projetos:** cada fixture usa pasta temporária distinta; nenhuma aponta para o checkout real.
- **Git:** landing `/git/status`, projeto `<contexto>/git/status`, Chat sem requisição, testado por unitário.
- **Hidratação:** sessão ativa, visíveis e chat ativos são aplicados em `flushSync` junto ao catálogo hidratado.
- **Parar:** botão/atalho do painel usa session/chat da origem e limpa apenas o timer dessa chave.
- **Terminal:** `/api/ports` responde 200 no preview isolado; T4 passou sem 404.
- **Playwright:** 15/15 em 5311.
- **Vitest focado:** 50/50.
- **Build/typecheck:** passaram.
- **Evidência:** `.cache/saneamento-review-20261205-revisao-2/provas-corrigido.log`.
- **Pendente:** Windows real/Nemotron e homologação humana.

## 05/12/2026 — Saneamento arquitetural: reteste final

- **Windows/perfil:** Node 26.13.0/npm 11.20.0, preview descartável em `127.0.0.1:5299`, fora da porta 5174 e com dados temporários.
- **Playwright:** 15/15 verdes em `sessao_01_sessions_core.spec.ts`, `sessao_02_sessions_list.spec.ts` e `sessao_04_layout_controller.spec.ts`, com seed UUID idempotente e isolamento antes de cada cenário.
- **Vitest focado:** 61/61 verdes em hidratação, sessões, parada, Git, exclusão e diálogo.
- **Layout/abas/mobile:** testes focados `sessionLayoutSync.test.ts`, `faixaDeAbasProtecao.test.tsx` e `mobileLayout.test.ts` executados na bateria ampla.
- **Build/typecheck:** verdes.
- **Lint focal:** verde nos arquivos do saneamento e specs atualizadas. O lint integral do `App.tsx` mantém 18 erros legados de símbolos não usados e duas dependências Hook.
- **Vitest completo:** 2798 passaram, 56 falharam, 81 skipped em 275 arquivos (16 arquivos com falhas). O log está em `.cache/saneamento-review-20261204/vitest-20261205.log`. Principais grupos: `/bin/sh` inexistente no Windows, paths/URI POSIX, LF/CRLF, fronteiras Lego, hooks DEV indisponíveis e testes de streaming/visual legados. Nenhuma dessas falhas é apresentada como verde.
- **Matriz comparativa:** base 7/15 e candidato anterior 9/15. Nesta reteste atualizado, os 15 cenários passaram no candidato isolado. Evidência: `.cache/saneamento-review-20261204/matrix.txt`.
- **Publicação:** commit `dd58b2b` publicado na branch `saneamento-arquitetural-2026-12-04`.
- **Pendente:** Windows/Nemotron real, homologação humana e decisão de merge/MM-O.

## Saneamento arquitetural — revisão técnica contínua ampliada

- **Vitest focado:** 30/30 verdes em `sessionRecovery.test.ts`, `pararExecucoes.test.ts` e `gitService.test.ts`.
- **Vitest completo:** 2796 aprovados, 55 falhas, 81 skips em 275 arquivos; as falhas incluem incompatibilidades Windows/POSIX, fronteiras Lego preexistentes, shell real, URI file: e estados DEV, além de timeout em `chatStreamingFatia09`.
- **Build/typecheck:** build de produção e `npm run typecheck` passaram com Node 26.13.0/npm 11.20.0.
- **Lint:** passou nos arquivos focados; o lint integral do `App.tsx` reportou 18 erros antigos de símbolos não usados e duas dependências Hook, fora das linhas desta correção.
- **Hidratação:** teste real pelo `renderHook` preservou A e `chat-a` quando a resposta atrasada trouxe somente B e nenhuma indisponibilidade.
- **Parada:** teste com dois chats confirmou que parar `s:a` chama só o controle `s:a` e mantém `s:b` ativo.
- **Git:** teste confirmou status não-repo sem fetch e rejeição assíncrona de init/commit sem base Git.
- **Playwright:** em perfil descartável 5199, 15/15 cenários das specs `sessao_01`, `sessao_02` e `sessao_04` não passaram do `beforeEach`: timeout aguardando `.session-row`. Log em `.cache/saneamento-review-20261204/playwright-20261204.log`. Resultado não é placar funcional e exige novo seed válido.
- **Pendente:** Windows real, Nemotron, desarquivamento com anexo após F5, edição pendente, abas/terminal e atualização dos seis cenários legados. Sem homologação humana nesta rodada.

## Saneamento arquitetural — revisão técnica contínua

A branch `saneamento-arquitetural-2026-12-04` está em `a165e8d` com alterações locais não commitadas e descendente da base `6adc907`.

- **Typecheck:** passou com Node 26.13.0/npm 11.20.0.
- **Lint:** passou nos módulos, port Git e testes alterados pelo saneamento; o lint integral do `App.tsx` ainda encontra erros antigos fora desta mudança.
- **Build:** passou, incluindo TSC, Vite e backend; o preview integrado exigiu compilar PTY e FS server, ambos pelo processo oficial.
- **Vitest integrado:** 13 arquivos, 115 testes verdes no estado final.
- **Chat streaming:** 5/5 verdes na suíte completa. Os dois casos lentos anteriores passaram com timeout explícito de 45 s; eram timeout do runner, não assertivas funcionais.
- **Git/Chat:** 25 testes verdes em `gitService.test.ts` e `sessionsManagement.test.ts`; Chat não chama `git/status`.
- **Browser Windows/build 5199:** perfil descartável, servidor integrado em porta separada da 5174. Passaram criação pela tela inicial, persistência após F5, troca A→B→A, ausência de respostas 4xx na troca final e arquivamento 4→3 seguido de F5 3→3.
- **Playwright 5199:** com seed sintética, os specs de sessão/layout ficaram 7 verdes e 8 falhos. Um falhou porque espera sessão criada imediatamente ao clicar Nova sessão, enquanto o contrato vigente cria no primeiro envio da landing. Os demais falharam por fixtures antigas de seções/workspaces/F5/UI e não foram promovidos a regressão do recorte sem reproduzir na SPEC atualizada. A primeira rodada de 25 falhou antes da correção por perfil vazio e configuração `baseURL` não herdada; corrigido em `playwright.config.ts`.
- **Conversa/Agir no Playwright:** não verdes nesta rodada, dependem de fixture/stub externo ausente e provedor real não será usado como prova.
- **Windows real/Nemotron, homologação humana e pendências reais:** permanecem pendentes; não há aceite atribuído.

O perfil e o servidor 5199 foram encerrados ao fim da prova. Nenhum dado pessoal, credencial ou sessão real foi usado.


## 04/12/2026 — Registro da rodada Windows com Nemotron real no checkpoint `79123bf`

- **Passou:** build de produção. JPEG, PNG e MP3 por caminho apresentaram detalhes verificáveis; o MP3 foi interpretado por transcrição local. A primeira leitura do MP4 grande com **Permitir tudo** ocorreu sem cartões. Após F5, o vídeo foi retomado sem repetir caminho e o quadro em **733,000 s** sustentou a descrição. A jornada oficial de releitura sintética com LiteLLM real passou após reinício (**1/1**). A tentativa manual de reinício com o MP4 da pasta A nesta revisão ficou inconclusiva por timeout da automação.
- **Reprovou — busca automática:** sem hora nem comando explícito, o modelo usou só o panorama e errou a cor do vídeo sintético. Em outro vídeo, declarou ausência de fala fora das janelas iniciais. A busca solicitada explicitamente recuperou a cena vermelha em **72,800 s** e o conteúdo da fala em torno de **59–63 s**. A resposta livre sobre a fala citou uma janela maior de áudio; o intervalo estimado vem do recibo.
- **Reprovou — lote misto:** dois arquivos de imagem, MP3 e MP4 da pasta A foram salvos na mesma mensagem. O turno ficou sem envio de mídia registrado, e a resposta tratou áudio e vídeo como ausentes.
- **Regressões dirigidas no Windows:** Playwright simulado **4 passaram e 1 falhou**. A falha se repetiu em isolamento: a saída do Whisper trouxe “lanterra” e a asserção esperava “lanterna”. Vitest **248 passaram, 5 falharam, 1 skip**. As mesmas cinco falhas de shell POSIX foram reproduzidas na base `405d900`. Os ensaios usaram checkout, perfis e cópias descartáveis. A Lixeira real ficou fora desta rodada.

**Decisão:** pausa da MM-I com aceite em aberto. Retomar pelos casos de busca automática e lote misto, preservando as provas de permissão, referência e horário efetivo.

## 03/12/2026 — MM-I com Nemotron real no Windows, revisão `405d900`

Build oficial concluído no Windows. As verificações usaram o app de produção, perfis descartáveis e cópias dos quatro arquivos da pasta A com SHA-256 igual ao dos originais. O destino efetivo foi `openai-compat-4001 / meu-pool-4001`. Resultado da rodada real **parcial**, com o cenário sem horário ainda reprovado na contraprova.

- **JPEG e PNG por caminho.** As respostas identificaram detalhes do conteúdo, incluindo o título da capa e o rosto geométrico com barba ruiva na outra imagem. Os cartões mostraram leitura concluída.
- **MP3 por caminho e por anexo.** As respostas reproduziram elementos exclusivos da fala, conferidos contra transcrição local independente. A rota usou transcrição local nos dois casos; o anexo teve confirmação de envio do texto derivado. O ensaio não mede precisão geral de transcrição.
- **MP4 real e permissões.** A primeira leitura por caminho, com Permitir tudo escolhido na landing, abriu o vídeo grande sem cartão e registrou o panorama parcial. Depois de F5 e em execução separada depois de reiniciar o servidor descartável, um pedido sem repetir o caminho extraiu o quadro em `733.000 s`, com novo recibo e descrição visual coerente. Em uma resposta, o modelo escreveu `12:13 (73 s)`, embora o cartão mostrasse o PTS correto. Depois do reinício a resposta descreveu o quadro sem repetir a unidade incorreta. Na retomada em Manual, as duas etapas de autorização foram aceitas.
- **MP4 sem horário.** Com o vídeo da pasta A, o modelo descreveu o apresentador com base no panorama. Em contraprova real, o MP4 sintético de 90 s tinha fundo azul e vermelho somente perto de 73 s, fora dos nove quadros. Sem receber o horário, o modelo recebeu outro panorama, não extraiu recorte direcionado e descreveu cor preta com intervalos inexistentes para a duração da fixture. O recibo comprova envio do panorama. A resposta reprova o critério de localizar evidência ou declarar a limitação.
- **Playwright dirigido no Windows.** `mmi_video.spec.ts` passou 2/2, incluindo MP4 grande com simulador e a jornada sintética após reinício com LiteLLM real. `mmi_provas_multimodais.spec.ts` passou 4/4 nos casos dirigidos de MP3, lote frio, rota somente textual e troca de arquivo durante sonda. O teste de rota textual usou simulador; a porta 4000 não estava escutando nessa rodada. Os quatro arquivos de Vitest ficaram em 197/202 no Windows; as cinco falhas correspondem aos cenários de shell POSIX já reproduzidos na base. A Lixeira real não foi exercitada nessa rodada.

## MM-I — busca de trechos, matriz sintética em produção

Base `d0e58ca`; somente perfis, conversas e arquivos descartáveis. `npm run build` passou. Playwright em produção com `mmi_video.spec.ts` e `mmi_provas_multimodais.spec.ts`, serial: **41 passaram, 1 skip** (Windows/LiteLLM real). A suíte de Vitest listada abaixo, com runtimes locais habilitados, teve **254/254**; typecheck e lint dirigido passaram. O lint não incluiu o `index.ts` por erros legados preexistentes nesse arquivo; typecheck e build o incluíram. Logs efêmeros `/tmp/mmi-buscas-final-build.log`, `/tmp/mmi-buscas-final2-e2e.log`, `/tmp/mmi-buscas-final2-unit.log`, `/tmp/mmi-buscas-final2-type.log`, `/tmp/mmi-buscas-final2-lint.log`.

### Evidências específicas

- Vídeo sintético de 90 s: os nove pixels centrais do panorama estavam azuis; vermelho em 73 s foi encontrado como candidato e o simulador verificou pixel vermelho no painel e novamente no zoom com PTS 73,000 s. Teste unitário também usou transição entre 72,8 e 74 s. A fonte com `free` box de 65 MiB não foi enviada como MP4 nem reanexada. Cenário de ausência encontrou somente quadros azuis e explicitou limitação. Um apresentador desenhado foi escolhido no quadro 5 e ampliado no PTS 45 s; no simulador a escolha é pré-roteirizada, não interpretação de modelo real.
- Fala sintética da lanterna inserida em torno de 59 s, fora das janelas iniciais centradas em 9, 45 e 81 s: faster-whisper local encontrou a fala e atribuiu intervalo aproximado; zoom usou índice do servidor e confirmou PTS compatível. Cenários por caminho e por anexo verificaram texto e formato das representações, sem envio de áudio ou MP4. Foram verificados recibos e identidade de anexo, F5, reinício e nova tarefa sem upload. Uma palavra da fixture AAC foi reconhecida incorretamente, o que reforça que a transcrição não é prova literal infalível.
- Manual: aprovações separadas para abertura e representação de panorama, busca e zoom; trocar arquivo antes da aprovação de busca impediu envio; cancelar no cartão não enviou novos quadros. Teste unitário cancela o subprocesso de fala em andamento e verifica a trava de concorrência até seu encerramento. Destino declarado sem imagem/vídeo encerrou sem mídia e sem ferramenta de terminal. Repetição da busca na mesma versão foi bloqueada. Permitir tudo na landing foi verificado no MP4 grande; após reinício o modo voltou a Manual no teste de releitura; após F5 foram verificados os recibos, não a persistência do modo. Autorizações não são restauradas automaticamente por esta mudança.
- Anexos: em projeto, apresentador, busca de cena e fala usam `artifactIdRef` da mensagem publicada; em Chat foi testado apresentador com cópia de trabalho disponível. Teste unitário assegura que upload sem mensagem, múltiplas mensagens, outro chat e identidades/hash divergentes não produzem referência autorizada. Para versão ou caminho divergentes entre recibo e catálogo, a referência é recusada, sem escolher silenciosamente.

### Limites que permanecem

Até cinco inspeções amostradas por pergunta; uma busca de cena e uma de fala por versão, sem repetir o mesmo instante. Detector amostra diferenças de quadros em baixa resolução a cada 250 ms; até 108000 quadros, 120 s de execução, seis transições e nove candidatos/pontos distribuídos. Pode perder cenas ou transições; varredura até o fim não significa que todo conteúdo foi visto. No máximo quatro janelas distribuídas de 30 s de áudio, até 120 s de conteúdo, timeout 180 s; intervalos de cobertura são informados e podem deixar lacunas. Whisper pode errar palavras e seus tempos são estimados; no máximo 32 segmentos e 300 caracteres por segmento são expostos na busca. O painel visual de busca de fala inclui um quadro representativo; áudio original permanece local. A rota sem visão não faz esta busca de fala. Limites de MP4: 384 MiB, uma hora, resolução/codec validados; modelo local e PyAV configurados.

Índices de quadro/fala são transitórios e vinculados ao caminho real e hash do turno; após F5/reinício reabra/autorize fonte para nova busca. Recibos persistem os PTS de quadros e tempos estimados de fala; o modelo recebe esses horários, mas **sua resposta em linguagem livre não é validada para impedir invenção/conversão incorreta**. Não extrapolar os testes roteirizados para reconhecimento geral, permissão garantida em todas as combinações, cancelamento em toda fronteira, Windows ou Nemotron. A homologação real cabe ao proprietário.

Comandos em `platform/apps/workbench-v2`, com Node 26.13.0 e os caminhos efêmeros usados aqui:

```bash
export PATH="/tmp/mmi-ffmpeg-bin:$PWD/../../.runtime/node-v26.13.0-linux-x64/bin:$PATH"
export MMI_TEST_PRODUCTION=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE=/tmp/chromium LD_LIBRARY_PATH=/tmp/al2023/lib MMI_FFMPEG=/tmp/mmi-ffmpeg-bin/ffmpeg
export AGENTE_WINDOW_VIDEO_PYTHON="$PWD/../../.runtime/multimidia/venv/bin/python"
export AGENTE_WINDOW_WHISPER_PYTHON=/tmp/mmi-speech-env/bin/python AGENTE_WINDOW_WHISPER_MODEL=/tmp/mmi-whisper/model
npm run build
npm run typecheck
npx vitest run src/server/session-persistence/attachments/{buscaCenasVideo,buscaFalaVideo,inspecaoConversa,leitorAudio}.test.ts src/server/session-persistence/resultadosMediados.test.ts src/services/sessions/resultadosMediados.test.ts src/bairros/2-inteligencia/casas/agir/__tests__/{rotas,propostaOriginais,executarMultimodal}.test.ts
npx playwright test e2e/mmi_video.spec.ts e2e/mmi_provas_multimodais.spec.ts --workers=1
```

Lint dirigido (sem `index.ts`, por erros legados) executado com:

```bash
npx eslint src/server/session-persistence/attachments/{buscaCenasVideo.ts,buscaCenasVideo.test.ts,buscaFalaVideo.ts,buscaFalaVideo.test.ts,amostrasVideo.ts,inspecaoConversa.ts,inspecaoConversa.test.ts} src/server/session-persistence/resultadosMediados{.ts,.test.ts} src/services/sessions/resultadosMediados{.ts,.test.ts} src/bairros/2-inteligencia/casas/agir/server/{rotas.ts,anuncio.ts,ferramentas.ts,propostaOriginais.ts,transcript.ts} src/bairros/2-inteligencia/casas/agir/contract.ts src/components/ChatPanel.tsx src/types.ts e2e/mmi_video.spec.ts
```

O build passou com avisos do Vite sobre `eval`, CSS e tamanho de chunk; boundary nativo desabilitado pela própria compilação. O resultado está no log efêmero indicado. A primeira regressão após habilitar referências de anexos falhou nos dois testes de autorização preexistentes porque uma releitura automática passou a interceptar o fluxo; foi interrompida, a origem passou a ser distinguida e ambos passaram na suíte final. O primeiro teste de fala de produção falhou por erro de parsing do simulador; corrigido e repetido. O teste de retomada de anexo falhou ao aguardar Permitir tudo após reinício: o modo é volátil; teste corrigido para Manual e aprovações explícitas. A deduplicação entre recibo e referência foi adicionada com teste próprio.

## Histórico — execução parcial a partir de `405d900`, antes da integração

Árvore estava limpa; `git pull --ff-only origin 0f2e5de2-agente-window` ficou em `405d900`. Nenhum dado real foi usado. O detector local `buscarCenasVideo`, ainda sem chamador no produto, recebe um descritor já autorizado, limita duração, codec, dimensão, frames, processos concorrentes, tempo e saída; baixa resolução, limiar fixo, até seis candidatos. Ele **não reconhece cores nem confirma conteúdo** e pode perder transições breves. Não há ainda amostragem distribuída no detector. O teste sintético de 90 s verificou que os nove horários do panorama não caem na cena vermelha (72,8–74 s), encontrou candidato nesse intervalo e confirmou pixel vermelho no zoom; outro vídeo azul sem mudança produziu lista vazia. Cancelamento anterior à execução também foi testado. `vitest` focado em detector e recibos: **14/14**, nenhum skip com runtimes locais ativos.

Tempos de `amostras-video` registrados no transcript foram projetados ao recibo ao vivo e persistido; teste confirmou 733000 ms → `12:13.000` e rejeição de conclusão com horário diferente. Playwright de produção do MP4 por caminho passou 1/1, incluindo exibição do instante efetivo ao vivo e após F5; o reinício ocorreu antes do zoom, e a persistência do horário após reinício ainda não foi testada. **Isso não corrige textos de horário que o modelo possa inventar nem cobre todos os fluxos de anexos.** Os dois testes de projeção/formatação falharam antes da implementação e passaram após.

Build completo, typecheck e lint dirigido passaram. A regressão integrada anterior (`mmi_video.spec.ts` + `mmi_provas_multimodais.spec.ts`) passou **28**, pulou **1**: a jornada Windows/LiteLLM real, propositalmente não disponível nesta rodada Linux. A prova E2E de “sem horário” nessa bateria continua roteirizada para explicar limitação e **não chama o detector novo**; não se deve usá-la como aprovação do pedido de busca. Os testes de apresentador sem horário, busca integrada de cena, detalhe ausente, fala e novas negativas **ainda não foram implementados**, não são skips executados. A MM-I segue bloqueada tecnicamente, sem afirmar que dependa de decisão do proprietário.

Comandos em `platform/apps/workbench-v2`, com Node 26.13.0 e executáveis locais:

```bash
export PATH="/tmp/mmi-ffmpeg-bin:$PWD/../../.runtime/node-v26.13.0-linux-x64/bin:$PATH"
export MMI_TEST_PRODUCTION=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE=/tmp/chromium LD_LIBRARY_PATH=/tmp/al2023/lib
export AGENTE_WINDOW_VIDEO_PYTHON="$PWD/../../.runtime/multimidia/venv/bin/python"
export AGENTE_WINDOW_WHISPER_PYTHON=/tmp/mmi-speech-env/bin/python AGENTE_WINDOW_WHISPER_MODEL=/tmp/mmi-whisper/model
npm run build && npm run typecheck
npx vitest run src/server/session-persistence/attachments/buscaCenasVideo.test.ts src/server/session-persistence/resultadosMediados.test.ts src/services/sessions/resultadosMediados.test.ts
npx playwright test e2e/mmi_video.spec.ts e2e/mmi_provas_multimodais.spec.ts --workers=1
```

Logs efêmeros `/tmp/mmi-busca-focused-final.log`, `/tmp/mmi-horario-red.log`, `/tmp/mmi-busca-build.log`, `/tmp/mmi-busca-recibo-e2e.log`, `/tmp/mmi-busca-integrada.log`. Não houve homologação Windows nem operação sobre as exclusões reais.

## MM-I — continuação após `02fa5a2`: produção simulada e retestes

**Perímetro:** Linux, Node 26.13.0, perfis/arquivos sintéticos descartáveis, app de produção em 5226 para vídeo e 5232 para provas multimodais, simuladores em portas dinâmicas. Sem acesso às pendências reais; sem LiteLLM/Nemotron real nem homologação Windows. Resultado integrado final: **28 passaram, 1 skip, 0 falhas** em `mmi_video.spec.ts` + `mmi_provas_multimodais.spec.ts`; o skip é a jornada explícita **Windows e LiteLLM real**, que exige ambiente e provedor real e será executada no Windows. Build completo, typecheck e ESLint dos sete arquivos TS alterados passaram; quatro arquivos de Vitest somaram **202/202, zero skips** com os motores locais ativos. Testes dirigidos usam filtros e naturalmente pulam os demais casos, que foram incluídos na rodada completa.

**Reprodução, correções e limites:**

- **Hash:** interceptação determinística da leitura de um MP4 sintético inicia publicação antes da guarda. A base `9a35243` falhou no caso estável (não chegou à análise), e a correção passou os 4 casos: estável, arquivo alterado, tarefa alterada e contexto alterado; nenhum começou análise enquanto a fila estava pendente, alterações reais não a autorizaram. A espera não mantém fila durante IO e a versão/tarefa são revalidadas.
- **JPEG intermitente:** reproduzido 1/12 em produção com instrumentação temporária: `session_publication_pending` durante entrada no mutex do provedor e erro de contexto antes do fetch; 11/12 passaram. A instrumentação foi removida e o backend reconstruído. A correção admite uma única retentativa apenas quando a guarda de fluxo falhou **antes de iniciar transmissão**, após aguardar fora do mutex e revalidar contexto, fonte, destino e autorização; não repete após fetch. Cinco testes determinísticos passaram (estável, contexto, fonte, destino e cancelamento); teste adicional confirma um único fetch em falha após envio. Reteste JPEG dirigido 12/12 e suíte final passou.
- **Outra guarda inicial:** na primeira integrada desta continuação, 26 passaram, 1 falhou e 1 foi pulado: MP4 grande retornou “Plano inválido ou alterado antes da leitura” antes da representação. Esse texto abrange múltiplas guardas; a causa exata da ocorrência **não foi instrumentada**. Uma publicação pendente nessa guarda foi reproduzida deterministicamente: os 3 casos falharam antes da espera e passaram depois (estável, mudança de contexto, cancelamento), sem leitura durante a espera. Repetição dirigida final de vídeo grande 3/3 e integrada 1/1 passaram; isto não prova que toda intermitência possível acabou.
- **MP3:** a fixture anterior, gravada em pipe não-seekable, produziu em ensaio “mesa de maveda”; o simulador rejeitou a ausência de “madeira”. Não se trata de evidência de falha geral do produto. Comparação sintética mostrou amostras de nosso decoder e faster-whisper diferindo no máximo `1.53e-5`; não demonstrou erro relevante de decodificação. A geração da fixture agora usa contêiner seekable em memória, preservando seus metadados, sem mudar o transcritor nem aceitar a palavra errada. WAV/MP3 unitários passaram 5/5; MP3 por anexo e por caminho passou 3/3 e na integrada final, com simulador verificando “mesa” e “madeira”, identificação da fonte, destino fixado e ausência do original bruto. Outros termos da transcrição variaram; isto **não** certifica frase integral nem precisão para outros áudios. A fixture anterior e sua falha não foram apagadas do histórico.
- **Permissões:** Permitir tudo escolhido na landing passou na primeira leitura de MP4 65 MiB sem cartão; Manual tem testes determinísticos distintos para recusa, expiração e mudança de permissão/contexto (3/3), incluindo tentativa atrasada e preservação do arquivo. A integrada cobriu recusa, cartão expirado e substituição de fonte. Modelo com `imagem: false` encerra a leitura JPEG uma vez com explicação, sem sonda, reiteração do modelo ou terminal; teste reproduziu 3 chamadas antes da correção e passou no unitário e na produção simulada. O bloqueio não atribui suporte negativo a capacidades desconhecidas.
- **Vídeo sem horário e referência:** fixture de 90 s tem detalhe vermelho somente em 73 s, fora dos nove horários amostrados. Simulador decodifica o painel, verifica os nove centros azuis e responde explicitamente que o panorama é parcial e pode não conter o detalhe. Rodada dirigida 3/3 e integrada passaram; a resposta é roteirizada no simulador e não prova escolha ou honestidade de modelo real. No MP4 grande, F5 e reinício do servidor entre turnos preservaram a referência; o recorte posterior sem repetir caminho chegou ao simulador com instante e pixels corretos (3/3 e integrada). Não é prova de interpretação real.
- **Lote e skips:** o teste de lote PNG/MP3/MP4 com áudio que antes pulava por falta de FFmpeg passou após instalar FFmpeg descartável via `imageio-ffmpeg`, sem adicioná-lo ao repositório. O skip restante é a jornada real Windows acima, intencional. A primeira bateria de Vitest desta continuação teve 200 aprovados e uma falha anterior da base: teste DELETE esperava cancelamento limpo depois de `rename` lançar EPERM. Em `lixeira.ts`, por desenho, erro após tentativa de rename conserva resultado incerto e `efeitoIniciado`; a fixture garante origem intacta só no seu caso, não prova segurança geral. A asserção foi corrigida para `cancelled_with_effects`, sem alterar a Lixeira, e o reteste dos três cenários passou. Uma asserção intermediária também pediu `efeitoIniciado` no sucesso, mas o SSE sinaliza sucesso por `ok`; corrigida e retestada. Não tocar as exclusões reais.

Reprodução a partir de `platform/apps/workbench-v2`; os caminhos `/tmp` são deste ambiente e devem ser ajustados:

```bash
export PATH="/tmp/mmi-ffmpeg-bin:$PWD/../../.runtime/node-v26.13.0-linux-x64/bin:$PATH"
export MMI_TEST_PRODUCTION=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE=/tmp/chromium LD_LIBRARY_PATH=/tmp/al2023/lib
export AGENTE_WINDOW_VIDEO_PYTHON="$PWD/../../.runtime/multimidia/venv/bin/python"
export AGENTE_WINDOW_WHISPER_PYTHON=/tmp/mmi-speech-env/bin/python AGENTE_WINDOW_WHISPER_MODEL=/tmp/mmi-whisper/model
npm run build && npm run typecheck
npx eslint e2e/mmi_video.spec.ts e2e/mmi_provas_multimodais.spec.ts src/server/session-persistence/attachments/leitorAudio.test.ts src/bairros/2-inteligencia/casas/agir/__tests__/rotas.test.ts src/bairros/2-inteligencia/casas/agir/__tests__/executarMultimodal.test.ts src/bairros/2-inteligencia/casas/agir/server/executarMultimodal.ts src/bairros/2-inteligencia/casas/agir/server/rotas.ts
npx vitest run src/bairros/2-inteligencia/casas/agir/__tests__/rotas.test.ts src/bairros/2-inteligencia/casas/agir/__tests__/propostaOriginais.test.ts src/bairros/2-inteligencia/casas/agir/__tests__/executarMultimodal.test.ts src/server/session-persistence/attachments/leitorAudio.test.ts
npx playwright test e2e/mmi_video.spec.ts e2e/mmi_provas_multimodais.spec.ts --workers=1
```

Logs efêmeros: `/tmp/mmi-final-suite.log`, `/tmp/mmi-final-video-repeat.log`, `/tmp/mmi-final2-unit.log`, `/tmp/mmi-jpeg-debug-repeat.log`, `/tmp/mmi-jpeg-fixed-repeat.log`, `/tmp/mmi-decoder-compare.log` e `/tmp/mmi-continue-integrada.log`. O próximo gate é Windows/Nemotron com os arquivos escolhidos pelo proprietário; MM-O aguarda autorização e o aceite permanece humano.

## MM-I — sincronização de publicação: reprodução e checkpoint parcial (Linux)

Base `9a35243`; apenas perfis e mídias sintéticos. Node 26.13.0, build de produção, app em 5226, simulador em porta dinâmica e `AGENTE_WINDOW_VIDEO_PYTHON=../../.runtime/multimidia/venv/bin/python`. Instrumentação temporária de booleanos removida antes do build final: seis repetições pré-correção resultaram em 3 sucessos, 2 cancelamentos após sonda e 1 timeout de inicialização; outra rodada instrumentada 5/6 mostrou `session_publication_pending` na guarda após leitura/hash, com versão estável e sem abort. O timeout de inicialização não foi diagnosticado. Não há prova sobre a causa no Windows real.

- A correção espera publicação fora da fila, depois revalida a tarefa e a fonte, sem dispensar as guardas. Quatro testes determinísticos após sonda cobrem estabilidade, troca de arquivo, contexto ou destino. Os três primeiros falharam antes da correção. Ainda falta a regressão determinística correspondente após hash em `rotas.test.ts`.
- `npm run build` e `npm run typecheck`: passaram. `npx eslint` nos quatro arquivos alterados: passou. `npx vitest run .../propostaOriginais.test.ts`: 30 passaram, 2 skips. Com `rotas.test.ts` antes da inclusão do quarto caso: 154 passaram, 2 skips, 1 falhou. A falha `Parar aguarda excluir em andamento e distingue recusado` foi reproduzida com `rotas.ts` da base, resultado `cancelled_with_effects` em vez de `cancelled`; causa aberta, não é prova de regressão desta alteração.
- `MMI_TEST_PRODUCTION=1 npx playwright test e2e/mmi_video.spec.ts --grep 'projeto-grande: analisa' --workers=1 --repeat-each=8`: 8/8. Mais 3/3 após acrescentar verificação de zero cartões/respostas de aprovação na primeira leitura com Permitir tudo escolhido na landing. Em todas, MP4 65 MiB sintético; isto não comprova todos os casos de permissão nem outros ambientes.
- `npx playwright test e2e/mmi_video.spec.ts e2e/mmi_provas_multimodais.spec.ts --workers=1` com runtimes locais: 23 passaram, 2 falharam, 2 skips (lote misto exige FFmpeg ausente; jornada Windows/LiteLLM real). WAV por caminho e trocas sintéticas de arquivo/Auto durante a sonda passaram. JPEG por caminho falhou uma vez antes de transmissão; isolado passou 1/1, causa ainda aberta. MP3 falhou duas vezes; instrumentação da fixture mostrou rejeição da transcrição porque não continha “madeira”. O unitário com faster-whisper local confirmou: WAV 1/1 passou; MP3 transcreveu “mesa de maveda”, falhou a expectativa de “madeira”. Transcrição automática é sujeita a erro; a falha e a entrega do resultado correto continuam abertas. Um ensaio com bitrates diferentes não demonstrou solução reprodutível e foi revertido. Não alterar o teste para aceitar uma transcrição errada.
- Persistência por F5 e recorte temporizado no teste de vídeo grande foram exercitados; **não** foi repetido neste Linux o reinício entre turnos, nem provado que o agente escolhe autonomamente o trecho útil quando o panorama não o mostra. Manual cobriu recusa, reapresentação de autorização expirada e substituição do arquivo, mas falta a matriz pedida de estados, inclusive troca de contexto. Modelo só texto sem loops e sem terminal continua por testar. A seleção da landing valeu na primeira leitura sintética, não é aceite do proprietário.

Comandos a partir de `platform/apps/workbench-v2` (ajustar paths locais de Chromium, bibliotecas e runtime):

```bash
export PATH="$PWD/../../.runtime/node-v26.13.0-linux-x64/bin:$PATH"
export MMI_TEST_PRODUCTION=1 PLAYWRIGHT_CHROMIUM_EXECUTABLE=/tmp/chromium LD_LIBRARY_PATH=/tmp/al2023/lib
export AGENTE_WINDOW_VIDEO_PYTHON="$PWD/../../.runtime/multimidia/venv/bin/python"
export AGENTE_WINDOW_WHISPER_PYTHON=/tmp/mmi-speech-env/bin/python AGENTE_WINDOW_WHISPER_MODEL=/tmp/mmi-whisper/model
npm run build && npm run typecheck
npx vitest run src/bairros/2-inteligencia/casas/agir/__tests__/propostaOriginais.test.ts src/bairros/2-inteligencia/casas/agir/__tests__/rotas.test.ts
npx playwright test e2e/mmi_video.spec.ts e2e/mmi_provas_multimodais.spec.ts --workers=1
```

Não extrapolar estes resultados ao Nemotron real ou aos arquivos do dono. Após fechar as lacunas, Codex deverá validar no Windows; aceite final permanece humano. Logs em `/tmp/mmi-sync-*` e `/tmp/mmi-landing-primeira-leitura.log` são efêmeros.

## 03/12/2026 — Releitura de mídia com zoom temporal no Windows

A rodada dirigida utiliza o build de produção, um perfil descartável e uma fixture MP4 sem faixa sonora. A fixture é azul ao longo de 90 segundos e tem um intervalo vermelho de 72,8 s a 73,8 s. O panorama de 10% a 90% não inclui esse intervalo. A caixa MP4 `free` leva a fixture a 65 MiB para exercitar o caminho de vídeo longo sem aumentar conteúdo audiovisual. O simulador verifica as dimensões do PNG, a posição do detalhe e o tempo efetivo. A jornada real valida a resposta e dois recibos em turnos distintos, com o alias `meu-pool-4001`.

Resultados da rodada:

- **Provedor real:** a jornada de dois turnos passou após F5 e em uma rodada com reinício do servidor entre turnos. O segundo turno usou a mesma fonte e o recorte de 1:13. O Nemotron identificou vermelho, ausente no panorama inicial.
- **Playwright em produção:** rodada integrada de 26/27, incluindo o lote misto e a rota real. A falha foi um timeout esperando o cartão no cenário de troca de JPEG durante a sonda. A repetição dirigida passou 3/3 no código final, incluindo esse cenário, vídeo grande por caminho com horário fracionário e a releitura com LiteLLM real após reinício.
- **Vitest dirigido:** 64 passaram e 2 foram pulados na rodada de persistência, execução do agente e propostas. A comparação de `rotas.test.ts` com `d932747` em checkout isolado reproduziu as mesmas seis falhas no Windows: cinco cenários de shell que exigem `/bin/sh` e um teste de cancelamento de exclusão. O conjunto de rotas ficou em 119/125 nas duas versões.
- **Ferramentas de compilação:** typecheck, lint dirigido e o build de produção pelo launcher passaram. O helper nativo de fronteira de arquivos foi desativado pelo próprio build no Windows devido ao teste de rename concorrente. O produto compilado usou a configuração existente de fallback.

Para reproduzir no Windows a partir de `platform/apps/workbench-v2` usando o runtime instalado, gere a fixture em um diretório temporário e execute a jornada real. O arquivo de provedores é lido apenas localmente para configurar um perfil de teste. Não publique a configuração.

```powershell
$dir = Join-Path ([IO.Path]::GetTempPath()) ('mmi-zoom-' + [Guid]::NewGuid())
New-Item -ItemType Directory -Path $dir | Out-Null
$arquivo = Join-Path $dir 'sintetico.mp4'
ffmpeg -hide_banner -loglevel error -f lavfi -i 'color=blue:s=640x360:r=5:d=90' -vf "drawbox=x=0:y=0:w=iw:h=ih:color=red:t=fill:enable='between(t,72.8,73.8)'" -c:v libx264 -pix_fmt yuv420p -movflags +faststart $arquivo
if ($LASTEXITCODE -ne 0) { throw 'Falha ao gerar a fixture de vídeo' }
$f = [IO.File]::OpenWrite($arquivo)
try {
  $f.Position = $f.Length
  $livre = [int](65MB - $f.Length)
  $f.Write([byte[]]@(($livre -shr 24), (($livre -shr 16) -band 255), (($livre -shr 8) -band 255), ($livre -band 255), 102, 114, 101, 101))
  $f.SetLength(65MB)
} finally { $f.Dispose() }
$env:AGENTE_WINDOW_VIDEO_PYTHON = (Resolve-Path '../../.runtime/multimidia/venv/Scripts/python.exe').Path
$env:AGENTE_WINDOW_WHISPER_PYTHON = $env:AGENTE_WINDOW_VIDEO_PYTHON
$env:AGENTE_WINDOW_WHISPER_MODEL = (Resolve-Path '../../.runtime/multimidia/faster-whisper-small').Path
$env:MMI_TEST_PRODUCTION = '1'
$env:MMI_REAL_PROVIDERS_PATH = Join-Path $env:USERPROFILE '.agente_window/providers.json'
$env:MMI_REAL_VIDEO_PATH = $arquivo
& ../../.runtime/node-v26.13.0-win-x64/node.exe ../../node_modules/@playwright/test/cli.js test e2e/mmi_video.spec.ts --grep 'LiteLLM real' --workers=1
```

## 03/12/2026 — Avisos de exclusão recolhidos

Na continuação, o Windows moveu uma pasta descartável para a Lixeira. O teste descartou a confirmação para simular uma interrupção, acionou a verificação e encontrou a pasta pelo identificador de volume e arquivo. O contador confirmou uma única movimentação. Os negativos cobrem destino de identidade divergente e origem ainda presente, e a busca só é iniciada após solicitação. Passaram 34 testes dirigidos. A exclusão antiga mostrada pelo proprietário não foi executada durante o teste.

O Playwright de produção no Windows passou quatro jornadas e pulou o caso exclusivo da Lixeira XDG. A jornada nativa moveu a conversa descartável para a Lixeira com o Explorer aberto e conferiu a ausência de aviso após carregar a aplicação. Com duas pendências simuladas, o painel iniciou recolhido, abriu sem deslocar o chat e chamou a verificação somente por ação explícita. Após F5, voltou a ficar recolhido. Passaram 40 testes unitários e de integração dirigidos, além do build e do lint dirigido. As pendências reais ficaram fora dos testes.

## 03/12/2026 — Lote de 300 MiB no Playwright com LiteLLM real

- Passou em perfil descartável com prova de visão válida. O pedido com PNG verde, MP3 e MP4 produziu a cor correta, a mesa de madeira, os quadros vermelho, azul e branco e o material madeira na fala amostrada do vídeo. O formato `.dat` ficou guardado. A captura sanitizada confirmou fixação no destino e saída final. O recibo reapareceu após F5. O download retornou 314.572.800 bytes com SHA-256 idêntico.
- As amostras foram extraídas aos 12, 60 e 108 segundos de um vídeo sintético de dois minutos. A transcrição encontrou fala na janela de 54 a 66 segundos. A rodada que passou usou a opção padrão de raciocínio do destino. Tentativas anteriores chegaram com HTTP 200 e falharam no conteúdo, incluindo confusão entre as fontes ou erro de cor. O painel passou a numerar colunas e identificar as fontes junto aos dados enviados.
- A quota padrão segue em 256 MiB por arquivo. O ensaio de 300 MiB usou política de 384 MiB por arquivo e 768 MiB por Chat. O destino recebeu imagens preparadas e texto de trechos. O original inteiro permaneceu no armazenamento local.
- A revisão final repetiu a jornada no pool real com o mesmo resultado. O teste Playwright dirigido com simulador passou em 25 segundos, com asserção específica de fala no texto derivado do vídeo. Passaram também 47 testes finais de proposta, transporte e fronteira da Casa Provedores, lint nos arquivos TypeScript alterados e typecheck.

## 02/12/2026 — Lote multimodal no Windows

- O Playwright de produção validou uma mensagem com PNG, MP3, MP4 de 65 MiB e um arquivo de tipo desconhecido. O simulador leu a imagem enviada, a transcrição do MP3 e três quadros com marcação temporal e transcrição dos trechos do vídeo. O recibo persistiu após F5. O arquivo sem rota ficou guardado. O teste encontrou e cobriu a rejeição indevida de arquivos cujo MIME vem vazio e o teto antigo de duas fontes no endpoint de proposta.
- A bateria Playwright da integração passou 41 jornadas em servidor de produção com simulador no Windows. O único skip é específico de Lixeira XDG. O Vitest focado passou 105 casos, incluindo a prévia, o transporte, a transcrição MP3 local real e o decodificador local de vídeo.
- Num ensaio com LiteLLM real, o lote de 300 MiB chegou ao destino fixado com HTTP 200 e duas partes de imagem e duas de texto derivado. O stream encerrou em `finish_reason: length` com raciocínio e sem resposta final. O chat registrou resultado incerto. As sondas curtas de visão usam `chat_template_kwargs.enable_thinking: false` apenas quando o Nemotron Omni foi identificado pelo endpoint oficial ou pelos metadados do pool. As análises mantêm o raciocínio definido pelo provedor. [Referência da NVIDIA](https://docs.nvidia.com/nim/vision-language-models/1.7.0/examples/nemotron-3-nano-omni-30b-a3b-reasoning/api.html)
- A primeira rodada ampla do Vitest desta continuação registrou 2.804 aprovações, 43 falhas e 32 skips. A lista inclui incompatibilidades Windows de shell e caminhos, asserções textuais e timeouts. Seis falhas da Casa Agir também foram reproduzidas na base `4be1ddc`; esse resultado não estabelece a origem das demais. Foram atualizadas três asserções da prévia para a redação curta usada na interface.
- A comparação nominal encontrou 35 falhas também presentes na rodada ampla anterior. O último reteste dirigido passou 37 casos de exclusão e cópia em projeto, permissões da tela inicial, teclado/rotulagem dos anexos e fronteiras da Casa Provedores. O timeout da cópia em projeto desapareceu no reteste isolado. A configuração de reconhecimento do Nemotron agora mora na Casa Provedores e a cobertura de permissões confirma o escopo de cada chat e projeto.

## 02/12/2026 — Lixeira nativa, áudio comprimido e vídeo

- **Windows e LiteLLM real.** Em um mesmo Chat descartável, em turnos separados, o Nemotron respondeu corretamente sobre a cor do PNG, as palavras do MP3 transcrito e o retângulo vermelho no quadro do MP4 de 42,7 MiB. O MP4 usou uma caixa `free` de preenchimento para testar o tamanho sem conteúdo pessoal. O chat enviou um quadro. O vídeo inteiro e seu áudio continuam fora dessa análise. O MP3 também foi confirmado pelo caminho em outro Chat, após autorização de abertura e de envio da transcrição. Duas tentativas de PNG em perfis frios tiveram resultados diferentes da rodada bem-sucedida, uma com HTTP 502 e outra com resposta textual sem análise. As chamadas diretas de PNG fixadas nas quatro implantações do pool responderam corretamente.
- **Vídeo nativo no gateway.** Um MP4 curto com duas cores e fala sintética chegou por `video_url`. O modelo identificou as cores do início e do fim, mas a fala que retornou divergiu do áudio de origem. Uma chamada isolada de WAV recebeu HTTP 200 sem texto final. O teste de visão não comprova a faixa sonora.
- **Armazenamento grande.** Com política do perfil descartável configurada para 384 MiB por arquivo e 768 MiB por chat, o upload por stream de um MP4 sintético de 300 MiB concluiu. O download teve o mesmo SHA-256. O perfil padrão continua em 256 MiB por arquivo e 512 MiB por chat. Nenhuma mídia de 300 MiB foi enviada ao provedor.
- **Prova separada de vídeo por trechos.** Um MP4 sintético de dois minutos, preenchido até 300 MiB, forneceu dois quadros em momentos distintos e uma amostra de áudio de 12 segundos. O FFmpeg extraiu os trechos, Whisper recuperou as palavras esperadas e o Nemotron identificou as duas cores e a fala com os dados preparados. O primeiro ensaio falhou porque o WAV pelo pipe não tinha tamanho de cabeçalho conhecido. A repetição com WAV temporário passou. O procedimento ainda está fora do chat.
- **Visão em perfil frio.** O ensaio instrumentado no navegador recebeu `falha-provedor` na sonda, sem criar proposta. Em seguida, as etapas sintéticas pelo alias e pela implantação fixada retornaram HTTP 200 em uma execução isolada da mesma função, com prova válida. A intermitência do serviço permanece.
- **Lixeira do Windows.** No Playwright de produção, a exclusão de um Chat com o WebSocket do Explorer ativo fechou a conexão e moveu a árvore privada à Lixeira. O Explorer da sessão excluída respondeu HTTP 410. O caso XDG foi pulado por usar Windows. As pendências do perfil real não foram retomadas.
- **Regressões.** Build de produção com TypeScript e build do servidor do Explorer passaram. A rodada final de Playwright em produção passou **40 de 41**, com um caso XDG pulado no Windows, zero falhas e provedor simulado. Incluiu Lixeira nativa, MP3 por anexo e caminho, WAV, MP4, imagens, ZIP e PDF. No recorte amplo de Vitest, foram 263 aprovações, um skip e seis falhas. A cópia limpa de `4be1ddc` reproduziu nominalmente as mesmas seis, cinco relacionadas ao shell POSIX e uma ao cancelamento de exclusão de item da ferramenta. A transcrição real local de MP3 e a extração de quadro de um MP4 de 43 MiB passaram em testes dirigidos.

## 02/12/2026 — Permitir tudo no Chat

No Windows, passaram 85 testes focados na Casa Agir, permissões de exclusão, tela inicial e compositor, mais um teste isolado de primeiro envio no App. Typecheck e build também passaram. Os testes de servidor cobrem seleção por conversa, Manual, leitura textual por caminho explícito em Permitir tudo e recusa de caminho externo não indicado. O Playwright passou na jornada J4 do C-2 e em três regressões MM-I com provedor simulado (JPEG por caminho no Chat e no projeto, WAV por caminho externo). O lint dirigido aponta os 17 erros e os dois avisos já reproduzidos em `App.tsx` e `ChatInput.tsx` no checkpoint anterior.

## 02/12/2026 — MM-I, evidência local no Windows

Ambiente Windows x64, Node 26.13.0, Python do runtime multimídia local, Whisper small e Playwright/Chromium. Os clientes HTTP usaram simulação local e dados sintéticos. Os testes de quadro por caminho usaram servidor de produção, descoberta de capacidades do simulador, duas sondas de visão lidas pelo simulador e fixação no ID do destino. O ensaio do adaptador Windows compilou o código de IFileOperation e verificou que o sink recusa operação sem a flag de reciclagem. A movimentação nativa ponta a ponta e o LiteLLM real da nova revisão permanecem para a homologação.

| Verificação | Resultado |
| --- | --- |
| Typecheck, build e lint dirigido aos TypeScript alterados | Passaram. |
| Vitest focado, 25 arquivos | 335 passaram e 1 foi pulado. O pulo é o caso XDG de sistemas de arquivos distintos. A validação do plano multimodal, da proposta e da Lixeira também foi repetida após o último ajuste, com 78 aprovados e o mesmo pulo. |
| Playwright de inspeção, ZIP e Explorer | 13 jornadas passaram em servidor de produção com simulador. Inclui recusa cruzada, TXT, PDF, WAV transcrito, cancelamento de extração, F5 e reinício. |
| Playwright final de provas, vídeo por caminho e C-3a | 39/39 no Windows, incluindo 23 jornadas em servidor de produção com simulador e 16 regressões C-3a. Os casos de MP4 em chat e projeto cobrem duas recusas, repetição de aprovação rejeitada com HTTP 409, troca do arquivo, envio de um PNG fixado no destino, catálogo vazio, original intacto e recibo após F5. E07 passou nesta rodada. |
| Suíte Vitest ampliada da persistência e Casa Agir | Uma rodada intermediária registrou 946 aprovados, 33 pulados e 13 falhas. Uma era uma asserção textual de `lstat`, atualizada para exigir `bigint` e verificada no reteste focado. As 12 restantes foram reproduzidas em uma árvore intacta de `776eb97`: seis em `rotas.test.ts`, quatro de shell one-shot, uma de caminhos POSIX e uma de worktree. |
| Playwright de exclusão da Fatia 12 | Os cinco casos XDG encerraram antes da execução pela guarda exclusiva de Linux. A exclusão e a reconciliação desta revisão foram verificadas com portas injetadas em perfis descartáveis. |

A suíte de inspeção e ZIP foi executada com `MMI_TEST_PRODUCTION=1`, com `AGENTE_WINDOW_VIDEO_PYTHON` e `AGENTE_WINDOW_WHISPER_PYTHON` apontando para o Python isolado em `platform/.runtime/multimidia` e `AGENTE_WINDOW_WHISPER_MODEL` para os pesos locais. Os arquivos `mmi_inspecao_zip.spec.ts`, `mmi_provas_multimodais.spec.ts` e `mmi_video.spec.ts` iniciam seus próprios servidores e perfis. Para repetir as jornadas, faça o build antes de executar o Playwright e use um worker. A regressão C-3a usa o servidor real do seu próprio fixture de Vite.

O teste de colisão C-3a no Windows demonstrou que converter inodes NTFS para números JavaScript confundia arquivos distintos. A publicação agora confere a identidade integral antes de ler o destino e preserva itens em caso de conflito. Para exclusões incertas, destino ausente, arquivo estrangeiro de conteúdo idêntico e registro legado insuficiente mantêm a pendência. Os resultados de Windows e os registros de implantação não foram usados para tentar reparar as duas ocorrências reais.

## MM-I — vídeo isolado por caminho: bloqueio reproduzido

Em `/tmp/mmi-video-caminho-diagnostico.log`, um ensaio unitário com MP4 sintético, prova de visão e sem prova de vídeo nativo mostra o planejador retornando `quadro` comprovado, enquanto `PropostasOriginais.analisarArquivo` retorna indisponibilidade e nenhuma transmissão. A restrição em `fotografar` exige item original ou imagem preparada no lote: um quadro isolado é recusado. O ensaio stubou apenas a presença de caminho do decoder, não executou o decoder, UI ou o modelo real. A recusa mantém o envio fechado até uma confirmação explícita e específica de quadro, destino, perdas e nova revalidação. Não implica que esta tenha sido a causa no Windows real.

Regressão `/tmp/mmi-video-caminho-unit.log` **32/32**, incluindo decoder real com os fixtures; typecheck final `/tmp/mmi-video-caminho-tsc2.log` e lint dirigido passaram. O primeiro typecheck `/tmp/mmi-video-caminho-tsc.log` apontou configuração incompleta no fixture novo; corrigido e repetido. O diagnóstico não implementa ainda a jornada de projeto sem vínculo nem a aprovação antes de abrir fonte mediada.

## MM-I — leitura e extração privadas sem migração lateral

Em perfis descartáveis, `/tmp/mmi-individual-sync-red.log` e `/tmp/mmi-extracao-individual-red.log` reproduziram respectivamente leitura de outro original e migração de anexo sem relação após extração. Após correção, `/tmp/mmi-individual-source-unit.log` **44/44**; produção com provedor simulado `/tmp/mmi-individual-source-e2e.log` **19/19**, incluindo ZIP, WAV e MP4 em Chat/projeto. Typecheck, lint dirigido e build passaram nos logs `/tmp/mmi-individual-source-{tsc,lint,build}.log`.

Isso limita os dois caminhos testados; **não** introduz autorização antes de abrir a fonte selecionada nem impede sincronização ampla do Explorer ao resolver sua raiz. Continuam pendentes descoberta sem vínculo, reconciliação sem repetição e IFileOperation real no Windows. Não operar nas duas entradas reais e não homologar.

## MM-I — segurança da listagem (continuação local)

Em perfis descartáveis, `/tmp/mmi-lista-segura-red.log` reproduziu **3/3 falhas**: listagem migrava upload privado sem vínculo, concluía movimento privado pendente e concluía movimento pendente em projeto. Após correção, `/tmp/mmi-lista-segura-unit-final.log` **47/47** (inclui checagem de ausência de chamadas de leitura/hash na listagem de vínculo não preparado e codecs de quadro). `/tmp/mmi-lista-segura-e2e.log` **19/19** contra servidor de produção e provedor simulado, incluindo Chat/projeto, ZIP, WAV/Whisper e MP4; typecheck, lint dirigido e build passaram em `/tmp/mmi-lista-segura-{tsc,lint,build}.log`. O estado `trabalho_nao_verificado` pode exigir preparação pelo Explorer ou resolução posterior de movimento; não afirma que a fonte foi excluída. Não houve operação nos registros reais.

**Ainda aberto:** `prepararInspecaoAgente` abre e calcula hash antes do cartão; `lerFonteConversa` então sincronizava todos os trabalhos privados antes de ler a fonte escolhida (corrigido na continuação acima). Estas provas não cumprem autorização anterior à leitura individual. Fonte de projeto sem vínculo prévio, reconciliação comprovada de efeitos antigos incertos e IFileOperation Windows real não foram demonstrados. Não homologar.

## MM-I — investigação adicional de vídeo e Lixeira (trabalho local parcial)

- Baseline limpa `602ca70`, Linux / Node 26; Windows/IFileOperation real indisponível. O print não identificou a ação executada pelo modelo real e não se provou a causa na máquina afetada. Reprodução controlada de escolha errada: `ler` em MP4 retornava que análise de vídeo não existia, embora `analisar_video` existisse. Agora a mensagem orienta a ação separada e não envia quadro automaticamente.
- Playwright de produção, provedor simulado e vídeo sintético previamente anexado: Chat, projeto, `ler` seguido de nova autorização, quadro/recibo após F5, recusa e destino não comprovado. A primeira execução `/tmp/mmi-video-trash-e2e.log` passou **8/9**, falhando porque `uploads` estava recolhido; após abrir a pasta, `/tmp/mmi-video-trash-e2e2.log` passou **9/9**. A primeira suíte integrada `/tmp/mmi-video-trash-integrada.log` passou **52/53**, falhando porque o simulador e teste de WebM esperavam texto anterior; atualizados para a mensagem real sem enfraquecer bloqueio. Após rebuild a suíte `/tmp/mmi-video-trash-integrada2.log` passou **53/53**, com Whisper e vídeo. Isso não prova escolha de ferramenta por modelo real, nem fonte de projeto sem vínculo de anexo.
- Reproduzida em teste descartável uma repetição indevida de anexo com efeito incerto (`/tmp/mmi-anexo-incerto-red.log`). Há agora marca durável antes da chamada e bloqueio de repetição nos casos incertos ou legados, mantendo a possibilidade de tentar novamente somente quando o adapter informa explicitamente que não houve efeito. Também foram bloqueadas retomadas da árvore privada em `movendo` com origem íntegra mas sem evidência de destino e classificado como incerto o erro do processo Windows. Esta postura conservadora pode exigir intervenção futura para resolver pendências antigas; não afirmar que as duas entradas reais foram resolvidas.
- Vitest dirigido `/tmp/mmi-video-trash-unit-final.log`: **128 passaram, 2 skips** em 8 arquivos; os skips incluem cenários exclusivos Windows/ambiente. Lint dirigido `/tmp/mmi-video-trash-lint-final.log` e build `/tmp/mmi-video-trash-build2.log` passaram; build com aviso de chunks grandes. Logs em `/tmp` são efêmeros.
- **Bloqueios para entrega:** `prepararInspecaoAgente` chama `lerFonteConversa` para obter hash antes da confirmação individual; não se demonstrou o requisito do handoff de não abrir a fonte antes do consentimento. Falta prova de seleção e acesso seguro a vídeo existente em projeto sem anexo anterior; o simulador escolhe ações programadas. A causa e o IFileOperation no Windows não foram reproduzidos. Não declarar homologação ou conclusão da MM-I, não fazer push/merge e não mexer nas entradas reais.

## MM-I pós-teste — revalidação e diagnóstico (continuação)

- Em Linux / Node 26 e perfil descartável: sondas de visão retornam categorias fechadas (incluindo sonda inconclusiva, destino não fixado, recusa do destino, falha do serviço e expiração quando observável), sem corpo ou erro bruto; projeção preserva somente valores conhecidos. Históricos anteriores não permitem inferir a causa e categorias não representam todas as falhas possíveis.
- A execução anterior registrou `session_publication_pending` antes da iteração. Nova repetição `/tmp/mmi-fila-imagem-repeat.log`: **31 passaram, 1 falhou**; outra instrumentação exclusivamente sintética confirmou em `/tmp/mmi-stage3-repeat.log` **19 passaram, 1 falhou**, com publicação pendente na validação após leitura por caminho. Instrumentação temporária removida. Não se provou que a falha anterior de troca de arquivo ou a ocorrência real no Windows tenham a mesma causa.
- A espera usa a fila existente, limitada a cinco segundos e cancelável; não retém a fila durante chamada externa. A validação de contexto e de versão permanece obrigatória e fail-closed. Vitest `/tmp/mmi-fila2-regressao.log`: **269/269** em 8 arquivos, com Whisper e vídeo configurados, incluindo alteração de contexto, cancelamento, rejeição e pendência persistente. Prazo de cinco segundos `/tmp/mmi-fila-prazo.log`: **1/1**; projeção/avisos `/tmp/mmi-motivo-roundtrip.log`: **48/48**. Lixeira possui os ensaios adicionais já listados abaixo.
- Após rebuild, Playwright de produção simulado com Whisper e vídeo: cenários JPEG/troca repetidos quatro vezes **32/32** (`/tmp/mmi-fila2-imagem-repeat.log`); sete specs integradas seriais **51/51** (`/tmp/mmi-fila2-suite-integrada.log`). Typecheck, lint dirigido e build passaram (`/tmp/mmi-fila2-final-tsc.log`, `/tmp/mmi-fila2-eslint.log`, `/tmp/mmi-fila2-build.log`); `rotas.ts` e `session-persistence/index.ts` têm erros de lint legados e não foram incluídos no lint dirigido. O build avisa chunks grandes. Logs em `/tmp` são efêmeros.
- Ensaios sintéticos não comprovam limites máximos do destino, IFileOperation, o motivo das duas exclusões reais nem a causa original no perfil Windows. Aceite humano continua pendente; sem merge ou MM-O antes disso.

## MM-I pós-teste — continuação anterior (histórico; ver resultado atualizado acima)

- Linux, Node 26: typecheck e build de produção passaram; lint dirigido passou nos arquivos alterados exceto `rotas.ts` e `session-persistence/index.ts`, que possuem erros legados já observados. Vitest dirigido: **224 passaram, 2 skips** em 9 arquivos; após revisão do rótulo, subconjunto **135/135**. O build avisa sobre chunks grandes.
- Playwright de produção, perfil descartável e HTTP LiteLLM simulado: a rodada `/tmp/mmi-cont-suite-replay.log` executou **50 de 51**, incluindo transcrição Whisper e quadros H.264/MPEG-4. Uma jornada de edição de projeto falhou após reinício enquanto havia recuperação local. Sua espera foi ajustada para exigir ACK e ausência do backup pendente antes do encerramento forçado; passou **3/3** em `/tmp/mmi-projeto-replay3.log`. A reexecução integrada `/tmp/mmi-cont-suite-final3.log` também teve **50/51**: a jornada de troca do arquivo mostrou no cartão o bloqueio seguro, mas terminou com erro genérico em vez da resposta sintética esperada. A causa dessa divergência intermitente não foi identificada; o caso isolado passou **5/5** em `/tmp/mmi-troca-arquivo-repeat.log`, o que não torna a suíte integrada verde. Logs em `/tmp` são efêmeros.
- JPEG de cache frio: Auto e seleção explícita, chat e projeto, anexo e caminho; recusa de pin ou capacidade negativa sem mídia pessoal, autorização negada, troca de arquivo ou Auto durante a sonda e arquivo removido. Prova expirada/renovada também tem teste unitário com relógio controlado. O simulador valida bytes sintéticos, pin, fallback desligado e deployment; não é provedor real nem prova de limites máximos remotos.
- Lixeira: testes com porta injetada cobrem interrupção, erro de leitura, retomada explícita de plano antigo, identidade, destino e isolamento; Playwright Linux cobre recusa, F5, retomada e vizinho/projeto preservados. Nenhuma conclusão é inferida de erro I/O, nem há exclusão permanente como fallback. IFileOperation Windows real e causa das recusas do proprietário continuam não observados.
- Avisos distinguem declaração negativa, capacidade desconhecida, rota não comprovada e limites locais detectáveis, sem expor dados sensíveis. A distinção completa entre prova ausente/expirada, pin negado, formato e falha do provedor ainda não foi implementada; não inferir a causa do caso real. Fluxos de metadados ausentes e configuração manual têm cobertura em testes anteriores, não equivalem a todas as combinações pedidas de produção. Não declarar homologação ou iniciar MM-O.

# 01/12/2026 — diagnóstico posterior à validação técnica da MM-I

O teste do proprietário apresentou JPEG de 88,8 KB salvo, sem envio. A leitura do mesmo arquivo por caminho exibiu recusa de rota ou limite em Auto. O diagnóstico estático rastreou o gate de prova de visão em memória, com validade de 30 minutos e pin conferido no gateway. O motivo exato da recusa no perfil do proprietário ainda não foi medido.

Leitura SQLite sem escrita do perfil padrão mostrou duas exclusões em limpeza pendente. Ambas têm árvore privada em movimento sem destino gravado. As duas origens permanecem presentes com a identidade registrada. O erro original da Lixeira não está persistido na linha da árvore. A correção e os ensaios negativos estão em 06. As evidências técnicas abaixo não substituem a nova rodada.

## 01/12/2026 — envio de mídia e leitura por caminho no Windows

Build de produção (com checagem de tipos) aprovado no runtime fixado. Vitest dirigido: 345 aprovados, 2 pulados e 5 falhas de comandos one-shot da Fatia 13. As cinco falhas de comandos coincidem com as já observadas na base Windows.

Playwright em servidor de produção com perfis e provedores simulados: 15/15 nos cenários executados. Inclui PNG/JPEG/WebP, PNG grande, WAV por caminho, mídia incompatível, ZIP em Chat e projeto, PDF, troca de seleção, F5/reinício, Explorer e integridade dos originais. Algumas jornadas anteriores de vídeo, originais e retomada ainda referenciam a caixa ou os diálogos retirados do envio inicial e não fazem parte deste placar.

Em perfil descartável com LiteLLM real e fixtures sintéticas, o Nemotron Omni identificou PNG, WAV e MP4 H.264 anexados sem diálogo, com recibos após F5 e downloads idênticos. O perfil textual bloqueou a previsão das três modalidades. Pelo caminho, o modelo reconheceu a cor, a fala e o vídeo; um reteste de imagem ficou sem prova de visão e manteve o bloqueio; a última execução só de PNG passou. O caminho exige uma autorização individual da ferramenta e revalidação da fonte e da rota.

# MM-I — validação técnica no Windows com LiteLLM real

- Ensaio com o servidor de produção e perfil descartável. O alias textual ativo bloqueou PNG, WAV e MP4 na prévia. O proxy temporário do Omni, no LiteLLM 1.89.3, anunciou as três capacidades. Nenhuma configuração pessoal foi regravada.
- A execução inicial comprovou MP4 H.264 com `video_url` e destino fixado. A imagem em fonte de matriz pequena esgotou a resposta em raciocínio no diagnóstico e os dois grupos de bipes produziram contagem incorreta. Após usar dígitos legíveis e fala sintética em inglês para o Omni, as três sondas passaram com o gateway real. A prova de transporte é registrada após validar a resposta e o destino exato.
- O primeiro ensaio no navegador reconheceu o PNG e conservou o recibo após F5. O WAV devolveu a frase esperada, mas a asserção do primeiro ensaio procurava um rótulo diferente do rótulo real do recibo. A primeira jornada de MP4 perdeu a declaração de capacidade antes de a prova expirar. A prévia agora retém a última declaração para a mesma configuração por até 30 minutos e o run atualiza a descoberta pelo prazo curto.
- A prova de MP4 por leitura de dígitos passou isoladamente e voltou a falhar na rodada conjunta. O desafio passou a usar três cores sorteadas em ordem, em H.264. A rodada final passou **3/3 jornadas no Agente Window com LiteLLM real**. O Omni identificou a imagem roxa, transcreveu a frase em inglês sobre a lanterna e a mesa de madeira e reconheceu a ordem verde/vermelho no vídeo original. Nos três casos, os recibos sobreviveram a F5 e os downloads coincidiram com os bytes originais.
- **43/43** testes focados em descoberta e sondas com PyAV e **56/56** no recorte de rotas. Typecheck e build de produção aprovados, com rebuild do backend e reteste dirigido após a troca do desafio de vídeo. **9/9** jornadas Playwright com simulador no recorte de provas, visão e vídeo anterior a essa troca, que também tem teste próprio de codificação. As provas não determinam máximos remotos. Os perfis de teste usaram arquivos sintéticos e os serviços temporários foram encerrados.

# MM-I — continuação do Nemotron no Windows

- Node 26.13.0, Chromium local, Whisper e PyAV disponíveis. **149/149** testes focados com os runtimes e **61/61** no recorte de rotas e prévia. Typecheck e build aprovados. A rodada Playwright de produção anterior ao último ajuste passou **43/43**, com simulador e dados descartáveis. Após o build final, a spec dirigida passou **4/4**, incluindo descoberta em `/model/info`, WAV com prova e tetos locais, recusa de vídeo e prévia sem chamada ao gateway.
- A primeira rodada focada revelou três falhas por ausência dos dados de fontes no recibo. O contrato de gravação foi restaurado e os três testes passaram. A falha da tela de Provedores ao incluir um rótulo de origem no campo manual foi corrigida e passou no reteste.
- A primeira suíte ampla no Windows registrou **2.724 aprovados, 58 pulados e 39 falhas**. Uma delas foi a da tela de Provedores corrigida durante a rodada. Uma cópia limpa de `29c2b09` reproduziu **35 falhas em 12 arquivos**, incluindo dependências de `/bin/sh`, caminhos POSIX e permissões. Os três casos restantes de App e streaming passaram no reteste focado na base e na árvore atual. O lint dos demais arquivos alterados passou. Os três apontamentos de `agir/server/rotas.ts` nas importações e no bloco `finally` foram reproduzidos na base.
- Os ensaios são com simulador. A homologação ainda requer o Agente Window ligado ao LiteLLM real, inclusive descoberta, bloqueio da rota textual e envio na rota multimodal.

# MM-I — PDF anterior no fluxo de produto

`/tmp/mmi-anterior-real-suite.log` **3/3** com Whisper/PyAV e simulador; após acrescentar verificação do download e ausência de PDF bruto, `/tmp/mmi-anterior-real-e2e-final.log` **1/1**. A tarefa pendente foi inserida controladamente via API, sem interceptar plano, proposta ou SSE. Upload, seleção, cancelamento, nova confirmação, texto extraído e recibo após F5 passaram; nenhum segundo upload, PDF original igual no download antes/depois. Modelo e deployment são simulados. O primeiro ensaio falhou porque o simulador exigia pin em mensagem textual comum; o segundo por texto esperado diferente do aviso real. Ambas correções foram na fixture, não no produto. Não é prova de LiteLLM real ou Windows.

# MM-I — validade de prova visual por capacidade

- `/tmp/mmi-prova-cruzada-red.log` demonstrou que uma evidência recente de texto em perfil composto renovava indevidamente visão expirada e habilitava texto PDF e imagem. O planejador agora seleciona prazo de evidência suportada somente da chave visual, identidade e revisão corretas; `/tmp/mmi-prova-cruzada-green.log` **42 passaram, 2 ignorados**. A fonte efetiva de produção usualmente contém apenas a entrada visual; o teste cobre perfil composto, não demonstra exploração em produção.
- Typecheck `/tmp/mmi-prova-cruzada-tsc3.log`, lint `/tmp/mmi-prova-cruzada-lint3.log`, build `/tmp/mmi-prova-cruzada-build.log` e Playwright produção `/tmp/mmi-prova-cruzada-e2e.log` **7/7** passaram. Duas tentativas anteriores de typecheck foram corrigidas no teste por tipo readonly e inferência literal.
- `/tmp/mmi-indep-geral.log`: **2758 passaram, 59 ignorados, 265 arquivos passaram e 6 ignorados**. A bateria começou antes da correção e carregou o arquivo de testes do planejador posteriormente (20 testes); não representa snapshot atômico de uma revisão, nem valida os perfis ignorados. Whisper e PyAV estavam configurados, com simuladores.
- Consultado em `BerriAI/litellm` o arquivo `litellm/types/utils.py` da tag `v1.89.3`: `ProviderSpecificModelInfo` anuncia visão, áudio e PDF, mas esse trecho não fornece limites de bytes por formato ou prova de aceitação; buscas adicionais na API atingiram limite de requisições. Isso não é prova de ausência de campos em todo o projeto e não autoriza inventar limites para um deployment. Limites remotos continuam pendentes.

# MM-I — WAV isolado em produção Linux

`/tmp/mmi-indep-wav-e2e-green.log`: **2/2** com WAV de fala sintética, Whisper local configurado, servidor de produção e simulador LiteLLM. Sonda fixa destino; prévia e confirmação informam transcrição, cancelamento não envia, F5 pede nova decisão; simulador recebe texto com “madeira”, não WAV bruto, e recibo sobrevive F5. `/tmp/mmi-indep-sem-whisper-e2e-green.log`: **2/2** com variáveis explicitamente vazias, sem executar a jornada de transcrição. Uma primeira execução com Whisper falhou somente em expectativa de prévia antiga; outra sem variáveis herdou ativação automática do runtime instalado. Fixture agora controla explicitamente variáveis do servidor. Não demonstra capacidades ou limites do LiteLLM real nem Windows.

# MM-I — texto derivado isolado, checkpoint Linux

- REDs `/tmp/mmi-texto-indep-plano-red.log`, `/tmp/mmi-indep-proposta-red.log`, `/tmp/mmi-indep-ui-red.log`, `/tmp/mmi-indep-chip-red.log`. Plano recusa alias não fixado, prova ausente/vencida, identidade divergente e restrições inválidas; proposta revalida e não lê antes da confirmação. Cancelamento ou troca de destino não faz fetch.
- `/tmp/mmi-indep-foco-final.log`: **424/424** em 20 arquivos, com PyAV e Whisper locais. `/tmp/mmi-indep-ledger-debug2.log` usa ledger e SSE reais, PDF sintético e prova visual injetada, sem PDF bruto. O teste de transcrição local do executor usa Whisper configurado; ainda não é a jornada de UI independente completa de WAV.
- `/tmp/mmi-indep-producao.log`: **33/33** Playwright com servidor de produção Linux, incluindo PDF real sintético através de sonda nativa simulada, prévia, cancelamento, F5, confirmação, leitor, transporte e recibo. Nenhuma dessas provas é teste do LiteLLM real ou Windows. O primeiro `/tmp/mmi-indep-e2e.log` teve um falso erro na fixture que interpretava GET como JSON; corrigida a fixture e `/tmp/mmi-indep-e2e2.log` passou **2/2**.
- TypeScript `/tmp/mmi-indep-tsc.log`, lint dirigido `/tmp/mmi-indep-lint.log` e build `/tmp/mmi-indep-build.log` passaram; Vite avisa sobre chunks. Primeira bateria focada falhou em dois testes que esperavam indisponibilidade mesmo com Whisper configurado; atualizados para exigir transcrição ou indisponibilidade, nunca original, e repetidos na bateria verde.
- A prova pequena só fixa identidade e destino, não demonstra limites remotos de texto ou mídia. Não há habilitação de originais sem limites confiáveis; extração pode falhar depois da confirmação e conteúdo derivado continua não confiável. A alternativa mediada por ferramenta e a homologação Windows ainda são trabalho aberto.

# MM-I — lote de original e texto derivado

- REDs `/tmp/mmi-texto-plano-red.log`, `/tmp/mmi-texto-proposta-red.log`, `/tmp/mmi-texto-recibo-red.log`, `/tmp/mmi-texto-ui-red.log`; **400/400** em 19 arquivos na regressão dirigida `/tmp/mmi-texto-integrado-foco.log` com PyAV e Whisper locais, provas e limites sintéticos. O teste `/tmp/mmi-texto-ledger-sse.log` usa upload/ledger, proposta, SSE e transcript reais com provedor simulado: WAV original e texto extraído do PDF no mesmo envio; intenção antes do fetch e recibos duráveis sem PDF em base64. O texto pode ser dado adversarial, e rotulá-lo como dado não impede injeção de prompt.
- TypeScript `/tmp/mmi-texto-final-tsc.log`, lint dirigido `/tmp/mmi-texto-final-lint.log` e build `/tmp/mmi-texto-integrado-build.log` passaram; Vite avisa sobre chunks. Lint inicial incluindo `session-persistence/index.ts` apontou erro `_anterior` já presente no HEAD antes desta alteração; `rotas.ts` também tem erros de lint preexistentes e foi omitido do lint dirigido.
- Playwright produção Linux `/tmp/mmi-texto-integrado-e2e.log`: **31/31**. Jornada nova de lote intercepta plano, proposta e SSE: confirma rótulos e envio ao run, mas não prova transporte. Após expandir os cenários, `/tmp/mmi-texto-cancelar-e2e.log` passou **1/1** (cancelar, F5 e nova confirmação, sem run até aceitar) e `/tmp/mmi-texto-recibo-restart-e2e2.log` **1/1** (fixtures sintéticas de recibo após F5/reinício). A primeira adaptação desse último falhou porque a UI agrupa as tentativas na mesma lista mista; corrigido o seletor, sem alteração de produto.
- O item original exige prova/limites de rota e destino comum. A sonda real não fornece limites nativos; não torna este caminho usável para originais reais. Para texto, apenas tetos defensivos locais, que não garantem aceitação remota. Alternativa isolada ainda passa pela ferramenta, não pelo plano único; UI real Windows/LiteLLM não foi testada.

# MM-I — transporte e execução privada de texto derivado

- RED `/tmp/mmi-texto-lote-serializador-red.log` e `/tmp/mmi-exec-texto-red.log`; GREEN `/tmp/mmi-exec-texto-verificado.log`: **76/76** com PyAV e Whisper configurados. PDF sintético e transcrição WAV real local são enviados ao provedor simulado somente como texto; teste WAV original + texto de PDF no mesmo fetch, nome vinculado ao escopo, conteúdo ausente do resultado e falha antes de intenção. Nenhum teste confirma compreensão, imunidade a instruções embutidas ou limites remotos.
- Texto em objeto JSON identificado como dado de anexo; teste de bytes e escape JSON exatos, limite de caracteres, Unicode malformado, quantidades e tamanho de corpo. Isso não é garantia contra injeção de prompt.
- TypeScript `/tmp/mmi-exec-texto-tsc2.log`, lint focado e build `/tmp/mmi-texto-derivado-build.log` passaram; Vite avisa sobre chunks grandes. O primeiro typecheck falhou por lib TS anterior a `isWellFormed`; corrigido com conferência UTF-8 por roundtrip.
- Ainda não exercitado por Playwright: núcleo não está conectado à interface. Plano, apresentação, recibos, reenvio e limites remotos continuam pendentes; não declarar MM-I concluída.

# MM-I — regressão integrada após lote de quadro

- `/tmp/mmi-geral-quadro.log`: **2730 testes passaram, 61 ignorados**, 265 arquivos passaram e 6 ignorados; execução sem configuração completa de Whisper/perfis especiais, não equivale à bateria de 2733/39 anterior. Há avisos React `act`.
- `/tmp/mmi-quadro-integrado-build.log`: build passou, com aviso Vite de chunks grandes.
- `/tmp/mmi-quadro-integrado-e2e.log`: **29 passaram, 1 ignorado** em originais, inspeção, vídeo e recibos, produção Linux; a jornada nova de lote intercepta plano/proposta/SSE. Transcrição local ignorada por falta das variáveis corretas nessa rodada foi repetida separadamente com Whisper e passou **1/1** (`/tmp/mmi-quadro-audio-e2e.log`); provedor simulado, material sintético.
- Estes resultados não resolvem integração de alternativas mediadas em lote nem a fonte confiável de limites remotos; MM-I não está concluída ou pronta para homologação real.

# MM-I — falha de quadro em lote

Teste vermelho `/tmp/mmi-quadro-indisponivel-red.log` mostrou mensagem genérica; após ajuste, `/tmp/mmi-quadro-indisponivel-green.log` passou **39/39**. O MP4 MJPEG sintético permanece guardado, sem intenção ou envio, e a mensagem descreve requisitos gerais sem afirmar causa. TypeScript e lint focado passaram. Esta alteração ainda não recebeu nova rodada de build ou Playwright.

# MM-I — lote de original e quadro (checkpoint Linux)

- Testes vermelhos anteriores: proposta conjunta e recibo durável (`/tmp/mmi-lote-quadro-red.log`); seleção/diálogo e rótulo ao vivo (`/tmp/mmi-lote-quadro-ui-red.log`). Teste de servidor usa PDF sintético, MP4 H.264 sintético e prova/limites injetados: confirma destino comum, extração após autorização, PDF e PNG em um POST, sem vídeo bruto, intenção por representação e bloqueio diante de destino ou bytes alterados. Projeção durável distingue `quadro` de `mp4` e não aceita terminal alterado.
- Regressão dirigida **243/243 em 11 arquivos** (`/tmp/mmi-lote-quadro-foco.log`; avisos React `act`), incluindo C-2/C-3a, rotas, autorização, proposta e recibos. TypeScript e lint focado passaram (`/tmp/mmi-lote-quadro-tsc.log`, `/tmp/mmi-lote-quadro-lint.log`); build passou com aviso de chunks (`/tmp/mmi-lote-quadro-build.log`). Nomes não correspondentes fornecidos ao comando Vitest não foram executados.
- Playwright produção Linux: **17/17** em originais, vídeo e recibos (`/tmp/mmi-lote-quadro-e2e.log`). A jornada nova usa upload e persistência reais, mas intercepta plano, proposta e SSE; verifica confirmação única e indicação de quadro na tela, não prova transmissão nem recibo durável. A projeção durável foi testada separadamente em Vitest. Dados, provas e provedor são sintéticos; `/tmp` é efêmero.
- Ainda não há plano unificado de transcrição/PDF mediado ou autoridade de limites remotos; teste não prova LiteLLM real, Windows ou homologação. Não confundir este lote com conclusão da MM-I.

# MM-I — codec do envelope `file` (checkpoint Linux)

A sonda `file` usa MPEG-4; o executor não deve generalizar essa prova a H.264 ou outros codecs. Teste anterior encontrou envio possível com H.264 em `file` (`/tmp/mmi-mpeg4-executor-red.log`). A inspeção agora exige MPEG-4 para `file` e H.264 para `video_url` nos bytes autorizados. Sem codec compatível ou decodificador disponível, não registra intenção nem faz fetch; informa que não pôde verificar, sem alegar diagnóstico exato. O plano avisa qual codec será verificado após confirmação. Não prova áudio, duração, limites ou decodificação integral.

Testes de executor, proposta e inspeção **40/40** (`/tmp/mmi-mpeg4-aviso-green.log`), TypeScript e lint dirigidos passaram (`/tmp/mmi-codec-tsc.log`, `/tmp/mmi-codec-lint.log`); build passou (`/tmp/mmi-codec-build.log`, com aviso de chunks). Produção Linux com simulador: **17/17** nas specs de originais, provas e vídeo (`/tmp/mmi-codec-producao.log`). Esse recorte não testa original real com limites remotos nem é homologação; logs são efêmeros.

# MM-I — sonda e transporte de vídeo H.264 (checkpoint Linux)

- Branch atualizada por `git pull --ff-only` até `8f8b17b`. Para LiteLLM, a sonda usa vídeo H.264 sintético com `video_url`; descoberta e chamada ao deployment fixado precisam acertar o desafio no mesmo envelope. Se não houver prova, tenta `file` com MPEG-4. Endpoint oficial mantém `file`. O cache e a foto da proposta conservam o envelope, e mudança antes da confirmação recusa o envio. **A sonda não fornece limites.**
- No executor, `video_url` exige hash autorizado e inspeção local de H.264 em subprocesso antes da intenção de rede; codec não suportado, decodificador ausente, erro ou cancelamento fecham a rota. A inspeção decodifica o primeiro quadro e não comprova duração, todos os frames, áudio nem interpretação remota. A ferramenta local de quadro aceita agora H.264 e MPEG-4, sob os limites existentes, mantendo indicação de perda e preservação do original. Fixtures H.264 e MJPEG são sintéticas e pequenas.
- Vermelhos `/tmp/mmi-video-envelope-red.log`, `/tmp/mmi-video-sonda-red.log`, `/tmp/mmi-video-executor-red.log`, `/tmp/mmi-h264-quadro-red.log`; recorte posterior **213/213 em 10 arquivos** (`/tmp/mmi-h264-foco.log`) e inspeção adicional **2/2** (`/tmp/mmi-h264-inspector.log`). TypeScript (`/tmp/mmi-h264-tsc.log`), lint focado (`/tmp/mmi-h264-lint.log`) e build (`/tmp/mmi-h264-build.log`, aviso de chunks) passaram.
- Playwright de produção Linux: **40/40** (`/tmp/mmi-h264-producao.log`), com servidor e destino simulados e motores locais. A prova de vídeo percorre `video_url` H.264, streaming e pin; a jornada nova envia somente o quadro e verifica download do original. Algumas propostas/recibos são sintéticos conforme specs. Não houve teste desta implementação com LiteLLM real nem Windows; logs em `/tmp` são efêmeros.
- Ainda faltam autoridade de limites remotos, integração comum de alternativas/lotes, e comprovação real. A sonda H.264 usa encoder `libx264` local; se indisponível, essa sonda falha fechada e tenta o contrato anterior. Não é homologação.

# MM-I — contrato real do Nemotron via LiteLLM

- Em uma instância temporária do LiteLLM 1.89.3 no Windows, o YAML local publicou as três capacidades nas quatro entradas do alias. Em `/v1/chat/completions`, o modelo identificou a cor de um PNG com `image_url`, transcreveu uma frase sintética em inglês com `input_audio` e identificou duas cores em sequência de um MP4 H.264 com `video_url`. O MP4 com codec MPEG-4 antigo retornou HTTP 400 por erro de decodificação.
- Uma sonda textual no proxy ativo retornou `x-litellm-model-id` com identidade distinta do alias. Uma segunda chamada usando essa identidade retornou HTTP 200 com a mesma identidade. Esse ensaio não demonstra fixação com mídia nem limites da rota. A instância ativa ainda usava o YAML anterior.
- Os testes acima passaram pela API do LiteLLM. Não exercitaram o adapter do Agente Window, o consentimento ou o recibo. O arquivo de configuração local contém credenciais e está fora do Git.

# MM-I — original e imagem no mesmo pedido em 30/11/2026

- Build de produção e **39/39 jornadas Playwright no Windows** com Chromium local e configuração descartável. A jornada nova exercita upload e publicação reais, as propostas e o SSE simulados, uma confirmação e uma execução. Na primeira bateria, a fixture anterior simulava original nativo para um PNG. A fixture passou a oferecer original apenas para PDF e a bateria completa passou.
- Testes focados **130/130** e recorte de rotas **56/56**. A integração do servidor confere o PDF original e o PNG preparado no mesmo POST ao destino simulado, além da recusa de destino divergente ou alterado após a proposta. Recibos mistos foram validados após reidratação. O teste da confirmação, repetido após acrescentar o aviso de tetos locais, passou **22/22**. Lint direcionado e `git diff --check` passaram.
- As provas e os limites nativos são sintéticos nessas validações. Permanecem pendentes o plano misto com alternativas da ferramenta e quadro de vídeo, a comprovação dos limites efetivos e a validação integrada com o LiteLLM real.
- Após incluir o aviso no diálogo misto, o novo build de produção e a repetição da jornada direcionada no Windows passaram.

# MM-I — regressão de produção no Windows em 30/11/2026

- Base `162cc9f`, Node 26.13.0, Chromium local, Whisper e decodificador instalados. Na primeira rodada de sete specs, **31/32** passaram. A retomada de fonte anterior pressupunha um perfil sem modelo, mas o servidor usava o caminho padrão de provedores e respondeu HTTP 200. Quatro specs passaram a usar caminhos descartáveis de configuração. A prévia da jornada era local e os runs correspondentes eram interceptados.
- Depois do isolamento e das correções do planejamento, a bateria `e2e/mmi_.*.spec.ts` em produção com `MMI_TEST_PRODUCTION=1` passou **38/38** no Windows. Cobriu retomada, F5/reinício, Explorer, WAV transcrito, quadro de MP4, PDF, imagens e limites sintéticos. Os cenários de originais na interface usam propostas ou respostas simuladas. O teste de integração do executor transmitiu WAV e PDF com tetos individuais diferentes a um destino simulado, recusou excesso e rejeitou outro destino.
- **90/90** testes focados de planejamento, medição, proposta, transporte e executor e **56/56** no recorte HTTP. Na prévia publicada, 300 bytes só permitem concluir um limite superior de 32 ms para WAV PCM inline. O teste aceita o teto de 32 ms e recusa o de 31 ms mesmo com duração forjada de 1 ms no pedido. Build de produção com typecheck, lint dirigido e `git diff --check` passaram.
- A validação do pool LiteLLM real, o plano com originais e derivados no mesmo pedido e a autoridade de limites remotos continuam pendentes. O roteiro de homologação permanece preliminar.

# MM-I — extração do App e bateria geral posterior

- `retomarAnexos` coordena retomada com portas explícitas e preserva guardas e confirmação nova; `pararExecucoes` trata ACKs e mensagens por sessão/chat. Testes dirigidos: **16/16** na retomada (`/tmp/mmi-extrair-retomar-final.log`), **28/28** em serviços e C-2 (`/tmp/mmi-extrair-guards.log`) e **40/40** no recorte de arquitetura, serviços e editor anterior ao último teste acrescentado (`/tmp/mmi-extrair-foco-final.log`). `App.tsx` mede **2879 linhas**, teto **2889**, sem comprimir ou elevar a trava.
- Fixtures de breadcrumbs e Monaco reproduziam falhas na base original: agora exercitam raiz/picker, ícone e separadores, falha visível e prontidão do editor com API de atalhos simulada. **10/10** (`/tmp/mmi-editor-fixtures-green.log`); não prova falha real do import dinâmico em navegador.
- Bateria geral isolada após todas as alterações: **269 arquivos passaram, 1 ignorado; 2733 testes passaram, 39 ignorados; nenhuma falha** (`/tmp/mmi-geral-extrair.log`). Os resultados vermelhos descritos nas seções históricas abaixo foram anteriores a essas correções. TypeScript forçado e ESLint dos serviços e fixtures alterados passaram (`/tmp/mmi-extrair-tsc-final.log`, `/tmp/mmi-extrair-lint-final.log`); lint geral não foi declarado verde e há erros anteriores em App/rotas. Build de produção passou com aviso de tamanho de chunks (`/tmp/mmi-extrair-build.log`).
- Playwright de produção Linux, após o build: **38/38** em dez specs multimodais (`/tmp/mmi-extrair-producao.log`), com simulador, fixtures e motores locais. Algumas propostas, respostas e recibos são sintéticos. Isto não demonstra execução mista unificada, limites reais, Windows ou LiteLLM real; não é homologação. Logs em `/tmp` são efêmeros.

# MM-I — regressões de streaming, acessibilidade e landing

- `chatStreamingFatia09` passou 4/4 na base original, mas a fixture atual devolvia 204 sem confirmação para `/api/sessions`. O contrato novo da fila exige ACK consistente de ID, mutação e revisão; a aplicação bloqueava corretamente. Com servidor HTTP simulado de sessão/revisões e CAS, sem mockar a fila, os quatro cenários originais voltaram a passar. O teste adicional verifica que ACK inválido conserva a tarefa e impede o run; no cenário de streaming se verifica que um ACK contendo a tarefa precede Agir (`/tmp/mmi-stream-ack-green.log`, **5/5**). A falha não comprova defeito de streaming em produção; a correção é na fixture, sem alterar o produto ou dispensar o gate.
- `c3aCompatibility`: teste exigia dizer “armazenado” para arquivo apenas selecionado no rascunho. Corrigida expectativa para a descrição atual e verificada a ausência de afirmação de armazenamento; foco, Delete, setas, IME e envio seguem testados. `fatia07_destravar`: teste procurava seletor removido; passou ao menu atual e ganhou verificação da entrada `exemplo.txt` no Explorer com respostas simuladas de raiz/listagem/stat, mantendo prova sem mensagem ou F5. Não mudou a política de filesystem. Testes isolados em `/tmp/mmi-acess-landing-1.log` (6/6 em C-3a) e `/tmp/mmi-landing-green.log` (**3/3**).
- Regressão conjunta `/tmp/mmi-regressao-stream-final.log`: **21/21 em 4 arquivos** (streaming, acessibilidade, landing e recuperação). Outros nomes solicitados no comando não correspondiam a arquivos e não foram executados; não contá-los. TypeScript (`/tmp/mmi-test-regress-tsc.log`) e lint dos três testes passaram. O limite arquitetural de `App.tsx` e as duas falhas de `editorTabs` e `monacoLoadFailure` seguem abertas; não houve nova bateria geral neste recorte. Logs em `/tmp` são efêmeros.

# MM-I — confronto da bateria geral e endurecimento

- Bateria geral inicial com HOME descartável `/tmp/mmi-bateria-completa.log`: **258 arquivos passaram, 9 falharam e 1 foi ignorado; 2692 testes passaram, 15 falharam e 39 foram ignorados, mais quatro exceções não capturadas**. Comparação dirigida dos mesmos nove arquivos no checkout arquivado limpo `e1ba265` e dependências equivalentes `/tmp/mmi-bateria-baseline.log`: **os mesmos 15 testes falharam e quatro exceções ocorreram**. Isto estabelece anterioridade em relação às alterações não commitadas desta rodada, não em relação a toda MM-I.
- Corrigida a auditoria textual que não reconhecia specs no topo e não analisava títulos parametrizados por template literal. O teste prova que um bloco sem `expect` não herda asserção de outro, inclusive `test.skip`; specs vazias seguem reprovadas (`/tmp/mmi-auditoria-param.log`, **7/7**). A auditoria ainda é regex e não cobre todas as sintaxes possíveis de TypeScript/Playwright; não equivale a análise AST.
- `ProvidersView` recebia fixtures sem `modelosHabilitados` e lançava exceção; teste vermelho `/tmp/mmi-provedor-red.log`, correção mantém a verificação desabilitada quando a lista salva está ausente. Testes de descoberta agora consultam especificamente a lista de modelos disponíveis e esperam sua atualização, sem confundir opções da verificação multimodal. Com o teste de configurações, **32/32** (`/tmp/mmi-provedor-green.log`).
- A auditoria do índice identificou ambiguidade para mensagem ou artefato duplicado. Há aviso conservador em vez de atribuição única, também para mediados; vermelho `/tmp/mmi-colisao-red.log`, verde **16/16** com auditoria e projeções de cliente (`/tmp/mmi-colisao-green.log`). O aviso não altera autorizações nem comprova envio. TypeScript (`/tmp/mmi-colisao-tsc.log`), lint focado e build (`/tmp/mmi-colisao-build.log`, com aviso de chunks) passaram. Produção Linux após mudança: **2/2** jornadas de fonte/recibo anterior (`/tmp/mmi-colisao-e2e.log`), ainda com proposta/SSE sintéticos.
- Uma segunda bateria `/tmp/mmi-bateria-apos-correcoes.log` teve **11 falhas, 2673 aprovações e 65 skips** em 268 arquivos, sem exceções; foi executada durante edição e capturou o novo teste de colisão antes da implementação. Esse teste passou depois na bateria dirigida. O ambiente dessa segunda execução também não definiu `AGENTE_WINDOW_TEST_HOME`, logo a contagem de skips não é comparável diretamente à primeira. As outras dez falhas coincidem com testes já vermelhos em `e1ba265`. Não remover nem ignorar essas falhas.
- Bateria final após congelar os fontes, com `HOME` e `AGENTE_WINDOW_TEST_HOME` descartáveis: **261 arquivos passaram, 6 falharam e 1 foi ignorado; 2700 testes passaram, 10 falharam e 39 foram ignorados**, sem exceções não capturadas (`/tmp/mmi-bateria-final.log`). As dez falhas já foram reproduzidas na comparação `e1ba265`: `c3aCompatibility` (2), `chatStreamingFatia09` (4), `c2Arquitetura` (1), `fatia07_destravar` (1), `editorTabs` (1) e `monacoLoadFailure` (1). O confronto não comprova que esses testes eram verdes antes da MM-I; seguem dívida de regressão aberta. A trava de linhas do App e os contratos de acessibilidade/streaming merecem investigação, sem elevar teto ou alterar asserções apenas para obter verde.
- Comparação adicional com a base original da branch `e0b337c` (`/tmp/mmi-bateria-base-branch.log`): `chatStreamingFatia09` passou **4/4** e `fatia07_destravar` passou **3/3** nessa base; os testes e a aplicação mudaram desde então. Portanto suas falhas atuais **não podem ser chamadas de pré-existentes à branch**: investigar mudanças de comportamento e/ou fixtures. `editorTabs` e `monacoLoadFailure` reproduziram as duas falhas. `c3aCompatibility` e `c2Arquitetura` não existiam nessa base e não foram comparados. Isto não isola qual commit causou a divergência.
- Logs `/tmp` são efêmeros; não são homologação, prova de Windows, limites remotos, LiteLLM real ou execução mista.

# MM-I — histórico, retomada e reinício

- Testes vermelhos: dois casos de indicação de fonte anterior (`/tmp/mmi-historico-fonte-red.log`), três terminais de recibo incompatíveis (`/tmp/mmi-terminais-red.log`) e retomada de recibo sem anexo próprio (`/tmp/mmi-recibo-fonte-red.log`). Regressão dirigida posterior: **423 passaram, 1 ignorado**, em 28 arquivos (`/tmp/mmi-rodada-unit-integrada.log`). Inclui rotas, ledger, isolamento, restrições, executor, recibos e recuperação. Testes específicos de identidade: **21/21** (`/tmp/mmi-identidade-final.log`).
- Build com TypeScript e lint dirigido passaram (`/tmp/mmi-rodada-build-final.log`, `/tmp/mmi-rodada-lint.log`); o aviso de tamanho dos chunks permanece. Playwright de produção Linux com motores locais, simulador e dados descartáveis: **38/38** (`/tmp/mmi-rodada-producao-final.log`). Inclui fonte anterior e recibo após F5, cancelamento, mudança de contexto e recuperação. Plano/proposta/SSE e alguns recibos são sintéticos como indicado nas specs; teste de retomada por recibo não possui fonte real no ledger e não prova autorização de envio.
- A bateria anterior teve **36 passaram e 1 falhou** (`/tmp/mmi-rodada-producao.log`); reteste da jornada específica deu **2 passaram e 1 falhou** (`/tmp/mmi-rodada-falha-reteste.log`) e ensaio de diagnóstico deu **9 passaram e 1 falhou** (`/tmp/mmi-recovery-diagnostico-falha2.log`). Nessa falha, comparação de snapshots sintéticos mostrou revisão igual, resposta final presente só no backup local e proteção de recuperação ativa. Outro ensaio não provocou falha (**6/6**, `/tmp/mmi-recovery-diagnostico-falha.log`); não generalizar a causa para todas as ocorrências. O teste de continuidade aguarda a resposta gravada, e outro força 503 antes do autosave e testa preservação, retry explícito e ausência de run duplicado; ambos passaram (`/tmp/mmi-recovery-cenarios.log`). Não foi alterada a política de recuperação.
- Todos os logs `/tmp` são efêmeros. Nada disso comprova limites remotos, execução mista completa, Windows, LiteLLM real ou homologação. O erro anterior de parsing HTTP mantém causa desconhecida.

# MM-I — seleção de fonte anterior na retomada

- Vitest `/tmp/mmi-anterior-red.log`: 3 falhas esperadas antes da implementação; regressão `/tmp/mmi-anterior-regressao.log`: 149/149 em 8 arquivos, incluindo seleção, espera, cancelamento, troca de contexto e provas de metadados/ledger de mesmo chat, ordem e duplicatas. Os logs em `/tmp` são efêmeros.
- Build de produção com TypeScript e lint dirigido passaram (`/tmp/mmi-anterior-build-final.log`, `/tmp/mmi-anterior-lint-final.log`).
- Playwright em Linux `/tmp/mmi-anterior-integrada.log`: 13 passaram, 1 ignorado (sondas de originais dependentes de ambiente), em quatro specs. Na nova jornada, upload e persistência são reais; tarefa sem resposta é inserida controladamente na sessão publicada. Após F5, cancelamento não consulta plano/proposta, plano real retorna 409 por modelo indisponível, e plano atrasado é descartado ao sair e voltar. Um plano/proposta/SSE sintéticos exercitam nova confirmação e ausência de upload/duplicação. Esta jornada não comprova envio original real, limites remotos nem validação de titularidade pelo plano real que recusou antes de chegar a ela; essa validação tem regressão server-side separada em `metadadosPlano.test.ts`.
- Sem teste de Windows/LiteLLM real neste recorte; não cobre lista visual cheia, fluxo integrado de lote misto ou reuso de autorizações. Não autoriza originais sem limites comprovados e não é homologação.

# MM-I — duração de WAV PCM no executor

Um teste mostrou que restrição de duração no executor era ignorada e a chamada podia alcançar a fronteira de rede (`/tmp/mmi-wav-red.log`). Após implementação, teste de assinatura descobriu que `ascii` no Node aceitava bytes com bit alto; corrigido com comparação de bytes sem truncamento (`/tmp/mmi-wav-assinatura-red.log` e `-green.log`). Casos cobrem arredondamento, cabeçalho inválido, limite exato/excedido, restrição desconhecida, cópia de bytes, alteração de prova e recusa antes da intenção. Regressão Vitest **298 passaram, 1 ignorado** (`/tmp/mmi-wav-regressao-final.log`); TypeScript, build e lint focado passaram. Playwright de produção **14/14** (`/tmp/mmi-wav-prod-final.log`); parte das provas/SSE é sintética conforme as specs. O teste da duração no executor usa restrição sintética injetada: o fluxo real de proposta ainda recusa restrição de duração por falta de medida no planejamento, e a sonda não comprova limites. WAV não canônico, MP4 e caracteres não são medidos por este componente. Não comprova provedor real ou Windows.

# MM-I — restrições da autoridade de prova no plano

Testes vermelhos reproduziram descarte de restrições e seleção indevida do original (`/tmp/mmi-restricoes-servidor-red.log`). A correção encaminha as restrições à validação pura; teste abrange duração/caracteres por fonte, bytes, zero, valores inválidos, alternativa de quadro, HTTP forjado e mudança antes/durante leitura. Regressão Vitest **271 passaram, 1 ignorado** (`/tmp/mmi-restricoes-unit-final.log`), TypeScript, build e lint focado passaram. Playwright de produção **13/13** (`/tmp/mmi-restricoes-prod.log`); cenários usam provedor/partes simulados, como descrito nas specs. A sonda real continua sem fornecer limites ou restrições; não são prova de limites reais nem habilitação de originais. A primeira tentativa de exportar o validador ampliou indevidamente a API mínima e quebrou teste de integração; foi revertida, mantendo a validação existente no planejador puro.

# MM-I — navegação antes e durante publicação

Prévia atrasada na landing reproduziu reabertura indevida de sessão (`/tmp/mmi-previa-landing-red.log`). Uma tarefa textual com ACK atrasado também não exibiu o bloqueio esperado no teste anterior à correção (`/tmp/mmi-ack-text-red.log`). Depois, TypeScript, build e lint focado passaram; Vitest **109/109** (`/tmp/mmi-prelanding-unit-final.log`; avisos React `act` presentes). Produção **17/17** (`/tmp/mmi-prelanding-prod2.log`) inclui ida e volta durante prévia, ACK de criação, upload e ACK da tarefa; retry confirmou uma criação, um upload e tarefa única. Jornada adicional de prévia no chat **1/1** (`/tmp/mmi-previa-chat.log`) confirmou rascunho preservado e nenhum upload/run. Provas, proposta ou SSE são simulados onde indicado nos próprios testes; upload e persistência são reais. Não prova cancelamento de diálogo já aberto, retry após F5 para essa corrida, limites remotos, Windows ou provedor real.

# MM-I — saída e retorno durante primeiro envio

Uma nova jornada de produção falhou antes da correção: após sair e voltar durante proposta de original do primeiro envio, o diálogo antigo reapareceu (`/tmp/mmi-landing-epoca-red.log`). A época foi semeada ao abrir a sessão criada, antes do ACK; TypeScript, build, lint focado e Vitest **62/62** passaram. Playwright de produção **12/12** (`/tmp/mmi-landing-epoca-prod.log`) cobre a nova jornada e regressão de landing/chat, originais, visão, imagens, vídeo e guardar. A proposta nativa no teste novo é sintética; não comprova envio real.

# MM-I — navegação durante decisão pendente

Em produção, teste novo primeiro falhou: a landing não mudava o ID da sessão e o diálogo antigo aparecia (`/tmp/mmi-retomar-contexto-prod.log`, 2/3). Após correção, TypeScript/build e Vitest **62/62** passaram; Playwright **9/9** em originais, visão, imagens, vídeo e regeneração (`/tmp/mmi-navegacao-prod.log`). O teste foi reforçado com saída e retorno antes da resposta atrasada e a spec passou **3/3** (`/tmp/mmi-navegacao-volta-prod.log`). Lint focado do E2E passou; o lint geral de App tem falhas preexistentes documentadas. A proteção não substitui revalidação server-side.

# MM-I — regressão integrada após retomada

Com build de `1d100ae`, Playwright de produção passou **29/29**, sem skips, em dez specs com uma única worker, provedor simulado, motores locais de áudio/vídeo e dados descartáveis (`/tmp/mmi-retomada-integrada-prod.log`, temporário). Cobre retomada com ferramenta, permissão individual, F5/reinício, fontes/ZIP, recebidos de visão e bloqueio de originais sem limites. Algumas jornadas de originais usam prévia/proposta/SSE interceptados e um teste de recibo usa transcript sintético; não prova limites de serviços reais nem a execução mista integrada. Windows e LiteLLM real não foram executados.

# MM-I — restrições por item e representação

Os dois testes novos falharam na implementação anterior (medida genérica/ausente e derivada); depois Vitest dirigido **146/146**, lint focado, TypeScript e build passaram. A rota de prévia foi testada com medidas forjadas e teste espião confirmando que elas não chegam ao planejador. Playwright em produção **9/9** (`/tmp/mmi-medidas-por-fonte-prod.log`), com provedores e provas sintéticas. Medidas usadas nos testes do planejador são injetadas; o produto ainda não mede nem revalida duração/caracteres para envio nativo e não comprova limites remotos.

# MM-I — transparência da ferramenta de quadro

Vitest **119/119**, TypeScript, build e lint focado do E2E passaram. Playwright de produção com provedor simulado **3/3** (`/tmp/mmi-aviso-mediado-prod.log`), incluindo o aviso antes da autorização individual do quadro. O aviso não resolve limites remotos; o lint geral do arquivo de rotas tem erros preexistentes já registrados.

# MM-I — bloqueio de originais sem prova de limites

Vitest com decodificador de vídeo **13/13** e lint focado passaram. Playwright em produção **2/2** (`/tmp/mmi-gate-originais-prod4.log`): após sonda WAV/PDF/MP4 e fixação no provedor simulado, a consulta de plano não chama o provedor e não seleciona originais. Uma prévia de browser forjada força publicação de amostras; o plano publicado real retorna 200 com fonte própria, e proposta real retorna 409 para cada formato sem chamar o provedor. Os arquivos de amostra do gate são metadados/bytes sintéticos, não provas de interpretação. Uma rodada anterior teve **1/2** porque a nova jornada deixou sessões no perfil e o teste seguinte esperava a landing; isolamento corrigido e retestado. Não é prova dos limites reais nem homologação.

# MM-I — ferramenta na retomada de originais

Vitest **62/62**, lint focado, TypeScript e build passaram. Playwright de produção **4/4** em originais e regeneração (`/tmp/mmi-retomar-ferramenta-prod2.log`); a primeira tentativa teve **3/4**, com seletor ambíguo no teste novo, corrigido antes do reteste. A jornada adicional de produção com agente, persistência, ferramenta e provedor simulado reais passou **1/1** (`/tmp/mmi-retomar-ferramenta-real-prod.log`): cancela proposta de original sintética, F5, escolhe tentar ferramenta, verifica ausência de conteúdo antes das duas permissões e recebe texto PDF após autorização. Somente a prévia inicial/proposta de original foi interceptada. Isto não prova limites remotos nem integração de todas as rotas ao plano único.

# MM-I — consistência de limites planejados

Três testes novos falharam antes da correção: restrição individual omitida do plano, lote assimétrico prometido em ambas as ordens e alternativa preterida. Depois, regressão dirigida **157 passaram, 1 skip** em seis arquivos (`/tmp/mmi-limites-algebra-integrado.log`); o skip da sonda MP4 foi reexecutado com o Python de vídeo e o arquivo passou **8/8** (`/tmp/mmi-limites-video-unit.log`). TypeScript, lint focado e build passaram; Playwright de produção com simulador **8/8** (`/tmp/mmi-limites-algebra-prod.log`). A evidência é local, com limites sintéticos injetados: não comprova teto real ou resolve limites visuais/remotos.

# MM-I — transparência e lacuna dos limites de visão

Revisão estática: `verificarVisao.ts` testa uma imagem sintética pequena e `construirProvaVisao` associa `LIMITES_LOCAIS_VISAO`, sem prova de máximos do destino. Não afirmar que os limites remotos de visão foram comprovados; ambos os fluxos visual direto/mediado podem tentar acima do teto real do serviço. Avisos adicionados ao cartão e confirmação direta não substituem solução. Vitest focado **48/48**, TypeScript, build e lint sem erros (um aviso preexistente de hook) passaram; Playwright em produção com simulador **6/6** (`/tmp/mmi-limites-visao-prod.log`, temporário). Limites reais e Windows/LiteLLM seguem não verificados.

# MM-I — prioridade na retomada parcial

TypeScript, lint focado e build passaram. Vitest **19/19** testa prévia válida, alternativa, resposta malformada e falha. Playwright em produção **7/7** (`/tmp/mmi-prioridade-prod.log`, temporário) inclui retomada mista PDF/PNG com provas, proposta e SSE interceptados sinteticamente: preserva prioridade do original e informa a imagem guardada. As jornadas de visão e quadro usam provedor simulado real e demonstram a alternativa quando original não é comprovado. Não há prova de limite nativo nem execução mista conjunta.

# MM-I — retomada visual após cancelamento

Vitest focado **59/59**, TypeScript, lint focado e build passaram. Playwright em produção **7/7** para visão, vídeo e originais; depois, com jornada de quadro alterada, **3/3** (`/tmp/mmi-retoma-visao-prod.log`, `/tmp/mmi-retoma-quadro-prod.log`, temporários). As jornadas cancelam, recarregam e retomam a mesma tarefa com imagem ou quadro já armazenados, exigem confirmação nova e verificam payload e recibo; o cancelamento repetido de imagem não chama o provedor. Teste unitário cobre mudança de contexto durante confirmação. As provas são locais e sintéticas, não equivalem a homologação Windows ou prova de limites nativos.

# MM-I — confirmação visual depois da publicação (Linux)

Vitest dirigido **174/174**, lint dos arquivos envolvidos e build de produção passaram (`/tmp/mmi-pos-ack-units3.log`, `/tmp/mmi-pos-ack-build2.log`, temporários). Testes conferem ACK antes do vínculo e diálogo, falha de vínculo sem confirmação, cancelamento sem run, mudança de contexto, reenvio, autorização vinculada e recusa de fonte ou texto alheios. Playwright com servidor de produção, provedor simulado e motores locais passou **27/27** em dez specs (`/tmp/mmi-pos-ack-integrado.log`); inclui confirmação após publicação, cancelar e F5 sem envio, PNG/JPEG/WebP, quadro MP4, inspeção, WAV, ZIP, originais simulados e recuperação. O teste de restauração de originais usa transcript sintético e as jornadas de UI de originais usam propostas simuladas; não comprova limites ou envio nativo real. A primeira rodada visual teve **3 falhas em 5** pois o leitor legado exigia `pendente` antes do consentimento; após o vínculo interno específico e novos testes, o conjunto visual passou **5/5** e a regressão 27/27 passou. Windows/LiteLLM real não foram executados nesta etapa.

# Continuidade local da MM-I no Windows — 28/11/2026

**Roteamento e vínculo de visão.** O recorte de domínio, cliente, arquitetura e adaptadores passou **102/102**. O recorte de rotas passou **52/52 selecionados** com 60 fora do filtro. A execução ampla de `rotas.test.ts` teve cinco falhas da fixture one-shot da Fatia 13, que aponta para `/bin/sh` também na base e não encontrou esse caminho no Windows. Lint dirigido e build passaram. A bateria Playwright de produção teve **21/21**, com fixtures e destinos simulados. Cobre lote parcial e retomada, opção pela ferramenta mediada, cancelamento, F5, visão inicial e regenerada, Explorer, ZIP, PDF, WAV transcrito, MP4 por quadro e sondas. A prova de originais nas jornadas de interface intercepta plano, proposta e SSE. O teste de rotas executa a transmissão com limites injetados e backend simulado. Nenhum deles comprova os limites do pool real.

**Identificação de fonte no recibo mediado.** O primeiro recorte de produção teve **13/14**. A nova asserção de ZIP detectou que a classificação descartava o nome da fonte autorizada. Após a correção, passaram **43/43** testes dirigidos de classificação, projeção, recuperação e inspeção. O backend foi reconstruído e a jornada de ZIP passou **1/1**, com o nome do item no recibo ao vivo, após F5 e após reinício.

Base `9f45bcd`, Node 26.13.0 e perfis de teste descartáveis. O Playwright C-3a interrompeu a resposta HTTP **depois** de o servidor confirmar a gravação. A interface mostrou uma tarefa recuperável sem “Trabalhando”. “Tentar novamente” reaproveitou o mesmo ID, com uma única escrita da tarefa, nenhuma chamada a `/api/agir` e a mensagem preservada após F5. O caso E07 de parsing HTTP passou em três repetições em Vite. A causa da falha antiga de E07 continua desconhecida.

Jornada `trabalho movido` em produção com provedor simulado (`MMI_TEST_PRODUCTION=1`): a primeira rodada teve um teste aprovado e dois reprovados. A falha voltou em duas repetições com trace. O GET após reinício devolvia a resposta concluída, mas a recuperação local permanecia ativa e impedia o próximo envio. Após a limpeza automática para cópia incerta equivalente ao snapshot confirmado, a jornada passou três vezes. Backups divergentes e conflitos continuam disponíveis para decisão.

Vitest dirigido **101/101** em cinco arquivos (`c3aSend`, `ChatInput`, `sessionsClient`, `sessionRecovery` e `useSessionPersistenceConfirmacao`). O recorte anterior de `App.test.tsx` e `sessionsClient.test.ts` teve **84 aprovados e 13 pulados**. Typecheck, build de produção e lint dos serviços e testes alterados passaram. O lint de `App.tsx` e `ChatInput.tsx` reproduziu os mesmos 16 erros e dois avisos da base `9f45bcd`. O recorte de Windows desta rodada não usou o pool LiteLLM real.

Em produção com provedor simulado, a suíte de inspeção teve **10 aprovados e um pulado** sem variáveis de Whisper. A rodada dirigida posterior teve **4/4** com os runtimes Windows já preparados, incluindo a transcrição local do WAV e o envio autorizado de um quadro de MP4. O WAV original e o vídeo original permaneceram armazenados localmente. A rodada também verificou a indisponibilidade para um destino sem prova de visão.

Na primeira bateria completa C-3a, E14 usava DELETE direto logo após F5 e recebeu HTTP 409 por revisão divergente. O teste passou a excluir pelo controle da sessão, que espera o autosave pela fila. Em execução isolada, passou em três repetições com o menu de contexto. Na execução com sessões acumuladas, o trace mostrou o item do menu fora da área visível. A asserção passou a usar o botão de exclusão da própria linha, com a mesma confirmação e a verificação dos bytes preservados no projeto. A bateria C-3a final passou **16/16**.

# Continuidade MM-I — como reproduzir os recortes

Use checkout isolado e runtimes preparados pelos inicializadores do projeto (`platform/runtime.json`), sem copiar credenciais ou dependências de outra máquina. Na última rodada Linux foi usado Node 26.13.0. Os logs citados abaixo eram arquivos temporários de execução: **não são artefatos versionados e podem não existir no próximo ambiente**. Os testes e fixtures estão no repositório. Para reproduzir os recortes, na raiz de `platform/apps/workbench-v2`, com Node preparado no PATH:

```sh
npx vitest run src/bairros/2-inteligencia/casas/agir/__tests__/rotas.test.ts src/bairros/2-inteligencia/casas/agir/__tests__/vizinho.test.ts src/bairros/2-inteligencia/casas/agir/__tests__/agir.test.ts src/bairros/2-inteligencia/casas/agir/__tests__/representacoesMediadas.test.ts src/server/session-persistence/attachments/metadadosPlano.test.ts src/server/session-persistence/attachments/inspecaoConversa.test.ts src/server/session-persistence/resultadosMediados.test.ts src/services/sessions/resultadosMediados.test.ts src/services/sessions/sessionRecovery.test.ts src/__tests__/c3aSend.test.tsx src/__tests__/c3aArchitecture.test.tsx
npm run build
MMI_TEST_PRODUCTION=1 npx playwright test e2e/mmi_inspecao_zip.spec.ts e2e/mmi_video.spec.ts --workers=1
npx playwright test e2e/c3a_anexos.spec.ts --workers=1
```

As specs de áudio/vídeo exigem runtimes locais e modelo Whisper próprios; sem eles podem pular casos. Chromium pode precisar de `PLAYWRIGHT_CHROMIUM_EXECUTABLE` e bibliotecas locais; configure conforme o ambiente, não use caminhos temporários como requisito do produto. As specs MM-I indicadas acima usam servidor de produção com `MMI_TEST_PRODUCTION=1`; **`c3a_anexos.spec.ts` usa Vite dev** mesmo com essa variável. A suite mais ampla e as falhas intermitentes estão descritas abaixo. O build não deve ser executado em paralelo com navegador pesado em ambiente de pouca memória. Após mudanças, reexecutar testes, lint dirigido e matriz aplicável; números antigos não validam código novo.

# MM-I — recibos mediados e tarefa publicada (Linux)

Vitest dirigido **272/272** em 11 arquivos (`/tmp/mmi-mediados-final-unit.log`) cobriu transmissões acumuladas, revalidação, falha de disco antes e depois, cancelamento após fetch, tarefa ausente, projeção e envio textual. Após reforçar a associação na recuperação, novo recorte passou **118/118** (`/tmp/mmi-recovery-final2.log`); lint dirigido, typecheck, build de produção e `git diff --check` passaram. Uma primeira tentativa de build em paralelo com a regressão C-3a foi encerrada com código 137 durante Vite; o build sequencial posterior passou (`/tmp/mmi-build-recuperacao2.log`). O lint geral e o conjunto completo de App não foram declarados verdes.

Playwright com servidor de produção, provedor simulado e motores locais passou **14/14** (`/tmp/mmi-mediados-prod-e2e.log`): ZIP com recibos ao vivo e após F5/reinício, WAV e vídeo com recibos de quadro enviado e texto da análise. Numa rodada posterior, **13/14** passaram (`/tmp/mmi-mediados-prod-e2e2.log`); a única falha foi seletor incorreto no novo teste do diálogo de regeneração. Após corrigir esse seletor e usar botão exato, o teste ZIP completo passou **1/1** (`/tmp/mmi-mediados-aviso-e2e2.log`), cobrindo cancelamento do aviso sem reenvio, F5 e reinício. PDF e indisponibilidades passaram com as novas asserções na rodada de 13/14. O conjunto não foi integralmente reexecutado após essa correção de teste.

Uma rodada mais ampla teve **32 aprovados, 2 falhas e 8 não executados** (`/tmp/mmi-mediados-integrada-e2e.log`): C-3a E07 recebeu erro HTTP de parsing, e a jornada de arquivo movido permaneceu com recuperação local pendente após reinício. A causa de ambas não foi estabelecida. C-3a, cuja spec usa **Vite de desenvolvimento**, passou **15/15** em reteste (`/tmp/mmi-c3a-retest.log`); a jornada de arquivo movido passou no reteste de 13/14 acima. Esses retestes não apagam as falhas intermitentes nem são prova de estabilidade. O servidor e os perfis eram descartáveis; nenhum teste desta rodada usou destino real ou Windows. A integração da ferramenta e visão ao plano único, os lotes mistos, a comprovação de limites reais e a validação Windows continuam pendentes; MM-I não está homologada.

# MM-I — proteção intermediária de resultados mediados

Em Linux, Vitest dirigido **155/155** em três arquivos cobriu PDF com nomes `.wav` e `.txt`, sem extração antes da confirmação; mudanças de provedor, modelo, protocolo, endereço, credencial e revisão na fronteira do fetch sem capacidade conhecida; redirect 307 entre dois servidores HTTP locais sem envio ao segundo; recusa de `stream_options` sem repetição; e cancelamento depois do início do envio com possível efeito. O primeiro conjunto de 148/148 também passou com lint dirigido e build; após acrescentar os sete testes de transporte, `tsc -b` e lint do teste passaram. Playwright em servidor de produção com provedor simulado passou **14/14** nas jornadas de inspeção, ZIP, texto de projeto, PDF, transcrição WAV e vídeo (`/tmp/mmi-anexos-seguranca-e2e.log`), com motores locais de áudio e vídeo. Esses testes daquela etapa não provavam recibos duráveis da ferramenta, roteamento interno de gateway, limites reais de provedor ou Windows; os recibos foram acrescentados posteriormente acima. A ausência de transmissão não pode ser inferida de uma falha após fetch.

# MM-I — recibos de visão direta e recuperação

Em Linux, testes dirigidos **526/526 em 37 arquivos**, build (inclui `tsc -b`), lint dirigido e `git diff --check` passaram. A cobertura de rotas confere intenção registrada antes do fetch, fonte/histórico alterados, falha do disco antes e depois, efeito incerto, ausência de payload no recibo e confirmação apenas após streaming; a projeção do transcript rejeita evento terminal isolado/divergente, outro chat, tarefa alterada e snapshot forjado. O teste de recuperação cobre backup com edições, mensagem removida e arquivo ou texto divergente. O caminho direto compara o hash da imagem efetivamente enviada com a cópia para registrar imagem original, imagem preparada ou quadro; para MP4 não afirma áudio.

Playwright **25/25 em servidor de produção**, perfil descartável e provedor simulado (`/tmp/mmi-visao-e2e4.log`): inclui PNG/JPEG e WebP/PNG preparado, MP4 com quadro e download íntegro, F5 imediato, reinício do servidor e leitura dos recibos gerados pelo próprio aplicativo. Áudio e inspeção continuam com motores locais e provedor simulado. Os testes de originais da interface interceptam plano/proposta/SSE; o teste de restauração de originais insere recibo sintético. Nenhum comprova envio de originais ou limites no LiteLLM real. Regressões dirigidas posteriores passaram **107/107** e **111/111**, incluindo revogação da prova durante a gravação, cancelamento após o fetch com aviso de possível efeito e rejeição de mensagem atual com outro ID; novo build e Playwright de produção **4/4** também passaram. **Correção da evidência anterior:** na rodada 25/25 descrita abaixo, as duas specs de imagem executaram em Vite dev; só nesta rodada foram alteradas e executadas no servidor de produção. Antes da correção de recuperação de backup, o F5 imediato do vídeo falhou uma vez pois o backup sanitizado escondia o recibo do servidor; após a correção, os cinco testes de imagem/vídeo e a suíte 25/25 passaram. A confirmação legada de visão ainda não está integrada ao plano único e não vincula a decisão anterior ao upload ao hash do histórico publicado. Naquela etapa restavam recibos da ferramenta, lotes mistos e prova dos limites reais; veja o checkpoint mais recente acima. Não solicitar homologação ainda.

# MM-I — escopo dos recibos e matriz em preparação

Em Linux, a visão efêmera do recibo de originais passou a ignorar um evento terminal sem intenção e rejeitar mudanças de fontes, formato, estado de áudio ou destino em relação à intenção; terminal já consolidado continua imutável. Testes dirigidos de projeção local, transcript e rotas **99/99**, lint dirigido e build (inclui `tsc -b`) passaram. Playwright de produção **4/4** cobriu envio e conflito, recibo após F5/reinício e regeneração; os casos de interface usam propostas/eventos simulados. A tela de provas passou **3/3**, incluindo limites incompletos; lint sem erros, com um aviso preexistente de hook. A matriz em `VALIDACAO_MM-I_WINDOWS.md` é rascunho, não convite de homologação nem evidência real; pendências em `03`.

# MM-I — concorrência e retomada em Linux

Em checkout de trabalho e perfis descartáveis: Vitest dirigido 501/501 em 32 arquivos, incluindo os testes de fixture MP4 com Python multimídia; lint dirigido, build e `git diff --check` passaram. Playwright passou 25/25 para envio, F5, retomada, provas, imagem, ZIP, PDF, transcrição WAV, vídeo e Explorer; nessa rodada, as duas specs de imagem usaram Vite dev e as demais, produção. O teste de retomada usa upload e persistência reais, mas intercepta plano, proposta e SSE; outro teste provoca uma gravação concorrente pela API e verifica que a revisão velha não sobrescreve o servidor nem chama o modelo. As sondas usam conteúdo sintético e provedor simulado; não comprovam limites ou envio real pelo LiteLLM. O teste completo de App continua não executado integralmente; o lint geral pré-existente não foi declarado verde. Estado e pendências em `03`.

# 26/11/2026 — MM-I no Windows

**Retorno manual do ditado.** O proprietário confirmou que o Parakeet Ultra transcreveu corretamente. No reconhecimento real do navegador, a captura mostra a frase crescendo em várias cópias com prefixos sobrepostos. Durante a gravação o compositor mostrou apenas o texto de estado e os controles; o proprietário também relatou que, durante o processamento, só havia um estado textual. O teste automatizado anterior do navegador emitiu um único resultado simulado e não cobre o defeito. Ponto inicial da investigação: `src/components/useDitado.ts`, onde `onresult` lê `results[0][0].transcript` e acrescenta o texto a cada evento recebido, sem usar `resultIndex` ou `isFinal`. A origem exata dos eventos duplicados ainda precisa ser confirmada no navegador do teste manual. Próximas verificações em `06`.

**Ditado do microfone.** Playwright no Windows com Chromium e entrada de microfone sintética confirmou persistência de **Parakeet Ultra** após recarregar, cancelamento antes da transcrição, download no primeiro uso com cache vazio e transcrição em português dentro do rascunho, sem envio automático. A variante com cache preparado também passou no servidor de produção. Requisição de outra origem recebeu HTTP 403. O Vitest focado teve **58 aprovados, 3 pulados**, incluindo o reconhecimento do navegador com simulação do serviço. Checagem de tipos, build e instalação limpa pelo lockfile passaram. A instalação carregou o motor nativo de CPU a partir das dependências pré-compiladas. O serviço de reconhecimento externo do navegador e outras plataformas ficam para validação própria.

- Base `cc5ecc6`. Checkout e perfis descartáveis, Windows x64, Node 26.13.0 e Python 3.11. O instalador do projeto baixou diretamente os pesos oficiais do Whisper e verificou os hashes de todos os arquivos. A primeira tentativa no checkout de trabalho encontrou o executável do esbuild em uso pelo servidor já aberto. A validação ocorreu no checkout separado, sem interromper esse servidor.
- O NTFS forneceu identificadores de arquivo que não cabem em um inteiro seguro do JavaScript. O Explorer passou a conferir a identidade em `bigint` e a mantê-la como texto no diário existente. A movimentação mediada de diretório delega ao sistema de arquivos a recusa atômica de substituição do destino. O teste verifica que um destino vazio já ocupado e a origem são preservados e que um destino livre funciona. A validação cobriu Windows. Os caminhos equivalentes Linux e macOS não foram reexecutados nesta rodada. Mover pastas exige Python disponível e um sistema de arquivos com suporte à operação exclusiva; em caso de indisponibilidade, a operação informa a falha. Processos externos continuam fora da fila e não atualizam os vínculos do Explorer.
- Vitest focado: **50 passaram, 1 pulado**. Inclui a frase transcrita pelo Whisper oficial, o detalhe de vídeo posterior ao primeiro quadro, a admissão de visão, o Explorer e **5/5** de fronteira Agir. Checagem de tipos, lint dos arquivos de produção alterados e build completos aprovados. O teste de fronteira passou a interpretar separadores nativos. O servidor centraliza as dependências de imagem e valida a estrutura retornada pelo descompressor em execução.
- Playwright no Windows: **16/16** nas jornadas de produção, Explorer, ZIP, inspeção, WebP, transcrição e quadro selecionado, com provedor simulado e runtimes reais. A regressão C-3b passou **12/12** e a C-3a passou **15/15** no reteste. O teste C-3a E06 usava uma revisão lida antes do término do primeiro salvamento. Passou ao consultar a revisão confirmada imediatamente antes do DELETE, sem alterar o contrato de exclusão.
- LiteLLM real em perfil descartável e com arquivos sintéticos. O aplicativo respondeu corretamente à pergunta visual sobre o quadro do MP4. No WAV, a transcrição autorizada terminou localmente em dois ensaios, seguidos de HTTP 404 do Gemini 2.5 Flash roteado pelo pool. Nesse destino, a resposta final sobre a transcrição permanece sem validação. A aplicação e o provedor simulado demonstraram o fluxo integral de áudio em separado.

---

# Nova rodada MM-I — diagnóstico inicial (histórico)

A solicitação vigente substitui Fontes por Explorer normal e exige arquivos de trabalho editáveis separados dos originais históricos, uploads automáticos no projeto e áudio/vídeo funcionais. Explorer por conversa e áudio/vídeo funcionais ainda não foram implementados nem validados; o roteiro Windows anterior está marcado como superado e não serve para homologar esta rodada.


**Continuação técnica (não homologável):** uploads novos em projeto entram automaticamente em `uploads/`; uma cópia histórica independente fica no estoque privado, conta na quota e é conferida por tamanho e SHA-256. Legados só são preservados sob demanda se ainda corresponderem ao registro. Na inspeção autorizada, upload de projeto lê o trabalho atual no caminho registrado e não usa o original como substituto quando ausente; ainda não acompanha movimentos ou renomes. Mensagens servem o original preservado. Em Linux e perfil descartável: testes de anexos **164/164**, foco landing/envio/anexos **43/43**, Playwright E11/E12/E15 **3/3** e jornada de edição com provedor simulado **1/1**; typecheck e build passaram, lint direcionado sem erros (um aviso de fast refresh preexistente em ChatInput). Nada disso demonstra Explorer por chat, análise real de áudio/vídeo ou execução Windows.

**Regressão adicional em Linux, perfis descartáveis:** Playwright C-3a **15/15** e inspeção/ZIP **7/7**, incluindo dois chats com o painel antigo e fallback de áudio/vídeo. Os testes não comprovam o Explorer novo nem análise real de áudio/vídeo.

**Fundação ainda não conectada ao Explorer:** resolvedor de raiz verifica sessão e chat persistidos, distingue raiz privada por chat e projeto escolhido, incluindo worktree; o teste local isolado passou **4/4**. Admissão de upload com worktree usa a raiz do projeto escolhido; regressão de rotas e resolvedor **17/17**, typecheck e lint direcionado sem erros. Ainda não existe roteamento FS contextual nem árvore por chat.

**Continuação parcial:** a mensagem agora identifica original indisponível, inclusive em envelope multimodal, e não oferece abrir/baixar o original indisponível. Legado sem identificador é rotulado sem casar por nome; órfãos usam o estado de presença informado pelo servidor. Na reconciliação de lista bem-sucedida, um item anteriormente pronto sem artefato nem upload é marcado indisponível, enquanto um item em transferência não é inferido ausente; o upload é localizado por `uploadId`. Isso não preserva bytes nem implementa migração ou versão de trabalho.

Em Debian/Node 26.13.0: Vitest focado **71/71**, typecheck e build aprovados (build com avisos preexistentes de CSS, eval e chunks); lint dos arquivos alterados aprovado. Playwright integrado anterior com simulador **8/8**, que ainda verifica painel Fontes e fallback — não análise real de áudio/vídeo. Regressão C-3a/C-3b **27/27**: E08 removeu um original no perfil descartável e verificou a mensagem após F5, incluindo legado sem ID; mídia C-3b é reprodução passiva. Na primeira tentativa, os oito testes não iniciaram Chromium por falta de `libnspr4.so`; a repetição passou usando `LD_LIBRARY_PATH=/tmp/al2023/lib`. Nenhum Windows ou provedor real foi usado. Não há teste das novas jornadas Explorer ou de análise funcional de áudio/vídeo.

**Legado:** o upload de projeto anterior registra um único caminho no projeto mais tamanho e SHA-256; leitura e download verificam esses bytes, sem cópia histórica separada. Com uma cópia legada intacta será necessária migração segura antes de disponibilizá-la para edição. Se a única cópia já foi alterada ou excluída antes da migração, o hash detecta divergência mas não reconstrói o conteúdo; recuperar os bytes pode exigir backup externo. Não substituí-los silenciosamente nem prometer recuperação universal. Teste de diagnóstico em `attachments/ajustes.test.ts`: seis testes passaram em Debian/Node 26.13.0, incluindo arquivo legado intacto, modificado e excluído. Esse teste retrata o estado **pré-migração** e deve ser substituído pelas jornadas de migração ao implementar a solução.

**Infraestrutura:** a troca de raiz `/fs/workspace` recria um servidor FS global, portanto alternância de chats e chamadas concorrentes precisam de tratamento explícito, não apenas de outro caminho no frontend. O sandbox atual não tem `ffmpeg`, `ffprobe` ou `whisper`; isso não prova impossibilidade de instalá-los. Não há transcrição nem extração de quadros integrada comprovada. Nenhum Playwright, typecheck, build ou validação Windows foi executado para os novos requisitos nesta etapa. Os resultados abaixo são históricos e não validam a nova arquitetura.

---

# MM-I — continuação a partir de `01c6742`

**Escopo.** Pedido exclusivo reconhecido de espera desabilita anúncio e execução de ferramentas no servidor e não oferece envio de visão; nova tarefa pode usar o arquivo salvo. O reconhecedor é conservador e só cobre frases exclusivamente de espera (por exemplo “Aguarde instruções”, “Por favor, aguarde novas instruções”), não todas as formulações naturais, misturas ou pedidos contraditórios. A descrição da ferramenta também orienta não inspecionar por iniciativa própria; não é prova de que qualquer frase ambígua seja compreendida.

**Resultados desta continuação.** Playwright integrado com app real, Chromium, dados descartáveis e provedor simulado: **8/8** (`/tmp/mmi-final6.log`). Inclui PNG/JPEG, WebP, PNG grande, originais e confirmações; ZIP guardado com espera e usado na mesma conversa sem novo upload; extração privada de texto e projeto; PDF sintético; fallback WAV/WebM; dois chats da mesma sessão semeados como fixture, com alternância/F5 no Explorer e negações bidirecionais da ferramenta, metadata, download e prévia GET/HEAD. Na corrida, um preload **somente do teste** pausa o fsync do stage, a UI solicita Parar, o ACK é `cancelled`, e o item não aparece após F5 nem após reiniciar o servidor. Nenhum preload/rota de teste foi acrescentado ao produto. Foco Vitest rotas, espera e anexos **226/226** (`/tmp/mmi-unit3.log`); regressão de disco/shell **16/16** (`/tmp/mmi-shell.log`), incluindo leitura e edição de caminho externo autorizado; teste isolado da mensagem de parada no App **1/1** (`/tmp/mmi-app-test.log`, demais 82 filtrados). Typecheck, build (com aviso de chunks grandes) e lint direcionado passaram. Uma execução intermediária Playwright foi invalidada por renomear a fixture enquanto o servidor era reiniciado (`/tmp/mmi-final4.log`); a rodada final completa passou. Nenhum provedor real foi chamado. Não houve suíte ampla completa; os dois testes de fronteira históricos identificados na base anterior não foram resolvidos por esta continuação.

**Cancelamento ZIP.** O stage permanece `recebendo` até adquirir a mesma fila da reconciliação. Sob essa fila, se o sinal já foi cancelado, grava `cancelado` antes de limpar o stage; senão prepara e publica sob a fila, sem janela em que a reconciliação possa publicar o `preparado` antes da decisão. Se a publicação iniciou primeiro, a parada espera o desfecho e registra efeito; se o resultado é incerto, não confirma cancelamento limpo. Testes unitários com a extração real e barreira após gravação exercitam cancelamento, recuperação concorrente e reabertura do banco; outro teste exercita commit vencedor; o teste de rota verifica ACK com efeitos e cartão de extração concluída. Em falha irrecuperável de armazenamento ou interrupção ANTES do ACK, não se afirma cancelamento confirmado; verificar Fontes antes de repetir. O mecanismo não altera o comportamento geral do shell, acessos externos ou uploads comuns.

**Auditoria de dependências.** `npm audit --package-lock-only --json` nos dois lockfiles, base `3ab830f` e atual, consultados na mesma rodada: **22 em cada** (16 moderadas, 2 altas, 4 críticas). Comparação de nomes de pacotes e IDs de advisories diretos no campo `via` não encontrou novos alertas na entrega; `sharp`, `yauzl` e `pdfjs-dist` não apareceram como vulneráveis nesse resultado. Isso não garante ausência de vulnerabilidades desconhecidas e não corrige as 22 preexistentes. JSONs temporários `/tmp/mmi-audit-base-current.json` e `/tmp/mmi-audit-new-current.json`.

**Áudio e vídeo — pendentes para decisão.** Neste sandbox não há `ffmpeg`, `ffprobe`, `whisper` ou `whisper-cli`; o projeto não fornece transcritor/modelo local nem executável de extração de quadros, e não há adaptador/prova de capacidade de áudio/vídeo do provedor para essa ferramenta. A prévia passiva WAV/WebM não é análise. Para implementar é preciso escolher/provisionar e licenciar runtime e modelo de transcrição compatíveis com Windows, limites de duração/memória/concorrência e idioma; para vídeo, fornecer decodificador confiável, limites de amostragem e um caminho autorizado para enviar quadros a um destino de visão comprovado (ou análise local), incluindo consentimento e revalidação. Alternativamente precisa-se especificar e comprovar um protocolo/modelo de provedor de áudio/vídeo e política de dados. Nenhum desses meios foi inventado ou testado aqui; o app continua informando indisponibilidade. O proprietário decide se adia esse requisito; MM-I completa não foi homologada.

**Segurança:** Explorer, ferramenta e rotas são escopados por sessão/chat. Shell e ferramentas genéricas têm os direitos da conta e acesso a pastas externas autorizadas; não são sandbox físico. Resultados de modelo podem permanecer no histórico. Windows e LiteLLM real não foram usados nesta rodada; roteiro único `VALIDACAO_MM-I_WINDOWS.md`. Não iniciar MM-O.

---

# MM-I — evidências anteriores a esta correção (histórico)

A ressalva de cancelamento abaixo descreve `01c6742` e foi sucedida pela seção anterior; as demais limitações históricas não são automaticamente resolvidas. Base de trabalho `3ab830f`; Debian x64, Node 26.13.0, aplicativo real e perfis/dados descartáveis. Nenhum provedor ou credencial real foi usado nesta rodada. O roteiro de homologação é `VALIDACAO_MM-I_WINDOWS.md`; Windows e LiteLLM real **não foram testados nesta rodada**.

- Playwright integrado `mmi_imagens_preparadas`, `mmi_visao`, `mmi_inspecao_zip`: **7/7** (`/tmp/mmi-integrado-final.log`, logs temporários). PNG/JPEG, WebP e PNG 2048×1200; cópias e download do original, confirmação e cancelamento; Fontes/troca/F5 e recusa cruzada de metadata/download/mídia GET/HEAD entre duas sessões. Agente em Chat e projeto: ZIP, consentimentos individuais, listagem, extração privada e leitura de texto, resultado recebido pelo simulador via streaming; recusa de anexo de outra conversa, cancelamento de aprovação, PDF sintético e fallback de áudio/vídeo. O ZIP de navegador contém texto; PNG/WebM extraídos e conferidos byte a byte em unitários, não na jornada Playwright. Duas conversas da mesma sessão foram exercitadas na porta unitária, não na interface/rotas por Playwright.
- Regressão Playwright C-3a + C-3b: **27/27** (`/tmp/mmi-reg-pw.log`). Foco Vitest anexos/Agir/c3aSend: **428 passaram, 6 pulados e 2 falharam** (`/tmp/mmi-allfocus.log`); FT-02 e FT-04 de fronteira foram reproduzidas na base `3ab830f` (`/tmp/mmi-baseline-frontier.log`): imports históricos jpeg-js/pngjs e cast histórico em imagemVisao. A nova infração Sharp foi removida sem afrouxar testes. Após o ajuste de mensagem e teste adicional de destino, rotas + inspeção + ZIP **73/73** (`/tmp/mmi-final-unit.log`), incluindo troca de destino após leitura, impedimento de segunda chamada e compactação. Checagem de tipos e lint direcionado passaram; build serial passou com aviso de chunks grandes (`/tmp/mmi-build-serial.log`). Build simultâneo à regressão foi encerrado por memória (137), não contado como sucesso. Suíte ampla integral não foi executada nesta rodada.
- Imagens: original até 12 MiB/12 megapixels, lado até 8192; cópia PNG proporcional até 1024, 4 MiB por arquivo, 6 MiB no conjunto e JSON até 9 MiB. `sharp@0.35.5` está no adaptador da prefeitura; PNG/JPEG pequenos aceitos permanecem em bytes originais, WebP animado é recusado. Uma fotografia grande pode gerar PNG acima do teto e ser recusada. Nem orientação/transparência em todos os formatos, nem imagens maliciosas, nem pico de memória/concorrência, nem portabilidade nativa Windows foram exaustivamente provados.
- ZIP `yauzl@3.4.0`: limites de 32 MiB no arquivo, 128 entradas, 4 MiB/item, 16 MiB descompactados e razão 200, validação de nomes e CRC do item extraído. Um item por ação, gravado pelo ledger em área privada do app. PDF `pdfjs-dist@6.5.438` em worker, até 8 MiB, 20 páginas, 16 mil caracteres, 8 s e dois workers; sem OCR. Apenas PDF sintético foi comprovado. UTF-8 até 16 KiB. Não há transcrição de áudio nem extração de quadros ou transcrição de vídeo; fallback explica indisponibilidade e preserva download. Outros formatos não são inferidos como suportados.
- Aprovação individual nomeia operação/fonte e destino selecionado, revalida fonte e configuração; desabilita compactação e retomada automática do conteúdo da ferramenta. Gateway de texto pode rotear internamente, como informado no cartão: não se comprovou destino interno fixo para inspeção textual. Visão usa desafio e pin do destino LiteLLM, sem tratar declaração de modelo como prova. Respostas do modelo podem reproduzir conteúdo e permanecer no histórico: o consentimento inclui esse risco.
- **Ressalva de segurança/lifecycle não resolvida:** se a extração alcança estado `preparado` e o cancelamento/erro ocorre na janela de publicação, o journal é preservado por segurança e a recuperação pode concluir depois. A rota trata resultado incerto como possível efeito, mas não foi demonstrado aviso visível em todos os estados de cancelamento nem cancelamento atômico ou concorrência com reconciliação/exclusão durante stream/commit. Um teste separado de duas extrações simultâneas comuns passou (inspeção **9/9**, `/tmp/mmi-conc.log`); não cobre essas corridas. Não repetir automaticamente; conferir Fontes e armazenamento antes de nova tentativa. Isso impede afirmar conclusão integral do requisito de cancelamento/lifecycle.
- O isolamento é mediado por Explorer, ferramenta de anexos e rotas de prévia/download, por sessão/chat. O shell e ferramentas de arquivos continuam com direitos da conta e acesso a pastas externas escolhidas; não há sandbox físico contra eles. Cópias escolhidas em `uploads/` do projeto são compartilhadas. `npm audit` apontou 22 vulnerabilidades no grafo (16 moderadas, 2 altas, 4 críticas), sem comparação detalhada da base; não foram corrigidas nesta rodada.

Não iniciar MM-O; aguardar avaliação e homologação do proprietário, sem equiparar estes resultados a aceite completo.

---

# 24/11/2026 — reteste de visão com LiteLLM real no Windows

Base `5d2449e`, Node 26.13.0. O Playwright abriu o aplicativo em um perfil descartável e reaproveitou o provedor configurado para `meu-pool`. A primeira rodada parou na verificação sem oferecer envio de imagem. Na repetição a verificação passou. Um PNG na tela inicial e um JPEG numa conversa aberta foram enviados após o consentimento. O modelo identificou a cor em ambos e o aplicativo registrou os dois anexos como enviados. O ensaio usou somente imagens, textos e conversas sintéticos.

Regressão focada no Windows com 43 testes Vitest e 2 jornadas Playwright locais aprovados. A checagem de tipos, o lint dos arquivos TypeScript alterados e o build Vite passaram. O build conserva avisos de terminal, CSS e tamanho dos pacotes.

O alias fica selecionado na interface. Para imagens, o LiteLLM precisa confirmar o ID do destino e aceitar um segundo desafio nesse ID antes que o aplicativo habilite o anexo. O envio usa esse ID, pede zero retentativas e fallback desativado, e só registra sucesso se a resposta confirmar o destino. A prova expira em 30 minutos e perde validade quando o aplicativo reinicia ou a configuração local muda. Uma nova configuração de roteamento no gateway deve manter o significado do ID da implantação. Os protocolos nativos Gemini, Anthropic e Ollama permanecem fora deste recorte.

Para homologar, usar o mesmo `meu-pool` no modo **Perguntar**, anexar um PNG ou JPEG com um detalhe que a pergunta não revela, clicar **Verificar visão** quando aparecer e depois em **Enviar imagens e texto**. Conferir a resposta e o estado do anexo. Repetir após F5, depois que a conversa salvar.

---

# 24/11/2026 — primeira validação com provedor simulado no Windows (histórico)

Base de comparação `3f794cd`, Node 26.13.0 e dados descartáveis. O fluxo real de **Perguntar** usa o mesmo endpoint de Agir para texto com PNG/JPEG no primeiro envio e em conversas abertas. O Playwright compara modelo, texto e SHA-256 dos bytes na própria fixture HTTP e valida o streaming de resposta, cancelamento sem chamada, lote misto, pasta, retentativa sem duplicar a mensagem e F5 após publicação da revisão. A regressão do envio só de texto para um alvo desconhecido também foi validada.

- Vitest focado: **93/93** em 12 arquivos, incluindo admissão, integridade, capacidade, codecs, seleção, fluxo de anexos e landing. O reteste de admissão com um caso adicional de concorrência passou **4/4**. Playwright MM-I: **2/2**. Tipos e build Vite passaram. Lint dos arquivos alterados: mesmos 22 apontamentos da base.
- Teste de rotas de Agir no Windows: **45 passaram e 14 falharam**. A comparação em `3f794cd` reproduziu as mesmas 14 falhas nominais, incluindo fixtures com `/bin/sh` e Lixeira. Na C-3a, E01–E06 e E09–E15 passaram em rodadas separadas. E07 e E08 reproduziram HTTP 403 nos mesmos pontos de criação de referências na base e com a integração.
- O estado após F5 foi verificado após o ACK do salvamento. Recarregar enquanto o salvamento ainda está em voo pode abrir o fluxo de recuperação local existente.
- Prova externa MMI-09 continua pendente. O caminho real habilitável desta entrega é a conexão direta do protocolo `openai-chat` com a API oficial da OpenAI. O botão **Verificar visão** envia só um PNG sintético após confirmação explícita. A prova expira após 30 minutos, é invalidada por mudança de configuração ou reinício, e não autoriza o envio de anexos sem uma confirmação separada. Pool, proxy arbitrário ou outro protocolo permanece sem prova nesta entrega.

**Validação manual com alvo autorizado:** iniciar o aplicativo no Windows, selecionar explicitamente um modelo da OpenAI direta, escolher **Perguntar**, anexar uma imagem descartável com um detalhe ausente do nome e da pergunta e enviar. Confirmar **Verificar visão** se for solicitado. Conferir o destino, clicar **Enviar imagens e texto** e verificar se a resposta usa aquele detalhe. Recarregar depois do salvamento e conferir o estado do anexo. Repetir com um JPEG em conversa já aberta e cancelar uma tentativa para confirmar que o rascunho permanece. Evitar imagens pessoais no teste.

---

# MM-I — continuação parcial com simulador local (histórico)

**Código publicado anteriormente:** `5d344e1`. Novos trabalhos: `capacidadeVisao.ts` avalia MM-0 contra identidade efêmera e revisões fornecidas pelo dono, evidência, topologia e limites completos; não descobre nem fabrica prova e **não está ligado ao produto**. O dono de Provedores ainda não fornece a revisão completa ou uma fonte autorizada de provas. Sem elas, não existe habilitação para modelo real; não é seguro considerar nomes, declarações manuais ou protocolo como prova. A fonte futura precisa vincular prova, limites e topologia ao par/endpoint/configuração/API/adaptador, revalidar na chamada e resolver Auto sem troca implícita.

A confirmação anterior de seguir sem mídia era pulada na landing e em anexos já prontos; corrigida em `useLandingSubmission` e `enviarComAnexos`, antes de publicar ou iniciar execução. O diálogo agora nomeia os arquivos que serão apenas guardados; cancelar preserva texto e seleção. Este é **apenas o fallback sem visão**, não a confirmação de envio de imagens que ainda deve ser implementada. O teste Playwright `e2e/mmi_checkpoint_local.spec.ts` verifica cancelamento nas duas entradas, zero chamadas ao simulador após cancelar, texto sem imagem ao confirmar e anexo após F5. O simulador escuta `127.0.0.1` em porta efêmera, compara modelo/texto/hash das imagens esperadas e simula SSE: o teste de imagem usa diretamente o construtor isolado; outro teste atravessa `/api/agir` real com **texto somente**. Não confundir com a prova de visão MMI-01/02.

Debian, Node 26.13.0 e perfis descartáveis: foco **473 aprovados, 1 pulado, 0 falhas** (`/tmp/mmi-foco3.log`); App/arquitetura/C-2/rascunho/U-2 **112 aprovados, 13 pulados** (`/tmp/mmi-ui3.log`); Playwright checkpoint **1/1** (`/tmp/mmi-playwright-checkpoint2.log`), C-3a **15/15** (`/tmp/mmi-e2e-c3a3.log`) e U-2 **1/1** (`/tmp/mmi-e2e-u2.log`). `npm run typecheck` e `npm run build` passaram, com aviso de chunks grandes no Vite; ESLint dos arquivos alterados e `git diff --check` passaram. A primeira C-3a concorrente com U-2 sofreu colisão de artefatos Playwright; a tentativa seguinte foi interrompida no E11 aguardando a nova confirmação, e E11/E12/E15 foram atualizados para confirmar explicitamente antes do reteste 15/15. Os logs `/tmp` são temporários.

**Pendente:** envio real PNG/JPEG pelo caminho da interface e Agir; política/fonte de evidências reais; aprovação específica e recibo de transporte; revalidação de mudanças, retry sem duplicação e estado após F5; testes MMI-01–09 completos, suíte ampla comparada à base e Windows. O sandbox **não** impediu o provedor local; a integração permanece trabalho de implementação, não falha de ambiente. Não há roteiro de homologação real executável enquanto não existir habilitação comprovada do alvo e envio integrado. Nenhuma imagem foi enviada a provedor externo.

---

# MM-I — checkpoint técnico anterior

Foram adicionados componentes **isolados, sem chamador de produção**: leitura de cópia com dono/chat, mensagem de usuário no transcript, contenção, leitura limitada e SHA-256 dos bytes efetivos; decodificação PNG/JPEG por bytes (`pngjs@7.0.0`, `jpeg-js@0.4.4`); e montagem/medição exata do JSON de visão. O PNG é verificado para CRC de todos os chunks, fim de arquivo, IDAT contínuo e descompressão limitada ao tamanho calculado, inclusive Adam7, antes de chamar `pngjs` (que não limita a inflação interlaçada por si só). O JPEG usa limites de resolução/memória do decodificador e verifica fim real. Testes adversariais cobrem conteúdo excedente, bomba zlib, CRC auxiliar, outro chat, referência mutável, divergência de papel e symlink (este último não executado no Windows). Isso não constitui auditoria completa dos codecs nem uma autorização de envio.

Tetos locais **provisórios**, antes do menor teto comprovado do alvo: 2 imagens, 4 MiB por arquivo, 6 MiB de conjunto, largura e altura de 1024, 1.048.576 pixels, 9 MiB de JSON, 4096 chunks e 10 MiB de descompressão PNG. Inicialmente, um ensaio isolado com tetos maiores e 3 PNG sintéticos de 2048 × 2048 (67.519 bytes cada; corpo de 270.391 bytes) mediu 691 ms e pico máximo do processo subindo de 166.812 para 333.076 KiB. Por esse custo, foram reduzidos quantidade e dimensões: nova amostra com 2 PNG de 1024 × 1024 (17.326 bytes cada; corpo de 46.449 bytes) mediu 134 ms e pico de 142.744 para 200.944 KiB. Ambas medições em Vitest/jsdom, amostras únicas, sem concorrência nem pior caso; um primeiro padrão excedeu o teto do conjunto e foi recusado. Avaliar concorrência/isolamento antes de integrar: os ensaios não aprovam os valores. Logs `/tmp/mmi-bench{,2,3}.log` enquanto disponíveis. Há um servidor HTTP efêmero de fixture que captura hash de um PNG sintético no formato de Chat Completions e devolve SSE; o teste chama o serializador diretamente, **não** o fluxo ativo do produto, e não demonstra a capacidade de um modelo.

Debian, Node 26.13.0, perfil descartável: foco em MM-0, anexos C-3a/C-3b, Conversa, Provedores selecionados, rotas/vizinho Agir e os novos componentes **419 aprovados / 1 pulado / 0 falhas**, antes do teste adicional de quantidade de chunks, log `/tmp/mmi-focus2.log` enquanto disponível. Após a inclusão do teste adicional de chunks e a redução dos tetos, cinco arquivos novos **21/21** (`/tmp/mmi-final2.log`). `tsc --noEmit` de `tsconfig.app.json` e `server/tsconfig.server.json`, ESLint nos novos arquivos e `git diff --check` passaram. `npm audit` registrou 21 achados no conjunto instalado (16 moderados, 2 altos, 3 críticos); não apontou `pngjs` nem `jpeg-js` diretamente, sem análise comparativa completa da base.

Ainda faltam integração, evidência vinculada ao alvo real, ensaio dos limites, matriz MMI-01–09 completa, Playwright, build integral, comparação da suíte ampla, prova externa autorizada e Windows. Nenhuma imagem saiu para provedor externo; nenhuma homologação é atribuída. Alterações locais sem commit ou push.

---

# MM-I — checkpoint inicial (histórico)

Base após atualização: `9ddeffb`. O fluxo ativo da interface passa por `iniciarAgirReal` → `/api/agir` → `agir/server/vizinho.ts`, não por uma terceira rota de Conversa. A C-3a usa `src/server/session-persistence/attachments/{dono,catalogo,estoque}.ts`; `lerArtigo` confere existência e integridade, mas o futuro chamador ainda precisa comprovar titularidade, mensagem publicada e uso de cópia, e evitar corrida entre verificação e leitura dos bytes. As capacidades atuais de Provedores consultadas neste levantamento tratam limites de contexto, não comprovam visão.

O primeiro teste do serializador falhou por módulo ausente; em seguida foi criado `agir/server/visaoOpenAI.ts`, sem chamada pelo produto, e dois testes de formatação. Os vetores desses testes são apenas bytes sintéticos para serialização, não imagens válidas nem comprovação de capacidade. Debian, Node 26.13.0, perfil descartável: MM-0, capacidades de Provedores, rotas Agir, envio C-3a e serializador **194/194**; testes do vizinho, capacidades e serializador **64/64**; `tsc --noEmit -p tsconfig.app.json` e `server/tsconfig.server.json` aprovados; ESLint nos dois arquivos novos aprovado. `server/tsconfig.server.json` cobre o adaptador FS, não prova o build integral da aplicação. Logs em `/tmp/mmi-red.log`, `/tmp/mmi-focus.log` e `/tmp/mmi-reg.log` enquanto disponíveis.

**Ainda não executado:** testes MMI-01–09, destino externo autorizado, Playwright da nova funcionalidade, build integral, suíte ampla desta rodada e Windows. O serializador não valida imagens nem faz transmissão, e não deve ser conectado sem os gates de segurança da SPEC. Tetos de transporte continuam não definidos; a cota C-3a não foi alterada. Nenhum aceite da MM-I é atribuído.

---

# 24/11/2026 — revisão da U-1 e dos diálogos internos (U-2)

Windows, Node 26.13.0, base `6a895ff` e dados descartáveis. Checagem de tipos aprovada. Vitest focado em oito arquivos: **183 aprovados, 13 pulados, 0 falhas**. Playwright: **14 aprovados** (13 de U-1 e um da casca de diálogos). A revisão não repetiu a suíte ampla da Arena.

Em testes adicionais no Chromium, **Excluir conversa** e **Permitir tudo** abriram dentro da aplicação e confirmaram ou cancelaram corretamente em ambos os temas. A navegação pelo teclado revelou que, no chat, o Esc fecha o diálogo sem ativar a permissão, mas o foco cai no corpo da página quando o menu desaparece. O proprietário adiou o ajuste e homologou as entregas. Veja `08`.

---

# 24/11/2026 — exclusão de conversas e reteste da U-1 no Windows

Windows, Node 26.13.0, perfil isolado. **Vitest em 8 arquivos: 176 passaram, 13 pulados, 0 falhas.** A checagem de tipos (`tsc -b tsconfig.json --force`) passou. **Playwright U-1: 13/13**, via `platform/scripts/e2e-u1.ps1`, incluindo tamanho do modal, layout e desativação de provedores. Resultados da validação técnica das correções locais, confirmadas depois pelo proprietário no aplicativo.

- `sessionsClient.test.ts` verifica a espera da confirmação de salvamento, a revisão usada no DELETE e a preservação de conflito real.
- `deletions.test.ts` verifica por HTTP que dois recarregamentos não acionam a Lixeira nem removem os bytes. A retomada explícita conclui e preserva as demais conversas. A porta da Lixeira foi simulada com recusa e movimentação em diretório descartável.
- `App.test.tsx` verifica o aviso próprio, a retomada por clique e seu desaparecimento após confirmação. As demais suítes cobrem recuperação, avisos de persistência, ciclo de anexos e as duas suítes da U-1.

A automação desta correção não acionou a janela nativa da Lixeira do Windows. O aceite manual comunicado pelo proprietário se refere à correção da exclusão de conversas.

---

# 19/11/2026 — proveniência no encerramento humano da C-3a

Aceite humano informado pelo proprietário após pull, HEAD local `a49cc6c`; registro em `08`. **Nenhum teste automatizado reexecutado nesta rodada documental.** Código dos dois ajustes conferido; sem implementação local.

- **Executado pelo Codex no Windows em `8af269e`:** foco 204/204, anexos 79/79 + fronteira HTTP 7/7, sondas independentes 9/9 e 13v2 13/13, E2E C-3a 10/10, C-1 6/6, C-2 17/17; tipos, lint dos alterados e build exit 0. Ampla não repetida. Evidência externa: `memoria-de-projeto/arquivo_morto/testes/validacao-c3a-8af269e-2026-11-19/` (raiz operacional acordada, fora do repositório).
- **Relatado pela Arena na reentrega de usabilidade até `a49cc6c`, Debian/Node 26.13.0:** A1–A5 5/5, SessionLanding 18/18, persistência 321 aprovados/1 pulado, foco 207/0/0, ampla 2111 aprovados/3 nominais/33 pulados, E2E C-3a 15/15 + C-1 6/6 + C-2 17/17, tipos 0, lint dos alterados 0/0 e build aprovado. Não foi execução Windows; sondas independentes não repetidas pela Arena nessa rodada.
- **Relato humano:** testes de anexar/baixar/preservar e aceite da reentrega, conforme `08`. Não converte a automação de `8af269e` em automação da versão posterior, nem comprova codecs/geração/IA ligada.

Os registros anteriores de “Windows pendente” referem-se às versões e rodadas ali descritas. A última mudança de usabilidade tem aceite humano, com automação local não repetida declarada. Sem merge ou avanço automático para C-3b.

---

## Rodada 19/11/2026 — ajustes de usabilidade da C-3a (Linux/Node 26.13.0)

| Suíte | Comando | Resultado |
|---|---|---|
| Ajustes (novos A1–A5) | `vitest run src/server/session-persistence/attachments/ajustes.test.ts` | **5/5** (A1/A2 vermelhos antes da correção) |
| Landing (3 novos casos) | `vitest run src/__tests__/SessionLanding.test.tsx` | **18/18** (2 dos novos vermelhos sem a correção) |
| Persistência | `vitest run src/server/session-persistence` | **321 aprovados / 1 pulado** |
| Foco | `VALIDAR_C3A.mjs --mode foco` | **207 · 0 · 0** |
| Ampla | `VALIDAR_C3A.mjs --mode ampla` | **2111 · 3 nominais · 33 pulados** |
| E2E C-3a | `sh platform/scripts/e2e-c3a.sh` | **15/15** (E11–E15 novos) |
| E2E C-1 / C-2 | `e2e-c1.sh` / `e2e-c2.sh` | **6/6 · 17/17** |
| Tipos / lint / build | `tsc -b --force` / `eslint` alterados / `vite build` | **0 · 0/0 · ✓ 44,5 s** |

Novos E2E: E11 (landing marcada → `uploads/` com nome original e bytes certos), E12 (desmarcada → privado, nada no projeto), E13 (dois arquivos com o mesmo nome → `duplicado.txt` + `duplicado (1).txt`, downloads distintos), E14 (retentativa sem cópia extra, F5, exclusão preserva a cópia), E15 (landing e conversa nos temas claro/escuro).

**Não executado:** sondas portáteis e Windows (aqui não executável). Os números Windows anteriores são de `b5cb48d` e não valem para este commit. Prova de reversão: sem a correção do Ajuste 1, A1/A2 voltam a falhar; sem o checkbox na landing, os 2 casos novos de `SessionLanding` falham com `Unable to find role="checkbox"`.

# 19/11/2026 — C-3a U4: ambiente e gates (Linux/Debian, Node 26.13.0)

Node canônico `platform/.runtime/node-v26.13.0-linux-x64`, perfil descartável por execução (`AGENTE_WINDOW_TEST_HOME`) e `NODE_OPTIONS=--require=platform/scripts/test-profile.cjs`. Dados sintéticos; trigger SQLite para falha determinística; nenhuma API externa nem dado pessoal.

| Gate | Comando | Resultado |
|---|---|---|
| Tipos | `npx tsc -b --force` | exit 0 |
| Lint (alterados) | `npx eslint <arquivos> --format json` | **0 erros / 0 avisos** |
| Persistência | `vitest run …/session-persistence` | **318 aprovados · 1 pulado** |
| Anexos | `vitest run …/attachments` | **79/79** (store 20, probes 19, reteste 13, routes 10, recovery 6, policy 6, lifecycle 5) |
| Foco | `VALIDAR_C3A.mjs --mode foco --out …/41-foco` | **204 aprovados · 0 falhas · 0 pulados** |
| Ampla | `VALIDAR_C3A.mjs --mode ampla --baseline-json c3a-base-run/vitest.json --out …/42-ampla` | **2103 aprovados · 3 nominais · 33 pulados · `newFailures=[]` · `newSkips=[]`** |
| E2E C-3a | `sh platform/scripts/e2e-c3a.sh` | **10/10** |
| Build | `NODE_OPTIONS=--max-old-space-size=1500 npx vite build` | ✓ built in 41.8s |
| E2E C-1/C-2 | — | **não reexecutados** (última execução `b5cb48d`: 6/6, 17/17) |
| Sondas | — | **não reexecutadas** |

Falhas nominais da ampla (pré-existentes, intocadas): `editorTabs`, `monacoLoadFailure`, `fatia07_destravar`; `providersRepo` continua flaky. Foco e anexos se sobrepõem — não somar.

**Windows:** não executado nesta rodada. Os números Windows da revisão são de `b5cb48d` e não se aplicam ao novo commit até reexecução; comando isolado e esperados em `memoria-de-projeto/C-3a/revisao-b5cb48d/ENTREGA_C3A_U4.md` (§4). Nada aqui atribui homologação ou execução Windows.

---

# 19/11/2026 — C-3a U1/U3/U2: ambiente e gates (Linux/Debian, Node 26.13.0)

Node canônico `platform/.runtime/node-v26.13.0-linux-x64`, Chromium local, perfil descartável por execução (`AGENTE_WINDOW_TEST_HOME`) e `NODE_OPTIONS=--require=platform/scripts/test-profile.cjs`. Dados sintéticos; nenhuma API externa nem dado pessoal.

| Gate | Comando | Resultado |
|---|---|---|
| Tipos | `npx tsc -b --force` | exit 0 |
| Lint (alterados) | `npx eslint <7 arquivos> --format json` | **0 erros / 0 avisos** |
| Persistência | `vitest run …/session-persistence` | **317 aprovados · 1 pulado** |
| Anexos | `vitest run …/attachments` | **78/78** (store 20, probes 19, reteste 12, routes 10, recovery 6, policy 6, lifecycle 5) |
| Foco | `VALIDAR_C3A.mjs --mode foco --out …/31-foco` | **204 aprovados · 0 falhas · 0 pulados** |
| Ampla | `VALIDAR_C3A.mjs --mode ampla --baseline-json c3a-base-run/vitest.json --out …/32-ampla` | **2102 aprovados · 3 nominais · 33 pulados · `newFailures=[]` · `newSkips=[]`** |
| E2E | `sh platform/scripts/e2e-c3a.sh` / `e2e-c1.sh` / `e2e-c2.sh` | **10/10 · 6/6 · 17/17** |
| Build | `NODE_OPTIONS=--max-old-space-size=1500 npx vite build` | ✓ built in 41.0s |
| Sondas | runner canônico / v2 do revisor | **não reexecutadas nesta rodada** (antes: 10/13 e 13/13) |

Falhas nominais da ampla (pré-existentes, intocadas): `editorTabs`, `monacoLoadFailure`, `fatia07_destravar`; `providersRepo` continua flaky. Foco e anexos se sobrepõem — não somar como únicos.

**Windows:** não executado nesta rodada. Os números Windows do revisor (foco 202/202, anexos 81/81, E2E 10/10, S01–S05 5/5) são de `bb96389` e **não** se aplicam ao novo commit até reexecução; comando isolado e esperados em `memoria-de-projeto/C-3a/reteste-bb96389/ENTREGA_C3A_U1-U2-U3.md` (§5). Nada aqui atribui homologação ou execução Windows.

---

# 19/11/2026 — C-3a correção R1–R5/W1–W3: ambiente e gates (Linux/Debian, Node 26.13.0)

Node canônico `platform/.runtime/node-v26.13.0-linux-x64`, Chromium local `/tmp/chromium`, perfil descartável por execução (`AGENTE_WINDOW_TEST_HOME`) e `NODE_OPTIONS=--require=platform/scripts/test-profile.cjs`. Dados sintéticos; provedor HTTP local; nenhuma API externa nem dado pessoal.

| Gate | Comando | Resultado |
|---|---|---|
| Tipos | `npx tsc -b --force` | exit 0 |
| Lint (alterados) | `npx eslint <13 arquivos> --format json` | **0 erros / 0 avisos** |
| Lint (repo) | `npx eslint src --format json` | 84 erros / 27 avisos — **iguais à base** (pré-existentes, intocados) |
| Build | `NODE_OPTIONS=--max-old-space-size=1500 npx vite build` | ✓ built in 41.5s |
| Foco | `VALIDAR_C3A.mjs --mode foco --out …/25-foco` | **202 aprovados · 0 falhas · 0 pulados** |
| Ampla | `VALIDAR_C3A.mjs --mode ampla --baseline-json c3a-base-run/vitest.json --out …/22-ampla` | **2097 aprovados · 3 nominais · 33 pulados · `newFailures=[]` · `newSkips=[]`** |
| Anexos | `vitest run …/session-persistence/attachments` | **74/74** (store 20, probes 19, reteste 10, routes 8, recovery 6, policy 6, lifecycle 5) |
| Persistência | `vitest run …/session-persistence` | **313 aprovados · 1 pulado** |
| E2E | `sh platform/scripts/e2e-c3a.sh` / `e2e-c1.sh` / `e2e-c2.sh` | **10/10 · 6/6 · 17/17** |
| Sondas | runner canônico / cópia portátil | **10/13** (defeito do template) / **13/13** |

Falhas nominais da ampla (pré-existentes, intocadas): `editorTabs`, `monacoLoadFailure`, `fatia07_destravar`; `providersRepo` continua flaky. Build exigiu liberar o code-server do sandbox (OOM global em 3,9 GB; o processo foi morto por `oom-kill`, não por erro de código).

**Windows:** não executado (sem SO Windows neste ambiente). W1 e W2 foram corrigidos nos testes; comando isolado e resultados esperados em `memoria-de-projeto/C-3a/correcao-2026-11-19/ENTREGA_C3A_R1-R5_W1-W3.md` (§6). Nada aqui atribui homologação ou execução Windows.

---

# 19/11/2026 — C-3a reentrega: ambiente e gates (Linux/Debian, Node 26.13.0)

Node canônico `platform/.runtime/node-v26.13.0-linux-x64`, Chromium local `/tmp/chromium`, perfil descartável por execução (`AGENTE_WINDOW_TEST_HOME`) e `NODE_OPTIONS=--require=platform/scripts/test-profile.cjs`. Dados sintéticos; provedor HTTP local; nenhuma API externa nem dado pessoal.

| Gate | Comando | Resultado |
|---|---|---|
| Tipos | `npx tsc -b --force` | exit 0 |
| Lint | `npx eslint src --format json` | 84 erros / 27 avisos — **iguais à base `3a78ca0`** (medida lado a lado): novos 0 |
| Build | `NODE_OPTIONS=--max-old-space-size=1500 npx vite build` | ✓ built in 2m15s (OOM em 1024/1408 neste sandbox de 4 GB) |
| Foco | `VALIDAR_C3A.mjs --mode foco --out …/11-foco` | **199 aprovados · 0 falhas · 0 pulados · `missingCriteria=[]`** |
| Ampla | `VALIDAR_C3A.mjs --mode ampla --baseline-json c3a-base-run/vitest.json --out …/12-ampla` | **2085 aprovados · 3 nominais · 33 pulados · `newFailures=[]` · `newSkips=[]`** |
| E2E | `sh platform/scripts/e2e-c3a.sh` / `e2e-c1.sh` / `e2e-c2.sh` | **10/10 · 6/6 · 17/17** |
| Anexos | `vitest run …/session-persistence/attachments` | **61/61** (store 20, probes 19, lifecycle 5, routes 5, recovery 6, policy 6) |
| Sondas | config dedicada em `/home/user/c3a-validacao/13-sondas` | **13/13** |

Falhas nominais da ampla (pré-existentes, intocadas): `editorTabs`, `monacoLoadFailure`, `fatia07_destravar`; `providersRepo` continua flaky (aparece em `resolvedFailures` por ter sido vermelho na baseline).

**Windows:** não executado (sem SO Windows neste ambiente). Correções de portabilidade aplicadas nos testes (T14–T17: `--pool=forks --poolOptions.forks.singleFork=true`, sem flags numéricas conflitantes, `cwd` na raiz do projeto; T32: `resetDatabase()` em `try/finally` antes do `rmSync`) e runner `platform/scripts/e2e-c3a.ps1` entregue. Procedimento e resultados esperados em `memoria-de-projeto/C-3a/reentrega-2026-11-18/ENTREGA_C3A_REENTREGA.md` (§7). Nada aqui atribui homologação ou execução Windows.

---

# 17/11/2026 — autocomplete de subpastas: gates Windows

Runtime Node26 canônico, Chrome e perfis descartáveis: **141 aprovados/13 pulados**, nove arquivos (oito da rodada anterior mais `workspaceDirectorySuggestions.test.tsx`); **C-2 E2E17/17 + C-1 E2E6/6**; typecheck/build/lint do hook/menu/porta cliente/testes alterados **exit0**. Ampla não repetida; não chamadas APIs reais de LLM nem dados pessoais. Scripts/logs/captura e gates.json externos em `memoria-de-projeto/arquivo_morto/correcoes/autocomplete-pastas-2026-11-17/`; mesmas pré-condições de isolamento das rodadas abaixo.

Hook: não consultar FS com menu fechado, vazio ou busca relativa; Windows parcial consulta pai/filtra prefixo; `C:` consulta raiz; resposta velha nunca substitui resultado novo mesmo se serviço ignora abort; permissão negada distinta de pasta vazia. UI: teclado explora sem validar; Usar pasta confirma pelo callback existente; drive normalizado também ao confirmar.

**J17 integrado:** árvore real em perfil temporário, consulta por prefixo, clique em pasta/filha e recuperação do conteúdo, nenhuma validação ou chamada de modelo durante exploração; somente diretórios (arquivo fixture ausente da lista); negativa de permissão controlada e retomada; rascunho preservado e confirmação final única. Captura `landing_autocomplete_subpastas.png` conferida. J1–J16 e C-1 reexecutados; nenhum resultado atribui homologação humana. App.tsx não foi alterado.

---

# 17/11/2026 — correções de estado/tema/navegação da landing

| Gate Windows (Node26 canônico/Chrome) | Resultado |
|---|---|
| Regressão dos sete arquivos anteriores + `landingContextState.test.tsx` | **135 aprovados / 13 pulados**, oito arquivos |
| C-2 `e2e/c2_centro.spec.ts` | **16/16** |
| C-1 `e2e/c1_correcoes.spec.ts` | **6/6** |
| Typecheck / build | **exit0 / exit0** |
| Lint hook/menu/testes alterados | **exit0** |
| Lint App vs base33541c1 por stdin, mesmo nome de arquivo/regras | **17 = 17**, mesmas mensagens, zero novas |

**J16 RED→GREEN real:** pré-condição cria conversa existente; alterna tema claro e verifica CSS computado dos dois composers; escolhe pasta validada, reabre menu e confere input; volta para Chat e exige árvore ausente/vista vazia; F5 exige landing visível mesmo com conversas no banco; fecha Explorer, Nova sessão deve mantê-lo fechado, abre e repete mantendo aberto. `expect.soft` capturou todas as divergências na base antes de corrigir. Acrescentados testes de prefill/busca e hook: remount, mudança de destino, limpeza da raiz e storage inválido/quota.

Scripts/logs/RED/capturas e `gates.json`/`lint-app-comparacao.json` externos em `memoria-de-projeto/arquivo_morto/correcoes/correcao-estado-landing-2026-11-17/`; comandos e política de perfil são os mesmos das rodadas abaixo. Perfis descartáveis, fixture HTTP local estrita; sem API remota/dados reais. Ampla não repetida. Primeiro rascunho da sonda foi interrompido por faltar conversa prévia no fixture; a reprodução documentada é a versão corrigida com essa pré-condição, não o timeout de infraestrutura. Nenhum teste dá aceite humano ou avança a fase.

---

# 17/11/2026 — validação de crescimento real e direção dos menus

Node26 canônico, Chrome Windows, perfis descartáveis: **36/36** em LandingContextMenu/SessionLanding/c2Composer; **15/15** em `e2e/c2_centro.spec.ts`; typecheck, build e lint de SessionLanding/LandingExecutionControls **exit0**. Scripts/logs e capturas externos em `memoria-de-projeto/arquivo_morto/correcoes/correcao-crescimento-menus-2026-11-17/`; infraestrutura de isolamento/reprodução igual às rodadas abaixo.

**RED real:** J15 no código anterior devolveu card86px em vez de>136 após sete linhas. **GREEN:** J15 digita Shift+Enter, cola60 linhas, prova crescimento real de card/textarea, altura<=200px, conteúdo maior que área visível (rolagem), redução a86px ao retornar texto curto e adaptação800×600; J14 agora compara popup.y com o fim de cada acionador, exigindo abrir abaixo e caber no viewport. Capturas `landing_campo_expandido*` e `toolbar_*` conferidas.

Não repetidas ampla/regressão completa/C-1 neste ajuste; sem APIs externas, dados pessoais, diálogo nativo ou homologação humana. Placar antigo não representa nova execução. Não habilitados Autopilot/assistência/sandbox/anexos; restrições de Chat e confirmação de allow-all permanecem.

---

# 17/11/2026 — correção pontual: menus da landing em Chat

Foco `LandingContextMenu.test.tsx`, `SessionLanding.test.tsx`, `c2Composer.test.tsx`: **36/36**. E2E `e2e/c2_centro.spec.ts`: **14/14** no Chrome/Windows com Node26 canônico e perfil sintético; J4 abre os três menus em Chat e inspeciona opções restritas; J14 conserva prova de Workspace. Typecheck/build Vite e lint de LandingExecutionControls/c2Composer: **exit0**. Comandos e infraestrutura de perfil iguais às rodadas abaixo; scripts/logs/capturas da rodada em pasta externa `memoria-de-projeto/arquivo_morto/correcoes/correcao-menus-chat-2026-11-17/`.

Novo teste unitário: interagir com os três menus em Chat, tentar opções desabilitadas, selecionar Perguntar/Interativo/manual e enviar; snapshot continua contexto chat, modo ask, permissão manual e raiz null. Sem chamadas a modelos externos ou dados pessoais. Não repetidas ampla, regressão completa ou C-1 nesta mudança pontual; placares dessas baterias abaixo são históricos, não reexecuções desta rodada. Sem interação nativa manual, aceite humano ou próximo escopo.

---

# 17/11/2026 — revalidação dos controles da barra da landing

Sobre a rodada do menu único, testes finais com Node26 canônico/Chrome Windows e perfis isolados: **35/35** nas três suítes da landing; **130 aprovados/13 pulados** nos sete arquivos já listados abaixo; **14/14 C-2 + 6/6 C-1**. Typecheck/build e lint do perímetro (agora incluindo `LandingExecutionControls.tsx`) exit0. Os resultados anteriores abaixo permanecem históricos.

Novas provas em `c2Composer.test.tsx`: Interativo abre menu real; Planejar altera o snapshot; cancelar confirmação preserva manual, confirmar muda allow-all; teclado/seleção/Escape/clique fora funcionam após portal. **J14** em `e2e/c2_centro.spec.ts`: três menus em1872×1080 e800×600 com caixa dentro do viewport, escolha de Planejar, confirmação de Permitir tudo e `/api/agir` real recebe `mode: plan`, resposta completa da fixture. Capturas `toolbar_*` e logs finais `regressao.log`, `unit.log`, `e2e-c2-original.log`, `e2e-c1.log`, `gates.json` na pasta operacional externa `ajuste-landing-2026-11-17/`. Não houve APIs remotas, dados pessoais ou suíte ampla nesta rodada; diálogo nativo manual não foi testado.

Anexos continuam C-3 por decisão explícita do proprietário; não testar upload nesta entrega nem considerar + uma ação de upload funcional. Nenhuma prova habilita Autopilot, assistência de permissões ou sandbox. Repetir comandos e pré-condições de isolamento da seção abaixo, agora com14 jornadas C-2.

---

# 17/11/2026 — Windows: ajuste da landing (base bb6857a)

Node 26.13.0 do runtime versionado, Chrome instalado, perfis externos descartáveis com `test-profile.cjs`, credenciais removidas. Nenhum dado real/provedor remoto. O servidor de uso na porta 5174 foi preservado; servidores de teste nas portas 5211/5212 são próprios das suítes e encerrados por elas.

| Verificação | Resultado observado |
|---|---|
| LandingContextMenu + SessionLanding + c2Composer | 33 aprovados |
| Os três acima + App + c2PrimeiroEnvio + c2Arquitetura + c2SessaoLateral | 128 aprovados, 13 pulados, sete arquivos |
| E2E C-2 `e2e/c2_centro.spec.ts` | 13/13; servidor real + provedor HTTP local estrito |
| E2E C-1 `e2e/c1_correcoes.spec.ts` | 6/6; Chat sem FS/permission, Pasta, validação pendente, migração e falha assíncrona |
| Typecheck / build Vite | exit 0 / exit 0 |
| ESLint: componentes LandingContextMenu/SessionLanding, sessionsClient e seus três testes focais | exit 0 |

**Reprodução:** após preparar o runtime e um perfil isolado conforme as regras abaixo, executar Vitest com um worker (`--maxWorkers=1 --minWorkers=1`) nos sete arquivos citados em `src/__tests__`; typecheck com `tsc --noEmit -p tsconfig.app.json`; build com `vite build`. Runners Windows de navegador existentes: `platform/scripts/e2e-c2.ps1` e `e2e-c1.ps1` na raiz, com o Node canônico no PATH. As specs criam seus perfis e fixtures e continuam portáveis para Linux. Não executar em perfil pessoal.

**Provas novas:** histórico só é carregado ao abrir o menu; caminhos homônimos mantêm identidade; validação recusada deixa texto e caminho intactos; falha de histórico não se disfarça de lista vazia; Enter/teclado/Escape/clique fora; exclusão de duas opções separadas e dicas; atalho inferior seleciona modelo por ponteiro; trava de escolhas durante envio. J13 usa backend real, registra pasta, reabre após F5 e compara caixa do menu com a coluna e o viewport, além de capturas em 1872×1080 e 800×600.

**Limites:** suíte ampla não repetida; avisos conhecidos de fixtures/React `act` e `NO_COLOR` não são considerados falhas nem removidos dos logs. Não houve chamada Google/NVIDIA, homologação humana, interação manual com diálogo nativo, commit/push/merge. Logs/scripts/capturas extensos ficam fora do Git em `memoria-de-projeto/arquivo_morto/correcoes/ajuste-landing-2026-11-17/`. Não declarar paridade de toda a aplicação nem aprovação de C-2 por estes gates.

---

# C-2 — gates da entrega (Debian/Arena, 13/11/2026) — AGUARDA HOMOLOGAÇÃO + GATE WINDOWS

**Escopo:** correções do parecer C-2 (RV01–RV08) sobre `7b0292e`, branch `0f2e5de2-agente-window`. Execução **Debian = Arena**; **Windows não executado**; E2E com backend controlado (fixture de provedor local); provedores reais não pagos chamados. Evidências em `/home/user/memoria-de-projeto/execucao-c2/`.

| Gate | Comando | Resultado |
|---|---|---|
| Typecheck | `npx tsc -b --force` | **0 erros — exit 0** |
| Typecheck do E2E | `npx tsc --noEmit … e2e/c2_centro.spec.ts` | **0 erros — exit 0** |
| Foco C-2 (lista do `VALIDAR_C2_WINDOWS.ps1`, 26 arquivos) | `npx vitest run <FOCO>` | **422 aprovados + 13 pulados + 0 falhas** |
| Ampla | `sh memoria-de-projeto/execucao-c2/ampla-c2.sh` vs `baseline-nominal.json` | **diff nominal 0 novas / 0 resolvidas** (`ampla-final.json`, `comparacao-ampla.json`) |
| Lint (piso do baseline) | `npx eslint src --format json` vs baseline worktree | **111 = 111** (84 erros — piso mantido; `lint-comparacao-final.json`) |
| Build oficial | `NODE_OPTIONS=--max-old-space-size=1408 npx vite build` | **exit 0** |
| **E2E C-2 (8 jornadas base + RV08)** | `sh platform/scripts/e2e-c2.sh` | **12 passed (1,2 min) — 0 failed** — `e2e-c2-jornadas.md` |
| Windows | `VALIDAR_C2_WINDOWS.ps1` | **NÃO EXECUTADO — pendência declarada** |

**Ressalvas:** (1) Windows pendente — repetir FOCO/ampla/E2E no runner do pacote; (2) comparação de screenshots com as 7 referências do parecer (1872×1080, 800×600, menus abertos) é etapa posterior de homologação; (3) E2E C-1 não reexecutado nesta rodada (RV08); (4) as 8 falhas de fronteira pré-existentes da ampla permanecem (não corrigidas por decisão de escopo). Homologação humana não atribuída; `08` intocado.

---

# Aceite e retorno manual do proprietário — 16/11/2026

MM-0 homologada expressamente pelo proprietário (08); correção de transporte sem ferramentas em **055bbd4**. O proprietário confirmou resposta Google após a correção e trouxe resumo de teste bem-sucedido de listar/criar/ler/escrever/excluir/buscar/executar. Registro de relato humano: o Codex não inspecionou independentemente o arquivo final nem a Lixeira e não confirmou o backend exato de cada operação. Uma execução anterior parou após três ferramentas por 404 de acesso a Gemini 2.5 Flash; não foi atribuída ao funcionamento das ferramentas nem corrigida alterando o provedor silenciosamente. O aceite preserva as ressalvas da ampla Windows descritas abaixo. Não foram repetidos gates para esta atualização documental.

---

# Google/LiteLLM — Chat sem ferramentas — correção Windows (16/11/2026)

Base d1dd69d; alteração local autorizada. Dados sintéticos, perfis externos isolados, Node canônico 26.13.0 e transporte HTTP real contra fixture local. Sem chamadas pagas, dados pessoais, alterações em LiteLLM ou bypass de produção.

- Repro: `agir/__tests__/vizinho.test.ts`, describe `Chat sem ferramentas — transporte compatível`: fixture recusa configuração OpenAI de function calling sem tools e grupo Gemini com declarações vazias. **Antes: 2 falhas com 400; depois: ambas aprovadas**, resposta textual e zero chamadas de ferramentas, exatamente uma requisição.
- Foco: vizinho + chatExecucao + instrucoes + domínio multimodal inteiro: **140 aprovados, zero falhas**, oito arquivos. Suítes existentes mantêm anúncio e execução com ferramentas, incluindo o protocolo OpenAI-compatible também usado com NVIDIA.
- Typecheck workspace: **exit 0**. Lint dos três TS alterados: **exit 0**. Diff sem erros de whitespace.
- Não repetidos ampla, build ou E2E por esta correção focal. **Não foi comprovada resposta remota Google/NVIDIA nesta rodada**: o usuário deve carregar o backend atualizado e repetir texto simples no Google configurado. Geração de imagens permanece fora desta correção.
- Evidências externas: `memoria-de-projeto/arquivo_morto/correcoes/correcao-google-sem-tools-2026-11-16/` (`vermelho.json`, `transporte-verde.json`, `typecheck.log`, `lint.log`, `testar-foco.ps1`).

## MM-0 — consolidação do reteste independente Windows em d1dd69d

Foco completo **99/99**, sondas externas originais **7/7**, tipos/build/lint exit 0. Regressão de onze arquivos **183/8/13**, mesmas oito falhas da base. Ampla Windows: base 775e4a6 **1797 aprovados/42 falhas/31 pulados (1870)**; atual **1894/44/31 (1969)**. Comparação nominal: 42 falhas comuns, duas ocorrências extras de timeout App (persistência de modo; excluir última sessão). Ambos aprovados no reteste dirigido **2/2**, sem alterar timeout/teste/fixture; também passaram na regressão focada. Causa dos timeouts não isolada; não afirmar delta bruto zero. As amplas tiveram sobreposição temporal com perfis separados. Parecer: apta à homologação com ressalva da instabilidade do gate amplo; homologação humana não inferida. Relatório e JSONs em `memoria-de-projeto/arquivo_morto/testes/reteste-MM0-2026-11-16/`. Estes resultados substituem a pendência Windows dos registros históricos abaixo. Nenhum provedor remoto ou E2E foi executado no reteste MM-0.

---

# MM-0 — rodada de revisão independente: gates das correções (Debian, 16/11/2026)

**Escopo:** correções MM0-A1..A6 sobre `47c9a77` (commits da rodada). Execução **Debian = Arena**; **foco Windows pendente** (reexecução pelos 4 arquivos corrigidos + runner v1.1 completo); provedor real não executado (E2E = backend controlado). Evidências em `/home/user/memoria-de-projeto/execucao-mm0/` (`ampla-rev.log`, `comparacao-rev.json`).

| Gate | Comando | Resultado |
|---|---|---|
| Foco do domínio (4 suítes + `sondas-revisao`) | `sh platform/scripts/gate-unit.sh src/domain/multimodal/__tests__` | **99/99/0/0 — exit 0** |
| Sondas do revisor (independentes) | incluídas no foco: `__tests__/sondas-revisao.test.ts` | **7/7** (antes 7/7 falhavam contra `47c9a77`) |
| Regressão (lista do `VALIDAR_MM0_WINDOWS.ps1`) | `npx vitest run <11 arquivos>` com runtime canônico `node v26.13.0` | **204/191/0/13 — exit 0** |
| T22 — fluxo real `/api/agir` | `npx vitest run …/agir/__tests__/{rotas,chatExecucao}.test.ts` | **63/63 — exit 0** |
| Typecheck | `sh iniciar.sh typecheck` (`tsc -b --force`) | **0 erros — exit 0** |
| Lint (escopo MM-0 + casas) | `npx eslint src/domain/multimodal …/casas/{conversa,agir,provedores}/{contract,index}.ts` | **exit 0** |
| Ampla pós-correções | `sh platform/scripts/gate-unit.sh` | **1969/1932/4/33** — **diff nominal 0 novas/0 resolvidas** vs baseline (`comparacao-rev.json`; mesmas 4 pré-existentes) |
| E2E C-1 | `sh platform/scripts/e2e-c1.sh` | **6 passed (43,6 s) — exit 0** |
| Windows (foco corrigido + runner v1.1) | receita do revisor/pacote | **NÃO EXECUTADO — pendência** |

**Armadilha ambiental registrada:** executar `npx vitest` fora do runtime canônico (`/usr/local/bin/node` v22) quebra o `better-sqlite3` nativo (`Module did not self-register`) e derruba as rotas de persistência com 500 — a regressão só é válida com `PATH` do `platform/.runtime/node-v26.13.0-linux-x64/bin`.

**Classificação da MM-0 após a rodada:** correções completas e verdes em Debian; **aguarda reexecução Windows + homologação humana** (nenhum aceite inferido; `08` intocado).

---

# MM-0 — gates da implementação (Debian, 16/11/2026) — PRONTA PARA GATE WINDOWS

**Escopo:** contratos neutros multimodais (commit local `d0e63d8`, base `775e4a6`). Execução **Debian = Arena**; **Windows não executado**; **build de produção com OOM no ambiente (3,9 GB)**; **provedor real não executado** (a bateria E2E é backend controlado). Evidências em `/home/user/memoria-de-projeto/execucao-mm0/`.

| Gate | Comando | Resultado |
|---|---|---|
| Foco novo | `bash platform/scripts/gate-unit.sh src/domain/multimodal/__tests__` | **82/82/0/0 — exit 0** (mensagens 28, capacidades 32, artefatos 13, integração 9) |
| Regressão (lista do `VALIDAR_MM0_WINDOWS.ps1`) | `bash platform/scripts/gate-unit.sh <11 arquivos: SessionLanding, App, sessionRecovery, session-persistence index/publicacaoRecuperavel/deletions/__tests__/checkpoint, provedores capacidades+frontier, conversa frontier, agir frontier>` | **204/191/0/13 — exit 0** (13 pulados = pré-existentes declarados) |
| T22 — fluxo real `/api/agir` | `bash platform/scripts/gate-unit.sh src/bairros/…/agir/__tests__/rotas.test.ts src/bairros/…/agir/__tests__/chatExecucao.test.ts` | **63/63/0 — exit 0** |
| Typecheck (cobre `@ts-expect-error` do T07) | `sh iniciar.sh typecheck` | **0 erros — exit 0** |
| Lint (escopo MM-0) | `npx eslint src/domain/multimodal …/casas/{conversa,agir,provedores}/{contract,index}.ts` | **exit 0 — 0 problemas** |
| Build oficial | `PATH=<runtime-fixado> npm run build -w agents-window-replica-v2` (cwd `platform/`) | `build:fs-boundary` **ok**; `tsc -b` **ok**; `vite build` **SIGKILL/OOM exit 137** (sandbox 3,9 GB; repetido com `--max-old-space-size=3072`) — **limitação de ambiente**, logs `build-mm0.log`/`build-mm0b.log` |
| Baseline ampla (ANTES, 775e4a6 limpo) | `bash platform/scripts/gate-unit.sh` | **1870/1833/4/33** — `baseline-nominal.json` |
| Ampla pós-mudança | `bash platform/scripts/gate-unit.sh` | **1952/1915/4/33** — **diff nominal: 0 novas, 0 resolvidas, mesmos 33 pulados** (`comparacao-nominal.json`) |
| E2E C-1 (navegador + servidor real, backend controlado) | `sh platform/scripts/e2e-c1.sh` | **6 passed (43,1 s) — exit 0** |
| Windows | `powershell … -File .\VALIDAR_MM0_WINDOWS.ps1 -Repositorio <repo> -Modo Completo` | **NÃO EXECUTADO — pendência** (runner do pacote; os 4 arquivos de teste existem com os nomes exigidos) |

**Autoauditoria:** mutação proposital em `avaliarCapacidadeEfetiva` ("tudo disponível") → **24 falhas** em T10–T19 → restaurado → foco 82/82 (a suíte não é vazia). Tentativas adversáriais cobertas por teste: mídia sem texto (T05), endpoint trocado com mesmo modelId (T13/T19), pool parcial (T18), versão futura (T06), `pronto` sem SHA (T07), byte no limite/zero/NaN/unidade (T16), campo secreto extra (T06/T09), CRLF congelado (T03/T21), import que carregaria servidor (T01). Dois achados foram de autoria de teste (cenário T12 invertido; meta-teste T24 auto-casa) — corrigidos; **nenhum defeito do produto** encontrado; nenhum vermelho artificial apresentado.

**Classificação exata: PRONTA PARA GATE WINDOWS** (não homologada, não "pronta final"). Reprodução Windows e roteiro humano focal: `ENTREGA_MM_0.md`. Números são os efetivamente coletados; nenhum skip novo foi tratado como executado; nenhuma falha preexistente foi ocultada.

---

# C-1 — correção Codex R2-1/R2-2 validada no Windows, 16/11/2026

**Aceite posterior do proprietário (16/11):** C-1 homologada com a dívida C1-EXCLUSAO-01 (primeira exclusão recusa; após F5 funciona, conforme relato). O relato não é teste automatizado nem diagnóstico da causa. Ver 06/08. Nenhum gate adicional foi executado para essa dívida.

Implementação local autorizada pelo proprietário sobre `7ac8260`, branch `0f2e5de2-agente-window`, publicação autorizada pelo proprietário nesta branch, sem merge na base. Esta seção é o resultado vigente e sucede os gates históricos abaixo. **Homologação humana C-1 confirmada posteriormente com dívida C1-EXCLUSAO-01; MM-0 não iniciado.**

| Gate executado no Windows | Resultado |
|---|---|
| App + centerFrontierApp + SessionLanding (3 arquivos) | **91 aprovados / 13 pulados / 0 falhas** |
| Runner original `platform/scripts/e2e-c1.ps1`, spec do repositório | **6/6**, sem adaptar cópia externa |
| Build oficial `npm run build -w agents-window-replica-v2` (inclui `tsc -b` e Vite) | **exit 0** |
| ESLint no hook, landing, testes da landing e spec E2E | **exit 0**, executado na pasta workbench-v2 |

**R2-1:** `useLandingSubmission` conserva o texto visível até confirmação. Campo somente leitura, estado anunciado e botão/Enter bloqueados durante o pedido; `false`, rejeição ou exceção síncrona conservam o texto e liberam a edição/retentativa. Os três testes novos de componente provam esses caminhos, tentativa de edição concorrente e uma única chamada pendente. O cenário integrado novo segura `/api/worktrees`, tenta editar/reenviar durante a espera, devolve 500, verifica mensagem original preservada, libera a retentativa pela rota real e confirma uma única sessão também após F5. O cenário de validação pendente da Arena permanece verde.

**R2-2:** comparações de `path` e `cwd` usam os campos obtidos por `JSON.parse`, não o JSON serializado inteiro. O runner original agora completa todos os cenários no Windows. O primeiro ensaio do novo teste encontrou seletor ambíguo de `role=status` (toast da pasta + aviso do envio); o teste foi corrigido para identificar o aviso de preservação, e a execução final passou 6/6.

**Ambiente:** Windows, Node 26.13.0 fixado, Chrome local, dados/configurações/HOME em perfis descartáveis externos, sem credenciais de provedores. SQLite 12.11.1 compilado externamente para esse Node foi carregado por alias/preload apenas na validação; dependências versionadas não foram alteradas. Provedor SSE HTTP local de fixture: rotas reais do produto, backend controlado; não é teste com LightLLM/provedor de produção. No cenário de falha, apenas a criação é interceptada; a retentativa atravessa o servidor real.

**Artefatos externos:** pasta acordada `memoria-de-projeto/arquivo_morto/correcoes/correcao-c1-2026-11-16/` contém `foco.json/.log`, `integrado-oficial.log`, `build.log`, `lint-workbench.log`, scripts de isolamento e `ENTREGA_CORRECAO_C_1.md`. Não são parte do runtime nem da memória M1–M8. Uma primeira chamada de lint fora da pasta que contém a configuração falhou por ausência de config; o gate válido acima usa a pasta correta. O build mantém avisos já existentes de tamanho de chunk e boundary nativo desabilitado; não foram tratados como falhas desta correção.

**Limites:** suíte ampla não repetida nesta correção; não se afirma resultado global novo nem se reaproveitam números Debian como execução Windows. Migração/P-B/P-C mantêm evidências datadas da revisão anterior; os cenários integrados de migração, cascata e reinício foram executados novamente aqui. Não houve acesso a dados pessoais, homologação humana presumida ou avanço de fatia.

**Roteiro humano:** (1) abrir nova conversa Pasta; durante criação lenta, conferir texto visível, aviso e edição temporariamente bloqueada; (2) provocar falha controlada somente em perfil de teste, conferir texto editável e retentar sem duplicação; (3) confirmar Chat/Pasta, Explorer e terminal conforme modalidade; (4) registrar aceite no `08` somente quando o proprietário homologar.

---
# C-1 RODADA 2 (ressalvas do reteste 16/11) — gates, cenário determinístico e e2e Windows (16/11/2026)

Commit **`6db61d1`** (push `50386ad..6db61d1`; PR #1 OPEN, sem merge, sem MM-0). Execução **Debian = Arena**; **Windows não executado por esta sessão**; **E2E com provedor real não executada** (mesma bateria backend controlado).

## 1. Resultados desta rodada (execução real)

| Escopo | Comando | Resultado |
|---|---|---|
| Typecheck | `sh iniciar.sh typecheck` | **0 erros** |
| Foco rodada2 | `bash platform/scripts/gate-unit.sh src/__tests__/App.test.tsx src/__tests__/SessionLanding.test.tsx` | **95/82/0/13** |
| Foco clientes | `bash platform/scripts/gate-unit.sh src/__tests__/App.test.tsx src/__tests__/SessionLanding.test.tsx src/__tests__/TerminalPanel.test.tsx src/__tests__/databaseMigration.test.ts` | **106/84/0/22** |
| **Ampla** | `bash platform/scripts/gate-unit.sh` | **1867 / 1830 / 4 / 33** — 4 = baseline (`themeTokens`×2, `editorTabs`, `monacoLoadFailure`), **reconfirmadas com `git stash`** |
| Lint delta | `npx eslint` nos 4 arquivos do diff × baseline com stash | **0 novos** — mesmos 17 problemas pré-existentes (só deslocamento de linha) |
| **E2E integrado (5 cenários)** | `sh platform/scripts/e2e-c1.sh` | **5 passed (36,3 s)** |

## 2. Cenário determinístico da ressalva “envio antecipado em Pasta”

- **Unitário** (`App.test.tsx`, describe *rodada2*): `aoValidarWorkspace` do mock **segura** o `POST /api/workspaces/validate` até `liberarValidacao()`; envio durante a validação → `findByText(/ainda está sendo validada/)` + campo com o texto íntegro + `createSessionWorktree` **nunca** chamado + zero `/api/worktrees` → libera → `Workspace selecionado` → reenvio → `Resposta do modelo em Pasta.` com `createSessionWorktree` exatamente 1×.
- **E2E** (`c1_correcoes.spec.ts`, teste *rodada2*): `page.route` segura o mesmo endpoint; garantias idênticas no navegador real e conclusão após liberar (`ultimaBolha` com `Resposta do modelo em Pasta.`).
- **RED** (correção revertida via `git stash`): `Unable to find an element with the text: /ainda está sendo validada/` — o aviso nunca aparecia (sintoma relatado). Sem espera arbitrária em nenhum dos dois níveis.
- **Fix:** `SessionLanding.submit` devolve o texto em recusa/falha; `handleLandingSubmit → Promise<boolean>` com `notify` em cada recusa; `setWorkspaceChangePending` cobre até a conclusão do envio aceito.

## 3. e2e Windows (`.ps1`) — o que foi e o que NÃO foi executado

`platform/scripts/e2e-c1.ps1` foi **escrito** (Chrome local do Windows, servidor porta 5211, mesmos 5 cenários, falha se a porta já estiver em uso) e o spec foi tornado portável (`tmpdir()`, normalização `\\`→`/`, botão `'Workspace atual'`). **Não executado por esta sessão** (Debian); a execução Windows é do avaliador. O runner Linux `e2e-c1.sh` permanece e foi executado: **5/5**.

# C-1 REENTREGA (revisão do Codex) — gates, E2E e reprodução das correções B1/B2/B3/F4 (15/11/2026)

Separação obrigatória mantida: **Debian = execução da Arena**; **Windows não executado** nesta rodada; **E2E com provedor real não executada** (a bateria nova é **backend controlado** — fixture SSE local + servidor Vite real + Chromium real). Log consolidado com a saída real de cada comando: **`/home/user/memoria-de-projeto/execucao-c1/rev-c1-gates.log`**.

## 1. Resultados desta rodada (execução real)

| Escopo | Comando | Resultado |
|---|---|---|
| Foco B1 | `sh platform/scripts/gate-unit.sh src/server/session-persistence/databaseMigration.test.ts` | **3/3** |
| Foco B1 (pasta) | `sh platform/scripts/gate-unit.sh src/server/session-persistence` | **240/239/0/1** (55 arquivos) |
| Foco cliente B2/B3/F4 | `sh platform/scripts/gate-unit.sh src/__tests__/App.test.tsx src/__tests__/TerminalPanel.test.tsx` | **91/69/0/22** |
| Foco casa Agir | `sh platform/scripts/gate-unit.sh src/bairros/2-inteligencia/casas/agir` | **239/233/0/6** (frontier FT-05 verde) |
| **Ampla** | `sh platform/scripts/gate-unit.sh` | **1866 / 1829 / 4 / 33** (518 arquivos) — 4 = baseline `themeTokens`×2/`editorTabs`/`monacoLoadFailure`, **confirmadas com as correções revertidas (stash)** |
| Typecheck | `sh iniciar.sh typecheck` | **0 erros** |
| Lint delta | `npx eslint` nos arquivos do diff (PATH do runtime) | **0 novos** — por-arquivo idêntico à baseline com stash (`VSCodeTerminal 20 / App 17 / TerminalPanel.test 2 / ChatInput 1`); novos `preparacao.ts` e `c1_correcoes.spec.ts` = **0** |
| **E2E integrado** | `sh platform/scripts/e2e-c1.sh` | **4 passed** (34–37 s) |

**RED → GREEN (sondas com a correção revertida via `git stash push`, teste já escrito):** B1 `foreign_key_check` **5 violações** → verde; B2 `expected […] to not include '/api/agir/permission'` → verde; B3 `expected [ '/fs/root' ] to deeply equal []` → verde; F4 `expected '' to be null` + `toHaveAttribute("data-pty-status", "sem-workspace")` → verdes.

## 2. E2E integrado — o que é e o que NÃO é

`platform/apps/workbench-v2/e2e/c1_correcoes.spec.ts` (4 testes): a spec **spawna o próprio Vite** (receita da `m7_restart`) com `AGENTE_WINDOW_DATA_DIR` descartável em `/tmp`, planta o **banco legado preenchido** antes do primeiro boot, dirige o **Chromium real** e usa provedor **fixture SSE local** = **backend CONTROLADO**. Cobertura: (1) migração legada com dependentes (API + `foreign_key_check` + UI + cascatas reais); (2) 1º envio em Chat completo no modelo, **zero** `/api/agir/permission|instruction`, `mode:'ask'`, **zero** 409, **zero** `/fs` e `/git`, terminal `sem-workspace` e **zero** frames `open` de PTY; (3) Pasta preservada (permission presente, `/fs/workspace` com raiz real, `open` com `cwd` real); (4) reboot real + `409 session_context_immutable` + integridade + F5.

**NÃO é E2E com provedor real de produção** — esta **não foi executada** e não é declarada. Screenshots reais: `platform/apps/workbench-v2/test-results/c1_*.png`.

Ambiente: o CDN do Playwright está fora da lista de hosts do sandbox; o runner aponta o Chromium do ambiente (`PLAYWRIGHT_CHROMIUM_EXECUTABLE=/tmp/chromium` + `LD_LIBRARY_PATH=/tmp/al2023/lib` para as NSS). `playwright.config.ts` lê a variável (ausente = comportamento antigo).

# C-1 — gates, reprodução e resultados (15/11/2026)

Separação obrigatória: **Debian = execução da Arena** neste workspace (runtime canônico `platform/.runtime` Node **26.13.0** / npm 11.20.0, gate `platform/scripts/gate-unit.sh`); **Windows não executado para a C-1** (receitas na entrega, `/home/user/memoria-de-projeto/execucao-c1/ENTREGA_C_1.md` — nenhuma linha Windows é alegada aqui).

## 1. Debian — execução da Arena (reprodução a partir da raiz do repositório)

| Fase | Comando | Resultado |
|---|---|---|
| Sondas RED C-T01–03 (antes da implementação) | `sh platform/scripts/gate-unit.sh src/server/session-persistence/sessionContext.test.ts` | **9 falhas exatas** (todas as sondas) |
| Verde `sessionContext` (pós-implementação) | idem | **11/11** (9 originais + 2 negativos novos: `other-chat-source` 403 · `project-memory` 409) |
| C-T04 + negativos Agir | `sh platform/scripts/gate-unit.sh src/bairros/2-inteligencia/casas/agir/__tests__/chatExecucao.test.ts` | **4/4** — anúncio `tools: []`, spy `criarExecutores` zero, forjado recusado com motivo, `instruction`→409 e `permission`→409 |
| Cliente C-T05/C-T08 | `sh platform/scripts/gate-unit.sh src/__tests__/SessionLanding.test.tsx src/__tests__/ChatInput.test.tsx src/__tests__/App.test.tsx src/__tests__/fatia07_destravar.test.tsx` | **14/14** · **35/35** · **77 (64 pass/0 fail/13 skip)** · **3/3** |
| Suites intermediárias (pós-GREEN) | session-persistence · agir · personalizacoes | **236/237** (1 pulado condicional) · **229/235** (6 pulados) · **135/135** |
| **Foco completo** (arquivos tocados + suítes) | `sh platform/scripts/gate-unit.sh <lista da entrega §6>` | **636/0/20 (135 arq)** |
| **Ampla** (`d589179`) | `sh platform/scripts/gate-unit.sh` | **1823/4/33 (514 arq)** |
| Typecheck | `sh iniciar.sh typecheck` | **exit 0 / 0 erros** |
| Lint delta | `npx eslint <25 arquivos>` agora vs. base `5720ca2` (worktree temporário + symlink `node_modules`) | **23 = 23 (0 novos)**; arquivos novos (`sessionContext.test`, `chatExecucao.test`): **0 problemas** |

As **4 falhas** da ampla são **exatamente as pré-existentes** de todo o programa: `themeTokens` ×2, `editorTabs`, `monacoLoadFailure` — qualquer 5ª falha é divergência a investigar. C-T16 (regressão de persistência/memória/MC1/editor/Explorer/terminal) é coberto pela ampla. Evidências em `/home/user/memoria-de-projeto/execucao-c1/`: `pos-c1-foco.log`, `pos-c1-ampla.log` + `pos-c1-ampla.json`, `pos-c1-typecheck.log`, `pos-c1-lint.log`.

## 2. Cobertura dos critérios C-1 (C-T01–05/08/16)

| Critério | Onde é provado | Estado |
|---|---|---|
| C-T01 — Chat sem FS/Git/shell; mensagem/restore funcionam | `sessionContext.test.ts` (2 testes; espelho `validateWorkspacePath` = 0 na criação) | GREEN |
| C-T02 — POST/PUT/change-workspace forjados; negativos | `sessionContext.test.ts` (4 + 2 negativos servidor) + `index.test.ts` (change-workspace reescrito) | GREEN |
| C-T03 — legados preservam pasta/worktree/origens | `sessionContext.test.ts` (2) + demais da suíte | GREEN |
| C-T04 — anúncio vazio + spy de fábrica + forjado recusado | `chatExecucao.test.ts` (2) | GREEN |
| C-T05 — recents/inacessível/picker nulo/erro nativo/retorno tardio, sem fallback de raiz | `SessionLanding.test.tsx` (3 novos + 6 ajustados) · `App.test.tsx` (4 novos) · `workspaces.test.ts` (recents/inexistente) | GREEN |
| C-T08 — modos/permissões em workspace; Chat não amplia; Interativo sem Autopilot | `ChatInput.test.tsx` (4 novos: Agent/Editar desabilitados com motivo, guardas de seleção, Permitir tudo desabilitado, regressão workspace) | GREEN |
| C-T16 — regressão geral sem novas falhas | ampla completa (1823/4/33 — 4 pré-existentes) | GREEN |

## 3. Windows

**Nenhuma execução Windows nesta sessão para C-1.** O pacote de receitas (`iniciar.cmd` foco/ampla/typecheck com esperados batendo com o Debian acima) está no § da entrega; resultados Windows, quando executados pelo dono/Codex, serão registrados como **comunicados**, nunca executados por esta sessão.

## 4. Limites

1. Suíte global **não** é integralmente verde (4 pré-existentes fora do perímetro da C-1).
2. Nenhum aceite humano é produzido por estes gates — homologação humana vive em `08`.
3. Dados somente sintéticos; perfis `mkdtemp` por teste; nenhum dado pessoal, banco, worktree ou processo real tocado nas provas da Arena.

---

# P-C — gates, reprodução e resultados por ambiente (15/11/2026)

Separação obrigatória: **Debian = execução da Arena** neste workspace (runtime canônico `platform/.runtime` Node **26.13.0** / npm 11.20.0, gate `platform/scripts/gate-unit.sh`); **Windows = execução do Codex, com resultados comunicados pelo proprietário** — não executados por esta sessão e com artefatos externos ausentes deste ambiente. **Testes amplos** = regressão nominal completa da suíte; **retestes focados** = subconjuntos por escopo (protocolo, recovery, UI).

## 1. Debian — execução da Arena (reprodução a partir da raiz do repositório)

| Fase | Comando | Resultado |
|---|---|---|
| Sondas RED da reentrega | `sh platform/scripts/gate-unit.sh src/__tests__/App.test.tsx src/server/session-persistence/deletions.test.ts src/services/sessions/sessionRecovery.test.ts` (com as sondas no diff) | **3 falhas exatas** (App PC-R1 · T19 `200≠409` · recovery `undefined`) + 80/0/13 nos demais |
| Verde pós-correção `6feef9f` | idem, sem sondas | **96: 83/0/13** |
| Foco 5 alvos (reentrega) | `sh platform/scripts/gate-unit.sh src/server/session-persistence/deletions.test.ts src/server/session-persistence/databaseMigration.test.ts src/services/sessions src/__tests__/App.test.tsx` | **108/0/13 (121)** — deletions 19/19 · migração 2/2 · recovery 5/5 · client 11/11 · notice 12/12 · App 72 |
| Foco combinado | `sh platform/scripts/gate-unit.sh src/__tests__/App.test.tsx src/services/sessions src/server/session-persistence` | **314/0/14 (328; 29 arq)** |
| Ampla `6feef9f` | `sh platform/scripts/gate-unit.sh` | **1795/4/33 (1832; 186 arq)** |
| Foco da correção da ressalva `69f4510` | `sh platform/scripts/gate-unit.sh src/__tests__/App.test.tsx src/services/sessions/sessionRecovery.test.ts src/server/session-persistence/deletions.test.ts` | **98/0/13** |
| Ampla `69f4510` | `sh platform/scripts/gate-unit.sh` | **1797/4/33 (1834; 186 arq)** |
| Typecheck | `sh iniciar.sh typecheck` (raiz) | **exit 0 / 0 erros** |
| Lint delta | `PATH=platform/.runtime/node-v26.13.0-linux-x64/bin:$PATH npx eslint <arquivos>` em `platform/apps/workbench-v2`; baseline por `git worktree add /tmp/base-lint <base>` + symlink de `node_modules` | **0 novos** (ressalva: 1 = 1 pré-existente `_historica`) |

As **4 falhas** da ampla são **pré-existentes**, reproduzidas em base (stash/worktree): `themeTokens` ×2, `editorTabs`, `monacoLoadFailure` — qualquer 5ª falha é divergência a investigar. P-B inalterada na P-C: `publicacaoRecuperavel` **22/22**; bateria P-B final **285/299** (histórico em `/home/user/memoria-de-projeto/execucao-pb/status.json`). Evidências JSON da reentrega: `/home/user/memoria-de-projeto/execucao-pc/pos-pc-re-foco.json` e `pos-pc-re-ampla.json`.

## 2. Windows — validação do Codex (resultados comunicados pelo proprietário)

| Rodada | Versão | Resultado comunicado |
|---|---|---|
| P-B — teste original de encerramento B1 | `c581bfa` | **6/6** (Windows aceita `{code, signal:null}` somente com saída confirmada; POSIX exige SIGKILL; `exit 1` genérico nunca basta) |
| P-C — correções PC-R1/PC-R2 | rodada anterior à ressalva | confirmadas (reteste independente + validação) |
| P-C — ressalva + reteste focado | `69f4510` | aviso “Cópia salva”; confirmação preservada após F5; retentativa sem duplicação; conteúdo local preservado; identidade original ainda excluída; **30 testes focados aprovados** |

Nenhuma dessas linhas foi executada por esta sessão; os relatórios/log do Codex não estão neste ambiente. O registro aqui é o **relato do proprietário**, sem alegar leitura de arquivos ausentes.

## 3. Comandos Windows de referência (receitas da entrega P-C, para reprodução do dono/Codex)

```
iniciar.cmd test src/server/session-persistence/deletions.test.ts src/server/session-persistence/databaseMigration.test.ts src/services/sessions src/__tests__/App.test.tsx > logs-pc\foco.log 2>&1
iniciar.cmd test --maxWorkers=1 --reporter=dot > logs-pc\ampla.log 2>&1
```

Referência da rodada `6feef9f` (Debian, §1): foco 108/0/13; ampla 4 failed / 1795 passed / 33 skipped (1832; 186 arquivos). A rodada Windows `69f4510` corresponde aos **30 testes focados** comunicados. Diferenças Debian/Windows nominais devem ser classificadas como ambiente, nunca como falha silenciosa.

## 4. Limites

1. Suíte global **não** é integralmente verde (4 pré-existentes fora do perímetro da P-C).
2. Nenhum aceite humano é produzido por estes gates — homologação humana vive em `08`.
3. Dados somente sintéticos; perfis `mkdtemp` por teste; nenhum dado pessoal, banco, worktree ou processo real tocado nas provas da Arena.

---

# MC1 corretiva / D201 — autorização específica e renomeação (12/11/2026)

Base `c4dbff6`, branch `arena`, somente `agente_window`. A inspeção somente leitura do caso humano confirmou título `memoria`, criação anterior à MC1, digest consistente e origem `unverifiable` sem identidade física histórica. O problema não era perda comprovada de vínculo por rename. Havia também falta de tolerância a acentos e uma recusa transformada pelo modelo em ausência. Contrato corrigido em D201; evidências anteriores D200 abaixo são históricas e não substituem esta rodada.

**Implementação e rastreabilidade.** `normalizarBuscaHistorica` oferece fallback de título sem acentos, sem reescrever o título ou a normalização de intenção. `chat_history_consents`, no SQLite existente, separa consentimento atual da proveniência observada; referências incluem a revisão da concessão e não reativam após revogar/reautorizar. `acessoHistorico` usa a fila existente e recibo opaco de uma utilização/5 minutos (até 128 pendentes), revalidando perfil/raiz física/incarnação/digest/revisão antes e depois do IO. Vínculo original conhecido incompatível não pode ser transferido por confirmação. A rota humana recebe apenas preparação ou token; o modelo não concede acesso. Menu de sessão/chat integra confirmação e revogação sem novo painel. SCU torna-se erro terminal honesto, sem segunda inferência inventando ausência. Consulta `*` recupera até cinco mensagens recentes elegíveis depois de localizar uma fonte inequívoca, conservando filtros, limite de trecho e orçamento MC1.

| Gate | Resultado observado | Evidência em `C:/Users/Usuario/Desktop/arena/arena-operacional` |
|---|---|---|
| Unitários/integração/persistência + benchmark | **90/90**, dez arquivos; autorizar/cancelar/revogar, recibo obsoleto/concorrente/expirado, grant→revoke→grant, raiz/digest/recriação e catálogo movido | `mc1-consent-focused-benchmark.log` |
| Regressão global | **1.673 aprovados, 42 falhas preexistentes, 31 ignorados**, 182 arquivos; zero falhas nominais novas/ausentes contra `c4dbff6` | `mc1-consent-regression-final.log`, `mc1-consent-regression-comparison.json` |
| Tipos/build | Ambos exit 0; avisos já conhecidos de CSS/chunks, fronteira F2 deliberadamente desativada sem alteração | `mc1-consent-types-delivery.log`, `mc1-consent-build.log` |
| Lint comparativo | **350 anteriores/350 atuais**, nenhuma ocorrência nova nos arquivos alterados; lint global continua com dívida | `mc1-consent-lint.log`, `mc1-lint-comparison.json` |
| Playwright MC1 | **11/11**, incluindo rename real de UI, acento, recusa honesta, consentimento por menu, reinício, recuperação, revogação e referência antiga recusada | `mc1-consent-e2e-final.log` |
| Playwright M1–M8/DEBT-25 | **24 aprovados, um Ollama opcional ignorado**, 1,7 min; compactações, overflow após escrita, isolamento simultâneo, persistência e reinício | `mc1-consent-integrated-e2e.log` |
| NVIDIA real via LiteLLM | Caso sintético `memoria` autorizado pelo menu, pergunta com `memória`, decisão/TOPAZIO_MC1/fonte/uso recuperados | `mc1-consent-e2e-final.log`, `mc1-consent-nvidia.png` |

Fingerprint nominal das 42 falhas: `21125c95eedad4b8de521fc05992eecba4093950f8491db45d771230cb5d406d`. A regressão adicionou 13 testes aprovados à base de 1.660; não é suíte global integralmente verde. A cópia final muda somente a explicação da revogação após essa regressão e foi coberta novamente pelos 90 focados. O E2E precedeu o endurecimento adicional que recusa transferência de vínculo conhecido entre projetos; esse endurecimento foi coberto pelos testes específicos e pela regressão posterior. Não se presumiu execução de Ollama real.

**Modelo real.** Gateway existente anunciou `openai/nvidia/nemotron-3.5-lightning-30b-a3b`, alias `meu-pool`. Prova aprovada em 17,2 s, três chamadas (limite seis, saída máxima 2.048/chamada, timeout 45 s). Entradas/saídas: 927/231, 1.123/171 e 1.481/273; soma reportada **4.206 tokens**, contando entradas repetidas. A captura foi inspecionada: cartão concluído, fonte legível, decisão e codinome na resposta, percentual no compositor. Apenas conteúdo sintético, sem ler/copiar chave, alterar gateway ou consultar chats reais para inferência.

**Ação real autorizada.** Após os testes e o consentimento específico do proprietário, o fluxo preparar→confirmar foi executado somente para `memoria` no projeto `agente_window`. Comparação antes/depois comprovou exatamente um novo consentimento, nenhuma mudança nos consentimentos anteriores, metadados de proveniência iguais e SHA256 do JSONL original igual. Conferência posterior somente leitura mostrou concessão ativa, escopo/raiz compatíveis, título com acento localizável, IDs únicos e 26 mensagens elegíveis; nenhum conteúdo foi exibido ou enviado ao modelo. Origem bruta continua `unverifiable`, sem fabricar prova histórica. Os outros legados continuam indisponíveis. Essa ação é autorização de consulta específica, não homologação humana da entrega.

**Benchmark final (12 rodadas por modalidade).** Título p50/p95: 100 chats 1,46/4,06 ms; 1.000 chats 1,39/1,70 ms; 10.000 chats 3,90/4,30 ms. Conteúdo: 14,39/19,42; 15,81/27,42; 42,27/60,37 ms. Ausente: 105,97/116,01; 201,47/216,38; 219,17/248,41 ms, com parcialidade nas duas maiores escalas. Em 10 mil, título não lê JSONL; conteúdo soma 132 leituras/22.800 bytes, ausente 2.400/421.056 bytes nas 12 rodadas. RSS 78,4–194,8 MiB inclui fixtures; IO é lógico, não físico. Tetos anteriores mantidos, sem nova engine.

**Revisão e limites.** Revisão independente estática identificou recibo antigo reativável após grant/revoke e falso aviso de legado depois de autorização válida; ambos corrigidos e testados. A revisão final não encontrou bloqueio concreto no perímetro; não é auditoria independente de execução. Busca permanece lexical/limitada e não prova memória semântica perfeita; consentimento não restaura conteúdo que M2 deliberadamente omitiu. Revogação bloqueia novas leituras e referências, sem apagar respostas anteriormente produzidas. Um servidor escritor por perfil continua sendo premissa. Não foi executada migração/liberação global nem alteração de transcript real. O espaço livre foi monitorado (~9,39 GiB antes do encerramento), sem novo ENOSPC nesta rodada.

**Reprodução.** Usar o runtime fixado e o launcher `platform/scripts/project.mjs`, perfis temporários e receitas MC1 abaixo. Testes novos: `acessoHistorico.test.ts`, `historyAccessClient.test.ts`; serviço/rotas existentes e spec `mc1_entre_chats.spec.ts` ampliados. O driver integrado operacional `mc1-integrated-driver.mjs` executa as specs M e DEBT-25 em servidores próprios. Não executar corrupção/relink em dados reais. Roteiro humano em 08; M1–M8, DEBT-25 e MC1 seguem sem aceite. Aplicativo do usuário em 5174 e serviços pessoais preservados.

# MC1 — consulta entre chats, validação em 12/11/2026

Base reproduzível `49692ef`, entrega de código **`9a86353` — `feat(memory): MC1 scoped retrieval across project chats`**, branch `arena`, somente pasta `agente_window`. Requisitos da proposta externa adaptados em 06/D200 antes da entrega. Logs/artefatos desta rodada ficam fora do repositório, em `C:/Users/Usuario/Desktop/arena/arena-operacional`, prefixo `mc1-`; nenhuma fixture usa dados pessoais. Código/testes no repositório permitem repetir os cenários. Homologação humana permanece pendente.

**Inventário e arquitetura.** O catálogo anterior guardava pasta mutável e JSONL por sessão com múltiplos chats, sem prova imutável da origem. MC1 acrescenta proveniência no SQLite existente; M6, busca manual, memórias confirmadas e checkpoints mantêm seus donos. Declarações de “mesmo projeto” são verificadas no servidor por raiz canônica/física, perfil local, incarnação e digest. Caso legado sem prova não é migrado por conveniência. Um perfil continua tendo um servidor escritor; não foi implementada autenticação multiusuário ou escrita multiprocesso.

**Referências consultadas, sem copiar código:** [Open WebUI: busca de histórico](https://docs.openwebui.com/features/chat-conversations/chat-features/history-search/), [ferramentas oficiais no repositório](https://github.com/open-webui/open-webui/blob/main/backend/open_webui/tools/builtin.py) e [LibreChat: search](https://www.librechat.ai/docs/features/search). A consulta em 12/11/2026 fundamentou localizar→selecionar→ler e checagem de titularidade. Não é teste dessas aplicações nem importação de seus mecanismos/licenças. Meilisearch/embeddings foram rejeitados nesta V1 diante do benchmark limitado abaixo.

### Matriz executada

| Grupo | Provas e resultado | Evidência operacional |
|---|---|---|
| MC01/02 | Título/conteúdo lexical, fonte→mensagem→vizinhança, ranking literal e whitespace | serviço/domínio + Playwright MC1 |
| MC03/14 | Títulos duplicados, referência ambígua bloqueada, filtro inventado recusado, nova seleção humana | serviço/rota + Playwright MC1 |
| MC04/05/07/17 | Outro projeto, ID/caminho/handle inventado, requester/fonte/perfil/raiz física, legado e relink A→B→A | serviço/origens/rota |
| MC06/18 | Exclusão/recriação fonte e solicitante; escolha expirada/forjada; digest alterado depois da busca | serviço/origens + exclusão durante E2E |
| MC08/09 | Segredos/títulos, eventos/ferramentas/anexos/parciais omitidos; prompt injection sem efeitos mesmo allow-all | serviço/rota, projeção M2, E2E não cria sentinela |
| MC10 | Arquivo inválido, fonte grande, falha JSONL→SQLite e catálogo indisponível | origens/rota + JSONL inválido e 17 MiB em E2E isolado |
| MC11/15 | Concorrência sob fila, alteração após await, abort/deadline, reinício real e interrupção de consulta | serviço + processos descartáveis E2E |
| MC12 | Chat atual excluído sem simular memória de outra conversa | serviço |
| MC13 | Corte de bytes, janela 512 recusa envelope antes do fetch, janela 32K com trechos truncados e uso no compositor; teto/HTTP não renovam consulta por Continuar | serviço/rota + E2E MC1 |
| MC16 | 100/1.000/10.000 chats, 12 rodadas por tipo, p50/p95, leituras/bytes/RSS | `entreChatsBenchmark.test.ts`, log `mc1-benchmark*` |
| MC19 | Regressão nominal M1–M8/DEBT-25, tipos/build/lint, Playwright antigo integrado | gates consolidados abaixo |
| MC20 | NVIDIA real via LiteLLM: decisão e TOPAZIO_MC1, fontes no cartão e uso reportado | `mc1-nvidia-real.log`, `mc1-modelo-real.png` |

### Modelo real e falhas intermediárias

O proprietário inicialmente autorizou Google pelo LiteLLM existente. Metadados seguros anunciaram Gemini 2.5 Flash no alias `meu-pool`, sem ler/copiar credenciais. As primeiras provas revelaram: negativa sobre arquivos confundida com negativa sobre chats; pergunta longa usada como substring literal, sem encontrar decisão presente. Ambos foram corrigidos e ganharam testes. A terceira prova terminou sem texto/ferramenta com reserva de 512; não se atribui causalidade comprovada ao raciocínio. No ensaio com 2.048, a resposta não terminou em 45 segundos. As chamadas reais foram suspensas e o dono avisado; não houve HTTP 429 nem troca automática de provedor. Esses ensaios Google **não foram aprovados**.

Depois, o proprietário trocou explicitamente o gateway para NVIDIA e autorizou retomar. `/model/info` anunciou `openai/nvidia/nemotron-3.5-lightning-30b-a3b` no host oficial para `meu-pool` e outros aliases; o nome comercial do alias não foi tratado como identidade. A prova pela interface passou em 36,3 s, **cinco chamadas ao modelo**, máximo 2.048 por chamada e no máximo seis chamadas permitidas pelo proxy de teste. Última chamada: entrada 1.814, saída 379 tokens; soma de uso reportado nos cinco pedidos: 7.555 tokens, incluindo entradas repetidas e raciocínio reportado. Fonte `fonte-real/main/origem-mc1` e palavra TOPAZIO_MC1 verificadas. Nenhum segredo foi transmitido a outro serviço, nenhuma configuração pessoal foi alterada. Isto comprova esse fluxo curto; não promete paridade de todos os modelos ou busca semântica perfeita.

Na inspeção visual dessa imagem, o botão de fonte herdava a largura de 24 px dos botões de ícone. Corrigiram-se somente fontes/escolhas dentro do cartão existente, com largura/altura pelo conteúdo e quebra adequada. O E2E passou a verificar largura utilizável, conteúdo contido no cartão e clique funcional. A bateria MC1 completa depois desse ajuste e do bloqueio de Continuar passou **9/9**, incluindo oito cenários determinísticos e nova prova NVIDIA real: quatro chamadas, 18,3 s; última entrada 1.657/saída 461; total reportado 5.846 tokens. Logs `mc1-complete-e2e.log` e imagem final `mc1-modelo-real.png`. As duas provas NVIDIA somam nove chamadas e 13.401 tokens reportados; não confundir soma faturável de chamadas com ocupação da janela atual. O cartão de fonte validado no servidor é a autoridade de navegação, não um identificador que o modelo escreva livremente no texto.

A revisão independente estática detectou e levou à correção de vazamento da pergunta em escolha inválida/TOCTOU, filtro de data que contornava ambiguidade, emissão de referências sem registro, incarnação/ausência de origem do solicitante, varredura incompleta e reset por `/continuar`. Foi inspeção independente de contratos/código/testes, **não auditoria independente da execução**. O último desvio teve dois testes vermelhos (Continuação retornava 200), verdes após recusar retomada MC1 e orientar nova mensagem, sem alterar as continuações normais. A lacuna MC13 motivou o teste integrado de janela pequena/contabilização.

O teste de interrupção mostrou uma diferença real no JSONL de origem: autosaves normais recalculavam timestamps. `mc1-stable-source-red.log` reproduz a falha; `mc1-stable-source-green.log` prova a preservação das datas já publicadas, reutilizando a leitura existente sob fila. A primeira regressão também encontrou 43 falhas: as 42 históricas mais o contrato de indentação da nova spec E2E; organizou-se a spec no padrão existente, sem enfraquecer o teste contratual. Outras falhas das primeiras fixtures foram parser de resultado negado no provedor simulado e DELETE sem JSON/same-origin completo; foram corrigidas nas fixtures, preservando as proteções do produto.

### Limites que o teste não elimina

Busca de conteúdo é lexical, local e limitada a candidatos/bytes/tempo; pode omitir conversas antigas e deve sinalizar parcialidade. Títulos têm prioridade no índice de metadados; não há FTS ou busca semântica global. Histórico legado sem proveniência comprovada permanece indisponível. Mudança física de diretório/perfil não importa autoridade. Referências e escolhas expiram em dez minutos e desaparecem no reinício; é necessário consultar novamente. M2 omite os dados recuperados/tickets; a resposta normal do assistente pode preservar a decisão citada. A navegação depende de a fonte ainda existir e estar carregada; não sobrescreve estado local para forçar abertura. Testes adversos ocorreram somente em repositórios/perfis descartáveis. A aprovação técnica não substitui o uso/homologação humana D197.

### Gates finais e reprodução

| Gate | Resultado observado | Log/artefato em arena-operacional |
|---|---|---|
| Tipos | Aprovado, exit 0, após ajuste visual | `mc1-types-final.log` |
| Build completo | Aprovado, exit 0, após ajuste visual; avisos existentes CSS/chunks e boundary nativa deliberadamente desativada preservados | `mc1-build-final.log` |
| Focados + benchmark | **77/77**, oito arquivos, 26,99 s; inclui 76 testes de domínio/serviço/rota/UI/persistência/contrato e um benchmark | `mc1-focused-benchmark-delivery.log` |
| Regressão completa após ajuste visual final | **1.660 aprovados, 42 falhas preexistentes, 31 ignorados**, 180 arquivos, 165,05 s | `mc1-regression-ui-final.log` |
| Comparação nominal | **42 × 42, zero novas/ausentes**, contra `49692ef` e o registro D199 | `mc1-regression-comparison.json`, baseline `modes-baseline.json` |
| Playwright MC1 final | **9 aprovados, nenhum ignorado**, oito determinísticos + um real NVIDIA, 1,4 min | `mc1-complete-e2e.log` |
| Playwright existente M1–M8/DEBT-25 | **24 aprovados, 1 Ollama opcional ignorado**, 1,6 min; inclui crash real M7 e duas conversas simultâneas | `mc1-integrated-e2e.log` |
| NVIDIA via LiteLLM | **Duas provas aprovadas**, cinco e quatro chamadas respectivamente; a segunda integra o 9/9 final | `mc1-nvidia-real.log`, `mc1-complete-e2e.log`, `mc1-modelo-real.png` |
| Lint | 350 ocorrências globais preexistentes, nenhuma nova por comparação dos arquivos alterados contra HEAD; inclui artefatos gerados. Não é lint global verde | `mc1-lint-comparison.json`, `mc1-lint-final.log` |

Fingerprint SHA-256 dos 42 nomes normalizados/ordenados de falhas: `21125c95eedad4b8de521fc05992eecba4093950f8491db45d771230cb5d406d`. A suíte global não está inteiramente verde: falhas de fixtures Windows/POSIX, Git/caminhos, fronteiras e estados visuais seguem identificadas nominalmente, sem reclassificar erro novo como legado. O 31.º ignorado é o benchmark opt-in, executado com aprovação na bateria focada; os 30 anteriores permanecem. Não houve ENOSPC nesta rodada; C: tinha 9,39 GiB livres na conferência após o build. Os perfis dos três runs globais foram removidos pelo executor oficial, verificados como ausentes; nenhum dado pessoal foi apagado.

O aplicativo principal em 5174 foi preservado. Sonda somente leitura da nova rota de fontes com IDs inexistentes retornou 403, confirmando rota carregada e recusa segura, sem ler conversas reais. Servidores descartáveis próprios de 5205/5210/5211 foram encerrados pelos respectivos executores; LiteLLM e Ollama não foram reiniciados nem reconfigurados por esta implementação.

Benchmark final, com JSONLs sintéticos curtos e cache de filesystem normal, 12 amostras por modo/tamanho:

| Chats | Título exato p50/p95 (ms) | Conteúdo com hits p50/p95 (ms) | Ausente p50/p95 (ms) | Resultado ausente |
|---|---|---|---|---|
| 100 | 1,07 / 3,10 | 11,53 / 14,63 | 93,15 / 99,92 | `not_found`, todo catálogo examinado |
| 1.000 | 1,09 / 1,22 | 12,55 / 16,40 | 187,44 / 200,59 | `partial`, até 200 candidatos |
| 10.000 | 3,43 / 3,75 | 23,61 / 37,81 | 193,24 / 209,48 | `partial`, até 200 candidatos |

Título não leu JSONL. Nas 12 consultas de conteúdo em 10.000 chats foram 132 leituras/22.800 bytes; no cenário ausente, 2.400 leituras/421.056 bytes agregados. São bytes lógicos de `readFile`, não medição de tráfego físico de disco. RSS observado no processo de teste ficou entre 77,6 e 160,9 MiB, incluindo geração da fixture e conexão SQLite; não é custo líquido por consulta nem promessa para conversas grandes. Esses dados sustentam índice de metadados + varredura limitada nesta V1, preservando parcialidade em vez de varredura ilimitada. Arquivos grandes têm provas próprias de recusa.

Receita oficial: Node fixado em `platform/.runtime`, `project.mjs test/typecheck/build`. Para testes MC1, selecionar arquivos `consultaEntreChats`, `origensChats`, `CartaoHistorico`, `consultaEntreChatsRotas`, `session-persistence/index.test.ts` e `e2eAssertionContract`. Benchmark é opt-in `MC1_BENCH=1` com o executor oficial, que exige perfil descartável; nunca apontar dados pessoais. Playwright novo: `MC1_E2E=1`, `MC1_REAL=0`, CLI Playwright com `e2e/mc1_entre_chats.spec.ts --workers=1`; cria seus próprios perfis/processos em 5211 e preserva o servidor do usuário em 5174. A bateria 9/9 e a regressão final sucedem o fix M2, o bloqueio de Continuar MC1 e a correção visual de fontes/escolhas. Prova real exige também `MC1_REAL=1`, gateway local em 4000 sem chave mestre e backend autorizado confirmado; interromper no primeiro erro sem trocar o backend. Não há credencial real no spec. Identificadores livres no texto do modelo não concedem acesso; o cartão/navegação revalidado no servidor é a referência verificável.

# Correção D199 — modos de contexto (11/11/2026)

Base `6881090`, branch `arena`, somente cópia `agente_window`. A imagem do uso humano expôs a reserva 204.800 maior que a janela manual 128.000, a ambiguidade de um campo manual editável em Auto e classificação local como HTTP/timeout. Solução/contratos em D199, SPEC em 06, roteiro em 08. Evidências externas com prefixo `modes-`, sem alterações em credenciais/configuração pessoais ou na cópia `arena_agente_window`.

O gateway em execução foi consultado apenas para derivar alias/backend/host/limites seguros: quatro deployments Ultra no host oficial, nenhum limite numérico anunciado. A [ficha oficial Ultra](https://docs.api.nvidia.com/nim/reference/nvidia-nemotron-3-ultra-550b-a55b) fornece até 1M; catálogo `2026-11-11.2` acrescenta esse ID exato como nominal, não confirmado pelo deployment. Validade anterior preservada. A [FAQ NVIDIA](https://docs.api.nvidia.com/nim/docs/product) descreve acesso gratuito para prototipagem, sem fornecer uma janela universal para todos os endpoints gratuitos. O [changelog oficial Cline SDK](https://github.com/cline/cline/blob/main/sdk/CHANGELOG.md) registra fallback 128K; aqui esse valor aparece somente como sugestão para escolha manual quando não há capacidade identificada, sem precisão fictícia.

Testes novos cobrem saída efetiva nos dois modos, configuração local sem retomada de timeout, limite insuficiente sem chamada de resumo, metadados conhecidos/ausentes, legado antes de salvar e mudança de modelo manual. A revisão estática independente encontrou a divergência de legado UI/fetch e o preview de janela de outro modelo; ambos corrigidos e retestados. Não é auditoria independente da execução dos testes.

Os três novos E2E exercitam o formulário real e duas respostas por cenário: Auto não reutiliza 1.500 manuais/204.800 de saída; manual 128.000/204.800 envia reserva utilizável, mostra percentual e conserva a preferência original. O primeiro teste focado tinha nome de argumento incorreto na fixture (`mensagens` em vez de `historico`), corrigido. A primeira prova de persistência E2E omitia os headers same-origin no GET protegido; a aplicação já tinha respondido nos dois modos, e a prova foi corrigida sem relaxar a proteção.

Uma rodada integrada teve 23 aprovados e uma falha durante navegação/reload enquanto o executor alterava o código do servidor. O trace foi preservado em `modes-reload-failure/`; essa rodada não é apresentada como aprovação. A repetição final com a árvore congelada aprovou os 24 cenários aplicáveis, inclusive o mesmo caso de F5/múltiplas compactações.

| Gate D199 | Resultado verificado | Evidência externa |
|---|---|---|
| Typecheck | Aprovado, exit 0 | `modes-typecheck-frozen.log` |
| Regressão completa | **1.601 aprovados, 42 falhas preexistentes, 30 ignorados**, 174 arquivos, 174,09 s | `modes-regression-frozen.log` |
| Comparação nominal | Nenhuma diferença entre os 42 nomes de falhas da base e desta rodada | `modes-baseline.json`, base `debt25-regression-final-tree.log` |
| Playwright integrado | **24 aprovados, 1 ignorado**, 2,8 min; os três cenários novos já estão incluídos nesse total | `modes-e2e-frozen.log` |
| Modelo real via LiteLLM/NVIDIA | **1 cenário aprovado em 11,4 s, duas inferências reais**: resposta OK em Auto e Manual, reserva efetiva 4.096 e percentual em ambos | `modes-real.log` |
| Build | **Aprovado, exit 0**, Vite 3.098 módulos em 45,96 s e compilação PTY existente | `modes-build.log` |

Os adaptadores com metadados ausentes/alterados usam provedores controlados; isso não é inferência real. O teste opcional Ollama permanece ignorado. A suíte global conserva 42 falhas identificadas e não está totalmente verde. Não ocorreu ENOSPC nesta rodada; C: tinha cerca de 12,11 GiB livres após a primeira regressão. Nenhum teste de recuperação alterou dados reais.

A prova real usou o gateway já aberto em 4000 com credencial sintética de cliente e perfil separado em 5205. As chaves backend não foram copiadas. O mapa seguro do LiteLLM apontava para Ultra; duas respostas curtas não comprovam o teto de 1M do deployment nem estabilidade futura da NVIDIA. Os valores do catálogo permanecem nominais e rotulados. Nenhuma configuração pessoal foi gravada e nenhuma ferramenta de efeito foi solicitada.

Build conserva os avisos existentes de CSS, chunks grandes e boundary F2 desativada; não foram removidos ou contornados. O aplicativo principal continua na porta 5174 da cópia correta. Somente o processo descartável 5205 é encerrado após conferir sua identidade; perfis, logs e trace da falha intermediária ficam preservados no operacional externo. Árvore de código congelada durante a rodada final de E2E e inferência real.

Reprodução: runtime oficial e `iniciar.cmd typecheck`, `iniciar.cmd test --maxWorkers=3 --minWorkers=2`, `iniciar.cmd build`. Playwright usa o mesmo perfil/servidor descartável e variáveis da matriz DEBT-25 abaixo; rodar os nove specs integrados, incluindo `debt25_capacidades.spec.ts`, com `--workers=1` e `M7_CRASH_FIXTURE=1`. O novo teste de `debt25_real.spec.ts`, filtro `responde nos dois modos`, exige opt-in `DEBT25_REAL_GATEWAY`, perfil isolado e o alias atual `meu-pool` com janela identificável para conferir percentual; faz duas chamadas curtas, sem ferramentas solicitadas. Não executar esses PUTs no aplicativo pessoal. Catálogo nominal não garante o teto real do deployment; indisponibilidade/recusa real do provedor continua possível e deve ser informada como tal. Nenhum aceite humano foi atribuído.

---

# DEBT-25 — descoberta de capacidades e orçamento (11/11/2026)

Base `ca99af4`, branch `arena`; árvore técnica validada em **`455efe7` — `feat(providers): discover model limits and budget memory safely`**. Consolidação posterior somente documental, sem novo push. SPEC em 06; D198 rege a hierarquia, preservando D196 e os aceites pendentes/D197. A execução desta microfatia não inclui extensibilidade. Evidências externas em `C:/Users/Usuario/Desktop/arena/arena-operacional`, com prefixo `debt25-`; painel derivado `debt25-dashboard.html`, nunca fonte canônica.

**Investigação confirmada, não promessa de autodetecção universal.** O [VS Code Agents](https://code.visualstudio.com/docs/agents/run/sessions/manage-sessions) apresenta uso e compactação automática/manual. O [Claude Code](https://code.claude.com/docs/en/model-config) reconhece que uma redução imposta pelo gateway pode não ser detectada. [OpenCode Models](https://opencode.ai/docs/models/) distingue catálogo/overrides de limites; sua [compactação](https://opencode.ai/docs/compaction/) separa política operacional. A [referência oficial Codex](https://learn.chatgpt.com/docs/config-file/config-reference) distingue janela, catálogo e limiar de compactação; essa pesquisa usou a skill `openai-docs` e fontes oficiais. Nenhuma dessas referências comprova descoberta automática universal de um endpoint personalizado.

O [LiteLLM](https://docs.litellm.ai/docs/proxy/auto_routing) documenta metadados consultivos de aliases e agregação que pode escolher o máximo em grupos mistos. A implementação não usa esse máximo como limite seguro: consulta deployments, resolve IDs/endpoints anunciados e preserva todas as restrições conhecidas, inclusive assimétricas. Um destino totalmente desconhecido impede capacidade automática comum. O [Ollama](https://docs.ollama.com/context-length) permite configurar alocação local: a arquitetura do modelo não basta; a chamada precisa usar `num_ctx` consistente.

**Fontes do catálogo inicial `2026-11-11.1`.** Apenas identificadores exatos sob hosts oficiais, ou backend/host oficiais anunciados pelo gateway. [GPT-4.1](https://developers.openai.com/api/docs/models/gpt-4.1), [GPT-4.1 mini](https://developers.openai.com/api/docs/models/gpt-4.1-mini) e [GPT-4o](https://developers.openai.com/api/docs/models/gpt-4o) fornecem total e saída nas fichas; [Gemini 2.5 Flash](https://ai.google.dev/gemini-api/docs/models/gemini-2.5-flash) e [Pro](https://ai.google.dev/gemini-api/docs/models/gemini-2.5-pro) fornecem entrada e saída distintas. A ficha [Nemotron 3.5 Lightning](https://build.nvidia.com/nvidia/nemotron-3.5-lightning-30b-a3b/modelcard) anuncia até 1M, sem comprovar o teto de um deployment particular; não se inventou máximo de saída. O registro legado de Sonnet 4 é nominal; disponibilidade não é inferida do catálogo. APIs [Gemini Models](https://ai.google.dev/api/models) e [Anthropic Models](https://platform.claude.com/docs/en/api/models) permitem metadados específicos. O catálogo expira em **11/02/2027 UTC** se não for revisado; após isso não fornece fallback automático. Metadados do endpoint, manual ou desconhecido continuam disponíveis. Versão e data de consulta são exibidas.

**Ambiente reconstituído.** O runtime/dependências preparados anteriormente não estavam disponíveis nesta execução. `iniciar.cmd` encontrou falha de `Get-FileHash` no PowerShell que invocou; o mesmo script oficial `platform/scripts/project.ps1` foi executado no PowerShell disponível, verificou o SHA-256 do Node oficial e preparou dependências pelo lockfile. Nenhuma alteração do inicializador ou uso de Node arbitrário foi feito. Os comandos seguintes usam o Node fixado para `platform/scripts/project.mjs`. Armazenamento pessoal não foi modificado.

**Matriz de contratos.** `capacidades.test.ts`: metadados 32K/128K/1M, Gemini/Anthropic, pool misto/incompleto/assimétrico, backend real sob alias, Ollama arquitetura/alocação, catálogo exato e vencido, manual, atualização/cache e falha sanitizada. `compactacaoIntegrada.test.ts`: entrada apenas pequena/grande com lotes e envelope completos. `providersRepo.test.ts`: seleção já desabilitada não produz tráfego de descoberta. Rotas Conversa/Agir: cliente cancelado durante descoberta não inicia inferência. E2E `debt25_capacidades.spec.ts`: Auto → descoberta → orçamento → compactação/ausência de compactação prematura → indicador, origem/modelo respondido, atualização do alias, manual, recarga e fonte original. Fixtures antigas distinguem GET de metadados de POST de geração, sem alterar suas provas de privacidade/retomada. Regressão compara nomes contra a base final D196, não só o total de falhas.

Os resultados desta microfatia são consolidados nesta seção; os resultados D196 abaixo continuam identificados como históricos.

**Provas reais desta microfatia.** `debt25-real-2.log`: **1/1 em 5,4 s**, pelo gateway já em execução, sem copiar sua chave backend, com perfil separado e credencial sintética no cliente. O mapa real do LiteLLM anunciou quatro deployments de `meu-pool`, todos `openai/nvidia/nemotron-3.5-lightning-30b-a3b`, mas seus limites vieram nulos. A aplicação resolveu o backend/host explícitos e usou **1.000.000 como referência nominal de catálogo**, não como descoberta confirmada do teto do deployment. O modelo respondeu OK e o compositor recebeu uso reportado, origem/identidade e orçamento. Captura inspecionada `debt25-real.png`. A primeira tentativa recebeu OK, mas a asserção falhou porque procurava fronteira de palavra no texto concatenado do artigo (cabeçalho + resposta); a correção verifica o nó exato da resposta. Não foi falha de inferência ocultada.

Ollama real em 11434: `/api/show` de `hermes3-arena:4k` anunciou arquitetura de 131.072 e parâmetro `num_ctx 4096`; `/api/ps` não tinha modelo carregado. Pela API da aplicação, a descoberta retornou **4.096, origem API**, preservando a restrição local. Evidência segura em `debt25-ollama-real-metadata.json`. Essa prova é **de metadados**, não de inferência Ollama. Não foi carregado modelo só para descobrir a capacidade. Gemini e Anthropic nativos, endpoints compatíveis e variações de pools foram testados com respostas controladas, sem apresentar simulações como inferência real. Não se comprovou por geração real a janela máxima de 1M nem toda a diversidade de provedores.

**Revisão independente e correções verificadas.** O agente separado `revisao_memoria` realizou pesquisa oficial e revisão estática, sem escrever no código ou executar APIs reais. Encontrou: descoberta antes da validação de habilitação; alocação Ollama sem fixação no pedido; perda de restrição assimétrica do pool; lote ignorando capacidade só de entrada; borda de UTF-8 que podia gerar nono lote. Todos tratados e retestados. A seleção limitada reserva 24 bytes para desperdício de fronteiras UTF-8; casos CJK/emoji próximos ao teto passaram. Isso é revisão independente de código, não auditoria independente dos testes executados pelo implementador.

A bateria de reinício também revelou a perda do aviso de revisão operacional ao restaurar recovery local. `debt25-recovery-red.log` reproduz a falha antes da correção; `debt25-recovery-final.log` aprova o serviço, preservação dos edits e autoridade remota, inclusive expurgo do sinal numa cópia nova. `debt25-restart-fixed.log`: **1/1 em 15,2 s**, servidor morto durante uma escrita já confirmada, processo reiniciado, revisão disponível, arquivo único intacto e aprovação antiga recusada. O teste agora confere também o sinal derivado na resposta do servidor antes de abrir a revisão na interface. D198 registra a necessidade e o perímetro dessa correção.

**Disposição das falhas intermediárias.** A SPEC real foi adaptada ao agrupamento `test.describe` reconhecido pela trava existente de asserções E2E, sem enfraquecer a trava. A fixture M1 foi dimensionada para 128K/saída 4K e contagem sintética de 115.200 (90%), preservando a prova de medição/isolamento; a janela antiga de 1K era incompatível com a reserva preventiva. O 413 sem prefixo seguro usa conversa vazia e não repete chamadas; recuperação com prefixo está nas provas automáticas próprias. O helper aguarda o fim do SSE antes de presumir que o provedor já recebeu o pedido: o evento de estimativa pode chegar antes do callback HTTP da fixture.

Rodadas reutilizando um perfil descartável já com 91 sessões e 4,4 MB de resposta apresentaram intermitências de recarga/sincronização. O perfil e traces foram preservados em `debt25-accumulated-profile.txt`; diagnóstico posterior sem trace carregou em 1.003 ms e recarregou em 712 ms, sem erro de hidratação (`debt25-hydration-diagnostic.log`). A causa exata dessas intermitências não foi atribuída como defeito de produção sem reprodução. A rodada de liberação usa perfil independente novo, mantendo o cenário longo de 800 mil caracteres dentro da própria suíte. A falha de retomada, por sua vez, teve causa concreta, teste vermelho e correção descritos acima. Logs das rodadas anteriores não foram apagados.

Na rodada `debt25-e2e-final-tree.log`, os outros 20 cenários passaram e a asserção padrão de cinco segundos da resposta simultânea expirou. O snapshot de falha já contém a resposta exata e a medição correta; o trace registra HTTP 200 das duas execuções em aproximadamente 616/679 ms, após preparação, sem erro do modelo. Evidências preservadas em `debt25-parallel-timeout/`. A asserção de ambas as respostas passou a aguardar simultaneamente até 20 segundos, dentro do teto de 60 segundos do teste; conteúdo, medição, checkpoints e isolamento dos transcripts permanecem exigidos. Isso corrige sincronização do teste, sem declarar um SLA de cinco segundos ou ocultar a falha anterior.

**Limitações deliberadas.** Não há descoberta universal: limites omitidos ou escondidos pelo gateway não podem ser confirmados. O catálogo é pequeno, exato, nominal e expira; um pool incompleto permanece desconhecido. Cache pode conservar metadados por até 60 segundos, salvo invalidação/atualização explícita. Estimativa de consumo continua heurística, rotulada e baseada no corpo nativo suportado; não é tokenizador universal nem medição validada de toda mídia. Não se adicionou suporte multimodal nesta tarefa. Uma chamada curta real não comprova toda a janela nominal ou a fidelidade semântica de resumos extensos. Um turno indivisível maior que a operação limitada de compactação continua produzindo erro explícito; a automática avança por prefixos completos sucessivos, sem aumentar custos ilimitadamente. Nenhuma aprovação de ferramenta é recuperada como consequência da descoberta ou compactação.

**Reprodução DEBT-25.** No runtime oficial preparado: `iniciar.cmd typecheck`, `iniciar.cmd test --maxWorkers=3 --minWorkers=2`, `iniciar.cmd build`. Em PowerShell, o caminho fixado equivalente é `platform/.runtime/node-v26.13.0-win-x64/node.exe platform/scripts/project.mjs <comando>`. Para Playwright, usar o CLI `platform/node_modules/@playwright/test/cli.js`, cwd `platform/apps/workbench-v2`, `--workers=1`, os nove specs da matriz integrada e servidor exclusivo/perfil/workspace descartáveis. Definir `M1_E2E_*`, `M2_E2E_*`, `M3_E2E_*`, `M5_E2E_*`, `M6_E2E_*`, `M7_E2E_*`, `MEMORY_E2E_*` com sufixos `BASE_URL`/`WORKSPACE`, e `DEBT25_BASE_URL`/`DEBT25_WORKSPACE`. `M7_CRASH_FIXTURE=1` permite interromper somente o servidor próprio de teste. `debt25_real.spec.ts` exige ainda `DEBT25_REAL_GATEWAY`; é uma prova específica do alias/backend presente nesta rodada, não uma suíte portátil para qualquer pool. Não executar PUT de configurações contra o perfil pessoal. Build, regressão e navegador rodam separadamente. Roteiro humano em 08; D197 continua vigente.

**Resultados da árvore de entrega.**

| Gate | Resultado | Evidência externa |
|---|---|---|
| Typecheck | Aprovado, exit 0, repetido após o ajuste de sincronização E2E | `debt25-typecheck-delivery.log` |
| Regressão completa | **1.594 aprovados, 42 falhas preexistentes, 30 ignorados**, 174 arquivos, 182,29 s | `debt25-regression-final-tree.log` |
| Comparação nominal | **42 × 42, nenhuma diferença**; nomes preservados no JSON | `debt25-baseline.json`, base `memory-revision-regression-final.log` |
| Playwright integrado M1–M8 + DEBT-25 | **21 aprovados, 1 ignorado**, 1,9 min; inclui falhas, reinício, concorrência e conversa longa | `debt25-e2e-release-complete.log` |
| NVIDIA via LiteLLM real | **1/1 aprovado**, 5,4 s; geração e compositor, capacidade nominal identificada | `debt25-real-2.log`, `debt25-real.png` |
| Ollama real | Metadados: **4.096**, respeitando `num_ctx`; inferência não executada | `debt25-ollama-real-metadata.json` |
| Build | **Aprovado, exit 0**, Vite 3.098 módulos em 37,75 s e compilação PTY existente | `debt25-build.log` |
| Contrato de asserções E2E | **6/6 aprovados**, após a última mudança no spec | `debt25-e2e-contract-final.log` |

Os seis novos cenários DEBT-25 fazem parte dos 21 integrados: não somar as repetições como cenários distintos. As falhas conhecidas continuam identificadas; a suíte global **não está totalmente verde**. Nenhum ENOSPC ocorreu nesta rodada; C: tinha aproximadamente **12,13 GiB livres** na conferência posterior à regressão. A falha histórica de fixture de 2 GiB continua registrada abaixo, sem atribuí-la a uma falha atual. Perfis e fontes de teste foram preservados fora do checkout; dados reais não foram corrompidos, apagados ou usados para simular recuperação.

O build conserva os avisos existentes de CSS/chunks grandes e a desativação deliberada da boundary nativa F2; nenhum foi removido para fabricar aprovação. O servidor descartável 5205 foi encerrado com identidade do processo conferida. Aplicação principal 5174, gateway 4000 e Ollama 11434 retornaram HTTP 200; configurações pessoais preservadas.

---

# Revisão integrada de memória — D196 (11/11/2026)

Base reproduzível de partida `2ac978d`, branch `arena`, Node 26.13.0 fixado pelo projeto, Windows. Código, decisões e evidências desta seção substituem a exclusividade manual dos contratos anteriores, sem apagar os resultados históricos. Logs e capturas ficam fora do repositório em `C:/Users/Usuario/Desktop/arena/arena-operacional`. Aceites humanos M1–M8 pendentes.

## Rastreabilidade e cobertura

| Módulo | Evolução e contrato | Provas reproduzíveis |
|---|---|---|
| M1 | Usage pedido em streaming compatível, fallback só após recusa explícita; contagem real prevalece, estimativa em faixa do corpo nativo completo; reserva enviada e janela conhecida separadas | `usoContexto.test.ts`, `ChatInput.test.tsx`, `agir/__tests__/vizinho.test.ts`, `conversa/__tests__/conversar.test.ts`, `m1_contexto.spec.ts`, `memoria_google_real.spec.ts` |
| M2 | Mesma projeção segura no disco e recovery; IDs de cartões locais, eventos rastreáveis por hash; nenhuma restauração de grants/bytes transitórios | `index.test.ts`, `transcripts.test.ts`, `SessionPersistenceNotice.test.tsx`, `m2_privacidade.spec.ts` |
| M3 | Automática antes de chamada/entre iterações, manual preservada, fonte íntegra, dois turnos recentes, checkpoint CAS/cancelamento | `memoriaAutomatica.test.ts`, `compactacaoIntegrada.test.ts`, testes existentes checkpoint/compactação, `m3_checkpoint.spec.ts`, `memoria_automatica.spec.ts` |
| M4 | Busca literal reutilizada, sem índice paralelo, navegação na fonte anterior ao resumo | Testes existentes de busca e `m3_checkpoint.spec.ts` |
| M5 | Seleção lexical limitada de revisões confirmadas vigentes, mesma chave NFC, sem escrita automática | Testes existentes memória/SQLite/rotas, `memoriaAutomatica.test.ts`, `m5_memoria_projeto.spec.ts`, `memoria_automatica.spec.ts` |
| M6 | Recuperação nativa sem slash no mesmo chat, ações buscar/ler/projeto limitadas; modo manual isolado preservado | `agir/__tests__/rotas.test.ts`, testes existentes de recuperação, `m6_recuperacao.spec.ts`, `memoria_automatica.spec.ts` |
| M7 | Recuperação de limite repete apenas modelo uma vez; efeitos repetidos bloqueados e novas mutações após efeito exigem aprovação individual; planejamento sem ferramentas preservado | `memoria_automatica.spec.ts`, `m7_retomada.spec.ts`, `m7_restart.spec.ts`, testes existentes de retomada |
| M8 | Corrupção, limites, concorrência, migração e armazenamento mantidos; revisão do programa integrado | Suíte Vitest completa e Playwright acima, comparados nominalmente com a linha de base |

O cenário automático exercita falha de resumo com recuperação manual, múltiplas compactações na mesma conversa, reinício da página, duas conversas simultâneas, isolamento de chats/projetos, consulta histórica sem comando e bloqueio de escrita em Perguntar. Após criar um arquivo uma vez, um 413 dispara compactação e repetição exclusiva da chamada ao modelo; nova proposta equivalente não repete a escrita. Outra mutação, mesmo em `allow-all`, requer aprovação individual nova e é negada no teste. O cenário M7 de processo mata e reabre somente o Vite descartável e verifica ausência de replay.

Os testes de transporte verificam quatro protocolos, EOF parcial, limites de saída e términos anormais (`content_filter`, `refusal`, `SAFETY`, `abort`). O checkpoint não é publicado nesses casos. Os testes do orquestrador verificam CAS negativo, falha do modelo, cancelamento inclusive durante espera de publicação, deduplicação concorrente, checkpoint de escopo/chat incompatível e preservação da cauda ativa. Os testes existentes de persistência exercitam falhas de publicação, snapshots concorrentes, corrupção e migração em perfis isolados.

## Prova com modelo real

O proprietário informou Google no LiteLLM já iniciado. Metadados permitidos de `2config.yaml` confirmaram alias `meu-pool` encaminhado a `gemini/gemini-2.5-flash`; nenhuma credencial foi copiada para os testes, logs ou repositório. Foi usado perfil separado na porta 5204 apontando ao gateway local existente 4000 com credencial sintética. Configuração pessoal, processo LiteLLM e aplicação principal 5174 preservados. A prova utilizou dados sintéticos, saída limitada e nenhuma ferramenta de comando/arquivo.

`memory-google-real-3.log`: **1/1 aprovado, 8,6 s**. Seis turnos longos sintéticos, decisão inicial TOPÁZIO, compactação automática em dois lotes, resposta correta, evento `context_usage` com origem `provedor`, compositor exibindo **3.444 tokens de contexto**, reserva de 1.024 e janela desconhecida; F5 restaurou checkpoint e limpou somente a medição efêmera. Captura: `memory-google-real-final.png`, no operacional externo. Isso comprova este fluxo Google/LiteLLM; não comprova todos os modelos, todos os limites ou qualidade semântica universal.

As duas tentativas anteriores foram **falhas reais**, preservadas nos logs `memory-google-real.log` e `memory-google-real-2.log`: resumo parcial foi detectado, exigindo validação estrita de conclusão e limitação do raciocínio exclusivamente na sumarização. O código instalado do LiteLLM em `llms/vertex_ai/gemini/vertex_and_google_ai_studio_gemini.py` mapeia `reasoning_effort:none` para orçamento zero de pensamento; provedores que recusam explicitamente a opção têm fallback limitado. Não houve troca da configuração do usuário nem nova chamada NVIDIA. Google nativo, Anthropic, Ollama local/cloud e Nemotron não foram novamente testados com inferência real nesta rodada; seus tradutores são cobertos deterministicamente. O teste real opcional Ollama permanece skip identificado.

## Revisão independente

O agente separado `revisao_memoria` confrontou o diff com contratos, sem editar código nem executar APIs. Encontrou e reavaliou: variantes de efeito após retry (agora aprovação individual obrigatória), chave NFC, cancelamento dentro da fila/CAS, estado manual após falha automática e términos anormais de resumo. A segunda leitura não encontrou problema concreto remanescente nesses ajustes. Isso é revisão independente de código; os resultados de execução abaixo pertencem ao executor principal e não são apresentados como auditoria independente dos testes.

## Limites e reprodução

Contrato quantitativo em D196. Não há tokenizador universal, janela inferida pelo alias, recuperação entre projetos, indexação semântica ou garantia de que o modelo consultará toda informação pertinente. A fonte original continua disponível. Histórico maior que os limites de leitura/compactação ou cauda atual impossível de reduzir resulta em erro explícito, sem retry infinito ou exclusão de dados. A detecção de credenciais cobre formatos reconhecíveis, não classifica qualquer segredo arbitrário em texto livre. A execução permanece de um escritor por perfil; múltiplas abas e chats são suportados, múltiplos servidores escritores não foram aprovados.

Reproduzir unitários/regressão com `iniciar.cmd test --maxWorkers=3 --minWorkers=2`; checagem de tipos com `iniciar.cmd typecheck`; build com `iniciar.cmd build`. Playwright usa o CLI instalado no workspace e **servidor/perfil/workspace descartáveis**, nunca as pastas pessoais: definir `M1_E2E_BASE_URL`/`M1_E2E_WORKSPACE` e equivalentes M2/M3/M5/M6/M7, `MEMORY_E2E_BASE_URL`/`MEMORY_E2E_WORKSPACE`, executar os specs da matriz com `--workers=1`. `M7_CRASH_FIXTURE=1` habilita o servidor próprio de interrupção. Para prova real, usar o opt-in `MEMORY_REAL_*` documentado no próprio spec e teto de saída; não substituir configurações do perfil pessoal. Executar build, regressão e E2E separadamente evita saturação desta máquina.

Os 19 arquivos da investigação foram conferidos por SHA-256 antes/depois do movimento; nenhum conteúdo foi perdido. Depois foram atualizadas referências e o aviso histórico. Manifesto `memory-revision-archive.json` no operacional externo. Não existe mais dependência operacional da pasta antiga na raiz; estudos arquivados não são norma vigente.

## Resultados finais da rodada

Árvore técnica validada e versionada em **`3aeb912`**, mensagem `feat(memory): integrate automatic continuity and honest context usage`; os commits iniciais por M permanecem identificados no relatório histórico abaixo. Esta consolidação documental não altera o código testado. Perfil pessoal 5174 e gateway LiteLLM 4000 responderam HTTP 200 ao encerrar; servidores descartáveis 5202/5204 foram encerrados, sem desligar o serviço do usuário.

| Gate | Resultado verificado | Evidência externa |
|---|---|---|
| Typecheck | **aprovado, exit 0**, após as últimas alterações | `memory-revision-typecheck-final.log` |
| Regressão completa | **1.563 aprovados, 42 falhas preexistentes, 30 ignorados**; 173 arquivos, 130,54 s | `memory-revision-regression-final.log` |
| Comparação nominal de falhas | **42 × 42, zero diferenças** contra a entrega M8 | `memory-baseline-comparison.json`, base `m8-regression-final.log` |
| Playwright integrado M1–M8 | **13 aprovados, 1 ignorado** (inferência Ollama opcional), 1,1 min | `memory-integrated-e2e-final.log` |
| Playwright automações + limites | **7/7**, 29,2 s; inclui duas provas adicionais de 413 repetido/500 sem retry genérico | `memory-auto-final.log` |
| Inferência Google/LiteLLM | **1/1**, 8,6 s, sem simulação da resposta | `memory-google-real-3.log`, captura indicada acima |
| Build | **aprovado, exit 0**; Vite 3.097 módulos, 2 min 14 s nesta máquina | `memory-revision-build.log` |

Os cinco cenários automáticos presentes na bateria integrada são repetidos no conjunto de sete; não somar como testes distintos. São **15 cenários determinísticos únicos de navegador aprovados**, mais **uma prova real Google**. As falhas de iterações anteriores foram investigadas: asserções antigas sobre contrato exclusivamente manual e eventos de uso, exposição do ID de cartão, seletor que confundia medição e status, e timeouts durante saturação por build simultâneo. Corrigidos contratos/testes/projeção conforme o caso; a repetição final ocorreu sem build concorrente e aprovou todos os cenários aplicáveis. Logs anteriores permanecem no operacional, sem apagar falhas para fabricar aprovação.

O build conserva avisos existentes de CSS, tamanho de chunks e a desativação deliberada da boundary nativa F2; não foram contornados ou tratados como funcionalidade aprovada. As 42 falhas globais são identificadas no JSON de comparação e nos registros anteriores: fixtures POSIX/Windows, caminhos, Git/CRLF, fronteiras e stubs existentes. A suíte global **não está totalmente verde**. A fixture de 2 GiB voltou a passar; não houve ENOSPC nesta rodada e C: tinha **15,52 GiB livres** na conferência final de testes. Nenhum teste de corrupção ou recuperação alterou dados reais.

---

# Investigação do indicador após parecer externo (11/11/2026)

> Investigação inicial preservada. A revisão D196 abaixo sucede este diagnóstico: a comparação de Auto não foi removida, e agora existe prova real do caminho completo Google → LiteLLM → Agir → compositor. A ausência de usage nos testes antigos não demonstrava ausência universal no gateway.

O parecer recebido propõe alterar somente `IndicadorContexto` por suposta comparação de IDs indefinidos em Auto. A condição real e a citada no próprio parecer são protegidas por `selecao.tipo === 'explicita'`; Auto não entra nessa comparação. A alteração sugerida eliminaria a checagem de `modelId` em seleções explícitas, contrariando a SPEC M1 de ocultar medição de outro par. Não foi aplicada uma correção sem reprodução do defeito.

Repetição do arquivo `ChatInput.test.tsx`: **30/30** aprovados. Inclui Auto com medição, janela desconhecida, percentual com janela configurada e ocultação ao mudar de modelo. Playwright `m1_contexto.spec.ts --grep 'mede a resposta no navegador'`: **1/1**, com provedor HTTP simulado e perfil novo descartável. Validou Auto, 90%, tooltip com tokens, isolamento, recarga, uso ausente e 413. Logs `m1-indicador-investigacao.log` e `m1-indicador-e2e.log` no operacional externo. Nenhum arquivo de código foi alterado. A imagem isolada não comprova recebimento de `context_usage` no turno exibido; recarga deliberadamente limpa a medição efêmera. Falta capturar um turno novo do cenário real para atribuir a causa específica do estado mostrado.

O parecer também desloca a numeração: eventos estruturados pertencem a M2; compactação M3; busca M4; memória de projeto M5; recuperação M6; reconstrução operacional M7; hardening/validação M8. A numeração canônica e os aceites humanos pendentes foram preservados.

---

# Incidente — timeout do pool real após a entrega M8 (11/11/2026)

**Revisão da pesquisa externa e nova prova.** O relato [NemoClaw sobre o incidente Nemotron de junho](https://github.com/NVIDIA/NemoClaw/issues/5844) existe, mas registra recuperação em 29/06 e fechamento em 03/07. Não comprova falha contínua até novembro. A retirada do DeepSeek está corroborada pelo [registro NVIDIA de catálogo legado](https://github.com/NVIDIA/NemoClaw/issues/9611). O [contrato oficial do Nemotron](https://docs.api.nvidia.com/nim/reference/nvidia-nemotron-3-ultra-550b-a55b) documenta a opção de raciocínio e parâmetros específicos para ferramentas. Não se deve aplicar automaticamente ao Agir a configuração simplificada de um teste sem ferramentas.

No novo teste direto, a mesma credencial recebeu 200 do Nemotron em **10,42 s**, mas sem conteúdo final com orçamento de 8 tokens. Outra requisição sem ferramentas, com **64 tokens e `chat_template_kwargs.enable_thinking=false`**, recebeu 200 com conteúdo, encerramento `stop` e sem campo de raciocínio em **17,14 s**. As duas variáveis foram alteradas; o ensaio não atribui causalidade exclusiva ao raciocínio ou ao orçamento. O controle Llama sugerido pela pesquisa não constava do catálogo atual e não foi chamado. Um controle Granite listado retornou 404 em 0,56 s, portanto não foi usado como prova de inferência funcional. A variabilidade invalida a conclusão de indisponibilidade total permanente, sem explicar os timeouts anteriores ou provar o fluxo completo via LiteLLM/Agir. Configuração, modelo selecionado e credenciais pessoais não foram alterados.

O proprietário reportou o chat sem resposta, com timeout de 60 s. Diagnóstico sem escrever na configuração pessoal: GET `/models` do LiteLLM respondeu 200 tanto em `0.0.0.0:4000` quanto em `127.0.0.1:4000`. O destino com endereço curinga não foi a causa comprovada. A configuração local mapeia as quatro entradas de `meu-pool` para `openai/nvidia/nemotron-3-ultra-550b-a55b` em `integrate.api.nvidia.com`.

Chamadas diretas fora do Agent Window, com pergunta sintética curta, streaming e saída limitada a 16 tokens, atingiram 20 s, 65 s e finalmente **130,017 s sem receber cabeçalhos**, inclusive usando loopback explícito. Uma chamada direta à inferência NVIDIA atingiu read timeout de 20,469 s. O catálogo NVIDIA respondeu 200 em 546 ms e incluiu o modelo Nemotron configurado. A alternativa `deepseek-ai/deepseek-v4-pro` encontrada no arquivo retornou **410** na inferência e não constava no catálogo atual. Ollama local não respondeu à consulta de disponibilidade.

Isso reproduz a indisponibilidade da geração sem passar pelo histórico, ferramentas, interface ou parser SSE do produto. Não determina se a NVIDIA está em fila, com falha específica do modelo ou com outra limitação interna; nenhum corpo privado ou credencial foi impresso. O HTTP 200 mostrado nos logs do proxy não prova recebimento de uma resposta válida pelo cliente. Não há correção de código demonstrada nesta investigação, e aumentar o timeout não foi tratado como solução. Os testes anteriores com IA real continuam datados; a prova funcional com o pool atual permanece pendente. Nenhuma configuração de pool, credencial ou modelo do usuário foi alterada.

---

# M8 — validação integrada e revisão dos contratos (11/11/2026)

Base de entrada `a2dc8af`. A revisão abaixo confronta contratos e testes depois da implementação; é autorrevisão técnica, sem alegação de auditoria independente.

**Resultado técnico consolidado.** M1–M8 integradas e tecnicamente validadas nos contratos e limites registrados. **85/85** testes focados de memória em 13 arquivos, log `m8-memory-final.log`. Regressão completa **1.543 aprovações, 42 falhas preexistentes e 30 ignorados**, em 159,70 s, log `m8-regression-final.log`. Comparação nominal com M7: **42 contra 42, zero diferenças**, em `m8-baseline-comparison.json`. A migração adicional, criada após a coleta dessa suíte, passou separadamente e está incluída nos 85 focados. Não se apresenta a suíte global como inteiramente verde.

| Fatia | Commits locais identificáveis | Decisão |
|---|---|---|
| M1 | `30f7e61`, `0289b3e` — compositor e medição do contexto reportado | SPEC M1 em 06 |
| M2 | `b440c3d`, `8c6ec49` — projeção segura e transcript estruturado | D188–D189 |
| M3 | `4cf177d` — compactação manual e checkpoint durável | D190 |
| M4 | `48b4b80` — busca lexical na fonte do chat ativo | D191 |
| M5 | `233d2cb` — memórias confirmadas e revisadas por projeto | D192 |
| M6 | `d7067ef` — recuperação explícita com referências | D193 |
| M7 | `a2dc8af` — revisão operacional sem repetir efeitos | D194 |
| M8 | `fix(memory): harden durable metadata and validate integrated flows` — commit desta entrega | D195 |

As evidências operacionais ficam em `C:/Users/Usuario/Desktop/arena/arena-operacional`, fora do repositório. A reprodução usa o Node fixado pelo inicializador e perfis descartáveis. Para a bateria integrada, executar os specs `m1_contexto`, `m2_privacidade`, `m3_checkpoint`, `m5_memoria_projeto`, `m6_recuperacao`, `m7_retomada` e `m7_restart` com Playwright `--workers=1`. Definir `M{1,2,3,5,6,7}_E2E_BASE_URL`/`_WORKSPACE`, o segundo leitor por `M2_E2E_RESTART_BASE_URL` e `M7_CRASH_FIXTURE=1`. Os servidores precisam usar o mesmo perfil descartável autorizado; nunca apontar estas fixtures para 5174 ou para o workspace pessoal.

O monitoramento de armazenamento encerrou com **11,27 GiB livres em C:**. Não houve ENOSPC nesta bateria. A ocorrência anterior da fixture de 2 GiB permanece no registro M1; o cenário voltou a passar na regressão atual. O aplicativo pessoal respondeu HTTP 200 em 5174, sem alteração de suas credenciais pelo teste.

| Contrato | Evidência reproduzível |
|---|---|
| M1: uso reportado, ausência, limite desconhecido e 413 | `m1_contexto.spec.ts`, normalizadores e testes da Casa Agir/Conversa; a integração final não habilitou o teste opcional Ollama |
| M2: nenhuma saída/argumento bruto de ferramenta, anexo ou extensão em store | `index.test.ts` e `SessionPersistenceNotice.test.tsx` com canários em JSONL, catálogo e localStorage; `m2_privacidade.spec.ts` em dois processos leitores |
| M3: fonte preservada, falha, concorrência e checkpoint inválido | `checkpoint.test.ts`, `database.test.ts` e `m3_checkpoint.spec.ts`; a mesma jornada cobre a navegação M4 até texto anterior ao resumo |
| M4/M6: isolamento, limites, IDs e conteúdo não confiável | `buscaTranscript.test.ts`, `recuperarHistorico.test.ts`, teste de opt-in da rota e `m6_recuperacao.spec.ts`, que bloqueia tentativa de escrita |
| M5: autorização específica, versões, projeto, exportação e expurgo | `database.test.ts`, `index.test.ts` e `m5_memoria_projeto.spec.ts`, incluindo fonte excluída e falha de gravação |
| M7: estados incertos, ambiente alterado e autorizações expiradas | `retomadaOperacional.test.ts`, `m7_retomada.spec.ts` e `m7_restart.spec.ts`; kill real do processo descartável durante um turno após escrita registrada |
| M8: dados legados, corrupção, tamanho e concorrência | `databaseMigration.test.ts`, `transcripts.test.ts`, `index.test.ts` e `memoriaVolume.test.ts`; schema anterior, canários estruturais, 413 e comparação da fonte antes/depois |

O modelo de ameaça usa as portas locais existentes para autorização HTTP e a prefeitura para escopo. Caminhos são resolvidos pelo território existente. Busca/recuperação fixam chat no servidor e não usam índice independente. Memória confirmada não é carregada automaticamente. Dados históricos são apresentados como fonte, com limites e ferramentas de efeito bloqueadas na recuperação e na retomada. O teste adversarial inclui provedor emitindo escrita mesmo assim. As evidências não equivalem a um teste de penetração geral do produto.

**Benchmark.** `M8_BENCHMARK=1 iniciar.cmd test src/server/session-persistence/__tests__/memoriaVolume.test.ts --maxWorkers=1 --minWorkers=1`: 10.000 mensagens, 6.346.199 bytes. Três amostras: gravação **36,19 / 17,50 / 18,68 ms**, leitura **27,33 / 22,87 / 26,51 ms**, busca **1,32 / 0,62 / 1,19 ms**. Validados IDs, contagem integral, outro chat vazio, teto de leitura e sinalização de busca parcial acima de dois milhões de caracteres. A busca mede esse limite, não a varredura integral dos 6,3 MB. Custo externo zero. D195 mantém o writer por esses dados; log `m8-benchmark.log`.

**Integração.** Playwright final **8 aprovados, 1 ignorado opcional**, em 1,2 minuto, log `m8-integrated-final.log`. A primeira rodada revelou dependência do teste M2 da ordem dos workspaces: a lista limita pastas visíveis e o segundo processo selecionava outra pasta. A API continha a sessão. O teste passou a usar a busca pública de sessões e repetiu todas as verificações de privacidade e pares nativos. Nenhuma regra do produto foi reduzida.

**Migração.** O teste separado recriou somente um catálogo descartável anterior às memórias, preservou sessão/contagem, aceitou worktree nulo após upgrade e comprovou cascade do checkpoint. **1/1**, log `m8-migration.log`. Não tocou dados pessoais. Typecheck final e build completos aprovados, logs `m8-typecheck-final.log` e `m8-build.log`. Build manteve os avisos existentes de CSS/chunks e da fronteira nativa F2 desabilitada por contenção; nenhuma dessas superfícies foi alterada.

**Provas reais.** M1 tem o Ollama local registrado na própria seção; M3 validou resumo e recuperação sintética com duas chamadas LiteLLM; M6 validou uma consulta de histórico com teto de duas chamadas. As provas reais não foram repetidas desnecessariamente na M8. Protocolos restantes foram exercitados com respostas simuladas; não se presume execução real adicional nem paridade de qualidade entre modelos.

**Limites.** Windows nesta rodada; Debian não executado. Não há busca entre chats, injeção automática de memória, compactação automática, reexecução automática de tarefa interrompida ou suporte de escrita simultânea por dois servidores no mesmo perfil. Aprovações antigas expiram; a retomada só planeja sem ferramentas. Retenção e stores legados seguem D195. Formatos reconhecíveis de segredo são filtrados onde especificado, sem promessa de detectar informação arbitrária em conversa livre. O aceite humano de todas as M permanece pendente.

---

# M7 — revisão operacional e interrupção (11/11/2026)

Regressão final estável: **1.536 aprovações, 42 falhas preexistentes e 30 ignorados**, em 154,85 s. Comparação nominal com M6 sem falha nova. Log `m7-regression-stable.log` no operacional externo.

Typecheck aprovado. Vitest focado **47/47**. Os testes exercitaram efeitos incertos, aprovação pendente, negação, divergências de pasta/Git, isolamento, pausa viva e referência de leitura alterada. Playwright **2/2**. Um spec encerrou à força um Vite descartável depois da escrita e durante o pedido seguinte, reiniciou o processo e conferiu recibo, ausência de chamadas espontâneas e arquivo intacto. Uma aprovação antiga foi recusada. O segundo spec simulou recibos sem encerramento, bloqueou resultado incerto e confirmou que o planejamento novo rejeita uma tentativa de escrita emitida pelo provedor.

A navegação encontrou uma colisão de chaves entre controles do cabeçalho, corrigida antes da repetição aprovada. A primeira tentativa de recarga do processo colidiu com a reconexão do Vite. A prova final reabre a página depois do reinício. Logs `m7-focused-complete.log`, `m7-typecheck-complete.log` e `m7-e2e-complete.log`. Para o spec de processo, executar `M7_CRASH_FIXTURE=1`. A continuação operacional usa novo planejamento sem ferramentas. Ações posteriores exigem uma tarefa nova e as regras de autorização vigentes.

---

# M6 — recuperação explícita e escopo (10/11/2026)

Vitest focado **30/30** e autorização direta **1/1**. Exercitados ausência, referência de outro chat, credencial sintética e vizinhança limitada. A rota recusou uma chamada de histórico iniciada pelo modelo sem consentimento do usuário. O Playwright confirmou consulta e leitura de fonte no chat ativo, ausência de um canário de outro chat, bloqueio de criação de arquivo e trilha de IDs sem duplicar trechos. Logs `m6-focused.log`, `m6-authorization.log` e `m6-e2e-final.log`.

Um turno real pelo LiteLLM em perfil descartável, com teto de duas chamadas, consultou uma vez, recuperou a etiqueta sintética ausente do prompt inicial e citou o ID correto. A recuperação terminou normalmente. O uso de tokens depende de o endpoint retornar contagens na resposta.

Typecheck aprovado. Regressão completa **1.531 aprovações, 42 falhas preexistentes e 30 ignorados**, com comparação nominal sem nova falha contra M5. O teste adicional de autorização executado separadamente também passou. Logs `m6-typecheck-final.log` e `m6-regression.log`. O aceite humano continua pendente.

---

# M5 — memória confirmada de projeto (10/11/2026)

Typecheck aprovado. Vitest focado **19/19** e repetição de armazenamento **4/4**. A falha de gravação injetada preservou a revisão anterior. Os testes conferiram proveniência, versão desatualizada, isolamento e expurgo. Playwright **1/1** com pastas e sessões descartáveis. Confirmou rejeição de credencial sintética, compartilhamento na mesma pasta, isolamento de outra pasta, revisão, origem indisponível após exclusão da sessão fonte, exportação e exclusão das revisões. O teste encerra o navegador da sessão fonte antes da exclusão para evitar o flush de um snapshot antigo.

A regressão completa teve **1.529 aprovações, 42 falhas preexistentes e 30 ignorados**. Comparação nominal com M4 sem nova falha. Sem chamadas a provedor. Logs `m5-focused.log`, `m5-storage.log`, `m5-e2e-stable.log`, `m5-typecheck-stable.log` e `m5-regression.log`.

---

# M4 — busca na fonte do chat (10/11/2026)

Vitest focado **18/18**, com correspondência literal, acentos, pontuação, sequência por chat, exclusão, escopo inexistente, limites de consulta e exclusão de campos de anexos e ferramentas. O Playwright passou no cenário integrado M3–M4 após repetir o spec com os arquivos estáveis. A busca encontrou um trecho anterior à compactação e moveu o foco para a mensagem original. Não houve chamada adicional a provedor para pesquisar. Logs em `m4-focused.log` e `m4-e2e-final.log`.

Typecheck aprovado. A regressão completa teve **1.528 aprovações, 42 falhas e 30 ignorados**. Comparação nominal com M3 confirmou as mesmas 42 falhas preexistentes e nenhuma nova. A fixture de 2 GiB passou. Logs em `m4-typecheck.log` e `m4-regression.log`. A varredura foi validada com fixtures sintéticas de limite. Não foi executado benchmark sobre históricos reais.

---

# M3 — checkpoint e continuidade (10/11/2026)

Vitest focado **50/50**. Foram exercitados a fronteira e a cauda, alterações do prefixo, escopos distintos, corrupção, exclusão derivada, chamada pendente e falha de escrita injetada no SQLite descartável. O checkpoint anterior sobreviveu à falha. O typecheck passou.

O fluxo real usou uma sessão sintética e o backend isolado com `openai-compat / meu-pool` via LiteLLM. A compactação respondeu HTTP 200. A chamada subsequente marcou o checkpoint como aplicado e recuperou a decisão de cor registrada apenas no prefixo resumido. Foram duas chamadas curtas autorizadas. A prova determinística mede a redução pelo comprimento do payload serializado e confere a cauda original. O tamanho em caracteres não é apresentado como tokens.

O Playwright aprovou compactação, F5, recompactação com delta, concorrência sem segunda chamada e fallback visível quando o prefixo muda. Uma resposta vazia preservou o checkpoint anterior. A espera do teste foi corrigida para aguardar a resposta gravada na sessão exata. Log final `m3-e2e-adverso.log`. A regressão final teve **1.524 aprovações, 42 falhas preexistentes e 30 ignorados**. Comparação nominal com M2 sem nova falha. Log `m3-regression-stable.log`. Compactação por limiar e retry automático foram excluídos da primeira estratégia D190. O aceite humano continua pendente.

---

# M2 — verificação da base (10/11/2026)

Base `0289b3e`. Passaram **39/39** testes de persistência de sessões, publicação de JSONL e composição de contexto. Log em `../arena-operacional/m2-base-persistencia.log`. Isso valida o reaproveitamento da base, não os critérios ainda não implementados da M2.

A comparação nominal entre os logs da auditoria Windows e da M1 confirmou **42 falhas em comum**. A falha extra de espaço em disco da M1 continua separada e passou na repetição isolada. A unidade C tinha aproximadamente 15,2 GiB livres na abertura desta etapa.

Uma chamada curta autorizada pelo backend do Agent Window retornou **OK** e terminou com o alvo efetivo `openai-compat / meu-pool` no LiteLLM. Esse endpoint não enviou contagens de tokens no stream da chamada. A prova cobre conectividade e geração de texto no gateway.

Após aplicar D188, o Vitest focado passou **48/48**, incluindo gravação HTTP, recuperação local, publicação atômica e rejeição de JSONL inválido sem ecoar seu conteúdo. O contrato de asserções E2E passou **6/6**. O Playwright passou **1/1** no servidor descartável da porta 5202, com preservação da conversa e do cartão após F5, sem o conteúdo transitório. O typecheck passou. Logs em `../arena-operacional/m2-privacy-final.log`, `m2-e2e.log`, `m2-e2e-contract.log` e `m2-typecheck-final.log`.

A regressão final do corte registrou **1.512 aprovações, 42 falhas e 30 ignorados**. As 42 falhas coincidem nominalmente com a linha de base classificada da M1. O caso extra de espaço em disco da M1 passou nesta rodada. A primeira execução da regressão carregou uma versão anterior do parser junto com o teste novo. A repetição foi executada com os arquivos estáveis e aprovou o caso. Log final em `../arena-operacional/m2-privacy-regression-final.log`. Essa validação cobre a projeção segura dos snapshots, enquanto a M2 permanece em implementação.

### M2 — eventos e reconstrução

O typecheck passou. O Playwright passou **2/2** com dois processos Vite em perfil e workspace descartáveis. O primeiro executou uma leitura real da fixture e gravou uma sequência de seis eventos. A segunda chamada, em outro processo com o mesmo perfil, restaurou o par de ferramenta e reportou fonte híbrida. O teste verificou o JSONL e o corpo do provedor. Os bytes lidos e o ID fornecido pelo provedor não foram persistidos. Nenhuma ferramenta antiga foi executada de novo. Reproduzir com `M2_E2E_BASE_URL`, `M2_E2E_RESTART_BASE_URL` e `M2_E2E_WORKSPACE`. Log `m2-events-e2e-restart.log`.

Os testes da prefeitura exercitam o tradutor existente nos quatro protocolos, ordenação com timestamps iguais, isolamento entre chats e pastas, par incompleto, cancelamento, referência e ciclo inválido de continuação. Os testes de rota registram a negação de aprovação e simulam falha de gravação antes da confirmação de conclusão. A prova ponta a ponta usa um provedor simulado. A reconstrução da M2 é determinística, enquanto qualidade de resumo e continuidade semântica com modelo real ficam nas validações pertinentes de M3 e das fatias seguintes.

A regressão final registrou **1.520 aprovações, 42 falhas e 30 ignorados**. As 42 falhas coincidem nominalmente com a linha de base do primeiro corte da M2 e da M1. A fixture de disco de 2 GiB passou. Log `m2-events-regression-final.log`. A validação de leitura em outro processo comprova reabertura a partir do disco. Não comprova a retomada segura de um processo que caiu durante um efeito externo, que pertence à M7.

---

# M1 — evidências de medição e orçamento (10/11/2026)

Windows 11, Node 26.13.0 e Chromium Playwright. Os testes usaram perfil, workspace e cadastro de provedores descartáveis. O Vitest focado passou **89/89** em seis arquivos, incluindo a regra de asserções da suíte E2E. O Playwright passou **2/2** em duas rodadas. O typecheck e o build dos workspaces passaram. O build conserva os avisos do adaptador nativo F2, do CSS e do terminal.

| Requisito | Prova |
|---|---|
| Contagem reportada por protocolo e ausência honesta | `usoContexto.test.ts` cobre Anthropic com cache, Gemini com raciocínio, Ollama com zero e campos inválidos. `conversar.test.ts` e `vizinho.test.ts` verificam o frame final OpenAI sem texto e os metadados do evento. A integração Anthropic compara a reserva ao `max_tokens` do pedido. |
| Janela específica, troca de modelo e alertas | `chatAlvo.test.ts` grava e relê a configuração e rejeita o valor antigo sem vínculo. `usoContexto.test.ts` cobre as fronteiras 74/75 e 89/90, inclusive acima de 100%. `ChatInput.test.tsx` verifica janela ausente, troca de par, entrada, saída, reserva e orçamento. |
| Histórico, instruções e ferramentas | `vizinho.test.ts` usa HTTP local e o loop real de Agir. Confere as mensagens, instruções e schemas enviados, o resultado de ferramenta no segundo pedido e medições de 740 e 920 tokens com identificadores distintos. |
| Navegação, ausência de uso, recusa e recarga | `m1_contexto.spec.ts` atravessa o compositor e o backend. Valida 90%, isolamento entre sessões, recuperação do transcript após reload, rascunho longo sem contagem fabricada, resposta sem uso e HTTP 413. |
| Modelo real | O mesmo spec recebe contagens positivas de entrada e saída de `hermes3:3b` via Ollama local em modo Agir, com janela desconhecida. A chamada não depende de crédito nem de credencial. |

A revisão independente verificou a SPEC contra o diff e executou 12 verificações do normalizador. Os pontos levantados sobre raciocínio do Gemini e normalização do nome do modelo têm correção e cobertura no conjunto focado. A suíte de rota mantém as expectativas de ordem e aprovações com o novo evento.

A regressão completa no Windows registrou **1.508 aprovações, 43 falhas e 30 ignorados**. A comparação por nome confirmou 42 falhas da auditoria anterior, incluindo contratos de CSS e fronteiras, mocks do Monaco e cenários POSIX. Os dois casos já corrigidos da Fatia 07 passaram. A falha adicional ocorreu na fixture de exclusão ao reservar um arquivo de 2 GiB (`ENOSPC`), acompanhada de timeout de hook. O arquivo inteiro passou **21/21** na repetição isolada e também passou na primeira execução completa. Os quatro casos de rota revalidados à parte passaram **4/4**. A falha intermediária do verificador E2E foi corrigida ao mover os testes para o bloco esperado pelo repositório.

OpenAI, Anthropic e Gemini foram verificados em testes controlados. Serviços reais desses três protocolos e a execução em Linux headless ficaram fora desta rodada. O teste real do Ollama cobre resposta simples, não execução de ferramentas. O Playwright pode ser reproduzido com `M1_E2E_BASE_URL` e `M1_E2E_WORKSPACE` apontando para servidor e workspace descartáveis. `M1_E2E_OLLAMA` habilita a prova local com o modelo já instalado. Logs em `../arena-operacional/m1-*.log`. Aceite funcional em 08.

---

# M1 — primeiro corte do compositor (10/11/2026)

O Vitest passou os 29 testes de `ChatInput.test.tsx`, incluindo a proteção contra exibir porcentagem baseada no rascunho. O indicador mostra que o contexto ainda não foi medido. A medição pelo provedor e o orçamento por modelo têm critérios próprios em 06. Log em `../arena-operacional/m1-primeiro-corte-vitest.log`.

---

# Auditoria da branch arena em Windows (10/11/2026)

Base de produto `bf64d30`. O remoto `github/arena` apontava para a mesma revisão no início. `iniciar.cmd` subiu o aplicativo local em 5174 com HTTP 200. Build do workbench, compilação TypeScript e build do serviço PTY passaram. O build informou que o adaptador nativo F2 de exclusão permanece desativado pelo seu limite de contenção.

- Suíte Vitest completa antes do ajuste dos testes de navegação da Fatia 07. **1.492 aprovados, 44 falhas e 30 ignorados**, de 1.566 casos. As falhas incluem testes de comandos e caminhos POSIX, quebras de linha de worktree no Windows, contratos de CSS e fronteiras, mocks do Monaco e dois seletores de navegação antigos.
- Os dois testes da Fatia 07 voltaram a passar após usar o fluxo atual de escolha de pasta. A repetição dirigida passou **171/171** em sete arquivos e cobriu também Personalizações, habilidades, abas e o editor central. O placar da suíte completa acima corresponde à execução anterior ao ajuste.
- Playwright em perfil descartável na porta 5198. Personalizações abriu Habilidades, o formulário de criação e o catálogo de Ferramentas. O fluxo do editor abriu e salvou arquivo antes da primeira mensagem, preservou a sessão anterior, exibiu o Graph após merge externo e confirmou altura do diff e Alt+Z nos dois lados.
- Logs da rodada em `../arena-operacional/auditoria-2026-11-10-*.log`. Os resultados medem os cenários executados em Windows. A homologação declarada pelo proprietário fica em 08.

---

# Evidência — favicon nas guias (09/11/2026)

Typecheck e build Vite passaram. O Chromium via Playwright abriu a raiz e um endereço interno em duas guias. Em ambas, o favicon declarado no HTML de produção respondeu com HTTP 200 e tipo `image/png`, foi decodificado em 1254 × 1254 e coincidiu byte a byte com o PNG original. As cinco variantes foram copiadas com verificação de hash.

---

# Evidência — Explorer e Monaco antes da primeira mensagem (09/11/2026)

Playwright na 5198 com workspace descartável. De uma conversa existente com arquivo aberto, o teste abriu um chat novo com Explorer vazio, selecionou outra pasta, abriu, editou e salvou um arquivo no Monaco sem enviar mensagem. Verificou proteção do rascunho sujo e retorno à conversa e à pasta anteriores. Quatro testes dirigidos de landing e criação no primeiro envio passaram. Logs `explorer-rascunho.log` e `explorer-rascunho-vitest.log` em `revisao-lateral`.

---

# Evidência D185 — altura do diff (09/11/2026)

Em 1440 × 900, o diff do VS Code 1.135.0 ocupou os 786 px do host. No candidato, o Monaco passou de 356 px para 767,5 px e atingiu a borda inferior do grupo de edição. O Playwright conferiu o preenchimento após redimensionar a janela, a quebra nos dois lados e o retorno a um rascunho sem gravar no disco. Logs `altura-oficial.log`, `altura-antes.log`, `altura-final.log` e `altura-rascunho.log` em `revisao-lateral`.

---

# Evidência D185 — apresentação do Graph e diff (09/11/2026)

Na verificação do Alt+Z com o diff em 378 px, o Playwright confirmou duas colunas de 189 px. As linhas renderizadas passaram de 2 para 19 em cada coluna, e o segundo Alt+Z, acionado na coluna original, restaurou 2 em ambas. Prova em `revisao-lateral/wrap-duplo-final.log`.

O vídeo foi conferido por quadros e transcrição local. O Playwright verificou caminho aninhado acima do diff, mudança na quantidade de linhas renderizadas com Alt+Z, etiqueta de referência remota e foco no commit atual. Os atalhos do Graph executaram Push confirmado, Fetch e Pull em remoto HTTPS descartável. Typecheck e 33 testes dirigidos passaram. Logs da rodada em `revisao-lateral/1714-*.log`.

---

# Evidência D185 — interação com commits do Graph (09/11/2026)

O Playwright expandiu um merge com clique e um commit inicial com Enter, abriu os arquivos alterados no Monaco, confirmou o conteúdo histórico e recolheu o commit. Repositório descartável na 5198. Prova em `revisao-lateral/graph-clique.log`.

---

# Evidência D185 — revisão corretiva da barra lateral direita (09/11/2026)

Operacional externo em `revisao-lateral`. Capturas do workbench padrão do VS Code 1.135.0 (08d4889f9ec4a1685d257b9b95de036c8e1ce1e5) e do candidato em viewport de 1440 × 900, lateral de 289 px e tema escuro. `comparacao.html` reúne as capturas e os logs. Perfil do navegador e repositórios de teste descartáveis na 5198.

- A bateria dirigida Vitest em Windows teve 602 aprovados, 16 falhas e 13 ignorados. As mesmas 16 falhas aparecem na base `3a18790`, em cinco arquivos de teste. O recorte do duplo clique e persistência da divisória aprovou 3/3.
- Typecheck e build concluídos no Windows. O build mantém os avisos de tamanho de chunks, terminal e CSS da cadeia existente.
- Playwright cobriu Explorer, Search, atualização externa, diff, staging, commits, branches, conflito e abort, Graph de merge, divisórias, Split Editor e Personalizações. As operações remotas usaram Git HTTPS local. Logs no comparativo.

---

# Evidência D184 — barra lateral direita (09/11/2026)

Operacional externo em `lateral-direita-1.135`. VS Code 1.135.0 Microsoft assinado, tag correspondente a 08d4889f9ec4a1685d257b9b95de036c8e1ce1e5. Comparação em 1440 × 900, tema escuro, com largura de 296 px para as duas barras.

- Bateria dirigida ampliada: 578 aprovados, 7 falhas reproduzidas em 2adcbc7 e 13 ignorados. A repetição dirigida final foi 68/68, com sobreposição à bateria. Typecheck aprovado.
- Playwright em Chromium com processos e repositórios descartáveis no Windows. Roteiros em `browser-final.log`, `browser-explorer.log` e `browser-avancado.log`. Push, Fetch e Pull exercitados por HTTPS local.
- Compilação do backend e build Vite aprovados. Smoke do preview integrado com Git de servidor e rejeição de caminho externo, em `preview.log`.
- A validação executável em Debian e a suíte integral estão pendentes.

---

# Evidência D183 — Agents Window oficial 1.135.0 (09/11/2026)

Referência da rodada: tag 1.135.0, revisão 08d4889f9ec4a1685d257b9b95de036c8e1ce1e5. O ensaio usou binário Microsoft assinado em modo portátil e abriu a Agents Window pela opção de continuar sem login. O comparativo registrou capturas oficiais e do produto em 1440×900. A pasta local da referência portátil foi removida na limpeza da memória. Este registro preserva a revisão usada e o relato do ensaio.

- testes.json/log: 93 aprovados, 0 falhas, 13 ignorados, 4 arquivos (App, lateral, domínio de sessões e Personalizações).
- focal-final.json/log: 44/44 nos 3 arquivos do perímetro direto após os ajustes finais. São casos da bateria, não somar.
- typecheck-final.log: exit 0; lint.json: 0 erros/avisos nos arquivos TypeScript alterados.
- browser.json e browser-final.log: 10 cenários no Chromium/Windows em 5199. Busca/Esc, opções e persistência, ações de sessão/hover, sash lateral, oito atalhos, filtros e foco interno, rascunho e altura, resize, rolagem e tema claro.
- A validação usa a instalação portátil isolada e o perfil descartável. A suíte integral e a homologação humana estão fora destes placares.

---

# Evidência vigente — D182, pacote RF-A..G (08/11/2026)

Artefatos externos em ../arena-operacional/feedback-2026-11-08/spec-14-15. Fonte base 6407a25, Windows real, Node26.13.0/npm11.20.0 fixados, Chromium/Playwright1.63. Testes em 5199/fixtures próprias; perfil pessoal 5174 apenas disponibilidade HTTP. ZIP de especificação e imagens lidos como requisitos/referências; scripts incidentais do HTML não foram executados nem tratados como ordens. Não é necessário outro ZIP de código: clone autorizado existente foi conferido.

- baseline.mjs: antes do patch, zero modal de Personalizações e zero botão Voltar. Capturas antes-lateral/antes-personalizacoes preservadas.
- gate-final.json/log: 27 arquivos, 285 = 272 aprovados/0 falhas/13 ignorados preexistentes, 392,11s. Gate original preserva 267/5/13: ambiguidade de Voltar e seletor de sessões temporariamente ausente; corrigidos sem mudar os testes para ignorar o defeito.
- suplementar.json/log: história interna, ExplorerView e PersonalizacoesView, 38/38 após ajustes finais de foco e mensagem; não somar como casos inéditos. Focal anterior 47/47; Sidebar primeiro falhou por assert síncrono para foco solicitado via RAF, corrigido para esperar o efeito real sem aumentar timeout.
- regressao/resumo.json: 89 verificações em 13 roteiros; 11 novos de modal/histórico/Quick Open/Search e cinco de caminho/erro/troca/F5; 73 de regressão de editor/Browser/keyboard/Search/Explorer/Personalizações. Logs finais específicos relacionados no resumo, sem somar replays. Monaco confirmado com dimensões reais e grupos sucessivos; bytes/draft/dirty e decisões de fechamento continuam cobertos.
- Outline: filhos reais contam >0, recolhimento remove filhos e expandir restaura; aquecimento do provedor pode exceder 5s sob carga, roteiro espera até 20s. Timeline usa Git real da fixture, filtro remove/restaura eventos e tem mensagem de zero correspondências. Logs anteriores vermelhos preservados.
- typecheck-final.log EXIT 0; lint-final.log/json compara cada fonte alterado com 6407a25: 17 erros idênticos herdados no App, nenhum novo; quatro avisos. Perímetros antigos 20/21 não são comparações equivalentes.
- visual.log/medidas-visuais.json: modal 1054×586 em viewport 1351×807; em 520×807, modal contido e controles utilizáveis. Quick Open capturado na resolução exata do PNG 04. comparacao.html e imagens mostram referência/candidato lado a lado; diferenças de dados, fonte/ícones/branding e modos futuros indisponíveis são declaradas. Não é medição ±2px de toda a interface.

Linux headless não executado. Entrada absoluta/manual é independente do picker Windows e testes UI existentes cobrem POSIX, mas isso não equivale a executar Debian. Picker nativo não acionado no headless. Caminho relativo/inexistente/arquivo recusado sem perder workspace anterior; nenhuma ACL pessoal foi alterada para simular permissão negada. Multi-root não foi adicionado ao contrato de uma raiz por sessão; troca/F5 eliminam listagem anterior. Ctrl+W por CDP só comprova handler/contexto: reserva física pelo browser permanece, como documentado oficialmente em code.visualstudio.com/docs/remote/vscode-web. A integral histórica 1469/36/30 não foi repetida. Canceled nativo do Monaco segue nos logs, sem perda demonstrada. Não houve inferência IA, alteração de terminal/fs/server/permissões, push ou homologação.

Comandos: launcher platform/scripts/project.ps1 test [27 caminhos de gate-final.log] --maxWorkers=1 --minWorkers=1; typecheck pelo mesmo launcher, AGENTE_WINDOW_TEST_ROOT no operacional feedback/unitarios. Recuperação existente atualizada somente após commit, clone/HEAD/tree/fsck e extração/SHA256; hashes finais no LEIA-ME externo. Não criar backup redundante. Matriz completa no relatório operacional; E15-d física permanece reservada.

---

# Evidência vigente — D181, 08/11/2026

Diretório externo: ../arena-operacional/feedback-2026-11-08/revisao-1436. Testes no perfil descartável 5199; inspeção pessoal 5174 não automatizada. Runtime oficial fixado Node26.13.0/npm11.20.0, Playwright1.63 Chromium no Windows. Vídeo atual lido localmente em quadros e ASR local, sem transferir mídia. HTML fornecido consultado como referência visual, sem executar seus scripts externos.

- navegador.log/resultado.json: nove verificações de ocultação/rascunho/largura <=4px, revelar pelo Explorer, *.html aninhado, menu de caminhos, ações Search, Open Editors dirty real, arraste+F5 e Personalizações real.
- complementar.log/resultado.json: quatro verificações de Search Editor real/cópia/consulta independente/abrir arquivo, Outline e Timeline. Filtro de Timeline testado; não implica que todo repositório tenha histórico.
- editor-regressao.mjs.log/resultado.json: onze verificações anteriores de largura efetiva, cinco grupos, preservar texto, fechar/reabrir, F5, breadcrumbs, símbolos, caminhos especiais e preview.
- regressao/resumo.json: oito roteiros, 49 verificações, incluindo 24 de teclas. Total atual 73, sem somar repetições nem medições anteriores não repetidas. Ctrl+W automatizado só comprova handler do produto, não a combinação física reservada ao Chrome.
- gate.json/gate-final.log: 236 = 221 aprovados/2 falhas/13 ignorados em 22 arquivos. Timeout na exclusão da última sessão e falha posterior na landing vazia; reteste-integracao.json/log repete ambos juntos: 2 aprovados, sem mudar asserts/timeouts. Os 60 omitidos por -t não são skips novos da suíte. Reteste-timeout é outra repetição do mesmo caso, não teste inédito. Relatório guarda replay completo do App, se concluído, separadamente. Replay completo do App concluído: 49 aprovados, zero falhas, 13 ignorados preexistentes (62 casos), sem alterar timeout/asserts. Considerando o replay: 223 casos distintos aprovados e 13 ignorados, sem somar repetições.
- typecheck-final.log: EXIT 0. lint-final.json compara cada arquivo alterado à base 8276ac4: 20 erros idênticos herdados (App17/index3), zero novo, quatro avisos; não confundir com perímetro D180 de 21.

Falhas de harness preservadas: fluxo4 exigia placeholder visível, substituído pela exigência explícita D181 de invisibilidade; atalhos dependiam de fixture curta alterada por outro roteiro, agora semeada com linha longa, cursor posicionado explicitamente e texto conferido antes de formatar. Corrigida codificação da cópia do roteiro. Não se alterou produto para encobrir essas ocorrências. Canceled/Delayer nativo do Monaco continua em PAGEERRORS. Integral histórica 1469 pass/36 fail/30 skip não repetida. Sem execução de provedor IA, mudança em terminal/fs/server, push, homologação ou E15-d físico.

Comandos pelo launcher platform/scripts/project.ps1 test [22 caminhos no gate-final.log] --maxWorkers=1 --minWorkers=1; typecheck pelo mesmo launcher. AGENTE_WINDOW_TEST_ROOT no operacional feedback/unitarios. Recuperação existente somente é substituída após clone/HEAD/tree/fsck e extração SHA256, com mídias temporárias/perfis excluídos; hashes finais fora do repo.

---

# Medição vigente — complemento de atalhos em 08/11/2026

Atalhos integrados por autorização expressa do dono em 08/11/2026, código 5da7ffd. Typecheck EXIT 0; gate final 156 = 143 aprovados / 0 falhas / 13 ignorados, 16 arquivos. Três roteiros Playwright de teclado: 33 verificações; oito roteiros anteriores repetidos: 38 verificações. Sem homologação humana, sem encerramento formal da Fatia 15.

| Prova | Evidência externa |
|---|---|
| Gate final atual | evidencias/gate-atalhos-final.json e .log |
| Alt+Z vermelho/verde | atalhos-antes.log / atalhos-baseline-entrega.log |
| Teclado: três roteiros, 33 verificações | atalhos-resumo-final.json, atalhos-{funcionais,grupos,nativos}-entrega.log |
| Regressão anterior repetida: 38 verificações | replay-resumo.json, replay-apos-atalhos.log, replay-fluxo*.log |
| Typecheck | atalhos-typecheck-final.log, EXIT=0 |
| Lint dos arquivos novos/apoio | atalhos-lint.log: zero erros, um aviso Fast Refresh |
| Regressão foco × Abrir ao lado | replay-fluxo6-final-pre-espera.log vermelho; replay-fluxo6-final.log e atalhos-contexto-split.log verdes |
| Fronteira do teste novo | gate-atalhos-fronteira-teste-antes.json vermelho; gate final verde sem exceção |

As ações de edição vêm das contribuições Monaco já carregadas. Alt+Z recebeu ação local; Ctrl+Shift+P alias da paleta; atalhos de arquivo/shell vão aos donos existentes. Ctrl+K Ctrl+S exibe lista filtrável de ações reais e disponibilidade; os acordes nativos continuam funcionando. Não são dezenas de implementações paralelas. F12 e F2 foram demonstrados em TypeScript; formatação e seleção usaram o provedor real. Ctrl+T coletou símbolos de arquivo fechado usando o mesmo coletor do Outline.

Os testes novos protegem recusa de caminho fora da raiz, falha de Salvar como sem perder origem, digitação durante IO e cleanup de registro substituído. Busca de arquivos suporta filtro parcial/Enter e navegação por setas. Destinos existentes são recusados; não se simulou sobrescrita. Ctrl+W respeitou dirty inclusive quando o principal ficou vazio. Terminal foi somente aberto/recolhido; não foram enviados comandos. Fullscreen foi medido no Chromium automatizado, sem prometer interceptação de tecla reservada no navegador/OS do usuário. Clipboard foi testado com permissão explícita no contexto descartável do navegador.

Não se alega verificação individual de cada combinação da tabela enviada, macOS físico, terceiro grupo, linguagens sem provedor ou navegação semântica de qualquer projeto arbitrário. O layout atual tem dois grupos. Há limites visíveis de 5.000 arquivos no picker e 200 arquivos/256 KB na busca de símbolos. Os Canceled nativos permanecem com stacks nos logs; ações/dados foram verificados, sem supressão. A integral global anterior (1469/36/30) não foi repetida sobre este corte e continua não verde. Nenhum skip novo.

Evidências seguem em ../arena-operacional/auditoria-codex-2026-11-07. O relatório foi atualizado para este complemento; não somar verificações de navegador aos casos Vitest.

---

# Auditoria independente Windows — consolidação 08/11/2026

Base `7ab6a22`; código final `80be501`. Nenhuma homologação humana declarada. Evidências completas fora do repo em `../arena-operacional/auditoria-codex-2026-11-07/evidencias`; relatório externo enumera cada falha, teste ignorado, gravidade, impacto e efeito sobre aceite dirigido.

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

Dos 32 skips históricos, dois exclusivos Windows executaram aqui. Restam 30: App 13, TerminalPanel 9, coverageIntegration 1, iconLabels 2, helper Linux 4, EXDEV 1. Não houve skip novo. Execuções com filtro `-t` mostram casos não selecionados; esses não foram contados como novas quarentenas.

O teste longo Browser inicialmente atingia 20 s depois de cumprir a navegação até os últimos fechamentos; instrumentação temporária comprovou o percurso e foi removida. Só esse caso recebeu orçamento de 60 s, mantendo todos os asserts; executou integralmente em 24,33 s e passou no gate final. A sonda concorrente de Save usa marcadores únicos: uma repetição com marcador estático falhou por texto já gravado; log da fixture incorreta preservado e repetição válida passou. Não se confunde falha do ensaio com defeito do produto.

Para reproduzir, usar `platform/scripts/project.ps1` e `AGENTE_WINDOW_TEST_ROOT` fora do repo; limitar Vitest a `--maxWorkers=1 --minWorkers=1` nesta máquina. O gate focal inclui centerCodeEditor, centerSaveRouting, modelResources, App, faixaDeAbasProtecao, persistenciaNativas, frontier do Explorer, searchSessionContext, moduleNavigation, centerFrontier, centerFrontierApp e stableEditorSurface. O log guarda a linha completa executada. Os dois servidores usam perfis isolados; não executar testes na instância de inspeção do dono.

RNF15-2: App apenas liga contexto/intenção e posiciona portal. Hook nativo possui abas/MRU; serviço possui grupos/dirty; recursos Monaco ficam na UI do módulo. Sem importação IA nova no Bairro 1. Diretórios congelados core/server e terminal intocados. Rascunhos nativos conservam a instância, sem copiar seu estado para o síndico. Ver D177.

Provas de navegador: clean/dirty nas duas superfícies e divisão; Save/Don't Save/Cancel; bytes e falha HTTP; edição durante IO; sessões com mesma URI; recolher/maximizar/undo; Outline/breadcrumbs; Browser histórico/viewport/reload/F5; ordem nativa; Search primeiro arquivo/seleção SCM; formulários nativos e gravação Config/F5. F5 não persiste texto dirty. Ocorrência histórica Canceled do Monaco registrada, sem supressão; replay atual de layout sem pageerror. Sem chave real, IA, pacote de produção ou homologação terminal.

---

# 09 - TESTES E AMBIENTE (da IA)

**Estado das telas nativas (RF15-2/D151):** o rascunho de Modelo em Provedores
foi perdido ao alternar arquivo/Provedores (`fluxo9-antes.log`). Os corpos eram
desmontados na troca de aba e o EditorArea remontava ao trocar de pai React.
Preservar uma instância visual em portal estável do shell, movendo o mesmo host
entre os lugares de layout (LEGO), e ocultar os corpos enquanto suas abas
existirem ou estiverem capturadas pelo R-040. Não copiar estado das casas nem
persistir rascunhos/chaves. Testar identidade/rascunho em troca de host, ocultação,
abas e maximizar/restaurar, além da regressão do Monaco e F5.

**Complemento focal da auditoria:** Search encontrou resultado no Windows, mas
o clique antes da primeira aba ficou aguardando `mountCodeEditor`; esse mount
dependia justamente da criação da aba. Resolver o ciclo por contexto da sessão
ativa entregue ao módulo em porta opcional/aditiva, sem depender do DOM do editor.
O App só liga essa porta; a abertura de Search/SCM continua no módulo. Testar
resultado antes de montar editor e troca de sessão, além do fluxo real lateral.
Não remover a fila de boot/F5 nem a rede de rollback E15-d.

**Navegação e divisão:** a intenção explícita de Search/SCM precisa selecionar o
corpo no contêiner quando Browser/Changes estava ativo; eventos de restauração
não podem roubar foco. A decisão de seleção fica no hook único do shell; o App
apenas encaminha a intenção e revela o layout. Ao fechar a última aba principal,
o grupo secundário deve continuar acessível: `isSplit` participa da visibilidade,
sem criar aba fictícia nem segundo gerenciador. Provas reais vermelha/verde:
`fluxo8-depois.log`/`fluxo8-final.log` e
`split-principal-antes.log`/`split-principal-depois.log` no operacional externo.

**Orçamento de teste Windows:** o caso unitário de múltiplos Browsers foi
instrumentado até os últimos fechamentos, sem travamento funcional. Com os
mesmos asserts completou em **24,33 s**; o limite anterior de 20 s expirava.
Somente esse caso passou a ter 60 s. Diagnóstico e repetição preservados em
`browser-unit-diagnostico.log` e `browser-unit-orcamento.log`; nenhum skip novo.

## Auditoria independente Windows — 2026-11-07 · base `7ab6a22`

**SPEC de correção focal (RF15-1/RF15-2):** o Playwright abriu, editou e fechou o
mesmo arquivo repetidamente; depois de Salvar e Não Salvar, um novo X em aba suja
deixou de apresentar o diálogo. Investigar a limpeza adiada do corpo anterior:
`unmountCodeEditor` agenda `root.unmount()`, e o callback antigo pode retirar o
atendente registrado pela nova montagem da mesma sessão. Critério: desmontar o
corpo antigo depois de montar o novo não pode desregistrar o fechamento do novo;
o X deve continuar atendendo Salvar/Não Salvar/Cancelar. Proteger com teste de
integração da fábrica, reproduzindo essa ordem, e repetir o fluxo no Monaco real.
Perímetro previsto: `modules/explorer-search/index.ts` e teste de roteamento do
centro; nenhum `core/**`, `server/**`, contrato público ou estado paralelo.
Reversão: reverter somente o commit focal. E15-d e homologação humana preservados.

**SPEC de integração Personalizações:** o navegador real recebeu HTML do Vite
em `GET /api/personalizacoes`, resultando em erro de JSON. A prefeitura já tem
o tratador da casa, mas sua guarda inicial não reconhece essas rotas. Incluir
o predicado existente nessa guarda; provar GET JSON e validação de POST/PUT
pela porta HTTP real no teste `session-persistence/index.test.ts`, antes/depois,
e repetir a tela. Nenhuma rota, contrato ou permissão nova; sem reescrever a
casa nem alterar o layout R-092 (custom view de superfície inteira, preservado
pelo mapa da D144). Rollback restrito ao commit dessa integração.

**Complemento do dono / proteção dos modelos:** remover Changes do menu redundante
(Files/Search já ausentes), X de recolher junto de maximizar usando o controlador
existente, arquivo limpo fecha sem diálogo. Teste vermelho de fechamento limpo:
1 falha/21 aprovações. Playwright confirmou perda do texto dirty em recolher/reabrir:
o layout troca a árvore React, o cleanup do `CodeEditorPane` destrói seus modelos,
mas o `EditorService` conserva a aba dirty. Proteger os modelos Monaco no próprio
módulo, por serviço/sessão, com descarte no fechamento real e dispose do módulo;
não duplicar abas, conteúdo em outro estado React ou controlador de layout.
Compartilhar o recurso entre os dois grupos da mesma sessão permite mover a aba
sem reler disco. Isolar sessões e testar reload, falha de escrita, undo, recolher,
maximizar/restaurar e split. Perímetro: UI do módulo e seu wiring interno, shell/
EditorArea e testes. Core/server congelados preservados. Reversão por commit.


> **VIGÊNCIA D140 — execução técnica delegada (04/11/2026):** Arena nova que receba apenas `agente_window/` deve ler `01`, `03`, `05` D140 e reconciliar `git status`, HEAD, fontes e gates. É permitido corrigir PEND-01 (perfil efêmero fora do repositório e de `.cache`) e diagnosticar PEND-03 sem enfraquecer testes. Fechar DP-03/DP-06/E-1..E-5 com SPEC, testes e decisão registrada **antes** de codificar 14; seguir D133 de modo autônomo e verificável. O relato da regressão DELETE abaixo é histórico, não deve ser reexecutado como tarefa inicial. Criar diário, `status.json` e dashboard HTML **fora do repositório**, derivando o estado dos nove canônicos e do Git, e atualizar após cada marco; não prometer live update sem processo ativo. Quando for entregue só esta pasta, esses artefatos externos não estarão incluídos: recriá-los, não exigir a conversa antiga. Não alterar dados reais nem publicar sem autorização.


> **Vigência após aceite humano — 2026-11-04:** o dono homologou **com ressalvas somente** exclusão com as novas permissões e de alvo externo à pasta da conversa, nos limites registrados em `08`, e autorizou a passagem à Arena/Debian e o commit relacionado. Os pareceres “aguardar aceite” abaixo são anteriores a esse relato; seus placares e limites técnicos permanecem válidos. **A regressão integral continua PENDENTE, sem aprovação geral e sem baixa integral de DEBT-24.** Nenhum outro cenário manual foi homologado por inferência. Usar a seção de passagem à Arena para continuar o trabalho.

## 2026-11-05 — §3.29 · Arena/Debian sobre o baseline `50f9334`: PEND-01 corrigida e baseline de testes confiável

**Escopo desta passagem:** reconciliar a cópia de forma não destrutiva, corrigir **PEND-01** (autorizada expressamente por D140) **antes** de medir o baseline, e estabelecer o placar de referência da Fatia 14. **Não reexecuta** a regressão da MICRO-FATIA DELETE — `§3.28` permanece como registro histórico daquela homologação, e o plano V3.0 §6 proíbe reabri-la como tarefa preliminar.

### Ambiente

Debian GNU/Linux 13 (trixie), kernel 6.1.158+, 2 núcleos, **1982 MB de RAM com swap zero**, 20 GB livres em `/home/user`. `/tmp` é **tmpfs de 992 MB compartilhada com a RAM**, portanto `TMPDIR` foi redirecionado para `/home/user/.cache/tmp` em toda operação pesada. Node do sandbox é **v20.20.2 e incompatível** — `check-runtime.mjs` o recusa corretamente; a execução usa o Node **26.13.0** preparado em `platform/.runtime` (symlink para `/home/user/.cache/aw-runtime`, ignorado via `.git/info/exclude`, porque `.gitignore` com barra final não casa symlink).

### Receita de retomada (o `.cache` não persiste entre reinícios do workspace)

```sh
mkdir -p /home/user/.cache/aw-runtime /home/user/.cache/tmp
ln -sfn /home/user/.cache/aw-runtime /home/user/agente_window/platform/.runtime
printf 'platform/.runtime\n' >> /home/user/agente_window/.git/info/exclude
cd /home/user/agente_window && TMPDIR=/home/user/.cache/tmp JOBS=1 npm_config_jobs=1 sh iniciar.sh install
NR=$(readlink -f platform/.runtime)/node-v26.13.0-linux-x64/bin
PATH="$NR:$PATH" TMPDIR=/home/user/.cache/tmp sh iniciar.sh <acao>
```

`JOBS=1` é obrigatório: com swap zero, dois jobs de compilação C++ causam OOM. Para processo memory-hungry, `echo 900 > /proc/self/oom_score_adj` antes de disparar.

### PEND-01 — causa raiz, correção e prova

**Causa raiz única, já diagnosticada em `§3.28` e agora confirmada pela correção:** `platform/scripts/project.mjs` criava o perfil descartável em `platform/.cache/test-runs` e o exportava como `TMPDIR`/home. Isso produz **dois** efeitos independentes:

1. **Viola o invariante D81** — a chave nunca pode morar dentro do repositório.
2. **Casa com o filtro `NOISE`** de `modules/explorer-search/server/fs/watcher.ts:43`, aplicado na **emissão** (`handleEvent:206`) — todo evento `fs.changed` era descartado em silêncio.

**Efeito colateral, o mais grave:** como `TMPDIR` e home caíam no mesmo dispositivo, `lixeira.test.ts:284` pulava o caso **K3/EXDEV** por `skipIf(!doisDispositivos)` — uma trava de segurança (a recusa de copiar-e-apagar entre partições) **sem nenhuma cobertura**.

**Correção (commit local `49dcf51`, perímetro de 3 arquivos em `platform/scripts/`):**

| Arquivo | Mudança |
|---|---|
| `test-home-policy.cjs` **(novo)** | Fonte única da política. Dois invariantes: fora do repositório **e** fora de segmento ignorado pelo `NOISE`. Devolve motivo legível quando recusa. Módulo puro, sem efeito colateral — compartilhado pelo launcher e pelo hook `--require` para que a restrição, que é de segurança, **não derive** entre os dois. |
| `project.mjs` | Raiz padrão `~/.agente-window-testes` (`AGENTE_WINDOW_TEST_ROOT` sobrescreve) · poda de perfis com mais de 24 h · limpeza ao final da execução (`AGENTE_WINDOW_KEEP_TEST_PROFILE=1` preserva) · fixture espelhando o layout real `~/.agente_window/<arquivo>.json` |
| `test-profile.cjs` | Valida o perfil **também** quando carregado sem o launcher (um `vitest run` direto), transformando falso-negativo silencioso em erro explicado |

**Windows está coberto pela mesma correção:** `project.ps1:34` delega para `project.mjs`; não existe segunda implementação. A versão de Node/npm da **D137 não foi alterada**, como D140 condicionou.

**Prova — a guarda recusa com motivo legível nos quatro casos:**

| `AGENTE_WINDOW_TEST_HOME` | Resultado |
|---|---|
| *(ausente)* | recusa: "Perfil de testes ausente" |
| `/home/user/agente_window` | recusa: "está dentro do repositório … invariante D81" |
| `/home/user/.cache/x` | recusa: "contém um segmento ignorado pelo watcher do Explorer" |
| `/home/user/.agente-window-testes/valido` | **aceito**, `os.homedir()` passa a devolver o perfil |

**Decisão correlata (DO-10):** `config/__tests__/repo.test.ts:70` falhava porque o fixture apontava para `<perfil>/settings.json`, sem o segmento `.agente_window` que a implementação real produz (`config/server/repo.ts:14` e `provedores/server/providersRepo.ts:24` ambos fazem `join(homedir(), '.agente_window', …)`). **O teste estava certo; o fixture é que era infiel.** A correção foi no harness — **nenhuma asserção foi afrouxada**.

### Resultados efetivamente executados

| Verificação | Comando | Resultado |
|---|---|---|
| Instalação | `sh iniciar.sh install` | **EXIT 0** — Node 26.13.0, 614 pacotes em 18 s |
| Runtime | `sh iniciar.sh check` | **OK** — "Node 26.13.0, npm 11.20.0, SQLite e PTY carregados" |
| Typecheck | `sh iniciar.sh typecheck` | **EXIT 0**, zero diagnósticos |
| Escopo da PEND-01 (8 arquivos) | `sh iniciar.sh test <8 caminhos>` | **78 aprovados \| 3 ignorados, EXIT 0, zero FAIL** |
| **Suíte integral** | `NODE_OPTIONS=--max-old-space-size=768 sh iniciar.sh test --maxWorkers=1 --minWorkers=1` | **1127 aprovados \| 12 reprovados \| 23 ignorados (1162)** · 126 de 130 arquivos · 174,72 s |
| Limpeza segura | `du -sh ~/.agente-window-testes` após a execução | **0 bytes** — nenhuma acumulação |

Os 8 arquivos do escopo PEND-01: `casas/config/__tests__/{repo,rotas}.test.ts` · `casas/provedores/__tests__/{providersRepo,rotas}.test.ts` · `modules/explorer-search/__tests__/{fsWatcher,fsIntegration}.test.ts` · `casas/agir/__tests__/lixeira.test.ts` · `server/session-persistence/__tests__/chatAlvo.test.ts`.

**Comparação direta com a cópia anterior (harness quebrado, `§3.28`):** 1121/18/23 → **1127/12/23**. Delta **+6 aprovados, −6 reprovados** — exatamente as 6 falsas falhas do Grupo I. `fsWatcher.test.ts` passou a observar eventos reais (1,9 s de execução contra falha imediata anterior).

### As 12 falhas restantes — pré-existentes, delimitadas, não corrigidas nesta passagem

| Grupo | Qtde | Arquivo | Causa | Classificação |
|---|---|---|---|---|
| **PEND-03** | 9 | `src/__tests__/TerminalPanel.test.tsx` | xterm.js exige `HTMLCanvasElement.getContext`, ausente no jsdom sem o pacote nativo `canvas` | pré-existente de área congelada; relevante para a **Fatia 16**, não para a 14 |
| **PEND-02** | 3 | `iconLabels`, `themeTokens`, `visualStates` | contratos visuais derivaram da fonte (paridade aria-label/tooltip, 3 tokens, regex de `outline`) | pré-existente; a diagnosticar **sem maquiar teste** |

**Nenhuma é atribuível à PEND-01, à MICRO-FATIA DELETE ou à Fatia 14.** Nenhuma foi "corrigida" afrouxando asserção.

### NÃO verificado nesta cópia — registrado como não verificado, nunca como aprovado

- **`vite build`** — não executado. Na cópia anterior morreu por OOM duas vezes (exit **134** com heap 700; exit **137 `Killed`** com heap 1024 + `oom_score_adj=900`), tendo ~1037 MB disponíveis e **swap zero**; vite 5.4.21 empacotando Monaco. `build:fs-boundary` e `tsc -b` **passam** — só o bundler falha. **É limite de recurso do ambiente, não defeito de produto.**
- **E2E (44 specs Playwright)** — browsers ausentes (`/opt/playwright` e `~/.cache/ms-playwright` inexistentes). A entrada é `npx playwright test`; **não existe `npm run e2e`**.
- **`lint`** — não executado nesta cópia. Baseline histórico Linux em `§3.28`.
- **Windows real** — PowerShell 5.1, `IFileOperation` e a Lixeira do Windows não são verificáveis aqui. **Funcionar no Debian não homologa o Windows.**

### Armadilhas de harness confirmadas novamente (preservar)

- **O vitest ignora em silêncio filtros de caminho que não casam.** Um caminho errado não produz erro: produz "1 arquivo rodou" e parece sucesso. Conferir sempre a contagem de `Test Files` contra o número de caminhos pedidos.
- **O caminho de controle de um teste de fs-watch não pode conter nenhum token de `NOISE`** (`.git`, `node_modules`, `__pycache__`, `.pytest_cache`, `.tox`, `.nox`, `.venv`, `.next`, `.nuxt`, `.turbo`, `.cache`, `dist`, `out`, `target`, `coverage`). Usar `TMPDIR=/home/user/.cache/tmp` como "fora do checkout" **contamina a sondagem**.
- **Separar dispositivos para habilitar o K3 quebra 3 testes de `rotas`** — não é defeito. O ambiente correto da suíte é `TMPDIR` e home **no mesmo dispositivo**; separar (home em ext4 × `TMPDIR` em tmpfs) serve **apenas** para sondar o K3 isoladamente.
- **Nunca invocar `npm run …` sem `PATH` apontando para o Node do runtime** — pega o Node 20 do sistema. **Nunca usar `test:all` como evidência** (`&&` encadeia e esconde falha). `project.mjs test`/`typecheck` cobrem **só** `agents-window-replica-v2`.
- **Ler regra canônica com `fold -s -w 175`, nunca com `cut -c`** — os parágrafos dos canônicos são linhas únicas de 700–1500 caracteres e `cut` trunca em silêncio.

### Gate D141 — testes que fecham DP-03/DP-06/E-1..E-5

Registrados como **contrato de teste a satisfazer** pela implementação da Fatia 14; o placar de cada um será lançado aqui quando executado. **Nenhum está declarado como aprovado antes de rodar.**

1. O contrato aditivo não quebra chamador antigo: `rodarAgir` sem `instrucoes` comporta-se de forma idêntica.
2. Instrução de produto **nunca** aparece como `papel:'usuario'` no transcript nem no fio.
3. Skill **desligada** não é injetada **nem** anunciada ao modelo (RF14-1 e RF14-4).
4. Cada um dos quatro protocolos (`openai-chat`, `anthropic`, `gemini`, `ollama`) recebe a instrução pelo **próprio mecanismo nativo**.
5. A composição **reporta a fonte do histórico** usada (etapa 1 de E-3).
6. `montarHistorico` do browser continua funcionando durante a etapa 1 — duas fontes temporárias **com reporte**, na forma da regra 3 de `04 §1`.

## 2026-11-04 — SPEC da missão Codex nº 2: conclusão técnica DELETE

Autorização: carta do dono desta data; substitui para esta missão os limites históricos de confirmação obrigatória/território de D97/D134, preservando lixeira exclusiva, identidade, modos read-only, cancelamento e relatos de efeitos. Sem commit/push, sem homologação oficial ou encerramento de DEBT-24, sem Fatias 14/15/M. Base local: commit `77dd348`, com alterações anteriores não commitadas preservadas.

Objetivo: pasta grande com confirmação resumida; autorização específica da instrução humana atual conferida no backend; opção adicional de exclusão automática desligada por padrão e revogável; erros terminais encerram o estado de trabalho sem repetir efeitos.

Perímetro: casa Agir (disco, permissões, rotas, loop, cliente e testes); wiring de sessão e UI ChatInput/ChatPanel/App; canônicos 03/04/05/06/07/08/09 somente onde necessário. Não alterar terminal humano, motor Explorer, persistência estrutural, provedores ou composição de contexto DP-03/DP-06.

Desenho: prévia curta com caminho absoluto e aviso de todo conteúdo/restauro pelo SO. Diretório recebe assinatura determinística de metadados/nomes/links sem ler o conteúdo dos arquivos filhos; arquivo individual mantém hash em streaming. Remover teto arbitrário de entradas/profundidade, usar travessia iterativa cancelável e prazo explícito, recusar observação incompleta antes de pedir aprovação. Revalidar antes de mover e exigir cartão novo em conflito; não prometer snapshot atômico nem eliminar TOCTOU D121.

Autoridade: reutilizar fronteira local Host/Origin e registro de permissões por sessão/conversa/raiz. Instrução direta vem de ação própria do envio humano, separada do histórico entregue pelo modelo; gramática conservadora de pedido integral + caminho único, com confirmação para linguagem ambígua. Consentimento específico é descartável e vinculado à versão do alvo. Automação só com os dois opt-ins ativos e escopo literal da instrução atual, nunca derivado de tools/arquivos: caminhos absolutos entre aspas ou alvo do pedido direto, com relativos ancorados no workspace. Não autorizar automaticamente todo o workspace. Sem escopo inequívoco, pedir cartão. Configuração volátil segue o nível de permissões existente, sem migração de banco. Mudanças/revogação invalidam runs pendentes. Não há isolamento contra cliente/processo hostil da mesma conta (D113/D121).

Aceite/testes: reproduzir teto >20.000 antes da correção; metadados de subpastas/arquivo alterados exigem novo aceite; identidade/copiar/reutilizar prévia recusados; aprovação/recusa/cancelamento; externos/links/raiz; opt-in/revogação/read-only; erros HTTP/rede/timeout/ferramenta e continuação sem reexecutar efeitos. TypeScript e lint focal; suíte Agir antes/depois, regressão proporcional e Windows real só em árvore descartável própria. Resultados serão registrados abaixo após execução. Não usar a cópia node_modules fornecida nem dados pessoais para testes.

### Diagnóstico, solução e evidências verificáveis desta missão

**Pasta relatada:** `C:\Users\Usuario\Desktop\agente_window\node_modules` não estava presente nesta investigação (`Test-Path` falso); não foi usada nem excluída. Não se pode comprovar retroativamente a causa exata naquela árvore. Foi reproduzido o mecanismo de falha em uma cópia imutável anterior do código, usando pasta sintética com **20.005 arquivos**: `prepararExclusao` percorre/hasheia conteúdo, ultrapassa o teto de entradas, devolve “Não foi possível observar uma versão estável e completa…”, não grava a WeakMap e a execução subsequente não tem prévia vinculada. Isso distingue falha de preparo de autorização, falha de provedor e falha da Lixeira; “tamanho da pasta” sozinho era explicação insuficiente. A contagem para UI e as observações repetidas também adicionavam I/O desnecessário.

**Código atual:** `agir/server/discos.ts`, `versaoExclusao`/`prepararExclusao`, usa travessia iterativa, ordem determinística, metadados/nomes/links dos descendentes, sem ler o conteúdo de cada filho nem impor tetos de 20.000/128. Arquivo individual conserva hash em streaming; prévia lê no máximo 400 bytes. Observação tem cancelamento e prazo de 120 segundos; falha incompleta lança erro terminal antes do cartão. Revalidação imediatamente antes de mover continua obrigatória. A assinatura é proporcional, não instantânea: continua O(n) em entradas e não fornece snapshot/CAS universal. Edição comum de descendente é detectada por metadados; adulteração hostil que restaure metadados e corridas entre syscalls não são cobertas (D121).

**Consentimento:** `server/autorizacaoExclusao.ts`, `server/modos.ts`, `server/rotas.ts` e o cliente reusam autoridade/sessão/grants do produto. `POST /api/agir/instruction` é chamado somente pelo envio humano, separado de `messages`; recibo opaco, contexto, validade, versão e uso único são conferidos no servidor. Histórico/argumentos não concedem permissão. `transferirPrevia` é interno ao servidor; troca de alvo exige outra aprovação com ID novo. A opção automática usa o registro volátil existente, não banco novo; desligada por padrão, requer Permitir tudo e escopo literal da instrução atual. Sem escopo literal, mesmo dentro do workspace, pede cartão. A fronteira D113 confia no cliente/processos da mesma conta; não foi criada autenticação remota nem defesa contra shell local hostil. Permissões de UI são agora indexadas também pela pasta para não levar opt-in silencioso a outro workspace.

**Windows:** substituído o adaptador VisualBasic de exclusão genérica por um adaptador fino IFileOperation em `server/lixeiraWindows.ts`, carregado via PowerShell 5.1. Flags de reciclagem/early failure, sink que recusa PreDelete sem intenção de reciclagem, destino de PostDelete e identidade conferidos em `lixeira.ts`; saída vazia/exit 0 sem prova de destino não constitui sucesso. Não há fallback permanente. A compilação e a recusa do sink sem flag foram testadas sem tocar arquivo; cenários reais descritos abaixo. Isso não comprova todos os volumes/políticas/capacidades da Lixeira.

**Erros e confiabilidade:** loop conserva tool_result antes de eventual retomada manual, não repete automaticamente a ferramenta concluída. HTTP 400 de contexto orienta reduzir histórico/nova conversa e não oferece retomar o mesmo payload; 401/403/404/422 são terminais. 429/5xx/rede/tempo podem oferecer retomada manual pertinente; nenhum retry/fallback automático foi adicionado. Resposta upstream vazia vira erro, exceção de ferramenta interrompe o loop e reconhece efeito incerto; cancelamento concorrente com exceção também informa possíveis efeitos. Falha de prévia termina SSE/estado, sem approval sem vínculo. `executar` continua retornando stdout/stderr/exit; o catálogo orienta verificar efeitos e não inventar causas/sucesso. Isso não garante veracidade de toda narrativa da LLM. Criar/escrever nos nove nomes canônicos são bloqueados sem pedido específico da instrução humana atual. **Shell arbitrário não é sandbox:** pode apagar permanentemente e editar documentos conforme privilégios da conta; não há proteção universal por regex ou pela política de excluir. Controle abrangente exigiria decisão arquitetural futura, sem reabrir Fatia 13 aqui. Contexto/compactação/memória estrutural continuam em M1–M3.

**Referências primárias consultadas, sem copiar serviços inteiros:** [VS Code fileActions.ts](https://github.com/microsoft/vscode/blob/main/src/vs/workbench/contrib/files/browser/fileActions.ts), funções `deleteFiles`/`getMoveToTrashMessage`: confirmação dos alvos selecionados e aplicação recursiva pelo serviço de arquivos, sem listagem obrigatória de descendentes no diálogo. Seu caminho de exclusão permanente não foi adotado. Reaproveitados no produto: loop, fila por destino, WeakMap de versão, cartões, cancelamento, modos, registro de permissões e callback de refresh do Explorer. Contratos da API Shell: [SetOperationFlags](https://learn.microsoft.com/en-us/windows/win32/api/shobjidl_core/nf-shobjidl_core-ifileoperation-setoperationflags), [PreDeleteItem](https://learn.microsoft.com/en-us/windows/win32/api/shobjidl_core/nf-shobjidl_core-ifileoperationprogresssink-predeleteitem) e [TRANSFER_SOURCE_FLAGS](https://learn.microsoft.com/en-us/windows/win32/api/shobjidl_core/ne-shobjidl_core-_transfer_source_flags). Consulta a `main` é referência técnica posterior, não substitui a régua visual 1.135.

### Windows real e navegador isolado

**Runtime:** Node 26.13.0 / npm 11.20.0 do projeto; PowerShell **5.1.22621.6133** (versão efetiva também consta no JSON nativo). Nenhuma credencial/provedor real foi usado. Nenhum dado/conversa pessoal foi apagado, nenhum commit/push, nenhuma limpeza da Lixeira.

- Árvore nativa exclusiva: `C:\Users\Usuario\AppData\Local\Temp\agent-window-mission2-native-kiTUiB`. Alvos absolutos foram conferidos sob essa raiz antes de mover/restaurar. Arquivo pequeno, arquivo **64 MiB** e pasta de **20.005 arquivos**: ausência na origem, presença na Lixeira real, conteúdo/tamanho/quantidade e restauração seletiva pelo verbo Shell `undelete` verificados. Não confundir restauração programática real com homologação manual da UI do Windows. Os três alvos principais foram restaurados; probes descartáveis anteriores podem permanecer na Lixeira, sem tocar outros itens.
- Na mesma pasta grande, a cópia anterior recusou preparo após cerca de **24,8 s**; a versão corrigida preparou a confirmação resumida em cerca de **6,6 s**, moveu e restaurou 20.005 itens. Medidas pontuais desta máquina, não benchmark de paridade nem SLA. Evidência: `platform/.cache/delete-mission2-native.json` e `evidence.json` na árvore nativa.
- Chrome real/headless, servidor separado em loopback **5177**, stub HTTP local e perfil descartável `platform/.cache/test-runs/mission2-browser-NucHub`: **4/4 cenários** — recusar sem efeito; instrução direta sem segundo cartão + Explorer antes/depois sem F5; dois opt-ins pela UI + exclusão automática na tarefa delimitada; HTTP 400 de contexto encerrando o trabalho, sem botão Parar e com novo envio habilitável. **Zero pageerrors**. Evidência: `platform/.cache/delete-mission2-browser.json`; perfil contém screenshot e log. Servidor/stub desta prova foram encerrados. O produto pessoal na 5174 não foi usado para testes destrutivos.

### Harness, comandos e perímetro de arquivos

Entrada oficial de testes: `powershell.exe -NoProfile -ExecutionPolicy Bypass -File platform/scripts/project.ps1 test ... --maxWorkers=1 --minWorkers=1`. Launcher cria perfil em `.cache/test-runs` e redireciona home/temporários/provedores/configuração. TypeScript: mesma entrada com `typecheck`. Lint: ESLint do lockfile, executado com Node fixado.

`vitest.config.ts` passa `--no-experimental-webstorage` aos workers: Node 26 expõe Web Storage próprio sem arquivo configurado, e o harness antigo podia substituir o Storage do jsdom por `undefined`. O flag preserva o Storage de navegador do jsdom; não altera o produto no Chrome. `vizinho.test.ts` declara ambiente Node para exercitar HTTP/fetch nativos do backend, sem o fetch do jsdom. **Não é skip nem stub que mascara rede:** os 17 casos usam servidor local real ou porta morta, incluindo 400/401/403/429/502, vazio, timeout e protocolos. Os mocks de App/streaming foram atualizados para o novo recibo; a mensagem de SSE truncado agora alerta para possíveis efeitos, em vez de sugerir repetição cega.

**Arquivos desta missão (caminhos relativos à raiz; o diff completo também contém trabalho anterior):**

- Em `platform/apps/workbench-v2/src/bairros/2-inteligencia/casas/agir/`: `server/discos.ts`, `server/lixeira.ts`, **novo** `server/lixeiraWindows.ts`, **novo** `server/autorizacaoExclusao.ts`, `server/modos.ts`, `server/rotas.ts`, `server/agir.ts`, `server/vizinho.ts`, `server/ferramentas.ts`, `contract.ts`, `index.ts`, `ui/client/api.ts`; testes `excluir.test.ts`, `lixeira.test.ts`, `rotas.test.ts`, `agir.test.ts`, `vizinho.test.ts` e **novo** `autorizacaoExclusao.test.ts` sob `__tests__/`.
- No mesmo app: `src/App.tsx` (wiring/estado), `src/components/ChatInput.tsx`, `src/components/ChatPanel.tsx`, `src/server/session-persistence/index.ts` (somente injeção das permissões existentes), `src/__tests__/ChatInput.test.tsx`, `src/__tests__/chatStreamingFatia09.test.tsx`, `src/__tests__/App.test.tsx`, `e2e/excluir_fatia12.spec.ts`, `vitest.config.ts`.
- Canônicos: `docs/03`, `04`, `05`, `06`, `07`, `08`, `09`. Nenhum décimo documento ativo. Terminal humano, PTY, motor Explorer, identidade de projetos, banco/JSONL e versões de bibliotecas não foram alterados nesta missão.

### Limites e critérios de entrega

Não executados: E2E legado `excluir_fatia12.spec.ts` (exige Linux/XDG e stub específico, indisponíveis neste Windows; somente inspeção/atualização do contrato), Linux nativo/EXDEV real entre volumes, macOS, todos os provedores reais, volumes externos/rede, Lixeira lotada/indisponível e cancelamento nativo demorado. Erros de permissão/EXDEV/registro e corrida de cancelamento foram exercitados por injeção/barreiras; não declarar essas simulações como provas de SO. O teste XDG em NTFS teve recusas transitórias em uma rodada de diretórios; repetição focal e rodada ampliada devem ser consideradas separadamente da Lixeira nativa. Não esvaziar nem alterar ACL/política da Lixeira pessoal para ampliar cobertura.

Riscos aceitos: janela entre última observação e operação por caminho, árvore sem snapshot atômico, prazo finito de observação, escopo literal conservador e confiança local D113. Nenhuma promessa de impedir toda ação de LLM/shell hostil. Próximo aceite é o roteiro atualizado de `08`, pelo dono. **DEBT-24 aberta; sem homologação oficial e sem autorização para Fatia 14.**

### Placares consolidados e parecer técnico — missão nº 2

| Verificação realmente executada | Resultado |
|---|---|
| Agir na cópia histórica imutável, Node 26, harness antigo | **135 passaram / 23 falharam / 5 ignorados** |
| Agir extraída da rodada ampliada corrigida | **186 passaram / 13 falharam / 5 ignorados**; falhas remanescentes já presentes por arquivo/nome na cópia histórica |
| Backend de consentimento/reconfirmação/cancelamento + parser de autoridade, filtro focal final | **28 passaram / 0 falharam**; 41 casos fora do filtro, não contabilizados como aprovados |
| Transporte HTTP de Agir em ambiente Node real | **17/17**; inclui protocolos, 400/401/403/429/502, vazio, endereço e relógios de timeout |
| ChatInput, incluindo opção automática e reversão | **28/28** na rodada ampliada |
| Fluxo de chat/erro/truncamento/cancelamento/retomada expirada após correção final | **4/4** |
| TypeScript do app e configuração, pelo inicializador fixado | **exit 0** após a correção final |
| TypeScript isolado de `e2e/excluir_fatia12.spec.ts` e seus imports, sem emissão | **exit 0**; não equivale a executar o E2E |
| ESLint em 27 arquivos deste perímetro | **26 arquivos sem erro/aviso**; `App.tsx`: **20 erros / 1 aviso**, mensagens/regra idênticas ao baseline histórico, verificados com lintText usando o mesmo caminho/configuração |
| Rodada ampliada atual, excluído apenas `src/__tests__/App.test.tsx` | **129 arquivos; 1.037 passaram / 54 falharam / 8 ignorados** |
| Mesmo recorte na cópia histórica, perfis separados e Node fixado | **128 arquivos; 922 passaram / 126 falharam / 8 ignorados** |
| Triagem da única falha adicional por arquivo/nome | **1/1 passou** com home sintético fora do checkout; demais 18 casos desse arquivo ficaram fora do filtro |
| Windows real / Chrome isolado | Três alvos nativos movidos/conferidos/restaurados; Chrome **4/4**, sem pageerrors, conforme seção acima |

**Retomada expirada — defeito comprovado e corrigido no fechamento:** ao receber `fluxo` com callback de expiração, `App.tsx/onError` marcava o cartão e retornava antes de limpar `agirAtivas`, `running` e o estado da conversa. O teste `retomada expirada encerra Trabalhando…` reproduziu o botão **Parar execução** permanecendo depois da resposta 409 (`delete-mission2-expired-before2.json`: 0/1). Removido esse retorno antecipado: cartão expira e o caminho comum termina o trabalho/mostra o erro. A bateria focal posterior passou **4/4** (`delete-mission2-streaming-expired-fixed.json`). A rodada ampliada não foi repetida depois desse ajuste focal de uma linha; TypeScript/lint foram repetidos e passaram nos limites da tabela.

**Comparação responsável:** as **13 falhas atuais de Agir** são nove casos de comandos `/bin/sh`/POSIX da Fatia 13, três de fronteira que comparam separadores POSIX e uma de território POSIX no Windows. Fontes do executor/terminal humano não foram alteradas. A escolha do ambiente Node para HTTP removeu as dez falhas de transporte do harness jsdom sem trocar por mocks ou skips; as 17 provas de rede real local passaram. As versões de bibliotecas permaneceram fixas.

Na rodada ampliada, **53 das 54 falhas atuais têm o mesmo arquivo relativo e nome de teste no baseline histórico**. Incluem terminal humano, tokens/ícones/estado visual, worktree, testes de filesystem/Git/search e fronteiras com pressupostos de plataforma. **A única adicional** é `providersRepo.test.ts`, regra D81 de que o caminho de credenciais fica fora do repositório: o launcher põe o **home sintético de teste dentro de `.cache` do checkout ativo**; o teste remove o override de providers e, corretamente, identifica esse caminho sintético como interno. Na cópia histórica o mesmo home fica fora daquele checkout, por isso a comparação não é simétrica. **Não é evidência de credencial real movida para o repo:** implementação/teste de Provedores não foram alterados nesta missão; um reteste com home temporário próprio fora do checkout passou 1/1. Não foi trocado o storage de produção nem enfraquecida a regra D81. A limitação de isolamento do launcher fica registrada para sua próxima manutenção, sem converter a fixture em garantia sobre o perfil real.

O baseline é uma **fotografia histórica preservada da padronização anterior**, não um contrafactual perfeito da árvore no primeiro instante da missão. Há diferenças de harness e trabalho anterior não commitado. **Não atribuir a redução de 126 para 54 falhas integralmente ao DELETE.** Uma primeira tentativa de baseline carregou fontes durante edições e foi descartada; uma rodada ampliada intermediária também antecedeu os ajustes do harness. Só os recortes e condições identificados acima sustentam a conclusão. A primeira execução ampla da cópia histórica excedeu 300 segundos; a repetição com limite de 600 segundos concluiu. A suíte integral **não está verde** e não foi declarada aprovada; `App.test.tsx` inteiro ficou excluído do recorte pelo problema anterior de recursão do mock de fetch, sem reparo dessa suíte nesta missão. O App real foi exercitado em Chrome e os fluxos pertinentes em testes focais.

**Evidências locais ignoradas pelo Git:** em `platform/.cache/`, prefixo `delete-mission2-`: `historical-baseline.json`, `general-final.json`, `historical-general.json`, `comparison.json`, `consent-final.json`, `provider-final.json`, `provider-triage.json`, `lint-final.json`, `streaming-expired-fixed.json`, `native.json`, `browser.json`. Os JSONs contêm casos/diagnósticos verificáveis; perfis e temporários foram mantidos para inspeção, sem limpeza de dados pessoais. Esses artefatos não acompanham um ZIP de fontes que exclua caches; este registro canônico preserva resultados, limites e métodos.

**Parecer: PRONTA COM RESSALVAS para homologação manual delimitada no Windows 11.** Não foi identificado bloqueante remanescente nos cenários DELETE efetivamente verificados. Ressalvas não bloqueantes para iniciar esse roteiro: falhas de regressão/plataforma acima, suíte integral não aprovada, Linux/volumes/políticas/cancelamento nativo longo não comprovados, escopo literal conservador e TOCTOU D121. Não é autorização para uso irrestrito, encerramento de DEBT-24, avanço de fatia ou homologação oficial. Aguardar aceite do dono conforme `08`.

## Passagem obrigatória para a Arena — regressão integral no Debian após Windows

**Origem e estado — ordem do dono em 2026-11-04:** a troca para **Node 26.13.0 / npm 11.20.0** já está registrada em D137; esta seção liga essa mudança à validação que ainda falta. O dono concedeu o aceite Windows limitado e com ressalvas registrado em `08` e autorizou encaminhar os fontes à Arena, cujo ambiente informado é Debian. **PENDENTE: esta seção não relata execução ou aprovação geral no Debian.** A micro-fatia passou a abranger permissões, loop, interface e harness; a validação não pode ficar restrita à ferramenta excluir. Responsável técnico: Arena; homologação/aceite: dono. Não iniciar Fatia 14 nem encerrar DEBT-24 por inferência a partir deste registro.

### Ambiente e método a preservar

1. Ler `01 → 02 → 03` e os contratos D137/D138 antes de testar. Conferir os **fontes reais entregues**, inclusive mudanças não commitadas: HEAD sozinho não identifica a entrega. Preservar uma fotografia imutável para comparação antes de qualquer eventual correção; não resetar/restaurar ao HEAD e perder alterações do pacote.
2. Preparar a distribuição Linux e dependências **do zero pelo lockfile**, com as versões exatas de `platform/runtime.json`, iguais em todos os workspaces. Não transportar nem reutilizar `node_modules`/binários de `.runtime` do Windows. Registrar Debian, arquitetura, Node/npm efetivos e dependências nativas/pré-requisitos disponíveis. Não usar outra versão do Node silenciosamente quando faltar biblioteca do SO; registrar o bloqueio.
3. Usar perfis, bancos, conversas, configuração de provedores e temporários **sintéticos**, sem credenciais pessoais e sem tráfego para provedores reais por acidente. O launcher é ponto de partida, mas o home sintético interno a `.cache` precisa ser considerado na prova D81: quando o teste remover o override de providers, ele ainda deve resolver um **home descartável fora do checkout**, nunca o home pessoal. Comparações entre árvores precisam das mesmas condições relativas de isolamento.
4. Executar a suíte integral existente antes de selecionar filtros. **Não herdar automaticamente a exclusão de `App.test.tsx` usada no Windows**: investigar se o mock também recursa no Debian. Se bloquear, preservar log e motivo; depois usar recorte complementar explícito, sem apresentar esse recorte como suíte completa. Preservar quarentenas/skips históricos documentados; nenhum skip/afrouxamento de assert para fabricar aprovação.
5. Comparar por **arquivo relativo + nome do teste**, com ambiente/runtime/harness equivalentes. Uma falha Windows por `/bin/sh`, separador ou quebra de linha pode desaparecer no Debian; isso precisa de execução, não suposição. Uma falha existente também pode ser defeito real: classificar e registrar sem chamar todas de “apenas ambiente”. Não atribuir a redução de falhas inteira ao DELETE, nem comparar totais de recortes diferentes como se fossem equivalentes.

### Matriz mínima da validação do condomínio

| Área | O que a Arena precisa executar/verificar | Evidência exigida |
|---|---|---|
| Instalação/runtime | Instalação Linux limpa; coerência das versões de todos os workspaces; testes de runtime; rejeição de ambiente incompatível; carregamento nativo SQLite e PTY | Comandos, versões efetivas, saídas e códigos de término |
| Workbench inteiro | Vitest integral sem filtro inicial: UI, sessões, persistência, workspace, Explorer/Search/SCM, configurações, provedores, Conversa e Agir | Placar por arquivo/teste, ignorados, falhas e limites; nenhum verde presumido |
| Pacote PTY | Testes e typecheck próprios do workspace `@agente-window/pty-server`, além de smoke do terminal integrado com comando seguro e sessão sintética | Saída do pacote e resultado real do smoke; preservar terminal humano congelado |
| TypeScript/lint/build | Typecheck do app e demais pacotes, lint pertinente e build de workspaces quando viável; comparar diagnósticos anteriores | Logs; falha por recurso/compilador distinguida de regressão; não omitir erro |
| Persistência | Conversas sintéticas salvar/reabrir, revisão/conflito, troca de workspace e isolamento de histórico/configurações | Conteúdo conferido e ausência de escrita em perfil real |
| Modos/permissões | Perguntar/Planejar read-only; Agente/Editar; Manual/Permitir tudo; opção automática própria, default off, revogação, troca de conversa/pasta e reinício | Backend + UI; payload/histórico/documentos não ampliam consentimento |
| DELETE no Linux real | Arquivo pequeno/grande, milhares de entradas, profundidade, assinatura/prévia, alteração durante espera, recusa, reconfirmação, links, externos, instrução específica e escopo automático | Origem/destino/conteúdo observados em árvore descartável; nunca permanente |
| Lixeira XDG | Bilhete, reserva concorrente, nomes iguais, erros de registro/permissão e restauração seletiva; EXDEV real se houver dois volumes adequados | Outro volume deve recusar sem copiar/apagar; sem volumes, marcar não executado. Não usar Lixeira pessoal |
| Erros e cancelamento | Contexto excedido, autenticação, limite de pedidos, indisponibilidade, DNS/rede, timeout, resposta inválida, SSE truncado, retomada expirada; cancelar antes/durante efeito | UI sai de Trabalhando; efeitos concluídos/incertos preservados; não repetir DELETE automaticamente |
| Browser/E2E integrado | Preparar servidor/stub/perfil/árvore isolados e executar os E2E pertinentes de chat, arquivos, permissões, comandos e regressão existente; incluir `excluir_fatia12.spec.ts` quando satisfeitas suas guardas | Resultados reais e bloqueios separados. Reavaliar assertivas legadas diante de D121/D138, sem alterar contrato vigente para fazer passar |
| Credenciais e fronteiras | Testes de Provedores/D81, separação de casas, Host/Origin local e redirecionamentos | Mesmo isolamento nos dois lados da comparação; nunca usar chaves reais em logs |

**Atenção à abrangência dos comandos:** `sh iniciar.sh test` executa os testes do **Workbench**, não substitui os testes do pacote PTY nem os de runtime. O script raiz `test:all` usa `&&`: se Workbench falhar, o PTY pode nem executar; a Arena deve executar e registrar cada pacote separadamente mesmo nesse caso. Todos os comandos manuais precisam usar o mesmo Node/npm preparado e perfil sintético; não cair no runtime global da Arena sem conferir versões. Testes não autorizam alterar fontes congelados do terminal/Explorer ou fazer correções fora de escopo para obter verde.

Ponto de partida na raiz dos fontes (não é registro de execução):

```sh
sh iniciar.sh install
sh iniciar.sh check
sh iniciar.sh typecheck
sh iniciar.sh test --maxWorkers=1 --minWorkers=1
```

Além disso, executar os testes existentes `platform/scripts/runtime.test.mjs` e o script de teste/typecheck do pacote PTY com o runtime fixado, em isolamento equivalente. Build via ação oficial `build` quando os recursos permitirem. Para E2E, seguir as guardas específicas e o mapa deste documento: **nunca rodar specs destrutivas de fixture contra o projeto real**. Registrar requisito ausente, limite de memória, ausência de browser/stub/volume ou incompatibilidade de biblioteca como bloqueio, sem contornar proteção de produção.

### Falhas Windows que devem ser reavaliadas no Debian

- **Agir: 13 falhas remanescentes** — nove de comandos/shell POSIX da Fatia 13, três de fronteira com separadores e uma de território POSIX. Rodar, conferir resultado e distinguir incompatibilidade do teste de falha real do executor. O funcionamento de comandos no Debian não homologa automaticamente PowerShell no Windows.
- **Bateria ampliada: 54 falhas** — 53 têm o mesmo arquivo/nome no baseline histórico; incluem terminal humano, ícones/tokens/estado visual, worktree, filesystem/Git/search e fronteiras das casas. A adicional de Provedores foi triada como efeito do home sintético dentro do checkout e passou 1/1 fora dele. A triagem e os números históricos estão na seção anterior; a Arena deve produzir seu próprio placar Linux.
- **`App.test.tsx` e lint:** suíte App inteira não comprovada nesta missão Windows; os quatro fluxos pertinentes passaram separadamente. Lint de App contém 20 erros/1 aviso idênticos à referência histórica, sem novos diagnósticos no perímetro alterado. Registrar o que persistir no Debian e não esconder essas exclusões/dívidas.
- **Harness Node 26:** preservar o ajuste de Web Storage do jsdom e o ambiente Node explícito dos testes de transporte. Validar que essas escolhas funcionam no Debian; não removê-las para reutilizar números antigos. Os testes de runtime, instalação, banco e terminal anteriores não demonstram regressão integral do sistema.

### Entrega necessária antes da decisão de avanço

A Arena deve registrar nos canônicos pertinentes: árvore/versão de código realmente testada; runtime/SO/recursos; comandos e recortes; aprovações/falhas/ignorados/bloqueios; comparação por caso; classificação de cada problema como preexistente, regressão comprovada, diferença de ambiente ou inconclusivo, com impacto bloqueante/não bloqueante. **Testes automatizados fornecem evidência dos cenários cobertos, não garantia absoluta de que nada quebrou.** Stubs, Linux e Windows têm alcances distintos.

Depois dos resultados técnicos e manuais, **o dono decide** o aceite/encerramento DELETE e a autorização de avanço. Falhas bloqueantes exigem solução ou decisão explícita; o teste técnico não encerra DEBT-24 sozinho. A Fatia 13 conserva sua homologação histórica. **DP-03 e DP-06 continuam obrigatórios antes da codificação da Fatia 14**, além da sequência D133. Nenhuma Fatia 14/15/M foi iniciada ou autorizada automaticamente por esta passagem.

## 2026-11-03 — padronização do ambiente de execução (D137)


**SPEC e autorização:** o dono autorizou fixar uma versão estável atual de Node/npm, preparar o ambiente, verificar a inicialização e alinhar os canônicos. Depois delimitou o encerramento às alterações de runtime; **a validação automática do condomínio inteiro ficou para a Arena**. Não gerar ZIP, não alterar lógica funcional do terminal nem dados de conversas, não homologar DELETE.

**Configuração adotada:** `platform/runtime.json` fixa Node **26.13.0 LTS** / npm **11.20.0**. Os três manifests de workspace, packageManager, engines, lockfile, `.nvmrc` e `.node-version` concordam. A política npm recusa engines incompatíveis e scripts de dependências não aprovados. `allowScripts` autoriza somente better-sqlite3@12.11.1, node-pty@1.1.0 e esbuild@0.21.5/@0.28.2, já presentes no lockfile. A troca de runtime não alterou versões de bibliotecas.

**Operação:** na raiz, `iniciar.cmd` (Windows) ou `sh iniciar.sh` (Linux/macOS). O inicializador baixa a distribuição oficial e confere SHA-256, usa runtime local em `platform/.runtime`, prepara dependências com `npm ci --include=dev` e verifica SQLite/PTY antes de iniciar o Vite Single Port 5174. Não depende de runtime interno do Codex e não modifica o Node global. Ações: `install`, `check`, `typecheck`, `test`, `build`. O preparo inicial exige internet. Se runtime/arquitetura/lockfile mudar, as dependências são preparadas novamente. Falhas são apresentadas no terminal; não há fallback silencioso para Node antigo.

**Isolamento de testes:** a ação `test` cria perfil próprio em `platform/.cache/test-runs`, aponta configurações e temporários para ele, redireciona `os.homedir()` somente no processo Node dos testes e remove variáveis usuais de credenciais de API do ambiente filho. Não muda o perfil real do usuário. Os resíduos sintéticos ficam para diagnóstico. Isso não fornece automaticamente servidor/stub de E2E nem autoriza rodar specs destrutivas contra o produto real. Comandos manuais fora do inicializador devem preparar isolamento equivalente conforme as seções históricas deste documento.

### Executado nesta tarefa — Windows x64

| Verificação | Resultado |
|---|---|
| Distribuição Node oficial e checksum | Conferidos; Node 26.13.0 e npm 11.20.0 |
| Instalação limpa de avaliação | 613 pacotes; os scripts nativos inicialmente bloqueados pelo npm novo foram aprovados de forma explícita e reconstruídos com sucesso |
| Instalação pelo inicializador no projeto real, já com política explícita | Concluída, 613 pacotes, exit 0; preinstall conferiu a versão; check confirmou SQLite e PTY |
| Testes de coerência/rejeição de runtime | **3/3**, via Node test runner |
| Sintaxe dos scripts JS, parser PowerShell e `bash -n` do inicializador shell | Passaram |
| Node 22.12.0 no verificador | Recusado com orientação para usar o inicializador |
| SQLite descartável | Gravação, fechamento, reabertura e leitura do mesmo conteúdo passaram |
| PTY nativo | PowerShell seguro retornou marcador e código 0 |
| Vite + Chrome na cópia isolada com Node 26 | HTTP atendido, raiz React montada, nenhum erro JavaScript na abertura |
| PTY integrado por WebSocket no mesmo Vite isolado | Abertura e execução de marcador seguro passaram; somente a sessão sintética do teste foi encerrada |

Os testes integrados usaram uma cópia externa e perfil sintético, sem exclusão de arquivos reais ou envio de mensagem ao modelo. A conferência de abertura também foi executada no projeto após a troca. Os resultados focais anteriores da correção DELETE em Node 24 são registros de outra rodada e **não podem ser apresentados como executados em Node 26**.

### Pendências explícitas para a Arena

1. Confirmar o runtime pelo inicializador `check`; executar os testes automáticos existentes do condomínio inteiro em perfil descartável, incluindo a aplicação e o serviço PTY, typecheck, lint e build pertinentes. Não escrever uma bateria paralela para substituir a existente.
2. Comparar falhas com os baselines registrados, distinguindo limitações Windows/POSIX e problemas de mocks de regressões reais. A suíte geral **não foi rodada nesta tarefa**; não declarar zero regressão nem todos os testes verdes pela instalação ter funcionado.
3. Preparar servidores/stubs isolados para os E2E possíveis, respeitando 5174/5175 e a árvore temporária exigida pela spec DELETE. Cenários sem dependências devem ser registrados como não executados, sem apontar testes destrutivos para o repositório ou dados reais.
4. Validar fluxos completos de conversas, provedores reais quando autorizados e disponíveis, atualização visual do Explorer, restauro pela Lixeira e demais cenários ainda pendentes da microfatia. O dono realiza o aceite manual; DEBT-24 permanece aberta.
5. Linux/macOS e ARM64 têm caminho de preparação nos scripts, mas **não foram homologados nesta tarefa**. Linux/macOS requerem curl, tar/XZ e sha256sum ou shasum; a distribuição Linux desta linha de Node requer libatomic. Se não houver binário nativo compatível de dependência, o ambiente pode exigir compilador/SDK/Python; não omitir esse bloqueio nem instalar ferramentas de sistema sem avaliar o ambiente.

**Fontes oficiais consultadas:** [Node 26.13.0 LTS](https://nodejs.org/en/blog/release/v26.13.0) e [política de scripts npm](https://docs.npmjs.com/cli/v11/commands/npm-install-scripts/). O npm da versão adotada bloqueia scripts de dependências não aprovados, por isso uma instalação que apenas termina sem erro não basta para comprovar módulos nativos carregados.

**Entrega por fontes:** preservar configuração, inicializadores, scripts, manifests, lockfile e nove canônicos. Excluir do ZIP manual `node_modules`, `.runtime`, `.cache`, credenciais e conversas pessoais. O dono fará o ZIP; nenhum arquivo ZIP do projeto foi gerado por esta tarefa. Rastreabilidade de commit em 03 e 07. Alterações anteriores da árvore não foram incorporadas automaticamente ao commit de padronização; preservar e revisar seu diff separadamente.

## 2026-11-03 — SPEC focal: tela cinza na abertura por import Node no navegador

- Objetivo: restaurar a abertura da interface em `127.0.0.1:5174`, preservando a reconfirmação DELETE.
- Causa identificada: o barrel público de Agir exporta `server/agir.ts`, que precisa continuar compatível com o navegador; o import novo de `randomUUID` de `node:crypto` interrompe sua avaliação no Vite.
- Escopo: substituir essa dependência no loop pela API Web Crypto disponível no navegador e no Node usado pelo projeto; teste focal de reconfirmação, typecheck, lint e abertura real em Chrome. Sem alterar os executores de disco, PTY, permissões ou dados de sessões.
- Aceite: interface montada e nenhum erro JavaScript na abertura; a reconfirmação ainda gera um ID novo, exige novo aceite e executa com o novo ID. Resultados registrados após a validação.

**Resultado:** corrigido o loop para `globalThis.crypto.randomUUID()`. `npx vitest run src/bairros/2-inteligencia/casas/agir/__tests__/agir.test.ts --maxWorkers=1 --minWorkers=1` passou com **21/21**, incluindo reconfirmação com novo ID e segundo aceite. `npm run typecheck` e ESLint de `server/agir.ts` + `__tests__/agir.test.ts` passaram. Chrome real/headless, perfil descartável, navegação sem interação mutável em `http://127.0.0.1:5174/`: antes HTTP 200, erro de externalização `node:crypto.randomUUID`, 0 filhos em `#root` e 0 botões; depois HTTP 200, 0 erros JavaScript, 1 filho em `#root` e 46 botões. O Vite existente deixou de escutar durante a investigação; foi iniciado novamente em loopback na 5174 para reproduzir e validar. Não foram enviadas mensagens ao modelo nem executados testes destrutivos/E2E de fixture. Esta rodada comprova a abertura e o loop focal, não rehomologa DELETE. HEAD local `fe218b8`, sem novo commit.

> **Leia a §1 antes de rodar qualquer spec.** Specs de fixture (`12*`, `13*`, `14*` menos `14b_git_smoke`) **só na 5175**; na 5174 elas apagam arquivos reais do repo. Um Vite por vez (RAM). Reseed antes de cada spec de fixture.


**Reorganizado:** 2026-10-03 (antigo `26`) · **Atualizado:** 2026-10-30 · **Data original:** 2026-09-29 · **Escopo:** `platform/apps/workbench-v2/` (Playwright + Vitest). **Estado corrente:** o dono declarou o Gate D98 concluído/homologado no Windows; evidência técnica e limites históricos em `§3.8.5`. A Fatia 13 usa a opção A da SPEC 2G/D126: executor one-shot separado do PTY humano, com shell detectado e workspace ativo validado; homologação manual relatada pelo dono, limitada aos cenários registrados em `08`. A investigação e validação focal do fix de descoberta Ollama/Cloud estão em `§3.23`; o dono confirmou a homologação manual do fix, separada dos testes Linux executados pelo agente. Não atribuir testes Windows ao agente nem inferir cobertura exaustiva além do aceite declarado. O Git local não tem remote configurado; o estado oficial do GitHub não foi verificado e não houve push. `.gitignore` cobre dependencies, outputs, caches, env/segredos e artefatos de teste.

**Snapshots abaixo de 3.12–3.16:** resultados e roteiros anteriores a D121 permanecem para histórico. Onde exigem confinamento físico ao workspace, bloquear todas as operações ou provam CAS universal, não são os critérios correntes F2/F4. Use a seção 3.17 D121 ao fim. As seções 3.18–3.21 também são snapshots datados anteriores à decisão D126 e à homologação manual limitada da Fatia 13; não prevalecem sobre o estado corrente acima e §3.22.
**Por que este documento existe:** duas IAs independentes gastaram turnos inteiros redescobrindo as mesmas regras de ambiente, e uma delas **apagou 206 arquivos reais** por rodar a suíte errada contra o servidor errado. Tudo o que está aqui foi vivido, não suposto. Fontes: sessão de trabalho do agente Arena (FATIA-04/05) e a auditoria externa `docs/arquivo_morto/engenharia_reversa/FATIA-05_LAYOUT/05_02_auditoria_externa_suite_e2e_e_raspagem.md`.

---

## 1. Os dois mundos (LEIA ANTES DE RODAR QUALQUER SPEC)

| Mundo | Servidor | O que ele expõe | Quem roda nele |
|---|---|---|---|
| **5174 — repo real** | `npm run dev` (em `platform/apps/workbench-v2`; liga em `127.0.0.1`, porta 5174; `baseURL` padrão do `playwright.config.ts`) | O próprio `/home/user/agente_window` via plugins fs/git | Specs de **shell/terminal** e `sessao_14b_git_smoke` |
| **5175 — fixture descartável** | `FS_TEST_ROOT=/tmp/explorer-fs-fixture npx vite --port 5175 --strictPort` (sem `--host`; bind loopback do config) | A pasta `/tmp/explorer-fs-fixture/e2e-fixture-root/` (semeada pelo teste) | Specs de **módulo** (12, 13, 14, 14b_*, 14c, 14d, 15) com `PLAYWRIGHT_BASE_URL=http://127.0.0.1:5175` |

### ⚠️ Regra de ouro
**Specs de fixture (12*, 13*, 14*, 14b_backend, 14b_changes, 14c, 14d) fazem rename/delete/discard/git-init na árvore que o servidor expõe. Rodá-las contra a 5174 destrói arquivos do repositório real.** Foi assim que `legacy/` (206 arquivos) foi apagado em 2026-09-29 (restaurado via `git checkout`). Nunca omita o `PLAYWRIGHT_BASE_URL` para elas.

Só `sessao_14b_git_smoke` opera de propósito no repo real (cria e apaga `e2e-smoke-<pid>.txt`), e `sessao_11_terminal_interactive_v2` precisa do repo real por causa do PTY.

---

## 2. Inventário completo — 33 arquivos / 195 testes (atualizado 2026-10-17: + `fatia08_modo_abertura` com 4 e + `conversa_fatia09` com 5)

### 2.1 Anti-regressão OBRIGATÓRIA em todo commit da FATIA-05 (`docs/arquivo_morto/24_PLANO_FATIA-05_CHASSIS_RIGHT.md §9`) — 12 suítes / 115 testes
| Spec | Testes | Mundo | Observação |
|---|---|---|---|
| `sessao_11_terminal_pty_real` | 6 | 5174 ou 5175 (não usa fs) | terminal homologado — **intocável** |
| `sessao_11_terminal_interactive_v2` | 3 | **5174** | idem |
| `sessao_12_explorer` | 30 | 5175 | **muta a árvore** (renomeia/apaga/cria) → reseed depois; T9 (X do Open Editors no hover) é flaky, re-rodar |
| `sessao_12_explorer_fs_backend` | 10 | 5175 | exige `seed.txt` intacto → reseed antes |
| `sessao_13_search` | 14 | 5175 | "across M files" ocasionalmente flaky |
| `sessao_13_search_backend` | 6 | 5175 | |
| `sessao_14_editor_anexo` | 16 | 5175 | T10 depende da seed; T13 flaky (`ECONNRESET` visto 1×); 16/16 desde o c2 (RF-09) · **5.7 (`9a11319`, autorizado 2026-10-01): T1/T2/T3/T14/T15/T16 reescritas para as regras novas** — teto 50 % (era 75 %), piso do chat 420, "Detalhes" colapsa na 1.ª aba e é exclusiva com o editor na faixa fina (`collapseDetails()` no preâmbulo); larguras-alvo 330/280 (cabem em 1400 px) |
| `sessao_15_editor_maximize` | 3 | 5175 | **5.7 T30–T32** (`9a11319`): clique real em `seed.txt` (pasta `e2e-fixture-root` começa fechada → helper expande) → editor fino sem F5, Detalhes 0 px, chat ≥ 420 e ≥ 50 % da faixa `.top-right-section`; ⤢ → chat/Side Bar escondidos, anexo ≥ faixa − 12, `editorMaximized` em `workbench.layoutState.v1`, F5 + reabrir mantém; restaurar devolve largura ±2; Browser ativo não bloqueia (mede o **centro** `.main-surface`, pois o Browser divide o PanelGroup com o chat). Só lê a fixture. **Entra na bateria obrigatória (16 suítes)** |
| `sessao_14b_git_changes` | 11 (**9 + 2 skip** desde 5.3) | 5175 | `afterAll` apaga `.git` da fixture → reseed depois · 5.3: SCM lida na Side Bar; T1/T5 `test.skip` (lógica da aba do anexo, D2.60) |
| `sessao_14b_git_backend` | 7 | 5175 | |
| `sessao_14b_git_smoke` | 1 | **5174** | repo real, autolimpa |
| `sessao_14c_diff_minimal` | 6 (**2 + 4 skip** desde 5.3) | 5175 | faz git-init da raiz da fixture; reseed antes · 5.3: T1/T3/T5/T6 `test.skip` (lógica da aba Changes do anexo, D2.60); T2/T4 verdes |
| `sessao_14d_commit_input` | 5 | 5175 | |

### 2.2 Spec da FATIA-05 em construção
| `sessao_15_outline_timeline` | 4 | 5175 | **5.6 T26–T29** (`7d05c7d`): Outline de `outline.ts` (4 símbolos, `aria-level`, codicon, clique → `active-line-number` 6), `.txt` → frase padrão, Timeline de `gitot/hist.txt` (2 commits, clique → diff `hist.txt (sha7)` v1→v2), sem histórico/sem repo → frase padrão. `beforeAll` cria `.git` na raiz da fixture (só `gitot/` commitado) + `outline.ts`; `afterAll` apaga → reseed depois. Diff inline: linhas removidas ficam em `.view-lines.line-delete` dentro do `.editor.modified` — filtrar com `:not(.line-delete)`. **Entra na bateria obrigatória (15 suítes)** |
| `sessao_15_drag_drop_views` | 6 | 5175 | **5.5 T20–T25** (T25 = ícones da Activity Bar arrastáveis, `4e10381`) (DnD Side Bar ↔ Views Panel via `dispatchEvent` + `DataTransfer` sintético — §4.2; T24 abre o terminal só para provar que ele não aceita drop) — **5/5** desde `1f1ed79`; **entra na bateria obrigatória (14 suítes)** |
| `sessao_15_activity_bar` | 21 | 5175 | **T16–T20 (5.4: menu de contexto Move Activity Bar, Left/Right reposicionam, F5 mantém, views/badge com `left`, Top/Bottom desabilitados D2.64; cria fixture git própria `gitab`)** — **21/21** desde `7bd528b` · **5.7: T4b agora exige chat ESCONDIDO no maximizado** (D6); **T8/T9 ganharam espera de painel+foco antes de digitar** — na bateria cheia o texto caía no chat 3× (nunca isolado); 21/21 ×2 depois · T8 flaky 1× antes (busca) · **T10–T15 (5.3: SCM na Side Bar, diff no anexo, coexistência RF-06, badge git.count(), maquete ausente do DOM, Initialize Repository + Open Source Control)** — **16/16** desde `2bd6cc3` · T1 (c1) · T2/T3/T4/T4b-RF-09 (c2) · T5 (c3) · **T6–T9 (5.2: lupa ativa view, Ctrl+Shift+F abre Side Bar no Search, RF-06 resultado abre no anexo sem fechar o Search, foco/estado preservado)** — **10/10** desde `22a1523`; **faz parte da bateria obrigatória (14 suítes)** |

### 2.3 Specs do shell que passam mas NÃO estão na bateria obrigatória — 8 arquivos / 43 testes
`sessao_01_sessions_core` 5 · `sessao_02_sessions_list` 5 · `sessao_03_layout` 5 · `sessao_04_layout_controller` 5 · `sessao_05_single_pane` 6 · `sessao_06_mobile` 5 · `sessao_07_browser_editor` 5 · `sessao_09_bugs_criticos` 5 · `validacao3_sessao03_layout_controller_real` 4 (T4 já foi visto falhando em sessão anterior) · `gate0_validation` 1 · `debug_terminal_toggle` 1. Mundo 5174. Auditoria externa: **verdes** em `ba571dd`. Vale rodar ao fechar cada sub-fase (5.x), não a cada commit.

### 2.4 Os 13 testes MORTOS (5 arquivos + partes de 2) — pré-existentes, commit `75c6686` (2026-09-17)
| Spec | Falha | Por quê está morto |
|---|---|---|
| `sessao_08_filesystem` | 3 de 5 (T2, T3, T4) | espera a árvore demo "Workspace Files" e botões "Escolher pasta real do disco / Trocar pasta" — substituídos pelo módulo Explorer real na FATIA-04 |
| `sessao_10_custom_view_grid` | 3 de 6 (T3, T4, T5) | timeouts de click em F5/persistência da custom view |
| `sessao_11b_visual` | 1/1 | espera 2 abas em tablist "Terminais abertos" (rótulo pré-consolidação) |
| `sessao_11c_clear_active` | 1/1 | espera marcador `MAIN_CLEAR_*` no xterm ativo |
| `sessao_11d_split_sash` | 1/1 | espera `role=separator` "Redimensionar split do terminal" |
| `sessao_11e_theme_states` | 2/2 | espera `[data-pty-session-id$=":0"]` |
| `sessao_11f_context_menu` | 2/2 | ações do menu de contexto do terminal |

Todos testam rótulos/atributos do terminal **anteriores** à homologação `COMITE_HOMOLOGACAO_TERMINAL_V2` (`75c6686`). Mesma família das **9 falhas do Vitest** em `src/components/terminal/__tests__/TerminalPanel.test.tsx` (espera `role="region"` "Terminal"; `VSCodeTerminal.tsx` renderiza `aria-label="Painel Inferior"`).
**Destino decidido (2026-10-14, D74 — faxina em 2 ondas):** **onda 1** — os 13 E2E mortos são marcados como `skip` na **FATIA 07** (registro preservado; **não apagar**); **onda 2** — as **9 falhas do Vitest** (`TerminalPanel.test.tsx`, P4) são consertadas na **FATIA 16 — Terminal 2.0** (pós-D95), junto do transplante. Até as fatias correspondentes abrirem: **não gastar tokens investigando-os**; contam como "pré-existentes" e ficam fora do critério de verde.

**Onda 1 ✅ EXECUTADA (2026-10-15, FATIA 07, commit `9985b9e`):** os 13 viraram `test.skip` com 2 linhas de comentário acima de cada um (apontando este §2.4 e a FATIA 16, pós-D95). Skips da suíte: **6 → 19**. O contrato anti-trapaça (`src/__tests__/e2eAssertionContract.test.ts`) passou a aceitar `test.skip` como declaração de teste — e **endureceu**: spec com 100 % dos testes em quarentena precisa citar `docs/09` (senão reprova) — quarentena nunca silenciosa (**D79**). Confirmação Playwright: `sessao_08`+`sessao_10` = 3✓/6 skip/2✗ e `sessao_11*`+`sessao_05` = 13✓/7 skip/2✗ (as ✗ são as pré-existentes da §2.6).

### 2.5 Números esperados hoje
- **Baseline global histórico no HEAD `f2ff5a3`:** `npx vitest run` → **722 passed / 9 failed / 16 skipped**. As 9 falhas eram preexistentes em `TerminalPanel.test.tsx`; os 16 skips são os débitos D2.60. Mudança nesses 9/16 exige investigação; o número de pass pode crescer com testes novos. Os gates focados atuais do HEAD `a65a246` estão no cabeçalho e na §7.
- **Baseline 2026-10-15 (HEAD `9985b9e`, pós-FATIA 07 parcial):** `npx vitest run` → **730 passed / 12 failed / 16 skipped (758)** · typecheck **0**. As 12 falhas são todas pré-existentes (provadas com `git stash` no início da FATIA 07): **9** em `TerminalPanel.test.tsx` (P4 — onda 2 da D74 na FATIA 16 (pós-D95)) + **1** `iconLabels.test.ts` + **1** `themeTokens.test.ts` + **1** `visualStates.test.ts`. Os 16 skips são os débitos D2.60. O `pass` subiu 722 → 730 (4 testes novos da FATIA 07 + 1 do contrato + 3 de outra origem); nenhum teste novo falhando.
- **Falhas E2E pré-existentes FORA da lista §2.4 (triagem 2026-10-15) → §2.6:** 7 testes que falham **igual** no HEAD e em `e02e486` (A/B) mas **não** estão no §2.4 — portanto **não** foram marcados (marcá-los seria estender a onda 1, decisão do dono pendente).
- **Bateria §9 (14 suítes):** 5175 → 15 (16) · 13_search (14) · 13_search_backend (6) · 14 (16) · 14c (2 + 4 skip) · 14d (5) · 14b_git_changes (9 + 2 skip) · 14b_git_backend (7) · 12_explorer_fs_backend (10) · 11_terminal_pty_real (6) · 12_explorer (30); 5174 → 11_terminal_interactive_v2 (3) · 14b_git_smoke (1). **Verde duas vezes** na 5.2 e na 5.3 (pré e pós-commit).
- **Typecheck:** `npm run typecheck` (tsc -b --force) → **0 erros**. Não use `npx tsc` (sem node_modules instala pacote errado).
- **E2E completo** (auditoria externa em `ba571dd`, sem spec 15): 166/180 = 167 não-mortos verdes + 13 mortos + 1 flaky (12_explorer T9).

### 2.5.1 Baseline FATIA 08 (HEAD `fde5f0f`, 2026-10-15)
- `npx vitest run` → **765 passed / 12 failed / 16 skipped (793)** · typecheck **0**. As 12 falhas são **exatamente as mesmas** da linha anterior (9 `TerminalPanel` + `iconLabels` + `themeTokens` + `visualStates`). O `pass` subiu 730 → 765: **+37** dos testes da casa nova (registro 6, repositório 13, sonda 13, fronteira LEGO 5) **−2** do `src/server/providers.test.ts`, removido junto com o código legado.
- **E2E da fatia:** `provedores_fatia08.spec.ts` **6/6** (ver §13) · `conversa_fatia09.spec.ts` **5/5** (FATIA 09 — streaming+Markdown+rodapé · Parar · F5+isolamento · erros honestos+varredura de chave · troca de provedor; roda contra o mesmo stub 4599 com o fio padrão de **600 ms/pedaço** e o cenário **LENTO** de 700 ms ativado pela palavra `LENTO` no pedido; caso (d) timeout 60 s é unit da C2, nota no spec).

### 2.5.2 Baseline 2026-10-17 (HEAD `f7b9035`) — pós A1 + D88 e homologação da FATIA 08
- `npx vitest run` → **767 passed / 12 failed / 16 skipped (795)** · typecheck **0**.
- As **12 falhas são exatamente as mesmas** de sempre: **9** `TerminalPanel.test.tsx` + `iconLabels` + `themeTokens` + `visualStates`. **Prova de que são pré-existentes:** A/B com `git stash` em 17/10 — **12 antes e 12 depois**, nos mesmos 4 arquivos.
- O `pass` subiu **765 → 767**: **+2** testes novos de persistência (D88) — `centerEditorMaximized` nasce em anexo e é lembrado no reload; layout antigo (sem a coluna) migra para anexo.
- **Trava nova (a que faltava no DEBT-04):** `e2e/fatia08_modo_abertura.spec.ts` — **4/4** (`T1` geometria da landing com aba aberta · `T2` editor maximizado → Provedores maximizado · `T3` reload preserva o último modo · `T4` padrão de fábrica = anexo).
- **Regras aprendidas nesta rodada (não repetir o erro):**
  1. O **contrato anti-trapaça** (`e2eAssertionContract.test.ts`) exige `test(` com **2 espaços** no início da linha; spec fora da convenção reprova a suíte.
  2. A **fixture de provedores** precisa estar em **v2** (`{"versao":2,"ativo":null,"provedores":{}}`); em v1 a tela mostra "Formato não reconhecido".
  3. A primeira execução de uma spec nova costuma falhar **por Vite frio** (compilação na primeira visita) — re-rodar antes de investigar.
  4. Specs que usam o stub de provedor exigem o **stub na 4599 no ar**; sem ele, T2/T4/T5 da bateria 08 falham por conexão recusada (não é regressão).

### 2.6 Falhas pré-existentes FORA do §2.4 — triagem 2026-10-15 (decisão do dono pendente)
Encontradas ao rodar a suíte com o seed de sessões correto (ver §3.6). **Não** estão na lista canônica do §2.4, então **não** foram marcadas como `skip` (seria estender a onda 1, D74). Cada uma foi conferida no **A/B `e02e486`** (falha idêntica nos dois estados → pré-existente, não regressão da FATIA 07):

| Spec | Teste | Sintoma (15/10) |
|---|---|---|
| `sessao_01_sessions_core` | T2 — "Nova sessão cria exatamente uma" | o clique em "Nova sessão" **abre a landing** e a linha nasce só no envio; o teste espera a linha na hora (expectativa anterior à landing atual) |
| `sessao_01_sessions_core` | T3 — "ativa persiste após F5" | com 5 sessões no banco, o ativo volta para outra sessão após o F5 (passa com 3 – sensível à composição do seed/timing de persistência) |
| `sessao_08_filesystem` | T1 — "detecção da File System Access API" | espera uma aba **"Files"** que não existe desde o Explorer da FATIA-04 (mesma família do T2–T4 do §2.4) |
| `sessao_09_bugs_criticos` | T5 — "arrastáveis + fixar/arquivar (R-085)" | timeout de 30 s no caminho do menu de contexto |
| `sessao_10_custom_view_grid` | T1 — "AI Customizations cobre Aux" | a `.auxiliary-bar` fica **hidden** após "Abrir alterações"; o teste espera visível |
| `sessao_05_single_pane` | T2 — "aba Browser esconde o detail panel" | a `.auxiliary-bar` **continua montada** (count 1, esperado 0) |
| `sessao_05_single_pane` | T6 — "resize só na Sessions Part" | o chat não absorve o delta de 240 px (absorveu menos de 200) |

**Leitura:** T1 do `sessao_08` parece da mesma família morta do §2.4 (aba "Files" pré-FATIA-04); T1 do `sessao_10` e T2 do `sessao_05` discutem a **visibilidade da Aux** — podem ser a **mesma causa raiz** (uma real, a investigar). T2/T3 do `sessao_01` e T5 do `sessao_09` parecem **expectativa desatualizada/timing**. Nada disso é da FATIA 07; decidir quando abrir a fatia que tocar cada área (**FATIA 16/17 (pós-D95)**) — ou marcar como `skip` com registro, se o dono autorizar a extensão da onda 1.

#### Investigação dos 2 suspeitos da Aux (2026-10-15, ordem do dono — "opção C"): **veredito = expectativa morta, não bug**
Método: leitura do código + sonda `validacao_fatia07/sonda_05_aux_bar.cjs` (Playwright, observação pura) + decisões homologadas. **Fatos medidos ao vivo** (0 pageerrors):
| Passo | `.auxiliary-bar` | Abas do editor |
|---|---|---|
| boot | no DOM, `display:flex`, **largura 0 px** | nenhuma |
| "Abrir alterações no editor" | igual (largura 0) | abre **aba** `diff` "Branch Changes" (selecionada) |
| "Abrir navegador no editor" | **continua montada** | abre **aba** `browser` "Browser" (selecionada) |

**Por que os testes estão velhos:** a coluna "Detalhes" da `AuxiliaryBar` foi **removida de vez** (5.8-c1, 2026-10-02 — D2.50), a homologação 5.7 fixou "**fechar aba nunca desmonta a AuxiliaryBar**; **sem 'Detalhes' com 0 arquivos"** e o campo `auxiliaryVisible` é hoje **constante `false`** no shell (D2.72 — limpeza reservada à FATIA 18 (era 14 pré-D95), "só limpeza"). Hoje a `.auxiliary-bar` é **a casca do Editor Anexo**: sempre montada quando o módulo existe (Regra 10: `display`), recolhida com largura 0. E "Abrir alterações" abre **aba** no editor por decisão (E10/R-083: "a Changes pill revela explicitamente o editor"). Os dois specs são de **17/09** (`75c6686`) — **anteriores** à remoção.
→ **`sessao_10 T1`** espera a coluna antiga **visível** ao abrir alterações; **`sessao_05 T2`** espera a coluna antiga **desmontada** ao abrir o navegador. Ambos contradizem decisões já homologadas.

**Aplicado (15/10, D80 — decisão do dono, opção "só os 2"):** `sessao_10 T1` e `sessao_05 T2` estão em **quarentena `test.skip`** com nota (registro preservado; "expectativa morta, sem conserto previsto"). Os **5 restantes continuam vermelhos** e registrados nesta §2.6 — dois deles podem ser problema real (`sessao_09 T5` arrastar/fixar e `sessao_01 T3` sessão ativa após F5) e por isso **não** foram silenciados. Skips da suíte E2E: **19 → 21**.

---

## 3. Receita do ambiente (por turno — o sandbox é recriado a cada mensagem do usuário)

O que **some** entre mensagens: `node_modules`, browsers do Playwright, runtime do code-server (`/home/user/.cache`), `/tmp` (fixture), todos os processos. O que **fica**: arquivos em `/home/user` fora das pastas de cache.

### 3.1 Instalar
```bash
cd /home/user/agente_window/platform && npm install            # ~1–2 min
cd apps/workbench-v2 && npx playwright install chromium         # + sudo npx playwright install-deps chromium se faltar lib
sudo sysctl -w fs.inotify.max_user_watches=1048576 fs.inotify.max_user_instances=1024
```
### 3.2 Servidores — sempre via `start_process` (nunca em bash de fundo), bind compatível com o escopo
- Fixture: `FS_TEST_ROOT=/tmp/explorer-fs-fixture npx vite --port 5175 --strictPort` (sem `--host`; `vite.config.ts` mantém `127.0.0.1`).
- Repo: `npm run dev` (em `platform/apps/workbench-v2`, `127.0.0.1:5174`). Não sobrescrever Host/bind com flags externas.
- **Estado de segurança atualizado (F1, 2026-10-26):** Vite/preview usam loopback e boundary local valida Host/Origin; grants/contexto de sessão/workspace são server-side. Na fixture isolada, GET same-origin 200; PUT cross-origin 403; POST sem Origin 403; Host inválido 403; upgrade WebSocket PTY com Origin hostil rejeitado. Nenhum processo LAN/code-server foi iniciado. O registro D105 abaixo descreve a inspeção estática anterior à alteração, não o estado atual.
- `/home/user/restore-code-server.sh` continua usando `--bind-addr 0.0.0.0:8080 --auth none` quando executado; code-server é ambiente de medição separado, não proteção das APIs do produto, e não deve ser iniciado/alterado sem escopo explícito. O PTY server usa `PTY_HOST || 127.0.0.1` como padrão no código; serviço standalone não foi alterado nem testado nesta F1. Acesso local e autorização por operação são requisitos separados (D103/D105).
- **Aquecer** com uma carga manual antes da bateria (cold-start Vite+Monaco > 30 s de timeout do 1º teste).
### 3.3 Reseed da fixture (antes de CADA spec de fixture)
Não apague a raiz `/tmp/explorer-fs-fixture` — o watcher do Vite 5175 morre e a 1ª requisição falha. Apague **só o conteúdo** e re-semeie. Função pronta: `reseed()` em `platform/apps/workbench-v2/run-antiregressao.sh` (`bash -c 'source <(sed -n "/^reseed()/,/^}/p" run-antiregressao.sh); reseed'`).
### 3.4 Ordem da bateria §9 que cabe na RAM (~1,9 GB, sem swap)
1. code-server 8080 **desligado**.
2. Subir 5174 → rodar `sessao_11_terminal_interactive_v2`, `sessao_14b_git_smoke` (`--workers=1`) → **derrubar 5174**.
3. Subir 5175 → para cada spec: reseed → `PLAYWRIGHT_BASE_URL=http://127.0.0.1:5175 npx playwright test e2e/<spec> --workers=1 --reporter=line`.
4. `npm run typecheck`; `npx vitest run`.
5. Religar o 8080 no fim (`/home/user/restore-code-server.sh` com `TMPDIR=/home/user/.cache/tmp`, ~2–3 min).
`run-antiregressao.sh` faz o passo 3 em série; os itens do passo 2 ele espera já no ar — **não deixe os dois Vite juntos durante 14/14c** (§4.1).
### 3.5 Comandos que valem
- Um spec: `npx playwright test e2e/sessao_14c_diff_minimal --workers=1 --reporter=line` (o `-g` vazio roda a suíte inteira; o glob `sessao_12_explorer` também casa `_fs_backend`).
- Sempre `timeout ≤ 700` no wrapper e saída para arquivo de log quando a suíte for longa (o pipe morre com o wrapper e perde o resumo).
- Órfãos após interrupção: `pgrep -f "playwright test|workerProcessEntry|chrome-headless-shell"` e matar por PID (**nunca** `pkill -f` com padrão que case o próprio shell).
- Print de tela sem travar: `node shot.tmp.mjs <url> <png>` (utilitário local, não versionado) ou Playwright com `clip` e esperando `.agent-sessions-workbench` — `networkidle` nunca fica idle com o Vite.

### 3.6 Seed de sessões para os specs de 5174 (descoberto em 2026-10-15) — senão, falha em massa
`resetApp` (`helpers.ts:58`) espera `.session-row`: **sem ≥1 sessão no banco, toda spec falha** (foi a causa das "18 falhas" da triagem da FATIA 07). Receita que ficou verde:
1. **5 sessões** (o `sessao_01 T1` exige **≥5** linhas), **todas na mesma pasta** e essa pasta **dentro da raiz do 5174** (`repoRoot = /home/user/agente_window` — `vite.config.ts`; na prática usei `platform/apps/workbench-v2`).
2. **Por que a mesma pasta:** a raiz ativa do `explorer-search` é a pasta da **sessão ativa**; pasta de outra sessão fora dela → `GET /fs/list` responde **403** e specs que conferem o console (`sessao_01 T5`, `sessao_11_terminal_pty_real T1`) falham por tabela. Com o seed em `/tmp` isso acontecia — **não** é bug do produto.
3. **Persistência atrasada:** depois do Enter na landing, esperar **~2,5–3 s** antes de fechar o navegador, senão o `PUT /api/sessions` **não sai** e o banco fica vazio. Com sessões já existentes, abrir a landing exige clicar em **"Nova sessão"** (`landingVisible = newSessionLanding || !hasSessions`).
4. **Banco:** `~/.agente_window/agente_window.db` (tabela `sessions`); conferir com `GET /api/sessions`; limpar com `DELETE /api/sessions/<id>?force=true`. **Cuidado:** `sessao_09 T3` apaga uma sessão no meio da rodada — re-semear entre lotes.

### 3.7 Régua pós-MVP — 08→09→10→11→12 em série (receita 20/10, +12 em 21/10 C2)
- **Browsers:** `PLAYWRIGHT_BROWSERS_PATH=/opt/playwright/browsers` (já vem com chromium) — `npx playwright install` FALHA (lock sem permissão) e não é preciso.
- **Stubs (fora do repo, `start_process`):** `node /home/user/uploads/stub_provider.cjs` (4599 — 08/09) + `node /home/user/uploads/stub_agir.cjs` (4610 **v3+12** — 10/11/12; v3 tem `TETO_INFINITO`, a 12 somou os cenários `EXCLUIR_*`).
- **Vite:** `AGENTE_WINDOW_PROVIDERS_PATH=/tmp/prov-fixture/providers.json AGENTE_WINDOW_SETTINGS_PATH=/tmp/f11-e2e-settings.json npm run dev` (local-only em `127.0.0.1:5174`; a 08 **amarra** o caminho `/tmp/prov-fixture/providers.json` — outro caminho = 6 fails no beforeEach; `mkdir -p /tmp/prov-fixture` antes).
- **Ordem canônica OBRIGATÓRIA** (uma spec por comando — múltiplos posicionais o Playwright ignora): `provedores_fatia08` → `conversa_fatia09` → `agir_fatia10` → `teto_fatia11` → `excluir_fatia12`. Esperado: **6/6 + 5/5 + 5/5 + 2/2 + 5/5 = 23/23**.

  > 🔴 **NOTA DE CORREÇÃO — D128/DEBT-24 (2026-10-31). O placar "23/23" desta linha NÃO descreve o código atual.** A spec `excluir_fatia12` afirma exclusão **real** (`expect(existsSync(\`${PASTA}/alvo.txt\`)).toBe(false)` + leitura de volta em `~/.local/share/Trash/files/` + `.trashinfo` com o caminho de origem), mas o executor hoje retorna falha fixa (`discos.ts:271` · `lixeira.ts:17-21`). **A spec não pode passar** — **dedução de leitura de código, NÃO observada em execução** (nenhum teste foi executado nesta missão; a spec é destrutiva por construção e o dono proibiu executar exclusões). **A spec permanece ATIVA, sem `skip`, sem `fixme` e sem marca de quarentena** (verificado), enquanto `__tests__/excluir.test.ts` foi reescrito para afirmar o comportamento oposto (`describe('excluir — fora do escopo desta missão e fail-closed')`) — **dois artefatos contraditórios sobre o mesmo comportamento, sem registro da contradição**, contra o espírito de **D79** (*"quarentena de teste nunca é silenciosa… precisa citar o registro"*). **Este mesmo arquivo já contém a informação correta em §3.x/L470 e L502** (*"exclusão não implementada"*; *"Lixeira/exclusão e prévia não acessam o disco e falham fechado"*) — **prevalecem essas**, não o placar desta linha. **A régua esperada passa a ser 18/18** (`6/6 + 5/5 + 5/5 + 2/2`) **até** que DEBT-24 seja resolvida e a spec volte a passar, **ou** que ela seja quarentenada **com registro** aqui. ⏳ Destino pendente de aprovação do dono. Ver `docs/arquivo_morto/investigacao_memoria_fatias_m/15_TASK06_DIAGNOSTICO_FATIA13_EXCLUIR_E_ALINHAMENTO.md` §3.4.
  > 🟢 **RESOLUÇÃO — D132/D136 (2026-10-31, Task 07). O dono aprovou a R1 e a contradição foi resolvida pela RESTAURAÇÃO, não por quarentena nem por máscara.** `lixeira.ts` recuperou o corpo (base `90fe21d`, a versão homologada por D97) e `discos.ts` voltou a chamar `moverParaLixeira`. **Os três artefatos voltaram a concordar:** o E2E `excluir_fatia12` (que **sempre afirmou exclusão real e estava certo**) · `excluir.test.ts` e `lixeira.test.ts` (**restaurados das versões homologadas + provas das correções K1/K2/K3**; 3→13 e 3→19 testes) · e o bloco F2 de `rotas.test.ts`, que **abençoava a regressão** (`previa` = *"exclusão não está disponível"*, `tool_result` = *"Exclusão bloqueada"*) e **passou a afirmar o comportamento real**, com a nota explicativa preservada dentro do próprio teste (40→41 testes). **A régua volta a ser 23/23 no papel — mas o E2E continua NÃO EXECUTADO neste ambiente** (falta `uploads/stub_agir.cjs`, sem browsers do Playwright, `/tmp` × `$HOME` em dispositivos diferentes). **O que foi executado de verdade:** suíte `agir` **137 passaram / 4 skipped / 0 falharam**, `tsc` exit 0, `eslint` nos cinco arquivos exit 0, e a **suíte completa antes × depois com os mesmos 14 testes falhando nas duas rodadas** (nenhum em `agir`). Placar em §3.25. **Nada foi quarentenado e nenhum `skip` novo foi criado.**
- **Por que a ordem importa (DEBT-21):** as specs dividem o armazém persistente (`.db` + memória do Vite + `*.jsonl`, sem fixture): sobras `AGIR-E2E-*`/`TETO-E2E-*`/`EXCLUIR-E2E-*` com pasta apagada quebram a 09 (clica a 1.ª linha → 409 workspace), e a T4 da 09 semeia bolhas "Chave inválida (erro 401)" que quebram a T4 da 08 (assert página-inteira). Higiene: DELETE nas sobras via `/api/sessions/<id>?force=true` antes da 09; neutralizar o texto nas `.jsonl` se a 08-T4 reclamar (Vite parado). **NUNCA zerar o banco** (`resetApp` exige ≥1 `.session-row` — banco zerado = falha em massa) e **NUNCA semear via `PUT /api/sessions`** (corpo mínimo quebra o boot da UI) — seed só pela UI (§3.6).

### 3.8 D98/PERF — investigação técnica e evidência inicial (2026-10-28; gate aberto)

**Autorização e limites.** Em 2026-10-28 o dono autorizou explicitamente a investigação sem o antigo pré-gate de validação documental. Isso liberou investigação técnica: SCM + Explorer juntos, traces/instrumentação do app real, fixtures descartáveis e protótipo temporário. Em 2026-10-29, após homologar manualmente os objetivos principais de desempenho/funcionamento D98, o dono autorizou seis correções funcionais estreitas pós-homologação. Essa ordem não reabre otimizações, não autoriza Fatia 13/iniciativas M, push nem enfraquecimento de F1–F5-B; a aprovação de desempenho não equivale ao encerramento do Gate. As correções e evidências estão em §3.8.5. A hipótese histórica de que “Git é rápido e a UI é gargalo” não é tratada como fato sem separar as etapas.

**Baseline e ambiente.** Branch `docs/capacidades-d102-alinhamento`, HEAD de código da rodada `59dfc32c99417136c9817984c81456803f296e58`; Linux x86_64/kernel 6.1.158, Node 20.20.2, Git 2.47.3, Vite 5.4.21, Playwright 1.63.0, Chromium Playwright revision 1243. RAM visível 1.982 MiB, sem swap; em uma tentativa Explorer 5k havia ~190 MiB disponíveis. Aplicação de teste somente em loopback **5175**, com `FS_TEST_ROOT=file:///tmp/d98-fixtures/...`; 5174 não foi usado. Fixtures criadas em `/tmp/d98-fixtures` (repos Git sintéticos, arquivos untracked; raízes e conteúdos descritos no pacote de evidências). HOME isolado em `/tmp/d98-home`. Nenhum projeto/dado real do usuário foi tocado. Code-server permaneceu parado. Após medições, servidor, Chromium e harnesses temporários foram encerrados/removidos.

**Protocolo e repetições.** SCM e Explorer foram exercitados no app via Playwright/CDP com trace real; cada sessão de UI é uma execução medida, portanto não há distribuição/repetições independentes para esses números. O isolamento de `GitHost`, `buildGroups`, parser, CLI e HTTP usou 7 amostras warm e p50; houve outliers compatíveis com JIT/GC. O harness `ChangesList` executou uma vez por combinação de volume/modo; o lado “real” importa o componente `ChangesList` atual, recebe o JSON real de `/git/status` e usa `buildGroups`; o protótipo cria uma janela visível temporária com o mesmo payload/API/fixture, mas não tem paridade completa de markup, interações/acessibilidade ou shell. Não é prova de ganho final do produto. Os traces/JSON sem alteração estão em `docs/arquivo_morto/auditorias_2026-10-28/d98/raw/`; fixtures podem ser recriadas pelo `generate-fixtures.mjs` no mesmo diretório.

**SCM/Git — etapas isoladas.** Medianas p50 em 7 amostras warm, por volume:

| Etapa medida | 5k | 10k | Observação |
|---|---:|---:|---|
| `GitHost.status` | 20,116 ms | 33,308 ms | Serviço local e fixture do cenário; não equivale ao tempo de UI. |
| `buildGroups` | 3,059 ms | 5,319 ms | Derivação dos grupos SCM em memória. |
| `parsePorcelainV2` | 0,290 ms | 0,611 ms | Parser isolado; outliers não entram na mediana. |
| Git CLI `status` | 6,169 ms | 9,999 ms | Etapa/processo diferente da API. |
| `POST /git/status` HTTP | 36,376 ms | 53,514 ms | Payload JSON de 650.045 B / 1.310.045 B; não comparar diretamente com CLI. |

**SCM — app e componente.** Na sessão do app real com 1k recursos: 1.000 entries, 1.002 linhas, 20.558 nós DOM. Seleção do workspace: 482 ms; view SCM pronta: 648 ms. Refresh: HTTP 412 ms, até paint 460 ms; scroll até dois `requestAnimationFrame`: 61 ms. Foram vistas três respostas `/git/status` de 130.045 B/1.000 entradas, com durações aproximadas 85, 30 e 4 ms. O trace tem 48.403 eventos (9.018.561 B descomprimidos; 708.115 B gzip). Foram observados 7 long tasks de 69–309 ms; o trace completo cobre boot, troca de workspace, seleção SCM e refresh, portanto esses tempos **não** são atribuídos todos ao SCM. Houve 52 commits React até a leitura após montagem e 54 ao fim; a instrumentação registra timestamps/contagem, não duração individual de commit. O indicador `crashed: true` sem timestamp não permite determinar se ocorreu durante a sessão ou no encerramento. Uma tentativa do app completo em 5k chegou ao badge `Source Control (5000)`, mas a view resultou em `Target crashed`; não houve trace/dump que prove OOM ou causa.

No harness isolado do `ChangesList` atual, 1k montou 1.002 linhas/20.052 nós de documento; React Profiler `actualDuration` 182 ms e long tasks de 192 e 106 ms. Em 5k montou 5.002 linhas/100.052 nós; `actualDuration` 998 ms, long tasks de 1.037 e 793 ms, JS heap CDP ~50,3 MB. O protótipo temporário, com 1k/5k/10k no mesmo payload por volume, manteve 26 linhas visíveis e ~370 nós no DOM, `actualDuration` inicial de 12,7 / 12,6 / 12,8 ms; ao rolar em 1k/5k, renderizou 26 linhas, ~382 nós e atualizações de 8,5 / 6,5 ms. Em 10k o JSON tinha 10.000 entries/1.310.045 B; no modo virtualizado não houve erro de console nem long task observada. Este A/B é evidência forte de que a lista atual cria custo de montagem proporcional à quantidade de linhas **no componente isolado**; as cifras do protótipo não garantem equivalência visual/funcional ou desempenho ponta a ponta. Os tempos de API foram uma amostra por página (p.ex. 14/15,3 ms em 1k e 39,2/79,8 ms em 5k); não são comparação estatística.

**Explorer — app real 1k.** Expandir `children-1000` levou 10.423,51 ms. Durante a expansão: 2 chamadas `/fs/list` iniciadas/concluídas e 1.004 `/fs/stat` iniciadas, com 891 respostas observadas; na sessão, 1.008 stats iniciadas, 895 respostas e 113 erros `ERR_INSUFFICIENT_RESOURCES`. A UI mostrou 1.003 linhas e 11.562 nós DOM, mas a presença das linhas **não** comprova que todos os metadados foram obtidos. Foram observadas 7 long tasks durante a expansão, máximo 368 ms; scroll até dois frames 66,87 ms; JS heap reportado ~33,95 MB. Trace: 88.374 eventos (16.140.833 B descomprimidos; 1.218.837 B gzip).

A tentativa Explorer 5k expirou após 60 s esperando `.agent-sessions-workbench` durante o boot; o `body` estava vazio, ocorreu uma falha `ERR_INSUFFICIENT_RESOURCES` e não houve `/fs/list` nem `/fs/stat`. O processo começou com memória disponível baixa (~190 MiB). Não chegou à expansão, não é uma medição 5k do Explorer e não prova que o produto falhe nessa escala; causa entre limite do sandbox, Chromium ou boot do app permanece indeterminada.

**Código observado e interpretação causal provisória.** `src/modules/explorer-search/core/treeState.ts`, em `TreeState.ensureResolved`, lista filhos e chama `fs.stat` para cada entrada em um `Promise.all` sem limite; `browserFsPort.ts` encaminha cada `stat` por HTTP. Isso explica estruturalmente a amplificação N-por-filho e é coerente com os 1.004 pedidos e 113 erros reais observados. Confiança **alta** de que esse padrão gera fan-out e contribuiu para erros/latência; **média** de que seja a causa predominante dos 10,4 s, pois transporte, serviço filesystem e render ocorrem na mesma janela e não foram isolados por intervenção controlada. `ChangesList.tsx` mapeia todos os recursos em DOM; `ExplorerView.tsx` achata/mapa todas as linhas visíveis. O A/B isolado sustenta com confiança **alta no componente SCM** que o render eager escala com N; confiança **média** de que ele explique sozinho o crash do app completo em 5k. Não há evidência suficiente para atribuir a causa do crash SCM 5k nem para afirmar que Git, React, DOM ou filesystem isoladamente expliquem todo o travamento. Nenhuma métrica confiável de CPU do processo/sandbox foi capturada; JS heap não equivale à memória residente total.

**Critérios para uma SPEC quantitativa futura.** Antes de propor limiares, repetir em ambiente com folga de memória, ao menos 3 execuções independentes por volume e ordem A/B controlada para SCM e Explorer (1k/5k/10k quando suportado), preservando failures; separar API/Git, `list`, `stat`, filas/concorrência, transformação, commit/render e paint. Capturar CPU e RSS do processo por método confiável, heap, long tasks, linhas/nós DOM, p50/p95, erros, tempo até utilizável e responsividade durante scroll/refresh. Validar funcionalidade, seleção, teclado, ações, ordenação, cancelamento e estado de erro do protótipo antes de qualquer escolha de arquitetura. Só então derivar em SPEC metas explícitas de tempo/erros/recursos com justificativa e testes de regressão; aguardar aprovação do dono antes de produção. Esta rodada não define metas, não aprova arquitetura e não fecha D98.

**Não fazer:** não usar 5174/projetos reais; não alterar produção; não iniciar Fatia 13 ou iniciativas M; não misturar pendências F1–F5-B com D98; não declarar a tentativa Explorer 5k como resultado; não transformar protótipo, benchmark sintético ou hipótese em causa provada/homologação. Parar para revisão independente após entregar a síntese.

### 3.8.1 D98 — validação independente Windows (2026-10-28; sem otimização de produção)

**A. Baseline/ambiente.** Branch `docs/capacidades-d102-alinhamento`, HEAD `fd913db3d442511ae40a1d94ea2a2dfaaab88f4e` confirmado; código de produção idêntico ao baseline anterior `59dfc32`. Havia uma edição local preexistente no último parágrafo do reteste Windows F1–F5-B; foi preservada separadamente. Windows 11 Pro 23H2/build 22631.6199, i5-10400 (6 cores/12 threads), RAM visível 16.602.528 KiB (~15,83 GiB); livre no snapshot durante o piloto 1.520.528 KiB (~1,45 GiB), sem medição contínua do mínimo. SSD SATA Kingston SA400S37240G, C: NTFS, ~9,94 GB livres no início. Node 24.16.0, npm 11.13.0, Git 2.44.0.windows.1, Edge headless 156.0.4314.50, viewport 1400×900. Máquina compartilhada com outros processos; não foi obtido ambiente Windows ocioso nem desativado antivírus/indexação. Não há evidência que atribua um resultado específico ao antivírus. Nenhuma configuração global alterada.

**B. Critérios consultados.** D98/D99 e autorização de 28/10 em `05`; micro-fatia PERF em `06`; protocolo `09 §3.8` e D101 §3.10; homologação humana em `08`. Investigar SCM+Explorer juntos, conferir hipótese com trace e protótipo em fixture, separar backend/render/recursos, derivar SPEC quantitativa e aguardar aprovação. Não existe SLA numérico aprovado. Terminal, App, Explorer core/server e demais fontes de produção permaneceram intactos. Fatia 13, iniciativas M e F1–F5-B não foram abertos nem corrigidos.

**Pacote/reprodução:** `arquivo_morto/auditorias_2026-10-28/d98/windows/README.md`, scripts, `results-summary.json`, `environment.json`, `manifest.json` e `raw/` (JSON/logs comprimidos sem reserialização; traces CDP gzip originais). Dados temporários e fixtures fora do repo: `C:\Users\Usuario\.codex\visualizations\2026\10\27\01a17f37-97c4-74a2-87bb-d6fbbbe5b243\d98-windows-20261028`. Nenhum arquivo pessoal, provedor ou credencial real acessado. Um Vite por vez, somente 127.0.0.1:5175, HOME/USERPROFILE/arquivos de configuração isolados. `start_process` não está disponível nesta sessão; subprocessos Node controlados, com timeouts de operação, encerrados ao final.

**Método.** Fixtures SCM com 1k/5k/10k arquivos untracked e um sentinel tracked; Explorer com duas pastas de 1k/5k arquivos. Um piloto manteve os 6k untracked, como o gerador Linux; para o A/B principal os arquivos do Explorer foram commitados somente no repo fictício, separando o custo da lista SCM oculta. Essa diferença impede comparar diretamente o tempo Windows com os 10,4 s Linux. O Windows não recebeu o protótipo Linux (não versionado); foi criado outro, reutilizando o markup e callbacks atuais das linhas SCM, sem biblioteca nova.

Instrumentação e experiências são transformações de módulos em memória por plugin Vite externo, não edições nas fontes. Explorer: mesmo wrapper de medida nos dois braços; original sem limite versus fila de 16 operações `stat` completas (inclui leitura/parse do JSON). SCM: Profiler externo e janela temporária de 32 recursos, usando as mesmas linhas/ações. Foram feitas quatro execuções por braço/volume no app: r1 com trace, r2–r4 sem trace; alternância A/B no Explorer. Tabelas usam **três amostras independentes sem trace**; p95 é o quantil empírico superior dessas três, na prática o máximo observado, não estimativa robusta de SLA. Backend: uma amostra de aquecimento e sete warm por volume. Componente isolado: três amostras por braço/volume, ordem A/B alternada. Cache de disco/Vite não foi esvaziado; não chamar de cold boot. SCM real e experimental foram rodados em blocos separados, possível efeito de ordem/cache.

Medições: requisições até corpo concluído, filas/concorrência, erros, long tasks via PerformanceObserver, atraso de timer de 50 ms como proxy de responsividade, DOM, JS heap e métricas CDP de CPU/TaskDuration. CPU CDP não equivale a percentual global do Windows; JS heap não é RSS nem memória total. RSS/peak resident e mínimo contínuo de RAM **não foram medidos**. A medida de scroll é deslocamento até dois RAF, não uma sessão longa de scroll com frame time distribuído. As falhas e amostras com trace ficaram preservadas.

**C. Explorer, aplicativo real — conclusão de linhas e metadados.** A conclusão exige N operações terminadas e sem erros, não apenas linhas no DOM. Cada expansão gerou uma listagem e exatamente N stats; todos terminaram com sucesso nos dois braços Windows.

| Volume | Braço | Total p50 / p95 | Pico HTTP stat | Falhas de stat/transporte | DOM do documento |
|---|---|---:|---:|---:|---:|
| 1k | original | 1.098 / 1.129 ms | 1.000 | 0 | ~11,6k |
| 1k | limite 16 | 1.107 / 1.419 ms | 16 | 0 | ~11,6k |
| 5k | original | 5.018 / 5.029 ms | 5.000 | 0 | 55.668 |
| 5k | limite 16 | 5.128 / 5.153 ms | 16 | 0 | 55.668 |

Em 5k, a janela entre primeiro stat e último stat terminado teve mediana **3.289 ms original / 3.565 ms limitada**; do último stat ao snapshot após paint, ~**1.637 / 1.424 ms**. São janelas observadas com transporte/parse/render sobrepostos, não uma decomposição aditiva de CPU ou percentual causal puro. Limitar não acelerou o total: ~+0,8% em 1k e +2,2% em 5k, variação sem demonstração estatística de regressão. A contenção do pico, de 5.000 para 16, é comprovada. Não houve erros em Windows para comprovar melhora da taxa de erros.

A soma mediana das long tasks 5k caiu aproximadamente de 2,45 s para 1,40 s, mas o máximo ainda foi **949 ms original / 871 ms limitada**. Timer de 50 ms atrasou até **1.600 / 1.445 ms**. A interface responde depois, porém não permanece continuamente fluida durante a expansão. Scroll após a conclusão: mediana ~29/30 ms; heap ~82,0/80,6 MiB. TaskDuration CDP durante a operação: mediana ~3,74/4,27 s, sem alegar CPU global. Portanto há custo substancial no cliente além da simultaneidade de requests.

A amostra 5k original **com trace** levou 14.800 ms, versus 5.202 ms limitada; o trace registra ~309k/~312k eventos. Esse contraste não foi usado como ganho de 3×: as três amostras sem trace não o repetem. Há interação provável com a captura/pressão de eventos ou outro estado transitório; a causa exata do outlier não foi provada. Nenhuma medição falhou no boot/expansão 5k desta rodada Windows.

**Interação Explorer/SCM:** no piloto Explorer 1k com 6k untracked, houve 6.000 linhas SCM presentes antes de selecionar SCM e ~131.626 nós DOM; expansão ~1.298 ms. No A/B com Git limpo, SCM tinha zero recursos e DOM Explorer 1k ~11,6k. O `ChangesList` pode estar montado oculto, contribuindo para memória/boot mesmo com Explorer ativo. A confirmação não permite atribuir exatamente quantos ms do piloto pertencem à lista oculta; não subtrair execuções distintas como prova causal.

**D/E/F. SCM, aplicativo real e componente isolado.** No app, o serviço já carregara os recursos e a lista oculta antes da ativação de SCM. A coluna “ativar” mede clique da Activity Bar até linhas/estado e dois RAF: **não é boot total nem tempo desde escolha da pasta**. O Profiler confirma o primeiro render com N recursos mesmo antes de abrir SCM. A experiência virtualizada foi aplicada somente pelo plugin de diagnóstico; não entrou no produto.

| Volume | App original: ativar p50 | App janela: ativar p50 | DOM original → janela | Heap JS original → janela |
|---|---:|---:|---:|---:|
| 1k | 247 ms | 81 ms | 20.673 → 1.411 | ~38,0 → 24,7 MiB |
| 5k | 1.014 ms | 84 ms | 100.720 → 1.411 | ~69,2 → 25,9 MiB |
| 10k | 1.774 ms | 82 ms | 200.767 → 1.411 | ~129,9 → 27,3 MiB |

Todos os 12 cenários por braço do app completaram (r1 com trace + r2–r4 sem trace), sem crash/erro de API registrado. Maior long task observada até a leitura pós-abertura: 177/818/1.680 ms no original (1k/5k/10k), contra 152/148/148 ms no experimental; esses máximos incluem boot/contexto e não são exclusivamente SCM. Primeiro render Profiler com N recursos: ~164/685/1.349 ms original, ~7/11/7 ms janela. Os dados do refresh mostram duas atualizações de lista (loading e resultado); os tempos e commits individuais estão nos JSON. `refreshObservedMs` inclui uma espera fixa de 800 ms do harness: **não é benchmark exato de refresh até utilizável**. Scroll após carga: medianas original 22/50/85 ms, janela ~35 ms. Em 1k o scroll sintético virtual foi mais lento; não esconder esse resultado.

No componente isolado, montagem síncrona e atualização controlada até dois RAF:

| Volume | Montagem p50 atual → janela | DOM atual → janela | Atualização p50 atual → janela |
|---|---:|---:|---:|
| 1k | 173 → 21 ms | 20.048 → 692 | 163 → 39 ms |
| 5k | 729 → 20 ms | 100.048 → 692 | 767 → 42 ms |
| 10k | 1.464 → 19 ms | 200.048 → 692 | 1.736 → 35 ms |

A evidência de ganho não ficou restrita ao componente: também apareceu ao ativar SCM no app real. Ainda assim, o markup do protótipo envolve viewport/spacers e reduz grupos; ganho não prova equivalência funcional. Os ~370 nós do protótipo Linux e os 692 desta janela Windows são experimentos diferentes, não regressão do mesmo protótipo.

**Git/API isolados, p50 de sete amostras warm (mesma fixture Windows por volume):**

| Volume | Git CLI | GitHost.status | HTTP /git/status | buildGroups | Parser | Bytes JSON |
|---|---:|---:|---:|---:|---:|---:|
| 1k | 43,2 ms | 82,5 ms | 86,2 ms | 0,23 ms | 0,08 ms | 230.045 |
| 5k | 49,1 ms | 99,6 ms | 142,1 ms | 0,85 ms | 0,29 ms | 1.150.045 |
| 10k | 58,2 ms | 132,1 ms | 203,8 ms | 2,05 ms | 0,86 ms | 2.310.045 |

GitHost executa também rev-parse/validação e transformação; HTTP adiciona serialização/transporte. São camadas distintas, não valores intercambiáveis. As APIs Windows foram mais lentas que as medianas Linux publicadas; versões, máquina, payload e caminhos diferem. A longa raiz temporária Windows aumenta URIs/JSON; não atribuir todo o delta ao SO/Git. Parser/buildGroups não são o gargalo dominante observado nesses volumes; ~204 ms de API em 10k ainda importa e não deve ser chamado “zero”.

**Funcionalidade e estabilidade:** no componente atual, **10/10** verificações dirigidas passaram. Na janela experimental, **7/10** passaram: clique/Enter mantém callback de abrir; Tab alcança ação; stage/unstage reais via HTTP 204 funcionam; refresh mantém os 1.000 recursos; bytes são preservados; árvore continua exposta semanticamente. **Três reprovações do protótipo:** badge mostra apenas o subconjunto visível; foco se perde quando a linha sai da janela; não alcançou corretamente o último arquivo após stage/unstage/refresh. Preservar callbacks/role não demonstra acessibilidade completa: leitor de tela, posições totais, seleção/foco fora da janela, navegação cruzando fronteira e grupos/actions globais ainda exigem aceite. Não aprovar o protótipo para produção.

No aplicativo original, **9/9** verificações de estabilidade passaram: criação observada automaticamente pelo Explorer, criação/modificação vistas no Git, remoção observada pelo Explorer, SCM atualizado enquanto Explorer estava ativo, stage/unstage reais, retorno a Git limpo e bytes originais restaurados. Somente fixtures foram modificadas; conferência final dos 22.000 arquivos gerados e três sentinels encontrou os bytes esperados, sem staged residual e com Explorer Git limpo (`fixture-integrity.json.gz`). Não houve perda de dados observada. Não houve suíte global nova: nenhuma fonte/dependência de produção mudou; o reteste F1–F5-B anterior não foi reaberto.

**Falhas de medição preservadas:** piloto isolado não executou React por faltar preâmbulo do Vite no HTML servido pelo harness; reparado com `transformIndexHtml`. Piloto SCM mediu ativação, mas refresh falhou por seletor de ação oculta; repetido com hover/seletor visível. Primeira verificação funcional esperava HTTP 200 para stage; o contrato é 204, e a ação havia funcionado; restaurado o index da fixture e repetido com assert de sucesso 2xx. São falhas do harness, não defeitos/crashes do produto. Logs/JSON desses primeiros ensaios permanecem no pacote. Erros de sintaxe em geradores auxiliares foram corrigidos antes das execuções válidas.

**G. Diagnóstico e comparação Linux/Windows (dez perguntas):**

1. **Comprovado:** o `Promise.all` por filho gera N stats concorrentes; os picos 1k/5k foram observados. Não é hipótese abstrata.
2. **Parcela causal:** metadata/HTTP/parse ocupam ~3,3 s na expansão 5k, e há ~1,6 s posteriores até snapshot/paint; não são parcelas puras/somáveis de CPU. Não se pode imputar todos os 10,4 s Linux ao fan-out.
3. **Limite de concorrência:** reduz comprovadamente o pico e parte do bloqueio acumulado; não melhorou tempo total nem demonstrou redução de erros neste Windows, onde não ocorreram erros.
4. **SCM eager:** gargalo relevante comprovado no componente e no app real, inclusive montado oculto. Crescimento ~20 nós por recurso e tarefas >1 s em 10k.
5. **Virtualização:** benefício mensurável confirmado também no fluxo real de ativação, sem alegar ganho no boot total.
6. **Paridade:** tecnicamente viável preservar handlers e ações, mas o protótipo atual reprovou foco, fim do scroll e totais. Equivalência completa não demonstrada.
7. **Erros/crashes:** Windows não reproduziu crashes/ERR_INSUFFICIENT_RESOURCES. Traces Linux e a tentativa 5k anterior continuam válidos como evidência limitada; baixa memória, pressão de requests/DOM e profiling são explicações prováveis, não OOM provado nem causa única fechada.
8. **Outras causas:** lista SCM oculta, duas renders no refresh, DOM/layout do Explorer, custo Windows de processos Git/API, tamanho de URIs/payload, cache/pressão externa e overhead do trace. Não medir somente Git CLI.
9. **Suficiência para SPEC:** sim para uma SPEC mínima de render SCM e contenção de concorrência, com ressalvas e metas candidatas; não para prometer que somente limitar stats eliminará a lentidão do Explorer. Janela/produção do Explorer exige confirmação funcional/causal adicional antes de fechar essa parte da solução.
10. **Gate:** permanece aberto até SPEC quantitativa revisada/aprovada, implementação especificamente autorizada, regressão funcional/acessível e evidências de estabilidade, incluindo aceite humano. A investigação não homologa D98.

**H. Proposta mínima, não implementada:** janela visível no SCM existente, preservando identidade URI+grupo e callbacks; contagens/ações derivadas dos grupos completos, foco/seleção independentes do DOM, viewport/scroll corretos após refresh. Fila limitada/cancelável para stats do Explorer dentro das portas existentes, sem alterar o contrato congelado ou introduzir helper/serviço/worker; “16” é candidato ensaiado, não constante aprovada. Não criar framework genérico de listas nem adicionar biblioteca por inferência. Investigar em experimento próprio o custo de render/layout das linhas Explorer antes de prometer virtualizá-lo ou definir sua solução definitiva.

**I. Critérios candidatos para futura SPEC — NÃO aprovados:** zero perda de dados, zero erro silencioso de stat, completude N/N explícita; fila com limite mensurável, descarte/cancelamento em troca de workspace/colapso; manter ordenação/readonly/mtime, seleção, foco, Enter/Tab/Delete, ações de grupo completas, rollback/erros existentes e último recurso acessível após refresh. Candidatos SCM até 10k no ambiente definido: ativação p95 ≤200 ms, montagem isolada ≤50 ms, atualização controlada ≤75 ms, documento ≤2.500 nós e heap JS pós-carga ≤40 MiB — margens sobre os resultados do protótipo, não metas retroativamente aceitas nem portáveis sem baseline local. Comparar também scroll pequeno (não piorar 1k sem justificativa), long tasks por fase, refresh real até paint e foco/ARIA com tecnologia assistiva. Explorer: orçamento provisório de não regressão ≤10% do p95 local em execução sem trace (o outlier 1k limitado não satisfaz esse candidato); pico limitado e fila encerrada ao cancelar; orçamento de responsividade não pode aceitar os bloqueios atuais de ~1,4–1,6 s. O alvo final de render Explorer deve vir de experimento adicional, não de número inventado. Repetir com mais amostras/cache controlado e fixtures representativas antes de adotar percentis como SLA.

**J/K. Fechamento:** somente canônicos 03/06/07/09 e artefatos diagnósticos em arquivo morto foram alterados. Produção, lockfile e dependências intactos, nove canônicos preservados; sem push. A edição preexistente no 09 não faz parte do commit da investigação. Pronto para **elaborar/revisar uma SPEC mínima com as lacunas acima explícitas**; não pronto para aprovar o protótipo, implementar automaticamente ou declarar o Gate concluído. Servidores/Edge de teste encerrados. Parar e aguardar avaliação do dono.

### 3.8.2 D98 — SPECs candidatas e profiling final do Explorer (2026-10-28)

**Escopo/estado:** continuação autorizada após `70eba74`; branch `docs/capacidades-d102-alinhamento`, fontes de produção continuam em `59dfc32`. Nenhuma otimização implementada. As duas SPECs propostas ficam no `06`, sob a micro-fatia PERF, com baseline, perímetro, contratos, metas candidatas e plano de testes. São **candidatas para revisão**, não aprovadas. D98 permanece aberto, sem Fatia 13, iniciativas M ou nova frente F1–F5-B. A edição local preexistente no final do 09 continua preservada fora do commit.

**Método sem reiniciar a auditoria:** reutilizadas as fixtures `d98-windows-20261028/fixtures` da rodada anterior, com Explorer Git limpo e SCM fictício. Mesma máquina/versões de `§3.8.1`; snapshot adicional em `continuacao/environment.json`, sem monitoramento contínuo de pressão externa/antivírus. Um Vite por vez em 127.0.0.1:5175, HOME/USERPROFILE/configuração fictícios, Edge headless 1400 × 900. Sem credenciais/chamadas reais, dependências novas ou alterações globais. `start_process` indisponível: subprocessos controlados e encerrados ao final. Artefatos e instruções: `arquivo_morto/auditorias_2026-10-28/d98/windows/continuacao/`.

Só foram acrescentadas medições das etapas ainda não separadas e intervenções específicas: timers em `ensureResolved`/construção de filhos, ordenação/flatten da árvore, corpo/parse HTTP e geração de JSX; React Profiler em ExplorerView; eventos/ticks; CPU sampling CDP de 1 ms e trace do renderer em execuções separadas. Instrumentação via plugin externo, transformando código em memória; nenhuma fonte escrita. Três amostras sem trace por alternativa, warm Vite/cache explícito. Alternativas foram rodadas em blocos, não intercaladas; variação de máquina/cache e instrumentação limitam inferência estatística. p95 dos três pontos é o máximo empírico, não um SLA robusto. Traces/profiles não entram nas medianas.

**Controle antes de modificar o comportamento experimental:** expansão de 5k terminou em mediana **5077 ms** (5008/5077/5104), comparável aos 5018 ms anteriores (~+1,2%, não regressão confirmada). Todos 5000 stats completaram e não houve erro de transporte. UI tinha 5002 linhas e 55621 nós no documento; SCM tinha zero recursos nessa fixture limpa, portanto o bloqueio não depende de SCM carregado oculto.

**O que o profiling separou:**

- Construir 5000 ExplorerItems após os stats: mediana 30,6 ms (amostras 30,1/30,6/35). Ordenação/childrenOf total ~7 ms; flatten/visibleRows ~5,5 ms. São spans aninhados: **não somá-los** como parcelas independentes.
- Parse instrumentado dos 5001 corpos (list+stats): total mediano 10,2 ms, com resolução de timer limitada; a função HTTP também tem custo de await/scheduling não incluído nesse parse puro. CPU sampling atribuiu ~124 ms à função`json` inteira no ensaio com profiler; não confundir esse valor com parseJSON ou tempo de rede.
- JSX das linhas: ~70–85 ms no controle. O Profiler observou **dois commits com 5002 linhas por expansão**, mediana de 717 ms somados de`actualDuration`, além do pequeno commit de foco com 2 linhas antes da expansão. Eventos de negócio `nodeExpanded` e `selectionChanged` ocorreram praticamente juntos; o tick adicional na continuação de`openRow` também participa do repaint. Não foi demonstrada complexidade quadrática no modelo/sorter; não propor cache/worker por inferência.
- Trace do controle: long tasks de aproximadamente 1079 ms no começo da rajada e 1032/610 ms perto dos commits/layout; `RunMicrotasks` teve bloco máximo 1079 ms. CPU sampling encontrou ~949 ms de self samples no builtin`fetch`, coerente com iniciação de milhares de operações em seguida. Não é tempo do servidor nem prova de que toda latência venha do fetch.
- Mesmo trace: `UpdateLayoutTree` somou 336 ms (máximo 334,5), `Layout`154 ms e`PrePaint`122 ms; Paint ~26 ms. Timings inclusivos/nativos e Profiler se sobrepõem: não somar ou atribuir porcentagem exata do total a cada um. Frames classificados como`(program)` e parte de GC/IPC permanecem sem atribuição fina. A intervenção sobre o volume DOM, abaixo, sustenta causalidade independentemente dessa limitação.

**Experimentos controlados no aplicativo real,5k:** o modelo e todos os 5000 metadados são preservados. “Corte 40” cria o JSX completo e só depois deixa 40 linhas entrarem em React/DOM; é intervenção causal deliberadamente incompleta, **não virtualização funcional**, e não pode ser aceita como árvore pronta.

| Alternativa | Tempo p 50 / máximo | Commits pesados | Profiler soma p 50 | Maior long task | Maior atraso de timer 50 ms |
|---|---:|---:|---:|---:|---:|
| Controle original instrumentado |5077/5104 ms|2|717 ms|1015 ms|1476 ms|
| Só coalescer repaint por frame |4677/4705 ms|1|439 ms|1180 ms|1183 ms|
| Só corte diagnóstico 40 |4166/4453 ms|2|96 ms|1142 ms|1259 ms|
| Coalescer+corte 40, stats ilimitados |4168/4178 ms|1|46 ms|932 ms|1099 ms|
| Coalescer+corte 40+fila 16 |3648/3702 ms|1|45 ms|53 ms|85 ms|

O último braço reduz o total observado em~28% e elimina os bloqueios longos nas três amostras, comDOM 1039 nós e 5000 stats concluídos/zero erros. Não extrapolar para uma janela funcional, outros volumes ou produção. Só coalescer reduz um render repetido, mas mantém a rajada de fetch; só reduzir DOM mantém o primeiro bloqueio; só limitar stats, como já medido na rodada anterior, deixa o custo final da lista integral. Os ensaios tornam a **combinação local** uma proposta fundamentada, em vez de “virtualizar porque ficou mais rápido”. Nenhuma alternativa foi transformada em código de produção.

No profile separado do braço combinado, houve uma long task reportada de 54 ms e tempo total 3882 ms. Trace registrou`UpdateLayoutTree`~4,8 ms,`Layout`~2,4 ms e`PrePaint`~3,3 ms. Eventos de trace podem ter durações maiores que o PerformanceObserver e agregam escopos diferentes: não usar apenas o menor indicador nem tratar captura de profiler como benchmark sem overhead. Os traces/CPU profiles brutos preservam a análise independente.

**Relação com SCM oculto e trabalho desnecessário:** está comprovada em§3.8.1 a montagem de 6000 recursos SCM quando Explorer está ativo; o wiring monta uma vez e oculta por CSS, e o pane continua assinando o serviço. Isso agrava boot/memória em repos sujos, mas não explica sozinho a expansão medida aqui, em repo limpo. O estado Git/badge deve continuar atualizando; a SPEC propõe suspender somente o renderer oculto, com visibilidade explícita do layout e snapshot mais recente ao reabrir, preservando o estado do pane/serviço. Explorer também não deve desenhar recursos se sua view não estiver visível. Não propor desligar watch ou Git para esconder custo.

**Três defeitos SCM investigados, não apenas repetidos:**

1. **Badge:** `ChangesList` calcula o total dos grupos recebidos; o protótipo passa grupos fatiados, então o badge do provider reflete 32 em vez de 1000 (não é o badge da Activity Bar). Modelo completo e janela precisam ser separados; ações de grupo/totais não podem usar a fatia.
2. **Foco:** unmount da linha focada elimina o elemento ativo; o probe confirmou `focusAfter=null` no protótipo. Chaves estáveis e modelo de foco por URI+grupo+ação, com linha focada preservada na montagem e revelação do destino antes de mover foco, são a solução proposta. Não considerar somente callback de abrir como seleção/foco completos.
3. **Fim do scroll:** no protótipo isolado após stage/unstage/refresh, scrollbar externo tinha altura 21736, viewport 440 e scroll máximo 21296. A janela calculada ficava`[964,996)`; os arquivos 996–999 não eram montados. Havia outro scroll interno com 748 px de conteúdo em 440 px;308 px ficavam fora da geometria externa. No app real, rolar o owner interno chegou só ao arquivo 00031; o original chegou ao 00999. O novo probe verificou URI esperada **e** interseção com viewport e todos os clips após revelação, confirmando o último item do app original visível. O teste anterior que consultava apenas o último nó DOM não era suficiente. A SPEC exige uma sequência lógica que inclua cabeçalhos, um scroll owner e cálculo de faixa pelo viewport real, sem altura fixa 32/spacers compensatórios.

**Decisão técnica proposta e alternativas:** não mexer em parser, sorter, backend, contratos de FS/Git ou arquitetura: seus custos medidos não justificam essa intervenção. SCM: janela completa com identidade/contagens/foco/âncora e suspensão de renderer oculto. Explorer: fila por instância para conter a iniciação dos fetches, um repaint por frame sem remover eventos de negócio e range calculado antes do JSX. Preservar árvore completa, metadata e funcionalidades; não copiar o corte 40. Protocolos e limites de arquivos constam das duas SPECs em 06. Não criar abstração genérica, batch endpoint, worker, serviço, biblioteca ou truncamento arbitrário em 10k.

**Critérios objetivos, testes e tolerâncias:** ver SPECs candidatas em 06. SCM herda baselines comprovados 1k/5k/10k e corrige os três casos vermelhos; critérios incluem p95 empírico de ativação≤200 ms e regras de foco/ações/totais/scroll, renderer oculto sem recursos montados e preservação de estado. Explorer propõe 5k≤4500 ms e≤90%do controle pareado;1k≤1500 ms e≤120%do controle; long task e atraso do timer≤150 ms, N/N metadados, pico≤16 e janela acessível. São limites candidatos com margens explícitas, **não resultados aprovados**. O 1k do novo desenho, DnD/inline edit/ARIA, cancelamento da fila e paridade completa continuam para implementação futura autorizada; não declarar que um corte diagnóstico os validou. Exigir baselines pareados, warm-up e sete amostras sem trace, metodologia de paint real no refresh, e não alterar metas para favorecer o teste.

**Confiança e pendências:** alta para fan-out/iniciação de fetch, render integral/repetido e geometria defeituosa do protótipo; alta para os ganhos do experimento limitado nessas fixtures, não para equivalência funcional; média para detalhes da distribuição nativa/GC e extrapolação a produção. A causa dos crashes Linux segue inconclusiva, sem nova ocorrência aqui. Não foram medidas pressão contínua de RAM/RSS, navegador não headless, produção sem instrumentação ou todas as escalas de Explorer. Isso não impede revisar uma SPEC mínima com gates explícitos, mas impede aprovar/homologar por inferência.

**Integridade/falhas de diagnóstico:** fixtures reutilizadas, sem criação de projeto real ou alteração de conteúdo pessoal; Git stage/unstage só nos arquivos fictícios. Estado final das fixtures e hashes estão no pacote. Os ensaios iniciais tiveram erro do instrumento (`__jsxStart`/marcador lógico) e uma tentativa de coalescing não aplicada; logs/JSON preservados como inválidos para comparação. O braço foi repetido com a instrumentação de tick comprovada (três notificações → um commit pesado). Não houve nova regressão de produção nem reexecução da suíte global, já que nenhuma fonte mudou.

**Entrega histórica da auditoria (antes da autorização explícita de implementação):** as SPECs então propostas aguardavam revisão; nenhuma produção tinha sido alterada naquela rodada. Este estado documental foi substituído em 2026-10-28 pela autorização específica registrada em `06` e pelos resultados de implementação abaixo. A autorização não homologa o Gate.

### 3.8.3 D98-SCM — implementação Etapa A, teste e medição Linux (2026-10-28)

**Escopo/estado:** implementada a Etapa A/SCM autorizada em 28/10, antes de iniciar Explorer. O modelo Git permanece completo; somente a janela DOM é limitada. Código/testes e os pontos de integração estão listados em `06` e no relatório reproduzível `arquivo_morto/auditorias_2026-10-28/d98/linux/SCM-implementation-2026-10-28.md`. Não houve mudança em GitHost/GitService, contratos, dependências ou outro perímetro. Branch de trabalho `d98/performance-implementation`; sem push. A etapa **não** homologa D98 nem substitui validação independente Windows/Codex e revisão humana.

**Método/ambiente:** Debian 13 x64, Linux 6.1.158+, Node 20.20.2, Playwright 1.63.0, Chrome for Testing 153.0.8010.12, 2 vCPUs Xeon 2,60 GHz, viewport 1400×900. Vite real em loopback com fixtures Git descartáveis fora do repositório, 1k/5k/10k recursos untracked; nenhuma pasta do usuário foi usada. Para ativação, uma abertura warm carregou o modelo e foi excluída; depois sete alternâncias Explorer→SCM por volume, medindo clique até contagem/modelo coerentes e dois RAF. Não inclui boot, escolha do workspace ou carregamento inicial de Git. p95 de sete = máximo empírico, não estimativa populacional. SO/browser/CPU/paths/caches não equivalem ao baseline Windows; comparação direta não é válida.

**Ativação final pós-implementação e correção de foco** (sete amostras por volume; os dados preliminares anteriores a esta correção ficam substituídos por esta tabela):

| N | Sete amostras (ms) | p50 | p95 empírico (máximo) | Alvo inicial |
|---:|---|---:|---:|---:|
| 1.000 | 103,8; 110,4; 135,9; 120,1; 184,1; 114,9; 116,0 | 116,0 | 184,1 | ≤200 |
| 5.000 | 75,7; 129,7; 90,3; 67,8; 135,4; 83,9; 52,1 | 83,9 | 135,4 | ≤200 |
| 10.000 | 104,1; 80,9; 113,4; 182,2; 100,3; 125,3; 151,6 | 113,4 | 182,2 | ≤200 |

O máximo empírico ficou abaixo do limite inicial nos três volumes; 1k e 10k ficaram a 15,9 ms e 17,8 ms do limite, respectivamente. Medida warm do renderer, não boot total; p95 de sete pontos é apenas o máximo observado, não SLA populacional. A comparação histórica é contextual: Windows original p50 247/1014/1774 ms em `§3.8.1`, ambiente não pareado.

**Antes/depois e completude:** baseline diagnóstico tinha 1.000 recursos montados/1.002 linhas e 20.558 nós de documento em 1k; implementação manteve contagens lógicas de 1k/5k/10k enquanto montava normalmente ~32–40 linhas de recurso (pico 42 com foco pinado, sempre <100 no browser). No app 10k, um snapshot de viewport 1400×900 contou 1.227 nós totais no documento. São medições em ambientes/execuções diferentes, não comparação pareada. Badges e `data-total` permaneceram integrais; `aria-setsize`/`posinset` refletem os grupos completos; a ação global envia o grupo completo. `End` alcançou o último recurso e sua geometria ficou dentro do viewport, apesar de ele não estar inicialmente montado.

**Testes após a correção final de foco:** Vitest dirigido (7 arquivos: viewport/helper, `ChangesList`, `changesConfirm`, `gitService`, `frontier`, `attachDialog` e contrato E2E) **45/45 passou**, incluindo foco lógico ao ocultar/desmontar e reabrir; Typecheck e ESLint dirigido passaram. E2E Playwright real `e2e/d98_scm.spec.ts`: **1/1 passou separadamente em 1k, 5k e 10k**, cobrindo Tab, End/visibilidade geométrica, stage/unstage reais, preservação de bytes, refresh (+1/removido) e ocultar/reabrir com zero linhas e foco restaurado. Durações: 1k 13,5 s; 10k 7,9 s; 5k, no reteste após aquecimento do Vite, 8,5 s. A primeira execução final 5k levou 1m51s; não se repetiu, mas a causa não foi isolada por fase. A duração de E2E não é o benchmark de ativação.

`npm test -- --reporter=dot`, repetido após a correção: **972 pass, 12 falhas, 27 skipped** (123 arquivos; 283,46 s). As mesmas 12 falhas ficaram em quatro arquivos fora do perímetro D98 (`TerminalPanel.test.tsx` 9, `iconLabels.test.ts` 1, `themeTokens.test.ts` 1, `visualStates.test.ts` 1). Não foi feita execução comparável em HEAD antes da alteração; baseline/causalidade não estão provados e a suíte segue não verde. `npm run build` passou typecheck/etapa `build:fs-boundary`, mas Vite foi terminado pelo SO com código 137 durante transformação em duas tentativas; build de produção não concluído. O gate permanece aberto, sem ocultar falhas, limitações ou atribuição causal sem evidência.

**Limites não medidos nesta execução:** montagem/update isolados contra 50/75 ms, heap JS, long tasks da interação SCM isolada, commits do renderer oculto, atualização do badge com view oculta, zoom/viewport estreito e validação assistiva por leitor de tela. Testes ARIA e browser verificam estrutura/navegação, mas não equivalem a aceite humano. Os resultados detalhados e comandos de reprodução estão no relatório Linux citado acima. Explorer não foi incluído neste marco.

**Estado do Gate:** Etapa A passou os testes funcionais/unidade/E2E executados e o alvo inicial de ativação; depois dela a Etapa B/Explorer foi executada em commit distinto `29b1399`, com evidência e pendências em `§3.8.4`. D98 permanece **não homologada**. Commit local de qualquer etapa não equivale a Gate. Validação independente Windows/Codex e revisão final continuam necessárias; sem push.

### 3.8.4 D98-Explorer — implementação, testes e limites Linux (2026-10-29)

**Estado/escopo:** Etapa B foi implementada somente depois da conclusão/commit da Etapa A/SCM (`4f277db`) e está em commit local separado `29b1399` no branch `d98/performance-implementation`. Evidência detalhada, comandos e instruções de repetição em Windows/Codex: `arquivo_morto/auditorias_2026-10-28/d98/linux/Explorer-implementation-2026-10-29.md`. Nenhum push, alteração genérica de `FileSystemPortLike`, modificação de F1–F4, Fatia 13 ou iniciativas M. D98 continua **não homologada**.

**Implementação:** `TreeState` mantém fila compartilhada de stats e gerações; resultados antigos não são aplicados; `BrowserFsPort.stat()` mantém a interface existente, coalesce chamadas individuais internamente, usa `/fs/stat` para um URI e `/fs/statBatch` para 2–64, com Promise/rejeição por URI; servidor reutiliza `FsHost.stat` e suas validações. A fila de transporte envia um lote por vez. A view mantém árvore/metadados/seleção/foco/ordem/ARIA completos, calcula a faixa lógica antes de criar rows, preserva âncora/foco em refresh e coalesce a pintura por frame. Testes cobrem limite, erros por URI, geração obsoleta, navegação End, virtualização e repaint sem truncar o modelo.

**Ambiente/método:** Debian 13, Linux 6.1.158+, x86-64, 2 vCPUs Xeon 2,60 GHz, 2,03 GB RAM; Node 20.20.2, npm 10.8.2, Playwright 1.63.0, Chrome for Testing 153.0.8010.12, viewport 1400×900. Vite real + Chromium headless e fixtures descartáveis marcadas fora do repo; sem trace durante coleta. `e2e/d98_explorer.spec.ts`: 3 repetições em 0/1 e sete em 1k/5k. A expansão é medida após o clique até contagem/altura lógica completa; depois da altura/aria completa, o harness aguarda dois `requestAnimationFrame` antes de parar as métricas. Boot não incluso. Os sete pontos não foram pareados com controle nem alternados A/B; não houve warm-up formal excluído. Máximo de 7 é somente máximo empírico, não p95 populacional.

| Arquivos | Expansão (amostras ms) | Mediana / máximo ms | Timer máximo observado | Long-task entries | Stats / batches | Rows inicialmente montadas |
|---:|---|---:|---:|---:|---:|---:|
| 0 (3) | 96,0; 98,3; 113,0 | 98,3 / 113,0 | 10,4 ms | nenhuma | 0 / 0 | 1 |
| 1 (3) | 108,2; 103,0; 101,6 | 103,0 / 108,2 | 11,3 ms | nenhuma | 1 / 0 | 2 |
| 1.000 (7) | 214,4; 227,6; 188,7; 248,0; 266,0; 241,2; 239,3 | 239,3 / 266,0 | 32,5 ms | nenhuma | 1.000 / 16 | 39 |
| 5.000 (7) | 997,5; 923,5; 965,6; 475,4; 537,4; 487,4; 930,3 | 923,5 / 997,5 | 94,4 ms | 59 ms (1/7) | 5.000 / 79 | 39 |

Cada expansão respeitou os limites absolutos propostos de ≤1.500 ms/1k e ≤4.500 ms/5k; timer máximo 94,4 ms e a maior long-task observada foi 59 ms, ambos abaixo de 150 ms. `0` no campo long-task significa nenhum registro recebido por `PerformanceObserver('longtask')`, não duração literal zero. O E2E verificou até 60 rows DOM montadas, `aria-setsize` lógico, `End` até o último item e geometria visível. `statRequests` conta URIs pedidas; metadata completa, partial errors e rejeição isolada por URI são verificados também no Vitest/integration.

**Divergência do limite original, explicitamente pendente de revisão:** a SPEC original descrevia fila de até 16 operações completas e critério “pico ≤16 por instância”. A implementação usa lote de até 64 URIs e apenas um request HTTP batch em voo por porta; o servidor resolve os até 64 stats via `Promise.all`. Assim, request concurrency é 1, mas a concorrência de operações `stat` pode atingir 64. Os 16/79 lotes medidos não provam conformidade com limite 16 se este se refere a operações individuais. Não foi feita comparação 16-vs-64 e o limite candidato não foi alterado: o desvio, o racional e a pendência constam no relatório para revisão do Codex/dono.

**Refresh e regressão funcional:** cenário E2E de 5k passou 7/7 com duas mudanças consecutivas removendo a URI âncora/focada, preservando vizinho e offset em pixels; terceira atualização restaurou a fixture, seguida de `End` ao último recurso. E2E seletivo `sessao_12_explorer.spec.ts`: 6/6 — lazy expand/collapse, create, F2 rename, collapse-all/refresh externo, paste e teclado/foco/scroll. Um sétimo cenário de upload/drag-drop falhou: `/fs/mkdir` recebeu 403 `forbidden_path` para `file:///`/`file:///tmp` e `/fs/upload` recebeu 403 `local_only`; o upload usa `application/octet-stream`, enquanto a fronteira local existente exige JSON em mutações sensíveis. Não mudar a fronteira nem contornar F1–F4 foi intencional. Upload/DnD no browser continua bloqueador funcional, sem atribuição causal ao código D98.

**Testes de código e regressão:** `npm run typecheck` passou; ESLint dirigido passou; Vitest final 8 arquivos/80 testes passou, incluindo `e2eAssertionContract.test.ts` 6/6. Último Vitest global: 119 arquivos passados, 4 falhos e 2 skipped; 989 pass, 12 falhas, 27 skipped. Falhas: `TerminalPanel.test.tsx` (9), `iconLabels.test.ts`, `themeTokens.test.ts`, `visualStates.test.ts` (1 cada); são as mesmas quatro áreas da rodada anterior, mas não houve HEAD integral pareado que prove causalidade. Build de produção não foi aprovado: `build:fs-boundary` desativou o helper nativo por rename concorrente de diretório-pai; TypeScript passou, Vite terminou em OOM no heap padrão e ficou sem progresso por 15 minutos com heap 1280 MB até ser encerrado.

**Pendências antes de considerar o Gate:** controle A/B pareado e cumprimento/ajuste deliberado da concorrência 16; upload/DnD browser sem afrouxar a fronteira F1–F4; regressão combinada SCM+Explorer sob 0/6k alterações Git e view oculta; build concluído; revisão independente real em Windows pelo Codex (incluindo ACL/reparse/Edge, sem extrapolar Linux); aceite humano. Não houve teste Explorer 10k, leitor de tela, viewport 170 px ou homologação. Repetição Windows passo a passo está no relatório citado.

### 3.8.5 D98 — correções localizadas pós-homologação manual de desempenho (2026-10-29)

**Estado e limite (histórico da etapa; fechamento posterior):** o dono confirmou manualmente no Windows o desempenho do Explorer e os seis comportamentos REG-01–REG-06, incluindo o seletor nativo. Em atualização posterior nesta conversa, declarou expressamente ter concluído e homologado o Gate D98; o registro de fechamento pelo dono está em `08`. A autorização original limitava-se a estas correções e não reabria otimizações. Código/testes nesta cópia: `8ec2dda` e `8793b9e`; docs D98 `0413148`. Não há resultado separado de Codex independente registrado. Os hashes `c4fe0f2` e `69c9fe5` citados em notas anteriores não constam no banco de objetos nem nos reflogs deste checkout; não foi localizado o ZIP de origem, então a causa da divergência não pode ser afirmada.

**Diagnóstico confirmado e origem histórica.**

| ID | Causa demonstrada | Origem/contrato histórico | Resultado |
|---|---|---|---|
| REG-01 | A UI enviava DELETE sem `Content-Type: application/json` e sem corpo. A fronteira local recusava antes da rota com 403 `local_only`; com JSON a exclusão legítima respondeu 200 e a linha desapareceu. Origin `attacker.invalid` com JSON continua 403. | `removePersistedSession` em `sessionsClient.ts` foi introduzida em `1f12a93` sem corpo; não houve relaxamento do middleware. | Corrigido no cliente com JSON `{}`; teste cobre UI e origem não autorizada. |
| REG-02 | A exclusão de pasta funcionou em fluxo real de Explorer quando testada com pasta fictícia e conteúdo aninhado. Não foi confirmado defeito de produção. | A cobertura anterior não tinha o cenário de regressão com fixture descartável; nenhuma causa de backend/permissão provada. | Sem mudança de produção; E2E passou e verificou remoção no disco. |
| REG-03 | O botão chegava ao cliente, mas POST `/api/workspaces/pick` sem JSON era bloqueado em 403 antes do handler nativo. Após correção, Linux chega à rota e retorna 500 honesto “Native workspace picker is only available on Windows”; `App` captura o erro e notifica. O E2E verifica a fronteira/resposta, não o texto da notificação. | `pickSessionWorkspace` também veio de `1f12a93` sem body/Content-Type; a fronteira local permaneceu estrita. | Cliente e tratamento de erro corrigidos. O dono confirmou manualmente no Windows que o seletor funciona; não há log/vídeo incluído nesta cópia nem resultado separado de Codex independente. |
| REG-04 | A pasta selecionada na landing só comandava o Explorer quando `sessions.length===0`; em landing com sessões antigas, a árvore continuava ligada à sessão ativa, apesar do estado da seleção mudar. | Condição introduzida em `62cf055` para a landing sem sessões. | `App.tsx` distingue workspace pendente da landing do workspace persistido da sessão ativa; a troca aparece na árvore sem chat/F5. |
| REG-05 | Trocar workspace alterava a `key` de `TerminalPanel`, desmontando os terminais e religando o WebSocket; antes da correção as conexões PTY observadas subiam de 2 para 4. | `62cf055` colocou session+workspace na key para implementar a decisão histórica de shell novo em pasta nova. Isso destruía os shells existentes quando a pasta mudava. | Key agora é estável por sessão; conexão WebSocket não depende do path. Troca mantém shells e cria PTY separado no novo contexto para operações futuras. O E2E confirma WS sem reconexão e duas tabs após a troca. |
| REG-06 | Ao não haver sessão, o Explorer seguia a pasta escolhida, mas o primeiro PTY ainda recebia o workspace sintético/default do painel; a atualização acidental observada após “Oi” não era contrato aceitável. | Mesmo fluxo de seleção da landing de `62cf055`; o `workspace` do painel seguia apenas `activeSession`, sem contexto pendente. | Contexto pendente alimenta Explorer e criação do primeiro PTY imediatamente; nenhum chat foi enviado/simulado. |

**Cobertura antes da correção.** O baseline dirigido era 6 arquivos/70 testes de serviços/funções de baixo nível. Não exercitava a sequência real de clique → request com headers reais → middleware → UI, a seleção da landing com uma sessão antiga presente, nem o lifecycle do WebSocket/PTY durante a troca. Os mocks unitários não podiam detectar essas lacunas. O novo E2E faz setup/cleanup de uma sessão fixa e raízes fictícias; REG-02 apaga somente a fixture `/tmp/explorer-fs-fixture/d98-delete-fixture`.

**Correções/arquivos.** `src/services/sessions/sessionsClient.ts` agora envia JSON em picker e DELETE; `sessionsClient.test.ts` trava contrato/URL/headers/body. `App.tsx` direciona Explorer ao contexto pendente da landing, trata erro do picker, não chama `/api/pty/cwd` ao trocar pasta e mantém a key de terminal por sessão. `VSCodeTerminal.tsx` mantém workspace vivo em ref, WebSocket por sessão e abre novo PTY no workspace novo sem desmontar os anteriores. `e2e/regressions_d98.spec.ts` contém os seis cenários (REG-04/06 separados em landing com sessões antigas e sem sessões). Nenhuma política de exclusão, autorização, limite de filesystem, interface IA/chat ou contratos de persistência foi ampliada.

**Validação executada (Linux).** `npm run typecheck` passou. Vitest focal final: **11 arquivos/93 testes passaram** (inclui segurança/local boundary, operações de arquivos, troca/persistência de workspace, sessões/client, terminal e três testes de `fatia07_destravar`). E2E `regressions_d98.spec.ts`: **6/6 passou**; cobre exclusão legítima e origem alheia 403, exclusão de fixture fictícia, seletor boundary, Explorer na landing com e sem sessões, e preservação de WS/PTY ao trocar workspace. D98-SCM virtualizado em fixture isolada de 1k: **1/1 passou**; D98-Explorer em fixture isolada de 1k: **1/1 passou**. Typecheck e `git diff --check` passaram. ESLint dirigido final reporta **39 erros/3 avisos** em bases antigas; a comparação com HEAD `3f5c33c` reproduziu as mesmas contagens por arquivo/regra. Os dois novos testes (`sessionsClient.test.ts`, `regressions_d98.spec.ts`) não têm achados. O build oficial foi tentado: `tsc` passou; o helper de boundary nativo foi desabilitado por detecção de rename concorrente fora do boundary; Vite iniciou e encerrou por heap OOM (~917 MiB). Portanto build **não passou/concluiu**. Estas checagens preservam evidência específica de D98, mas não equivalem à validação manual Windows do dono nem fecham o Gate.

**Regressão geral, baseline e limites.** Vitest geral final: **324 suítes — 316 passaram, 8 falharam; 1.030 testes — 991 passaram, 12 falharam, 27 ignorados**. As falhas são 9 em `TerminalPanel.test.tsx` e 1 em cada `iconLabels.test.ts`, `themeTokens.test.ts`, `visualStates.test.ts`. Em worktree temporária do baseline `3f5c33c`, foram repetidos os arquivos de falha: as mesmas 12 assertions falharam; `TerminalPanel` 9/9, e cada um dos outros três testes 1/1. Logo, as 12 falhas gerais restantes são reproduzidas no baseline e não foram atribuídas a esta mudança. A `fatia07_destravar.test.tsx` tinha uma assertion adicional que passava no baseline exigindo remontagem ao trocar pasta; isso contradizia o contrato aprovado de preservar painel/shells existentes. A assertion/nome/comentário foram alinhados para exigir o mesmo nó e workspace atualizado; o arquivo agora passa 3/3, e o PTY real é coberto pelo E2E REG-05. Esta correção de expectativa é explícita, não uma supressão de falha.

ESLint dirigido: **39 erros/3 avisos** em `App.tsx`, `VSCodeTerminal.tsx` e um achado histórico em `fatia07_destravar.test.tsx`; o mesmo total e distribuição por arquivo foi reproduzido no baseline `3f5c33c`. Nada foi “corrigido” por supressão; testes novos sem achados. A tentativa de build não concluiu por OOM descrito acima. Uma bateria auxiliar antiga (41 E2Es com 11 falhas, 7 skips e 12 casos não executados) usou servidor/fixtures incompatíveis para specs `12*`/`14*` e não é baseline válido; os resultados T4/smoke Git não foram considerados aprovados nem resolvidos e ficam fora do placar D98. O vídeo/gravação referido em notas anteriores não estava no workspace/attachments desta cópia; a validação manual do dono é registrada como declaração, sem artefato anexado. A instalação `npm ci --ignore-scripts` reportou 10 advisories (4 moderate, 2 high, 4 critical); não foram auditados/corrigidos nesta etapa, nem executado `npm audit fix`.

**Windows e encerramento.** O dono declarou expressamente que concluiu e homologou o Gate D98 no ambiente Windows, inclusive as correções; o Gate está fechado por decisão do dono. A confirmação não foi observada/gravada pela execução Linux e nenhum relatório separado de Codex independente consta nesta cópia. As limitações técnicas Linux (picker responde “Windows only” no servidor; build Vite OOM; falhas gerais reproduzidas no baseline) permanecem arquivadas para rastreabilidade, mas não substituem nem revogam o aceite do dono. A Fatia 13 foi aberta após o fechamento de D98; a divergência arquitetural da SPEC 2G foi posteriormente resolvida por D126 (opção A), com status técnico atualizado em `§3.22`.

### 3.9 Responsabilidade e segurança dos testes com provedores reais (D91, opção C; reafirmado D99)
- Arena executa testes técnicos automatizados: unitários, integração, E2E, regressão e benchmarks.
- Um provedor real só pode ser validado com ambiente legítimo, acesso seguro e autorização. Nunca solicitar, registrar ou expor chaves/credenciais em conversa, código, documentos ou logs.
- Se o ambiente/acesso/autorização não estiver disponível, registrar o teste real como **bloqueado/não executado**; não substituir por um stub e chamá-lo de teste real.
- Testes automatizados e validação de integração não substituem a **homologação funcional do dono** (`08`).

**D102 — método triplo, aprovado apenas como governança documental (26/10/2026):** para cada CAP, verificar (a) **código** com arquivos/commits e fronteiras observadas, (b) **especificações/documentação pública** versionadas, separando promessa de implementação, e (c) **testes/métricas reproduzíveis** sob condições equivalentes. Não registrar superioridade/equivalência sem (c) pertinente; quando comparação real não for viável, marcar não testado, inconclusivo ou não comparável. Evitar importar código de referências com licença/proveniência inadequadas. Esta metodologia, por si só, não autorizava executar D98, alterar produção ou criar SPEC definitiva; a investigação D98 recebeu autorização explícita posterior em 2026-10-28, registrada em §3.8. Mudança permanente continua sujeita à SPEC quantitativa e aprovação.

### 3.10 Metodologia comparativa reproduzível — D101 (2026-10-24)

Esta metodologia permite avaliar uma capacidade do Agente Window contra referências relevantes, inclusive os cinco cenários de `02 §1.4`, sem presumir paridade, inventar metas ou ampliar o roadmap. Uma alegação comparativa é válida apenas para o cenário, versão/configuração e condições realmente testados.

**Antes de executar (na SPEC e no plano de teste):**
1. Delimitar cenário/critério CAP de D100, tarefa e comportamento observável; escolher referência, produto/versão/commit e funcionalidades disponíveis. Distinguir objetivo do produto de capacidades já entregues.
2. Fixar protocolo, script/checklist, fixtures e dados iniciais, ambiente (SO, hardware, runtime), versões e configurações de ambos os sistemas. Registrar todos os desvios e variáveis que não puderem ser equiparadas.
3. Fixar antes de ver os resultados critérios de correção, segurança, estabilidade, completude, experiência e desempenho relevantes, incluindo como avaliar equivalência e tratamento de variação. **Não definir ou ajustar limiares depois para favorecer um resultado.** Metas quantitativas serão justificadas em SPEC após medições; este documento não estabelece números-alvo.
4. Repetições, condições de cache/aquecimento, tamanho da fixture, timeout e método de coleta são definidos pela SPEC para o cenário; registrar cada rodada, falha, descarte e motivo. Um timeout ou execução incompleta não prova uma duração exata nem uma causa.

**Controle do modelo/provedor versus overhead do produto:** quando a tarefa depender de IA, manter modelo/provedor, versão, parâmetros, prompt/contexto e condições de serviço tão equivalentes quanto possível. Registrar separadamente tempos/uso reportados pelo serviço, custos das fronteiras internas e tempo observado ponta a ponta. Comparar o Agente Window com a referência usando o mesmo modelo/provedor quando disponível; se não for possível, a comparação de qualidade ou velocidade do modelo é **não comparável** e deve ser relatada em trilha separada, sem atribuir essa diferença ao overhead do Agente Window. Para operações locais/UI, usar fixture e configuração equivalentes e instrumentar separadamente filesystem/Git, transporte, processamento e renderização quando a pergunta exigir localizar overhead. Não tratar números de backend isolados como experiência completa do usuário.

**Evidência a preservar no relatório:** passos exatos para repetir; commits/tags dos produtos; script/testes e hash da fixture; ambiente e configurações sem segredos; dados brutos e logs sanitizados; critérios definidos antes; resultados de cada rodada; exceções, limitações e relação com o cenário. Nunca registrar chaves, credenciais, prompts/conteúdo sensível sem necessidade e autorização. Distinguir medições deste checkout de resultados históricos relatados e não reproduzidos. Testes-fonte de terceiros demonstram que há um caso de teste, não que nosso sistema passou nele.

**Estados possíveis por critério/cenário:**
- **Superior** — satisfaz os critérios pré-definidos e apresenta resultado melhor nas dimensões comparáveis, sustentado pelas evidências e método registrados.
- **Equivalente** — satisfaz os critérios e a tolerância de equivalência definida previamente; não significa identidade absoluta.
- **Inferior** — comparável sob as condições acordadas e falha os critérios ou obtém resultado pior, demonstrado pelas evidências.
- **Inconclusivo** — evidência insuficiente, variável não controlada relevante, resultados instáveis, timeout sem medida válida ou critério não resolvido.
- **Não testado** — não foi executada avaliação pertinente; plano, hipótese ou presença de testes não muda este estado.
- **Não comparável** — referência, tarefa, ambiente ou variável essencial não pôde ser alinhada; os dados podem ser informativos, mas não sustentam uma classificação ordinal.

O estado é atribuído a cada critério e cenário, não ao produto inteiro por extrapolação. Só se pode agregar cenários usando regra de agregação aprovada previamente em SPEC. Ausência de resultado “inferior” não comprova equivalência. Resultados negativos não são omitidos e não se convertem em correção sem mudança implementada e reavaliada.

**Escopo e estado:** D98 mantém gate e protocolo próprios em §3.8; esta metodologia geral não autoriza alteração permanente nem declara paridade/superioridade. A investigação técnica autorizada em 2026-10-28 e suas limitações estão registradas em §3.8; nenhuma homologação humana, avaliação comparativa de paridade ou alegação de superioridade foi feita.

---

### 3.11 Protocolo de evidência CAP → SPEC → teste → aceite (auditoria 2026-10-25)

O `06` contém a **única matriz de vínculo CAP-01–CAP-20** e seus destinos confirmados ou candidatos; `02` define as capacidades e cenários, `08` define a avaliação humana. Este item descreve **como produzir evidências futuras**, não executa testes nem cria SPEC.

Para cada CAP e cenário que entrar em uma SPEC aprovada, registrar um caso de prova com: **ID CAP/cenário**; fatia/iniciativa **aprovada**; SPEC/versão/contratos; código/commit/ambiente; fixture e integridade; provedor/modelo real ou stub **explicitamente diferenciado**; pré-condições; ações, chamadas de ferramentas e resultados; métricas/limiares fixados **antes** das rodadas; repetição, erros e cancelamento; regressões afetadas; artefatos; parecer técnico e aceite humano pendente ou efetuado.

**Cobertura mínima a planejar:** cenário 1 = escala e correção do mapa arquitetural; cenário 2 = plano, filesystem, comandos, Git e testes; cenário 3 = reinício/rehidratação sem duplicar side effects; cenário 4 = instalação/remoção e permissão de integração; cenário 5 = ciclo multi-sessão com decisões/documentação/execução. A associação de CAPs a cenários permanece **proposta** no `06`, não é critério técnico aprovado.

**Gates:** sem SPEC/decisão, classificar como **não planejado para execução**; sem teste, **não testado**; evidência parcial não equivale a conformidade da CAP inteira. Metodologia comparativa D101 continua em §3.10; não confundir com homologação humana. Testes históricos não são repetidos por este adendo.

**D98 — nota histórica de 25/10:** o relatório preliminar antigo contém inspeção estática e medições sintéticas; naquele momento não havia trace CDP end-to-end nem medição do componente real. É insumo histórico, não baseline homologada. A autorização e evidência técnica posteriores de 28/10 estão atualizadas em §3.8; mudança de produção segue dependente de SPEC quantitativa e aprovação explícita.

### 3.12 Plano preliminar de verificação D103–D112 (registro histórico; não é SPEC)

Este roteiro documenta o estado e as propostas de D103–D112, anteriores a D119/D121. F1 e testes de fronteira continuam pertinentes; as linhas F2/F4 abaixo que exigem conter toda operação no workspace ou resistência a processo da mesma conta são **históricas e substituídas por D121**. Este roteiro não autoriza iniciar D98, alterar serviços ou executar capacidades fora do escopo aprovado; aprovação não é homologação.

| Tema | Verificação futura mínima | Limite/estado desta rodada |
|---|---|---|
| **Acesso local / F1** | Verificar Vite, preview, proxy, WebSocket/PTY e code-server em computador local e origem externa; demonstrar que a rede não alcança app/API indevidamente. Separar isso da autorização de cada tool. | Boundary local + contexto/grants server-side implementados; typecheck, 43 testes focados, App 46 pass/13 skip e cinco checks HTTP/WebSocket da fixture passaram; override de bind externo recusado. Sem Windows, rede externa real, preview `server.mjs`, code-server/PTY standalone ou homologação. O script code-server segue separado e intocado. |
| **Autoridade / F1** | Solicitações com workspace, sessão e permissões adulterados devem ser rejeitadas pelo servidor e vinculadas ao projeto autorizado. | Evidência automatizada parcial da F1 em 3.14; critérios completos e homologação não verificados. |
| **Caminhos / F2** | Matriz POSIX/Windows para `..`, absoluto, symlink/junction/reparse, troca concorrente; read/list/search/create/write/delete/preview sem acesso externo. | Linux x64: `fsSeguro.test.ts` (symlink, hardlink, traversal, worker concorrente durante read/create/write), `discos.test.ts` (search ignora links), lixeira/excluir fail-closed; 22/22 em 4 suítes. Windows/macOS e junction/reparse não testados; exclusão não implementada; F2 incompleta. **🟢 ATUALIZADO — D136 (2026-10-31, Task 07): a exclusão voltou a ser implementada e testada. `lixeira.test.ts` 3→19 testes e `excluir.test.ts` 3→13, agora cobrindo movimentação real para a lixeira XDG (arquivo e pasta, com bilhete `.trashinfo`), colisão de nome, recusa da aprovação, e as contenções `../fora`, absoluto externo, raiz inteira, **symlink de alvo** e **symlink de componente pai apontando para fora** (via `realpath`), mais duas exclusões concorrentes do mesmo caminho. F2 **avança mas continua incompleta**: junction/reparse do Windows, macOS e troca concorrente de pasta-pai seguem não testados. Placar completo em §3.25. |
| **Colisão / atomicidade / F4** | `criar` em destino existente, mutação entre leitura e escrita, rename/write falhando, interrupção e concorrência; comparar bytes antes/depois. | Sem teste executado; usar fixture, nunca arquivos reais do usuário. |
| **Parada / aprovação / F3** | Parar antes/durante/depois de cartão pendente; resposta atrasada, duplicada e concorrente; provar ausência de side effect após invalidação. | Estático, não reproduzido; sem teste executado. |
| **Modos/modelo / F5** | Em cada modo, tentar tool read/write; manipular payload cliente; comparar seleção UI, alvo validado e provedor ativo. | D108 futuro; sem mudança de comportamento. |
| **Contexto/anexo / F6** | Comparar indicador com `usage` do provedor; testar provedor sem usage, arquivo pequeno/grande e anexo apenas por nome. | Estático; sem chamada real. |
| **Retomada / F7** | Reiniciar em estados diversos; verificar efeitos, autorização, concorrência e idempotência antes de continuação. | M7 planejada; sem restart test. |
| **Busca/segredos / F8** | Árvore ampla, sem correspondência, arquivo grande, limites/cancelamento, redação de logs e rota de revelação em ambiente autorizado sem registrar valor de chave. | JSON de provedor observado sem criptografia e com `0600`; proteção integral da rota não auditada; sem credencial real. |

**Medição e relatório:** separar implementação observada, teste-fonte, teste executado, relato histórico e homologação humana. Para D101/D112, registrar versões, configurações, limites, provedor/modelo, rodadas, dados sanitizados e não comparabilidade. Código/documentação isolados não demonstram paridade; não declarar superioridade sem teste comparável.

**Atualização D122 (2026-10-29):** para F5-B, esta seção e seus resultados antigos que exigem `verified`/canary são histórico. A regressão corrente deve afirmar: target sem avaliação inicia e recebe tools normais; resposta em texto sem tool call conclui; erro real da API aparece com detalhe sanitizado; uma única chamada/seleção é mantida, sem fallback; tentativa futura não fica bloqueada por uma rejeição anterior. O serviço/UI/rota canary foram removidos. Nenhum teste deve usar credencial real ou provedor real.

### 3.13 Plano de testes F1–F8 (SPECs F1–F4, F5-A e F5-B aprovadas por D119; critérios em `06`)

Os critérios vigentes F1–F4, F5-A e F5-B estão em `06`, com D121 prevalecendo para F2/F4 e D120 para `declared`. D119 autoriza apenas as seis frentes aprovadas, com commits rastreáveis; aprovação não substitui homologação. Usar HOME e fixtures descartáveis, sem provedor/credenciais reais. Testes E2E mutáveis usam fixture isolada, nunca 5174/repo-backed.

A bateria deve separar: (1) F1 — autoridade local, Host/Origin, sessão/workspace/grants server-side; (2) F2 — leitura dentro e fora, `..`/absoluto e acesso a outro projeto sob permissões normais do SO; (3) F3 — cancelamento/ACK/aprovação/continuação concorrente; (4) F4 — criar exclusivo, colisão, escrita após leitura, conflito, falha e hardlinks; (5) F5-A/B — Perguntar/Planejar sem mutação, Agir/Editar autorizados sem confirmações repetitivas, payload não eleva grants, modelo só habilitado por evidência `verified` válida, `declared` opcional; (6) F6–F8 fora do escopo. Não declarar Windows testado sem execução real. F1 tem evidência parcial em 3.14; F3–F5-B preservam registros anteriores e necessitam regressão atualizada; a seção 3.17 registra a execução D121. F2/F4 não alegam sandbox física nem CAS universal. D98 não estava autorizada por D119 à época deste plano; autorização independente posterior consta em §3.8. Fatia 13 permanece não iniciada.

### 3.14 F1 — verificações desta missão (2026-10-26; sem homologação)

- **Typecheck:** `npm run typecheck` passou após conectar `validarContexto` à rota e ao loop Agir.
- **Testes focados:** `npm test -- src/server/localBoundary.test.ts src/server/session-persistence/database.test.ts src/server/session-persistence/agirContext.test.ts src/bairros/2-inteligencia/casas/agir/__tests__/agir.test.ts src/bairros/2-inteligencia/casas/agir/__tests__/rotas.test.ts` — 5 arquivos, **43/43**; `src/__tests__/App.test.tsx` adicionalmente: **46 passaram, 13 skipped**.
- **Integração Vite em `127.0.0.1:5175`, com HOME, workspace e JSON de provedores descartáveis em `/tmp`:** GET same-origin `/api/providers` → 200; PUT cross-origin → 403; POST sem Origin → 403; Host não autorizado → 403; tentativa de upgrade WebSocket PTY com Origin hostil → rejeitada. Fixture de provedores permaneceu byte-a-byte intacta; servidor parado sem erro no shutdown. Teste adicional: iniciar Vite com `--host 0.0.0.0` falha fechado na resolução de config (exit 1, sem listener). Nenhum shell/PTY autorizado foi iniciado.
- **Build:** `npm run build` não passou: o processo Node atingiu o limite de heap durante transformação do Vite (`FATAL ERROR: Reached heap limit Allocation failed`). TypeScript havia concluído antes; build não aprovado.
- **Não executados/inconclusivos:** Windows e primitivas específicas do SO; E2E em browser do fluxo de criação de sessão; rede externa real; preview `server.mjs` em runtime (artefatos de build ausentes após OOM); code-server e PTY standalone; handshake WebSocket autorizado; provedores/credenciais reais; revisão humana/homologação. Não inferir aprovação destes critérios a partir dos checks locais.

### 3.15 F2 — helper nativo Linux (snapshot histórico pré-D121; sem homologação)

> D121 dispensou a abordagem nativa e o critério de contenção física ao workspace. O helper permanece sem uso e sem build; os resultados abaixo só documentam a investigação anterior, não são instruções de estado atual.

- **Construção:** `cd platform/apps/workbench-v2 && npm run build:fs-boundary` — passou em Linux x64, Node 20.20.2, kernel 6.1.158. Exige toolchain C++/Python no build. Helper está no mesmo processo; não inicia servidor/porta/processo.
- **Typecheck:** `npm run typecheck` passou após integrar `fsSeguro.ts`, executor e fechamento explícito do descritor raiz por fluxo.
- **Testes focados:** `npx vitest run src/bairros/2-inteligencia/casas/agir/__tests__/fsSeguro.test.ts src/bairros/2-inteligencia/casas/agir/__tests__/discos.test.ts src/bairros/2-inteligencia/casas/agir/__tests__/lixeira.test.ts src/bairros/2-inteligencia/casas/agir/__tests__/excluir.test.ts src/bairros/2-inteligencia/casas/agir/__tests__/rotas.test.ts` — **5 arquivos, 38/38** (22 dedicados a FS/lixeira/excluir). Testa leitura/listagem/criação exclusiva/escrita; traversal, caminho absoluto, symlink/hardlink; busca não segue symlink; worker concorrente alterna diretório e symlink enquanto o processo tenta read/create/write; sentinelas externas ficaram intactas. Lixeira/exclusão e prévia não acessam o disco e falham fechado.
- **Fora da evidência:** build Vite completo não rerodado (OOM prévio); suíte unitária completa e E2E não rodadas após F2; Windows/macOS, junction/reparse points, troca concorrente em hardware Windows e homologação humana não executados. Não declarar F2 concluída.
- **Suíte global:** `npx vitest run` → 934 passou / 13 falharam / 22 skip. Falhas: `App.test.tsx` (assert de regeneração), `TerminalPanel.test.tsx` (9; corresponde ao conjunto já registrado em baseline histórico), `iconLabels.test.ts`, `themeTokens.test.ts`, `visualStates.test.ts` (3). Não foi rerodado um baseline integral antes desta missão; não atribuir causalidade à F2. Os cinco arquivos focados F2 passaram.
- **Uso:** compilação do addon é requisito das operações Linux; `npm run build` e `npm run preview` chamam o build nativo. Sem o `.node`, kernel compatível ou syscall permitida, F2 retorna indisponível e nunca usa caminhos Node como fallback.

### 3.16 Continuidade D119 — snapshot pré-D121 (2026-10-27; histórico)

> Os registros F1/F3/F5-B continuam evidência histórica útil. As conclusões F2/F4 de bloqueio total e o requisito de contenção/CAS adversarial foram substituídos por D121.

#### F1
- Commit `b2c49b4` endurece rotas locais sensíveis: sem Origin, leituras `/api`, `/fs`, `/git`, `/pty` exigem `Sec-Fetch-Site: same-origin`; mutações exigem Origin exato e JSON (`application/json`), e Fetch Metadata incompatível quando presente é rejeitado.
- `npx vitest run src/server/localBoundary.test.ts --reporter=dot`: **6/6**; `npm run typecheck -- --pretty false` e `git diff --check`: passaram. Sem novo E2E de browser, preview ou revisão visual/operacional; F1 permanece parcial, sem homologação.

#### F2
- Com addon Linux compilado: `fsSeguro.test.ts` + `discos.test.ts`, **18/18**. Isso não cobre o novo achado adversarial: um harness Node isolado executou `SandboxRoot.createExclusive` enquanto um Worker renomeava `workspace/slot` para `outside/slot` e de volta; foi observada publicação transitória de `probe-0` em `outside/slot` (`ok:1000`, `fail:2`). Depois de parar o Worker, a pasta foi movida de volta antes da contagem e o fixture foi limpo; o contador externo final zero não elimina a observação durante a corrida.
- Segundo harness isolado, `readFile('slot/secret')` retornou `OUTSIDE-SECRET` quando o diretório externo `outside/slot` foi movido momentaneamente para `workspace/slot` e retirado durante a leitura. Isso comprova que a resolução `openat2` e o descritor fixado não garantem subárvore física imutável após resolução.
- Mitigação fail-closed commit `787b987`: `fsSeguro.ts` deixou de carregar/expor o addon e `abrirRaizDiscoSegura` sempre retorna null; `build-boundary.cjs` agora não compila/empacota o helper. Todas as ferramentas Agir de disco (ler/listar/buscar/criar/escrever) recusam, sem fallback path-based. `discos.test.ts` valida a recusa de todas as cinco operações; `fsSeguro.test.ts` valida que a API não é exposta. Regressão `fsSeguro`+`discos`+`rotas`+`agir`: 45 passaram, 17 skipped; typecheck passou. Quatro testes do helper nativo e 13 testes de operações de disco foram skipped porque o wrapper está intencionalmente desativado e não contam como evidência positiva. A primitiva C++ não está corrigida. Windows permanece não testado; exclusão continua fail-closed.

#### F3 / contexto de sessão
- `rotas.test.ts` inicialmente falhou porque esperava `ok:false` sem considerar o addon nativo disponível. Commit `3d8695d` tornou o teste condicional ao addon e rotas+Agir passaram 43/43. Após o gate F2 `787b987`, o helper deixou de ser exposto e a asserção atual exige `tool_result ok:false` com motivo F2, arquivo inexistente e aprovação duplicada 409; `rotas.test.ts` + `agir.test.ts` continuam 43/43. A alteração de teste não muda a lógica de claim/cancelamento.
- `agirContext.test.ts` + `database.test.ts`: **6/6** ao executar com `AGENTE_WINDOW_TEST_HOME` e `HOME` em diretório temporário isolado, removido após os testes.

#### Regressão/UI
- Regressão de 12 arquivos e seleção F1/F3/F5-A/B: **175 passou, 17 skipped, 1 falhou**. Única falha: `App.test.tsx` → “conecta regenerar e feedback ao estado persistido da mensagem”, status esperado “Resposta regenerada”, recebido “Regenerando resposta”. Reexecução isolada desse teste: **1/1 passou**. Sem comparação integral nova com baseline nesta continuidade; causa inconclusiva, não atribuir como regressão nem como ambiente comprovado.
- Warnings `fetch('/fs/workspace')` relativo inválido e respostas 404 são dos mocks/jsdom e não impediram os demais casos, mas permanecem ruído de teste. Suite E2E de navegador e suíte global completa não foram rodadas.

#### F5-B: contrato DeepSeek e dependências
- A documentação oficial DeepSeek descreve tool calls em OpenAI Chat Completions e diz que no thinking mode o `reasoning_content` precisa ser enviado em todas as chamadas subsequentes que carregam `tools`; sua ausência pode produzir HTTP 400. O endpoint oferece `thinking.type=disabled`, mas o adaptador Agir não preserva `reasoning_content` nem desabilita thinking. O modelo pode declarar suporte a tools e ainda assim o par/configuração não ser compatível com Agir. Estado permanece `unknown`/bloqueado; nenhuma chamada upstream, chave ou segredo foi usado. Referências: https://api-docs.deepseek.com/guides/tool_calls/ · https://api-docs.deepseek.com/guides/thinking_mode/ · https://api-docs.deepseek.com/api/create-chat-completion/.
- `npm audit`: **9 vulnerabilidades** no grafo total (3 critical, 2 high, 4 moderate); `npm audit --omit=dev`: **0**. `npm ls`: Vite 5.4.21, Vitest 2.1.9, `@vitest/coverage-v8` 2.1.9, tinypool 1.1.1. Correções propostas pelo audit envolvem majors; nenhum upgrade/`npm audit fix` foi executado.

### 3.17 F1–F5-B pós-D121 — testes em Linux (2026-10-27; sem homologação)

**Escopo operacional:** paths relativos partem do workspace; caminhos absolutos/externos pedidos são resolvidos sem sandbox própria e dependem das permissões usuais do SO. Operações de disco usam Node.js; helper nativo permanece desativado. `criar` não substitui destino, `escrever` exige leitura prévia e compara hash/fingerprint; hard links múltiplos são recusados na escrita; exclusão segue bloqueada. `agent/edit` server-side permite criar/escrever sem cartões repetitivos; `ask/plan` não mutam. Modo vindo no payload do run é ignorado, grants continuam sob autoridade do servidor.

**Evidência de regressão** (HOME/DB temporários, sem variáveis comuns de credenciais reais):

- F1–F5-B direcionada em HOME isolado: **22 arquivos; 223 testes passaram, 17 ignorados** (inclui 4 skips históricos do helper nativo, ainda desativado). `App.test.tsx`: 60 totais, **47 passaram/13 ignorados** após mock de `/api/agir/mode`.
- Teste F3 streaming/parada: os três cenários `chatStreamingFatia09.test.tsx` inicialmente falharam porque o mock não respondia à nova rota de registro de modo. Mock foi corrigido sem alterar comportamento F3 e a suíte passou **3/3**; `App.test.tsx` igualmente passou. Os 404/warnings de Explorer e `api/sessions` foram respondidos por fixtures, sem side effects reais.
- Após ajustes adicionais em disco: TypeScript passou; `discos.test.ts`, `territorio.test.ts`, `rotas.test.ts`, `frontier.test.ts`: **4 arquivos, 49/49**.
- Testes `discos`: cobrem paths externos/relativos, fixtures temporárias, criação exclusiva e colisão, edição após leitura, conflito externo observado e recusa sem alterar os bytes concorrentes, links simbólicos e recusa de hard links múltiplos. `territorio`: resolve relativo/absoluto e destino/link estático. `rotas`: autoridade de modo server-side, payload não pode escolher permissões, Ask/Plan sem side effects e Agent/Edit sem confirmação repetida. Não houve provedor real.
- F1: `localBoundary.test.ts` cobre `/api/agir/mode` como mutação same-origin; cross-origin e sem Origin são recusados. F3: fixtures/cancelamento e regras de approval passam na regressão; `chatStreamingFatia09` 3/3 e novo teste App de Parar durante registro de modo pendente 1/1 confirmam abort do preflight e ausência de `/api/agir`; sem E2E de browser.

**Regressão ampla e build:** `npx vitest run` em Linux com HOME/DB isolados, sem credenciais API comuns: **121 arquivos, 117 passaram/4 falharam; 962 testes passaram/12 falharam/20 skip**. As 12 falhas ficaram em `TerminalPanel.test.tsx` (9), `iconLabels.test.ts` (1), `themeTokens.test.ts` (1) e `visualStates.test.ts` (1); erros observados são fixture/contrato de terminal e contratos visuais/tokens, sem atribuição às mudanças F1–F5-B. O build inicialmente não encontrou `pty.node` porque `npm ci --ignore-scripts`; `npm rebuild node-pty` corrigiu isso. `npm run build` então passou o helper no-op e `tsc -b`, mas Vite foi encerrado por OOM, heap ~943 MB.

**Ainda pendente:** `git diff --check`; revisão final de diff; prova operacional manual Linux adicional, separada dos testes Vitest; homologação Windows real (ACL, reparse/junction, hard links, create-exclusive, rename em arquivo aberto e permissões) e aceite humano. Não declarar Windows testado sem execução real. Risco de processo malicioso da mesma conta trocar paths durante a operação é aceito e documentado, não mitigado. Limites de rename/ACL/metadados/durabilidade podem variar por FS. Nenhum commit/push desta rodada até o registro final; D98/Fatia 13 permanecem fora do escopo.

## 4. Becos sem saída (não tente de novo)

### 4.1 Memória
- **Dois Vite (5174+5175) + suíte com Monaco (14, 14c) → "Page crashed" / timeout em `page.reload`.** Parece regressão, é OOM. Rode com um Vite só.
- `--workers=2` → thrashing (46 s → 7 min por teste) e Chromium órfão.
- code-server (~900 MB com 2 extension hosts) não cabe junto com a bateria. Abrir pasta no 8080 via Playwright dispara extension hosts e trava.
- **Proibido** buildar VS Code/code-server da fonte (`docs/arquivo_morto/16-INICIAR-POR-AQUI-IA-EXECUTORA.md`). Runtime pronto em `.cache` via script de restore; `/tmp` (tmpfs 1 GB) enche → `TMPDIR=/home/user/.cache/tmp`.

### 4.2 Playwright
- `addInitScript` roda também no `page.reload` — limpar `localStorage` só com flag em `sessionStorage` quando o teste precisa reler persistência.
- `mouse.move` com coordenadas fracionárias → ±1 px no delta. Arredondar e tolerar ±1.
- Transição CSS de largura quebra asserts de `boundingBox` — os componentes novos **não** têm transição (o VS Code real também não anima a Side Bar).
- `:has(> …)` não funcionou nos seletores do projeto.
- Activity Bar expõe `role="tab"`; `getByRole('tab', {name})` colide com abas do editor → escopar.
- Monaco DiffEditor: < 900 px vira inline; há 2 `.view-lines`.
- Para provar DnD com **mouse real** (diagnóstico, não para a bateria): `chromium.launch({ headless: false })` sob `xvfb-run`, `Input.setInterceptDrags {enabled:false}` numa `CDPSession` e `Input.dispatchMouseEvent` pressed/moved/released — o próprio Chromium inicia o drag; foto da tela com `import -window root`. Usado na 5.5 (prints c5.5/05–09).
- HTML5 DnD nativo **não dispara** com `page.mouse` em Chromium headless → disparar `dragstart`/`dragenter`/`dragover`/`drop`/`dragend` via `dispatchEvent(new DragEvent(..., { dataTransfer: new DataTransfer() }))` dentro de `page.evaluate` (helper `dnd()` em `sessao_15_drag_drop_views`). `dragover` só enxerga `dataTransfer.types`, nunca o payload.
- `WS /fs/watch` é flaky; `13_search` "across M files", `12_explorer` T9, `14` T13 são flaky conhecidos — re-rodar 1× antes de declarar regressão.

### 4.3 Vite / código
- esbuild do Vite pode morrer (`The service is no longer running: write EPIPE`) após cópias de arquivo/HMR em rajada com pouca RAM — a página mostra overlay vermelho e todo teste dá timeout no `waitForSelector`. **Reiniciar o Vite** (stop/start), não é bug do código.
- Plugins fs/git carregam no boot do Vite: mudança em `server/**` exige reiniciar o Vite.
- `git stash`/`pop` grande com Vite no ar pode matar o esbuild.
- `/fs/stat` é POST `{uri}`; nunca filtrar `fs.changed added`.
- `module.mount/unmount` em callback-ref: adiar `reactRoot.unmount()` com `setTimeout`.
- `npx tsc` sem `node_modules` instala outro pacote — usar `npm run typecheck`.

### 4.4 Processo
- Interrupção do usuário no meio de `playwright test` deixa processos comendo RAM — limpar antes de retomar.
- Testes longos precisam **caber num turno**; ao trocar de mensagem tudo recomeça (§3).

---

## 5. Ferramentas existentes (onde estão, para que servem)
| Arquivo | Uso | Versionado? |
|---|---|---|
| `platform/apps/workbench-v2/run-antiregressao.sh` | bateria §9 em série com reseed | sim (c1) |
| `platform/apps/workbench-v2/shot.tmp.mjs` | print de uma URL sem travar com Monaco | **não** (temporário; ver `docs/04 - ARQUITETURA E REGRAS DURAS.md §4`) |
| `/home/user/restore-code-server.sh` | restaurar runtime do code-server em `.cache` e subir 8080 | fora do repo (cópia em `uploads/restore-code-server.sh.txt`) |
| `e2e_05_00/e2e_canonical_5175.sh`, `kill_orphans.sh` | driver de bateria e limpeza, do agente externo | **não estão neste clone** — só citados em `05_02`; recriar se necessário a partir de §3 |
| `platform/apps/workbench-v2/probe-terminal.mjs`, `validacao-real-workspace.mjs` | sondas antigas (FATIA-03/04) | sim; não usadas na FATIA-05 |

---

## 6. Validação técnica atual da FATIA 06.4a

A homologação humana está no `08`. Esta seção registra somente o que a IA deve conferir antes de entregar o gate Windows.

### 6.1 Ambiente
- Vite na porta **5174 real**.
- `npm run typecheck` com 0 erros.
- Specs de fixture nunca apontam para 5174.

### 6.2 Checklist técnico da 06.4a
1. Pasta sem Git é aceita com `useWorktree=false`, `worktree_path=NULL`, branch ausente e PWD direto.
2. Pasta Git também usa o diretório original no fluxo padrão; não cria branch/worktree.
3. Trocar sessão chama `POST /fs/workspace { path }` e atualiza Explorer/Search/SCM para a raiz ativa.
4. F5 restaura sessões e workspace ativo sem duplicação.
5. Recentes ficam em `~/.agente_window/recent-workspaces.json`, máximo 10 e sem duplicatas.
6. Excluir sessão sem worktree remove apenas persistência; nunca remove a pasta real.
7. `useWorktree=true` em pasta sem Git falha com `worktree_requires_git`, sem fallback silencioso.

### 6.3 Último resultado medido
- Typecheck: 0.
- Alvo da 06.4a: 71 pass / 13 skip.
- Suíte completa: **722 pass / 9 falhas preexistentes / 16 skip**.
- Playwright terminal: 3/3.
- Homologação no Windows real: **concluída com ressalvas em 2026-10-10**; itens 1/3/4/5 comprovados em vídeo e 2/6/7 aceitos pelo usuário com base na validação local. 06.4b liberada.

## 7. Gate local consolidado da FATIA 06 (2026-10-11)
- Typecheck: 0 erros.
- `SessionLanding.test.tsx`: 11/11.
- `App.test.tsx`: 46 pass / 13 skip.
- `providers.test.ts`: 2/2; garante escrita sem `apiKey`, env status e validação de URL.
- `workspaces.test.ts`: 7/7; inclui Git/não-Git, `realpath`, recentes, listagem de diretórios e plataforma do picker.
- Servidor Debian 5174: GET/PUT `/api/providers`, arquivo real e contratos de workspace passaram.
- Uma primeira tentativa de Playwright foi bloqueada por `libnspr4.so`; após instalar as dependências no ambiente efêmero, a execução real passou conforme §§8–9 abaixo.
- `git diff --check`: sem erro de conteúdo. Documentos canônicos: 9.

## 8. Revalidação final 06.4c/Fatia 06 (2026-10-11)
- Typecheck: 0.
- SessionLanding: 11/11, incluindo autocomplete `/` e seleção que preenche `/home/`.
- Workspace server: 7/7, incluindo listagem exclusiva de diretórios reais.
- Providers: 2/2.
- App: 46 pass / 13 skip.
- Playwright Chromium real no Debian, 1400×900: `/` listou raiz; seleção navegou até `/home/user/`; criação da sessão passou; comando `pwd` no xterm retornou `/home/user`; Conta > Provedores abriu 3 cards; zero `pageerror`. Evidência local não versionada: `/home/user/fatia06-linux-playwright.png`.


## 9. Gate Workspace Switcher
- Typecheck 0; WorkspaceSwitcher 3/3; SessionLanding 11/11; workspace/providers 9/9.
- Playwright Debian 1400×900: raiz listou home/mnt/tmp; `/mnt/` mostrou pasta vazia; `/tmp` sincronizou `/fs/root=file:///tmp`, `document.title=/tmp` e `pwd=/tmp`; zero page errors.

## 10. Bateria e Gates de Teste — FATIA 07: Destravar (ex-"6.1", renumerada por D64)
Para a entrega da **FATIA 07 — Destravar** (SPEC na Parte 2 do `06`), os seguintes testes automatizados devem ser adicionados/validados antes da homologação humana:
1. **Teste de Sincronização Atômica (`App.test.tsx`):**
   - Disparo de seleção de pasta deve chamar imediatamente o recarregamento do Explorer e a notificação de `cd` ao PTY, sem necessidade de despacho de mensagem no chat.
2. **Teste de Abertura de Provedores na Landing (`SessionLanding.test.tsx` / `App.test.tsx`):**
   - Disparo da ação de abrir Provedores a partir do estado inicial (zero sessões / landing vazia) deve montar a tela no editor moderno com sucesso.
3. **Teste de Purga do Visualizador Legado:**
   - Teste estático/unitário confirmando que nenhum componente de `components/legacy/` é instanciado na árvore React.
4. *(movido)* **Teste de Limpeza de Buffer do Terminal (`clear`):** saiu desta fatia — agora integra a **FATIA 16 — Terminal 2.0** (pós-D95) (DEBT-01, por D64).
5. **Higiene — onda 1 (D74):** marcar como `skip` os 13 E2E mortos (§2.4), preservando o registro (**não apagar**).
6. **Pré-requisito em cascata:** a **FATIA 08 não inicia** sem typecheck 0 e aprovação deste gate.

## 11. Análise de vídeos do usuário (método validado em 2026-10-12)
O usuário grava a tela e envia o arquivo; a análise tem de cruzar **áudio** e **imagem** antes de concluir qualquer coisa. Pipeline validado em um MP4 de 4min02s (1904×1076, H.264, AAC).

1. **Nunca ler como texto:** o arquivo pode chegar como `.mp4.txt`. Renomear, confirmar com `file` (deve dizer ISO Media/MP4) e medir com `ffprobe` (duração, streams, resolução). Ler bytes de MP4 como texto não ajuda.
2. **Instalação (por turno — não persiste entre mensagens):** `sudo apt-get install -y ffmpeg` + `python3 -m pip install faster-whisper` (~25 s no apt+pip; `sudo -n` funciona e o Hugging Face é acessível do sandbox).
3. **Áudio:** `ffmpeg -i video.mp4 -vn -ar 16000 -ac 1 -c:a pcm_s16le audio.wav`.
4. **Transcrição:** faster-whisper **small**, `device='cpu'`, `compute_type='int8'`, `cpu_threads=2`, `language='pt'`, `beam_size=5`, `vad_filter=True`, `word_timestamps=True`. ~84 s para 4 min de áudio. Conferir idioma detectado, probabilidade e se os segmentos cobrem a duração.
   - **PyAV quebra** em `transcribe('audio.wav')` com `TypeError: open() got an unexpected keyword argument 'metadata_errors'`. Não abandonar: carregar o WAV como array NumPy (`wave` + `astype(np.float32)/32768.0`) e passar o array.
5. **Frames:** periódicos (`fps=1/15,scale=1280:-2`), de cena (`select='gt(scene,0.18)'`) e **dirigidos por timestamp** (`-ss T -frames:v 1`) nos pontos que a fala marca. Folhas de contato com `drawtext` (`%{pts\:hms}`) + `tile` dão panorama rápido; **atenção**: em clipes extraídos com `-ss`, o rótulo `pts` reinicia em zero — somar o offset do corte.
6. **Timestamps exatos sem perder tempo:** extrair `fps=1` do vídeo inteiro (242 JPEGs) e casar cada frame periódico por comparação de pixels (MSE) — MSE=0 identifica o segundo exato. Não estimar por aproximação em trecho que vá para doc.
7. **Cruzar fala × tela** antes de concluir; vídeo do usuário **prevalece** sobre o 8080 do sandbox. **Cuidado com o risco de ler o app errado:** os vídeos alternam **VS Code original × clone** — confirmar qual app está na tela (o clone aparece em `localhost:5174` na barra de endereço do navegador; o original tem barra de status roxa e menus PT-BR).
8. **Onde trabalhar:** artefatos (áudio, transcrição, frames) em `/home/user/video_analysis/` — **nunca** dentro do repositório; nunca commitar mídia ou transcrição. Relatório pode ser salvo lá como arquivo auxiliar da sessão. *(Limpeza de 14/10: as pastas de 12–13/10 foram apagadas para liberar espaço; o conteúdo está preservado em `/home/user/uploads/registro_alinhamento/2026-10-12_13_analises_de_video_arquivadas.md` e o script com o fallback NumPy ficou em `ferramentas_analise/transcrever_whisper_numpy.py` — pasta removida na limpeza de 21/10.)*
9. **Escopo:** análise **não autoriza implementação**. O vídeo revela requisitos; implementar só com ordem explícita. Achados viram linha em `docs/06` (dívida) e/ou `docs/07` (histórico).

## 12. Habilidade de podcast (skills_podcast 4.0.1 — Greenforged Edition)
Pacote de produção de podcast (orquestrador → escritor → atomizador/validador → produtor de áudio) extraído em `uploads/skills_podcast 4.0.1 (Greenforged Edition)/` — **fora do repositório; não versionar** (regra do `§11 item 8`). Entrada: `inicializador.txt` → `README.md` + `orquestrador/BOOT_ORQUESTRADOR.md` + `orquestrador/SKILL_ORQUESTRADOR.md`.

- **Uso neste projeto:** transformar o estado da obra em conversa em linguagem simples para o usuário (contextualizar antes de decidir). Corpus = repo + conversas + análise do vídeo.
- **Adaptação validada em 2026-10-12** (Episódio 01): gênero novo **`GENERO_ESTADO_DA_OBRA`** (8 segmentos, adaptado do Detalhado); roteiro, JSON e estado em `/home/user/podcast/` (fora do repo). Áudio opcional (o usuário dispensou nesta rodada; JSON pronto para gerar depois).
- **Regras da casa mantidas:** balanceamento ≤ 20% entre speakers (trava dura), disfluências ≥ 1 a cada 3 falas, Speaker B elabora (não só pergunta), termo técnico sempre traduzido, fecho com gancho.
- **Validação adaptada:** o MARCH cego multiagente exige agentes separados; quando não for possível, validar **em agente único** cruzando cada afirmação com os arquivos do repositório (resultado em `_resultado_validacao.json`; exigir 0 não-encontradas para aprovar).
- **Cuidado:** a fatia só aceita roteiro com acentuação PT-BR correta (primeira passada saiu sem acento e foi corrigida — não repetir).

## 13. Bateria e prova — FATIA 08: Conectar (Provedores) (2026-10-15)
> Baseline no HEAD `fde5f0f`: typecheck **0** · unit **765✓ / 12✗ (pré-existentes) / 16 skip** (§2.5.1) · E2E da fatia **6/6**.

**Unit da casa** (`src/bairros/2-inteligencia/casas/provedores/__tests__/`, **37/37**):
| Arquivo | Testes | Cobre |
|---|---|---|
| `registro.test.ts` | 6 | 8 descritores, ids únicos, protocolos com adaptador, endereços padrão, o genérico |
| `providersRepo.test.ts` | 13 | máscara, precedência **arquivo > ambiente** (D84), migração v1→v2 com `.bak`, `validarEntrada`, gravação 0600, revelar chave, id desconhecido |
| `probe.test.ts` | 13 | `fetch` mockado: ok · 401 · endereço · tempo (timeout 10 s) · http · resposta · catálogo e ping de conversa |
| `frontier.test.ts` | 5 | fronteira LEGO: fora da casa só o barrel (exceção estreita do plugin), deps permitidas, `contract.ts` sem `any`, `as unknown as` confinado, dono único das regras |

**E2E** (`e2e/provedores_fatia08.spec.ts` — **6/6**, ~32 s) contra **stub local** (`uploads/stub_provider.cjs`, porta 4599; falha 401 com chave errada e 405 no caminho `/sem-catalogo`) e servidor iniciado com `AGENTE_WINDOW_PROVIDERS_PATH=/tmp/prov-fixture/providers.json` — o arquivo real do dono **nunca** é tocado (o `beforeEach` confere `storage:'fixture'` e o caminho).
| Teste | Prova |
|---|---|
| T1 | Conta ▸ Provedores: 8 itens + endereços padrão por provedor (NVIDIA = `integrate.api.nvidia.com/v1`) |
| T2 | Genérico: conexão de verdade (200 + 5 modelos), buscar modelos, escolher, salvar, **F5** e tudo no lugar |
| T3 | Máscara no campo + **olhinho** (D83): revela a chave inteira sob clique e volta a ocultar |
| T4 | **Falhas honestas:** 401 ("Chave inválida") e endereço inalcançável ("Não deu para alcançar") |
| T5 | Serviço que não lista modelos (405): aviso honesto + **modelo digitado à mão valendo** |
| T6 | **Provedor ativo:** chip verde, persiste após F5 |

**Contrato anti-trapaça:** a spec nova nasceu com asserções e na convenção exigida — `e2eAssertionContract.test.ts` **verde** (na 1.ª tentativa ele reprovou por indentação; corrigido e virou lição para specs futuras).
**Evidências:** `/home/user/validacao_fatia08/` (prints `f08_T*.png` + `e2e_saida.txt`) — pasta **externa** ao repositório.
**Limitação registrada (honesta):** a prova automatizada usa **serviço simulado**; a validação com **provedor real** é o roteiro do dono (`08` PARTE C). A migração do v1 real só será exercitada no primeiro uso do dono (o sandbox não tem o arquivo dele). **Nota D99:** este registro descreve a prova da FATIA 08 e a homologação funcional feitas à época; a responsabilidade vigente por testes técnicos com provedores reais está em `§3.9`.

### 13.2 Validação do dono com serviço REAL (15/10, via vídeo analisado em 16/10)
Duas IAs independentes (transcrição Whisper + frames + IA com visão de vídeo) convergiram sobre a gravação do dono:
| Prova | Valor exato |
|---|---|
| Ollama local (`http://localhost:11434`) | **"Conexão aprovada. O serviço respondeu em 209 ms e mostrou 5 modelos."** |
| Genérico → LiteLLM (`http://0.0.0.0:4000`, `meu-pool`) | **"…respondeu em 158 ms e mostrou 4 modelos."** |
| Chave | mascarada o vídeo inteiro; nunca revelada |
| Erros | **nenhum** (nenhuma faixa vermelha, nenhuma tela cinza) |
Divergências resolvidas por recorte ampliado: os números dos ajustes são `99999999999999`/`10000000000000000` (a IA de vídeo leu "999/1000") e o rodapé do chat **tem** "Claude Sonnet 4" (a IA de vídeo disse que não). Registro completo: `uploads/midia_fatia08/ANALISE_VIDEO_15-10.md` (fora do repo; mídia apagada a pedido do dono em 16/10).

### 13.1 A/B da suíte E2E completa (2026-10-15) — **zero regressão da FATIA 08** (com ressalva honesta)
Ao rodar a suíte E2E **completa** neste sandbox, o resultado é ruidoso: **88 failed / 21 skipped / 87 passed (33,4 min)** — muito pior que a auditoria histórica (166/180 em `ba571dd`), e **não** é da FATIA 08.

**Método (D"/A-B contra estado anterior"):** as **21 specs que falharam** foram rodadas também no estado **anterior** (`e182960`, worktree `/tmp/ab_pre`, mesmo seed, mesmo servidor, 5174) → **88 failed / 10 skipped / 49 passed (31,3 min)**.

**Comparação por ID de teste:** 88 falhas nos dois estados; divergem apenas **2 para cada lado** — e **trocando de teste dentro do mesmo arquivo**, o que caracteriza **instabilidade**, não regressão:
| Spec | Estado NOVO (`fde5f0f`) | Estado ANTIGO (`e182960`) |
|---|---|---|
| `sessao_14d_commit_input` | falha `:90` (T3) na rodada completa; `:58` (T1) na rodada isolada | falha `:58` (T1) |
| `sessao_15_activity_bar` | falha `:265` (T5) | falha `:71` (T1) |

**Prova direta com spec isolado:** `sessao_15_editor_maximize` (10 testes) = **9✗/1✓ nos DOIS estados** (rodado isolado, servidor limpo e seed de 5 sessões em cada) — falha idêntica, pré-existente.

**Leitura honesta:** a suíte E2E completa **não é régua neste sandbox** (40 falhas por *timeout* de 30 s em áreas congeladas que a fatia não toca: explorer, search, git, editor, activity bar). A régua usada continua sendo: (a) as baterias focadas já registradas (§2.4/§2.5/§2.6) e (b) o A/B por spec. **Nenhuma falha exclusiva da FATIA 08**; a bateria da fatia é **6/6** (§13).

### 13.3 Buraco de teste identificado (16/10) — nenhuma trava dizia ONDE a superfície abre
A sonda `sonda_01_debt09.cjs` (FATIA 07) e a bateria da FATIA 08 verificavam que a tela **abre** (aba, `.providers-view` visível, zero erro de console) — **nenhuma** verificava **onde/como** ela abre (superfície, estado do painel, maximizado × divisão). Foi por esse buraco que o **DEBT-04** (reaberto pelo dono em 16/10) passou. **Trava proposta** (entra junto do fix da opção A, `06 §8.3`): teste E2E de contrato — "Conta ▸ Provedores abre com o editor **maximizado** (`.desktop-surface-group.editor-maximized`, sem `.chat-pane`)"; e, no unit, contrato do estado de layout por tipo de aba.

### 13.4 FATIA 10 — bateria da fatia e estado da suíte (19/10)
- Unit: **872✓ / 12✗ (pré-existentes e intocáveis: `TerminalPanel`×9, `iconLabels`, `themeTokens`, `visualStates`) / 16 skip**. O flaky "regenerar" do `App.test` segue intermitente sob carga (provado pré-existente via stash no C1; hoje: 3/3 no estado limpo, 4/4 isolado com as mudanças da fatia, e o arquivo inteiro 46✓ logo depois de falhar — corrida a corrida).
- E2E régua (por fatia, conforme §13.1): **fatias 08 + 09 + 10 = 15/15**, contra os stubs 4599/4610 e território REAL em `/tmp`. A `agir_fatia10` (5/5) prova: cartão aparece e **nada é escrito antes do Permitir**, o disco recebe o conteúdo exato, negar não escreve, "Permitir na Sessão" vale no fluxo e sobrevive ao F5, e ferramenta nenhuma sai da pasta.
- Suíte E2E **completa**: segue não-régua neste sandbox — travou >25 min nas specs antigas de terminal/PTY (ver §13.1: 88✘ ambientais já auditados). A bateria da fatia é a régua.

## Pós-11: travas de regressão por correção (C1–C7, 21/10 — FATIA 11 homologada, D96)
Cada coisa tratada no pós-11 e ONDE mora a proteção que impede regressão. "Prova viva" = conferência com o app rodando (prints fora do repo, pasta `prova-pos11/`).
| Correção | O que a trava garante | Trava (arquivo real) |
|---|---|---|
| C1 (`7bc2231`) ocioso 300s | fio lento-mas-vivo NÃO sofre timeout | `casas/agir/__tests__/vizinho.test.ts` — "fio saudável e LENTO: o ocioso NÃO dispara" |
| C1 absoluto 1800s | fio pingando para sempre morre no total | `vizinho.test.ts` — "rede absoluta: pingando PARA SEMPRE morre no total" |
| C1 retomada transitória | erro 500 guarda retomada; Continuar retoma de onde parou | `agir.test.ts` ("erro TRANSITÓRIO… retomável") + `rotas.test.ts` ("erro transitório (500) guarda retomada") |
| C1 erro definitivo | erro de chave NÃO oferece retomada | `agir.test.ts` — "erro DEFINITIVO (chave): sem retomada" |
| C2 (`7c42fa3`) progresso/cartões | SEM teste dedicado — guardado pela suíte App (49 testes) + régua E2E + provas vivas B/C | `src/__tests__/App.test.tsx` + régua 18/18 |
| C3 (`224c58c`) textos honestos | ferramentas dizem que NADA foi gravado; recusas honestas | `casas/agir/__tests__/discos.test.ts` 10/10 |
| C4 (`5ec8c48`) Explorer pós-escrita | agente escreve → Explorer mostra sem resselecionar | E2E `agir_fatia10` 5/5 + `teto_fatia11` 2/2 (7/7) + prova viva A (evento `refreshed` sem unit dedicado) |
| F11 teto/Continuar | teto pausa com cartão; Continuar dá +2 no mesmo fluxo; Parar morre limpo | `e2e/teto_fatia11.spec.ts` T1 + `agir/rotas.test.ts` (evento `teto`, 409 sem pausa) |
| F11 Config | salva teto+rolagem e sobrevive ao F5 | `teto_fatia11` T2 + `casas/config/__tests__/ConfigView.test.tsx` |
| F11 auto-scroll | só-no-fim; desligado nunca desce | `src/__tests__/ChatPanel.test.tsx` ("só-no-fim…", "desligado na config…") |
| C6 (`4c8df87`) iterações/Continuar | Continuar funciona; rename validado por tsc + suíte verde (sem trava textual) | `teto_fatia11` T1 + unit base idêntico |
| C7 (`4321393`) diff re-clicado | A→A→B: diff visível + zero erros fatais | `e2e/diff_sem_travar.spec.ts` 3/3 |
| Régua geral | 08+09+10+11 sem regressão + specs honestas | 18/18 na ordem canônica + `e2eAssertionContract.test.ts` (anti-trapaça) |

## FATIA 12: travas de regressão (21/10 — homologada D97)
Onde mora a proteção de cada comportamento da fatia (servidor em `casas/agir/server/` + `e2e/excluir_fatia12.spec.ts`).
| Comportamento | O que a trava garante | Trava (arquivo real) |
|---|---|---|
| `excluir` no catálogo | ferramenta existe, anunciada nos 4 canais, `ehMexida` | `anuncio.test.ts` (6 ferramentas) + `ferramentas.ts` |
| Lixeira por SO | Windows = Lixeira real (PowerShell, switches oficiais); Linux = XDG com bilhete; resto = erro honesto | `lixeira.test.ts` 12 testes + E2E T1 (lixeira real Linux) |
| C4 switch + detalhe | sem switch inventado; recusa traz o stderr/stdout do Windows; teto 3 min | `lixeira.ts` (`detalheErroWindows`) + casa 92/92 |
| RF12-3 sessão nunca cobre | `sessao` p/ excluir = 400; cartão sempre pergunta | `rotas.test.ts` + E2E T3 |
| Território = pasta ativa | fora (`../`, irmã, outro disco) = recusa honesta, nada some | `territorio.test.ts` 15/15 + E2E T4 |
| C5 canônico no Windows | dentro com caixa diferente/prefixo UNC/barra inicial NÃO dá "fora" | `territorio.test.ts` (5 testes win32) |
| Cartão reforçado | sem-desfazer + prévia/contagem do servidor, sem botão de sessão | `CartaoFerramenta` + E2E T1/T5 |
| Negar | "nada sumiu"; arquivo continua na pasta e fora da lixeira | negação no loop + E2E T2 |
| Régua geral | 08+09+10+11+12 sem regressão | 23/23 na ordem canônica + `e2eAssertionContract.test.ts` |

## Reteste independente Windows — 2026-10-28 (F1–F5-B; sem homologação)

**Baseline:** branch `docs/capacidades-d102-alinhamento`, HEAD `24d10542a980d2c84a6dee67b85be92db001a7aa`, árvore inicialmente limpa. Confirmados `253d8e1` (F3/F5-A) e `24d1054` (ACL). Os nove canônicos não receberam a auditoria Windows anterior neste checkout; seus resultados foram recuperados das evidências externas, sem inventar um registro anterior inexistente no 09. Este registro substitui como evidência atual o relatório auxiliar de 27/10, preservado em `arquivo_morto/auditoria-windows-correcoes-2026-10-27.md`. Voltaram a existir somente nove arquivos ativos na raiz de docs.

**Ambiente:** Windows x64 23H2, build 22631.6199, volume C: NTFS; Node 24.16.0, npm 11.13.0, Edge headless real via Playwright. Dependências instaladas com `npm ci --ignore-scripts`, seguido de rebuild de better-sqlite3 e node-pty. HOME e USERPROFILE isolados, provedores OpenAI-compatible fictícios em loopback, provas canary simuladas `verified`. Nenhuma credencial ou chamada real. Servidores temporários controlados por subprocesso com timeout e encerramento: `start_process` não está disponível nesta sessão Windows. D98/Fatia 13 não fizeram parte daquele reteste Windows.

**Evidência externa, fora do Git:** `C:\Users\Usuario\.codex\visualizations\2026\10\27\01a17f37-97c4-74a2-87bb-d6fbbbe5b243\retest-20261028`. Subpastas: raiz = baseline Arena; `clean` = diagnóstico de ambiente, sem alteração de produto; `fixed` = correção ACL e testes; `final` = integração com barreira de provedor corrigida. Auditoria anterior preservada na pasta irmã `audit-windows`. Scripts, JSON, logs e screenshots permanecem fora do repositório.

### Achado novo, reprodução e correção estreita da ACL

**Reprovado no baseline Arena:** salvar provedor fictício via HTTP devolveu 400; nenhuma prova `verified` podia ser estabelecida. A primeira aplicação da DACL funcionava; a segunda aplicação de `Set-Acl` no arquivo já privado falhava com `SeSecurityPrivilege`. A verificação pós-rename então removia o arquivo principal. Reproduzido fora do aplicativo, com três aplicações sucessivas: primeira passa, seguintes falham (`clean/acl-reapply.log`). Não era uma falha de F3 nem de catálogo: os testes dependentes ficaram impedidos pela gravação de credenciais.

Havia também contaminação de `PSModulePath` do PowerShell 7 herdada pelo Windows PowerShell 5.1 lançado via Node: `Microsoft.PowerShell.Security` falhava ao carregar com membros de TypeData duplicados. A normalização do ambiente resolveu somente esse impedimento, e expôs a falha real de reaplicação da ACL. Logs originais preservados; nenhum teste foi ignorado para ocultá-los.

**Correção autorizada dentro do contrato D81:** aplicar o mesmo objeto de segurança por `[System.IO.File]::SetAccessControl`, preservando proprietário, DACL privada e verificação final; remover somente `PSModulePath` do ambiente do subprocesso para ele resolver os próprios módulos. Não há helper nativo nem nova arquitetura. Teste Windows reforçado com leitura repetida do mesmo arquivo já protegido; seu inspetor independente também resolve módulos nativos. Variante direta passou três aplicações sucessivas antes da alteração de produção.

**Aprovado após correção:** `fixed/acl-ntfs.json`: três cenários, com snapshots reais das DACLs. Arquivo preexistente herdado corrigido; principal, temporários e backups com herança desativada e exatamente uma ACE Allow/FullControl não herdada para o SID atual. O observador interceptou `writeFile` para inspecionar temporários/backups antes dos bytes fictícios. Falha EIO injetada no rename preservou os bytes originais e removeu temporários. Teste Windows do repositório executado, não ignorado.

**Limites:** inspeção de DACL não simula login de outro usuário/administrador; não promete isolamento contra administrador. Falha arbitrária na verificação após rename continua fail-closed e pode deixar somente o backup anterior, sem restauração automática do principal; esse ramo não recebeu nova injeção específica. Reaplicar/verificar ACLs de todos os backups em cada leitura custa subprocessos e cresce com o histórico: timeouts observados e registrados abaixo, sem cache ou relaxamento das permissões.

### F3 — resultado integrado da corrida original

**Aprovado:** `fixed/cancel-before-commit-2.json`, 14/14. Mesmo preload externo da auditoria anterior suspende `fs.link` imediatamente antes da publicação. Arquivo ausente na barreira; pedido de cancelamento permanece sem ACK durante 600 ms; liberação publica os bytes completos; somente então resposta `cancelled_with_effects`. SSE bruto em `fixed/cancel-before-commit-events-2.txt`. A antiga confirmação prematura não foi reproduzida após a correção F3.

**Aprovado no Edge:** cancelamento durante publicação mantém o arquivo e exibe a mensagem de que alterações já concluídas foram mantidas; screenshot `fixed/f3-ui-effects.png`. Cancelar resposta atrasada antes de iniciar a mutação impediu criação. Os 29 testes de rotas Agir passaram, incluindo aprovação pendente invalidada, aprovação tardia, consumo único e continuations concorrentes. Os testes de arquivo incluem duas criações concorrentes com um vencedor e escritores que detectam versão obsoleta. Não se alega rollback nem proteção contra corrida maliciosa da mesma conta, conforme D121.

### F5-A — modos e política

**Aprovado no Edge:** Perguntar sobrevive à recarga; Agente, Editar, Perguntar e Planejar sobrevivem a recargas individuais; Planejar sobrevive ao fechamento/reabertura do navegador com perfil persistente. Duas conversas com modos distintos mantêm suas escolhas ao alternar e recarregar. JSON malformado, array e modo desconhecido em localStorage são descartados; o modo desconhecido não é enviado como concessão. Registros e screenshots na integração. Não foi reiniciado o executável desktop Codex: o ciclo de vida testado foi o aplicativo web em Edge.

**Política server-side aprovada:** Perguntar/Planejar recusam mutações, inclusive payload forjado com modo Agente, grants e workspace externo; sessão inexistente é recusada. Valores conhecidos são preferências locais, não grants. Restauração não altera as validações do backend; modo conhecido é registrado explicitamente antes de executar.

### Regressão, comparabilidade e limites

- Baseline Arena sem correções locais: focada 84 pass/14 fail/13 skip; global 897 pass/75 fail/26 skip. Falhas ACL explicam a maior parte da diferença nova; logs/JSON preservados na raiz da evidência.
- Após correção, runner original sob carga: focada 96 pass/2 fail/13 skip; global 915 pass/57 fail/26 skip. Falhas novas são timeouts de 20 s, não relaxados no código nem nos testes versionados.
- Runner diagnóstico externo: mesmo conteúdo dos testes, `vizinho.test.ts` em Node (fetch nativo não aceita AbortSignal de jsdom), teto 60 s e quatro workers. Focada **98 pass/0 fail/13 skip**: App 49/13, rotas Agir 29/0, providersRepo 17/0 (inclui ACL Windows), rotas Provedores 3/0.
- A primeira global ajustada ficou 933 pass/39 fail/26 skip porque o harness omitiu `AGENTE_WINDOW_TEST_HOME`, fazendo seis testes de contexto/banco se autoignorarem. O flag foi corrigido e a execução completa repetida; placar final registrado abaixo. Nenhum resultado omitido ou tratado como aprovação.
- Testes adicionais reais de arquivos: **21/21**, incluindo paths externos Unicode, links/junctions, conflitos, criação exclusiva, erro de rename, compartilhamento Windows e exclusão bloqueada. F2/F4 mantêm D121.
- Typecheck passou após a correção; lint dirigido dos dois arquivos alterados passou. Lint global: **103 erros/19 avisos**, dívida distribuída anterior; sem alegar lint global verde. Build Vite e typecheck passaram no Windows, inclusive após a correção; avisos de chunks grandes permanecem. O wrapper executou `tsc -b --force` e `vite build` separadamente; não reativou helper nativo.
- Comparação anterior: 923/51/20 original e 934/40/20 ajustada; 21/21 arquivos e 23/1 integração. A alteração de runner/timeout e o flag de isolamento são explícitos; não comparar 933/39/26 como se fosse a mesma cobertura. A falha antiga do assert POSIX 0600 desapareceu da suíte Windows, substituída por inspeção real de DACL.

**39 falhas residuais da global ajustada:** 12 históricas em TerminalPanel (9), iconLabels (1), themeTokens (1), visualStates (1); 27 de portabilidade/expectativas Windows: gitHost (10, `mkdir` como executável Unix), worktrees (1, CRLF), fsHost (2, URI), searchEngine (2, URI), fronteiras de quatro casas (11, separadores), territorio (1, descrição POSIX versus path nativo). Nenhum desses arquivos foi alterado. A classificação deriva das mensagens individuais e da comparação com a auditoria anterior, não de uma suposta suíte global verde.

**Prioridades:** P1 no baseline = gravação ACL bloqueada, corrigida localmente; P2 = custo crescente de subprocessos ACL e timeouts, dívida Windows/runner, lint e falhas globais; P2 = recuperação operacional após falha arbitrária pós-publicação ainda depende de backup. F3 original e persistência Perguntar corrigidas nos cenários reproduzidos. Provedores reais e homologação humana não executados. Não há homologação automática nem autorização implícita para D98/Fatia 13.

### Fechamento dos placares e parecer

Global ajustada final, com `AGENTE_WINDOW_TEST_HOME` habilitado: **939 pass/39 fail/20 skip, 998 testes em 121 arquivos (108 arquivos pass/13 fail)**. Comparação por nome de teste com o JSON da auditoria anterior: **zero falhas novas**; removida somente a falha `providersRepo: salva em 0600 e relê`. Ganho de cinco aprovados em relação a 934/40/20 é consistente com quatro testes adicionados e a antiga falha corrigida. Os seis testes de contexto/grants SQLite executaram e passaram. O runner original e os timeouts continuam reprovados e não foram sobrescritos por esse resultado diagnóstico.

| Frente | Situação no escopo testado |
|---|---|
| F1 | Sessão/contexto/grants no servidor, Host/Origin e payload forjado passaram; seis testes de persistência/contexto executados. |
| F2 | Leitura externa e interna, links estáticos e paths Windows passaram nos testes adicionais, respeitando D121. |
| F3 | Corrida original passou em HTTP e UI; cancelamento pré-mutação, pós-conclusão e aprovação pendente/tardia passaram; concorrência coberta por rotas e disco. |
| F4 | Criação exclusiva, leitura prévia, conflito observável e falhas de publicação passaram; não se alega CAS universal. |
| F5-A | Quatro modos, recarga, perfil reaberto, conversas distintas, armazenamento inválido e política server-side passaram. |
| F5-B | Catálogo inicial, seleção explícita de par, Auto, prova verified e bloqueio sem fallback passaram; atualização tardia de catálogo na UI é discriminada no resultado E2E final abaixo. |

**Parecer:** a evidência resolve os defeitos reproduzidos de F3/Perguntar e valida DACL real após a correção adicional. Não permite declarar homologação global: persistem 39 falhas, lint global reprovado, timeouts, limites de recuperação e homologação humana pendente. É possível o dono avaliar depois uma autorização específica de investigação D98 com essas ressalvas; o reteste não fecha o Gate nem o inicia. Nenhuma implementação da Fatia 13.

**E2E final e repetição dirigida (sem somar cenários sobrepostos):**

- `fixed/integration-v3.json`: 26 pass/2 fail. Um fail era o harness de F5-B que supunha início de fetch após uma espera fixa de 1 s; foi substituído por barreira real no provedor fictício. O outro foi atualização de catálogo na UI além do teto de 10 s. F3 UI com efeito foi executado e passou nesta execução.
- `final/integration-v3.json`: **27 pass/3 fail** em fixture de longa duração. A barreira corrigida de F5-B, cancelamento após publicação e aprovação pendente/tardia passaram. Três falhas ao fim: UI não voltou a Enviar em 15 s; o teste F3 UI seguinte ficou impedido pelo estado anterior; catálogo novo não apareceu em 10 s. Não se considera a falha em cascata uma nova reprodução da corrida F3. Todos os logs originais foram mantidos.
- `e2e-repeat/integration-v3.json`: **6/6**, fixture nova, repetindo setup simulado, navegador, parada e atualização do catálogo com os mesmos limites originais, sem remover assertions. Portanto parada/catalogo não falham de forma determinística em fixture curta. Uma leitura HTTP do catálogo na fixture longa mediu 5.295 ms (`final/catalog-timing.json`), compatível com o custo da reaplicação de ACLs, mas insuficiente para atribuir toda intermitência exclusivamente a essa causa. F5-B fica aprovado nos contratos funcionais exercitados, com ressalva P2 de latência/intermitência E2E. A estabilidade da execução longa ainda impede homologação ampla.

**Mudanças desta missão:** somente o repositório de Provedores e seu teste Windows, mais consolidação nos canônicos 03/06/07/09 e arquivamento do relatório auxiliar. Nenhuma alteração em F3, App, terminal, Explorer core/server ou EditorArea. Um único grupo funcional de correção ACL e evidências; sem push. Ao entregar, encerrar servidores/Edge de teste e aguardar avaliação do dono. Relatório e código daquele reteste não iniciaram D98/Fatia 13.


### 3.18 Correção F5-B D122 — regressão sem pre-gate (2026-10-29; sem homologação)

**Escopo:** remover o gate `verified` e o fluxo canary; chamada de modelo habilitado enviada com o anúncio de ferramentas normal; resposta textual sem tool call aceita; erro real HTTP com detalhe legível e redação de credenciais; sem fallback/troca de modelo ou bloqueio persistente; compatibilidade de leitura de arquivo v4 antigo. Nenhum endereço/porta alterado. Preservados Auto/par explícito, seletor, permissões e modos. Não se tocou na arquitetura da Fatia 13.

**Validações no Linux/fixtures locais:**
- `npm run typecheck`: passou (`tsc -b --force`).
- ESLint dirigido a fontes e testes alterados: passou, sem erros/avisos.
- `git diff --check`: passou.
- Testes focados de Agir, vizinho/protocolos, loop, repositório/rotas Provedores, UI, resolução do alvo e seletores: **119 passaram, 1 skip**. A execução global também passou todos esses contratos e as verificações de regressão relacionadas.
- `npm test -- --reporter=dot`: **126 arquivos, 120 passaram, 4 falharam, 2 ignorados; 1001 testes passaram, 12 falharam, 27 ignorados**. As 12 falhas ficaram nos mesmos quatro arquivos já conhecidos (`TerminalPanel.test.tsx`: 9; `iconLabels.test.ts`: 1; `themeTokens.test.ts`: 1; `visualStates.test.ts`: 1), não alterados nesta correção. Não atribuir essas falhas automaticamente a D122.
- Build completo não repetido porque a validação prévia desta base já terminava o bundle Vite por limite de memória; o typecheck atual passou. `npm ci --ignore-scripts` instalou dependências do lockfile sem editar manifesto/lock.

Após a última alteração de apresentação no seletor, os testes direcionados de catálogo no `ChatInput` e envio da preferência exata no `App` passaram (**2/2**); typecheck e lint focal também passaram. Código funcional no commit local `9f5cde4` (base `40fdac6`).

**Limites:** somente stubs e arquivos temporários; nenhuma chamada/credencial de provedor real, teste Windows, E2E de browser ou homologação humana. D122 muda a decisão do produto, não o aceite. F1–F5-B continuam sem declaração de homologação; Fatia 13 não foi homologada nem reaberta arquiteturalmente. Git local `main`, sem remote/push.

### 3.19 D123 — carregamento resiliente do painel Provedores (2026-10-29; sem homologação)

**Escopo:** abrir o formulário com defaults locais antes de completar a leitura do arquivo persistido; hidratar o v4 sem chamar modelos, descoberta, conexão, validação de tools ou serviço de provedor; timeout de 10 s com abort, apresentação do erro e retry; bloquear ações que possam gravar ou consultar enquanto não houver estado hidratado. O endpoint continua sendo o GET same-origin `/api/providers`. A chave só aparece como máscara; sem alteração de arquivo durante GET.

**Investigação de D122:** `git show 9f5cde4^..9f5cde4` e a comparação do fluxo mostraram que D122 removeu o canary, mas não alterou o caminho do GET/ACL que pode atrasar a hidratação. Logo, não há evidência de que a remoção do canary tenha introduzido a regressão de loading. Uma medição já documentada em fixture longa marcou 5.295 ms para uma leitura HTTP de catálogo, consistente com a hipótese de custo ACL, mas sem isolar causalidade nem explicar todo o loader indefinido. A máquina Windows do dono não foi reproduzida nesta sessão.

**Correção de percurso Windows:** antes, a proteção de cada arquivo principal, backup `.bak-*` e temporário `.tmp-*` podia lançar uma execução PowerShell separada e sequencial em cada GET. Mantida a listagem/checagem anti-symlink e a validação ACL; o conjunto agora é passado numa única execução em lote. ACL já correta é verificada sem ser reescrita. Não foi descartada segurança de backups; o teste Windows existente segue marcado para executar em Windows.

**Validações Linux/fixtures:**
- UI: estado pendente mostra defaults locais sem iniciar `buscarModelos`, `testar` ou `revelarChave`; carregamento normal hidrata URL/modelo salvos; erro apresenta alerta e retry mantendo formulário; timeout termina o loading e nova tentativa recupera.
- Repositório: v4 preserva ativo, segredo, modelo habilitado, habilitação e parâmetros; canary legado continua ignorado.
- Rota GET: retorna configuração v4 local mascarando segredo e sem chamar `fetch` externo.
- Vitest dirigido: **3 arquivos passaram; 23 testes passaram, 1 skip** (ACL Windows). Typecheck `tsc -b --force` passou; ESLint focal passou.

**Limites:** sem Windows nesta sessão, sem teste de tempo no equipamento do dono, sem chamada/credencial real, sem E2E browser ou homologação. Não mudar host/porta do provedor; não fazer push; não declarar homologação da Fatia 13. Build completo não foi necessário/repetido. Código/testes em `6c42b24`; documentação em commit local separado (`main`); árvore limpa, sem remote/push.

### 3.20 D124 — ACL Windows existente com owner diferente (2026-10-29; sem homologação)

**Causa no código:** D123 passou a tratar a propriedade do arquivo como parte da validade da DACL. Uma configuração legada podia ter a DACL realmente privada — herança desabilitada, uma única ACE explícita Allow/FullControl para o SID atual, não herdada — e ainda ter outro owner. A validação classificava esse arquivo válido como inválido e tentava `SetOwner($sid)`; em conta padrão, essa alteração pode ser negada. O `catch` antigo transformava tudo na mesma frase “não foi possível confirmar a ACL”, então erro de inspeção/propriedade parecia prova de exposição. Não há diferença de ACL feita por D122; a regra de owner adicional foi introduzida na otimização ACL de D123.

**Correção:** owner deixou de ser critério para reconhecer a DACL privada. A rotina ainda exige DACL protegida e ACE única, Allow, FullControl ao SID da conta atual, não herdada; se não satisfaz, tenta reparar e validar como antes. Falhas agora informam a etapa: preparação, inspeção (explicitamente sem afirmar que a DACL estava aberta), reparo ou verificação pós-reparo; timeout também é diferenciado. Nenhum segredo é retornado no diagnóstico.

**Cobertura:** adicionado teste de integração Windows com arquivo temporário e chave fictícia, DACL restrita ao SID atual e owner atribuído a `BUILTIN\Administrators`; exige leitura, bytes da configuração e owner preservados. Se o runner Windows não tiver privilégio para atribuir owner à fixture, o cenário é marcado skip; não toca em arquivo real do usuário. A suíte existente também cobre ACL herdada em arquivo preexistente e backups.

**Validação desta sessão (Linux):** 3 arquivos focados; **23 testes passaram e 2 foram ignorados por dependerem de Windows**. Typecheck e ESLint focal passaram. Não há PowerShell/Windows no runner, portanto o teste ACL real está preparado, mas não foi executado aqui; a DACL da instalação do dono não foi inspecionada nesta sessão.

**Limites e preservação:** nenhuma credencial real lida/escrita; não alterar endereço/porta; canary permanece removido e modelos habilitados continuam sem gate `verified`; nenhuma mudança de modos/permissões de produto, nem homologação da Fatia 13. Código/testes no commit local `80425d0`, documentação local separada; sem push.

### 3.21 D125 — armazenamento de provedores com permissões normais do SO (2026-10-29; snapshot imediatamente após D125)

**Contrato aprovado:** nenhuma condição de DACL/ACL privada para abrir configurações existentes; nenhum PowerShell, `Get-Acl`/`SetAccessControl`, `SetOwner` ou normalização automática no carregamento/salvamento. A conta Windows acessa conforme permissões normais do diretório/arquivo no SO. Config existente em leitura não tem owner, DACL ou bytes modificados. Nova publicação permanece exclusiva/atômica; modo 0600 POSIX preservado, modo ignorado pelo Windows conforme comportamento normal da plataforma. O caminho de configuração segue fora do repositório.

**Implementação:** removidos `protegerCredenciaisExistentes`, a verificação por arquivo e o pós-processamento que removia o destino final se a verificação ACL falhasse. `lerArquivo` vai direto à leitura de filesystem; erro de leitura/corrupção segue retornado ao middleware como status de erro, e UI mostra erro recuperável com timeout/retry (D123). Nenhum conteúdo de chave é incluído em GET normal/logs/mensagem de falha; máscara e rota reveal continuam distintas. Rotas, validações Host/Origin e contratos de acesso externo não foram alterados.

**Testes:** o teste Windows que exigia DACL privada/owner atual foi substituído por teste de fixture v4 com chave fictícia: leitura sem regravar, PUT local sem ACL customizada, chave/modelo preservados e backup criado usando a conta do SO. Adicionado caso JSON corrompido que exige mensagem de erro real sem eco do texto que contém chave fictícia. UI mantém testes de loading/erro/timeout. Vitest focado em Linux: **24 passaram, 1 teste Windows ignorado**; typecheck e ESLint focal passaram.

**Limites do snapshot D125:** o runner daquela sessão era Linux sem Windows/PowerShell; teste Windows preparado, mas não executado. Não se acessou arquivo real, não se mudou ACL ou permissão existente, não houve chamada a provedor real. D122 removia qualquer exigência de `verified`/canary; endpoints/portas, seleção Auto/explícita, modos e permissões preservados. Naquele ponto, a Fatia 13 ainda não tinha aceite registrado; esse estado foi atualizado depois por D126 e pela declaração manual limitada em `08`/`§3.22`. Código/testes D125 no commit local `bf79a3f`, documentação em commit local separado; sem push.

### 3.22 Fatia 13 — evidência automatizada desta missão documental (2026-10-29)

**Escopo da rodada:** consolidação dos nove documentos canônicos somente. Nenhum código de produção, teste-fonte, manifesto ou lockfile foi alterado. A declaração de homologação manual Windows pertence ao dono e está registrada separadamente em `08`; os resultados abaixo foram executados pelo agente no runner Linux e não a substituem.

**Ambiente:** dependências restauradas com `npm ci --ignore-scripts` em `platform/apps` (613 pacotes) e `npm rebuild better-sqlite3`. O npm reportou 10 advisories no grafo instalado; não foi executado `npm audit fix`. O diretório `node_modules` é efêmero/ignorado; os manifests e lockfiles não foram alterados.

**Testes focados Agir/execução/permissões/UI:** Vitest em 11 arquivos existentes: `agir.test.ts`, `executorComando.test.ts`, `rotas.test.ts`, `vizinho.test.ts`, `extracao.test.ts`, `frontier.test.ts`, `discos.test.ts`, `territorio.test.ts`, `excluir.test.ts`, `session-persistence/database.test.ts` e `ChatInput.test.tsx`. Primeira execução: **132 passaram e 2 foram ignorados**; os dois skips eram os testes de banco/grants condicionados a `AGENTE_WINDOW_TEST_HOME`. Reexecução isolada de `database.test.ts` com diretório temporário fornecido em `AGENTE_WINDOW_TEST_HOME`: **2/2 passaram**. Assim, a evidência de grants não fica classificada como não testada; o placar da primeira execução não deve ser somado como se fosse uma única rodada.

**Verificações estáticas:** `npm run typecheck` passou. ESLint focal passou nos 13 arquivos de implementação/UI/testes relacionados a Agir, executor, rotas, shell/session persistence e cartões. As fontes verificadas foram existentes, não modificadas nesta missão.

**Não executados nesta missão:** suíte Vitest global, E2E Playwright/browser, build de produção, testes Windows/PowerShell, chamadas a provedores reais ou novos ensaios manuais no aplicativo. A limitação histórica do build Linux por OOM permanece documentada nos registros anteriores; não foi reaberta nem reavaliada aqui. Falhas globais históricas continuam sendo as registradas nas seções datadas anteriores e não foram atribuídas à Fatia 13 sem evidência de regressão. O aceite manual de Windows é somente o relato do dono em `08` e cobre apenas os cenários listados ali.

**Limites técnicos reafirmados:** os testes em Linux validam apenas os casos cobertos pelos testes-fonte existentes. Não comprovam todos os shells/comandos, todos os cenários de risco, o comportamento de todos os provedores, confinamento ao workspace ou isolamento contra outras contas da máquina. O executor shell herda os privilégios do SO. `excluir` segue fail-closed e distinta de `executar`; nenhuma permissão de shell a desbloqueia. Sem push.

### 3.23 — descoberta de modelos Ollama Cloud (2026-10-30; correção local e homologação manual declarada pelo dono)

**Reprodução enviada pelo dono (Windows):** `(Invoke-RestMethod 'http://localhost:11434/api/tags').models | Select-Object -ExpandProperty name` retornou `hermes3:3b`, `digitsflow/bonsai-8b:latest`, `qwen3-coder:480b-cloud` e `deepseek-v4-pro:cloud`; nenhum Gemma4. Depois, `POST http://localhost:11434/api/show` reconheceu tanto `gemma4:31b-cloud` quanto `gemma4:cloud`. A tela nativa do Ollama no vídeo mostrava e executava Gemma4 Cloud. Isso distingue o caso do stale state React: o servidor local não incluía esse item em `/api/tags`, embora reconhecesse o alias por `/api/show`.

**Causa e correção:** o fluxo anterior descobria apenas modelos registrados no servidor configurado (`GET {baseUrl}/api/tags`). A lista Cloud pública é separada. Para Ollama, `Buscar modelos` agora consulta o endpoint local e também `GET https://ollama.com/api/tags`, sem alterar a URL base configurada para inferência (`http://localhost:11434` no caso testado). A consulta pública não envia a chave do provedor. O catálogo público entrega nomes como `gemma4:31b`; o fluxo os converte para aliases locais, com sufixo `-cloud` quando há tag e `:cloud` quando não há tag — assim `gemma4:31b` fica `gemma4:31b-cloud`, reconhecido no `/api/show` do dono. Aliases da mesma família já fornecidos localmente não são duplicados. A lista Cloud é complementar: se falhar, os modelos locais continuam visíveis com aviso de resultado parcial. Configuração salva, modelos habilitados e seleção/default permanecem intactos; a descoberta não habilita o novo modelo automaticamente.

**Verificação e testes:** a leitura real do catálogo público nesta sessão retornou 23 nomes e incluiu `gemma4:31b`. Testes automatizados cobrem reconsulta local por clique, adição/remoção/resultado vazio, complemento Cloud, alias Gemma4, deduplicação e indisponibilidade do catálogo Cloud. Suíte Vitest focada em `provedores`: **6 arquivos, 54 passaram, 1 ignorado**; ESLint focal e `npm run typecheck` passaram. `npm ci --ignore-scripts` reportou 10 advisories no grafo instalado; não foi executado `npm audit fix` e manifests/lockfiles não foram alterados.

**Limites e homologação:** sem Ollama local ou Windows neste runner. O dono informou que já homologou manualmente o fix no aplicativo. Os passos e cenários específicos não foram detalhados nesta atualização; registrar como aceite declarado, sem inferir cobertura além dele. A homologação do dono é distinta dos testes automatizados Linux e não foi executada independentemente pelo agente. Sem credencial real, sem mudança do endereço de inferência, sem alteração de permissões/modos ou do contrato de canary, sem suite global/E2E e sem push. Commits funcionais locais: `71c8de7` (refresh do estado React) e `ecdab7c` (catálogo Cloud). Documentação atualizada em commit local separado.

## 3.24 — Task 01: correção H01/H02/H03 e revalidação Windows (2026-10-30)

**Versão:** árvore de trabalho sobre HEAD `0dfe3c245a0589fe1ac9ae106e10ea9834714f67` (`fix: document Ollama Cloud model discovery fix`). Sem commit/push. Substitui os resultados negativos H01/H02/H03 da auditoria de 30/10 somente nos caminhos corrigidos e retestados; não apaga o relatório histórico nem declara homologação oficial.

**Ambiente:** Windows 11 Pro 10.0.22631, NTFS, Node 24.16.0/libuv 1.52.1; Vitest 2.1.9, Vite 5.4.21, Edge 156.0.4314.50 headless. USERPROFILE/HOME/AGENTE_WINDOW_TEST_HOME isolados antes de Node; conversas/projetos/perfis sintéticos, sem provider/credenciais reais. Build e navegador em cópia externa; dependências existentes reutilizadas sem instalação. Logs, harnesses, PNGs e complemento: `C:\Users\Usuario\Documents\ChatGPT\correcao_task01_20261030\`.

| Verificação | Resultado |
|---|---|
| Regressões antes da correção de produção | index/transcripts: 6 passaram e 3 falharam (H01 perda de mensagens, regravação indevida do transcript na troca, H02 EPERM). Cliente: 3 passaram e 2 falharam, comprovando reenvio após 409 e resposta obsoleta não distinguida. |
| Focada após correção | index/transcripts/cliente: 14/14 na primeira rodada; depois adicionado teste de coordenação read/delete, incluído na regressão abaixo. |
| Regressão ampliada de persistência/sessões/layout/landing/streaming/UI | 19 arquivos: **127 passaram, 1 falhou, 0 ignorados**. Única falha é worktrees.test.ts, inalterado: comparação LF/CRLF já reprovada na auditoria anterior. Não é nova regressão funcional demonstrada. |
| Regressão App.test.tsx | **49 passaram, 13 ignorados**, sem falhas; warnings existentes de mocks do Explorer. |
| UI de conflito/recuperação | **6/6**: alerta, bloqueio de debounce/pagehide, backup/restauração após reload, cópia preservando versão remota/IDs, falha de recuperação, edição durante recuperação e quota de armazenamento (alguns casos exercitam mais de um comportamento). |
| Harnesses anteriores de HTTP/falhas | **10/10**. A expectativa de H01 aceita 409 explícito caso a troca avance primeiro e exige preservar exatamente todo PUT confirmado; o antigo teste falhava por perda após 200. |
| Harness anterior de cliente | **3/3**; atualização de contrato: próximo envio sobre uma sessão em conflito permanece bloqueado até recuperação explícita, em vez de usar currentRevision+1 cegamente; 2xx vazio e overflow mantidos. |
| Sonda nativa independente (não usa writer do app) | 160 renames ao mesmo destino em paralelo: 91 EPERM; mesmo destino serial: 160/160; destinos distintos paralelos: 160/160. Diagnóstico da disputa Windows, não falha do writer corrigido. |
| Writer corrigido Windows | **320 gravações/20 rodadas de 16**, sem falhas/mistura/.tmp; último snapshot admitido preservado. Leitura e exclusão coordenadas também testadas. |
| Reinício de processos reais | 32/32 PUTs 200; revisão 31 depois de 32 recusada; novo processo recuperou revisão 32, título, IDs, conteúdo e ordem. |
| Edge real, aplicativo Vite, perfil exclusivo | Envio de mensagens, alternância/isolamento, F5 e fechamento/reabertura passaram. `UNSAVED_AFTER_409` passou a ter aviso; reload manteve mensagem/aviso sem alterar a revisão remota. Cópia recuperou conteúdo local mantendo SERVER_NEWER_SNAPSHOT no original; ambas persistiram após reiniciar o browser. |
| TypeScript | `tsc -b apps/workbench-v2 --force`: exit 0 na árvore final. |
| ESLint focado | 11 fontes/testes de persistência/tipos: zero erros/avisos. App.tsx possui **20 erros/1 aviso preexistentes**, idênticos ao HEAD, sem mensagem nova; comparação JSON preservada. Não declarar lint de App integralmente verde. |
| Build | npm run build: **exit 0**, Vite em 28,44 s; warnings existentes de eval no terminal, CSS `-: T` e tamanho de chunk. |
| git diff --check | Exit 0. |

**Contratos corrigidos:** a fila de sessão coordena catálogo/revisão + transcript; a fila do transcript coordena IO do destino por caminho no mesmo processo. Não há fila global entre sessões nem lock multiprocesso. A troca de workspace lê e atualiza apenas metadados atuais, sem republicar mensagens. PUT obsoleto é recusado explicitamente quando a revisão interna avança primeiro. O cliente não considera 409 sucesso nem usa a revisão remota como licença para substituir seu conteúdo; resposta local antiga só é descartada como obsoleta quando um envio local posterior já foi confirmado.

**Recuperação:** aviso persistente por conversa, conteúdo local preservado e backup best-effort em localStorage, botão `Save a separate copy`; a versão remota não é substituída pela rejeitada. Edição feita durante o salvamento de recuperação continua marcada e preservada. Backup sem quota/permissão produz aviso para manter a janela aberta. Não é merge automático nem memória M1–M8.

**Limites:** ensaio do Edge foi headless e sem LLM real (erros honestos de provider ausente também persistidos). Criação inicial das conversas foi pela API da própria página. Não executados: app empacotado, perda de energia/disco, kill no meio do commit, concorrência multiprocesso no mesmo armazenamento, payload extremo de keepalive, suíte global e lint integral. Persistem a janela JSONL/SQLite, a entrega best-effort de pagehide e os limites do backup do navegador. Sem mudanças nos módulos congelados/terminal. A falha preexistente do teste de worktree e o lint anterior de App continuam explicitamente fora da alegação de aprovação. Não houve tentativa de limpar materiais antigos bloqueados por política; evidências e cópias descartáveis externas foram mantidas.

## 3.25 — Task 07: MICRO-FATIA DELETE — placares, prova de não-regressão e limites (2026-10-31)

**Ambiente:** Linux x64 · Node **v20.20.2** · npm **10.8.2** · Vitest **2.1.9** · dependências instaladas com `npm ci --no-audit --no-fund` em `platform/apps/workbench-v2` (**590 pacotes**, exit 0) · **sem Windows, sem browsers do Playwright, sem `uploads/stub_agir.cjs`**. Todos os testes usam **apenas arquivos e pastas temporários** criados por `mkdtemp` para esse fim — **nenhum arquivo real foi lido, movido ou apagado**. `XDG_DATA_HOME` é apontado para temporário **dentro da mesma pasta base** do workspace de teste, garantindo **mesmo dispositivo** (sem EXDEV) nos casos de movimentação.

### Placares executados de verdade

| Verificação | Comando | Resultado |
|---|---|---|
| Suíte `agir` (11 arquivos) | `npx vitest run src/bairros/2-inteligencia/casas/agir` | ✅ **137 passaram · 4 skipped · 0 falharam** (141 testes) |
| Typecheck | `npx tsc -b --force` | ✅ **exit 0** |
| Lint dos 5 arquivos alterados | `npx eslint <os cinco>` | ✅ **exit 0**, zero problemas |
| Suíte completa — **DEPOIS** | `npx vitest run` | **5 arquivos falharam · 122 passaram · 2 skipped (129)** / **14 testes falharam · 1055 passaram · 27 skipped (1096)** |
| Suíte completa — **ANTES** (baseline) | `npx vitest run` com os 5 arquivos revertidos ao HEAD | **5 arquivos falharam · 122 passaram · 2 skipped (129)** / **14 testes falharam · 1028 passaram · 27 skipped (1069)** |

**Prova de não-regressão (o ponto mais importante desta rodada):** a suíte completa foi executada **duas vezes** — uma com os cinco arquivos revertidos ao estado anterior (`git checkout --`, com as versões novas guardadas em `/home/user/.cache` e restauradas depois) e outra com a restauração aplicada. **As 14 falhas são exatamente as mesmas nas duas rodadas**, nos mesmos cinco arquivos: `TerminalPanel.test.tsx` · `iconLabels.test.ts` · `themeTokens.test.ts` · `visualStates.test.ts` · `session-persistence/index.test.ts` (esta por `AGENTE_WINDOW_TEST_HOME` indefinido). **Nenhuma está em `bairros/2-inteligencia/casas/agir/`.** O total de testes subiu **1069 → 1096 (+27)** e **todos os 27 novos passaram**. Logo: **a restauração não quebrou nada e acrescentou 27 provas.**

**Delta por arquivo da suíte `agir`:** `excluir.test.ts` **3 → 13** · `lixeira.test.ts` **3 → 19** · `rotas.test.ts` **40 → 41** · os outros oito inalterados (`agir` 18 · `discos` 10 · `vizinho` 11 · `executorComando` 6 · `extracao` 7 · `territorio` 6 · `frontier` 5 · `fsSeguro` 5 com 4 skipped). Total da pasta: **114 → 141**.

### O que os 27 testes novos provam

- **Movimentação real (restaurada das versões homologadas):** arquivo some da origem e aparece **inteiro** em `Trash/files/` · pasta com subpastas vai inteira · **bilhete `.trashinfo`** com `Path=` (encodeURI) e `DeletionDate=` no formato XDG · **colisão de nome** gera `nome.2`/`nome.3` · **falha ao gravar o bilhete desfaz o `rename`** e devolve erro honesto · **contagem e tamanho** (`contarConteudo`/`formatarTamanho`, teto `LIMITE_CONTAGEM=20000` e aviso de contagem parcial) · Windows por **comando puro com execução injetável** (`comandoLixeiraWindows`, `detalheErroWindows` — lição **C4**: `-NonFatal` não existe no PowerShell 5.1, usa-se `-NonInteractive`).
- **K1 — link recusado, nunca seguido:** `moverParaLixeira` sobre um symlink devolve `ok:false` com *"é um link"* e *"nada sumiu"*; **o alvo apontado continua intacto**, o link continua lá e **nada chega à lixeira**. Trava de regressão por leitura de fonte: o código usa `lstat`, não `stat` cego.
- **K2 — identidade `dev:ino`:** trava de regressão por leitura de fonte (`identidadeDe`, *"mudou durante a operação"*) + caso positivo provando que a movimentação normal **preserva o `ino`** e devolve o destino.
- **K3 — fallback destrutivo removido:** trava de regressão por leitura de fonte (`force: true` e `cp(` **não existem mais** em `lixeira.ts`) + caso real de **lixeira em outro dispositivo** devolvendo recusa honesta com a **origem intacta** (rodou porque neste sandbox `tmpdir()` é tmpfs e `homedir()` fica em outro dispositivo; a condição é detectada em tempo de execução e **registrada no próprio teste**, não é `skip` silencioso — D79).
- **Contenção no executor (D134):** `../fora` devolve *"Fora da pasta de trabalho"* e **não** *"não existe"* (o motivo certo importa: é o que o modelo e o dono leem) · caminho **absoluto externo** recusado · **symlink de componente pai apontando para fora** recusado via `realpath`, com o arquivo externo intacto · **symlink como alvo** recusado · **duas exclusões concorrentes do mesmo caminho** produzem **exatamente um sucesso** e a perdedora diz *"não existe"* — nenhuma inventa resultado · **prévia real** do cartão mostra nome, tamanho e começo do conteúdo para arquivo, contagem para pasta, e frases honestas para link/fora/inexistente.
- **Rota ponta a ponta (`rotas.test.ts`):** o cartão `approval` traz a **prévia com o alvo real** · aprovar devolve `tool_result` **`ok:true`** com *"movido para a lixeira"* · a origem some · o conteúdo fica na lixeira **com bilhete** · **negar** devolve `ok:false` com *"dono negou"* e *"nada sumiu"*, origem intacta e **lixeira vazia**. Os dois testes **RF12-3** que já existiam continuam válidos e passando: *"Permitir na Sessão"* para `excluir` → **400** honesto, e `permissoes:['excluir']` no pedido **não auto-libera**.

### ❌ NÃO executado — e não declarado como executado

1. **E2E `e2e/excluir_fatia12.spec.ts` — NÃO EXECUTADO.** Três bloqueios **independentes** do ambiente: **(a)** falta `uploads/stub_agir.cjs` no repositório, e a spec espera esse stub na porta **4610**; **(b)** **não há browsers do Playwright** instalados (`/opt/playwright` ausente; `npx playwright install` não funciona neste sandbox); **(c)** o fixture usa `/tmp/excluir-e2e-ws` com lixeira real em `~/.local/share/Trash/`, e `/tmp` (**dev 29**) × `$HOME` (**dev 65024**) são **filesystems diferentes** ⇒ **EXDEV**, que a correção K3 transforma em recusa honesta. **A spec não foi alterada, não recebeu `skip`, não recebeu `fixme` e não foi quarentenada.** Ela **já afirmava exclusão real** — estava certa, e a contradição se resolveu pela restauração do código. **A régua 23/23 volta a ser o esperado no papel, mas permanece NÃO observada em execução.**
2. **Lixeira real do Windows — NÃO TESTADA.** Não há Windows neste ambiente. O caminho PowerShell (`Microsoft.VisualBasic.FileIO.FileSystem::DeleteFile/DeleteDirectory` com `SendToRecycleBin`) foi provado **apenas por comando puro com execução injetável**, o que valida a **montagem do comando e o tratamento do erro**, não o efeito real no SO. **Roteiro objetivo de homologação manual (Partes A e B, 11 passos) em `08`.**
3. **4 erros de ESLint pré-existentes NÃO corrigidos.** `agir/server/fsSeguro.ts:24` (`_raiz` definido e nunca usado) e `agir/__tests__/fsSeguro.test.ts:127/130/144` (três blocos `catch {}` vazios). **Verificado que já existem no HEAD oficial `cea60d5`** com `git show cea60d5:<caminho>` — **não foram introduzidos por esta missão** e estão em arquivos **fora do escopo autorizado** (carta §8: *"não modificar áreas não relacionadas"*). Registro: `npm run lint` global **não passa** por causa deles, antes e depois.
4. **14 falhas da suíte completa são pré-existentes deste ambiente Linux** (prova acima: idênticas antes e depois). **Não foram investigadas nem corrigidas** — fora do escopo. Entre elas, `session-persistence/index.test.ts` falha por **`AGENTE_WINDOW_TEST_HOME` indefinido**, o que sugere dependência de variável de ambiente que este sandbox não fornece; `09 §3.24` já registra limites semelhantes de ambiente.

### Limites técnicos reafirmados

Os testes Linux validam **apenas** os casos cobertos. **Não comprovam:** comportamento na Lixeira real do Windows · junction/reparse points · macOS · troca concorrente da pasta-pai durante a operação · pastas acima do teto de contagem em disco real · integração com o Explorer no app rodando (a atualização do Explorer é provada por testes de UI já existentes, não por esta rodada). **K2 não tem teste negativo:** forçar uma divergência de identidade `dev:ino` entre a validação e o `rename` exigiria uma corrida real, que não é reproduzível de forma determinística — o que existe é a **trava de regressão por leitura de fonte** mais o caso positivo. **Nenhum commit e nenhum push foram feitos. CRUD completo continua NÃO homologado.**


## 3.26 — Correções da MICRO-FATIA DELETE após auditoria independente (2026-11-03)

**Autorização e escopo:** missão do dono “CORREÇÃO DOS DEFEITOS DA MICRO-FATIA DELETE”. Implementar somente vínculo prévia/autorização/execução, cancelamento, falhas XDG, reserva concorrente, testes relacionados e roteiro descartável, mantendo SPEC 2F, D97, D121 e D132–D136. Sem commit/push, exclusão permanente, novo loop/sistema de permissões, alteração de memória/MCP/identidade de projetos, reabertura da Fatia 13 ou início da 14. **Implementação para nova auditoria independente, não homologada; DEBT-24 permanece aberta.**

### Contrato e implementação da correção

1. **Prévia vinculada:** `discos.ts/prepararExclusao` observa uma versão antes/depois da prévia e guarda apenas no servidor, em WeakMap por pedido, caminho real + hash. Versão inclui dev/ino, tipo/modo, tamanho, mtime/ctime em nanossegundos, hard links e conteúdo dos arquivos. Diretórios são observados recursivamente em ordem estável; links internos têm seu próprio nome/alvo observado, sem seguir seu conteúdo. Falha, tipo especial, mais de 20.000 entradas (incluindo raiz) ou profundidade acima de 128 não geram autorização válida. Antes de mover, o caminho e essa versão são comparados novamente, inclusive no Windows. A prévia é de uso único e não pode ser fornecida pelo modelo/cliente.
2. **Reconfirmação:** conflito sem efeito retorna `requerNovaAprovacao`. O loop existente encerra o cartão antigo com recusa e abre outro com UUID novo e prévia atualizada. Negar/Parar continuam impedindo a ação; resposta duplicada do cartão anterior não autoriza o novo alvo. O diálogo do provedor mantém o ID original do tool call.
3. **Cancelamento:** `rotas.ts` inclui excluir no acompanhamento existente de Promise mutável e efeitos. O ACK espera a operação. Resultado sem efeito → `cancelled`; efeito realizado ou não descartado → `cancelled_with_effects`. Criar/escrever/executar preservam suas políticas.
4. **Reserva XDG e falha de registro:** cada nome exige criar seu `.trashinfo` com `open('wx')`. Arquivo, diretório, link pendente ou registro previamente existente provocam outro nome. Nenhuma fila global foi adicionada. O bilhete é escrito, sincronizado e fechado **antes** de mover. Portanto a falha de gravação/sync não pode mais ocorrer depois da movimentação: a origem permanece intacta e não é necessário rollback. Foi removido o rollback cego; nenhuma tentativa de restaurar pode sobrescrever um novo ocupante da origem. Em falha posterior de conferência, conteúdo e bilhete permanecem no destino informado, com `ok:false` e `efeitoIniciado:true`.
5. **Resultado coerente:** o efeito parcial/possível atravessa SSE e cliente; o cartão conserva o erro e a explicação, o Explorer atualiza também quando `ok:false` com efeito, e o modelo recebe o resumo como efeito parcial, sem o prefixo “NÃO EXECUTADO”. Erro/timeout do PowerShell só afirma origem intacta se a versão aprovada ainda for observável; caso contrário informa possível efeito e exige conferir origem/Lixeira. Exit 0 sem movimento não vira sucesso quando a versão aprovada continua na origem.
6. **Testes por plataforma:** testes comuns do executor/rota usam o backend XDG real com destino temporário explícito, sem fingir que Windows usa XDG por padrão. Despacho Windows e erros são exercitados por injeção; integração Windows real foi executada separadamente com descartáveis. Os testes POSIX de executar não foram alterados para esconder suas falhas no Windows.

### Ambiente, isolamento e evidências

Windows, Node 24.16.0, PowerShell **5.1.22621.6133**. Árvore exclusiva: `C:\Users\Usuario\AppData\Local\Temp\agent-window-delete-fix-71a4360039474367840112353398af97`. TMP/TEMP apontados para ela; operações destrutivas reais foram restritas a temporários criados dentro dela. Nenhuma limpeza da Lixeira pessoal. Itens descartáveis enviados à Lixeira do Windows foram preservados nela.

- **Prova negativa do código anterior:** bundle preservado da auditoria anterior, executado somente na árvore descartável, com barreiras antes dos renames. Duas origens A/B com mesmo nome: **ambas retornaram ok:true para o mesmo destino, mas apenas B permaneceu**. Evidência externa `old-collision-proof.json`.
- **Prova positiva Windows real:** executor corrigido com prévia vinculada para arquivo e diretório. Ambos ausentes na origem e encontrados via Shell.Application na Lixeira, com conteúdos `WINDOWS-FILE` e `WINDOWS-DIRECTORY`. Evidência externa `windows-real-proof.json`. Isso não comprova todos os volumes, restauro pela UI ou cancelamento de uma operação nativa longa.
- Logs e provas permanecem nessa árvore externa, sem artefato adicional no projeto: `before-agir.log`, `after-agir.log`, `focused-final.log`, `routes-focused-final.log`, `general-head-without-app.log`, `general-final-without-app.log`, `lint-app-comparison.json`.

### Testes executados e comparação

| Verificação | Resultado observado |
|---|---|
| Baseline da árvore de trabalho antes destas correções, suíte Agir | **108 passaram / 28 falharam / 5 ignorados (141)** |
| Suíte Agir corrigida | **134 passaram / 23 falharam / 5 ignorados (162)** |
| Focalizados lixeira/excluir/loop-cliente + contrato de assertions E2E | **72 passaram / 1 ignorado (73)** |
| Rotas, filtro DELETE/F2 | **8 passaram**, 37 casos fora do filtro; não confundir esses 37 com cenários aprovados |
| TypeScript app e node, sem emissão/incremental | **exit 0** em ambos |
| TypeScript do E2E alterado e seus imports, sem emissão | **exit 0** |
| ESLint dos arquivos alterados em Agir e do E2E | **exit 0** |
| ESLint App.tsx | **20 erros / 1 aviso preexistentes**, diagnósticos idênticos ao HEAD, verificados por stdin com mesmo nome/configuração; não corrigidos por estarem fora do escopo |

As **23 falhas Agir remanescentes têm os mesmos nomes no baseline**: executar/rotas dependentes de /bin/sh (9), fronteiras com comparação de separador POSIX no Windows (3), território POSIX (1), vizinho/provedores (10). **As cinco removidas são expectativas XDG indevidas no Windows**, agora exercitadas com backend e destino temporários explícitos. Os **21 casos adicionais** cobrem substituição Linux/Windows, edição no mesmo arquivo e em subpasta, aprovação ausente/copiada/reutilizada, cancelamento, reserva concorrente com barreira, colisões de registro/arquivo/link, falhas de escrita/sync, EXDEV/EPERM/ENOENT injetados, pós-movimentação, modelo, SSE e resultado Windows. Não há falha nova de Agir por nome nesta comparação.

**Suíte geral:** tentada com perfis descartáveis separados por processo (USERPROFILE, APPDATA, LOCALAPPDATA, TMP/TEMP, XDG_DATA_HOME e AGENTE_WINDOW_TEST_HOME), sem apontar banco/conversas para o perfil real. A execução integral foi interrompida: `App.test.tsx` entra em recursão no mock de fetch em ambas as árvores. Foi executada bateria ampliada com esse único arquivo excluído, em 128 arquivos, comparada ao HEAD histórico exportado na auditoria anterior (não confundir esse baseline com o working tree da primeira linha da tabela). O resultado final e a comparação estão no complemento abaixo. Não declarar a suíte integral aprovada.

### Limitações e operação posterior

- **Janela residual D121:** não há CAS de nomes por handle nem proteção contra processo hostil da mesma conta. Permanece intervalo entre a última observação e rename/despacho PowerShell (incluindo inicialização do PowerShell). A observação de uma árvore não é snapshot atômico. A reserva XDG protege operações concorrentes do app e clientes que respeitam o protocolo de reserva; não impede um processo externo de escrever diretamente em files/ entre lstat e rename. Não chamar isso de sandbox.
- **Não executados:** Linux nativo, EXDEV real entre dispositivos, restauro Windows por UI, Explorer visual no navegador e cancelamento de movimentação nativa Windows demorada. EXDEV/erros/cancelamento foram comprovados por injeção e barreiras controladas, não por esses cenários de SO.
- **E2E não executado:** sem servidor/stub isolados preparados. Foi corrigido para exigir `AGENTE_DELETE_E2E_ROOT` dentro do temporário, prefixo `agent-window-delete-e2e-`, marcador `ISOLATED_DELETE_E2E` contendo o caminho absoluto da raiz e XDG_DATA_HOME=ROOT/xdg. Workspace e lixeira ficam dentro da árvore; redirecionamentos de diretórios são recusados antes da limpeza. O harness deve iniciar servidor dedicado com o mesmo XDG_DATA_HOME e persistência/provedores isolados. O E2E é específico XDG/Linux e falha com explicação em outras plataformas; ele não é substituto da prova Windows. Sua sintaxe/tipos/lint e contrato de assertions foram verificados, seu fluxo de browser não.
- Um processo interrompido antes de mover pode deixar bilhete órfão: a origem não é apagada e futuras operações escolhem outro nome. Não foi implementada limpeza geral nem recuperação automática da Lixeira.

**Parada:** aguardar autorização do dono para nova auditoria independente. Nenhuma declaração de homologação, encerramento de DEBT-24 ou autorização de Fatia 14.


**Complemento da bateria ampliada (estado final do código, 2026-11-03):** excluído somente `src/__tests__/App.test.tsx`, **128 arquivos**, **989 aprovações / 58 falhas / 8 ignorados (1055 testes)**, exit 1. HEAD histórico exportado, mesmo recorte e perfis separados: **941 aprovações / 59 falhas / 7 ignorados (1007 testes)**, exit 1. Por nome de teste, **nenhuma falha nova**; as 58 atuais aparecem no baseline. A única falha ausente no atual é `visualStates.test.ts — keeps the disabled state consistent (opacity + cursor)`; seu fonte não foi alterado nesta missão, portanto não é apresentada como correção de DELETE. Entre as falhas comuns há pressupostos POSIX e testes de fronteira com separadores Windows. A tentativa integral permanece **inconclusiva/interrompida**, sem placar final de App. Comparação externa em `failure-comparison.json`.


**Perímetro efetivamente editado nesta correção:** em `platform/apps/workbench-v2/src/bairros/2-inteligencia/casas/agir/`: `server/discos.ts`, `server/lixeira.ts`, `server/rotas.ts`, `server/agir.ts`, `contract.ts`, `ui/client/api.ts`, `__tests__/excluir.test.ts`, `__tests__/lixeira.test.ts`, `__tests__/rotas.test.ts` e `__tests__/agir.test.ts`. Fora dessa casa: `src/App.tsx` (somente parâmetro do callback e condição de refresh), `e2e/excluir_fatia12.spec.ts` e canônicos `docs/03`, `06`, `07`, `08`, `09`. Os demais arquivos que já apareciam modificados/não rastreados no início foram preservados; não atribuir todo o git diff a esta correção.

## 3.27 — Validação final da MICRO-FATIA DELETE (2026-11-03)

A assinatura que vincula a aprovação mantém caminho, metadados, conteúdo e estrutura da árvore. A leitura para SHA-256 agora usa blocos em vez de carregar o arquivo inteiro. A identidade e os metadados do descritor aberto são conferidos antes e depois da leitura, com verificação da quantidade de bytes e nova conferência do caminho. A observação da pasta continua em ordem determinística, com listas de nomes por diretório visitado e os tetos anteriores de 20.000 entradas e profundidade 128. O conteúdo é processado um arquivo por vez.

O dono aceitou a janela residual entre a última validação e o rename ou despacho ao PowerShell, no modelo por caminho de D121. A SPEC 2F e D97 mantêm aprovação individual, território da pasta ativa, movimentação recuperável e relato honesto dos efeitos. Continua possível que uma alteração concorrente após a última checagem afete a movimentação. A troca durante a espera exige reconfirmação, e divergência detectada após mover é comunicada como efeito parcial com o destino quando conhecido. A conferência por caminho não oferece atomicidade contra TOCTOU.

Validação em cópias temporárias com Node 24.16.0. No Ubuntu via WSL, o executor moveu para XDG um arquivo esparso de 2 GiB e uma pasta contendo outro arquivo esparso de 2 GiB. Foram conferidos ausência na origem, tamanho e conteúdo no fim de cada arquivo movido. No Windows, a suíte Agir obteve 134 aprovações, 23 falhas e 5 ignorados, com o mesmo conjunto de falhas por nome da auditoria anterior. No recorte dos quatro arquivos excluir, lixeira, rotas e agir, foram 106 aprovações, cinco falhas preexistentes de comandos da Fatia 13 e um ignorado. TypeScript da aplicação e ESLint de discos.ts terminaram com código 0.

Homologação manual pendente conforme o roteiro de 08. A validação final não incluiu E2E em navegador nem Lixeira real do Windows. DEBT-24 segue aberta.

## 3.28 — Regressão integral no Debian pela Arena: MICRO-FATIA DELETE validada (2026-11-04)

**Autorização e escopo:** execução da seção "Passagem obrigatória para a Arena — regressão integral no Debian após Windows", sob o Plano de Execução Autônoma de 2026-11-04. Registro técnico dos resultados efetivamente executados. **Nenhum fonte do produto foi alterado nesta tarefa.** Diário operacional do executor em `/home/user/EXECUCAO_AUTONOMA.md` (fora do repositório); logs integrais em `/home/user/evidencias/`.

### Árvore, runtime e recursos realmente testados

| Item | Valor |
|---|---|
| Árvore | `c94563aef22abf83e1a0642e9689890f96378ea0` + `docs/arquivo_morto/investigacao_memoria_fatias_m/00_INDICE.md` não commitado |
| Branch / remote | `main` / nenhum |
| SO | Debian GNU/Linux 13 (trixie), kernel 6.1.158+, x86_64 |
| Runtime efetivo | Node **v26.13.0**, npm **11.20.0** — preparados pelo `iniciar.sh`, distribuição conferida por SHA-256. **D137 confirmado válido no repositório atualizado** |
| Recursos | 2 núcleos · 1982 MB RAM · **swap 0** · 20 GB livres · `/tmp` tmpfs 992 MB |
| Toolchain nativa | python3 3.13.16 · make 4.4.1 · gcc/g++ 14.2.0 |

Preparo **do zero pelo lockfile**, sem transportar `node_modules` nem binários de `.runtime` do Windows.

**Fotografia imutável preservada ANTES de qualquer correção:** SHA-256 dos **1020** arquivos rastreados, dos 30 fontes `.ts` da casa `agir`, cópia física dos 8 untracked e do `00_INDICE.md`, e tag git `baseline-arena-2026-11-04`. **Nenhum `reset`/`checkout --`/`clean` executado em momento algum.**

**Estado real da árvore no recebimento — verificado, não presumido.** `git status` listava 8 ` M` + 8 `??`. Comparação byte a byte sem filtros (`git cat-file blob HEAD:<f>` versus arquivo em disco) provou que **7 dos 8 são idênticos ao HEAD**: os quatro fontes da DELETE (`agir/contract.ts`, `server/discos.ts`, `server/lixeira.ts`, `server/rotas.ts`) e este `docs/09` não têm diferença de conteúdo; `iniciar.cmd` e `platform/scripts/project.ps1` diferem apenas por CRLF, exigido por `.gitattributes eol=crlf`. **A única alteração real não commitada é `docs/arquivo_morto/investigacao_memoria_fatias_m/00_INDICE.md`** (4427 B → 46963 B, +356 linhas). A MICRO-FATIA DELETE já está integralmente commitada em `c94563a`.

> **Regra de perímetro decorrente (vale para toda execução futura neste SO):** o `git status` reporta `iniciar.cmd` e `project.ps1` como modificados de forma permanente em checkout Linux, porque `.gitattributes` impõe `eol=crlf` e o atalho de stat nunca se satisfaz. **A autoridade de perímetro é `git diff --name-only HEAD`** (compara conteúdo aplicando filtros), **não** `git status`. Usar `git status` para policiar áreas congeladas produz falso positivo.

### Adaptações de ambiente necessárias — registradas, não silenciosas

1. **Runtime fora do snapshot.** `iniciar.sh:10` fixa `runtime_root="$platform_root/.runtime"` sem override por variável, baixa o tarball para dentro dele (linha 17) e o extrai lá (linha 22) sem removê-lo: **258 MB** medidos. `.runtime/` consta do `.gitignore` (linha 21), mas o padrão tem barra final e portanto **não casa com symlink**. Solução: symlink `platform/.runtime` → `/home/user/.cache/aw-runtime`, mais `platform/.runtime` em `.git/info/exclude` (ignore local, nunca commitado). **Fundamento canônico: §B6 de `01`** ("clones grandes e runtimes ficam em `/home/user/.cache`") — não é contorno de regra, é a regra aplicada. `iniciar.sh` roda intocado. Custo: `.cache` não persiste entre reinícios do workspace, o Node 26 é re-baixado a cada sessão.
2. **`TMPDIR` fora da tmpfs.** `/tmp` é tmpfs de 992 MB compartilhada com a RAM; com swap zero, `node-gyp` e `vite` escrevendo ali competiriam com a própria compilação. `TMPDIR=/home/user/.cache/tmp` em toda operação pesada.
3. **Compilação nativa com `JOBS=1`**, para não estourar a RAM com dois jobs C++ simultâneos.
4. **`oom_score_adj=900` no processo de build**, tornando-o vítima preferencial do OOM killer. **Funcionou:** na segunda tentativa o build foi morto e o code-server na 8080 sobreviveu.

### Comandos executados e recortes — resultados reais

| Comando | Resultado |
|---|---|
| `sh iniciar.sh install` | **EXIT 0** — Node 26.13.0 baixado (32,5 MB), SHA-256 conferido, `npm ci --include=dev` → **614 pacotes em 21 s** |
| `sh iniciar.sh check` | **EXIT 0** — `Node 26.13.0, npm 11.20.0, SQLite e PTY carregados` |
| `sh iniciar.sh typecheck` | **EXIT 0** — `tsc -b --force`, **zero diagnósticos** |
| `npm run test:runtime` (platform) | **EXIT 0** — **3 aprovados / 0 falhas** |
| `sh iniciar.sh test --maxWorkers=1 --minWorkers=1` | **EXIT 1** — **1121 aprovados / 18 falhas / 23 ignorados (1162)** · 122 arquivos aprovados, 8 reprovados (130) · 202 s |
| `npm run typecheck --workspace=@agente-window/pty-server` | **EXIT 0** — `tsc --noEmit` limpo |
| `npm run test --workspace=@agente-window/pty-server` | **EXIT 0** — **5 aprovados / 0 falhas** |
| `npm run lint --workspace=agents-window-replica-v2` | **EXIT 1** — **99 erros / 19 avisos / 38 arquivos** (baseline Linux) |
| `sh iniciar.sh build` | **EXIT 137 (SIGKILL/OOM)** — ver "Não executado" |

**O pacote PTY e os testes de runtime foram executados separadamente, nunca via `test:all`**, porque `test:all` usa `&&` e o Workbench falhando impediria o PTY de rodar. Da mesma forma, **`sh iniciar.sh test` não é a suíte completa**: `project.mjs` restringe a ação `test` a `--workspace=agents-window-replica-v2`, excluindo o pacote PTY e `scripts/runtime.test.mjs`.

**`App.test.tsx` — a exclusão herdada do Windows NÃO se justifica no Debian.** Conforme ordenado, a suíte rodou **sem filtro inicial** e o arquivo foi coletado (`vitest.config.ts:28` inclui `src/**/*.{test,spec}.{ts,tsx}`; o `exclude` da linha 39 é apenas de cobertura). Resultado: **`✓ src/__tests__/App.test.tsx (62 tests | 13 skipped) 73080ms`**. O mock **não recusou** no Debian. Isto responde 13 dos 23 ignorados.

### Matriz mínima do condomínio — situação por área

| Área | Situação |
|---|---|
| 1. Instalação/runtime | ✅ atendida |
| 2. Workbench inteiro, sem filtro | ✅ executada — 18 falhas, todas classificadas abaixo |
| 3. Pacote PTY | ✅ atendida — PTY real spawnando processo OS e bridge single-port com reconexão |
| 4. TypeScript/lint/build | ⚠ **parcial** — typecheck 0 nos dois pacotes ✅ · lint baseline registrado ✅ · **`vite build` inviável por RAM** |
| 5. Persistência | ✅ atendida — `session-persistence/index` 6, `worktrees` 9, `transcripts` 4, `workspaces` 7, `database` 2, `chatAlvo` 4, `agirContext` 4, `layoutPersistence` 10, `SessionPersistenceNotice` 6 |
| 6. Modos/permissões | ✅ atendida — `autorizacaoExclusao` 13/13 e `frontier` 5/5 nas quatro casas |
| 7. DELETE no Linux real | ✅ atendida — `excluir` 21, `discos` 10, `territorio` 6, `vizinho` 17, `rotas` 56 |
| 8. Lixeira XDG | ✅ atendida — `lixeira` 30 testes, **incluindo o K3/EXDEV, cuja lacuna de cobertura foi fechada nesta execução** |
| 9. Erros e cancelamento | ✅ atendida — `executorComando` 6/6 (cancelamento, timeout, árvore de processos, padrões destrutivos) · `vizinho` erros honestos (400/401/403/429/502, porta morta, fio mudo, timeout ocioso, resposta vazia) · `chatStreamingFatia09` 4 · `streaming` 9 |
| 10. Browser/E2E integrado | ❌ **NÃO VERIFICADO** — ver abaixo |
| 11. Credenciais e fronteiras | ✅ atendida — prova D81 aprovada; zero variável de credencial no ambiente |

**Casa `agir` (código da DELETE), harness oficial: 14 arquivos · 204 testes · 198 aprovados · 6 ignorados · ZERO falhas.**

### Classificação caso a caso das 18 falhas

**GRUPO I — 6 falhas · DIFERENÇA DE AMBIENTE causada pelo harness de testes · produto correto · NÃO bloqueante para o produto, BLOQUEANTE para a confiabilidade da suíte oficial**

`casas/config/__tests__/repo.test.ts:70` · `casas/provedores/__tests__/providersRepo.test.ts:283` · `explorer-search/__tests__/fsWatcher.test.ts:39,76,94` · `explorer-search/__tests__/fsIntegration.test.ts:238`.

**Causa raiz única, comprovada por experimento.** `platform/scripts/project.mjs` cria o perfil descartável em `platform/.cache/test-runs/run-XXXX` e o exporta como `TMP`/`TEMP`/`TMPDIR`/`AGENTE_WINDOW_TEST_HOME`. Esse caminho produz dois efeitos simultâneos:

1. está **dentro do checkout**, o que viola o invariante que o teste D81 afirma (`real.startsWith(raizDoRepo)` deve ser falso);
2. contém o segmento **`.cache`**, que casa com o filtro `NOISE` de `server/fs/watcher.ts:43` — `/(^|[/\\])(\.git|node_modules|…|\.cache|dist|out|target|coverage)([/\\]|$)/` — aplicado em `handleEvent` (`watcher.ts:206`), de modo que **todo evento de FS é descartado na emissão**.

`platform/scripts/test-profile.cjs:7` ainda **lança erro** se o perfil não estiver dentro de `platform/.cache/test-runs`, o que impede contornar o problema por variável de ambiente sem abandonar o harness oficial.

Quatro sondas com arquivo de diagnóstico temporário (criado, executado e **removido**; o perímetro foi conferido depois):

| Sonda | TMPDIR contendo `.cache` | TMPDIR limpo |
|---|---|---|
| P1 `fs.watch` cru, não recursivo | 2 eventos | 2 eventos |
| P2 `ExplorerFsWatcher` default (lazy-per-dir) | **0 lotes** | **1 lote `added`** |
| P3 `ExplorerFsWatcher` `recursive:true` | **0 lotes** | **1 lote `added`** |
| P4 lazy-per-dir + `ensureWatch` na raiz | **0 lotes** | **1 lote `added`** |

Reexecutados com perfil fora de `.cache`: os quatro arquivos **passam — 40 aprovados / 1 ignorado**. A prova D81 isolada, com home descartável fora do checkout: **25 aprovados / 1 ignorado**.

Inotify funciona plenamente neste container (`max_user_watches=15612`, `max_user_instances=128`, FS ext4 real, sem overlayfs). **`ExplorerFsWatcher` é correto nos três modos; não há defeito de produto.** `start()` observa a raiz sempre (`watcher.ts:78`, "raiz SEMPRE observada"). O defeito é do harness. **Pendência registrada; não corrigida unilateralmente** por alterar o launcher oficial da D137 e o local de home/credenciais descartáveis (modelo de segurança).

**GRUPO II — 9 falhas · PREEXISTENTES · área congelada · não bloqueante para a DELETE**

`src/__tests__/TerminalPanel.test.tsx`, todas `TestingLibraryElementError` (roles `region`, `button`, `tab`, `menu`, `group` não encontrados) mais uma assertiva de spy não chamado. Causa: **xterm.js exige `HTMLCanvasElement.prototype.getContext`, que o jsdom não implementa sem o pacote nativo `canvas`** — o painel não renderiza e todas as consultas por role falham em cascata. `components/terminal/**` é área congelada (§2 de `04`). Presente no baseline histórico do Windows ("terminal humano"). **Não corrigido nesta fase**: exigiria dependência nativa nova (muda o lockfile da D137) ou stub em `src/__tests__/setup.ts` (altera o ambiente dos 1162 testes).

**GRUPO III — 3 falhas · PREEXISTENTES · contratos visuais que derivaram da fonte · não bloqueante**

`iconLabels.test.ts` (fonte lida como texto deveria conter `title="Mostrar sessões"`) · `themeTokens.test.ts` (3 tokens em desacordo) · `visualStates.test.ts` (CSS casa com `/outline:\s*1px solid var\(--vscode-fo…/`). Presentes no baseline histórico do Windows ("ícones/tokens/estado visual"). Exigem arbitrar qual lado é autoritativo, contrato ou fonte; corrigir o teste configuraria afrouxamento de assertiva, vedado.

**TOTAL: 6 + 9 + 3 = 18. ZERO regressões atribuíveis à MICRO-FATIA DELETE. ZERO defeito de produto no escopo da DELETE.**

### Comparação com o Windows — sem atribuir a redução ao DELETE

O placar Windows da missão Codex nº 2 foi **1037 aprovados / 54 falhas / 8 ignorados** em recorte **sem** `App.test.tsx`. O placar Debian é **1121 / 18 / 23** em recorte **maior** (com `App.test.tsx`). **Os recortes são diferentes e os totais não são comparáveis diretamente**; a redução não é atribuída à DELETE.

Comparação válida, **por arquivo relativo e nome do teste**:

- **Casa `agir`:** Windows **186 aprovados / 13 falhas / 5 ignorados** → Debian **198 aprovados / 0 falhas / 6 ignorados**. As 13 falhas do Windows (9 de comandos/shell POSIX da Fatia 13, 3 de fronteira com separadores, 1 de território POSIX) **não se reproduzem no Debian**, confirmado por execução e não por suposição. Classificação: **diferença de ambiente POSIX × Windows**. ⚠ **Funcionar no Debian NÃO homologa PowerShell nem `IFileOperation` no Windows.**
- **`App.test.tsx`:** não comprovado no Windows (suíte inteira excluída) → **aprovado no Debian, 62 testes**. A exclusão histórica não se justifica neste SO.
- **Famílias de falha remanescentes coincidem** com as do baseline histórico: terminal humano, ícones/tokens/estado visual, filesystem. Nenhuma família nova apareceu.

### Lacuna de cobertura fechada — K3 / EXDEV no Linux

`lixeira.test.ts:284`, *"K3: lixeira em outro dispositivo = recusa honesta e origem INTACTA"*, usa `it.skipIf(!doisDispositivos)`, onde `doisDispositivos = statSync(tmpdir()).dev !== statSync(homedir()).dev`. No harness oficial **TMPDIR e homedir caem no mesmo dispositivo (dev 65024)**, portanto **o teste não rodava** — skip silencioso de cobertura de uma trava de segurança.

Execução variante com home sintético em ext4 (dev 65024) e `TMPDIR` em tmpfs (dev 29): **204 testes · 196 aprovados · 5 ignorados** ⇒ **K3 executou e foi aprovado**.

Nessa mesma execução surgiram **3 falhas em `rotas.test.ts`** — **explicadas, e não são defeito**. Ao separar os dispositivos, todo teste que move arquivo da fixture (tmpfs) para a lixeira (ext4) cruza dispositivos, e a **recusa honesta do K3 dispara pela rota real**. Quadro capturado:

```json
{ "ferramenta": "excluir", "ok": false, "type": "tool_result",
  "resumo": "A lixeira está em outro disco/partição — não é feito copiar e apagar. Nada sumiu." }
```

Isto é **evidência positiva de ponta a ponta** de que o fallback destrutivo `cp`+`rm` removido pela correção K3 **não existe mais**: o sistema recusa e nada é apagado. As 3 falhas são artefato do ambiente deliberadamente cross-device, não do produto. **Ambiente correto para a suíte: TMPDIR e homedir no mesmo dispositivo** — exceto quando o objetivo for exercitar K3.

### Os 23 ignorados — inventário completo, sem quarentena nova

`App.test.tsx` 13 (skips internos da própria suíte aprovada) · `agir/fsSeguro.test.ts` 4 (`describe.skipIf(!fsSeguroDisponivel)`, ver F2 abaixo) · `agir/lixeira.test.ts` 2 — (a) `skipIf(platform !== 'win32')`, adaptador PowerShell 5.1 e sink `IFileOperation` da **D138**, **só executável no Windows**; (b) `skipIf(!doisDispositivos)`, o **K3, fechado nesta execução** · `provedoresRepo.test.ts` 1 · `coverageIntegration.test.tsx` 1 · `iconLabels.test.ts` 2.

**Nenhum skip foi criado, nenhum assert foi afrouxado e nenhuma quarentena histórica foi removida.**

**F2 — achado relevante.** `npm run build:fs-boundary` imprime `[F2] Native boundary build disabled: concurrent parent-directory rename is not contained.` O módulo nativo de fronteira de FS está **deliberadamente desativado** por limitação de segurança conhecida (auditoria F1–F8, §85 de `04`). Por isso `fsSeguroDisponivel=false` e 4 testes permanecem em quarentena. **Não é defeito novo; é fail-safe documentado.** O teste ativo afirma exatamente isso: *"mantém indisponível a API de disco até haver garantia contra rename concorrente"* — aprovado.

### NÃO executado — e não declarado como executado

- **`vite build`:** `build:fs-boundary` ✅ e `tsc -b` ✅ (zero erros) e `tsc` do PTY ✅, mas `vite build` morreu na fase `transforming...`. Tentativa 1 com `--max-old-space-size=700` → `FATAL ERROR: JavaScript heap out of memory`, exit **134**. Tentativa 2 com `1024` → **`Killed`, exit 137**. Com ~1037 MB disponíveis e swap zero, `vite` 5.4.21 empacotando Monaco excede o recurso. **Classificação: limite de recurso do ambiente, não regressão de código.** O gate estático de tipos passou nos dois pacotes.
- **E2E:** 44 specs em `e2e/` e `playwright` instalado, mas **browsers ausentes** (`/opt/playwright` e `~/.cache/ms-playwright` inexistentes). **Não verificado.** Além disso exige subir o Vite em `127.0.0.1:5174` sob ~1 GB de RAM, e `docs/09` proíbe specs destrutivas de fixture contra o projeto real — `excluir_fatia12.spec.ts` exigiria inspeção prévia.
- **Comportamento no Windows:** PowerShell 5.1, `IFileOperation`, Lixeira real do Windows e o skip `win32` da `lixeira.test.ts` **não são verificáveis neste SO**.

### Limpeza realizada e seu fundamento

Removido `platform/apps/workbench-v2/vite.config.ts.timestamp-1793761336948-b2d8f3cdd7215.mjs`: temporário do Vite **gerado no Windows** (cabeçalho com `file:///C:/Users/Usuario/Desktop/agente_window/platform/node_modules/vite/...`), 1 070 168 B, untracked, não é fonte. §E de `01` proíbe utilitário temporário versionado. **Respondia por 141 dos 259 problemas de lint** (120 dos 240 erros, todos `no-undef`), corrompendo o baseline. Cópia íntegra preservada com SHA-256 `1728c2f6cb3403be…` conferido **antes** da remoção ⇒ remoção totalmente recuperável. Perímetro conferido depois: segue apenas `00_INDICE.md`.

### Baseline Linux de lint (referência para comparações futuras)

**99 erros / 19 avisos / 38 arquivos.** Por regra: `no-undef` 37 · `@typescript-eslint/no-unused-vars` 36 · `react-refresh/only-export-components` 13 · `no-empty` 10 · `@typescript-eslint/no-explicit-any` 7 · `@typescript-eslint/consistent-type-imports` 7 · `react-hooks/exhaustive-deps` 4 · `react-hooks/rules-of-hooks` 1. Por arquivo: `src/App.tsx` 21 · `components/terminal/VSCodeTerminal.tsx` 20 · `probe-terminal.mjs` 12 · `validacao-real-workspace.mjs` 11 · `server.mjs` 10 · `server/local-boundary.mjs` 4. O erro pré-existente conhecido `agir/server/fsSeguro.ts:24 '_raiz' is defined but never used` continua presente e **não foi corrigido**. Como nenhuma linha de fonte foi alterada nesta execução, **todos os 99 erros são pré-existentes por construção**.

### Pendências técnicas abertas por esta regressão

- **PEND-01 (bloqueante para a confiabilidade da suíte, não para o produto):** o perfil de testes mora em `platform/.cache/test-runs`, dentro do checkout e casando com `NOISE`. Gera as 6 falsas falhas do Grupo I **e esconde o K3**. Recomendação: mover a raiz do perfil para fora do repositório e para caminho que não case com `NOISE`, e ajustar `test-profile.cjs:7` para validar "fora do repositório" em vez de "dentro de `platform/.cache/test-runs`". Efeito colateral benéfico: tornaria o harness **conforme** ao invariante D81. **Não implementado** — altera o launcher oficial da D137 e o local de home/credenciais descartáveis.
- **PEND-02:** arbitrar contrato × fonte nos 3 testes visuais.
- **PEND-03:** `canvas` no jsdom para as 9 falhas de `TerminalPanel` — relevante para a Fatia 16.
- **PEND-04:** browsers Playwright ausentes.

### Parecer técnico

A MICRO-FATIA DELETE está **tecnicamente validada no Debian**: instalação limpa pelo lockfile, runtime D137 confirmado, typecheck zerado nos dois pacotes, testes de runtime 3/3, PTY 5/5, casa `agir` 204 testes sem falha, K3/EXDEV executado e aprovado, credenciais isoladas e prova D81 aprovada. **Nenhuma regressão atribuível à DELETE e nenhum defeito de produto no seu escopo.** Conclusão técnica do executor **não equivale a homologação independente**; o aceite é do dono.

## 3.30 — FATIA 15, Onda 0: inventário real de testes e correção do número publicado na D144 (2026-11-05)

**Correção de um número meu.** A D144 registrou o inventário da Fatia 15 como
**138 testes** em 13 arquivos. O número medido é **153**. A contagem anterior
somava linhas que casavam com `^\s*it(` / `^\s*test(` e perdia ocorrências com
recuo diferente. É erro de medição, não reavaliação. A D144 não foi reescrita —
registro anterior não se reescreve; corrige-se aqui, datado.

**Baseline exata dos 13 arquivos em HEAD `8816f67`** (evidência:
`arena-operacional/evidencias/40-onda0-baseline-13-arquivos.log`):

| | |
|---|---|
| Testes | **153** |
| Aprovados | 136 |
| Reprovados | **1** — `iconLabels.test.ts:80`, **PEND-02 pré-existente** |
| Ignorados | 16 — **todos herdados**, nenhum criado por esta execução |
| Arquivos | 12 aprovados, 1 reprovado |
| Duração | 73,44 s (`App.test.tsx` sozinho, 64 s) |

O inventário da SPEC 2I ("31 testes de unidade + 11 specs E2E") vem da avaliação
§8.7/D90, pré-D95, e está desatualizado nos dois lados: hoje são 153 unitários nos
arquivos que referenciam as peças e **44 specs E2E** em
`platform/apps/workbench-v2/e2e/`, nenhuma executável aqui por ausência dos
binários de navegador.

**Onde está o mapa completo:** `arena-operacional/onda0-mapa-de-testes-fatia15.md`.
Vive fora do repositório de propósito — é artefato de trabalho que muda a cada
onda, e o repositório não deve carregar logs extensos. Aqui fica só o que é
canônico: o número corrigido, a baseline e as decisões.

**Saldo da classificação (104 dos 153 classificados; os 49 ativos do `App.test.tsx`
ficam para a Onda 1, porque classificar sem o endereço novo para apontar seria
chute):**

| Destino | Testes |
|---|---|
| Sobrevive sem mudança | 51 |
| Repontar (mesma propriedade, endereço novo) | 11 |
| Quarentena — morre (o comportamento deixa de existir) | 10 |
| Quarentena — hiberna (volta em outra onda) | 2 |
| Não afetado (falso positivo do inventário) | 13 |
| Já reprovado antes da fatia (PEND-02) | 1 |
| Já ignorado antes da fatia (herdado) | 16 |
| `App.test.tsx` ativos por classificar | 49 |
| **Total** | **153** |

**Leitura:** o que morre está concentrado em três arquivos (`sidePane`,
`layoutController`, `dockedAuxiliaryController`), que são justamente os que testam
a coluna que a SPEC aposenta. A maior parte sobrevive. Isso é evidência de que a
fusão é **reposicionamento**, não demolição — o que a Regra 8 exige e o que a
decisão 1 da D144 prometeu.

**Quatro travas que têm de atravessar as quatro ondas sem nenhuma linha alterada:**
`editorService.test.ts` (21), `editorServiceDiff.test.ts` (6),
`editorTabs.test.tsx` (7) e `sessionState.test.ts` (10). São 44 testes. Se eles
continuarem verdes sem mudança, está provado que `core/**` não foi tocado (Regra
dura 2) e que a noção de dono por sessão foi preservada.

**Achado:** dos 13 testes ignorados do `App.test.tsx`, **7 são do anexo** — foram
postos de lado antes desta execução, e a Fatia 15 é a fatia que lhes dá destino.
Cinco hibernam e devem ser reativados nas ondas 1 e 3 (Search, Branch Changes e
Diff viram abas centrais); três morrem com a coluna (barra auxiliar, aba Detalhes
em single-pane, Toggle Details); os demais repontam. Nada disso é apagar em
silêncio: a política é quarentena **com registro**, no mesmo commit que remove o
código protegido, nunca antes.

**Política de quarentena que passa a valer na Fatia 15 (D79 aplicado):**
1. nenhum teste é ignorado antes da hora — pular teste enquanto o código protegido
   existe é retirar a rede durante a refactoração, o que é afrouxar asserção;
2. quarentena só no mesmo commit que remove o código que o teste protegia;
3. toda quarentena leva comentário `// QUARENTENA D79 — <o que deixou de existir>
   — <onda> — <data>` e uma linha no mapa;
4. quarentena diz se o teste **morre** ou **hiberna**;
5. teste repontado prova a **mesma propriedade** em endereço novo; se a propriedade
   mudar, é teste novo e o antigo entra em quarentena com registro.

**Três decisões que a Onda 0 forçou, com alternativa rejeitada (a SPEC 2I está
fechada mas não responde a estas):**

- **Duas políticas de sucessão de aba convivem no app.** O modelo do App ativa a
  **vizinha da direita** ao fechar a aba ativa (`domain/editorTabs.ts`); o modelo do
  anexo ativa a **mais recentemente usada**, "como o VS Code"
  (`core/editor/editorService.ts`). **Decisão: o modelo fundido adota MRU** — é o
  comportamento do VS Code, já está implementado e testado no módulo que a Regra 8
  manda reposicionar, e é o serviço que sobrevive à fusão. **Consequência honesta:**
  dois testes de `editorTabs.test.ts` vão reprovar **de propósito** na Onda 1; é
  mudança de contrato deliberada, não regressão, e devem ser repontados no mesmo
  commit citando a D144. *Rejeitado:* manter a vizinha da direita — divergiria do VS
  Code num comportamento sentido toda hora e manteria duas implementações depois de
  uma fatia cujo objetivo é ter uma só.
- **R-033 fica sem objeto** (exigia que o mobile nunca apresente a aux bar).
  **Decisão: em single-pane a barra única aparece**, porque o que R-033 queria
  evitar — duas barras disputando tela estreita — fica impossível **por
  construção**, que é o mesmo argumento do entregável (e) para o caso "arquivo
  aberto + Provedores". *Rejeitado:* esconder a barra no mobile — o mobile perderia
  Editor, Busca e SCM, que são o que a Onda 3 ruteia para ela.
- **O atalho Alt+Cmd+L (Toggle Details) perde o objeto.** **Decisão: remover, não
  remapear.** Remapear inventaria comportamento que nenhuma SPEC pede, e criar
  comportamento novo não especificado é criar dívida. *Rejeitado:* remapear para
  alternar a Side Bar — colide com atalho existente e não está na SPEC. Se o dono
  quiser atalho para a barra única, é item novo.

**Decisão provisória sobre o dono novo da gestão de abas:** o **shell**
(`src/shell/`), não uma casa do Bairro 2. Gestão de abas é layout de Workbench sem
IA, e a regra de ouro do condomínio diz que o **Bairro 1 funciona sem IA**; criar
casa no Bairro 2 para isso faria o layout depender de inteligência, invertendo a
dependência. *Rejeitado:* casa nova no Bairro 2.

**O que a Onda 0 deliberadamente NÃO fez:** não tocou em código de produção; não
criou nenhum `it.skip`; não repontou nada (repontar exige endereço novo); não mexeu
em `iconLabels.test.ts:80`, que está reprovado por PEND-02 — corrigir ali no meio
de uma refactoração de layout misturaria duas causas e arriscaria maquiar. Fica
registrado que ele **já estava reprovado antes**, para que ninguém atribua a falha
à Fatia 15.


## Feedback em vídeo — plano de verificação antes das correções (08/11/2026)

Base b3d845b, D179. O vídeo foi amostrado a cada 5s e transcrito localmente, sem enviar mídia a terceiros. As imagens confirmam o grupo vazio após fechar, o split sem conteúdo, maximização permanecendo recolhida, referência de preview Markdown e a lista de atalhos original. Em 3:10, .lnk aparece como NUL/texto binário no Monaco; criar fixture binária para testar bloqueio de edição/gravação.

Capturar vermelho para fechar último arquivo com split vazio, dividir arquivo atual, maximizar após recolher e abrir binário. Depois medir duas vistas do mesmo conteúdo, edição/undo/salvar, erro de escrita, última vista dirty, sessões/F5, preview Markdown/texto sem executar HTML, comandos da paleta/teclado e aparência nas duas posições. Preservar a suíte anterior como histórico; não converter seus skips/falhas globais em aprovação. Provas ficam fora do repo em ../arena-operacional/feedback-2026-11-08.


## D179 — execução e fechamento das correções do editor (08/11/2026)

Base b3d845b, Windows, runtime oficial Node 26.13.0/npm 11.20.0. Todas as sondas usam Chromium fixado e perfil descartável 5199; 5174 permanece disponível para inspeção humana, sem automação. Artefatos fora do repo: ../arena-operacional/feedback-2026-11-08.

- Antes: baseline-feedback.json reproduz divisão vazia, grupo fantasma, maximizar sem revelar e binário editável. vistas-antes.log registra testes vermelhos do serviço.
- Depois: gate-feedback.json tem 190 testes, 177 aprovados, 0 falhas, 13 ignorados, 19 arquivos. Cobriu os 16 arquivos anteriores mais editorServiceViews, editorService e editorServiceDiff. Sem novos skips. Typecheck-final.log EXIT=0. Depois do import apenas de tipo, fronteira-final.log confirma 7/7 novamente.
- Comando oficial: powershell.exe -NoProfile -ExecutionPolicy Bypass -File platform/scripts/project.ps1 test [os 19 caminhos registrados integralmente em gate-feedback.log] --maxWorkers=1 --minWorkers=1 --reporter=json --outputFile=[feedback]/gate-feedback.json; AGENTE_WINDOW_TEST_ROOT=[feedback]/unitarios. Typecheck via mesmo launcher, ação typecheck.
- smoke.mjs: 10 verificações aprovadas; avancado.mjs: 6. Confirmam bytes em disco, duas vistas/undo, cursores independentes, última vista dirty, promoção do secundário, preview seguro/vivo, F5, isolamento entre sessões, erro de escrita/retry, binário sem POST /fs/write, maximização e F1 com execução real.
- regressao/resumo.json: oito roteiros, 49 verificações aprovadas (24 teclado, 25 fluxos). Alt+Z, multicursor, formatação, F2/F12, clipboard e arquivos; Provedores/Config, Browser, Outline/breadcrumbs, Search/SCM e gravação concorrente. O fluxo7 teve caminho externo incorreto na cópia do roteiro; log preservado, caminho corrigido e três verificações aprovadas no replay. Os roteiros antigos que exigiam divisão vazia não são contados como repetidos; comportamento intencional substituído pelas provas D179.
- gate-antes-porta-render.json preserva a falha FT02 detectada no desenvolvimento. Corrigida com renderer injetado, sem allowlist/skip novo. O assert de centerFrontierApp mudou de principal vazio para promoção e retenção de b.ts, não foi removido.
- lint-final.json: comparação por regra/mensagem com b3d845b comprova 26 erros herdados idênticos: App 17, index 3, teste centerFrontierApp 6. Zero erro novo; 9 avisos no perímetro ampliado. Regra de tipo import do renderer foi corrigida.
- PAGEERRORS preserva Canceled/Delayer/WordHighlighter do Monaco 0.52.2; não suprimido, sem perda demonstrada. A integral histórica 1535/1469/36/30 não foi repetida e não fica verde por inferência. Nenhum teste com chave/provedor real, pacote de produção ou homologação do terminal.

Referência local somente leitura: três arquivos específicos do zip fornecido (quickInput.css, editorGroupView.ts e keybindingsEditor.ts), extraídos fora dos fontes. Nenhum build/import do VS Code. Apresentação usa tokens existentes; Markdown omite HTML executável e imagens remotas. Sem novo gerenciador de abas/modelos. A recuperação existente é atualizada por bundle completo e tar operacional com restauração de prova, sem criar backup paralelo. HEAD/tree/hashes finais no README do ponto existente e status operacional.


## D180 — revisão após inspeção: caixa efetiva, grupos e breadcrumbs (08/11/2026)

Base 36cba54; Node/npm oficiais, Windows/Chromium fixado. Artefatos externos em ../arena-operacional/feedback-2026-11-08/revisao-1312. Referência oficial consultada: https://code.visualstudio.com/docs/editing/getting-started/userinterface e https://code.visualstudio.com/docs/editing/editingevolved; divisões criam grupos, breadcrumbs mostram caminho e símbolos quando há provedor. Fonte local fornecida preservada, sem build do VS Code. A inspeção do dono é a régua do defeito; nenhuma automação no perfil pessoal 5174.

1. baseline.json: maximizar tinha centro 1216px e editor 224,375px (diferença 991,625px); quatro divisões davam duas vistas. X isolado já ocultava no cenário limpo; a ocorrência adicional do dono não foi declarada reproduzida sem prova. vídeo/prints analisados localmente; quadros fora dos fontes.
2. Correção do host estável: largura e altura reais; CSS legado de filho direto não alcançava o portal. A regressão Replace All detectou altura indefinida no modo normal, corrigida com caixas completas. Navegador agora mede o Monaco, não só pai externo; screenshot e clique sem force comprovam conteúdo utilizável.
3. navegador.mjs: 11 verificações reais aprovadas. Cinco grupos, edição/undo compartilhados, cinco ciclos X/reabrir, alturas normal/maximizada, ordem/ativa no F5, outro arquivo por grupo, fechamento sucessivo, preview vivo, caminho aninhado com espaço/Unicode e navegação até função TypeScript confirmada por linha gravada. Os cliques são reais, sem force ou alteração direta de estado interno.
4. smoke-regressao.log 10 + avancado-regressao.log 6 aprovadas. regressao/resumo.json: oito roteiros, 49 verificações (24 teclado, 25 fluxos). Total atual: 76 verificações em 11 roteiros, sem somar reruns. Um replay pressionou Ctrl+P antes do Explorer estar pronto: espera explícita de prontidão foi acrescentada. O assert da navegação de função passou a esperar conclusão do Save antes de ler bytes. Logs vermelhos preservados.
5. gate-final.log/gate.json: 196 = 183 aprovados / 0 falhas / 13 ignorados preexistentes, 19 arquivos, 333,15s. Mesmos caminhos de gate D179, com seis casos adicionais de grupos/URI/foco. Rodada mais antiga foi interrompida porque as fontes estavam sendo corrigidas; não foi contada como sucesso.
6. Suplementar após limpeza final de cache/foco: modelResources, editorServiceViews, outlineCandidates e frontier, 31/31, incluindo um teste a mais para fechar grupo intermediário sem descartar modelo compartilhado. typecheck-final.log EXIT=0. Não somar suplemento ao gate como casos inéditos. Nenhum skip/allowlist afrouxado.
7. lint-final.json: 21 erros herdados idênticos à base 36cba54 (App 17, index 3, outlineCandidates 1), nenhum novo; 10 avisos no perímetro alterado. Não comparar este perímetro ao anterior de 26 erros como se fossem a mesma seleção. Canceled/Delayer do Monaco nativo segue nos PAGEERRORS, sem perda demonstrada.

Comando: powershell.exe -NoProfile -ExecutionPolicy Bypass -File platform/scripts/project.ps1 test [19 caminhos completos em gate-final.log] --maxWorkers=1 --minWorkers=1 --reporter=verbose --reporter=json --outputFile=[revisao]/gate.json. AGENTE_WINDOW_TEST_ROOT=[feedback]/unitarios. Typecheck pelo mesmo launcher. Testes de navegador são scripts Playwright locais via Node fixado. Fixtures só no workspace descartável do perfil 5199. Nenhuma inferência IA/chave real, build de produção ou homologação de terminal. A integral histórica 36 falhas/30 ignorados não foi repetida. Recuperação existente atualizada após commit com clone/HEAD/tree/fsck e extração/SHA256; metadados finais no operacional.

## C-3b — como validar (Linux)

- Gate de critérios: `node VALIDAR_C3B.mjs --repo <repo> --mode foco --out <NOVO>` — exige cada ID T01–T32 **no nome do teste**, sem skip.
- Jornadas pelos runners da casa: `sh platform/scripts/e2e-c3b.sh` (Linux) e `powershell -File platform\scripts\e2e-c3b.ps1` (Windows) — mesma spec, porta 5216, `--retries=0`. Irmãos de `e2e-c3a.{sh,ps1}`.
- **Portabilidade exigida nos testes:** nenhum `.test.ts` da C-3b pode gravar caminho absoluto de SO (`/home/...`, `/tmp/...`, `C:\`); a suíte roda em Debian e Windows. Caminho de recurso externo ao repo não é testável — os recursos precisam estar versionados.
- **Encerramento forçado por plataforma:** POSIX registra `signal='SIGKILL'`; Windows devolve `{code:1, signal:null}`. Teste que exige SIGKILL reprova o Windows injustamente; usar o helper `verificarEncerramentoForcado` (padrão do B1 da C-3a), mantendo as provas de fronteira.
- Comparação nominal: `--mode ampla --baseline-json <baseline>/vitest.json` — reprova em `newFailures`, `newSkips` e `missingCriteria`.
- Jornadas: `node VALIDAR_E2E_C3B.mjs --repo <repo> --out <NOVO>` (porta 5216, `--retries=0`, sem skip).
- **Pegadinha de ambiente (C-1):** `e2e/c1_correcoes.spec.ts` sobe o servidor na porta 5211, mas `helpers.ts` usa `PLAYWRIGHT_BASE_URL` (default 5174). Sem `PLAYWRIGHT_BASE_URL=http://127.0.0.1:5211` o spec falha com `ERR_CONNECTION_REFUSED`. Isso **não** é regressão: acontece igual na base homologada `a49cc6c`.
- **Chromium no sandbox:** `LD_LIBRARY_PATH=/tmp/al2023/lib` e `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/tmp/chromium`.
- O produtor de teste só existe com `C3B_SAIDA_DE_TESTE=1` na composição; em produção a fábrica recusa.

## U-1 — Configurações unificadas: como validar (Linux)

- **Unitárias (critérios no NOME do teste, sem skip):**
  `src/__tests__/u1ConfiguracoesShell.test.tsx` (**29**: U1-T01/T02/T08/T09/T10 +
  R01/R04/R09) e `src/__tests__/u1ConfiguracoesPaineis.test.tsx` (**22**: U1-T03/T04/
  T05/T06/T07 + R03/R04).
- **Gate de critérios:** `node VALIDAR_U1.mjs --repo <repo> --mode foco --out <NOVO>`;
  comparação nominal com `--mode ampla --baseline-json <baseline>/vitest.json`
  (reprova em `newFailures`, `newSkips` e `missingCriteria`). O `--out` precisa
  **não existir** — o runner recusa diretório já criado.
- **E2E:** `node VALIDAR_E2E_U1.mjs --repo <repo> --out <NOVO>` (ou `sh platform/scripts/e2e-u1.sh`) — porta **5218**,
  `--workers=1 --retries=0`, jornadas **U1-E01…U1-E13** (E01–E07 da matriz canônica;
  E08–E13 dos seis ajustes da revisão) exigidas pelo nome. Para regerar as capturas,
  `U1_EVIDENCIA_DIR=<pasta> sh platform/scripts/e2e-u1.sh` (61 PNG). Ambiente do
  sandbox: `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/tmp/chromium` e
  `LD_LIBRARY_PATH=/tmp/al2023/lib`.
- **Layout (medição no DOM, 180 cenários):** harness externo ao repo
  (`/tmp/u1-pw/inspecao_layout3.cjs`, porta 5218) percorre as 13 categorias + as 3
  subseções de Personalizações em 1400×900 / 1024×700 / 800×600 × claro/escuro ×
  expandido/restaurado e mede clipping, sobreposição, rolagem e alcance de
  Salvar/Fechar. Evidência: `/home/user/u1-gates/28-layout-final/` (**180/0**); o
  antes, com 34 defeitos, em `21-layout-depois/`.
- **Regressões nominais obrigatórias** (além da comparação ampla): App,
  SessionLanding, customView, persistenciaNativas, useWorkbenchHistory,
  stableEditorSurface, ConfigView/rotas config, ProvidersView/rotas provedores,
  PersonalizacoesView/rotas personalizacoes; E2E `provedores_fatia08`,
  `c1_correcoes` (porta 5211 via `PLAYWRIGHT_BASE_URL`), `c2_centro` (5212) e
  `c3b_multimodal` (5216).
- **⚠️ Cada spec de regressão roda com o SEU runner** (`e2e-c1.sh` / `e2e-c2.sh` /
  `e2e-c3b.sh`), que sobe o Vite e o banco descartável dela. Rodar `c1`/`c2` com
  `PLAYWRIGHT_BASE_URL` apontando para a instância de outra suíte faz o `resetApp`
  esperar `.session-row` num catálogo que não é o dela e o `C-1 B1` estoura por
  timeout (240 s) — é ambiente, não regressão. Com o runner próprio: **c1 6/6,
  c2 17/17, c3b 12/12**.
- **Régua `provedores_fatia08`:** depende do stub canônico `uploads/stub_provider.cjs`
  (porta 4599), que **não está no repo**. Neste sandbox ele foi reproduzido fora do
  checkout; o contrato observado é catálogo de 5 modelos, 401 para chave inválida e
  405 em `/sem-catalogo`. O app precisa estar na **5174** com
  `AGENTE_WINDOW_PROVIDERS_PATH=/tmp/prov-fixture/providers.json` (a spec afirma
  `storage:'fixture'` e esse caminho), e o banco dessa instância precisa ter **pelo
  menos 1 sessão** (senão `resetApp` não acha `.session-row`). O `request` do
  Playwright precisa mandar `Origin` (não `sec-fetch-site`: o header manual faz o
  Chromium abortar as requisições do próprio app com `ERR_INVALID_ARGUMENT`) —
  isso é **execução**, não mudança de spec.
- **Falhas pré-existentes (não são regressão da U-1):** `fatia07_destravar` (DEBT-06),
  `editorTabs` (breadcrumbs) e `monacoLoadFailure` (caminho feliz). Medidas iguais na
  base `24d686a`.

## 03/12/2026 — Permitir tudo e vídeo grande pelo Explorer

As 26 jornadas Playwright de vídeo e provas multimodais passaram no Windows. A nova jornada, com provedor simulado, analisou por caminho um MP4 de 65 MiB sem cartões, preservou o recibo após F5 e reportou corretamente o limite para um MP4 de 385 MiB. As jornadas em Manual validaram as recusas explícitas e a troca do arquivo. Build, typecheck, lint dirigido e 97 testes focados passaram. A preparação do MP4 de 121,9 MiB associado ao relato do proprietário produziu três quadros e três janelas de áudio localmente, sem envio ao provedor.

## 03/12/2026 — Aprovação expirada e execução bloqueada

O print mostrou quinze minutos de espera na primeira iteração. Os logs HTTP 200 do gateway não comprovam o término da execução da ferramenta. O teste da rota no Windows reproduziu uma aprovação sem resposta e outra com mudança de permissão entre o cartão e a decisão. As duas esperas terminaram sem executar a ferramenta. Decisões tardias retornaram HTTP 409. O prazo padrão do cartão ficou em dois minutos.

Passaram os quatro testes de rota selecionados, typecheck, lint dirigido, build do backend e as três jornadas Playwright de vídeo pelo caminho com servidor de produção e provedor simulado. A execução do print não foi repetida com os dados do proprietário.

## 06/12/2026 — Inicialização Windows e serviço de terminal

O Vite falhava antes de escutar a porta. O commit `d15cd45` havia removido os arquivos de `platform/services/pty-server`, mas o Workbench ainda importava o gerenciador do PTY, o manipulador WebSocket e o detector de shell. A falha foi reproduzida em uma porta livre. O diretório foi recuperado da revisão anterior `ce4ef46`, e o lockfile voltou a incluir o workspace e suas dependências.

**Prova no Windows.** `iniciar.cmd` instalou as dependências do lockfile e abriu `127.0.0.1:5174`. Outra chamada ao mesmo inicializador, com perfil separado, encontrou a 5174 ocupada e abriu a 5175. A página e a API de sessões da segunda instância responderam HTTP 200, com a primeira ainda disponível. Só a instância descartável foi encerrada. Evidências locais na Arena em `.cache/agente-window-inicializacao.log` e `.cache/inicializacao-windows-segunda-instancia.log`.

