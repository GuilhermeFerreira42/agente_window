# 05 — Microfatias, dependências e homologação

16/11/2026 · proposta revisada para decisão; não autoriza a implementação de nenhuma linha.

## Preparação anterior à MM-O

**Agora:** levantar a SPEC MM-0 a partir da direção G2 e das lacunas desta investigação. Não criar storage/jobs como parte de um pacote de tipos. Depois, C-3a/C-3b entregam uma única porta de arquivos/artefatos, em incrementos homologáveis: ingestão/ownership/publicação; saída/entrega; renderer por modalidade. U-1 e as demais prioridades de F continuam vigentes; esta proposta não muda a ordem aprovada sozinha.

Não impor que todos os players, todos os uploads, todos os codecs MM-I ou extensões estejam prontos para gerar uma primeira imagem. Antecipar subconjunto só por autorização, no mesmo dono e com contrato compartilhado. A geração de vídeo **não depende de streaming conversacional**; exige persistência de operação remota, materialização, referência de saída e apresentação específica.

## Cinco microfatias mantidas por responsabilidade

| Fatia | Entrega e reuso | Componentes novos necessários | Dependência real |
|---|---|---|---|
| MM-O.1 — imagem | Uma geração explícita pelo alvo configurado, resultado local recuperável; Provedores, fila/lifecycle e porta de artefatos | Adapter de imagem, admissão de operação/custo e integração com porta de ingestão; ação/UI mínima | MM-0 e subconjunto compartilhado de storage/publicação/imagem. Não depende de TTS, vídeo, tools ou toda C-3b |
| MM-O.2 — fala/TTS | Solicitação explícita e áudio local sem autoplay; reusa mesmo fluxo de geração/artefatos | Adapter de fala, parâmetros/limites específicos, player/Range já do dono de apresentação | Base comum + áudio. Compartilha infraestrutura com .1, mas não precisa da API de imagem |
| MM-O.3 — vídeo/job | Submissão, observação/retomada e conclusão local; reusa admissão e storage | Persistência mínima de operação longa no SQLite existente, polling com backoff/jitter e adapter status/result/cancel quando suportado | Base comum + contrato assíncrono e apresentação de vídeo. Sem dependência de .2 ou .4 |
| MM-O.4 — saída nativa na conversa | Texto e mídia ordenados, inclusive resposta só de mídia, no caminho efetivamente usado `/api/agir` e demais superfícies públicas | Eventos/decoders por rota em Agir/Conversa, projeção/persistência de partes e UI | Partes + ingestão comum + renderer. Não depende do adapter de imagem .1; só do subconjunto comum se inaugurado lá |
| MM-O.5 — geração por ferramenta | Agente solicita uma operação já implementada, servidor decide permissão/custo e entrega referência | Tool focal, validação e política de efeito pago, normalização de tool_result/partes | Pelo menos uma operação de geração disponível; não precisa esperar imagem **e** áudio nem E1–E6 |

As cinco responsabilidades são úteis, mas a numeração não é grafo de dependências obrigatório. Caminho econômico: **.1 inaugura infraestrutura mínima → .2 ou .4 conforme alvo/prioridade → .3 quando houver endpoint autorizado → .5 pode seguir a primeira operação disponível**, se priorizada. Full-duplex/realtime fica fora de .4 salvo nova decisão de produto. Não programar branches paralelas sem autorização.

## Risco principal e prova humana por microfatia

