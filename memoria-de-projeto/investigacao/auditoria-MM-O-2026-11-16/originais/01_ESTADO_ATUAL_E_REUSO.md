# Investigação Arquitetural da Fatia MM-O — Geração Multimodal
## 01 — Estado Atual do Agent Window, Fronteiras entre Fatias e Reuso

**Data da Revisão:** 15/11/2026  
**Status:** REVISÃO COMPLEMENTAR CONCLUÍDA — DOCUMENTO TÉCNICO DE REFERÊNCIA  
**Base do produto auditada:** `agente_window/platform/apps/workbench-v2/src`  

---

## 1. Princípios e Regras Duras do Projeto

Toda e qualquer solução de geração multimodal no Agent Window deve se conformar rigorosamente aos princípios arquiteturais consolidados:

1. **Monolito Modular e Regra dos Bairros (D68, D69, D76):**
   - **Bairro 1:** Workbench sem IA (`components/`, `modules/explorer-search/`, layout, abas). Funciona 100% como editor sem qualquer provedor de IA ligado.
   - **Bairro 2:** Inteligência (Casas: `conversa`, `provedores`, `agir`, `config`, `personalizacoes`).
   - **Bairro 3:** Ponte (Compositor, rotas HTTP/SSE, streaming).
   - **Bairro 4:** Agent Host / Persistência de Sessões.
   - **Bairro não importa Bairro:** A comunicação inter-bairros ocorre estritamente por contratos exportados ou injeção pela prefeitura. Casa não acessa internos de outra Casa (apenas `contract.ts` / barrel).
2. **Segurança de Credenciais (SPEC §3 / D83):**
   - Chaves de API nunca transitam para o navegador. O cliente web fala exclusivamente com rotas locais (`/api/...`).
3. **Erros Honestos (SPEC §7):**
   - Proibido "erro genérico" ou mascaramento de falhas do provedor. As categorias de erro são estritas e informam a causa real (`chave`, `endereco`, `tempo`, `limite`, `http`, `resposta`, `model_disabled`, `selection_unavailable`).
4. **Descoberta Não-Presuntiva de Capacidades (D198):**
   - É terminantemente vedado deduzir capacidades de um modelo por seu nome ou apelido comercial. A descoberta deve basear-se em metadados de API verificáveis, catálogo estático versionado ou configuração manual vinculada.
5. **Direção Universal G2 (`H_SPEC_MULTIMODAL_E_CAPACIDADES.md`):**
   - Qualquer formato de arquivo pode ser armazenado no Agent Window como bytes inertes, sem whitelist arbitrária de extensões.
   - A transmissão e interpretação dependem estritamente das capacidades efetivas comprovadas do alvo e do codec implementado.

---

## 2. Auditoria dos Componentes Existentes no Código

### 2.1. Casa Conversa (`bairros/2-inteligencia/casas/conversa`)

* **Fato observado no contrato (`contract.ts`):**
  - O contrato suporta 4 protocolos: `'openai-chat' | 'anthropic' | 'gemini' | 'ollama'`.
  - A interface de mensagem é estritamente textual:
    ```ts
    export interface MensagemChat {
      role: 'user' | 'assistant'
      content: string
    }
    ```
  - Os eventos SSE do stream (`EventoChat`) cobrem apenas texto e telemetria:
    ```ts
    export type EventoChat =
      | { type: 'chunk'; text: string }
      | { type: 'context_usage'; medicao: MedicaoContexto }
      | { type: 'done'; model?: string }
      | { type: 'error'; code: CategoriaErro; message: string }
    ```
* **Fato observado na montagem de requisição (`server/requisicao.ts`):**
  - Todas as chamadas forçam `stream: true` e miram exclusivamente nos endpoints de chat completions: `/chat/completions` (OpenAI), `/messages` (Anthropic), `:streamGenerateContent?alt=sse` (Gemini) e `/api/chat` (Ollama).
  - No Gemini, `conteudoGemini` projeta `parts: [{ text: mensagem.content }]`.
  - Não existem rotas de mídia especializada (ex.: `/images/generations`, `/audio/speech`, `/videos`), nem envio de parâmetros como `responseModalities`.
* **Fato observado no parser de stream (`server/conversar.ts`):**
  - A função `extrairTexto(protocolo, corpo)` extrai exclusivamente texto: `choices[0].delta.content`, `delta.text`, `candidates[0].content.parts[].text` ou `message.content`.
  - Se um provedor retornar partes binárias (ex.: `inlineData` com imagem PNG ou áudio PCM no Gemini, ou `delta.audio` na OpenAI), `extrairTexto` retorna string vazia ou lança `ErroChat('resposta')`.

