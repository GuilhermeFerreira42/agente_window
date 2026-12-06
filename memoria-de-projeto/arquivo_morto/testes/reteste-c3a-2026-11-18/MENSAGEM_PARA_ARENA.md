# Mensagem sugerida para a próxima correção, se autorizada pelo proprietário

A revisão Windows de `554f400` confirmou progresso: suas 19 regressões passaram, assim como 7 testes da borda HTTP. Não é para reimplementar os pontos já corrigidos ou acrescentar novas camadas de segurança.

Ainda há cinco reproduções de problema de dados nesta reentrega, documentadas em `PARECER_REENTREGA_C3A.md` e nas sondas S01–S05:

1. Mesmo nome e tamanho geram a mesma identidade para arquivos diferentes; o download do segundo devolve o primeiro.
2. Dois PUTs que entram juntos removem o stage um do outro; ambos falham.
3. A porta de limpeza de um chat deixa seu blob órfão e remove uploads do vizinho. A prova T28 ainda exclui sessão inteira, não chat interno.
4. Duas confirmações simultâneas do mesmo plano criam duas cópias, com recibos diferentes.
5. Origem tombstoned depois de prepare continua fornecendo bytes no confirm.

Corrija esses casos usando os donos, filas e ledger existentes. Preserve identidade/recibo por tentativa, não por nome/tamanho; claim do escritor antes do primeiro await; limpeza por ownership real; progresso/recibo durável do plano e revalidação de origem. Não criar runtime/store/arquitetura paralela ou novo programa de segurança.

No foco Windows houve 177 aprovados, dois testes falhos e uma suíte sem coleta (20 testes impedidos). Ajuste o caminho do launcher de `store.test.ts` e a fixture de Lixeira T27/T28 que espera XDG no Windows. Não mude o produto para satisfazer uma asserção de plataforma errada.

A E05 falhou na suíte completa com PUT de upload retornando `session_publication_pending`; passou isolada. E06–E10 passaram em execução filtrada. Investigue a intermitência com o trace; não apagar a execução vermelha ou adicionar espera cega. Feche o foco/kill/restart/E2E completo, comparação nominal e demais gates da SPEC.

Use o pacote de reteste para reproduzir antes de corrigir. As sondas externas estão portáveis; vermelho atual prova o comportamento, não uma implementação corrigida. Atualize a entrega e os canônicos pertinentes com evidência exata. Sem merge, sem C-3b e sem aceite automático; parar para homologação individual após reentrega comprovada.
