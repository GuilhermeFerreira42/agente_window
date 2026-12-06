# H — Multimodalidade: investigação e SPEC transversal

13/11/2026 · revisão G1/G2 · base `6753cb6d015ce37d6b660a40200a12051a928d5b`, branch `arena`. **G2 funcional aprovada; contratos técnicos candidatos, sem implementação.** Substitui o recorte geral UTF-8/16 MiB da revisão anterior, preservada em `historico-pre-aprovacao-G1-G2/`. Complementa C, E e F, sem criar décimo canônico.

## 1. Decisão e resultado da investigação

Armazenar qualquer formato, transmitir apenas representações efetivamente suportadas pelo alvo e apresentar respostas como partes multimodais são responsabilidades distintas. Não há impedimento arquitetural comprovado para essa direção no monolito atual. Há lacunas concretas a desenvolver; configuração de provedor existente não prova que elas estejam implementadas.

**Fatos do HEAD:** oito descritores usam quatro protocolos. `conversa/contract.ts` define `MensagemChat.content:string`; `requisicao.ts` monta texto em Chat Completions/Messages/GenerateContent/Ollama. `conversar.ts:extrairTexto` seleciona campos textuais. Agir mantém tradução de texto e chamadas de tools em `dialogo.ts`/`vizinho.ts`, não um transporte genérico de mídia. `CapacidadeContexto`/`provedores/server/capacidades.ts` descobrem limites de contexto, não garantias de modalidades. `Attachment` tem só ID/nome/kind; ChatPanel mostra chips; `projecaoTranscript` persiste somente essa metadata. Não existe ledger/armazenamento multimodal funcional por causa desses chips.

Há `components/ImagePreview.tsx` no editor e ReactMarkdown em ChatPanel, úteis para reaproveitamento de apresentação por porta; markdown que mostre URL externa não demonstra saída estruturada/durável de mídia. Não autorizam importar internos congelados do Explorer. HTML/iframe genérico não é visualizador seguro de conteúdo não confiável. Não foi encontrado pipeline de saída que materialize imagem/áudio/vídeo/arquivo do provedor e os restaure no histórico. O teste `iconLabels.test.ts` restringe tags de imagem nas superfícies: a futura integração precisa de exceção focal comprovada para **conteúdo**, mantendo a proibição de usar imagens como ícones. Não alterar esse teste ou o componente nesta rodada.

Leitura das APIs abaixo é documental, sem chamadas de inferência, credenciais ou testes de conta. Não substitui prova no par modelo/endpoint realmente configurado. Documentação foi consultada em 13/11/2026; revalidar na implementação.

## 2. Matriz por protocolo e provedor