---

### 2.2. Casa Provedores (`bairros/2-inteligencia/casas/provedores`)

* **Fato observado no contrato (`contract.ts` e `domain/capacidadeContexto.ts`):**
  - Define `Descritor`, `ProvedorConfig` e `ItemCatalogoModelo`.
  - A descoberta implementada (D198 / DEBT-25) gerencia exclusivamente **tamanho de contexto (tokens)**: `limites: { total, entrada, saida }`.
  - Não existe no contrato atual qualquer representação de **modalidades de saída** (`imagem`, `audio`, `video`, `arquivo`) suportadas por um modelo.

---

### 2.3. Casa Agir (`bairros/2-inteligencia/casas/agir`)

* **Fato observado no contrato e catálogo (`contract.ts`, `server/ferramentas.ts`):**
  - O catálogo possui 8 ferramentas nativas: `ler`, `listar`, `buscar`, `criar`, `escrever`, `excluir`, `executar`, `historico`.
  - A geração de arquivos atual limita-se a arquivos de texto via `criar` e `escrever`, exigindo `conteudo: string`.
  - A execução de comandos shell (`executar`) é one-shot e monitorada pelo backend, mas seus outputs não são registrados como artefatos estruturados.
  - Não há ferramentas no catálogo para geração de mídias (ex.: `gerar_imagem`, `gerar_audio`).

---

### 2.4. Persistência de Sessões e UI (`src/server`, `src/components`)

* **Fato observado em `src/types.ts`:**
  - `ChatMessage` possui `content: string` e `attachments?: Attachment[]`.
  - `Attachment` é puramente uma etiqueta de chip visual: `{ id: string, name: string, kind: 'workspace' | 'local' }`, sem metadados binários, sem hash SHA-256 e sem vínculo com arquivos gerenciados em disco.
* **Fato observado na UI (`ChatPanel.tsx` e `ImagePreview.tsx`):**
  - `ChatPanel` renderiza texto com `ReactMarkdown` e `remarkGfm`. Não possui componentes `<audio>` ou `<video>` nem visualizador passivo de artefatos de imagem nas mensagens.
  - `ImagePreview.tsx` é a **única superfície do workbench** autorizada pelo contrato P7.3 (`src/__tests__/iconLabels.test.ts`) a utilizar tags `<img>` legítimas para renderizar conteúdo real via Base64 data URL (`data:${mime};base64,...`).

---

## 3. Análise das Dependências e Fronteiras Entre Fatias

Para manter uma arquitetura estritamente modular e **evitar duplicação de componentes**, a relação entre as fatias multimodais deve ser formalmente delimitada com base no plano canônico (`F_PLANEJAMENTO_E_DEPENDENCIAS.md` e `H_SPEC_MULTIMODAL_E_CAPACIDADES.md`):

```mermaid
flowchart TD
    subgraph Fundações do Monolito
        C1[C-1: Chat e Workspace Imutáveis<br><i>Isola raiz nula do Chat e previne vazamento de fs</i>]
        MM0[MM-0: Contratos e Partes Neutras<br><i>Tipos: ParteMensagem, Artefato, PerfilMultimodal</i>]
    end

    subgraph Armazenamento e Apresentação Base
        C3A[C-3a: Storage Universal de Entrada<br><i>Uploads em workspaceRoot/uploads e Chat privado, quotas</i>]
        C3B[C-3b: Storage de Saída e Apresentação Base<br><i>Pasta getAppDir/artifacts/..., players áudio/vídeo, visualizador imagem, ações Abrir/Salvar</i>]
    end

    subgraph Especializações por Provedor
        MMI[MM-I: Adaptadores de Entrada Nativa<br><i>Visão, PDFs, áudio de entrada nos provedores</i>]
        MMO[MM-O: Adaptadores de Geração Multimodal<br><i>Geração de imagens, áudio TTS, vídeo, ferramentas Agir</i>]
    end

    C1 --> MM0
    MM0 --> C3A
    C3A --> C3B
    C3B --> MMI
    C3B --> MMO
```

### 3.1. O que pertence a cada fatia (Fronteiras Invioláveis)

1. **MM-0 (Contratos Neutros de Domínio):**
   - **Responsabilidade:** Definir as estruturas de dados compartilhadas no domínio comum: `ParteMensagem`, `Artefato`, `Modalidade`, `PerfilMultimodal` e `EvidenciaCapacidade`.
   - **O que NÃO faz:** Não toca em rede, não cria tabelas no SQLite, não chama provedores.
