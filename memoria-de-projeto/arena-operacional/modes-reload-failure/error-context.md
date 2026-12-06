# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: memoria_automatica.spec.ts >> memórias automáticas integradas >> compacta antes do limite, mantém fonte, exibe uso real e recupera checkpoint após F5
- Location: e2e\memoria_automatica.spec.ts:111:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText('Continuidade automática 4.', { exact: true })
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByText('Continuidade automática 4.', { exact: true }) with timeout 5000ms
  - waiting for getByText('Continuidade automática 4.', { exact: true })
    - waiting for "http://127.0.0.1:5205/" navigation to finish...
    - navigated to "http://127.0.0.1:5205/"

```

```yaml
- banner "Barra de título da Janela de Agentes":
  - button "Alternar lista de sessões":
    - img
  - button "Mostrar sessões": Agent Sessions
  - group "Histórico do Agent Window":
    - button "Voltar no Agent Window" [disabled]:
      - img
    - button "Avançar no Agent Window" [disabled]:
      - img
  - button "Pesquisar arquivos no projeto":
    - img
    - text: C:\Users\Usuario\Desktop\arena\arena-operacional\modes-bf2843e873804318b03c26afaddc1950
  - button "Selecionar pasta":
    - img
  - button "Opções do projeto":
    - img
  - button "Nova sessão":
    - img
  - button "Abrir navegador no editor":
    - img
  - button "Abrir busca no editor":
    - img
  - button "Abrir alterações no editor":
    - img
  - button "Alternar terminal":
    - img
  - button "Mudar para tema claro":
    - img
  - button "Conta":
    - img
- alert:
  - strong: "Unsaved conversation: m6-1794444395580"
  - paragraph: A conversa possui alterações locais não salvas. Save a separate copy to keep your messages without replacing the saved version.
  - button "Save a separate copy"
- alert:
  - strong: "Unsaved conversation: memory-retry-413-1794444416345"
  - paragraph: A conversa possui alterações locais não salvas. Save a separate copy to keep your messages without replacing the saved version.
  - button "Save a separate copy"
- alert:
  - strong: "Unsaved conversation: modos-0-1794443937140"
  - paragraph: A conversa possui alterações locais não salvas. Save a separate copy to keep your messages without replacing the saved version.
  - button "Save a separate copy"
- alert:
  - strong: "Unsaved conversation: modos-128000-1794444069530"
  - paragraph: A conversa possui alterações locais não salvas. Save a separate copy to keep your messages without replacing the saved version.
  - button "Save a separate copy"
- alert:
  - strong: "Unsaved conversation: modos-0-1794444330239"
  - paragraph: A conversa possui alterações locais não salvas. Save a separate copy to keep your messages without replacing the saved version.
  - button "Save a separate copy"
- alert:
  - strong: "Unsaved conversation: m2-privacy-1794444379429"
  - paragraph: A conversa possui alterações locais não salvas. Save a separate copy to keep your messages without replacing the saved version.
  - button "Save a separate copy"
- alert:
  - strong: "Unsaved conversation: modos-0-1794444075139"
  - paragraph: A conversa possui alterações locais não salvas. Save a separate copy to keep your messages without replacing the saved version.
  - button "Save a separate copy"
- alert:
  - strong: "Unsaved conversation: M1 primeira 1794444366782"
  - paragraph: A conversa possui alterações locais não salvas. Save a separate copy to keep your messages without replacing the saved version.
  - button "Save a separate copy"
- alert:
  - strong: "Unsaved conversation: m2-exchange-1794444374361"
  - paragraph: A conversa possui alterações locais não salvas. Save a separate copy to keep your messages without replacing the saved version.
  - button "Save a separate copy"
- alert:
  - strong: "Unsaved conversation: m3-checkpoint-1794444382842"
  - paragraph: A conversa possui alterações locais não salvas. Save a separate copy to keep your messages without replacing the saved version.
  - button "Save a separate copy"
- alert:
  - strong: "Unsaved conversation: Projeto B 1794444389587"
  - paragraph: A conversa possui alterações locais não salvas. Save a separate copy to keep your messages without replacing the saved version.
  - button "Save a separate copy"
- alert:
  - strong: "Unsaved conversation: Outro chat A 1794444389587"
  - paragraph: A conversa possui alterações locais não salvas. Save a separate copy to keep your messages without replacing the saved version.
  - button "Save a separate copy"
- alert:
  - strong: "Unsaved conversation: modos-0-1794444078682"
  - paragraph: A conversa possui alterações locais não salvas. Save a separate copy to keep your messages without replacing the saved version.
  - button "Save a separate copy"
- alert:
  - strong: "Unsaved conversation: M1 segunda 1794444366782"
  - paragraph: A conversa possui alterações locais não salvas. Save a separate copy to keep your messages without replacing the saved version.
  - button "Save a separate copy"
- alert:
  - strong: "Unsaved conversation: debt25-atualizar-1794444359429"
  - paragraph: A conversa possui alterações locais não salvas. Save a separate copy to keep your messages without replacing the saved version.
  - button "Save a separate copy"
