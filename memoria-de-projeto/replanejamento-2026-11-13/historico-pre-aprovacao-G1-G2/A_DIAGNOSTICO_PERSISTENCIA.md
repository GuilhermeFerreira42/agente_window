# A — Diagnóstico da persistência

13/11/2026 · base `6753cb6d015ce37d6b660a40200a12051a928d5b`, branch `arena`, árvore limpa. Substitui: nenhum diagnóstico histórico; atualiza a avaliação dos sintomas fornecidos nesta rodada. **Investigação, sem correção aplicada.**

## Resultado e limites da prova

Os avisos da captura têm implementação correspondente no HEAD: recuperação local de alterações não salvas, com textos em inglês. Há problemas concretos no tratamento de falhas e recuperação do cliente. Quatro sondas externas reproduziram comportamentos do código atual com browser/rede sintéticos; 13 testes existentes passaram. Isso **não identifica a causa original** da falha no perfil pessoal, nem demonstra que toda exclusão falha no Windows.

Não foram abertos, migrados, apagados ou editados os dados pessoais, nem reiniciado o aplicativo do proprietário. Não houve operação destrutiva real para reproduzir exclusão. O PUT após DELETE da sonda é feito contra `fetch` simulado; a possibilidade de recriação no servidor está sustentada separadamente pela inspeção da rota real.

Fontes P01–P34 em [EVIDENCIAS_REPLANEJAMENTO.md](EVIDENCIAS_REPLANEJAMENTO.md), com caminhos/linhas/hashes; logs e sondas no mesmo diretório. O pedido consolidado é normativo para esta rodada; a captura e os vídeos são evidências de uso, não novas permissões para implementar ou manipular dados.

## Fluxo real encontrado

`App` hidrata por GET `/api/sessions`; SQLite contém catálogo/metadados, JSONL por sessão contém mensagens/eventos. O hook de autosave observa o array de sessões, espera 150 ms e envia todas as não rascunho sem issue. O cliente incrementa token numérico e faz PUT. A fila por sessão no servidor serializa leitura/save/delete no mesmo processo; o writer de JSONL também coordena por destino e publica temporário exclusivo via rename. Depois do JSONL, o servidor publica catálogo/proveniência no SQLite.

Falha de autosave gera cópia projetada em localStorage e um issue que bloqueia novos autosaves. O alerta oferece somente “salvar uma cópia separada”. Ao recuperar, cria novo ID, salva, recarrega **toda** a lista, limpa o recovery e só depois publica a cópia na UI. DELETE remove transcript e depois registro; uma sessão que não existe no catálogo ainda pode ser criada por PUT. Não há tombstone de exclusão.

## Classificação dos achados

