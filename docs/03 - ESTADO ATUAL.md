## 28/12/2026 — SPECs candidatas da evolução do chat

Por solicitação do proprietário, o Codex coordenou três agentes de pesquisa e preparou propostas para entrada de arquivos/referências, ciclo de vida dos chats, aparência/feedback e delegação multiagente. Produto de partida arena@db46292; referência de estudo VS Code 1.151.1 (5333c1dd678257d8b3d71cbd683e0923ad2d3d0d). Nenhum código, teste, runtime ou perfil foi alterado nesta preparação.

O mapa de integração preserva o monolito modular, os donos de sessão/anexos/execução/provedores e o App como composição. A sequência proposta é entrada → chats → aparência → multiagente → retomada multimodal. Este é planejamento candidato; não substitui automaticamente o roadmap vigente, a D71 histórica ou os aceites pendentes da S12.

Próxima ação desta preparação — revisar as decisões de produto do pacote antes de autorizar uma fatia. O detalhamento está na memória externa em especificacoes/EVOLUCAO-CHAT/COMECE_AQUI.md; o resumo portátil e os gates estão no início do doc 06.

# 03 - ESTADO ATUAL — onde a obra parou

> **Documento vivo — atualizado em 28/12/2026 (saneamento documental).** Este arquivo separa claramente **estado vigente** (esta seção e a seguinte), **planejamento** (`06`) e **histórico** (`07` e `docs/arquivo_morto/`). O registro integral do `03` anterior a 28/12/2026 está preservado, com destinos relativos dos links ajustados ao arquivamento, em [`arquivo_morto/03_ESTADO_ATUAL_HISTORICO_2026-11_12.md`](arquivo_morto/03_ESTADO_ATUAL_HISTORICO_2026-11_12.md).

## Estado vigente — 28/12/2026

**Exclusão R1–R7 aceita no Windows e integrada à `arena`.** O proprietário testou a exclusão do chat antes travado e confirmou “deu certo”; em seguida autorizou documentação, commits e o merge na `arena`. O merge `cd7b221` integra as correções de `47c4c74` (preparação atômica, cobertura completa do plano de anexos e diagnóstico sanitizado por `correlationId`) e `e514c74` (anexo vinculado durante a limpeza, processado antes da exclusão do ledger). A documentação e a verificação do perfil ficaram em `5dd5b99` e em `1997cb9`. Base do produto: `fa9bdaa`. **A revisão `1997cb9` registra a correção de exclusão e seu aceite.** O saneamento documental foi publicado posteriormente em `ef04e74`, seguido do ajuste da regra do App em `5945287`. Esses identificadores são revisões de referência das entregas; não representam um topo remoto permanente. A aceitação é **específica desta exclusão** e não encerra as pendências gerais da S12 nem autoriza outras exclusões antigas do perfil. O aceite está registrado em `08`; o diagnóstico e a execução reproduzível estão em `09`; a próxima ação é preservar o aceite e retomar as pendências gerais anteriores da S12.

A causa local foi reproduzida como `SQLITE_READONLY` no SQLite e `EPERM` ao criar arquivo no perfil: o executável Node instalado na árvore do projeto herdava rótulo obrigatório de integridade baixo. A mesma versão oficial de Node 26.13.0, instalada em `LocalAppData/AgenteWindow/runtime` com checksum conferido, passou na verificação de escrita do perfil e numa inserção transacional revertida (`ROLLBACK`). Nenhuma ACL foi alterada. O helper `platform/scripts/check-profile-write.mjs` verifica o perfil antes de abrir uma instância enganosa com escrita impossível.

Validação técnica local de `e514c74` no Windows — `preparacaoDelecao.test.ts` 8/8 e `deletions.test.ts` 23/23, total 31/31; `tsc -b --force` sem erros. O destino físico da exclusão na Lixeira **não** foi comprovado pelo agente; a bateria geral não foi reexecutada nesta entrega. O aceite humano limitou-se ao fluxo exercitado pelo proprietário.

