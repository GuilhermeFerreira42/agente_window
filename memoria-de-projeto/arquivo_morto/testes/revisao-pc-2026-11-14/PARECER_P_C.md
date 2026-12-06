# Parecer técnico independente P-C — 14/11/2026

**Resultado: REPROVADA nesta rodada.** Duas violações do contrato aprovado foram reproduzidas com dados sintéticos: exclusão prossegue sem cancelamento confirmado de run vivo e descarte de conteúdo local adicional na restauração de identidade excluída.

## Material e ambiente

Arquivo recebido: `C:/Users/Usuario/Desktop/arena/agente_window_restaurado.tar.gz`, SHA-256 `B3997DCC96107FB8A77EE250FFA051E53DA6FEE84E9DC1C3ACACBFD1709FED9B`. Inventário de 1.496 entradas conferido, sem caminhos absolutos/traversal nem links. Extração em `C:/Users/Usuario/Desktop/arena/revisao-pc-2026-11-14/agente_window`, sem sobrepor o projeto principal; `.git`, node_modules e runtime do pacote não foram extraídos. A ref de branch contida no tar informa `d7a69f7c89bf97d8adf5600733afb7f982ab345f`; isso identifica o metadado recebido, não é verificação byte a byte dos fontes contra GitHub.

`ENTREGA_P_C.md` e `/home/user/execucao-pc/` não constam do pacote inspecionado; não alego leitura dessas evidências. Revisão baseada na SPEC local aprovada (`replanejamento-2026-11-13/SPEC_PERSISTENCIA.md` §§5–6, P-T07/08/09/10), no código e em provas próprias. A P-B em c581bfa já passou o gate Windows na sessão anterior; a pendência correspondente no relato da Arena está desatualizada.

Windows, Node oficial 26.13.0; dependências existentes reutilizadas via junction e SQLite compatível 12.11.1 por alias/preload externo. Perfis HOME/DB/JSONL/configurações/TEMP sintéticos, sem chaves de provedor, fora do repo. Nenhum dado, processo ou terminal humano utilizado. Fontes entregues não foram alterados; sondas e configurações só nesta pasta operacional. Junctions compartilham dependências/runtime: não remover recursivamente sem conferir os alvos.

## PC-R1 — Exclusão continua com cancelamento pendente (P1)

**Código:** `App.tsx:1495–1500`. O resultado de `await controle.abortar()` é ignorado; erros são engolidos e o controle de execução é removido do mapa no finally. Em seguida, o DELETE é enviado. O estado `excluindo` só é marcado depois desse await, permitindo novas ações durante a espera.

O cancelador existente (`bairros/2-inteligencia/casas/agir/ui/client/api.ts`) retorna `pending` quando não obtém identidade, falha de rede, timeout ou resposta sem confirmação terminal. A SPEC exige aguardar um estado terminal reconhecido antes da exclusão; aguardar apenas o retorno da Promise não atende.

**Prova:** sonda externa reutiliza App e seu harness real, inicia uma execução SSE sintética, mantém o stream aberto, responde `status:pending` ao cancelamento e solicita excluir. O mock de `removePersistedSession` foi chamado uma vez, quando o esperado é nenhuma chamada até parada confirmada. Demais serviços de rede são fixtures do harness, não provedores reais. A prova demonstra a admissão incorreta do DELETE na UI, não afirma execução real de comando destrutivo em background.

**Impacto:** exclusão e eventual remoção de worktree podem concorrer com execução cujo término não foi confirmado. Também se perde o controle local que permitiria continuar acompanhando/cancelando a execução. Os guardas de tombstone para novos acessos não substituem a espera por efeitos já iniciados.

**Correção:** marcar a suspensão da sessão antes de aguardar cancelamento; conservar o controle até confirmação terminal. Tratar `pending`/erro como exclusão não concluída e retomável, sem enviar DELETE nem anunciar sucesso. A proteção também deve contemplar runs originadas em outra aba/cliente, no contrato do servidor conforme o modelo de execução existente. Testar pending, timeout/erro, cancelamento confirmado, efeito em andamento e novas ações durante a espera, não só resolverContextoAgir após tombstone.

