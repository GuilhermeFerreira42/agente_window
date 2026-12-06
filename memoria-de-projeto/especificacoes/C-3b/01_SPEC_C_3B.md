# SPEC C-3b — apresentação e respostas multimodais persistentes

## 1. Problema e escopo

A C-3a guarda arquivos de qualquer formato e apresenta chips com download. O contrato MM-0 já define partes ordenadas e artefatos, mas a UI e a persistência de mensagens ainda operam sobretudo em `content` + `attachments`; a rota atual entrega download como octet-stream. A C-3b ativa **apresentação passiva**, partes persistidas e a porta de publicação de artefatos de saída. Não afirma que uma API de IA já envia/entende mídia.

**Entregas obrigatórias:** R01–R12 abaixo. **Fora:** codecs de provedores, OCR/ASR, transcodificação, conversão de PDF, geração por IA, filas de jobs de modelos, busca remota de URLs, envio de anexos ao modelo, execução/extração de arquivos, U-1, Autopilot, permissões assistidas e refatoração geral do App. Formato não exibível continua armazenável e baixável; whitelist de preview não vira whitelist de upload.

## 2. Comportamento funcional

| Requisito | Comportamento testável |
| --- | --- |
| R01 — legado e ordem | Ler mensagens textuais e chips C-3a sem reescrever o histórico. Envelope MM-0 opcional com ID original; texto/artefatos na ordem das partes, sem duplicar anexos que já estejam representados. Cards de ferramentas continuam no canal existente. |
| R02 — imagens | PNG/JPEG/GIF/WebP comprovados podem aparecer com miniatura contida na coluna; Abrir amplia num diálogo acessível da aplicação. Sem distorção, autofocus indevido, execução ou carregamento remoto. Falha/corrupção vira fallback visível com download quando o arquivo ainda estiver válido. |
| R03 — áudio | Player nativo com play/pause, duração e busca quando o formato do navegador for compatível; não iniciar automaticamente. WAV PCM é fixture obrigatória; outros formatos usam a capacidade real do navegador, sem promessa universal por extensão. |
| R04 — vídeo | Player nativo com controls/playsInline, tamanho contido e sem autoplay. Fixture WebM VP8/Opus ou VP8 sem áudio válida é obrigatória para o gate Chromium; suporte de outros containers/codecs é condicional e falha não impede download. Testar reprodução real e mudança de posição. |
| R05 — arquivos e estados honestos | Todo card mostra nome e tamanho conhecido, estado e ações pertinentes. PDF/Office/ZIP/EXE/HTML/SVG/XML/desconhecido ficam como arquivo com download; não construir visualizador ativo. Legado sem bytes não ganha botão falso. Ausente/divergente/cancelado não vira sucesso nem derruba a conversa. |
| R06 — leitura de mídia | Rota escopada de visualização/stream com MIME de preview validado, ranges e HEAD, usando o mesmo resolver de ownership/contenção/integridade. Download legado continua operante. Não baixar o vídeo inteiro em Blob para iniciar reprodução. |
| R07 — partes persistidas | Validar e publicar envelope MM-0 por meio do protocolo P-A/P-B existente. Mensagem final só de artefatos é válida; texto vazio sozinho continua sem inventar conteúdo. Parte desconhecida de leitura tem fallback preservado; escrita inválida falha sem descartar dados silenciosamente. |
| R08 — saídas gerenciadas | Porta **interna de servidor** para bytes/stream de produtor confiável, associada a sessão/chat/run/mensagem/parte/geração. Armazenar em área privada gerenciada de artefatos inclusive no modo Pasta; reutilizar ledger, quotas, writer/journal e limpeza C-3a. Não criar API pública que aceite paths/URLs ou identidade de run alegada pelo browser. |
| R09 — falha, replay e cancelamento | Admitir identidade de tentativa antes de escrever; mesmo replay devolve o mesmo artefato/mapa, outro payload com mesma identidade conflita. Pronto exige bytes/hash e ledger durável. Falha entre publicar bytes e mensagem fica retomável; não recopia nem anuncia conclusão fictícia. Cancelamento/exclusão impedem publicação tardia da geração antiga. |
| R10 — reabertura e lifecycle | F5/reinício recuperam partes e artefatos prontos sem precisar do provedor ligado. Arquivar preserva. Excluir limpa só gerenciados exclusivos e privados do dono, pela porta de limpeza/Lixeira existente; cópia explícita do usuário no projeto permanece. Falha de limpeza é registrada e retomável. Recuperação de conversa remapeia também os IDs referidos nas partes. |
| R11 — Abrir/Salvar | Abrir = visualização interna para imagens; áudio/vídeo reproduzem no card e podem ampliar em superfície acessível. Arquivo sem preview informa motivo e oferece Baixar. Salvar/Baixar usa o download do browser com nome original, sem prometer o diretório Downloads específico ou criar diálogo nativo de path. No projeto, a cópia explícita C-3a continua opt-in e preserva nome/sufixo. |
| R12 — arquitetura e compatibilidade | Componentes/hook/serviço próprios, domínio puro e uma porta de armazenamento; App somente wiring. Tema claro/escuro, 800×600, teclado/foco, IME/ditado/composer, texto e ferramentas continuam funcionais. Sem framework, transcoder ou novo serviço externo. |

## 3. Apresentação mínima e capacidades

A [referência visual](08_REFERENCIA_VISUAL.html) ilustra hierarquia e estados, não autoriza redesenhar o chassi. Cards discretos com tokens do tema, largura até a coluna, nome legível/ellipsis com nome completo acessível. Miniatura só depois de resolvido artefato pronto do dono; carregamento preguiçoso ao aproximar da área visível ou por ação explícita. Áudio/vídeo com `preload=metadata` ou `none`, sem carregar conteúdo de todas as mensagens ao abrir histórico extenso. Troca de conversa pausa players e libera URLs/recursos transitórios.

MIME declarado pelo upload ou sufixo não é prova suficiente. Classificação limitada de bytes identifica apenas formatos de preview permitidos. Um cabeçalho válido não garante codec decodificável: tratar erro de decode e `canPlayType` conservadoramente. Não executar SVG/HTML em iframe/object/embed e não usar `dangerouslySetInnerHTML`. Sem leitura sem limites para sniffing, extração de texto ou dimensões gigantes decodificadas no servidor; não adicionar pipeline de thumbnails/transcode. Política local de preview/stream documentada com limites justificados e fallback, independente da política universal de armazenamento.

## 4. Base reaproveitada, segurança proporcional e término

Reaproveitar o cadastro e writer C-3a, MM-0, fila do dono, JSONL/SQLite, validateLocalRequest, UI e hooks. Só adaptar onde a apresentação/artefato gerenciado exigir; consolidar invariantes uma vez, sem duplicar stores/rotas de autoridade. As proteções listadas impedem bugs concretos já revisados na C-3a; não abrir um projeto de hardening geral.

Concluída tecnicamente somente com T01–T32 e E01–E12 provados (matriz), regressão nominal contra a mesma base/ambiente, build/tipos/lint, screenshots reais e checklist de adversariais. Zero testes coletados, suíte faltante, skip de cenário obrigatório ou retry escondendo falha não são verde. Homologação humana é separada. A ausência de Windows no Debian deve ser declarada e acompanhada de comando portátil e resultado esperado, nunca substituída por números Linux.
