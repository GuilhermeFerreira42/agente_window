# D — Inventário de Configurações, Provedores e Personalizações

13/11/2026 · base `6753cb6d015ce37d6b660a40200a12051a928d5b`. Substitui: nenhum contrato aprovado. Inventário estático verificável por [P21–P29 e fontes relacionadas](EVIDENCIAS_REPLANEJAMENTO.md).

Revisão G1/G2: discovery atual trata contexto/tokens, não matriz multimodal efetiva. H especifica evolução da mesma Casa Provedores por modelo/endpoint/API, input/output/representação e restrições. Não é segundo cadastro, não permite ativar codec ausente e não obriga implementar todas as modalidades para integrar o modal.

## 1. Componentes e responsabilidades reais

| Área | Implementação observada | Store/porta | Integração atual |
|---|---|---|---|
| Config | `ConfigView`, contrato `ConfigAgente`, repo e rotas da Casa Config | `settings.json` em `~/.agente_window`, desvio `AGENTE_WINDOW_SETTINGS_PATH`; GET/PUT `/api/config` | `openConfig` cria aba nativa no editor; Save explícito atualiza teto/autoScroll com eco do servidor |
| Provedores | `ProvidersView`, descritores, repo/rotas/clientes da Casa Provedores | `providers.json` v4, desvio `AGENTE_WINDOW_PROVIDERS_PATH`; namespace `/api/providers` | Aba nativa; formulário/lista, testes, modelos, seleção, capacidade, segredos mascarados/reveal explícito |
| Personalizações | `PersonalizacoesView`, sections, parser/estado/rotas próprios | Skills usuário/projeto e `personalizacoes.json`; `/api/personalizacoes` | `PersonalizationsModal` por portal; overview, criar/listar/ligar skill, sete tools; seções futuras com indisponibilidade explícita |
| Moldura de modal | `PersonalizationsModal` | Estado visual local, visibilidade/rota `customView` existentes | Backdrop, foco/inert, trap/restore, Escape/fechar, maximizar; inicia **não maximizado** |
| Tema | Estado dark/light em App e `agents-theme` no localStorage | Preferência de browser já existente; sem endpoint novo | Botão da Titlebar; classe no documento; não é campo de settings.json |
| Modos e permissões de execução | ChatInput + rotas/modos/grants de Agir | Volátil por conversa/raiz para seleção ampla; grants de sessão em SQLite | Controles no chat, diferentes de Config global; DELETE/alto risco com regras específicas |
| Sessões/armazenamento | Cliente/hook, SQLite e JSONL da Prefeitura | Diretório P08 e recovery projetado no navegador | Gestão na lista/chat; não existe painel administrativo completo de armazenamento |

**Lacunas que não devem ser escondidas pela mudança visual:** Config e estado de Personalizações têm escrita read/merge/temp por PID, sem CAS/fila de preferências; Config oferece defaults na tela após falha de carregamento e seu botão Salvar não depende de um carregamento válido. Não há restauração de fábrica completa por painel nem hierarquia workspace/global implementada genericamente. Provedores já possui mutex e revalidação de configuração para chamadas, portanto não tratá-lo como se todos os stores tivessem a mesma garantia.

## 2. Menu proposto pelo proprietário versus capacidade atual

| Ordem/grupo | Categoria | Estado real e primeira entrega recomendada |
|---|---|---|
| Aplicativo 1 | Geral | **Parcial:** teto/autoScroll existem; apresentá-los com labels claros, sem inventar outras preferências |
| Aplicativo 2 | Aparência | **Parcial:** tema dark/light existe; adaptar ao mesmo dono/ação, sem duplicar valor em settings.json |
| Aplicativo 3 | Notificações | **Futura como painel de preferências:** há avisos/toasts, mas não serviço de categorias/sons/retensão configuráveis. Indisponível, sem switches demonstrativos |
| IA 1 | Provedores e modelos | **Funcional:** hospedar ProvidersView atual; preservar catálogo/credenciais/testes/limites e seleção exata |
| IA 2 | Personalizações | **Parcial:** overview/Habilidades/Ferramentas reais; reutilizar os mesmos componentes/instância, sem criar segunda tela ou ligar/desligar com promessas novas de autorização |
| IA 3 | Agentes e instruções | **Futura:** não são os quatro modos de trabalho existentes. Indisponível, sem editor funcional falso |
| IA 4 | Permissões | **Parcial no produto, não como configurações globais:** regras reais estão em Agir; primeira integração pode explicar e navegar aos controles da conversa atual, sem criar grant global ou editor de perfis |
| IA 5–7 | MCP, Hooks, Plugins | **Futuras:** mesmos motivos de indisponibilidade de Personalizações; não instalar SDKs/runtime |
| Dados 1 | Conversas e armazenamento | **Parcial:** operações de lista/arquivo/exclusão existem; painel geral não. Mostrar informação segura/navegação existente quando útil, sem botão de limpeza global/limpeza de diretório |
| Dados 2 | Workspaces | **Parcial:** recentes/validar/picker e vínculo atual existem; depois da nova regra, trocar pasta exige nova conversa. Não criar gerenciador multi-root |
| Dados 3 | Importação e backup | **Futura como produto completo:** cópia de recuperação de uma conversa e exportação específica de memória não equivalem a backup/importação geral. Indisponível nesta entrega |

A ordem de navegação do pedido pode ser preservada inteira com painéis explicitamente indisponíveis; não precisa construir persistência para categorias futuras. Ajuste de usabilidade recomendado: Personalizações mantém subitens Visão geral/Habilidades/Ferramentas; Agentes/Instruções/MCP/Hooks/Plugins têm uma única entrada equivalente no menu unificado, evitando nav duplicada com o mesmo rótulo.

## 3. Pontos de acoplamento e reaproveitamento

`App.openConfig/openProviders` e callbacks da conta são wiring; os serviços permanecem nas Casas. O modal é contêiner, e `PersonalizacoesView` já distingue seção e montagem embedded, mas ainda renderiza nav própria. Portanto é necessário um modo de apresentação controlada de seção **no mesmo componente**, para o host externo fornecer a nav sem duplicar árvore/estado. `ProvidersView` já é conteúdo independente, com rascunhos por provedor e proteção da chave; pode ser montado em painel do modal.

As abas nativas antigas têm restauração/layout próprios. Unificar não é montar uma segunda `ProvidersView` escondida no editor e outra no modal: é redirecionar entradas/restauração legadas para a instância hospedada. Arquivos, Browser, Changes e seus controladores de abas não devem ser migrados para o modal. A rede de rollback histórica/E15-d não é autorização para removê-la fisicamente nesta tarefa.

Não há dependência técnica da E1 para hospedar essas telas. A hierarquia genérica de preferências, perfis personalizados e novas modalidades de autorização continuam propostas futuras; apresentar telas existentes no mesmo frame não as implementa.
