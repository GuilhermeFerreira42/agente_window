# 08 — Desenho normativo: centro e lateral de sessões — C-2 v2

16/11/2026. Revisão direta do proprietário após assistir ao pacote v1. Este arquivo complementa 01/02/04 e resolve a liberdade excessiva de layout da v1. Não implementa recursos do VS Code que não existem no Agent Window.

## Direção confirmada pelo proprietário

1. Usar a tela inicial do VS Code 1.146 mostrada em Record_2026_11_16_17_30_57_182.mp4 como referência concreta de disposição e interação do centro.
2. Retirar o botão **This Computer** e sua escolha de ambiente. Só serão usados projetos/arquivos no computador local nesta fase; nada de SSH/WSL/Cloud/computador remoto. Isso não proíbe chamar APIs remotas das LLMs configuradas.
3. O lugar visual de **Copilot** recebe a escolha real das LLMs disponíveis no aplicativo. Não é um seletor de runtimes Copilot/Claude Code/Codex nem um rótulo estático.
4. **A lateral de sessões também entra na C-2**, com organização equivalente à referência: Chats sem workspace separados das conversas por workspace. Reusar sessões, grupos, ações e armazenamento existentes; não criar um segundo sistema de conversas.

## Fontes fornecidas e limites da observação

Vídeo de 44,42 s, 1872×1080. Frames em referencias/visual/:

- `c2-20261116-35s.png`: tela inicial com título, faixa superior, input, toolbar, dica e lateral.
- `c2-20261116-21_5s.png`: região do seletor Copilot/menu, para posicionamento e comportamento de abertura.
- `c2-20261116-30_5s.png`: menus de interação do original. Plan/Autopilot exibidos aqui não são novas políticas aprovadas para o produto.
- `c2-20261116-anotada.png`: captura do proprietário com setas de referência para lateral/centro.

Proveniência, hash do vídeo e confirmação de recorte em PROVENIENCIA_VISUAL.json. O MP4 original não é necessário dentro do ZIP; as imagens e os requisitos tornam o pacote transferível. Foram analisados frames ao longo do vídeo e áudio auxiliar local; não foram testados os backends do VS Code nesta revisão. Menu abrir no original não comprova nossa integração.

## A. Centro: hierarquia e posições

```text
                título curto em PT-BR

     [Chat / Pasta e contexto local] [seleção de LLM]
    ┌──────────────────────────────────────────────────┐
    │ texto do usuário                                 │
    │                                                  │
    │ +  modo  Interativo  permissão   modelo/contexto 🎤 ↑│
    └──────────────────────────────────────────────────┘
     dica discreta sobre iniciar outra conversa
```

O desenho é hierárquico, não uma medida de pixels. O grupo fica centralizado na área útil do centro, sem contar laterais/barras; não copiar o header atual “Nova sessão em ... com Copilot” como alternativa equivalente. A faixa de seletores se conecta visualmente à borda superior do card; toolbar está dentro do card na parte inferior. Título acima e dica abaixo, com espaçamento/proporção equivalentes ao frame.

No frame de referência o card tem cerca de 800 px de largura. É referência aproximada naquele viewport, não largura rígida para todo tamanho de janela; DPR/zoom do vídeo não foram medidos. Comparar screenshot em 1872×1080 e adaptar em 800×600/zoom125% sem corte, overflow horizontal ou controles inacessíveis. Reusar resize/limites de área útil especificados em 01. Cores e tipografia pelos tokens existentes.

### Seleção e contexto

- A faixa superior contém Chat/Pasta (ou menu que expõe essas opções) e, em Pasta, identificação/seleção da raiz local. Não repetir um novo grupo desconexo de controles acima da referência. Seleção de ambiente foi retirada, não a distinção de contexto.
- O seletor na posição de Copilot abre o catálogo real e representa o par providerId/modelId ou Auto. Agrupamento visual por provedor é permitido, mas não cria registro/configuração de provedor novo.
- Se a região inferior também mostrar o modelo como resumo/atalho, ela espelha a MESMA seleção. Se acionável, abre essa mesma seleção; nunca manter duas escolhas independentes, resolver uma no clique e outra no primeiro run ou apresentar fallback oculto.
- Indicador de contexto usa dados/estimativas atuais e origem honesta. Não copiar o valor 144K ou o nome meu-pool da gravação como valor fixo. Indisponibilidade/desconhecido não vira capacidade confirmada.
- Na toolbar inferior, ações/modo/Interativo/permissão ficam à esquerda; modelo/contexto e envio à direita. Anexar/voz respeitam indisponibilidade real. Interativo pode ser status, sem menu Autopilot falso.
- Menus Manual/Permitir tudo e modos usam os contratos do produto; não importar permissões assistidas/sandboxing ou autonomia por aparecerem no original. Chat continua ask/manual; workspace mantém os modos atuais.
- A dica é PT-BR, discreta e verdadeira, por exemplo indicando que outra tarefa pode começar em nova conversa. Não inventar execução paralela garantida ou contador de agentes.

## B. Lateral: estrutura e semântica

### Apresentação de referência

