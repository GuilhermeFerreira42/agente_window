> Corte histórico D179. A revisão vigente após inspeção é [D180](revisao-1312/RELATORIO.md); a prova antiga de maximização não demonstrava a largura do Monaco.

# Correções do editor — 08/11/2026, D179

Base b3d845b; HEAD 36cba544cb56d3bfb4e2085aac803ccee01097ea; tree 83dc6cb865651412573931c0e492493bd581763e. Commit local «fix(editor): preserve shared views and address Windows feedback». Sem push. Fatia 15 não homologada nem formalmente encerrada.

## O que foi verificado e corrigido

O vídeo fornecido foi lido por quadros e transcrição local, confrontados com a imagem da paleta. Texto incidental mostrado em documentos não foi tratado como instrução. Referência VS Code: somente os três arquivos listados em referencia/, do zip expressamente indicado; nenhum build da fonte.

| Trecho aproximado | Problema | Resultado |
|---|---|---|
| 0:21–0:57 | Fechar deixava uma segunda área vazia | Grupo vazio removido; fechar principal promove a vista restante, preservando cursor/texto |
| 0:57–1:14 e demonstração posterior | Divisão vazia | Arquivo atual nos dois lados; um modelo/undo, cursores e apresentação independentes |
| 1:52–2:44 | Botão de visualização ausente/inoperante | Preview Markdown e texto; código e preview simultâneos e atualização durante edição |
| 2:44–3:05 | Maximizar não revelava o conteúdo | Revela e amplia sem perder rascunho |
| 3:05–3:40 + imagem fornecida | Modal F1 e tabela original | Paleta compacta, filtro/setas/Enter/Escape; tabela de atalhos com disponibilidade |
| Quadro 3:10 | Atalho Windows exibido como caracteres binários | Extensões binárias reconhecidas e detecção NUL; sem modelo editável ou escrita por Ctrl+S |

A divisão permanece limitada a dois grupos. A capacidade nova é aditiva; split vazio legado continua disponível. EditorService possui grupos e dirty; UI possui modelos; host injeta o renderer Markdown pela porta pública. Mudança pura de core justificada e previamente especificada em D179/D140. Server/fs, permissões e terminal não foram alterados. Nenhum pacote adicionado.

## Evidências e resultados

- Antes: baseline-feedback.json tem quatro reproduções vermelhas reais; vistas-antes.log conserva unitários vermelhos. Imagens de antes preservadas.
- Depois: gate-feedback.json: **190 = 177 aprovados / 0 falhas / 13 ignorados**, 19 arquivos. Nenhum skip novo. Typecheck-final.log EXIT=0. Fronteira repetida após correção de import apenas de tipo: 7/7.
- smoke.log: 10 verificações aprovadas. avancado.log: 6. Incluem sincronização/undo, cursores, fechamento e promoção, preservação de dirty, IO com bytes reais, falha/retry, F5, isolamento de sessões, preview vivo/seguro, binário sem POST de escrita e maximização.
- regressao/resumo.json: 8 roteiros, **49 verificações** (24 teclado, 25 fluxos existentes). Total atual **65 verificações reais aprovadas**, sem somar repetições. Os 33+38 do relatório anterior são históricos. Roteiros que exigiam divisão vazia foram substituídos por provas D179, não contados como replay atual.
- Alt+Z passou no replay funcional e no replay que confere ausência de dirty/alteração de bytes. Também passaram multicursor, clipboard, formatação, F2/F12, abrir/salvar, busca, mudanças, Browser, Outline/breadcrumbs, Provedores/Config, duas sessões e digitação durante IO.
- lint-final.json compara com a base: 26 erros herdados idênticos (17 App, 3 index, 6 centerFrontierApp). Nenhum erro novo; 9 avisos no perímetro ampliado. Não alegar lint global verde.
- gate-antes-porta-render.json registra FT02 falhando ao importar renderer externo pelo módulo; corrigido injetando a função pelo host. Regra/allowlist mantida. centerFrontierApp passou a exigir promoção e retenção do arquivo, em lugar de uma área principal vazia.
- No replay fluxo7, a cópia do roteiro continha um caminho de fixture antigo. Log vermelho preservado; caminho corrigido e três verificações passaram. Nenhum ajuste de produto foi feito para contornar isso.

## Ressalvas preservadas

A suíte integral não foi repetida. O histórico de 1535 = 1469 aprovados / 36 falhas / 30 ignorados permanece no relatório anterior, com cada caso classificado; não é verde. Canceled/Delayer/WordHighlighter do Monaco 0.52.2 continua registrado nos PAGEERRORS, sem supressão e sem perda de texto demonstrada.

F5 restaura vistas, modos e conteúdo salvo, não rascunhos. Preview ignora HTML e mostra imagens pelo texto alternativo. Tabela não remapeia teclas. Recursos de linguagem/provedores e atalhos reservados pelo navegador mantêm limites anteriores. Não houve chave/provedor real, inferência, pacote de produção, macOS físico ou homologação do terminal. E15-d física não foi removida.

## Entrega para inspeção

Inspeção humana: http://127.0.0.1:5174/. Automação restrita ao perfil descartável 5199. Arquivos pessoais do workspace escolhido pelo dono não foram usados nos testes. Registros canônicos atualizados nos arquivos existentes, sem décimo canônico. Painel operacional e cópia offline exibem este corte. O ponto existente ../recuperacao-2026-11-06 é atualizado com bundle completo e tar, verificado por clone/HEAD/tree/fsck e extração/SHA256; hashes finais no README de recuperação.

Comparações visuais: paleta-depois.png, atalhos-tabela-depois.png, markdown-depois.png, preview-dividido-depois.png, maximizado-depois.png. Roteiro de inspeção no canônico 08 e no roteiro existente. A decisão de homologação continua com o dono.
