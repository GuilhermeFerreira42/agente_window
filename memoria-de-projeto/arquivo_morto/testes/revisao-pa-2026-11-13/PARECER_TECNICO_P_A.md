# Parecer independente da P-A — 13/11/2026

**Classificação: REPROVADA para homologação.** Há regressões reproduzidas, requisitos centrais de P-A ausentes e antecipação incompleta de P-B. Não basta atualizar os dois testes que falharam. Nenhuma correção, alteração de código do produto, edição canônica ou commit foi realizada nesta revisão.

## Base e alcance

Repositório `C:/Users/Usuario/Desktop/arena/agente_window`, branch `arena`, HEAD `6753cb6d015ce37d6b660a40200a12051a928d5b`. Foram examinadas as oito modificações rastreadas, o diff contra HEAD, seus consumidores no App/estado, o writer e o repositório de proveniência. Há também `.test-home/` não rastreado no produto; foi preservado e não utilizado nos ensaios. Não se atribui autoria ou conteúdo a esse diretório sem inspeção.

Referência de aceite: [SPEC P](../../../replanejamento-2026-11-13/SPEC_PERSISTENCIA.md), especialmente §§2/5/8, e a delimitação [F, P-A/P-B/P-C](../replanejamento-2026-11-13/F_PLANEJAMENTO_E_DEPENDENCIAS.md:33). O mandato de execução anexado ao pedido era dirigido ao implementador anterior; nesta rodada prevalece a autorização expressa de revisão, sem correções. As skills operacionais foram usadas para investigação e registro, sem criar requisitos no produto.

**Convenções:** “reproduzido” indica ensaio desta revisão; “verificado no código” indica análise estática; “risco” indica consequência possível com condições declaradas. Não houve acesso ao banco pessoal, reprodução no perfil pessoal ou homologação humana.

## Resultado das verificações

| Execução | Resultado | Interpretação |
|---|---|---|
| Testes existentes, Node oficial 26.13.0 | 15 passam / 10 falham | Os 10 falham por ABI incompatível do SQLite nativo instalado: módulo 137, runtime exige 147. Não contam como 10 defeitos funcionais demonstrados. |
| Mesmos testes, Node 24.16.0 compatível com o binário instalado | 23 passam / 2 falham, em 25 | Servidor: 10/12; cliente: 5/5; aviso/recuperação: 8/8. Rodada diagnóstica, fora do runtime oficial. |
| Sondas independentes finais, Node 24.16.0 | 22/22 passam | 13 servidor, 8 cliente/hook, 1 migração. A maioria **afirma contraexemplos**; verde confirma o defeito descrito, não aprova o produto. |
| Typecheck de `tsconfig.app.json`, Node 26.13.0, `--noEmit --incremental false` | Falha | `index.ts:517`: TS2304, `readFile` não definido. |

Logs: [runtime oficial](testes-existentes.log), [rodada compatível](testes-existentes-node24.log), [sondas finais](sondas-finais.log), [tipos](typecheck.log). Testes externos: [servidor](servidor.test.ts), [cliente](cliente.test.tsx), [migração](migracao.test.ts). Configuração em [vitest.review.config.mjs](vitest.review.config.mjs). As sondas importam os módulos atuais do produto; não utilizam uma implementação alternativa do backend.

Todos os perfis, workspaces de ensaio, stages, SQLite/WAL e arquivos de configuração usados nos testes ficaram em `revisao-pa-2026-11-13/ensaio/`, fora do repositório. `AGENTE_WINDOW_DATA_DIR`, `AGENTE_WINDOW_TEST_HOME`, `AGENTE_WINDOW_PROVIDERS_PATH`, `AGENTE_WINDOW_SETTINGS_PATH`, `AGENTE_WINDOW_PERSONALIZACOES_PATH`, `TEMP` e `TMP` foram desviados explicitamente. Servidores HTTP escutaram portas efêmeras no loopback; não foi utilizado o aplicativo 5174. Não houve instalação/rebuild de dependências.

