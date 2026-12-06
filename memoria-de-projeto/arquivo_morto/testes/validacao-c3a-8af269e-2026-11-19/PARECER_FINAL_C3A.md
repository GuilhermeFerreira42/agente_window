# Parecer final da C-3a — 19/11/2026

**Resultado: aprovada tecnicamente para homologação humana no commit 8af269e.** Não foram encontrados bloqueios no perímetro revisado. O aceite humano continua pertencendo ao proprietário.

## Correção U4 confirmada

Foi feito pull com fast-forward de b5cb48d para 8af269e na branch 0f2e5de2-agente-window. A mudança de implementação é localizada em `platform/apps/workbench-v2/src/server/session-persistence/attachments/recuperacao.ts`: a reserva inicial da identidade precisa estar durável antes de materializar a cópia. Uma identidade já lida do plano persistido permite continuar a recuperação posterior, preservando o comportamento U3.

A reprodução independente confirmou: falha na reserva inicial deixa **zero cópias**; retirada a falha e reaberto o banco, a retentativa produz **uma cópia**; nova retentativa mantém **uma cópia e o mesmo mapa**. As oito reproduções anteriores também passaram. Não foi necessário criar nova arquitetura ou exigir funcionalidades de outra fatia.

## Execuções locais nesta revisão

Windows, Node 26.13.0, perfis e arquivos sintéticos isolados:

| Verificação | Resultado |
| --- | --- |
| Runner de foco da SPEC | 204/204, sem falhas ou pulados, exit 0 |
| Anexos e fronteira HTTP | 79 + 7 = 86/86 |
| Reproduções independentes, incluindo U4 | 9/9 |
| Sondas anteriores v2 | 13/13 |
| E2E C-3a | 10/10, sem pulados ou flaky |
| E2E C-1 | 6/6, sem pulados ou flaky |
| E2E C-2 | 17/17, sem pulados ou flaky |
| Tipos | exit 0 |
| Lint dos dois arquivos alterados de implementação/teste | exit 0 |
| Build oficial | exit 0 |

Contagens de baterias sobrepostas não devem ser somadas como testes únicos. Logs, relatórios JSON, comandos e script de execução estão nesta pasta; foco e sondas foram copiados para subpastas. A árvore Git permaneceu limpa após os checks.

## Limites e decisão

A suíte ampla e sua comparação nominal com a base **não foram repetidas nesta rodada no Windows**. Os números da ampla Debian continuam sendo evidência relatada pela Arena. Os checks locais acima foram executados no novo commit; não se reutilizaram os números Windows do commit anterior como prova da U4. Isso não constitui garantia de ausência de qualquer defeito fora do perímetro testado.

Não houve alteração de código, documentos canônicos ou 08 pelo revisor; nenhum commit, push ou merge. Dados reais e a instância de uso na porta 5174 não foram alvo. MM-I/MM-O e C-3b não foram implementadas ou homologadas por consequência.

**Próximo passo:** executar o roteiro humano curto desta pasta e registrar o aceite somente se o proprietário concordar. A revisão técnica não exige nova rodada de correções antes dessa homologação. Não iniciar C-3b nem fazer merge automaticamente.
