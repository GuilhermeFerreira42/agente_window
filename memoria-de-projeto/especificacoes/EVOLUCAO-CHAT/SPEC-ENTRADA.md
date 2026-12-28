# SPEC candidata — entrada de arquivos e referências

28/12/2026. Base arena@db46292. [Arquitetura](ARQUITETURA.md) e [situação do pacote](COMECE_AQUI.md). Não implementar antes das decisões de produto.

## Objetivo e limites

Arrastar arquivos do Windows ou do Explorer interno, selecionar com @ e colar arquivos/imagens devem produzir itens identificados no campo de mensagem, tanto na landing quanto na conversa. Reaproveitar o fluxo de anexos, recibos e autorização.

Enviar é uma ação explícita posterior. Arquivo recebido, publicado e interpretado pelo modelo são estados distintos. Não incluir importação recursiva de diretórios, referência a outros chats ou novos codecs como efeito colateral desta fatia.

## Estado observado no código

Caminhos relativos a platform/apps/workbench-v2.

| Evidência | Resultado por leitura |
|---|---|
| src/components/ChatInput.tsx, createLocalAttachment, linha 181 | Identidade local e uploadId; File guardado fora do snapshot |
| ChatInput.tsx, addWorkspaceFile, linha 517 | Parte das fontes vira caminho no texto; outras viram kind workspace |
| ChatInput.tsx, linhas 534–572 | Dragover só libera DragTypes.FILE; drop também examina Files |
| src/domain/dragAndDrop.ts, linha 14 | O tipo esperado é application/vnd.code.session.file, com caminho simples |
| src/modules/explorer-search/ui/ExplorerView.tsx, linhas 953–962 | A árvore principal publica application/vnd.code.tree.explorer, lista JSON de URIs |
| src/components/SessionLanding.tsx, linhas 164–187 e 335–350 | Landing já aceita Files e reaproveita o registro dos objetos vivos |
| ChatInput.tsx, linhas 22, 278–280 e 1107–1124 | Picker/@ usam workspaceFiles de data.ts, lista estática |
| src/domain/enviarAnexos.ts, linhas 75–88 | Guard de uploadId/artifactId antecede o ramo workspace; o item criado pelo picker não fornece esses IDs |
| Campos examinados | Sem handler específico de clipboardData/onPaste; comportamento padrão do navegador não foi testado |

No VS Code 1.151.1, estudar chatDragAndDrop.ts, chatAttachmentResolveService.ts e chatPasteProviders.ts sob src/vs/workbench/contrib/chat/browser. Reconhecimento do gesto, resolução da fonte e destino de anexos têm donos separados. O provedor de imagem tem tipos e condições próprios; não prometer compatibilidade universal.

## Contrato proposto

1. Capturar destino no gesto, com sessão/chat ou identidade do rascunho da landing. A resolução assíncrona só altera esse destino se ainda for válido.
2. Normalizar entrada em arquivos externos, recursos do workspace ou recursos privados já publicados. Preservar origem e identidade do recurso; não usar o rótulo do caminho como prova de autoridade.
3. Ler os dois contratos de drag necessários por adaptação no compositor. Não alterar core/server do Explorer.
4. @ consulta uma porta real do workspace ativo. Cancelar ou descartar resultado de raiz/consulta anterior. Não varrer o disco por endpoint genérico.
5. Aplicar itens pelo mesmo dono de rascunho. Compartilhar a regra entre landing e conversa e preservar texto, seleção e foco.
6. Referência de workspace recebe recibo pelo transporte existente. Corrigir o guard de identidade e definir identidade idempotente da tentativa de referência ponta a ponta, incluindo perda de ACK.
7. Paste preserva texto comum. Ao receber arquivos/imagens suportados, apresenta anexos sem enviar a mensagem. Definir a prioridade de texto e mídia quando coexistirem.
8. Reaproveitar arquivosVivos, rascunhoTransferencia, transferirAnexos, anexosClient e enviarComAnexos. Não criar outro cache de bytes ou outra fila.
9. Servidor mantém resolverDonoAnexos, contenção, fingerprint e validação de sessão/chat vivos. Arquivo externo mantém o original no Windows.
10. Estado visual deve distinguir selecionado, transferindo, pronto/referência e falha. Estados existentes de capacidade de modelo e seguir sem mídia são preservados.

A referência de chat privado exige uma representação de artefato autorizado. O endpoint de referência do workspace não pode receber um caminho privado arbitrário. Essa decisão é bloqueante para paridade completa nos dois contextos.

## Responsáveis

Normalizador puro e hook compartilhado pertencem ao compositor/rascunho. Explorer continua dono da árvore e seleção. Serviços de sessão mantêm envio e recibos. Servidor attachments mantém autoridade e publicação. App recebe somente a ligação das portas. Nomes finais dependem dos barris existentes.

## Compatibilidade e reversão

Anexos antigos e recibos publicados continuam legíveis. Referências não são convertidas em cópias automaticamente. Itens ainda apenas em memória não são anunciados como recuperáveis após F5. Falha parcial mantém texto, itens publicados e seleção necessária para nova tentativa. Desativar os novos gestos deve preservar o seletor atual e os artefatos já publicados.

## Matriz de aceite futura

| Cenário | Resultado esperado |
|---|---|
| Drop externo na landing e conversa | Item visível, bytes corretos publicados e original preservado |
| Um/vários arquivos da árvore principal | Referências válidas e identificadas sem erro de MIME |
| @ e picker | Arquivos reais da raiz atual, convergindo no mesmo recibo |
| Referência recém-selecionada | Sem erro de identificador ausente |
| Retry/perda de ACK | Uma referência lógica e recibo reaproveitado |
| Ctrl+V de imagem e arquivo | Anexo nos navegadores/formatos homologados; nenhum envio automático |
| Ctrl+V de texto e seleção | Edição normal preservada; regra explícita para texto junto de mídia |
| Troca A/B ou de workspace durante resolução | Origem preservada ou cancelamento claro, sem anexar no destino novo |
| F5 e falha parcial | Publicados recuperados por recibo; File perdido pede nova seleção honestamente |
| Fonte alterada, junction ou caminho externo | Recusa no servidor; escopo não ampliado |
| Mídia incompatível | Distinguir salvo de enviado/analisado |
| Pasta arrastada | Mensagem explícita ou comportamento aprovado, sem recursão acidental |

Antes da correção, acrescentar testes focados que demonstrem a incompatibilidade e o guard de referência. Depois provar o fluxo normal no navegador Windows. Testes citados aqui não foram executados.

## Decisões pendentes

- Mostrar todas as referências como chips com caminho consultável, inclusive mídias atualmente inseridas entre aspas. Recomendação favorável.
- Forma de referência aos arquivos privados do Chat sem projeto. Recomendar identidade do artefato existente, sem caminho arbitrário.
- Política de cópia externa quando existe workspace. Preservar a atual até decisão explícita.
- Diretórios nesta primeira entrega. Recomendar arquivos primeiro.
- Clipboard interno do Explorer e arquivo copiado pelo Explorador do Windows têm contratos diferentes. Definir navegadores homologados e prioridade texto/mídia.
