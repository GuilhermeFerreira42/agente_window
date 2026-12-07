# Continuação do saneamento do App.tsx

**Spec de execução revisada em 07/12/2026. Aguardando liberação do proprietário.** Base verificada: branch `arena`, commit `f6edc17` ou descendente compatível. O commit `dd58b2b` já é ancestral da base. Use a [especificação original](ESPECIFICACAO.md) como referência para os quatro recortes e leia os canônicos indicados pelo `AGENTS.md` no repositório do produto. Esta continuação detalha as responsabilidades que ainda precisam ser avaliadas ou extraídas. Os caminhos de código abaixo partem de `platform/apps/workbench-v2/src`.

## O que já está integrado

- O `useSessionCoordinator` possui catálogo, seleção e hidratação. `useSessionPersistence` e `sessionWriteQueue` já cuidam da gravação e da confirmação de publicação. Na hidratação principal, `sanarCartoesAposF5` expira cartões de aprovação pendentes.
- `executarPrimeiroEnvio` e `useLandingSubmission` já cuidam da sequência de criar, persistir e publicar e do controle da tentativa. O coordenador já decide o arquivamento.
- `shell/abas.ts`, `useFaixaDeAbasNativas` e o Explorer já possuem as máquinas de abas, editor e split. `createLayoutSync` já define a captura e a restauração do layout.
- `enviarMensagemComAnexos`, `pararExecucoes`, `retomarAnexos` e o cliente de Agir já oferecem os respectivos fluxos e o transporte. O App ainda mantém o registro, compõe a execução e aplica os eventos.

## Ordem de implementação

### 1. Troca de sessão e guarda de edição

**Origem.** `App.tsx`, `selectSession`, `editorFilesSaved`, `markNestedChatRead`.

**Mudança.** Centralize a guarda de edição no fluxo de navegação do shell, usando a API pública do Explorer por portas injetadas. A política deve receber a intenção de navegação e a informação de edição pendente, incluindo os grupos da sessão. O coordenador permanece dono da seleção. O App liga os botões ao comando e apresenta o aviso. Preserve a condição existente de cada chamador: troca de sessão a partir da landing, Nova sessão, seletor de pasta, envio inicial e navegação de histórico têm guardas em posições diferentes. Preserve a promoção passiva de uma sessão vizinha e a marcação de chat como lido sem colapsar o grid. Se um manipulador só delega, deixe-o no App.

**Prova.** Teste duas sessões com grupos distintos: edição pendente bloqueia cada caminho coberto, edição salva libera a ação, e uma hidratação atrasada não reassume a seleção. Rode `sessionRecovery.test.ts`, `sessionsList.test.ts` e `sessao_01_sessions_core.spec.ts` em perfil isolado. Verifique F5 e a promoção passiva de um peer sem restaurar layout indevidamente.

### 2. Abas e sincronização de layout

**Origem.** `App.tsx`, `closeEditorTab`, `motivoSemDivisao`, `handleSplitEditor`, `handleOpenToSide`, a projeção `abasProjetadasDoModulo` e o efeito que instala `createLayoutSync`.

**Mudança.** Use o shell como dono do roteamento de fechamento e das decisões de split e projeção. O App injeta as capacidades públicas do Explorer e monta os slots. Preserve o roteamento de abas do Explorer por `requestCloseTab`, a proteção de abas nativas, o caso sem editor montado, os eventos de dirty e split e a restauração do layout por sessão. Se extrair a instalação do sincronizador, mantenha seu ciclo de vida e a diferença entre troca explícita e promoção passiva. Conserve no App a visibilidade e a montagem de painéis que sejam apenas apresentação. O terminal humano e seus PTYs ficam intactos.

**Prova.** Rode `shell/abas.test.ts`, `faixaDeAbasProtecao.test.tsx`, `sessionLayoutSync.test.ts` e `sessao_04_layout_controller.spec.ts`. Em perfil descartável, confira que pedido sem corpo central montado preserva a aba, que a última vista suja é protegida, que ocultar o terminal conserva sessão e histórico e que o Workbench opera com IA desligada.

