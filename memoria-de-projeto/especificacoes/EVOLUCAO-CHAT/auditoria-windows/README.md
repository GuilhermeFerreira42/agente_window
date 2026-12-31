**Vigente após c6206a8 · [Segunda auditoria Windows](segunda-auditoria/README.md).** A Arena já executou a primeira rodada. Partir de candidato/entrada-chats-interface em c6206a8 ou descendente conferido. Priorizar N12 e N01–N11 e revisar N13–N22 e lacunas adicionais. A prova adicional falhou em 11 das 16 verificações. Não voltar a 48e25a8.

# Faixa da sessão, histórico e lateral

**Entrega para a Arena · 30/12/2026.** Implementar em `candidato/entrada-chats-interface` a partir de [48e25a8](https://github.com/GuilhermeFerreira42/agente_window/commit/48e25a8bc5104485f497c0e7adbfe01160f83434). É o estado Windows que foi analisado, incluindo os 16 arquivos locais sobre 39b12a2. Nenhum dos novos pedidos foi dado como implementado ou homologado nesta entrega.

1. Em checkouts distintos, conferir status, origem e branch. Atualizar as duas branches por fast-forward antes de trabalhar. Confirmar que o SHA acima é ancestral de HEAD. Em caso de divergência usar checkout limpo separado. Não incorporar branches antigas nem aplicar bundles anteriores.
2. Ler AGENTS.md, canônicos 01, 02, 03 e D140, [SPEC de aparência](../SPEC-APARENCIA.md), [chats](../SPEC-CHATS.md) e esta auditoria. Manter Nova sessão e Personalizações. Preservar temas, permissões, dados, rascunhos e isolamento por chat. App.tsx apenas conecta módulos. Multiagente e automações ficam de fora.
3. Começar por S01–S06, depois P01–P04, atividade, abas, lateral e compositor. Corrigir e testar por etapa, registrar imagens antes/depois, resultados e pendências. Fazer commits e publicar na própria candidata para revisão Windows. Não integrar em arena ou main.

## Primeiro ajuste · faixa da sessão

![Original, recorte fornecido pelo proprietário](controles/video-1bfb3a52.png)

![Réplica, recorte fornecido pelo proprietário](controles/video-90137df0.png)

**Diferença observada.** Na referência, o indicador e o título da sessão ficam na primeira linha. A pergunta do trecho fica alinhada à direita na segunda. A faixa tem fundo contínuo e uma separação horizontal de ponta a ponta. O conteúdo pode seguir rolando abaixo. A imagem mostra outra pergunta mais recente no corpo. Fixar sempre a última mensagem daria o resultado errado.

**Medidas do print, não constantes de CSS.** No original de 1720 × 1079, o centro começa perto de x=279, o título perto de x=624 e o balão ocupa aproximadamente x=669–1505 e y=85–139. O divisor aparece em y≈149. No recorte da réplica o divisor atravessa só a coluna do título, antes da pergunta, e a resposta começa à mesma altura do balão. Comparar em áreas úteis equivalentes, sem copiar coordenadas, texto ou cores.

**Causa no código.** Em platform/apps/workbench-v2/src/components/ChatPanel.tsx, aoRolar procura a última pergunta cujo fundo saiu acima da janela. A seleção está vinculada ao chat. A prévia e a lista são irmãs dentro do viewport. Em styles/app.css, .chat-history-preview tem posição absoluta e não reserva altura. O texto usa nowrap e reticências. A resposta pode ficar embaixo da prévia. Reaproveitar a busca da pergunta e o salto por ID. Separar o fundo de largura total da coluna de leitura. Fazer a faixa participar do layout ou reservar sua altura real sem provocar oscilação do marcador. Não duplicar a pergunta quando ela já está visível.

### Cenários da faixa

**S01** Uma guia, pergunta curta fora da tela → rolar pela resposta → título e prévia em linhas distintas, sem texto sob o balão. Diferença observada nos dois prints. [Original](controles/video-1bfb3a52.png) · [Réplica](controles/video-90137df0.png)
**S02** Pergunta longa → variar largura e zoom → acomodar duas linhas como na referência, com separador abaixo. Duas linhas observadas. Confirmar limite para textos maiores. [Original](controles/video-1bfb3a52.png) · [Réplica](controles/video-90137df0.png)
**S03** Duas perguntas distantes → rolar para cima e para baixo → acompanhar a pergunta do trecho, sem piscar, sem pular e sem capturar a rolagem. Validar limites nos dois sentidos. [Original](controles/video-1bfb3a52.png) · [Réplica](controles/replica-rolagem.png)
**S04** Pergunta com anexos → ativar prévia por clique ou teclado → voltar à origem certa sem perder o rascunho. Há suporte local a dois chips. Conferir nomes longos e pergunta sem texto. [Réplica](controles/replica-rolagem.png)
**S05** Duas guias → alternar chat ou sessão → manter faixa de guias de largura total e limpar qualquer prévia da conversa anterior. Não empilhar duas barras de título. Validar troca, F5 e painel dividido. [Original](controles/video-fc8b436f.png) · [Réplica](controles/replica-chat2.png)
**S06** Execução em curso → ler turno anterior → manter posição e acesso ao fim, inclusive quando chegam novos eventos. No print também há atividade em segundo plano, duração e controle de shell. Confirmar suporte real antes de exibir contadores. Não ocultar pedido de aprovação. [Original](controles/video-1bfb3a52.png) · [Réplica](controles/replica-rolagem.png)

## Fontes e alcance

VS Code Desktop 1.150.0, c1c08d4bc39acf595a956a93846b9cd257d466af. A janela CDP de teste em 9222 estava em inglês e sem sessão autenticada. Menus disponíveis inspecionados diretamente. Histórico autenticado avaliado por vídeo e imagens do proprietário e código distribuído. O vídeo alterna entre original (00:02–00:14 e 01:21–01:29) e réplica (00:38 e 00:46). Capturas diretas em 1440 × 900. Não houve prova de igualdade pixel a pixel.

[Galeria local após o pull](index.html) · [Estrutura interativa anterior, ilustrativa](../referencia-visual/estrutura-interativa.html). Os recortes públicos são referências de controles, por vezes parciais. As conversas completas, caminhos pessoais e dumps ficaram no Windows. Uma foto evidencia o estado exibido, sem provar todos os gestos. A coluna de notas distingue as lacunas e verificações pendentes.

## 1 · As três prioridades indicadas

**P01** Histórico com várias perguntas → passar sobre os pontos ou clicar → abrir a lista, realçar a posição e saltar ao clicar numa linha, fechando a lista. Falta o painel. A réplica recorta cinco marcadores e oferece saltos individuais. O original ainda prevê prévia por linha e busca de histórico anterior na borda superior. [Original](controles/video-17e94b6f.png) · [Réplica](controles/replica-hover-pontos.png)
**P02** Linha com projeto → manter o ponteiro sobre o título → mostrar cartão à direita com título, agente, pasta, ramo, arquivos e saldo de mudanças. Faltam cartão e informação progressiva. Hoje aparecem botões. Omitir campos sem dados e manter o cartão acessível ao mover o mouse para ele. [Original](controles/video-b26e9c3e.png) · [Réplica](controles/replica-hover.png)
**P03** Compositor → abrir modo ou permissões → um painel, duas seções, com resumo da fechada. Há dois menus separados. Reprodução do defeito em P04. [Original](controles/video-caf520cb.png) · [Réplica](controles/replica-sobreposicao.png)
**P04** Permissões abertas → Esc → abrir Agente. Defeito reproduzido na réplica. Esc deixou o menu visível. Os painéis de 180 e 320 px se sobrepuseram. Validar fechamento por Esc, clique externo e retorno do foco. [Original](controles/original-permissoes.png) · [Réplica](controles/replica-apos-esc.png)

## 2 · Conversa e navegação

**C01** Uma sessão → abrir uma conversa → mostrar só o título e o menu de ações no topo do conteúdo. Comparar a linha de título com os atalhos permanentes de retomada, busca e memória. Manter acesso no menu. [Original](controles/video-1bfb3a52.png) · [Réplica](controles/video-90137df0.png)
**C02** Sessão com dois chats → selecionar o segundo → guia ativa na faixa de ponta a ponta. Faixa existente. Rever ícones repetidos, sublinhado, largura, altura e posição do fechar. A guia Chat 2 mede 34 px de altura na réplica. [Original](controles/video-fc8b436f.png) · [Réplica](controles/replica-chat2.png)
**C03** Chat paralelo vazio → abrir a guia → campo central com projeto e dica dispensável. Confirmar o estado na réplica sem criar dados reais. Não confundir com a tela inicial global. [Original](controles/video-fc8b436f.png) · [Réplica](controles/replica-arvore.png)
**C04** Menu da conversa → abrir guias e exibição → acessar Múltiplos ou Único e Compacto, Detalhado ou Conversa. Na réplica as opções estão expostas juntas. No original há submenus. Testar setas, Escape e persistência em cada modo. [Original](controles/video-a523c3f9.png) · [Réplica](controles/replica-menu-chat.png)
**C05** Menu da conversa → consultar ações da sessão. Conferir não lida, concluída, fixar, copiar link, renomear, abrir em janela e continuar em outro ambiente. Algumas existem apenas na lateral. Não criar ações sem destino. [Original](controles/video-a523c3f9.png)
**C06** Histórico longo → rolar para longe do fim → mostrar pergunta do trecho com anexos e atalho de retorno. Já há prévia e seta. Verificar troca entre perguntas, contador, truncamento e clique. A pergunta fixada acompanha o trecho lido, não necessariamente a última enviada. [Original](controles/video-1bfb3a52.png) · [Réplica](controles/replica-rolagem.png)
**C07** Voltar ao fim → ocultar seta e acompanhar novas respostas. Botão presente fora do fim. Testar chegada de texto sem roubar leitura. [Réplica](controles/replica-fim.png)
**C08** Ler mensagens curtas e longas → manter pergunta à direita e resposta em fluxo. Na réplica avatares, Você, Agente, hora e modelo ocupam linhas adicionais. Rever altura, espaçamento entre turnos e largura da coluna preservando o tema. [Original](controles/video-1bfb3a52.png) · [Réplica](controles/video-90137df0.png)
**C09** Resposta com várias ações → recolher → uma linha de síntese com quantidade e duração quando disponível. O agrupamento local só une sucessos adjacentes elegíveis. Erros intercalados geram vários resumos e cartões. Manter erro perceptível e aprovação pendente sempre visível. [Original](controles/video-ebf28f42.png) · [Réplica](controles/replica-inicial.png)
**C10** Expandir atividade → ler sequência, conectores, ícones e rótulos curtos. Na réplica há vários Feito e avisos de conteúdo indisponível. Mostrar apenas dados autorizados disponíveis, sem inventar detalhes ou raciocínio. [Original](controles/video-fe662a7f.png) · [Réplica](controles/replica-etapas.png)
**C11** Alternar apresentação → manter os mesmos eventos em todos os modos. Comparação dos três modos no mesmo turno não verificada. Verificar erro, interrupção, aprovação e saída longa. [Original](controles/video-a523c3f9.png) · [Réplica](controles/replica-menu-chat.png)
**C12** Passar sobre a resposta → acessar ações e sair. Verificar quais ficam fixas, ações sob foco e teclado, ícones, distância e posição da hora. A mesma mensagem não foi reproduzida. [Réplica](controles/replica-rodape.png)
**C13** Resposta formatada → ler links, trechos de código, listas e blocos. Rever alinhamento, quebra e espaçamento. Comparação com texto idêntico pendente. [Réplica](controles/replica-inicial.png)
**C14** Fechar última guia → voltar pela lateral. Sequência autenticada não testada. Verificar rascunho, histórico, seleção e ausência de tela bloqueante em perfil descartável. [Original](controles/video-fc8b436f.png)

## 3 · Lateral

**L01** Abrir a lateral → ler grupos e estados. Manter Nova sessão e Personalizações. Não incluir Automações. Rever recuos, guias, marcadores, altura e contagens. [Original](controles/video-b26e9c3e.png)
**L02** Expandir sessão → consultar chat principal e paralelos. Na réplica aparecem principal repetido, números de mensagens e estados à direita. No print o paralelo é filho com data relativa e linha curva. [Original](controles/video-fc8b436f.png) · [Réplica](controles/replica-arvore.png)
**L03** Passar sobre sessão → oferecer criação de chat e ações contextuais. O + local existe. Conferir alvo, foco e permanência. O original enfatiza + e marca de conclusão. A réplica expõe mais ícones, inclusive exclusão. [Original](controles/video-b26e9c3e.png) · [Réplica](controles/replica-hover.png)
**L04** Abrir filtro → escolher criação ou atualização. Equivalentes disponíveis, organização diferente. [Original](controles/original-ordem.png) · [Réplica](controles/replica-filtro.png)
**L05** Agrupar → tempo, espaço de trabalho ou repositório. Falta opção por repositório nesse menu. [Original](controles/original-grupo.png) · [Réplica](controles/replica-filtro.png)
**L06** Mostrar → recentes, todas, concluídas e automações. Comparar recorte de recentes e concluídas. Automações fora do escopo. [Original](controles/original-mostrar.png) · [Réplica](controles/replica-filtrar.png)
**L07** Filtrar ambiente → computador ou nuvem. Sem equivalente comprovado de execução remota. [Original](controles/original-ambiente.png) · [Réplica](controles/replica-filtrar.png)
**L08** Filtrar origem → distinguir onde foi criada a sessão. Workspace local não substitui origem. Exige metadados. [Original](controles/original-origem.png) · [Réplica](controles/replica-filtrar.png)
**L09** Filtrar motor → selecionar sistema de agente. Filtro local por provedor tem outra finalidade. [Original](controles/original-harness.png) · [Réplica](controles/replica-filtrar.png)
**L10** Sessões externas → escolher janela de tempo e seção própria. Depende de existência de sessões externas. [Original](controles/original-externas.png) · [Réplica](controles/replica-filtrar.png)
**L11** Abrir mais ações → vista compacta, recolher grupos, ambientes e limpeza de worktrees. Recolher existe em filtro. Verificar vista compacta. Gestão remota e limpeza exigem decisão independente. [Original](controles/original-mais.png) · [Réplica](controles/replica-filtro.png)
**L12** Buscar sessão → campo e fechar. Existe em ambos. Testar vazio, sem correspondência, Esc e seleção por teclado. [Original](controles/original-busca.png) · [Réplica](controles/replica-busca.png)
**L13** Clique direito em sessão ou filho → obter ações do alvo. Há menus distintos na réplica. Sem sessão na janela original para conferir a lista completa e os atalhos. [Original](controles/video-b26e9c3e.png) · [Réplica](controles/replica-menu-filho.png)

## 4 · Compositor

**E01** Abrir modo → Interativo, Plano e Autopilot com explicações. Agente, Editar, Perguntar e Planejar têm contratos próprios. Mapear capacidade antes de renomear. [Original](controles/original-modo.png) · [Réplica](controles/replica-modo-solo.png)
**E02** Expandir permissões → manual, assistida recomendada, permitir tudo e configuração. Assistida exige avaliação real de risco. Não substituir por permitir tudo. Preservar confirmações existentes. [Original](controles/original-permissoes.png) · [Réplica](controles/replica-permissao-solo.png)
**E03** Consultar isolamento de terminal e link de ajuda. A opção de exclusão automática local não equivale a isolamento. Não ativar ou simular proteção. [Original](controles/video-caf520cb.png) · [Réplica](controles/replica-permissao-solo.png)
**E04** Abrir + → pesquisar agente, arquivos, pasta, sessão, issue e PR. Rever ordem, agrupamento e integração com @. Verificar quais fontes são suportadas. [Original](controles/original-contexto.png) · [Réplica](controles/replica-chat2.png)
**E05** Abrir modelo → grupos, busca, detalhes, foco e seleção. Existe lista pesquisável. Comparar painel de detalhes e navegação com o piloto anterior.
**E06** Campo com histórico → consultar barra inferior, contexto, modelo, voz, envio. Rever agrupamento, separadores, alinhamento e tamanho de alvos. Gravação e envio não executados. [Réplica](controles/replica-fim.png)

## Roteiro técnico para a próxima etapa

Depois de S01–S06, seguir por P01 a P04. Depois C08 a C12, guias e lateral. Usar dados descartáveis equivalentes. Repetir com teclado, mouse, claro e escuro. Não alterar autorizações ao reorganizar menus.

• ChatPanel.tsx, em especial agrupamento de atividades, cabeçalho e linhas 901–930. CartaoFerramenta.tsx para o detalhe. SessionSidebar.tsx linhas 122–286 e 715 em diante. ChatInput.tsx linhas 958–1045. Caminhos relativos a platform/apps/workbench-v2/src/components na candidata local.

• Código distribuído da versão instalada em resources/app/out/vs/sessions/sessions.desktop.main.js. Procurar prompt-timeline-gutter-panel, prompt-timeline-gutter-row-jump, _requestOlder, prompt-timeline-sticky-label-button, sessions-list-hover e session-summary-hover-icon. O painel abre por passagem do mouse ou clique, destaca linha, emite seleção por requestId e fecha. O cartão permite mover o mouse até ele. Consulta ao JS compilado da própria instalação, sem alegar inspeção de toda a árvore TypeScript.


## Verificação da entrega

No Windows, em platform/apps/workbench-v2 com Node 26.13.0, executar pelo Vitest do projeto

```sh
node ../../node_modules/vitest/vitest.mjs run src/__tests__/ChatPanel.test.tsx src/__tests__/SessionSidebar.test.tsx src/__tests__/layoutDensity.test.ts --minWorkers=1 --maxWorkers=1
```

Resultado da base publicada em 30/12. SessionSidebar 14, ChatPanel 7 e layoutDensity 7. Total 28/28 em 48,76 s. Houve avisos React de atualização de ChatInput fora de act. A primeira tentativa com apenas maxWorkers falhou antes dos testes por conflito de mínimo e máximo. Não foi executado o verificador completo nesta rodada.

A Arena deve usar perfis descartáveis e dados fictícios equivalentes. Conferir mouse, teclado, foco, rolagem, zoom, claro e escuro, erros, troca de chat e aprovação. Para comparações equivalentes exigir posição e tamanho até 1 px, pixels diferentes até 0,5% por estado e cenários aprovados. Provar que deslocar 2 px falha. Sem máscaras ou alteração de limites. O comparador existente em platform/scripts/comparar-regressao-visual.mjs compara duas pastas com tela.png e medidas.json. Não prova comportamento nem substitui a referência original. Se só houver referência parcial, registrar NÃO VERIFICADO. Após três tentativas sem melhora ou dez ao todo, registrar FALHOU e seguir. Não tratar teste entre duas versões da réplica como paridade com o original. Validação Windows e aceite humano permanecem pendentes.
