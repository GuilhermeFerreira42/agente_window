# Investigação Arquitetural da Fatia MM-O — Geração Multimodal
## 04 — Segurança, Isolamento, Limites e Governança de Custos

**Data da Revisão:** 15/11/2026  
**Status:** REVISÃO COMPLEMENTAR CONCLUÍDA — DOCUMENTO TÉCNICO DE REFERÊNCIA  

---

## 1. Segurança e Prevenção de Ataques

A introdução de arquivos gerados por inteligência artificial e o download de mídias a partir de servidores externos criam vetores de ataque específicos que exigem salvaguardas rigorosas no Agent Window.

### 1.1. Prevenção de SSRF na Materialização (Server-Side Request Forgery)

Quando um provedor (ex.: DALL-E 3) retorna uma URL temporária de download, o backend do Agent Window precisa buscar os bytes da imagem. Se a URL retornada for forjada ou manipulada via prompt injection, um atacante poderia forçar o backend local a sondar serviços internos da máquina ou da rede local.

* **Diretrizes e Algoritmo de Validação Anti-SSRF:**
  1. **Protocolo Estrito:** Rejeitar qualquer protocolo diferente de `https:`.
  2. **Bloqueio de Redes Locais e Metadados de Nuvem:**
     - Bloquear `127.0.0.1`, `localhost`, `::1`.
     - Bloquear faixas privadas da RFC 1918: `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`.
     - Bloquear endereço de metadados de instâncias em nuvem: `169.254.169.254`.
     - Bloquear endereços de broadcast e documentação (ex.: `0.0.0.0`, `192.0.2.0/24`).
  3. **Lista Branca de Domínios Confiáveis:**
     - O download só é autorizado se o hostname pertencer à infraestrutura oficial do provedor configurado:
       - OpenAI: `*.blob.core.windows.net`, `*.openai.com`.
       - Google: `*.google.com`, `*.googleapis.com`, `*.googleusercontent.com`.
       - OpenRouter: `*.openrouter.ai`.
  4. **Proteção contra Redirecionamento e DNS Rebinding:**
     - O fetch deve desabilitar redirecionamentos automáticos (`redirect: 'error'` ou inspeção manual de cada salto `Location`).
     - A resolução DNS deve ser validada no momento da conexão para evitar ataques de DNS Rebinding.

---

### 1.2. Prevenção de XSS e Execução Maliciosa na Interface

Arquivos gerados podem conter código malicioso inserido direta ou indiretamente pela IA:

1. **Ameaça do SVG:**
   - SVGs são arquivos XML que admitem código JavaScript executável (`<script>`, `onload`, `onclick`). Se renderizados via `innerHTML` ou `dangerouslySetInnerHTML`, executam com os privilégios da origem do workbench.
   - **Regra Rígida de Renderização:** Todo SVG deve ser renderizado **estritamente através de tags `<img src="..." />`**. Navegadores modernos impõem uma barreira rígida: scripts embutidos em imagens `<img>` são **completamente ignorados e não executam**.
2. **Artefatos HTML e Aplicações Web:**
   - Documentos HTML gerados (ex.: relatórios interativos) devem ser renderizados exclusivamente em `<iframe>` com atributo sandbox restritivo:
     ```html
     <iframe
       sandbox="allow-scripts allow-forms"
       csp="default-src 'self' data: blob:;"
       src="/api/artifacts/:id/view"
     />
     ```
   - **Proibição Absoluta:** **Nunca** adicionar `allow-same-origin`. O iframe opera em uma origem nula/opaca, impedindo acesso a cookies, localStorage ou APIs do Agent Window.
3. **Arquivos Executáveis:**
   - O Agent Window **nunca** executa automaticamente arquivos binários (`.exe`, `.dll`) ou scripts de shell (`.bat`, `.cmd`, `.ps1`, `.sh`, `.vbs`) recebidos do modelo.
   - A interface disponibiliza apenas as opções passivas "Salvar Arquivo" ou "Abrir na Pasta", com alerta visual explícito ao usuário.

---

### 1.3. Isolamento Físico e Lógico entre Sessões e Projetos

* **Diretório Canônico e Identificadores Opacos:**
  - Todo artefato gerenciado é salvo em:
    `getAppDir()/artifacts/<sessionId>/<chatId>/<artifactId>/<nomeSaneado>`
  - O diretório físico utiliza **UUIDs gerados pelo servidor**, tornando impossível o ataque por **Path Traversal (`../`)**.
