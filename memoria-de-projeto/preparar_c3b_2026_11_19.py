from pathlib import Path
import hashlib, json, subprocess, shutil, zipfile, re

base = Path('C:/Users/Usuario/Desktop/arena')
repo = base/'agente_window'
mem = base/'memoria-de-projeto'
out = mem/'especificacoes/C-3b'
out.mkdir(parents=True,exist_ok=True)
def put(name,text): (out/name).write_text(text.strip()+'\n',encoding='utf-8')
def js(name,value): put(name,json.dumps(value,ensure_ascii=False,indent=2))
head=subprocess.check_output(['git','rev-parse','HEAD'],cwd=repo,text=True).strip()
assert head.startswith('069dc3f')
assert not subprocess.check_output(['git','status','--porcelain'],cwd=repo,text=True).strip()
app=repo/'platform/apps/workbench-v2'

put('00_LEIA_PRIMEIRO.md', '''# C-3b — pacote de especificação para a Arena

Preparado em **19/11/2026**, base de código/documentos **069dc3f**. O proprietário autorizou preparar este pacote; **não implementamos a fatia nem executamos seus testes futuros**. Uma autorização de implementação deve acompanhar a entrega à Arena. Este pacote é externo ao repositório e não cria décimo documento canônico.

## Resultado esperado

Ver imagens e reproduzir áudio/vídeo compatíveis na própria conversa; abrir visualização e baixar/salvar os arquivos. Mensagens ordenadas de texto+artefatos e respostas somente com artefatos devem persistir e reabrir offline. Preparar e exercitar a porta interna para saídas gerenciadas futuras, **sem conectar geração a provedores**. A C-3a homologada continua guardando/download/cópia de uploads; a C-3b reutiliza sua infraestrutura, sem segundo store.

## Ordem de leitura

1. No checkout: `AGENTS.md`, canônicos `01 → 02 → 03`, D140/nota de roadmap em `05`; fronteiras em `04`, sequência vigente no topo de `06`, aceites em `08`, ambiente em `09`. Histórico não é norma atual. A C-3a está homologada.
2. [SPEC](01_SPEC_C_3B.md) e [contratos](02_CONTRATOS_E_ESTADOS.md).
3. [mapa do código](03_MAPA_E_EVIDENCIAS.md), [matriz de aceite](04_MATRIZ_DE_ACEITE.md) e [referência visual](08_REFERENCIA_VISUAL.html).
4. [validação Debian/Windows](05_VALIDACAO_DEBIAN_WINDOWS.md), [execução/autorrevisão](06_EXECUCAO_E_AUTORREVISAO.md), [roteiro/entrega](07_ROTEIRO_E_ENTREGA.md) e [fontes](REFERENCIAS.md).
5. `PLANO_DE_VALIDACAO.json`, `VALIDAR_C3B.mjs`, wrappers `.sh`/`.ps1`, `VALIDAR_E2E_C3B.mjs` e `VERIFICAR_PACOTE.mjs`.

Código e nomes de arquivos **existentes** foram inspecionados; nomes de componentes/portas **novos** são propostas de responsabilidade, adaptáveis com justificativa antes da implementação. Não redesenhar a landing, a lateral ou o modal de Configurações. Não ampliar responsabilidades no App, alterar o runtime canônico ou executar inicializações de frameworks.

## Porta de entrada e ponto de parada

O pacote inteiro é a unidade de transferência. Execute primeiro o verificador de integridade. Registre HEAD real, desvios da base e baseline no seu ambiente. Se faltarem dependências, use os inicializadores existentes e o lockfile; não transporte node_modules nem credenciais.

Quando autorizado, implemente **somente C-3b**, reproduza falhas, corrija os defeitos encontrados no escopo, valide em navegador real no Debian e prepare o gate Windows. Não declarar visualização provada só por existir uma tag `<video>` ou um teste com o ID correto. Pare com entrega concreta para homologação humana. **Sem merge, sem U-1/MM-I/MM-O/E1–E6 e sem alterar 08 por conta própria.** Publicação depende da autorização vigente do proprietário para a branch de trabalho.
''')

put('01_SPEC_C_3B.md', '''# SPEC C-3b — apresentação e respostas multimodais persistentes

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
''')

