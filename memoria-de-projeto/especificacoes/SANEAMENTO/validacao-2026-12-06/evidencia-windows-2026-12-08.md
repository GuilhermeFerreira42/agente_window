# Saneamento T1–T12 — validação técnica no Windows

**08/12/2026 · Código `arena@34749cf` · Memória publicada `aac8b68`.** Perfis, conversas, arquivos e portas de teste isolados. O Playwright usou Chrome em modo headless. Nos fluxos de conversa do build de produção, somente o provedor foi simulado em loopback. As rotas, a persistência e a interface eram reais. O terminal verificado usou PowerShell e PTY reais. O aceite integrado segue pendente.

## Placar

| Verificação | Resultado no Windows |
| --- | --- |
| Build Windows com `iniciar.cmd build` | Vite transformou 3.170 módulos e gerou os arquivos de produção. TypeScript foi executado antes do empacotamento. Bundle do backend gerado. |
| Vitest dirigido a timers, performance, fronteira, fechamento de aba e isolamento | 25/25. |
| Arquivamento com mensagem, anexo, restauração e F5 (`sessao_arquivar_f5.spec.ts`) | 1/1 na repetição isolada. A primeira tentativa parou antes do fluxo, na inicialização do Vite. A mesma jornada passou no build de produção. |
| Sessões básicas (`sessao_01_sessions_core.spec.ts`) | 5/5 na execução final isolada com limite de 90 segundos por teste. Na tentativa anterior, T1 atingiu o limite padrão de 30 segundos no carregamento inicial e os demais passaram. |
| Troca entre conversa privada e projeto, F5, histórico e Explorer | Passou no build de produção. |
| Alternância de abas e tentativa de fechamento com edição pendente | Passou no build de produção. A aba e a edição ficaram abertas e o conteúdo em disco permaneceu intacto. |
| Reabertura do terminal com histórico | Falhou duas vezes. O PID permaneceu igual. A saída de `echo` aparecia antes de ocultar e sumiu ao reabrir. A rolagem também não trouxe a saída de volta no reteste. |
| Parar só um dos dois chats de uma sessão | Bloqueado duas vezes pela interface antes do cancelamento. Ao abrir Beta enquanto Alfa responde, Beta está selecionado e sem execução própria, mas o compositor oferece Parar no lugar de Enviar. A segunda resposta não consegue iniciar. |
| Lixeira nativa (`mmi_producao.spec.ts`, caso Windows) | 1/1 no build de produção. A sessão e a árvore descartáveis saíram da origem, o watcher fechou e o servidor encerrou a exclusão. |

## Devolução para a Arena

1. **Chat.** Revisar o estado de execução usado pelo compositor para decidir entre Enviar e Parar. Em `platform/apps/workbench-v2/src/components/ChatInput.tsx:270`, o estado de trabalho da sessão inteira também ativa o botão Parar. A mesma expressão está na base `f6edc17`; ela antecede as correções publicadas. O teste antigo de `App.test.tsx:367` espera cancelar a outra conversa depois da troca. A exigência atual é permitir duas execuções simultâneas e cancelar somente aquela do chat escolhido. Adicionar a prova dessas duas execuções, conferir que Beta segue até o fim e confirmar a persistência após F5.
2. **Terminal.** Investigar a projeção da visibilidade, redimensionamento e recuperação do buffer ao ocultar/reabrir. O teste confirma o mesmo PID, um marcador de saída antes de ocultar e a ausência desse marcador ao reabrir e rolar. A origem histórica desta falha ainda não foi comparada em execução. Preservar a restrição ao núcleo do PTY e tratar qualquer ajuste nessa área conforme o escopo definido pelo projeto.
3. Depois da correção, repetir os dois casos no build de produção e a bateria integrada. O proprietário faz sua homologação só com a revisão tecnicamente pronta. As sete falhas reproduzidas no Linux continuam no [registro separado](falhas-preexistentes-nas-bases.md). A bateria ampla Linux fornece contexto, e esta auditoria Windows verificou fluxos selecionados.

## Evidência local

Pasta `.cache/saneamento-34749cf/` na Arena Windows. `vitest-focado.log` tem os 25 testes. `ar01-reteste/playwright.log`, `sessao01-final.log` e `lixeira/playwright.log` registram os specs aprovados. `producao/` e `producao-reteste/` contêm capturas e traces dos dois casos. Em `producao-reteste/03b-terminal.json`, as linhas do xterm foram coletadas antes da ocultação, após reabrir e após rolar. `producao-windows.mjs` contém a prova repetível com simulador local. O log do build está em `.cache/saneamento-34749cf-build-windows.log`.
