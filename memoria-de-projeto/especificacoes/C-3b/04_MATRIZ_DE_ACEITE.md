# Matriz de aceite — comportamento, não só identificação

Todos os critérios são obrigatórios. Nomeie testes com os IDs abaixo **nas suítes indicadas**, com asserções substantivas. Um ID pode ter vários casos; ter o texto do ID não comprova cobertura. Arquivos propostos podem ser realocados antes de implementar, com plano atualizado e justificativa de dono; não remover critérios para obter verde.

| ID | Prova exigida | Suíte proposta |
| --- | --- | --- |
| C3B-T01 | Mensagem textual e attachments C-3a sem envelope continuam legíveis, sem reescrita do histórico e sem chamada multimodal ao modelo. | `src/__tests__/c3bMensagens.test.ts` |
| C3B-T02 | Envelope MM-0 usa o mesmo messageId, preserva ordem texto/artefato/texto, content compatível e não duplica chips representados. | `src/__tests__/c3bMensagens.test.ts` |
| C3B-T03 | Escrita com versão/partId/ID/owner inválido falha honestamente; leitura futura/desconhecida preserva original e fallback sem crash. | `src/__tests__/c3bMensagens.test.ts` |
| C3B-T04 | Resposta final só com artefato é aceita; vazio sem partes úteis não vira resposta artificial; ferramentas mantêm canal e permissões. | `src/__tests__/c3bMensagens.test.ts` |
| C3B-T05 | PNG/JPEG/GIF/WebP válido mostra preview contido; Abrir/Escape/foco de retorno e download correto. | `src/__tests__/c3bApresentacao.test.tsx` |
| C3B-T06 | Áudio WAV real reproduz/pausa e avança currentTime, sem autoplay; erro de decode conserva fallback/download. | `src/__tests__/c3bApresentacao.test.tsx` |
| C3B-T07 | Vídeo WebM real reproduz/pausa e permite seek; frame/metadata e currentTime verificados, não só tag existente. | `src/__tests__/c3bApresentacao.test.tsx` |
| C3B-T08 | PDF/HTML/SVG/XML/EXE/desconhecido ou MIME falsificado não executa preview ativo; guardar e baixar continuam possíveis. | `src/__tests__/c3bApresentacao.test.tsx` |
| C3B-T09 | Ausente/divergente/legado/erro de rede apresentam estado honesto; falha de preview de um card não esvazia a conversa. | `src/__tests__/c3bApresentacao.test.tsx` |
| C3B-T10 | Mídia usa namespace escopado e resolver único; sem paths/URLs/headers de credencial no DTO, snapshot ou logs. | `src/server/session-persistence/attachments/media.test.ts` |
| C3B-T11 | GET 200/HEAD sem corpo; Range fechado/aberto/sufixo retorna 206 com bytes exatos e headers coerentes. | `src/server/session-persistence/attachments/media.test.ts` |
| C3B-T12 | 416 intervalos fora, arquivo zero e política malformado/multirange provados; nenhuma resposta 206 truncada mascarada. | `src/server/session-persistence/attachments/media.test.ts` |
| C3B-T13 | Dono errado/tombstone/cross-origin/referência alterada recusados em metadata/download/media/HEAD/range; request nativo same-origin funciona. | `src/server/session-persistence/attachments/media.test.ts` |
| C3B-T14 | Streaming não usa Buffer/Blob integral, cancela/fecha recurso; formato não-preview retorna 415 sem bloquear download. | `src/server/session-persistence/attachments/media.test.ts` |
| C3B-T15 | Produtor interno recebe contexto de run/dono confiável e publica artefato gerenciado na raiz correta inclusive no modo Pasta. | `src/server/session-persistence/attachments/gerados.test.ts` |
| C3B-T16 | Mesmo replay/mutation com mesmos bytes produz identidade/recibo únicos; payload divergente conflita e concorrência não altera alheio. | `src/server/session-persistence/attachments/gerados.test.ts` |
| C3B-T17 | Falha antes/depois de stage/publicação/ledger/vínculo deixa estado retomável; processo novo reconcilia e não duplica/mente pronto. | `src/server/session-persistence/attachments/gerados.test.ts` |
| C3B-T18 | Cancelamento/generation/tombstone entre admissão e commit recusam saída tardia, preservando versão e bytes anteriores. | `src/server/session-persistence/attachments/gerados.test.ts` |
| C3B-T19 | Quota/reserva e limite local C-3a aplicam-se à saída; erro no stream libera reserva corretamente e não deixa sucesso falso. | `src/server/session-persistence/attachments/gerados.test.ts` |
| C3B-T20 | F5 e reinício de servidor reabrem envelope/artefatos prontos offline sem provedor nem URL efêmera persistida. | `src/server/session-persistence/attachments/partesPersistencia.test.ts` |
| C3B-T21 | JSONL/SQLite/backup/normalização/hidratação preservam partes e CAS/revisão/mutationId/ACK; falha de salvar mensagem retenta sem repetir arquivo. | `src/server/session-persistence/attachments/partesPersistencia.test.ts` |
| C3B-T22 | Migração aditiva preserva arquivos, catálogo e mensagens C-3a legadas; ledger de origem modelo distingue raiz e lifecycle reais. | `src/server/session-persistence/attachments/partesPersistencia.test.ts` |
| C3B-T23 | Arquivar preserva; excluir limpa só privados/gerenciados exclusivos, mantém vizinho e cópia explícita no projeto. | `src/server/session-persistence/attachments/partesPersistencia.test.ts` |
| C3B-T24 | Falha de Lixeira/cleanup mantém plano retomável e não alega êxito; recuperação remapeia IDs nas partes, inclusive guarda U4 e replay. | `src/server/session-persistence/attachments/partesPersistencia.test.ts` |
| C3B-T25 | Fluxo produtor local injetado real→writer→ledger→mensagem→UI funciona com mídia somente e com texto intercalado; não semear só DTO pronto. | `src/__tests__/c3bIntegracao.test.tsx` |
| C3B-T26 | Uploads pela landing/conversa mantêm nome original/sufixo, escolha privada/projeto e sem-codec após ativar apresentação. | `src/__tests__/c3bIntegracao.test.tsx` |
| C3B-T27 | Teclado/foco/dialog/nomes acessíveis, claro/escuro e 800×600; cards não cortam composer e mensagens. | `src/__tests__/c3bCompatibilidade.test.tsx` |
| C3B-T28 | Troca de conversa/unmount pausa players, aborta requisição e libera recursos/URLs; histórico grande não baixa toda a mídia ao montar. | `src/__tests__/c3bCompatibilidade.test.tsx` |
| C3B-T29 | Domínio sem React/fetch/Node/SDK, transporte só serviços, storage único e App wiring; nenhum framework/transcoder/serviço externo. | `src/__tests__/c3bArquitetura.test.ts` |
| C3B-T30 | Produtor/test seam indisponível em produção, sem rota pública de run forjado; texto e ferramentas mantêm protocolo e runtime existentes. | `src/__tests__/c3bIntegracao.test.tsx` |
| C3B-T31 | Headers/request/cleanup de stream e processo funcionam em Windows e Debian com launchers portáveis; sem skips silenciosos por SO. | `src/__tests__/c3bCompatibilidade.test.tsx` |
| C3B-T32 | Provas sem bypass VITEST, sem testes vazios/meros IDs/contagem de tags; regressões C-3a e contratos MM-0 mantidos e divergências relatadas. | `src/__tests__/c3bArquitetura.test.ts` |