### 3. Registro, início e eventos de execução

**Origem.** `App.tsx`, `agirAtivas`, `iniciarAgirReal`, `criarOuvintesAgir`, `mexerFerramentas`, `mexerContinuar`, `ordemCartao` e os pontos de entrada Iniciar, Parar e Continuar.

**Mudança.** Crie o coordenador cliente em `services/sessions/execucaoDeConversa.ts`, com vida útil da instância do Workbench. Ele é o único dono do registro de execuções. O App chama os comandos e recebe projeções e atualizações direcionadas por sessão, chat e resposta. Aproveite `pararExecucoes` com acesso ao mesmo registro. Mantenha o transporte SSE e a validação de autorização da Casa Agir nos módulos atuais. Preserve as chaves de fluxo, a distinção entre uma nova execução e a reabertura do mesmo fluxo, a confirmação de publicação antes do envio e a possibilidade de cancelar enquanto a preparação ainda está pendente.

**Eventos atrasados.** Registre o controle antes da preparação assíncrona e use a identidade local da execução para validar os efeitos e as remoções do registro. A execução antiga só pode remover a entrada que ainda lhe pertence. Preserve a identidade emitida pelo servidor para cancelamento e decisões de ferramenta. Antes da extração, caracterize o comportamento do código atual no cenário de substituição. Se a falha de sobrescrever ou apagar o controle novo for reproduzida, corrija-a em commit separado, com teste específico, antes de migrar os ouvintes. Cubra resultado final, erro, teto e eventos de texto e mídia. A checagem atual por símbolo na medição de contexto não é prova de proteção dos demais eventos.

**Prova.** Use um transporte simulado controlável. Inicie A, substitua por B no mesmo chat e entregue depois o final ou erro de A. B deve continuar registrada, ser cancelável e receber só os eventos que lhe pertencem. Rode também com dois chats, trocando o chat visível enquanto uma execução conclui na origem, e com cancelamento antes de abrir o transporte. Rode `pararExecucoes.test.ts`, `chatStreamingFatia09.test.tsx` e `autorizacaoMultimodal.test.ts`.

### 4. Regeneração, decisões de ferramenta e operações de sessão

**Regeneração e envio.** Em `handleSend` e `handleRegenerate`, leve as decisões do ciclo ao coordenador da etapa anterior e reutilize o serviço de anexos. As validações assíncronas continuam lendo o contexto atual a cada fronteira. Se o usuário muda de conversa enquanto a confirmação da regeneração está pendente, o aceite tardio deve encerrar a tentativa sem iniciar execução e sem alterar nenhuma resposta. Se a regeneração já começou, a troca de conversa preserva o resultado na conversa de origem. Teste essas duas situações separadamente, inclusive com um anexo sintético com recibo. Preserve a publicação antes do envio e a revalidação do servidor.

**Cartões e timers.** Mova `decidirFerramenta`, `decidirAguardarComando` e `decidirContinuar` para o mesmo coordenador de execução, preservando cada contrato. Resposta recusada expira o cartão conforme o fluxo existente. Continuar reabre a mesma bolha e o mesmo fluxo. `handleApprove` e seu timer de apresentação são um fluxo local distinto de **Permitir** e **Negar** nas ferramentas reais. Preserve também o timer por chat, sua limpeza nos pontos atuais e a ausência de duplicação. Não introduza chamada ao servidor no fluxo local. Rode `sanar.test.ts`, os cenários pertinentes de `rotas.test.ts` e testes de aprovação, recusa, expiração, decisão tardia e retomada. Cartões expirados no F5 já estão cobertos. Se houver dúvida sobre uma sessão persistida em `working` sem execução recuperável, primeiro reproduza no caminho principal. A rotina de sanitização das cópias de recuperação não deve ser aplicada em massa como parte da extração.

