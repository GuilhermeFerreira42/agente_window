# Arena — autorização para executar e concluir somente a P-C

Autorizo iniciar e concluir a fatia **P-C — exclusão idempotente, limpeza retomável e proteção contra recriação**, conforme a SPEC aprovada. Quero que você investigue, implemente, revise, teste e corrija autonomamente até cumprir os critérios de aceite, reduzindo a necessidade de revisões e devoluções externas sucessivas.

## Contexto e base

A P-A está homologada. A P-B teve suas pendências técnicas encerradas pelo reteste do Codex no Windows no commit c581bfa: arquivo original de reinício com 6/6 aprovados, incluindo recuperação pré/pós-rename em processo novo; B2 e regressão focada já aprovadas anteriormente. Isso não representa merge automático nem garantia de ausência de todo defeito.

Continue na branch de trabalho desta sessão, preservando esses commits. Confira HEAD, diff, instruções do repositório, memória operacional, SPEC_PERSISTENCIA.md e F_PLANEJAMENTO_E_DEPENDENCIAS.md em replanejamento-2026-11-13. Se as evidências externas do Codex estiverem ausentes, declare a ausência e use as descrições recebidas, sem alegar leitura. Não recomece a investigação já concluída.

## Escopo da P-C

Implemente os requisitos da SPEC para exclusão segura, especialmente §6 e critérios P-T07/P-T08, preservando P-T09/P-T10 e as garantias de P-A/P-B:

- exclusão idempotente com identidade da tentativa e revisão esperada;
- estado durável que impeça PUTs, runs e retornos atrasados de recriar a conversa;
- integração com a fila e o cancelamento existentes;
- limpeza retomável, distinguindo exclusão lógica, limpeza pendente e conclusão;
- coerência com backups e recuperação local, sem ressuscitar itens excluídos;
- confirmação e estados honestos na interface, preservando outras conversas e suas edições;
- proteção de worktree sujo, pastas comuns e arquivos de outras sessões;
- compatibilidade aditiva com os dados existentes, sem implementar anexos futuros nem avançar a C-1.

A SPEC governa os detalhes. Não crie serviço, banco, fila ou interface paralelos quando os componentes atuais atenderem ao contrato.

## Método de trabalho obrigatório

1. Antes de codificar, mapeie os caminhos reais de leitura/escrita/exclusão, incluindo callbacks de run, catálogo histórico, recuperação local e publicação pendente. Identifique onde cada proteção será aplicada.
2. Transforme os critérios da SPEC em cenários observáveis. Para cada propriedade crítica, inclua tentativa de violá-la: concorrência, repetição, interrupção e erro. Não escreva somente testes que repitam a estrutura da implementação.
3. Cubra DELETE repetido; revisão divergente; DELETE entre saves; run cancelado e retorno tardio; reinício em cada fronteira relevante; limpeza parcialmente executada; conflito com intenção P-B; recuperação após F5; falha de armazenamento local; outra conversa editada durante a exclusão; worktree sujo e pasta comum. Acrescente casos de legado e migração na PRIMEIRA conexão, não apenas depois de reiniciar o banco.
4. Execute o caminho real do protocolo nos testes. Falhas podem ser injetadas em fronteiras controladas; não desative o comportamento de produção para obter testes verdes.
5. Faça uma revisão crítica separada após a implementação: procure formas de apagar o alvo errado, perder identidade, confirmar sucesso parcial, aceitar replay diferente, recriar item ou deixar callbacks escaparem das proteções. Confronte o código com a SPEC e procure lacunas nos próprios testes. Não é necessário contratar ou acionar outro agente; essa é uma etapa de verificação do trabalho.
6. Corrija os defeitos do escopo que encontrar e repita os testes afetados. Compare falhas amplas nominalmente contra a mesma base, com mesma seleção e condições; não chame uma falha de antiga sem prova. Não amplie automaticamente o trabalho para corrigir falhas preexistentes fora do escopo.
7. Separe validação comum da dependente de sistema. Teste toda a lógica possível no seu ambiente e prepare desde cedo uma prova Windows para processos, caminhos e arquivos. Se não tiver Windows, entregue um único comando reproduzível, isolado, com logs e resultados esperados, declarando exatamente o que falta validar aqui.

Não encerre ao terminar a primeira implementação ou ao preparar uma lista. Continue até concluir o escopo e os gates disponíveis. Se houver bloqueio real que exija decisão minha, informe causa, evidência, tentativas e a decisão necessária. Não prometa ausência de bugs nem declare um teste executado por inferência.

## Dados, Git e limites

Use exclusivamente dados sintéticos e perfis isolados. Não exclua nem teste com minhas conversas, bancos, projetos, worktrees ou processos reais. Não mate terminais humanos.

Preserve a arquitetura, a P-A e a P-B. Não altere os nove canônicos nesta rodada, não avance para C-1 nem qualquer outra fatia. Não faça merge, rebase ou alteração direta da branch base arena. Commits locais organizados estão autorizados; push somente na branch da sessão pelo canal já autorizado, se essa autorização continuar vigente, sem ampliar o destino.

## Entrega única e verificável

Entregue a tabela requisito → implementação → cenário de teste → resultado, os números exatos, comparação nominal da regressão, riscos/limites e roteiro de homologação. Atualize a memória operacional e prepare o pacote de validação Windows com comandos, isolamento e logs suficientes para uma execução local objetiva.

Ao concluir tecnicamente a P-C, pare e aguarde minha homologação individual. Esta autorização vale somente para a P-C e não autoriza automaticamente migração ou exclusão de dados pessoais.
