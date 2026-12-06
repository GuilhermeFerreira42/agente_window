# Revisão da reentrega C-3a — 554f400

**Conclusão: ainda reprovada para homologação.** A correção avançou e as regressões do parecer anterior passaram no Windows. Restam problemas reproduzidos de integridade e concorrência, além de três impedimentos da validação Windows. Não recomendo merge nem avanço para C-3b nesta revisão.

Pull solicitado pelo proprietário executado com `git pull --ff-only origin 0f2e5de2-agente-window`, de `df86f6d` para `554f400`. Árvore estava limpa e foi preservada. Nenhuma correção de implementação, commit, push ou alteração de canônico foi feita pelo revisor. Referência normativa: pacote C-3a existente e parecer de `df86f6d`, não novos requisitos de segurança.

## 1. O que foi confirmado e o que foi executado

| Prova local — Windows / Node 26.13.0 | Resultado |
|---|---|
| Regressões `attachments/probes.test.ts` | **19/19 aprovadas**. Os cenários incorporados do parecer anterior ficaram verdes. |
| `server/localBoundary.test.ts` | **7/7 aprovados**; total dessa execução 26/26. |
| Runner original da SPEC, modo foco | **177 aprovados, 2 testes falhos, 0 pulados, mais 1 suíte que não coletou testes.** 179 testes foram coletados; os 20 de `store.test.ts` ficaram impedidos. Exit 1. |
| Sondas independentes desta revisão | **5 expectativas reprovadas**, reproduzindo S01–S05 abaixo. Não fazem parte dos totais da Arena e não são implementação corrigida. |
| Runner Windows E2E fornecido, suíte completa | E01–E04 passaram; **E05 falhou**; E06–E10 não executaram devido ao modo serial. |
| E06–E10 executados separadamente, sem mudar o código | **5/5 aprovadas**. |
| E05 executada isoladamente em perfil novo | **1/1 aprovada**. A falha da primeira execução permanece evidência de intermitência; não virou uma suíte completa 10/10. |
| Ampla baseline/current, tipos, build e lint | Não repetidos nesta revisão. Os resultados Debian apresentados são relatos da Arena, não resultados Windows confirmados pelo revisor. |

Perfis/dados/arquivos de teste externos e sintéticos. Sem APIs pagas ou dados preexistentes do usuário. A 5174 não foi encerrada; E2Es criaram seu próprio servidor local na 5214 e o encerraram ao final. As sondas usam disco/SQLite reais, porta Lixeira sintética em S02 e funções de domínio/servidor reais, sem alegar que são provas de UI. As fixtures de Lixeira entregues pela Arena utilizaram o adapter Windows real: somente arquivos sintéticos foram movidos; a pretensão de desvio para XDG temporário não vale no ramo Windows e precisa ser corrigida nos testes.

## 2. Bloqueios de produto reproduzidos

Caminhos abaixo relativos a `platform/apps/workbench-v2/`, na revisão analisada. **P1** significa problema essencial de dados/funcionamento que impede o aceite, e não solicitação de proteção hipotética.

### R1 — P1 — arquivos diferentes de mesmo nome e tamanho cruzam identidade e download (S01)

`src/server/session-persistence/attachments/estoque.ts:151` calcula `artifactId` com sessão/chat/nome/tamanho. Não inclui identidade da tentativa nem identidade própria gerada para cada arquivo. `catalogo.ts`, `upsertArtigo`, ignora o novo conteúdo no conflito de ID e só atualiza vínculo de mensagem/parte.

**Prova:** dois uploads distintos de `relatorio.txt`, ambos com três bytes: primeiro `AAA`, segundo `BBB`. Os dois retornaram **o mesmo artifactId**. O segundo produziu outro arquivo físico, mas o ledger continuou apontando para o primeiro. O download do ID retornado para o segundo devolveu **AAA**, não BBB. O recibo do segundo trazia SHA de BBB enquanto o ledger mantinha SHA de AAA. O caso é comum ao anexar uma versão editada de um arquivo.

O H15 entregue varia também o tamanho (3 contra 4); por isso passa sem detectar esse problema.

**Correção mínima:** identidade única, persistida por tentativa/artefato; replay do mesmo uploadId reutiliza esse registro. Não deduplicar por nome/tamanho nem construir outro mecanismo global de hash. Conferir a correspondência de upload/artefato no commit. Acrescentar teste dos mesmos nomes e tamanhos com bytes diferentes, verificando ambos downloads, recibos e registros após restart. R04/R07/R09; preservação de conteúdo, não preferência estética.

### R2 — P1 — dois recebimentos simultâneos apagam o stage do escritor vencedor (S05)

`estoque.ts:312–316`: o estado é lido antes do `await mkdir`; dois PUTs iniciados juntos podem observar `admitido`. Ambos passam e tentam abrir o mesmo stage. `wx` protege a abertura, mas o tratamento do perdedor faz `unlink(stagePath)` (`:356`), removendo o arquivo do outro escritor. O ramo que pretende identificar disputa por `PayloadGrandeError.disputaStage` não trata o erro real `EEXIST`.

