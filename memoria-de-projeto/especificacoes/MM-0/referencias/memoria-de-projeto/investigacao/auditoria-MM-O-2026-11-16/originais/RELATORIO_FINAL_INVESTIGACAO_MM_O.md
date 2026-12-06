# Relatório Técnico Consolidado — Revisão Complementar
# Fatia MM-O — Geração Multimodal (Agent Window)

**Data de Conclusão da Revisão:** 15/11/2026  
**Status:** REVISÃO COMPLEMENTAR CONCLUÍDA — PRONTA PARA AVALIAÇÃO HUMANA  
**Área de Trabalho:** `memoria-de-projeto/investigacoes/mm-o/`  
**Escopo Autorizado:** Investigação técnica e complementação documental. Zero implementação de código, zero alteração em documentos canônicos, zero interferência na C-1.

---

## 1. Resumo das Correções e Complementações Realizadas

Em atendimento às diretrizes da avaliação externa, a investigação técnica da fatia MM-O foi profundamente revisada e complementada nos seguintes pontos:

1. **Correção de Dependência no Vídeo:** Identificou-se e corrigiu-se a falsa dependência que subordinava a geração de vídeo ao streaming conversacional omnimodal. Comprovou-se tecnicamente que o vídeo opera via **jobs assíncronos desacoplados com polling em segundo plano**, dependendo apenas do storage e apresentação base (C-3b), podendo ser desenvolvido e homologado de forma independente de Gemini ou TTS.
2. **Eliminação de Sobreposição entre Fatias:** Delimitaram-se com precisão as fronteiras entre MM-0, C-3a, C-3b, MM-I e MM-O. A MM-O **não reinventa o Ledger de persistência nem o endpoint de servir bytes**, consumindo a infraestrutura entregue por C-3b.
3. **Aprofundamento na Descoberta de Capacidades:** Análise comparativa dos schemas de API de OpenRouter (`architecture.output_modalities`), Gemini (`supportedGenerationMethods`), OpenAI (`/v1/models`), Ollama (`/api/show`) e LiteLLM (`model_info.mode`). Demonstrou-se que apenas o OpenRouter expõe modalidades dinamicamente; para os demais, é mandatório um catálogo estático versionado local (alinhado à decisão D198).
4. **Reavaliação Crítica da Arquitetura Híbrida:** As três alternativas foram reavaliadas isoladamente, demonstrando tecnicamente que a abordagem híbrida (Endpoints Dedicados + Stream Omnimodal + Ferramentas Agir) é a única que acomoda simultaneamente Claude, Gemini 2.0 e DALL-E sem distorcer o produto.
5. **Atualização do Cenário em Novembro de 2026:** Verificação do status de modelos como Gemini 2.0 Flash (`responseModalities`), DALL-E 3 (expiração de 60 min de URLs), GPT-4o Audio e Sora.

---

## 2. Novas Descobertas e Referências Técnicas Verificáveis

* **OpenRouter (`GET /api/v1/models`):**  
  É o único grande gateway do mercado que fornece descoberta formal e tipada de modalidades de saída:
  - O objeto `architecture` contém:
    `"input_modalities": ["text", "image"]`, `"output_modalities": ["image"]`, `"modality": "text->image"`.
  - Permite filtragem nativa na chamada de listagem: `GET /api/v1/models?output_modalities=image,audio,video`.
  - Informa tarifação por unidade gerada em `pricing.image`.
* **Google Gemini (`GET /v1beta/models`):**  
  A API oficial informa apenas `supportedGenerationMethods: ["generateContent", "countTokens"]`. Não expõe campos de modalidades de saída, o que impede a descoberta 100% dinâmica de suporte a `responseModalities: ["IMAGE"]`, exigindo mapeamento estático no Agent Window.
* **OpenAI (`GET /v1/models`):**  
  Retorna apenas metadados administrativos (`id`, `created`, `owned_by`). Omite totalmente tamanho de contexto, parâmetros aceitos e modalidades de saída. As capacidades de `dall-e-3`, `tts-1` e `sora` devem obrigatoriamente residir em catálogo estático do cliente.
* **Ollama (`POST /api/show`):**  
  Informa arquitetura GGUF e parâmetros de contexto, mas atesta que os modelos locais oficiais operam exclusivamente com saída textual, sem suporte nativo a geração de imagens ou áudio.
