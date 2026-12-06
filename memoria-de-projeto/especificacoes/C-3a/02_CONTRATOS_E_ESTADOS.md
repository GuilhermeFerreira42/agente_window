# Contratos operacionais propostos

Requisitos normativos; nomes internos podem melhorar sem mudar semântica. Tipos neutros continuam no barrel `domain/multimodal`. DTO de transporte é projeção, não segunda definição de artefato.

## Portas e endpoints

Namespace `S=/api/sessions/:sid/chats/:cid`; códigos de erro estruturados `{code, message, retryable, uploadId?, artifactId?}` sem path privado/stack/segredo.

| Operação | Contrato mínimo |
|---|---|
| POST `S/attachments/uploads` | JSON pequeno `{uploadId, name, declaredBytes?, mime?}`. Dono derivado da URL + catálogo validado; IDs/metadados validados. Admite reserva limitada. 201 nova / 200 replay igual. Retorna tentativa/estado e política aplicável; nada pronto ainda. |
| PUT `S/attachments/uploads/:uploadId/content` | Corpo binário bruto, stream contado. O nome não viaja em path. Uma transmissão ativa por tentativa; rejeitar concorrente. Fechamento completo valida e publica; 201/200 com artefato pronto e recibo estável. Truncamento/limite/hash divergente jamais 2xx pronto. |
| GET `S/attachments/uploads/:uploadId` | Estado/recibo para ACK perdido e retomada; resposta não expõe locator. Tentativa parcial é reiniciável inteira; não exigir ranges. |
| DELETE `S/attachments/uploads/:uploadId` | Cancelamento idempotente da transferência/stage próprio. Se pronto, retornar estado pronto sem apagar upload final. |
| POST `S/attachments/references` | `{referenceId, relativePath}` a partir de seleção explícita Explorer interno; servidor resolve raiz/fingerprint e registra. Caminho externo, link de escape e dono diferente recusados. Não aceitar `File.name` como prova. |
| GET `S/attachments` | Lista somente do dono, inclusive prontos ainda sem mensagem e falhas úteis, com estados seguros; viabiliza F5 após falha parcial. |
| GET `S/attachments/:artifactId` | Metadados/estado por dono. `?download=1` devolve bytes por locator validado com Content-Disposition seguro; variante de rota pode ser separada, mantendo as mesmas guardas. |
| persistência de mensagem existente | Continua protocolo P-A, incluindo CAS/ACK. Aceita partes/referências aditivas; resolve todos IDs no servidor, recusa item não pronto/escopo alheio. Não aceita DTO pronto forjado pelo cliente. |
| POST `S/attachments/recovery/prepare` | Após gesto humano da recuperação, valida destino e origem/revisão/contexto e retorna plano opaco curto de cópia. Não lê um path entregue pelo snapshot. |
| POST `S/attachments/recovery/confirm` | `{recoveryId, token}` ligado a origem, destino, tentativa e conjunto de itens. Revalida lifecycle, materializa cópias privadas independentes e retorna mapa oldId→newId + indisponíveis. Token não amplia permissão fora deste plano. Retry consulta recibo mesmo após consumo, sem duplicar. |

Preparar recuperação só quando a sessão de origem existe e pertence ao contexto permitido pela recuperação atual do produto; negar projeto diferente. Se origem já excluída, não emitir token de leitura: texto pode ser recuperado e anexos recebem indisponibilidade até reenvio humano explícito. Não é compartilhamento genérico entre chats. Plano expirado é refeito por gesto/estado existente, nunca por conteúdo do modelo. Não registrar tokens em transcript/logs. Toda operação integra a mesma proteção HTTP já existente; isolar handlers não remove as guardas do plugin.

## Identidades, estado e dados

`uploadId` é opaco, limitado, único por `(sid,cid,uploadId)` e imutavelmente associado ao pedido. `artifactId` é opaco gerado no servidor; um mesmo replay retorna o mesmo ID. `mutationId` pertence à publicação da mensagem, não ao upload. `expectedRevision` é a revisão da conversa/sessão segundo P-A, não relógio de disco. Upload pronto não altera a revisão da conversa; enviar mensagem passa por CAS normal.

Depois de pronto, o caminho recomendado para ACK perdido é consultar GET da tentativa. Se PUT de conteúdo completo for repetido, não aceitar corpo divergente por já conhecer o ID: conferir digest/bytes do replay com leitura limitada sem substituir o blob, ou exigir consulta do recibo e recusar a retransmissão já finalizada com conflito explícito. Documentar a variante escolhida e testar conteúdo diferente. Um GET do recibo, que não declara novo conteúdo, pode retornar o resultado original sem reler o body inexistente.

Ledger interno mínimo: dono/contexto original, artefato, papel MM-0, modo `copy|reference`, locator validado, fingerprint, bytes/hash, metadados seguros, tentativa e estado, etapa da publicação, reserva, data/expiração, vínculo(s) de mensagem e estado de limpeza. Store privado e referências compartilham porta, não obrigação de bytes idênticos. Não fazer cascades que eliminem evidência antes da limpeza. Relógio ajuda expiração, não substitui identidade/revisão/hash.

