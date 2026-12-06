# Reteste independente P-C — 15/11/2026

**Parecer: aprovada tecnicamente com ressalva de comunicação na interface, nos cenários verificados.** Os bloqueios PC-R1/PC-R2 da revisão anterior foram corrigidos. Não significa homologação humana automática, merge ou ausência de qualquer outro defeito.

Commit: `6feef9fb3c5eb69f7f7a319ed0184a2b8686d06c`, branch `0f2e5de2-agente-window`, pasta principal previamente atualizada por pull autorizado. Fontes não alterados neste reteste. Windows, Node oficial 26.13.0, SQLite compatível 12.11.1 via shim/alias de testes. Perfis curtos `C:/Users/Usuario/awpc-*`, HOME e configuração isolados, dados sintéticos, sem provedores reais/credenciais. Scripts e provas fora do repositório.

## Resultados

- Oito arquivos entregues: **136 aprovados / 13 ignorados / zero falhas** (149 casos). Inclui P-C servidor **19/19**, App **59 aprovados e 13 ignorados** (72 casos), recovery **5/5**, cliente **11/11**, aviso **12/12**, migração **2/2**, publicação P-B **22/22**, encerramento/reinício P-B **6/6**. Evidência `pc-reentrega.log/json`.
- Sonda PC-R1 da revisão anterior, com imports apontados à nova versão: **1/1**. Run SSE sintético permanece pendente ao cancelar e DELETE não é enviado. Evidência `sonda-cancelamento.log/json`; os 71 casos não selecionados da cópia do harness não são skips adicionais da bateria entregue.
- Sonda PC-R2 anterior: **1/1**, mensagem local adicional sobrevive ao status 410. Evidência `sonda-recovery.log/json`.
- Typecheck app e node: ambos exit 0, sem emissão de código; logs correspondentes.
- Chrome real/headless em contexto novo, backend/Vite reais, porta 5191 e perfil próprio: identidade excluída permanece 410; snapshot adicional permanece disponível; botão salva uma cópia nova com conteúdo; F5 e repetição mantêm **exatamente uma cópia da mesma tentativa**; nenhum pageerror. Evidência `browser-recuperacao.mjs` e `browser-resultado.json`.
- Servidor próprio 5191 encerrado após conferir PID/linha de comando. Servidores/terminais do usuário preservados.

A revisão do código confirmou estado `excluindo` antes do cancelamento, recusa de retorno não terminal e manutenção do controle; servidor ganhou guarda de run ativo antes do tombstone. O T19 recebido usa injeção da resposta da guarda; não alego ter executado nesta rodada uma exclusão real concorrente com ferramenta mutável de um provedor. O cliente/fluxo de recuperação foi exercitado sem modelo externo.

## Ressalva observada: aviso após cópia confirmada

Após salvar a cópia da identidade excluída, ela aparece no sidebar e o backend confirma seu conteúdo. Contudo o banner continua dizendo que a conversa possui alterações locais não salvas, com o mesmo botão, sem a confirmação específica de cópia salva que o hook tentou produzir.

Causa verificada: `sessionRecovery.ts`, `projetarRecovery`, substitui toda mensagem por texto genérico; o App compõe esse aviso a partir de `readSessionRecoveries()` para a origem excluída que não está na lista. Isso também substitui a mensagem nova escrita após confirmação. Não se trata de perda/duplicação: a prova real confirmou persistência e estabilidade após F5.

Recomendação: representar a confirmação de cópia por estado seguro/recibo estruturado, ou compor o aviso no App a partir do resultado confirmado. Não resolver persistindo mensagens arbitrárias/sensíveis sem projeção. Manter snapshot e identidade excluída bloqueados, distinguindo conteúdo local preservado de cópia já confirmada. Acrescentar teste UI de clique em cópia após 410, ACK, F5 e retentativa; a retentativa deve continuar sem duplicar.

Esta ressalva é de clareza do estado, relevante para P-T10 e para não induzir o usuário a achar que a cópia não foi salva. Não foi classificada como novo bloqueio de integridade dos dados nos cenários observados. Se o aceite exigir confirmação textual específica em todos os fluxos, finalizar esse pequeno ajuste antes do aceite sem ressalvas.

## Limites da rodada

Sem nova ampla/build/lint: rodada focal sobre a reentrega e consumidores, com tipos e prova real da cópia. Não endosso como próprios os números Debian do relato. As tentativas iniciais de navegador que esperavam o texto de confirmação revelaram a ressalva; outra tentativa encontrou títulos iguais de fixtures de execuções anteriores. A prova final usa título único por fixture e filtra a contagem pelo slug da origem, para não confundir conversas diferentes. Estado de produto não foi alterado para passar testes.

Nenhum commit, push ou merge. Nenhum canônico alterado nem dado pessoal utilizado. Não avançado C-1. Artefatos originais `/home/user/execucao-pc` não estão disponíveis nesta máquina; avaliação usa código e evidências produzidas aqui. P-B já passou o gate Windows, apesar da pendência ainda citada no relatório da Arena.
