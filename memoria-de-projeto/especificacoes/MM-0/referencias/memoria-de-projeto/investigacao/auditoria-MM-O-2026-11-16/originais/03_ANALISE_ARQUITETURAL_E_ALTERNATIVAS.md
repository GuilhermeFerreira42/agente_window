# Investigação Arquitetural da Fatia MM-O — Geração Multimodal
## 03 — Análise Arquitetural, Comparação de Estratégias e Fluxos de Dados

**Data da Revisão:** 15/11/2026  
**Status:** REVISÃO COMPLEMENTAR CONCLUÍDA — DOCUMENTO TÉCNICO DE REFERÊNCIA  

---

## 1. Reavaliação Crítica das Três Estratégias de Geração

Conforme exigido na revisão complementar, reexaminamos as três estratégias de geração de forma neutra, avaliando suas forças, fraquezas, limitações e impacto sobre o Agent Window.

```mermaid
flowchart TD
    subgraph Estratégia 1: APIs Especializadas Dedicadas
        E1_In[Ação Direta do Usuário no Composer / Menu] --> E1_API[Endpoint Dedicado: /v1/images ou /audio]
        E1_API --> E1_Mat[Materializador de Bytes]
    end

    subgraph Estratégia 2: Geração Nativa Omnimodal no Chat
        E2_In[Pergunta Natural no Chat com Gemini 2.0] --> E2_API[Stream streamGenerateContent]
        E2_API --> E2_Dec[Decodificador de Chunks inlineData]
    end

    subgraph Estratégia 3: Ferramentas do Agente no Agir
        E3_In[Raciocínio Autônomo com Claude / DeepSeek] --> E3_Tool[Tool Call: gerar_imagem]
        E3_Tool --> E3_Exec[Executor da Ferramenta]
    end

    E1_Mat --> Storage[Storage Gerenciado C-3b: getAppDir/artifacts/...]
    E2_Dec --> Storage
    E3_Exec --> Storage
    Storage --> UI[ChatPanel: Renderizadores Passivos C-3b]
```

---

### 1.1. Estratégia 1: APIs Especializadas dos Provedores (Endpoints Dedicados)

* **Definição:** O backend do Agent Window implementa adaptadores específicos para rotas de mídia dos provedores (ex.: OpenAI `POST /v1/images/generations`, `POST /v1/audio/speech`, OpenRouter `POST /api/v1/images`). A chamada é acionada por uma ação deliberada do usuário na interface (ex.: seletor de modo "Gerar Imagem" ou "Gerar Áudio").
* **Vantagens Técnicas:**
  - **Parâmetros Finos:** Suporte nativo a parâmetros avançados específicos de cada mídia (proporção de aspecto `16:9`, qualidade `hd`, estilo `vivid`, vozes específicas de TTS).
  - **Previsibilidade:** O usuário sabe exatamente o que está solicitando, o tempo de resposta esperado e o custo unitário associado.
  - **Isolamento de Erros:** Uma falha na geração de imagem não contamina o histórico de contexto do chat.
* **Limitações e Desvantagens:**
  - **Quebra de Fluidez Conversacional:** Exige que o usuário interrompa o diálogo para acionar um modo ou formulário dedicado.
  - **Não atende a tarefas de agentes:** Um agente autônomo resolvendo um problema não consegue gerar uma imagem por essa via sem uma ferramenta programática.
* **Complexidade:** Média-baixa.

---

### 1.2. Estratégia 2: Geração Multimodal Nativa no Fio do Chat (Stream Omnimodal)

* **Definição:** A rota de conversação existente `/api/chat` passa a aceitar e processar respostas onde o modelo emite partes de texto e partes de mídia (`inlineData` base64 de imagem ou áudio) no mesmo turno de streaming SSE.
* **Vantagens Técnicas:**
  - **Experiência Conversacional Pura:** Máxima integração. O usuário solicita "explique o teorema de Pitágoras com um diagrama ilustrativo" e o modelo responde com o texto explicativo acompanhado da imagem gerada no mesmo fluxo.
  - **Sem passos intermediários:** Dispensa invocação de ferramentas ou preenchimento de formulários.
* **Limitações e Desvantagens:**
  - **Restrição Severa de Modelos:** Em novembro de 2026, **apenas a família Google Gemini 2.0 e endpoints preview da OpenAI (GPT-4o Audio)** suportam essa capacidade nativamente. Claude, DeepSeek, Ollama e a maioria dos modelos abertos são 100% incompatíveis com esse modo.
  - **Não suporta mídias pesadas/lentas:** Impraticável para geração de vídeo, que leva de 1 a 10 minutos de computação e estoura timeouts de conexões HTTP síncronas.
* **Complexidade:** Alta (exige refatorar o parser de streaming da Casa Conversa).

---

### 1.3. Estratégia 3: Geração Guiada por Ferramentas do Agente (Agentic Tool Calling)

