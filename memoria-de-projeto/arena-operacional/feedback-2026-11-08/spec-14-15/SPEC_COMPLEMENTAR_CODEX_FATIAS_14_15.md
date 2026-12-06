# Agent Window — especificação complementar e roteiro de aceite das Fatias 14 e 15

**Data:** 08/11/2026  
**Destinatário:** Codex  
**Natureza:** revisão incremental de implementação existente, correção de dívidas e fidelidade visual/funcional. **Não é autorização para recomeçar o projeto nem para homologar em nome do proprietário.**

## Instrução de execução

Codex, receba este documento junto com o workspace e as imagens de referência. Primeiro identifique o HEAD efetivo do Git e as decisões canônicas aplicáveis, leia o roteiro de entrega/homologação e confronte cada requisito abaixo com o estado **atual** do sistema. Parte das tarefas já pode ter sido implementada por você; não a refaça se estiver comprovadamente correta. Para cada requisito, classifique como *atendido e testado*, *parcial*, *defeituoso*, *não implementado* ou *dependente de decisão*, com evidência. Corrija e teste continuamente as pendências dentro da autonomia técnica já delegada, sem interromper para autorizações triviais. Preserve contratos, persistência, arquitetura de condomínio/Lego, separação das responsabilidades e comportamento já funcional. **Não faça push remoto sem autorização.**

As referências de origem são diferentes conforme o módulo: o **VS Code / VS Code Server** orienta a barra superior, Quick Open, Explorer, botões e interações; o **mockup HTML do Agent Window** orienta a barra lateral principal, painéis internos e Personalizações, em conjunto com os prints. Replicar a experiência não significa trocar componentes saudáveis por réplicas ou duplicar serviços. Priorize reaproveitamento autorizado de mecanismos existentes e compatíveis com as licenças aplicáveis.

## RF-A — Fidelidade visual ao mockup (Fatia 14)

A área **lateral esquerda principal**, onde ficam chats, histórico de conversas, grupos, personalizações e controles da aplicação — **não confundir com a seção Explorer de arquivos** — deve reproduzir com máxima fidelidade o mockup original. Inclui largura relativa, hierarquia, posição, ícones, cores, espaçamentos, estados hover/selecionado, expansão/recolhimento, rolagem, responsividade e os **painéis internos** abertos por essas opções. A **barra superior central** também deve seguir a referência visual indicada nos prints. Compare o aplicativo lado a lado com as referências em resolução equivalente; documente diferenças residuais. Não altere funcionalidades corretas apenas para obter semelhança superficial.

**Aceite:** cada seção da lateral e seus conteúdos correspondem à referência quando aplicável; navegação e persistência de sessões não sofrem regressões; não restam controles visualmente presentes sem função prevista.

## RF-B — Barra superior, histórico de navegação e Quick Open (Fatia 14)

A barra superior deve mostrar o **caminho completo da pasta/workspace atual** no campo central, de acordo com o ambiente do servidor. Clicar nesse campo deve abrir um **Quick Open no padrão VS Code Server**, com apresentação, filtragem, seleção, navegação por teclado e abertura de arquivos. Ao digitar, por exemplo, `html` ou `.html`, listar arquivos correspondentes no workspace inclusive em subpastas, com nomes e caminhos que permitam distinguir homônimos. Preservar atalhos de busca rápida (`Ctrl+P`) e paleta de comandos (`Ctrl+Shift+P`) e modos realmente compatíveis com o aplicativo. Separar a localização **por nome de arquivo** da busca de **conteúdo** do Search lateral. Investigar e corrigir a falha relatada em que arquivos HTML existentes não eram encontrados.

Adicionar os botões **Voltar** e **Avançar** como histórico de navegação interna do Agent Window (chats/painéis/telas), sem confundir com histórico da aba do navegador embutido; estado e foco coerentes ao retornar/avançar. O ícone de **balão de chat** indicado na referência deve ser substituído, no Agent Window, por **ícone de pasta** que acione a seleção/troca de workspace; não remover a função de novo chat que já existe no seu local apropriado.

**Aceite:** pesquisa por `html` encontra arquivos conhecidos; Enter abre o arquivo correto; teclado, comandos e busca lateral não conflitam; histórico interno funciona e preserva o estado das telas; caminho visível corresponde ao workspace real.

## RF-C — Seleção de pasta em desktop e servidor sem GUI

Ao clicar no botão de pasta, oferecer **(a)** digitação manual de caminho absoluto no sistema de arquivos do **servidor que hospeda o Agent Window** e **(b)** seletor visual de pastas quando viável no ambiente. A entrada manual é **obrigatória** e independente de interface gráfica: deve funcionar em Debian headless, VS Code Server e outros Linux, além de instalações desktop; não depender de diálogo nativo Windows. Mostrar caminho atual; validar existência, tipo diretório, permissões e erros, sem trocar workspace silenciosamente em caso de falha. Respeitar isolamento de caminhos e segurança já contratados. Separar seleção de pasta de pesquisa rápida e de criação de chat.

**Aceite:** caminho válido troca workspace e atualiza a barra; caminho inválido gera erro inteligível sem perda do estado anterior; interface continua utilizável sem GUI; seletor gráfico é opção adicional, não dependência.

## RF-D — Personalizações em janela modal de referência

Ao clicar em opções da área de Personalizações — Agentes, Habilidades/Skills, Instruções, Hooks, Servidores MCP e outras opções disponíveis — abrir a **mesma janela/modal centralizada** conforme print `05_modal_personalizacoes.png` e mockup HTML. Fundo da aplicação escurecido, contorno e cantos, título, controles de fechar/maximizar se previstos, navegação lateral **interna** e painel de conteúdo à direita. Trocar de categoria sem fechar e reabrir o modal. Fechar deve devolver foco e estado anterior de chats, abas e edições, sem destruí-los. As categorias devem chamar as funcionalidades existentes, sem controladores paralelos; funcionalidades indisponíveis devem indicar seu estado real, não simular sucesso.

