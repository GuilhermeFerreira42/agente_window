# Investigação Arquitetural da Fatia MM-O — Geração Multimodal
## 02 — Pesquisa Externa, Provedores de IA e Descoberta de Capacidades

**Data da Revisão:** 15/11/2026  
**Status:** REVISÃO COMPLEMENTAR CONCLUÍDA — DOCUMENTO TÉCNICO DE REFERÊNCIA  
**Fontes Consultadas:** Documentação oficial e APIs da OpenAI, Google Gemini / GenAI SDK, Anthropic, OpenRouter, NVIDIA NIM, Ollama, LiteLLM e repositório oficial do OpenWebUI (novembro de 2026).

---

## 1. Classificação Geral das Capacidades Multimodais por Provedor

Para fundamentar as escolhas arquiteturais com rigor empírico, a tabela abaixo classifica o estado verificado das capacidades em **novembro de 2026**:

| Provedor | Geração de Imagem | Geração de Áudio (TTS / Fala) | Geração de Vídeo | Descoberta Automática de Modalidades via API | Classificação Geral |
|---|---|---|---|---|---|
| **OpenAI** | ✅ `/v1/images/generations` (DALL-E 3) | ✅ `/v1/audio/speech` (TTS-1) & áudio nativo em `gpt-4o-audio` | ⚠️ `/v1/videos` (Sora - assíncrono restrito) | ❌ **Ausente** (`/v1/models` não informa modalidades) | **Comprovada (Imagem/Áudio); Experimental (Vídeo)** |
| **Google Gemini** | ✅ Nativo em `streamGenerateContent` (`gemini-2.0-flash`) & Imagen 3 | ✅ Nativo em `streamGenerateContent` (`gemini-2.0-flash`) | ⚠️ `generate_videos` (Veo 2 / Veo 3.1 - assíncrono) | ⚠️ **Parcial** (`/v1beta/models` informa apenas métodos gerais) | **Comprovada (Nativo Imagem/Áudio); Experimental (Vídeo)** |
| **Anthropic** | ❌ **Não suporta nativamente** | ❌ **Não suporta nativamente** | ❌ **Não suporta nativamente** | ❌ **Ausente** (`/v1/models` omite modalidades) | **Apenas Textual / Requer Tool Calling** |
| **OpenRouter** | ✅ `POST /api/v1/images` | ✅ `POST /api/v1/audio/speech` | ✅ `POST /api/v1/videos` | ✅ **Completa** (`architecture.output_modalities`) | **Comprovada com Catálogo Rico** |
| **NVIDIA NIM** | ✅ Endpoints FLUX.1 / SDXL | ✅ NVIDIA Riva TTS (REST/gRPC) | ⚠️ Modelos Wan 2.1 (microserviço dedicado) | ⚠️ **Parcial** (depende do microserviço específico) | **Comprovada por Microserviço** |
| **Ollama** | ❌ **Não suporta nativamente** | ❌ **Não suporta nativamente** | ❌ **Não suporta nativamente** | ⚠️ **Parcial** (`/api/show` informa arquitetura GGUF) | **Apenas Textual / Visão de Entrada** |

---

## 2. Investigação Aprofundada dos Provedores

### 2.1. OpenAI

* **Geração de Imagens:**
  - **Endpoint:** `POST https://api.openai.com/v1/images/generations`
  - **Modelos:** Família `gpt-image` (como `gpt-image-2.5`/`2.6`) e legado `dall-e-3`. Nota de ciclo de vida (nov/2026): O endpoint `dall-e-3` foi oficialmente descontinuado pela OpenAI, sendo substituído pela linha GPT Image (que retorna primordialmente `b64_json` e suporte a streaming de previews parciais `image_generation.partial_image`), embora gateways compatíveis ainda emulem a rota DALL-E 3.
  - **Parâmetros:** `model`, `prompt`, `n`, `quality` (`standard` | `hd` | `auto`), `response_format` (`url` | `b64_json`), `size` (`1024x1024`, `1024x1792`, `1792x1024`, `auto`).
  - **Evidência Documental Crítica sobre Expiração de URLs:**
    - Para URLs devolvidas em `data[0].url`, a OpenAI estipula que a URL temporária expira após um intervalo de 60 a 120 minutos (dependendo do storage subjacente).
    - **Consequência arquitetural inegociável:** O Agent Window **deve obrigatoriamente materializar** (baixar e persistir) a imagem para o armazenamento gerenciado local (`getAppDir()/artifacts/...`) antes de anunciar o artefato como `pronto`. Usar `response_format: 'b64_json'` elimina o segundo download de rede, tratando os bytes diretamente em memória.
