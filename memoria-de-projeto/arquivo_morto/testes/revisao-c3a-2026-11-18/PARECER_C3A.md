# Parecer técnico independente — C-3a

**Resultado: REPROVADA para homologação nesta revisão.** Há progresso real no transporte binário e no armazenamento, mas persistem bloqueios de ownership, integridade, exclusão e recuperação. Não iniciar C-3b nem fazer merge tomando os totais verdes como comprovação do contrato.

Revisão analisada: `df86f6d` (commits C-3a `ffa997b`, `1625084`, `df86f6d`), sobre `3a78ca0500236752393ab822c72b03017b6cef11`, branch `0f2e5de2-agente-window`. O usuário já havia feito pull; confirmei HEAD e árvore limpa, sem repetir pull nem editar implementação. Ambiente da revisão: Windows, Node canônico 26.13.0. Código e canônicos preservados, sem commit/push/merge.

## 1. Evidências executadas e limites

| Verificação desta revisão | Resultado efetivo |
|---|---|
| Runner original do pacote, modo foco, perfil externo novo | **194 coletados: 189 aprovados, 5 falhas, 0 pulados; exit 1.** |
| Sondas externas contra contratos reais de servidor/cliente | **13 cenários: todos reprovaram a expectativa normativa da SPEC**, reproduzindo os comportamentos descritos abaixo. Não são testes existentes da Arena nem uma comparação ampla de regressões. |
| Junction Windows em fixture própria | Escape por junction no diretório pai reproduzido, sem exigir symlink com privilégio elevado. |
| Disco/SQLite/streams nas sondas | Reais e sintéticos. Nas sondas de rotas, o handler real foi chamado com streams HTTP simulados; não alego servidor de rede/browser nessa prova. H11 usa transporte cliente simulado para isolar o retry da landing; H9 injeta falha SQL por trigger. |
| E2E C-3a/C-1/C-2, ampla baseline/current, tipos/build/lint | Não repetidos nesta revisão. Seus resultados Debian são **relatados pela Arena**, não confirmados aqui. Os bloqueios reproduzidos já impedem o aceite. |

Foco: JSON/logs copiados em `foco/`; sondas em `sondas.test.ts`, `sondas.json`, `sondas.log`, observações em `OBSERVACOES.json`. As expectativas das sondas são deliberadamente as da SPEC: vermelho significa reprodução do defeito, não uma implementação corrigida. Nenhum dado real ou provedor externo utilizado. Perfis sintéticos ficaram fora do checkout; servidor de usuário na 5174 não foi operado.

## 2. Bloqueios confirmados

Todos os caminhos de código abaixo são relativos a `platform/apps/workbench-v2/`, na revisão analisada. P1 bloqueia aceite por risco a dados/autorização/comportamento essencial; P2 indica insuficiência de validação/entrega que também precisa ser saneada antes de declarar conclusão.

### B01 — P1 — contexto e dono do destino são fornecidos pelo cliente

**Fato verificado:** `src/server/session-persistence/attachments/rotas.ts:49–54` verifica sessão e tombstone, mas ignora `chatId` (`void chatId`). Em `:129`, repassa `workspaceRoot` do corpo. Admissão e referência não derivam o destino do contexto da sessão no catálogo.

**Reprodução H1/H1b:** sessão `contextKind:'chat'`, raiz nula, admitiu `scope:'workspace'` com pasta externa sintética arbitrária: HTTP 201 e arquivo escrito nessa pasta. Um chat interno inexistente também recebeu HTTP 201. A proteção de mesma origem funcionou, mas não supre a autorização de filesystem/contexto.

**Correção necessária:** validar existência/vínculo do chat, contexto e raiz original no catálogo em cada operação; derivar destino no servidor. Recusar declaração de workspace em Chat e divergência de raiz. Validar tipos em vez de converter opções desconhecidas em defaults permissivos. Aplicar o mesmo dono na admissão, referência, recebimento, publicação, leitura, cópia e limpeza. SPEC R02/R03/R08; T05/T06/T13.

