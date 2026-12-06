# Matriz de aceite executável

Cada ID abaixo deve aparecer no título de pelo menos um teste **executado e aprovado**, não apenas describe/comment/TODO. Um teste pode gerar parametrizações, mas não concentrar todos IDs em assert genérico. Todos IDs são portáveis; casos Windows reais complementam T10/T12/T16/T28, não são substituídos por `platform:win32` simulado. Arquivos exigidos em `PLANO_DE_VALIDACAO.json` são alvos novos; se mudar nomes, atualizar SPEC e plano junto, sem remover cobertura. Regressões existentes também são obrigatórias.

| ID | Requisito | Prova mínima |
|---|---|---|
| C3A-T01 | R01 | File real preservado ao abrir Provedores/remount; remover chip não altera original. |
| C3A-T02 | R02 | Primeiro envio somente com anexo cria uma sessão, título seguro e mensagem sem run fictício. |
| C3A-T03 | R02/R07 | Duplo clique/resposta atrasada/contexto trocado: um dono fixo, sem sessão/worktree/upload duplicado. |
| C3A-T04 | R03 | Workspace grava sob raiz original/uploads; excluir worktree preserva bytes, não escreve na raiz temporária. |
| C3A-T05 | R03 | Chat privado reabre offline com hash/bytes iguais; nunca adquire cwd/root/tools. |
| C3A-T06 | R03/R08 | Browser File sempre copia; referência Explorer explícita resolve servidor, sem catálogo estático. |
| C3A-T07 | R05 | Binário desconhecido, NUL e arquivo 64 MiB aceitos com política suficiente; sem executar/extrair. |
| C3A-T08 | R05 | Content-Length mentiroso/ausente, chunk excedente e quota concorrente: recusa limitada, reserva correta. |
| C3A-T09 | R05 | Política ausente/inválida, disco cheio/medição falha: sem pronto, sem stream infinito ou vazamento. |
| C3A-T10 | R08 | Unicode válido aceita; traversal/absoluto/reservados/ADS/controles/trailing dot recusam sem escrita fora. |
| C3A-T11 | R06/R08 | Colisão e substituição de destino durante publicação preservam todos bytes anteriores. |
| C3A-T12 | R08 | Links/junctions nos pais/referência e troca controlada de pai recusam escape; Windows real complementa. |
| C3A-T13 | R08 | Todos endpoints GET/PUT/POST/DELETE rejeitam dono diferente e bypass de Host/Origin; sem enumeração. |
| C3A-T14 | R06 | Crash após admissão e durante stream: sem pronto, limpeza só própria e reserva reconciliada. |
| C3A-T15 | R06 | Crash stage completo/antes intenção e intenção antes publicação: resultado honesto/retry sem duplicar. |
| C3A-T16 | R06 | Crash após publicação/antes commit ou ACK: novo processo finaliza artefato único com bytes corretos. |
| C3A-T17 | R06 | Stage sumido/corrompido com destino íntegro finaliza; destino divergente nunca sobrescreve. |
| C3A-T18 | R07 | ACK perdido/retry devolve mesmo ID; uploadId com metadata/conteúdo diferente é conflito. |
| C3A-T19 | R07 | CAS de mensagem e mutationId preservados; nenhum ACK de mensagem por upload; conflito não perde draft. |
| C3A-T20 | R09 | F5/restart mantém partes/metadados via P30; sem bytes/base64/locator/token em JSONL/localStorage. |
| C3A-T21 | R09 | Legado metadata-only exibe indisponibilidade honesta sem criar/buscar arquivo por nome. |
| C3A-T22 | R09 | Referência removida/alterada: revalidação impede uso; atualização explícita sem retarget silencioso. |
| C3A-T23 | R10 | Sem codec/capacidade, não envia arquivo/nome disfarçado; texto requer escolha explícita de exclusão. |
| C3A-T24 | R10 | Texto normal/Google e NVIDIA simulados preservados, Chat tools=[]; storage independe de rede/IA. |
| C3A-T25 | R11 | Segundo upload falha: primeiro permanece, draft retido, retry usa IDs; F5 lista pronto sem mensagem. |
| C3A-T26 | R11 | Cancelar stream/fechar draft não apaga final de projeto; estágio próprio limpo com diagnóstico. |
| C3A-T27 | R12 | Arquivar preserva; excluir sessão/worktree nunca limpa upload final/referência/original do projeto. |
| C3A-T28 | R12 | Excluir chat interno limpa só privados exclusivos; falha Lixeira preserva e retry conclui sem cascade precoce. |
| C3A-T29 | R12 | Exclusão versus upload em voo: tombstone impede publicação tardia; outro dono/vínculo vivo preservado. |
| C3A-T30 | R13 | Cópia/recuperação privada materializa independente; replay/ACK perdido não duplica. |
| C3A-T31 | R13 | Snapshot forjado, origem excluída/projeto diferente não concedem bytes; recuperar texto é possível com diagnóstico. |
| C3A-T32 | R04 | Migração de banco legado preserva FKs/journal/ACK/dados; erro de migração não marca schema pronto. |
| C3A-T33 | R08 | Download por ID escopado, headers seguros; HTML/SVG não executa, MIME spoof sem privilégio. |
| C3A-T34 | R01/R14 | UI teclado/foco/Enter/IME, claro/escuro e 800x600 sem corte; + funcional e controles futuros honestos. |
| C3A-T35 | R04/R14 | Imports/portas respeitados; App só wiring, MM-0 puro, editor humano funciona sem IA. |
| C3A-T36 | R05/R14 | Streaming medido com buffers limitados, cancelamento/concurrency/expiração; testes não usam dados reais. |

