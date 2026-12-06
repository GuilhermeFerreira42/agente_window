# Reteste independente C-3a — bb96389

**Conclusão: ainda não aprovar para homologação.** A rodada corrigiu os cinco cenários anteriores e fechou os gates de foco/E2E no Windows. Restam dois defeitos reproduzidos de isolamento/recuperação e uma pendência objetiva na explicação/correção de W3. Não reabrir todos os achados antigos nem acrescentar nova arquitetura.

Pedido vigente interpretado como continuação da análise das reentregas. Retorno completo recebido no anexo, lido integralmente. Pull `--ff-only` executado de `554f400` para `bb96389` na branch de trabalho. Nenhuma implementação/canônico alterado pelo revisor; sem commit/push/merge. Evidências e instrumentos de revisão permanecem fora do repositório.

## 1. Resultados executados no Windows

Node canônico 26.13.0, Chrome local, perfis novos externos e arquivos exclusivamente sintéticos. Nenhuma API paga ou dado preexistente do usuário; servidor de produção da 5174 não operado. E2E próprio na 5214 encerrado ao final.

| Verificação | Resultado desta revisão |
|---|---|
| Runner original SPEC — foco | **202/202**, nenhuma falha/pulado, critérios presentes. Store coletou seus testes: W1 sanado. |
| Toda pasta attachments + localBoundary | **81/81** = 74 anexos e 7 borda HTTP, sem falhas. W2 não voltou a falhar. |
| E2E completo C-3a no Windows | **10/10**, sem retry ou jornada filtrada nesta execução. Inclui E05/E07. |
| Cinco sondas independentes S01–S05 do reteste anterior, sem mudar o produto | **5/5**. Confirma as correções, não só o nome dos testes incorporados. |
| Template histórico original de 13 sondas | **10/13**; reproduzida a discrepância relatada pela Arena. |
| Template v2 nesta revisão, só ajuste de fixture/captura de rejeição | **13/13**. Original e ZIP histórico preservados. |
| Três sondas adicionais U1–U3 | **3 expectativas reprovadas**, com resultados registrados em `OBSERVACOES.json`. A execução contém também S01–S05: total **5 verdes/3 vermelhas**. |
| Ampla baseline/current, tipos, build, lint e C-1/C-2 E2E | Não repetidos nesta revisão. Resultados Debian são relatados pela Arena, não atribuídos ao Windows pelo revisor. |

Foco e 74/74 cobrem conjuntos sobrepostos, portanto não somar como testes únicos. As sondas novas usam funções reais, disco e SQLite; U2 chama handler HTTP real com streams simulados; U3 injeta falha SQL por trigger e reabre a conexão. Não são E2Es browser nem uma prova de kill físico.

## 2. U1 — P1 — identidade da tentativa não está isolada pelo dono

**Código verificado:** `platform/apps/workbench-v2/src/server/session-persistence/attachments/estoque.ts:162` deriva artifactId apenas de uploadId. Esse ID é fornecido pelo cliente e o banco admite o mesmo uploadId em sessões/chats distintos. Em `attachments/catalogo.ts:127–133`, o conflito global de artifactId atualiza locator/bytes/hash sem conferir o dono, mantendo a sessão/chat antigos.

**Reprodução:** conversa A enviou AAA com um uploadId. Conversa B enviou BBB, usando o mesmo uploadId. Ambas obtiveram o mesmo artifactId. O ledger manteve o dono A, mas passou a apontar para o arquivo de B; a leitura do artefato de A retornou **BBB**. A lista de B ficou sem artefato próprio, embora o upload tivesse concluído. Não houve colisão aleatória de SHA; a entrada repetida foi deliberada para verificar o contrato de ownership. IDs opacos continuam não sendo autorização para outro chat.

**Correção mínima:** tornar a identidade estável da tentativa também vinculada ao dono (ou persistir ID gerado no servidor) e recusar conflito entre owners antes de atualizar ledger. `upsertArtigo` não pode redirecionar uma linha de outro proprietário. O replay do mesmo pedido no mesmo dono deve continuar idempotente. Não criar outro banco, camada de permissão ou deduplicação global.

**Prova exigida:** mesmo uploadId em dois donos resulta em IDs isolados ou conflito explícito sem alterar o primeiro; cada proprietário continua lendo somente seus bytes. Acrescentar essa combinação às provas de R1/B09, sem mudar o comportamento já aprovado de mesmo nome/tamanho com tentativas distintas.

## 3. U3 — P1 — retomada perde o recibo da cópia materializada antes de falha SQL

**Código verificado:** em `attachments/recuperacao.ts:310–358`, `copiarItem` sempre copia e faz INSERT de attachment_uploads, mesmo se o newId já foi publicado em tentativa anterior. O progresso gravado depois da materialização (`:436`) pode falhar. O retry então reusa o ID, mas tenta inserir de novo a mesma chave, classifica como falha e consome o plano sem recuperar o mapa (`:450` em diante).

**Reprodução determinística:** trigger SQLite recusou a atualização do progresso somente depois que o artefato do destino já existia. A primeira confirmação falhou com arquivo/ledger prontos e plano ainda preparado, contendo newId estável. Removi o trigger, reabri SQLite e retentei. O retry devolveu **mapa vazio e item indisponível**, embora a cópia estivesse pronta no destino. O INSERT duplicado não foi tratado como retomada da própria operação.

