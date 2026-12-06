# SPEC P — Estabilização da persistência

13/11/2026 · base `6753cb6d015ce37d6b660a40200a12051a928d5b`. Substitui: nenhuma SPEC aprovada. **Candidata para revisão; não implementada.** Achados/provas em [A](A_DIAGNOSTICO_PERSISTENCIA.md); dependências/entregas em [F](F_PLANEJAMENTO_E_DEPENDENCIAS.md).

**Revisão G1:** direção aprovada com condições: manter SQLite/JSONL e dados existentes, testar migração/recuperação em sintéticos antes de operação real, compatibilidade canônica e não declarar o incidente pessoal resolvido sem reprodução/validação. Não é autorização de implementação ou alteração dos canônicos. G2 amplia artefatos conforme H; seu armazenamento/lifecycle deve reutilizar este protocolo, sem embutir blobs no snapshot JSON.

## 1. Objetivo, donos e limite

Quando uma conversa for salva, restaurada, recuperada ou excluída, servidor e interface devem distinguir resultado confirmado, conflito, indisponibilidade e operação pendente. Nenhum erro pode resultar em sobrescrita silenciosa, recriação depois de excluir ou falsa lista/histórico vazios.

Reutilizar Prefeitura `session-persistence`, SQLite atual, JSONL atual, filas existentes, `projecaoTranscript`, cliente/hook e componente de aviso. Não mover dados para outro banco/framework, não implementar E1 e não reescrever M1–M8. A mudança de modalidade Chat/workspace está na SPEC C, com pré-requisito desta estabilização.

## 2. Contratos candidatos de concorrência e API

Criação e atualização passam a ser operações distintas **no mesmo serviço**. A forma exata final será formalizada após aprovação; o contrato candidato é:

```ts
type AtualizacaoSessao = {
  sessionId: string
  expectedRevision: number
  mutationId: string // UUID da tentativa lógica; reaproveitado ao retentar
  session: Session // projeção validada, sem campos de autoridade do cliente
}
type Ack = { sessionId: string; mutationId: string; revision: number }
type EstadoPersistencia = 'salvo' | 'alterado' | 'salvando'
  | 'indisponivel' | 'conflito' | 'recuperando' | 'excluindo' | 'excluido'
```

`POST /api/sessions` cria identidade UUID/rascunho confirmado por chave idempotente; `PUT /api/sessions` atualiza **somente identidade existente**, exige `expectedRevision` e `mutationId`; registro excluído → 410, inexistente → 404, conflito → 409. Um PUT não vira criação. Não receber `currentRevision` como licença para retentar snapshot divergente.

O servidor valida estrutura/limites/IDs/chat pertencente e projeta conteúdo com P30. Novos IDs devem ser UUIDs seguros para disco; IDs legados são preservados por adapter, sem passar entradas arbitrárias pelo sanitizador e fazê-las colidir. Campos server-side de contexto, consentimentos, revisão operacional e lifecycle não são aceitos como autoridade no snapshot. Slug/root de sessão existente vêm do catálogo, não de PATCH do navegador.

Na fila existente da sessão, comparar revisão de base exata, preparar projeção e publicar incremento pelo servidor. Se uma tentativa já confirmada for repetida, devolver ACK correspondente sem repetir efeitos. Se o conteúdo projetado for comprovadamente equivalente ao salvo, pode reconhecer o estado atual sem regravar; equivalência exige IDs/ordem/metadata relevantes e não pode apagar eventos ou autoridade server-side. Divergência não resolvida permanece conflito com as duas versões preservadas.

O frontend guarda revisão confirmada separada da geração de edição local. Um ACK antigo não marca edições novas como salvas. Uma fila de envio por sessão coalesce alterações ainda não admitidas, mantendo no máximo a operação corrente e o próximo snapshot; outra sessão não entra no PUT por estar no mesmo array React. Interrupção de transporte não implica que o commit falhou: consultar estado/ACK antes de gerar outra operação.

Suportar um servidor escritor por perfil e várias abas. Não prometer coordenação de dois runtimes independentes ou autoridade por timestamp. A fila é em processo; SQLite/CAS dá revisão durável. Revisões de persistência não são aprovação de ferramentas.