put('02_CONTRATOS_E_ESTADOS.md', '''# Contratos e estados da C-3b

## 1. Mensagem e compatibilidade

Proposta concreta aditiva: `ChatMessage.multimodal?: EnvelopeMensagemMultimodal` (reutilizar o tipo exportado por MM-0). `multimodal.messageId === ChatMessage.id`; IDs opacos são preservados. Nenhum segundo tipo de parte/envelope.

- Quando presente e válido, `multimodal.partes` é a ordem canônica de apresentação. `content` permanece a projeção textual para consumidores legados, não outra fonte independente. O servidor valida igualdade com a projeção MM-0 na escrita (ou deriva explicitamente na fronteira), sem inventar captions.
- Sem envelope: texto/chips atuais continuam iguais, por adapter de leitura, sem gravar migração em massa. Para mensagens novas, anexos já citados nas partes não são renderizados de novo fora delas; anexos antigos não citados mantêm o fallback de compatibilidade, com teste misto.
- Envelope final precisa de ao menos texto não vazio ou artefato pronto legitimamente publicado. Mensagem somente com artefatos não exige texto de placeholder. `running`/parcial/cancelado continuam estados de execução, não conteúdo final falsificado.
- Validação `unknown` e whitelist de DTO em toda fronteira de sessão/backup/JSONL: `validarMensagemMultimodal`, mesmo ID, partId único, proprietário de cada artifactId e claims reconstituídos do ledger. Leitura de versão desconhecida preserva o original e mostra diagnóstico; não aceitar formato de escrita desconhecido silenciosamente.
- Transporte/recuperação/hidratação devem preservar envelope: publicação e replay, seleção de chat, gravação local de recuperação e remapeamento C-3a. Nunca colocar bytes/base64/URL temporária/path/token em snapshot/localStorage/JSONL. Parte multimodal não vira ferramenta ou instrução.
- Históricos enviados à IA continuam textuais conforme o contrato atual. Visualização no browser não remove `excluido-sem-codec`, não chama modelo e não modifica capacidade MM-0.

## 2. Porta de artefatos: uma autoridade

DTO público de apresentação complementa o handle C-3a, sem autoridade física:

```ts
type ApresentacaoArtefato = {
  artifactId: string
  name: string
  bytes?: number
  modalidade: 'imagem' | 'audio' | 'video' | 'arquivo'
  estado: 'pronto' | 'ausente' | 'indisponivel'
  preview: { tipo: 'imagem' | 'audio' | 'video'; mime: string }
    | { tipo: 'nenhum'; motivo: string }
}
```

É projeção efêmera da UI/API, não novo ledger ou substituto de `ArtefatoMultimodal`. Derivar tipo/MIME dos bytes válidos e da política, não aceitar claims do browser. Compatibilidade de decode do navegador é uma segunda decisão da UI. URL de acesso é construída pelo cliente HTTP a partir de IDs escopados; o DTO não recebe URL de terceiros. Nome é label, não destino.

## 3. Rota de mídia proposta e download

Adicionar no namespace existente:

`GET|HEAD /api/sessions/:sid/chats/:cid/attachments/:artifactId/media`

Identidade/escopo, tombstone, integridade e contenção iguais aos de metadata/download. `HEAD` faz as mesmas autorizações e descreve bytes sem corpo. Rota só serve previews passivos permitidos; formato fora da política recebe `415 preview_unsupported` com download independente preservado. Ausente `410`, dono errado `404` (ou recusa equivalente já padronizada), referência alterada `409`. Usar códigos existentes quando já correspondentes; não reclassificar ausência como formato incompatível. A rota não aceita path, URL, raiz ou MIME de autoridade em query.

HTTP: sem Range → 200; Range único válido (`bytes=0-9`, aberto e sufixo) → 206, Content-Range/Content-Length exatos; intervalo insatisfatível → 416 com `Content-Range: bytes */N`. Multi-range não é obrigatório: pode ignorar o campo e devolver 200 integral conforme HTTP; não anunciar suporte multipart inexistente. Sintaxe malformada pode ser ignorada com 200 (documentar e testar). Nenhuma conversão inteira em Buffer/Blob para streaming; `createReadStream` com limites/backpressure, cancelamento do cliente fecha stream/FD. Zero bytes trata range honestamente. `HEAD` não envia corpo mesmo sob Range; escolher 200 com headers integrais, sem simular 206 de corpo ausente.

`Content-Type` = MIME passivo detectado, `X-Content-Type-Options: nosniff`, `Cache-Control: private, no-store`, `Accept-Ranges: bytes`; disposição inline só na mídia passiva. Download legado continua attachment/octect-stream com nome saneado. Reaplicar fronteira local em HEAD/GET/206/416; provar também os pedidos que elementos nativos do browser geram, cuja metadata de fetch pode diferir de XHR. Não relaxar validação global só para fazer `<video>` funcionar.

Integridade da referência continua obrigatória antes de servir; não medir apenas a fatia solicitada sob hash integral antigo. Não introduzir cache que sirva alteração externa como se fosse o artefato original. Pode haver custo de hash por request na primeira versão: medir e registrar, sem nova infraestrutura de cache. Se fizer reuso de descritor validado, fechar sempre e não reduzir a verificação já entregue na C-3a.

## 4. Saídas gerenciadas sem provedor nativo

Porta interna de servidor proposta `publicarArtefatoGerenciado(contextoServidor, identidade, stream, metadataLimitada)`. Contexto vem do run/dono validado e registra geração vigente; o cliente não escolhe owner/run liberamente. Identidade durável inclui dono+run+generation+messageId+partId+tentativa. Mesmo replay/mismos bytes devolve mesmo recibo; conflito de bytes preserva o anterior e responde erro explícito. Concorrência e reinício são parte do contrato.

Raiz proposta: `getAppDir()/artifacts/<sid>/<cid>/<artifactId>/<nomeSeguro>`, inclusive em Pasta. Reutilizar funções writer/claims/quota/journal e ledger do armazenamento existente, extraindo raiz/papel como política pequena quando necessário. A diferença de raiz exige adaptar resolver/cleanup/recovery de forma central; não tratar `gerado-gerenciado` como `uploads/` por coincidência. Migrações somente aditivas e campos de origem/run/geração mínimos para comprovar ownership/cancelamento. Não há exigência de tabela/worker/serviço novo.

Estados: admitido → recebendo → preparado → pronto, ou falhou/cancelado, conforme máquina existente. Artefato pronto antecede vinculação final da mensagem; publicação da mensagem usa fila/revision/mutationId/ACK P-A/P-B. Não exigir uma transação impossível que englobe filesystem+JSONL+SQLite: manter intenção durável e estado retomável entre fronteiras já existentes. Bytes publicados e vínculo pendente precisam ser reconciliáveis e não limpos como lixo antes de resolver a intenção.

**Integração obrigatória:** uma fonte local de teste, injetada na porta real de servidor, produz fluxo texto/artefato/texto e resposta só de mídia; percorre writer→ledger→publicação de mensagem→reabertura→UI. Use o mecanismo de composição/injeção do runtime; fixture/endpoint de semeadura só no harness de teste isolado, nunca rota pública de produção para se passar por modelo. Isso prova a tubulação, **não um codec/API de IA**. Não basta semear JSON pronto ou importar um tipo em teste.

Cancelamento/generation e tombstone são revalidados no commit/vínculo. Limpeza/recovery reaproveitam planos duráveis C-3a, remapeando partes e conservando a guarda U4 (reserva inicial antes de copiar). Arquivar preserva; excluir não afeta outro chat, cópia explícita de projeto ou original do usuário. Sem GC por idade/varredura geral nesta fatia.
''')

existing = {
 'Chat e download atual': 'src/components/ChatPanel.tsx',
 'Composer conversa': 'src/components/ChatInput.tsx',
 'Composer inicial': 'src/components/SessionLanding.tsx',
 'Tipos de mensagem/anexo': 'src/types.ts',
 'Contrato MM-0': 'src/domain/multimodal/contrato.ts',
 'Validação/adaptação MM-0': 'src/domain/multimodal/mensagens.ts',
 'Projeção do transcript': 'src/domain/projecaoTranscript.ts',
 'Cliente de anexos': 'src/services/sessions/anexosClient.ts',
 'Router de anexos': 'src/server/session-persistence/attachments/rotas.ts',
 'Resolução de bytes/writer': 'src/server/session-persistence/attachments/estoque.ts',
 'Ledger único': 'src/server/session-persistence/attachments/catalogo.ts',
 'Schema aditivo': 'src/server/session-persistence/attachments/schemaAnexos.ts',
 'Projeção de metadata': 'src/server/session-persistence/attachments/dtoAnexo.ts',
 'Validação ao publicar mensagem': 'src/server/session-persistence/attachments/publicacao.ts',
 'Ownership': 'src/server/session-persistence/attachments/dono.ts',
 'Limpeza retomável': 'src/server/session-persistence/attachments/limpeza.ts',
 'Recuperação de anexos': 'src/server/session-persistence/attachments/recuperacao.ts',
 'Coordenador de persistência': 'src/server/session-persistence/index.ts',
 'Journal JSONL': 'src/server/session-persistence/transcripts.ts',
 'Testes de borda': 'src/server/localBoundary.test.ts',
}
hashes={}
for label,rel in existing.items():
    p=app/rel
    assert p.is_file(),rel
    hashes[rel]=hashlib.sha256(p.read_bytes()).hexdigest()
