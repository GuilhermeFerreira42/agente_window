# Mapa do código e responsabilidades

Base medida: `069dc3f`, após aceite C-3a e consolidação do roadmap. Os caminhos abaixo são **existentes** relativos a `platform/apps/workbench-v2/`; hashes em `BASE_CODIGO.json`. Não são sugestões de criar arquivos com nomes que já existem.

| Responsabilidade atual | Arquivo existente |
| --- | --- |
| Chat e download atual | `src/components/ChatPanel.tsx` |
| Composer conversa | `src/components/ChatInput.tsx` |
| Composer inicial | `src/components/SessionLanding.tsx` |
| Tipos de mensagem/anexo | `src/types.ts` |
| Contrato MM-0 | `src/domain/multimodal/contrato.ts` |
| Validação/adaptação MM-0 | `src/domain/multimodal/mensagens.ts` |
| Projeção do transcript | `src/domain/projecaoTranscript.ts` |
| Cliente de anexos | `src/services/sessions/anexosClient.ts` |
| Router de anexos | `src/server/session-persistence/attachments/rotas.ts` |
| Resolução de bytes/writer | `src/server/session-persistence/attachments/estoque.ts` |
| Ledger único | `src/server/session-persistence/attachments/catalogo.ts` |
| Schema aditivo | `src/server/session-persistence/attachments/schemaAnexos.ts` |
| Projeção de metadata | `src/server/session-persistence/attachments/dtoAnexo.ts` |
| Validação ao publicar mensagem | `src/server/session-persistence/attachments/publicacao.ts` |
| Ownership | `src/server/session-persistence/attachments/dono.ts` |
| Limpeza retomável | `src/server/session-persistence/attachments/limpeza.ts` |
| Recuperação de anexos | `src/server/session-persistence/attachments/recuperacao.ts` |
| Coordenador de persistência | `src/server/session-persistence/index.ts` |
| Journal JSONL | `src/server/session-persistence/transcripts.ts` |
| Testes de borda | `src/server/localBoundary.test.ts` |

## Fatos verificados

- `ChatPanel.tsx` apresenta chips de `message.attachments`; `baixarAnexoComNome` obtém Blob, cria link e revoga URL. Não há renderer de partes/players implementado por isso.
- `ChatMessage` tem `content` e `attachments`; ainda não tem envelope MM-0 ativo. O domínio MM-0 já exporta EnvelopeMensagemMultimodal e partes texto/artefato/nao-suportada. Não duplicar esse contrato.
- Router atual possui metadata e `?download=1`, streaming de octet-stream 200, mas não rota de mídia com Range/HEAD. O mesmo resolver C-3a verifica integridade antes da metadata/download.
- `LinhaArtigo` já contém papel, dono, messageId/partId e locator; não possui por si só todos os metadados de run/geração necessários à saída de produtor. Raiz privada de leitura atual usa `uploads/`; cleanup também parte dessa organização. Suportar `artifacts/` exige extensão real dos donos existentes, não apenas trocar o caminho de gravação.
- `validarAnexosPublicados` protege attachments publicados; ao ativar partes, a checagem deve alcançá-las também. O campo adicionado precisa atravessar normalizadores/hidratação/backup/projeção e recuperação, não só o tipo.
- A C-3a já tem claims, no-overwrite, journal/reconciliação, recuperação por plano, cópias de projeto preservadas e regressões de concorrência/SQL. Reutilizar essas garantias e não implementar uploader novo.

## Componentes/portas propostos — NOVOS, não implementados

1. Domínio puro `domain/apresentacaoMultimodal.ts`: projeção de ordem/legado e escolha de renderer, sem IO/React/Node.
2. `components/MessageParts.tsx` e `ArtifactCard.tsx` (ou móveis na casa de chat já existente): composição visual, miniatura/player/fallback; diálogo acessível reutiliza primitivos atuais.
3. Hook de ciclo de vida do preview e serviço `services/sessions/artefatosMediaClient.ts`, sem fetch na camada de domínio. Pode estender `anexosClient` em vez de criar serviço adicional se mantiver dono único.
4. No módulo `attachments/`, política/classificação limitada de preview, serving de range e porta de saída gerenciada. Preferir arquivos pequenos por responsabilidade; router continua dispatch, não pipeline monolítico.
5. Publicação de envelope em fronteira de persistência existente e adaptação pontual do contrato de eventos para produtor local injetado. A casa Conversa/Agir não importa internals da persistência nem do outro bairro; composição injeta a porta. Sem interpretação de payload multimodal de provedor nesta entrega.

Nomes novos não são congelamento de arquitetura: ajuste-os se o inventário real mostrar dono melhor, registrando antes. Não mover módulos congelados nem criar bairros vazios.

## Teste de realidade do reaproveitamento

Na entrega, mostrar um caminho concreto para cada fluxo: ID de mensagem/parte → validação de dono → writer/ledger já existente → persistência → resolver comum → renderer. O App só cola callbacks/props. Crescimento inevitável de wiring deve ser explicado; negócio de MIME/Range/retry/cleanup no App é reprovação arquitetural. Não usar teste de contagem de linhas como substituto da avaliação de responsabilidade.

## Hipóteses e recomendações

Raiz gerenciada e nomes de campos propostos são recomendações da SPEC para resolver o requisito histórico C-T17/C-T18. A Arena deve comprovar a implementação com falhas nas fronteiras. Uma dependência de codec de browser precisa ser medida no Debian/Windows, não presumida por MIME nem pela existência de canPlayType. Possível custo de hash integral por request é risco conhecido de desempenho; medir antes de propor cache.
