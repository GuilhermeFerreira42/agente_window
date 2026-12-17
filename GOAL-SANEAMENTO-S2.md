# Retomada do saneamento — concluir S2

Trabalhe na branch `candidato/saneamento-s2` e leia o AGENTS.md e o estado canônico. Use `630f513` como base S1 e `78db30f078b759c98f9bc23680fe598dd3e35661` como candidato original S2. Preserve o trabalho de busca e configuração que estiver fora desse recorte.

Em Windows, o verificador oficial aprovou typecheck e build do candidato. A matriz registrou 201 aprovados, três falhas e 13 omissões. As falhas ficaram em `src/__tests__/App.test.tsx`:

- persiste o modo selecionado por sessão sem cruzar ao trocar de sessão
- persiste a preferência exata por sessão e nested chat e transmite o par no envio
- R1 — recarrega o par modelo e modo, reinicia permissões e descarta o rascunho

Compare a matriz oficial na base e no candidato sob as mesmas condições. Identifique por nome a origem da diferença de 216 para 217 casos e reproduza os timeouts em conjunto. Use perfil descartável. Preserve os casos e as asserções. Se houver regressão, corrija a causa em commit isolado de S2.

Repita as provas focadas de cópia do bloco selecionado, cópia integral, resposta final, avisos, feedback e denúncia no painel correto com outra sessão ativa, incluindo a preservação de atualizações concorrentes. O fechamento exige essas provas e `pwsh -NoProfile -File ./verificar.ps1` aprovados no mesmo SHA, em Windows e com árvore limpa. Se o ambiente da execução for Debian, entregue as evidências disponíveis, os comandos e o SHA para a rodada Windows. S3 aguarda esse fechamento.

Relate o SHA, os resultados por teste, o diagnóstico e os caminhos dos logs. O aceite humano e o merge na arena permanecem pendentes.