**`App.tsx` — ponto de composição.** **Pode crescer para conectar módulos; a contagem de linhas é indicador para revisão, nunca autorização baseada exclusivamente em um teto.** Regras de negócio, estado de domínio, persistência e efeitos com lógica pertencem aos módulos responsáveis. **Critério de revisão:** *“Ao retirar um módulo, devem restar no `App.tsx` apenas as ligações e a montagem que precisam ser removidas.”* A revisão das responsabilidades e as fronteiras existentes (incluindo o `sindicoFronteira`) permanecem vigentes. Regra canônica: `04 §1` regra 3 e `04 §2.2` (ajustada em 28/12/2026, substituindo o teto de 940 de 24/12/2026); registro detalhado (incluindo o escopo e os limites do `sindicoFronteira`) em `09` (seções 24/12/2026 e 28/12/2026). Medição vigente: **942 linhas físicas** em `1997cb9` (`wc -l platform/apps/workbench-v2/src/App.tsx`; duas linhas aditivas da ligação do aviso com `correlationId` foram autorizadas pelo proprietário em 24/12/2026 — ver `09`).

**S12 — integrada à `arena`, homologação final e aceite humano em aberto.** A revisão de código validada no Windows foi `8f2fd7c53b14d2413abfae9837ff5f058c0ad6f9` (typecheck, build e matriz 204 aprovados / 0 falhas / 13 omissões; Lixeira nativa, primeiro envio com F5, troca durante o envio, Agir 5/5). A Arena entregou a pré-homologação em vídeo no Debian sobre `ea23a8c`; a cobertura de **Parar após Continuar** permanece como ressalva da gravação. A integração à `arena` foi autorizada e está no remoto. **A homologação final e o aceite humano (geral) continuam em aberto**, incluindo a evidência de Lixeira nativa do Windows para a revisão integrada e a ressalva de Parar após Continuar. A aceitação específica da exclusão R1–R7 **não** homologa a S12.

## Planejamento e frentes abertas

- **Aceite humano geral da S12** — pendente de decisão do proprietário; roteiro e evidências em `08` e `09`.
- **S12 — pendências gerais remanescentes** (rotação/limitação de `exclusao.log`, apresentação do `correlationId` no painel de exclusões pendentes, e as pendências gerais anteriores da S12): registradas em `06` (24/12/2026).
- **MM-I — pausada** com homologação e aceite em aberto (busca automática sem horário e lote misto reprovados no teste real; detalhes no planejamento). Ver `06` e `09`.
- **MM-O — saída multimodal por adapter** — depende da deliberação do proprietário sobre a MM-I e de autorização própria.
- **Pauta aberta — terminal e escrita externa no Chat sem projeto** — três mudanças para discussão posterior (terminal interativo, execução de comandos pelo agente, revisão da restrição de escrita à pasta privada); não autorizadas. Ver `06`.
- **Discussão futura reservada** (pós-MM-O) — reavaliação de prioridade antes da extensibilidade; conteúdo não definido. Ver `06`.

## Onde está o histórico

- **Histórico desta linha do tempo:** `07 - HISTORICO.md` (único lugar de diário/changelog) e, para o registro integral das rodadas anteriores (até 24/12/2026), [`arquivo_morto/03_ESTADO_ATUAL_HISTORICO_2026-11_12.md`](arquivo_morto/03_ESTADO_ATUAL_HISTORICO_2026-11_12.md) — decisões, evidências, SHAs e fotografias preservados, com ajustes nos destinos relativos dos links.
- **Planejamento, dívidas e sequência vigente:** `06 - PROXIMAS FASES E DIVIDAS.md`.
- **Aceites e roteiros humanos:** `08 - HOMOLOGACAO.md`. **Provas e ambiente:** `09 - TESTES E AMBIENTE.md`.
- **Regra final:** em dúvida entre criar artefato / assumir algo / apagar — não criar, preservar, reinspecionar, perguntar (`01`).
