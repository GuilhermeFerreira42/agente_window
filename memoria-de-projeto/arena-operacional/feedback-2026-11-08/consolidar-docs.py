from pathlib import Path
import json
repo=Path(r'C:\Users\Usuario\Desktop\agente_window\arena\agente_window')
base=repo.parent/'arena-operacional/feedback-2026-11-08'
def prepend(name,text):
 p=repo/'docs'/name;p.write_text(text.strip()+'\n\n---\n\n'+p.read_text(encoding='utf-8'),encoding='utf-8')
def append(name,text):
 p=repo/'docs'/name;p.write_text(p.read_text(encoding='utf-8')+'\n\n'+text.strip()+'\n',encoding='utf-8')
prepend('03 - ESTADO ATUAL.md','''# Estado vigente — correções de uso do editor, D179 (08/11/2026)

Substitui o retrato de atalhos abaixo para o corte atual. Base b3d845b; entrega no commit local «fix(editor): preserve shared views and address Windows feedback». HEAD/tree finais no status operacional e ponto de recuperação existente; sem push. Fatia 15 continua candidata à homologação humana dirigida, com ressalvas, sem encerramento formal.

Corrigidos: grupo vazio fantasma ao fechar; Dividir abre o arquivo atual nos dois painéis; cursores independentes, modelo/undo/dirty compartilhados dentro da sessão; promoção do grupo restante ao fechar o principal; preview Markdown/texto, com botão e Ctrl+Shift+V para Markdown; maximizar revela o editor recolhido; F1 compacto e ajuda de teclas em tabela. Arquivos binários reconhecidos deixam de virar texto editável. O código puro do EditorService recebeu o ajuste pontual especificado em D179, superando somente nesse ponto a afirmação histórica de core intocado; server/fs e terminal permanecem intocados.

**Verificado:** typecheck 0; gate de 19 arquivos: 190 = 177 aprovados / 0 falhas / 13 ignorados preexistentes. Dois roteiros reais novos: 16 verificações; oito roteiros de regressão repetidos: 49 verificações, incluindo 24 de teclado e 25 de fluxos existentes. Total 65 verificações reais aprovadas no corte, sem contar repetições e provas vermelhas. ESLint ampliado: 26 erros herdados comprovadamente iguais à base (17 App, 3 index, 6 teste preexistente), zero novos erros; 9 avisos. A suíte integral não foi repetida: o placar anterior de 36 falhas/30 ignorados permanece histórico e não verde. Canceled nativo do Monaco continua nos logs; não se demonstrou perda de texto.

**Limites e próximo passo:** inspeção humana em 5174, decisão de homologação e E15-d separada. Dois grupos; preview sem execução de HTML e imagens representadas pelo texto alternativo; sem editor de remapeamento de atalhos. F5 restaura vistas/modos e conteúdo salvo, não rascunhos. Provas detalhadas em 09 e ../arena-operacional/feedback-2026-11-08/RELATORIO.md. Instância de teste 5199 só com arquivos descartáveis; não houve automação do perfil pessoal em 5174.''')
prepend('06 - PROXIMAS FASES E DIVIDAS.md','''# Limites vigentes após D179 — 08/11/2026

A divisão vazia e o modal F1 grande foram corrigidos nesta entrega; não permanecem dívida com o comportamento anterior. D179 permite duas vistas do mesmo arquivo, preservando o modelo; o layout segue limitado a dois grupos. A lista de atalhos permite consultar, filtrar e executar; não oferece edição/remapeamento de combinações. Preview Markdown usa o renderizador já instalado, ignora HTML e mostra o texto alternativo de imagens. Não se promete paridade integral com o VS Code.

Mantêm-se as ressalvas de portabilidade, Canceled do Monaco e homologação humana descritas no estado 03. A remoção física E15-d continua dependente de autorização expressa. Nenhuma fase nova foi iniciada.''')
prepend('07 - HISTORICO.md','''# 08/11/2026 — correções de uso do editor (D179)

Entrega local «fix(editor): preserve shared views and address Windows feedback», partindo de b3d845b, sem push. Corrigidos fechamento de grupos, divisão do arquivo atual, preview, maximização, paleta/ajuda e proteção de binários. A SPEC D179 foi registrada antes da implementação; provas vermelhas foram preservadas. O teste de fronteira detectou dependência de renderização entrando diretamente no módulo: corrigida por porta injetada, sem afrouxar a regra. Ajustado somente o assert legado que exigia principal vazio; agora exige promoção do arquivo restante sem perda.

Estado e contagens atuais no 03; comandos e provas no 09. Houve correção de caminho de fixture no replay externo e repetição aprovada. Documentação, painel e recuperação foram consolidados na mesma entrega, sem converter resultado técnico em homologação.''')
prepend('08 - HOMOLOGACAO.md','''# Inspeção dirigida do editor — D179 (08/11/2026)

Ainda depende do seu aceite. Abra um arquivo e divida: o mesmo texto deve aparecer nos dois lados, com cursores independentes. Edite, feche uma cópia e confira o rascunho na outra; ao fechar a última, confira Salvar/Não Salvar/Cancelar. Feche o principal e confira a promoção do painel restante, sem área vazia.

Em Markdown ou texto, use o botão de visualização; no Markdown, Ctrl+Shift+V também abre o preview. Confira edição e preview lado a lado. Recolha o editor e maximize: deve aparecer ampliado. Abra F1 fora do código e compare a paleta compacta; dentro do código permanece a paleta nativa do Monaco. Ctrl+K Ctrl+S mostra a tabela pesquisável. Abra um atalho Windows: deve aparecer aviso de binário, sem edição como texto. Alt+Z continua alternando a quebra visual.

Use arquivos descartáveis para testar. F5 restaura só conteúdo já salvo. As ressalvas de suíte integral e a decisão separada sobre E15-d permanecem; testes técnicos não encerram a Fatia 15.''')
append('05 - DECISOES.md','''### D179 — resultado implementado e limites (08/11/2026)

Duplicação usa capacidade aditiva duplicateToSide; split legado vazio preservado. Modelos continuam na UI do módulo, grupos/dirty no EditorService; renderer Markdown entra por porta opcional do host, sem import do shell pelo módulo ou dependência de IA. Texto e undo são únicos por sessão/URI; estado de vista e apresentação são por grupo. Fechar a última vista dirty continua protegido. Nenhum pacote novo, server/fs ou terminal alterado. A paleta foi ajustada no escopo atual, sem adiar o modal demonstrado; não inclui remapeamento de teclas. Provas e exceções no 09; aceite humano em aberto.''')
append('09 - TESTES E AMBIENTE.md','''## D179 — execução e fechamento das correções do editor (08/11/2026)

Base b3d845b, Windows, runtime oficial Node 26.13.0/npm 11.20.0. Todas as sondas usam Chromium fixado e perfil descartável 5199; 5174 permanece disponível para inspeção humana, sem automação. Artefatos fora do repo: ../arena-operacional/feedback-2026-11-08.

- Antes: baseline-feedback.json reproduz divisão vazia, grupo fantasma, maximizar sem revelar e binário editável. vistas-antes.log registra testes vermelhos do serviço.
- Depois: gate-feedback.json tem 190 testes, 177 aprovados, 0 falhas, 13 ignorados, 19 arquivos. Cobriu os 16 arquivos anteriores mais editorServiceViews, editorService e editorServiceDiff. Sem novos skips. Typecheck-final.log EXIT=0. Depois do import apenas de tipo, fronteira-final.log confirma 7/7 novamente.
- Comando oficial: powershell.exe -NoProfile -ExecutionPolicy Bypass -File platform/scripts/project.ps1 test [os 19 caminhos registrados integralmente em gate-feedback.log] --maxWorkers=1 --minWorkers=1 --reporter=json --outputFile=[feedback]/gate-feedback.json; AGENTE_WINDOW_TEST_ROOT=[feedback]/unitarios. Typecheck via mesmo launcher, ação typecheck.
- smoke.mjs: 10 verificações aprovadas; avancado.mjs: 6. Confirmam bytes em disco, duas vistas/undo, cursores independentes, última vista dirty, promoção do secundário, preview seguro/vivo, F5, isolamento entre sessões, erro de escrita/retry, binário sem POST /fs/write, maximização e F1 com execução real.
- regressao/resumo.json: oito roteiros, 49 verificações aprovadas (24 teclado, 25 fluxos). Alt+Z, multicursor, formatação, F2/F12, clipboard e arquivos; Provedores/Config, Browser, Outline/breadcrumbs, Search/SCM e gravação concorrente. O fluxo7 teve caminho externo incorreto na cópia do roteiro; log preservado, caminho corrigido e três verificações aprovadas no replay. Os roteiros antigos que exigiam divisão vazia não são contados como repetidos; comportamento intencional substituído pelas provas D179.
- gate-antes-porta-render.json preserva a falha FT02 detectada no desenvolvimento. Corrigida com renderer injetado, sem allowlist/skip novo. O assert de centerFrontierApp mudou de principal vazio para promoção e retenção de b.ts, não foi removido.
- lint-final.json: comparação por regra/mensagem com b3d845b comprova 26 erros herdados idênticos: App 17, index 3, teste centerFrontierApp 6. Zero erro novo; 9 avisos no perímetro ampliado. Regra de tipo import do renderer foi corrigida.
- PAGEERRORS preserva Canceled/Delayer/WordHighlighter do Monaco 0.52.2; não suprimido, sem perda demonstrada. A integral histórica 1535/1469/36/30 não foi repetida e não fica verde por inferência. Nenhum teste com chave/provedor real, pacote de produção ou homologação do terminal.

Referência local somente leitura: três arquivos específicos do zip fornecido (quickInput.css, editorGroupView.ts e keybindingsEditor.ts), extraídos fora dos fontes. Nenhum build/import do VS Code. Apresentação usa tokens existentes; Markdown omite HTML executável e imagens remotas. Sem novo gerenciador de abas/modelos. A recuperação existente é atualizada por bundle completo e tar operacional com restauração de prova, sem criar backup paralelo. HEAD/tree/hashes finais no README do ponto existente e status operacional.''')
prepend('ROTEIRO-HOMOLOGACAO-FATIA15.md','''# Complemento de inspeção — D179, 08/11/2026

Use primeiro os cenários atuais do canônico 08: dividir duplica a vista do arquivo, fechar principal promove o painel restante, última vista dirty pede decisão, preview Markdown/texto e maximizar após recolher funcionam. F1 fora do código é compacto, ajuda de teclas é tabela, binário não aceita edição. Este complemento substitui expectativas antigas de divisão vazia. Não é homologação.''')
print('Documentação consolidada nos arquivos existentes.')
