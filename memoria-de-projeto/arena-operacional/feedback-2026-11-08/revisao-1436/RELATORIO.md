# Revisão de usabilidade — D181, 08/11/2026

HEAD 6407a2555c1f733ca0d22bd5fb53c1adbeb77270; tree c0a46ad45c4fb948b71063f922576650ee55001e; base 8276ac4. Commit «fix(workbench): align editor visibility and search workflows», local, sem push. O objetivo é uma experiência reconhecível como VS Code/Agents Window com arquitetura própria. Não constitui homologação da Fatia 15.

A gravação de 10min02s foi examinada em quadros e transcrição local. Mockup HTML indicado consultado sem executar scripts externos. F1 preservado conforme aprovação visual do dono.

## Mudou e foi verificado

1. X principal retira toda a coluna; chat ocupa centro (diferença de largura <=4px). Restaurar ou selecionar arquivo recupera o rascunho.
2. Command center pesquisa arquivos por nome/extensão, incluindo *.html e arquivos aninhados; caminho completo no tooltip e menu separado para pasta digitada/seletor nativo. Não foi acionado o picker do SO no headless.
3. Search lateral abre campos por padrão e controles reais de atualizar/limpar/recolher/expandir. Pesquisa por conteúdo permanece distinta da busca por nome.
4. Abrir pesquisa no editor usa SearchService/SearchPanel reais, copia consulta, mantém consulta independente e abre arquivo pelo resultado. Sem resultados demonstrativos ou FS paralelo.
5. Open Editors deriva de EditorService, segue a sessão/grupos e fecha a aba real pelo fluxo protegido. Browser/abas nativas continuam pertencendo ao hook original quando ocultas.
6. Seções Explorer reordenáveis por arraste e teclado; persistência após F5 comprovada. Outline ordena/recolhe símbolos reais; Timeline atualiza/filtra o provedor existente.
7. Personalizações tem entrada recolhível, navegação, cartões funcionais e uma seção por vez. Mantém somente as três seções funcionais da v1, com criação e liga/desliga reais; não antecipa Fatias 17+.
8. Repetidos maximização com largura Monaco real, grupos sucessivos, preservação de rascunhos, fechamento, breadcrumbs, símbolos, preview Markdown e atalhos incluindo Alt+Z.

## Provas e falhas preservadas

- 73 verificações reais em 11 roteiros: navegador 9, complementar 4, editor-regressao 11 e regressao/resumo 49. Sem somar reruns.
- Gate de 22 arquivos: 236 = 221 pass/2 fail/13 skip. Timeout na exclusão da última sessão e falha posterior na landing. Ambos repetidos juntos: 2/2. App completo repetido sem outra bateria: **49 aprovados / 0 falhas / 13 ignorados**, sem alterar timeout ou asserts. O gate original não foi reescrito como verde; as outras 174 aprovações distintas permanecem no gate. São 223 casos distintos aprovados ao considerar o replay, e 13 skips preexistentes.
- Primeira rodada anterior: 222/1/13; teste de Personalizações buscava botão de ferramenta na seção oculta, atualizado para navegar à seção real.
- typecheck-final.log EXIT 0. lint-final.json: 20 erros idênticos à base (App17/index3), zero novo, quatro avisos no perímetro atual.
- Logs de harness vermelhos preservados. Fixture de Alt+Z ganhou linha longa independente; cursor de duplicação é posicionado explicitamente; conteúdo é conferido antes de formatar; corrigida codificação da cópia do roteiro. Fluxo4 passou a exigir invisibilidade do placeholder, conforme pedido D181.

## Limites e inspeção humana

Ctrl+W enviado por Playwright comprova handler protegido, mas não interceptação da tecla física que Chrome pode reservar. Referência oficial: [VS Code Web](https://code.visualstudio.com/docs/remote/vscode-web). Fechar pela UI/paleta permanece disponível. A integral histórica 1469/36/30 não foi repetida; não é selo global verde. Canceled/Delayer nativo do Monaco continua nos logs, sem perda demonstrada. F5 não persiste rascunhos. Divisões são horizontais; símbolos dependem de provedor; preview conserva limites anteriores. E15-d física permanece pendente.

Checklist humano em docs/08: ocultar/restaurar; buscar *.html; menu de pastas; conteúdo e Search Editor; Open Editors dirty; reordenar Explorer; Outline/Timeline; Personalizações; maximizar/dividir/preview/F1/Alt+Z. Salve antes de recarregar 5174. Somente fixtures de 5199 foram automatizadas.

Recuperação no ponto existente: bundle completo restaurado em clone, HEAD/tree/fsck; operacional extraído e comparado por SHA256. Hashes finais no LEIA-ME externo. Sem cópia de credenciais, perfis pessoais ou mídias temporárias.