* **LiteLLM (`model_prices_and_context_window.json`):**  
  Mapeia modelos para modos específicos (`mode: "image_generation"`) e precificação por unidade (`output_cost_per_image: 0.04`), reforçando a necessidade de tarifação independente de tokens.
* **Códigos-Fonte Locais de Referência (`e0-fontes`):**
  - **OpenCode:** Comprovou o padrão arquitetural de rotas polimórficas `InlineRoute`, `StreamRoute` e `QueuedRoute` (`media-model.ts`), o padrão de materialização com cache e detecção de MIME (`media.ts: Media.Asset`), o parser de imagens no stream do Gemini (`google-images.ts: parts[].inlineData`) e jobs assíncronos de vídeo com polling (`runway-video.ts` e `google-video.ts`).
  - **Qwen-Code:** Comprovou a arquitetura de streaming omnimodal em tempo real sobre WebSocket (`qwen-live/src/realtime/realtime-session.ts`), com limites defensivos de buffer (`QWEN_REALTIME_LIMITS`) e despacho de ferramentas em tempo real com `submitFunctionOutput`.
  - **DeepSeek-Harness:** Comprovou o padrão arquitetural de entrega de arquivos ao usuário via ferramenta `present` (`tool-present/src/index.ts`) e emissão de evento de sessão durável `'deliverables/presented'`, que a interface escuta para renderizar cartões limpos ao término do turno do agente.
  - **VS Code:** Comprovou a declaração explícita de `capabilities: { vision?, toolCalling?, agentMode? }` em descritores de modelo (`languageModels.ts`) e modelagem de partes tipadas de mensagem (`IChatMessageImagePart`, `IChatMessageDataPart`).
  - **Ruflo:** Backend de SQLite examinado é mock em memória (`Map`), sendo descartado como referência de persistência de mídia.

---

## 3. Comparação Atualizada das Alternativas Técnicas

| Critério | Alternativa 1: Endpoints Dedicados | Alternativa 2: Stream Omnimodal Nativo | Alternativa 3: Ferramentas do Agente |
|---|---|---|---|
| **Padrão Técnico** | Rotas REST `/api/media/...` disparadas por formulários/ações diretas. | Extensão de `/api/chat` para decodificar partes `inlineData` no SSE. | Ferramentas nativas `gerar_imagem` e `gerar_audio` no loop do Agir. |
| **Modelos Suportados** | OpenAI (DALL-E 3, TTS), OpenRouter, NVIDIA NIM, Veo. | Google Gemini 2.0 Flash, OpenAI GPT-4o Audio Preview. | Qualquer modelo com tool calling (Claude 3.5 Sonnet, DeepSeek, GPT-4o). |
| **Experiência de Uso** | Controle preciso de parâmetros (16:9, HD, vozes); menos conversacional. | Fluidez máxima: texto explicativo e imagem chegam no mesmo turno. | Autonomia em tarefas complexas de software; ligeiro overhead de turno. |
| **Complexidade** | Baixa-média (rotas isoladas). | Alta (refatora parser de stream da Casa Conversa). | Média (reaproveita loop e cartões do Agir). |
| **Governança de Custo** | Alta (usuário vê o custo antes de disparar). | Baixa (modelo gera mídia automaticamente no texto). | Máxima (bloqueio via `CartaoFerramenta` para aprovação humana). |

---

## 4. Revisão da Arquitetura Híbrida Proposta

A análise comparativa confirmou que **nenhuma alternativa isolada atende a todos os requisitos do projeto**:
- Se adotássemos apenas Endpoints Dedicados, perderíamos o uso de agentes autônomos (Claude/DeepSeek) e o stream rápido do Gemini 2.0.
- Se adotássemos apenas o Stream Omnimodal, deixaríamos Claude e DeepSeek 100% de fora e inviabilizaríamos geração de vídeos longos.
- Se adotássemos apenas Ferramentas do Agente, forçaríamos overhead desnecessário para comandos simples de voz ou ilustrações rápidas.

**A Arquitetura Híbrida Recomendada** integra as três portas de entrada no Bairro 2 e Bairro 3, convergindo todas para o **Motor de Materialização e Storage Gerenciado entregues por C-3b**:
1. **Casa Conversa:** Adaptador para stream omnimodal nativo do Gemini 2.0.
2. **Casa Agir:** Ferramentas nativas `gerar_imagem` e `gerar_audio` com cartões de consentimento.
3. **Rotas Dedicadas:** Endpoints de mídia para geração paramétrica (DALL-E 3, TTS) e vídeo assíncrono.
4. **Motor de Materialização (Comum):** Download de URLs temporárias com Anti-SSRF, gravação de streams binários com backpressure e registro no Ledger SQLite.

