# Encaminhamento sugerido, após autorização do proprietário

A revisão Windows de `b5cb48d` confirmou suas correções: foco204/204, anexos+borda85/85, E2E completo10/10, S01–S05+U1/U2/U3 oito/oito e templatev2 treze/treze. Não reabrir esses pontos. A espera pela escrita ativa da fila está adequada e a guarda de pendência órfã foi preservada.

Resta **um bloqueio localizado, U4**, descrito em `PARECER_B5CB48D.md`: `gravarProgresso` retorna false, mas `confirmRecovery` ignora isso também ao registrar o newId ANTES de copiar. Com erro SQL nesse primeiro registro, o arquivo é materializado e anunciado sem a associação durável no plano; depois de reabrir o banco, retry sorteia outro ID e duplica a cópia.

Reproduza U4. Não materialize sem a identidade duravelmente reservada no plano: se a gravação inicial falhar, devolva erro recuperável antes de copiar. Preserve a adoção da cópia já pronta quando a falha ocorre depois da materialização (U3, já verde). Não criar novas filas/tabelas/frameworks nem propagar toda falha indistintamente.

Converta a reprodução em regressão permanente e prove as duas fronteiras: falha antes da primeira materialização e falha depois dela. Retry após reabertura deve terminar com exatamente uma cópia e recibo estável. Execute os gates afetados, atualize entrega/estado com o resultado exato e pare para homologação. Sem merge, sem C-3b e sem alteração automática de 08.