### B02 — P1 — recovery lê caminho arbitrário e não implementa a cópia autorizada exigida

**Fato verificado:** `rotas.ts:170` passa `corpo.source` a `prepareRecovery`. `recuperacao.ts:48–64` usa essa string como fonte de `stat/copyFile`, sem contenção no storage nem prova de origem/destino. Tamanho/quota da admissão não são reaplicados nessa cópia.

**Reprodução H2:** upload de 1 byte admitido em Chat recebeu no recovery um caminho externo sintético. HTTP 200, `verified:true`, 25 bytes copiados para o stage, conteúdo externo reproduzido. Não foi necessário selecionar esse arquivo no diálogo nem registrar referência do projeto.

**Lacuna adicional verificada no código:** os métodos prepare/confirm operam a mesma tentativa de upload, sem plano/token de origem→destino da cópia de conversa. Não há integração cliente desses métodos com a recuperação de conversa. Isso não atende R13/T30–T31; o teste chamado recovery cobre outra operação.

**Correção necessária:** remover path livre dessa fronteira; resolver fontes apenas por IDs/ownership do servidor. Implementar plano de recuperação da conversa com validação de contexto, consentimento do fluxo existente, cópia privada independente e recibo idempotente, ou diagnóstico honesto de fonte indisponível com recuperação textual preservada. Aplicar política de bytes/quota/publicação ao caminho de cópia. Não usar grants M/MC1 como autorização de blobs.

### B03 — P1 — verificação de hash não protege a publicação/reconciliação

**Fato verificado:** `estoque.ts:233` em diante publica stage existente sem comparar seu conteúdo ao digest registrado. No ramo de stage ausente (`:250`), basta existir arquivo final com aparência de arquivo e digest gravado; o conteúdo final não é conferido.

**Reproduções H4/H5:** ledger com digest de `AAA`, conteúdo físico `BBB`, mesmo tamanho. Ambos os caminhos aceitaram `state:'pronto'` e recibo com hash de `AAA`, enquanto bytes reais eram `BBB`. H4 manteve stage corrompido; H5 tinha stage ausente e final divergente. São fixtures determinísticas de fronteira, não alegação de kill real.

**Correção necessária:** verificar identidade, bytes/hash e contenção do stage/final antes de publicar/finalizar; stage ausente pode concluir apenas com destino comprovado. Divergência deve bloquear, preservar dados e produzir diagnóstico. Não usar apenas size/inode/existência como prova de conteúdo. SPEC R06/R09; T15–T17.

### B04 — P1 — estado pronto e ledger são commits separados; falha deixa órfão irrecuperável

**Fato verificado:** `estoque.ts:319` marca upload pronto; `upsertArtigo` vem depois, sem transação única. Na retomada, linhas prontas são devolvidas/puladas sem reparar ausência do artefato.

**Reprodução H9:** trigger SQLite recusou INSERT do artefato depois da publicação. A chamada falhou, mas upload ficou pronto, final existia e artefato não existia. Removi o trigger e executei reconciliação: o estado inconsistente permaneceu.

**Correção necessária:** finalizar estado, ledger e recibo em transação curta única, mantendo intenção recuperável em falhas; reconciliar invariantes de linhas prontas legadas desse estado. Nome final escolhido deve ser durável antes de publicar: hoje colisões mudam o destino em memória, antes de persistir o novo path, abrindo outra janela de órfão. Não substituir arquivos alheios. SPEC R04/R06/R07; T16/T18/T32.

### B05 — P1 — upload em voo publica depois do tombstone; falta serialização do protocolo

**Fato verificado:** o dispatch de anexos não usa a fila de persistência da sessão; `receberConteudo/publicarPreparado` não revalidam tombstone/contexto na finalização. Validar somente na entrada HTTP não fecha a corrida.