## Playwright — servidor, SQLite e bytes reais

| Jornada | Título | Evidência mínima |
| --- | --- | --- |
| C3B-E01 | Imagem em Chat e Pasta | Anexar PNG pela UI real, enviar sem codec, observar imagem decodificada (naturalWidth>0), ampliar/fechar, baixar e comparar SHA, F5 e reinício. |
| C3B-E02 | Áudio real | Upload WAV pequeno; metadata/duração, play, currentTime crescente, pause e seek, download íntegro; sem autoplay ao reabrir. |
| C3B-E03 | Vídeo real | Upload WebM válido; videoWidth>0, reprodução e seek com Range HTTP real; F5 e erro de decode com fallback. Não aceitar só botão visível. |
| C3B-E04 | Fallback inerte | Anexar HTML/SVG/PDF/desconhecido e arquivo com MIME falso; nenhum script/navegação/fetch externo; download mantém bytes. |
| C3B-E05 | Resposta de partes reais | Produtor local de teste injetado publica texto/artefato/texto e mídia sem texto pelo caminho servidor real; UI ordenada sem duplicações; modelo real não chamado. |
| C3B-E06 | Saída gerenciada offline | Resultado do produtor salvo em raiz gerenciada, reiniciar servidor e F5 com provedor desligado; abrir/reproduzir/baixar sem URL externa. |
| C3B-E07 | Falha e ACK perdido | Segurar fronteira real e perder confirmação após artefato pronto; retry conserva ID/hash/cópia única e mensagem única, inclusive concorrência. |
| C3B-E08 | Cancelamento e exclusão em voo | Gate determinístico no produtor, cancelar/excluir e liberar; nenhum artefato/mensagem tardia revive conversa ou altera vizinho. |
| C3B-E09 | Lifecycle completo | Arquivar/reabrir preserva; excluir remove só gerenciado exclusivo; falha de Lixeira retomável; cópia explícita do projeto permanece. |
| C3B-E10 | Recuperação | Falhar publicação da mensagem, recuperar conversa com partes; destino mostra nova identidade coerente e fonte não é retarget; retry sem duplicação. |
| C3B-E11 | Temas, janela e recursos | Claro/escuro em 1400×900 e 800×600; teclado/Escape/foco e player; navegar chat A/B pausa e não repete download indiscriminado. |
| C3B-E12 | Bordas HTTP no navegador | Ranges/HEAD válidos, 416 e stream abortado, MIME e no-store; dono/cross-site/tombstone negados. Usar chamadas nativas de mídia e requisições HTTP de prova. |

