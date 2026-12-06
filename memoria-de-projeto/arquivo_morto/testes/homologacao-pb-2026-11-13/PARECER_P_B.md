# Homologação técnica independente da P-B — 13/11/2026

**Resultado: REPROVADA nesta rodada.** Há defeitos funcionais reproduzidos na recuperação e uma lacuna de interface, além de teste de reinício incompatível com Windows. A P-A permanece homologada; este parecer avalia a nova cópia com P-B. Não houve correção de código, commit, push ou alteração dos nove canônicos.

## Base, escopo e ambiente

- Repositório: `C:/Users/Usuario/Desktop/arena/agente_window`, branch `arena`, HEAD `e0b337c`. A P-B recebida está em alterações locais, com novos módulos não rastreados; o HEAD sozinho não identifica seu conteúdo.
- Referência: `../replanejamento-2026-11-13/SPEC_PERSISTENCIA.md`, principalmente §§3, 4, 7 e critérios P-T05, P-T06, P-T09 e P-T10. A autorização posterior do proprietário rege a execução, embora a SPEC preserve seu cabeçalho histórico de candidata.
- Windows, Node oficial 26.13.0, dependências locais. SQLite 12.11.1 compatível com esse runtime reutilizado de `../execucao-pa-2026-11-13/native/`, por alias/preload exclusivo dos processos de teste, sem reinstalar dependências do produto.
- HOME via preloader oficial; DATA_DIR, configurações, temporários e perfis isolados fora do repositório. Credenciais de provedor não foram copiadas. Nenhuma conversa real foi usada.
- Interface exercitada em Chrome real headless, contexto de navegador novo, contra o Vite e backend reais em loopback 5188. Somente este servidor próprio foi encerrado ao terminar.
- `ENTREGA_P_B.md` e os logs originais da Arena não foram localizados nas pastas de projeto/memória pesquisadas. O resumo recebido não substitui essas evidências. As conclusões abaixo têm reprodução própria.

## Achados que impedem o aceite

### H1 — Criação interrompida fica invisível na listagem (P1)

**Fato reproduzido.** Em perfil novo, a criação tem intenção durável e JSONL publicado, mas ainda não possui linha em `sessions`. GET geral devolve HTTP 200, `sessions: []`, `unavailable: []`, `state: 'ok'`; a intenção continua pendente. GET pelo ID consegue finalizar e devolver a conversa.

**Causa:** `src/server/session-persistence/index.ts:445–455` enumera somente `listSessionRecords()` e reconcilia apenas esses IDs. O journal de criações sem catálogo não é enumerado; também não há varredura de inicialização no plugin.

**Impacto:** uma aba nova sem backup local ou sem conhecimento do ID vê falsa ausência. Os bytes não foram apagados; a descoberta e recuperação normal estão incompletas. O teste E5 cobre recuperação por ID e não captura esse caso.

**Correção necessária:** incluir intenções pendentes sem linha no catálogo na descoberta/reconciliação, sob a fila existente, retornando conversa finalizada ou diagnóstico explícito. Testar criação interrompida antes/depois do rename com GET geral e navegador sem backup.

### H2 — Limpeza apaga sessão legada vazia legítima (P1)

**Fato reproduzido.** Uma sessão anterior à revisão/receipt, com zero mensagens, recebe atualização com base 0. A intenção é registrada como atualização (`criacao:false`). Se o stage desaparecer antes da publicação, a reconciliação retorna `limpo` e a linha original de `sessions` é excluída.

**Causa:** `writeIntents.ts:249–255` identifica placeholder de criação apenas por base 0, ausência de receipt e `message_count=0`. Essas condições também descrevem uma sessão legada válida. A distinção `criacao` usada no registro não fica comprovada duravelmente para essa limpeza.

**Impacto:** perda da identidade/metadados de conversa vazia preexistente, com possível efeito em registros dependentes; não se trata de exclusão autorizada nem de P-C.

**Correção necessária:** distinguir duravelmente um placeholder criado pela própria operação de um registro anterior. Remover somente o placeholder comprovado, junto da intenção, em transação. Acrescentar regressão para atualização de legado vazio e manter a prova de criação com journal legado/FK.

### H3 — Base divergente é conferida depois de republicar (P2)

**Fato reproduzido em fixture de inconsistência.** Com intenção de base 1, stage íntegro e destino antigo intacto, o catálogo é avançado para revisão 3. A reconciliação responde 503, porém já substituiu o destino pelo conteúdo candidato da intenção antiga.

**Causa:** `publicacaoRecuperavel.ts:53–54` chama `publishStagedTranscript` antes de `finalizarComVerificacao`; a checagem da revisão está em `:71` em diante. O ramo de stage ausente (`:59`) também libera a intenção sem conferir o catálogo.

**Limite da evidência:** a divergência do catálogo foi produzida deliberadamente na fixture; não afirmo que o fluxo comum com um escritor a produz. A prova demonstra que a recusa anunciada não é sem efeitos e não conserva o destino em um estado não comprovável.

**Correção necessária:** validar catálogo, identidade e base antes de qualquer republicação/limpeza e revalidar na finalização transacional. Um estado divergente deve conservar os artefatos e permanecer explicitamente indisponível. Testar destino e catálogo, não apenas o status HTTP.

### H4 — Teste E4 não executa no Windows (P1 de validação)