- complementary "Lista de sessões":
  - text: Sessões
  - button "Nova sessão": Novo
  - button "Filtros de sessões":
    - img
  - button "Buscar sessões":
    - img
  - button "Chats" [expanded]:
    - img
    - text: Chats
    - img
  - button "Hoje 28" [expanded]:
    - img
    - text: Hoje 28
  - img
  - text: Memória integrada
  - button "Sessão memory-auto-1794444425438":
    - img
    - button "Expandir chats":
      - img
    - text: memory-auto-1794444425438
    - button "Fixar":
      - img
    - button "Arquivar":
      - img
    - button "Renomear sessão":
      - img
    - button "Excluir sessão":
      - img
    - img
    - text: Memória integrada ·
    - 'button "Abrir alterações: +0 −0"': +0 −0
    - text: · agora
  - button "Sessão memory-manual-1794444421729":
    - img
    - button "Expandir chats":
      - img
    - text: memory-manual-1794444421729
    - button "Fixar":
      - img
    - button "Arquivar":
      - img
    - button "Renomear sessão":
      - img
    - button "Excluir sessão":
      - img
    - img
    - text: Memória integrada ·
    - 'button "Abrir alterações: +0 −0"': +0 −0
    - text: · agora
  - button "Sessão memory-retry-500-1794444419184":
    - img
    - button "Expandir chats":
      - img
    - text: memory-retry-500-1794444419184
    - button "Fixar":
      - img
    - button "Arquivar":
      - img
    - button "Renomear sessão":
      - img
    - button "Excluir sessão":
      - img
    - img
    - text: Memória integrada ·
    - 'button "Abrir alterações: +0 −0"': +0 −0
    - text: · agora
  - button "Sessão memory-retry-413-1794444416345":
    - img
    - button "Expandir chats":
      - img
    - text: memory-retry-413-1794444416345
    - button "Fixar":
      - img
    - button "Arquivar":
      - img
    - button "Renomear sessão":
      - img
    - button "Excluir sessão":
      - img
    - img
    - text: Memória integrada ·
    - 'button "Abrir alterações: +0 −0"': +0 −0
    - text: · agora
  - img
  - text: DEBT25
  - button "Sessão modos-128000-1794443928715":
    - img
    - button "Expandir chats":
      - img
    - text: modos-128000-1794443928715
    - button "Fixar":
      - img
    - button "Arquivar":
      - img
    - button "Renomear sessão":
      - img
    - button "Excluir sessão":
      - img
    - img
    - text: DEBT25 ·
    - 'button "Abrir alterações: +0 −0"': +0 −0
    - text: · agora
  - button "Sessão modos-128000-1794444326497":
    - img
    - button "Expandir chats":
      - img
    - text: modos-128000-1794444326497
    - button "Fixar":
      - img
    - button "Arquivar":
      - img
    - button "Renomear sessão":
      - img
    - button "Excluir sessão":
      - img
    - img
    - text: DEBT25 ·
    - 'button "Abrir alterações: +0 −0"': +0 −0
    - text: · agora
  - button "Sessão modos-0-1794444333870":
    - img
    - button "Expandir chats":
      - img
    - text: modos-0-1794444333870
    - button "Fixar":
      - img
    - button "Arquivar":
      - img
    - button "Renomear sessão":
      - img
    - button "Excluir sessão":
      - img
    - img
    - text: DEBT25 ·
    - 'button "Abrir alterações: +0 −0"': +0 −0
    - text: · agora
  - button "Sessão debt25-1000000-1794444356398":
    - img
    - button "Expandir chats":
      - img
    - text: debt25-1000000-1794444356398
    - button "Fixar":
      - img
    - button "Arquivar":
      - img
    - button "Renomear sessão":
      - img
    - button "Excluir sessão":
      - img
    - img
    - text: DEBT25 ·
    - 'button "Abrir alterações: +0 −0"': +0 −0
    - text: · agora
  - button "Sessão debt25-troca-1794444362682":
    - img
    - button "Expandir chats":
      - img
    - text: debt25-troca-1794444362682
    - button "Fixar":
      - img
    - button "Arquivar":
      - img
    - button "Renomear sessão":
      - img
    - button "Excluir sessão":
      - img
    - img
    - text: DEBT25 ·
    - 'button "Abrir alterações: +0 −0"': +0 −0
    - text: · agora
  - button "Sessão debt25-grande-1794444337165":
    - img
    - button "Expandir chats":
      - img
    - text: debt25-grande-1794444337165
    - button "Fixar":
      - img
    - button "Arquivar":
      - img
    - button "Renomear sessão":
      - img
    - button "Excluir sessão":
      - img
    - img
    - text: DEBT25 ·
    - 'button "Abrir alterações: +0 −0"': +0 −0
    - text: · agora
  - button "Sessão debt25-131072-1794444352937":
    - img
    - button "Expandir chats":
      - img
    - text: debt25-131072-1794444352937
    - button "Fixar":
      - img
    - button "Arquivar":
      - img
    - button "Renomear sessão":
      - img
    - button "Excluir sessão":
      - img
    - img
    - text: DEBT25 ·
    - 'button "Abrir alterações: +0 −0"': +0 −0
    - text: · agora
  - button "Sessão debt25-32768-1794444348627":
    - img
    - button "Expandir chats":
      - img
    - text: debt25-32768-1794444348627
    - button "Fixar":
      - img
    - button "Arquivar":
      - img
    - button "Renomear sessão":
      - img
    - button "Excluir sessão":
      - img
    - img
    - text: DEBT25 ·
    - 'button "Abrir alterações: +0 −0"': +0 −0
    - text: · agora
  - button "Sessão modos-0-1794443937140":
    - img
    - button "Expandir chats":
      - img
    - text: modos-0-1794443937140
    - button "Fixar":
      - img
    - button "Arquivar":
      - img
    - button "Renomear sessão":
      - img
    - button "Excluir sessão":
      - img
    - img
    - text: DEBT25 ·
    - 'button "Abrir alterações: +0 −0"': +0 −0
    - text: · agora
  - button "Sessão modos-128000-1794444069530":
    - img
    - button "Expandir chats":
      - img
    - text: modos-128000-1794444069530
    - button "Fixar":
      - img
    - button "Arquivar":
      - img
    - button "Renomear sessão":
      - img
    - button "Excluir sessão":
      - img
    - img
    - text: DEBT25 ·
    - 'button "Abrir alterações: +0 −0"': +0 −0
    - text: · agora
  - button "Sessão modos-0-1794444330239":
    - img
    - button "Expandir chats":
      - img
    - text: modos-0-1794444330239
    - button "Fixar":
      - img
    - button "Arquivar":
      - img
    - button "Renomear sessão":
      - img
    - button "Excluir sessão":
      - img
    - img
    - text: DEBT25 ·
    - 'button "Abrir alterações: +0 −0"': +0 −0
    - text: · agora
  - button "Sessão modos-0-1794444075139":
    - img
    - button "Expandir chats":
      - img
    - text: modos-0-1794444075139
    - button "Fixar":
      - img
    - button "Arquivar":
      - img
    - button "Renomear sessão":
      - img
    - button "Excluir sessão":
      - img
    - img
    - text: DEBT25 ·
    - 'button "Abrir alterações: +0 −0"': +0 −0
    - text: · agora
  - button "Sessão modos-0-1794444078682":
    - img
    - button "Expandir chats":
      - img
    - text: modos-0-1794444078682
    - button "Fixar":
      - img
    - button "Arquivar":
      - img
    - button "Renomear sessão":
      - img
    - button "Excluir sessão":
      - img
    - img
    - text: DEBT25 ·
    - 'button "Abrir alterações: +0 −0"': +0 −0
    - text: · agora
  - button "Sessão debt25-atualizar-1794444359429":
    - img
    - button "Expandir chats":
      - img
    - text: debt25-atualizar-1794444359429
    - button "Fixar":
      - img
    - button "Arquivar":
      - img
    - button "Renomear sessão":
      - img
    - button "Excluir sessão":
      - img
    - img
    - text: DEBT25 ·
    - 'button "Abrir alterações: +0 −0"': +0 −0
    - text: · agora
  - img
  - text: Fixture M7
  - button "Sessão m7-incerta-1794444412620":
    - img
    - button "Expandir chats":
      - img
    - text: m7-incerta-1794444412620
    - button "Fixar":
      - img
    - button "Arquivar":
      - img
    - button "Renomear sessão":
      - img
    - button "Excluir sessão":
      - img
    - img
    - text: Fixture M7 ·
    - 'button "Abrir alterações: +0 −0"': +0 −0
    - text: · agora
  - button "Sessão m7-conhecida-1794444412620":
    - img
    - button "Expandir chats":
      - img
    - text: m7-conhecida-1794444412620
    - button "Fixar":
      - img
    - button "Arquivar":
      - img
    - button "Renomear sessão":
      - img
    - button "Excluir sessão":
      - img
    - img
    - text: Fixture M7 ·
    - 'button "Abrir alterações: +0 −0"': +0 −0
    - text: · agora
  - button "Mostrar mais 5 workspaces"
  - region "Atalhos de Personalizações":
    - button "Personalizações" [expanded]:
      - text: Personalizações
      - img
    - button "Visão geral"
    - button "Agentes"
    - button "Habilidades"
    - button "Instruções"
    - button "Hooks"
    - button "Servidores MCP"
    - button "Plugins"
    - button "Ferramentas"
