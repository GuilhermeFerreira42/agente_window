# E — SPEC do modal unificado de Configurações

13/11/2026 · base `6753cb6d015ce37d6b660a40200a12051a928d5b`. Substitui: apresentação de Config/Provedores em abas somente depois da formalização aprovada em G. **Candidata; não implementada.** Inventário em [D](D_INVENTARIO_CONFIGURACOES.md).

Revisão G1/G2: arquitetura multimodal aprovada em direção, conforme H. Provedores poderá apresentar entradas/saídas/representações e restrições realmente verificadas, inclusive desconhecido/adapter indisponível. Não transformar modalidade em toggle que invente suporte, segundo catálogo ou conversor. U-1 continua integração das telas existentes e não depende de concluir todos os adapters nativos.

## 1. Objetivo e primeira entrega

Quando o usuário abrir Configurações, o sistema deve mostrar **um único modal grande, inicialmente expandido**, com menu interno à esquerda e conteúdo à direita. Provedores e Personalizações ficam nessa experiência, mantendo os mesmos dados e serviços. O padrão de navegação vem do vídeo de Configurações fornecido; não copiar conta online, faturamento, WSL, nuvem ou os controles do ChatGPT como funcionalidades do Agent Window.

Reaproveitar o frame de Personalizações: portal, backdrop, inert, trap/restauração de foco, Escape/fechar e controle maximizar/restaurar. Adaptar os títulos/estado inicial, não criar outro modal competidor. A referência D183 de proporção 80%/limites existentes continua útil ao modo restaurado; inicialmente expandido usa o viewport útil sem impor medidas não observadas. Menu colapsa/empilha em janela estreita sem tornar conteúdo inacessível.

O escopo é integração funcional de telas existentes e pequenos contratos de apresentação/estado necessários. Não refatorar todo App, migrar todos os stores para SQLite ou instalar biblioteca de settings.

## 2. Navegação e estados

Menu em três grupos e ordem do proprietário:

1. Aplicativo: Geral, Aparência, Notificações.
2. Inteligência Artificial: Provedores e modelos, Personalizações, Agentes e instruções, Permissões, MCP, Hooks, Plugins.
3. Dados e Ambiente: Conversas e armazenamento, Workspaces, Importação e backup.

Categorias sem implementação exibem título e “Esta funcionalidade ainda não está disponível nesta versão”, sem botão de ativar/instalar, teste fictício ou sucesso. Podem ser navegáveis para explicar limite, como as seções atuais de Personalizações. Não exibir recursos existentes como indisponíveis só para evitar integrá-los.

Personalizações expõe seus conteúdos reais Visão geral/Habilidades/Ferramentas como subitens da mesma nav, sem outra coluna lateral interna. Agentes/Instruções/MCP/Hooks/Plugins legados direcionam às categorias equivalentes já listadas, não geram duas entradas que pareçam serviços diferentes. Ação de card de Personalizações navega dentro do mesmo modal.

Estados de cada painel: não visitado, carregando, pronto, erro de leitura, alterado, salvando e resultado confirmado. Estado visual do modal é separado do conteúdo dos formulários; abrir outra seção não interpreta falta de dados como defaults salvos. Erro de um painel não impede ler os demais.

## 3. Donos e contratos candidatos

Moldura genérica de modal/navegação fica no shell/composição existente, recebendo descritores e conteúdo/ações por contrato. Não colocar imports de Casas IA no core do Bairro 1. As Casas continuam donas de validação, endpoints, segredos e persistência; App só faz wiring por barrels. Um frame não é um gerenciador paralelo de configurações.

```ts
type CategoriaConfiguracoes =
 'geral'|'aparencia'|'notificacoes'|'provedores'|'personalizacoes'
 |'agentes-instrucoes'|'permissoes'|'mcp'|'hooks'|'plugins'
 |'conversas-armazenamento'|'workspaces'|'importacao-backup'
type RotaConfiguracoes = {
  categoria: CategoriaConfiguracoes
  subsecao?: 'visao'|'habilidades'|'ferramentas'
}
type EstadoPainel = {
  dirty: boolean
  saving: boolean
  canLeave: boolean // fato informado pela tela; não autoriza o host a salvar
}
```

Adicionar apenas portas de apresentação necessárias a ConfigView/ProvidersView/PersonalizacoesView: montagem hospedada, solicitação controlada de seção e comunicação de dirty/saving. Cada tela continua com seu rascunho; host não copia `ProvedorConfig`, chave revelada ou estado de skill para um store global. Labels de rota são IDs, nunca parâmetros de autorização.

Montar painel de forma preguiçosa ao visitar, preservando sua instância enquanto o modal estiver aberto. Ao trocar seção, ocultar mantendo estado e retirar elementos ocultos da navegação/foco. Não carregar/testar rede de todos os provedores ao abrir o modal. Chaves reveladas permanecem somente na memória do painel e são limpas ao fechar/descartar; nada de serializar drafts sensíveis para restaurar navegação.