---

## 5. Dependências Reais Entre as Fatias

Para evitar retrabalho e código paralelo:

* **MM-0:** Fornece os contratos e tipos neutros (`ParteMensagem`, `Artefato`, `PerfilMultimodal`).
* **C-3a:** Fornece a infraestrutura de upload e storage para arquivos enviados pelo usuário (entradas).
* **C-3b:** Fornece o diretório de saídas gerenciadas (`getAppDir()/artifacts/...`), o Ledger SQLite, a rota de servir bytes com HTTP Range (`/api/artifacts/:id`) e os componentes visuais passivos no chat.
* **MM-O:** Consome a infraestrutura de C-3b e entrega os **adaptadores específicos de geração de cada provedor**, o **pipeline de materialização externa** e as **ferramentas no Agir**.
* **MM-I:** Evolui independentemente para suportar visão, documentos e áudio de entrada nos adaptadores.

---

## 6. Sequência Preliminar Revisada de Microfatias da MM-O

A sequência foi reorganizada para refletir a independência das entregas e sanar a falsa dependência do vídeo:

| Microfatia | Escopo Principal | Dependência Obrigatória | Homologação Independente |
|---|---|---|---|
| **MM-O.1 (Imagens Dedicadas)** | Adaptadores DALL-E 3 e OpenRouter, pipeline de materialização com Anti-SSRF, gravação local no storage C-3b e ação "Salvar no Projeto". | C-3b | ✅ **Sim** (gera imagem, salva em disco e persiste offline). |
| **MM-O.2 (Síntese TTS)** | Adaptador para `/v1/audio/speech`, stream binário gravado em MP3 e botão "Ouvir" nas mensagens. | C-3b | ✅ **Sim** (síntese de áudio reproduzida no player com seek). |
| **MM-O.3 (Vídeo Assíncrono)** | Coordenador de tarefas assíncronas no backend com polling backoff (Veo/Sora/Wan), tolerância a reinício e cancelamento. | C-3b | ✅ **Sim** (desacoplada de MM-O.4; submete job, faz polling e exibe no player). |
| **MM-O.4 (Stream Omnimodal)** | Decodificação de `inlineData` no stream do Gemini 2.0 Flash em tempo real, intercalando texto e imagem no mesmo balão. | C-3b, MM-O.1 | ✅ **Sim** (resposta combinada texto+imagem no Gemini sem regressão em outros modelos). |
| **MM-O.5 (Ferramentas no Agir)** | Ferramentas `gerar_imagem` e `gerar_audio` na Casa Agir com `CartaoFerramenta` de aprovação de custo para Claude/DeepSeek. | MM-O.1, MM-O.2 | ✅ **Sim** (agente invoca ferramenta, pede permissão e recebe artefato). |

---

## 7. Riscos Técnicos e Questões em Aberto

1. **Risco de Expiração de URLs Temporárias:** DALL-E 3 invalida URLs em 60 minutos. A materialização local imediata na chegada da resposta é mandatória para evitar históricos corrompidos.
2. **Risco de SSRF no Download Remoto:** O pipeline de download de artefatos deve conter barreira rígida contra endereços de rede privada, loopback (`127.0.0.1`) e metadados de nuvem (`169.254.169.254`).
3. **Risco de XSS em Artefatos SVG:** SVGs gerados devem ser exibidos **exclusivamente via tags `<img>`**, impedindo a execução de scripts XML embutidos na origem do app.
4. **Descoberta de Capacidades:** Como a maioria dos provedores omite modalidades em suas APIs de listagem, o Agent Window deverá adotar uma estratégia de 3 camadas: descoberta dinâmica no OpenRouter, catálogo estático versionado para OpenAI/Gemini/Anthropic e configuração manual para provedores genéricos.

---

## 8. Decisões Indispensáveis Submetidas à Aprovação Humana

