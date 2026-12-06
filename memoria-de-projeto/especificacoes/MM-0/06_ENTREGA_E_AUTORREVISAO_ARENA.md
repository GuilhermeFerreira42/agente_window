# 06 — Execução autônoma e entrega verificável da Arena

Este arquivo acompanha a SPEC; não amplia a autorização. Ao receber ordem do proprietário para implementar MM-0, a Arena deve executar o ciclo completo abaixo e parar para homologação individual. Não basta marcar tarefas ou devolver falhas para o proprietário diagnosticar.

## Ciclo de trabalho

1. **Contextualizar:** ler este pacote e os canônicos; conferir branch, HEAD, diff e mudanças de outros agentes. Comparar com a base 775e4a6. Registrar impacto se houver evolução; preservar trabalho local. Não tocar dados pessoais.
2. **Medir baseline:** preparar ambiente fixado; registrar versões e falhas nominais no mesmo ambiente que será usado depois. Preparação de nativos não é alteração de produto; não usar dependência externa da máquina do Codex como pré-requisito do pacote.
3. **Implementar o núcleo:** uma definição de contratos, validação e funções puras, com testes representativos. Sem classes/registries/processos genéricos para antecipar MM-O, sem App novo e sem gerar mídia.
4. **Integrar por portas:** aliases/exports de tipo e fixtures das três casas. Confirmar que nenhum payload ativo passa a aceitar partes que a persistência atual apagaria. Manter comportamento textual.
5. **Atacar as próprias hipóteses:** executar todos os negativos e positivos da matriz, incluindo ausência de codec, pool incompleto, identidade stale, conteúdo somente de mídia e pronto sem hash. Revisar fronteiras e concorrência conceitual dos IDs; corrigir achados internos antes da entrega.
6. **Validar:** foco, regressão pertinente, typecheck, build, lint e ampla comparável. Gerar logs/JSON sem segredos. Corrigir falhas novas do escopo até passar; não bypassar protocolo/caminho real com flag de teste nem afrouxar asserção para obter verde.
7. **Gate Windows:** executar quando houver ambiente; caso contrário fornecer receita portátil real e indicar pendência honestamente. Após receber log Windows, corrigir o escopo autonomamente e repetir os alvos afetados, sem exigir revisão integral a cada ajuste.
8. **Documentar e entregar:** preencher 07; atualizar somente os canônicos existentes pertinentes conforme autorização da implementação (normalmente 03/04/06/07/09; 08 somente com aceite humano). Não criar décimo canônico ou afirmar MM-I/MM-O implementadas. Preservar memória externa com estado e evidências.
9. **Parar:** sem C-2/C-3/MM-I/MM-O automático, sem merge. Commits/push apenas no canal/branch que o proprietário tiver autorizado para a execução; esta SPEC não autoriza push por si só.

## Critério de conclusão técnica

Classificar exatamente uma condição:

- **Pronta para homologação humana:** matriz atendida, foco e gates pertinentes passam, nenhuma regressão nova não resolvida, Windows realmente validado e limitações declaradas.
- **Pronta para gate Windows:** validação disponível concluída e receita Windows entregue; execução Windows ainda falta. Não chamar de homologada ou pronta final.
- **Incompleta/bloqueada:** falha nova, requisito ausente ou decisão necessária impede concluir. Dizer o que foi reproduzido, tentativas e menor entrada necessária; não declarar conclusão para encerrar esforço.

Falhas preexistentes podem permanecer quando demonstradas nominalmente e fora do escopo, com impacto explícito. Não registrar “nenhuma regressão” com base em contagens incompatíveis ou logs de outra revisão. Não exigir resolver toda dívida do repositório para entregar contratos neutros.

## Pacote mínimo de evidência

- Commit de base e revisão testada; diff e lista de arquivos, com papéis descritos.
- Matriz R/T preenchida, nomes dos testes e arquivo de cada prova; negativos com resultado real.
- Logs e JSON de foco, baseline/ampla e comparação nominal, typecheck/build/lint; declarar skipped e motivo, sem tratá-los como executados.
- Receita de reprodução a partir de checkout limpo, runtime oficial, perfil temporário e paths portáveis. Não depender de pastas /home/user, da memória pessoal do Codex ou de provedores/chaves privados.
- Resultado Windows ou pendência expressa, roteiro humano curto e falhas fora do escopo com referência.
- Evidências extensas fora do Git; resumo de estado suficiente nos canônicos/Git para outra IA continuar sem o histórico da conversa.

## Revisão crítica de fechamento

Antes de escrever “concluído”, responder com evidência: há só uma definição de cada contrato? Os testes importam a implementação real? Os campos desconhecidos falham sem apagar dados? Algum helper inferiu capacidade pelo modelId? O pool usa interseção real? Alguma flag de teste substitui comportamento? Texto antigo e o caminho Agir foram preservados? O App cresceu? Houve IO ou serviço novo sem necessidade? Há alias/export sem função explicável ou um parser ativo que aceita dados futuros sem storage? O comando Windows coleta de fato os testes pedidos?

Nenhuma especificação garante ausência de bugs. O objetivo é reduzir retrabalho tornando a obrigação de provar comportamento parte da entrega da Arena. Revisão independente e homologação humana continuam distintas.