Estados internos: `admitido → recebendo → preparado → publicado → pronto`; `falhou|cancelado` com diagnóstico/limpeza; `cleanup_pending` na exclusão. Projeção pública usa estados já previstos no contrato MM-0, adicionando estado da transferência em DTO separado; não inventar enum incompatível nem declarar `pronto` durante `publicado` sem catálogo. UI distingue selecionado, transferindo, salvo sem mensagem, anexado à mensagem, não enviado ao modelo e indisponível. Mensagem pronta resolve referência à fotografia verificada do artefato; referência mutável exige revalidação no uso.

## Publicação, concorrência e crash

1. Sob a fila existente, conferir dono, contexto, tombstone, ID e reservar quota/disco; salvar tentativa. Liberar fila.
2. Receber stream em stage exclusivo próprio **no volume do destino**; aplicar backpressure, contagem incremental e cancelamento. Fechar/sincronizar segundo capacidades do SO. Nunca transação SQLite aberta durante stream.
3. Reentrar na fila; revalidar lifecycle, quota, pais/destino, bytes/hash e gravar intenção durável de publicação. Nome final já determinado; não retarget após colisão silenciosa.
4. Publicar com visibilidade de conteúdo completo e sem sobrescrever destino existente. Estudar `link(stage,final)` no mesmo volume com semântica comprovada, ou solução equivalente testada. Volume sem primitiva adequada retorna erro de capacidade de storage, sem fallback para rename que substitui nem copy parcial visível como pronto. Arquivo estrangeiro que apareceu no destino nunca é removido por compensação.
5. Transação curta finaliza metadados/estado/recibo e libera reserva; stage remanescente tem limpeza própria. ACK pronto só após sucesso. Vínculo e ACK da mensagem são etapa posterior P-A, em transação/protocolo do dono atual.

| Interrupção | Reconciliação exigida em processo novo |
|---|---|
| Antes de stage ou com stream incompleto | Não anunciar pronto; cancelar/expirar tentativa, limpar só parcial próprio e liberar reserva. |
| Stage completo sem intenção durável | Não adivinhar ownership por nome. Limpeza/retentativa pelo registro de tentativa; nenhum arquivo pronto órfão invisível. |
| Intenção preparada, destino ausente | Verificar stage/hash/ownership/tombstone e publicar/finalizar de maneira idempotente. |
| Destino já publicado, commit/ACK ausente | Conferir identidade/hash de destino com intenção; finalizar mesmo artefato sem copiar de novo. |
| Stage ausente/corrompido e destino íntegro da intenção | Finalizar pelo destino comprovado; stage ausente sozinho não prova fracasso. |
| Destino divergente ou dono excluído | Não sobrescrever/remover bytes alheios nem enviar ao modelo; diagnóstico durável/limpeza segura. |
| Mensagem falhou após arquivo pronto | Reencontrar salvo sem mensagem; retry da mesma tentativa reutiliza artefato e CAS da mensagem. |

Esse protocolo de anexos se integra à mesma infraestrutura, mas não afirma que transação SQLite torna filesystem atômico. Registrar journal/reserva no SQLite existente e reconciliar explicitamente. Não duplicar o journal P-B para transcripts nem alterar os ACKs legados. Falhas de energia absoluta, flush de diretório e filesystem não suportado têm garantia distinta de SIGKILL; evidenciar o que foi efetivamente testado.

## Política mensurada e erros

Configuração local validada define `maxUploadBytes`, quota privada/projeto aplicável, reserva mínima livre, concorrência e abandono. Exigir valores inteiros finitos, teste das bordas e ensaio com pelo menos um binário de 64 MiB numa política de teste que o permita — 64 MiB é fixture positiva, não teto de produto. Admissão considera espaço livre menos reserva e transferências admitidas; atualizar contagem durante stream para tamanho desconhecido/mentiroso e também impor limite absoluto. Quota/reservas duráveis sobrevivem reinício e são reconciliadas. Falha de medição/política é recusa honesta, não ilimitado. Memória cresce com buffers limitados, não com o arquivo inteiro; registrar RSS de ensaio comparativo.

HTTP: 400 nome/DTO inválido; 403 dono/contexto não permitido; 404 artefato ausente sem enumerar donos; 409 identidade divergente, referência mudou ou artefato ainda não pronto; 410 dono excluído conforme P-C; 413 bytes/quota excedidos; 507 espaço insuficiente quando reconhecido; 503 catálogo/política/storage indisponível; 500 falha inesperada sem vazamento. Transferência abortada usa diagnóstico consultável; não precisa resposta a socket já fechado. Estabilizar codes em testes e UI. Falhas individuais não viram lista vazia nem impedem carregar outras conversas.

## Lixeira e recuperação

Plano durável de exclusão enumera privados exclusivos antes de cascade; serializa com publicação. Não usar o caminho do DTO. Reutilizar `moverParaLixeira` através de porta/adapter compartilhado correto (extração mínima se necessário), não import privado de Agir. Falha deixa limpeza pendente retomável e bytes preservados; conclusão só depois do plano completo. Não usar exclusão permanente de arquivo final como fallback. Stages nunca publicados são temporários próprios e podem ser descartados após prova de identidade.

Regras de referência impedem apagar arquivo com vínculo vivo; primeira versão sem dedup global. Copiar para novo Chat privado materializa bytes independentes; workspace continua arquivo do projeto e não é apagado pela cópia. Vínculo só pode ser criado pelo serviço validado, nunca porque o browser forneceu `artifactId`. Reconciliação de recuperação também trata cópia pronta/ACK perdido sem duplicar e preserva a separação de tombstones.