Na parte superior, ação principal Nova sessão e entrada Personalizações; depois cabeçalho Sessões com busca/filtros; lista com Chats, grupos existentes e workspaces identificados; arquivadas no final quando aplicável. A posição/ritmo visual seguem o frame, com traduções e ações do aplicativo. A entrada Personalizações abre o MESMO modal/rota já existente; reposicionar a entrada não implementa U-1 nem duplica lista de serviços. Os atalhos expandidos antigos não devem permanecer como uma segunda navegação concorrente na base da lateral.

Automações do original não cria serviço nesta fatia. Se a entrada for mantida para referência visual, fica indisponível com motivo; não instalar, agendar ou simular sucesso. Atalhos de teclado exibidos devem corresponder a comandos reais, sem roubar os atalhos do editor. Não copiar grupos/conversas exemplares da imagem para os dados iniciais.

### Separação Chat/workspace obrigatória

- A categoria **Chats** contém conversas de modalidade Chat sem pasta, com o ícone/identificação de conversa simples. Conversas de workspace aparecem sob a pasta/projeto correspondente, com ícone e label de pasta.
- A unidade de agrupamento continua a Session existente; seus NestedChats herdam esse contexto e permanecem subchats da mesma sessão. Não promover cada subchat a uma sessão duplicada nem transferi-lo a outro projeto pela apresentação.
- Classificar usando o contexto C-1 materializado pelo catálogo e a raiz persistida, por projeção dos serviços/domínio atuais. Não inferir a modalidade por título, `workspace === 'Chat'`, isQuickChat, data, falta de origem MC1 ou label workspace-local. Não converter dados legados para alcançar a aparência.
- Agrupar workspace pela **identidade canônica da pasta original** (`workspacePath`/contexto materializado), não apenas basename, label `workspace` ou worktreePath de execução. Duas pastas distintas chamadas projeto não se fundem; título/tooltip ou caminho secundário devem diferenciá-las. Worktrees do mesmo projeto preservam vínculo e identificação próprios sem transformar cada branch em outro projeto por acidente.
- O filtro por workspace também deve distinguir essas identidades. Preferência legada que só conhece um label ambíguo não pode escolher a primeira raiz silenciosamente; apresentar a distinção e permitir nova seleção sem reescrever sessões.
- A raiz é dado já validado do servidor: não fazer descoberta de filesystem na lateral para classificar Chat nem inventar normalização case-insensitive em Linux. Estado legado ambíguo segue diagnóstico atual, sem concessão de acesso.
- A separação de contexto é a primeira leitura da lista. Opções legadas de agrupamento por data/ordenação não podem voltar a misturar Chat e workspace num balde visual indiferenciado. Datas, quando selecionadas pelo usuário, ficam subordinadas ao contexto.
- Grupos personalizados/fixadas preservam IDs, membership e ordem existentes. Podem aparecer dentro das projeções de contexto para manter a separação; um grupo que contém tipos distintos pode ter apresentação subdividida por Chat/workspace sem criar novos grupos persistidos. Nenhuma sessão é duplicada na mesma vista ou desaparece pela reorganização.
- Busca/filtros operam sobre a mesma coleção e produzem resultados com contexto identificável. Contagens, capping e destaque do ativo consideram a projeção visível; sessão ativa não pode ficar inacessível por limite de grupos.
- Concluída (`status: completed`) não significa arquivada. A área final equivalente a Done da referência conserva a semântica de arquivo atual e label honesto (Arquivadas); não arquivar toda conversa ao terminar uma resposta.

### Navegação, ações e restauro

Reusar ações de selecionar sessão/chat interno, criar, renomear, fixar, agrupar, ordenar, arquivar/restaurar, excluir e seus guards de confirmação/CAS. Reordenação visual não muda IDs nem passa índice/label como autoridade. Cliques em títulos homônimos sempre endereçam a sessão correta. Excluir grupo visual não pode apagar a pasta do workspace. Filtro, collapse/expand, árvore e subchats têm foco/aria adequados; a tecla usada para expandir não seleciona/apaga outra sessão.

F5/restauro preserva coleção, sessão/chat ativo e contexto; preferências de apresentação reutilizam seu dono existente, com migração aditiva se necessária, sem serializar grants. Se excluir for recusado, o item continua íntegro/visível com erro real; se exclusão for confirmada, um regroup posterior não recria a sessão. A dívida C1-EXCLUSAO-01 não está automaticamente corrigida por este trabalho.

## C. Donos e testes adicionais

Evoluir `domain/sessionsList.ts` e a apresentação de `components/SessionSidebar.tsx`/estilos. Reusar `domain/sectionOrder.ts`, `sessionsManagement.ts`, contexto C-1 e callbacks já recebidos. Extrair partes visuais/projeções no dono adequado, sem colocar nova lógica de agrupamento/fetch no App. Não criar API de sessões C-2, segundo store ou árvore de serviços.

Adicionar `src/__tests__/c2SessaoLateral.test.tsx` e regressões existentes de SessionSidebar/sessionsList/sessionsManagement/sectionOrder. Matriz agora possui C2-T01–T30; seis novos critérios laterais em 04. E2E passa a exigir **oito jornadas**, incluindo coleção mista e restauro/ações na lateral, além das seis de centro.

Uma captura parecida não basta: provar que seleção de LLM superior governa o primeiro HTTP e que agrupamento usa identidades reais, com pastas homônimas/legados/conversas mistas. Não executar ferramentas em dados pessoais para homologar a aparência.
