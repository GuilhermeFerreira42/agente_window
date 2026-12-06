# Investigação Arquitetural da Fatia MM-O — Geração Multimodal
## 05 — Sequência Preliminar Revisada de Microfatias e Gates

**Data da Revisão:** 15/11/2026  
**Status:** REVISÃO COMPLEMENTAR CONCLUÍDA — PROPOSTA TÉCNICA CANDIDATA  
**Objetivo:** Propor um plano de fatiamento tecnicamente justificado, corrigindo dependências equivocadas e definindo critérios de aceitação independentes para cada incremento.

---

## 1. Correção Crítica de Dependência: A Questão da Geração de Vídeo

A revisão externa solicitou investigar expressamente:
> *"Investigue especialmente se a geração assíncrona de vídeo realmente depende da implementação prévia de streaming multimodal conversacional."*

### Parecer Técnico Conclusivo:
* **Fato Técnico Verificado:** A geração de vídeo (Sora, Veo, Wan via OpenRouter ou APIs diretas) opera sob o **padrão de jobs assíncronos desacoplados**:
  1. Envio de requisição HTTP (`POST /api/v1/videos` ou `/v1/videos`).
  2. Recebimento de `job_id`.
  3. Consulta periódica em segundo plano (`GET /api/v1/videos/{job_id}`).
  4. Download final do arquivo MP4 para o disco local gerenciado.
* **A Falsa Dependência Identificada:** Esse ciclo de vida é **100% independente de streaming conversacional de texto/mídia** (`streamGenerateContent` do Gemini ou deltas SSE de áudio da OpenAI). Atrelar a geração de vídeo ao streaming conversacional na versão anterior foi um equívoco de dependência.
* **Dependência Real do Vídeo:** A geração de vídeo depende unicamente de:
  1. Armazenamento gerenciado de saída e registro no Ledger (entregues por C-3b).
  2. Rota HTTP de entrega com suporte a `Range: bytes=` (HTTP 206) para o player de vídeo.
  3. Coordenador de polling assíncrono com tolerância a reinício.
* **Resultado:** A microfatia de vídeo pode ser desenvolvida e homologada de forma **completamente paralela ou independente** do streaming conversacional omnimodal!

---

## 2. Mapa Geral de Dependências da Fatia MM-O

```mermaid
flowchart TD
    subgraph Pré-Requisitos Canônicos
        MM0[MM-0: Contratos Neutros de Domínio]
        C3B[C-3b: Storage de Saída e Apresentação Base]
    end

    subgraph Microfatias Independentes da MM-O
        MO1[MM-O.1: Geração de Imagens via Endpoints Dedicados<br><i>OpenAI DALL-E 3 & OpenRouter + Materialização Anti-SSRF</i>]
        MO2[MM-O.2: Síntese de Fala e Áudio TTS<br><i>OpenAI TTS & OpenRouter + Stream Binário</i>]
        MO3[MM-O.3: Geração Assíncrona de Vídeo e Tarefas Longas<br><i>Job Coordinator com Polling Backoff + Veo/Sora/Wan</i>]
        MO4[MM-O.4: Stream Omnimodal Nativo no Chat<br><i>Gemini 2.0 Flash responseModalities + Decodificador inlineData</i>]
        MO5[MM-O.5: Ferramentas de Geração no Agir<br><i>Tools gerar_imagem e gerar_audio para Claude/DeepSeek</i>]
    end

    MM0 --> C3B
    C3B --> MO1
    C3B --> MO2
    C3B --> MO3
    C3B --> MO4
    MO1 --> MO5
    MO2 --> MO5
```

---

## 3. Detalhamento das Microfatias Candidatas

### Microfatia MM-O.1 — Geração de Imagens via Endpoints Dedicados (DALL-E 3 / OpenRouter)

* **Objetivo e Responsabilidade:**
  - Implementar os adaptadores de chamada para rotas dedicadas de imagem: `POST /v1/images/generations` (OpenAI DALL-E 3) e `POST /api/v1/images` (OpenRouter).
  - Implementar o **Pipeline de Materialização Anti-SSRF**: ao receber a URL temporária remota (que expira em 60 min), efetuar o download imediato para `getAppDir()/artifacts/...`, calcular SHA-256 e registrar no Ledger do C-3b.
* **Dependências:**
  - *Obrigatórias:* C-3b (Storage de saída e visualizador de imagem).
  - *Opcionais:* Nenhuma.
* **Componentes Reutilizados:**
  - `conversa/server/requisicao.ts:cabecalhosBase` (autenticação).
  - `components/ImagePreview.tsx` (renderização de imagens reais).
  - `agir/server/discos.ts` (validação de caminhos e isolamento).
* **Riscos e Complexidade:**
  - Complexidade: Média-baixa.
  - Risco: URLs expiradas ou lentidão no download do Azure Blob Storage da OpenAI. Mitigado pela materialização síncrona com timeout de 60s.
* **Possibilidade de Homologação Independente:**
  - **Totalmente independente.** Pode ser homologada gerando uma imagem no chat ou via comando, comprovando que o arquivo foi gravado no disco local e permanece visível mesmo após o encerramento da conexão externa.