* **Síntese de Fala (TTS):**
  - **Endpoint:** `POST https://api.openai.com/v1/audio/speech`
  - **Modelos:** `tts-1`, `tts-1-hd`.
  - **Parâmetros:** `model`, `input` (máx. 4096 caracteres), `voice` (`alloy`, `echo`, `fable`, `onyx`, `nova`, `shimmer`), `response_format` (`mp3`, `opus`, `aac`, `flac`, `wav`, `pcm`), `speed` (0.25 a 4.0).
  - **Resposta:** Stream binário contínuo de áudio com cabeçalho `Content-Type: audio/mpeg`.
* **Áudio Bidirecional Nativo no Chat (`gpt-4o-audio-preview` / Realtime):**
  - **Endpoint:** `POST https://api.openai.com/v1/chat/completions` com `stream: true` ou via WebSocket na Realtime API (`wss://api.openai.com/v1/realtime`).
  - **Parâmetros:** `modalities: ["text", "audio"]`, `audio: { voice: "alloy", format: "wav" }`.
  - **Eventos SSE/WS:** Chunks recebidos com áudio delta e transcrição associada.
* **Geração de Vídeo (Situação da OpenAI):**
  - **Fato Documentado (nov/2026):** O aplicativo e a API pública de geração de vídeo da OpenAI (Sora / Sora 2 / Sora 2 Pro) foram oficialmente descontinuados e encerrados em 24 de setembro de 2026. Geração de vídeo ativa via API em 2026 depende primordialmente de:
    - **Google Veo (Veo 2 / Veo 3.1):** Operações assíncronas via `generativelanguage.googleapis.com` (`operations/name`, retenção de arquivo por 2 dias).
    - **Runway Gen-4 / Gen-4.5:** API oficial com `/tasks` e retenção de 24-48h.
    - **Wan AI (Alibaba Wan 3.0) e Kling AI (Kling 3.0/O3):** APIs assíncronas de text-to-video e image-to-video.
    - **Gateways Unificados (OpenRouter `/api/v1/videos`, fal.ai, Replicate):** APIs que abstraem os jobs de vídeo sob contratos REST unificados com polling assíncrono.

---

### 2.2. Google Gemini

* **Geração Multimodal Nativa no Fio de Conversação (`gemini-2.0-flash`):**
  - **Endpoint:** `POST https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:streamGenerateContent?alt=sse`
  - **Configuração de Requisição:**
    ```json
    {
      "contents": [{ "role": "user", "parts": [{ "text": "Gere uma imagem de um robô e explique o conceito." }] }],
      "generationConfig": {
        "responseModalities": ["TEXT", "IMAGE"]
      }
    }
    ```
  - **Estrutura dos Chunks SSE Recebidos:**
    O stream devolve objetos `candidates[0].content.parts[]` contendo partes heterogêneas:
    - Parte de texto: `{ "text": "Aqui está o conceito do robô..." }`
    - Parte de imagem:
      ```json
      {
        "inlineData": {
          "mimeType": "image/png",
          "data": "iVBORw0KGgoAAAANSUhEUgAA..."
        }
      }
      ```
    - Parte de áudio (se `responseModalities: ["TEXT", "AUDIO"]`):
      ```json
      {
        "inlineData": {
          "mimeType": "audio/pcm;rate=24000",
          "data": "<base64_pcm_bytes>"
        }
      }
      ```
  - **Fato Comprovado:** Permite que uma resposta conversacional única entregue texto e imagem de forma articulada. O extrator atual do Agent Window (`conversar.ts:extrairTexto`) ignora `inlineData`, precisando ser estendido.
* **Modelos Dedicados Google (Imagen 3 e Veo):**
  - **Imagen 3 (`imagen-3.0-generate-002`):** Text-to-image de alta fidelidade via endpoint dedicado `predict` ou SDK oficial `client.models.generate_images`.
  - **Veo (Veo 2, Veo 3.1):** Text-to-video assíncrono via `generate_videos`, operando com jobs de longa duração e polling de status de operações (`operations/name`).

---

### 2.3. Anthropic (Claude)

* **Fato Documental Oficial Comprovado:**
  - A API Claude (`/v1/messages`) **não gera imagens, áudio ou vídeo binários**.
  - Documentação oficial da Anthropic atesta que o modelo é estritamente multimodal na entrada (visão e PDFs), emitindo na saída apenas texto e chamadas de ferramentas (`tool_use`).
