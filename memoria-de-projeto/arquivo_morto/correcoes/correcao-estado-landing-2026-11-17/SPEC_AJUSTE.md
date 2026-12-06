# Cinco correções da landing autorizadas pelo proprietário

Base33541c1. Tema claro: tokens centrais para ambos composers. Contexto: prefill do caminho atual no menu sem ocultar recentes antes de edição; Chat limpa seleção e desmonta Explorer, sem apagar histórico/dados. Navegação: persistir apenas destino inicial vs conversa em preferência UI, respeitar F5 e seleção explícita de conversa. Nova sessão preserva visibilidade/aba do Explorer no dono de layout já existente. Extrair contexto/visibilidade da landing para hook próprio, App só wiring, sem novo armazenamento de conversas ou grants.

Provas: J16 integrado com soft assertions reproduz os cinco defeitos antes; depois cobre tema/draft/path/Explorer/recarga/preferências, mais testes hook/menu e regressão de App/primeiro envio e C1. Perfis sintéticos e nenhum dado real. Canonônicos03/06/07/09 + memória atualizados, sem próxima fatia/aceite.