## 4. Conteúdo funcional da primeira entrega

### Geral e Aparência

Geral hospeda teto de iterações (1–250/default 25) e autoScroll existentes com seus contratos/eco de servidor. Não mudar esses números ou escopos. Aparência usa a ação/estado de tema dark/light já mantido por App/`agents-theme`; o botão da Titlebar pode continuar como atalho para o mesmo dono. Não gravar outro tema no JSON nem inventar preferências de editor/fonte por conveniência.

Falha ao carregar Config mostra Tentar novamente e mantém Salvar indisponível enquanto a base não estiver validada. Campos de fallback podem ser mostrados como referência, nunca como valor salvo confirmado. Falha de save mantém draft e mensagem; sucesso atualiza a mesma função que controla rolagem do chat. “Restaurar padrões” só pode existir onde há defaults e semântica explícitos; primeira entrega não adiciona reset global.

### Provedores e modelos

Hospedar `ProvidersView` atual. Preservar os oito descritores/variações existentes, catálogo dinâmico, modelos habilitados exatos, padrão Auto, contexto/saída/modos atuais, teste de conexão, origem da chave e reveal explícito. Reusar GET/PUT/test/models/capabilities/reveal existentes; não introduzir segunda API, segunda lista estática ou arquivo de provedores.

Salvar continua no dono atual; se falhar, conservar edits e não trocar o alvo da conversa. A tela inicial atualiza o catálogo pelo mesmo mecanismo ao fechar/retornar do modal, sem perder seleção explícita se ainda válida. Provedor indisponível é informado; abrir modal não faz inferência/descoberta remota para “provar” que todos estão online.

### Personalizações e Permissões

Mesmo conteúdo/instância de Personalizações, com parser/ligar/desligar/criação v1 e categorias indisponíveis atuais. O host controla a seleção de seção, removendo apenas a navegação redundante por prop de apresentação. Não duplicar componentes com estado divergente para adaptar o layout.

A apresentação não pode prometer o gate de despacho genérico ainda proposto na E1: o estado atual filtra anúncio e mantém limitações E0/E1. Permissões pode explicar os modos/presets existentes e oferecer foco nos controles da **conversa atual**, respeitando sua modalidade. Não criar toggles globais de Permitir tudo, grants permanentes, editor de regras ou Lixeira/permanente. Sem sessão aplicável, indicar que o ajuste é da conversa e não simular preferência global.

### Dados e Ambiente e demais categorias

Conversas/armazenamento pode indicar a localização efetiva e direcionar à gestão de conversas já existente, sem ler corpos ou oferecer limpeza geral. Workspaces mostra a regra imutável e entrada para iniciar **nova** conversa com pasta; nunca transforma conversa atual. Informações novas devem vir das portas de dados existentes/aditivas estritamente necessárias, sem expor segredos.

Notificações, Agentes/Instruções, MCP, Hooks, Plugins e importação/backup completos permanecem indisponíveis. Backup técnico operacional/recuperação de uma sessão não são serviço de backup geral do produto. Não criar JSON de preferências para telas vazias.

## 5. Salvar, navegar e fechar sem perda

Não há “Salvar tudo” atravessando três repositórios. Cada painel mantém sua semântica atual: Config/Provedores têm Save explícito; ações de Personalizações confirmam no seu endpoint. O frame não transforma switches de segurança em alteração global nem desfaz comandos já confirmados ao fechar.

Trocar seção conserva drafts montados. Fechar/Escape com draft alterado pede **Continuar editando / Descartar rascunhos**, deixando claro que alterações já salvas permanecem. Uma tela em save impede descartar até o resultado ou informa cancelamento real se a operação suportar; não anunciar que abortar fetch desfez commit. Nenhum draft ou segredo é perdido por recarregar a rota interna automaticamente.

Trap de foco considera apenas painel visível; Tab/Shift+Tab circulam pelo diálogo, setas percorrem nav, Enter abre categoria, Escape respeita confirmação pendente. Restaurar foco ao acionador ao fechar; histórico/atalho que aponta a item removido escolhe fallback seguro. Dialog do SO ou confirm de descarte não deixa app preso em inert ao retornar.

Modal em `.app-frame.inert` mantém superfícies externas montadas para preservar chat/Monaco/terminal, sem receber teclado por trás. Scroll da nav e do conteúdo independentes; foco/scroll devem acompanhar a categoria selecionada. Não alterar sashes, layout de abas ou terminal para acomodar settings.

## 6. Entradas, abas legadas e histórico

Todos os acionadores — menu de perfil, Configurações, Provedores, Personalizações e categorias laterais existentes — chamam uma única porta `abrirConfiguracoes(rota)`. Abrir enquanto já aberto só navega; nunca cria segundo dialog ou segunda instância do formulário.

