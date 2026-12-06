# 02 — Provedores e descoberta: verificação documental em 16/11/2026

As fontes abaixo foram abertas nesta revisão. São documentação pública, não testes de conta, inferência ou garantia de disponibilidade no endpoint configurado. Nome de modelo não é fundamento de arquitetura; versões/limites devem ser fixados por adapter na futura SPEC.

## OpenAI

A página de [descontinuações](https://developers.openai.com/api/docs/deprecations) registra retirada de DALL-E 2/3 em **12/05/2026** e da Videos API/Sora 2 em **24/09/2026**. Portanto, os antigos gates DALL-E 3 e o exemplo Sora direto não podem ser alvos de nova homologação da API oficial. Catálogo de gateway não comprova que a API direta continue ativa.

A [geração de imagem](https://developers.openai.com/api/docs/guides/image-generation) documenta Images API e ferramenta de geração em Responses. Resultado base64 e eventos parciais existem em contratos específicos. Não aplicar a todos os modelos o schema legado de DALL-E nem exigir URL temporária em todo output. `/chat/completions` atual do Agent Window não implementa Responses.

[List models](https://developers.openai.com/api/reference/resources/models/methods/list) não fornece um perfil completo de modalidades/representações. Falta desse perfil não torna impossível qualquer descoberta: combinar documentação versionada, metadata confiável disponível e configuração explícita, mantendo desconhecido quando insuficiente.

[Speech](https://developers.openai.com/api/reference/resources/audio/subresources/speech/methods/create) documenta `/v1/audio/speech`, formatos e limites por contrato; os aliases antigos de TTS já têm depreciação anunciada. Não truncar entrada silenciosamente ou embutir limite de um modelo como regra universal. Escolher alvo ativo na futura SPEC.

## Google

[Deprecations](https://ai.google.dev/gemini-api/docs/deprecations?hl=en) registra `gemini-2.0-flash` retirado em **01/06/2026** e `imagen-3.0-generate-002` em **10/11/2025**. O Gemini 2.0 genérico não é o antigo modelo específico de preview de imagem. Nenhum deles deve ser o alvo inaugural da investigação revisada.

A [documentação de imagem](https://ai.google.dev/gemini-api/docs/image-generation) descreve modelos próprios de geração e partes inline. Já a [Live API](https://ai.google.dev/gemini-api/docs/live-api/capabilities) tem contrato e restrições próprios de áudio. Não inferir que `TEXT+IMAGE`, `TEXT+AUDIO`, TTS e voz full-duplex sejam capacidades intercambiáveis de qualquer Gemini.

[Models](https://ai.google.dev/api/models) permite listar modelos e métodos. `generateContent` por si só não prova uma modalidade de saída. Não usar heurística por prefixo `gemini-*`: isso contrariava o próprio princípio D198/H. Não foi ensaiado suporte de uma conta Google.

## OpenRouter

As rotas dedicadas **não são invenção**: o [mapa oficial](https://openrouter.ai/blog/insights/every-modality-one-api/) documenta `/api/v1/images`, `/api/v1/videos` e `/api/v1/audio/speech`, além das rotas de chat. A [submissão de vídeo](https://openrouter.ai/docs/api/api-reference/video-generation/submit-a-video-generation-request) retorna job e polling; não confundir os endpoints do gateway com os da OpenAI ou Google.

A [listagem atual](https://openrouter.ai/docs/api/api-reference/models/list-all-models-and-their-properties) expõe `architecture.output_modalities`, filtros e endpoints. Isso é evidência documental, não autorização, codec ou prova de execução no deployment. [Endpoints do modelo](https://openrouter.ai/docs/api/api-reference/endpoints/list-all-endpoints-for-a-model) e [vídeo](https://openrouter.ai/docs/guides/overview/multimodal/video-generation) complementam a descoberta. Schema pode evoluir: registrar versão/data e campos efetivamente usados; não apresentar um JSON montado como captura de API autenticada.

## LiteLLM / endpoint compatível

O [gerenciamento de modelos](https://docs.litellm.ai/docs/proxy/model_management) documenta metadata consultável por `/model/info`; não existe somente um arquivo estático. Os [endpoints suportados](https://docs.litellm.ai/docs/supported_endpoints) incluem modalidades adicionais, sujeitas ao deployment. Metadata pode ser administrada/configurada: não prova capacidade por si só. A evidência deve representar todos os destinos de um pool, preservando a seleção exata e a interseção conhecida (D198). Sem informação de um destino, desconhecido; sem codec local, indisponível.

## Outros descritores atuais

- [Anthropic](https://platform.claude.com/docs/en/models/overview): documentação consultada descreve entrada texto/imagem e saída texto/tools. Código SVG/HTML é texto, não geração binária nativa. Tool externa é possibilidade, não capacidade nativa do modelo.
- [NVIDIA Visual GenAI NIM](https://docs.nvidia.com/nim/visual-genai/latest/api/openai-image-generation.html): há superfícies específicas de imagem; um cadastro NVIDIA textual não prova acesso a esses serviços. Não instalar NIM nem torná-lo dependência do produto.
- Ollama: o adapter local atual do Agent Window só trata texto. A documentação `/api/show` não pôde ser confirmada nas URLs tentadas nesta rodada; não se usa essa falha de acesso como prova de inexistência. Um campo de arquitetura/contexto não demonstra ausência universal de outros modos. Sem adapter/metadata comprovados, saída de mídia fica desconhecida/não implementada.
- DeepSeek e `openai-compat`: respeitar o endpoint configurado. Não supor mídia pelo protocolo OpenAI-compatible nem exclusividade textual universal por marca. O gateway pode expor operações diferentes, que exigem adapter próprio comprovado.

## Regra recomendada de capacidade efetiva

Modelo/deployment + operação/rota/API + direção + representação + codec implementado + limites locais/API + configuração/autorizações. Cache por identidade exata, revisão de configuração/adapter/API e destinos do pool, sem token na chave. Mudança invalida evidência. Declaração manual não cria codec nem sobrepõe um não-suporte comprovado.

Catálogo versionado é uma fonte possível, não único caminho obrigatório por marca. Não deduzir custo apenas de `pricing.image`: unidades, resolução, duração, tentativas, uso final e revisão do preço precisam ser conhecidos. Valores monetários do material original foram retirados como referência operacional não revalidada.