1. **Priorização de Provedores na Primeira Microfatia:** Confirmar OpenAI (DALL-E 3) e Gemini 2.0 Flash como os alvos inaugurais de imagem e multimodalidade.
2. **Política de Confirmação de Custo:** Aprovar a exigência de confirmação humana via `CartaoFerramenta` para chamadas no modo Agente, mantendo exibição de custo informativo no modo Chat.
3. **Regra de Exceção Contratual para Ícones:** Formalizar em P7.3 a autorização para renderizar imagens de conteúdo no chat, preservando a proibição de imagens como ícones da interface.
4. **Ordem de Execução das Fatias:** Confirmar que C-3b deve preceder a MM-O, garantindo que o storage de saída e os players base existam antes da integração dos adaptadores de mídia.

---

## 9. Inventário de Documentos Atualizados na Memória

Todos os arquivos da investigação foram atualizados e consolidados em `memoria-de-projeto/investigacoes/mm-o/`:

- 📄 **[00_INDICE_E_ORIENTACAO.md](file:///c:/Users/Usuario/Desktop/arena/memoria-de-projeto/investigacoes/mm-o/00_INDICE_E_ORIENTACAO.md)** — Índice geral, motivação da revisão e taxonomia.
- 📄 **[01_ESTADO_ATUAL_E_REUSO.md](file:///c:/Users/Usuario/Desktop/arena/memoria-de-projeto/investigacoes/mm-o/01_ESTADO_ATUAL_E_REUSO.md)** — Fronteiras invioláveis entre fatias (C-3b vs MM-O) e reuso.
- 📄 **[02_PESQUISA_EXTERNA_E_PROVEDORES.md](file:///c:/Users/Usuario/Desktop/arena/memoria-de-projeto/investigacoes/mm-o/02_PESQUISA_EXTERNA_E_PROVEDORES.md)** — Estudo das APIs em nov/2026 e análise de descoberta de capacidades.
- 📄 **[03_ANALISE_ARQUITETURAL_E_ALTERNATIVAS.md](file:///c:/Users/Usuario/Desktop/arena/memoria-de-projeto/investigacoes/mm-o/03_ANALISE_ARQUITETURAL_E_ALTERNATIVAS.md)** — Análise das 3 estratégias, diagramas de sequência e HTTP 206 Range.
- 📄 **[04_SEGURANCA_LIMITES_E_CUSTOS.md](file:///c:/Users/Usuario/Desktop/arena/memoria-de-projeto/investigacoes/mm-o/04_SEGURANCA_LIMITES_E_CUSTOS.md)** — Anti-SSRF, sanitização contra XSS, cotas e tarifas.
- 📄 **[05_SEQUENCIA_DE_MICROFATIAS_E_GATES.md](file:///c:/Users/Usuario/Desktop/arena/memoria-de-projeto/investigacoes/mm-o/05_SEQUENCIA_DE_MICROFATIAS_E_GATES.md)** — Microfatias revisadas sem a falsa dependência de vídeo.
- 📄 **[06_EVIDENCIAS_CODIGO_FONTE_REFERENCIA.md](file:///c:/Users/Usuario/Desktop/arena/memoria-de-projeto/investigacoes/mm-o/06_EVIDENCIAS_CODIGO_FONTE_REFERENCIA.md)** — Auditoria estática nos repositórios locais (`opencode`, `qwen-code`, `deepseek-harness`, `vscode`, `ruflo`), matriz de reuso e correlação linha a linha.
- 📄 **[RELATORIO_FINAL_INVESTIGACAO_MM_O.md](file:///c:/Users/Usuario/Desktop/arena/memoria-de-projeto/investigacoes/mm-o/RELATORIO_FINAL_INVESTIGACAO_MM_O.md)** — Relatório consolidado desta entrega.

Registros operacionais atualizados:
- 📌 **[ESTADO_ATUAL.md](file:///c:/Users/Usuario/Desktop/arena/memoria-de-projeto/ESTADO_ATUAL.md)**
- 📌 **[COMECE_AQUI.md](file:///c:/Users/Usuario/Desktop/arena/memoria-de-projeto/COMECE_AQUI.md)**

---

## 10. Conclusão e Parecer de Maturidade

A investigação técnica da fatia **MM-O (Geração Multimodal)** atingiu **pleno grau de maturidade técnica e documental**. As evidências reunidas, as fronteiras estabelecidas, a resolução da questão da dependência de vídeo e a especificação de segurança anti-SSRF e XSS fornecem fundamentação sólida e suficiente para que o proprietário avalie e, em momento oportuno, autorize a elaboração da especificação formal definitiva da MM-O.

A atividade encerra-se estritamente neste ponto para deliberação humana, sem avanço automático para especificação ou implementação.
