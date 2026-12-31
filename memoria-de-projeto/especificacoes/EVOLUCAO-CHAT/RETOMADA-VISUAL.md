**Vigente após c6206a8 · [Segunda auditoria Windows](auditoria-windows/segunda-auditoria/README.md).** A Arena já executou a primeira rodada. Partir de candidato/entrada-chats-interface em c6206a8 ou descendente conferido. Priorizar N12 e N01–N11 e revisar N13–N22 e lacunas adicionais. A prova adicional falhou em 11 das 16 verificações. Não voltar a 48e25a8.

**Vigente em 30/12/2026.** [Auditoria Windows e instruções para a Arena](auditoria-windows/README.md). A candidata publicada 48e25a8 substitui os SHAs e as instruções de bundle abaixo. As referências anteriores ficam como histórico.

# Retomada visual do Agente Window

Abra [a galeria comparativa](referencia-visual/index.html) e leia as SPECs de [aparência](SPEC-APARENCIA.md) e [chats](SPEC-CHATS.md). Use o produto na revisão `82c0cc6d7edb2797696c1306c8ec4f960bd2b5b9`, na linha de trabalho `candidato/entrada-chats-interface`. A revisão contém os commits do OpenCode e do Codex. A base remota conhecida dessa candidata é `27c881f`. Confira o remoto e aplique o bundle de continuidade se o SHA ainda estiver apenas no Windows. Preserve o checkout principal da Arena.

## Primeira entrega

- Revise primeiro a lateral e o centro. Preserve os botões Nova sessão e Personalizações e suas funções. Organize grupos, chats aninhados, estados, recuos e metadados. Compare a largura e o alinhamento da conversa, do cabeçalho e do compositor em telas largas e estreitas.
- Use os prints do VS Code como referência de hierarquia e densidade. Escreva CSS próprio do Agente Window. Para atividade, substitua os cartões volumosos do grupo expandido por uma sequência compacta de etapas. Mantenha o resumo curto quando recolhido e as ações que exigem aprovação visíveis. Use eventos disponíveis no produto.
- Preserve criação de segundo chat, modos Múltiplos e Único e reabertura pela lateral com o mesmo histórico. Preserve a prova de gravação no servidor antes do F5. Use a automação de navegador disponível no harness com build de produção e perfil descartável.
- Entregue capturas comparáveis e um relatório único. Faça commits isolados e publique a candidata para revisão no Windows. O aceite e a integração na arena dependem do proprietário.

## Evidência disponível

As quatro imagens de referência vieram do proprietário no Windows. As três imagens do Agente Window foram geradas pelo Codex no Playwright com dados descartáveis. A galeria alterna imagens locais. Ela serve para comparar estados e não executa o VS Code. A Arena leu a fonte oficial 1.150.0 no Debian. O ambiente lá não conseguiu abrir a janela Agentes. Se precisar aprofundar, consulte `sessionsActions.ts`, `chatListRenderer.ts` e `chatToolGroupSummary.ts` na fonte dessa revisão.

Em `82c0cc6`, Playwright passou 2/2 em produção e o conjunto focado passou 34/34. O verificador Windows registrou typecheck e build verdes e matriz com 199 aprovados, 5 falhas e 13 omissões. Confira por nome os quatro casos de App.test.tsx e o caso Abrir ao lado de centerFrontierApp.test.tsx. Há um contrato R1 explícito de descarte do rascunho no reload em tensão com a recuperação do texto na mesma aba introduzida na candidata. Trate a divergência na revisão e reporte a decisão antes de alterar a asserção. A entrega visual não equivale à homologação.