Fixture local de produtor é permitida por injeção, mas writer/ledger/HTTP/persistência/UI precisam ser reais. Interceptar toda a API com JSON pronto não prova integração. Para corrupção/falhas, use seams existentes e gates de fronteira determinísticos, sem sleeps ou corridas probabilísticas. Crash de processo obrigatório em T17; Playwright não precisa duplicar todas as combinações unitárias de queda.

Em player: validar `loadedmetadata`, dimensões/duração plausíveis, progresso de `currentTime`, pausa e posição buscada com tolerância explicitada, não pixel-perfect de controles nativos. Codec ausente na fixture obrigatória é bloqueio de ambiente a resolver para aquele gate, não skip ou sucesso por fallback. Para outros formatos, o fallback é o resultado correto e deve ser testado.

Fixtures pequenas, offline, licença/proveniência/hash registrados: PNG/JPEG/GIF/WebP válidos, WAV PCM, WebM VP8/Opus ou sem áudio, arquivo genérico e payload inválido. Não usar dados do usuário, rede de terceiros, imagem-vídeo vazio ou extension swap como prova de decode. Gerar fixtures no harness ou incluí-las como pequenos binários de teste; não adicionar ffmpeg ao produto.

Relação com planejamento anterior: C-T17 → T02/T04/T05–07/T15–22/T25 e E01–03/E05–07; C-T18 → T08/T13/T18/T23–24 e E04/E08–10. Esses critérios materializam o alinhamento C-3a/C-3b, não ampliam para codecs de provedor.
