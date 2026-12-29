# P2/P3 — Parar/Continuar com cancelamento pendente · Relatório da correção e do encapsulamento

Base: `f51c7ac` (provas) · Estado: implementada e testada tecnicamente; **não homologada** — a homologação continua exclusiva do proprietário.

## Escopo

Rodada autorizada pelo proprietário para, depois da extração da projeção de histórico (P1, `4b1a282`):

1. **P2** — reproduzir e provar a corrida entre o cancelamento pendente de uma execução (B) e a retomada por Continuar (nova execução C) no mesmo `runKey`, e corrigir, se reproduzível, sem tocar payload, protocolo SSE, persistência ou topologia;
2. **P3** — retirar `execucaoDeConversa.map` e o alias `agirAtivas` do `App.tsx`, deixando só consultas e operações por intenção no coordenador, com reversão isolada do P2.

## Resultado

| Etapa | Commit | Entrega |
|---|---|---|
| P1 — projeção de histórico | `4b1a282` | `projetarHistoricoDoModelo` no domínio; três fluxos compartilham a regra |
| P2 — provas da investigação | `f51c7ac` | relatórios, 5 jornadas de UI e prova isolada do coordenador |
| P2 — correção funcional | `a444f03` | o ACK do Parar não conclui a execução substituta |
| P2 — tipagem do harness | `d801fae` | mocks do coordenador com assinaturas exatas |
| P3 — encapsulamento do registro | `a8ebc68` | o mapa deixa de existir na API pública do coordenador |

Nenhum push, publicação, merge ou deploy foi feito nesta rodada. A homologação de `eee0cea` pendente do proprietário não foi reaberta.

## A corrida comprovada e corrigida (P2)

Cenário, com transporte controlável e `runId`/`generation` verificáveis:

1. execução **B** em voo; o dono clica **Parar execução**; o pedido `POST /api/agir/cancel` **fica pendente**;
2. num cartão Continuar antigo, o dono inicia a execução **C**, que registra na **mesma chave** `sessao:chat` (comportamento T7/T8, por design);
3. o servidor responde `cancelled` / `cancelled_with_effects` ao cancelamento de B.

Antes da correção: o ACK encerrava **todas** as bolhas `running` do chat (inclusive a de C), `map.delete(runKey)` apagava o controle **atual** (C) do registro, e a bolha de C deixava de aceitar conteúdo (`running=false`). C ficava invisível para Parar e para a exclusão (zero cancelamentos novos); o carimbo de efeitos ia também para a bolha de C.

Depois da correção (`pararExecucoes.ts` + injeção em `App.tsx`):

- snapshot das bolhas `running` **no momento do pedido** (`emVoo`);
- o registro só perde a chave se ainda é o **mesmo objeto** pedido para abortar (`removerSeDono`);
- efeitos de conclusão (bolha, conteúdo, cartões, carimbo de efeitos, status) valem **só para as bolhas do snapshot**;
- chat/sessão permanecem `working` enquanto algo corre (mesma regra de `completeChatRun`); `limparTemporizadores` só quando nada mais corre no chat.

Evidência após a correção: `pararContinuarInvestigacao` 5/5 (as duas rodadas de corrida passaram a exigir o comportamento corrigido; a prova da base está preservada em `f51c7ac` e em `saneamento-arquitetural-2026-12-10/reports/P2-investigacao-parar-continuar.md`); `pararExecucoes` 10/10; regressões verdes: `agirSubstituicaoMesmoChat` 3/3, `c3aSend` 36/36, `regeneracaoTrocaConversa` 2/2, `decidirCartao` 8/8, `limpezaTimers` 3/3, `substituicaoRegistro` 4/4; typecheck e build verdes.

## Encapsulamento (P3)

- `execucaoDeConversa` não exporta mais o `Map`; a API pública passa a ter `temExecucaoEmVoo`, `execucoesComPrefixo` e `removerSeDono`.
- `introspeccaoMapa()` fica marcada como **API só de testes** (a prova `substituicaoRegistro` inspeciona a chave por `runKey`).
- `App.tsx` perde o alias `agirAtivas`: exclusão de sessão, Parar, `temExecucaoEmVoo` de contexto e retomadas consultam/apagam pelo coordenador.
- `pararExecucoes` recebe uma porta estreita (`entradas(prefixo)` + `removerSeDono`) em vez do mapa cru.
- A sequência de exclusão (cancelar → aguardar `pending` → falha honesta → retomada) permaneceu idêntica; só a fonte dos dados mudou (coordenador).

## O que NÃO mudou / o que ficou pendente da revisão do gate

- **Os ouvintes internos do coordenador** (`onDone`/`onError`/`onTeto`) ainda apagam o controle da chave incondicionalmente; uma conclusão tardia de A apagaria a inscrição de B. O caminho de UI não entrega esses frames (o cliente encerra a leitura no teto/cancelamento e o dono só vê esse delete em testes isolados do coordenador), e a decisão registrada é deixá-lo para a **revisão do gate pelos proprietários**, com a mesma proteção por identidade aplicada se aprovada. Não foi alterado aqui para não mudar, sem aprovação do dono, nenhuma propriedade do caminho homologado.
- **`substituicaoRegistro.test.ts`** documenta esse comportamento interno e continua verde; ele vira vermelho se o guard interno for adotado — nesse caso ele deve ser reescrito para o comportamento esperado, como feito na jornada P2.
- Payload, protocolo SSE, persistência, dados e fronteiras protegidas: **zero mudança**.
- Limitações herdadas e mantidas: `agendarConclusaoAprovacao` compartilha o mapa `pendingResponseTimers` (chave `runKey`) com outros players; só `limparTimersDoChat` o esvazia. O recorte do timer de T9 pertence à avaliação da revisão.

## Não verificado / limites honestos

- Windows, provider real (Nemotron/LiteLLM), F5 com persistência real e dois worktrees: **não executados** nesta rodada.
- approval-flag de C e bolha "Prévia + Permitir tudo": sem fixture nesta sonda.
- Corrida exercitada apenas para B(pending) → Continuar (cartão antigo) → ACK(B); outras interseções não foram esgotadas.
- A correção altera testes de prova da base (as duas rodadas de corrida), reescrito explicitamente e sem mascarar falha; os dois commits são reversíveis isoladamente (`git revert a444f03` preserva a base em `f51c7ac`).

## Próximo passo

Revisão do gate pelo proprietário (P2 → P3), incluindo a decisão sobre o delete interno dos ouvintes; depois, a retomada do inventário R1–R15 e a entrega única, com os canônicos atualizados na devolutiva final.