rows='\n'.join(f'| {label} | `{rel}` |' for label,rel in existing.items())
put('03_MAPA_E_EVIDENCIAS.md', '''# Mapa do código e responsabilidades

Base medida: `069dc3f`, após aceite C-3a e consolidação do roadmap. Os caminhos abaixo são **existentes** relativos a `platform/apps/workbench-v2/`; hashes em `BASE_CODIGO.json`. Não são sugestões de criar arquivos com nomes que já existem.

| Responsabilidade atual | Arquivo existente |
| --- | --- |
'''+rows+'''

## Fatos verificados

- `ChatPanel.tsx` apresenta chips de `message.attachments`; `baixarAnexoComNome` obtém Blob, cria link e revoga URL. Não há renderer de partes/players implementado por isso.
- `ChatMessage` tem `content` e `attachments`; ainda não tem envelope MM-0 ativo. O domínio MM-0 já exporta EnvelopeMensagemMultimodal e partes texto/artefato/nao-suportada. Não duplicar esse contrato.
- Router atual possui metadata e `?download=1`, streaming de octet-stream 200, mas não rota de mídia com Range/HEAD. O mesmo resolver C-3a verifica integridade antes da metadata/download.
- `LinhaArtigo` já contém papel, dono, messageId/partId e locator; não possui por si só todos os metadados de run/geração necessários à saída de produtor. Raiz privada de leitura atual usa `uploads/`; cleanup também parte dessa organização. Suportar `artifacts/` exige extensão real dos donos existentes, não apenas trocar o caminho de gravação.
- `validarAnexosPublicados` protege attachments publicados; ao ativar partes, a checagem deve alcançá-las também. O campo adicionado precisa atravessar normalizadores/hidratação/backup/projeção e recuperação, não só o tipo.
- A C-3a já tem claims, no-overwrite, journal/reconciliação, recuperação por plano, cópias de projeto preservadas e regressões de concorrência/SQL. Reutilizar essas garantias e não implementar uploader novo.

## Componentes/portas propostos — NOVOS, não implementados

1. Domínio puro `domain/apresentacaoMultimodal.ts`: projeção de ordem/legado e escolha de renderer, sem IO/React/Node.
2. `components/MessageParts.tsx` e `ArtifactCard.tsx` (ou móveis na casa de chat já existente): composição visual, miniatura/player/fallback; diálogo acessível reutiliza primitivos atuais.
3. Hook de ciclo de vida do preview e serviço `services/sessions/artefatosMediaClient.ts`, sem fetch na camada de domínio. Pode estender `anexosClient` em vez de criar serviço adicional se mantiver dono único.
4. No módulo `attachments/`, política/classificação limitada de preview, serving de range e porta de saída gerenciada. Preferir arquivos pequenos por responsabilidade; router continua dispatch, não pipeline monolítico.
5. Publicação de envelope em fronteira de persistência existente e adaptação pontual do contrato de eventos para produtor local injetado. A casa Conversa/Agir não importa internals da persistência nem do outro bairro; composição injeta a porta. Sem interpretação de payload multimodal de provedor nesta entrega.

Nomes novos não são congelamento de arquitetura: ajuste-os se o inventário real mostrar dono melhor, registrando antes. Não mover módulos congelados nem criar bairros vazios.

## Teste de realidade do reaproveitamento

Na entrega, mostrar um caminho concreto para cada fluxo: ID de mensagem/parte → validação de dono → writer/ledger já existente → persistência → resolver comum → renderer. O App só cola callbacks/props. Crescimento inevitável de wiring deve ser explicado; negócio de MIME/Range/retry/cleanup no App é reprovação arquitetural. Não usar teste de contagem de linhas como substituto da avaliação de responsabilidade.

## Hipóteses e recomendações

Raiz gerenciada e nomes de campos propostos são recomendações da SPEC para resolver o requisito histórico C-T17/C-T18. A Arena deve comprovar a implementação com falhas nas fronteiras. Uma dependência de codec de browser precisa ser medida no Debian/Windows, não presumida por MIME nem pela existência de canPlayType. Possível custo de hash integral por request é risco conhecido de desempenho; medir antes de propor cache.
''')
js('BASE_CODIGO.json',{'head':head,'date':'2026-11-19','app':'platform/apps/workbench-v2','sha256':hashes,'facts':'inventário observado; implementação C-3b não iniciada'})

