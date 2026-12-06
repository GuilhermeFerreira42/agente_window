# Revisão independente da branch P-B — 14/11/2026

## Parecer

**As correções H1, H2, H3 e H5 foram confirmadas. A recuperação real de H4 também funcionou no Windows em prova externa, mas o teste entregue ainda falha nesse sistema. Há uma falha adicional reproduzida na migração do índice único das intenções. Não encerrar a homologação técnica da branch antes de corrigir esses dois pontos.**

Avaliação restrita ao commit `cd90ea589b0dd2cf1ebd39785a7d1977ee8f5667`, branch `0f2e5de2-agente-window`. Inclui os commits corretivos `6073281` e `cd90ea5`, além dos dois commits iniciais da P-B. Não cobre alterações futuras da Arena.

## Checkout e isolamento

- Clone independente: `C:/Users/Usuario/Desktop/arena/revisao-pb-arena-2026-11-14`. O repositório principal não foi substituído nem atualizado.
- 1.180 arquivos rastreados presentes; fonte codicon e imagens de branding incluídas. Nenhuma diferença nos canônicos em relação à base P-A `e0b337c`. A contagem de arquivos não prova sozinha a causa da falha anterior de transferência; comprova que o clone Git não reproduz a ausência.
- Fontes da branch não foram alterados; nenhum commit ou push feito pelo revisor. HEAD remoto conferido igual ao local.
- Node oficial 26.13.0; dependências já instaladas nesta máquina reutilizadas por junction. Os lockfiles do clone e da instalação são semanticamente idênticos (diferença de bytes por fim de linha). SQLite 12.11.1 compatível com Node 26 usado por alias/preload externo.
- Perfis, DB, JSONL, configurações e temporários descartáveis fora do repositório; HOME redirecionado pelo preloader oficial; sem credenciais de provedor. Nenhum dado pessoal utilizado.
- Servidor Vite/backend real em 5189, Chrome novo/headless; encerrado somente esse servidor próprio ao finalizar.
- O clone não inclui `ENTREGA_P_B.md` e a memória externa mencionados pela Arena. Parecer baseado no código, SPEC local aprovada e evidências reproduzidas, sem afirmar leitura desses artefatos ausentes.

## H1–H5: resultado independente

| Achado anterior | Resultado |
|---|---|
| H1: criação interrompida invisível | A mesma sonda anterior agora encontra a conversa no GET geral, revisão 1, conteúdo preservado e nenhuma intenção restante. Corrigido no cenário reproduzido. |
| H2: limpeza exclui legado vazio | Sonda de stage perdido conserva ID/título da sessão legada. Coluna placeholder e limpeza transacional presentes. Corrigido no cenário reproduzido. |
| H3: republicação antes de recusar base | Sonda recebe 503 com destino anterior intacto; candidato não publicado. Corrigido no cenário reproduzido. |
| H4: encerramento/reinício Windows | SIGSTOP removido e fronteiras sincronizadas. O teste da branch falha na interpretação do término; prova externa com somente essa interpretação ajustada recupera as duas fronteiras. Ver B1. |
| H5: indisponível sem identificação | Chrome real exibe título da conversa indisponível; saudável permanece visível; restauração dos bytes + retentar recupera a conversa; falha total mantém aviso distinto. Nenhum pageerror. |

As sondas H1–H3 foram reutilizadas da revisão anterior, com imports apontados ao clone, não reescritas para espelhar a correção. Artefatos: `sondas.ts`, `sondas-resultado.json`, `browser-ui.mjs`, `browser-resultado.json` e `browser-parcial.png`.

## Pendências para fechar

### B1 — Asserção POSIX ainda quebra o gate Windows (P2)

`src/server/session-persistence/reinicioProcessoPb.test.ts:183` exige `morte.signal === 'SIGKILL'`. No Windows observado, após o encerramento solicitado pelo próprio teste, o evento devolveu `{code:1, signal:null}`. Portanto o teste da branch reprova antes da reconciliação.

**Distinção importante:** não reproduzi falha do mecanismo de recuperação neste cenário. Em uma cópia externa do teste, ajustei exclusivamente a expressão que interpreta esse evento no Windows; os módulos de produto ficaram idênticos. A prova então confirmou intenção/bytes antes e depois do encerramento, reconciliação em processo novo, revisão/ACK corretos, leitura e nova gravação, tanto pré quanto pós-rename. Resultado 1/1 em 5,7 s de teste, sem retry de captura de janela.