* **Fronteira com o Modo Chat (C-1):**
  - No Chat Mode (raiz nula, da fatia C-1), os artefatos ficam restritos a `getAppDir()/artifacts/...`. O chat não tem acesso ao workspace do usuário.
  - No Workspace Mode, se o usuário clicar em "Salvar no Projeto", o sistema copia os bytes para `workspaceRoot/uploads` ou para a pasta indicada, convertendo o artefato em dado do projeto.

---

## 2. Limites Técnicos, Cotas de Recursos e Timeouts

Para proteger a integridade do sistema operacional, rede e memória:

| Parâmetro | Limite Proposto | Justificativa Técnica |
|---|---|---|
| **Tamanho Máximo por Imagem** | 25 MiB | Imagens PNG/JPEG em altíssima resolução (1792×1024) ocupam entre 2 e 6 MiB. 25 MiB oferece margem com folga. |
| **Tamanho Máximo por Áudio** | 50 MiB | Em MP3 (128 kbps), 50 MiB correspondem a aproximadamente 50 minutos de fala sintetizada. |
| **Tamanho Máximo por Vídeo** | 250 MiB | Vídeos curtos de 5 a 15 segundos gerados por Veo ou Sora ocupam entre 15 e 80 MiB. |
| **Reserva Mínima de Disco Livre** | 1.024 MiB (1 GiB) | O backend verifica a partição antes de aceitar downloads volumosos; se houver menos de 1 GiB livre, a geração é recusada honestamente com erro de quota. |
| **Gerações Concorrentes por Sessão** | 2 em voo | Previne esgotamento de conexões, buffer de memória e rate limits (HTTP 429) no provedor. |
| **Timeout de Imagem e Áudio** | 60 segundos | Limite para início e conclusão de requisições de imagem e TTS síncronos. |
| **Timeout de Polling de Vídeo** | 10 minutos | Tarefas assíncronas de vídeo podem demorar; polling desiste com erro amigável após 10 min. |

---

## 3. Cancelamento e Ciclo de Vida dos Arquivos

### 3.1. Cancelamento pelo Usuário (Botão "Parar")
* Ao acionar o botão "Parar" durante uma geração ou download:
  1. O `AbortController` local encerra a conexão HTTP em andamento.
  2. O arquivo temporário incompleto em disco é imediatamente apagado pelo backend.
  3. O estado do artefato no banco de dados é atualizado para `cancelado`.
  4. O sistema não deixa arquivos zumbis ou corrompidos ocupando disco.

### 3.2. Retenção e Coleta de Lixo (Garbage Collection)
* **Arquivamento de Sessão:** Sessões arquivadas conservam integralmente seus artefatos gerenciados para consulta futura.
* **Exclusão de Conversa:**
  - A exclusão de uma conversa dispara a limpeza automática dos artefatos gerenciados exclusivos daquele chat em disco e no SQLite.
  - Arquivos que o usuário salvou explicitamente no projeto ("Salvar no Projeto") ou em pastas do workspace **não são apagados**, pois são dados do projeto do usuário.

---

## 4. Governança de Custos e Tarifação por Unidade

A geração de mídias introduz modelos de faturamento completamente distintos do texto por token:

| Modelo / Serviço | Métrica de Cobrança | Custo Estimado (Nov/2026) |
|---|---|---|
| **OpenAI DALL-E 3 (Standard 1024×1024)** | Por imagem | ~$0.040 / imagem |
| **OpenAI DALL-E 3 (HD 1792×1024)** | Por imagem | ~$0.120 / imagem |
| **OpenAI TTS (Standard)** | Por 1.000 caracteres | ~$0.015 / 1.000 chars |
| **OpenAI TTS (HD)** | Por 1.000 caracteres | ~$0.030 / 1.000 chars |
| **OpenRouter (Modelos FLUX / Midjourney)** | Por imagem | ~$0.010 a $0.050 / imagem |
| **Geração de Vídeo (Veo / Sora / Wan)** | Por segundo de vídeo gerado | ~$0.100 a $0.500+ / segundo |

### Salvaguardas de Transparência Financeira:
1. **Transparência Preventiva no Composer:** Ao selecionar um modelo de geração de imagem ou vídeo no seletor de modelos, a interface deve exibir um indicador discreto com o custo estimado por geração.
2. **Cartão de Confirmação Obrigatório no Modo Agente:**
   - Quando um agente na Casa Agir decidir invocar `gerar_imagem` ou `gerar_video`, o sistema **obrigatoriamente suspende a execução e emite um `CartaoFerramenta.tsx`**.
   - O cartão detalha o prompt exato, a resolução e o custo previsto, exigindo o clique do usuário em "Permitir" antes de debitar do provedor.