criteria = [
('legado','Mensagem textual e attachments C-3a sem envelope continuam legíveis, sem reescrita do histórico e sem chamada multimodal ao modelo.'),
('legado','Envelope MM-0 usa o mesmo messageId, preserva ordem texto/artefato/texto, content compatível e não duplica chips representados.'),
('legado','Escrita com versão/partId/ID/owner inválido falha honestamente; leitura futura/desconhecida preserva original e fallback sem crash.'),
('legado','Resposta final só com artefato é aceita; vazio sem partes úteis não vira resposta artificial; ferramentas mantêm canal e permissões.'),
('ui','PNG/JPEG/GIF/WebP válido mostra preview contido; Abrir/Escape/foco de retorno e download correto.'),
('ui','Áudio WAV real reproduz/pausa e avança currentTime, sem autoplay; erro de decode conserva fallback/download.'),
('ui','Vídeo WebM real reproduz/pausa e permite seek; frame/metadata e currentTime verificados, não só tag existente.'),
('ui','PDF/HTML/SVG/XML/EXE/desconhecido ou MIME falsificado não executa preview ativo; guardar e baixar continuam possíveis.'),
('ui','Ausente/divergente/legado/erro de rede apresentam estado honesto; falha de preview de um card não esvazia a conversa.'),
('http','Mídia usa namespace escopado e resolver único; sem paths/URLs/headers de credencial no DTO, snapshot ou logs.'),
('http','GET 200/HEAD sem corpo; Range fechado/aberto/sufixo retorna 206 com bytes exatos e headers coerentes.'),
('http','416 intervalos fora, arquivo zero e política malformado/multirange provados; nenhuma resposta 206 truncada mascarada.'),
('http','Dono errado/tombstone/cross-origin/referência alterada recusados em metadata/download/media/HEAD/range; request nativo same-origin funciona.'),
('http','Streaming não usa Buffer/Blob integral, cancela/fecha recurso; formato não-preview retorna 415 sem bloquear download.'),
('gerados','Produtor interno recebe contexto de run/dono confiável e publica artefato gerenciado na raiz correta inclusive no modo Pasta.'),
('gerados','Mesmo replay/mutation com mesmos bytes produz identidade/recibo únicos; payload divergente conflita e concorrência não altera alheio.'),
('gerados','Falha antes/depois de stage/publicação/ledger/vínculo deixa estado retomável; processo novo reconcilia e não duplica/mente pronto.'),
('gerados','Cancelamento/generation/tombstone entre admissão e commit recusam saída tardia, preservando versão e bytes anteriores.'),
('gerados','Quota/reserva e limite local C-3a aplicam-se à saída; erro no stream libera reserva corretamente e não deixa sucesso falso.'),
('persistencia','F5 e reinício de servidor reabrem envelope/artefatos prontos offline sem provedor nem URL efêmera persistida.'),
('persistencia','JSONL/SQLite/backup/normalização/hidratação preservam partes e CAS/revisão/mutationId/ACK; falha de salvar mensagem retenta sem repetir arquivo.'),
('persistencia','Migração aditiva preserva arquivos, catálogo e mensagens C-3a legadas; ledger de origem modelo distingue raiz e lifecycle reais.'),
('persistencia','Arquivar preserva; excluir limpa só privados/gerenciados exclusivos, mantém vizinho e cópia explícita no projeto.'),
('persistencia','Falha de Lixeira/cleanup mantém plano retomável e não alega êxito; recuperação remapeia IDs nas partes, inclusive guarda U4 e replay.'),
('integracao','Fluxo produtor local injetado real→writer→ledger→mensagem→UI funciona com mídia somente e com texto intercalado; não semear só DTO pronto.'),
('integracao','Uploads pela landing/conversa mantêm nome original/sufixo, escolha privada/projeto e sem-codec após ativar apresentação.'),
('compatibilidade','Teclado/foco/dialog/nomes acessíveis, claro/escuro e 800×600; cards não cortam composer e mensagens.'),
('compatibilidade','Troca de conversa/unmount pausa players, aborta requisição e libera recursos/URLs; histórico grande não baixa toda a mídia ao montar.'),
('arquitetura','Domínio sem React/fetch/Node/SDK, transporte só serviços, storage único e App wiring; nenhum framework/transcoder/serviço externo.'),
('integracao','Produtor/test seam indisponível em produção, sem rota pública de run forjado; texto e ferramentas mantêm protocolo e runtime existentes.'),
('compatibilidade','Headers/request/cleanup de stream e processo funcionam em Windows e Debian com launchers portáveis; sem skips silenciosos por SO.'),
('arquitetura','Provas sem bypass VITEST, sem testes vazios/meros IDs/contagem de tags; regressões C-3a e contratos MM-0 mantidos e divergências relatadas.'),
]
suite_map={
 'legado':'src/__tests__/c3bMensagens.test.ts',
 'ui':'src/__tests__/c3bApresentacao.test.tsx',
 'http':'src/server/session-persistence/attachments/media.test.ts',
 'gerados':'src/server/session-persistence/attachments/gerados.test.ts',
 'persistencia':'src/server/session-persistence/attachments/partesPersistencia.test.ts',
 'integracao':'src/__tests__/c3bIntegracao.test.tsx',
 'compatibilidade':'src/__tests__/c3bCompatibilidade.test.tsx',
 'arquitetura':'src/__tests__/c3bArquitetura.test.ts',
}
journeys=[
('Imagem em Chat e Pasta','Anexar PNG pela UI real, enviar sem codec, observar imagem decodificada (naturalWidth>0), ampliar/fechar, baixar e comparar SHA, F5 e reinício.'),
('Áudio real','Upload WAV pequeno; metadata/duração, play, currentTime crescente, pause e seek, download íntegro; sem autoplay ao reabrir.'),
('Vídeo real','Upload WebM válido; videoWidth>0, reprodução e seek com Range HTTP real; F5 e erro de decode com fallback. Não aceitar só botão visível.'),
('Fallback inerte','Anexar HTML/SVG/PDF/desconhecido e arquivo com MIME falso; nenhum script/navegação/fetch externo; download mantém bytes.'),
('Resposta de partes reais','Produtor local de teste injetado publica texto/artefato/texto e mídia sem texto pelo caminho servidor real; UI ordenada sem duplicações; modelo real não chamado.'),
('Saída gerenciada offline','Resultado do produtor salvo em raiz gerenciada, reiniciar servidor e F5 com provedor desligado; abrir/reproduzir/baixar sem URL externa.'),
('Falha e ACK perdido','Segurar fronteira real e perder confirmação após artefato pronto; retry conserva ID/hash/cópia única e mensagem única, inclusive concorrência.'),
('Cancelamento e exclusão em voo','Gate determinístico no produtor, cancelar/excluir e liberar; nenhum artefato/mensagem tardia revive conversa ou altera vizinho.'),
('Lifecycle completo','Arquivar/reabrir preserva; excluir remove só gerenciado exclusivo; falha de Lixeira retomável; cópia explícita do projeto permanece.'),
('Recuperação','Falhar publicação da mensagem, recuperar conversa com partes; destino mostra nova identidade coerente e fonte não é retarget; retry sem duplicação.'),
('Temas, janela e recursos','Claro/escuro em 1400×900 e 800×600; teclado/Escape/foco e player; navegar chat A/B pausa e não repete download indiscriminado.'),
('Bordas HTTP no navegador','Ranges/HEAD válidos, 416 e stream abortado, MIME e no-store; dono/cross-site/tombstone negados. Usar chamadas nativas de mídia e requisições HTTP de prova.'),
]
matrix='\n'.join(f'| C3B-T{i:02d} | {desc} | `{suite_map[group]}` |' for i,(group,desc) in enumerate(criteria,1))
jrows='\n'.join(f'| C3B-E{i:02d} | {title} | {desc} |' for i,(title,desc) in enumerate(journeys,1))
put('04_MATRIZ_DE_ACEITE.md','''# Matriz de aceite — comportamento, não só identificação

Todos os critérios são obrigatórios. Nomeie testes com os IDs abaixo **nas suítes indicadas**, com asserções substantivas. Um ID pode ter vários casos; ter o texto do ID não comprova cobertura. Arquivos propostos podem ser realocados antes de implementar, com plano atualizado e justificativa de dono; não remover critérios para obter verde.

| ID | Prova exigida | Suíte proposta |
| --- | --- | --- |
'''+matrix+'''

## Playwright — servidor, SQLite e bytes reais

| Jornada | Título | Evidência mínima |
| --- | --- | --- |
'''+jrows+'''

Fixture local de produtor é permitida por injeção, mas writer/ledger/HTTP/persistência/UI precisam ser reais. Interceptar toda a API com JSON pronto não prova integração. Para corrupção/falhas, use seams existentes e gates de fronteira determinísticos, sem sleeps ou corridas probabilísticas. Crash de processo obrigatório em T17; Playwright não precisa duplicar todas as combinações unitárias de queda.

Em player: validar `loadedmetadata`, dimensões/duração plausíveis, progresso de `currentTime`, pausa e posição buscada com tolerância explicitada, não pixel-perfect de controles nativos. Codec ausente na fixture obrigatória é bloqueio de ambiente a resolver para aquele gate, não skip ou sucesso por fallback. Para outros formatos, o fallback é o resultado correto e deve ser testado.

Fixtures pequenas, offline, licença/proveniência/hash registrados: PNG/JPEG/GIF/WebP válidos, WAV PCM, WebM VP8/Opus ou sem áudio, arquivo genérico e payload inválido. Não usar dados do usuário, rede de terceiros, imagem-vídeo vazio ou extension swap como prova de decode. Gerar fixtures no harness ou incluí-las como pequenos binários de teste; não adicionar ffmpeg ao produto.

Relação com planejamento anterior: C-T17 → T02/T04/T05–07/T15–22/T25 e E01–03/E05–07; C-T18 → T08/T13/T18/T23–24 e E04/E08–10. Esses critérios materializam o alinhamento C-3a/C-3b, não ampliam para codecs de provedor.
''')

