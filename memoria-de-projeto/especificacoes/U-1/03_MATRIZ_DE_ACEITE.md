# Aceite técnico e jornadas reais

Os critérios são cumulativos. O ID no relatório prova presença, e as asserções devem comprovar o comportamento. Os IDs T equivalem aos E-T do alinhamento anterior.

| ID | Resultado exigido |
|---|---|
| U1-T01 | Todas as entradas reais e Ctrl+, abrem um único diálogo expandido na rota correta, inclusive na landing. Alternar categorias mantém uma instância por painel. |
| U1-T02 | Ordem e grupos aprovados. Visão geral/Habilidades/Ferramentas na navegação comum; atalhos e cards apontam à rota equivalente; nenhuma segunda nav. |
| U1-T03 | Falha de GET Config bloqueia PUT e oferece retry; salvar com base válida lê eco real, aplica autoScroll no chat e mantém limites. Tema pela barra e pelo modal refletem o mesmo valor após F5. |
| U1-T04 | Provedores conserva modelos, Auto, origem, reveal, teste, salvar e capacidades. Validar fixture de chave mascarada/revele explícito no próprio painel; preview de rota, storage do navegador e evidências ficam livres dessa chave. |
| U1-T05 | Drafts sobrevivem à troca de seção. Falhas mantêm edição. Escape/X/histórico aplicam confirmação de descarte e não desfazem dados confirmados. Save em voo impede descarte. |
| U1-T06 | Montagem preguiçosa, tratamento de falha por painel e ausência de chamadas a provedor remoto sem ação. Mudança válida reflete no catálogo e preserva escolha explícita ainda válida e rascunho da landing. |
| U1-T07 | Skills/ferramentas usam operações reais e o contexto do servidor. Chat não ganha pasta ou ferramentas; Permissões não cria grants; Nova sessão com pasta não altera a conversa atual. Entradas futuras não têm ações falsas. |
| U1-T08 | Foco, retorno, teclado, diálogo maximizar/restaurar, janela estreita, temas e isolamento do fundo. Painel oculto sai da navegação. |
| U1-T09 | Snapshot legado com seleção, arquivos, Browser e Changes é traduzido antes da montagem. F5 e voltar/avançar não repetem ações nem restauram drafts/segredos. |
| U1-T10 | Uma moldura, fronteiras preservadas, serviços/stores existentes. Editor humano e chassi continuam funcionando sem IA. |

## Playwright com aplicação e persistência reais

| ID | Jornada obrigatória e asserção |
|---|---|
| U1-E01 | Abrir pelas entradas reais e pelo atalho, inclusive sem conversa com pasta. Mudar de categoria e provar uma só instância visível. Em 1400×900 e 800×600, capturar claro/escuro e navegar com teclado. |
| U1-E02 | Falhar o GET de Geral uma vez, comprovar ausência de PUT, liberar e salvar teto/rolagem. Confirmar o valor efetivo em disco e comportamento da rolagem no chat. Alternar tema por ambos os controles. |
| U1-E03 | Provedores usa catálogo fixture com modelo/pool e credencial sintética. Testar catálogo, reveal, teste de conexão e salvar pela aplicação; revelar só voluntariamente, reabrir mascarado e verificar retorno à landing com escolha válida e texto mantidos. |
| U1-E04 | Alterar Geral e Provedores, trocar, fechar com X/Escape, continuar editando e descartar. Provar drafts preservados na troca, dados confirmados intactos e ausência de PUT quando há só navegação. Simular falha e save em curso com bloqueio determinístico. |
| U1-E05 | Abrir Personalizações pelas entradas diretas, criar ou alternar uma skill controlada e conferir resultado persistido. Navegar pelos subitens e cards. Em Chat sem pasta, Permissões informa restrições; Workspaces direciona a nova sessão. |
| U1-E06 | Restaurar layout legado com aba ativa de settings, outras abas e sessão existente. Conferir seleção, conteúdo e continuidade de editor/terminal. F5 e voltar/avançar não remontam settings no editor nem provocam writes. |
| U1-E07 | Isolar erro de um painel. Navegar e fechar/reabrir com teclado e foco de retorno. Com área estreita e pano de fundo real, provar que o chat e editor mantêm texto/estado, que controles ocultos não recebem foco e os menus continuam utilizáveis. |

Só simular a fronteira defeituosa ou o provedor externo com fixture local. Sempre que o requisito for persistência, medir de volta pelo endpoint real, arquivo de teste ou reabertura. Nenhum teste pode usar serviço remoto/conta/chave real. Compare resultado e efeito de volta ao chat; ícone, rótulo ou contagem de botões por si só não demonstram a integração.
