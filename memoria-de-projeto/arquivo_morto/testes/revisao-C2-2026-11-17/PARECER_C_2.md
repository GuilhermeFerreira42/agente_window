# Parecer independente C-2 — 17/11/2026

**Classificação: REPROVADA para homologação nesta revisão.** Há progresso real e os testes entregues passam no Windows, mas sondas independentes reproduzem violações do contrato do primeiro envio, da seleção continuada e da lateral. Nenhum código foi corrigido durante esta auditoria.

## Revisão e escopo

Pull fast-forward de `b478587` para **`7b0292e`**, branch `0f2e5de2-agente-window`; árvore de fontes limpa antes/depois. Comparação contra o pacote **C-2 v2**, incluindo `08_LAYOUT_CENTRO_E_SESSOES.md`, os 12 requisitos e C2-T01–T30. Commit modifica 19 arquivos; nenhum dos nove canônicos foi atualizado nele. O aceite MM-0 e demais homologações anteriores não são reabertos.

Validação local Windows com Node 26.13.0, dependências nativas do projeto, Chrome headless, perfis curtos externos e fixtures sintéticas. Nenhuma chave/configuração pessoal, chamada remota/paga ou pasta real de trabalho foi usada. As requisições de modelo das sondas chegaram a um servidor HTTP local estrito, pelo backend real do aplicativo.

## Achados que exigem correção

### C2-RV01 — P1 — modelo e modo escolhidos se perdem na passagem para o chat

**Reprodução real:** selecionar `modelo-a` na landing, com `modelo-b` como padrão da fixture. O primeiro provider HTTP recebe `modelo-a`; o composer do chat já mostra Auto e as preferências model-by-chat/mode-by-chat estão vazias. O segundo envio chega com `{tipo:'auto'}` e o provider recebe `modelo-b`. F5 continua em Auto. Em uma Pasta sintética, escolher **Planejar** gera o primeiro run com `plan`; o chat mostra **Agente** e o segundo run envia `agent`, sem nova escolha do usuário.

**Causa verificada:** App.tsx passa as opções apenas para aquele handleSend/iniciarAgirReal. `abrirSessaoCriada` não transfere seleção/modo aos donos existentes por sessionId/chatId. As escritas em setModelByChat/setModeByChat só ocorrem nos callbacks posteriores do chat, não na admissão inicial. Não foi comprovada a mesma perda para permissão em uma sonda remota específica; ela deve entrar no teste de correção.

**Evidência:** `sondas-browser.json`, campos selecao/modoWorkspace; `sonda-selecao-apos-segundo.png` e `sonda-modo-planejar-perdido.png`. Código: `src/App.tsx:1422`, `:1473`, `:1912`, `:2375`.

**Correção necessária:** transferir o snapshot para o estado existente da conversa confirmada, preservando par/Auto e modo entre primeiro/segundo envio/troca de sessão/F5. Não persistir grants para solucionar isso. Testar escolha explícita diferente do default, Planejar em Pasta e permissão sem herança de outra sessão. Requisitos R03/R04/R05; T07/T11/T12/T19/T20.

### C2-RV02 — P1 — efeito remoto antes da publicação durável da mensagem

**Reprodução real com fronteira controlada:** liberar POST de criação da sessão, mas reter o PUT do cliente que contém a mensagem “mensagem com ACK retido”. Sem liberar essa resposta/requisição, o provider recebe uma chamada e a resposta aparece na UI. Um GET autorizado de `/api/sessions` retorna **200** e confirma que a nova sessão ainda tem **conteúdo vazio**. Portanto não é apenas uma diferença entre ACK do cliente e uma publicação server-side já realizada.

**Causa:** a porta `publicar` de App.tsx é async, mas apenas abre a sessão e chama handleSend, que retorna void. executarPrimeiroEnvio aguarda essa Promise já resolvida e anuncia `admitida`; não aguarda publicação da mensagem nem preparação de Agir. O teste unitário usa uma porta publicar falsa e confirma a ordem dessa porta, não a ligação real do App.

