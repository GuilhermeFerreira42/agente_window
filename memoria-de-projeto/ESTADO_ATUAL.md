**Vigente após c6206a8 · [Segunda auditoria Windows](especificacoes/EVOLUCAO-CHAT/auditoria-windows/segunda-auditoria/README.md).** A Arena já executou a primeira rodada. Partir de candidato/entrada-chats-interface em c6206a8 ou descendente conferido. Priorizar N12 e N01–N11 e revisar N13–N22 e lacunas adicionais. A prova adicional falhou em 11 das 16 verificações. Não voltar a 48e25a8.

## 30/12/2026 · Próximo passo da Arena

[Abrir a auditoria de 43 cenários](especificacoes/EVOLUCAO-CHAT/auditoria-windows/README.md). Usar o produto em `candidato/entrada-chats-interface@48e25a8` ou descendente confirmado. Começar pela faixa do título e pergunta do trecho. Codex analisou e publicou o estado local anterior. A implementação e as provas da nova rodada ficam com a Arena. Sem merge ou aceite. Os registros anteriores abaixo são históricos para esta frente.

## 28/12/2026 — Evolução do chat em revisão de SPEC

Por autorização do proprietário, foram criados três agentes de pesquisa nesta sessão e consolidado o [pacote de SPECs candidatas](especificacoes/EVOLUCAO-CHAT/COMECE_AQUI.md). Ele contém mapa de integração no monolito modular e propostas de entrada de arquivos, gerenciamento de chats, aparência/feedback e multiagente.

Base do produto db46292 e da memória 881e4ea. Referência recente de estudo VS Code 1.151.1, commit 5333c1dd678257d8b3d71cbd683e0923ad2d3d0d, no clone local ignorado referencias-locais/vscode. As propostas reutilizam os donos existentes e não substituem automaticamente D71/roadmap. Não houve implementação, execução de testes, migração ou operação no perfil real.

Próxima ação — revisar as decisões de produto antes de autorizar a primeira entrega. Critérios nos documentos são testes futuros, não evidências de execução. Resumo portátil nos docs 03/06/07 do produto. O proprietário autorizou commitar e publicar esta preparação para revisão independente; implementação continua pendente.

# ESTADO ATUAL — memória do projeto

> **Documento vivo — atualizado em 28/12/2026 (saneamento documental).** Separa **estado vigente**, **planejamento/frentes abertas** e **histórico**. O registro integral anterior a 28/12/2026 (fotografias das rodadas de 11–12/2026) está preservado, com destinos relativos dos links ajustados ao arquivamento, em [`arquivo_morto/ESTADO_ATUAL_HISTORICO_2026-11_12.md`](arquivo_morto/ESTADO_ATUAL_HISTORICO_2026-11_12.md); o histórico mais antigo está em [`arquivo_morto/COMECE_AQUI_HISTORICO.md`](arquivo_morto/COMECE_AQUI_HISTORICO.md). Os **documentos canônicos do Agente Window** (repositório do produto, branch `arena`) são a fonte oficial: estado em `docs/03`, planejamento em `docs/06`, histórico em `docs/07`, aceites humanos em `docs/08` e provas em `docs/09`. Esta memória referencia, não duplica; em caso de divergência, valem os canônicos.

## Estado vigente — 28/12/2026

