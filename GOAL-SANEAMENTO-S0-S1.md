# Saneamento do síndico — S0 e S1

Trabalhe na branch existente retomada/saneamento-p1-p3. Leia o AGENTS.md, o estado atual em docs/03, o registro de homologação em docs/08 e as provas em docs/09. A pré-homologação em vídeo cobre a revisão 5900389. O aceite humano e a integração na arena dependem da validação final.

## S0 — Linha de base

Registre o SHA inicial, a contagem de linhas do App.tsx e as responsabilidades relevantes para esta rodada. Rode typecheck, build, matriz oficial e os cenários de regressão pertinentes com perfil descartável. Use os comandos canônicos da revisão. No Windows, use também o verificador oficial quando disponível. Registre comandos, resultados e falhas ou skips por nome. Compare com a base e identifique o que ficou sem prova no ambiente usado. Use contagem de linhas e hooks como indicadores. A fronteira arquitetural depende de quais módulos detêm estado, regras e efeitos.

## S1 — Diffs e checks antigos

Rastreie a origem e os consumidores dos mapas e handlers antigos e a condição de changesSlot no EditorArea. Cubra boot, módulo indisponível, falha e recuperação do Explorer, troca de workspace e mobile. Verifique se algum caminho alcançável usa a lista antiga ou seus handlers, inclusive quando changesSlot está ausente.

Se a evidência demonstrar que o código está fora de uso, remova apenas o código vestigial do App.tsx e preserve os contratos do EditorArea. Repita as provas de base e as regressões de diffs, checks, Explorer e navegação. Se houver caminho em uso ou prova inconclusiva, preserve o comportamento e entregue o caminho, a evidência e a proposta de extração.

## Entrega e encerramento

Registre o SHA de base e o SHA final, os comandos executados, os resultados por cenário, as falhas conhecidas e a decisão sobre S1. Mantenha alterações de produto e suas provas em um commit próprio, quando houver remoção. O bloco termina com a decisão de S1 fundamentada e, quando houver mudança, sem regressões novas nas provas executadas. Em caso de bloqueio, diagnostique, tente uma recuperação e registre a menor reprodução, a prova que falta e o impacto. Use apenas perfis e dados descartáveis. O escopo desta missão termina em S1.

## Continuação prevista

S2 ações de mensagem · S3 busca, vistas e configurações · S4 layout · S5 abas e superfície do editor · S6 arquivamento, agrupamento e exclusão · S7 criação de sessão e primeiro envio · S8 envio, aprovação e Parar · S9 ChatPanel e Novo chat · S10 navegação mobile e histórico · S11 menus, invariantes e timers · S12 composição final do Workbench. Para cada etapa, documente o módulo responsável, o contrato preservado e as provas antes de alterar código. As etapas que afetam fluxos críticos exigem provas no Windows para o fechamento.

Consulte o [plano integral S0–S12 na memória do projeto](https://github.com/GuilhermeFerreira42/agente_window/blob/ba7c5ac5df27120c7feb589fbdca6966c6a58b59/memoria-de-projeto/especificacoes/SANEAMENTO/PLANO_SANEAMENTO_SINDICO.md) para o diagnóstico e a sequência das subfatias. Para executar este bloco, use os critérios desta missão.
