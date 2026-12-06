# C-1 — reteste da rodada 2, Windows, 16/11/2026

## Resultado

**Não encerrar a C-1 ainda.** A recusa durante validação agora avisa e devolve o texto, mas a correção não preserva o envio recusado se o usuário já começou outro rascunho durante uma operação assíncrona. Defeito confirmado em sonda de componente e no navegador. O runner oficial também falha na comparação de caminho serializado em Windows.

Pull autorizado, fast-forward `50386ad..7ac8260`, branch `0f2e5de2-agente-window`; commits de código `6db61d1` e documentação `7ac8260`. Árvore versionada limpa antes/depois. Não alterei fontes, canônicos ou dados pessoais, nem fiz commit/push/merge. Somente scripts/provas e memória operacional externos.

## R2-1 — preservar o primeiro texto recusado quando já existe novo rascunho (P2, bloqueia encerramento)

Local: `platform/apps/workbench-v2/src/components/SessionLanding.tsx:67–72`.

O submit esvazia imediatamente o campo. Quando `onSubmit` retorna `false` ou rejeita, `devolver` só restaura o original se o campo continuar vazio. Se o usuário digitou outro texto enquanto a criação aguardava, a função conserva o texto novo e descarta o primeiro, que ainda não foi publicado.

Reprodução determinística no navegador, com Vite e rotas reais salvo a falha controlada de criação:

1. Selecionar Pasta e aguardar seleção e Explorer, sem depender da corrida anterior.
2. Interceptar `/api/worktrees` e segurar a resposta.
3. Enviar `PRIMEIRA mensagem sem publicacao`; aguardar chegada do pedido.
4. Digitar `SEGUNDA mensagem em edicao` enquanto a resposta está pendente.
5. Liberar o pedido com status 500 e mensagem `FALHA SINTETICA DE CRIACAO`.
6. O aviso aparece e o campo conserva a segunda mensagem. A primeira não aparece na interface nem no localStorage, e nenhum caminho de publicação foi alcançado porque a criação falhou antes de `persistSession`.

Resultado capturado: `SONDA {"campo":"SEGUNDA mensagem em edicao","originalVisivel":false,"originalNoStorage":false}`. Não é perda de conversa já salva; é perda de texto não confirmado. A sonda de componente também confirma: falha com campo vazio devolve corretamente; falha com novo rascunho perde o original.

**Correção necessária:** preservar o envio pendente até a aceitação ou manter sua recuperação explícita, sem sobrescrever o rascunho novo. Tornar o estado de envio pendente explícito se necessário; não depender de `setText('')` como trava de envio. Acrescentar regressões de resolução `false` e rejeição/erro assíncrono com digitação intermediária. A política pertence ao componente/hook responsável, evitando ampliar regras de negócio no App.

O texto da Arena diz que `workspaceChangePending` cobre o envio aceito. No código atual esse estado só é alterado no fluxo de troca/validação; `handleLandingSubmit` o consulta, mas não o ativa durante criação/publicação da sessão. Portanto, não há essa trava durante o pedido usado na reprodução acima. Não foi necessário presumir ou provar duplicação de sessões para demonstrar a perda do texto.

## R2-2 — comparação de caminho serializado faz o runner Windows falhar (P2, gate não concluído)

Local: `platform/apps/workbench-v2/e2e/c1_correcoes.spec.ts:37`, consumidores em `:364–365` e `:372`.

Executei o `platform/scripts/e2e-c1.ps1` entregue, sob perfil isolado, Node fixado e preload SQLite compatível. Resultado: **2 aprovados / 1 falhou / 2 não executados**. Falha em `chamadasWorkspace.length`, esperado >=1, recebido 0.

`r.corpo` e os frames PTY são JSON bruto: um caminho `C:\fixture` aparece com barras escapadas na serialização. `norm` troca cada barra por `/`, produzindo separadores duplicados no JSON, mas simples em `PASTA`. A busca de substring falha mesmo com requisição correta e resposta de modelo concluída. A mesma construção existe na prova de cwd do terminal.

**Correção necessária:** fazer `JSON.parse` antes de comparar o campo `path`/`cwd`, e aplicar normalização aos valores dos caminhos. Não normalizar o JSON inteiro como se fosse caminho. Reexecutar o runner original no Windows, sem alterações locais da spec, com 5/5.

Em cópia externa da spec, mudei somente essas duas comparações para usar os campos decodificados. Os cinco cenários passaram em 36,3s, incluindo a recusa durante validação e posterior reenvio. Isso comprova o avanço funcional e identifica o falso negativo; não torna verde o gate original entregue.

## Validações desta rodada

| Verificação | Resultado | Evidência |
|---|---|---|
| App/SessionLanding e fronteira App correlata, 3 arquivos | 88 aprovados, 13 pulados, 0 falhas | `foco.json`, `foco.log` |
| TypeScript app e node | exit 0 em ambos | `typecheck-app.log`, `typecheck-node.log` |
| Runner Windows original | 2 pass / 1 fail / 2 não executados | `integrado-oficial.log`, `runner-oficial-falha.trace.zip`, `runner-oficial-falha.md` |
| Spec externa com comparação de caminho decodificada | 5/5 | `integrado-cinco.json`, `integrado.log` |
| Sondas independentes de handshake | 1 passa, 1 falha | `handshake.test.tsx`, `handshake.json`, `handshake.log` |
| Sonda independente no navegador (falha de criação + novo rascunho) | Falha esperada comprova perda do primeiro texto | `sonda-browser.log`, `integrado.json`, `c1_correcoes.spec.ts`, `playwright-results/`, `test-results/sonda_falha_criacao_novo_rascunho.png` |

Não executei novamente ampla/build/lint, migração ou perímetro P-B/P-C: o delta funcional desta rodada está restrito ao handshake; a rodada anterior mantém suas evidências datadas. Os números amplos Debian declarados pela Arena não foram convertidos em validação local.

## App e documentação

A dívida agora está registrada em 04/06 e não foi feita refatoração geral, conforme o limite declarado. Isso torna o estado mais honesto, mas não reduz responsabilidades por si só. O arquivo passa de 2875 para 2889 linhas físicas nesta rodada; o número 2845→2875 documenta a rodada anterior, não o tamanho final. Não bloqueio a C-1 por contagem de linhas; o bloqueio é a preservação incompleta de texto.

A prova de validação pendente confirma um caminho antes defeituoso e agora corrigido. Não demonstra, sozinha, que a causa de toda ocorrência intermitente pós-seleção da rodada anterior era a mesma. O novo achado acima é independente dessa atribuição.

## Ambiente e limites

Perfis temporários externos curtos, HOME e dados/configurações isolados pelo preload do projeto, credenciais removidas do ambiente dos processos de teste. Node 26.13.0 fixado e SQLite 12.11.1 compilado externamente para esse Node; nenhuma mudança de dependências versionadas. Chrome local. Provedor SSE fixture local, não LightLLM de produção; sem conclusão sobre o 429 histórico.

As alterações para decodificar caminhos ficaram apenas na cópia externa de investigação. A sonda do navegador mantém as demais rotas reais e simula somente a indisponibilidade de criação, com gate de chegada/liberação explícito, sem pausa arbitrária. A classificação não depende de teste com provedor externo.

Próximo passo: Arena corrigir R2-1 e R2-2 na mesma fatia, demonstrar as regressões e repetir o gate Windows. Sem homologação humana presumida e sem avanço MM-0. O servidor 5211 foi encerrado ao final pelo harness.