regressions=[
 'src/server/session-persistence/attachments/ajustes.test.ts',
 'src/server/session-persistence/attachments/probes.test.ts',
 'src/server/session-persistence/attachments/reteste.test.ts',
 'src/server/session-persistence/attachments/store.test.ts',
 'src/server/session-persistence/attachments/routes.test.ts',
 'src/server/session-persistence/attachments/recovery.test.ts',
 'src/server/session-persistence/attachments/lifecycle.test.ts',
 'src/server/session-persistence/attachments/policy.test.ts',
 'src/server/session-persistence/deletions.test.ts',
 'src/server/session-persistence/publicacaoRecuperavel.test.ts',
 'src/server/session-persistence/reinicioProcessoPb.test.ts',
 'src/server/session-persistence/sessionContext.test.ts',
 'src/__tests__/ChatInput.test.tsx',
 'src/__tests__/SessionLanding.test.tsx',
 'src/services/sessions/sessionsClient.test.ts',
 'src/services/sessions/sessionRecovery.test.ts',
 'src/server/localBoundary.test.ts',
 'src/domain/multimodal/__tests__/mensagens.test.ts',
 'src/domain/multimodal/__tests__/artefatos.test.ts',
 'src/domain/multimodal/__tests__/capacidades.test.ts',
 'src/domain/multimodal/__tests__/integracao.test.ts',
 'src/domain/multimodal/__tests__/sondas-revisao.test.ts',
]
for rel in regressions: assert (app/rel).is_file(),rel
js('PLANO_DE_VALIDACAO.json',{
 'version':1,'base':head,'newTests':list(suite_map.values()),'regressions':regressions,
 'requiredCriteria':[f'C3B-T{i:02d}' for i in range(1,33)],
 'criteriaByFile':{suite:[f'C3B-T{i:02d}' for i,(group,_) in enumerate(criteria,1) if suite_map[group]==suite] for suite in suite_map.values()},
 'e2eSpec':'e2e/c3b_multimodal.spec.ts','requiredJourneys':[f'C3B-E{i:02d}' for i in range(1,13)],
 'regressionE2E':['e2e/c3a_anexos.spec.ts','e2e/c1_correcoes.spec.ts','e2e/c2_centro.spec.ts'],
 'port':5216,'runtime':{'node':'26.13.0','npm':'11.20.0'},
})

put('05_VALIDACAO_DEBIAN_WINDOWS.md','''# Validação portátil — Debian e Windows

## Princípios

Usar Node/npm exatos de `platform/runtime.json`, instalação por lockfile e perfil descartável fora do checkout e de segmentos ignorados pelo watcher. Sem contas/chaves/modelos/dados reais. O runner limpa variáveis de credenciais herdadas para a execução e injeta `test-profile.cjs`; não imprime segredos. Não apaga saída anterior nem escolhe outra porta silenciosamente.

Os scripts `.sh`/`.ps1` são wrappers do **mesmo runner Node**, não suítes diferentes. A Arena executa Debian; o proprietário/Codex executa Windows. Nenhum verde Linux equivale a verde Windows. Não copiar node_modules nem usar Node do sistema diferente do canônico. Não executar os comandos abaixo com placeholders literais.

## Ordem operacional

1. `node VERIFICAR_PACOTE.mjs` no pacote: confere SHA de todos os arquivos. Não prova a implementação.
2. Criar baseline limpa no commit exato do plano, em worktree/cópia isolada, instalar dependências canônicas. Rodar `VALIDAR_C3B.mjs --repo ABS_BASE --mode baseline --out ABS_NOVO_BASE`. A suíte pode sair 1 por falhas prévias: preservar relatório/nominais; erro de runtime, suíte não coletada e processo interrompido não são baseline válida. Não comparar com números de outro SO.
3. Na árvore de implementação, `--mode preflight` confere arquivos e falha se C-3b ausente. Depois `--mode foco`, que exige os critérios nas suítes específicas e nenhum skip no foco. Falhar agora, antes da implementação, é o resultado esperado; não significa que os testes foram executados.
4. `--mode ampla --baseline-json ABS_BASE/vitest.json` compara nomes exatos, runtime/SO/arquitetura/base e hash do relatório. Resultados novos pulados/falhas e suítes ausentes bloqueiam; falhas resolvidas são relatadas. Não passar `--passWithNoTests`, quarantine nem flag que desligue o protocolo real.
5. `node VALIDAR_E2E_C3B.mjs --repo ABS_IMPL --out ABS_NOVO_E2E` executa Playwright isolado, sem retry, porta 5216. A spec deve iniciar/parar seu servidor com strictPort, usando somente o perfil herdado. Chrome/Chromium pode ser apontado via `PLAYWRIGHT_CHROMIUM_EXECUTABLE`; nunca instalar browser em silêncio dentro de produção. O runner verifica as 12 jornadas passadas, sem flaky/skipped e sem erro global. Run parcial não vale como 12/12.
6. Regressões integradas obrigatórias: C-3a (15 jornadas na base), C-1 (6), C-2 (17), pelos scripts/specs existentes com perfis próprios. Confirmar contagens atuais no código antes de afirmar números; não esconder falha E2E atrás de execução filtrada. Não tocar servidor de uso 5174.
7. Tipos/build oficiais e lint nominal dos alterados vs a mesma base. Mesmo runtime/ambiente; build OOM exige diagnóstico e ajuste de limite de processo compatível, sem modificar produto. Ampla não substitui build, mídia real ou homologação.

## Exemplos dos wrappers

```sh
# node no PATH deve ser o runtime canônico do checkout
sh VALIDAR_C3B.sh --repo /home/user/agente_window --mode foco --out /home/user/c3b-foco-001
node VALIDAR_E2E_C3B.mjs --repo /home/user/agente_window --out /home/user/c3b-e2e-001
```

```powershell
# use node.exe canônico ou ative-o no PATH antes
.\VALIDAR_C3B.ps1 --repo C:\caminho\agente_window --mode foco --out C:\c3b-foco-001
node .\VALIDAR_E2E_C3B.mjs --repo C:\caminho\agente_window --out C:\c3b-e2e-001
```

Repetir os mesmos gates Windows em perfis novos. Processos filhos usam `process.execPath` e caminhos nativos (não `new URL('C:\\...')`); confirmar saída do filho sem depender de SIGSTOP ou representação POSIX de SIGKILL. Lixeira injetada nos testes; nunca remover arquivo real do usuário. Junctions/case/path separadores e streams abortados exigem prova local.

## Entrega dos gates

Guardar comando, HEAD, plataforma, versão, início/fim, exit, pass/fail/skip, erro de coleta/runtime e relatório JSON original. Para E2E incluir traces de falha, screenshots dos dois temas e tamanhos e hashes de downloads. Contagem do ID é checagem de completude, não substitui inspeção das asserções. O runner não certifica semântica dos testes, qualidade visual, ausência de bugs nem autorização de publicação.
''')