## Jornadas browser obrigatórias (E2E sem provedor pago)

Fixture de servidor real, disco/SQLite temporários, browser com File real; transporte de IA controlado e declarado como simulado. Não mockar o endpoint de upload no teste que afirma provar armazenamento. Injetar falhas/gates em fronteiras explícitas e aguardar estado observável, sem sleeps para ganhar corrida.

| Jornada (título E2E) | Prova |
|---|---|
| C3A-E01 | Landing Chat, só arquivo, bytes reais, F5/offline, download com hash igual, nenhum workspace/run inventado. |
| C3A-E02 | Landing Pasta, arquivo+texto, confirmação de não enviar ao modelo sem codec, upload na raiz original e draft correto. |
| C3A-E03 | Composer existente, múltiplos Files, remoção, drag/drop real e seleção Explorer distinta; sem catálogo demo. |
| C3A-E04 | Falha do segundo upload, pronto sem mensagem, retry e F5; sem segundo arquivo nem perda do texto. |
| C3A-E05 | Stream cancelado e ACK perdido, duplo submit; reconsulta e retry estáveis, nenhum POST/run duplicado. |
| C3A-E06 | Arquivar/reabrir/excluir Chat; falha Lixeira controlada e retentativa; workspace upload sobrevive. |
| C3A-E07 | Referência alterada/ausente e ID alheio: aviso específico sem acesso ou execução indevidos. |
| C3A-E08 | Cópia recuperada, fonte viva e fonte tombstoned; cópia privada independente ou anexo indisponível honesto. |
| C3A-E09 | Provedores/remount, teclado, temas, 800x600 e largura desktop: draft preservado e nenhum corte. |
| C3A-E10 | Texto sem anexos, modelo explícito/Auto/modos e Chat sem tools; regressões C-1/C-2 preservadas. |

Evidências de crash precisam incluir morte real de filho com fronteira assinada, confirmação de saída específica da plataforma e reconciliação em processo **novo**; spy/rechamada de função no mesmo processo não basta para T14–T17. Não exigir SIGSTOP no Windows. Pelo menos uma prova cobre publicação antes do commit, outra intenção antes da publicação. Testes unitários cobrem todas demais fronteiras com falha injetada.

Gate Windows real: NTFS/local, Unicode/reservados/ADS, junction quando disponível, bloqueio/permissão de arquivo, morte de processo e Lixeira adapter em fixture. Ausência de privilégio para symlink deve gerar pendência explícita ou usar junction disponível; não transformar skip em prova. A homologação humana é adicional.