Entradas/restauração antigas `config`/`providers` do editor são traduzidas para a categoria do modal **antes de montar** as views. A migração de layout deve preservar abas de arquivo/Browser/Changes, identidade e foco anterior. Se a aba ativa legada era Config/Provedores, abrir categoria equivalente; ao fechar, voltar ao último recurso válido, ou chat se não houver. Não montar ao mesmo tempo a view na aba antiga e no modal.

Usar o controlador/persistência de abas e navegação já existentes; ajustar sua projeção/adapter de compatibilidade, não criar outro gerenciador. IDs legados de `aiCustomizations`/R-092 continuam reconhecidos como alias de rota para o modal unificado. Persistir somente categoria/estado visual permitido, sem gravar dados dos formulários na rota. Recarregar o aplicativo restaura navegação quando aplicável, não uma chave revelada.

Essa troca contraria a apresentação histórica D151/04 regra 8 apenas para Configurações/Provedores. A formalização futura deve registrar a substituição pontual, preservando o histórico e a regra do editor para os demais conteúdos. D182/D183 permanecem base do frame, com título/estado inicial ampliados por esta decisão nova. Não fazer retirada física E15-d ou eliminar rede de rollback fora de seu mandato.

## 7. Persistência e evolução sem antecipar E1

Primeira entrega mantém stores atuais: settings.json, providers.json, personalizacoes.json, arquivos de skills, SQLite de sessões e preferência de tema do browser. Mudança de onde o formulário é renderizado não migra seus dados nem os subordina a um novo store. Conflitos de escrita conhecidos são registrados no inventário; não declarar transacional um repositório que não é.

Preparação futura é por contratos separados: metadados de preferência podem informar chave, default, escopos suportados e origem efetiva; política de segurança é outra porta. Só mostrar global/workspace/temporário quando o dono daquele ajuste realmente suportar o escopo. Hoje não inventar “valor do projeto” para teto global ou credencial. Preferência comum não pode sobrescrever restrição de segurança. Não iniciar permissões/grants da E1 nem sincronização entre computadores.

Se a integração tocar o writer atual, restringir ajuste ao mínimo demonstrado/testado (por exemplo evitar submissões simultâneas da mesma tela); CAS/hierarquia genérica/migração global exigem SPEC própria, não entram ocultos nesta UI. Corrigir Config para não salvar defaults após load falho faz parte do funcionamento honesto do painel.

## 8. Aceite e provas futuras

| ID | Resultado testável |
|---|---|
| E-T01 | Cada entrada abre exatamente um modal inicialmente expandido na categoria correta; abrir outra entrada não duplica views/serviços. |
| E-T02 | Menu segue ordem/grupos, categorias futuras são honestas, nav de Personalizações não é duplicada; cards navegam no mesmo host. |
| E-T03 | Geral carrega/salva valores reais; erro de load impede save de defaults; eco aplica autoScroll no chat. Tema altera o mesmo dono/valor. |
| E-T04 | Provedores carrega/salva, modelos e reveal/test funcionam nos endpoints existentes; nenhuma chave aparece em logs, rota ou snapshot do modal. |
| E-T05 | Draft de provedor/config/skill sobrevive à troca de seção; fechar confirma descarte, não apaga dado já salvo; falha mantém edits. |
| E-T06 | Carregamento offline/parcial de painel não trava navegação nem fabrica sucesso/online. Catálogo inicial reflete mudanças válidas sem substituir escolha explícita. |
| E-T07 | Permissões não criam grant global; Chat não passa a ter workspace por abrir settings. Indisponíveis não possuem ação que anuncie sucesso. |
| E-T08 | Trap/foco/teclado/reader, maximizar/restaurar, janela estreita e dialog do SO: sem foco em painel oculto ou vazamento para app inert. |
| E-T09 | Layout com abas legadas é traduzido uma vez; fechar modal restaura chat/arquivos/Browser/terminal/Changes e não reabre aba descartada. Voltar/avançar não repete writes. |
| E-T10 | Fronteiras/barrels e Bairro 1 sem IA preservados; sem nova dependência, novo store, segunda Personalizações ou mudança no terminal/core do Explorer. |

Gates futuros: suites atuais Config/Providers/Personalizações e shell, testes de navegação/dirty/foco, regressão nominal, build/preview autorizados. Homologação manual do proprietário no Windows: abrir de cada entrada, transitar com drafts, salvar/fechar/reabrir, model catalog e seleção, erro de rede/arquivo, restauração de layout antigo, teclado e janela pequena. Usar dados sintéticos/segredos de fixture para provas automatizadas. **Nenhuma homologação realizada nesta rodada.**

## 9. Dependências e fora de escopo

Não depende da E1 ou dos uploads para hospedar as telas. Depende de contratos de apresentação mínimos, integridade de carregamento dos stores e tradução das rotas/abas antigas. Por prioridade do proprietário, entrega funcional vem depois da estabilização e do centro, com homologação própria. Não construir todas as categorias futuras para “completar” o menu. Concluir esta especificação e aguardar autorização de implementação.