put('06_EXECUCAO_E_AUTORREVISAO.md','''# Execução e autorrevisão da Arena

## Antes

Conferir branch/HEAD/estado, pacote íntegro, canônicos e divergências com base. A memória externa é contexto operacional; nunca implementar sistema paralelo de memória nem confundir com M1–M8. Elaborar mapa de impacto curto contra `03_MAPA...` e decidir onde passa a autoridade de owner/run/geração. Se o código já mudou, registrar antes de adaptar contratos. Não pedir aprovação para cada detalhe técnico já coberto pela autorização; se houver decisão de produto incompatível, explicar a questão concreta.

## Implementação incremental, uma fatia

1. Baseline nominal e fixtures de mídia válidas, isoladas. Reproduzir ausência de preview/envelope/saída e falhas pertinentes antes de corrigir. Provas vermelhas devem falhar pela propriedade esperada, não só por import inexistente.
2. Contrato aditivo MM-0 e persistência/projeção, sem regravar históricos. Renderers/fallback em componentes próprios. Serving de mídia pelo resolver/ledger existente.
3. Porta de saída gerenciada e integração de produtor local injetado com o mesmo protocolo de publicação/retomada; falhas determinísticas antes/depois de publicar bytes e vincular mensagem.
4. Regressões, mídia real em Playwright, limites/cleanup e UI claro/escuro/800×600. Corrigir tudo que for defeito desta fatia. Não encerrar no primeiro verde parcial.
5. Gates completos e entrega preenchida; docs canônicos adequados (03/04 se arquitetura/05 se decisão/06/07/09), sem documento número 10 e sem aceite no 08. Parar para o proprietário.

## Revisão crítica obrigatória, sem novo projeto de segurança

- Meu teste confirma comportamento real ou repete uma fórmula da implementação? Existe fixture que quebra a minha suposição (mesmo nome, dois donos, mesmo id, payload diferente, replay pós-reinício)?
- O guard roda **antes da mutação**? O produtor tardio pode publicar após cancelamento/exclusão? O ID necessário à recuperação é durável antes de copiar (U4)?
- O artefato gerenciado usa a raiz que resolver/cleanup realmente entendem? O replay conserva bytes/recibo, sem enfileiramento global ou store novo?
- Range nativo preserva ownership e conteúdo; erro em player não mascara sucesso de armazenamento? HTTP 200 com mídia inválida não é reprodução comprovada.
- A mensagem só de mídia usa canal de publicação real, reabre e recupera? A UI ou normalizador descarta campo novo por whitelist? Os snapshots locais e o transcript usam o mesmo envelope?
- Todos os anexos ainda são excluídos do envio ao modelo sem codec? Preview não pode ser vendido como capacidade de IA.
- Cards legados, tema claro, janela pequena, leitor de tela, teclado e troca de conversa funcionam sem vazamento de áudio/requisições/URLs?
- Estou somando suítes sobrepostas, reutilizando número de commit anterior ou chamando falha nova de legada sem comparação nominal?

Para cada achado, reproduzir→corrigir no dono→regressão→gate afetado. Usar os existentes sem acrescentar hardening genérico, novo framework de eventos ou workers. A meta é reduzir idas e vindas por evidência suficiente, sem prometer zero bugs.

## Limites da parada

Nenhum resultado técnico equivale à homologação do proprietário. Sem avançar U-1/MM-I/MM-O/C3 subsequente automaticamente. Sem merge/force push. Se o ambiente não permite um gate, registrar exatamente o que falta; não desabilitar protocolo em VITEST, fakear mídia, remover assert ou apresentar screenshot de mockup como execução real.
''')

put('07_ROTEIRO_E_ENTREGA.md','''# Roteiro humano e template de entrega

## 1. Homologação Windows — arquivos/conversas descartáveis

1. Em Chat sem pasta, anexar imagem pequena. Ela aparece na conversa, amplia/fecha com Escape e baixa idêntica. F5 preserva sem enviar o arquivo ao modelo.
2. Anexar áudio WAV e vídeo WebM de teste. Tocar, pausar e mudar a posição; nada deve tocar sozinho ao reabrir. Se outro formato for incompatível, há motivo e download.
3. Anexar PDF ou arquivo genérico: nome/tamanho/download corretos, sem fingir player nem executar conteúdo.
4. Reabrir resultado do produtor local de teste da Arena com texto e arquivos (comprovante integrado): ordem preservada, mídia somente não é erro de resposta vazia. Não exigir uma API real de geração de imagens nesta entrega. A demonstração usa ambiente isolado de teste, nunca endpoint oculto do perfil de uso.
5. Recarregar e reiniciar o servidor de teste com provedor desligado. Resultados prontos continuam abrindo; arquivo removido informa indisponibilidade sem sumir com a conversa inteira.
6. Com pasta de teste, salvar cópia explícita de upload; excluir apenas a conversa. A cópia e o original permanecem, gerenciados exclusivos da conversa seguem cleanup testado. Não apagar pasta real para testar.
7. Tema claro/escuro e janela pequena, teclado, retorno de foco e troca de conversas: interface usável e reprodução interrompida ao sair.

São testes do fluxo humano, complementares aos automatizados. O proprietário declara aceite depois de conferir; C-3b não homologa MM-I/MM-O, M1–M8/MC1 nem outras frentes.

## 2. Preencher na entrega — não substituir por “tudo verde”

- Branch, base e HEAD exatos; arquivos alterados; sem merge; App: responsabilidades acrescentadas/transferidas e justificativa.
- R01–R12 → T/E → evidência observável → resultado → limitações. Matriz completa, inclusive negativos.
- T01–T32: suíte/nome de teste, o que era vermelho e passou, casos ainda não executados. E01–E12: servidor/fixtures reais, screenshot/trace e SHA do download.
- Base/ampla atual no mesmo SO/runtime: falhas/skips novos, resolvidos e idênticos nominalmente. Coleta interrompida não é falha “conhecida”.
- Foco, E2E C-3a/C-1/C-2/C-3b, tipos, build, lint delta com comandos/HEAD/exits; sobreposição de testes declarada.
- Codecs medidos no browser/SO e fallback, raiz/papel gerenciado efetivo, ownership/cancelamento/cleanup/replay e reinício. Demonstração do produtor local pela porta de produção interna, sem codec de provedor alegado.
- Migração aditiva e legado preservados. Nenhum arquivo do usuário renomeado; nenhuma credencial/URL temporária em snapshot.
- Scripts portáveis, passos Windows e resultados esperados; Linux medido e Windows pendente claramente separados quando aplicável.
- Ponto de parada: **tecnicamente pronta para homologação**, nunca “homologada” sem declaração do proprietário. Lista objetiva do que falta, se houver.

Evidências extensas e screenshots fora do repositório, na memória operacional acordada; resumo portátil nos nove canônicos. Não adicionar logs brutos em docs ativos nem criar décimo canônico.
''')

put('REFERENCIAS.md','''# Referências e limite de evidência

## Projeto — fontes primárias internas

- Canônicos 01/03/05/06/08/09, na base indicada. O mapa vigente em 06 prevalece sobre fotografias históricas.
- Replanejamento de 13/11: C (C-T17/C-T18), F (ordem), H (contratos/capacidades/armazenamento), G (direções G1/G2). Cópias curadas na pasta `referencias/` deste pacote, com sufixo HISTORICO quando a fotografia antecede as entregas; sua existência não significa código implementado.
- Pacote C-3a `08_FRONTEIRA_C3B.md`; C-3a homologada, código atual e hashes em BASE_CODIGO. Não exigir que a Arena adivinhe detalhes só pela conversa.

## Padrões web consultados em 19/11/2026 — fontes primárias

- [WHATWG HTML — mídia, controles e canPlayType](https://html.spec.whatwg.org/multipage/media.html): os elementos nativos expõem controles/reprodução/seek; compatibilidade não é demonstrada só pelo MIME. Uma indicação “maybe” ou “probably” ainda exige lidar com erro real de decode. A SPEC pede fixtures reais e não promete todos os codecs.
- [IETF RFC 9110 — Range, HEAD e respostas parciais](https://www.rfc-editor.org/rfc/rfc9110.html#name-range-requests): fundamenta serving por intervalo e respostas coerentes para mídia. Não é necessário implementar multipart ranges; o contrato deste pacote documenta a opção de ignorar ranges não suportados com resposta integral.

Nenhuma biblioteca externa de player, motor de IA ou SDK é necessária para as decisões desta fatia. Não foi feita inferência real de modelo nem benchmark de codec no produto durante a preparação do pacote. As decisões de arquitetura são recomendações especificadas a comprovar pela Arena; as descrições do estado atual são fatos de leitura do checkout.
''')