Limitações: não foi executada suíte global, build, inferência, navegador real ou reinício abrupto de processo. A incompatibilidade nativa impede aprovação no Node oficial com esta instalação. Ensaios iniciais de sondas tiveram um mock nativo ineficaz e depois uma fixture de migração inválida; logs foram preservados como tentativas, excluídos do resultado final. A falha de publicação final foi provocada fisicamente na fixture, não por aquele mock.

## Achados que bloqueiam o aceite

### R1 — Alta: o save apaga eventos já gravados

**Regressão reproduzida, S07.** [index.ts:494](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/index.ts:494>) ainda calcula os `eventos` do servidor, mas [a serialização nova, linha 509](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/index.ts:509>), grava somente `entries`. O HEAD publicava `[...entries, ...eventos]` pelo writer existente. A sonda cria uma conversa, acrescenta um `agir_event` válido no JSONL e faz um PUT aceito: o evento desaparece do arquivo.

Impacto: perda efetiva de eventos persistidos, mesmo em save HTTP 200. Pode comprometer reconstrução do histórico operacional; a extensão desse efeito sobre cada cartão/recibo não foi ensaiada. Não se está revisando ou implementando M1–M8: exige-se preservar seus dados já existentes, conforme P-T09.

**Correção necessária:** conservar eventos e sua identidade/ordem pelo caminho coordenado já existente; adicionar regressão com evento server-side realista. Não remover essa preservação para simplificar P-A.

### R2 — Alta: revisão confirmada não é inicializada na hidratação

**Regressão reproduzida, C01 e S11.** [loadPersistedSessions, linha 44](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/services/sessions/sessionsClient.ts:44>) retorna sessões sem registrar suas revisões confirmadas. [persistSession, linha 122](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/services/sessions/sessionsClient.ts:122>) usa os mapas vazios e envia `expectedRevision: 0`, mesmo que o snapshot hidratado tenha revisão 12. O App carrega pelo primeiro método e não chama `resumeSessionPersistence` na hidratação.

S11 usa GET e PUT reais do backend com o cliente real, alterando apenas o endereço relativo para a porta de ensaio: editar a conversa hidratada produz 409. Isso ajuda a explicar conflitos após recarregar, mas não prova a causa do 409 específico do perfil pessoal fornecido pelo usuário.

**Correção necessária:** estabelecer a base confirmada a partir da hidratação/ACK autoritativo antes de enviar. Manter a geração local separada; não usar a revisão remota de um conflito como autorização para sobrescrever.

### R3 — Alta: criação/atualização e idempotência estão incompletas

**Reproduzido, S01–S04/S09/S10/S12; verificado no código.** [PUT, linha 834](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/index.ts:834>) continua criando uma identidade ausente. O cliente sempre usa PUT, inclusive para cópias; o POST acrescentado não foi integrado. O POST repetido para a mesma tentativa retorna 409, sem reconhecer a criação confirmada. Consulta GET por identidade retorna 404.

O CAS por base funciona no caminho existente: duas atualizações válidas na mesma base produzem um 200 e um 409. Entretanto, [a revisão final, linha 482](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/index.ts:482>), ainda é escolhida pelo contador enviado pelo cliente: base 1 + contador 9000 publica revisão 9000. Contador alto **não contorna uma base divergente**; o problema comprovado é a autoridade sobre a revisão final e o requisito indevido de contador local, não ausência total de CAS.

`mutationId` é apenas validado como string não vazia e colocado numa intenção depois removida. Não há consulta de operação já confirmada, último ACK persistido ou unicidade de mutation no schema. Repetir exatamente um PUT confirmado resulta em 409. A resposta não vincula sessão/mutation/revisão num ACK verificável. Ausência de `expectedRevision` pode virar 500 genérico em vez de erro de contrato 4xx.