## 3. Publicação catálogo + JSONL: proposta estrutural explícita

**Necessidade demonstrada:** A08 identifica a janela entre rename de JSONL e commit do catálogo. Somente acrescentar try/catch, retry de rename ou fila não fecha crash nessa janela.

**Candidato técnico dentro da direção G1 aprovada com condições:** acrescentar registro de intenção de escrita no SQLite existente, sob o repositório municipal, mantendo o formato JSONL e o destino lógico já utilizados. Não criar um serviço, segundo transcript ou memória paralela. Detalhes de schema continuam sujeitos à revisão da SPEC e às provas sintéticas antes da execução.

Esquema lógico mínimo `session_write_intents`: `session_id`, `mutation_id` único, `base_revision`, `next_revision`, `target_path` derivado, `staged_path` exclusivo, `old_digest`/`new_digest`, metadados projetados candidatos e plano de proveniência necessário à publicação, estado preparado. Metadados não contêm corpo de mensagem duplicado, segredo, shell ou argumento transitório. Transcript projetado continua somente no JSONL preparado/publicado. O registro da sessão guarda o último ACK necessário; intenções concluídas não viram histórico de conteúdo.

Chave primária da intenção: `session_id`, permitindo uma publicação preparada por sessão; `mutation_id` tem unicidade e é ligado à mesma identidade/base. Inicialização nova usa digest anterior nulo apenas quando catálogo e destino são comprovadamente novos. Path de stage/target é derivado no servidor e deve permanecer na área administrada correspondente; não aceitar path de intenção de um request. A finalização atualiza metadados/origens/revisão e remove a intenção **na mesma transação**, mantendo último mutationId/ACK no registro da sessão. Não alterar `PRAGMA user_version` global para representar só esse namespace.

Protocolo sob a mesma fila:

1. Ler e validar catálogo/transcript/base; produzir nova projeção sem descartar eventos do servidor e sem inventar origem histórica.
2. Preparar arquivo único no mesmo diretório, `wx`, com conteúdo projetado completo; fechar/sincronizar conforme as garantias existentes decididas para o writer. Calcular digest dos bytes efetivos. Ainda não alterar catálogo/alvo.
3. Em transação SQLite curta, conferir novamente base e registrar intenção/metadata/plano; não manter transação SQL aberta durante IO ou resposta humana.
4. Publicar o arquivo preparado no destino via writer coordenado. Antes de substituir, conferir que o destino ainda representa a base esperada; alteração externa inesperada bloqueia, não é sobreposta por retry cego.
5. Em transação SQLite, publicar catálogo/origens/revisão e finalizar intenção/ACK conjuntamente, pelos adaptadores existentes. Somente depois responder save confirmado.
6. Se houver falha entre etapas, manter a intenção e os arquivos necessários. Antes de servir aquela sessão, reconciliar sob fila: alvo novo íntegro → finalizar catálogo do plano confirmado; alvo antigo + stage novo íntegro → concluir publicação; nenhuma combinação comprovável → indisponível com diagnóstico, sem apagar ou devolver vazio. Reavaliar as condições de origem; não atribuir proveniência nova a legado ou pasta diferente.

Recuperação deve ser idempotente. Arquivos temporários sem intenção são órfãos não publicados; não confundi-los com histórico confirmado ou executar limpeza recursiva na raiz do projeto. Limpeza futura fica restrita a arquivos temporários próprios com identidade/destino provados. Não se promete transação física atômica SQLite+NTFS, resistência adicional a queda de energia ou eliminação de TOCTOU: o contrato é recuperação determinística ou bloqueio honesto.

Alternativas examinadas: manter só a ordem JSONL→SQLite preserva a lacuna; mover transcript para SQLite cria conversão extensa e foi rejeitado; arquivos imutáveis por geração + ponteiro SQLite também resolvem a publicação, mas alteram mais leitores/paths e não são a primeira recomendação. G1 aprova a direção recomendada sob as condições acima; DDL e implementação continuam aguardando autorização, sem troca silenciosa de estratégia.

## 4. Hidratação e isolamento das falhas

