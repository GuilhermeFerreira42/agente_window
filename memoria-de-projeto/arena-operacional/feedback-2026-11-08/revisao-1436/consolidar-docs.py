from pathlib import Path
repo=Path(r'C:\Users\Usuario\Desktop\agente_window\arena\agente_window');op=repo.parent/'arena-operacional';base=op/'feedback-2026-11-08/revisao-1436'
state='''# Estado vigente — usabilidade familiar ao VS Code, D181 (08/11/2026)

Base 8276ac4; entrega local «fix(workbench): align editor visibility and search workflows», sem push. Substitui somente o estado corrente D180 abaixo. Diretriz do dono: VS Code/Agents Window reconhecível, com nossa arquitetura; significados e transições familiares, sem controles de enfeite. F1 permanece como aprovado.

Implementado e demonstrado em Chromium/Windows, perfil descartável 5199: X oculta toda a coluna e deixa chat ocupar o centro, mantendo abas/modelos/rascunhos; Mostrar editor ou abrir arquivo revela. Barra superior conserva caminho completo no tooltip e abre busca por nome/extensão (inclusive *.html); menu separado para digitar pasta ou procurar pasta. Search abre detalhes por padrão e oferece atualizar/limpar/recolher resultados e abrir uma pesquisa REAL no editor, com consulta independente da lateral. Open Editors deriva do EditorService e fecha a aba verdadeira pelo fluxo dirty. Seções do Explorer admitem arraste e ordem persistente; Outline ordena/recolhe símbolos e Timeline atualiza/filtra. Personalizações tem entrada lateral recolhível, navegação e cartões funcionais para as três seções reais da v1; criação e liga/desliga continuam usando a API real.

Provas: 73 verificações Playwright em 11 roteiros (9 novas, 4 complementares, 11 de editor/grupos e 49 de regressão, incluindo 24 de teclado). Typecheck EXIT 0. ESLint: 20 erros herdados idênticos à base no perímetro atual (17 App, 3 index), nenhum novo; quatro avisos. Gate de 22 arquivos: 236 casos, 221 pass/2 falhas/13 ignorados; um timeout em exclusão da última sessão e falha seguinte no estado vazio. Repetidos juntos isoladamente: 2/2 aprovados, sem alterar timeout/asserts. Logs originais preservados. Evidência consolidada e eventual replay completo do App no relatório operacional, sem somar repetições como testes novos.

Limites: Ctrl+W físico pode encerrar a aba do navegador; eventos enviados pelo Playwright não provam interceptação do Chrome. Use os controles de fechar do editor/paleta quando o navegador reservar a combinação. Seletor nativo de pasta não foi acionado no teste headless; digitação é alternativa disponível. Personalizações não antecipa funcionalidades das Fatias 17+. Layout de grupos horizontais, provedores de linguagem e preview mantêm limites D180. F5 não recupera rascunhos. O aviso nativo Canceled do Monaco continua registrado. Integral histórica (36 falhas/30 ignorados), E15-d física e homologação humana permanecem pendentes; não avançar de fatia.

Próxima ação: inspeção humana em 5174 com arquivos descartáveis; salvar antes de recarregar para carregar o corte atual. Sem automação sobre o perfil pessoal. Relatório: ../arena-operacional/feedback-2026-11-08/revisao-1436/RELATORIO.md; HEAD/tree e recuperação existentes no operacional.

---

'''
sections={
'03 - ESTADO ATUAL.md':state,
'06 - PROXIMAS FASES E DIVIDAS.md':'''# Limites correntes — D181, 08/11/2026

Placeholder visível ao ocultar, lista histórica de Open Editors e pesquisa central demonstrativa foram substituídos pelos fluxos reais descritos no 03. Persistem: limites físicos de teclas do navegador, seleção nativa de pasta ainda sem prova headless, paridade integral da grade/janelas do VS Code, funcionalidades futuras de Personalizações, Canceled nativo do Monaco e o placar integral histórico. Repetição isolada resolveu os dois casos vermelhos de integração sem mudança de timeout; logs preservados, não apagados. F5 conserva somente o salvo. E15-d física/homologação não autorizadas por esta revisão. Não avançar de fatia.

---

''',
'07 - HISTORICO.md':'''# 08/11/2026 — D181, revisão da gravação 14:36 e mockup fornecido

Análise local dos 10min02s e transcrição, sem upload da gravação. Texto incidental não foi tratado como ordem. Ajustados ocultação completa preservando donos, command center com busca de arquivos/menu de pastas, Search Editor real, ações de pesquisa, Open Editors real, reordenação do Explorer, controles de Outline/Timeline e navegação visual de Personalizações v1. Preservado F1 aprovado. SPEC e reforço da experiência VS Code no 05, provas no 09. Commit local «fix(workbench): align editor visibility and search workflows», sem push. Não encerra Fatia 15.

---

''',
'08 - HOMOLOGACAO.md':'''# Inspeção vigente — D181, 08/11/2026

Salve seus rascunhos e recarregue 5174. Com arquivos descartáveis, confira um item de cada vez:

1. X principal oculta toda a coluna; chat ganha largura. Mostrar editor devolve abas e texto; abrir arquivo pelo Explorer também revela.
2. Barra superior mostra caminho (inteiro no tooltip); clique busca por nome ou *.html. Menu separado permite digitar pasta/procurar pasta.
3. Pesquisa lateral distingue conteúdo de nome e abre Replace/incluir/excluir. Atualizar, limpar e recolher/expandir devem agir nos resultados.
4. Abrir pesquisa no editor copia a consulta e produz resultados reais; editar ali não altera consulta lateral. Resultado abre arquivo.
5. Habilite Open Editors pelo menu de cabeçalho; fechar uma linha fecha a aba verdadeira. Dirty exige Salvar/Não Salvar/Cancelar.
6. Arraste seções do Explorer e recarregue para conferir ordem. Outline ordena/recolhe símbolos reais; Timeline atualiza e filtra histórico disponível.
7. Personalizações no rodapé esquerdo recolhe/expande e abre Visão geral/Habilidades/Ferramentas. Navegação mostra uma seção por vez; criar/ligar/desligar permanece real.
8. Confira novamente maximizar, divisões sucessivas, breadcrumbs e preview Markdown. F1 mantém visual aprovado; Alt+Z alterna quebra visual.

Ctrl+W pode ser reservado pelo navegador; fechar pela UI/paleta é o caminho disponível. Pesquisa de arquivo não troca a pasta sem confirmação. F5 não preserva rascunhos. Esta lista é para seu aceite, ainda não é homologação da Fatia 15.

---

''',
'09 - TESTES E AMBIENTE.md':'''# Evidência vigente — D181, 08/11/2026

Diretório externo: ../arena-operacional/feedback-2026-11-08/revisao-1436. Testes no perfil descartável 5199; inspeção pessoal 5174 não automatizada. Runtime oficial fixado Node26.13.0/npm11.20.0, Playwright1.63 Chromium no Windows. Vídeo atual lido localmente em quadros e ASR local, sem transferir mídia. HTML fornecido consultado como referência visual, sem executar seus scripts externos.

- navegador.log/resultado.json: nove verificações de ocultação/rascunho/largura <=4px, revelar pelo Explorer, *.html aninhado, menu de caminhos, ações Search, Open Editors dirty real, arraste+F5 e Personalizações real.
- complementar.log/resultado.json: quatro verificações de Search Editor real/cópia/consulta independente/abrir arquivo, Outline e Timeline. Filtro de Timeline testado; não implica que todo repositório tenha histórico.
- editor-regressao.mjs.log/resultado.json: onze verificações anteriores de largura efetiva, cinco grupos, preservar texto, fechar/reabrir, F5, breadcrumbs, símbolos, caminhos especiais e preview.
- regressao/resumo.json: oito roteiros, 49 verificações, incluindo 24 de teclas. Total atual 73, sem somar repetições nem medições anteriores não repetidas. Ctrl+W automatizado só comprova handler do produto, não a combinação física reservada ao Chrome.
- gate.json/gate-final.log: 236 = 221 aprovados/2 falhas/13 ignorados em 22 arquivos. Timeout na exclusão da última sessão e falha posterior na landing vazia; reteste-integracao.json/log repete ambos juntos: 2 aprovados, sem mudar asserts/timeouts. Os 60 omitidos por -t não são skips novos da suíte. Reteste-timeout é outra repetição do mesmo caso, não teste inédito. Relatório guarda replay completo do App, se concluído, separadamente.
- typecheck-final.log: EXIT 0. lint-final.json compara cada arquivo alterado à base 8276ac4: 20 erros idênticos herdados (App17/index3), zero novo, quatro avisos; não confundir com perímetro D180 de 21.

Falhas de harness preservadas: fluxo4 exigia placeholder visível, substituído pela exigência explícita D181 de invisibilidade; atalhos dependiam de fixture curta alterada por outro roteiro, agora semeada com linha longa, cursor posicionado explicitamente e texto conferido antes de formatar. Corrigida codificação da cópia do roteiro. Não se alterou produto para encobrir essas ocorrências. Canceled/Delayer nativo do Monaco continua em PAGEERRORS. Integral histórica 1469 pass/36 fail/30 skip não repetida. Sem execução de provedor IA, mudança em terminal/fs/server, push, homologação ou E15-d físico.

Comandos pelo launcher platform/scripts/project.ps1 test [22 caminhos no gate-final.log] --maxWorkers=1 --minWorkers=1; typecheck pelo mesmo launcher. AGENTE_WINDOW_TEST_ROOT no operacional feedback/unitarios. Recuperação existente somente é substituída após clone/HEAD/tree/fsck e extração SHA256, com mídias temporárias/perfis excluídos; hashes finais fora do repo.

---

'''}
for name,section in sections.items():
 p=repo/'docs'/name;p.write_text(section+p.read_text(encoding='utf-8-sig'),encoding='utf-8')
p=repo/'docs/02 - VISAO GERAL.md';s=p.read_text(encoding='utf-8-sig');needle='### 1.1 Objetivo final do produto';s=s.replace(needle,'**Reforço do dono (08/11/2026, D181):** experiência reconhecível como VS Code/Agents Window modificado, intuitiva para quem conhece editores semelhantes. Arquitetura própria não justifica mudar o significado de controles ou oferecer interações sem efeito real. Paridade é critério de validação, não afirmação de completude atual.\n\n'+needle);p.write_text(s,encoding='utf-8')
print('Memória canônica atualizada com resultados e limites reais.')