2. **C-3a (Armazenamento Universal de Entrada):**
   - **Responsabilidade:** Armazenamento em disco de arquivos recebidos via upload do usuário, diferenciando `workspaceRoot/uploads` (Workspace Mode) e `getAppDir()/uploads/chats/...` (Chat Mode). Valida limites de disco e streaming de entrada.
   - **O que NÃO faz:** Não interpreta conteúdo de arquivos, não executa decodificadores de IA, não gera mídias.
3. **C-3b (Storage de Saída e Apresentação Base):**
   - **Responsabilidade:** 
     - Define o diretório canônico de saídas gerenciadas: `getAppDir()/artifacts/<sessionId>/<chatId>/<artifactId>/...`.
     - Implementa o **Ledger de Artefatos no SQLite** e a rota local de entrega HTTP com suporte a Range (`/api/artifacts/:id`).
     - Constrói os **componentes de apresentação neutra no frontend**: player passivo de áudio `<audio controls>`, player de vídeo `<video controls>`, visualizador seguro de imagens e cartão de arquivo com ações Abrir/Salvar.
     - Implementa a política de ciclo de vida (excluir chat limpa saídas exclusivas daquele chat).
   - **O que NÃO faz:** Não implementa adaptadores de provedores específicos de imagem/áudio/vídeo.
4. **MM-O (Geração Multimodal por Provedor — Escopo Desta Investigação):**
   - **Responsabilidade:** 
     - Desenvolver os **adaptadores de chamada aos provedores** para geração de mídias (OpenAI DALL-E, OpenAI TTS, Gemini 2.0 `responseModalities`, OpenRouter, NVIDIA, Veo/Sora).
     - Implementar o **Motor de Materialização de Saída** (download de URLs remotas com anti-SSRF, decodificação de streams binários e gravação direta nos caminhos gerenciados entregues por C-3b).
     - Criar as **ferramentas de geração na Casa Agir** (`gerar_imagem`, `gerar_audio`) para modelos baseados em texto/código (Claude, DeepSeek).
     - Coordenar jobs assíncronos de longa duração (vídeo).
   - **O que NÃO faz:** Não reinventa o Ledger de persistência nem cria um segundo visualizador de arquivos (consome a infraestrutura entregue por C-3b).

> **Alerta Arquitetural contra Duplicação:** A investigação anterior propunha que a microfatia `MM-O.1` criasse do zero o Ledger SQLite e a rota de entrega de artefatos. Isso geraria sobreposição direta com C-3b. A relação correta é: **C-3b entrega o ledger e o endpoint de servir bytes; MM-O entrega os adaptadores de provedor e o pipeline de materialização que alimenta esse ledger.** Caso MM-O seja iniciada antes de C-3b, o subconjunto de persistência deverá ser formalmente antecipado sob o contrato de C-3b, nunca como um mecanismo paralelo.

---

## 4. Inventário de Oportunidades de Reuso no Repositório

Para preservar a arquitetura Monolito Modular e aplicar o princípio LEGO:

| Componente Existente | Onde reside no código | Oportunidade de Reuso na MM-O |
|---|---|---|
| **`cabecalhosBase()`** | `conversa/server/requisicao.ts` | Injeção uniforme de chaves de autenticação (`Bearer`, `x-api-key`, `x-goog-api-key`) para rotas dedicadas de imagem (`/images/generations`) e áudio (`/audio/speech`). |
| **`criarFramer()`** | `conversa/server/streaming.ts` | Processamento robusto de chunks em conexões SSE, reutilizável para streams de eventos multimodais. |
| **`criarSinalConversa()`** | `conversa/server/conversar.ts` | Gestão de timeouts duplos (primeiro byte e total), evitando travamento de processos em gerações lentas. |
| **`discos.ts` e `fsSeguro.ts`** | `agir/server/` | Funções de canonização de caminho e prevenção contra Path Traversal (`..`), fundamentais para isolar diretórios de artefatos. |
| **`CartaoFerramenta.tsx`** | `src/components/CartaoFerramenta.tsx` | Apresentação e captura de aprovação humana no frontend para chamadas de ferramentas de alto custo (ex.: geração de imagens no Agir). |
| **`ImagePreview.tsx`** | `src/components/ImagePreview.tsx` | Lógica de renderização de imagens binárias reais sem Monaco editor, respeitando a exceção documental de P7.3 para conteúdo. |
