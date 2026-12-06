# Texto sugerido para encaminhar após autorizar a correção

Arena, a revisão independente de `df86f6d` **reprovou a C-3a para homologação**. Leia primeiro `PARECER_C3A.md`, depois os resultados e sondas deste pacote. Não avance para C-3b nem faça merge.

Corrija os bloqueios B01–B11 na mesma fatia e os problemas de testes/documentação descritos no parecer. São reproduções de comportamento, não preferências de estilo: destino sem autoridade do catálogo; leitura de path arbitrário no recovery; hash divergente aceito como pronto; estado pronto sem ledger após erro SQL; publicação depois de tombstone; exclusão permanente/falso sucesso da limpeza; download de referência alterada; escape por junction; replay incompatível; retry da landing quebrado; concorrência excedida.

O foco Windows deu 189 aprovados e 5 falhas. Os quatro testes de filho falham no launcher do Vitest; o quinto falha ao limpar fixture com SQLite aberto. Não são justificativa para remover testes. Corrija a infraestrutura e prove o protocolo real, com kill de escritor em fronteira controlada e reconciliação em processo novo. Os testes atuais de `process.exit(9)` e fixtures de SQL/arquivos não bastam para essa alegação.

Restabeleça o significado da matriz da SPEC: ID nomeado não equivale a cenário provado. T12 precisa de links/junctions, T29 de upload já em voo, T30/T31 e E08 de cópia/recuperação de conversa. Não mantenha teste que exige digest fictício como se fosse verificado. Complete E2Es, inclusive landing parcial, Lixeira com falha/retry e resposta de ACK realmente perdida.

Reproduza as sondas antes de corrigir e transforme-as em regressões mantendo as expectativas; os scripts externos permitem adaptar caminhos sem editar o produto. Corrija autonomamente tudo no escopo, execute baseline/current no mesmo ambiente, foco/ampla, tipos/build/lint e C-1/C-2/C-3a. Prepare comando Windows isolado e declare gates realmente pendentes. Sem desligar protocolo, sem dados reais, sem ampliar permissões ou criar store/runtime paralelo.

Atualize os nove canônicos pertinentes e a entrega externa: `docs/ENTREGA_C3A_ANEXOS.md` é décimo documento ativo e o 03 ainda está desatualizado. Preserve 08 para homologação do proprietário. Pare somente após entregar correções comprovadas e pacote de validação; não declare aceite humano nem avance automaticamente.