**Reprodução H7:** transferência real por stream foi admitida, pausada por gate antes dos bytes, tombstone criado e stream liberado. Retornou pronto e criou artefato depois do tombstone. O teste T29 entregue verifica uma chamada que começa **após** o tombstone, não o upload já em andamento.

**Correção necessária:** compartilhar a fila do dono nos trechos críticos de admissão/finalização/exclusão, sem segurar a fila durante stream; revalidar contexto/lifecycle na fronteira final. Não permitir dois escritores para a mesma tentativa. A reconciliação atual também pode interpretar `recebendo` como escritor morto durante um GET concorrente; distinguir processo/tentativa ativa antes de limpar stages. SPEC R06/R12; T14/T26/T29.

### B06 — P1 — exclusão permanente e falso sucesso na limpeza

**Fato verificado:** `limpeza.ts:62` usa `rm(...force:true)` para arquivo privado final, sem adapter Lixeira. Em `:77–87`, marca falha individual, continua e remove ledger; a função não propaga a pendência. `deletions.ts:125–126` então conclui o tombstone.

**Reprodução H3:** alterei o arquivo privado sintético após publicação. A verificação da limpeza recusou removê-lo e manteve plano `falhou`; ainda assim a sessão foi marcada concluída e seu artefato saiu do ledger. O arquivo ficou sem vínculo consultável. A operação normal, por código, exclui permanentemente em vez de usar Lixeira.

**Correção necessária:** usar o adapter/porta existente de Lixeira, nunca fallback permanente de final privado; capturar plano antes de destruir a evidência; conservar ownership e estado pendente se algum item falhar; só concluir exclusão após plano completo. Implementar limpeza do chat interno e preservar vínculos legítimos vivos, originais e arquivos finais do projeto. SPEC R12; T27–T29.

### B07 — P1 — download ignora referência modificada

**Fato verificado:** metadata chama `verificarReferencia`, mas download usa `lerArtigo` (`estoque.ts:468`), que confere só existência/tipo. Não revalida fingerprint antes de servir.

**Reprodução H8:** referência aprovada em `AAA`, arquivo alterado para `BBB`. Verificação retornou `integro:false`; GET download retornou **200 e BBB**. O E07 entregue consulta metadata depois da alteração e só tenta download depois de remover o arquivo, deixando essa combinação sem prova.

**Correção necessária:** usar o mesmo resolver validado para metadata/publicação/uso/download; arquivo alterado exige ação explícita, sem servir bytes novos sob hash antigo. Verificar também integridade dos uploads prontos alterados externamente. Completar headers seguros e tratamento de falha do stream; não ecoar erro bruto com paths na resposta. SPEC R08/R09; T22/T33.

### B08 — P1 — junction de diretório pai escapa do workspace

**Fato verificado:** `referencias.ts`, `resolverDentroDoWorkspace`, verifica prefixo lexical e lstat somente do arquivo final. Não resolve a cadeia de pais. O arquivo final pode ser regular, mas estar sob junction que aponta para fora.

**Reprodução H10, Windows real:** `workspace/atalho` era junction para pasta externa sintética. `registrarReferencia('atalho/a.txt')` registrou o arquivo externo com sucesso.

**Correção necessária:** validar raiz real, pais e arquivo com a política específica de anexos em todas as operações. Cobrir também diretórios de uploads/stage, sem trocar a segurança geral D121 nem prometer proteção absoluta contra processo hostil do mesmo usuário. A alegação documental de T12 está errada: o teste com esse ID prova journal antes de publicação, não links/junctions. SPEC R08; T09/T12/T22.

### B09 — P2 — replay aceita identidade com metadados incompatíveis

**Fato verificado:** `estoque.ts:140` retorna upload pronto antes de comparar nome/tamanho/modo/escopo; em falha/cancelamento pode reescrever campos da mesma identidade. `artifactId` também reutiliza uploadId do cliente e `upsertArtigo` não reatribui ownership em colisão global, o que exige validação explícita.