**Correção necessária:** tratar o resultado de término por plataforma, mantendo a prova de que o filho estava na fronteira e foi efetivamente encerrado. Não aceitar qualquer exit 1 isoladamente como prova de SIGKILL. Conservar as verificações de fronteira, estado durável, novo processo e cleanup.

Evidências: `perimetro-e-reinicio.log/json`, `reinicio-externo-windows.log/json` e `reinicio-diagnostico.test.ts`. A cópia diagnóstica não equivale a teste verde do arquivo original e não foi integrada à branch.

### B2 — Migração legada fica sem unicidade de mutation_id (P2)

`src/server/session-persistence/writeIntents.ts:92–101` tenta criar `session_write_intents_mutation_uq` ANTES dos `ALTER TABLE`. Quando a tabela antiga ainda não tem `mutation_id`, a criação falha, o catch ignora o erro, a coluna é acrescentada e a conexão fica marcada como schema pronto. O índice não é tentado novamente nessa conexão.

**Reprodução:** perfil novo com tabela legada `session_id PRIMARY KEY REFERENCES sessions(id), marker`. Inicialização aditiva preserva a tabela, mas `PRAGMA index_list` mostra somente a chave primária. Duas chamadas reais a `registerWriteIntent`, com sessões diferentes e o mesmo `mutationId`, são aceitas. Consulta confirma duas linhas com a mesma identidade de mutação.

O ensaio verifica o contrato do journal e não afirma que duas gravações receberam ACK. A unicidade de receipts na finalização é uma proteção posterior; não substitui a unicidade exigida na admissão das intenções pela SPEC §3. Essa situação pode impedir a finalização de uma das operações.

**Correção necessária:** adicionar as colunas antes de criar/verificar o índice; não considerar schema saudável quando a garantia de unicidade não existe. Se registros antigos já tiverem duplicatas, preservá-los e produzir bloqueio/diagnóstico explícito, sem apagá-los para conseguir criar o índice. Testar migração na primeira conexão, antes de reiniciar, e colisão entre sessões.

Evidências: `sonda-schema.ts`, `schema.ps1`, `schema.log`, `schema-resultado.json`. Resultado observado: índice de mutation ausente; `rowsWithSameMutation.n=2`.

## Verificações

- Perímetro servidor/persistência/cliente: **222 aprovados, 2 falhas, 1 ignorado** (27 arquivos). Falhas: B1 e teste de worktree com diferença CRLF/LF. Esse conjunto não é exatamente a bateria Debian de 291 casos citada pela Arena.
- Typecheck app e node: exit 0. Build Vite: exit 0.
- Recuperação diagnóstica externa Windows: 1/1 aprovado nas duas fronteiras, sem alterações do produto.
- Navegador real: identificação, preservação da saudável, retentativa e erro total confirmados.
- Comparação ampla: resultados complementares registrados ao final desta revisão; logs `reinicio-diagnostico.log/json` (execução ampla do clone com um caso diagnóstico externo adicional) e `ampla-base.log/json` (worktree P-A). O caso externo deve ser separado na comparação.

## Limites e decisão

O progresso relatado pela Arena é real nos cenários H1–H5 verificados. A entrega não merece ser descrita como totalmente falha, mas também não satisfaz ainda todos os gates técnicos no Windows. Corrigir B1 e B2 e repetir os testes pertinentes antes de declarar P-B homologada. Nenhuma autorização de P-C, alteração canônica ou publicação é inferida deste parecer. P-A continua homologada.

Os diretórios de clone e baseline contêm junctions para dependências/runtime compartilhados. Não removê-los recursivamente sem conferir os alvos.

## Resultado final da regressão Windows

Base P-A: **1.686 aprovados / 49 falhas / 31 ignorados (1.766)**. Branch: **1.714 aprovados / 50 falhas / 31 ignorados (1.795)**. O log amplo inclui também a prova externa diagnóstica aprovada, totalizando 1.715/50/31 (1.796); ela foi separada da contagem da branch. Comparação nominal: as mesmas 49 falhas da base, mais apenas B1 (asserção de SIGKILL); nenhuma falha anterior resolvida. A falha CRLF/LF do worktree também ocorre na base. Há 29 casos novos na branch, sendo 28 aprovados e B1 reprovado. Evidência: `comparacao.json`. Os números Debian da Arena não foram usados como baseline Windows.