GET mantém sessões saudáveis e retorna diagnóstico de cada registro indisponível, por exemplo `{sessions, unavailable:[{sessionId, code}], state:'ok'|'partial'}`. Falha total de catálogo é 503 e estado indisponível, não `{sessions:[]}`. Erros não incluem conteúdo de transcript/credenciais.

A UI possui estados carregando, pronto, parcial e indisponível; retentar lista não remove edições locais. Registro inválido continua visível como indisponível por identidade/título seguro já conhecido, sem simular suas mensagens. Conteúdo recuperável local é mostrado como não confirmado, sem torná-lo automaticamente canônico.

ENOENT só equivale a histórico vazio se o catálogo comprovar sessão vazia e nenhuma intenção pendente exigir arquivo. Caso contrário, `transcript_missing`. JSON inválido preserva bytes e informa referência de diagnóstico, não mensagem bruta de parser. Recuperação de uma conversa não depende de ler todas as outras.

## 5. Falha temporária, conflito e cópia

Indisponibilidade de rede/IO → preservar snapshot e backup local projetado, informar “Não foi possível salvar”, oferecer **Tentar novamente** na mesma conversa. Tentativa usa a mesma identidade lógica; antes de retentar após resultado incerto, verificar ACK/revisão. Sem retry infinito ou reenvio no pagehide por cima de versão remota.

Conflito verdadeiro → preservar local e remoto; oferecer **Recarregar versão salva** com aviso sobre edições locais e **Salvar cópia separada**. Não fazer merge arbitrário de mensagens, nem descartar local por hash/timestamp mais recente. Mensagem em PT-BR explica que o original permanece salvo e o que cada ação preserva.

Na cópia, escolher um único `recoveryMutationId` e ID de destino para aquela tentativa/conteúdo. Guardar seu estado até confirmar ou resolver resultado incerto. O save deve devolver o necessário para inserir a cópia na UI; atualização global da lista é etapa independente. Se ela falhar depois do ACK, mostrar “Cópia salva; não foi possível atualizar a lista” e possibilitar abrir por ID, sem criar outra cópia. Edições feitas durante a recuperação permanecem no original local e não são marcadas como incluídas na cópia anterior.

Falha de localStorage/quota: manter snapshot em memória e aviso para não fechar a janela, com tentativa de save; não alegar backup disponível. Falha de remover recovery após save/delete não desfaz o commit confirmado. Na próxima restauração, consultar status server-side da identidade para impedir que recovery de item excluído ressuscite o original. Se houver conteúdo local adicional, oferecer cópia explícita, sem repetir a exclusão nem descartá-lo silenciosamente.

## 6. Exclusão sem recriação ou perda indevida

Antes da solicitação, confirmar o alvo e mostrar consequência; colocar somente essa sessão em `excluindo`, suspender seus autosaves e impedir novas mensagens. Não retirar da lista como sucesso antes da confirmação. Se houver run vivo, usar cancelamento existente e aguardar estado terminal reconhecido; retorno tardio não reabre a sessão. Não matar processos/terminais humanos.

No servidor, sob a fila da sessão, gravar estado durável de exclusão/revisão, recusar novos PUTs/runs e tratar operação idempotentemente. Candidato `session_deletions` no mesmo SQLite: `session_id PRIMARY KEY`, `deletion_id UNIQUE`, `revision`, `requested_at`, `cleanup_state` preparado/limpeza-pendente/concluido, sem corpo de mensagem. Sem FK que apague o tombstone ao remover a sessão. Enquanto a limpeza estiver pendente, conservar os metadados originais necessários no registro existente, excluindo-o da projeção ativa; depois da limpeza, remover registro/grants/refs por seus mecanismos atuais e manter somente o tombstone mínimo. Tombstone não é um segundo catálogo de conversas.

DELETE exige identidade de tentativa e revisão esperada; reenvio do mesmo pedido consulta o estado e não repete remoção de alvo diferente. Todos os leitores e callbacks server-side, inclusive catálogo/fontes históricas, conferem lifecycle para não reabrir sessão em exclusão ou entregar handle já invalidado. O cliente remove o ID por atualização funcional do estado atual; não substitui outras sessões pelo array capturado antes do await.

Remover transcript/metadata/refs próprias com progresso persistido. Não confundir exclusão lógica com limpeza física terminada: estado `excluindo`/`limpeza_pendente` é visível e retomável; só anunciar conclusão quando o escopo prometido estiver concluído. Falha de limpeza não autoriza recriar a conversa nem apagar algo de outra sessão.