**Evidência:** `sondas-browser.json` campo ack: providerRespondeuAntesDeLiberarACK=true, chamadasDuranteGate=1, PUT retido=1 e nova conversa com conteúdo `[]`; `sonda-ack-retido.png`. Código: `src/App.tsx:1469–1480`, `:2066`; `src/domain/primeiroEnvio.ts:181`.

**Risco:** interrupção nessa janela pode deixar um efeito remoto sem a mensagem publicada que o originou e tornar a recuperação/retentativa ambígua. Não foi provocada perda irreversível por crash nesta sonda; o bloqueio foi liberado após registrar a prova.

**Correção necessária:** a porta real deve devolver/aguardar admissão e publicação da mensagem no fluxo P existente antes da chamada remota e antes de limpar o draft. Erro após criação deve preservar identidade/draft ou apresentar recuperação equivalente, sem duplicar create/mensagem/run e sem caminho de persistência paralelo. Testar barreiras separadas de criação, mensagem, modo/permissão e provider. R03/R10; T04/T05/T06/T19.

### C2-RV03 — P2 — retentativa do controlador pode reutilizar a pasta errada

**Sonda do domínio real, com IO injetado:** confirmar uma sessão na pasta A e falhar controladamente em publicar. Capturar novo snapshot na pasta B, com o mesmo texto/geração, e retentar com a identidade confirmada anterior. O controlador retorna sucesso e chama publicar com a sessão/raiz **A**, embora o snapshot peça B.

`reutilizavel` verifica somente `confirmada.geracao === snapshot.geracao`; contexto/raiz e identidade lógica não entram na decisão. A geração muda apenas por edição de texto. Não é uma demonstração de escape dos guards de autorização do backend: a prova está no controlador exportado, não numa operação real contra outra pasta do usuário. Este defeito deve ser corrigido junto do handoff/retentativa real de RV02.

**Evidência:** teste S5 em `sondas-c2.test.tsx`, log/JSON `sondas-ui-domain`; `src/domain/primeiroEnvio.ts:146`, `:202`; `src/domain/landingDraft.ts:65–73`.

**Correção necessária:** vincular a identidade confirmada ao contexto/raiz e à tentativa lógica pertinente, sem renovar UUID e criar outra sessão a cada retry equivalente. Mudança legítima de contexto exige outra criação ou recusa explícita; jamais publicar na raiz anterior silenciosamente. Considerar que confirmadaRef/pending hoje são locais ao hook e não sobrevivem a remount, ao contrário do texto controlado. R03/R06; T06/T10/T14/T15.

### C2-RV04 — P2 — workspaces homônimos são distintos no DOM, mas não no uso

Os grupos têm data-workspace-path distintos — melhoria válida — porém os cabeçalhos visíveis/acessíveis são iguais e não possuem tooltip/label de caminho para distinguir as raízes. O filtro continua derivado de um Set de `session.workspace` e oferece **uma única opção repo** para duas pastas diferentes. Não é possível escolher uma delas pelo filtro atual.

**Duas sondas UI:** esperados Todos + raiz A + raiz B, obtidos Todos + repo; cabeçalhos dos dois grupos têm a mesma identificação. As asserções entregues verificam o atributo data-workspace-path, não se o usuário distingue/filtra a pasta.

**Evidência:** testes S3 (dois) em `sondas-c2.test.tsx`, stdout OPCOES/CABECALHOS em `sondas-ui-domain.log`; `src/components/SessionSidebar.tsx:476–491`, `:590–602`, `:738`; `src/domain/sessionsList.ts:144–165`.

**Correção necessária:** usar identidade de raiz também no filtro e na identificação visual/acessível, com compatibilidade honesta para preferências legadas ambíguas. Preservar sessões, grupos, ordem e capping. R12; T25/T26/T27. A limitação por label já existia antes; é requisito explicitamente não resolvido pela C-2 v2, não uma alegação de regressão nova do filtro.

### C2-RV05 — P2 — contexto ainda muda durante criação pendente

