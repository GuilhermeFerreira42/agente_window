from pathlib import Path
from datetime import datetime,timezone
import json,subprocess
arena=Path(r'C:\Users\Usuario\Desktop\agente_window\arena');repo=arena/'agente_window';op=arena/'arena-operacional';base=op/'feedback-2026-11-08'
def git(*args):return subprocess.check_output(['git','-C',str(repo),*args],text=True).strip()
head=git('rev-parse','HEAD');tree=git('rev-parse','HEAD^{tree}');now=datetime.now(timezone.utc).isoformat();commits=int(git('rev-list','--count','HEAD'))
gate=json.loads((base/'gate-feedback.json').read_text(encoding='utf-8-sig'));assert gate['success'] and gate['numFailedTests']==0
runs=json.loads((base/'regressao/resumo.json').read_text(encoding='utf-8-sig'));assert all(x['exit']==0 for x in runs);assert sum(x['passChecks'] for x in runs)==49
focal=dict(total=190,aprovados=177,reprovados=0,ignorados=13,arquivos=19)
feedback=dict(data=now,head=head,tree=tree,base='b3d845bcab113f232904ff3771fbd91c5dbda660',estado='Correções verificadas; aguardando inspeção e decisão humana',typecheck='EXIT 0',focal=focal,novasVerificacoes=16,regressao=49,tecladoRepetido=24,fluxosRepetidos=25,verificacoesReais=65,roteiros=runs,relatorio='feedback-2026-11-08/RELATORIO.md',correcoes=['Fechamento sem grupo fantasma; promoção da vista restante','Dividir abre o arquivo atual, modelo e undo compartilhados, cursores independentes','Preview Markdown/texto e Ctrl+Shift+V no Markdown','Maximizar revela o editor recolhido','F1 compacto; ajuda de atalhos em tabela pesquisável','Binários reconhecidos sem edição/regravação como UTF-8'],ressalvas=['Suíte integral anterior: 36 falhas e 30 ignorados; não repetida neste corte','Canceled nativo do Monaco permanece nos logs, sem perda demonstrada','Dois grupos; sem remapeamento de teclas; preview com imagens em texto alternativo','F5 não persiste rascunhos; sem homologação humana nem autorização E15-d'])
d=json.loads((op/'status.json').read_text(encoding='utf-8-sig'));d['geradoEm']=now;d['feedbackCodex']=feedback
d['auditoriaCodex'].setdefault('focalAntesFeedback',d['auditoriaCodex']['focal']);d['auditoriaCodex']['focal']=focal;d['auditoriaCodex']['head']=head;d['auditoriaCodex']['codigoFinal']=head;d['auditoriaCodex']['consolidadoEm']=now;d['auditoriaCodex']['atalhos']['notaHistorica']='33 + 38 pertencem ao corte anterior b3d845b; medições atuais no bloco feedbackCodex'
d['executor']['sessao']['retomada']='Ler docs/03 e feedback-2026-11-08/RELATORIO.md; conferir Git; perfil humano 5174 e teste 5199.'
d['fatiaAtual']['fase']='D179: correções de editor verificadas; candidato à homologação humana dirigida com ressalvas.'
d['checkpoint'].update(ultimo=head[:7],head=head,pontoConcluido='D179: seis problemas tratados. Typecheck 0; 177 aprovados, zero falhas, 13 ignorados; 65 verificações reais. Sem homologação humana.',ultimaValidacao={'focal':focal,'verificacoesReais':65},retomada=d['executor']['sessao']['retomada'])
d['gitIntegridade'].update(head=head,tree=tree,worktreeSujo=0,commits=commits,fsck='aprovado na verificação de recuperação',nota='D179: commit local completo, árvore limpa, sem push. Bundle/restore verificados no ponto existente.')
(op/'status.json').write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
report=f'''# Correções do editor — 08/11/2026, D179

Base b3d845b; HEAD {head}; tree {tree}. Commit local «fix(editor): preserve shared views and address Windows feedback». Sem push. Fatia 15 não homologada nem formalmente encerrada.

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
'''
(base/'RELATORIO.md').write_text(report,encoding='utf-8')
p=op/'EXECUCAO_AUTONOMA.md';p.write_text(f'# Checkpoint Codex — D179, 08/11/2026\n\nHEAD {head}; tree {tree}. Correções verificadas: gate 177/0/13, typecheck 0, 65 verificações reais. Sem push, sem homologação, sem avanço de fatia. Estado/provas: feedback-2026-11-08/RELATORIO.md e status.json.\n\n---\n\n'+p.read_text(encoding='utf-8-sig'),encoding='utf-8')
p=op/'dashboard.html';html=p.read_text(encoding='utf-8-sig')
section='''    ${d.feedbackCodex ? '<section id="sec-feedback-codex"><h2>Correções do editor — D179 / 08-11-2026</h2><p><b>' + esc(d.feedbackCodex.estado) + '</b></p><p>Gate atual: ' + d.feedbackCodex.focal.aprovados + ' aprovados / ' + d.feedbackCodex.focal.reprovados + ' falhas / ' + d.feedbackCodex.focal.ignorados + ' ignorados. Typecheck: ' + esc(d.feedbackCodex.typecheck) + '. ' + d.feedbackCodex.verificacoesReais + ' verificações reais aprovadas (' + d.feedbackCodex.novasVerificacoes + ' novas + ' + d.feedbackCodex.regressao + ' de regressão).</p><ul>' + d.feedbackCodex.correcoes.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul><p>' + d.feedbackCodex.ressalvas.map(esc).join(' · ') + '</p><p><a href="feedback-2026-11-08/RELATORIO.md">Relatório e provas atuais</a> · commit ' + esc(d.feedbackCodex.head.slice(0,7)) + '</p></section>' : ''}
'''
marker="  $('#app').innerHTML = `\n";assert marker in html;html=html.replace(marker,marker+section,1).replace('Atalhos do editor — verificação atual','Atalhos do editor — corte histórico anterior').replace("d.auditoriaCodex.focal.aprovados + ' aprovados / ' + d.auditoriaCodex.focal.reprovados + ' falhas / ' + d.auditoriaCodex.focal.ignorados + ' ignorados.</p><p>' + esc(d.auditoriaCodex.atalhos.limites)","d.auditoriaCodex.atalhos.gate.aprovados + ' aprovados / ' + d.auditoriaCodex.atalhos.gate.reprovados + ' falhas / ' + d.auditoriaCodex.atalhos.gate.ignorados + ' ignorados.</p><p>' + esc(d.auditoriaCodex.atalhos.limites)")
p.write_text(html,encoding='utf-8')
marker="<script>\nconst $ = (s) => document.querySelector(s);";assert marker in html
embedded=json.dumps(d,ensure_ascii=False,separators=(',',':')).replace('</script','<\\/script')
offline=html.replace(marker,'<script type="application/json" id="status-embutido">'+embedded+'</script>\n<script>window.__DADOS__=JSON.parse(document.getElementById("status-embutido").textContent);</script>\n'+marker,1)
(op/'dashboard-offline.html').write_text(offline,encoding='utf-8')
print(json.dumps(dict(head=head,tree=tree,commits=commits,gate=focal,verificacoesReais=65),ensure_ascii=False))