**Correção necessária:** integrar criação distinta e idempotente; impedir PUT-criação; formalizar validação/compatibilidade de IDs e DTOs; calcular revisão no servidor; reconhecer reenvio da mesma tentativa confirmada; devolver/consultar confirmação suficiente por identidade. Persistir o mínimo necessário ao contrato P-A sem antecipar o protocolo completo de P-B. Não exigir agora tombstone/limpeza integral de P-C.

### R4 — Alta: a fila do cliente descrita no relato não existe

**Reproduzido, C02–C05.** [persistSession e keepalive](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/services/sessions/sessionsClient.ts:122>) chamam fetch diretamente. Dois saves e um pagehide entram antes do primeiro ACK, usando a mesma base confirmada. Não há uma operação corrente mais um snapshot coalescido. Um dos próprios saves pode provocar conflito nos demais.

[O hook, linha 55](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/services/sessions/useSessionPersistence.ts:55>), reenvia todas as sessões não draft e sem issue quando o array muda; mudar A também reenvia B intacta. Após transporte incerto, nova chamada gera outro `mutationId`, sem consultar ACK. Mapas de revisão e contadores de tentativas não equivalem a uma fila nem ao acompanhamento de dirty por sessão.

**Correção necessária:** fila única por sessão, coalescência dos snapshots ainda não enviados, dirty por sessão/geração, confirmação da geração correta e pagehide subordinado à mesma autoridade. Conservar a tentativa lógica em resultado incerto e consultar seu estado antes de reenviar/criar operação nova.

### R5 — Alta: indisponibilidade continua exigindo cópia

**Lacuna preexistente não corrigida, reproduzida em C05.** `recordFailure` muda a mensagem conforme a causa, mas todas as falhas criam a mesma issue; o filtro exclui indefinidamente a sessão do autosave. [O aviso](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/services/sessions/SessionPersistenceNotice.tsx:11>) só oferece “Salvar uma cópia separada”. Não existem “Tentar novamente” na mesma conversa e “Recarregar versão salva” para conflito verdadeiro.

**Correção necessária:** estados/ações distintos para indisponibilidade e conflito, retry seguro da mesma identidade após verificar o resultado incerto e opção explícita de recarregar remoto com proteção das edições. O banner deve refletir o estado real, não apenas variar o texto.

### R6 — Alta: recuperação remove a origem da UI e deixa mapa órfão

**Regressão de integração demonstrada, C07.** [O hook, linha 106](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/services/sessions/useSessionPersistence.ts:106>), agora sempre chama `onRecovered(copy, source, undefined)`. [O consumidor existente no App, linha 238](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/App.tsx:238>), remove a origem sem edição concorrente, mas mantém sua entrada em `activeChatBySession`. [O assert, linha 263](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/domain/sessionState.ts:263>), lança exatamente `Active chat map references an unknown session: <id>`.

A sonda usa hook e assert reais e aplica as mesmas transformações do callback do App; não monta o App completo em navegador. Portanto, demonstra o mecanismo e a mesma exceção do relato, sem afirmar que inspecionou o estado pessoal que a causou. O 409 é um evento separado; não é condição suficiente, sozinho, para produzir o assert.

O original remoto não foi excluído do banco por esse callback, mas some do estado da tela, e a exceção pode derrubar o App. A nova expectativa do teste de aviso retirou a exigência de mostrar o snapshot remoto e passou a aceitar apenas a cópia; seu harness não tem o mapa de chats nem o assert do App, por isso os 8 testes verdes não protegem esta integração.

**Correção necessária:** inserir a cópia confirmada sem remover indevidamente a versão original; manter seleção, mapas, browsers e abas coerentes com as identidades presentes. Testar integração do consumidor com o hook. Não ocultar o assert ou apenas adicionar um error boundary para considerar o defeito resolvido.

### R7 — Alta: destino da recuperação é instável; ACK pode ficar oculto

