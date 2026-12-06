Arena, autorizo concluir os dois ajustes restantes da P-B na branch desta sessão. O Codex revisou o commit cd90ea5 no Windows, em clone separado, com perfis e dados sintéticos. Confirmou as correções H1, H2, H3 e H5. Não é necessário recomeçar a implementação.

1. B1 — Teste de encerramento no Windows.

Em reinicioProcessoPb.test.ts, a asserção exige morte.signal === 'SIGKILL'. No Windows, o encerramento solicitado pelo teste retornou code: 1 e signal: null. Isso reprova o teste antes da reconciliação.

O Codex adaptou somente essa interpretação numa cópia externa do teste, sem modificar o produto, e confirmou recuperação nas duas fronteiras: antes e depois do rename, com processo novo, bytes, revisão e ACK consistentes. Portanto, neste cenário, a pendência está no teste, não numa falha de recuperação demonstrada.

Corrija a verificação por plataforma. Preserve a prova da fronteira, o pedido de encerramento, a confirmação de saída, a verificação dos artefatos e a reconciliação em processo novo. Não aceite um exit 1 genérico como prova suficiente de encerramento forçado.

2. B2 — Unicidade de mutation_id na migração legada.

Em writeIntents.ts, ensureWriteIntentSchema tenta criar o índice session_write_intents_mutation_uq antes de adicionar as colunas. Numa tabela legada sem mutation_id, a criação do índice falha e o catch ignora o erro. Depois a coluna é adicionada e a conexão é marcada como pronta sem o índice.

O Codex reproduziu duas intenções de sessões diferentes com o mesmo mutationId aceitas nessa primeira conexão. Isso comprova falha da garantia do journal; não significa que duas gravações receberam ACK.

Adicione as colunas antes de criar e verificar o índice. Se houver duplicatas anteriores, preserve os registros e bloqueie explicitamente o estado incompatível, sem apagar dados para obter sucesso. Acrescente regressões para a primeira conexão após a migração, rejeição da identidade duplicada e preservação de duplicatas legadas sem descarte silencioso.

Evidências disponíveis no material de revisão:
memoria-de-projeto/arquivo_morto/testes/revisao-pb-branch-2026-11-14/PARECER_BRANCH_P_B.md
sonda-schema.ts, schema-resultado.json, reinicio-externo-windows.json e comparacao.json, na mesma pasta.

Se a pasta não estiver no seu ambiente, declare a ausência; os detalhes acima permitem reproduzir os dois casos. Não alegue leitura de arquivos não recebidos.

Validação independente já realizada:
- H1–H3: mesmas sondas da revisão anterior agora confirmam as correções.
- H5: Chrome real confirma identificação do item, conversa saudável preservada, recuperação após retentar e aviso distinto de erro total.
- Tipos app/node e build passaram.
- Ampla Windows da branch: 1714 aprovados, 50 falhas e 31 ignorados; base P-A: 1686 aprovados, 49 falhas e 31 ignorados. A única falha nominal nova é B1. O log amplo inclui ainda uma prova diagnóstica externa aprovada, separada dessas contagens.
- Clone completo com 1180 arquivos rastreados, inclusive binários antes ausentes; canônicos inalterados.

Continue até corrigir B1 e B2, validar as regressões e atualizar a memória operacional e a entrega. Investigue eventuais efeitos dessas mudanças, sem ampliar a tarefa para corrigir todas as falhas preexistentes do projeto. Prepare um comando de validação Windows com perfil isolado, resultados esperados e logs; se não tiver Windows, declare que esse gate aguarda execução local.

Trabalhe somente na branch da sessão. Commits locais dos ajustes estão autorizados; publicação segue somente eventual autorização já concedida para essa branch, sem presumir autorização nova desta mensagem. Não faça merge, não altere a branch base arena, não avance para P-C, não modifique os nove canônicos e não utilize dados reais. Ao concluir, entregue os resultados exatos e pare para homologação.
