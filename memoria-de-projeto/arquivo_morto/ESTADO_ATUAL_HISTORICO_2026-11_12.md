# ESTADO ATUAL — histórico preservado (saneamento documental, 28/12/2026)

> **Este arquivo NÃO é o estado vigente.** O estado vigente está em `memoria-de-projeto/ESTADO_ATUAL.md` (topo). Este arquivo preserva, **com o texto histórico preservado e destinos relativos dos links ajustados à nova pasta**, o registro integral que vivia no `ESTADO_ATUAL.md` antes do saneamento documental de 28/12/2026 — fotografias de cada rodada de 11–12/2026 (saneamento arquitetural S0–S12, exclusão R1–R7, pré-homologações, S12), com decisões, evidências, SHAs e limites de homologação de cada data.
>
> **Como ler:** "Estado vigente" e "Próxima ação" abaixo descrevem a data em que foram escritos; **não substituem** o estado vigente nem os canônicos do produto (`docs/03`, `06`, `08`, `09` da branch `arena`). Em caso de conflito, valem os canônicos do produto e a seção vigente do `ESTADO_ATUAL.md`. Decisões de produto e aceites declarados estão preservados verbatim.
>
> **O que foi movido:** o conteúdo integral do `ESTADO_ATUAL.md` anterior a 28/12/2026. O texto histórico foi preservado; o cabeçalho e os destinos relativos dos links foram ajustados ao arquivamento.

---

## 24/12/2026 — Exclusão R1–R7 aceita e integrada localmente na arena

Produto em arena@1997cb9, após merge cd7b221 das correções 47c4c74/e514c74 e registro do aceite/verificação de perfil em 5dd5b99. O proprietário confirmou “deu certo” na exclusão do chat antes travado e autorizou documentação, commits e merge. Push não foi solicitado nem executado.

A causa local foi SQLITE_READONLY/EPERM devido ao rótulo obrigatório de integridade baixo herdado pelo Node instalado na árvore do projeto. A mesma distribuição oficial Node 26.13.0, checksum conferido, instalada em %LOCALAPPDATA%/AgenteWindow/runtime passou na escrita do perfil e em inserção SQLite revertida. O inicializador local Desktop/arena/Iniciar Agente Window - exclusao.cmd usa essa instalação. Nenhuma ACL foi alterada. O helper versionado platform/scripts/check-profile-write.mjs evita iniciar manualmente com perfil sem escrita.

Typecheck sem erros e testes focados 31/31 no Windows. Aceite humano específico registrado nos docs 03/08/09 do produto. A inspeção física do destino na Lixeira não foi realizada pelo agente e a bateria geral não foi repetida. Este aceite não encerra as pendências gerais da S12 nem autoriza outras exclusões antigas.

App executando na porta 5174 a partir da cópia local de e514c74 em Desktop/arena/teste-exclusao-execucao. O checkout principal arena contém a correção integrada. Logs de teste em Desktop/arena/teste-exclusao-verificacao/testes-r1-r7.log. Cópias de diagnóstico fora do Git permanecem locais porque a limpeza foi bloqueada pela revisão automática. Não publicá-las.

Próxima ação — retomar as pendências anteriores da S12. A documentação canônica do produto continua sendo a fonte oficial do diagnóstico e do procedimento de execução. Logs sem rotação e apresentação do correlationId no painel de pendências constam do doc 06.

## 2026-12-24 (relógio do sandbox) — Skill “Preservar pontos de composição” no índice; regra canônica registrada na `arena`

A skill agnóstica `preservar-pontos-de-composicao` (publicada na memória em `9fc9b70`: `skills/preservar-pontos-de-composicao/SKILL.md`) passou a constar do [índice da memória](../COMECE_AQUI.md). A regra correspondente do Agente Window foi registrada no canônico da `arena` em `fa9bdaadc345c030bf215cdf45bab5fa2b069014` (docs `03`, `04` e `09`; **sem alteração de código ou testes**):

- `App.tsx` é **ponto de composição**: novas regras e transições de domínio, estado de domínio, persistência e efeitos pertencem aos módulos responsáveis; mudança que exige novas ligações no App **extrai primeiro** a responsabilidade afetada.
- Na revisão confirmada `438014a` (`arena`), `App.tsx` tem **940 linhas físicas** (`wc -l platform/apps/workbench-v2/src/App.tsx`) e **não cresce acima de 940 sem decisão explícita do proprietário**. A contagem é indício complementar à revisão de responsabilidades — não a substitui; se divergir em uma revisão, registrar **SHA, medida e causa** antes de adotar outro limite. (O ref local `origin/arena` estava atrasado 44 commits — `1fd9662`, App.tsx com 2.326 linhas; o tip real é `438014a`, topo da S12 integrada à arena. Conferir sempre o tip antes de medir.)
- O teste `sindicoFronteira` (`platform/apps/workbench-v2/src/__tests__/sindicoFronteira.test.ts`) verifica, arquivo a arquivo, em `App.tsx`/`WorkbenchShell.tsx`/`WorkbenchMain.tsx`: ausência de imports de `sessionsClient`/`historyAccessClient`/`sessionRecovery`; ausência de `useEffect(`/`useLayoutEffect(`/`addEventListener(`/`setTimeout(`/`clearTimeout(`/`fetch(`; ausência de `window.localStorage`/`navigator.clipboard`/`crypto.randomUUID` e de atribuições `.current =`; no App, `useState` exatamente `fonteHistorica`/`auxiliaryTab` e `useRef` único `editorContentVisibleRef`, sem import de `modules/explorer-search/`; shell sem `useState`/`useReducer`/`useRef`. **Não** mede o tamanho do arquivo, **não** detecta lógica de negócio fora desses padrões (checagem léxica por regex), cobre só os três arquivos e não prova o processo “extrair primeiro”. O teto de 940 e a revisão de responsabilidades permanecem com o humano; criar gate automático de tamanho exige decisão explícita do proprietário.

**Divergência local reconciliada:** o clone local estava 1 à frente e 2 atrás de `origin/memoria-de-projeto`; o `git pull --ff-only` dirigido pelo proprietário falhou (`not possible to fast-forward`) e a reconciliação foi feita por **merge** (`f934517`, sem descarte e sem rebase forçado), preservando o registro da gravação Debian e a integração/skill da revisão `7011403`/`9fc9b70`. Nada foi enviado; push/merge e aceite humano aguardam decisão do proprietário.

## 2026-12-24 (relógio do sandbox) — Pré-homologação S12 gravada no Debian — `ea23a8c`; aceite humano em aberto

Gravação de pré-homologação em vídeo do candidato **`ea23a8c575d78b7e86244d4791c574cc96eb9217`** (contém o produto validado no Windows `8f2fd7c`; diff posterior = docs/03). Ambiente: Debian/trixie, Node 26.13.0, **Chromium 158.0.8127.0** (sparticuz descomprimido, `LD_LIBRARY_PATH` local), build de produção (`server.mjs`), perfil descartável com prova HMAC, `XDG_DATA_HOME` dentro do perfil (**Lixeira XDG descartável — Debian**). Provedores locais sintéticos (SSE stub com cópias `DELAY_MS=450→1200`; stub Agir reconstruída — a original `/home/user/uploads/stub_agir.cjs` foi perdida; reconstruída a partir dos contratos da `casa agir` e de `agir_fatia10.spec.ts`, registrada no relatório). **MP4 fora do Git:** `/home/user/pre-homologacao-s12-2026-12-23/homologacao-pre-homologacao-s12-2026-12-23.mp4` (00:04:32.32; 1400×900; 25 fps; h264 High; sha256 `b3d37540161625ae91eafde872fd161384acea8fa26a1e411859856ee957902b`; 0 erros de decode; capítulos 1–5). Relatório completo em `/home/user/pre-homologacao-s12-2026-12-23/RELATORIO-PRE-HOMOLOGACAO-S12.md`.

**Resultado: 11/11 verde (Playwright, 1 worker).** Capítulos: 1 Primeiro envio (landing → 10 partes → F5 → `pedaco 10`); 2 Troca durante o primeiro envio (PUT de publicação **retido de propósito**; navegação para outra sessão; aviso "Mensagem guardada. …nenhum conteúdo foi enviado ao modelo."; **0 chamadas a `/api/agir`**; F5 → mensagem persiste); 3 Novo chat e Parar (aba "Chat 2"; Alfa interrompida, Beta conclui e sobrevive ao F5); 4 Recuperação e exclusão (carga parcial **provocada** por rota intercetada, 2 pendências, "Verificar exclusão" → 503 honesto, F5 recolhido; exclusão concluída com marcador na Lixeira XDG e bilhete `.trashinfo`; recusa **provocada** (arquivo no lugar de `files`) com "Exclusão não concluída", dispensa sem reaparecer após F5; retomada após remover a causa — tudo verificado no disco); 5 Agir (aprovar cria `ola.txt` com conteúdo exato; negar mantém `negado.txt` ausente; "Permitir nesta sessão" sobrevive ao F5; persistência no servidor confirmada por `expect.poll` **antes** do F5).

**Limites:** Lixeira nativa do Windows **não exercida** (evidência própria no candidato `8f2fd7c`; roteiro de aceite humano). `page.reload()` no lugar do F5 físico (headless/CDP). Ambiente-alvo e rede real não exercitados. DEBT-06 inalterada. Push/merge/aceite humano aguardam decisão do proprietário.

**Próximo passo (atualizado após a integração):** a S12 foi integrada à branch `arena` por decisão do proprietário; o aceite humano segue em aberto, incluindo a evidência de Lixeira nativa do Windows e a ressalva de cobertura de Parar após Continuar. Push/merge desta memória aguardam decisão do proprietário. A gravação não é homologação.

## S7–S12 — retorno da Arena validado no Windows

Candidato pronto para homologação humana em `8f2fd7c`. O verificador oficial Windows aprovou typecheck, build e matriz 204/0/13, com os 217 resultados iguais aos da S11 por nome. Agir (5/5), primeiro envio com F5, troca de sessão e Lixeira nativa passaram nesse SHA. O código é idêntico ao `bd9cb4c`, com paridade nominal da suíte completa em relação à S11. Logs com sufixo `8f2fd7c` em `C:\Users\Usuario\AppData\Local\Arena\saneamento-s12-bd9cb4c`. O aceite humano aguarda decisão do proprietário.

**Integração e pré-homologação:** S12 integrada à branch `arena` por decisão do proprietário. O vídeo `a.mp4` da Arena demonstra o build `ea23a8c` em Debian, com cinco capítulos e perfil descartável. A revisão identificou a ressalva de cobertura de Parar após Continuar. Lixeira XDG é prova Linux, com validação Windows documentada à parte. Consulte o doc 08 da branch `arena`. A homologação final e o aceite humano continuam em aberto.

### Histórico da revisão

No candidato local `bd9cb4c`, `useCriacaoDeSessao` passou a fornecer a guarda de navegação do primeiro envio. O verificador Windows aprovou typecheck, build e 204 testes, com zero falhas e 13 omissões. A comparação por nome e status com a S11 registrou zero diferenças em 217 casos. Em produção passaram primeiro envio com F5, troca durante o envio e Lixeira nativa. A suíte completa no Windows terminou com 3.077 aprovados, 24 falhas já presentes na S11 e 49 omissões. A comparação por nome registrou oito correções de falha e seis testes novos aprovados. A prova de navegador `agir_fatia10` passou 15/15 em três rodadas com a spec temporária que aguarda a gravação da resposta antes do F5. Os logs são `agir-persistencia-final-*.log`. O ajuste da spec entrou no commit `8f2fd7c`. A matriz oficial de `2848a43` teve 201 aprovados, três falhas em App.test.tsx e 13 omissões. O verificador do novo SHA está em execução e, se aprovado, será seguido do reteste de Agir na spec versionada. Evidências em `C:\Users\Usuario\AppData\Local\Arena\saneamento-s12-bd9cb4c`. Os resultados abaixo correspondem ao candidato anterior.

O bundle verificado avançou a branch local `candidato/saneamento-s12` para `7b27888`, com código e testes da Arena em `1831952`. O verificador Windows passou com 204 aprovados, zero falhas e 13 omissões, com paridade nominal nos 217 casos da S11. Passaram também 74 provas focadas, Lixeira nativa, primeiro envio após F5 e troca de sessão durante a publicação. A prova `conversa_fatia09` passou 5/5 em produção após ajuste dos textos esperados de erro na spec.

Restam `agir_fatia10` com fixture local, comparação da suíte completa do candidato no Windows e revisão da guarda `capturarContexto` que ainda está no App. Evidências em `C:\Users\Usuario\AppData\Local\Arena\saneamento-s12-retorno-7b27888` e roteiro no doc 09. Push, merge e aceite humano aguardam decisão do proprietário.

## 22/12/2026 — Continuidade S7–S12 no Windows

O candidato local `candidato/saneamento-s12` tem a revisão de produto `d8246a764d990419ea48d5d55fec94c46fbf79a9`. Checkout isolado em `C:\Users\Usuario\AppData\Local\Temp\arena-s7`. Sequência local: S7 `3d282af`, S8 `336e8f0`, S9 `86efd8a`, S10 `baa16a9`, S11 `34bc30b`, S12 `d8246a7`. Preserve o checkout principal e suas alterações.

O verificador Windows passou com 204 aprovados, zero falhas e 13 omissões. Em produção, passaram primeiro envio e F5, Novo chat, cancelamento e continuação, navegação, workspace e exclusão pela Lixeira nativa. Evidências e scripts de reprodução em `C:\Users\Usuario\AppData\Local\Arena\saneamento-s7-s12-d8246a7`. Consulte os documentos canônicos 03 e 09 no checkout isolado para a revisão comprovada e a sequência de retomada.

Paridade nominal da matriz oficial S11 × S12 confirmada em 217 casos. A suíte completa terminou: S11 com 3.063 aprovados, 32 falhas e 49 omissões, S12 com 3.062 aprovados, 39 falhas e 49 omissões. Há sete casos que passaram na S11 e falharam na S12, além de seis testes novos de fronteira aprovados. A prioridade é reproduzir essas diferenças pelo nome, conferir a composição restante do App e completar as provas de conversa e Agir. O doc 09 da branch candidata contém o roteiro e os nomes dos relatórios.

Em produção passaram primeiro envio, proteção durante troca de sessão, recuperação após reinício, workspace, Novo chat, Parar, sessões, layout e arquivamento. A Lixeira nativa passou em três rodadas no Windows. A próxima revisão de produto precisa de verificação final própria no Windows. O aceite humano, o push e o merge aguardam decisão do proprietário. [Plano integral](../especificacoes/SANEAMENTO/PLANO_SANEAMENTO_SINDICO.md)

## 17/12/2026 — S2 candidata, fechamento em aberto