* **Critérios Preliminares de Aceitação:**
  1. Chamada a DALL-E 3 gera imagem, baixa os bytes e salva em pasta com UUID da sessão/chat.
  2. Proteção Anti-SSRF recusa tentativa de download direcionada a `127.0.0.1` ou `169.254.169.254`.
  3. Desligar a internet e recarregar o workbench (F5): a imagem continua abrindo perfeitamente a partir do armazenamento local.
  4. Botão "Salvar no Projeto" copia a imagem para a pasta do workspace ativo.

---

### Microfatia MM-O.2 — Síntese de Fala e Áudio (TTS / Text-to-Speech)

* **Objetivo e Responsabilidade:**
  - Implementar adaptadores para endpoints de TTS: `POST /v1/audio/speech` (OpenAI TTS-1 / TTS-1-HD) e OpenRouter audio.
  - Receber o stream binário de áudio (`audio/mpeg`), gravá-lo com backpressure no disco gerenciado e registrar no Ledger.
  - Acionar síntese através de botão "Ouvir" nas mensagens do assistente ou seletor de áudio.
* **Dependências:**
  - *Obrigatórias:* C-3b (Storage de saída e player `<audio controls>`).
  - *Opcionais:* Nenhuma.
* **Componentes Reutilizados:**
  - `cabecalhosBase()` (autenticação).
  - `criarSinalConversa()` (timeouts de streaming).
* **Riscos e Complexidade:**
  - Complexidade: Baixa.
  - Risco: Consumo de memória se o buffer de áudio for mantido em RAM em vez de ser gravado via pipe diretamente no disco. Mitigado usando `stream.pipeline()`.
* **Possibilidade de Homologação Independente:**
  - **Totalmente independente.** Pode ser homologada clicando em "Ouvir" em qualquer resposta textual e verificando a reprodução imediata com controles de áudio.
* **Critérios Preliminares de Aceitação:**
  1. Síntese de texto em MP3 grava arquivo binário íntegro no disco de artefatos.
  2. Player `<audio controls>` reproduz sem autoplay e permite adiantar/retroceder na linha do tempo (graças ao suporte a HTTP Range do C-3b).
  3. Textos com mais de 4.096 caracteres são fragmentados ou truncados com aviso amigável.

---

### Microfatia MM-O.3 — Geração Assíncrona de Vídeo e Tarefas Longas (Veo / Runway / Wan)

* **Objetivo e Responsabilidade:**
  - Implementar o **Coordenador de Tarefas Assíncronas (Job Coordinator)** no backend, reproduzindo o padrão arquitetural de `QueuedRoute` comprovado no OpenCode (`e0-fontes/opencode/packages/ai/src/protocols/runway-video.ts` e `google-video.ts`).
  - Adaptadores para submissão de vídeos: OpenRouter `POST /api/v1/videos`, Google Veo (`operations/name`) e Runway (`/tasks`). Nota de status nov/2026: a API de Sora da OpenAI foi descontinuada em set/2026, sendo priorizados Veo, Runway e gateways como OpenRouter/fal.ai.
  - Loop de polling em segundo plano com Exponential Backoff (5s → 10s → 15s → 20s → teto 30s) e timeout máximo de 10 minutos.
  - Download do arquivo MP4 final e persistência no Ledger com status `pronto`.
* **Dependências:**
  - *Obrigatórias:* C-3b (Storage de saída e player `<video controls>`).
  - *Opcionais:* Nenhuma dependência de streaming conversacional ou áudio.
* **Componentes Reutilizados:**
  - SQLite para persistência do estado do job (`jobRemoteId`, status).
  - `AbortController` para cancelamento limpo.
* **Riscos e Complexidade:**
  - Complexidade: Média-alta.
  - Risco: Reinício do aplicativo enquanto um vídeo está sendo processado na nuvem. Mitigado pela persistência do `jobRemoteId` no banco, permitindo retomar o polling na inicialização do app.
* **Possibilidade de Homologação Independente:**
  - **Totalmente independente.** Pode ser homologada submetendo um prompt de vídeo, acompanhando o indicador de progresso no chat, fechando o app durante a espera, reabrindo e comprovando a finalização com o player de vídeo funcional.
* **Critérios Preliminares de Aceitação:**
  1. Job de vídeo é registrado e exibe cartão com barra de progresso no chat.
  2. Cancelar o vídeo aborta o polling e marca o artefato como `cancelado`.
  3. Vídeo concluído é baixado e reproduzido no player `<video controls>` com seek funcional.

---

### Microfatia MM-O.4 — Stream Omnimodal Nativo no Fio do Chat (Gemini 2.0 Flash)

* **Objetivo e Responsabilidade:**
  - Evoluir o loop de conversação da Casa Conversa (`requisicao.ts` e `conversar.ts`) para suportar respostas omnimodais entrelaçadas.
  - Enviar `responseModalities: ["TEXT", "IMAGE"]` ou `["TEXT", "AUDIO"]` em chamadas ao Gemini 2.0 Flash.
  - Decodificar chunks `inlineData` no framer SSE paralelamente ao texto, gravando os bytes Base64 no disco e emitindo eventos SSE `part_started` e `artifact_ready`.
