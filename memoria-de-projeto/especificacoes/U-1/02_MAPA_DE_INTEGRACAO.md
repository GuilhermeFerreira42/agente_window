# Onde integrar na base atual

Todos os caminhos de código abaixo partem de `platform/apps/workbench-v2/src`.

| Dono na base | Ponto de encaixe |
|---|---|
| `App.tsx` | openConfig/openProviders abrem abas, a landing usa onOpenProvedores, a conta encaminha suas ações e Ctrl+, abre Config. openCustomizations e onOpenPersonalizations já oferecem entradas e aliases. Convergir para uma abertura com rota, retirando a montagem duplicada de superfícies de settings. |
| `bairros/2-inteligencia/casas/personalizacoes/ui/PersonalizationsModal.tsx` | Extrair/adaptar a moldura portal/inert/foco/expandir. Retirar de sua responsabilidade a criação interna de uma segunda PersonalizacoesView. Um host neutro no shell recebe os painéis por composição. |
| `.../personalizacoes/ui/PersonalizacoesView.tsx` e `sections.ts` | Hospedar com seção controlada, sem segunda navegação; mapear ‘visao’, ‘habilidades’, ‘ferramentas’, aliases futuros e ações de cards. Manter alvo sessionId/chatId; sem raiz arbitrária. |
| `.../config/ui/ConfigView.tsx` | Manter estado local e callback aoSalvar. Hoje ainda exibe valores padrão após erro de leitura e permite salvar. Separar “sem base válida”, “pronto” e “falha ao salvar”. |
| `.../provedores/ui/ProvidersView.tsx` | Reaproveitar carga, formulários, APIs, perfis, seleção e estados. Emitir dirty/saving e disponibilizar erro/retry no próprio painel. Limpar reveal ao trocar categoria, mantendo os rascunhos autorizados em memória. |
| `shell/persistenciaNativas.ts`, `shell/useFaixaDeAbasNativas.ts`, `shell/useWorkbenchHistory.ts` | Adaptar os formatos legados antes da projeção do editor. Limpar referências antigas da aba ativa/global conforme necessário. Manter a pilha/histórico existente com compatibilidade de IDs. |
| `App.tsx` (tema e autoScroll) | Conectar o mesmo dono de agents-theme e a função aoSalvar que aplica autoScroll. Preservar landing, sessão, modo, permissão e modelo explícito durante abertura, navegação e retorno. |

Os nomes abreviados das Casas na tabela partem de `bairros/2-inteligencia/casas`. Usar cada `index.ts` público para a composição.

## Limites do contrato

- Uma rota leva categoria e, em Personalizações, subseção. Um painel comunica dirty/saving e estado de leitura. O host recebe apenas estados e callbacks; os valores de formulários, respostas de APIs e segredos ficam no dono do painel.
- A navegação preserva instâncias já visitadas até fechar. O host não dispara salvamento nem reteste de provedor por troca de categoria, histórico, F5 ou retorno.
- Endpoints da base: GET/PUT /api/config, GET/PUT /api/providers e POST /api/providers/{test,models,capabilities,reveal}, GET /api/personalizacoes, POST /api/personalizacoes/skills, PUT /api/personalizacoes/estado. Dados existentes: settings.json, providers.json, personalizacoes.json, arquivos de skills e preferência de tema do browser.
- Regra de migração: fazer a tradução no leitor/projetor do formato existente. Em restauração trocada, proteger primeiro a seleção de arquivo/Browser/Changes e o estado do chat. Não mover os demais tipos de editor para a configuração e não apagar a rede de rollback histórica.
- Novas responsabilidades pertencem à moldura e às Casas. Mudanças de App devem ficar no wiring e na retirada de entradas legadas. Não adicionar um segundo gerenciador de abas, de histórico ou de configurações.