**Reproduzido, C06/C08; verificado no código.** `recoveryMutationId.current` recebe UUID novo por clique, não é transmitido como identidade da recuperação e é limpo no finally. `createRecoveryCopy` gera outro ID a cada tentativa. Se o backend aceitar uma cópia e a resposta se perder, a tentativa seguinte cria segunda cópia. C06 demonstra duas identidades aceitas no modelo de transporte sintético; não simula perda de pacote no Windows.

Remover a dependência de GET global foi uma melhoria pontual, mas [a linha 99 do hook](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/services/sessions/useSessionPersistence.ts:99>) remove o backup local antes de publicar a cópia na UI. Se `localStorage.setItem` falha nessa limpeza, o catch informa recuperação falha e não chama o callback, embora o servidor já tenha confirmado. `persistSession` continua retornando `Promise<void>`, ao contrário do comentário que diz receber a sessão salva.

**Correção necessária:** conservar ID de destino e chave lógica entre tentativas incertas; reconhecer o ACK e mostrar a cópia independentemente de GET global e da limpeza local. Falha de limpeza não pode converter commit confirmado em falha de save. Manter edições ocorridas durante o pedido no original local — o teste existente desse caso continua passando e deve ser preservado.

### R8 — Alta: protocolo antecipado de P-B não oferece as garantias alegadas

**Escopo excedido; falhas de fronteira reproduzidas em S05/S06/S08; demais propriedades verificadas no código.**

| Exigência do protocolo proposto na SPEC | Implementação observada |
|---|---|
| Stage completo antes de registrar intenção | Intenção inserida antes de mkdir/write do stage. |
| Digest antigo efetivo e erro distinguido de ENOENT | `readFile` não importado; ReferenceError é engolido pelo catch, deixando digest antigo nulo. |
| Base e digest conferidos antes de substituir destino | Confere apenas `updatedAt` do catálogo; não confere bytes do destino. S08 altera fisicamente o alvo na fronteira de publicação e o save o sobrescreve. |
| Writer coordenado existente | Save passa a usar `writeFile`/`rename` diretos, fora de `withTranscript`; a fila de sessão permanece, mas não substitui a coordenação de todos os leitores/escritores do arquivo. |
| Catálogo/origens/ACK/finalização numa transação | Catálogo/origens têm sua transação atual; `deleteWriteIntent` ocorre depois, separadamente. Sem ACK durável. |
| Plano de origem e intenção suficientes para retomar | Intenção não armazena plano de origem nem é consumida para reconciliar; `getWriteIntent` é importado mas não chamado no fluxo. |
| Leitura bloqueia/reconcilia intenção pendente | GET continua lendo catálogo+JSONL diretamente; novo save pode sobrescrever a intenção pelo upsert. |

**S05:** foi movido temporariamente o stage sintético imediatamente antes do rename, provocando ENOENT real. O request retornou 500 e conservou o catálogo e o JSONL antigos — aspecto positivo da ordem de publicação. Após restaurar fisicamente o stage, GET não reconciliou nem encerrou a intenção.

**S06:** um trigger SQLite de fixture rejeitou o UPDATE do catálogo depois do rename. O request retornou 500; o catálogo conservou título/revisão antigos e o JSONL já continha mensagem nova. GET retornou 200 com essa combinação. Um novo save na base antiga foi aceito e eliminou/substituiu a intenção anterior. Essa janela JSONL→SQLite já existia no HEAD; a novidade não a resolveu e não permite alegar publicação recuperável. O ensaio injeta falha SQL, não crash de processo.

**Correção necessária no escopo atual:** retirar ou isolar a antecipação de P-B da entrega P-A, preservando os arquivos/intenções eventualmente produzidos por ela antes de qualquer alteração futura. Reutilizar o writer existente e terminar os contratos mínimos P-A. Não autorizar implicitamente uma implementação completa de P-B para “consertar P-A”. Se o proprietário decidir conservar esse protocolo agora, será necessária mudança explícita de escopo, migração/rollback e provas de todas as fronteiras; isso não foi aprovado por este parecer.