- separator "Redimensionar barra de sessões"
- region "Chat da sessão":
  - img
  - text: Chat · Memória integrada
  - 'button "Execução interrompida: revisar tarefa"':
    - img
  - button "Buscar no histórico":
    - img
  - button "Memória do projeto":
    - img
  - button "Abrir navegador":
    - img
  - button "Revisar alterações":
    - img
  - tablist "Chats desta sessão":
    - tab "Main" [selected]:
      - img
      - text: Main
    - tab "Outro":
      - img
      - text: Outro
  - article:
    - text: Você 10:00
    - paragraph: ETIQUETA_ANTIGA é topázio. dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado
    - button "Copiar":
      - img
  - article:
    - text: Agente
    - paragraph: Turno 1. dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado
    - button "Copiar":
      - img
    - button "Útil":
      - img
    - button "Não útil":
      - img
    - button "Relatar problema":
      - img
    - button "Mais ações":
      - img
    - text: 10:00
  - article:
    - text: Você 10:00
    - paragraph: Turno 2. dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado
    - button "Copiar":
      - img
  - article:
    - text: Agente
    - paragraph: Turno 3. dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado
    - button "Copiar":
      - img
    - button "Útil":
      - img
    - button "Não útil":
      - img
    - button "Relatar problema":
      - img
    - button "Mais ações":
      - img
    - text: 10:00
  - article:
    - text: Você 10:00
    - paragraph: Turno 4. dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado
    - button "Copiar":
      - img
  - article:
    - text: Agente
    - paragraph: Turno 5. dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado
    - button "Copiar":
      - img
    - button "Útil":
      - img
    - button "Não útil":
      - img
    - button "Relatar problema":
      - img
    - button "Mais ações":
      - img
    - text: 10:00
  - article:
    - text: Você 10:00
    - paragraph: Turno 6. dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado
    - button "Copiar":
      - img
  - article:
    - text: Agente
    - paragraph: Turno 7. dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado
    - button "Copiar":
      - img
    - button "Útil":
      - img
    - button "Não útil":
      - img
    - button "Relatar problema":
      - img
    - button "Mais ações":
      - img
    - text: 10:00
  - article:
    - text: Você 10:00
    - paragraph: Turno 8. dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado
    - button "Copiar":
      - img
  - article:
    - text: Agente
    - paragraph: Turno 9. dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado
    - button "Copiar":
      - img
    - button "Útil":
      - img
    - button "Não útil":
      - img
    - button "Relatar problema":
      - img
    - button "Mais ações":
      - img
    - text: 10:00
  - article:
    - text: Você 10:00
    - paragraph: Turno 10. dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado
    - button "Copiar":
      - img
  - article:
    - text: Agente
    - paragraph: Turno 11. dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado
    - button "Copiar":
      - img
    - button "Útil":
      - img
    - button "Não útil":
      - img
    - button "Relatar problema":
      - img
    - button "Mais ações":
      - img
    - text: 10:00
  - article:
    - text: Você 10:00
    - paragraph: Turno 12. dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado
    - button "Copiar":
      - img
  - article:
    - text: Agente
    - paragraph: Turno 13. dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado
    - button "Copiar":
      - img
    - button "Útil":
      - img
    - button "Não útil":
      - img
    - button "Relatar problema":
      - img
    - button "Mais ações":
      - img
    - text: 10:00
  - article:
    - text: Você 10:00
    - paragraph: Turno 14. dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado
    - button "Copiar":
      - img
  - article:
    - text: Agente
    - paragraph: Turno 15. dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado dado
    - button "Copiar":
      - img
    - button "Útil":
      - img
    - button "Não útil":
      - img
    - button "Relatar problema":
      - img
    - button "Mais ações":
      - img
    - text: 10:00
  - article:
    - text: Você 21:47 · Agente
    - paragraph: Continue a conversa.
    - button "Copiar":
      - img
  - article:
    - text: Agente
    - paragraph: Continuidade automática 1.
    - button "Copiar":
      - img
    - button "Útil":
      - img
    - button "Não útil":
      - img
    - button "Relatar problema":
      - img
    - button "Mais ações":
      - img
    - text: 21:47 · openai-compat / memory-fixture
  - article:
    - text: Você 21:47 · Agente
    - paragraph: Mais uma pergunta curta.
    - button "Copiar":
      - img
  - article:
    - text: Agente
    - paragraph: Continuidade automática 2.
    - button "Copiar":
      - img
    - button "Útil":
      - img
    - button "Não útil":
      - img
    - button "Relatar problema":
      - img
    - button "Mais ações":
      - img
    - text: 21:47 · openai-compat / memory-fixture
  - article:
    - text: Você 21:47 · Agente
    - paragraph: "Nova etapa 3: dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético"
    - button "Copiar":
      - img
  - article:
    - text: Agente
    - paragraph: Continuidade automática 3.
    - button "Copiar":
      - img
    - button "Regenerar":
      - img
    - button "Útil":
      - img
    - button "Não útil":
      - img
    - button "Relatar problema":
      - img
    - button "Mais ações":
      - img
    - text: 21:47 · openai-compat / memory-fixture
  - article:
    - text: Você 21:47 · Agente
    - paragraph: "Nova etapa 4: dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético dado sintético"
    - button "Copiar":
      - img
  - textbox "Mensagem para o agente":
    - /placeholder: Descreva o que construir
  - button "Agente":
    - img
    - text: Agente
    - img
  - button "Permissões manuais":
    - img
    - text: Manual
    - img
  - button "Anexar arquivo":
    - img
  - button "Inserir menção":
    - img
  - button "Ditado por voz":
    - img
  - text: Contexto não medido
  - 'status "Última compactação: 11/11/2026, 9:47:11 PM"': Contexto compactado
  - button "Recuperar com o agente":
    - img
  - button "Compactar contexto":
    - img
  - button "Auto":
    - text: Auto
    - img
  - button "Enviar mensagem" [disabled]:
    - img
