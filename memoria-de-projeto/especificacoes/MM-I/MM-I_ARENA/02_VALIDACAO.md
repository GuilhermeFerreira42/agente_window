# MM-I — matriz de validação da primeira entrega

Use arquivos e conversas descartáveis. O servidor de teste deve capturar a requisição e simular streaming de texto. Um retorno de fixture prova o contrato de transporte. Um teste real com imagem sintética e alvo autorizado comprova a capacidade daquele alvo. Registre esses resultados separadamente.

| Caso | Evidência esperada |
| --- | --- |
| MMI-01 — imagem no primeiro envio | Playwright em Chat sem pasta. Enviar PNG com pergunta e confirmar a indicação de envio. O servidor recebe texto, bytes correspondentes ao arquivo e o modelo selecionado. Resposta aparece em streaming. |
| MMI-02 — imagem em conversa existente | Playwright em conversa de Pasta, modo Perguntar. Repetir com JPEG. A permissão segue a política atual. A prévia e o download continuam após F5, com estado de envio coerente. |
| MMI-03 — incompatível, desconhecido e lote misto | Fixture com alvo textual, alvo desconhecido e alvo de visão com PNG mais PDF. Cancelar deixa todos os dados do rascunho e envia zero chamadas. Ao aceitar, só seguir com texto e mídias elegíveis identificadas. Verificar os bytes efetivamente ausentes do corpo. |
| MMI-04 — mudança de alvo | Trocar modelo/configuração entre escolha e admissão. O servidor recusa o envio antigo e exige nova avaliação, sem selecionar outro modelo automaticamente. Testar Auto e pool desconhecido. |
| MMI-05 — arquivo inválido, de outro dono ou alterado | Simular arquivo renomeado para PNG, artefato de outro chat, não publicado, removido e conteúdo divergente. A requisição do modelo permanece vazia de mídia e o erro é acionável. |
| MMI-06 — limites | Testar nos limiares e acima deles para arquivo, lote, dimensões, quantidade e payload codificado. Limite necessário desconhecido bloqueia mídia. Registrar os valores e o custo medido. |
| MMI-07 — cancelamento, erro, retentativa e F5 | Falha antes de confirmar envio não vira “enviado”. Retentar não duplica upload nem mensagem. Fechar/recarregar não reenvia mídia e o próximo turno de texto não inclui anexos anteriores. |
| MMI-08 — regressões | Texto puro mantém payload e streaming. Anexar sozinho guarda sem chamada. Salvar cópia preserva nome, comportamento de colisão e arquivos do projeto ao excluir conversa. “Retomar exclusão” segue explícito. Sem ferramenta de workspace em Chat sem pasta. |
| MMI-09 — uso real, quando autorizado | Enviar imagem sintética com informação que não consta do texto ou nome e pedir descrição. Registrar alvo, formato, resultado e o que o usuário viu. Sem acesso a alvo real, relatar a limitação e deixar essa prova para homologação. |

**Debian na Arena:** rodar Vitest focado de MM-0, C-3a, seleção/Provedores, Conversa e Agir, as novas jornadas e Playwright de regressão dos anexos e diálogos. Usar os inicializadores documentados em `09` e perfil separado. Executar checagem de tipos, lint comparado com a base e build. Na suíte ampla, distinguir falhas anteriores de novas. Entregar resultados com nome do caso e prova.

**Windows para homologação:** repetir com a mesma versão de Node, os testes de envio e os casos manuais MMI-01, MMI-02 e MMI-03. Registrar explicitamente o que não foi executado. O próximo recorte só começa depois do aceite desta entrega.