| ID | Classificação | Evidência e interpretação | Proposta |
|---|---|---|---|
| A01 | **Observado na imagem/vídeo e confirmado no código** | Dois alertas “Unsaved conversation”/“Save a separate copy”; P04/P03. O aviso tem função legítima: não perder edições rejeitadas. Sua presença não prova corrupção ou perda do histórico salvo. | Explicar motivo em PT-BR, separar indisponibilidade/conflito/recuperação e resolver estado real; não esconder banner por timeout. |
| A02 | **Reproduzido em sonda S01** | P02 transforma também HTTP 500 em issue que impede novas tentativas normais. Rede recuperada + nova edição continuam com uma única tentativa e aviso. | Retentar a mesma conversa com precondição e identidade da tentativa; exigir cópia somente para conflito real que não possa ser reconciliado. |
| A03 | **Reproduzido em sonda S02** | Cópia é aceita no PUT; GET subsequente falha; UI informa que recuperação não terminou. Novo clique cria outro UUID e uma segunda cópia. P02/P03. | Tornar a recuperação idempotente e confirmar a cópia pelo próprio resultado/ID, sem depender de GET global saudável. Não declarar fracasso total depois de save confirmado. |
| A04 | **Comportamento reproduzido em S03; risco sustentado estaticamente** | Editar A reenvia B inalterada. P02. Amplifica escrita, chances de conflito com gravação server-side e custo; não prova por si perda de dados. | Autosave por dirty/generation de sessão, sem PUT de sessão intacta. |
| A05 | **Risco provável, não reproduzido no disco real** | S04 confirma que o cliente aceita PUT do mesmo ID após DELETE. P05 aceita PUT para registro ausente. Um autosave/retorno de execução atrasado pode recriar a conversa se admitido depois da remoção. | Fase de exclusão no cliente, bloqueio do run, criação separada de atualização e marca durável de exclusão no catálogo. |
| A06 | **Defeito provável por evidência estática** | Falha de hidratação é somente `console.error`; `finally` marca hydrated. P11. A tela pode parecer vazia e oferecer nova conversa sem indicar que a lista falhou. | Estado explícito carregando/disponível/parcial/indisponível; retentar sem descartar recovery local ou fingir lista vazia. |
| A07 | **Defeito provável por evidência estática** | `Promise.all` de P05 lê JSON e transcript de cada registro sem isolamento de erro por item. Uma linha inválida/IO negado em uma conversa faz o GET inteiro virar erro genérico. | Listagem parcial com registros indisponíveis identificados e diagnóstico; nenhuma falha vira conversa vazia. Investigar causa específica antes de recuperar/deletar aquela fonte. |
| A08 | **Lacuna de consistência confirmada estaticamente; incidente não reproduzido** | P05 publica JSONL e depois catálogo. Se o segundo passo falhar, a fila não desfaz o primeiro. Fila resolve concorrência em processo, não crash/transação entre SQLite e filesystem. | Protocolo recuperável no repositório existente; candidato com intenção durável descrito na SPEC, pendente de aprovação estrutural. |
| A09 | **Risco confirmado estaticamente; fonte pessoal não examinada** | P06 devolve `[]` para ENOENT sem saber se o catálogo esperava mensagens. Com registro não vazio e arquivo ausente, pode apresentar histórico vazio. | Distinguir sessão legitimamente vazia de transcript esperado ausente; marcar indisponível, preservar registro e oferecer recuperação verificável. |
| A10 | **Lacuna confirmada no contrato de concorrência** | P01/P05 usam token crescente do cliente e recusam valores ≤ salvo. Não há `expectedRevision` da base lida. Um contador maior não demonstra que o snapshot incorporou a edição remota. | CAS da revisão de base, ID de mutação e ACK, com equivalência idempotente apenas de projeção comprovadamente idêntica. Nunca reetiquetar snapshot antigo com `currentRevision+1` para forçar save. |
| A11 | **Comportamento esperado, sujeito a diagnóstico pontual** | P10 e P12 podem recusar exclusão de worktree gerenciado sujo e pedir confirmação. Isso é diferente de excluir uma conversa que usa pasta comum. | Preservar proteção. Não usar force como correção genérica; apresentar motivo/escopo em português. Não remover pasta comum nem `uploads/` do projeto. |
| A12 | **Comportamentos distintos, não um único defeito** | P04 mantém alerta de integridade enquanto o issue existe; toast de App tem fechamento e timeout de 2.600 ms. Vídeo 08:15, aproximadamente 27–70 s, mostra a dificuldade de recuperar/excluir e a mensagem de persistência. | Alertas persistentes seguem o estado da operação; toasts transitórios seguem seu ciclo. Corrigir a causa, não aplicar timeout indiscriminado aos avisos de integridade. |
| A13 | **Correções históricas presentes no HEAD** | `09 §3.24`, H01/H02/H03: fila de sessão, mudança de workspace sem substituir mensagens antigas, writer coordenado Windows e bloqueio após conflito. P05/P06 comprovam esses mecanismos atuais. | Reutilizar; não reabrir como “ausentes”. 13 testes atuais de cliente/UI passaram; os números históricos Windows não foram repetidos nesta rodada. |
| A14 | **Problema ainda não confirmado** | Causa concreta do erro de leitura/exclusão no perfil do vídeo: pode ser IO/DB/transcript, mas o catch amplo de P05 não distingue na tela. Não foram lidos logs ou dados privados para imputar causa. | Futura reprodução em perfil sintético e diagnóstico por código/etapa. Investigação pessoal adicional, se necessária, deve ser somente leitura, delimitada e sem divulgar conteúdo. |
| A15 | **Defeito provável por evidência estática** | P12 calcula `remaining = sessions.filter(...)` depois do await de DELETE, a partir do array capturado antes da resposta. Atualizações concorrentes em outra sessão podem ser substituídas por esse snapshot antigo ao executar `setSessions(remaining)`. | Remoção funcional por ID sobre o estado mais recente; seleção/layout derivados desse resultado, sem substituir conteúdo atualizado da outra conversa. Testar streaming/edição em B enquanto A é excluída. |

## Provas executadas nesta rodada

- Node do produto **26.13.0** já existente, dependências já instaladas. Nenhuma instalação/atualização. O Node global 24.16.0 não foi usado para executar testes do produto.
- `sessionsClient.test.ts`: **5 aprovados**; `SessionPersistenceNotice.test.tsx`: **8 aprovados**. Log: `testes-persistencia-cliente-tmp-isolado.log`.
- `sondas-cliente.test.tsx`: **4 aprovados**, afirmando comportamento atual, inclusive os indesejados S01/S02; não representam quatro correções ou uma homologação. Log: `sondas-cliente-execucao.log`.
- Primeira tentativa dos testes existentes bloqueada por EPERM ao criar temporário no TEMP padrão: nenhum teste executado ali. Repetição com TEMP/TMP operacional próprios passou. Config inicial das sondas apontou extensão errada de plugin local; corrigido somente o harness externo, com tentativa malsucedida preservada em log.
- Não houve build, suíte global, teste destrutivo de filesystem, inferência de modelo do produto ou homologação Windows do proprietário. Não declarar a suíte global verde.

## Encaminhamento

A prioridade 1 não depende de E1. A [SPEC de persistência](SPEC_PERSISTENCIA.md) reaproveita SQLite, JSONL, filas, projeção segura e notificações atuais. A mudança de formato durável proposta é uma candidata sujeita a decisão do proprietário; correções transitórias, exclusão e integridade não serão entregues como uma simples tradução/remoção do alerta.
