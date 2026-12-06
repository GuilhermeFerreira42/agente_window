# Ajuste da landing autorizado pelo proprietário

Base bb6857a; só tela inicial, sem próxima fatia/commit/push automático.

Menu único Chat/pasta com histórico existente GET /api/workspaces/recent, nome + caminho para homônimas, busca e entrada manual dentro do menu; validação pela mesma porta existente; remover faixa de dicas. Preservar rascunho, Chat ask/manual, raiz imutável após criação e primeiro envio durável. Corrigir interação da seleção inferior de modelos; bloquear controles durante envio. Recursos futuros permanecem desabilitados com motivo.

Donos: novo LandingContextMenu (visual/estado transitório), sessionsClient (porta de histórico já existente no servidor), SessionLanding (composição/modelos), CSS. App apenas integração existente, sem novo estado/lógica. Não criar armazenamento paralelo nem copiar runtime do VS Code.

Aceite: único acionador; Chat sem acesso FS ao simplesmente abrir a landing; recentes carregados sob demanda; seleção validada e erros visíveis sem apagar rascunho; entrada Enter; teclado/Escape/clique fora; trava concorrente; sem dicas; modelo inferior selecionável; histórico real após F5; Chat/workspace e pequenos viewports em navegador Windows com perfil sintético. Testes de regressão do fluxo antigo atualizados para nova escolha de contexto, sem remover provas de segurança.

## Ampliação autorizada: controles e publicação

Agente/Interativo/permissões devem abrir e usar os modos/níveis reais. Interativo deixa de ser span; seção Interativo/Planejar projeta modo existente, permissões em seção compartilhada com confirmação atual. Extrair para LandingExecutionControls, portal e posição dentro do viewport. App intacto. Provar snapshot, cancelamento/aceite, teclado e primeiro request real em modo plan. Proprietário escolheu manter anexos na C-3; + indisponível com motivo. Commit/push explicitamente autorizados na branch corrente, sem merge.
