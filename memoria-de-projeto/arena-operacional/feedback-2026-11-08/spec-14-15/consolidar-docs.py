from pathlib import Path
r=Path(r'C:\Users\Usuario\Desktop\agente_window\arena\agente_window');b=r.parent/'arena-operacional/feedback-2026-11-08/spec-14-15'
state='''# Estado vigente — pacote complementar RF-A..G, D182 (08/11/2026)

Base 6407a25; entrega local «fix(workbench): implement reference modal and internal navigation», sem push. Este retrato substitui D181 abaixo. O pacote do proprietário esclareceu referências: mockup/prints para lateral principal e Personalizações; VS Code para command center, Quick Open e Explorer. Não recomeçar a obra nem antecipar o roadmap.

Corrigido e testado: lateral com largura inicial 280px (larguras já escolhidas preservadas), contagem real, Novo, Chats recolhível, filtros recolhíveis e oito categorias com ícones. Categoria futura mostra indisponibilidade explícita; somente as três funções da v1 continuam reais. Personalizações abre em modal central, com fundo escurecido/inert, navegação interna, maximizar/restaurar, Esc/fechar, trap e retorno de foco; chat/abas/rascunhos permanecem montados. Histórico interno Voltar/Avançar inclui sessões/chats, telas/abas válidas e Search/Explorer, conservando drafts e foco e ignorando destinos removidos; não controla o histórico do Browser. O seletor de sessões continua na marca superior esquerda. Pasta substitui o botão de chat junto ao campo central. Quick Open superior compacto encontra html/.html/*.html e homônimos aninhados, setas/Enter/Esc e troca para paleta compatível. Entrada absoluta de pasta reutiliza validação do servidor e mantém workspace anterior em erro. Search reabre expandido mesmo depois de recolher/alternar; filtro Timeline sem correspondência informa ausência de resultados corretamente.

Provas: gate final de 27 arquivos, 285 = 272 aprovados / 0 falhas / 13 ignorados preexistentes; suplemento final de três arquivos 38/38 após ajustes de foco/mensagem, sem somar repetições. Typecheck EXIT 0. ESLint no perímetro: 17 erros herdados idênticos em App, nenhum novo, quatro avisos. Playwright/Chromium no Windows: 89 verificações em 13 roteiros (16 da especificação e 73 de regressão), com negativos reais de caminhos e troca/F5. Capturas comparadas em HTML local; modal conferido em 1351×807 e viewport estreita 520×807. Não é prova de igualdade pixel a pixel.

Limites explícitos: Ctrl+W físico pode ser reservado pelo navegador; evento Playwright comprova somente o handler protegido no editor. Linux headless e seletor gráfico nativo não foram executados nesta rodada; entrada manual não depende do picker e POSIX é coberto pela UI/unitários, não por execução Linux. Há uma raiz de workspace por sessão: não existe Open Folders multi-root/remover raiz extra; troca real foi testada sem listagem fantasma. Dados/grupos/ícones equivalentes/branding diferem do mockup conforme funções reais; categorias futuras não simulam formulários. F5 não preserva rascunhos. Canceled nativo do Monaco, integral histórica 36 falhas/30 ignorados, E15-d física e homologação humana continuam ressalvas.

Próxima ação: inspeção do proprietário em 5174, salvando rascunhos antes de recarregar. Matriz/relatório: ../arena-operacional/feedback-2026-11-08/spec-14-15/RELATORIO.md; comparação: comparacao.html no mesmo diretório. Testes apenas no perfil 5199; nenhuma automação do workspace pessoal. HEAD/tree, painel e recuperação existentes no operacional. Sem avanço de fatia ou homologação atribuída.

---

'''
parts={
'03 - ESTADO ATUAL.md':state,
'06 - PROXIMAS FASES E DIVIDAS.md':'''# Limites correntes — D182, 08/11/2026

As lacunas executáveis do pacote complementar foram corrigidas e verificadas: modal, navegação interna, Quick Open, pasta digitada, lateral e Search expandido. Permanecem limites/decisões: Ctrl+W físico reservado ao navegador; execução Linux headless e picker nativo sem prova nesta rodada; multi-root/Open Folders extras fora do contrato atual de uma raiz; serviços futuros de Personalizações indisponíveis. Igualdade visual pixel a pixel não foi demonstrada. F5 não preserva rascunhos; Canceled do Monaco e a integral histórica não estão resolvidos por este gate. E15-d física/homologação continuam reservadas. Não avançar automaticamente de fatia.

---

''',
'07 - HISTORICO.md':'''# 08/11/2026 — D182, pacote complementar do proprietário

Conferido ZIP de SPEC RF-A..G, cinco PNG e HTML contra HEAD 6407a25. Baseline confirmou ausência de histórico e Personalizações full-surface. Implementados modal comum preservando superfícies, categorias futuras honestamente indisponíveis, histórico interno separado do Browser, Quick Open superior, pasta/menu, lateral compacta e Search reaberto expandido. Corrigida mensagem de filtro Timeline vazio. Testes detectaram nomes ambíguos de Voltar e remoção do seletor de sessões: corrigidos com rótulos contextuais e acesso na marca. Gate final 272/0/13, suplemento 38/38, typecheck 0 e 89 verificações reais. Commit local «fix(workbench): implement reference modal and internal navigation», sem push. Limites no 03/06/09; não encerra Fatia 15.

---

''',
'08 - HOMOLOGACAO.md':'''# Inspeção vigente — D182, pacote RF-A..G (08/11/2026)

Salve seus rascunhos antes de recarregar 5174. Confira um item por vez em arquivos descartáveis:

1. Lateral principal: Sessões/contagem/Novo, Chats, grupos reais e filtros no botão de ajustes; Personalizações recolhe e mostra oito categorias.
2. Clique em Hooks/Agentes/MCP: deve abrir o mesmo modal e informar indisponibilidade. Habilidades e Ferramentas usam dados reais. Troque de categoria sem fechar; maximize/restaure, Tab/Shift+Tab, Esc e X. Chat, abas e texto devem voltar com foco coerente.
3. Digite html, .html ou *.html no Quick Open (clique no caminho ou Ctrl+P); confira homônimos pelos caminhos, setas/Enter/Esc e Ctrl+Shift+P. F1 mantém apresentação aprovada.
4. Pasta ao lado do caminho: digite caminho absoluto do SERVIDOR, válido e inválido. O inválido conserva a pasta anterior; o válido atualiza caminho/Explorer e persiste após F5. Seletor gráfico é adicional.
5. Voltar/Avançar da barra principal navegam entre chats, Configurações e Search/Explorer sem atuar no Browser embutido. Drafts devem permanecer. A marca Agent Sessions abre o seletor de sessões.
6. Search reabre expandido. Reordene cabeçalhos Explorer e confira F5; Open Editors fecha a aba real com proteção dirty. Timeline filtra e informa quando não há correspondências.
7. Repita ocultar/restaurar, maximizar, várias divisões, preview Markdown e Alt+Z. X principal oculta tudo sem apagar rascunho; X da aba fecha. Salvar/Não salvar/Cancelar devem decidir apenas alterações reais.

Ctrl+W físico pode ser reservado ao Chrome; não é homologado pelo evento automatizado. Linux headless e picker nativo continuam sem validação real nesta rodada. O candidato e a comparação visual estão disponíveis, mas o aceite da Fatia 15 é exclusivamente seu; E15-d física permanece separada.

---

''',
'09 - TESTES E AMBIENTE.md':'''# Evidência vigente — D182, pacote RF-A..G (08/11/2026)

Artefatos externos em ../arena-operacional/feedback-2026-11-08/spec-14-15. Fonte base 6407a25, Windows real, Node26.13.0/npm11.20.0 fixados, Chromium/Playwright1.63. Testes em 5199/fixtures próprias; perfil pessoal 5174 apenas disponibilidade HTTP. ZIP de especificação e imagens lidos como requisitos/referências; scripts incidentais do HTML não foram executados nem tratados como ordens. Não é necessário outro ZIP de código: clone autorizado existente foi conferido.

- baseline.mjs: antes do patch, zero modal de Personalizações e zero botão Voltar. Capturas antes-lateral/antes-personalizacoes preservadas.
- gate-final.json/log: 27 arquivos, 285 = 272 aprovados/0 falhas/13 ignorados preexistentes, 392,11s. Gate original preserva 267/5/13: ambiguidade de Voltar e seletor de sessões temporariamente ausente; corrigidos sem mudar os testes para ignorar o defeito.
- suplementar.json/log: história interna, ExplorerView e PersonalizacoesView, 38/38 após ajustes finais de foco e mensagem; não somar como casos inéditos. Focal anterior 47/47; Sidebar primeiro falhou por assert síncrono para foco solicitado via RAF, corrigido para esperar o efeito real sem aumentar timeout.
- regressao/resumo.json: 89 verificações em 13 roteiros; 11 novos de modal/histórico/Quick Open/Search e cinco de caminho/erro/troca/F5; 73 de regressão de editor/Browser/keyboard/Search/Explorer/Personalizações. Logs finais específicos relacionados no resumo, sem somar replays. Monaco confirmado com dimensões reais e grupos sucessivos; bytes/draft/dirty e decisões de fechamento continuam cobertos.
- Outline: filhos reais contam >0, recolhimento remove filhos e expandir restaura; aquecimento do provedor pode exceder 5s sob carga, roteiro espera até 20s. Timeline usa Git real da fixture, filtro remove/restaura eventos e tem mensagem de zero correspondências. Logs anteriores vermelhos preservados.
- typecheck-final.log EXIT 0; lint-final.log/json compara cada fonte alterado com 6407a25: 17 erros idênticos herdados no App, nenhum novo; quatro avisos. Perímetros antigos 20/21 não são comparações equivalentes.
- visual.log/medidas-visuais.json: modal 1054×586 em viewport 1351×807; em 520×807, modal contido e controles utilizáveis. Quick Open capturado na resolução exata do PNG 04. comparacao.html e imagens mostram referência/candidato lado a lado; diferenças de dados, fonte/ícones/branding e modos futuros indisponíveis são declaradas. Não é medição ±2px de toda a interface.

Linux headless não executado. Entrada absoluta/manual é independente do picker Windows e testes UI existentes cobrem POSIX, mas isso não equivale a executar Debian. Picker nativo não acionado no headless. Caminho relativo/inexistente/arquivo recusado sem perder workspace anterior; nenhuma ACL pessoal foi alterada para simular permissão negada. Multi-root não foi adicionado ao contrato de uma raiz por sessão; troca/F5 eliminam listagem anterior. Ctrl+W por CDP só comprova handler/contexto: reserva física pelo browser permanece, como documentado oficialmente em code.visualstudio.com/docs/remote/vscode-web. A integral histórica 1469/36/30 não foi repetida. Canceled nativo do Monaco segue nos logs, sem perda demonstrada. Não houve inferência IA, alteração de terminal/fs/server/permissões, push ou homologação.

Comandos: launcher platform/scripts/project.ps1 test [27 caminhos de gate-final.log] --maxWorkers=1 --minWorkers=1; typecheck pelo mesmo launcher, AGENTE_WINDOW_TEST_ROOT no operacional feedback/unitarios. Recuperação existente atualizada somente após commit, clone/HEAD/tree/fsck e extração/SHA256; hashes finais no LEIA-ME externo. Não criar backup redundante. Matriz completa no relatório operacional; E15-d física permanece reservada.

---

'''}
for name,text in parts.items():
 p=r/'docs'/name;p.write_text(text+p.read_text(encoding='utf-8-sig'),encoding='utf-8')
p=r/'docs/02 - VISAO GERAL.md';s=p.read_text(encoding='utf-8-sig');needle='### 1.1 Objetivo final do produto';s=s.replace(needle,'**Referências visuais esclarecidas (D182, 08/11/2026):** mockup do Agent Window e prints orientam a lateral principal e o modal de Personalizações; VS Code/VS Code Server orientam barra superior, Quick Open e Explorer. Reutilizar donos existentes; categoria futura pode informar indisponibilidade, sem simular serviço ou antecipar roadmap.\n\n'+needle);p.write_text(s,encoding='utf-8')
print('Canônicos atualizados com fatos e limitações D182.')
