# Pacote complementar Fatias 14/15 — D182, 08/11/2026

Base 6407a25. HEAD 8c156e41773055503b4cf6a25875298fe6c7ac85; tree 87b5cab2192d8d6270eec627ea8e693e6f8d1d6b. Commit local «fix(workbench): implement reference modal and internal navigation», sem push. ZIP SHA256 `18c7cb7480b1f6c3596d5cc24037ae2c1ccb1ccccec3333987c3cd6110c0020b`. SPEC do proprietário consultada integralmente; imagens e HTML são referências. Scripts incidentais do HTML não foram executados. Workspace autorizado existente conferido; nenhum ZIP extra foi necessário.

## Resultado e matriz

Itens executáveis implementados/revalidados com arquitetura e donos existentes. Candidato para inspeção humana, **não homologação da Fatia 15**. Não foi avançado o roadmap. Toda correção abaixo pertence ao commit 8c156e4; referências de código são relativas a platform/apps/workbench-v2/src.

| Requisito | Estado antes (6407a25) | Estado final | Arquivos/correção | Evidência/teste |
|---|---|---|---|---|
| RF-A | Parcial: lateral e três atalhos D181, visual divergente | Atendido/testado no escopo atual; diferenças visuais explícitas | SessionSidebar.tsx, layoutPersistence.ts, sections.ts/PersonalizationIcon.tsx, app.css | navegador-final 1; lateral-final.png; comparacao.html |
| RF-B · Quick Open | Busca já funcional, apresentação inadequada | Atendido e testado: html/.html/*.html, homônimos, teclado, paleta | EditorFileDialog.tsx, editorCommandBridge.tsx, center.css | navegador-final 2–3; quick-open-mesma-resolucao.png |
| RF-B · histórico | Não implementado | Atendido e testado; destino removido ignorado, sem recriar dados | useWorkbenchHistory.ts/test, App.tsx, Titlebar.tsx | navegador-final 8–9/11; gate/suplemento; Browser fluxo5 separado |
| RF-B · pasta | Menu existia, botão ao lado ainda era sessão | Atendido: pasta no campo e seletor de sessões preservado na marca | Titlebar.tsx, WorkspaceSwitcher.tsx | navegador-final; pastas.mjs.log; gate testes E9 |
| RF-C | Parcial: entrada manual existia, negativos não comprovados | Testado no Windows/headless Chromium; Linux/picker nativo não executados | WorkspaceSwitcher.tsx; transporte/validação servidor existentes preservados | pastas.mjs.log: cinco verificações, incluindo relativo/inexistente/arquivo/real/F5/restaurar |
| RF-D | Defeituoso segundo a referência: full-surface em vez de modal | Atendido/testado; oito entradas, três funções reais, demais indisponíveis | PersonalizationsModal.tsx, PersonalizacoesView.tsx, sections.ts, App.tsx/app.css | navegador-final 4–7; foco/rascunho/maximizar; visual.log/medidas-visuais.json |
| RF-E · Explorer | Ordem/Open Editors já implementados D181 | Atendido/testado sem refazer; Outline e Timeline comprovados | ExplorerView.tsx: só mensagem de filtro sem resultado corrigida | d181-navegador 6–7; complementar-final; git/filhos reais e recolher/expandir |
| RF-E · Open Folders | Uma raiz por sessão; não há multi-root | Troca/F5 testados sem raiz fantasma; remover raiz extra não se aplica ao contrato atual | Contrato de workspace existente; core/menus/explorerMenus.ts mantém multi-root fora de escopo | pastas.mjs.log; decisão específica necessária se desejar multi-root |
| RF-E · Search | Parcial: usuário podia reabrir recolhido | Atendido/testado: expandir na reabertura, sem perder consulta | SearchPanel.tsx, App.tsx focusRequest | navegador-final 10; d181-navegador/complementar e fluxo7 |
| RF-F · editor | Ocultar/dirty/splits já corrigidos D179..181 | Atendido e revalidado, F1 preservado | Donos existentes mantidos; useWorkbenchShortcuts.ts restringe W ao editor | editor-regressao 11; teclado 24; fluxos4/5/8/9 e gate 272/0/13 |
| RF-F · Ctrl+W físico | Falha relatada pelo dono no Chrome | Parcial: handler protegido testado; tecla física reservada ao browser não comprovada/corrigível por preventDefault garantido | useWorkbenchShortcuts.ts; fechar por UI/paleta mantido | navegador-final: compositor não fecha código; teclado nativo; documentação oficial VS Code Web |
| RF-G | Parcial: não havia matriz deste pacote | Atendido: matriz, capturas, comparação, placares, painel, commit e recuperação existente | docs/02/03/05/06/07/08/09; operacional | gate-final/suplementar/typecheck/lint, painel offline e restauração SHA256; homologação reservada |

## Validação sem somar repetições

- **285 = 272 aprovados / 0 falhas / 13 ignorados**, 27 arquivos, gate-final.json/log, 392,11s. Treze skips preexistentes mantidos.
- **Suplemento final 38/38**, três arquivos, após ajustes de foco e mensagem de Timeline; não são testes inéditos adicionais ao gate.
- **Typecheck EXIT 0**. ESLint compara todos os fontes alterados com 6407a25: 17 erros herdados idênticos em App, nenhum novo; quatro avisos. Perímetro diferente de D181 (20).
- **89 verificações em 13 roteiros Playwright**, Chromium real no Windows: 16 do pacote (11 navegação/modal/Quick Open/Search + cinco pastas/negativos/F5), 73 de regressão. Resumo com logs finais em regressao/resumo.json. Capturas/responsividade e comparação são provas adicionais, não infladas na contagem de 89.
- **Negativos reais:** caminho relativo/inexistente/arquivo recusados sem trocar workspace; cancelar e não salvar, falha HTTP de gravação com retry e bytes conservados; destinos históricos removidos ignorados; categoria futura sem formulário fictício.

O gate original gate.json/log preserva **267/5/13**: nomes ambíguos de Voltar e seletor de sessões temporariamente removido. Produto corrigido, não testes afrouxados: rótulos contextuais e acesso na marca. Fluxo3 passou de Custom View Grid para o modal explicitamente pedido, sem retirar as verificações de dados/F5. O assert de foco da busca lateral passou a esperar o RAF real. Outline esperou até 20s pelo provedor sob carga; a prova foi reforçada para contar/remover/restaurar filhos reais, e Timeline filtra/remove/restaura eventos da fixture Git. Codificação e logs de execuções anteriores preservados.

## Comparação visual

[Referência × candidato](comparacao.html). Baseline mostra zero modal e zero Voltar. Lateral inicial 280px, sem sobrescrever largura salva. Modal medido 1054×586 em 1351×807; viewport estreita 520×807 continua contida e utilizável. Quick Open capturado na resolução do PNG 04. Referências 01/05 e HTML orientaram hierarquia, contorno 8px, fundo escurecido, navegação e conteúdo; 02/03 orientaram setas/campo/pasta/menu. Fonte SVG existente, branding português, dados/grupos/contagens reais e indisponibilidade de categorias futuras são diferenças declaradas. Os modos Debug/Tasks sem serviço não foram copiados como botões falsos. Não é afirmação de igualdade pixel a pixel ou ±2px da interface inteira.

## Limites e reprodução

Ctrl+W físico pode fechar a aba do Chrome: o evento CDP apenas comprova o handler/contexto do produto. Referência: [VS Code Web — atalhos](https://code.visualstudio.com/docs/remote/vscode-web#keyboard-shortcuts). Fechamento por UI/paleta permanece protegido. Browser embutido conserva seus botões, e o histórico principal tem rótulos próprios. Linux headless e picker nativo não executados nesta rodada; manual absoluto é independente do picker e UI POSIX tem testes, mas isso não equivale a executar Debian. Permissão negada por ACL real não foi simulada em diretório pessoal.

Open Folders multi-root não existe no contrato atual: uma raiz por sessão; troca e F5 foram testados sem listagem fantasma. Categorias futuras indicam indisponibilidade e não têm novos serviços. F5 não persiste rascunhos. Canceled/Delayer do Monaco continua nos logs, sem perda demonstrada. A integral histórica 1469 aprovados/36 falhas/30 ignorados não foi repetida nem declarada verde. E15-d física permanece reservada.

Inspeção do proprietário em 5174: salve antes de recarregar. Roteiro em docs/08: lateral/filtros, modal/categorias/foco, Quick Open html, pasta válida/inválida, histórico principal/Browser, Search/Explorer/Timeline e editor/dirty/splits/preview/F1/Alt+Z. Apenas fixtures de 5199 foram automatizadas. Sem uso de provedor IA, mudança em terminal/core/server/permissões, push ou aceite em nome do dono.

Painel e status atualizados. Recuperação existente verificada com clone/bundle completo, HEAD/tree/fsck e extração/SHA256 do operacional; hashes finais no LEIA-ME externo. Nenhum backup redundante criado.