**Prova:** dois recebimentos reais para a mesma tentativa, um stream controlado por gate. Nenhum concluiu. O perdedor falhou com EEXIST e removeu o stage; o outro falhou com ENOENT. Tentativa terminou `falhou`. A proteção de dois escritores foi testada anteriormente depois de o primeiro já reservar estado, não na entrada simultânea.

**Correção mínima:** reivindicar o escritor atomicamente sob a fila existente antes do primeiro await de filesystem, ou por atualização condicional equivalente. O perdedor responde conflito e não remove um stage que não criou. Stream continua fora da fila longa. Testar PUTs entrando juntos: no máximo um escritor, um resultado final íntegro, nenhum unlink do arquivo alheio.

### R3 — P1 — limpeza específica de chat perde metadata de outro chat e deixa seu próprio blob órfão (S02)

`src/server/session-persistence/attachments/limpeza.ts:107–108` filtra pelo prefixo `chatId/`, mas o locator real começa com `chats/sessionId/chatId/...`. Os privados do chat não entram no plano executado. Depois, `:138` apaga todas as tentativas da sessão, mesmo quando `opcoes.chatId` está presente.

**Prova:** sessão com dois chats e um arquivo privado em cada. Chamada da porta `registrarPlanoAnexos(sid,cid)` seguida de `executarPlanoAnexos(sid,{chatId:cid,...})` retornou true; não chamou a Lixeira nenhuma vez; o arquivo do chat-alvo permaneceu no disco, mas seu artefato desapareceu do ledger. A tentativa de upload do chat vizinho também desapareceu. O plano do primeiro continuou pendente.

**Precisão de escopo:** esta reprodução exercita a porta de limpeza de UM chat. Não a apresento como clique de UI já reproduzido. A integração de exclusão de chat interno não foi demonstrada pela reentrega: os testes intitulados T28 continuam excluindo a sessão inteira. A assinatura opcional de chat não é prova do fluxo de produto.

**Correção mínima:** selecionar ownership pelo catálogo/identidade do dono, não por prefixo de string incompatível. Restringir todas as remoções SQL ao chat escolhido e só anunciar conclusão depois do plano desse dono. Integrar/provar a exclusão real de chat interno sem mexer nos vizinhos. Não criar outro ledger ou outra Lixeira.

### R4 — P1 — recuperação não é idempotente sob duas confirmações simultâneas (S03)

`src/server/session-persistence/attachments/recuperacao.ts:325–371` lê plano preparado, copia com UUID novo a cada item e só marca consumido no final. Duas chamadas simultâneas leem o mesmo plano ainda preparado e executam cópias independentes. Não há claim/progresso durável de cada item antes da materialização.

**Prova:** `Promise.all` com duas confirmações do mesmo recoveryId/token produziu dois `newId` diferentes e **dois artefatos privados** no destino. Cada resposta apresentou um mapa diferente. O retry sequencial depois de consumir o plano passa; isso não cobre concorrência nem a janela de reinício entre copiar e registrar o recibo.

**Correção mínima:** dar ao plano/item uma identidade de cópia estável e registrar progresso/recibo durável antes de recomeçar; reivindicar/serializar confirmações de maneira compatível com a fila já existente, sem reentrada que cause deadlock. Validar a mesma confirmação simultânea e falha após publicar um item antes do recibo do plano. Evitar copiar tudo novamente ou inventar um sistema genérico de jobs.

### R5 — P1 — origem excluída depois de preparar o plano continua fornecendo bytes (S04)

O tombstone da origem é verificado no prepare, mas `confirmRecovery` confere só o tombstone de destino. Se a origem foi tombstoned e ainda aguarda limpeza, o artefato continua no ledger e `copiarItem` o aceita.

**Prova:** plano preparado com origem viva; registro do tombstone da origem; confirmação do plano antigo. Foi criada uma cópia privada pronta no destino, sem indisponibilidade. Não foi necessário remover o tombstone ou recuperar a sessão textual. O contrato R13 já exige a separação, não é uma nova regra de segurança pedida nesta revisão.

**Correção mínima:** revalidar lifecycle, vínculo e contexto da origem na confirmação e antes de materializar/comprometer cada item, em coordenação com a exclusão. Fonte excluída deve retornar indisponibilidade honesta e preservar a recuperação de texto permitida, sem copiar bytes. Cobrir a troca de estado entre prepare e confirm.

## 3. Impedimentos específicos da validação Windows

### W1 — suíte store não carrega; kill/restart não foi validado aqui

`src/server/session-persistence/attachments/store.test.ts:33` transforma o caminho nativo retornado por `require.resolve` com `new URL(caminho,'file:')`. No Windows, o caminho de drive vira esquema diferente de file. `fileURLToPath` lança **“The URL must be of scheme file”** antes da coleta. Vinte testes ficam sem executar, inclusive T14–T17. O antigo conflito min/max de workers foi substituído, mas o gate Windows ainda não passou.

