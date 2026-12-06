# Correção C-1 — R2-1/R2-2, 16/11/2026

Autorização expressa do proprietário: corrigir diretamente e atualizar documentação ao terminar. Base `7ac8260`, branch `0f2e5de2-agente-window`. Alterações locais intencionais, ainda sem commit/push/merge.

## Resultado

**R2-1 e R2-2 encerrados tecnicamente. C-1 pronta para homologação humana nos cenários validados.** Não foi presumido aceite humano nem iniciada MM-0.

- `useLandingSubmission` é responsável pelo rascunho e pela serialização da criação, sem alterar App.tsx. O texto continua visível; durante o pedido, textarea fica somente leitura e botão/Enter não geram outro envio. A interface anuncia a espera. `false`, rejeição e exceção síncrona preservam texto e liberam nova tentativa; somente aceitação limpa o campo. Com isso, não existe a janela em que um novo rascunho ocultaria o primeiro envio não confirmado.
- O E2E usa `JSON.parse` para extrair `path` e `cwd` antes da comparação normalizada. Nenhuma adaptação externa da spec foi necessária para o gate Windows final.
- Três testes novos de componente cobrem recusa, rejeição e exceção síncrona; verificam texto, bloqueio de edição/reenvio e retentativa.
- Um sexto cenário integrado retém a criação, tenta editar/reenviar, devolve 500 controlado e verifica rascunho preservado, edição liberada, retry real com uma só sessão e F5 sem duplicação.

## Evidências finais

| Gate | Resultado | Arquivo |
|---|---|---|
| App, centerFrontierApp e SessionLanding, 3 arquivos | 91 aprovados / 13 pulados / 0 falhas | `foco.json`, `foco.log` |
| Runner original `platform/scripts/e2e-c1.ps1`, spec no repositório | 6/6 | `integrado-oficial.log` |
| Build oficial de workspace, incluindo TypeScript e Vite | exit 0 | `build.log` |
| ESLint dos quatro TS/TSX alterados, cwd workbench-v2 | exit 0 | `lint-workbench.log` |
| `git diff --check` | sem erros | verificação final |

O primeiro ensaio do novo E2E falhou por seletor de status ambíguo; corrigido para identificar o aviso de preservação. O ensaio final do runner passou integralmente. Uma chamada inicial de lint na raiz platform não encontrou a configuração; o gate válido usa cwd workbench-v2. Avisos existentes do build sobre chunk grande e boundary nativo desabilitado não foram corrigidos nesta fatia.

Windows, Node 26.13.0 e Chrome local; perfis temporários externos com HOME/dados/configurações isolados e credenciais removidas. Native SQLite 12.11.1 compatível carregado por alias/preload externo sem modificar dependências versionadas. Provedor SSE HTTP fixture local; não é teste de LightLLM em produção. A falha de criação é sintética e controlada; a retentativa usa servidor e publicação reais.

Ampla não repetida; resultados globais Debian anteriores permanecem históricos. Migração/cascata, Chat sem FS/Git/PTY e recuperação após reinício voltaram a passar no integrado. Dados pessoais não utilizados. Servidor próprio 5211 encerrado.

## Documentação

Canônicos 03/04/06/07/09 atualizados: comportamento real do handshake, resultados Windows, limitações e dívida atual do App (2889 linhas, sem alteração nesta correção). `08` preservado porque não houve nova homologação humana. Nenhum documento canônico adicional criado.

Próximo passo: homologação pelo proprietário, sem avançar automaticamente. Um eventual commit/push não foi solicitado nesta rodada.

## Aceite e publicação posteriores

Em 16/11 o proprietário homologou a C-1 com dívida C1-EXCLUSAO-01 (primeira exclusão pode recusar por revisão; funciona após F5 conforme relato). Registro nos canônicos 03/06/07/08/09 e captura externa `exclusao-primeira-tentativa.png`. Commit **775e4a6** criado e push confirmado em `0f2e5de2-agente-window`; árvore limpa. Sem merge na base nem avanço MM-0. Este registro sucede o estado sem commit descrito na entrega acima.
