# 01 — Estado implementado, planejado e reaproveitamento

16/11/2026 · revisão sobre `775e4a6` · caminhos abaixo relativos à raiz `agente_window`.

## Fatos verificados

| Componente | Evidência local | Estado e limite |
|---|---|---|
| Provedores | `platform/apps/workbench-v2/src/bairros/2-inteligencia/casas/provedores/{contract.ts,descritores/nativos.ts,server/capacidades.ts}` | Oito descritores, quatro protocolos. Identidade/configuração e descoberta de limites de contexto existem; não há PerfilMultimodal nem codec multimodal funcional. |
| Admissão | `src/server/session-persistence/chatAlvo.ts`; `provedores/server/providersRepo.ts:262` | Resolve par exato habilitado e configurações para chamada. Reusar a autoridade na admissão; não escolher outro modelo silenciosamente. |
| Conversa | `conversa/contract.ts:32,107`; `server/requisicao.ts:35`; `server/conversar.ts:98` | `content:string`, SSE textual e quatro codecs textuais. Não é transporte multimodal pronto. |
| Fluxo visível atual | `src/App.tsx:2149` → `iniciarAgirReal` → `agir/ui/client/api.ts` → `/api/agir` | Chat também passa por Agir em modo efetivo ask e sem ferramentas de filesystem. Alterar somente `/api/chat` não entrega MM-O.4 na UI atual. |
| Codec de execução | `agir/server/{vizinho.ts,dialogo.ts,extracao.ts,anuncio.ts}` | Montagem e leitura próprias de texto/tools. Imports de tipos de Conversa não significam parser compartilhado. |
| Mensagens/anexos | `src/types.ts:37,204`; `src/domain/projecaoTranscript.ts:24` | Chips ID/nome/kind; sem bytes/hash/ledger. Projeção seleciona campos: acrescentar partes apenas ao DTO faria perdê-las na persistência. |
| Persistência | `src/server/session-persistence/{database.ts,index.ts,publicacaoRecuperavel.ts,writeIntents.ts,sessionMutations.ts,deletions.ts}` | SQLite + JSONL, fila, intenção, revisão/ACK e tombstone reais. Não existe transação distribuída pronta para arquivos de mídia/jobs. Reusar disciplina, não afirmar cobertura automática. |
| Caminho gerenciado | `src/server/session-persistence/paths.ts:34` | `getAppDir()` real e desvio sintético. Não criar segunda raiz de dados ou tornar storage privado cwd de Chat. |
| Ferramentas | `agir/server/ferramentas.ts:24,70,75` | Há catálogo base, histórico e três ferramentas entre chats. O inventário antigo de somente oito ferramentas era incompleto. Não há gerar imagem/áudio/vídeo. |
| Autorização | `agir/server/agir.ts:197`; `rotas.ts:599,651`; `ferramentas.ts:93` | Aprovação e bloqueios são server-side. Cartão visual não autoriza sozinho nem classifica operação paga. Ask/plan não recebem automaticamente novas tools. |
| Apresentação | `src/components/{ChatPanel.tsx,ImagePreview.tsx}` | Markdown e preview de imagem do editor existem. Nenhum renderer estruturado/durável de saída multimodal foi encontrado. Markdown com URL não é prova de artefato local. |
| Memória | `src/domain/projecaoTranscript.ts`; `server/session-persistence/checkpoint.ts:56` | Projeção e digest consideram texto/anexos/eventos existentes. Compatibilidade futura deve preservar referências seguras e sua ordem; não inserir base64, URL assinada ou instruções de arquivo na memória. Sem homologação M1–M8 por consequência. |

`src/...` nas linhas abreviadas = `platform/apps/workbench-v2/src/...`.

## Planejado ou proposto, não implementado

MM-0: partes, artefatos e evidência de capacidade neutra; C-3a: armazenamento universal de anexos; C-3b: referências/saídas/apresentação e lifecycle; MM-I: codecs de entrada; MM-O: geração/normalização e operações longas. Esses recortes constam do planejamento C/H/F; estruturas específicas, rotas, schemas e quotas ainda precisam de especificação e aprovação. **Não há serviço de artefatos entregue neste HEAD.**

## Reuso por responsabilidade

- Provedores conserva identidade, credenciais e capacidades. Agir/Conversa conservam execução e tradução por protocolo. Prefeitura compõe os donos e injeta a porta de artefatos.
- `cabecalhosBase` em `conversa/server/requisicao.ts:17` e `criarSinalConversa` em `conversar.ts:148` são privados; não são APIs exportadas prontas. Reuso exige extração focal aprovada ou composição por porta, sem importar internals entre casas. Timers de chat não são automaticamente apropriados para vídeo/TTS.
- `criarFramer` é exportado no arquivo interno; não equivale a contrato público entre bairros. SSE enquadra dados; decodificar mídia e limitar bytes são outras responsabilidades.
- `ImagePreview` é referência de apresentação passiva. Não importar o editor inteiro ou seus internos congelados para o chat. `CartaoFerramenta` reaproveita apresentação, enquanto consentimento/custo permanecem no servidor.

Não foi alterado App, código de produção, testes, dependências, bancos ou documentação canônica nesta investigação.