**Fato reproduzido.** `reinicioProcessoPb.test.ts:142` lança `TypeError: Unknown signal: SIGSTOP`. O processo filho chegou a fazer gravações reais; não foi falha de SQLite nem de descoberta do runner. O teste não prova recuperação após morte neste sistema. O caminho de erro também não garante encerramento do filho em `finally`.

**Correção necessária:** teste de encerramento forçado compatível com Windows, com sincronização explícita da fronteira e limpeza garantida dos processos próprios. Repetição por tentativa até capturar uma janela não substitui a prova de qual fronteira foi interrompida. A bateria deve passar sem bypass do protocolo.

### H5 — Diagnóstico parcial não identifica o item indisponível na UI (P2)

**Fato confirmado no navegador real.** Com uma conversa saudável e outra cujo JSONL sintético foi corrompido, a saudável permanece visível e o banner parcial aparece. O título e o ID da indisponível não aparecem. O banner informa apenas a quantidade. Ao restaurar os bytes e clicar em retentar, a conversa volta. O erro total tem aviso distinto.

**Causa:** `App.tsx:241` guarda pares ID/código, mas `:2495` usa apenas a quantidade. Não há representação individual da conversa indisponível. A SPEC §4 exige que o registro continue visível por identidade/título seguro, sem inventar mensagens.

**Correção necessária:** representar cada registro indisponível no fluxo existente, com identidade/título seguro, estado e recuperação adequados, sem tratá-lo como conversa vazia editável. Cobrir abertura sem cache local, retentativa e preservação das edições existentes.

## Resultados desta rodada

| Verificação | Resultado |
|---|---|
| HTTP, writer, publicação, fila, aviso e recovery | 75/75 aprovados, protocolo ativo |
| Teste E4 de reinício real recebido | 0/1; falha determinística por SIGSTOP no Windows |
| Teste App de hidratação parcial | 1/1 aprovado; 62 outros casos não selecionados |
| Sondas adicionais independentes | 3 contraexemplos reproduzidos (H1–H3) |
| Chrome + backend real | Banner parcial, saudável preservada, retorno após reparar fixture e erro total distinto confirmados; H5 confirmado; nenhum pageerror |
| TypeScript app e node | Ambos exit 0 (`--noEmit`, sem emissão de código) |
| Build Vite | Exit 0, com avisos, inclusive fonte codicon ausente |

A bateria de 76 casos citada no relato corresponde aqui a **75 aprovados e um reprovado**; o teste adicional de App passou separadamente. Não alego reproduzir a regressão ampla ou o lint comparativo da Arena. Não ampliei esses gates depois de reproduzir bloqueios suficientes para reprovar o aceite; não há declaração de zero regressões globais nesta revisão.

## Integridade da cópia recebida

O status inicial contém **220 arquivos rastreados removidos**, incluindo evidências históricas e sete recursos binários do produto (imagens de branding e `codicon.ttf`). Não os removi nem restaurei. A comparação que ignora fim de linha mostra que as aparentes mudanças nos nove canônicos não alteram seu texto; a maior parte das outras marcações também é conversão de finais de linha. Não atribuo essas diferenças à implementação P-B sem prova da transferência.

O build passou, mas avisou que `./assets/codicon.ttf` não foi resolvido e ficou para resolução em runtime. A ausência do favicon também está no pacote. A transferência deve ser conferida/restaurada a partir da origem correta antes de declarar o pacote íntegro; isso é separado dos defeitos funcionais H1–H5.

O status Git foi comparado ao inicial sem novas diferenças. Nenhum commit, push ou mudança de fonte foi feito nesta homologação. Evidências e scripts novos estão somente nesta pasta operacional.

## Evidências e reprodução

- `perimetro.log/json`: 75 casos focados.
- `reinicio-windows.log/json`: falha E4 com stack e linha.
- `app-parcial.log/json`: teste App recebido.
- `sondas.ts`, `sondas.log`, `sondas-resultado.json`: fixtures e observações H1–H3, usando os módulos reais por vite-node.
- `browser-ui.mjs`, `browser-resultado.json`, `browser-parcial.png`: prova da UI com servidor integrado real.
- `typecheck-app.log`, `typecheck-node.log`, `build.log`: verificações de compilação.
- `git-status-inicial.txt`, `diff-numstat.txt`, `diff-persistencia.txt`: retrato da cópia examinada.
- `testar.ps1`, `vitest.pb.config.mjs`: runner isolado com Node fixado. `testar.ps1 -Name perimetro -Filters @('src/server/session-persistence/index.test.ts','src/server/session-persistence/transcripts.test.ts','src/server/session-persistence/publicacaoRecuperavel.test.ts','src/services/sessions/sessionsClient.test.ts','src/services/sessions/SessionPersistenceNotice.test.tsx','src/services/sessions/sessionRecovery.test.ts')`.
- E4: mesmo runner, filtro `src/server/session-persistence/reinicioProcessoPb.test.ts`.
- As sondas exigem `AGENTE_WINDOW_TEST_HOME`, `AGENTE_WINDOW_DATA_DIR` e `PB_REVIEW_OUT` externos ao repo; usar os preloaders de perfil e SQLite já registrados no runner. Não executar contra perfil real.

## Decisão

**Não homologar P-B, não publicar e não avançar para P-C nesta condição.** Corrigir H1–H5, conferir a integridade da transferência e repetir os gates sobre a versão corrigida. Não há necessidade de reabrir a homologação da P-A isolada. A janela TOCTOU, por si, não foi usada como motivo de reprovação: a própria SPEC declara não prometer sua eliminação; os bloqueios acima são comportamentos concretos distintos dessa limitação.