* **Definição:** A Casa Agir disponibiliza ferramentas como `gerar_imagem(prompt, estilo)` e `gerar_audio(texto, voz)` em seu catálogo. Quando o modelo (qualquer LLM compatível com tool calling, como Claude 3.5 Sonnet ou DeepSeek) identifica a necessidade de gerar uma mídia, ele emite um `tool_call`. O backend executa a chamada delegando-a a um provedor configurado com capacidade de imagem, grava o artefato e devolve a referência ao agente.
* **Vantagens Técnicas:**
  - **Universalidade:** Funciona com qualquer modelo que entenda chamadas de função/ferramenta, trazendo geração de imagem para Claude e DeepSeek.
  - **Governança e Consentimento:** Integra-se perfeitamente à política de autorização do Agir (`CartaoFerramenta.tsx`), exibindo o prompt e o custo para aprovação humana antes do disparo.
  - **Autonomia:** Agentes de software podem produzir diagramas, mockups e assets de mídia como parte de uma esteira de entrega.
* **Limitações e Desvantagens:**
  - **Sobrecarga de Turnos (Overhead):** Exige um turno de ida e volta adicional no loop (pergunta → tool_call → execução → resposta final), consumindo mais tokens e aumentando o tempo total de resposta.
* **Complexidade:** Média (reaproveita 85% do loop existente da Casa Agir).

---

## 2. Avaliação da Arquitetura Híbrida: Por que Ela Continua Sendo a Melhor Recomendação?

Avaliamos a hipótese de adotar **apenas uma** das estratégias isoladamente:

1. *E se adotássemos apenas a Estratégia 1 (Endpoints Dedicados)?*  
   O Agent Window perderia a capacidade de permitir que agentes (Claude/DeepSeek) produzissem imagens durante o trabalho, e não aproveitaria a fluidez nativa do Gemini 2.0.
2. *E se adotássemos apenas a Estratégia 2 (Stream Omnimodal)?*  
   Deixaríamos Claude, DeepSeek e Ollama 100% impossibilitados de gerar mídias, além de inviabilizar a geração de vídeos (que exigem polling assíncrono).
3. *E se adotássemos apenas a Estratégia 3 (Ferramentas Agir)?*  
   O usuário comum no chat rápido que só quer "ouvir um texto" ou "ver uma imagem no Gemini 2" seria forçado a entrar no modo Agente, sofrendo com latência e consumo de tokens desnecessários.

**Conclusão Justificada:** A **Arquitetura Híbrida em Três Camadas** continua sendo a recomendação técnica mais sólida e equilibrada. Ela não é uma duplicação de sistemas, mas sim **três portas de entrada que convergem para o mesmo motor central de armazenamento e apresentação de artefatos (entregue por C-3b)**.

---

## 3. Fluxos de Dados Ponta a Ponta por Estratégia

### 3.1. Fluxo da Estratégia 1: Geração via Endpoint Dedicado (ex.: DALL-E 3)

```mermaid
sequenceDiagram
    autonumber
    actor U as Usuário
    participant UI as ChatPanel / Composer
    participant B as Backend (Rota de Mídia)
    participant P as Provedor OpenAI (/v1/images/generations)
    participant M as Motor de Materialização
    participant S as Storage Gerenciado (C-3b)

    U->>UI: Solicita imagem com parâmetros (HD, 16:9)
    UI->>B: POST /api/media/image/generate
    B->>P: Requisição HTTP POST com API Key
    P-->>B: Resposta 200 OK com data[0].url temporária (60 min)
    B->>UI: SSE: part_started (partId, modalidade: 'imagem')
    B->>M: Dispara materialização imediata da URL
    M->>M: Validação Anti-SSRF (bloqueio de IPs locais)
    M->>P: Download dos bytes reais da imagem
    M->>S: Salva em getAppDir()/artifacts/<sessao>/<chat>/<artifactId>
    M->>S: Registra no Ledger SQLite (hash SHA-256, bytes)
    M-->>B: Confirmação de materialização concluída
    B->>UI: SSE: artifact_ready (artifactId, sha256, bytes)
    UI->>UI: Renderiza imagem via <img src="/api/artifacts/<artifactId>">
```

---

### 3.2. Fluxo da Estratégia 2: Stream Omnimodal Nativo (ex.: Gemini 2.0 Flash)

