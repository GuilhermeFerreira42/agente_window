# Entrega C-2 — preencher com resultados reais

## Identidade e condição

- Branch/base/head; commits de código e docs; status de publicação, árvore e merge.
- Ambiente exato: SO, Node/npm canônicos, browser, workers, perfis sintéticos.
- Condição: pronta para homologação / pronta para gate Windows / incompleta. Não inferir aceite humano.

## Requisitos e arquitetura

| ID R/T | Arquivo/teste/evidência | Resultado real | Limitação |
|---|---|---|---|
| C2-R01…R12 / C2-T01…T30 | preencher individualmente | não usar “coberto” sem prova | declarar |

- Donos antes/depois, peças reaproveitadas e novas; uma fonte por estado.
- Diff App: contagem antes/depois e regras transferidas; explicar por que os novos módulos não são gerenciadores paralelos.
- Primeiro envio: texto/par/modo/permissão e ordem de ACKs capturados no provider fixture.
- Visual 08: screenshots do centro/lateral nos viewports exigidos; This Computer ausente, seletor superior real; projeção Chat/workspace por identidade, títulos/pastas homônimos sem colisão, sem duplicação de sessão/Personalizações.
- Falha após criação: identidade e contagens de sessão/mensagem/run antes/depois da retentativa.

## Defeitos e autorrevisão

Tabela achado → reprodução vermelha → correção no dono → verde → regressão. APIs novas são contratos novos, não falsas reproduções por helper ausente. Listar também cenários adversariais que não encontraram falha e como foram observados.

## Gates

| Gate | Comando/revisão | Resultado exato | Log/JSON externo |
|---|---|---|---|
| Baseline ampla + lint | preencher | pass/fail/skip/coleta | preencher |
| Unitários C-2 e regressão | preencher | por suíte, sem contar skip como pass | preencher |
| Typecheck/build/lint | preencher | retorno e ocorrências novas | preencher |
| Ampla final | preencher | resultado bruto e diff nominal | preencher |
| E2E C-1 / C-2 | preencher | cenários executados; fixture ou provedor real | preencher |
| Windows | preencher | execução real ou pendência | preencher |

Nomear todas as falhas novas/resolvidas/preexistentes, erros de ambiente e skips adicionais. Reteste não apaga o resultado inicial. Contagem não substitui nomes.

## Roteiro e transferência

Um comando Windows reproduzível; caminhos relativos ao repo/pacote, não /home/user hardcoded. Perfis externos curtos e porta de teste própria. Artefatos fora do Git; registrar resumo suficiente nos canônicos. Pacote transferido deve incluir todos os textos/scripts e manifesto com hashes conferidos; não incluir segredos, runtime ou node_modules.

## Pendências e parada

Declarar decisões reais, riscos remanescentes e condição de homologação. Listar explicitamente o que não foi executado (Windows, API remota, captura visual, etc.). C-3/U-1/MM-I/MM-O não iniciadas; não atribuir aceite M1–M8/MC1 ou correção C1-EXCLUSAO-01.