**Reprodução H6:** reenviei uploadId pronto com outro nome e tamanho diferente; retornou o recibo antigo, sem conflito. O teste T18 entregue trata claim adulterado na mensagem, não esse replay da admissão.

**Correção necessária:** associar tentativa a pedido imutável, comparar identidade completa antes de quota/replay e definir conflito estável; impedir colisão de artefato entre donos; reconsulta do mesmo pedido deve retornar o recibo sem re-admissão. SPEC R07; T18/T19.

### B10 — P1 — landing perde o estado do primeiro arquivo pronto na falha parcial

**Fato verificado:** `enviarAnexos.ts:121` apaga o File transitório após transferência. `prepararAnexosDaLanding` (`enviarComAnexos.ts:48`) lança se o segundo falhar, sem devolver/aplicar os anexos já prontos ao draft da landing. No retry, `transferirAnexos` procura File antes de consultar o recibo (`enviarAnexos.ts:93`).

**Reprodução H11:** dois Files, primeiro concluiu, segundo falhou uma vez. Retentativa do draft original falhou no **primeiro.bin**, cujo File já tinha sido descartado. Transporte mockado controlou somente essa fronteira; lógica cliente real.

**Correção necessária:** preservar estados/recibos parciais no dono da landing, consultar upload pronto por ID mesmo sem File local e reusar o artefato. Não limpar bytes transitórios antes de o dono poder retomar. Após F5, a UI deve exibir prontos sem mensagem; hoje `useFusaoAnexos/fundirEstadoAnexos` só altera anexos de mensagens existentes, não torna esses órfãos acessíveis por si. SPEC R01/R11; T01/T25; E04 deve cobrir landing e conversa existente.

### B11 — P1 — concorrência/quota/disco não têm reserva atômica

**Fato verificado:** `estoque.ts:114` lê ativos/quota, depois aguarda filesystem antes do INSERT. Não há transação/reserva que serialize admissões concorrentes. A verificação de disco subtrai apenas o pedido atual; stage é sempre no appDir (`:55`), mesmo para destino workspace em outro volume.

**Reprodução H12:** três admissões em `Promise.all`, política padrão com concorrência 2: **3 admitidas/ativas**. O teste entregue faz chamadas sequenciais.

**Correção necessária:** admissão/reservas duráveis atômicas por recursos, contagem efetiva durante stream e reconciliação das reservas. Stage de workspace no volume do destino; hoje cross-volume falhará no link. Ensaiar esse caso e memória/stream de modo mensurado; 64 MiB positivos sozinhos não justificam todo o orçamento. Stage deve ser exclusivo: o código atual abre com `flags:'w'`, incompatível com R06. SPEC R05/R06; T08/T09/T36.

## 3. Provas e documentação não equivalem à matriz aprovada — P2

O runner de SPEC que preparei verifica presença dos IDs e status; **não verifica automaticamente a semântica de cada teste**. Esta revisão encontrou IDs associados a cenários diferentes. Um foco verde não bastaria mesmo sem as cinco falhas Windows.

