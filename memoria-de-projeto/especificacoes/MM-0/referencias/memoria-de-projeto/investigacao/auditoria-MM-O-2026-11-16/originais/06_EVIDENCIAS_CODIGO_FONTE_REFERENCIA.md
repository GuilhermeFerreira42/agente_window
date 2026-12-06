# 06 — Evidências em Códigos-Fonte de Referência (MM-O)

Este documento registra a inspeção estática direta realizada nos repositórios de referência locais (`C:\Users\Usuario\Desktop\arena\memoria-de-projeto\e0-fontes\`), em cumprimento à etapa complementar de investigação para a fatia **MM-O — Geração Multimodal**.

As licenças de todos os repositórios foram verificadas e são permissivas (MIT ou Apache 2.0). Nenhum arquivo dos repositórios foi modificado e nenhum teste/build foi executado.

---

## 1. Mapeamento por Repositório de Referência

### 1.1 OpenCode (`e0-fontes/opencode`) — Prioridade 1
* **Licença:** MIT (2025 opencode)
* **Status geral:** Implementação de referência de altíssima fidelidade para geração multimodal, apresentando separação limpa entre contratos canônicos de mídia, rotas de provedores e materialização de payloads.

#### Evidências Encontradas:
1. **Contratos Canônicos de Mídia (`ImageModel`, `VideoModel`, `SpeechModel`):**
   * Arquivo: `packages/ai/src/image.ts` (L24-L52, L68-L87)
   * Arquivo: `packages/ai/src/video.ts` (L24-L52, L68-L91)
   * Arquivo: `packages/ai/src/speech.ts` (L24-L58, L85-L95)
   * **Responsabilidade:** Define tipos fortemente tipados para parâmetros comuns de mídia (`aspect`, `resolution`, `prompt`, `frames`, `voice`, `format`) sobre Effect-TS.
   * **Classificação:** `IMPLEMENTADO_VERIFICADO`.
   * **Relevância para MM-O:** 5/5.

2. **Padrão de Rotas Polimórficas (`MediaModel` e `MediaRoute`):**
   * Arquivo: `packages/ai/src/media-model.ts` (L19-L89)
   * **Responsabilidade:** Classifica toda rota de mídia em três comportamentos de execução:
     * `InlineRouteInput`: Execução síncrona/direta (retorna bytes ou URL imediata).
     * `StreamRouteInput`: Execução com streaming e frames progressivos.
     * `QueuedRouteInput`: Execução assíncrona baseada em Token (`{ taskID }` ou `{ operation }`), polling e download diferido.
   * **Classificação:** `IMPLEMENTADO_VERIFICADO`.
   * **Relevância para MM-O:** 5/5. Padrão arquitetural exato a ser reproduzido nas microfatias MM-O.1, MM-O.2 e MM-O.3.

3. **Materialização e Cache de Mídia (`Media.Asset`):**
   * Arquivo: `packages/ai/src/media.ts` (L101-L160)
   * **Responsabilidade:** Abstrai a origem do arquivo (`bytes`, `base64`, `url`, `ref`), armazena data de expiração (`expiresAt`), detecta MIME type via magic bytes (`detectMediaType`) e provê método seguro de download/materialização com cache (`bytes()`, `base64()`, `inline()`).
   * **Classificação:** `IMPLEMENTADO_VERIFICADO`.
   * **Relevância para MM-O:** 5/5. Resolve de forma limpa o problema de URLs voláteis de provedores e prevenção de re-downloads desnecessários.

4. **Geração Nativa Inline vs. Ferramenta de Agente:**
   * Arquivo: `packages/ai/src/providers/openai.ts` (L56-L74)
   * **Responsabilidade:** Demonstra como a OpenAI pode ser chamada como API direta (`OpenAIImages.model`) ou injetada no LLM como tool nativa (`native: { openai: { type: "image_generation" } }`).
   * **Classificação:** `IMPLEMENTADO_VERIFICADO`.
   * **Relevância para MM-O:** 5/5.

5. **Adaptadores Concretos de Provedores:**
   * Arquivo: `packages/ai/src/protocols/google-images.ts` (L44-L60): Gemini `generateContent` capturando imagens em `candidates[].content.parts[].inlineData` e pensamentos (`thought`).
   * Arquivo: `packages/ai/src/protocols/google-video.ts` (L11-L60): Google Veo com Long-Running Operation (`Token = { operation }`, `FILE_RETENTION = 2 dias`).
   * Arquivo: `packages/ai/src/protocols/runway-video.ts` (L11-L65): Runway Video assíncrono com `/tasks`, mapeamento de status (`queued`, `running`, `completed`, `failed`), retenção de 24h e custos.
   * Arquivo: `packages/ai/src/protocols/openai-images.ts` (L20-L84): OpenAI Images com streaming de `partialImages` e fallback entre `b64_json` e `url`.

---

### 1.2 Qwen-Code (`e0-fontes/qwen-code`) — Prioridade 2
* **Licença:** Apache 2.0 (2026 Qwen)
* **Status geral:** Implementação de referência para interação realtime omnimodal via WebSocket.

#### Evidências Encontradas:
1. **Cliente de Sessão Realtime Omnimodal:**
   * Arquivo: `packages/qwen-live/src/realtime/realtime-session.ts` (L1-L80, L27-L43)
   * **Responsabilidade:** Gerencia canal WebSocket bi-direcional (`ws:` / `wss:`) para streaming de áudio/voz e visão em tempo real com DashScope qwen-omni.
   * **Classificação:** `IMPLEMENTADO_VERIFICADO`.
   * **Limites de Segurança Observados:** Define `QWEN_REALTIME_LIMITS` com travas defensivas contra overflow de buffers (`maxInputAudioFrameBytes: 64KB`, `maxOutputAudioFrameBytes: 256KB`, `maxBufferedSocketBytes: 1MB`).
   * **Despacho de Ferramentas:** Intercepta chamadas de ferramentas durante o fluxo de voz via `onFunctionCall` e devolve recibos via `submitFunctionOutput`.
   * **Relevância para MM-O:** 4/5. Referência técnica essencial para streaming bi-direcional de voz/áudio.

2. **Abstração de Sockets:**
   * Arquivo: `packages/qwen-live/src/realtime/socket.ts` (L14-L37)
   * **Responsabilidade:** Interface `SocketLike` e conversão de URL HTTP para WebSocket (`deriveWebSocketBase`).
   * **Classificação:** `IMPLEMENTADO_VERIFICADO`.
   * **Relevância para MM-O:** 3/5.

---

### 1.3 DeepSeek-Harness (`e0-fontes/deepseek-harness`) — Prioridade 3
* **Licença:** MIT (2026 DeepSeek)
* **Status geral:** Arquitetura exemplar para entrega de arquivos gerados por agentes para a interface de usuário.

#### Evidências Encontradas:
1. **Subsistema de Entregáveis e Ferramenta `present`:**
   * Arquivo: `packages/deliverables/README.md` (L10-L40)
   * Arquivo: `packages/deliverables/tool-present/src/types.ts` (L4-L17)
   * Arquivo: `packages/deliverables/tool-present/src/index.ts` (L38-L58)
   * **Responsabilidade:** Resolve o problema de como o agente avisa ao usuário que gerou um arquivo final. Em vez de injetar tags customizadas ou markdown frágil no texto, a ferramenta `present` declara o caminho e descrição do arquivo (`files: Array<{ path: string, description?: string }>`).
   * **Emissão de Evento Durável:** Ao executar, registra na sessão o evento `'deliverables/presented': { turn, callId, files }`. A interface do usuário escuta esse evento e renderiza cartões visuais (turn-tail cards) ao término do turno.
   * **Classificação:** `IMPLEMENTADO_VERIFICADO`.
   * **Relevância para MM-O:** 5/5. Resolve exatamente o contrato da microfatia MM-O.5 (Ferramentas de Agente no bairro Agir).

---

### 1.4 VS Code (`e0-fontes/vscode`) — Prioridade 4
* **Licença:** MIT (Microsoft)
* **Status geral:** Referência consolidada para modelagem de partes de mensagem multimodais e metadados de capacidades.

#### Evidências Encontradas:
1. **Metadados de Capacidades do Modelo:**
   * Arquivo: `src/vs/workbench/contrib/chat/common/languageModels.ts` (L279-L284)
   * **Responsabilidade:** Declaração explícita de `capabilities: { vision?: boolean; toolCalling?: boolean; agentMode?: boolean; editTools?: ReadonlyArray<string> }`.
   * **Classificação:** `IMPLEMENTADO_VERIFICADO`.
   * **Relevância para MM-O:** 4/5. Confirma a recomendação da Decisão D198 do Agent Window de declarar explicitamente capacidades no descritor do modelo, em vez de inferir pelo nome.

2. **Partes Polimórficas de Mensagem:**
   * Arquivo: `src/vs/workbench/contrib/chat/common/languageModels.ts` (L121-L180)
   * **Responsabilidade:** Suporte a partes tipadas: `IChatMessageTextPart | IChatMessageToolResultPart | IChatResponseToolUsePart | IChatMessageImagePart | IChatMessageDataPart | IChatMessageThinkingPart`.
   * **Classificação:** `IMPLEMENTADO_VERIFICADO`.
   * **Relevância para MM-O:** 4/5. Alinha-se diretamente à evolução de `MensagemChat` no bairro Conversa.

3. **Carrossel de Imagens na Interface:**
   * Arquivo: `src/vs/workbench/contrib/chat/browser/chatImageCarouselService.ts` (L1-L120)
   * **Responsabilidade:** Agrupamento e navegação visual de múltiplas imagens geradas em um mesmo turno.
   * **Classificação:** `IMPLEMENTADO_VERIFICADO`.
   * **Relevância para MM-O:** 3/5.

---

### 1.5 Ruflo (`e0-fontes/ruflo`) — Prioridade 5
* **Licença:** MIT (2024-2026 ruvnet)
* **Status geral:** Examinado na camada de memória (`v3/src/memory/infrastructure/SQLiteBackend.ts`).
* **Avaliação:** O SQLiteBackend do repositório é apenas um mock em memória (`Map<string, Memory>`) com anotação `"For now, using in-memory storage for test compatibility"`. Não apresenta mecanismo real de persistência de blobs ou ledger de artefatos.
* **Classificação:** `DESCARTAR` (ou apenas referência conceitual de interfaces).

---

## 2. Matriz Consolidada de Reutilização

| Repositório | Componente / Arquivo | Responsabilidade | Classificação | Justificativa Técnica |
| :--- | :--- | :--- | :--- | :--- |
| **OpenCode** | `packages/ai/src/media-model.ts` | Padrão de rotas `Inline`, `Stream` e `Queued` | **APENAS_PADRAO** | O padrão resolve de forma elegante a disparidade entre APIs síncronas e assíncronas. Como o OpenCode usa Effect-TS (não adotado no Agent Window), reproduziremos o padrão com tipagem nativa TypeScript e Promises. |
| **OpenCode** | `packages/ai/src/media.ts` (`Media.Asset`) | Materialização e cache de assets (`bytes`, `base64`, `url`, `expiresAt`) | **ADAPTAR** | A lógica de encapsular a origem com data de expiração, detecção de MIME por magic bytes e download sob demanda deve ser portada e integrada ao Ledger SQLite do C-3b. |
| **OpenCode** | `packages/ai/src/protocols/google-images.ts` | Extração de imagens inline no Gemini (`candidates[].parts[].inlineData`) | **ADAPTAR** | Código limpo e diretamente aplicável ao adaptador `gemini` existente no Agent Window (`bairros/2-inteligencia/casas/provedores/adapters/gemini.ts`). |
| **OpenCode** | `packages/ai/src/protocols/runway-video.ts` & `google-video.ts` | Polling assíncrono com Token e tratamento de retenção | **APENAS_PADRAO** | Estrutura de job assíncrono para o worker do MM-O.3. Reproduzir fluxo de polling com backoff e download diferido. |
| **DeepSeek-Harness** | `packages/deliverables/tool-present/` | Ferramenta `present` e evento durável `'deliverables/presented'` | **ADAPTAR** | Solução ideal para a microfatia MM-O.5. Em vez de parser de markdown complexo, o agente invoca a ferramenta e a UI renderiza o cartão final do artefato. |
| **Qwen-Code** | `packages/qwen-live/src/realtime/realtime-session.ts` | Cliente WebSocket realtime, limits defensivos e áudio | **REFERENCIA_CONCEITUAL** | Arquitetura valiosa para futuras expansões omnimodais full-duplex. Os limites defensivos (`QWEN_REALTIME_LIMITS`) serão adotados como referência de segurança em MM-O.4. |
| **VS Code** | `src/vs/workbench/contrib/chat/common/languageModels.ts` | Tipagem de `capabilities` e partes de mensagem | **REFERENCIA_CONCEITUAL** | Confirmação da abordagem adotada no contrato da MM-O para enriquecimento de `MensagemChat`. |
| **Ruflo** | `v3/src/memory/infrastructure/SQLiteBackend.ts` | Backend SQLite | **DESCARTAR** | Implementação simulada em memória sem valor prático para armazenamento de artefatos multimídia. |

---

## 3. Conclusão da Inspeção de Fontes

A inspeção nos códigos-fonte eliminou qualquer incerteza técnica sobre a viabilidade da geração multimodal:
1. **Padrão de Execução Unificado:** O dilema entre geração síncrona e assíncrona está resolvido pelo padrão `InlineRoute` / `QueuedRoute` do OpenCode.
2. **Ciclo de Vida de Artefatos:** O padrão `Media.Asset` do OpenCode combinado com o `tool-present` do DeepSeek Harness fornece o pipeline completo: geração do payload temporário -> materialização local no SQLite/disco -> declaração do entregável durável à interface.
3. **Segurança e Limites:** As defesas observadas no Qwen-Code e OpenCode (buffers máximos, limites de tamanho de frame, timeout rigoroso e isolamento de caminhos) fornecem parâmetros exatos para a especificação técnica.