* **Dependências:**
  - *Obrigatórias:* C-3b (Apresentação de imagens no chat), MM-O.1 (Pipeline de materialização).
  - *Opcionais:* Nenhuma.
* **Componentes Reutilizados:**
  - `conversa/server/streaming.ts:criarFramer` (parser SSE).
  - `conversa/server/conversar.ts` (máquina de estados da conversação).
* **Riscos e Complexidade:**
  - Complexidade: Alta.
  - Risco: Regressão no streaming de texto puro de outros modelos (OpenAI, Anthropic, Ollama). Mitigado por testes de fronteira comparativos garantindo que payloads sem `inlineData` mantenham comportamento 100% idêntico.
* **Possibilidade de Homologação Independente:**
  - **Independente.** Homologada enviando prompts mistos ao Gemini 2.0 Flash e comprovando a exibição simultânea do texto explicativo e da imagem gerada no mesmo balão.
* **Critérios Preliminares de Aceitação:**
  1. Gemini 2.0 Flash devolve texto e imagem: o texto flui aos poucos e a imagem aparece no balão sem erro de resposta.
  2. Modelos textuais puros (Claude, DeepSeek, GPT-4o) continuam respondendo com zero impacto ou regressão de latência.

---

### Microfatia MM-O.5 — Ferramentas de Geração no Agir (Claude / DeepSeek)

* **Objetivo e Responsabilidade:**
  - Registrar as ferramentas de geração (`gerar_imagem`, `gerar_audio`) e adotar o padrão arquitetural de entrega de entregáveis comprovado no DeepSeek Harness (`tool-present` em `e0-fontes/deepseek-harness/packages/deliverables/tool-present/src/index.ts`).
  - Apresentar o `CartaoFerramenta.tsx` com estimativa de custo e prompt para consentimento humano explícito.
  - Executar a geração delegando internamente aos adaptadores de MM-O.1 e MM-O.2, materializando o arquivo e registrando o evento durável de entrega na sessão (`deliverables/presented`), emitindo o cartão de entrega limpa ao final do turno do agente sem necessidade de hacks no texto.
* **Dependências:**
  - *Obrigatórias:* MM-O.1 (Adaptadores de imagem), MM-O.2 (Adaptadores de áudio).
  - *Opcionais:* Nenhuma.
* **Componentes Reutilizados:**
  - `agir/server/anuncio.ts` (esquema JSON de ferramentas para 4 protocolos).
  - `agir/server/extracao.ts` (extração de tool_calls nativos).
  - `src/components/CartaoFerramenta.tsx` (cartão de consentimento e custo).
* **Riscos e Complexidade:**
  - Complexidade: Média.
  - Risco: Agente entrar em loop de geração repetitiva de imagens. Mitigado pela barreira do `CartaoFerramenta`, que exige clique humano em cada invocação (salvo opt-in de sessão explícito).
* **Possibilidade de Homologação Independente:**
  - **Independente.** Homologada em uma sessão no modo Agir usando Claude 3.5 Sonnet, pedindo para o agente ilustrar um conceito, validando a aparição do cartão de autorização com custo e a conclusão bem-sucedida.
* **Critérios Preliminares de Aceitação:**
  1. Claude emite `tool_call: gerar_imagem`; o Agent Window pausa a execução e exibe o cartão com prompt e custo.
  2. Ao clicar em "Permitir", a imagem é gerada via DALL-E/OpenRouter, salva no storage e devolvida ao Claude como `tool_result`.
  3. Claude conclui a resposta referenciando a imagem gerada com sucesso.

---

## 4. Matriz de Homologação Independente e Gates

| Microfatia | Dependência Obrigatória | Pode ser Homologada Isoladamente? | Gate Técnico de Validação |
|---|---|---|---|
| **MM-O.1 (Imagens Dedicadas)** | C-3b | ✅ **Sim** | Geração DALL-E/OpenRouter, gravação local, persistência pós-F5 offline e cópia para o workspace. |
| **MM-O.2 (Áudio TTS)** | C-3b | ✅ **Sim** | Síntese MP3 em stream binário, gravação em disco e player `<audio controls>` com Range seek. |
| **MM-O.3 (Vídeo Assíncrono)** | C-3b | ✅ **Sim** (desacoplada de MM-O.4) | Submissão de job, polling com backoff, recuperação após reinício do app e player `<video controls>`. |
| **MM-O.4 (Stream Omnimodal)** | C-3b, MM-O.1 | ✅ **Sim** | Chunks `inlineData` no Gemini 2.0 Flash decodificados em tempo real sem regressão em modelos de texto. |
| **MM-O.5 (Ferramentas no Agir)** | MM-O.1, MM-O.2 | ✅ **Sim** | Invocação por Claude/DeepSeek, exibição de `CartaoFerramenta` com custo e retorno de artefato ao agente. |