**Operações de sessão.** Em `handleLandingSubmit`, `abrirSessaoCriada` e `handleToggleArchived`, mova somente decisões que ainda escapam dos donos existentes. Reutilize `useLandingSubmission` para a tentativa e `useSessionCoordinator` para transições. O shell e o coordenador de execução preservam o ciclo dos respectivos recursos. Mantenha avisos e montagem no App quando forem apenas composição. Não altere a exclusão ou a Lixeira. Prove que falha de publicação conserva o rascunho e a identidade da tentativa, e que arquivar e desarquivar preserva mensagens e anexos após F5. Rode `c2PrimeiroEnvio.test.tsx`, `sessionsManagement.test.ts` e `SessionLanding.test.tsx`.

## Linha de base e execução dos testes

- **Conferido nesta revisão:** na base `f6edc17`, 31 de 31 testes focados passaram no Windows com Node 26.13.0, em `sessionRecovery`, `sessionLayoutSync`, `pararExecucoes`, `sanar` e `chatStreamingFatia09`. O streaming emitiu avisos de canvas e da descoberta de raiz pela fixture. Os cenários novos e a homologação integrada ainda precisam rodar.
- **Durante a implementação:** no diretório do Workbench, use o runtime de `platform/runtime.json`. Rode `npm run typecheck`, `npm run build`, lint dirigido com `npm exec -- eslint <arquivos>` e os focados com `npm test -- <arquivos-de-teste>`. Compare falhas e skips com o mesmo comando na base. Ao final, rode a regressão integrada.
- **Windows:** use `platform/scripts/preview-isolado.ps1`, a configuração `PLAYWRIGHT_BASE_URL` para a porta dedicada e um perfil descartável. Antes de gravar fixtures, comprove o diretório de dados efetivo. A porta de uso diário fica fora da bateria. Rode `sessao_01_sessions_core.spec.ts`, `sessao_02_sessions_list.spec.ts` e `sessao_04_layout_controller.spec.ts` no ambiente isolado e acrescente provas determinísticas para concorrência e execução.
- **Suítes legadas:** `agir_fatia10.spec.ts` usa caminho POSIX fixo e cabeçalho `Origin` com porta fixa. Só conte seu resultado depois de uma adaptação isolada e validada. Se isso não for necessário ao refactor, cubra os critérios com fixtures portáveis no Windows e registre o legado como fora da rodada. Qualquer teste de exclusão usa apenas conversa descartável.
- **Homologação:** siga os quatro passos do documento 08. Acrescente os casos de execução substituída, troca durante confirmação, troca com execução em andamento e aprovação manual. Use provedor simulado para concorrência controlada e arquivos sintéticos para mídia. Evidência em outro sistema não encerra a validação Windows.

## Critério de avanço e devolução

Cada etapa termina quando há dono claro para as decisões alteradas, regressões comprovadas e um checkpoint local reversível. Uma etapa comprovadamente já atendida pode ser encerrada com a evidência correspondente. A quantidade de linhas é um indicador. O App pode manter composição, predicados de apresentação e conexões de interface. O aceite técnico exige verificar o comportamento e a autoria do estado, sem travas genéricas sobre palavras ou sobre a presença de condicionais.

Se uma etapa exigir mudar um comportamento visível, permissões, formatos persistidos, área congelada ou operar sobre dados reais, registre o bloqueio e conclua o que for independente. Preserve o CRUD do Chat já homologado e os botões **Permitir** e **Negar**. Terminal no Chat, execução de comandos pelo agente no Chat, escrita externa, MM-I, MM-O, voz e multiagente ficam fora desta etapa.

Entregue SHA da base e final, tabela antes/depois, commits e rollback, comandos, resultados por cenário e pendências. Atualize os canônicos existentes e a memória conforme os resultados. A revisão do Codex precede a homologação humana. Push e merge da implementação exigem autorização própria.
