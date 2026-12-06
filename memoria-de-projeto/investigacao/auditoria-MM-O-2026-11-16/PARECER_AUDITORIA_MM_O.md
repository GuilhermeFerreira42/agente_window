# Parecer independente — investigação MM-O e preparação da MM-0

Codex · 16/11/2026 · produto `775e4a6e288b2d343543f254b63ac2e24dcc4d75` · branch `0f2e5de2-agente-window`.

## Resultado e mudança de autorização

**Material originalmente recebido: REPROVADO.** Os problemas abaixo impediam tratá-lo como base consolidada e tecnicamente verificada, sobretudo alvos descontinuados e fluxo de integração incorreto. Não são divergências de estilo.

Depois de iniciada a auditoria, o proprietário autorizou **corrigir a investigação**, preservando originais, sem iniciar MM-0 e sem levantar ainda sua SPEC definitiva. Foram revisados os oito documentos e criado um adendo 07 explicitamente novo. **Versão corrigida: APROVADO COM RESSALVAS para o levantamento das especificações**, começando pela MM-0. Não é implementação autorizada, SPEC formal aprovada ou homologação de integração externa.

A minuta `00_LEVANTAMENTO_DE_SPECS_MM_O.md` e o adendo 07 anterior citados no pedido não constavam da pasta, inclusive após nova conferência. Logo, **a minuta não pôde ser auditada**. O adendo criado agora não simula recuperação do anterior. A avaliação dos contratos é um mapa crítico de requisitos/lacunas, não homologação de schemas que não foram fornecidos.

## Método e inventário

Oito arquivos originais em `../fatia_MM-0/` foram copiados antes de editar para `originais/`; seus hashes estão em `INVENTARIO_ORIGINAL.json`. As localizações de alegações relevantes estão em `LOCALIZACOES_ORIGINAIS.txt`. Arquivos de produto inspecionados têm hashes em `FONTES_PRODUTO.json`.

Confronto: código atual, canônicos 01/02/03/04/05 D198 e estados/limites 06/08/09, planejamento C/H/F da revisão G1/G2, e fontes locais das cinco referências nos SHAs registrados em 06. Foram abertas fontes oficiais de provedores e de segurança/HTTP, sem API autenticada nem inferência. Declarações de disponibilidade são documentais e datadas; não foram convertidas em prova de conta.

Nenhuma alteração de código de produção, canônico, dependência, dado real, projeto externo ou branch de produto. Sem teste/build/framework iniciado nesta auditoria; não há fundamento para rodar bateria de produto apenas por editar pesquisa externa. A skill de memória operacional foi aplicada externamente; não virou requisito M1–M8.

## Achados sobre os originais

