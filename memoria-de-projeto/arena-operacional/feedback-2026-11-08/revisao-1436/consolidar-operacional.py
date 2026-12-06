from pathlib import Path
from datetime import datetime,timezone
import subprocess,json
arena=Path(r'C:\Users\Usuario\Desktop\agente_window\arena');repo=arena/'agente_window';op=arena/'arena-operacional';b=op/'feedback-2026-11-08/revisao-1436'
def git(*a):return subprocess.check_output(['git','-C',str(repo),*a],text=True).strip()
head=git('rev-parse','HEAD');tree=git('rev-parse','HEAD^{tree}');now=datetime.now(timezone.utc).isoformat()
g=json.loads((b/'gate.json').read_text(encoding='utf-8-sig'));a=json.loads((b/'app-isolado.json').read_text(encoding='utf-8-sig'));assert a['numFailedTests']==0 and a['numPassedTests']==49 and a['numPendingTests']==13
runs=json.loads((b/'regressao/resumo.json').read_text());assert all(x['exit']==0 for x in runs);assert sum(x['passChecks'] for x in runs)==60
review=dict(data=now,head=head,tree=tree,base='8276ac4',estado='D181: correções verificadas; aguardando inspeção humana',gate=dict(total=236,aprovados=221,reprovados=2,ignorados=13,arquivos=22),replayApp=dict(total=62,aprovados=49,reprovados=0,ignorados=13),typecheck='EXIT 0',verificacoesReais=73,relatorio='feedback-2026-11-08/revisao-1436/RELATORIO.md',ressalvas=['Gate original preservado com timeout e falha posterior; App repetido completo 49 aprovados / 0 falhas / 13 ignorados','Ctrl+W físico pode ser reservado ao navegador','F5 não persiste rascunhos; Canceled nativo Monaco continua','Integral histórica 36 falhas/30 ignorados não repetida; Fatia 15 sem homologação'])
d=json.loads((op/'status.json').read_text(encoding='utf-8-sig'));d['geradoEm']=now;d['revisaoUsabilidadeCodex']=review;d['executor']['sessao']['retomada']='Ler docs/03, D181 e feedback-2026-11-08/revisao-1436/RELATORIO.md. Inspeção humana em 5174; testes em 5199.';d['fatiaAtual'].update(fase='D181: usabilidade de editor, busca, Explorer e Personalizações verificada',estado='AGUARDANDO INSPEÇÃO HUMANA');d['checkpoint'].update(ultimo=head[:7],head=head,pontoConcluido='D181: 73 verificações reais; App repetido completo 49 aprovados / 0 falhas / 13 ignorados; typecheck 0. Gate original e limites preservados.',ultimaValidacao=review,retomada=d['executor']['sessao']['retomada']);d['gitIntegridade'].update(head=head,tree=tree,worktreeSujo=0,commits=int(git('rev-list','--count','HEAD')),fsck='aprovado',nota='Commit local D181; sem push. Recuperação verificada no ponto existente.');(op/'status.json').write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
html=(op/'dashboard.html').read_text(encoding='utf-8-sig');html=html.replace('Revisão do editor — D180 / inspeção manual','Revisão do editor — D180 / histórico').replace('Relatório e provas vigentes','Relatório e provas D180')
marker="  $('#app').innerHTML = `\n"
section='''    <section id="sec-usabilidade-codex"><h2>Usabilidade vigente — D181 / inspeção humana</h2><p>Editor, busca, Explorer e Personalizações: 73 verificações reais aprovadas. Typecheck EXIT 0.</p><p>Gate original: 221 aprovados / 2 falhas / 13 ignorados em 22 arquivos. Replay completo do App: 49 aprovados / 0 falhas / 13 ignorados, zero falha, sem alterar timeout. Não somar repetições como testes novos.</p><p>Ctrl+W pode ser reservado ao navegador. Integral histórica: 36 falhas / 30 ignorados, não repetida. F5 não recupera rascunhos. Não é homologação da Fatia 15.</p><p><a href="feedback-2026-11-08/revisao-1436/RELATORIO.md">Relatório e checklist D181</a></p></section>
'''
assert marker in html;html=html.replace(marker,marker+section,1);(op/'dashboard.html').write_text(html,encoding='utf-8')
start='<script>\nconst $ = (s) => document.querySelector(s);';assert start in html
embedded=json.dumps(d,ensure_ascii=False).replace('</script','<\\/script');offline=html.replace(start,'<script>\nwindow.__DADOS__ = '+embedded+';\nconst $ = (s) => document.querySelector(s);',1)
offline=offline.replace("fetch('status.json')","Promise.resolve({ok:true,json:async()=>__D140_OFFLINE__})")
(op/'dashboard-offline.html').write_text(offline,encoding='utf-8')
report=f'''# Revisão de usabilidade — D181, 08/11/2026

HEAD {head}; tree {tree}; base 8276ac4. Commit «fix(workbench): align editor visibility and search workflows», local, sem push. O objetivo é uma experiência reconhecível como VS Code/Agents Window com arquitetura própria. Não constitui homologação da Fatia 15.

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
''';(b/'RELATORIO.md').write_text(report,encoding='utf-8')
with (op/'EXECUCAO_AUTONOMA.md').open('a',encoding='utf-8') as f:f.write(f'\n## {now} — D181\n\nHEAD {head}; 73 verificações reais, typecheck 0; gate original 221/2/13, App completo repetido 49 aprovados / 0 falhas / 13 ignorados. Commit local, sem push; relatório {review["relatorio"]}. Aguardando inspeção humana.\n')
print(head,tree,'operacional consolidado')
