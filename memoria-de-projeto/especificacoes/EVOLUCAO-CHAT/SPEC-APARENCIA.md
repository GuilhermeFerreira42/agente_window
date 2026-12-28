# SPEC candidata — aparência e finalidade dos controles

28/12/2026. Base arena@db46292. [Arquitetura](ARQUITETURA.md). Não inclui redesenho geral do produto ou telemetria nova.

## Objetivo

Ajustar cabeçalho, botões, abas e estado vazio para que fiquem legíveis, alinhados e previsíveis. Cada controle deve ter ação real e nome acessível. A aparência final das abas depende das decisões de ciclo de vida em [SPEC de chats](SPEC-CHATS.md).

## Evidência por leitura

- ChatPanel.tsx, linha 628, usa texto Novo chat dentro de toolbar-button.
- styles/app.css, linhas 162–169, fixa toolbar-button em 24 por 24 pixels. Isso é uma causa plausível da quebra de linha observada no print e precisa de reprodução visual.
- Há regras chat-group-tab-add e sessions-header-actions .sessions-new para avaliar reaproveitamento antes de acrescentar outra classe.
- useMensagemAcoes.ts, linhas 100–115, só atualiza vote/reported por domain/mensagemAcoes.ts e mostra aviso. O handler examinado não envia feedback à Microsoft.
- A notificação Problema relatado para análise sugere uma análise que esse caminho não executa.
- O estado vazio tem regras de padding em app.css. A origem completa dos espaços dos prints depende de observar a UI.
- Referências recentes do VS Code incluem chatHeader.ts, chatCompositeBar.ts e parts/media/chatCompositeBar.css em src/vs/workbench/contrib/sessions/browser.

## Proposta

1. Botão com texto usa dimensionamento apropriado e mantém uma linha quando houver espaço; em largura menor, definir redução ou menu explícito. Não resolver escondendo ações sem alternativa.
2. Criar/fechar/excluir/reabrir usam as mesmas capacidades e comandos da SPEC de chats.
3. Extrair montagem de abas como componente passivo se necessário. Não criar estado de domínio na faixa visual.
4. Ajustar estado vazio da lista a partir de medidas e capturas reproduzidas, usando os tokens existentes.
5. Auditar espaçamento, alinhamento, foco, tooltip e nomes acessíveis dos controles atingidos.
6. Recomendar ocultar votos/relato até existir finalidade aprovada. Se forem mantidos, informar que são marcações locais e corrigir a mensagem de relato.
7. Preservar campos históricos vote/reported mesmo com os botões ocultos. Não apagar registros ou introduzir transmissão externa.
8. Manter o chassi, o terminal e o Explorer com seus contratos. Não copiar o layout inteiro do VS Code ou antecipar Terminal 2.0.

## Matriz de aceite futura

| Cenário | Resultado esperado |
|---|---|
| Novo chat no cabeçalho | Texto legível, sem empilhamento involuntário e foco visível |
| Larguras pequena e grande | Sem colisões, cortes ou sobreposição de ações |
| Zoom aumentado | Controles continuam identificáveis e alcançáveis |
| Temas claro e escuro | Tokens corretos e contraste verificável |
| Teclado e leitor de tela | Ordem de foco, rótulos e estados corretos |
| Nenhuma sessão | Mensagem vazia alinhada, sem espaços indevidos reproduzidos no print |
| Muitas abas e títulos longos | Acesso aos chats e às ações sem truncamento ambíguo |
| Feedback oculto | Ausência dos controles, dados anteriores preservados |
| Feedback local mantido | Texto honesto e nenhuma transmissão externa acrescentada |

Escolher tamanhos de janela e zoom antes da prova, registrando ambiente, revisão e screenshots. As regras CSS citadas são indícios, não uma comparação visual executada.

## Decisões e reversão

Aprovar finalidade dos controles de feedback e o alcance de fidelidade à referência recente. Alterações visuais devem ser pequenas e reversíveis. Desativar a superfície nova não deve perder visibilidade/histórico de chats ou marcações anteriores. Validar sem afetar o comportamento dos serviços.
