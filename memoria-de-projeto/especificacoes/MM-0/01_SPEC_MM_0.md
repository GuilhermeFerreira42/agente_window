# 01 — SPEC focal MM-0

## Objetivo e limites normativos

MM-0 estabelece uma linguagem comum para texto, referências de arquivos e capacidades de entrada/saída. Geração, upload, download e interpretação serão entregues por C-3a/C-3b/MM-I/MM-O. O requisito universal é **guardar formatos como bytes inertes no futuro e transmitir somente com suporte efetivo**, sem novos serviços implícitos.

**Implementar nesta fatia:**

- Tipos neutros versionados, validação pura e resultados de erro explícitos para partes/artefatos/capacidades.
- Adaptação sem perda do texto legado para uma parte textual e conversão inversa somente quando representável.
- Composição de capacidade efetiva por identidade exata, operação, direção, representação, codec e limites; desconhecido não é suporte.
- Interseção conservadora de destinos conhecidos de pool, sem inferência por alias/modelo/marca.
- Portas/tipos exportados por donos existentes e fixtures que demonstrem compatibilidade e ausência de falsa habilitação.
- Testes, documentação e pacote Windows que comprovem o escopo implementado e suas limitações.

**Fora desta fatia:** rede/discovery multimodal novo, chamada paga, geração, novos endpoints de mídia/upload, SQLite/schema de artefatos/jobs, downloader, path manager, players, conversões OCR/ASR/transcode, tools de geração, plugins/MCP/Ruflo, mudança de modo/permissão, habilitação de mídia no composer ou refatoração geral do App.

## O que deve funcionar ao finalizar

1. O mesmo núcleo de tipos/funções pode ser consumido por Provedores/Conversa/Agir sem import de seus internals nem dependência de framework.
2. Texto antigo mantém exatamente conteúdo, IDs, anexos e eventos já suportados, incluindo reabertura e recuperação. Adaptação é uma visão pura: **não reescreve históricos nem arquivos de dados**.
3. Um teste pode representar resposta só de mídia por referência tipada, em ordem, sem convertê-la em texto vazio ou string de objeto. Isso não significa que a UI atual renderize mídia.
4. Uma capacidade documentada de modelo com codec local ausente continua indisponível. Pool incompleto, configuração alterada ou evidência ausente não viram capacidade positiva.
5. A UI existente continua honesta: nenhuma opção nova de mídia é habilitada só porque há tipos. Fluxo real do chat passa por Agir; provas de não regressão precisam incluí-lo, não apenas `/api/chat`.
6. O contrato não autoriza leitura/gravação por ID ou path e não transporta credencial/base64/URL assinada em metadata de artefato persistível.

## Restrição importante de integração

MM-0 **não ativa um campo `parts` novo nos endpoints/snapshots atuais** sem publicação/projeção/lifecycle correspondentes. Não adicionar uma propriedade a ChatMessage/PedidoChat/PedidoAgir que a projeção atual descarte silenciosamente. O núcleo e a visão compatível são testáveis sem ativar novos payloads de mídia. A ativação fim a fim de partes persistidas fica em C-3b, com evolução aditiva das projeções e gates de crash.

Para evitar contrato isolado sem consumidor conceitual, publicar aliases de tipo neutro nos contratos/barrels apropriados e comprovar atribuição/uso em fixtures de integração entre os donos. Não é exigido um serviço runtime fictício, campo de configuração morto, renderer incompleto ou edição no App para “usar” os tipos.

## Requisitos identificados

| ID | Requisito |
|---|---|
| MM0-R01 | Núcleo neutro e independente de IO/framework |
| MM0-R02 | Partes com identidade/ordem e compatibilidade de texto legado |
| MM0-R03 | Artefato referência/metadata, sem bytes/credenciais/paths de autoridade |
| MM0-R04 | Estado pronto exige tamanho e integridade declarados estruturalmente |
| MM0-R05 | Capacidade por alvo/operação/direção/representação e implementação real |
| MM0-R06 | Evidência stale/desconhecida/manual e pool incompleto não habilitam mídia |
| MM0-R07 | Metadados desconhecidos não são coercidos/apagados como se suportados |
| MM0-R08 | Integração por portas sem segundo contrato/store concorrente |
| MM0-R09 | Fluxo textual/projeções/sessões/Chat imutável preservados |
| MM0-R10 | Sem ativar transporte, armazenamento, geração ou custo de futuras fatias |
| MM0-R11 | Validação isolada, resultados reproduzíveis e baseline nominal |
| MM0-R12 | Documentação distingue implementado/especificado/futuro e aceite humano |

Os contratos de 02 refinam H sem mudar G2. Se forem incompatíveis com direção aprovada ou implicarem nova decisão de produto, registrar o caso e solicitar decisão específica; não escolher silenciosamente outra arquitetura. Detalhes técnicos reversíveis dentro deste escopo não exigem confirmação repetida.