O teste S03b incorporado não cobre isso: apesar do título “falha no meio”, ele conclui os dois itens, depois retenta uma confirmação já consumida (`reteste.test.ts:180–200`). Nenhuma falha é injetada naquela prova.

**Correção mínima:** quando o progresso indica newId já existente, verificar o registro/bytes/ownership da própria cópia e reconstruir o recibo, sem novo INSERT/cópia. Retomar também estágio publicado antes de commit, se aplicável. Não selar como consumido um item recuperável só porque a gravação do recibo falhou. Completar o progresso durável que já existe; não é necessário introduzir jobs/runtime ou outro journal genérico.

**Prova exigida:** falhar entre materialização e recibo, reabrir em conexão/processo novo e retentar: um único arquivo, mapa correto e estável, sem item falsamente indisponível. Preservar a confirmação simultânea S03 e o bloqueio de origem excluída S04, que passaram nesta rodada.

## 4. U2 / W3 — pendência de causa e sincronização; GET corrigido não é o PUT anterior

**Fato anterior documentado:** no reteste de `554f400`, o trace do browser mostrou **PUT** `.../attachments/uploads/:id/content` com 503 `session_publication_pending`, não GET de download.

**O que esta reentrega realmente prova:** GET de artefato confirmado continua disponível enquanto há journal de escrita. A opção `leitura` usa o registro commitado e preserva tombstone/ownership. Isso é uma correção técnica coerente para leitura de bytes já publicados e não exige, por si só, nova decisão de produto do proprietário. Não a remover para fazer passar o template antigo.

**Reprodução U2:** admiti upload, coloquei uma escrita viva da mesma sessão na fila oficial com intenção registrada e gate explícito, iniciei o PUT e depois liberei/concluí a escrita. A rota respondeu **503** antes de aguardar o dono, deixando a tentativa admitida. É o mesmo método/endpoint/código de erro do trace anterior. `resolverDonoAnexos` continua resolvido fora da fila em `attachments/rotas.ts:121`, e a opção de leitura não se aplica a PUT.

**Precisão:** o E2E passou 10/10 nesta rodada; não houve nova falha aleatória do browser. U2 é uma combinação controlada de concorrência que permanece possível. Não alego perda de bytes nessa sonda. O teste espera 200 depois que a operação viva terminou: não pede ignorar journal órfão nem enfraquecer a guarda de escrita.

**Correção/decisão técnica necessária:** distinguir operação ativa conhecida na fila de publicação efetivamente pendente/abandonada. Serializar a resolução de contexto/escrita na fronteira adequada, ou tratar esse estado transitório explicitamente no cliente preservando draft/recibo e retomada, com prova determinística do fluxo. Manter 503 e diagnóstico para pendência não resolvida de fato. Não desligar a proteção nem acrescentar sleeps/retries cegos ao E2E.

Atualizar a afirmação nos canônicos de “causa comprovada do E05”: foi comprovado e corrigido um problema de GET, mas a ocorrência PUT não está explicada/fechada só por esse teste. O comentário novo em `reteste.test.ts` que chama `/content` de GET também precisa refletir o método real.

## 5. As três falhas do template antigo são de instrumento — conferidas e corrigidas fora do produto

Conferi a alegação da Arena executando o template histórico inalterado: H1b recebeu 409 em vez de 404, H3 lançou o erro correto de limpeza pendente e H4 lançou a rejeição correta de integridade.

Criei **versão v2** sem sobrescrever evidências históricas:

- Fixture H1b passou a incluir `workspacePath:null` e `worktreePath:null` no snapshot, coerentes com o registro de Chat da C-1. O cenário continua sendo recusar chat inexistente, com 404.
- H3 captura e exige a rejeição 503 `session_cleanup_pending`, conserva arquivo e ledger. Não aceita sucesso de limpeza.
- H4 captura e exige 409 `integrity_mismatch`, conserva stage divergente para diagnóstico e exige ausência de artefato pronto. Não transforma rejeição correta em erro não tratado.

**Resultado Windows v2: 13/13.** A avaliação da Arena sobre esses três erros estava correta. Trata-se de manutenção do instrumento; não há necessidade de escolher entre uma cópia verde não entregue e alterar o produto para satisfazer o template velho. Usar o arquivo versionado desta pasta e manter rastreabilidade da mudança.

## 6. Escopo final e resposta às duas decisões apresentadas

1. **Leitura pelo registro commitado:** considero tecnicamente adequada para artefato já confirmado, com as guardas de dono/lifecycle/integridade preservadas. Não é justificativa para declarar o PUT anterior resolvido. Fechar U2 e corrigir a documentação da causa.
2. **Template:** pendência sanada pelo revisor na v2, com 13/13 verificado. Não conta como correção da implementação e não apaga o resultado 10/13 do instrumento antigo.

Restam **dois bloqueios de dados (U1/U3)** e a pendência de W3/U2. A revisão não pede nova fase ou endurecimento genérico. As cinco correções anteriores, foco 202/202, anexos 74/74 e E2E 10/10 são progresso real e devem ser preservados.

Recomendo devolver apenas esse escopo contido à Arena: corrigir U1/U3, exercitar/fechar U2 sem remover a proteção de escrita e atualizar testes/relato. Depois executar os gates afetados e parar para homologação, sem merge/C-3b. Nenhuma correção de produto foi feita pelo revisor nesta rodada.