Pasta comum de workspace nunca é removida. Worktree **gerenciado legado** conserva a proteção atual de alterações e confirmação específica; não usar force indiscriminadamente. Uploads de projeto devem sobreviver; antes da futura integração de anexos, qualquer remoção de worktree precisa preservar uploads finais conforme SPEC C. Chat privado só terá limpeza de anexos quando a entrega de uploads existir, respeitando referências e arquivo. Excluir/arquivar não é a mesma operação.

O endpoint deve distinguir falha de catálogo, transcript, worktree e limpeza de anexos; códigos estáveis e explicação em PT-BR substituem o erro único para toda situação. Não expor conteúdo bruto ou stack ao usuário. “Não foi possível acessar a persistência” não será resolvido ocultando o alerta.

## 7. Compatibilidade e recuperação

Migração futura em perfil sintético primeiro, depois com autorização de execução: schema aditivo, backup consistente do SQLite e JSONL, originais preservados e digest conferido, ensaio de falha/retomada. Não copiar DB aberto ignorando WAL e não restaurar todo o banco por cima de conversas novas. DDL/revisão da persistência é separado de E1 e não aprova suas escolhas A1–A5.

Não alterar a proveniência/consentimentos M/MC1 para resolver conflito de save. Snapshots legados precisam de adapter explícito; depois da transição, escrita sem revisão de base não ganha compatibilidade permissiva. Cliente e servidor atualizados na mesma entrega. Downgrade com novas intenções/lifecycle não é presumido seguro; ensaiar rollback no perfil descartável, conservando cópia de dados e sem prometer que binário antigo entende o formato novo.

## 8. Aceite técnico e humano

| Teste | Resultado exigido |
|---|---|
| P-T01 | Duas abas na mesma base: uma confirma; outra conflita sem substituir remoto. Snapshot atrasado com contador alto não contorna CAS. |
| P-T02 | ACK velho + edição nova: edição permanece dirty; sessão intacta não é reenviada. |
| P-T03 | 500/rede recuperada: retentar mesma sessão funciona quando a base continua válida; conflito posterior exige decisão, sem forçar revisão. |
| P-T04 | Cópia aceita + falha de GET, quota/limpeza local: uma única cópia por tentativa, ACK visível, sem esconder conteúdo novo. |
| P-T05 | Uma conversa corrompida/ausente não remove as saudáveis; erro total não mostra lista vazia. ENOENT indevido não vira sucesso. |
| P-T06 | Falha/crash em cada fronteira de intenção, stage, rename e commit: estado completo anterior/novo recuperado ou indisponibilidade explícita; nenhum 200 com estado parcial. |
| P-T07 | DELETE entre PUTs, durante run, retorno tardio, reload e retry: nenhuma recriação; confirmação é idempotente; streaming/edição concorrente da outra sessão não é perdido. |
| P-T08 | Worktree sujo/pasta comum/cancelamento: proteção preservada, sem force automático. Testes destrutivos somente em fixtures autorizadas na futura implementação. |
| P-T09 | Mensagens, ordem, eventos projetados, consentimentos, revisões operacionais e dados M/MC1 conservados; dados sensíveis continuam transitórios. |
| P-T10 | Banner persiste enquanto houver falha real, muda com a causa e desaparece após resolução confirmada; toast transitório não é usado como estado de integridade. Tudo em PT-BR no perímetro alterado. |

Gates futuros: testes de cliente e backend com falhas injetadas, writer Windows em fixture, testes de reinício de processo, regressão nominal contra a mesma base e build/preview quando autorizados. Os 17 testes desta investigação são diagnóstico, não substituem P-T01–10.

Homologação do proprietário no Windows: criar/editar duas conversas, F5/reabrir, alternar, recuperar falha temporária e conflito em perfil de ensaio, confirmar cópia única, excluir/arquivar e verificar escopo, provocar indisponibilidade controlada sem perder mensagens, conferir idioma e ciclo dos avisos. Aceite individual antes de avançar a modalidade Chat. **Nenhum desses cenários foi homologado nesta rodada.**