O texto fica readOnly, mas os botões Chat/Pasta continuam acionáveis. A sonda mantém onSubmit pendente, clica Pasta e observa onChangeContexto('workspace'). A opção implementada no restante do fluxo é bloqueio do draft, não nova geração independente; esses controles precisam participar do mesmo bloqueio.

**Evidência:** teste S4 em `sondas-c2.test.tsx`; `src/components/SessionLanding.tsx:318–325`. A sonda mostra callback/UI, não afirma troca da raiz da sessão já protegida pelo servidor.

**Correção necessária:** impedir mudança concorrente dos controles relevantes ou implementar isolamento de geração real e comprovado. Testar também navegação para Provedores/remount enquanto a criação está em voo, preservando identidade/lock e sem limpar outra geração. R03; T04/T05/T10/T14.

### C2-RV06 — P2 — navegação por setas no menu não foi implementada

Ao abrir modelos, o foco chega a Auto. ArrowDown não move para a opção seguinte; o handler do menu trata apenas Escape. O mesmo padrão de handler aparece nos menus de modo e permissão. Tab não substitui o comportamento de setas exigido para esses menus na SPEC.

**Evidência:** teste S6 em `sondas-c2.test.tsx`, falha com foco ainda em Auto; `src/components/SessionLanding.tsx:256–258`, `:435`, `:463`.

**Correção necessária:** reusar a navegação/foco já existente no ChatInput ou equivalente no dono compartilhado; provar setas, Enter, Escape e retorno ao acionador correto (inclusive atalho inferior). R08; T18.

### C2-RV07 — P2 — fidelidade visual ainda parcial

As screenshots Windows confirmam que o layout fechado cabe em 800×600. Isso valida a correção relatada de corte, **não** a disposição inteira exigida pelo documento 08. Na entrega, a faixa de seleção fica solta/centralizada acima do card; na referência ela é acoplada à borda superior do input. A lateral colocou Novo e um ícone de Personalizações no mesmo cabeçalho “Sessões”, em vez das entradas superiores separadas seguidas do cabeçalho/lista. A melhoria funcional da lateral existe, mas a comparação visual ainda precisa dessas correções.

**Evidência:** `screenshots-originais/c2_j1_1872x1080.png` e `c2_j1_800x600.png`, confrontadas com `especificacoes/C-2/referencias/visual/c2-20261116-35s.png` e 08. Código: `src/styles/app.css:4948` (faixa), `src/components/SessionSidebar.tsx` cabeçalho.

**Correção necessária:** alinhar a hierarquia 08 sem refazer o chassi/serviços e apresentar comparação nos viewports pedidos, incluindo zoom125% e menus abertos. Não se exige transplante de todos os pixels nem ambientes/remotos/Autopilot. R01/R12; T01/T02/T29.

### C2-RV08 — P2 — provas/documentação não fecham a matriz v2

Há oito E2E verdes, mas os nomes/cenários não correspondem às oito jornadas obrigatórias: não há prova integrada de falha após create, bloqueio de publicação da mensagem, remoção do modelo após seleção ou lateral mista com projetos homônimos/ações/F5. J6 apenas encontra uma seção Chat; a fixture de provider aceita qualquer POST e não valida o modelo do corpo. Os novos testes usam Txx que não coincidem integralmente com os IDs da matriz entregue. A combinação de quantidade verde com comentários não prova T01–T30.

O commit não atualizou os canônicos: docs/03 ainda informa C-2 como próxima SPEC a preparar, e não como implementação entregue. O template preenchido e os logs Debian citados em `/home/user/memoria-de-projeto/C-2/C-2/` não estão no material local recebido; **não alego tê-los lido**. A ausência não invalida por si os resultados locais reproduzidos, mas impede confirmar a tabela externa relatada.

**Correção necessária:** reproduzir os achados acima no caminho real, corrigir no dono, ampliar as provas que faltam e publicar resumo versionado verdadeiro nos canônicos pertinentes, sem marcar 08 como homologada. Entregar o template/logs de modo transferível. R09/R11; T19–T24/T25–T30.

## O que foi confirmado positivamente