### R9 — Alta, condicional: migração apaga intenções e deixa a tabela ausente

**Reproduzido em fixture, M01.** [database.ts:75](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/database.ts:75>) detecta `REFERENCES` no DDL de uma versão anterior da própria tentativa e executa `DROP TABLE session_write_intents`. A criação da tabela já ocorreu antes desse bloco; não é repetida depois. Resultado: intenções apagadas e `getWriteIntent` falha com `no such table` nessa inicialização.

Não se afirma que o perfil pessoal possua esse schema intermediário; ele não existia no HEAD de referência. A sonda prepara exclusivamente esse estado sintético. **Correção necessária:** nenhuma migração pode descartar planos pendentes sem preservação/reconciliação. Evitar levar a migração de P-B para P-A; se houver dados dessa tentativa, desenhar transição segura antes de removê-la.

### R10 — Alta no processo de teste: reset destrutivo sem barreira de perfil

**Verificado no código.** O `beforeEach` de [index.test.ts:164](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/index.test.ts:164>) passou a chamar [resetDatabase](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/database.ts:319>), que tenta apagar o banco do caminho resolvido e seus WAL/SHM, sem exigir fixture ou variável de isolamento. Na ausência de `AGENTE_WINDOW_DATA_DIR`, esse caminho é o perfil real. `AGENTE_WINDOW_TEST_HOME` sozinho não desvia `getAppDir`.

Não se testou esse risco no perfil real. Nesta revisão todas as variáveis foram fixadas antes de carregar os módulos. **Correção necessária:** isolar por construção cada fixture e impedir reset/remoção sobre caminho padrão/pessoal; separar fechar conexão de destruir fixture. Não deixar a segurança depender de quem executa lembrar de configurar o ambiente.

## Investigação dos dois testes falhando

| Teste | Causa reproduzida | Classificação e ação |
|---|---|---|
| `serializes two rounds of 16 PUTs…` | O helper só conhece a revisão depois do ACK. Dispara 16 PUTs sem base na primeira rodada; os subsequentes ao primeiro encontram registro existente e recebem 500 por `expectedRevision` ausente. A expectativa adicional de vencer o marcador 15/revisão 16 pressupõe autoridade do contador do cliente. | **Teste parcialmente desatualizado + defeito novo de resposta contratual + P-A incompleta.** Criar primeiro, obter base e então competir com operações válidas na mesma base. Aceitar um vencedor, conflitos explícitos e snapshot íntegro; não pressupor maior contador. Manter teste separado de payload inválido com 4xx. S04 prova o caso básico correto; S12 reproduz o 500. |
| `does not advance SQLite metadata when transcript publication fails` | O mock lança em `writeTranscript`; o novo save não chama essa função. Nenhuma falha é injetada, o save retorna 200 legitimamente para a operação que de fato executou. | **Injetor de falha desatualizado pelo novo caminho; o requisito continua válido.** Não trocar a expectativa para 200 nem apagar a proteção. S05 exercita rename realmente falhando e comprova preservação do estado anterior nessa fronteira. S06 mostra a fronteira SQL seguinte ainda inconsistente. A aprovação exige cobertura efetiva do caminho final escolhido para P-A. |

Logo, “são testes legados” não é um parecer suficiente. Um deles mistura premissa antiga com erro contratual real; o outro deixou de provocar o erro que deveria medir.

## Cobertura da SPEC e limites de escopo