**Ajuste:** preservar o caminho absoluto nativo ou fazer conversão de URL correta com APIs apropriadas; não condicionar a prova a Linux nem desabilitar os testes. Executar de fato as fronteiras kill/restart no Windows após corrigir o launcher.

### W2 — T27/T28 esperam layout XDG em teste que seleciona Lixeira nativa Windows

`lifecycle.test.ts:47–51` cria `pastaTrash/files` temporário, mas seleciona `plataforma:'win32'` quando roda aqui. O adapter Windows usa a Lixeira do SO e não essa pasta. O arquivo sintético sai corretamente do caminho original, mas as asserções nas linhas 158/196 esperam encontrá-lo no diretório XDG temporário e falham.

**Classificação:** defeito da fixture/asserção e do isolamento pretendido, não prova de defeito da Lixeira nativa do produto. T32 passou nesta rodada; não há razão para reabrir a falha anterior de SQLite aberto nessa fixture.

**Ajuste:** testar o plano com porta Lixeira explicitamente injetada e destino temporário controlado; manter teste separado do adapter Windows e sua semântica. Não alterar o produto para fingir que a Lixeira Windows tem estrutura XDG.

### W3 — E05 intermitente; primeira suíte não fechou 10/10

No runner Windows completo, E01–E04 passaram. E05 não exibiu a lista de anexos publicados. O trace mostra o PUT de conteúdo respondendo **503 `session_publication_pending`**. O chip permaneceu falho, com draft preservado; não alego perda de arquivo nesse teste. Os cinco cenários seguintes foram impedidos pelo modo serial.

E06–E10 passaram em execução filtrada posterior. E05 também passou isolada, em perfil novo, sem retry do Playwright. Isso confirma uma diferença de execução, não uma causa resolvida. A parte de replay de ACK da primeira E05 nem chegou a executar.

**Hipótese a investigar, não conclusão isolada:** resolução de contexto lê sessão/publicação antes de entrar na fila de admissão; pode observar autosave em preparação. Conferir sincronização do contexto e dos autosaves e o tratamento do 503 no cliente. Usar gate determinístico se a corrida se confirmar. Não apagar a evidência inicial nem resolver adicionando sleeps/retries cegos no E2E.

## 4. Avaliação da reentrega e complexidade

**Avanços confirmados:** as 19 regressões incorporadas passaram; contexto/raiz deixaram de ser autoridade livre do cliente; hash e commit do ledger foram reforçados; a Lixeira real é reutilizada; a fila foi extraída e compartilhada; os canônicos 03/06/07/09 foram atualizados, o décimo documento removido e o 08 preservado. Nas jornadas que passaram, upload, download, reabertura, Pasta e recuperação exercitaram servidor real/browser com arquivos sintéticos.

**Não é necessário construir outra arquitetura para corrigir os bloqueios.** R1 pede identidade por tentativa em vez de hash de nome/tamanho; R2 pede claim do escritor na fila que já existe; R3 pede filtro/SQL de dono correto; R4/R5 pedem completar o plano de recuperação já introduzido. Não são novos frameworks, níveis de permissão ou fases. A motivação é impedir arquivo errado, cópia duplicada e limpeza falsa, e não endurecimento hipotético de um serviço público.

Há simplificações pontuais possíveis sem mexer na entrega funcional: a decisão `recusaDefinitiva` retorna o mesmo resultado nos dois ramos; funções/assinaturas duplicadas devem convergir para a porta real. A ponte `attachments/lixeira.ts` ainda importa diretamente um privado da Casa Agir; isso permanece ressalva de fronteira modular já prevista no parecer. Reutilizar por contrato/porta adequado com extração mínima, sem segundo adapter. Essas limpezas não substituem os consertos de dados, nem justificam iniciar refatoração ampla.

## 5. Reentrega necessária, com escopo contido

1. Reproduzir S01–S05, corrigir R1–R5 e manter regressões substanciais. As sondas desta pasta já registram resultados concretos.
2. Corrigir W1/W2, executar o foco completo com todos os testes coletados e as provas reais de kill/restart Windows. Não contar suíte ausente como teste pulado ou aprovado.
3. Investigar a E05 inicial com trace/503, fechar a causa ou declarar a limitação com reprodução determinística; concluir E2E completo sem esconder falha em rerun parcial.
4. Repetir o perímetro afetado, comparação ampla nominal e gates exigidos da SPEC. Não pedir ao proprietário para descobrir erros já conhecidos durante homologação.
5. Atualizar estado/entrega com resultados exatos, sem merge/C-3b nem homologação automática. Não reabrir o que já foi confirmado ou acrescentar nova fase de segurança.

Esta revisão não corrige a implementação. A próxima ação autorizada aqui era pull e análise, ambos concluídos; qualquer correção depende da orientação do proprietário.
