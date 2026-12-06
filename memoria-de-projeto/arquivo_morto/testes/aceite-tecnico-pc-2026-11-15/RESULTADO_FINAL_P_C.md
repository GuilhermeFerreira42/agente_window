# P-C — encerramento da ressalva técnica, 15/11/2026

**Parecer técnico: aprovada nos cenários verificados, sem a ressalva anterior de comunicação. Homologação humana do proprietário permanece separada.** Commit avaliado `69f4510`, branch `0f2e5de2-agente-window`, após pull autorizado. Não houve alterações de código, commits, push ou merge pelo revisor.

Atualização desde 6feef9f restrita a sessionRecovery, hook e seus testes/App.test. Conferido campo estruturado copyConfirmed e mensagens fixas por projeção, sem eco da mensagem arbitrária recebida.

## Reteste Windows

- Recovery/cliente/aviso: **29/29**, em três arquivos; `recovery-e-aviso.log/json`.
- Novo teste do App: **1/1** (72 demais casos não selecionados); clique/ACK, confirmação, remontagem e retentativa; `app-ressalva.log/json`.
- **Chrome real/headless + backend/Vite reais**, contexto de navegador novo e perfil sintético curto: conversa criada e excluída pela API real; backup com mensagem adicional sem confirmação; origem 410; aviso preserva conteúdo; clique salva uma cópia; aviso passa a **Cópia salva**; conteúdo adicional presente no servidor; após F5, confirmação permanece; retentativa mantém **uma única cópia** para a tentativa; original permanece excluído; **zero pageerrors**. Evidências `browser-recuperacao.mjs`, `browser-resultado.json`.

Node oficial 26.13.0, configurações/DB/JSONL/HOME/TEMP isolados, sem dados pessoais nem credenciais/provedores reais. SQLite compatível usado por alias/preload externo. Servidor próprio 5191 encerrado após conferir PID/command line. Não encerrados servidores do usuário. Junctions de dependências nas pastas operacionais devem ser preservadas ou removidas somente após conferir alvos, nunca com remoção recursiva cega.

Rodada focal sobre a ressalva: não repetidos ampla, build, tipos ou lint. Os resultados próprios anteriores de 6feef9f (136 aprovados/13 ignorados, tipos e sondas de PC-R1/PC-R2) ficam preservados em `../reteste-pc-2026-11-15/RESULTADO_RETESTE_P_C.md`. Não se presume que este reteste seja auditoria exaustiva de todo o produto. Não há novo bloqueio reproduzido no perímetro verificado; estado pronto para aceite humano, sem avanço automático para C-1 ou merge.