| Provedor cadastrado / rota atual | Capacidade documental verificável | Consequência técnica e limite |
|---|---|---|
| **OpenAI / `/chat/completions`** | Entradas visuais por partes; arquivos PDF por `file_data/file_id` quando modelo/API suportarem; áudio de entrada/saída em modelos apropriados, com configuração específica. [Visão](https://developers.openai.com/api/docs/guides/images-vision), [arquivos](https://developers.openai.com/api/docs/guides/file-inputs), [áudio](https://developers.openai.com/api/docs/guides/audio-chat-completions). | Não atribuir ao Chat Completions todas as capacidades de Responses. A documentação consultada distingue seus formatos de arquivos. Geração de imagem/vídeo tem rotas próprias: [imagem](https://developers.openai.com/api/docs/guides/image-generation), [vídeo](https://developers.openai.com/api/docs/guides/video-generation). Essas rotas não existem no adaptador atual. Implementá-las exige subentrega especificada, sem trocar o alvo silenciosamente. |
| **Anthropic / `/messages`** | Blocos de imagem com fontes próprias e PDFs via bloco `document`, com restrições de formato/tamanho/modelo. [Vision](https://platform.claude.com/docs/en/build-with-claude/vision), [PDF](https://platform.claude.com/docs/en/build-with-claude/pdf-support). | Codificar/decodificar blocos, não strings de nomes. As páginas comprovam entradas; não estabelecem geração nativa de imagem/áudio/vídeo nessa rota. Não inventar tal saída nem usar ferramenta/serviço de geração externa sem autorização. |
| **Gemini / `streamGenerateContent`** | Vídeo pode ser entrada por inline ou referência administrada; existem modelos/representações para imagem e fala de saída. [Vídeo de entrada](https://ai.google.dev/gemini-api/docs/video-understanding), [imagem](https://ai.google.dev/gemini-api/docs/image-generation), [fala](https://ai.google.dev/gemini-api/docs/speech-generation). | `parts` precisam preservar texto, bytes e metadata. A geração de vídeo tem contratos/rotas próprios que variam com o modelo: [guia atual](https://ai.google.dev/gemini-api/docs/video). Não presumir que o endpoint de texto atual gera vídeo ou que exemplos antigos de outro modelo continuam válidos. |
| **Ollama / `/api/chat`** | Modelos de visão aceitam `images` com bytes base64 na REST e texto associado. [API de visão](https://docs.ollama.com/capabilities/vision). | Pode funcionar offline com modelo local que suporte visão. Não deduzir áudio/vídeo/generação de mídia do fato de ser Ollama. Discovery/model metadata e versão do servidor precisam de validação específica; sem lista universal de capacidade por nome. |
| **NVIDIA / formato openai-chat** | Catálogo oficial separa endpoints multimodais, modelos e, em alguns casos, polling. [Referência NVIDIA](https://docs.api.nvidia.com/nim/reference/multimodal-apis). | Compatibilidade de envelope não garante codecs ou toda modalidade; qualificar por modelo/implantação e rota. A API específica pode exigir adapter adicional dentro da Casa atual. Nenhum download de runtime NIM faz parte desta arquitetura local. |
| **OpenRouter / formato openai-chat** | Documenta entradas de imagem/PDF/áudio/vídeo e saídas de imagem/áudio, além de geração de vídeo assíncrona, conforme modelo/rota. [Multimodalidade](https://openrouter.ai/docs/guides/overview/multimodal/overview). | Não ativar parsing/OCR/plugins de PDF que o gateway ofereça automaticamente; confirmar o modo efetivo. Pools/roteamento devem manter compatibilidade da requisição inteira. Não selecionar outro modelo para acomodar mídia sem decisão humana. |
| **DeepSeek / formato openai-chat** | A referência consultada já descreve partes `image_url` e `file` no input, além de texto; a resposta assistant descrita é textual. [API atual](https://api-docs.deepseek.com/api/create-chat-completion/). | Não cristalizar a hipótese histórica “DeepSeek é só texto”. O cadastro local usa identificadores antigos de sugestão; não atualizar modelos/configuração nesta rodada. Validar disponibilidade no alvo exato; a documentação não prova suporte desses IDs/deployment nem geração de todas as mídias. |
| **Compatível com OpenAI / base URL livre** | Sem capacidade universal demonstrável a partir do nome do protocolo. | Endpoint pode ser gateway/pool/LiteLLM ou implementação parcial. Estado inicial multimodal desconhecido; usar metadata verificável, documentação específica e prova do adapter. Nunca herdar automaticamente capacidades de api.openai.com. |

As restrições de formato de **cada API** continuam legítimas na transmissão; não são uma whitelist de extensões do **armazenamento do Agent Window**. “API admite arquivo” também não comprova compreensão semântica de qualquer binário. Nenhum quadro acima garante todas as modalidades em todos os modelos.

Para áudio de entrada Gemini, o [guia oficial específico](https://ai.google.dev/gemini-api/docs/audio) também precisa orientar o codec; não confundir suporte a TTS de saída com entendimento de áudio de entrada. Os identificadores de modelos dos exemplos públicos não são novos defaults aprovados do Agent Window.

## 3. Contratos neutros candidatos

Evoluir tipos/portas das Casas atuais. Não criar SDK/runtime de agentes nem outro catálogo de provedores.

```ts
type Modalidade = 'texto'|'imagem'|'audio'|'video'|'arquivo'
type EvidenciaCapacidade = {
  estado:'suportada'|'nao-suportada'|'desconhecida'
  origem:'api'|'documentacao'|'catalogo-versionado'|'teste-do-adaptador'
  consultadaEm:string
  revisao:string
  restricoes:Record<string,unknown> // validadas pelo contrato do adapter
}
type PerfilMultimodal = {
  providerId:string; modelId:string; endpointIdentity:string
  protocolo:string; apiRevision:string; configRevision:string
  entradas:Partial<Record<Modalidade,EvidenciaCapacidade>>
  saidas:Partial<Record<Modalidade,EvidenciaCapacidade>>
  representacoes:string[] // ex.: inline-base64, file-id, uri, streamed-bytes, job-id
  operacoes:string[] // conversa, gerar-imagem etc.; não presumidas pelo nome
}
type ParteMensagem =
 | {partId:string; tipo:'texto'; texto:string}
 | {partId:string; tipo:'artefato'; artifactId:string; modalidade:Modalidade}
 | {partId:string; tipo:'nao-suportada'; codigo:string; modalidadeDeclarada?:string}
type Artefato = {
  artifactId:string; sessionId:string; chatId:string
  messageId?:string; runId?:string; generation?:number; partId?:string
  origem:'upload'|'modelo'; nome:string
  mimeDeclarado?:string; mimeDetectado?:string; modalidade:Modalidade
  bytes?:number; sha256?:string
  papelArmazenamento:'upload-workspace'|'upload-chat'|'gerado-gerenciado'
  estado:'recebendo'|'pronto'|'parcial'|'falhou'|'cancelado'|'limpeza-pendente'
  providerId?:string; modelId?:string; requestId?:string
}
```

`arquivo` é fallback neutro para formato desconhecido, não presunção de capacidade universal da API. MIME declarado não prova conteúdo. Tipo novo/parte desconhecida é preservado como metadata limitada e diagnóstico; nunca convertido com `String(objeto)` e perdido. `bytes`/hash são obrigatórios ao anunciar artefato local pronto. Origem inclui referência da revisão de capacidade e codec usados; credenciais/URLs assinadas não vão ao transcript.

Mensagem persistida tem partes ordenadas + IDs locais. `content:string` legado ganha adapter de leitura como uma parte de texto; não reescrever todos os históricos de uma vez. Tool calls/resultados preservam o canal já existente e não são executados por parecerem uma parte de conteúdo. Mídia gerada não cria aprovação de filesystem ou instrução de sistema.

Provedores continua dono de identidade/configuração e metadata de capacidade; adaptar `CapacidadeContexto` por composição com `PerfilMultimodal`, sem confundir token budget com visão. Conversa/Agir continuam donos da codificação/chamada/normalização por protocolo. Prefeitura injeta storage e contexto; UI recebe handles/projeções. Nenhum componente importa internals de outro bairro.

## 4. Capacidade efetiva e decisão por anexo

Capacidade efetiva = suporte do modelo/implantação **e** rota/API **e** codec implementado no Agent Window **e** representação/limites válidos para o arquivo. Metadata pública é evidência, não teste de inferência. Estado desconhecido não é suporte; ação manual do usuário não pode inventar codec ausente ou modificar evidência API como se fosse fato.

Chave de cache inclui provider/model exatos, identidade normalizada do endpoint, versão da API, revisão de configuração/adapter e destinos conhecidos de pool. Não guardar token na chave. Revalidar na admissão, reutilizando a fronteira de Provedores que já impede troca de configuração no meio da chamada. Em pool, usar somente interseção demonstrada ou contrato fixo do endpoint; se destinos/representação forem incertos, informar desconhecido, sem escolher o backend mais conveniente.

Estados distintos na UI/registro: **armazenado**, **selecionado para envio**, **codificado**, **aceito pela API**, **resposta recebida**, **não enviado por limitação**, **falhou**. “Aceito pela API” não prova que a IA compreendeu. O plano de envio contém quais partes/handles serão transmitidos e qual evidência sustentou a decisão.

Se não houver suporte, conservar o arquivo e explicar a limitação do alvo/adapter, sem bloquear o armazenamento. Para prosseguir com texto ou outros anexos suportados, obter escolha explícita de enviar sem aquele conteúdo; não omitir silenciosamente nem substituir por seu nome e afirmar análise. Troca de modelo é explícita; revalidar todos os anexos após troca. Nunca enviar a arquivo/serviço remoto só para descobrir capacidade sem especificação/autorização.

Nenhuma conversão automática, OCR, ASR, transcodificação, extração de ZIP, execução de código ou chamada a outro modelo como “fallback”. Decodificar o envelope de transporte/bytes conforme codec especificado é distinto de interpretar conteúdo; qualquer transformação de mídia deve estar explicitada na subentrega correspondente.

## 5. Armazenamento universal e limites técnicos

Aceitar qualquer extensão e MIME, inclusive ausência/contradição e binários desconhecidos, dentro das políticas de tamanho/integridade/disco. Executáveis e compactados podem ser guardados **como bytes inertes**; não abrir automaticamente, importar biblioteca, extrair, executar ou gerar preview ativo. Nome de arquivo é label saneado, nunca caminho de autoridade.

Mantêm-se os destinos C: upload externo workspace em `workspaceRoot/uploads`, inclusive para worktree legado; Chat em `getAppDir()/uploads/chats/<sessao>/<chat>/...`. Mesma porta/lifecycle/ledger do armazenamento, sem segundo sistema de blobs. Referência comprovada de arquivo já no workspace continua possível; input File do browser não prova caminho original.

**16 MiB não é limite geral de upload.** Continua sendo fato do endpoint JSON de sessão legado, que não deve carregar blobs/base64 de mídia. Upload binário, leitura/range e recebimento de saídas usam streaming/backpressure, reserva de bytes e cancelamento, separados do snapshot JSON.

Política técnica obrigatória antes da ativação: máximo local por arquivo/transferência, quota por conversa/perfil ou volume, reserva mínima de espaço livre, transferências em voo e limites por representação. Valores serão justificados por ensaio de IO/memória/recuperação na subentrega, sem herdar arbitrariamente o teto JSON nem precisar aprovar extensão por extensão. Admissão considera bytes já usados/reservados, disco disponível menos reserva e limites locais; transmissão acrescenta os limites conhecidos da API e overhead (por exemplo base64), duração/páginas/resolução quando aplicáveis.

Limite desconhecido/armazenamento sem reserva suficiente impede iniciar ou continuar a transferência com motivo claro. Nunca significa tamanho infinito. Contar bytes efetivos, não confiar em Content-Length, MIME ou compressão declarados. Não extrair para “medir” um arquivo compactado. Erro de disco/liberação de reserva preserva o que já foi confirmado e deixa limpeza pendente visível se necessário.

Reutilizar stage exclusivo/publicação sem overwrite/recuperação de C e G1; mecanismos concretos precisam ser provados no volume suportado. Não usar aprovação de G1 como atestado de que isso já funciona. Não mover/apagar arquivos reais nesta revisão.

## 6. Saídas multimodais, eventos e operações longas

Normalizar respostas em partes; não exigir texto não vazio para declarar resposta válida de imagem/áudio/vídeo/arquivo. Evoluir extratores, resultado final, SSE e o critério de término **nos dois caminhos Conversa/Agir**, com codecs compartilhados por porta adequada, sem criar um terceiro loop. Chamadas de tools, uso de contexto, cancelamento e ordem de partes permanecem distintos.

Eventos candidatos: `part_started`, `text_delta`, `artifact_progress`, `artifact_ready`, `part_failed`, `response_completed`, sempre com run/generation, partId, sequência e identidade de conversa. SSE transmite controle/texto/handles, não um blob ilimitado base64. O decoder escreve bytes progressivamente no storage e anuncia `pronto` somente depois de digest e commit. Repetição/out-of-order não duplica arquivo ou mensagem; eventos tardios de execução cancelada/excluída não reativam identidade.

Operação de geração assíncrona pode usar `jobId`/polling previsto pela **API selecionada**, sob run e cancelamento existentes. Persistir estado mínimo seguro para retomada/consulta, sem repetir geração cara depois de falha incerta. Cancelar localmente não prova cancelamento remoto; mostrar o estado confirmado e possíveis resultados já gerados. Nenhum job/background service novo é requisito universal; cada endpoint precisa de SPEC/adapter.

Remote file ID/URL efêmera não é histórico durável. Materializar a resposta no storage local antes de prometer disponibilidade offline ao reabrir. Se materialização falhar, parte permanece falha/parcial e o restante confirmado permanece acessível; retry deve buscar resultado conhecido, não regenerar automaticamente. Expiração remota não pode apagar artefato local já concluído.

Fetch de saída limita origem/redirects/bytes/tempo pela rota do adapter, sem repassar credenciais a outro host. URL escrita pela IA é referência não confiável, não comando de download automático; vedar SSRF/local network/file URLs fora da política do endpoint. URLs assinadas ficam transitórias; ao reabrir usar artifactId local, sem beacon/download externo silencioso.

## 7. Apresentação, abrir/salvar e ciclo de vida

Renderer neutro por parte: texto atual; imagem passiva; áudio/vídeo com controles e sem autoplay; arquivo com nome/tamanho/tipo/estado e ações reais Abrir/Salvar. Usar mecanismos existentes por contratos e elementos nativos quando adequados. Preview não implica análise pela IA. Codec que o navegador não reproduza tem aviso e download/abertura explícitos; não gerar texto substituto como se fosse o resultado original.

Servir bytes por endpoint de artefato com ownership, MIME validado, `nosniff`, disposição segura e suporte a range limitado para reprodutores. HTML/SVG/scripts ou formato desconhecido não recebem render ativo na origem privilegiada do app; usar download ou sandbox especificada, nunca `innerHTML`/iframe de origem com permissões do workbench. PDF inline só se houver superfície segura definida. Abrir executável exige ação humana explícita/alerta e não é execução automática pelo aplicativo; primeira entrega pode oferecer somente Salvar para esse caso.

Artefatos **gerados gerenciados** ficam, por default proposto, em `getAppDir()/artifacts/<sessao>/<chat>/<artifactId>/...`, também quando a conversa tem workspace. Isso é destino interno da mesma porta, não segundo diretório-base ou novo workspace. Usuário pode salvar cópia no projeto/por download com escolha explícita; a cópia torna-se dado do usuário e não é apagada ao excluir conversa. O modelo não recebe direito de escolher livremente um path de gravação por retornar metadata.

Retenção recomendada sem TTL arbitrário: preservar gerenciados prontos enquanto a conversa existir, inclusive arquivada e após reabrir. Excluir conversa limpa somente gerenciados exclusivos, com ownership/refcount e Lixeira/lifecycle já especificados; cópias explicitamente salvas e uploads em workspace permanecem. Outra conversa com referência viva impede limpar o objeto comum. Não deduplicar globalmente por hash sem preservar ownership. Recovery/cópia registra novas referências ou cópias independentes, não transfere autoridade por ID solto.

Artefatos parciais/cancelados têm política própria: sem anúncio de arquivo completo; preservar/limpar somente por intenção própria validada, nunca varrer diretório de projeto. Cota cheia ao restaurar não apaga automaticamente outputs antigos. Retenção remota segue a API e é informação adicional, não substitui a retenção local. Nenhuma conversão ou purga por idade é autorizada por esta proposta.

D188 continuará protegendo saídas de shell/argumentos/segredos: a formalização futura deve acrescentar a exceção de artefatos de resposta explicitamente recebidos e associados à conversa, sem passar a gravar buffers brutos, áudio de microfone não enviado ou todo o tráfego do provedor.

## 8. Matriz revisada de requisitos e provas

| ID | Requisito | Prova futura exigida |
|---|---|---|
| MM-R01 | Qualquer formato armazenável sem whitelist de extensão | Binário desconhecido, ZIP, executável, mídia e texto guardados byte a byte; nenhum exec/extract/parser automático |
| MM-R02 | Recepção não depende da capacidade do modelo | Modelo textual recebe seleção com binário: arquivo é salvo, status limita interpretação, sem falsa transmissão |
| MM-R03 | Capacidade por alvo/rota/representação e por direção | Pool/endpoint/modelo/config alterados invalidam evidência; input suportado não habilita output automaticamente |
| MM-R04 | Restrições locais e API independentes, medidas | Ultrapassar quota/tamanho/reserva real cancela com diagnóstico; blobs não passam pelo teto JSON legado |
| MM-R05 | Sem conversões/serviços implícitos | Arquivo não suportado não dispara OCR/ASR/transcode/ZIP/tool ou troca de modelo |
| MM-R06 | Mensagem tipada e compatível com texto legado | Roundtrip de ordem/partes/handles; texto antigo permanece idêntico; parte desconhecida não some |
| MM-R07 | Conteúdo nativo transmitido somente quando suportado | Fixtures de cada codec e prova no alvo real autorizado; nome de arquivo não conta como payload de mídia |
| MM-R08 | Saídas texto/imagem/áudio/vídeo/arquivo, inclusive sem texto | Decoders e UI não classificam resposta válida só de mídia como vazia; falha parcial não apaga outras partes |
| MM-R09 | Materialização local antes de disponibilidade durável | URL expira/rede cai/reinício: concluídos continuam; pendentes falham honestamente sem regenerar |
| MM-R10 | Exibição passiva/abrir/salvar e codec desconhecido | Player/preview apropriado ou fallback explícito; HTML/SVG não executa na origem do app; sem autoplay |
| MM-R11 | Ownership/Chat/contexto imutável | Handle de outro chat negado, path textual não lido, storage privado nunca vira cwd/workspace |
| MM-R12 | Retenção e exclusão coerentes | Arquivar conserva; excluir limpa só exclusivos; workspace upload/cópia salva e referência compartilhada sobrevivem |
| MM-R13 | Cancelamento/concor­rência/retry/falhas de disco | Bytes parciais não anunciados prontos; ACK/evento duplicado e job retomado não duplicam conteúdo/custo |
| MM-R14 | Privacidade/proveniência | Origem e estado persistem; credenciais/URLs assinadas/buffers não são transcript ou log; nenhum dado pessoal em fixture |
| MM-R15 | Independência de framework/provedor | Mesmo contrato serve quatro protocolos, adapter ausente informa limite; sem novo runtime/bairro ou SDK obrigatório |
| MM-R16 | Centro e Configurações não bloqueados por todas as modalidades | Storage universal, estados honestos e renderer genérico podem ser homologados com fixtures; cada adapter só anuncia as capacidades efetivamente entregues |

Cada codec precisa testes de requisição/decoder, limites e erros; integração de storage/eventos/reabertura; prova manual no Windows com arquivos sintéticos e, quando autorizado, API real escolhida. Não usar apenas mocks para declarar integração de um provedor homologada. Nenhum desses novos testes foi executado nesta revisão documental.

## 9. Implementação progressiva recomendada

1. **MM-0 — contratos e capacidades:** partes/artefatos, evidências por direção, compatibilidade e testes de domínio. Integra-se ao desenho do centro sem criar store/serviço paralelo.
2. **C-3a — armazenamento universal de entrada:** qualquer formato, workspace/Chat, reservas/stream/ownership/referências e recuperação G1. Sem depender de decoder de todos os formatos.
3. **C-3b — artefatos e apresentação base:** storage de saída, partes/eventos, imagem/players/arquivo, abrir/salvar/reabrir/lifecycle, com fixtures seguras. Texto existente continua; adapter ausente informa limite. Isto permite fechar o centro sem implementar simultaneamente todas as modalidades.
4. **U-1 — Configurações unificadas:** prioridade preservada; mostrar capacidades reais na Casa Provedores, sem falsas opções de ativar codec.
5. **MM-I — entradas nativas por adapter:** começar por imagem e documento nas rotas existentes comprovadas; depois áudio/vídeo onde houver contrato efetivo. Subdividir por protocolo/representação, com homologação individual. Seleção exata de alvo preservada.
6. **MM-O — saídas nativas por adapter:** imagem/áudio nas APIs comprovadas; arquivos e vídeo/job onde documentados. Endpoints adicionais requerem especificação focal/autorização, sem incorporar serviços de conversão. Renderer/ledger já estão prontos e não precisam ser refeitos.

MM-I/MM-O não têm ordem universal entre provedores: priorizar alvo efetivamente configurado e teste disponível, sem mudar modelo pelo usuário. Sua posição após U-1 é recomendação para não atrasar Configurações; pode-se homologar um adapter antes se o proprietário priorizar. A discussão posterior de produto e o retorno à extensibilidade continuam gates separados, não autorização para desenvolver tudo numa rodada.

## 10. Impedimentos e decisões indispensáveis

**Nenhum impedimento arquitetural geral comprovado.** Acesso a modelo/conta/codec/endpoint pode impedir uma integração particular, sem impedir o armazenamento e os contratos universais. Provar e informar cada caso; não prometer modalidade a partir de marca/protocolo.

G1 e a nova direção G2 estão aprovadas, sem nova pergunta sobre extensões ou sobre aceitar binários. Valores operacionais de quota e codec/superfície de cada subentrega serão justificados na SPEC focal e homologados antes de ativação. Não há decisão de produto indispensável adicional para concluir esta revisão. Políticas propostas de retenção local/outputs e o planejamento inteiro ficam sujeitos à avaliação do proprietário, sem execução antecipada.

Parada: atualizar C/F/G e matriz, registrar condições de G1, entregar e aguardar autorização de implementação. Nenhuma alteração de código, canônico, dependência ou dados reais nesta revisão.
