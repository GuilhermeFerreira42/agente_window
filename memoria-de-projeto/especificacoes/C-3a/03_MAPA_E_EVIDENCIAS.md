# Investigação focada e mapa de responsabilidades

**Fatos verificados** na revisão indicada em `BASE_CODIGO.json` (hash e linhas de âncoras). As propostas abaixo não são funcionalidades implementadas. Conferir novamente no HEAD da Arena antes de editar; havendo alterações posteriores, atualizar a análise e a baseline da entrega.

| Dono atual / evidência | Fato e lacuna | Reutilização / evolução recomendada |
|---|---|---|
| `src/types.ts`, Attachment | Só `id`, `name`, `kind`; `ChatMessage` carrega esses chips. | Projeção aditiva do contrato MM-0 + compatibilidade explícita de legado. |
| `src/components/ChatInput.tsx`, createLocalAttachment | Cria metadata de File; não transfere bytes. `workspaceFiles` é catálogo demonstrativo. Submit limpa após callback void. | Manter UI/teclado, extrair dono de draft/File e coordenação awaitable; catálogo real pela porta do Explorer. |
| `src/App.tsx`, handleSend/Arquivos anexados | Acrescenta nomes ao texto; isso não entrega conteúdo ao modelo. | App conecta coordenador; não implementa stream, hash, segurança ou retries. |
| `src/domain/primeiroEnvio.ts` e `useLandingSubmission` | Criação inicial idempotente e draft/controlador existem. | Estender pipeline por porta de anexos antes da mensagem/run; não segunda criação de sessão. |
| `src/domain/projecaoTranscript.ts` | Projeção reduz anexo aos campos legados. | Alterar projeção/restauração/recovery/digest juntos; tipos novos sozinhos se perderiam no F5. |
| `src/domain/multimodal/*` | MM-0 é contrato/validação/capacidade puro, sem I/O. | Única base de DTOs/partes; manter pura. Locators ficam no serviço de servidor. |
| `src/server/session-persistence/index.ts` | API/filas, CAS e publicação P-B existem; fila de sessão é privada. | Extrair seam de serialização pertencente ao módulo se necessário; integrar handlers protegidos, sem ciclo importando index. |
| `database.ts`, `paths.ts`, `writeIntents.ts`, `transcripts.ts` | SQLite, getAppDir, journal e writer do transcript já existem. | Mesmo banco/ciclo; tabelas de anexos aditivas. Writer de substituição JSONL não é publicação sem overwrite de upload. |
| `deletions.ts`, executarLimpezaDelecao | P-C limpa transcript e catálogo com tombstone; ainda não tem plano de blobs. | Capturar plano de privados antes da cascade, integrar retry e fila. Não alterar semântica de arquivos do projeto. |
| `agir/server/lixeira.ts`, moverParaLixeira | Adapter Linux/Windows e testes já existem em dono privado de Agir. | Expor porta compartilhada mínima adequada; import privado cruzado é vedado. Não reinventar Lixeira. |

Paths acima relativos a `platform/apps/workbench-v2/`. Âncoras reproduzíveis e SHA em [BASE_CODIGO.json](BASE_CODIGO.json); referências de linhas são evidência da base, não garantia para HEAD futuro.

## Novos componentes necessários (proposta, não código pronto)

- Serviço servidor de anexos sob o dono de persistência: política/admissão, catálogo e tentativas, armazenamento/paths, reconciliação, handlers, plano de limpeza e cópia. Separar módulos por responsabilidade; usar barrels/portas sem Casa importar privado de outra Casa.
- Coordenador cliente de transferências com máquina de estados, tentativa estável, cancelamento e consulta após resposta perdida; dono transitório de File no draft; projeção de chips e avisos.
- Integrações mínimas em composer/landing, primeiro envio, publicação de mensagem, restore/recovery e exclusão. Sem criar segunda interface de Personalizações/Provedores ou monolito substituto do App.
- Extensão aditiva P30 e migração do ledger. O ledger resolve ownership do produto; não é o programa de memória entre chats.

## Riscos e hipóteses a provar

**Hipóteses técnicas, ainda não verificadas:** primitiva sem overwrite no filesystem do usuário; orçamento de memória/disco e valores padrão; fechamento concorrente de stream/exclusão; comportamento do adapter Lixeira na plataforma final. Validar com fixtures reais e registrar limitações de volume/OS. Não prometer atomicidade de energia por teste SIGKILL.

**Riscos concretos:** limpar draft cedo; ledger apagado por cascade antes de limpar blob; stage em volume diferente; File selecionado sem bytes no F5; referência alterada após seleção; retry duplicando upload ou modelo; acoplar anexos ao prompt como nomes; snapshots locais forjando ownership; vazamento de path via DTO/log; falso sucesso quando storage pronto mas run não recebeu mídia.

Não há necessidade demonstrada de framework, MCP, plugin, Ruflo ou runtime externo para C-3a. MM-0 + APIs Node + SQLite + portas atuais bastam como direção; escolhas finais devem ser medidas no próprio projeto. A dívida C1-EXCLUSAO-01 permanece registrada, sem declaração de correção indireta.

## Âncoras verificadas na base

| Arquivo | Linha(s) / símbolo |
|---|---|
| platform/apps/workbench-v2/src/types.ts | [204] export interface Attachment; [44] attachments?: |
| platform/apps/workbench-v2/src/components/ChatInput.tsx | [166, 886] createLocalAttachment; [20, 264, 1037] workspaceFiles; [463] onSend(text.trim() |
| platform/apps/workbench-v2/src/App.tsx | [2063] const handleSend; [2079] Arquivos anexados: |
| platform/apps/workbench-v2/src/domain/projecaoTranscript.ts | [21, 44] projetarMensagemPersistida; [26] attachments: |
| platform/apps/workbench-v2/src/domain/primeiroEnvio.ts | [55] publicar: |
| platform/apps/workbench-v2/src/hooks/useLandingSubmission.ts | [53, 64] export function |
| platform/apps/workbench-v2/src/domain/multimodal/contrato.ts | [141] export type ArtefatoMultimodal; [72, 115] artifactId: |
| platform/apps/workbench-v2/src/server/session-persistence/index.ts | [55] function withSessionPersistenceQueue; [535] async function saveSession |
| platform/apps/workbench-v2/src/server/session-persistence/database.ts | [27] function getDatabase |
| platform/apps/workbench-v2/src/server/session-persistence/paths.ts | [34] function getAppDir |
| platform/apps/workbench-v2/src/server/session-persistence/deletions.ts | [91] function executarLimpezaDelecao |
| platform/apps/workbench-v2/src/bairros/2-inteligencia/casas/agir/server/lixeira.ts | [227] function moverParaLixeira |
