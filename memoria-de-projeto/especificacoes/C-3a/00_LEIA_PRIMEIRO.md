# C-3a — pacote de especificação para a Arena

Preparado em 18/11/2026. **Especificação candidata à execução, não implementação nem homologação.** O proprietário autorizou preparar este pacote. A Arena começa a implementação somente quando ele a autorizar. Não iniciar C-3b, U-1, MM-I ou MM-O por consequência.

Base examinada: `3a78ca0500236752393ab822c72b03017b6cef11`, branch `0f2e5de2-agente-window`. A C-2 está tecnicamente encerrada; este pacote não atribui aceite humano ausente. P-A/P-B/P-C e C-1 são infraestrutura a preservar. MM-0 fornece contratos, não upload. M1–M8/MC1 e memória operacional continuam separados.

## Ordem de leitura

1. No checkout atual: `AGENTS.md`, canônicos 01 → 02 → 03, depois 04/05/06/08/09 pertinentes. São nove canônicos; não criar um décimo.
2. [SPEC](01_SPEC_C_3A.md), [contratos](02_CONTRATOS_E_ESTADOS.md), [mapa com evidências](03_MAPA_E_EVIDENCIAS.md).
3. [matriz de aceite](04_MATRIZ_DE_ACEITE.md), [validação Debian/Windows](05_VALIDACAO_DEBIAN_WINDOWS.md), [execução e autorrevisão](06_EXECUCAO_E_AUTORREVISAO.md).
4. [roteiro e entrega](07_ROTEIRO_E_ENTREGA.md), [fronteira com C-3b](08_FRONTEIRA_C3B.md), [fontes](REFERENCIAS.md).

Entregar somente C-3a: receber bytes reais de qualquer formato, guardar com segurança, vincular à conversa e reabrir offline. **Armazenado não significa compreendido pelo modelo.** Nenhum player, geração, OCR, extração ou novo codec de provedor é obrigatório aqui.

As decisões G1/G2 vigentes já substituem a antiga restrição UTF-8/16 MiB. Não usar o arquivo morto como norma. Este pacote detalha essa direção; não autoriza alterar segurança, arquitetura ou escopo aprovado. Divergência nova material deve ser registrada antes da implementação afetada; escolhas técnicas internas e correções no escopo são autônomas.

Os scripts desta pasta são instrumentos de validação **futura**, não testes implementados do produto. Na preparação, só sua sintaxe e recusa de implementação ausente são verificáveis. Logs verdes da implementação ainda precisam ser produzidos pela Arena. `MANIFESTO.json` permite conferir a transferência do pacote.

Depois de extrair o ZIP, executar `node VERIFICAR_PACOTE.mjs` nesta pasta confere os hashes. A [mensagem de encaminhamento](MENSAGEM_PARA_ARENA.md) é um texto sugerido para o dono autorizar a próxima execução; sua presença no pacote não equivale à autorização já concedida.

Pare na entrega para homologação humana. Não faça merge nem declare aceite; commit/push somente no ref expressamente autorizado pelo proprietário. Não use dados reais nem encerre o servidor do usuário na 5174.