* **Mecanismos Suportados para Mídia:**
  1. **Artefatos Declarativos:** Claude é excelente na geração de gráficos vetoriais SVG (`<svg>...</svg>`), diagramas Mermaid e aplicações HTML/CSS.
  2. **Geração Assistida por Ferramentas (Tool Calling):** Em plataformas como Claude Code e OpenCode, Claude gera imagens invocando ferramentas externas registradas (ex.: ferramenta MCP conectada a um serviço de imagem).
* **Consequência Arquitetural para o Agent Window:**
  - Proibido tentar injetar parâmetros de imagem ou áudio na rota `/messages` da Anthropic.
  - Para permitir que usuários usando Claude gerem imagens, a solução é disponibilizar a ferramenta nativa `gerar_imagem` na Casa Agir.

---

### 2.4. OpenRouter

* **Endpoints Especializados Disponíveis:**
  - Imagem: `POST https://openrouter.ai/api/v1/images` (roteia para FLUX, DALL-E, Recraft, SDXL).
  - Áudio: `POST https://openrouter.ai/api/v1/audio/speech` (TTS).
  - Vídeo: `POST https://openrouter.ai/api/v1/videos` (submissão de job assíncrono). Retorna `id` e `polling_url` para consulta a cada 10-30 s.
* **Mecanismo de Descoberta Automática de Capacidades:**
  - O OpenRouter é o padrão de referência em descoberta dinâmica no ecossistema (detalhado na Seção 3).

---

### 2.5. NVIDIA NIM

* **Estrutura por Microserviços:**
  - Visual GenAI NIMs: Contêineres dedicados para FLUX.1 (`flux.1-dev`) e SDXL, acessíveis via endpoints REST compatíveis com OpenAI ou OpenAPI nativo.
  - Video NIMs: Modelos Wan 2.1 operando como serviços de geração de vídeo.
  - Áudio NIMs: NVIDIA Riva TTS (FastPitch, Magpie-TTS) com baixa latência via gRPC ou REST.

---

### 2.6. Ollama

* **Fato Observado no Código e API Local:**
  - Endpoints nativos `/api/chat` e `/api/generate` aceitam imagens de entrada (`images: [base64]`), mas respondem estritamente em tokens de texto (NDJSON stream).
  - Não possui pipelines integrados de Text-to-Image (como Stable Diffusion) ou Text-to-Speech dentro do binário padrão sem sidecars externos (como ComfyUI ou OpenedAI Speech).

---

## 3. Investigação Aprofundada: Mecanismos de Descoberta de Capacidades

A decisão **D198** do Agent Window proibiu a inferência de limites e capacidades por apelidos ou nomes comerciais. Para estender esse princípio à multimodalidade, investigamos detalhadamente as APIs de descoberta de metadados:

### 3.1. OpenRouter (`GET /api/v1/models`)

O OpenRouter oferece a API mais rica e padronizada do mercado para inspeção dinâmica de modelos.

* **Filtro de Descoberta por Query Param:**
  `GET https://openrouter.ai/api/v1/models?output_modalities=image,audio,video`
  - Se `output_modalities` for omitido, a API retorna por padrão **apenas modelos de texto**.
  - Permite filtrar por: `text`, `image`, `video`, `audio`, `speech`, `transcription` ou `all`.
* **Schema JSON de Resposta (Extraído da API Oficial):**
  ```json
  {
    "data": [
      {
        "id": "bytedance-seed/seedream-4.5",
        "name": "Seedream 4.5",
        "context_length": 4096,
        "architecture": {
          "input_modalities": ["text"],
          "output_modalities": ["image"],
          "modality": "text->image",
          "instruct_type": null,
          "tokenizer": "Other"
        },
        "pricing": {
          "prompt": "0",
          "completion": "0",
          "image": "0.025",
          "request": "0"
        },
        "supported_parameters": [
          "aspect_ratio",
          "resolution",
          "n"
        ],
        "endpoints": [
          "/api/v1/images"
        ]
      }
    ]
  }
  ```
* **Utilidade Técnica para o Agent Window:**
  - O backend pode ler diretamente `architecture.output_modalities` e popular `PerfilMultimodal.saidas`.
  - Permite identificar se o modelo cobra por imagem (`pricing.image`) ou por token.

---

### 3.2. Google Gemini (`GET /v1beta/models`)