| Item | Situação |
|---|---|
| CAS exato na fila existente | Parcial: funciona para base válida; contador final, hidratação, validação e ACK precisam correção. |
| Criação distinta/idempotente | Não entregue ponta a ponta. POST isolado; cliente e PUT mantêm criação antiga. |
| Fila/coalescência/dirty por sessão | Não entregues. |
| Retry da mesma conversa após indisponibilidade | Não entregue; permanece cópia obrigatória. |
| Recuperação independente de GET global | Melhoria parcial, com regressão no App, destino instável e falha de limpeza ocultando ACK. |
| Preservar edições durante recuperação | Teste existente passa; preservar esse comportamento. |
| Drafts e preservação durante hidratação | Não demonstradas como corrigidas. O hook continua excluindo drafts; App ainda substitui a lista ao concluir GET. Exigem aceite direcionado, sem afirmar perda pessoal ou exigir automaticamente persistir todo draft vazio. |
| PT-BR no perímetro | Parcial: aviso principal traduzido; título `(recovered copy)` e mensagens de erro/contrato em inglês permanecem. |
| Preservar mensagens/privacidade/ferramentas | Testes nominais existentes passam; evento server-side sofre a regressão R1. |
| P-B | Antecipada por schema/intent/stage/publicação, sem reconciliação ou prova de crash. |
| P-C | Não identifiquei implementação nova de tombstone, lifecycle ou limpeza retomável. DELETE é essencialmente o anterior. |

**Risco de recriação após excluir, S13:** DELETE seguido de PUT tardio recria a mesma identidade. É comportamento preexistente e P-C permanece pendente; não rotulá-lo como regressão nova nem exigir toda P-C nesta rodada. Contudo, manter PUT-criação também contraria a separação mínima exigida já em P-A. Corrigir essa fronteira agora não equivale a declarar exclusão idempotente completa.

Leitura parcial de catálogo, ENOENT indevido e recuperação de crash pertencem principalmente a P-B. Permanecem fora do aceite de P-A; o novo protocolo não pode ser apresentado como se já os resolvesse. Não foram identificados novos frameworks, dependências obrigatórias, segunda interface de Personalizações ou alterações deliberadas do programa M1–M8; a perda de eventos é uma regressão transversal do save, não uma entrega autorizada de memória.

## Condições objetivas para nova revisão

1. Remover a regressão de eventos e o erro de compilação; preservar dados e autoridade existentes.
2. Completar P-A: base inicializada na hidratação, revisão do servidor, criação distinta, ACK/idempotência, fila/coalescência/dirty e consulta por identidade.
3. Entregar retry da mesma conversa e ações próprias para conflito, sem promover base remota silenciosamente.
4. Conservar uma identidade de recuperação através de transporte incerto; tornar ACK visível mesmo com falha local; manter original/seleção/mapas coerentes e edições concorrentes preservadas.
5. Recolocar P-B na fatia prevista, com cuidado explícito para intenções/stages já existentes. Não apagar tabelas/arquivos para “voltar” sem transição avaliada.
6. Tornar testes seguros por construção; corrigir as duas sondas existentes sem reduzir as garantias; acrescentar os casos de regressão acima ao caminho final.
7. Alinhar a dependência nativa ao Node oficial em etapa autorizada e repetir os testes pertinentes/typecheck nesse runtime, com perfil descartável. Só depois submeter à homologação humana da P-A.

**Ponto de parada:** parecer entregue; nenhuma correção autorizada/executada. Aguardar autorização do proprietário. Não avançar para P-B, P-C, canônicos, commits ou homologação do programa de memória.

## Rastreabilidade e preservação

[Manifesto inicial](manifesto-inicial.json) registra HEAD, branch, status, SHA-256 dos oito arquivos alterados e dos nove canônicos. [Diff capturado](implementacao.diff) documenta a implementação examinada. [Verificação final](verificacao-final.json) compara os mesmos itens ao encerrar. Os artefatos de teste e este parecer estão somente na memória operacional, fora do Git do produto. Resultados históricos de E0/E1 e de outros agentes não foram sobrescritos.

**Conferência final executada: `identical: true`.** HEAD, branch, status e os 17 hashes comparados permaneceram iguais aos do início da revisão. Os oito arquivos modificados foram preservados byte a byte; os nove canônicos também. Nenhum commit criado.
