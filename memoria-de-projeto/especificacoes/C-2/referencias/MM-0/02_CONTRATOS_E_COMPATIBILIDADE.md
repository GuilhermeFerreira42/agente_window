# 02 — Contratos e compatibilidade da MM-0

Este é o recorte normativo a implementar. Interfaces podem ser divididas em arquivos, mas sem duplicar definições entre casas. Tipos de domínio não importam React, Node, filesystem, SDK, servidor ou internos de Provedores/Conversa/Agir.

## 1. Envelope, identidades e validação

Envelope de mensagem neutra: `versao:1`, `messageId:string`, `partes:readonly ParteMensagem[]`. Partes têm `partId` não vazio e único **dentro da mensagem**, ordem dada pelo array, sem reordenação por modalidade. IDs existentes são preservados como strings opacas; não impor UUID novo aos históricos legados.

```ts
type Modalidade = 'texto' | 'imagem' | 'audio' | 'video' | 'arquivo'
type DirecaoMultimodal = 'entrada' | 'saida'
type ParteMensagem =
  | { partId: string; tipo: 'texto'; texto: string }
  | { partId: string; tipo: 'artefato'; artifactId: string; modalidade: Modalidade }
  | { partId: string; tipo: 'nao-suportada'; codigo: string; tipoOriginal?: string }
type ResultadoValidacao<T> =
  | { ok: true; valor: T }
  | { ok: false; codigo: string; caminho?: string }
```

Arrays/objetos recebidos como unknown precisam validação real: não confiar em casts, protótipos herdados, `any`, `as unknown as`, versão faltante/futura ou número não finito. Resultado público tem código e caminho estrutural, sem ecoar payload privado. Não usar String(objeto), conteúdo HTML ou texto bruto de erro como fallback. Funções não mutam entrada, não usam relógio/aleatoriedade implícitos nem geram IO.

Validador de escrita v1 rejeita versão/tipo/campo desconhecido ou conteúdo inválido com diagnóstico; não retorna sucesso depois de descartar campos. Leitura futura de conteúdo desconhecido poderá apresentar parte `nao-suportada`, mas **preservará o original sem reescrevê-lo**. MM-0 só define o fallback e o erro; não regrava discos antigos. Um payload não reconhecido não se torna tool/instrução nem é executado.

## 2. Artefato: metadata segura, sem autoridade

Base do contrato: `versao:1`, `artifactId`, `sessionId`, `chatId`, `origem:'upload'|'modelo'`, `nome` como label, `modalidade`, `papelArmazenamento:'upload-workspace'|'upload-chat'|'gerado-gerenciado'`. Vínculos opcionais `messageId`, `partId`, `runId`, `generation` preservam os significados existentes; geração, quando presente, é inteiro seguro não negativo. Mime declarado/detectado e IDs de provedor/modelo/requisição são metadata opcional, não prova de acesso.

Estados:

- `pronto`: exige `bytes` inteiro seguro >=0 e `sha256` hexadecimal canônico minúsculo de 64 dígitos; tipo TypeScript e validador runtime devem impor ambos.
- `recebendo|parcial|falhou|cancelado|limpeza-pendente`: podem não ter tamanho/hash final; não devem ser apresentados como arquivo concluído.

MM-0 valida **estrutura**, não comprova que um arquivo existe, que seu hash foi calculado ou que o chamador o possui. A porta real de armazenamento fará isso em C-3a/C-3b. SHA não é ID de autorização e deduplicação global não faz parte desta fatia.

Proibidos nesse DTO: bytes/base64/stream, URL remota ou assinada, caminhos físicos/cwd, apiKey/headers/cookies ou tokens de capacidade. Campos extras de transporte não são aceitos como metadata persistível. `nome` nunca monta caminho. Nenhum método de leitura/download/exportação é implementado nesta fatia.

## 3. Identidade de capacidade

`IdentidadeAlvoMultimodal` contém: providerId, modelId, endpointIdentity, protocolo, apiRevision, configRevision, adapterRevision e, se for pool, revisão/IDs dos destinos elegíveis conhecidos. Todos são dados explícitos fornecidos pelo dono da configuração. Não derivar capacidade do nome, normalizar case de modelId, guardar credencial na chave ou inventar revisão para configuração real sem fonte.

`endpointIdentity` é identificador seguro/opaco, não URL assinada/token. MM-0 não cria nem persiste uma nova revisão de Provedores: define e testa o contrato da identidade; o produtor dessa identidade será ligado na fatia que ativar a descoberta. Chaves determinísticas podem serializar tupla ordenada de campos públicos; não precisam de hash/crypto/Node. Destinos como conjunto têm ordem canônica sem alterar seus identificadores.

