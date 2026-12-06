# Adendo de fechamento — confirmação recebida e pacote v2 entregue

O proprietário confirmou This Computer como botão excluído e incluiu explicitamente a lateral de sessões na C-2. A identificação do botão deixou de ser hipótese. Pacote especificacoes/C-2/ revisado, com 08_LAYOUT_CENTRO_E_SESSOES.md, R12/T25–30, provas de agrupamento por contexto/raiz real e seletor superior LLM obrigatório. ZIP C-2_PACOTE_ARENA_2026-11-16_v2.zip: 41 arquivos/hashes íntegros. Nenhum código/canônico alterado. As pendências e o estado do ZIP v1 descritos no parecer abaixo são históricos desta análise, anteriores à confirmação.

---

# Conferência da SPEC C-2 com o vídeo do proprietário — 16/11/2026

## Resultado

**O pacote C-2 v1 está alinhado quanto à função, mas não fixa suficientemente a aparência pedida.** A redação precisa tornar obrigatórios o desenho da tela central e o seletor real de LLM no lugar visual de Copilot. A revisão não implementou o produto nem alterou o ZIP original.

## Material e método

- Vídeo original: `C:/Users/Usuario/Videos/Record_2026_11_16_17_30_57_182.mp4`, 44,42 s, 1872×1080, com áudio.
- Amostragem visual do vídeo inteiro em intervalos de aproximadamente 3 s (15 frames), mais frames de resolução original em 19,5 e 30,5 s. Contato em contato.jpg; extrações em frames/.
- Transcrição auxiliar local por faster-whisper base já em cache, sem download/instalação/envio do vídeo a terceiros. Texto automático contém erros; foi usado apenas junto dos frames e da mensagem explícita do proprietário.
- Captura fornecida codex-clipboard-af261976-a8f9-443a-b9f6-9f15fc5caaa8.png: mesma referência VS Code 1.146, com setas também nas laterais. O pedido atual se refere à tela inicial central; não se presume autorização para reorganizar todo o chassi.

O diálogo About mostra a versão 1.146. Menus foram observados abrindo no vídeo; **não foi testada a execução funcional desses serviços no VS Code nem no Agent Window nesta revisão**. O fato de o original funcionar não substitui fiação e testes nos serviços locais.

## Comparação

| Elemento observado/pedido | Pacote v1 | Ajuste necessário |
|---|---|---|
| Título central acima do composer, grande área livre e card de entrada horizontal | Referência 1.146 e viewports estão citados, mas o desenho fica genérico | Fixar composição, alinhamento e hierarquia pelo novo vídeo, sem reusar a frase longa da landing atual como layout obrigatório |
| Faixa de seletores acoplada à borda superior do card | Sem posição explícita dos seletores | Exigir essa organização no desktop; comportamento responsivo equivalente em janela pequena |
| Copilot na faixa superior, com menu de runtimes no original | SPEC permite trocar por seleção real OU informação estática do aplicativo | Remover a alternativa estática: nessa posição fica seletor funcional das LLMs configuradas, preservando providerId/modelId/Auto |
| Campo de texto e toolbar inferior dentro do card | Reuso/altura/teclado descritos | Fixar distribuição: ações/modo/estado/permissões à esquerda, modelo/contexto/voz/envio à direita, respeitando funções locais |
| Modelo mostrado também no canto inferior direito | Pacote exige identidade exata, sem mapear as duas posições | Não criar duas seleções independentes. Topo e eventual resumo/atalho inferior têm o mesmo dono e a mesma seleção efetiva |
| Faixa de dica abaixo do card | Não especificada | Prever apresentação discreta em PT-BR sobre iniciar outra conversa, sem promessas ou backend fictícios |
| Botão que o proprietário exclui | Não identificado pelo nome na fala | No trecho de aproximadamente 19 s o cursor está junto de This Computer; provável interpretação, **ainda precisa de confirmação** |
| Menus Interactive/Plan/Autopilot e opções de permissões do original | Pacote já limita ao que existe no produto | Preservar: sem Autopilot, grants persistentes ou permissões assistidas novas por fidelidade visual |
| + e ditado | Pacote limita ao que existe/é comprovado | Preservar: não habilitar upload/voz pela aparência. Nenhuma mudança de escopo para C-3/MM-I/MM-O |

## Ajuste documental preparado para revisão

1. Referência visual prioritária da C-2: **centro da gravação de 16/11**, mantendo o monolito modular e os controles locais reais. Referência antiga de 13/11 continua auxiliar.
2. Desktop: conjunto centralizado na área útil do centro, descontando laterais; título acima, faixa de seleção presa ao topo do card, textarea e toolbar dentro do card, dica abaixo. O card observado tem aproximadamente 800 px de largura no frame 1872×1080; é alvo visual dessa referência, não regra para todas as resoluções nem medida com DPR/zoom confirmados.
3. Seletor que ocupa a posição de Copilot abre catálogo real de LLMs, não mostra só um rótulo do aplicativo e não instala/seleciona harnesses Copilot/Claude Code/Codex. Opções compõem provider/model exatos ou Auto, conforme contratos existentes.
4. Modelo e contexto no rodapé usam fatos atuais: limites desconhecidos continuam desconhecidos; não copiar 144K ou o nome meu-pool da gravação como defaults. Se o modelo inferior também for acionável, abre a mesma seleção, sem fonte independente.
5. Identificação Chat/Pasta e pasta real permanecem necessárias, mas integradas à apresentação superior em vez de acrescentar grupos desconexos à referência. A retirada do eventual seletor de AMBIENTE não elimina a seleção de CONTEXTO Chat/Pasta.
6. Usar labels PT-BR, tokens existentes, resize/scroll/IME/foco e viewports definidos no pacote. Não copiar textos ingleses, ambientes remotos, credenciais, conta fictícia ou mecanismos de autonomia.
7. Acrescentar à matriz C2-T01/02/07/16/18/19 evidências das posições e do seletor superior efetivo: screenshot nos dois viewports e primeiro HTTP provando a mesma seleção mostrada. Captura visual não prova execução de LLM.

## Pendência única para fechar o adendo visual

Confirmar se o botão excluído é **This Computer**, mantendo Chat/Pasta e o seletor de LLM. Pergunta enviada ao proprietário nesta rodada. Até a resposta, a identificação é hipótese, não decisão aprovada.

Não foram modificados código, canônicos, commits ou o pacote/ZIP v1. As mudanças acima são uma proposta concreta para atualizar o pacote assim que a identificação do botão estiver confirmada. Nenhuma implementação C-2 foi iniciada.