- T12: teste de ordem do journal substituiu a prova de escape por links/junctions. H10 demonstra o cenário ausente.
- T15 no teste de filho grava digest fictício `'f'.repeat(64)` e exige que ele seja preservado como pronto, sem comparar aos bytes físicos. Isso valida o comportamento errado demonstrado por H5.
- T14–T17 montam arquivos/SQL manualmente e chamam `process.exit(9)` no filho (`store.test.ts:251/279/309/340`). Há processo novo na reconciliação, mas **não kill externo de escritor real parado em fronteira do pipeline**. Não equivale à prova exigida de interrupção do protocolo em execução.
- T29 começa nova chamada após tombstone, não simula recebimento em voo. T30/T31 cobrem retomada de upload, não recuperação/cópia de conversa conforme R13.
- E02, E06 e E08 não cobrem integralmente as jornadas homônimas da matriz: falta a jornada Pasta+texto/autorização de codec, Lixeira privada com falha/retry e cópia recuperada com fonte viva/tombstoned. E06/E07 usam APIs para informar pastas livres em sessão Chat, comportamento indevido que os próprios testes aceitam.
- E05 é duplo clique; não demonstra por si perda do ACK já enviado pelo servidor. E10 não substitui reexecutar C-1/C-2 completos.
- Há apenas runner E2E Linux (`platform/scripts/e2e-c3a.sh`). Não entregou o comando Windows equivalente operacional pedido no pacote. Isso é uma pendência, não motivo para declarar Linux inválido.
- Criou `docs/ENTREGA_C3A_ANEXOS.md`, décimo documento ativo fora da regra dos nove, enquanto o canônico 03 ainda declara C-2 e anexos futuros. Mover entrega extensa para a memória externa e atualizar os canônicos pertinentes (03/06/07/09), sem atribuir homologação em 08.

## 4. As cinco falhas do foco Windows

| Testes novos da C-3a | Evidência | Classificação desta revisão |
|---|---|---|
| T14/T15/T16/T17 em store.test.ts | Filho invoca Vitest com `--maxWorkers=1`, sem mínimo compatível; falha `options.minThreads and options.maxThreads must not conflict`, nenhum teste do filho coletado. | Defeito de infraestrutura/portabilidade dos testes novos. Não prova falha do protocolo por si, mas invalida essas provas no Windows. Corrigir launcher de filhos e então executar a prova real de kill. |
| T32 em lifecycle.test.ts | `EPERM` em `rmSync(dir2)` na linha 354, depois da asserção de schema. A conexão criada por getDatabase continua aberta ao tentar apagar fixture. | Defeito de teardown do teste novo, consistente com SQLite aberto no Windows. Fechar/resetar em finally antes de remover fixture. Esse resultado não basta para reprovar a migração funcional isoladamente. |

Não atribuí essas falhas à baseline ampla Windows: são alvos novos e não rodei comparação ampla nesta revisão. Não aceite a frase “legado” para dispensar a execução. Logs exatos em `foco/vitest.json`.

## 5. Correções e critérios para reentrega

1. Fechar B01/B02/B08 antes de ampliar qualquer fluxo: sem path livre, sem raiz fornecida como autoridade, sem chat inexistente/junction externa.
2. Corrigir B03/B04/B05/B11 no mesmo protocolo: fila do dono, intenção verificável, stage exclusivo no volume correto, reservas atômicas, commit único de recibo/ledger e reconciliação honesta. Não criar arquitetura paralela.
3. Corrigir B06/B07/B09: Lixeira/limpeza pendente real, referência imutável até atualização explícita e replay idempotente com conflito.
4. Corrigir B10 e implementar R13 de fato, sem misturar cópia de conversa com retransmissão de upload. Restaurar a matriz original, incluindo UI das duas entradas e prontos sem mensagem.
5. Transformar as sondas em regressões do projeto, preservando cenários/asserções substantivas; completar cenários ausentes em vez de só renomear IDs. Fixar os cinco testes Windows e entregar runner portável.
6. Rodar foco, ampla nominal baseline/current no mesmo ambiente, tipos/build/lint, C-1/C-2/C-3a e kill/reinício reais. Executar Windows específico; declarar o que o ambiente não permite. Revalidar os 36 critérios e as dez jornadas por comportamento.
7. Atualizar os nove documentos existentes adequadamente e a entrega externa com resultados exatos, limitações e ponto de parada. Sem merge/C-3b/aceite automático.

**Recomendação:** devolver à Arena para correção autônoma na mesma C-3a. Homologação humana agora faria o proprietário testar uma entrega com falhas de segurança e consistência já reproduzidas. Esta conclusão não diz que todo o trabalho é inutilizável: reaproveitar o transporte binário, a organização modular, o ledger aditivo e as peças de UI, corrigindo seus contratos e provas.