**Aceite:** todas as opções de Personalizações usam o contêiner visual comum e exibem sua categoria correta; fechar/reabrir preserva contexto; comportamento e visual são confrontados com o mockup.

## RF-E — Explorer / Search no padrão VS Code

No painel **Explorer de arquivos** (distinto da barra lateral principal), permitir reordenar por drag-and-drop os **cabeçalhos das seções inteiras** (Open Editors, Explorer/Open Folders, Outline, Timeline) como no VS Code; **não** é pedido de mover arquivos ou pastas no disco. Exibir os mesmos estados de hover e botões contextuais pertinentes ao passar o mouse em cada cabeçalho; cada botão deve executar sua ação real, não ser apenas decorativo. Persistir a ordem escolhida após F5, alternância de sessões e reabertura, conforme os contratos do app. Conferir fechamento/remoção de pastas em Open Folders: o item não pode permanecer incorretamente listado. Preservar Open Editors se já estiver funcional.

O painel **Search** lateral deve abrir já com os controles de pesquisa expandidos, como no VS Code, sem exigir expansão manual recorrente. Comparar ações e botões do Search e Explorer com o VS Code original, implementar o que fizer parte da referência acordada e testar cada comando. Não adicionar operações novas fora da referência sem decisão específica.

**Aceite:** drag-and-drop reordena cabeçalhos e persiste; hover revela as ações corretas e essas ações funcionam; Open Folders reflete o estado real; Search abre expandido e seus comandos de busca funcionam.

## RF-F — Visualizador Monaco, abas e atalhos (Fatia 15)

O **X de ocultar o visualizador inteiro** deve fazê-lo desaparecer completamente, como demonstrado no vídeo, **sem** fechar abas, perder conteúdo, estado, arquivo ativo ou alterações não salvas. Reabrir deve restaurar tudo. Não confundir esse controle com o **X individual de cada aba**: aba limpa fecha diretamente; aba realmente `dirty` oferece **Salvar / Não salvar / Cancelar**, com gravação bem-sucedida antes de fechar, descarte apenas quando escolhido, e Cancelar preservando tudo. Investigar alertas `dirty` falsos ao abrir, alternar, maximizar, recolher ou restaurar. `Ctrl+W`, quando o foco/contexto estiver no Monaco, deve fechar a aba ativa do **editor**, sem fechar a aba do navegador externo ou o aplicativo. Respeitar contextos de foco e atalhos do browser; testar modos anexo, maximizado e split, F5 e troca de sessão. Não reintroduzir botões Search, Files e Changes redundantes no visualizador se sua remoção já foi aprovada.

**Aceite:** ocultar/restaurar conserva estado; `Ctrl+W` atua no destino correto; nenhum aviso falso para arquivo limpo; fluxo Salvar/Não salvar/Cancelar é confiável; testes de regressão automatizados e Playwright real passam.

## RF-G — Auditoria, evidências e entrega

1. Levantar **matriz requisito × estado atual × evidência × teste × arquivo/commit corrigido**. Quando já implementado, validar e marcar, sem refazer.
2. Usar **Playwright em navegador real** para fluxos felizes, negativos e combinações; incluir verificações visuais lado a lado com os screenshots e o HTML. Validar também typecheck, testes relevantes, suites E2E, testes ignorados e qualquer falha não conclusiva (sem convertê-la em aprovação).
3. Testar regressões de Monaco, Browser, split, alterações não salvas, F5, sessões, Search, Explorer, Personalizações e troca de workspace. Validar Linux headless na medida em que o ambiente permitir; **não declarar teste em Windows real se não realizado**.
4. Registrar evidências, limitações, riscos, resultados totais consistentes, commits, dashboard atualizado e instruções para o proprietário reproduzir. Não declarar homologação humana aprovada; decisões formalmente reservadas, como E15-d e rollback, continuam pendentes de autorização do proprietário.
5. Não criar backup redundante se o pacote de recuperação existente já estiver comprovadamente íntegro; verificar se ainda é restaurável após alterações. Não realizar push remoto sem autorização.

**Condição de pronto desta rodada:** todos os itens executáveis acima comprovadamente implementados/testados sem defeitos bloqueantes; divergências visuais documentadas e resolvidas; limitações e decisões reservadas explicitadas. Entregar o candidato para **homologação humana exclusiva do proprietário**, sem avançar automaticamente o roadmap antes das aprovações formais.

## Referências entregues neste pacote

- `referencias/01_barra_lateral_e_superior_mockup.png`: marcação da lateral principal e barra superior.
- `referencias/02_barra_superior_vscode.png`: barra com voltar/avançar e campo central.
- `referencias/03_menu_referencia_vscode.png`: referência visual do menu suspenso (adaptar botão de chat para seleção de pasta).
- `referencias/04_quick_open_vscode.png`: referência visual/funcional da pesquisa rápida.
- `referencias/05_modal_personalizacoes.png`: modal centralizado de Personalizações.
- `referencias/vscode_agents_mockup_interativo.html`: mockup original recuperado do workspace, para inspecionar aparência e interações.

**Importante:** este pacote de especificação **não é o workspace completo**. Enviar também ao Codex o ZIP de workspace escolhido, separado. Os screenshots foram enviados pelo proprietário e são referências; o HTML pode não representar todos os contratos atuais. Prioridade para decisões canônicas mais recentes em conflitos de arquitetura, sem perder os requisitos visuais/funcionais aqui aprovados.