- **Exclusão R1–R7 aceita no Windows (24/12/2026) e integrada à `arena`** (merge `cd7b221`, registrado pelo proprietário), com documentação e verificação de perfil em `5dd5b99` e `1997cb9`. **Publicada no repositório oficial** — a revisão `1997cb9` registra essa entrega. O saneamento e a regra do App foram publicados depois em `5945287` no produto e `9da670d` na memória. Essas são revisões de referência das entregas. Aceite **específico** dessa exclusão: não encerra as pendências gerais da S12, não homologa a S12 e não autoriza outras exclusões antigas do perfil real. Causa reproduzida: `SQLITE_READONLY`/`EPERM` por rótulo obrigatório de integridade baixo do Node na árvore do projeto; a distribuição oficial Node 26.13.0 em `%LOCALAPPDATA%/AgenteWindow/runtime` passou na verificação de escrita do perfil e em inserção transacional revertida. Nenhum código ou teste alterado nesta rodada.
- **S12 integrada à `arena`; homologação final e aceite humano geral da S12 continuam em aberto** — inclui a evidência de Lixeira nativa do Windows para a revisão integrada e a ressalva de cobertura de “Parar após Continuar” da gravação de pré-homologação. Limites e roteiro no canônico `08`; evidências no canônico `09`; pendências gerais pós-aceite em `06`.
- **`App.tsx` — regra ajustada em 28/12/2026** (canônicos `04 §1` regra 3 e `04 §2.2`; registro em `09`): o `App.tsx` **pode crescer para conectar módulos**; a contagem de linhas é **indicador para revisão**, nunca autorização baseada exclusivamente em um teto fixo; regras de negócio, estado de domínio, persistência e efeitos com lógica pertencem aos módulos responsáveis. **Critério de revisão:** *“Ao retirar um módulo, devem restar no `App.tsx` apenas as ligações e a montagem que precisam ser removidas.”* A revisão das responsabilidades e as fronteiras existentes (incluindo o teste `sindicoFronteira` e o processo “extrair primeiro”) permanecem vigentes. Medição vigente: **942 linhas físicas** em `1997cb9` (era 940 em `438014a`). A skill [preservar-pontos-de-composicao](../skills/preservar-pontos-de-composicao/SKILL.md) é alinhada a esta regra na mesma rodada (commit próprio, mesma data).
- **MM-I pausada** (busca automática sem horário e lote misto reprovados no teste real; homologação e aceite em aberto). **MM-O depende de decisão do proprietário** — depois da deliberação sobre a MM-I e de autorização própria.
- **Nenhuma alteração de código, testes, interface ou próxima fatia foi feita nesta rodada** — apenas documentação e a skill.

## Planejamento e frentes abertas

- **Preservar o aceite específico e retomar as pendências gerais anteriores da S12** — rotação/limitação de `exclusao.log`, apresentação do `correlationId` no painel de pendências e as pendências gerais anteriores da S12 (canônico `06` do produto). Não executar outras exclusões antigas do perfil real.
- **Homologação final e aceite humano geral da S12 — decisão do proprietário** (roteiro e limites em `08`/`09` do produto).
- **Pauta aberta — terminal e escrita externa no Chat sem projeto** — três mudanças para discussão posterior (terminal interativo, execução de comandos pelo agente, revisão da restrição de escrita à pasta privada); sem autorização, nada inicia.
- **Discussão futura reservada** (pós-MM-O) — reavaliação de prioridade antes da extensibilidade; conteúdo e resultado não definidos.

## Revisão do saneamento

A revisão posterior corrigiu a descrição das revisões publicadas, distinguiu a integração anterior da S12 do merge da exclusão e retirou da skill a expressão residual sobre adotar outro limite. O arquivo histórico do documento 06 do produto foi completado com o texto de 1997cb9; cabeçalhos agora informam o ajuste dos links relativos. Nenhum código, teste ou aceite foi alterado.

## Histórico

- O registro integral anterior a 28/12/2026 está em [`arquivo_morto/ESTADO_ATUAL_HISTORICO_2026-11_12.md`](arquivo_morto/ESTADO_ATUAL_HISTORICO_2026-11_12.md) — decisões, evidências, SHAs e fotografias preservados, com ajustes nos destinos relativos dos links.
- Entradas anteriores do `COMECE_AQUI.md` (04–06/12/2026 e mais antigas) estão em [`arquivo_morto/COMECE_AQUI_HISTORICO.md`](arquivo_morto/COMECE_AQUI_HISTORICO.md).
- Detalhes das exclusões antigas no perfil real permanecem fora do Git, conforme registrado no histórico; não operar nelas sem decisão explícita do proprietário e verificação segura.
