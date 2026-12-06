# Contratos e estados da C-3b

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