S1 aprovada no Windows em `630f513` (203 aprovados, zero falhas, 13 omitidos). S2 candidata em `78db30f`, publicada na branch `candidato/saneamento-s2`: 20 provas focadas aprovadas segundo o relatório local. O verificador aprovou typecheck e build, com 201 aprovados, três falhas de preferências e 13 omissões na matriz. Compare nominalmente com S1 e repita a validação final em Windows no mesmo SHA das provas focadas. S3 aguarda o fechamento da S2. A homologação final segue em aberto. [Missão S2](https://github.com/GuilhermeFerreira42/agente_window/blob/candidato/saneamento-s2/GOAL-SANEAMENTO-S2.md)

## 14/12/2026 — Pré-homologação em vídeo no Debian — `5900389` (capítulos A/B/C); homologação final em aberto

**Não é aceite humano.** O piloto está registrado como **pré-homologado com base nesta gravação, com homologação final e aceite humano em aberto**. A gravação é o arquivo **`homologacao-pre-homologacao-debian-2026-12-14.mp4`** — **nome original do arquivo**, ao qual o proprietário se refere como **“vídeo C”** — em `/home/user/pre-homologacao-debian-2026-12-14/homologacao-pre-homologacao-debian-2026-12-14.mp4` (caminho local; fora do Git; sha256 `719153fc4a7b734a9e28a79d734fa00bb70c33386ebc402b6c667aefd5d696cb`, 4:35, h264 1400×900 25 fps, capítulos A 0:00–0:46 · B 0:46–2:39 · C 2:39–4:35). **Revisão demonstrada: `5900389`** (branch `retomada/saneamento-p1-p3` no checkout `/home/user/agente_window-piloto`; produto `src/` inalterado nesta rodada; spec/config de gravação fora do Git).

**Cenários que o vídeo comprova (Playwright 6/6 na build de produção, perfil descartável com prova HMAC, Lixeira XDG descartável do Debian, provedor SSE controlado):**
- **A. Novo chat** — sessão com UMA aba e UMA mensagem; mostra onde fica o botão **Novo chat**; clique cria "Chat 2" vazia e selecionada; volta à "Original" com histórico intacto; **F5 mostra as duas abas e o histórico preservado**.
- **B. Conversa não salva** — conflito **PROVOCADO para o teste** (PUT externo com a mesma revisão de base; a gravação seguinte do cliente recebe **409 `stale_session_snapshot`**). Tentativa (1) **Recarregar versão salva** — diálogo de confirmação do produto; a versão salva vence e o aviso some; tentativa (2) **Salvar uma cópia separada** — a cópia "(cópia recuperada)" fica com a mensagem divergente; o original mostra só a versão salva; **após F5 os dois são abertos e comparados**.
- **C. Exclusão** — Lixeira XDG descartável (vive dentro do perfil; a real do usuário não é tocada) e **recusa PROVOCADA** (arquivo no lugar do diretório `files`): (1) **exclusão concluída** — origem esvaziada; marcador e bilhete `.trashinfo` na Lixeira (verificado pelo teste e indicado na tela); (2) **recusa → Dispensar aviso** — após F5 o aviso **não reaparece**; a origem e o registro da pendência seguem preservados; Lixeira vazia; (3) após remover a causa controlada, **Retomar exclusão** — conclusão confirmada pelos testes; sessão fora da lista após F5.

Placar (Debian, runtime Node 26.13.0; tempos de teste): A 46,5 s · B1 43,4 s · B2 1,1 min (gravação final) · C1 22,6 s · C2 46,7 s · C3 44,9 s. Falhas na gravação (B2: expectativa do teste errada e strict mode de seletores) foram corrigidas **só na ferramenta de gravação** — produto inalterado; artefatos preservados em `falha-B2/tentativa-1/` e `falha-B2/tentativa-2/` (trace.zip, video.webm, error-context.md) e em `test-results/gravacao-2026-12-14/homologacao_prehomologacao-628d9…/`. Detalhes e limites: canônico 09 do piloto e `placar-playwright.txt` ao lado do MP4. No vídeo, F5 = `page.reload()` (a tecla não é ligada no headless) — identificado na tela.

**Limites da evidência:** o vídeo demonstra apenas a revisão `5900389` no Debian. O Windows (Lixeira nativa, `verificar.ps1`, árvore limpa) segue com o Codex/proprietário; **o aceite humano e a decisão de merge continuam pendentes — a homologação final em aberto.** Linux verde ≠ aceite. O método da gravação virou a skill de pré-homologação em vídeo com Playwright (referenciada no índice da memória). Nesta rodada foi publicada somente a memória (skill + este registro) — o piloto seguiu sem push e sem merge; a homologação final e o aceite humano seguem abertos.

## 14/12/2026 — Provas refeitas no Debian e falhas triadas; suíte conjunta 7/7

Branch local `retomada/saneamento-p1-p3` no piloto em `5900389` (HEAD; sem push). O falso positivo do teste de exclusão (`waitFor()` sem valor) foi eliminado: **três provas independentes** — conclusão (pasta privada sintética à Lixeira XDG descartável, origem esvaziada, `.trashinfo` conferido), recusa/dispensa (origem e registro pendente preservados; avisos ocultos só após dispensa/F5) e retomada (causa controlada removida → “Retomar exclusão” conclui). Novo chat criado pela UI a partir de uma aba; workspace, Parar em dois chats e Parar após Continuar seguem verdes: **Playwright 7/7 (3 execuções consecutivas)**. Matriz oficial **216/203/0/13**; suíte completa com perfil canônico (HOME/`AGENTE_WINDOW_TEST_HOME` + `NODE_OPTIONS=--require=platform/scripts/test-profile.cjs`, `AGENTE_WINDOW_VIDEO_PYTHON`=PyAV): **3079/3036/1/42** — única falha é `fatia07 DEBT-06`, com causa raiz (Explorer adotado só após re-render aleatório; painel fica “Nenhuma pasta aberta.”); produto não alterado. As 6 falhas determinísticas foram triadas: rotas ×5 (testes esperavam cartão Manual que nunca era aprovado; concessão explícita de Permitir tudo; 139/139), metadadosPlano (mp4 exige decodificador local; verde com a variável, 19/19), e2eAssertionContract 7/7. Bundle Git verificado em `/home/user/agente_window-retomada-saneamento-p1-p3-20261214.bundle` (ref agent→`5900389`). **Windows/Lixeira nativa e `verificar.ps1` seguem com o Codex/proprietário; Linux verde não é aceite; o aceite humano segue em aberto.** Detalhes: canônicos 03/08/09 do piloto.

## 14/12/2026 — Bloqueios de homologação em validação

A tentativa humana no Windows registrou falta de **Novo chat**, aviso de conversa não salva e exclusão pendente após recusa da Lixeira. O produto na branch `retomada/saneamento-p1-p3`, a partir de `9a4f89c`, contém as mudanças e testes locais do executor. O relatório de 203 aprovações menciona também um timeout e carece da saída do verificador nesse SHA. A bateria anteriormente comprovada é a de `4aa0c6d`. A causa do conflito original segue desconhecida.

**Próxima ação da Arena no Debian.** Corrigir o teste Playwright que trata o retorno sem valor de `waitFor()` como ausência de aviso. Exercitar separadamente recusa, dispensa com dados preservados, retomada após remover a causa controlada e conclusão com prova da pasta. Validar Novo chat criado pela interface e as regressões do piloto. Devolver commits locais, SHA, logs e roteiro de reprodução para revisão.

**Etapa Windows.** O Codex confere os commits devolvidos e executa a Lixeira nativa e `verificar.ps1` com PowerShell 7 e árvore limpa. Em seguida, o proprietário retoma a homologação. Os problemas no perfil real permanecem preservados. O [canônico 09 da retomada](https://github.com/GuilhermeFerreira42/agente_window/blob/retomada/saneamento-p1-p3/docs/09%20-%20TESTES%20E%20AMBIENTE.md) contém os critérios.
## 13/12/2026 — Pré-homologação em Debian — `4d6ec23`/`7d631c9` (artefatos)

**Não é aceite humano.** No checkout do piloto `/home/user/agente_window-piloto` (branch local `retomada/saneamento-p1-p3`), HEAD `7d631c9` (`4d6ec23` docs + refinamento). O app é o de `84eb607`/`4aa0c6d`; `ba22b9e` só corrige o spec e2e (abre Nova sessão) e os commits posteriores só docs.

**Resultados (Debian, sem PowerShell 7):** build/typecheck/`build:fs-server` aprovados em `ba22b9e`; matriz 15 suítes **202/0/13** (total 215); os três cenários Playwright de produção (Parar em dois chats com F5, workspace/Explorer/tema/503/409, Parar após Continuar) **passaram juntos** — `ba22b9e` 19.2s, reconfirmados em `4d6ec23` (19.3s, log preservado em `platform/.cache/piloto/arena-final-20261213/playwright-trio-4d6ec23.log`); perfil descartável comprovado por HMAC; preview de loopback 5231/5300 encerrado e removido. Detalhes, comandos e evidências: canônicos [08](https://github.com/GuilhermeFerreira42/agente_window/blob/retomada/saneamento-p1-p3/docs/08%20-%20HOMOLOGACAO.md) e [09](https://github.com/GuilhermeFerreira42/agente_window/blob/retomada/saneamento-p1-p3/docs/09%20-%20TESTES%20E%20AMBIENTE.md) do piloto.

**Vídeo (fora do Git):** `/home/user/pre-homologacao-piloto-2026-12-13/homologacao-piloto-p1-p3-r1.mp4` — h264/yuv420p 1400×900, **54,52 s**, 2,5 MB, DECODE_OK. Capítulos: 01 preferências/envio/regeneração/anexo/exclusão 00:00:00–00:00:28; 02 Parar em dois chats 00:00:28–00:00:38; 03 Explorer/tema/503/409 00:00:38–00:00:50; 04 Parar após Continuar 00:00:50–00:00:55. Auxiliares: `clips/`, `screenshots-final/`, `concat.txt`, `ffmpeg-merge.log`.

**Pendências:** aceite humano no Windows — `pwsh -NoProfile -File ./verificar.ps1` na raiz do produto (bateria Windows já aprovada em `4aa0c6d4825e227000f23f806c73d2739a6586eb`, 202/0/13, evidência na sessão Windows) + roteiro humano de quatro passos (ver 08). Merge e MM-I/MM-O seguem fora. Sem push nesta linha.

## 13/12/2026 — Piloto pronto para homologação no Windows

**Revisão validada.** A base é `arena@1fd9662`. O candidato `4aa0c6d` está no checkout local `agente_window-piloto`, branch `retomada/saneamento-p1-p3`. O verificador Windows retornou 0 com árvore limpa. Typecheck e build passaram. Nas 15 suítes, 202 testes passaram, zero falharam e os 13 skips históricos foram preservados.

**Preview de produção.** Parar em dois chats e Parar após Continuar passaram na rodada conjunta. Workspace, Explorer e tema passaram em execução isolada, incluindo recuperação após 503, reconfirmação da mesma raiz com HTTP 200 e recusa de troca de contexto com HTTP 409. Na rodada conjunta, esse cenário expirou esperando Nova sessão porque o app abriu o chat do teste anterior. Antes do merge, abrir Nova sessão explicitamente no teste e repetir os três cenários juntos.

**Próxima ação.** O proprietário pode homologar `4aa0c6d` no Windows. No checkout local do produto, consulte `docs/08 - HOMOLOGACAO.md` para o roteiro e `docs/09 - TESTES E AMBIENTE.md` para os comandos e as evidências locais. O aceite humano do piloto está em aberto. O aceite de `arena@51e0d8b` vale para T1–T12. MM-I e MM-O seguem fora do escopo.

## 12/12/2026 — Retomada do piloto de saneamento em outra máquina

**Entrega reprovada na auditoria.** A base é `arena@1fd9662`. A branch `retomada/saneamento-p1-p3` contém o candidato `d739b5a` e as provas de regressão em `3c7dc65`. O ponto de retomada com a missão e os canônicos é [57d6338](https://github.com/GuilhermeFerreira42/agente_window/commit/57d6338108708e70a3dac39059b2ed82f0b09611). As alterações de R1, R3, R9 e R12 já existem no código. O [inventário de 11/12](../especificacoes/SANEAMENTO/R1-R15-DISPOSITION.md) é um registro histórico. O placar 113/113 do piloto original deixou de fora as falhas reproduzidas na auditoria.

**Próximo passo.** Use um novo diretório e execute os comandos abaixo. A missão e o verificador estão na raiz do produto. A memória fica em branch separada do mesmo repositório.

```powershell
git clone --branch retomada/saneamento-p1-p3 https://github.com/GuilhermeFerreira42/agente_window.git agente_window-piloto
Set-Location agente_window-piloto
```

Abra o OpenClaude nessa pasta e cole a linha de [GOAL.md](https://github.com/GuilhermeFerreira42/agente_window/blob/retomada/saneamento-p1-p3/GOAL.md). Corrigir preferências, comprovar histórico, proteger a continuação contra confirmações antigas e restaurar a exclusão por identidade. Os resultados constam no [canônico 09 da branch de retomada](https://github.com/GuilhermeFerreira42/agente_window/blob/retomada/saneamento-p1-p3/docs/09%20-%20TESTES%20E%20AMBIENTE.md). O aceite humano anterior não cobre este trabalho. MM-I e MM-O permanecem fora do escopo.

## Histórico do saneamento com aceite funcional

T1–T12 e os ajustes técnicos da Arena estão integrados na branch `arena`; a revisão de referência para o aceite humano é `arena@51e0d8b`. O [apêndice de progresso](../especificacoes/SANEAMENTO/CONTINUACAO.md#progresso-do-saneamento) preserva os checkpoints. No Windows, o build foi gerado e os 25 testes focados passaram. No preview de produção passaram troca de conversa com F5, arquivamento com mensagem e anexo, proteção de edição pendente nas abas e a Lixeira nativa.

## 10/12/2026 — Aceite funcional do saneamento (`arena@51e0d8b`)

**Guilherme confirmou o aceite funcional do saneamento após testar o Agente Window no Windows.** A revisão de referência é `arena@51e0d8b`: ela mantém a base `eee0cea` e remove o helper global de teste do `App.tsx`; a prova de edição pendente passou a abrir o arquivo pela interface normal, clicando na árvore do Explorer. A rodada Linux/Arena de 10/12/2026 passou 3/3 nos cenários Cancelar/ESC, Não Salvar e Salvar/Enter, sem provedor simulado; ela é evidência técnica complementar e não substitui o teste manual do proprietário. Vídeos e traces ficaram fora do Git. As evidências anteriores permanecem com os SHAs de cada rodada (`34749cf`, `cdcffec`, `8950294`, `eee0cea`, `3826f18`, `51e0d8b`); não foram reescritas. O registro canônico está em [08](https://github.com/GuilhermeFerreira42/agente_window/blob/arena/docs/08%20-%20HOMOLOGACAO.md).

A MM-I está pausada com aceite em aberto, em especial busca de vídeo sem horário e lote misto. A MM-O aguarda decisão posterior. Os registros abaixo preservam os retratos de cada rodada, inclusive quando as mudanças ainda estavam locais. Menções antigas a “aceite pendente” do saneamento são históricas; o aceite vigente está acima.

### Depois do saneamento — tempo de espera configurável por provedor

**Pendência registrada em 09/12/2026.** O proprietário quer poder aumentar o tempo de espera pela resposta inicial do provedor, que era de 60 segundos no modo Agente. Em 12/12, o código já usa 300 segundos para o primeiro byte desde `4240dfb`. A configuração por provedor continua pendente. Retomar depois do saneamento. O novo valor padrão, a faixa aceita e o local da configuração ficam para a especificação.

**Evidência.** Na interface, o `openai-compat / meu-pool` exibiu o timeout de 60 segundos e ofereceu Continuar. A porta 4000 respondeu à checagem de saúde e listou o modelo, mas duas sondas diretas de geração (texto curto e ferramenta sintética) atingiram o limite de 66 segundos da sonda, sem envio de arquivos do projeto. O log do LiteLLM recebido em seguida mostra o catálogo retornando HTTP 200 e a conexão de saída do proxy sendo encerrada durante a geração em streaming (`ServerDisconnectedError`/`httpx.ReadError`). O LiteLLM registrou três retentativas para `meu-pool` e ausência de fallback para outro grupo. O motivo do encerramento continua em investigação. A configuração dará margem para respostas lentas. Desconexão e retentativas do proxy precisam de diagnóstico próprio.

**Para retomar.** Partir de `platform/apps/workbench-v2/src/bairros/2-inteligencia/casas/agir/server/vizinho.ts` (`TIMEOUT_PRIMEIRO_BYTE_MS`, `primeiroByteMs`), verificar como persistir e aplicar a preferência por provedor e avaliar se o chat simples deve compartilhá-la. Distinguir a espera inicial da ociosidade no meio do streaming e do limite total. Testar com resposta controlada que chega depois de 60 segundos e dentro do valor configurado, com resposta que excede o novo prazo e com cancelamento pelo usuário. Conferir o comportamento de Continuar após expirar.

## 07/12/2026 — CRUD no Chat homologado pelo proprietário

No teste manual, o proprietário confirmou criação, leitura, edição e exclusão na pasta privada do Chat, além do funcionamento dos botões **Permitir** e **Negar**. A captura também registra o bloqueio esperado ao tentar criar um arquivo no Desktop a partir de um Chat sem projeto. O aceite cobre esse recorte.

**Pauta aberta para discussão posterior.** O proprietário quer discutir três mudanças no Chat sem projeto: um terminal interativo para digitar comandos, a execução de comandos pelo agente e a revisão da limitação de escrita à pasta privada, incluindo o caso de salvar um arquivo no Desktop. A discussão deve definir permissões e destinos autorizados. Os canônicos 06 e 08 registram a pauta e o alcance do aceite. A implementação destas mudanças futuras ainda não foi autorizada.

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

**Atualização de 07/12**: o proprietário homologou o CRUD no Chat sem pasta. A jornada da skill é uma tarefa separada.

---

## 05/12/2026 — Mapa detalhado validado no Playwright

## 05/12/2026 — Agir recupera conteúdo ausente na criação

O erro do print foi reproduzido com o Nemotron e o projeto real. A mudança da Casa Agir tenta obter somente `conteudo` em uma iteração, mantendo o caminho e as validações de escrita. O Playwright comprovou a recuperação controlada e a jornada compacta real de sete arquivos, com inventário, builder e HTML offline. No pedido detalhado, o provedor devolveu argumentos vazios mesmo após a tentativa de recuperação. O aceite humano está pendente. [Evidências, arquivos e placar](https://github.com/GuilhermeFerreira42/agente_window/blob/arena/docs/09%20-%20TESTES%20E%20AMBIENTE.md).

## 05/12/2026 — Retomada da skill com o código real e Nemotron

Com autorização do proprietário para o envio do código à NVIDIA pelo alias `meu-pool`, a jornada Playwright usou a pasta do print e a skill instalada. A tentativa ampla chegou ao teto de 25 passos antes da gravação. Um pedido delimitado a Agir gravou os dois arquivos e revelou uma falha de codificação do Python em CP1252 após a gravação. A saída do builder e do verificador passou a usar UTF-8. Na reexecução pela interface, o Nemotron leu quatro arquivos reais de Layout, Agir, Sessões e Terminal, gravou o inventário com `conteudo` e executou o builder com sucesso. A verificação do HTML passou 12/12 e o Playwright validou suas interações offline. Os arquivos estão em `saida-mapa/verificado` no workspace do print. Próximo passo é o teste e aceite do proprietário. Um mapa exaustivo permanece em aberto. [Evidências e limitações](https://github.com/GuilhermeFerreira42/agente_window/blob/arena/docs/09%20-%20TESTES%20E%20AMBIENTE.md).

## 05/12/2026 — Prova da skill bloqueada por rota externa

O provedor na porta 4000 é LiteLLM e mapeia `meu-pool` para `openai/nvidia/nemotron-3-ultra-550b-a55b` em uma API externa. As sondas desta investigação não transmitiram código do projeto; a jornada completa não foi repetida. A rodada anterior com contexto do workspace já havia enviado dados pelo proxy e não pode ser revogada. O inventário, o mapa e os testes 2D/3D continuam pendentes; nenhuma correção de código foi comprovada. Repetir somente com uma rota local/privada. Evidência sanitizada e detalhes no documento canônico `09`.

Um teste sintético adicional confirmou que `criar` anuncia `conteudo` como obrigatório, preserva a resposta incompleta do provedor até o executor e recusa sem gravar. A chamada seguinte recebe o erro; isso descarta perda do produto nesse caso, mas não explica a omissão do Nemotron em pedidos maiores. A regressão passou; cinco testes de rota falharam por depender de `/bin/sh` no Windows. Não houve correção de produção nem prova com o projeto real.

## 05/12/2026 — Skill de mapa arquitetural: prova técnica bloqueada

No checkout `arena` em `c82127b`, a skill ficou ativa e a jornada pela interface chegou à chamada de criação do inventário. O tráfego foi para `meu-pool` na porta 4000; a interface anunciou Nemotron Ultra como destino, sem identidade verificável por resposta. As chamadas omitiram `conteudo` e a validação do produto recusou a escrita. Não foram gerados `inventario.json` ou `mapa.html`, então árvore, busca e painel de detalhes não foram testados. Nenhuma correção de código foi comprovada ou aplicada. O resultado detalhado e as evidências sanitizadas estão no documento canônico `09`; a validação humana permanece pendente.

## 05/12/2026 — Catálogo corrigido e pronto para teste humano

O commit `c82127b` foi publicado e confirmado em `origin/arena`. A correção conserva alterações feitas em outra conversa ao arquivar e impede que uma conversa removida reapareça ao criar outra ou ao chegar uma recarga atrasada. Os três specs de sessão e layout comprovam o perfil do servidor antes de cadastrar as fixtures. No Windows, passaram o build de produção, 56 testes dirigidos, 14 cenários de integração do App e os 15 cenários de Playwright. O perfil divergente foi recusado com zero sessões gravadas.

Próximo passo é a homologação humana no Windows. A suíte ampla e o aceite humano seguem pendentes. MM-I permanece pausada. [Roteiro de homologação](https://github.com/GuilhermeFerreira42/agente_window/blob/arena/docs/08%20-%20HOMOLOGACAO.md) · [Documentação de testes](https://github.com/GuilhermeFerreira42/agente_window/blob/arena/docs/09%20-%20TESTES%20E%20AMBIENTE.md) · [Prova de recusa](../../.cache/saneamento-review-20261205-codex-3715841/prova-perfil-divergente.json)

## 05/12/2026 — Correção da revisão técnica 2

Branch `arena`, checkout atual. Corrigido P0: seed Playwright sem GET/DELETE de sessões, perfil temporário obrigatório e projetos sintéticos separados. Corrigido P1: URL Git por contexto, projeção única na hidratação e Parar vinculado à origem session/chat com limpeza exata. `/api/ports` agora responde 200 no preview. Validação: Playwright 15/15 em 5311; Vitest focado 50/50; build e typecheck verdes. Evidência: `.cache/saneamento-review-20261205-revisao-2/provas-corrigido.log`. Homologação Windows/Nemotron continua pendente.

## 05/12/2026 — Saneamento em reteste ampliado

Branch `saneamento-arquitetural-2026-12-04`, HEAD local `a165e8d`, base compatível `6adc907/a165e8d`. Verificado: 15/15 Playwright em perfil descartável porta 5299; 61/61 testes focados; build de produção e typecheck verdes. A recarga parcial, o Git por contexto, a parada por chat e as transições de sessão estão cobertos. Lint focal verde nos arquivos corrigidos; lint integral do App mostra 18 erros antigos de no-unused-vars e dois warnings. Vitest completo: 2798 passaram, 56 falharam, 81 skipped em 275 arquivos, com falhas principalmente Windows/POSIX, shell `/bin/sh`, URI file:, fronteiras Lego e DEV/legados. Pendente: Windows real/Nemotron, homologação humana e revisão final do diff pelo Codex. Commit `dd58b2b` publicado na branch `saneamento-arquitetural-2026-12-04`; merge, homologação humana e MM-O seguem pendentes.

## 04/12/2026 — Saneamento técnico concluído em parte; revisão aberta

Branch `saneamento-arquitetural-2026-12-04`, HEAD `a165e8d`, base compatível `6adc907/a165e8d`. Faltantes preservados: `sessionRecovery.test.ts` e `useSessionCoordinator.ts`.

Feito: hidratação parcial preserva A e o chat ativo; `pararExecucoes` aceita `chatId` e deixa outro chat concluir; o Git privado não faz chamadas nem simula commit/init; a landing pode montar Git da pasta escolhida; mutações Git sem contexto rejeitam com `git_unavailable`. Build de produção e typecheck passaram. Lint focal passou nos arquivos novos/corretados; o App ainda contém 18 erros antigos de símbolos não usados. Vitest completo terminou com 2796 verdes, 55 falhas e 81 skips; a suíte focada do saneamento passou 30/30. Playwright em perfil descartável na porta 5199 não criou seed de `.session-row`, portanto 15 cenários ficaram inconclusivos no `beforeEach`, não verdes. Evidência: [log Playwright](../../../.cache/saneamento-review-20261204/playwright-20261204.log) e [matriz anterior](../../../.cache/saneamento-review-20261204/matrix.txt).

Pendente: concluir seed/fixtures dos seis cenários legados, revisar falhas do Vitest amplo, validar desarquivamento com anexo após F5, edição pendente, abas e terminal, rodar Windows real/Nemotron e homologar. Não fazer commit, push, merge ou iniciar MM-O sem autorização.

## 04/12/2026 — Saneamento com especificação pronta para entrega

A cópia portátil para o executor está em [Especificação do saneamento](../especificacoes/SANEAMENTO/ESPECIFICACAO.md). O texto corresponde à especificação do documento canônico 06. Serve para Arena ou Nemotron e inclui os quatro recortes, os testes por etapa, as regras de parada e o relatório para revisão do Codex. Execução, prova Windows e homologação humana pendentes. MM-I continua pausada. Voz e multiagente terão discussão própria. O próximo passo é o proprietário encaminhar a especificação a um executor.

## 04/12/2026 — MM-I pausada e saneamento arquitetural priorizado

O proprietário pausou a MM-I com homologação e aceite em aberto. Na rodada Windows/Nemotron 4001 do checkpoint `79123bf`, JPEG, PNG e MP3 por caminho passaram. A primeira leitura do MP4 grande com **Permitir tudo** passou, assim como o recorte após F5 e a releitura sintética após reiniciar. A busca natural sem horário e o envio dos quatro anexos no mesmo turno reprovaram. A busca explícita de cena/fala funcionou. Evidências e ressalvas nos documentos canônicos `03`, `09` e no roteiro Windows.

A próxima prioridade é discutir e especificar o **Saneamento Arquitetural do Condomínio Modular**, antes da MM-O. A proposta é uma frente de roadmap com entregas independentes: lista e seleção de sessões, operações de sessão, layout e separação de conversa/execução. Começar pela seleção e restauração no F5, preservando os contratos e o histórico existentes. Cada entrega terá validação no Windows e reversão própria. Subagentes e voz são trabalhos futuros com escopo próprio. A aprovação do plano, o aceite da MM-I e a autorização da MM-O são decisões do proprietário.

## 03/12/2026 — MM-I, rodada real de `405d900` com a pasta A

Build em Windows e leitura de JPEG, PNG e MP3 com o Nemotron da porta 4001 passaram. O MP3 foi validado por caminho e por anexo, com transcrição local. O MP4 abriu na primeira mensagem com Permitir tudo sem solicitar cartão. Depois de F5 e após reinício, o agente retomou o vídeo sem novo caminho e enviou o quadro em 12:13. Em uma resposta o modelo escreveu 73 s ao lado do horário correto, embora o cartão mostrasse 733 s.

O caso sem horário segue aberto. O agente descreveu a aparência pelo panorama do vídeo real. Quando o detalhe ficou fora do panorama de um vídeo sintético, ele não inspecionou outro trecho e informou cor e horários incorretos. O aceite da MM-I segue com o proprietário. A MM-O aguarda autorização. Evidências e resultados no documento canônico 09.

## 03/12/2026 — MM-I, pendência de Permitir tudo no primeiro envio

O proprietário relata que selecionou **Permitir tudo** na tela inicial, abriu uma conversa em modo Agente e pediu a descrição do apresentador de um MP4 da pasta. Mesmo assim, surgiram pedidos de aprovação. Ele relata que não negou o acesso e suspeita que o cartão tenha expirado.

Na captura da conversa, o seletor exibe **Permitir tudo** e o destino é **`meu-pool-4001`**. A listagem da pasta terminou, mas duas chamadas de **Ler arquivo** foram bloqueadas com “A sessão, pasta ou permissão mudou; nenhuma ação foi executada”. A outra captura mostra a tela inicial exibindo **Permissões manuais**. As capturas deixam em aberto se a escolha se perdeu na criação da sessão, se houve divergência entre a permissão exibida e a efetiva, ou se o cartão expirou. Tratar como pendência de homologação.

Na retomada, reproduzir no Windows com uma sessão descartável. Selecionar **Permitir tudo** na tela inicial, enviar a primeira tarefa de leitura de mídia dentro da pasta e conferir a permissão efetiva no servidor antes da leitura e do envio. Validar a diferença entre expiração, mudança de contexto e negativa explícita, com o estado correto no cartão e no resultado do turno.

**Reteste do proprietário às 14:51.** Depois de uma tentativa interrompida, o pedido explícito de análise em **12 min 13 s** funcionou com **`meu-pool-4001`**. O cartão de leitura registrou inspeção direcionada e quadro em **733,000 s**. A resposta descreveu a cabeça careca, a barba, o moletom escuro e o rosto em estilo geométrico, com o envio confirmado no recibo. Esse teste confirma o recorte com horário explícito. A persistência de **Permitir tudo** no primeiro envio e a escolha autônoma de um trecho quando o usuário não informa o horário seguem em aberto.

## 03/12/2026 — MM-I, releitura do vídeo no segundo turno

O Agente Window resolveu a referência do MP4 no contexto da conversa e reabriu o arquivo sob as permissões atuais. O quadro foi extraído no instante solicitado, mantendo a proporção, e enviado como PNG na rota multimodal já comprovada. A prova em Windows e produção com o LiteLLM real da porta 4001 reconheceu a cena vermelha perto de 1:13 sem repetir o caminho, inclusive após reinício do servidor.

A grade panorâmica tem nove quadros e horários. A leitura direcionada de PDF recebe páginas. O aceite final da MM-I é do proprietário. A MM-O fica para depois do aceite e de autorização expressa. Veja a rodada de dois turnos e as evidências nos canônicos.

## 03/12/2026 — MM-I, validação técnica com Nemotron e Lixeira

O proprietário viu uma execução parada havia quinze minutos com uma aprovação expirada. A rota passou a finalizar a espera se o contexto mudar ou o cartão ficar sem decisão por dois minutos. O teste cobriu expiração, troca de permissão e rejeição de decisão tardia. Aguardar homologação humana da MM-I antes de iniciar MM-O.

Checkpoint local do Agente Window: `2c0f783`, na branch `0f2e5de2-agente-window`. A rodada final passou quatro testes dirigidos da rota e três jornadas Playwright de leitura de vídeo por caminho.

O teste do proprietário mostrou que a análise de arquivos do projeto continuava exigindo cartões em **Permitir tudo**. A correção aplica a permissão vigente aos arquivos da pasta, conserva as confirmações manuais e distingue bloqueio técnico de recusa explícita. O MP4 informado tinha 121,9 MiB, H.264 e AAC. A preparação local recuperou três quadros e três intervalos de áudio. O fluxo por caminho agora reaproveita a análise por amostragem entre 64 e 384 MiB.

Os avisos de exclusão ficam recolhidos. Se a pasta já foi movida e a confirmação se perdeu, **Verificar exclusão** procura a mesma pasta na Lixeira da conta ativa do Windows. A busca foi validada com pasta descartável. As pendências reais seguem fora dos ensaios. O passo 6 do roteiro cobre o comportamento.

O Windows com Playwright e LiteLLM real passou no lote sintético de PNG, MP3, MP4 de 300 MiB e arquivo sem rota. O modelo identificou imagem, fala do MP3, três cenas e fala amostrada do vídeo. O recibo persistiu após F5 e o download preservou o SHA-256. A Lixeira nativa passou para um Chat descartável com Explorer ativo. A quota padrão é 256 MiB. O teste de 300 MiB usou quota maior em perfil isolado.

O proprietário faz o aceite pelo roteiro do Windows. A cobertura de vídeo longo por caminho, o envio nativo de arquivos grandes e a reconciliação de exclusões antigas sem evidência suficiente seguem em aberto. A MM-O aguarda o aceite. Retomar a decisão sobre pop-ups quando houver pedido de mudança de fatia.

[Roteiro de homologação](https://github.com/GuilhermeFerreira42/agente_window/blob/arena/docs/VALIDACAO_MM-I_WINDOWS.md) · [Evidências](https://github.com/GuilhermeFerreira42/agente_window/blob/arena/docs/09%20-%20TESTES%20E%20AMBIENTE.md)

## 02/12/2026 — MM-I reaberta após o teste do proprietário

A Lixeira nativa do Windows moveu uma conversa descartável com o Explorer aberto após a correção. No mesmo Chat de teste, em turnos separados, o LiteLLM real com Nemotron reconheceu PNG, MP3 transcrito localmente e um quadro de MP4 de 42,7 MiB. O armazenamento de 300 MiB foi comprovado com política temporária. O vídeo longo, a interpretação da faixa sonora e a jornada mista completa continuam pendentes. As pendências antigas de exclusão seguem sem retomada. O pedido sobre pop-ups fica para a conversa sobre mudança de fatia.

[Estado canônico](https://github.com/GuilhermeFerreira42/agente_window/blob/arena/docs/03%20-%20ESTADO%20ATUAL.md) · [Evidências e limites](https://github.com/GuilhermeFerreira42/agente_window/blob/arena/docs/09%20-%20TESTES%20E%20AMBIENTE.md)

O ensaio separado de vídeo por trechos usou um MP4 sintético de dois minutos e 300 MiB. O Nemotron reconheceu dois quadros com horário e a fala transcrita localmente. Fica pendente ligar esse processamento ao fluxo normal do Agente Window e validar seus limites.

## 02/12/2026 — Permitir tudo no Chat

O commit local `4be1ddc` habilita **Permitir tudo** no Chat sem projeto, desde a tela inicial e em conversas abertas. O nível vale para a conversa confirmada. Em Agente, dispensa o cartão para leitura textual de um caminho externo explicitamente indicado. As autorizações da MM-I para mídia e anexos continuam individuais. Voltar a Manual revoga a seleção. A jornada Playwright J4 verificou ativação, primeiro envio e revogação. [Roteiro atualizado](https://github.com/GuilhermeFerreira42/agente_window/blob/arena/docs/VALIDACAO_MM-I_WINDOWS.md)

## 02/12/2026 — MM-I pronta para a rodada de homologação

A branch local `0f2e5de2-agente-window` contém `9e9ccff` (código e testes) e `52b97ae` (documentação), acima de `776eb97`, publicado no PR #1. Passaram 52 jornadas Playwright no Windows, 335 testes focados, typecheck, build e lint dirigido. A suíte ampla ainda tem 12 falhas reproduzidas na base. [Evidências canônicas](https://github.com/GuilhermeFerreira42/agente_window/blob/arena/docs/09%20-%20TESTES%20E%20AMBIENTE.md)

A ferramenta pede autorização antes de abrir uma fonte e confirma em seguida o que processar ou enviar. O MP4 por caminho funciona em Chat e projeto. Quando usa visão, envia um quadro próximo à metade, com o original local e recibo persistente. Uma exclusão incerta só pode fechar com evidência de identidade no destino e origem ausente. As duas pendências reais ficam por verificar separadamente.

A próxima ação é a homologação do proprietário com LiteLLM real e dados descartáveis. A MM-O aguarda o aceite. Retomar a preferência de pop-ups informativos quando houver pedido de mudança de fatia. [Roteiro único para Windows](https://github.com/GuilhermeFerreira42/agente_window/blob/arena/docs/VALIDACAO_MM-I_WINDOWS.md)

## 01/12/2026 — Retorno da MM-I para a Arena

O proprietário encontrou JPEG que fica salvo mas não chega ao modelo, além de duas exclusões pendentes. O JPEG falha também quando indicado por caminho. As duas árvores privadas ainda existem com a identidade registrada. A causa específica da falha da Lixeira não foi capturada. O diagnóstico e o plano integrado estão no topo de 03, 06 e 09 do repositório. A próxima homologação ocorre após a Arena entregar os três cenários. A MM-O continua pendente de aceite.

## Retomada vigente — MM-I pronta para homologação, 30/11/2026

## 01/12/2026 — MM-I, envio simples e arquivos pelo Explorer

O fluxo local da branch publica os originais, envia mídia compatível no mesmo clique e deixa o arquivo salvo com aviso no cartão quando a rota não estiver disponível. O modo Agente passou a ler na pasta privada do chat ou por caminho explícito. As transmissões por ferramenta mantêm uma autorização individual. PNG, WAV e MP4 anexados foram reconhecidos com LiteLLM real no Windows. Consulte os documentos 03 e 09 e o roteiro Windows do repositório para a validação pelo proprietário. A MM-O aguarda o aceite. Retomar a preferência dos pop-ups informativos quando houver pedido para avançar de fatia.


**Ponto de partida.** Checkout local `agente_window`, branch `0f2e5de2-agente-window`, base publicada `29c2b09` no PR #1. O código, os testes e os canônicos desta rodada estão na árvore de trabalho, incluindo o arquivo novo `dadosSondaNemotron.ts`. Preserve essa árvore ao retomar. [Estado canônico](https://github.com/GuilhermeFerreira42/agente_window/blob/arena/docs/03%20-%20ESTADO%20ATUAL.md)

**Resultado.** No Agente Window de produção, em perfil descartável no Windows, o Nemotron Omni via LiteLLM passou **3/3** jornadas reais com PNG, WAV e MP4 H.264. O modelo identificou o conteúdo e os recibos sobreviveram a F5. Os downloads coincidiram com os originais. O perfil textual bloqueou os três formatos na prévia. Os resultados valem para os arquivos e a rota ensaiados. Os tetos locais continuam identificados no diálogo. [Evidências e ressalvas](https://github.com/GuilhermeFerreira42/agente_window/blob/arena/docs/09%20-%20TESTES%20E%20AMBIENTE.md)

**Decisão vigente.** Usar capacidades declaradas pela rota quando disponíveis e configuração manual quando faltar informação. Bloquear envio incompatível ou desconhecido, avisar no chat e preservar o arquivo no Explorer. Transcrição, texto de PDF e quadro de vídeo ficam disponíveis sob demanda. [Escopo vigente](https://github.com/GuilhermeFerreira42/agente_window/blob/arena/docs/06%20-%20PROXIMAS%20FASES%20E%20DIVIDAS.md#mm-i--escopo-vigente-para-a-arena)

**Próxima ação.** O proprietário faz uma rodada de homologação no Windows. Após o aceite, retomar a investigação de saneamento arquitetural antes de nova implementação. Ao discutir avanço de fatia, lembrar que a configuração dos pop-ups informativos de anexos ficou adiada. As melhorias de ditado estão nas notas históricas. [Roteiro de homologação](https://github.com/GuilhermeFerreira42/agente_window/blob/arena/docs/VALIDACAO_MM-I_WINDOWS.md)

## Pauta reservada — Discussão Estratégica Pós-MM-O

Após a conclusão e homologação humana da MM-O, recuperar a [pauta integral de Orquestração de Agentes, Voz Conversacional e Síntese de Voz](../DISCUSSAO_ESTRATEGICA_POS_MM_O.md). A expressão **“retomar a discussão estratégica pós-MM-O”** aponta para esse registro. Ele detalha a discussão reservada do roadmap vigente. A pesquisa e a especificação aguardam decisão do proprietário. Conferir o estado das pendências de ditado e multimodalidade na retomada.

## Atividade futura — Saneamento Arquitetural do Condomínio Modular

Registrada em 27/11/2026 no planejamento canônico `agente_window/docs/06 - PROXIMAS FASES E DIVIDAS.md`. Após a homologação humana da MM-I e antes de novas implementações, o Codex audita as fronteiras, o acoplamento, o Síndico e a Prefeitura, revalida o mapa e o inventário pelo commit homologado e propõe governança contínua e uma refatoração incremental. O texto canônico registra as fontes, a inconsistência Explorer → Domínio a verificar, as referências e os critérios da entrega. A investigação aguarda a homologação. A Arena poderá executar o plano após aprovação humana.

## Revisão arquitetural da MM-I — fluxo do VS Code adotado

**Base publicada em 27/11/2026.** Pull conferido. O remoto da branch `0f2e5de2-agente-window` avançou de `cc5ecc6` para `5a91797` e a árvore ficou limpa. A publicação inclui a validação Windows, as correções do Explorer, o ditado Navegador/Parakeet Ultra e os registros canônicos. Os pesos ficam fora do Git. Na rodada de publicação, typecheck e 58 testes focados passaram, com 3 pulados. A SPEC externa aponta para essa base e será encaminhada pelo proprietário. O registro da pausa abaixo descreve o estado anterior à publicação.

O proprietário aprovou adotar o fluxo de anexos do Agents Window do VS Code. A [SPEC atualizada](../especificacoes/MM-I/SPEC_ROTEAMENTO_MULTIMODAL.md) distingue a referência ao arquivo de seus bytes ou derivados, usa o cartão de anexo para mostrar a previsão conforme o modelo e registra o resultado efetivo no histórico. A prova de capacidade continua vinculada à rota real do Agente Window. A especificação aguarda encaminhamento à Arena.

O parecer de 26/11 foi incorporado à SPEC. Ela agora prevê limites por perfil de rota, reuso de autorizações válidas, composição futura de áudio e quadros, modelos auxiliares locais e remotos no contrato e validade inicial de 30 minutos para as provas. A primeira entrega mantém o quadro único e os processadores existentes.

O Codex investigou o Agente Window e as referências e preparou a SPEC com tarefas, critérios e testes para a Arena. A solução prioriza o original quando a rota efetiva for comprovada por modalidade e reaproveita Whisper, extração de texto e quadro de vídeo como alternativas identificadas. A correção visual e a duplicação do ditado continuam registradas abaixo. A homologação da MM-I permanece pendente.

## Histórico — pausa na MM-I após teste manual do ditado, 26/11/2026

**Retomar no checkout local `agente_window`.** Branch `0f2e5de2-agente-window`, HEAD `756f230` acima do remoto observado `cc5ecc6`. O commit local contém a validação Windows, a correção de movimentação do Explorer e ajustes de fronteira. A implementação do ditado está na árvore de trabalho, com arquivos novos ainda não rastreados. A Arena em outro workspace precisa receber esse código antes de corrigir o ditado. Esta rodada de pausa só atualizou documentação e memória. Usar canônicos `03` (estado), `06` (escopo e próximos ajustes), `07` (histórico), `09` (evidências) e `VALIDACAO_MM-I_WINDOWS.md`.

**Acordos sobre áudio.** O DeepSeek Harness da referência separa ditado (SenseVoice local produz texto editável) de arquivo anexado (referência disponível para o agente). O Handy serviu de referência para Parakeet Ultra. O Agente Window oferece **Navegador** e **Parakeet Ultra (local)** em Configurações → Geral. A preferência vale para o microfone dentro de uma conversa. O Parakeet roda em CPU, com até 30 s por gravação. O primeiro uso baixa cerca de 706 MiB, verifica tamanho e SHA-256 e guarda os pesos no cache local, fora do Git. O texto vai ao rascunho e aguarda envio. Áudio anexado continua no fluxo sob demanda com Whisper. Empacotar o Python para o fluxo de anexos ficou pendente a pedido do proprietário.

**Resultado e pendências.** O teste técnico no Windows passou com Parakeet real, cache vazio e fala sintética. O proprietário confirmou que o Parakeet transcreveu bem, mas viu frases e palavras repetidas no reconhecimento real do navegador. A automação anterior simulava um único resultado. O tratamento atual acrescenta `results[0][0].transcript` a cada evento. Resultados parciais ou reenviados são hipótese a reproduzir, não diagnóstico fechado.

**Próximo passo quando o proprietário retomar.** Pedir à Arena, após receber a base local, que corrija a duplicação no navegador e acrescente feedback no compositor para os dois modos. Durante gravação, indicar microfone ativo com animação e ações Parar/Cancelar. Durante transcrição, mostrar estado animado distinto. Validar o navegador real no Windows, resultados sucessivos, preservação de repetições intencionais, cancelamento, rascunho editável e regressão do Parakeet. O ditado da tela inicial está desabilitado e sua inclusão ainda depende de decisão explícita. A conversa chegou só ao alinhamento. Aguardar autorização antes de editar código ou acionar a Arena.

**Aceite da fatia.** O teste manual bem-sucedido do Parakeet vale para o ditado local. A MM-I inteira permanece aberta. A resposta final ao WAV no LiteLLM ainda depende de reteste com um destino disponível, após HTTP 404 do Gemini 2.5 Flash em duas execuções. MM-O aguarda o aceite. O lembrete do pop-up de anexos abaixo continua aplicável na próxima transição de fatia.

## Lembrete para a próxima transição de fatia — 25/11/2026

Quando o proprietário pedir para avançar a qualquer outra fatia, lembrar que o pop-up informativo de anexos foi adiado. Nessa transição, confirmar em qual fatia futura tratar o aviso, mantendo as confirmações necessárias para enviar conteúdo ao provedor.

O proprietário confirmou que quer concluir e testar a MM-I inteira antes de avançar. A entrega inclui a correção do Explorer, a análise de áudio e vídeo e as regressões de imagens, ZIP, texto e PDF. O fallback de indisponibilidade continua para destinos incompatíveis, mas não conta como validação da análise. A Arena valida no próprio ambiente e publica a entrega integrada. Segue uma única rodada no Windows, antes da MM-O.

## Estado vigente — pacote C-3b pronto para a Arena, 19/11/2026

Proprietário autorizou preparar autonomamente o pacote de execução da C-3b, sem implementar. Pasta `especificacoes/C-3b/`, entrada `00_LEIA_PRIMEIRO.md`, ZIP `especificacoes/C-3b_PACOTE_ARENA_2026-11-19.zip`. Base 069dc3f; código e canônicos intactos, árvore limpa. C-3a já homologada.

Escopo: apresentação passiva imagem/áudio/vídeo/arquivo, partes MM-0 persistidas/ordenadas e mídia somente, rota de mídia com ranges/HEAD escopados, porta interna de saídas gerenciadas testada por produtor local injetado sem codec/API de IA, reabertura/lifecycle/recovery. Mesma infraestrutura C-3a; sem segundo store/App monolítico, MM-I/MM-O/U-1 não iniciadas.

Pacote inclui 12 requisitos, 32 critérios em 8 suítes novas propostas, 12 jornadas Playwright e 22 regressões existentes, plano/runner Node compartilhado com wrappers Debian/Windows, runner E2E, roteiro/entrega, mockup estático e fontes primárias/referências históricas curadas. Sintaxe Node/PowerShell/Bash verificada; recusa de implementação/spec ausentes confirmada com exit 1 esperado, sem perfil criado. Integridade do manifesto/ZIP/links e UTF-8 conferida. Nenhum teste futuro da implementação rodado nem aceite atribuído. Próximo passo: proprietário entrega pacote e autoriza Arena a implementar somente C-3b; parar para homologação.

## Roadmap consolidado publicado — 19/11/2026

Commit 069dc3f enviado e remoto conferido na branch 0f2e5de2-agente-window, árvore limpa. A atualização documental concorrente da Arena 330960d foi preservada; somente nosso commit local ainda não publicado foi reaplicado sobre ela, sem force push nem merge na base. Tabela integral no topo de 06, entrada em 01, ponto atual em 03, nota em 05 e histórico em 07. Código e 08 intactos nesta rodada, sem testes de implementação (só documentação). C-3b não iniciada. Registros de publicação pendente abaixo são históricos.

## Estado vigente — sequência canônica portátil consolidada, 19/11/2026

Proprietário pediu esclarecer todas as microfatias antes da Fatia 16 e autorizou push após atualização. Consolidada tabela vigente no topo do canônico 06 (objetivos/estados/dependências de P-A até E1–E6 e retomada da 16); 01 deixa de anunciar C-1 como próxima e aponta para a tabela; 03 separa atual/histórico; 05 registra consolidação sem nova decisão de produto; 07 registra mudança. C-3a homologada; C-3b por especificar, não iniciada. P-B/C-2 com conclusão técnica e aceite humano próprio não localizado; não inventado. MM-I/MM-O progressivas e discussão reservada preservadas. Nenhum código/teste alterado. Verificar diff/links e publicar apenas os cinco canônicos desta rodada na branch atual. Registros abaixo históricos.

## Publicação do aceite C-3a — 19/11/2026

Registro de homologação comitado e enviado a pedido do proprietário: cc7a6b4 na branch 0f2e5de2-agente-window. Sem merge ou início da C-3b. Pacote executável C-3b ainda não preparado; existe apenas alinhamento em especificacoes/C-3a/08_FRONTEIRA_C3B.md. Próxima preparação depende de instrução do proprietário. Registro anterior de alterações locais abaixo é histórico.

## Estado vigente — C-3a homologada pelo proprietário, 19/11/2026

Proprietário declarou pull e homologação do processo após reentrega de usabilidade da Arena. HEAD local a49cc6c, após 693051a, mesma branch; árvore limpa antes do registro. Dois ajustes conferidos no código: nome original no projeto (sufixo em colisão) e checkbox de cópia na landing. Nenhum código alterado ou teste reexecutado nesta rodada. Canonicais 03/06/07/08/09 atualizados com aceite e proveniência, sem commit/push/merge. C-3b não iniciada nem autorizada automaticamente.

Separar evidências: revisão Windows anterior verificada em 8af269e; usabilidade atual com gates Debian relatados pela Arena e aceite humano informado pelo proprietário. Números Windows anteriores não extrapolados para a49cc6c. LightLLM desligado intencionalmente nos ensaios de armazenamento; sem codec ou geração. Próxima ação depende de instrução do proprietário; registro de aceite ainda local no Git. Histórico abaixo preservado.

## Estado vigente — C-3a 8af269e pronta para homologação humana, 19/11/2026

Pull fast-forward b5cb48d→8af269e, mesma branch 0f2e5de2-agente-window; árvore limpa. U4 corrigida e comprovada independentemente: 0 cópias durante falha inicial, 1 após retry e 1 no replay, mesmo mapa. Todas as reproduções anteriores passam. Parecer em `arquivo_morto/testes/validacao-c3a-8af269e-2026-11-19/PARECER_FINAL_C3A.md`, evidências em RESULTADO_WINDOWS.json e logs da mesma pasta.

Windows/Node 26.13.0: foco 204/204; anexos 79/79 + borda 7/7; sondas independentes 9/9 e 13v2 13/13; E2E C-3a 10/10, C-1 6/6, C-2 17/17 sem skips/flaky; tipos, lint dos alterados e build exit 0. Ampla não repetida nesta rodada. Dados sintéticos/perfis isolados; servidor de uso 5174 não operado.

Conclusão: aprovada tecnicamente para homologação humana, sem bloqueio encontrado no recorte revisado. Sem aceite humano automático, sem alteração de código/canônicos pelo revisor, sem commit/push/merge, sem C-3b. Próximo passo é o proprietário executar o roteiro humano e decidir aceite. Registros abaixo são históricos.

## Estado vigente — b5cb48d validado no Windows, resta U4, 19/11/2026

Usuário já havia feito pull; HEADb5cb48d confirmado, mesma branch, árvore limpa. Retorno da Arena lido integralmente. Sem alteração de implementação/canônicos oucommit/push pelo revisor. Parecer em `arquivo_morto/testes/reteste-c3a-b5cb48d-2026-11-19/PARECER_B5CB48D.md`.

Windows/Node26.13.0: foco204/204, anexos78/78+borda7/7=85/85, E2E C3a completo10/10 semretry, S01–S05+U1/U2/U3 oito/oito, template13v2 treze/treze. Ampla/tipos/build/lint/C1/C2 não repetidos. U1/U2/U3 anteriores e política de espera da escrita ativa passaram; pendência órfã continua recusada.

Único bloqueio encontrado neste recorte: U4, a checagem inicial de gravarProgresso(newId) é ignorada (recuperacao.ts155/477–482). Com erroSQL nessa gravação antes de copiar, plano fica preparado com mapaNULL, mas cópia é materializada/recibo devolvido; após retirar falha e reabrirSQLite retry sorteia novoID e cria segunda cópia. Prova determinística9casos:8 anteriores verdes/1U4vermelho, instrumento portátil reexecutado. Correção sugerida é localizada: não iniciar materialização sem identidade duravelmente associada; manter adoção pós-materialização que já passou emU3. Sem novas filas/tabelas/arquitetura.

Recomendação: corrigir sóU4, validar fronteiras antes/depois de copiar e gatesafetados antes de homologar/merge/C3b. Manterespera na fila para operação ativa é tecnicamente coerente; não há decisão adicional obrigatória para voltar à falha503. Perfil/dados sintéticos, servidor5174 não operado; E2E5214 encerrado. Pacote externo, evidências e mensagem paraArena disponíveis. Registros abaixo históricos.

## Estado vigente — reteste bb96389: gates Windows verdes, dois bloqueios de dados restantes, 18/11/2026

Retorno completo da Arena recebido e lido; pull --ff-only executado 554f400→bb96389 na mesma branch0f2e5de2-agente-window, árvore limpa. Sem correção de implementação/canônico, commit ou push pelo revisor. Parecer em `arquivo_morto/testes/reteste-c3a-bb96389-2026-11-18/PARECER_BB96389.md`.

Verificação Windows/Node26.13.0: foco202/202; attachments74/74+borda7/7=81/81; E2E C3a completo10/10 sem retry; S01–S05 anteriores5/5. Ampla/tipos/build/lint/C1/C2 não repetidos. Original13 reproduziu10/13: fixture H1b sem workspacePath/worktreePath, H3/H4 rejeições corretas não capturadas. Versão v2 do instrumento externo corrigida sem mudar produto/expectativas e confirmou13/13; template e ZIP históricos preservados.

Sondas novas U1–U3 reproduzidas: U1 mesmo uploadId em dois donos gera mesmo artifactId, upsert mantém ownerA mas locator/hashB, leitura de A retorna BBB; U3 falhaSQL depois de materializar antes do recibo deixa cópia pronta, retry INSERTdup termina com mapa vazio/indisponível; U2 PUT de upload sob escrita ativa com gate na fila continua503 antes de aguardar. A correção GET é tecnicamente válida, mas não demonstra resolver o PUT capturado anteriormente. S03b atual conclui tudo antes do retry, não injeta falha intermediária. Resultado adicional8casos:5 anteriores verdes,3 novas expectativas vermelhas, runner portátil reexecutado com mesmo resultado.

Conclusão: ainda não homologar/merge/C3b, por dois defeitos de dados U1/U3 e pendênciaPUT/W3. Não pede arquitetura/fase/regras adicionais. Próximo passo, se dono autorizar Arena: isolar identidade por owner e impedir upsert alheio; reaproveitar cópia própria já materializada no retry; fechar sincronização PUT sem desligar journal órfão; atualizar relato/gates. ZIP com parecer, fontes de reprodução, instrumentos v2 e mensagem pronto para envio. Só dados sintéticos/perfis externos, servidor5174 não operado, E2E5214 encerrado. Registros abaixo históricos.

## Estado vigente — reteste da reentrega C-3a 554f400, ainda reprovada, 18/11/2026

Proprietário pediu pull/análise. Pull --ff-only efetuado df86f6d→554f400, mesma branch0f2e5de2-agente-window, árvore limpa. Sem correção, commit/push ou canônico alterado pelo revisor. Parecer em `arquivo_morto/testes/reteste-c3a-2026-11-18/PARECER_REENTREGA_C3A.md`.

Avanço confirmado Windows/Node26.13.0:19 regressões do parecer +7 testes de borda HTTP verdes. Foco original:177 aprovados/2 falhos/0 pulados,179 coletados; store.test.ts não coleta20 testes por URL de drive Windows convertida incorretamente. T27/T28 falham por esperar destino XDG na Lixeira nativa Windows; T32 passou. E2E completo:4 passam,E05 falha comPUT503 session_publication_pending,5 não rodam por série. E06–E10 executados depois passam5/5; E05 isolada passa1/1. Não afirmar bateria10/10 única verde nem causa do503 resolvida. Ampla/tipos/build/lint/C1/C2 não repetidos.

Cinco sondas novas reproduzidas: S01 arquivos de mesmo nome/tamanho com bytes distintos recebem mesmo artifactId e o segundo download devolve primeiro; S02 limpeza de um chat deixa blob órfão e apaga tentativas do vizinho; S03 confirm simultâneo do mesmo plano cria2 cópias; S04 origem tombstoned entreprepare/confirm ainda fornecebytes; S05 doisPUTs entramjuntos, perdedorEEXIST remove stage do vencedor, ambos falham. Script/template portátil reexecutado com mesmas5 reproduções. Evidências/logs/trace/JSON/observações e mensagem paraArena no diretório do reteste, ZIP externo.

Recomendação: corrigir esses fluxos existentes, sem arquitetura nova/regras de segurança extras, completar gatesWindows e investigar intermitência antes de homologar/merge/C3b. Originais/datareais não foram alvo; apenasfixtures sintéticas, algumas movidas à LixeiraWindows pelos testes da Arena que não desviam pastaTrash nesse SO. Servidor5174 não operado; servidoresE2E próprios na5214 encerrados. Registros abaixo históricos.

## Estado vigente — revisão C-3a reprovada, 18/11/2026

Proprietário trouxe pull da Arena, HEAD df86f6d na branch 0f2e5de2-agente-window (base3a78ca0), para análise independente. Parecer externo em `arquivo_morto/testes/revisao-c3a-2026-11-18/PARECER_C3A.md`: REPROVADA para homologação, 11 grupos B01–B11; não avançar para C-3b/merge. Implementação/canônicos preservados, árvore limpa, sem commit/push.

Executado foco original no Windows/Node26.13.0/perfil isolado:194 coletados,189 aprovados,5 falhas (T14–T17: filhos Vitest sem mínimo compatível; T32: fixture SQLite aberta ao remover no Windows). Treze sondas externas reproduziram incompatibilidades: Chat aceitando raiz livre/chat inexistente; recovery lendo path externo e excedendo tamanho admitido; falso sucesso de limpeza com falha; hash de stage/final divergente aceito; replay com metadata diferente; upload em voo publicando após tombstone; download de referência alterada; ready sem ledger após falha SQL; junction pai escapando; retry parcial da landing quebrado; concorrência3 com limite2. Dados reais/provedores/servidor5174 não utilizados. Ampla/E2E/tipos/build/lint não repetidos; números Debian da Arena não confirmados aqui.

Evidências: `RESULTADO.json`, `OBSERVACOES.json`, `foco/`, `sondas.json`, template/runner de sondas portável (reexecutado Windows com as mesmas13 reproduções), mensagem para Arena. ZIP de revisão externo reúne material. Código usa rm permanente para final privado em vez de Lixeira; cópia/recuperação R13 não equivale à retomada de upload entregue; testes nomeados não provam todos cenários da SPEC. Documento extra docs/ENTREGA_C3A_ANEXOS.md viola regra dos9 e canônicos continuam desatualizados: correções documentais devem acompanhar reentrega autorizada, sem homologação automática.

Próxima ação: dono encaminhar parecer e autorizar correções na mesma C-3a; Arena corrigir autonomamente os bloqueios, manter regressões substantivas e provar gates/Windows antes da homologação. Análise não autoriza Codex implementar nem modifica aceites anteriores. Registros abaixo históricos.

## Estado vigente — pacote C-3a preparado, 18/11/2026

Autorização atual: preparar investigação focada, especificação e ZIP para a Arena; não implementar C-3a. Pacote externo concluído em `especificacoes/C-3a/`, entrada `00_LEIA_PRIMEIRO.md`; ZIP `especificacoes/C-3a_PACOTE_ARENA_2026-11-18.zip`. Base examinada `3a78ca0500236752393ab822c72b03017b6cef11`, branch `0f2e5de2-agente-window`, código e nove canônicos intactos, sem commit/push nesta preparação.

Inclui SPEC R01–R14, contratos de transporte/ownership/estados/crash/lifecycle/cópia, evidências com hashes/âncoras do código, matriz T01–T36 e jornadas E01–E10, roteiro humano, template de entrega e mensagem para autorizar Arena. Runner principal Node portátil com wrappers sh/PowerShell; bloqueia arquivos ausentes e compara baseline/ampla nominal no mesmo runtime/SO. E2E/build/lint e gate Windows permanecem verificações separadas obrigatórias da implementação futura. C-3b tem alinhamento de fronteiras, não pacote executável nem autorização para implementação.

Verificação realizada: sintaxe Node/PowerShell e sh (bash do Git no Windows); negativos de ausência da implementação/modo inválido/saída dentro do repo; links principais, critérios/jornadas, arquivos de regressão e fingerprints conferidos. ZIP íntegro de 23 arquivos, manifesto de 22 payloads e checksum externo. `VERIFICACAO_DOCUMENTAL.json` detalha verificações. Nenhum teste futuro de C-3a ou execução Debian foi alegado. SHA-256 ZIP: `08d02f1a8800b63fe92bf0909fdb4f8fd4c3d15f2abd5ce37a2cf1b1c8a2a624`.

Próximo passo: proprietário enviar ZIP e autorizar somente C-3a; Arena lê 00 e canônicos, confirma base, implementa e prova gates, corrige defeitos no escopo e para para homologação. Não atribuir aceite C-2 ausente nem reabrir M1–M8/MC1/dívida C1 por consequência. Registros abaixo são históricos.

## Estado vigente — encerramento técnico C-2 consolidado em 3a78ca0, 17/11/2026

Proprietário considerou a fatia prolongada e pediu conferir pendências, atualizar documentação e enviar tudo ao GitHub. Conferida árvore limpa e código já publicado em24bfd55; consolidado encerramento técnico C-2 e escopos futuros nos canônicos03/06/07. Commit documental3a78ca0 publicado na branch0f2e5de2-agente-window, sem merge, remoto verificado e árvore limpa. Não há novo ajuste funcional pendente dos pedidos desta rodada. Não executar outra fase automaticamente.

C-2 pronta para aceite final do proprietário, sem homologação explícita atribuída (08 preservado). AnexosC3/Autopilot/assistência/sandbox permanecem futuros; C1-EXCLUSAO-01 e M1–M8/MC1 separados. Últimos gates da entrega funcional:141 aprovados/13 pulados, E2E17+6, tipos/build/lint perímetro0. Nenhum teste repetido nesta alteração só documental. Memória operacional externa e evidências permanecem fora do repositório conforme convenção do dono. Registros abaixo históricos.

## Estado vigente — sugestões de diretórios publicadas em 24bfd55, 17/11/2026

Proprietário pediu mostrar subpastas enquanto digita o caminho para explorar e escolher destino. Publicado 24bfd55 na mesma branch 0f2e5de2-agente-window, sem merge. Novo useWorkspaceDirectorySuggestions reutiliza GET /api/fs/list com debounce180ms, AbortSignal e guarda contra resposta antiga. Caminho exato lista filhos, segmento incompleto lista pai/filtra prefixo; drive C: normalizado para raiz também ao confirmar. Caminhos locais Windows/POSIX; busca relativa continua somente nas recentes.

UI permite clicar ou usar setas/Enter para explorar, preenchendo caminho sem ativar root, criar sessão ou chamar modelo. Usar pasta/Enter no campo confirma via validação existente; recentes mantêm ação direta. Erros distintos de pasta vazia, rascunho preservado. App.tsx intocado, nenhum backend/storage novo, + continua C-3.

Gates finais: 141 aprovados/13 pulados em nove arquivos; E2E C-2 17/17 e C-1 6/6; tipos/build/lint perímetro0. J17 usa filesystem sintético real e prova duas descidas, prefixo, ausência de arquivos, permissão negada, retomada e confirmação única. Hook cobre race com porta ignorando abort. Sem ampla, APIs externas ou dados reais; nenhum aceite ou avanço de fase. 03/06/07/09 versionados,08 preservado. Logs/scripts/captura/gates em arquivo_morto/correcoes/autocomplete-pastas-2026-11-17/. Aguardar conferência do proprietário. Registros abaixo históricos.

## Estado vigente — cinco correções publicadas em 0c08ed4, 17/11/2026

Proprietário solicitou cores claras, caminho selecionado no input, Chat limpando Explorer, F5 preservando landing e Nova sessão preservando Explorer aberto/fechado. Publicado 0c08ed4 na mesma branch 0f2e5de2-agente-window, sem merge. Tokens centrais dos dois composers claros corrigidos; menu preenche caminho e preserva recentes antes da edição. Novo useLandingContext concentra estado/destino; preferência booleana em localStorage `agente-window:landing-visible:v1`, sem persistir pasta, rascunho, grants ou conversa. Chat limpa seleção e módulo Explorer; guarda de arquivos não salvos reaproveitado. Nova sessão não força layout. App diminuiu duas linhas (6 adicionadas/8 retiradas).

J16 RED→GREEN com conversa existente reproduziu os cinco problemas e provou correção, incluindo CSS computado dos dois composers. Regressão: 135 aprovados/13 pulados (8 arquivos); C-2 E2E 16/16 e C-1 E2E 6/6; tipos/build exit0; lint novo exit0 e App com as mesmas17 mensagens da base. Sem ampla, APIs externas, dados pessoais ou aceite humano. Canônicos03/06/07/09 versionados,08 preservado. Evidências em arquivo_morto/correcoes/correcao-estado-landing-2026-11-17/; captura clara conferida. Primeiro fixture incompleto foi interrompido somente em processo descartável; reprodução válida usou pré-condição corrigida. Portas de teste encerradas e servidor5174 preservado. Aguardar avaliação do dono, sem próxima fatia. Registros abaixo históricos.

## Estado vigente — crescimento e menus para baixo publicados em33541c1, 17/11/2026

Proprietário pediu menus para baixo, crescimento real do input e explicação de Autopilot/permissões assistidas/sandbox. Publicado33541c1 na mesma branch0f2e5de2-agente-window, sem merge. Menus ancoram abaixo e rolam quando necessário. Card antes fixo86px agora mínimo86px/alturaauto; textarea sem compressão cresce até200px/área útil e reduz quando apagado, recalculando por largura/viewport. App/backend intocados. Opções futuras continuam sem implementação; Chat ask/manual e +C3 mantidos.

RED browser comprovou86px após sete linhas, esperado>136; GREEN foco36/36 e E2EC2 15/15, tipos/build/lint0. J15 cobre digitação/colagem/limite/rolagem/redução/800×600; J14 verifica menus abaixo. Evidências em arquivo_morto/correcoes/correcao-crescimento-menus-2026-11-17/ (inclui RED, capturas e gates). Sem dados pessoais/APIs externas; ampla/regressão completa/C1 não repetidas. Canônicos03/06/07/09 atualizados,08 intacto; sem aceite humano/avanço de fase. Registros abaixo históricos.

## Estado vigente — menus Chat corrigidos e publicados em4246623, 17/11/2026

Nova captura do dono mostrava Chat: semPasta desabilitava os acionadores inteiros. Correção4246623 publicada na mesma branch0f2e5de2-agente-window sob autorização vigente, sem merge. Os três menus abrem em Chat; só itens que exigem pasta ficam desabilitados com explicação. Perguntar/Interativo/manual selecionáveis; callbacks guardados, snapshot continua ask/manual/null e pending trava acionadores. App/backend intactos. + permanece C-3 por decisão explícita.

Foco36/36 + E2EC2 14/14 (J4 agora cobre menusChat), tipos/build/lint0. Perfis sintéticos, sem provedores externos/dados reais; ampla/regressão completa/C1 não repetidas nesta correção. Canônicos03/06/07/09 atualizados,08 intocado. Evidências em arquivo_morto/correcoes/correcao-menus-chat-2026-11-17/ (scripts, logs, gates e capturas). Aguardar avaliação do proprietário, sem homologação ou próxima fatia automática. Registros abaixo históricos.

## Estado vigente — landing publicada em deda81d, 17/11/2026

Autorização explícita do proprietário para commit/push e correção da barra. Publicado deda81d (fix(landing): wire context and execution controls to real session state) na mesma branch 0f2e5de2-agente-window, sem merge. Commit usou identidade Codex já existente no histórico via configuração por comando, sem alterar configuração global. Árvore limpa após push.

LandingContextMenu com histórico existente, caminho no menu e sem dicas; LandingExecutionControls com modos reais, Interativo/Planejar e permissões no mesmo rascunho. Portal acima da barra evita cortes; teclado/foco/ponteiro e snapshot confirmados. App.tsx intocado. Proprietário respondeu expressamente manter + desabilitado até C-3; Autopilot/assistência/sandbox também não implementados. Não atribuir homologação integral C-2 nem avanço de fatia.

Resultado final: 130 testes aprovados/13 pulados (7 arquivos), foco35/35, E2E C2 14/14+C1 6/6, tipos/build/lint perímetro0. J14 confirma modo plan no backend real e resposta fixture, com menus em1872×1080/800×600. Dados e provedores reais intactos, ampla não repetida. Docs03/06/07/09 versionados;08 preservado. Capturas/scripts/logs e RESULTADO.json em arquivo_morto/correcoes/ajuste-landing-2026-11-17/. Estado anterior abaixo histórico.

## Estado vigente — ajuste da landing concluído localmente, 17/11/2026

Proprietário confirmou menu único Chat/pasta como referência, histórico e digitação de caminho dentro da lista, remoção das dicas; autorizou executar e avisar ao terminar. Base recebida limpa bb6857a, branch 0f2e5de2-agente-window. Implementado LandingContextMenu, usando GET /api/workspaces/recent e validação existentes; sem novo backend/storage e App.tsx intacto. Seletor inferior de modelo corrigido (clique fora reconhecia o próprio menu como externo), controles travados durante envio. Limites do menu medidos pela coluna com ResizeObserver, sem cortes no teste 800×600. Nenhuma funcionalidade futura habilitada.

Windows/runtime canônico: 128 aprovados/13 pulados em sete arquivos, foco landing33/33, E2E C2 13/13 e C1 6/6, typecheck/build/lint perímetro0. Logs/scripts/gates/capturas em arquivo_morto/correcoes/ajuste-landing-2026-11-17/. Testes com perfil descartável e provedor local controlado; nenhuma chamada Google/NVIDIA nem dados pessoais. Suíte ampla e diálogo nativo manual não executados. Canonônicos03/06/07/09 atualizados;08 não alterado. Servidor pessoal5174 preservado e HTTP200, portas5211/5212 encerradas. Sem commit/push/merge/aceite humano. Aguarda dono testar; não avançar fatia. Pacote ZIP C2v2 anterior preservado como histórico; seus dois botões/tip box foram substituídos pela decisão expressa atual. C1-EXCLUSAO-01 e M1–M8/MC1 permanecem separados. Registros abaixo são históricos.

## Estado vigente — C-2 reprovada no reteste independente de 7b0292e, 17/11/2026

Pedido: pull e análise da entrega Arena. Pull FF b478587→7b0292e, branch 0f2e5de2-agente-window, árvore limpa. **Não homologar C-2 nesta versão.** Provas reais Chrome+backend+provider HTTP estrito: escolha modelo-a vira Auto/modelo-b no segundo envio e F5; Planejar em Pasta vira Agente no segundo envio; provider responde antes do PUT com a mensagem, e GET /api/sessions200 ainda mostra nova sessão vazia. Quatro outros casos em cinco sondas UI/domínio falham: filtro/identificação de pastas homônimas (duas sondas), contexto muda durante create pendente, retry do controlador reutiliza pastaA apesar de snapshotB, ArrowDown no menu não move foco.

Parecer com oito achados e correções necessárias: [revisao-C2-2026-11-17/PARECER_C_2.md](testes/revisao-C2-2026-11-17/PARECER_C_2.md). Positivos Windows: foco original 415/0/13 (31 novos C-2), tipos/build exit0, lint111=111 nominal (baseline b478587), E2E C-2 8/8 e C-1 6/6 originais. App2884 vs2889; extrações úteis, sem exigir refatoração geral. Fidelidade08/cobertura30critérios/canônicos ainda incompletos; nenhum canônico veio no commit. Template preenchido/logs /home/user da Arena não recebidos, não alegados como lidos. Ampla Windows não repetida após bloqueios. JSON E2E não obtido pelo chamador; resultados apoiados nos logs textuais, não declarar runnerCompleto verde.

Nenhuma correção de fonte/canônico, commit, push, merge ou chamada a provedor remoto pelo Codex. Somente fixtures/dados sintéticos e evidências externas. Processos próprios5211/5212/5213 encerrados, servidor pessoal preservado. Baseline lint em checkout externo indicado em arquivo_morto/testes/revisao-C2-2026-11-17/baseline-path.txt tem junction de node_modules compartilhado; não remover recursivamente sem conferir alvos. Próxima ação: Arena corrigir RV01–RV08 no mesmo escopo, provar negativos e parar para homologação. MM-0 permanece homologada; C-3/U-1/MM-I/MM-O não iniciadas.

## Estado vigente — pacote C-2 v2: centro e lateral conforme vídeo, 16/11/2026

Proprietário confirmou retirar This Computer (somente ambiente/workspace de programação local, mantendo APIs remotas LLM) e acrescentou explicitamente a lateral de sessões: Chats sem pasta separados de conversas por workspace, conforme vídeo/imagem. Pacote especificacoes/C-2/ atualizado para v2, base b478587. ZIP correto: especificacoes/C-2_PACOTE_ARENA_2026-11-16_v2.zip; 41 arquivos e 41 hashes conferidos, SHA256 e3ec0197d1c0e95d1ea1289101f1ed38a0082660375e09de2ad317e6c393ef92. ZIP v1 preservado como histórico e substituído pela v2 para execução.

Novo 08_LAYOUT_CENTRO_E_SESSOES.md obrigatório: título/faixa superior/card/toolbar/dica conforme frame, LLM real no lugar Copilot (não rótulo), This Computer ausente e Chat/Pasta mantidos. Lateral pela mesma coleção Session/NestedChat, contexto C-1 e identidade canônica de raiz original; não classificar por título/isQuickChat/label, não fundir pastas homônimas, preservar grupos/fixadas/filtros/ordem/ações/lifecycle/ativo/F5. Personalizações usa entrada superior e mesmo modal existente, sem duplicar serviços ou implementar U-1. Automações/Autopilot/novos anexos não são habilitados por semelhança visual.

Agora 12 requisitos, 30 critérios, quatro suítes novas obrigatórias e oito jornadas browser mínimas. Runner atualizado, parser PowerShell 5.1 e seis checks de helpers aprovados, preflight negativo v2 recusou C-2 ausente antes dos testes; 17 caminhos de regressão conferidos. Referências novas (três frames e imagem anotada) + proveniência/hash do vídeo incluídos. Gates futuros/Linux/API real não executados; nenhuma implementação C-2 ou alteração em código/canônicos/commit/push. Repo limpo b478587. Evidências de verificação em arquivo_morto/testes/validacao-pacote-C2-2026-11-16/v2/. Se Arena já iniciou v1, entregar v2 para aplicar ao trabalho existente sem reset/recomeço destrutivo; depois homologação individual, sem próxima fatia automática.

## Estado vigente — conferência visual C-2 com novo vídeo, 16/11/2026

Proprietário pediu comparar pacote C-2 com Record_2026_11_16_17_30_57_182.mp4 (44,42 s, 1872×1080) e adaptar Copilot para seletor real das LLMs. Inspecionados 15 frames ao longo do vídeo e dois frames em resolução original, mais áudio transcrito localmente como apoio. Parecer: pacote v1 funcionalmente alinhado, mas layout insuficientemente fixado; alternativa de Copilot virar rótulo estático contraria pedido. Proposta em [PARECER_VIDEO_C2.md](testes/revisao-visual-C2-2026-11-16/PARECER_VIDEO_C2.md): título/faixa superior/card/toolbar/dica conforme vídeo, seletor real no topo, um estado provider/model/Auto, sem copiar 144K/Autopilot/ambientes remotos.

Pergunta assíncrona enviada: confirmar se o botão a retirar é This Computer; cursor próximo na fala correspondente, mas identidade ainda é hipótese. A seleção Chat/Pasta não pode desaparecer junto com seletor de ambiente. ZIP/pasta C-2 v1 ainda NÃO alterados nesta revisão; aguardando essa confirmação para fechar adendo, sem código/canônicos/commits. Repositório limpo em b478587. Não declarar todos os botões funcionais no produto por observar os menus do VS Code. Outros registros abaixo históricos.

## Estado vigente — pacote SPEC C-2 pronto para Arena, 16/11/2026

Proprietário autorizou preparar pacote de especificação + ZIP, sem implementar C-2. Pasta única: especificacoes/C-2/; início 00_LEIA_PRIMEIRO.md. ZIP: especificacoes/C-2_PACOTE_ARENA_2026-11-16.zip (35 arquivos, todos os 35 hashes do ZIP comparados aos arquivos; SHA-256 6662540e5dcd863bea50bef4615d05b2483bf0ef72dc9565f3036098f31ac6c0). Base b4785872b87e3fe63ece4f2cb16954013d56a543; repositório limpo, sem código/canônicos/commit/push novos nesta preparação.

Pacote: 11 requisitos, 24 critérios C2-T01..24, seis jornadas browser mínimas, mapa de donos, snapshots/ACKs/retry do primeiro envio, autorrevisão, template, referências curadas/copias de fontes VS Code e frame original, manifesto/base hashes e runner Windows. Recortes explícitos resolvem divergências da candidata geral: Chat preserva ask/manual C-1 (Planejar em Chat não implementado nesta fatia); modal unificado é U-1; anexos da landing indisponíveis até C-3. App ≤2889 linhas com transferência real de responsabilidade; sem artifícios de contagem nem monólito renomeado. Não habilitar fallback automático ou permissões duráveis.

Verificação documental real: parser PowerShell 5.1, seis checks dos helpers, preflight negativo recusou C-2 ausente ANTES dos testes, 22 hashes de fontes base conferidos e 35 arquivos do ZIP íntegros. Não executados testes/build/E2E da implementação futura, receita Linux ou API remota. Evidências: arquivo_morto/testes/validacao-pacote-C2-2026-11-16/ (verificar-infra.ps1, preflight.log, VERIFICACAO_ZIP.json). Script completo ainda deve ser validado contra a implementação quando existir. Arena deverá rodar baseline e gates no mesmo ambiente, provar o primeiro pedido HTTP, entregar para gate Windows se não o tiver e parar para homologação. Nenhuma garantia de zero defeitos por ter SPEC. Próxima ação: transferir ZIP/pasta e ordenar à Arena leitura do 00 antes de executar somente C-2.

## Estado vigente — MM-0 homologada e publicada; C-2 exige consolidação documental, 16/11/2026

Aceite explícito por voz do proprietário, autorização de commit/push executada na branch 0f2e5de2-agente-window. Código de compatibilidade Google/LiteLLM sem ferramentas em 055bbd4; documentação/aceite em b478587. Push d1dd69d..b478587 concluído, sem merge. Canônicos 03/06/07/08/09 atualizados, fonte limpa. Preservadas ressalvas de ampla (42 comuns +2 timeouts App aprovados no reteste), dívida C1-EXCLUSAO-01 e estados próprios de M1–M8/MC1/P-B. Testes do patch: 140/140, tipos/lint exit0; sem repetir após mudança só documental. Proprietário informou sucesso Google e trouxe resumo das sete ferramentas, depois concedeu aceite; não alegar inspeção independente da Lixeira ou backend exato dos testes.

Verificação solicitada de C-2: há base geral em replanejamento-2026-11-13/C_SPEC_TELA_CENTRAL_E_ANEXOS.md, seção5 + C-T05–08/15/16 e recorte F/H. Não localizado pacote específico de execução C-2 atualizado contra pós-C-1/MM-0. Precisa consolidar SPEC, responsabilidades/contratos/matriz/gate Windows antes da implementação. C-2 não iniciada nem autorizada automaticamente. Próxima ação possível: preparar pacote C-2 se o proprietário solicitar. Registros abaixo históricos.

## Estado vigente — Google/LiteLLM sem ferramentas corrigido localmente, 16/11/2026

Autorização por voz do proprietário para corrigir a rejeição 400. Sobre d1dd69d, mesma branch: três arquivos TS alterados (anuncio/vizinho/teste), mais canônicos 03/07/09 atualizados. OpenAI-compatible conserva tools:[] quando vazio e omite tool_choice; Gemini nativo omite grupo vazio. Duas regressões HTTP locais vermelhas antes e verdes depois, bateria 140/140 (inclui Chat/instruções/MM-0), tipos/lint exit 0, App intocado. Sem provedores remotos, ampla/build/E2E novos, dados reais, commit/push/merge ou próxima fatia. Repetir texto simples no Google após carregar backend atualizado; geração de imagens não implementada. Logs/scripts: [correcao-google-sem-tools-2026-11-16](correcoes/correcao-google-sem-tools-2026-11-16). Próxima sessão deve preservar as seis alterações locais antes de qualquer pull. MM-0 continua apta à homologação com ressalva da ampla, sem aceite humano atribuído.

## Estado vigente — reteste MM-0 em d1dd69d, 16/11/2026

Pull autorizado concluído na branch 0f2e5de2-agente-window; remoto/HEAD d1dd69d, fontes limpos. **Seis achados MM0-A1..A6 encerrados; MM-0 aprovada tecnicamente para homologação com ressalva de instabilidade da ampla.** Windows: foco completo 99/99, sondas originais externas 7/7, tipos/build/lint exit 0. Regressão 183 aprovados/8 falhas/13 pulados; mesmas oito falhas de fronteira já comprovadas na base. Ampla base 775e4a6 = 1797/42/31, atual = 1894/44/31; duas ocorrências extras são timeouts App, ambos aprovados no reteste dirigido 2/2 e na regressão focada. Não afirmar zero falhas novas no resultado bruto nem causa comprovada dos timeouts. [Parecer e evidências](testes/reteste-MM0-2026-11-16/PARECER_RETESTE_MM_0.md). Sem edição do código/canônicos, commit, push, merge, dados pessoais ou próxima fatia. Não repetida E2E nesta rodada. Homologação humana específica MM-0 não atribuída; C-1 aceita com dívida C1-EXCLUSAO-01. Registros anteriores são históricos.

# Estado atual — trabalho operacional

## Estado vigente — MM-0 revisada em 47c9a77: reprovada para homologação, 16/11/2026

Proprietário fez pull; implementação Arena d0e63d8/docs47c9a77 recebida limpa. [Parecer e sondas](testes/validacao-MM0-2026-11-16/PARECER_MM_0.md). **Windows:81/82 testes novos,1 falha nova de separador de path;7 sondas independentes falham**, agrupadas em limites/medida omitida+restrição apagada no pool, negativa oculta por entrada duplicada, avaliador direto habilita pool vazio, propriedades herdadas aceitas/incorporadas, ID legado substituído por hash. Typecheck/build/lint passam; buildOOM Debian não reproduziu aqui. Regressão182pass/9fail/13skip:8fronteiras comparadas nominalmente na base775e4a6 (mesmas8),1fixtureGit em perfil longo resolvida em19/19 com perfil curto. Sem ampla/E2E repetidas diante dos bloqueadores.

Erro inicial do runner era do Codex (NODE_OPTIONS Windows mal escapado), não nativos da Arena. Corrigida ferramenta externa do pacote para preloadnormalizado+perfilcurto separado dos logs, com errata e ZIPv1.1 em especificacoes/. Gate real foi executado em cópia com preload corrigido; pacote final1.1 tem sintaxe verificada e precisa execução final após correção do domínio. Nenhum alias externo de SQLite foi necessário. Nenhuma fonte/canônico/commit/push/merge alterado;47c9a77 permanece limpo. Worktreebase isolado preservado, caminho em arquivo_morto/testes/validacao-MM0-2026-11-16/baseline-path.txt. Aguardar decisão do proprietário; MM-0 não homologada, sem C-2 automático. C-1/dívida de exclusão preservadas.

## Estado vigente — pacote SPEC MM-0 preparado para Arena, 16/11/2026

Proprietário autorizou levantar a SPEC e preparar todos os arquivos para implementação futura pela Arena, sem implementar nesta sessão. **Pasta única a transferir: `especificacoes/MM-0/`**, com 00_LEIA_PRIMEIRO, SPEC focal, contratos, mapa de arquivos/donos, matriz26T/12R, validação Windows/baseline, autoauditoria/entrega, template e referências copiadas. Runner VALIDAR_MM0_WINDOWS.ps1 preparado com perfil externo e recusa se testes novos não existirem. ZIP irmão `especificacoes/MM-0_PACOTE_ARENA_2026-11-16.zip` também gerado.

Verificação **documental**: sintaxe PowerShell válida,26IDs únicos/12requisitos rastreados,11arquivos de regressão existentes e links locais válidos; manifesto com hashes. Não executar nem atribuir resultado a testes de implementação inexistente. Não há código MM-0 implementado, novas APIs/ledger/custo ou mudanças de canônicos. Produto775e4a6 limpo; C-1 homologada e dívida C1-EXCLUSAO-01 preservadas. A autorização de execução/publicação será dada pelo proprietário à Arena ao transferir o pacote; não iniciar MM-0/MM-O automaticamente. Próximo passo: entregar esta pasta/ZIP e repo na base indicada, avaliar a SPEC e orientar a Arena pelo00 e06. Registros anteriores históricos.

## Estado vigente — investigação MM-O auditada e corrigida para levantar MM-0, 16/11/2026

Proprietário forneceu pasta `investigacao/fatia_MM-0` (nome zero; conteúdo é MM-O/geração) e primeiro pediu auditoria, depois autorizou corrigir a pesquisa, **sem iniciar MM-0 e sem levantar ainda a SPEC definitiva**. Produto permanece `775e4a6`, branch 0f2e5de2-agente-window, árvore limpa; C-1 homologada e dívida C1-EXCLUSAO-01 preservadas.

Oito originais preservados com hashes em `investigacao/auditoria-MM-O-2026-11-16/originais/`. Auditoria original: REPROVADO por alvos encerrados, fluxo real /api/agir omitido e lacunas de materialização/recovery/segurança. Oito documentos revisados + novo adendo07 identificado como autoral. **Parecer do material corrigido: APROVADO COM RESSALVAS para levantamento das especificações**, não implementação/contrato aprovado. Minuta00_LEVANTAMENTO_DE_SPECS_MM_O e adendo07 anterior não recebidos; minuta não homologada.

[Relatório final revisado](../investigacao/fatia_MM-0/RELATORIO_FINAL_INVESTIGACAO_MM_O.md) · [Parecer independente por severidade](../investigacao/auditoria-MM-O-2026-11-16/PARECER_AUDITORIA_MM_O.md) · [Checklist de levantamento MM-0](../investigacao/fatia_MM-0/07_ADENDO_DE_CORRECOES_E_LIMITES.md). Fontes oficiais e cinco fontes locais verificadas em SHAs fixos; nenhum teste/inferência/instalação de referência ou acesso a dados reais. Sem código/canônicos/commit/push/merge. Verificação final:12 fontes do produto intactas,8 originais válidos,9 documentos revisados,links locais válidos. Próxima ação: aguardar avaliação e solicitação do levantamento de SPEC; não iniciar MM-0/MM-O automaticamente.

## Estado vigente — C-1 homologada e publicada em 775e4a6, 16/11/2026

Proprietário confirmou encerramento da C-1, pediu registrar dívida da primeira exclusão e autorizou commit/push. **Commit 775e4a6e288b2d343543f254b63ac2e24dcc4d75 publicado e confirmado no remoto 0f2e5de2-agente-window**; árvore limpa, sem merge na base. Inclui hook de preservação de rascunho, comparação JSON dos caminhos, regressões e canônicos 03/04/06/07/08/09. Gates anteriores válidos: 91 aprovados/13 pulados, E2E Windows original6/6, build/lint passam. **Dívida C1-EXCLUSAO-01 aberta e aceita:** primeira exclusão pode mostrar aviso de revisão alterada, após recarregar funciona conforme relato; causa não investigada/corrigida. Captura em arquivo_morto/correcoes/correcao-c1-2026-11-16/exclusao-primeira-tentativa.png. Aceite limitado à C-1; sem MM-0 automático. Identidade Git usada somente no comando, igual à dos commits anteriores Codex (codex@local.invalid), sem modificar configuração global. Registros abaixo históricos.

## Estado vigente — C-1 R2-1/R2-2 corrigidos pelo Codex, 16/11/2026

Proprietário autorizou corrigir diretamente e atualizar docs. Base 7ac8260, branch 0f2e5de2-agente-window, alterações locais intencionais ainda sem commit/push/merge. Novo hook useLandingSubmission conserva rascunho visível e bloqueia edição/reenvio durante criação; recusa/falha preservam texto e liberam retry, só aceitação limpa. App não alterado. E2E compara path/cwd decodificados e inclui falha de criação, retentativa única e F5. **Gates Windows: 91 aprovados/13 pulados; runner original 6/6; build (TypeScript+Vite) exit 0; lint dos quatro TS/TSX exit 0; diff check limpo.** Canônicos 03/04/06/07/09 atualizados; 08 intacto. [Entrega e evidências](correcoes/correcao-c1-2026-11-16/ENTREGA_CORRECAO_C_1.md). Sem ampla repetida, sem dados reais, servidor 5211 encerrado. R2-1/R2-2 tecnicamente encerrados; **homologação humana C-1 ainda pendente**, sem MM-0. Registros abaixo são históricos.

## Estado vigente — C-1 rodada 2 ainda não encerrável, 7ac8260, 16/11/2026

Pull autorizado 50386ad→7ac8260; árvore limpa. Recusa durante validação corrigida, mas **R2-1**: falha assíncrona de criação + digitação de outro rascunho perde o primeiro texto (confirmado em componente e Chrome/backend real com falha controlada de /api/worktrees). **R2-2**: runner Windows entregue falha comparando caminho no JSON bruto (2 pass/1 fail/2 não executados); cópia externa com JSON.parse dos campos path/cwd passa 5/5. Foco 88 aprovados/13 pulados/0 falhas; tipos app/node passam. [Parecer e provas da rodada 2](testes/reteste-c1-rodada2-2026-11-16/PARECER_RODADA2_C_1.md). Sem ampla/build/lint repetidos; fontes/canônicos/dados pessoais intactos, sem commits/merge. Servidor próprio 5211 encerrado. Aguardar correções R2-1/R2-2, não homologar por inferência nem avançar MM-0. Registros seguintes são históricos.

## Estado vigente — C-1 retestada em 50386ad, 16/11/2026

Pull fast-forward autorizado, branch 0f2e5de2-agente-window, árvore limpa. **Aprovação técnica com ressalvas para homologação humana**, sem aceite automático. B1/B2/B3/F4 confirmados no Windows: foco 94 aprovados/22 pulados; persistência 60/60; sonda independente 1/1; tipos app/node exit 0; integrado real com provedor fixture 4/4 (reinício, imutabilidade, terminal). Ressalvas: portabilidade/sincronização do E2E e tentativa antecipada em Pasta sem criação de sessão; causa não isolada. Jornadas aguardando Explorer e sonda com atraso real de /fs/root passaram. App extrai preparação para Agir, mas cresceu 30 linhas: refatoração geral pendente. [Parecer e evidências](testes/reteste-c1-2026-11-16/PARECER_RETESTE_C_1.md). Sem ampla/build/lint novos, código/canônicos/commit/merge ou dados pessoais. Servidor 5211 encerrado. Para encerramento sem ressalvas, comprovar envio durante carregamento. Homologação e avanço MM-0 não presumidos; registros anteriores são históricos.

## Estado vigente — C-1 reprovada na revisão Windows em 0c5dc0f, 15/11/2026

Pedido do proprietário: verificar C-1 para decidir avanço. HEAD 0c5dc0f (código d589179), branch 0f2e5de2-agente-window, fontes limpos. **Não finalizar/avançar MM-0:** sonda SQLite com filhos preexistentes comprovou FK reescrita para sessions_legacy_c1 removida e INSERT com erro; Chrome/backend reais em perfil novo comprovaram Chat bloqueado por permission409 antes de chegar ao modelo e montagem automática de raiz global no Explorer (FS/Git reais). 130 casos entregues focados passam; tipos app/node passam; sem ampla/build/lint novos. Parecer e provas: [revisao-c1-2026-11-15/PARECER_C_1.md](testes/revisao-c1-2026-11-15/PARECER_C_1.md). Sem alterações de fonte/canônicos, commits ou dados pessoais. Servidor próprio 5192 encerrado. Aguardar correção R1–R3. P-C homologada pelo proprietário; registros anteriores preservados abaixo.

## Estado vigente — P-C tecnicamente aprovada sem ressalva anterior em 69f4510, 15/11/2026

Ressalva de aviso da cópia encerrada por reteste Windows: 29/29 recovery/cliente/aviso e novo teste App 1/1; Chrome real + backend confirmam aviso Cópia salva, permanência após F5, conteúdo adicional preservado, origem ainda 410 e retentativa com uma única cópia, zero pageerrors. Parecer: [aceite-tecnico-pc-2026-11-15/RESULTADO_FINAL_P_C.md](testes/aceite-tecnico-pc-2026-11-15/RESULTADO_FINAL_P_C.md). Fonte 69f4510 intacta após pull anterior autorizado; nenhum commit/push/merge ou canônico/dado pessoal alterado. Servidor próprio 5191 encerrado. Rodada focal; não repetidos ampla/build/tipos/lint. P-C pronta para aceite humano nos cenários verificados; **aceite humano e avanço C-1 não presumidos**. Registros seguintes históricos.

## Estado vigente — P-C retestada em 6feef9f, 15/11/2026

**P-C aprovada tecnicamente com ressalva de comunicação do estado**, sem aceite humano automático. PC-R1/PC-R2 corrigidos: 136 aprovados/13 ignorados/0 falhas em oito arquivos; ambas as sondas negativas anteriores passam; tipos app/node passam. Chrome + backend reais confirmam snapshot adicional preservado após 410, cópia salva com conteúdo, original ainda 410, F5/repetição sem duplicação, zero pageerrors. Ressalva: banner da origem excluída continua genérico após cópia confirmada porque projetarRecovery substitui a mensagem; cópia aparece e está confirmada no backend. Detalhe e evidência em [reteste-pc-2026-11-15/RESULTADO_RETESTE_P_C.md](testes/reteste-pc-2026-11-15/RESULTADO_RETESTE_P_C.md). Rodada focal, sem repetir ampla/build/lint. Sem código/canônicos/commits/merge ou dados reais. Servidor próprio 5191 encerrado. Aguardar aceite ou ajuste da ressalva, sem C-1 automático. P-B gate Windows aprovado, relatos da Arena de pendência são históricos.

## Estado vigente — revisão P-C reprovada, 14/11/2026

Pacote `agente_window_restaurado.tar.gz` extraído de forma isolada em `arquivo_morto/testes/revisao-pc-2026-11-14/agente_window` (metadado da ref d7a69f7; sem .git/runtime/dependências do tar). **P-C reprovada**: sonda App confirma DELETE após cancelamento pending; sonda recovery confirma descarte de mensagem local adicional após GET 410. PC-R1/PC-R2 e correções no [parecer P-C](testes/revisao-pc-2026-11-14/PARECER_P_C.md). 70 casos entregues focados confirmados após corrigir caminho da fixture (P-C 18/18; demais 52/52), cinco novos UI passam; tipos app/node passam. T13 inicial falhou por GIT_DIR longo, passou com perfil curto. Sem ampla/build/browser real nesta rodada; sem alterações do produto, canônicos, dados pessoais ou commits. P-A homologada; P-B passou gate Windows em c581bfa, embora o relato da Arena diga pendente. Aguardar correções da P-C, sem C-1. Pasta operacional e extração contêm junctions compartilhadas, não remover recursivamente sem conferir alvos.

## Estado vigente — gate Windows P-B aprovado em c581bfa, 14/11/2026

Pull fast-forward no clone separado `arquivo_morto/testes/revisao-pb-final-2026-11-14` trouxe c581bfa da branch `0f2e5de2-agente-window`. Mudança exclusiva no teste B1. **Teste original no Windows: 6/6 aprovados**, incluindo morte e recuperação pré/pós-rename em processo novo. B1 encerrado; B2 22/22 e regressão focada 59/59 da rodada anterior permanecem pertinentes, sem mudança no produto. P-B tecnicamente pronta para homologação do proprietário nos cenários verificados; aceite humano/merge não presumidos. Provas: [revisao-pb-final-2026-11-14/RESULTADO_WINDOWS.md](testes/revisao-pb-final-2026-11-14/RESULTADO_WINDOWS.md), `b1-original-c581bfa.log/json`. Fontes preservadas, nenhum commit/push/merge nem dados reais. Não avançar P-C sem autorização. Registros seguintes são históricos.

## Estado vigente — reteste B1/B2 em ea15659, 14/11/2026

Clone independente `arquivo_morto/testes/revisao-pb-final-2026-11-14`, branch remota `0f2e5de2-agente-window`. B2: 22/22 testes passam; regressão HTTP/writer/cliente: 59/59; tipos app/node passam. B1 original ainda falha: Windows retornou code null/signal SIGKILL após child.kill aceito, mas helper exige code numérico. Cópia externa com interpretação aceitando ambas as formas Windows passa 4/4, inclusive recuperação real pré/pós-rename. Falta somente esse ajuste e execução do teste original para fechar o gate focal; nenhuma falha de recuperação demonstrada. Fonte preservada e nenhum commit/push. Relatório: [revisao-pb-final-2026-11-14/RESULTADO_WINDOWS.md](testes/revisao-pb-final-2026-11-14/RESULTADO_WINDOWS.md). Rodada focal, sem repetir ampla/build/navegador anteriores. P-A continua homologada. Aguardar versão ajustada; sem P-C. Clone contém junctions compartilhadas, não remover recursivamente sem conferir alvos.

## Estado vigente — revisão da branch P-B da Arena, 14/11/2026

Clone separado `revisao-pb-arena-2026-11-14`, branch `0f2e5de2-agente-window`, commit `cd90ea589b0dd2cf1ebd39785a7d1977ee8f5667`, fontes intactas. H1/H2/H3 confirmados corrigidos pelas mesmas sondas; H5 confirmado em Chrome real. H4 recupera corretamente nas duas fronteiras no Windows em cópia externa do teste com interpretação de término ajustada, mas o teste original ainda reprova por exigir signal SIGKILL onde Windows informa code 1/signal null. Nova falha reproduzida: migração de tabela legada tenta criar índice de mutation antes da coluna, ignora erro e admite duas intenções com mesmo mutationId. Tipos/build passam. Ampla Windows: branch 1714/50/31 vs base P-A 1686/49/31; única falha nominal nova é H4. Log amplo inclui um caso diagnóstico externo adicional aprovado, separado dessas contagens. Clone íntegro com 1180 rastreados; canônicos inalterados. Parecer: [revisao-pb-branch-2026-11-14/PARECER_BRANCH_P_B.md](testes/revisao-pb-branch-2026-11-14/PARECER_BRANCH_P_B.md). Não encerrar homologação antes dos dois ajustes. Usuário quer continuar com a Arena e reduzir gasto com revisões repetidas. Nenhuma correção, commit ou push feita; servidor próprio 5189 encerrado. P-A permanece homologada. Clone/baseline têm junctions de dependências compartilhadas: não remover recursivamente sem conferir alvos.

## Estado vigente — P-B reprovada na homologação técnica independente, 13/11/2026

O proprietário entregou a cópia P-B da Arena e pediu homologação. Revisão realizada sem alterar código, canônicos, dados reais ou Git: **P-B reprovada**. HEAD local permanece `e0b337c`, P-B em alterações locais. 75/75 focados passaram; E4 falhou no Windows (`SIGSTOP` não suportado); teste App parcial passou; tipos app/node e build passaram. Três sondas adicionais reproduziram criação pendente invisível no GET geral, exclusão indevida de legado vazio na limpeza e republicação antes de recusar base divergente. Chrome real confirmou banner/retentativa e ausência de identificação individual do item indisponível. Parecer e provas: [homologacao-pb-2026-11-13/PARECER_P_B.md](testes/homologacao-pb-2026-11-13/PARECER_P_B.md). A cópia recebida também tem 220 arquivos rastreados removidos (incluindo recursos binários do produto); conversão de fim de linha explica outras marcações, inclusive os canônicos. Nenhuma restauração feita. Servidor próprio de teste 5188 encerrado. P-A continua homologada e publicada. Aguardar autorização/versão corrigida; não avançar para P-C.

## Histórico — P-A homologada e publicada, 13/11/2026

O proprietário confirmou explicitamente a homologação humana da P-A nesta conversa. Os commits `09a28f3` e `e0b337c` foram publicados, por autorização explícita, em `github/arena`; HEAD remoto confirmado em `e0b337c243a6fcc87eda27fc3bdb0db4f1b64fc2`. A P-A está concluída. Esse aceite não homologa M1–M8/MC1 nem autoriza implicitamente implementação de P-B/P-C. Próxima fatia depende de escopo autorizado pelo proprietário. Mensagem de continuidade preparada em `execucao-pa-2026-11-13/MENSAGEM_CONTINUIDADE_DEEPSEEK.md`, sem envio automático. Instância isolada em 5174 iniciada; instância própria em 5177 encerrada a pedido do usuário.

## Histórico — entrega técnica anterior ao aceite humano, 13/11/2026

**PRONTA PARA HOMOLOGAÇÃO TÉCNICA; aceite humano pendente.** Execução autorizada concluída na branch `arena`, commits locais `09a28f3` (writer/rollback/intenções antigas preservadas) e `e0b337c` (contrato CAS/ACK, fila, recuperação e wiring do App). Árvore rastreada limpa; `.test-home/` não rastreado, anterior ao trabalho, preservado. Sem push/merge/rebase. Nove canônicos idênticos por SHA-256; dados pessoais não usados nos testes.

Entrega principal: [execucao-pa-2026-11-13/ENTREGA_P_A.md](../execucao-pa-2026-11-13/ENTREGA_P_A.md). Roteiro: [ROTEIRO_HOMOLOGACAO_WINDOWS.md](../execucao-pa-2026-11-13/ROTEIRO_HOMOLOGACAO_WINDOWS.md). Manifesto: `execucao-pa-2026-11-13/MANIFESTO_ENTREGA.json`. Reutilizados serviços, writer, SQLite/JSONL e UI existentes. P-B antecipada foi retirada do caminho ativo; registros antigos são preservados/bloqueados, sem migração destrutiva ou reconciliação automática. Proteção de eventos, base de hidratação, fila/coalescência, retry da mesma identidade, ACK idempotente, cópia estável/visível e invariantes do App estão cobertos por regressões.

Validação final no Node oficial 26.13.0: **54/54 testes do perímetro P-A**. Suíte ampla consolidada **1686 aprovados / 49 falhas / 31 ignorados**, contra **1666 aprovados / mesmas 49 falhas / 31 ignorados** no HEAD anterior, sem diferença nominal de falhas. Typecheck `tsc -b --force`, compilação de backend e build frontend passaram. Lint comparativo: nenhum diagnóstico novo, 33 atuais/35 anteriores. Quatro cenários de navegador real passaram; reinício real de processo após ACK conservou duas conversas/recibos e reconheceu replay de criação. As duas falhas de servidor foram corrigidas e passam; a falha adicional de cópia de código na primeira regressão foi reproduzida/corrigida, sem enfraquecer o teste.

Ambiente: binário SQLite do produto está carregado por processo aberto e tinha ABI137; rebuild encontrou lock. Mesma dependência 12.11.1 preparada externamente com ABI147 para testes e servidor de homologação no Node suportado, sem instalação global. Launcher `homologar-pa.ps1` foi executado, preparou duas fixtures e servidor próprio. Scripts/logs estão na pasta da entrega. Os servidores próprios 5173/5177 foram encerrados após validação de PID/command line; aplicativo pessoal 5174 não foi usado nem encerrado. Perfis e checkout de base mantidos para rastreabilidade.

**Ponto de parada e próxima ação:** proprietário executa o roteiro e homologa a P-A ou informa ajustes. Não iniciar P-B/P-C, canônicos, publicação ou novas fatias. M1–M8/MC1 permanecem separados e sem aceite humano presumido. Crash entre JSONL/SQLite e exclusão durável continuam fora do escopo concluído; a P-A não declara o incidente pessoal resolvido sem validação própria.

## Histórico — execução técnica P-A autorizada, 13/11/2026

O proprietário autorizou corrigir e concluir a P-A, testar em sintéticos, fazer commits locais organizados e preparar homologação. Pedido completo: anexo `5b3c02e7-7148-40c9-8be6-81c53565971f/Texto colado.txt`. Não autoriza canônicos, banco pessoal, push/merge/rebase ou P-B/P-C. A revisão reprovada abaixo é histórica, não o estado final da execução.

Execução em andamento na branch `arena`, base `6753cb6`. Código já corrigido: criação/PUT distintos com revisão do servidor e último ACK mínimo no SQLite; writer existente preserva eventos e compensa erro SQL em processo; intenções P-B anteriores são preservadas/bloqueadas, sem DROP ou reconciliação automática; fila cliente coalesce por sessão e verifica resultado incerto; recuperação mantém identidade e confirmação visível; wiring do App preserva origem/mapas/drafts e avisa falha de hidratação. Nenhum commit ainda, aguardando fechar verificações.

Evidências em `execucao-pa-2026-11-13/`. 48 testes direcionados passaram no Node oficial 26.13.0; três cenários Playwright/Chrome real passaram contra servidor descartável (ACK perdido/cópia única, falha de origem+quota, 500/retry/F5 sem reenvio). Native SQLite do produto está em uso por processo aberto e não foi possível substituí-lo; mesma versão 12.11.1 preparada externamente com ABI147, usada nos testes por configuração/preload. PTY importa no Node oficial. Sem alterações globais ou dados reais. `testar.ps1` reproduz perfis/TEMP/homedir isolados.

Regressão ampla comparativa executada em checkout separado do mesmo HEAD: atual 1657 passam/45 falham/31 ignorados; base 1644 passam/44 falham/31 ignorados. Uma diferença nominal: teste do App que não encontrou toast “Código copiado”; está sendo repetido isoladamente nas duas bases para determinar instabilidade versus regressão. Não descartar como legado sem essa prova. Typecheck final encontrou inferência UUID no parâmetro de fixture do teste, já corrigida; repetir. Lint comparativo encontrou somente um diagnóstico novo (any em teste), já corrigido; repetir. Últimas mudanças do writer acrescentam retenção temporária de rollback quando a compensação falha; regressões novas aguardam execução.

**Retomada imediata:** terminar sessões de testes isolados do App (85209 atual / 8094 base), rodar regressões finais/typecheck/lint, avaliar resultado nominal, revisar diff, conferir hashes canônicos, consolidar commits locais, registrar relatório/roteiro e parar para homologação. Servidor E2E próprio: sessão de exec 46756; URL e PID em `execucao-pa-2026-11-13/servidor-info.json`, dados no perfil externo ali informado. Encerrar somente esse servidor ao final. Não tocar no aplicativo pessoal 5174. Checkout de base em `execucao-pa-2026-11-13/base-6753cb6` (detached); não remover recursivamente junctions para node_modules/runtime. M1–M8/MC1 seguem separados e sem homologação presumida.

## Histórico — revisão independente P-A, 13/11/2026

**P-A REPROVADA para homologação.** Pedido atual autoriza exclusivamente revisão e testes isolados; proíbe corrigir código, fazer commits ou atualizar canônicos. HEAD `6753cb6d015ce37d6b660a40200a12051a928d5b`, branch `arena`; implementação anterior com oito arquivos rastreados modificados e `.test-home/` não rastreado, preservados.

Parecer e evidências em [revisao-pa-2026-11-13/PARECER_TECNICO_P_A.md](testes/revisao-pa-2026-11-13/PARECER_TECNICO_P_A.md). Bloqueios: perda de `agir_event` no save; hidratação sem inicializar base confirmada; criação/ACK/idempotência incompletos; fila/coalescência/dirty ausentes; indisponibilidade continua forçando cópia; recuperação pode deixar mapa órfão no App, duplicar cópia após resposta perdida e ocultar ACK por falha de limpeza local. Protocolo P-B antecipado, sem reconciliação; migração intermediária com FK apaga tabela; reset de testes sem barreira de perfil. PUT tardio recria excluído: risco preexistente de P-C e fronteira PUT-criação ainda pendente em P-A.

Validação desta revisão: Node oficial 26.13.0 incompatível com `better-sqlite3` instalado (ABI 137 versus 147); 10 falhas de infraestrutura nessa rodada. Node 24.16.0 compatível usado apenas como diagnóstico: testes existentes 23/25, reproduzidas as duas falhas; sondas externas finais 22/22 confirmam contraexemplos e um cenário de CAS correto. Typecheck no Node oficial falha por `readFile` não importado. Perfis/configurações/TEMP desviados para fixtures externas; nenhum dado pessoal ou serviço 5174 usado. Sem build, navegador real ou homologação humana. Manifestos inicial/final e diff na pasta do parecer.

**Próxima ação: aguardar autorização do proprietário.** Nenhuma correção realizada. Não iniciar P-B/P-C, formalização canônica ou commits. M1–M8/MC1 continuam separados e sem aceite humano presumido. O contexto documental anterior segue integralmente abaixo como histórico.

## Histórico anterior — revisão documental G1/G2

13/11/2026 · base do produto `6753cb6d015ce37d6b660a40200a12051a928d5b` · branch `arena`. Substitui o ponto de retomada da E1, preservado em `ESTADO_E1_ENTREGA_2026-11-12.md`.

## Objetivo e autorização

Frente atual: revisão das SPECs A–G após aprovação G1/G2, com investigação e arquitetura multimodal H. Prioridade preservada: persistência → tela central → Configurações unificadas → discussão futura ainda não definida → extensibilidade. Autorização exclusiva para atualizar SPECs/matriz/dependências/plano; NÃO implementar, editar canônicos, instalar dependências ou migrar dados reais. Resultados em `replanejamento-2026-11-13/`; ponto de retomada anterior preservado em `historico-pre-aprovacao-G1-G2/` dentro dessa pasta.

Decisões novas já expressas: Chat sem pasta e workspace são imutáveis; uploads workspace em `uploads/` e preservados ao excluir conversa; Chat usa área privada por conversa no diretório de dados existente e limpa anexos exclusivos na exclusão, não no arquivo; Configurações será modal unificado grande inicialmente expandido, reaproveitando telas/serviços; centro inspirado no VS Code 1.145/1.146 sem ambientes remotos. Confrontar canônicos e propor formalização, sem apagá-los.

Investigação **concluída**: pedido anexado lido integralmente; nove hashes canônicos idênticos à leitura integral registrada na E0, com releitura dirigida das decisões/contratos relevantes; branch/HEAD/árvore conferidos. Dois vídeos locais do proprietário recebidos e analisados visualmente com transcrição automática local auxiliar. Referência VS Code 1.146 fixada em `69047191fc427f2f92828279aae1d90d8eeda7ab`, igual ao About do vídeo. Sete fontes externas baixadas somente na área operacional; nenhuma instalação.

Entregues A–G revisados, SPEC P e H multimodal, manifesto/índice, entrada `00_LEIA_PRIMEIRO.md`. **G1 aprovada com condições:** preservar dados/SQLite/JSONL, testar migração/recuperação em sintéticos, compatibilidade e não declarar o incidente pessoal resolvido sem prova apropriada. **G2 nova aprovada:** qualquer formato pode ser armazenado sem whitelist; interpretar/transmitir/gerar conforme input/output, representações e restrições efetivas do alvo. Recorte geral UTF-8/16 MiB substituído, não mantido como default. Limites técnicos/quota/disco continuam obrigatórios e serão justificados por ensaio antes de ativação. Sem conversão/extração/serviço adicional automático.

Plano revisado: P-A/P-B/P-C → C-1 → MM-0 contratos/capacidades → C-2 → C-3a storage universal workspace/Chat → C-3b saídas/apresentação base → U-1. MM-I/MM-O nativos progressivos, sem bloquear todas as modalidades simultaneamente antes de centro/Configurações. Saídas gerenciadas têm retenção proposta enquanto conversa existir; cópia salva no projeto e uploads de projeto sobrevivem à exclusão. H contém matriz MM-R01–16, pesquisa oficial dos oito provedores/quatro protocolos e lacunas reais do HEAD. Nenhum impedimento arquitetural geral comprovado ou nova decisão de produto indispensável para concluir a revisão.

Provas desta rodada: 13/13 testes existentes de cliente/recuperação e quatro sondas novas externas passaram com Node fixado 26.13.0. Sondas demonstram comportamento atual com rede/browser sintéticos, não correções: autosave retido após 500, cópia duplicável se GET pós-save falha, reenvio de sessão inalterada e ausência de barreira no cliente para PUT depois de DELETE. Não reproduzida a causa exata da falha nos dados pessoais; nenhum banco/perfil pessoal lido ou alterado. Primeira tentativa de TEMP e configuração inicial do harness falharam antes de testar; logs preservados, excluídos dos 17 aprovados. Sem build ou suíte global.

**Ponto de parada atual:** revisão documental G1/G2 concluída; aguardar avaliação/autorização expressa para formalizar canônicos e implementar uma entrega por vez. Não iniciar P-A, adapters, E1 ou outra fatia automaticamente. Código e nove canônicos intactos, mesma base Git. Nesta revisão não houve novos testes/builds/inferência: os 17 aprovados acima pertencem à investigação anterior. Evidências adicionais de protocolos/contratos/preview e fontes oficiais estão em H/manifesto. E0/E1 e evidências de outros agentes preservadas.

## Entrega técnica anterior — preservada, extensibilidade adiada

Confronto C01–C28 concluído em `COMPARACAO_E0_COMPLEMENTAR.md`; especificação em `ESPECIFICACAO_E1_CANDIDATA.md`. Leitura integral do complementar e do pedido anexado; reconferência dos fluxos relevantes do código e aproveitamento da E0 documentada e dos registros operacionais anteriores. A fonte de verdade é código vigente confrontado com canônicos, não qualquer dos relatórios.

Propostas centrais: mesma Personalizações; IDs com raiz canônica para skills de projeto; preferências revisionadas e transacionais no SQLite existente via porta; estado legado preservado sem inventar procedência; política aplicada ao anúncio e despacho; reuso das autoridades nativas e preservação das ferramentas/consentimentos de memória.

**A1–A5 pendentes de avaliação:** persistência SQLite/downgrade, precedência global/local, tratamento do legado/API antiga, revogação em andamento/skills alteradas, gestão humana no painel existente. Nada disso está implementado ou homologado.

## Validação e consolidação da entrega anterior (12/11)

Validação estática: nove hashes canônicos e as 23 fontes de código do manifesto E0 reconferidos sem divergência; base Git preservada e árvore do produto limpa. Manifesto adicional em `MANIFESTO_E1.json`. Nenhum teste/build/modelo do produto foi executado nesta etapa. Os resultados antigos da Arena Operacional continuam históricos.

Unificação autorizada **concluída**: acervo movido para `memoria-de-projeto/arena-operacional`, com junction no caminho anterior para compatibilidade. Inventário e SHA-256 antes/depois coincidem integralmente: 38.412 arquivos, 8.140 subdiretórios, 2.426.740.026 bytes. Conferir `CONSOLIDACAO_OPERACIONAL.md` e `VERIFICACAO_CONSOLIDACAO.json`. Incluídos todos os arquivos, inclusive perfis/logs/binários; sem deduplicação ou sobrescrita de históricos. `COMECE_AQUI.md` é a entrada única desta memória operacional; diários/estados antigos permanecem históricos, sem valer como novas ordens.

## Retomada

Extensibilidade E0/E1 permanece preservada e **adiada**, sem aprovação presumida de A1–A5. O pedido novo autoriza a investigação/especificação descrita acima, não sua implementação. Não usar D140 ou instruções antigas de execução autônoma para ultrapassar os limites atuais. Após entregar A–G, aguardar revisão/autorização explícita para formalizar canônicos e implementar. Não iniciar E1/E2.

M1–M8/MC1 permanecem separados e sujeitos ao aceite humano próprio. Memória operacional não cria requisitos funcionais no Agent Window.














