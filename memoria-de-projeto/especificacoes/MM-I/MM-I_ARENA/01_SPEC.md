# MM-I — primeira entrega: visão no chat

## Resultado

Em **Perguntar**, na tela inicial e em conversa existente, com ou sem pasta, o usuário anexa PNG ou JPEG, escreve uma pergunta e envia. Um modelo com visão comprovada recebe a imagem real e responde em texto pelo streaming atual. A interface distingue **salvo**, **enviado ao modelo** e **não enviado**, inclusive após F5. Quando o usuário apenas guarda o arquivo sem escrever texto, continua valendo o fluxo atual de armazenamento sem chamada ao modelo.

## Escopo e alvo

- Um adaptador inicial para o protocolo `openai-chat`, na rota `/chat/completions` já integrada. Usar partes com texto e `image_url` contendo os bytes codificados em data URL, construídas no servidor. O formato vem do [guia oficial de visão para Chat Completions](https://developers.openai.com/api/docs/guides/images-vision?api-mode=chat).
- A comprovação vale para o par provedor/modelo e endpoint efetivos, na revisão de configuração, API e adaptador testada. A compatibilidade de formato não comprova um gateway ou modelo. Alias/pool sem prova do alvo efetivo fica como desconhecido. **Auto** preserva a resolução existente e só envia mídia se o destino resolvido for elegível. Escolher outro modelo é uma ação do usuário.
- A entrega inicial habilita análise de imagem em Perguntar. Nos demais modos, continua disponível o fluxo explícito de envio sem mídia. PDF é o próximo recorte de entrada após homologar esta entrega. Áudio, vídeo, outros protocolos e geração de mídia ficam fora deste recorte.

## Comportamento do envio

1. Capturar a intenção do envio com o texto, os anexos e o alvo selecionado. Usar as duas entradas de envio já existentes. Conservar a lista de anexos, os recibos e a opção de cópia no projeto da C-3a.
2. Se houver imagens elegíveis, indicar o que será enviado ao modelo. Em lote misto ou quando não houver suporte, nomear quais anexos ficarão apenas armazenados e pedir confirmação explícita antes de seguir com texto e os itens elegíveis. Usar os diálogos internos homologados. Cancelar preserva o rascunho, seleção e recibos. Sem confirmação, nenhuma requisição de análise sai.
3. No servidor, revalidar o alvo já resolvido. Se modelo, configuração, permissões ou conjunto autorizado deixarem de corresponder à escolha, interromper e devolver motivo para nova decisão do usuário. Não enviar uma versão reduzida por conta própria. Repetir a verificação ao retentar.
4. Resolver somente os IDs de artefato publicados e escolhidos para esse envio, vinculados à sessão/chat e à mensagem publicada. Usar o dono do catálogo e leitura de artefatos da C-3a. Rejeitar item de outra conversa, inexistente, ainda em estágio, removido ou com bytes divergentes. Caminhos, links, MIME e tamanho fornecidos pelo cliente não conferem autoridade. Para o recorte inicial, usar cópias publicadas e manter referências a arquivos mutáveis no fluxo de armazenamento sem mídia.
5. Validar os bytes efetivos de PNG/JPEG. Medir bytes, dimensões e tamanho total do pedido com a expansão de base64. A Arena deve fixar tetos conservadores explícitos para quantidade, arquivo, conjunto, dimensões e corpo codificado, justificados por prova do adaptador e ensaio local. Aplicar o menor limite pertinente e bloquear mídia quando um limite necessário for desconhecido. O teto de transporte não altera a cota de armazenamento da C-3a.
6. Materializar bytes para a requisição somente depois dessas verificações. Persistir metadados e referências neutras, nunca base64, caminho de autoridade ou segredo no histórico, logs, banco de sessão ou navegador. Um item só ganha o estado de envio após evidência do transporte. Recusa ou interrupção antes da confirmação conserva o arquivo e apresenta o estado real. F5 e mensagens subsequentes não reenviam anexos antigos por si sós. Uma retentativa explícita reutiliza o artefato já salvo.

## Pontos de integração conferidos na base

- `src/App.tsx` usa `prepararAnexosDaLanding` e `enviarMensagemComAnexos` em `services/sessions/enviarComAnexos.ts`. O primeiro envio carrega o snapshot de seleção; o serviço hoje marca mídia com `excluido-sem-codec`. Atualizar o fluxo e os rótulos visuais e acessíveis do composer e das mensagens. Manter a coordenação de interface no App.
- A execução real passa por `iniciarAgirReal`. Confirmar essa rota na árvore antes de implementar. `agir/server/vizinho.ts` e `conversa/server/requisicao.ts` já montam a requisição de texto na mesma família de endpoint. Centralizar a codificação que for efetivamente usada e provar o fluxo ativo da interface. Evitar criar terceira rota ou alterar os contratos legados de texto e ferramentas.
- Reutilizar `src/domain/multimodal/` para identidade, partes e capacidade efetiva, e a fronteira de Provedores para resolver o alvo. Evidência manual ou o nome do modelo não bastam para habilitar visão.
- `server/session-persistence/attachments/dono.ts` e `estoque.ts` contêm a resolução do dono, integridade e leitura. `rotas.ts` mostra a ordem de validação por escopo. O serviço roda no servidor e reaproveita o catálogo, as proteções locais e o ciclo de exclusão. A prévia e o download da C-3b continuam independentes da análise.

Manter a resposta textual e as ferramentas já existentes. Geração, OCR, conversão automática, upload a serviço auxiliar, novas APIs remotas e mudanças nos diálogos homologados ficam fora da entrega.