- Pull correto, fontes limpos em 7b0292e, mesma branch e sem merge.
- App de 2889 para **2884 linhas**. Há extrações úteis: snapshot/controlador puro, regra única de seleção e hook compartilhado de catálogo. O texto controlado no App é estado de UI para sobreviver ao remount, não evidência de um novo runtime/store. Não proponho refatoração geral como correção; o problema principal é a fiação real dos ACKs/estado.
- This Computer/Copilot fixo saíram; seletor superior real, Chat ask/manual e preservação de texto na falha anterior à criação estão presentes.
- Lateral tem grupos por workspacePath para sessões normais e a entrada Personalizações chama o serviço/modal existente. Isso não resolve automaticamente homônimos em filtro/label nem toda a matriz de grupos/legados.
- Regressão E2E C-1 executada nesta revisão, inclusive criação com falha, migração e imutabilidade: **6/6 aprovadas**.

## Resultados Windows desta revisão

| Gate | Resultado e evidência |
|---|---|
| Ambiente nativo | SQLite em memória + node-pty reais: exit 0 |
| Foco do runner v2, 26 arquivos | **415 pass / 0 fail / 13 skip** (428); `gates/foco.json` |
| Quatro arquivos novos C-2 | **31/31**, incluídos no foco: arquitetura10/composer7/primeiroEnvio10/lateral4 |
| Typecheck | exit 0; `gates/typecheck.log` |
| Build | exit 0 no Windows; `gates/build.log`; sem cap manual de heap nesta execução |
| Lint src | exit 1 por **111 ocorrências**, exatamente as mesmas 111 da base b478587, sem delta de arquivo/regra/mensagem; `comparacao-lint.json` |
| E2E entregue C-2 | **8/8**, 37,5 s, scripts/spec originais, Chrome/backend reais + fixture; `e2e-c2-original.log` |
| E2E C-1 | **6/6**, 34,6 s; `e2e-c1-original.log` |
| Sondas externas UI/domínio | **5 falhas reproduzidas**, um arquivo; `sondas-ui-domain.json/log`, testes S3×2/S4/S5/S6 |
| Browser/backend/provider estrito independentes | RV01 (modelo e modo) e RV02 (ACK) reproduzidos; `sondas-browser.json/log` e screenshots |
| Ampla Windows | Não repetida: já há bloqueios funcionais concretos. O relato Debian 6→6 é atribuído à Arena, não validado aqui por uma ampla local |

Os logs E2E são textuais nesta execução; não foi produzido o JSON esperado pelo chamador externo do runner. Não confundir essa limitação do harness com reprovação dos oito/seis testes, cujo resultado completo está nos logs. O runner Completo e a comparação ampla final não foram declarados verdes. O perfil/provedor da sonda é inteiramente sintético; nenhuma API Google/NVIDIA real foi chamada.

## Reprodução e continuidade

- `testar-sondas.ps1 -Name sondas-ui-domain -Config vitest.sondas.config.mjs` executa as sondas externas. Elas importam o código real e os handlers reais; são testes de contrato negativos, não correções.
- `sondas-browser.ps1` inicia seu próprio Vite em 5213 e provider HTTP estrito em porta efêmera, reproduz perda de seleção/modo e gate de mensagem, guarda evidências e encerra os processos próprios. Nenhuma execução paga. Os dados sintéticos ficam no perfil externo criado pelo wrapper.
- `gates/metadata.json` e status preservam ambiente/retornos reais. A baseline de lint usa checkout externo b478587 indicado em `baseline-path.txt`, com junction de node_modules compartilhada; **não remover recursivamente esse checkout sem conferir o alvo da junction**.
- Falhas iniciais da própria infraestrutura externa (import ESM com path Windows e desmontagem prematura da rota Playwright) foram corrigidas nos scripts de sonda; somente a execução final íntegra de `sondas-browser.json/log` fundamenta os achados.

**Próxima ação recomendada:** devolver este parecer e as sondas à Arena para corrigir C-2 no mesmo escopo, validar cada negativo e parar novamente para homologação. Não iniciar C-3/U-1/MM-I/MM-O. Sem mudança de produção/canônicos, commit, push ou merge pelo Codex nesta auditoria.