Os documentos 01–06/Relatório abaixo significam os **snapshots em originais/**, para evitar que a localização passe a apontar para texto corrigido. “Bloqueante” refere-se à conclusão de maturidade do material original; riscos em serviços futuros não são vulnerabilidades comprovadas do produto atual.

| ID / severidade / natureza | Localização e evidência independente | Impacto e correção recomendada | Decisão |
|---|---|---|---|
| A01 — **bloqueante**, contradição comprovada | 02 §2.1 reconhece depreciação; 05 §3/.1/.4 e Relatório §§6/8 ainda exigem DALL-E 3/Gemini 2.0. Fontes oficiais registram retirada desses alvos | Gates inviáveis na API direta; retirar modelos encerrados do caminho inaugural, escolher alvo ativo por conta/rota e não por nome arquitetural | Correção técnica feita; primeiro alvo futuro é decisão humana |
| A02 — **bloqueante**, incompatibilidade comprovada | 03 §1.2/3.2 e 05 .4 miram só Conversa `/api/chat`; App:2149 envia por `iniciarAgirReal`, `/api/agir`, e `agir/server/vizinho.ts` tem codec próprio | Alterar um parser não entrega saída multimodal na UI real; mapear ambos os contratos e integrar o fluxo efetivo | Técnica, corrigida na investigação |
| A03 — **alto**, ambiguidade comprovada | Relatório §§4/5 chama materializador comum de C-3b, mas 01 §3.1 e 05 .1 atribuem à MM-O gravação/materialização direta; storage de C-3a fica separado | Risco de dois mecanismos de publicação/ownership. Um serviço de artefatos; adapter/orquestração fornecem origem/semântica, serviço executa ingestão segura e publicação | Recomendação técnica candidata, não decisão aprovada |
| A04 — **alto**, lacuna de confiabilidade | 03 §4 salva job somente após receber ID remoto; 04 §3 promete limpeza/cancelamento por AbortController. H §6 já distingue cancelamento remoto e custo | Crash entre efeito remoto e registro pode repetir geração; cancel local não prova remoto. Intenção antes do efeito, resultado incerto, retry do resultado e reconciliação; não prometer exactly-once sem contrato remoto | Técnica; política de gasto exige decisão humana |
| A05 — **alto**, lacuna contratual | Originais citam job/ledger/eventos sem contrato de revisão/mutation/part/run, conflito, crash entre disco/SQLite/JSONL ou coordenação de exclusão. Produto tem P-B/P-C, não ledger multimodal | Eventos duplicados, referências pendentes ou worker tardio podem inconsistir/recriar conteúdo. Reusar fila/intent/ACK/tombstone com extensão focal e gates de crash | Técnica; especificação ainda necessária |
| A06 — **alto**, autorização não demonstrada | 04 §4 e 05 .5 tratam CartaoFerramenta como barreira suficiente; `agir/server/agir.ts:197` só pede aprovação via `ehMexida`, e `rotas.ts:599,651` distingue modos/grants | Nova tool paga não herda segurança de um componente visual; definir política server-side por operação e consentimento vinculado a alvo/parâmetros/custo | Humana para política; técnica para implementação posterior |
| A07 — **alto**, inconsistência de capacidade | 02 §3.2 admite heurística de versão Gemini, §4 exige catálogo por marca; Relatório §2 diz que só OpenRouter descobre. D198/H exigem identidade/evidência; LiteLLM `/model/info` é consultável | Inferência por nome/checkbox pode anunciar mídia sem codec; distinguir suporte do modelo, rota, pool, representação e implementação. Metadata não habilita sozinha | Técnica, corrigida |
| A08 — **alto**, risco potencial de conteúdo ativo | 04 §1.2 apresenta iframe allow-scripts/allow-forms+csp como receita e img como proteção universal; CSP de iframe é de disponibilidade limitada | Origem opaca não bloqueia toda rede/navegação. Retirar exemplo ativo como default; download inerte, preview passivo e SPEC específica para HTML interativo | Técnica para default; superfície interativa futura é produto |
| A09 — **alto**, segurança incompleta | 04 §§1.1/1.3: wildcards de nuvem, UUID “impossível traversal”, pouca separação de alvo local autorizado e URL de output | UUID não autoriza; wildcard não prova tenant; redirects/DNS/credenciais e ownership precisam política efetiva por conexão. Separar serviço local configurado de output remoto arbitrário | Técnica, requisitos corrigidos; sem exploração do produto |
| A10 — **médio**, reuso não disponível | 01 §4 e 05 .1/.2 tratam `cabecalhosBase`, `criarSinalConversa` como componentes diretamente reutilizáveis; são funções privadas em requisicao:17 e conversar:148; adapter Gemini citado em 06 não existe naquele caminho | Evitar import de internos/refatoração acidental; reuso por porta/extração focal, sem inventar export ou adapter instalado | Técnica, corrigida |
| A11 — **médio**, exagero de evidência externa | 06: Media.Asset “seguro”, cache e pipeline completo; present “entregável durável”; Ruflo descartado globalmente por um arquivo Map | Asset bufferiza e cache é por instância; present não copia arquivo; Ruflo tem outros backends. Limitar afirmação ao que o arquivo prova, sem atribuir ledger/SSRF/imutabilidade | Técnica, corrigida e SHAs registrados |
| A12 — **médio**, exemplo HTTP inválido | 03 §5 usa parseInt/split sem validar sufixo, faixa fora do arquivo, intervalo invertido ou múltiplo | NaN/Content-Length inválido/206 incorreto. Remover snippet como receita; especificar Range/HEAD/416 e política de múltiplos conforme RFC | Técnica, corrigida documentalmente |
| A13 — **médio**, políticas sem prova | 04 §2/4 fixa quotas/timeouts/preços; 05 .2 aceita fragmentar/truncar TTS; 03 usa “85%” reuso | Números sem ensaio e transformação podem aumentar custo/mudar conteúdo. Separar proposta de fato; limites por adapter e escolha explícita, sem truncamento automático | Técnica para medir; humana para transformação/custo |
| A14 — **médio**, cobertura/transferência incompletas | Caminho de pesquisa diferente do recebido; 07/minuta ausentes; nenhuma fonte oficial ligada às afirmações principais do original; base sem SHA | Não se pode auditar minuta ou disponibilidade só por status “comprovado”. Inventariar e preservar material, registrar data/SHA/fontes e lacunas | Correção técnica feita; minuta não avaliada |

As correções são **documentais**. Não se declara nenhum recurso MM-O implementado ou um defeito desses corrigido no runtime.

## Fronteira recomendada e reuso

MM-0 só contratos/evidência/compatibilidade; C-3a/C-3b são incrementos do mesmo serviço de artefatos; MM-I codifica entrada; MM-O traduz geração e coordena operação remota. Materialização segura fica na porta compartilhada: adapter fornece origem e autenticação transitória com escopo, serviço valida/download/stage/hash/publicação/ownership, prefeitura injeta. Pode-se implementar extensão de ingestão remota na .1 mantendo seu dono, sem exigir todos os players antes de imagem.

A atual persistência tem fila, CAS/mutation, ACK e tombstone reaproveitáveis, mas não tem atomicidade pronta para disco+ledger+JSONL de mídia. Projetar a coordenação e recovery na mesma infraestrutura, não outro log/event bus. Um registro de operação remota e vários artefatos no mesmo banco não são duplicação: representam identidades/lifecycles diferentes. O produto textual e o Bairro 1 devem continuar funcionando sem provedor/novo adapter.

Os contratos mínimos, memória/projeção/digest e observabilidade constam em **03 da versão revisada**. A matriz separa inexistência atual de nova proposta. Não aumentar App.tsx; integração por donos/portas, preservando aliases/modelo exato, Chat sem raiz e isolamento de sessão. Nenhuma dependência de Ruflo ou framework adicional é necessária.

## Cinco microfatias

A divisão por imagem, fala, vídeo, saída nativa e tools é útil; a cadeia numérica não é dependência universal. A **05 revisada** explicita objetivo, reuso, componentes novos, dependências, riscos/gates e homologação individual. Vídeo é independente de streaming conversacional. Saída nativa depende da ingestão comum, não do adapter DALL-E. Tools podem consumir a primeira operação funcional sem aguardar áudio; não dependem de E1–E6 quando nativas. Realtime bidirecional não deve entrar por analogia com Qwen.

Ordem recomendada é incremental e sujeita à prioridade do proprietário; não reabre a sequência C/F aprovada nem autoriza antecipação. Antes de MM-O, levantar MM-0, porta de artefatos e subconjuntos de C-3a/C-3b. Homologação com fixtures e integração de módulos é distinta de teste posterior autorizado no provedor real e de aceite humano.

## Fontes externas: o que foi confirmado

- [OpenAI deprecations](https://developers.openai.com/api/docs/deprecations): retirada DALL-E 3 em 12/05/2026 e Videos/Sora 2 em 24/09/2026. [Image generation](https://developers.openai.com/api/docs/guides/image-generation) e [Speech](https://developers.openai.com/api/reference/resources/audio/subresources/speech/methods/create): contratos atuais por operação, não um schema universal legado.
- [Google deprecations](https://ai.google.dev/gemini-api/docs/deprecations?hl=en), [imagem](https://ai.google.dev/gemini-api/docs/image-generation) e [Live](https://ai.google.dev/gemini-api/docs/live-api/capabilities): separar modelos de imagem, TTS e realtime. Não afirmar suporte genérico por família Gemini.
- [OpenRouter catálogo](https://openrouter.ai/docs/api/api-reference/models/list-all-models-and-their-properties) e [submissão de vídeo](https://openrouter.ai/docs/api/api-reference/video-generation/submit-a-video-generation-request): descoberta/rotas documentadas; não provar deployment/custo/autorização por metadata.
- [LiteLLM metadata](https://docs.litellm.ai/docs/proxy/model_management), [Claude](https://platform.claude.com/docs/en/models/overview) e [NVIDIA NIM](https://docs.nvidia.com/nim/visual-genai/latest/api/openai-image-generation.html): escopos específicos documentais; cadastro textual não ativa todos os serviços. Ollama: URLs de documentação tentadas não confirmadas; não generalizar inexistência.
- [OWASP SSRF](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html), [MDN CSP iframe](https://developer.mozilla.org/en-US/docs/Web/API/HTMLIFrameElement/csp) e [RFC 9110 §14](https://www.rfc-editor.org/rfc/rfc9110.html#section-14): fundamentam a revisão de segurança/entrega. Não houve prova dinâmica de ataque.

Consultar novamente ao especificar/ativar cada adapter. Não houve chamada de inferência, verificação de preço por conta ou acesso a credenciais. Ausência de um campo em listagem não é evidência de não suporte do deployment.

## Decisões e encerramento

Dependem do proprietário: primeiro alvo/conta real futura, política de custo/consentimento e eventual preview interativo ou alteração de prioridade. Não dependem de nova decisão de produto: corrigir referências incorretas, respeitar ownership, descrever identidade/recovery, validar Range e preservar separação modular. G2 sobre qualquer formato inerte já está aprovada.

**Parecer final da investigação corrigida: APROVADO COM RESSALVAS.** Ressalvas: minuta não recebida, contratos técnicos ainda por especificar/aprovar, integrações/limites/preços reais não testados. Isso permite levantamento controlado das especificações; impede declarar prontidão de implementação ou homologação de provedor. MM-0 não foi iniciada; canônicos e fontes permanecem intactos. Aguardar avaliação do proprietário.