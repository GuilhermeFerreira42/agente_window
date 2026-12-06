# 06 — Evidências independentes nos códigos de referência

16/11/2026 · inspeção estática; sem modificar, instalar, iniciar ou executar projetos externos. Raiz local: `../../e0-fontes/`. SHAs abaixo são os snapshots disponíveis, não afirmação de serem os HEADs mais recentes na internet. Licenças de raiz verificadas como permissivas; qualquer adaptação de código exige revisar licença/avisos do arquivo e manter atribuição. Sem copiar frameworks para o produto.

| Origem e SHA local | Evidência relida | O que comprova e como adaptar |
|---|---|---|
| OpenCode `9bc30594ab90d1adb2489ecf5443b1e7d685b465` | `packages/ai/src/media-model.ts:19,63–77`; `route/media-protocol.ts:102,138` | Tipos de execução inline/stream/queued e cancel opcional. Aproveitar a distinção onde necessária com TypeScript/Promises; não portar Effect ou um framework inteiro |
| OpenCode mesmo SHA | `packages/ai/src/media.ts:101,114,141,181,235` | Origens, materialize/cache e credenciais transitórias. Cache é por objeto; comentário admite downloads concorrentes; download usa `arrayBuffer`. Não é ledger durável, deduplicação transacional, stream ilimitado seguro ou prova de anti-SSRF |
| OpenCode mesmo SHA | `protocols/google-images.ts:44,88`; `protocols/openai-images.ts:20,29,63` | Estruturas de inlineData, requisição específica e saída b64/URL/previews. Schema do código não prova serviço/modelo ativo hoje; conferir doc oficial. Localização completa: `packages/ai/src/protocols/` |
| OpenCode mesmo SHA | `protocols/google-video.ts:14,31`; `protocols/runway-video.ts:15–23` | Operation token Google; Runway tem rotas de submissão próprias e `/tasks` para observação, versão API e retenção conservadora. Não são `/v1/videos` universais nem scheduler durável pronto do Agent Window |
| DeepSeek Harness `e8f7b93a344964de3dca1ace9e72b6e4d6de87cb` | `packages/deliverables/tool-present/src/index.ts:40–44,88–106` | Ferramenta verifica arquivo existente e publica `deliverables/presented` após resultado da tool. **Não copia conteúdo**: referências por path continuam mutáveis. Adaptar entrega tipada, não atribuir-lhe snapshot offline ou storage seguro de outro produto |
| Qwen Code `70a487be84b2a14daae21b9c2369b0ad243646dd` | `packages/qwen-live/src/realtime/realtime-session.ts:31–44,566,1999,2060` | Limites de frames/buffers e dispatcher real de áudio/voz. Referência de defesa e transporte realtime; números não são limites universais de upload e WebSocket não é necessário para toda MM-O.4 |
| VS Code `08d4889f9ec4a1685d257b9b95de036c8e1ce1e5` | `src/vs/workbench/contrib/chat/common/languageModels.ts:115–180,279–284` | Partes tipadas e metadata de capacidade. `vision` demonstra declaração de entrada, não saída de mídia por qualquer modelo. Adaptar princípio de partes/contratos, sem trazer runtime/editor inteiro |
| Ruflo `cee502244be3c180a48a830c59a512cdce4f6fa5` | `v3/src/memory/infrastructure/SQLiteBackend.ts:17,32` | **Esse arquivo** é Map/mock. A generalização anterior sobre todo Ruflo estava errada: há `v3/@claude-flow/memory/src/sqljs-backend.ts:12,121` com SQL.js e carga de base. Ainda assim não há razão para substituir SQLite/JSONL atuais nem fazer Ruflo obrigatório |

Repositórios de origem: [OpenCode](https://github.com/anomalyco/opencode), [Qwen Code](https://github.com/QwenLM/qwen-code), [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness), [VS Code](https://github.com/microsoft/vscode), [Ruflo](https://github.com/ruvnet/ruflo). Os arquivos locais e SHAs, não apenas números fornecidos por outra IA, foram relidos nesta auditoria.

## Limites das conclusões

- Licença permissiva não prova segurança ou adequação. O serviço HTTP delegado pode ter outras defesas; o método Media.Asset isolado não certifica toda a biblioteca, nem seu uso satisfaz nossos requisitos de IO/backpressure/ownership.
- Durabilidade do **evento** present não torna durável/imutável o **arquivo** referenciado. Agent Window deve persistir bytes/ownership antes de anunciar disponibilidade offline.
- Nenhuma referência elimina incerteza de conta, modelo, codec, cancelamento/custo ou ciclo de vida do nosso produto. Não há prova percentual para a frase antiga “reaproveita 85%”.
- Biblioteca útil vira padrão/adaptação focal por porta do dono existente. Não haverá import de internals de bairros, segunda memória/log, framework externo obrigatório ou substituição do runtime.