Evidências: `sonda-ui.test.tsx`, `preparar-sonda-ui.mjs`, `sonda-cancelamento.log/json`. Caso selecionado: `Sonda independente P-C cancelamento`.

## PC-R2 — Restauração apaga mensagens locais adicionais (P1)

**Código:** `sessionRecovery.ts:99–105`, chamado no App antes de `install`. Para qualquer recuperação local ausente da lista saudável, um GET 410 remove o backup integralmente. Não existe distinção entre dados já excluídos e conteúdo local adicional não confirmado, nem oferta de cópia antes da remoção.

**Prova:** gravada uma recuperação de conversa sintética com uma nova mensagem local nunca confirmada; GET por identidade simulado como 410. Após `descartarRecuperacoesExcluidas([])`, `readSessionRecoveries()` retorna `[]`: a mensagem adicional desapareceu. A sonda usa o store/recovery reais com localStorage jsdom; não altera dados pessoais.

**Impacto:** ao recarregar uma aba com edições não salvas depois de outra aba excluir a conversa, o conteúdo local é apagado. A SPEC §5 exige impedir recriação do original e preservar conteúdo adicional para cópia explícita; essas duas propriedades devem coexistir.

**Correção:** preservar a recuperação como conteúdo local não confirmado associado a uma identidade excluída, bloquear autosave/recriação do original e oferecer cópia explícita. Sem prova de equivalência com o conteúdo excluído, não descartar silenciosamente. Manter identidade estável da cópia e os contratos P-A. Revisar também o teste entregue que atualmente exige descarte indiscriminado: ele valida uma suposição incompatível com o caso de conteúdo adicional.

Evidências: `sonda-recovery.test.ts`, `sonda-recovery.log/json`.

## Verificações e distinção de ambiente

| Verificação | Resultado |
|---|---|
| Suíte servidor P-C | 18/18 com perfil curto |
| Migração | 2/2 |
| Publicação P-B | 22/22 |
| Aviso de persistência | 12/12 |
| Cliente de sessões | 11/11 |
| Recovery entregue | 5/5 |
| Cinco novos testes UI P-C | 5/5; outros casos não selecionados |
| Sonda cancelamento independente | Falha esperada: DELETE indevido observado |
| Sonda recovery independente | Falha esperada: backup adicional apagado |
| Typecheck app/node | Ambos exit 0 |

Os seis arquivos focados somam 70 casos; na primeira execução, 69 passaram e o T13 de worktree falhou com `fatal: '$GIT_DIR' too big` antes de exercer a exclusão. Repetindo a suíte P-C com perfil curto em `C:/Users/Usuario/awpc-<id>`, todos os 18 passaram. Os cinco casos UI foram executados separadamente junto à rodada de T13 ainda longa e passaram; total de casos entregues relevantes confirmados: 75, sem somar repetições. O runner curto está em `testar-curto.ps1`. A primeira tentativa de adaptar esse runner ainda usou o caminho longo; os logs foram preservados. A falha de comprimento é limitação da fixture/ambiente observado e não foi usada como defeito novo da exclusão.

Não repeti ampla, build, navegador real nem integrações com provedores: os contraexemplos focados já impedem o aceite. Não reproduzi nem endosso como próprios os números Debian do relato. Não foram feitas correções, commits, merge ou push. Não iniciei servidor persistente do produto; os testes usam HTTP efêmero e fixtures.

## Entrega para correção

Corrigir PC-R1 e PC-R2, acrescentar testes negativos que reproduzam os dois casos antes da correção e comprovar o tratamento de run vivo, cancelamento pendente e recuperação local de identidade excluída com conteúdo adicional. Reexecutar gates pertinentes e entregar pacote Windows com caminho temporário curto, perfil isolado e logs. Não avançar para C-1 antes da nova homologação da P-C. P-A e o gate técnico P-B permanecem como registrados anteriormente.
