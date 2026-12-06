# Referências e limite de evidência

## Projeto — fontes primárias internas

- Canônicos 01/03/05/06/08/09, na base indicada. O mapa vigente em 06 prevalece sobre fotografias históricas.
- Replanejamento de 13/11: C (C-T17/C-T18), F (ordem), H (contratos/capacidades/armazenamento), G (direções G1/G2). Cópias curadas na pasta `referencias/` deste pacote, com sufixo HISTORICO quando a fotografia antecede as entregas; sua existência não significa código implementado.
- Pacote C-3a `08_FRONTEIRA_C3B.md`; C-3a homologada, código atual e hashes em BASE_CODIGO. Não exigir que a Arena adivinhe detalhes só pela conversa.

## Padrões web consultados em 19/11/2026 — fontes primárias

- [WHATWG HTML — mídia, controles e canPlayType](https://html.spec.whatwg.org/multipage/media.html): os elementos nativos expõem controles/reprodução/seek; compatibilidade não é demonstrada só pelo MIME. Uma indicação “maybe” ou “probably” ainda exige lidar com erro real de decode. A SPEC pede fixtures reais e não promete todos os codecs.
- [IETF RFC 9110 — Range, HEAD e respostas parciais](https://www.rfc-editor.org/rfc/rfc9110.html#name-range-requests): fundamenta serving por intervalo e respostas coerentes para mídia. Não é necessário implementar multipart ranges; o contrato deste pacote documenta a opção de ignorar ranges não suportados com resposta integral.

Nenhuma biblioteca externa de player, motor de IA ou SDK é necessária para as decisões desta fatia. Não foi feita inferência real de modelo nem benchmark de codec no produto durante a preparação do pacote. As decisões de arquitetura são recomendações especificadas a comprovar pela Arena; as descrições do estado atual são fatos de leitura do checkout.
