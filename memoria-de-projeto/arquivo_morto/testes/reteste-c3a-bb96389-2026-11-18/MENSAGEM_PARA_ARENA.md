# Sugestão de encaminhamento, após autorização do proprietário

A revisão Windows de `bb96389` confirmou foco 202/202, anexos+borda 81/81, E2E completo 10/10 e S01–S05 verdes. Preserve essas correções; não reabra toda a arquitetura.

Leia `PARECER_BB96389.md` e reproduza U1–U3. O escopo restante é contido:

1. **U1:** o mesmo uploadId em dois donos gera o mesmo artifactId; o upsert atualiza locator/hash da linha do dono A com o arquivo B. A leitura de A devolve BBB. Vincule identidade ao dono e impeça atualização de ledger de outro proprietário, mantendo replay no dono correto.
2. **U3:** falha SQL depois de materializar a cópia e antes do recibo deixa newId pronto; no retry, INSERT duplicado termina com mapa vazio/indisponível. Reaproveite a cópia verificada do próprio plano e reconstrua o recibo. O S03b atual termina as duas cópias antes de retentar; não injeta a falha indicada no título.
3. **U2/W3:** a correção GET é válida, mas a ocorrência anterior era PUT de conteúdo. Com escrita viva e controlada na fila oficial, esse PUT ainda retorna o mesmo 503 antes de aguardar a operação. Não remova a proteção contra publicação órfã: sincronize ou trate corretamente a operação ativa com prova do fluxo e ajuste a afirmação de causa nos documentos. Não use sleeps/retries cegos para fazer E2E passar.

O revisor confirmou que as três falhas do template antigo eram de instrumento e entregou v2 com 13/13 no Windows, sem mudar produto ou enfraquecer expectativas. Use a versão entregue e preserve os arquivos históricos. Não existe decisão de produto necessária só para manter um template defeituoso.

Corrija os dois defeitos de dados e feche a pendência PUT dentro da C-3a, com regressões substantivas e gates pertinentes. Sem nova arquitetura/framework/fase. Atualize documentação com resultado exato e distinguindo GET/PUT. Mesma disciplina de branch autorizada, sem merge/C-3b/homologação automática; parar para aceite humano após reentrega comprovada.
