# Execução e autorrevisão da Arena

## Antes

Conferir branch/HEAD/estado, pacote íntegro, canônicos e divergências com base. A memória externa é contexto operacional; nunca implementar sistema paralelo de memória nem confundir com M1–M8. Elaborar mapa de impacto curto contra `03_MAPA...` e decidir onde passa a autoridade de owner/run/geração. Se o código já mudou, registrar antes de adaptar contratos. Não pedir aprovação para cada detalhe técnico já coberto pela autorização; se houver decisão de produto incompatível, explicar a questão concreta.

## Implementação incremental, uma fatia

1. Baseline nominal e fixtures de mídia válidas, isoladas. Reproduzir ausência de preview/envelope/saída e falhas pertinentes antes de corrigir. Provas vermelhas devem falhar pela propriedade esperada, não só por import inexistente.
2. Contrato aditivo MM-0 e persistência/projeção, sem regravar históricos. Renderers/fallback em componentes próprios. Serving de mídia pelo resolver/ledger existente.
3. Porta de saída gerenciada e integração de produtor local injetado com o mesmo protocolo de publicação/retomada; falhas determinísticas antes/depois de publicar bytes e vincular mensagem.
4. Regressões, mídia real em Playwright, limites/cleanup e UI claro/escuro/800×600. Corrigir tudo que for defeito desta fatia. Não encerrar no primeiro verde parcial.
5. Gates completos e entrega preenchida; docs canônicos adequados (03/04 se arquitetura/05 se decisão/06/07/09), sem documento número 10 e sem aceite no 08. Parar para o proprietário.

## Revisão crítica obrigatória, sem novo projeto de segurança

- Meu teste confirma comportamento real ou repete uma fórmula da implementação? Existe fixture que quebra a minha suposição (mesmo nome, dois donos, mesmo id, payload diferente, replay pós-reinício)?
- O guard roda **antes da mutação**? O produtor tardio pode publicar após cancelamento/exclusão? O ID necessário à recuperação é durável antes de copiar (U4)?
- O artefato gerenciado usa a raiz que resolver/cleanup realmente entendem? O replay conserva bytes/recibo, sem enfileiramento global ou store novo?
- Range nativo preserva ownership e conteúdo; erro em player não mascara sucesso de armazenamento? HTTP 200 com mídia inválida não é reprodução comprovada.
- A mensagem só de mídia usa canal de publicação real, reabre e recupera? A UI ou normalizador descarta campo novo por whitelist? Os snapshots locais e o transcript usam o mesmo envelope?
- Todos os anexos ainda são excluídos do envio ao modelo sem codec? Preview não pode ser vendido como capacidade de IA.
- Cards legados, tema claro, janela pequena, leitor de tela, teclado e troca de conversa funcionam sem vazamento de áudio/requisições/URLs?
- Estou somando suítes sobrepostas, reutilizando número de commit anterior ou chamando falha nova de legada sem comparação nominal?

Para cada achado, reproduzir→corrigir no dono→regressão→gate afetado. Usar os existentes sem acrescentar hardening genérico, novo framework de eventos ou workers. A meta é reduzir idas e vindas por evidência suficiente, sem prometer zero bugs.

## Limites da parada

Nenhum resultado técnico equivale à homologação do proprietário. Sem avançar U-1/MM-I/MM-O/C3 subsequente automaticamente. Sem merge/force push. Se o ambiente não permite um gate, registrar exatamente o que falta; não desabilitar protocolo em VITEST, fakear mídia, remover assert ou apresentar screenshot de mockup como execução real.
