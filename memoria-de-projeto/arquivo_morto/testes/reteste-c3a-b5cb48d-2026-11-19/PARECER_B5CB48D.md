# Revisão C-3a — b5cb48d — 19/11/2026

**Resultado: as correções anteriores passaram; resta um bloqueio de recuperação antes da homologação.** Não identifiquei outro bloqueio no recorte revisado. Não atribuir aceite humano nem iniciar C-3b/merge por consequência dos gates verdes.

O proprietário informou que já havia feito pull. Confirmei HEAD `b5cb48d`, branch de trabalho e árvore limpa; não repeti pull nem alterei a implementação/canônicos. Retorno completo da Arena lido no anexo. Somente evidências e instrumentos externos de revisão foram escritos; nenhum commit/push/merge.

## Resultados efetivamente executados no Windows

Node 26.13.0 canônico, Chrome local, perfis externos novos, dados/arquivos sintéticos; sem provedores pagos ou dados preexistentes do proprietário. Servidor de produção na 5174 não operado. E2E abriu sua própria 5214 e a encerrou.

| Validação local | Resultado |
|---|---|
| Foco do pacote original | **204/204**, zero falhas/pulados. |
| Pasta attachments + localBoundary | **85/85** = 78 anexos + 7 borda HTTP. |
| E2E completo C-3a | **10/10** em execução única, sem retries. |
| Reprodutores independentes S01–S05 e U1/U2/U3 | **8/8 aprovados**, sem mudar as expectativas. |
| Template v2 de 13 sondas | **13/13 aprovados**. |
| Sonda adicional U4, junto das oito anteriores | **8 aprovadas, 1 expectativa reprovada**. A falha reproduz o bloqueio abaixo. |
| Ampla baseline/current, tipos/build/lint e E2E C-1/C-2 | Não repetidos nesta revisão; os resultados Debian relatados pela Arena não foram atribuídos ao Windows. |

Esses conjuntos se sobrepõem; não somar como testes únicos. Arquivos JSON/logs de cada execução acompanham o pacote. U4 usa SQLite/disco reais com trigger para falha determinística e reabre a conexão antes da retentativa; não é alegação de morte física de processo ou E2E browser.

## Correções confirmadas

- **U1:** identidade inclui sessão/chat/uploadId; a mesma tentativa em donos diferentes não redirecionou o arquivo do outro. Upsert ganhou restrição de dono.
- **U2/W3:** o PUT aguarda a operação ativa da fila antes de resolver dono. A reprodução anterior passou. O teste U2b preservou a recusa de publicação órfã. A explicação de GET versus PUT foi corrigida no estado vigente.
- **U3 anterior:** quando a identidade da cópia já está no plano e a falha ocorre após materializar, a retentativa adota a cópia pronta e recupera o mapa. A reprodução anterior passou.
- As cinco reproduções S01–S05 continuaram verdes, assim como foco e E2E Windows completos.

## Bloqueio U4 — falha da gravação inicial de newId é ignorada e o retry duplica a cópia

**Arquivo:** `platform/apps/workbench-v2/src/server/session-persistence/attachments/recuperacao.ts`, `gravarProgresso` na linha 155 e `confirmRecovery` no bloco 477–482: a linha 479 ignora o retorno antes de chamar `copiarItem`.

Na correção atual, `gravarProgresso` retorna false quando o UPDATE falha. Esse retorno pode ser tolerável **depois** de uma cópia cuja identidade já esteja duravelmente registrada. Entretanto o chamador também ignora false no **primeiro registro da identidade**, antes de copiar:

```text
sortear/reutilizar newId
atualizar progresso em memória
gravarProgresso(...)   ← retorno false ignorado
copiarItem(...newId)   ← materializa mesmo sem vínculo durável no plano
```

Se esse primeiro registro falhar, o plano continua sem newId no banco. O recibo em memória ainda pode anunciar a cópia como feita. Depois de reiniciar/reabrir o banco, o retry não encontra a identidade anterior, sorteia outro ID e materializa novamente.

### Reprodução observada

1. Preparar plano válido com um artefato sintético.
2. Instalar trigger SQLite que recusa UPDATE de `mapa` na tabela do plano — incluindo o registro inicial de newId. As demais gravações continuam reais.
3. Confirmar: a função retorna mapa de uma cópia pronta; no banco o plano permanece preparado com `mapa:null`, e existe um artefato no destino.
4. Remover o trigger, reabrir SQLite e confirmar o mesmo recoveryId/token.
5. Resultado: o retry retorna **outro newId**, e existem **dois artefatos/arquivos de cópia** no destino.

É uma variação da mesma garantia de idempotência R4/U3, na fronteira imediatamente anterior. Não é um novo requisito de segurança, nem exige outra arquitetura. Uma resposta/ACK perdido entre os passos torna essa associação durável indispensável.

### Correção localizada esperada

**Não iniciar materialização sem prova de que a identidade escolhida está duravelmente associada ao item do plano.** Se o registro inicial do newId falhar, recusar com erro recuperável e manter plano/artefatos anteriores intactos; nenhuma cópia nova deve começar. Na retomada, usar apenas a identidade persistida. O tratamento da falha posterior à materialização deve continuar adotando a cópia, como já passou em U3.

O booleano já existe. A correção pode ser uma checagem no chamador, com erro estruturado, sem novas filas, tabelas, jobs, permissões ou frameworks. Não precisa voltar a propagar indiscriminadamente todas as falhas de progresso: distinguir **reserva inicial indispensável** de **atualização posterior recuperável**.

### Critério de fechamento

Executar U4 antes/depois: com falha inicial, não materializar uma identidade sem registro durável; depois de retirar a falha e reabrir o banco, retry conclui com exatamente uma cópia e recibo estável. Preservar U3 (falha depois de copiar), U1/U2 e as oito sondas já verdes. Atualizar a regressão permanente com essa fronteira e repetir os gates afetados, sem enfraquecer expectativas.

Não foi feita correção de produto pelo revisor; U4 continua vermelho na revisão analisada.

## Política de espera apresentada pela Arena

**Recomendo manter a espera pela escrita ativa na fila existente**, como implementado e validado em U2. O stream não fica na fila longa, e uma intenção realmente abandonada continua sendo recusada. Isso é coerente com a serialização já prevista para a C-3a; não há necessidade de interromper a execução só para escolher entre essa solução e a antiga falha transitória.

Se o proprietário futuramente preferir UX de falha imediata, isso deve ter tratamento explícito de draft/retomada e é uma escolha separada. Não mudar essa política agora para contornar o bloqueio de recuperação U4.

## Próximo passo e limite de autorização

Devolver à Arena **somente o bloqueio U4**, preservando as correções confirmadas. Após a correção e a validação correspondente, submeter a fatia à homologação humana, sem merge/C-3b automático. A revisão atual não iniciou outra fase, não alterou código nem atualizou o aceite do humano.
