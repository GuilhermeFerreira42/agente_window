# SPEC executável da U-1

Base `24d686a` da branch `0f2e5de2-agente-window`. Fonte de escopo: roteiro vigente (canônico 06) e referências E/G. Entrega de integração e interface com aceite próprio.

## R01 · Um modal e uma porta de entrada

Abrir por Configurações (inclusive Ctrl+,), Provedores e modelos (conta e atalho do seletor da landing) e Personalizações (lateral e atalhos de seção existentes) chama o mesmo navegador interno na categoria correta. Sem pasta e sem conversa anterior também funciona. Abrir outra categoria com o diálogo presente conserva a instância. O modal começa expandido por padrão e permite restaurar/maximizar. Reaproveitar o portal e o comportamento do modal de Personalizações. Compor no estilo e nos tokens do Agent Window. A referência visual define a hierarquia menu/conteúdo e o fluxo.

## R02 · Menu e estados

| Grupo (ordem) | Entradas (ordem) |
|---|---|
| Aplicativo | Geral · Aparência · Notificações |
| Inteligência Artificial | Provedores e modelos · Personalizações · Agentes e instruções · Permissões · MCP · Hooks · Plugins |
| Dados e Ambiente | Conversas e armazenamento · Workspaces · Importação e backup |

Personalizações mostra Visão geral, Habilidades e Ferramentas na mesma navegação. Os atalhos legados Agentes/Instruções/MCP/Hooks/Plugins levam à categoria correspondente. Categorias futuras exibem “Esta funcionalidade ainda não está disponível nesta versão” e ficam sem ações fictícias. Visita inicial carrega o painel. Navegar oculta e desativa o painel anterior para teclado e leitor de tela, conservando sua instância. Falha de uma categoria permite navegar e abrir as demais.

## R03 · Geral e Aparência

Geral hospeda ConfigView com teto de iterações (1 a 250, padrão 25) e rolagem automática do chat. Preservar o contrato de leitura, save explícito e eco do servidor. Após falha de leitura, oferecer “Tentar novamente” e bloquear PUT até uma leitura válida. Após falha de save, manter o rascunho. O tema claro/escuro usa o mesmo estado, ação e chave usados pela barra superior. O eco da configuração aplica autoScroll no chat sem reiniciar a sessão.

## R04 · Provedores e modelos

Hospedar ProvidersView com seus oito descritores, chaves e origem, revelar voluntariamente, testar conexão, catálogo dinâmico, capacidades existentes, modelos habilitados e seleção Auto. Manter os clientes e endpoints atuais. Abrir o modal carrega o estado local do painel visitado, sem inferência ou teste remoto automático. Chave revelada fica em memória do painel, é ocultada ao sair da categoria e descartada ao fechar. Preservar entradas ainda não salvas durante a troca de painel. O catálogo do centro usa a atualização existente ao voltar da tela e preserva a seleção explícita ainda válida.

## R05 · Personalizações e Permissões

Reutilizar PersonalizacoesView, com persistência real de habilidades/ferramentas e origem global/projeto conforme o contrato. Os atalhos dos cards usam a navegação do próprio modal. O contexto vem da sessão/chat resolvidos pelo servidor. Em Permissões, explicar os controles atuais e, quando houver contexto aplicável, oferecer acesso a eles. Chat sem pasta continua com os limites de C-1. Não há novos grants, toggles globais ou expansão das ferramentas por abrir o modal.

## R06 · Dados e Ambiente

Conversas e armazenamento informa a localização efetiva apenas se houver fonte confiável e remete à gestão existente. Nenhuma inspeção extra dos corpos das conversas. Workspaces explica a regra de contexto imutável e leva a Nova sessão com pasta pelo seletor existente. Categorias sem implementação usam o estado descrito em R02. A recuperação de sessão já existente tem escopo próprio.

## R07 · Rascunhos, troca de seção e fechamento

Cada painel é dono dos seus rascunhos e do comando de salvar. Trocar categoria conserva os rascunhos da visita atual. Fechar pelo X, Escape ou navegação com dados não salvos apresenta “Continuar editando” e “Descartar rascunhos”. Continuar restaura o foco no painel. Descartar limpa somente os rascunhos e mantém dados com confirmação do servidor. Enquanto um salvamento está em curso, o fechamento aguarda seu resultado. Erro de save mantém o conteúdo para nova tentativa. Painéis fechados são desmontados, e reabrir lê dados atuais.

## R08 · Layout, foco e atalhos

Diálogo acessível, com título, rolagem independente da navegação/conteúdo e controle de foco. Tab e Shift+Tab ficam no diálogo. Setas percorrem opções de navegação e Enter abre a categoria. Painéis ocultos não recebem foco, atalhos ou leitura. Escape fecha ou trata a confirmação. Ao fechar, devolver foco ao acionador ou ao controle útil mais próximo. Testar claro/escuro em 1400×900 e 800×600, além de largura estreita com navegação acessível. Manter chat, editor, Explorer e terminal montados durante a abertura e devolver o estado visual anterior.

## R09 · Compatibilidade e histórico

Converter abas legadas Config/Provedores/Personalizações e o identificador aiCustomizations no controlador existente, antes de montar a tela antiga. Se a aba legada era ativa, abrir a categoria correspondente; se inativa, preservar a seleção atual. Preservar abas e identidades de arquivo, Browser e Changes. Ao fechar, restaurar foco no recurso selecionado ou no chat. Voltar/avançar navega sem repetir mutações nem reintroduzir abas descartadas. Persistência de navegação pode guardar rota e estado permitido, nunca rascunho ou segredo.

## R10 · Limites e conclusão

App conecta as Casas por seus contratos e barrels. A moldura do shell só administra navegação/layout e recebe sinalização de estado. Reaproveitar stores e serviços, sem dependência nova, migração geral de dados, alteração das permissões, E1, implementação de codecs ou refatoração geral. Manter a regra do editor para conteúdos não abrangidos e preservar a trilha histórica da D151/D182/D183. Registrar nos canônicos a alteração pontual de apresentação e o resultado da entrega técnica. Homologação depende do teste do proprietário.