put('MENSAGEM_PARA_ARENA.md','''# Encaminhamento — implementar somente a C-3b

A C-3a foi homologada. Este pacote é a SPEC candidata de execução da C-3b. Comece por **00_LEIA_PRIMEIRO.md**, confira integridade, canônicos e base real, e leia os demais arquivos na ordem.

Quando eu autorizar a implementação junto deste pacote, execute somente a C-3b com autonomia técnica: reproduza, implemente, revise criticamente, corrija os defeitos encontrados no escopo e valide até a entrega concreta. Reutilize a porta C-3a e MM-0, sem arquitetura paralela ou regras de domínio no App. Preservar anexos/legados/nomes/cópias do projeto e arquivos já existentes.

Prove visualização real de imagem/áudio/vídeo e fallback, partes persistidas e saída gerenciada por produtor local injetado no caminho real. Tipos, mocks e tags de player sozinhos não bastam. Não anuncie interpretação/geração por IA: codecs de provedores permanecem em MM-I/MM-O.

Execute os gates no Debian com perfil isolado, comparação nominal da base, mídia válida e Playwright (12 jornadas), regressões C-3a/C-1/C-2, tipos/build/lint e autorrevisão. Entregue evidências e comando portátil Windows, declarando o que não conseguiu executar. Não contorne testes via VITEST, skips ou retries silenciosos.

Atualize os canônicos pertinentes e a memória operacional externa. Não altere aceites em 08, não faça merge nem inicie U-1/MM-I/MM-O/E1–E6. Pare para minha homologação individual. Publicação na branch só dentro da autorização expressa vigente, sem force push ou alteração da base homologada.
''')

put('08_REFERENCIA_VISUAL.html','''<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>C-3b — referência de apresentação</title><style>
:root{color-scheme:light dark;font:14px system-ui;--bg:light-dark(#f8f8f8,#181818);--card:light-dark(#fff,#202020);--border:light-dark(#d4d4d4,#454545);--muted:light-dark(#555,#b7b7b7);--accent:light-dark(#0064b5,#69baff)}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:light-dark(#202020,#ddd)}main{max-width:920px;margin:auto;padding:28px 20px}p{line-height:1.5}.note{color:var(--muted);border-left:3px solid var(--accent);padding:12px}.msg{padding:20px 0;border-bottom:1px solid var(--border)}.cards{display:flex;gap:14px;flex-wrap:wrap}.card{background:var(--card);border:1px solid var(--border);border-radius:7px;padding:12px;max-width:100%;width:330px}.preview{height:130px;background:linear-gradient(130deg,#155871,#9ad1bb);display:grid;place-items:center;color:#fff;border-radius:3px}.meta{color:var(--muted);font-size:12px}.actions{display:flex;gap:12px;margin-top:12px;color:var(--accent)}.player{padding:18px 0;color:var(--muted);border-bottom:1px solid var(--border)}h1{font-size:22px}h2{font-size:15px}strong{overflow-wrap:anywhere}.badge{color:var(--muted)}@media(max-width:600px){main{padding:16px}.card{width:100%}}
</style><main><h1>C-3b — conteúdo dentro da conversa</h1><p class="note">Referência estática da SPEC, não screenshot nem produto implementado. Usar os tokens/componentes existentes. Ações e players abaixo são esquemáticos; a Arena deve comprovar funcionamento na aplicação real. O chassi da C-2 permanece.</p>
<section class="msg"><h2>Você · imagem anexada</h2><div class="card"><div class="preview">Miniatura contida, sem distorcer</div><p><strong>paisagem.png</strong></p><span class="meta">Imagem · 240 KB · armazenado</span><div class="actions"><span>Abrir</span><span>Baixar</span></div></div><p class="meta">Visualização local não significa envio do conteúdo ao modelo.</p></section>
<section class="msg"><h2>Agente · exemplo do produtor local de teste</h2><p>Texto antes do artefato. As partes mantêm esta ordem.</p><div class="cards"><div class="card"><strong>gravacao.wav</strong><div class="player">▶ ━━━━━━━ 00:12 / 00:30 · player nativo</div><div class="actions">Baixar</div></div><div class="card"><strong>demonstracao.webm</strong><div class="preview">Quadro de vídeo</div><div class="player">▶ ━━━━━━━ 00:04 / 00:20</div><div class="actions"><span>Ampliar</span><span>Baixar</span></div></div></div><p>Texto depois do artefato. Sem duplicar chips.</p></section>
<section class="msg"><h2>Arquivos e fallback</h2><div class="cards"><div class="card"><strong>documento.pdf</strong><p class="meta">Arquivo · 80 KB</p><p>Visualização não disponível para este formato.</p><div class="actions">Baixar</div></div><div class="card"><strong>video-incompativel.mov</strong><p>Este navegador não conseguiu reproduzir o arquivo.</p><div class="actions">Baixar</div></div><div class="card"><strong>arquivo-removido.png</strong><p class="badge">Arquivo indisponível. O registro da conversa foi preservado.</p><p class="meta">Sem preview nem download que prometa bytes ausentes.</p></div></div></section>
<p class="note">No diálogo de imagem: título/nome, tamanho ajustado à janela, Fechar/Escape e foco devolvido ao botão Abrir. Áudio/vídeo sem autoplay. Em 800×600, nenhum card sai da coluna ou cobre o composer.</p></main></html>''')

refs=out/'referencias'; refs.mkdir(exist_ok=True)
for src,name in [
 (mem/'replanejamento-2026-11-13/C_SPEC_TELA_CENTRAL_E_ANEXOS.md','C_REPLANEJAMENTO_HISTORICO.md'),
 (mem/'replanejamento-2026-11-13/F_PLANEJAMENTO_E_DEPENDENCIAS.md','F_REPLANEJAMENTO_HISTORICO.md'),
 (mem/'replanejamento-2026-11-13/H_SPEC_MULTIMODAL_E_CAPACIDADES.md','H_DIRECAO_MULTIMODAL.md'),
 (mem/'especificacoes/C-3a/08_FRONTEIRA_C3B.md','FRONTEIRA_C3A_C3B.md'),
]: shutil.copy2(src,refs/name)

# Reuso do instrumento já usado no pacote C-3a, com critérios restritos à suíte dona.
runner=(mem/'especificacoes/C-3a/VALIDAR_C3A.mjs').read_text(encoding='utf-8-sig').replace('C-3a','C-3b').replace('C3A:','C3B:')
runner=runner.replace("const missing = plan.requiredCriteria.filter(id => !current.passed.some(name => new RegExp('\\\\b' + id + '\\\\b').test(name)));", """const ownedPasses = report.testResults.flatMap(suite => {
    const relative = path.relative(app, suite.name).split(path.sep).join('/');
    return (suite.assertionResults ?? []).filter(a => a.status === 'passed').map(a => ({ relative, name: a.fullName }));
  });
  const missing = Object.entries(plan.criteriaByFile).flatMap(([file, ids]) => ids.filter(id => !ownedPasses.some(a => a.relative === file && new RegExp('\\\\b' + id + '\\\\b').test(a.name))));""")