```mermaid
sequenceDiagram
    autonumber
    actor U as Usuário
    participant UI as ChatPanel
    participant C as Casa Conversa (conversar.ts)
    participant P as Gemini API (:streamGenerateContent)
    participant S as Storage Gerenciado (C-3b)

    U->>UI: "Crie um fluxograma e explique os passos"
    UI->>C: POST /api/chat (com responseModalities: ["TEXT", "IMAGE"])
    C->>P: Abre conexão SSE de streaming
    P-->>C: Chunk 1: { text: "O fluxograma a seguir demonstra..." }
    C-->>UI: SSE: chunk (texto em tempo real)
    P-->>C: Chunk 2: { inlineData: { mimeType: "image/png", data: "<base64>" } }
    C->>C: Reconhece parte binária inlineData
    C-->>UI: SSE: part_started (partId, modalidade: 'imagem')
    C->>S: Decodifica Base64 e grava bytes no disco gerenciado
    C->>S: Registra no Ledger SQLite (SHA-256)
    C-->>UI: SSE: artifact_ready (artifactId, sha256, bytes)
    P-->>C: Chunk 3: { text: "Conforme ilustrado acima..." }
    C-->>UI: SSE: chunk (continuação do texto)
    P-->>C: Stream encerrado (done)
    C-->>UI: SSE: done
```

---

### 3.3. Fluxo da Estratégia 3: Geração por Ferramenta do Agente (ex.: Claude 3.5 Sonnet)

```mermaid
sequenceDiagram
    autonumber
    actor U as Usuário
    participant UI as ChatPanel (Cartão de Ferramenta)
    participant A as Casa Agir (Loop do Agente)
    participant P as Anthropic API (/messages)
    participant E as Executor da Ferramenta (Backend)
    participant D as Provedor DALL-E / OpenRouter
    participant S as Storage Gerenciado (C-3b)

    U->>UI: "Gere uma ilustração para a tela inicial do app"
    UI->>A: Inicia turno do agente
    A->>P: Envia histórico + ferramentas (incluindo gerar_imagem)
    P-->>A: Resposta com tool_use: gerar_imagem(prompt: "Modern app UI...")
    A->>UI: Exibe CartaoFerramenta com prompt e custo estimado
    U->>UI: Clica em "Permitir"
    UI->>A: Confirma aprovação da ferramenta
    A->>E: Executa ferramenta gerar_imagem
    E->>D: Despacha requisição ao provedor de imagem configurado
    D-->>E: Retorna imagem gerada
    E->>S: Materializa e grava bytes no storage gerenciado
    E-->>A: Retorna tool_result com artifactId e status
    A->>P: Envia tool_result para continuar o diálogo
    P-->>A: Resposta final textual referenciando a imagem
    A-->>UI: Exibe texto final e cartão do artefato pronto
```

---

## 4. Geração Assíncrona de Vídeo e Tarefas Longas (Veo / Sora / Wan)

Ao contrário de imagens e áudio que demoram poucos segundos, a geração de vídeo consome de 60 segundos a 10 minutos.

* **Arquitetura de Polling Assíncrono Desacoplada:**
  1. **Submissão:** O backend inicia a geração via `POST /api/v1/videos` (OpenRouter/OpenAI/Veo) e recebe `jobId` e status `queued`.
  2. **Persistência do Job:** O registro é salvo no Ledger com estado `recebendo` e metadados do job remoto.
  3. **Polling em Segundo Plano com Backoff:**
     - O backend agenda consultas periódicas (`GET /api/v1/videos/{jobId}`) com intervalo crescente (5s → 10s → 15s → 20s até o teto de 30s).
     - Se o status for `in_progress`, emite eventos de progresso ao frontend (`artifact_progress: { percentual: 45 }`).
  4. **Conclusão:** Quando o status for `completed`, o backend efetua o download do arquivo MP4, calcula SHA-256 e emite `artifact_ready`.
  5. **Resiliência a Reinício:** Se o usuário fechar o workbench durante o processo, o job persiste no banco e é retomado na reabertura sem reiniciar a geração.

---

## 5. Entrega de Mídia com HTTP Range Requests (`HTTP 206 Partial Content`)

Para que reprodutores HTML5 (`<audio>` e `<video>`) funcionem adequadamente no navegador (permitindo avançar e retroceder no player sem esperar o download completo do arquivo), a rota de entrega de artefatos **deve implementar suporte obrigatório a Range Requests**:

* **Endpoint:** `GET /api/artifacts/:artifactId`
* **Implementação Técnica:**
  ```ts
  const range = req.headers.range
  if (!range) {
    res.writeHead(200, {
      'Content-Length': totalBytes,
      'Content-Type': mimeDetectado,
      'X-Content-Type-Options': 'nosniff',
    })
    fs.createReadStream(caminhoArquivo).pipe(res)
    return
  }

  const parts = range.replace(/bytes=/, '').split('-')
  const start = parseInt(parts[0], 10)
  const end = parts[1] ? parseInt(parts[1], 10) : totalBytes - 1
  const chunksize = end - start + 1

  res.writeHead(206, {
    'Content-Range': `bytes ${start}-${end}/${totalBytes}`,
    'Accept-Ranges': 'bytes',
    'Content-Length': chunksize,
    'Content-Type': mimeDetectado,
    'X-Content-Type-Options': 'nosniff',
  })
  fs.createReadStream(caminhoArquivo, { start, end }).pipe(res)
  ```