* **Schema Real Retornado pela API:**
  ```json
  {
    "models": [
      {
        "name": "models/gemini-2.0-flash",
        "displayName": "Gemini 2.0 Flash",
        "description": "Next generation multimodal model...",
        "inputTokenLimit": 1048576,
        "outputTokenLimit": 8192,
        "supportedGenerationMethods": [
          "generateContent",
          "countTokens"
        ]
      }
    ]
  }
  ```
* **Limitação Crítica Identificada:**
  - A API do Google informa apenas métodos gerais (`supportedGenerationMethods: ["generateContent"]`).
  - **Não há campo indicando se o modelo aceita `responseModalities: ["IMAGE"]`.**
  - **Conclusão:** A descoberta no Gemini não pode ser 100% dinâmica via `/models`. Depende de catálogo estático ou heurística de versão (ex.: família `gemini-2.0-*`).

---

### 3.3. OpenAI (`GET /v1/models`)

* **Schema Real Retornado pela API:**
  ```json
  {
    "data": [
      { "id": "dall-e-3", "object": "model", "created": 1698785189, "owned_by": "system" },
      { "id": "tts-1", "object": "model", "created": 1681940951, "owned_by": "openai-internal" },
      { "id": "gpt-4o", "object": "model", "created": 1715368132, "owned_by": "system" }
    ]
  }
  ```
* **Limitação Crítica Identificada:**
  - A OpenAI **não fornece qualquer metadado de capacidade** (nem tamanho de contexto, nem modalidade de entrada/saída) em `/v1/models`.
  - **Conclusão:** Para a OpenAI, a descoberta automática é **inviável**. As capacidades de `dall-e-3` e `tts-1` devem obrigatoriamente residir no **catálogo estático versionado** do Agent Window.

---

### 3.4. Ollama (`POST /api/show`)

* **Schema de Resposta:**
  Retorna `details.family` e o bloco `model_info` com metadados do arquivo GGUF (`general.architecture`, `*.context_length`).
* **Conclusão:** Permite confirmar o tamanho de contexto e arquitetura do modelo, mas confirma que modelos locais padrão operam exclusivamente com saída textual.

---

### 3.5. LiteLLM (`model_info` e Catálogo Interno)

* **Abordagem do LiteLLM:**
  Como nem todos os provedores possuem APIs como o OpenRouter, o LiteLLM mantém um arquivo interno curado (`model_prices_and_context_window.json`) que mapeia modelos para modos específicos:
  - `mode: "image_generation"`
  - `mode: "audio_speech"`
  - `output_cost_per_image: 0.04`
  - `output_cost_per_second: 0.001`

---

## 4. Comparação dos Modelos de Descoberta e Recomendação para o Agent Window

| Modelo de Descoberta | Vantagens | Desvantagens | Aplicabilidade no Agent Window |
|---|---|---|---|
| **1. Puramente Dinâmico via API** | Reflete lançamentos de novos modelos do provedor sem atualizar o app. | Quase nenhum provedor além do OpenRouter expõe metadados de saída em suas APIs. | Aplicável com sucesso em **OpenRouter** e gateways compatíveis. |
| **2. Puramente Manual pelo Usuário** | Dá controle total ao usuário para cadastrar endpoints customizados (ex.: vLLM, NIM local). | Propenso a erros; exige que o usuário conheça detalhes técnicos de cada modelo. | Necessário como **fallback/override** no cadastro de provedores genéricos. |
| **3. Puramente Estático no Código** | Determinístico, testado em tempo de build, zero chamadas de rede para descobrir. | Fica desatualizado quando um novo modelo é lançado. | Necessário para **OpenAI, Anthropic e Gemini**, onde as APIs omitem modalidades. |

### Estratégia Híbrida em Três Camadas (Alinhada a D198):
Para manter a robustez do Agent Window sem infringir D198:
1. **Camada 1 (Dinâmica via API):** Quando o provedor for OpenRouter, consultar `architecture.output_modalities` e popular dinamicamente as capacidades de saída.
2. **Camada 2 (Catálogo Versionado):** Para OpenAI, Gemini e Anthropic, consultar a tabela estática local (`modelosCatalogo.ts`), que mapeia explicitamente os identificadores conhecidos (`dall-e-3`, `tts-1`, `gemini-2.0-flash`).
3. **Camada 3 (Configuração Manual de Provedor Genérico):** No formulário de cadastro de provedores (`ProvedorConfig`), permitir que o usuário marque quais modalidades aquele endpoint atende (`imagem`, `audio`, `video`), desabilitadas por default.