assert 'const ownedPasses' in runner
runner=runner.replace("if (missing.length || current.failures.length || result.status !== 0)","if (missing.length || current.failures.length || current.skipped.length || result.status !== 0)")
put('VALIDAR_C3B.mjs',runner)
put('VALIDAR_C3B.sh','''#!/bin/sh
set -eu
exec node "$(dirname "$0")/VALIDAR_C3B.mjs" "$@"
''')
put('VALIDAR_C3B.ps1','''$ErrorActionPreference = 'Stop'
& node (Join-Path $PSScriptRoot 'VALIDAR_C3B.mjs') @args
exit $LASTEXITCODE
''')
put('VALIDAR_E2E_C3B.mjs',r'''#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
const dir=path.dirname(fileURLToPath(import.meta.url));
const read=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^﻿/,''));
const args={};
function fail(s){throw new Error(s);}
try {
 for(let i=2;i<process.argv.length;i+=2){const key=process.argv[i];if(!['--repo','--out'].includes(key)||!process.argv[i+1]||args[key])fail('Uso: --repo ABS --out ABS_NOVO');args[key]=process.argv[i+1];}
 if(!args['--repo']||!args['--out']||!Object.values(args).every(path.isAbsolute))fail('Repo e saída devem ser absolutos.');
 const repo=fs.realpathSync(args['--repo']),out=path.resolve(args['--out']),app=path.join(repo,'platform/apps/workbench-v2');
 const realOut=path.join(fs.realpathSync(path.dirname(out)),path.basename(out));
 const require=createRequire(import.meta.url),policy=require(path.join(repo,'platform/scripts/test-home-policy.cjs'));
 const profile=path.join(realOut,'perfil');
 if(policy.profileRootProblem(profile,repo))fail('Perfil/saída recusados: usar caminho novo fora do checkout e de segmentos ignorados.');
 if(fs.existsSync(realOut))fail('Saída já existe; não será apagada.');
 if(process.versions.node!==read(path.join(repo,'platform/runtime.json')).nodeVersion)fail('Runtime incorreto.');
 const plan=read(path.join(dir,'PLANO_DE_VALIDACAO.json'));
 if(!fs.existsSync(path.join(app,plan.e2eSpec)))fail('Spec C-3b ausente: não há execução ou teste verde.');
 const cli=path.join(repo,'platform/node_modules/@playwright/test/cli.js');
 if(!fs.existsSync(cli))fail('Dependências Playwright ausentes.');
 fs.mkdirSync(realOut);fs.mkdirSync(profile);const data=path.join(profile,'.agente_window');fs.mkdirSync(data);
 const env={...process.env};
 for(const key of Object.keys(env))if(/AGENTE_WINDOW_|API.?KEY|TOKEN|SECRET|PASSWORD|CREDENTIAL|GOOGLE_APPLICATION|OPENAI_|ANTHROPIC_|GEMINI_|NVIDIA_|LITELLM_|AZURE_OPENAI_|AWS_/i.test(key)||key==='NODE_OPTIONS')delete env[key];
 Object.assign(env,{AGENTE_WINDOW_TEST_HOME:profile,AGENTE_WINDOW_DATA_DIR:data,AGENTE_WINDOW_PROVIDERS_PATH:path.join(data,'providers.json'),AGENTE_WINDOW_SETTINGS_PATH:path.join(data,'settings.json'),AGENTE_WINDOW_PERSONALIZACOES_PATH:path.join(data,'personalizacoes.json'),TEMP:profile,TMP:profile,TMPDIR:profile,NODE_OPTIONS:'--require='+JSON.stringify(path.join(repo,'platform/scripts/test-profile.cjs').replaceAll('\','/')),PLAYWRIGHT_JSON_OUTPUT_NAME:path.join(realOut,'playwright.json'),PLAYWRIGHT_BASE_URL:'http://127.0.0.1:'+plan.port});
 const log=fs.openSync(path.join(realOut,'playwright.log'),'wx');
 let r;try{r=spawnSync(process.execPath,[cli,'test',plan.e2eSpec,'--workers=1','--retries=0','--reporter=json','--output='+path.join(realOut,'resultados')],{cwd:app,env,shell:false,stdio:['ignore',log,log],timeout:30*60*1000});}finally{fs.closeSync(log);}
 const reportPath=path.join(realOut,'playwright.json');
 if(r.error||r.signal||!fs.existsSync(reportPath))fail('E2E interrompido/sem relatório.');
 const report=read(reportPath),tests=[];
 function visit(s,prefix=[]){for(const spec of s.specs??[])for(const t of spec.tests??[])tests.push({name:[...prefix,s.title,spec.title].filter(Boolean).join(' '),...t});for(const child of s.suites??[])visit(child,[...prefix,s.title].filter(Boolean));}
 for(const s of report.suites??[])visit(s);
 const passed=tests.filter(t=>t.status==='expected'&&t.results?.length===1&&t.results[0].status==='passed').map(t=>t.name);
 const missing=plan.requiredJourneys.filter(id=>!passed.some(n=>new RegExp('\b'+id+'\b').test(n)));
 const meta={head:spawnSync('git',['-C',repo,'rev-parse','HEAD'],{encoding:'utf8'}).stdout?.trim(),platform:process.platform,node:process.versions.node,exit:r.status,stats:report.stats,missingJourneys:missing,passedTests:passed,date:new Date().toISOString()};
 fs.writeFileSync(path.join(realOut,'execucao.json'),JSON.stringify(meta,null,2)+'
');
 if(r.status!==0||report.errors?.length||missing.length||tests.length===0||passed.length!==tests.length||report.stats?.skipped||report.stats?.flaky||report.stats?.unexpected)fail('E2E reprovado: falha, skip, retry ou jornada ausente.');
 console.log('E2E completo: '+passed.length+' testes passados. Verificação humana/semântica dos asserts continua obrigatória.');
}catch(e){console.error('C3B E2E: '+e.message);process.exitCode=1;}
'''.replace("+'\n');", "+'\\n');"))

put('VERIFICAR_PACOTE.mjs',r'''import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import { fileURLToPath } from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url));
try{const m=JSON.parse(fs.readFileSync(path.join(dir,'MANIFESTO.json'),'utf8'));for(const [p,h]of Object.entries(m.files)){const abs=path.resolve(dir,p),rel=path.relative(dir,abs);if(rel.startsWith('..')||path.isAbsolute(rel))throw Error('Caminho inválido');if(crypto.createHash('sha256').update(fs.readFileSync(abs)).digest('hex')!==h)throw Error('Hash divergente: '+p);}console.log('Pacote íntegro: '+Object.keys(m.files).length+' arquivos. Não certifica implementação.');}catch(e){console.error(e.message);process.exitCode=1;}
''')
print('Documentos, referências e runners preparados em '+str(out))
