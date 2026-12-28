# SPEC candidata — ciclo de vida dos chats

28/12/2026. Base arena@db46292. [Arquitetura](ARQUITETURA.md). Visibilidade, cancelamento e exclusão conservam comandos próprios.

## Objetivo

Completar criar, selecionar, fechar, reabrir e excluir um chat individual. Preservar os demais chats, rascunhos, permissões, execuções e arquivos. A exclusão de sessão R1–R7 continua sendo ação distinta.

## Estado observado

- NestedChat em src/types.ts, linha 140, contém identidade, título, estado de execução e mensagens. Não há visibilidade persistida.
- useSessionCoordinator.ts, linhas 96–111, cria e seleciona chats. A criação usa UUID e título Chat N.
- ChatPanel.tsx, linhas 640–648, renderiza abas selecionáveis sem comandos individuais de fechamento/exclusão.
- Session guarda todos os chats. O JSONL é único por sessão e identifica chatId em cada entrada.
- attachments/limpeza.ts já aceita chatId e fornece limpeza escopada; não basta remover um item da lista.
- execucaoDeConversa tem identidades por sessão/chat, mas sua operação pública de cancelamento em bloco é da sessão inteira.
- usePreferenciasPorChat.ts tem limparChavesDoChat, reutilizável após confirmação da exclusão.

VS Code de referência — sessionsActions.ts em src/vs/sessions/contrib/sessions/browser; sessionsService.ts e sessionsManagementService.ts em src/vs/workbench/contrib/sessions/browser; provedor baseAgentHostSessionsProvider.ts. O original distingue rascunho não enviado, principal e chat persistido; protege o principal da exclusão individual no provedor examinado.

## Regras candidatas para aprovação

| Ação | Regra recomendada |
|---|---|
| Criar | Identidade nova, sem reciclar IDs; manter seleção e preferências pelos donos atuais |
| Fechar chat persistido | Ocultar da faixa e registrar reabertura; manter mensagens, anexos e execução |
| Reabrir | Restaurar a mesma identidade e estado, com foco previsível |
| Fechar durante execução | Continuar o trabalho e mostrar progresso/aprovação na lista de sessões |
| Excluir | Confirmar chat e consequência; cancelar só o alvo e aguardar ACK terminal |
| Principal | Seguir referência recente, sem exclusão individual; exclusão da sessão como comando próprio |
| Última superfície | Voltar à landing sem apagar ou arquivar implicitamente a sessão |
| Rascunho vazio | Descartar somente se não houver mensagens, uploads, artefatos ou execução |

Essas regras são propostas. O proprietário precisa aprovar principal, último chat e fechamento durante execução. Se preferir permitir excluir o principal, definir promoção e último chat antes de implementar.

## Dados e portas

Acrescentar metadata de visibilidade, como IDs fechados e histórico de fechamento, no dono existente da sessão. Não reutilizar ChatStatus para isso. Legado sem metadata mantém todos abertos.

Domínio puro decide capacidades e próximo alvo. Coordenador estende seleção/fechamento/reabertura. Shell conecta confirmação e operação autoritativa. UI recebe capacidades e callbacks. Preferências mantêm seu dono.

O servidor recebe identidade explícita da sessão, chat e tentativa, revisão esperada e pedido de retomada quando aplicável. A forma final da rota e do registro de exclusão individual deve ser fixada após confrontar os escritores de snapshots. Não usar tombstone da sessão para excluir um único chat.

## Protocolo de exclusão

1. Validar alvo, capacidade, revisão e identidade idempotente da tentativa.
2. Bloquear novas publicações do alvo por estado durável do chat, preservando a sessão viva.
3. Encerrar execução do alvo com ACK, sem cancelar chats vizinhos. Pending não autoriza seguir.
4. Registrar plano completo de anexos somente do dono excluído.
5. Mover privados pela Lixeira. Preservar arquivos de workspace referenciados e recursos compartilhados.
6. Publicar snapshot e transcript sem o alvo pelo protocolo durável existente, coordenado na mesma fila.
7. Concluir somente após todas as fronteiras. Recibo permite retry sem repetir efeito incerto.
8. Após confirmação, limpar preferências/rascunhos do chat e selecionar o próximo alvo aprovado.

Não manter a fila durante rede, espera de modelo ou confirmação humana. Saves atrasados que incluam chat excluído devem ser recusados/reconciliados pelo servidor. Essa autoridade deve continuar válida depois de reinício e ao escrever por outra aba.

## Compatibilidade e reversão

Migração aditiva no catálogo existente, sem novo banco/fila. A ausência de metadata nova representa estado legado. O formato final precisa preservar publicação e histórico dos chats vizinhos. Excluir um chat não remove checkpoint ou grants dos demais. Rollback de código nunca ressuscita exclusão concluída nem apaga evidência de limpeza pendente.

## Matriz de aceite futura

| Cenário | Resultado esperado |
|---|---|
| Criar A/B/C, fechar B, F5 e reabrir | Mesma identidade, mensagens, anexos e rascunho |
| Fechar A durante streaming e abrir B | A continua apenas em A e aprovações seguem acessíveis |
| Excluir B com privado | A/C intactos e destino da Lixeira comprovado antes de remover ownership |
| Cancelar confirmação | Nenhuma mudança |
| ACK de parada pending | Exclusão pendente, sem remoção parcial anunciada como sucesso |
| Save atrasado, duas abas e retry | B não ressuscita e efeito não duplica |
| Reinício em cada fronteira | Retomada segura e estado visível |
| Principal e último chat | Capacidades exatamente conforme decisão aprovada |
| Snapshot legado | Abre normalmente, sem perder chats |
| Limpeza local | Só chaves do chat excluído são removidas |

A implementação deve detalhar os registros duráveis e testar contra perfil sintético com múltiplos chats. Nenhum teste de exclusão real foi executado nesta preparação.