Evidência: estado `suportada|nao-suportada|desconhecida`, origem `api|documentacao|catalogo-versionado|declaracao-manual|teste-do-adaptador`, revisão da fonte, consultadaEm explícito e identidade à qual se refere. Data deve ser válida; relógio atual, se necessário, entra como argumento. Não instituir TTL arbitrário; obsolescência é decidida por identidade/revisões e política explícita recebida.

`PerfilMultimodal` agrega evidências por **operação + direção + modalidade + representação**, sem confundir contexto/tokens com mídia. Operação é identificador neutro; exemplos iniciais são conversar, gerar-imagem, gerar-fala e gerar-video, sem presumir todas implementadas. Representação identifica texto, inline-base64, bytes, stream, file-id, URI ou job conforme contrato; aceitar um nome no tipo não habilita codec.

Restrições precisam unidade e semântica: máximo de bytes/caracteres/duração etc., quando a operação exigir. Validador rejeita NaN/infinito/negativos e unidade incompatível. O valor zero não pode virar limite ilimitado por truthiness. Não reutilizar 16 MiB do snapshot de sessão como limite universal de mídia. Parâmetros finos de cada API e valores de quota são das futuras fatias, não catálogo hardcoded da MM-0.

## 4. Decisão efetiva e pool

`avaliarCapacidadeEfetiva` recebe alvo atual, pedido de operação/direção/modalidade/representação, evidências e declaração explícita do codec local implementado para essa combinação. Retorna `estado:'disponivel'|'indisponivel'|'desconhecida'` e códigos de motivo; nunca inicia transmissão.

Ordem de decisão obrigatória:

1. Evidência negativa aplicável ou codec comprovadamente ausente/incompatível → indisponível com motivo.
2. Identidade/config/API/adapter/destinos mudados, perfil ausente ou evidência insuficiente → desconhecida. Não aproveitar perfil de outro modelo/endpoint ou de versão antiga.
3. Declaração manual isolada não comprova suporte remoto nem cria codec. Não sobrepõe negativo verificado. Pode ser armazenada como origem distinta, sem selo de confirmação.
4. Limite relevante excedido → indisponível. Limite/medida necessário mas desconhecido → desconhecida; não tratar como infinito.
5. Disponível somente se evidência positiva verificável, identidade atual, codec específico e todos os limites relevantes forem satisfeitos.

Pool: só admitir se **cada destino elegível conhecido** satisfaz a mesma combinação. Destino ausente/desconhecido torna o pool desconhecido; um destino explicitamente incompatível impede disponibilidade. Interseção dos máximos conhecidos, nunca o maior teto nem somente o membro favorável. Lista de destinos incompleta ou vazia com identidade pool não prova disponibilidade. Não trocar rota/modelo ou usar fallback oculto para acomodar o pedido.

## 5. API pública mínima e compatibilidade

| Export de domínio | Comportamento obrigatório |
|---|---|
| `adaptarMensagemLegada` | Recebe identidade e content textual; produz envelope v1 com uma parte de texto, ID determinístico derivado da identidade e índice; não muda campos da mensagem original |
| `projetarTextoLegado` | Concatena partes textuais na ordem e sem trim; retorna falha explícita se houver parte não textual, nunca nome de arquivo no lugar dos bytes |
| `validarMensagemMultimodal` | Resultado tipado, identidade/ordem/versão e partes válidas; duplicatas e unknown inválido não passam |
| `validarArtefato` | DTO estrito e invariantes de estado, sem atestar acesso físico |
| `mesmaIdentidadeMultimodal` | Comparação determinística dos campos e conjunto canônico de destinos/revisão |
| `avaliarCapacidadeEfetiva` | Regra acima, sem marca/modelo especial nem IO |
| `comporCapacidadeDePool` | Interseção por identidade/combinação; ausência de evidência permanece explícita |

Conservar `MensagemChat.content:string`, `MensagemAgir.conteudo`, ChatMessage e Attachment atuais no caminho ativo. Barrels podem reexportar os novos tipos como contrato neutro **sem tornar parte de mídia aceita pelo parser textual**. Não exigir novos campos obrigatórios em históricos, ProvedorConfig ou endpoints existentes. Texto com Unicode, múltiplas linhas, string vazia e espaços deve fazer roundtrip byte a byte na representação textual. Mensagens de ferramenta ficam no canal próprio; erro/cancelamento/transcript não são convertidos em mídia.