| Fatia | Risco principal | Homologação humana individual futura |
|---|---|---|
| .1 | Efeito pago repetido, URL expirada e arquivo parcial anunciado como pronto | Gerar uma imagem no alvo autorizado, reabrir offline, exportar explicitamente e conferir arquivo; não repetir custo por retry |
| .2 | Áudio bufferizado sem limite, formato incorreto e texto alterado/truncado | Ouvir/avançar sem autoplay, testar limite com aviso e reabrir o mesmo resultado offline |
| .3 | ID remoto perdido, cancelamento/cobrança mal representados, pollers duplicados | Fechar/reabrir durante o job, observar retomada sem segunda geração e confirmar resultado/cancelamento real conhecido |
| .4 | Parser errado na UI, perda de partes ou regressão de texto/tools | Receber mídia com e sem texto no fluxo da tela, reabrir e verificar ordem; testar texto puro nos demais alvos entregues |
| .5 | Tool paga anunciada sem adapter ou aprovação apenas visual | Solicitar geração, negar e depois permitir conforme política aprovada; conferir referência entregue e nenhuma execução/cobrança na negação |

Essas provas são futuras, com dados sintéticos e chamadas reais somente autorizadas; não foram executadas nesta investigação. Cada entrega pode ser aceita dentro de sua capacidade anunciada sem esperar as demais.
## Critérios mínimos de aceite por incremento

### MM-O.1

- Alvo ativo e modelo/operação comprovados na data da SPEC, sem fixar DALL-E 3/Gemini 2.0. Um adapter funcional basta para o primeiro incremento.
- Validação dos parâmetros e consentimento antes do efeito pago; tratamento de 401/403/429/5xx, resposta perdida e materialização falha.
- Saída base64/stream/URL conforme adapter, bytes/hash e referência durável antes de pronto; reabertura offline.
- Sem duplicação por retry/ACK; isolamento entre chats; URL não pode acessar origem arbitrária ou vazar credenciais; exportação humana preserva raiz de Chat.
- Crash nas fronteiras e exclusão concorrente; homologação Windows com fixture e depois endpoint real somente se autorizado.

### MM-O.2

- Formato/codificação conforme resposta, sem rotular PCM cru como MP3. Sem truncar ou fragmentar texto por conta própria.
- Streaming limitado com backpressure, áudio íntegro, Range/seek e fallback para codec não reproduzível; sem autoplay.
- Cancelamento/custo honestos, offline/retry sem ressíntese involuntária e limites locais/API separados.

### MM-O.3

- Intenção local antes da submissão; crash antes/depois de receber ID remoto, resposta perdida e status incerto não disparam outra geração automaticamente.
- Retomar observação pelo ID conhecido após reinício; um coordenador lógico por operação, sem pollers duplicados; estado não terminal sem percentual inventado.
- Cancelamento local separado de confirmação remota, expiração/resultado inexistente e prazo de observação explícitos.
- Download final, offline, quota/disco cheio e exclusão da sessão durante processamento não recriam conteúdo.

### MM-O.4

- Provar decoder no fluxo real da UI, não só `/api/chat`; preservar texto puro e tools existentes.
- Partes ordenadas/IDs e eventos duplicados; previews de revisão substituem a parte correta, não acumulam arquivos finais duplicados.
- Persistência/restauração de mídia sem texto, falha parcial e desconhecidos; no turno seguinte só reenviar mídia se houver codec MM-I compatível, sem fingir replay nativo.
- Transporte SSE nativo não exige WebSocket. Voz realtime é outra superfície e não é pré-requisito do vídeo.

### MM-O.5

- O servidor reconhece operação paga independentemente de `ehMexida` filesystem; consentimento vinculado ao pedido e decisão explícita para Manual/Permitir tudo.
- Ask/plan e Chat sem tools preservados salvo autorização específica; tool só anunciada com adapter/capacidade entregues.
- Tool_result usa referência segura e evento/projeção existentes evoluídos; não copiar `deliverables/presented` como segundo log obrigatório.
- Negação/loop/replay não geram custo; resultado disponível ao usuário mesmo se o último turno do modelo falhar. Nenhuma dependência obrigatória de MCP/Ruflo/plugins.

Cada incremento exige unitários de codec/política, integração real dos módulos com fixture, crash/lifecycle pertinente, documentação do ambiente e homologação humana. Passar no Linux não prova compatibilidade Windows; publicar um roadmap não equivale a qualquer desses gates.