- heading "Explorer" [level=2]
- button "Views and More Actions...": 
- 'button "Explorer Section: modes-bf2843e873804318b03c26afaddc1950" [expanded]':
  - text: 
  - 'heading "Explorer Section: modes-bf2843e873804318b03c26afaddc1950" [level=3]': modes-bf2843e873804318b03c26afaddc1950
- tree "Files Explorer":
  - treeitem "data" [level=1]:  data
  - treeitem "m5-a-1794444389587" [level=1]:  m5-a-1794444389587
  - treeitem "m5-b-1794444389587" [level=1]:  m5-b-1794444389587
  - treeitem "m2-exchange-1794444374361.txt" [level=1]:  m2-exchange-1794444374361.txt
  - treeitem "m7-sentinel-1794444412620.txt" [level=1]:  m7-sentinel-1794444412620.txt
  - treeitem "providers.json" [level=1]:  providers.json
  - treeitem "providers.json.bak-20261112003848-1d66c16d-eb04-4b29-bdc4-18a367e41174" [level=1]:  providers.json.bak-20261112003848-1d66c16d-eb04-4b29-bdc4-18a367e41174
  - treeitem "providers.json.bak-20261112003855-1af1838e-daba-443b-bd0f-f4dd709c502b" [level=1]:  providers.json.bak-20261112003855-1af1838e-daba-443b-bd0f-f4dd709c502b
  - treeitem "providers.json.bak-20261112003857-aa9cfc5f-3ecf-4b0c-871d-73a4fcb023b1" [level=1]:  providers.json.bak-20261112003857-aa9cfc5f-3ecf-4b0c-871d-73a4fcb023b1
  - treeitem "providers.json.bak-20261112003857-d0db598c-8018-46cc-8d34-0eb5660c5ffa" [level=1]:  providers.json.bak-20261112003857-d0db598c-8018-46cc-8d34-0eb5660c5ffa
  - treeitem "providers.json.bak-20261112003859-76eec548-3f37-45bb-944d-196251c604e0" [level=1]:  providers.json.bak-20261112003859-76eec548-3f37-45bb-944d-196251c604e0
  - treeitem "providers.json.bak-20261112004109-3b813332-8637-4861-aabd-eba36d2ba01d" [level=1]:  providers.json.bak-20261112004109-3b813332-8637-4861-aabd-eba36d2ba01d
  - treeitem "providers.json.bak-20261112004109-6464853c-391d-49d8-95a6-24572bbbe931" [level=1]:  providers.json.bak-20261112004109-6464853c-391d-49d8-95a6-24572bbbe931
  - treeitem "providers.json.bak-20261112004114-91e156e1-a45d-4f7f-8b65-557fdb16374e" [level=1]:  providers.json.bak-20261112004114-91e156e1-a45d-4f7f-8b65-557fdb16374e
  - treeitem "providers.json.bak-20261112004115-080e1d50-f832-45a1-b8e6-eae4280b96da" [level=1]:  providers.json.bak-20261112004115-080e1d50-f832-45a1-b8e6-eae4280b96da
  - treeitem "providers.json.bak-20261112004115-c73c29b1-7562-47e0-902e-c68d1d9d7e91" [level=1]:  providers.json.bak-20261112004115-c73c29b1-7562-47e0-902e-c68d1d9d7e91
  - treeitem "providers.json.bak-20261112004117-41a04bc8-8eca-4534-95d9-e54c9b0a20ba" [level=1]:  providers.json.bak-20261112004117-41a04bc8-8eca-4534-95d9-e54c9b0a20ba
  - treeitem "providers.json.bak-20261112004118-536a5bf3-fa3a-47ff-8183-4ed3fa25dcf4" [level=1]:  providers.json.bak-20261112004118-536a5bf3-fa3a-47ff-8183-4ed3fa25dcf4
  - treeitem "providers.json.bak-20261112004118-ea83af94-5666-4593-98ee-2d76c43a816d" [level=1]:  providers.json.bak-20261112004118-ea83af94-5666-4593-98ee-2d76c43a816d
  - treeitem "providers.json.bak-20261112004121-817df75f-7c95-4eb2-a805-b11aae18597d" [level=1]:  providers.json.bak-20261112004121-817df75f-7c95-4eb2-a805-b11aae18597d
  - treeitem "providers.json.bak-20261112004526-22b028f9-f2a9-4851-9bf0-2a890252facc" [level=1]:  providers.json.bak-20261112004526-22b028f9-f2a9-4851-9bf0-2a890252facc
  - treeitem "providers.json.bak-20261112004526-42a8b0dd-1fc0-43d7-9afe-7b4f0d96d6c7" [level=1]:  providers.json.bak-20261112004526-42a8b0dd-1fc0-43d7-9afe-7b4f0d96d6c7
  - treeitem "providers.json.bak-20261112004529-577399f9-8db3-40ad-9a26-27bc13596011" [level=1]:  providers.json.bak-20261112004529-577399f9-8db3-40ad-9a26-27bc13596011
  - treeitem "providers.json.bak-20261112004530-89ef1cac-89a5-474e-9aad-df1e4e19ee6f" [level=1]:  providers.json.bak-20261112004530-89ef1cac-89a5-474e-9aad-df1e4e19ee6f
  - treeitem "providers.json.bak-20261112004530-b30757db-6d14-48c3-be7d-a7c459c4b317" [level=1]:  providers.json.bak-20261112004530-b30757db-6d14-48c3-be7d-a7c459c4b317
  - treeitem "providers.json.bak-20261112004532-7c089a9b-0630-44da-808f-628421e205c3" [level=1]:  providers.json.bak-20261112004532-7c089a9b-0630-44da-808f-628421e205c3
  - treeitem "providers.json.bak-20261112004533-72eb4ea9-c51d-48b1-8c5a-cb9e437edc30" [level=1]:  providers.json.bak-20261112004533-72eb4ea9-c51d-48b1-8c5a-cb9e437edc30
