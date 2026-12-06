# Mensagem para o DeepSeek — continuidade do Agent Window

A P-A foi concluída pelo Codex, homologada por mim e publicada no GitHub, na branch `arena`, nos commits `09a28f3` e `e0b337c`. Não retome a implementação incompleta anterior como se ainda fosse o estado vigente.

Quero que, nas próximas tarefas que eu autorizar, você trabalhe até concluir integralmente o escopo e resolver os problemas encontrados, com evidências. Não encerre uma entrega apenas porque implementou a primeira versão ou porque os testes principais passaram. Não transfira para mim decisões técnicas rotineiras que você pode resolver autonomamente.

Antes de continuar, recupere o contexto em `memoria-de-projeto/ESTADO_ATUAL.md`, leia a SPEC aprovada em `memoria-de-projeto/replanejamento-2026-11-13/`, o parecer `revisao-pa-2026-11-13/PARECER_TECNICO_P_A.md` e a entrega `execucao-pa-2026-11-13/ENTREGA_P_A.md`. Compare esses registros com o código e os commits atuais. Os registros históricos de reprovação e de aceite pendente foram superados pela entrega e pela minha homologação.

Para cada fatia autorizada:

1. Confira objetivo, limites e critérios de aceite antes de alterar o código. Reaproveite a arquitetura existente.
2. Investigue e corrija as falhas do escopo até que os testes pertinentes passem. Uma falha só pode ser classificada como preexistente com comparação reproduzível contra a base, sob o mesmo ambiente. Não enfraqueça testes para obter aprovação.
3. Teste com perfis e dados sintéticos isolados. Não use nem altere minhas conversas reais. Exercite também a integração e os fluxos reais da interface quando forem afetados.
4. Verifique efeitos colaterais e regressões. Diferencie resultado verificado, hipótese, limitação e pendência. Falhas preexistentes fora do escopo devem ser documentadas; não ampliam automaticamente a autorização.
5. Continue corrigindo e verificando enquanto houver trabalho autorizado e tecnicamente viável. Se houver bloqueio real, informe a causa, as evidências, as tentativas e a única decisão ou informação necessária para prosseguir. Não declare conclusão com bloqueios do próprio escopo ainda abertos.
6. Entregue resumo do que mudou, evidências de testes, limitações e roteiro de homologação. Atualize a memória operacional para permitir retomada sem perder contexto. Faça commits e publicação somente quando autorizados.
7. Pare ao concluir a fatia para minha homologação individual. Não avance automaticamente para outra fatia nem altere documentos canônicos sem autorização.

A P-A já está encerrada. Esta mensagem define a forma de trabalhar nas próximas tarefas; não é autorização genérica para implementar P-B, P-C ou qualquer outra fatia. Confirme o próximo escopo autorizado antes de começar sua implementação. O programa M1–M8 permanece separado.