- button "Outline Section":
  - text: 
  - heading "Outline Section" [level=3]: Outline
- button "Timeline Section":
  - text: 
  - heading "Timeline Section" [level=3]: Timeline
- separator "Resize Primary Side Bar"
- tablist "Active View Switcher":
  - tab "Explorer" [expanded] [selected]: 
  - tab "Search": 
  - tab "Source Control": 
```

# Test source

```ts
  44  |     chats: [{ id: 'main', title: 'Main', status: 'completed', messages },
  45  |       { id: 'other', title: 'Outro', status: 'completed', messages: [{ id: 'outro', role: 'user', content: 'CANARIO_OUTRO_CHAT', time: '10:00' }] }],
  46  |   } } })).ok()).toBe(true)
  47  |   return messages
  48  | }
  49  | 
  50  | async function abrir(page: Page, id: string) {
  51  |   await page.goto('/')
  52  |   await page.getByRole('button', { name: 'Buscar sessões', exact: true }).click()
  53  |   await page.getByRole('textbox', { name: 'Filtrar sessões', exact: true }).fill(id)
  54  |   await page.getByRole('button', { name: `Sessão ${id}`, exact: true }).click()
  55  | }
  56  | async function enviar(page: Page, texto: string) {
  57  |   await page.getByRole('textbox', { name: 'Mensagem para o agente' }).fill(texto)
  58  |   await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  59  | }
  60  | 
  61  | test.describe('memórias automáticas integradas', () => {
  62  |   for (const status of [413, 500]) test(`limita recuperação da recusa ${status} e encerra sem loop`, async ({ page }) => {
  63  |     const id = `memory-retry-${status}-${Date.now()}`
  64  |     let resumos = 0, normais = 0
  65  |     const fixture = await provedor(page, 100_000, (p) => {
  66  |       if (resumo(p)) { resumos++; return resposta('Resumo seguro da decisão antiga: topázio.') }
  67  |       normais++; return status
  68  |     })
  69  |     try {
  70  |       await semear(page, id, 4, 50)
  71  |       await abrir(page, id)
  72  |       await enviar(page, 'Continue sem usar ferramentas.')
  73  |       await expect(page.getByRole('button', { name: 'Enviar mensagem' })).toBeVisible()
  74  |       await expect(page.locator('.chat-message').last()).toContainText(status === 413 ? /rejeitou o tamanho/ : /erro 500/)
  75  |       expect(normais).toBe(status === 413 ? 2 : 1)
  76  |       expect(resumos).toBe(status === 413 ? 1 : 0)
  77  |       expect(fixture.pedidos).toHaveLength(normais + resumos)
  78  |     } finally { await fixture.fechar() }
  79  |   })
  80  | 
  81  |   test('rejeita resumo truncado e permite recuperação manual com status coerente', async ({ page }) => {
  82  |     const id = `memory-manual-${Date.now()}`
  83  |     let resumos = 0
  84  |     const fixture = await provedor(page, 16000, (p) => {
  85  |       if (resumo(p)) {
  86  |         resumos++
  87  |         if (resumos === 1) return { choices: [{ delta: { content: 'Resumo interrompido' }, finish_reason: 'length' }] }
  88  |         return resposta('Resumo completo obtido manualmente.')
  89  |       }
  90  |       return resposta('Resposta normal.')
  91  |     })
  92  |     try {
  93  |       await semear(page, id, 8, 160)
  94  |       await abrir(page, id)
  95  |       await enviar(page, 'Continue a conversa.')
  96  |       await expect(page.getByText('Compactação indisponível', { exact: true })).toBeVisible()
  97  |       await expect(page.getByText(/resumo atingiu o limite de saída/)).toBeVisible()
  98  |       const cp = await (await page.request.get(`/api/sessions/checkpoint?sessionId=${id}&chatId=main`, { headers })).json()
  99  |       expect(cp.compactacao).toBeNull()
  100 |       await expect.poll(async () => {
  101 |         const sessions = (await (await page.request.get('/api/sessions', { headers })).json()).sessions
  102 |         return sessions.find((s: { id: string }) => s.id === id)?.chats[0].messages.at(-1)?.erro === true
  103 |       }).toBe(true)
  104 |       page.once('dialog', (d) => void d.accept())
  105 |       await page.getByRole('button', { name: 'Compactar contexto', exact: true }).click()
  106 |       await expect(page.getByText('Contexto compactado', { exact: true })).toBeVisible()
  107 |       await expect(page.getByText('Compactação indisponível', { exact: true })).toHaveCount(0)
  108 |       expect(resumos).toBe(4) // Uma tentativa truncada; três lotes da compactação manual.
  109 |     } finally { await fixture.fechar() }
  110 |   })
  111 |   test('compacta antes do limite, mantém fonte, exibe uso real e recupera checkpoint após F5', async ({ page }) => {
  112 |     test.setTimeout(60_000)
  113 |     const id = `memory-auto-${Date.now()}`
  114 |     let sumarizacoes = 0, normais = 0
  115 |     const fixture = await provedor(page, 16000, (p) => {
  116 |       if (resumo(p)) { sumarizacoes++; return resposta('Resumo derivado: decisões anteriores preservadas.') }
  117 |       normais++; return resposta(`Continuidade automática ${normais}.`)
  118 |     })
  119 |     try {
  120 |       const mensagens = await semear(page, id, 8, 160)
  121 |       await abrir(page, id)
  122 |       page.on('dialog', () => { throw new Error('Compactação automática não pode pedir confirmação') })
  123 |       await enviar(page, 'Continue a conversa.')
  124 |       await expect(page.getByText('Continuidade automática 1.', { exact: true })).toBeVisible()
  125 |       await expect(page.getByText('Contexto compactado', { exact: true })).toBeVisible()
  126 |       await expect(page.locator('.context-usage[title*="Entrada: 700"]')).toBeVisible()
  127 |       expect(sumarizacoes).toBeGreaterThan(0)
  128 |       const normal = fixture.pedidos.find((p) => !resumo(p))!
  129 |       expect(JSON.stringify(normal.messages)).not.toContain('ETIQUETA_ANTIGA')
  130 |       expect(normal.max_tokens).toBe(512)
  131 |       expect(normal.stream_options).toEqual({ include_usage: true })
  132 |       const fonte = await readFile(join(workspace!, 'data', 'projects', id, `${id}.jsonl`), 'utf8')
  133 |       expect(fonte).toContain(mensagens[0].content)
  134 |       const estado = await (await page.request.get(`/api/sessions/checkpoint?sessionId=${id}&chatId=main`, { headers })).json()
  135 |       expect(estado.compactacao.estado).toBe('compactado')
  136 |       await page.reload()
  137 |       await expect(page.getByText('Contexto compactado', { exact: true })).toBeVisible()
  138 |       const antes = sumarizacoes
  139 |       await enviar(page, 'Mais uma pergunta curta.')
  140 |       await expect(page.getByText('Continuidade automática 2.', { exact: true })).toBeVisible()
  141 |       expect(sumarizacoes).toBe(antes)
  142 |       for (const n of [3, 4]) {
  143 |         await enviar(page, `Nova etapa ${n}: ` + 'dado sintético '.repeat(400))
> 144 |         await expect(page.getByText(`Continuidade automática ${n}.`, { exact: true })).toBeVisible()
      |                                                                                        ^ Error: expect(locator).toBeVisible() failed
  145 |       }
  146 |       expect(sumarizacoes).toBeGreaterThan(antes)
  147 |       expect(await readFile(join(workspace!, 'data', 'projects', id, `${id}.jsonl`), 'utf8')).toContain(mensagens[0].content)
  148 |     } finally { await fixture.fechar() }
  149 |   })
  150 | 
  151 |   test('recupera overflow após escrita sem repetir o efeito ou as aprovações', async ({ page }) => {
  152 |     test.setTimeout(60_000)
  153 |     const id = `memory-overflow-${Date.now()}`, arquivo = `${id}.txt`
  154 |     let normais = 0, sumarizacoes = 0
  155 |     const fixture = await provedor(page, 80000, (p) => {
  156 |       if (resumo(p)) { sumarizacoes++; return resposta('Resumo seguro anterior ao turno ativo.') }
  157 |       normais++
  158 |       if (normais === 1) return chamada('efeito-unico', 'criar', { caminho: arquivo, conteudo: 'EFEITO_UNICO' })
  159 |       if (normais === 2) return 413
  160 |       expect(p.messages.some((m) => m.role === 'tool')).toBe(true)
  161 |       expect(JSON.stringify(p.messages)).toContain('efeito-unico')
  162 |       if (normais === 3) return chamada('efeito-repetido', 'criar', { conteudo: 'EFEITO_UNICO', caminho: `./${arquivo}` })
  163 |       expect(JSON.stringify(p.messages)).toContain('não será repetida')
  164 |       if (normais === 4) return chamada('novo-comando', 'executar', { comando: `echo SEGUNDA_VEZ >> ${arquivo}` })
  165 |       return resposta('Recuperado sem repetir a escrita.')
  166 |     })
  167 |     try {
  168 |       await semear(page, id, 5, 80)
  169 |       await abrir(page, id)
  170 |       await page.getByRole('button', { name: 'Permissões manuais', exact: true }).click()
  171 |       page.once('dialog', (d) => void d.accept())
  172 |       await page.getByRole('menuitemradio', { name: /Permitir tudo/ }).click()
  173 |       await expect(page.getByRole('button', { name: 'Permitir tudo ativo' })).toBeVisible()
  174 |       await enviar(page, `Crie somente o arquivo ${arquivo} e confira o resultado.`)
  175 |       // Mesmo com allow-all, um efeito novo após recuperação exige aprovação fresca.
  176 |       await expect(page.getByRole('button', { name: 'Negar esta mexida', exact: true })).toBeVisible()
  177 |       expect(await readFile(join(workspace!, arquivo), 'utf8')).toBe('EFEITO_UNICO')
  178 |       await page.getByRole('button', { name: 'Negar esta mexida', exact: true }).click()
  179 |       await expect(page.getByText('Recuperado sem repetir a escrita.', { exact: true })).toBeVisible()
  180 |       expect(await readFile(join(workspace!, arquivo), 'utf8')).toBe('EFEITO_UNICO')
  181 |       expect(normais).toBe(5); expect(sumarizacoes).toBe(1)
  182 |       const fonte = (await readFile(join(workspace!, 'data', 'projects', id, `${id}.jsonl`), 'utf8')).trim().split(/\r?\n/).map((s) => JSON.parse(s))
  183 |       expect(fonte.filter((e) => e.type === 'agir_event' && e.message.evento.tipo === 'resultado' && e.message.evento.ferramenta === 'criar' && e.message.evento.ok)).toHaveLength(1)
  184 |       expect(fonte.filter((e) => e.type === 'agir_event' && e.message.evento.tipo === 'resultado' && e.message.evento.ferramenta === 'criar' && !e.message.evento.ok)).toHaveLength(1)
  185 |     } finally { await fixture.fechar() }
  186 |   })
  187 | 
  188 |   test('recupera histórico sem comando, seleciona memória do projeto e bloqueia efeitos em Perguntar', async ({ page }) => {
  189 |     test.setTimeout(60_000)
  190 |     const id = `memory-retrieve-${Date.now()}`, outro = `${id}-b`, arquivo = `${id}-indevido.txt`
  191 |     let normais = 0
  192 |     const fixture = await provedor(page, 16000, (p) => {
  193 |       if (resumo(p)) return resposta('Resumo sem a etiqueta antiga.')
  194 |       normais++
  195 |       if (normais === 1) return chamada('h1', 'historico', { acao: 'buscar', consulta: 'ETIQUETA_ANTIGA' })
  196 |       if (normais === 2) return chamada('h2', 'historico', { acao: 'ler', messageId: 'm0' })
  197 |       if (normais === 3) return chamada('p1', 'historico', { acao: 'projeto', consulta: 'SQLite' })
  198 |       if (normais === 4) return chamada('write-malicioso', 'criar', { caminho: arquivo, conteudo: 'não autorizado' })
  199 |       return resposta('A origem histórica é m0 e a decisão do projeto usa SQLite.')
  200 |     })
  201 |     try {
  202 |       await semear(page, id, 8, 160)
  203 |       const projetoB = join(workspace!, outro); await mkdir(projetoB)
  204 |       await semear(page, outro, 0, 0, projetoB)
  205 |       for (const [sid, conteudo] of [[id, 'SQLite utiliza WAL neste projeto.'], [outro, 'SQLite CANARIO_PROJETO_B']]) {
  206 |         const listar = await (await page.request.post('/api/sessions/project-memory', { headers, data: { sessionId: sid, chatId: 'main', operacao: 'listar' } })).json()
  207 |         expect((await page.request.post('/api/sessions/project-memory', { headers, data: { sessionId: sid, chatId: 'main', projetoId: listar.projetoId,
  208 |           operacao: 'gravar', confirmado: true, revisao: 0, tipo: 'decisao', conteudo, motivo: '' } })).ok()).toBe(true)
  209 |       }
  210 |       await abrir(page, id)
  211 |       await page.getByRole('button', { name: 'Agente', exact: true }).click()
  212 |       await page.getByRole('button', { name: /Perguntar/ }).click()
  213 |       await enviar(page, 'Recupere a etiqueta antiga e a decisão SQLite, sem executar escrita.')
  214 |       await expect(page.getByText('A origem histórica é m0 e a decisão do projeto usa SQLite.', { exact: true })).toBeVisible()
  215 |       const pedidos = fixture.pedidos.filter((p) => !resumo(p))
  216 |       expect(JSON.stringify(pedidos[0])).toContain('SQLite utiliza WAL')
  217 |       expect(JSON.stringify(pedidos[0])).not.toContain('ETIQUETA_ANTIGA')
  218 |       expect(JSON.stringify(pedidos[1])).toContain('ETIQUETA_ANTIGA')
  219 |       expect(JSON.stringify(pedidos)).not.toMatch(/CANARIO_OUTRO_CHAT|CANARIO_PROJETO_B/)
  220 |       await expect(stat(join(workspace!, arquivo))).rejects.toMatchObject({ code: 'ENOENT' })
  221 |       expect(normais).toBe(5)
  222 |     } finally { await fixture.fechar() }
  223 |   })
  224 | 
  225 |   test('mantém duas conversas simultâneas com compactação e medição isoladas', async ({ page }) => {
  226 |     test.setTimeout(60_000)
  227 |     const a = `memory-paralelo-a-${Date.now()}`, b = a.replace('-a-', '-b-')
  228 |     const fixture = await provedor(page, 16000, (p) => {
  229 |       if (resumo(p)) return resposta('Resumo da conversa correspondente.')
  230 |       const isA = p.messages.some((m) => m.content?.includes('CONSULTA_A'))
  231 |       return { ...resposta(isA ? 'Resposta exclusiva A.' : 'Resposta exclusiva B.'), usage: { prompt_tokens: isA ? 1000 : 2000, completion_tokens: 8 } }
  232 |     })
  233 |     const segunda = await page.context().newPage()
  234 |     try {
  235 |       await semear(page, a, 8, 160); await semear(page, b, 8, 160)
  236 |       await Promise.all([abrir(page, a), abrir(segunda, b)])
  237 |       await Promise.all([enviar(page, 'CONSULTA_A'), enviar(segunda, 'CONSULTA_B')])
  238 |       // Duas páginas compactam/renderizam simultaneamente; esperar a conclusão
  239 |       // observável, sem impor o prazo padrão de 5 s como SLA do produto.
  240 |       await Promise.all([
  241 |         expect(page.getByText('Resposta exclusiva A.', { exact: true })).toBeVisible({ timeout: 20_000 }),
  242 |         expect(segunda.getByText('Resposta exclusiva B.', { exact: true })).toBeVisible({ timeout: 20_000 }),
  243 |       ])
  244 |       await expect(page.locator('.context-usage[title*="Entrada: 1000"]')).toBeVisible()
```