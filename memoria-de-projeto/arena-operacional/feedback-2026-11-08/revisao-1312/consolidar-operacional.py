from pathlib import Path
from datetime import datetime,timezone
import json,subprocess
arena=Path(r'C:\Users\Usuario\Desktop\agente_window\arena');repo=arena/'agente_window';op=arena/'arena-operacional';base=op/'feedback-2026-11-08/revisao-1312'
def git(*args):return subprocess.check_output(['git','-C',str(repo),*args],text=True).strip()
head=git('rev-parse','HEAD');tree=git('rev-parse','HEAD^{tree}');now=datetime.now(timezone.utc).isoformat()
runs=json.loads((base/'regressao/resumo.json').read_text(encoding='utf-8-sig'));assert all(x['exit']==0 for x in runs);assert sum(x['passChecks'] for x in runs)==49
j=json.loads((base/'gate.json').read_text(encoding='utf-8-sig'));assert j['numPassedTests']==183 and j['numFailedTests']==0
assert json.loads((base/'navegador-resultado.json').read_text())['checks']==11
focal=dict(total=196,aprovados=183,reprovados=0,ignorados=13,arquivos=19)
review=dict(data=now,head=head,tree=tree,base='36cba544cb56d3bfb4e2085aac803ccee01097ea',estado='D180: correções verificadas; inspeção e homologação humana pendentes',focal=focal,suplementar={'total':31,'aprovados':31,'reprovados':0,'arquivos':4},typecheck='EXIT 0',verificacoesReais=76,novasVerificacoes=11,duasVistas=16,regressao=49,relatorio='feedback-2026-11-08/revisao-1312/RELATORIO.md',correcoes=['Monaco com largura e altura reais nos layouts normal e maximizado','X principal oculta todo o conjunto sem fechar abas; cinco ciclos comprovados','Divisões sucessivas: quatro cliques geram cinco grupos, com modelo/undo compartilhados','F5 restaura ordem dos grupos e arquivos ativos; fechamento protege último dono dirty','Breadcrumb navegável por pastas/arquivos e símbolos reais de linguagens suportadas','Caminhos com espaços, Unicode, porcentagem e cerquilha preservados na URI interna','Preview Markdown/texto confirmado; F1 preservado como aprovado visualmente'],ressalvas=['Teste anterior de maximização media só o pai: não demonstrava a largura do Monaco','Grade horizontal; sem promessa de toda a grade bidimensional/janelas flutuantes do VS Code','Símbolos dependem de provedor; preview conserva limites anteriores','F5 não persiste rascunhos; Canceled nativo do Monaco registrado','Integral histórica continua com 36 falhas/30 ignorados; não repetida. E15-d física preservada'])
d=json.loads((op/'status.json').read_text(encoding='utf-8-sig'));d['geradoEm']=now;d['revisaoEditorCodex']=review;d['auditoriaCodex']['focalAntesD180']=d['auditoriaCodex']['focal'];d['auditoriaCodex']['focal']=focal;d['auditoriaCodex'].update(head=head,codigoFinal=head,consolidadoEm=now)
d['executor']['sessao']['retomada']='Ler docs/03 e feedback-2026-11-08/revisao-1312/RELATORIO.md. Perfil humano 5174; testes descartáveis 5199.'
d['fatiaAtual'].update(fase='D180: revisão do editor verificada após inspeção; candidato dirigido com ressalvas.',estado='CORREÇÕES VERIFICADAS — AGUARDANDO INSPEÇÃO HUMANA')
d['checkpoint'].update(ultimo=head[:7],head=head,pontoConcluido='D180: host real, grupos sucessivos, breadcrumbs e foco de símbolos. 183/0/13 + suplemento 31/31; typecheck 0; 76 verificações reais.',ultimaValidacao={'focal':focal,'suplementar':review['suplementar'],'verificacoesReais':76},retomada=d['executor']['sessao']['retomada'])
d['gitIntegridade'].update(head=head,tree=tree,worktreeSujo=0,commits=int(git('rev-list','--count','HEAD')),fsck='aprovado',nota='D180: commit local completo e árvore limpa; sem push. Restauração conferida no ponto existente.')
(op/'status.json').write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
report=f'''# Revisão do editor após inspeção — D180, 08/11/2026

HEAD {head}; tree {tree}; base 36cba54. Commit local «fix(editor): size the real surface and support successive groups», sem push. F1 aprovado visualmente pelo dono e preservado. A Fatia 15 continua sem homologação formal.

## Diagnóstico e correção

O print demonstra centro ampliado com Monaco estreito. A gravação atual (2min20s) foi analisada localmente em quadros; a narração fornecida pelo dono orientou os cenários. Texto incidental dos documentos vistos não foi tratado como instrução.

A prova anterior conferia apenas a largura do pai, o que deixou esse defeito passar. baseline.json reproduz: centro 1216px, editor 224,375px, diferença 991,625px. Também reproduz quatro divisões produzindo apenas duas vistas. O X isolado já ocultava no cenário limpo: não se declara reproduzida a ocorrência adicional do dono sem prova. A nova cobertura exige cinco ciclos com cinco vistas e nenhuma visível quando ocultas.

O portal estável ganhou host com dimensão real e preenchimento de largura/altura. O seletor antigo de filho direto não alcançava o editor através do portal. A regressão de Replace All detectou que a primeira correção não definia a altura no modo normal: corrigida explicitamente, sem force em cliques ou truque no teste.

EditorService continua único dono dos grupos, ordem, foco e dirty; não existe serviço paralelo. Cada divisão cria um grupo à direita do foco; modelo e undo são únicos por sessão/arquivo, e cada vista tem cursor/apresentação próprios. Compatibilidade principal/secundário e split legado preservadas. Fechar grupos limpa cache de vistas encerradas, conserva modelos com outro dono e protege a última vista dirty. Ordem/foco são metadados aditivos para F5, sem persistir rascunhos.

Breadcrumb passou a ter botões e picker de pastas/arquivos, raiz/caminho legível e endereço completo no tooltip. Símbolos são obtidos pelo mesmo provedor do Outline. O rastreador agora troca de posse no foco e devolve a posse no dispose, evitando permanecer ligado ao editor fechado. Nenhuma função é inventada para linguagem sem provedor.

O teste de caminho com espaço/Unicode encontrou codificação indevida no adaptador do diálogo. O serviço utiliza URI interna com caminho literal; o adaptador deixou de transformar espaços/acentos/%/# em escapes. Nenhum ajuste no fs/server foi necessário. Preview Markdown/texto foi demonstrado no botão de livro e em edição lado a lado. F1 não foi alterado.

Referências primárias: [Interface do VS Code](https://code.visualstudio.com/docs/editing/getting-started/userinterface), [Navegação e breadcrumbs](https://code.visualstudio.com/docs/editing/editingevolved). A implementação entrega grupos horizontais sucessivos e navegação solicitada; não equivale a toda a grade bidimensional/janelas flutuantes da referência.

## Provas

- gate-final.log / gate.json: **196 = 183 aprovados / 0 falhas / 13 ignorados**, 19 arquivos, 333,15s. Nenhum skip novo. Uma execução mais antiga foi interrompida durante alterações de fontes e não foi contada como sucesso.
- Após a limpeza final do cache de vistas/foco: suplementar.json **31/31** em quatro arquivos (modelResources, editorServiceViews, outlineCandidates, frontier). Inclui um teste adicional. Não somar repetições ao placar do gate.
- typecheck-final.log: **EXIT 0**.
- navegador.mjs / navegador.log: **11 verificações**. Monaco utilizável e dimensionado em normal/maximizado; quatro cliques => cinco grupos; edição/undo sincronizados; cinco ciclos ocultar/reabrir; outro arquivo no grupo focado; F5 com ordem/ativa; fechamento sucessivo sem fantasma; preview vivo; caminho com espaço/Unicode abrindo irmão; símbolo TypeScript real revelado e gravação na linha escolhida.
- smoke-regressao.log **10**, avancado-regressao.log **6**, regressao/resumo.json **49** em oito roteiros (24 teclado + 25 fluxos). **76 verificações reais em 11 roteiros**, sem contar reruns. Incluem Alt+Z sem dirty, clipboard/multicursor/formatação/F2/F12, Replace All, IO concorrente, erro/retry, isolamento de sessões, Search/SCM, Browser, Provedores e Config.
- A cópia do replay funcional ganhou espera pela prontidão do Explorer antes de Ctrl+P. O teste da função passou a aguardar o Save antes da leitura imediata do disco. Logs dos problemas de boot/caminho/altura/breadcrumb/posse preservados. Nenhuma regra de arquitetura foi afrouxada.
- lint-final.json compara o mesmo perímetro com a base: **21 erros idênticos herdados** (17 App, 3 index, 1 teste outlineCandidates), nenhum novo; 10 avisos. O perímetro anterior de 26 erros é diferente e permanece histórico.

## Limites e entrega

A suíte integral histórica 1535/1469/36/30 não foi repetida; não fica verde por inferência. Canceled/Delayer do Monaco nativo continua nos PAGEERRORS, sem supressão e sem perda de texto demonstrada. Símbolos dependem da linguagem/provedor; BAT pode mostrar apenas caminho. Preview omite HTML executável e mostra imagens pelo texto alternativo. F5 só restaura o conteúdo salvo. Dois grupos deixaram de ser limite; não se promete remapeamento de teclas ou a grade completa do VS Code.

Todos os testes de navegador usaram o perfil descartável 5199. O perfil pessoal 5174 não foi automatizado; apenas disponibilidade HTTP foi consultada. Sem chave/provedor real, inferência, build de produção ou homologação de terminal. E15-d física não foi removida. Documentos existentes, painel e ponto de recuperação existente foram atualizados. Restauração por clone/HEAD/tree/fsck e extração/SHA256; hashes finais no README da recuperação.

Para inspecionar, salve rascunhos antes de recarregar a página e use http://127.0.0.1:5174/. O X principal esconde o conjunto mantendo abas; o X interno fecha aquele grupo. Roteiro atual no canônico 08. Screenshots: maximizado-depois.png, cinco-grupos-depois.png, preview-depois.png e breadcrumb-depois.png.
'''
(base/'RELATORIO.md').write_text(report,encoding='utf-8')
p=op/'feedback-2026-11-08/RELATORIO.md';s=p.read_text(encoding='utf-8');p.write_text('> Corte histórico D179. A revisão vigente após inspeção é [D180](revisao-1312/RELATORIO.md); a prova antiga de maximização não demonstrava a largura do Monaco.\n\n'+s,encoding='utf-8')
p=op/'EXECUCAO_AUTONOMA.md';p.write_text(f'# Checkpoint Codex — D180, revisão após inspeção\n\nHEAD {head}; tree {tree}. Gate 183/0/13, suplemento 31/31; typecheck 0; 76 verificações reais. Fonte vigente: feedback-2026-11-08/revisao-1312/RELATORIO.md. F1 preservado; sem push/homologação ou avanço de fatia.\n\n---\n\n'+p.read_text(encoding='utf-8-sig'),encoding='utf-8')
p=op/'dashboard.html';s=p.read_text(encoding='utf-8-sig');marker="  $('#app').innerHTML = `\n";assert marker in s
section='''    ${d.revisaoEditorCodex ? '<section id="sec-revisao-editor"><h2>Revisão do editor — D180 / inspeção manual</h2><p><b>' + esc(d.revisaoEditorCodex.estado) + '</b></p><p>Gate: 183 aprovados / 0 falhas / 13 ignorados. Suplemento final: 31/31. Typecheck: EXIT 0. 76 verificações reais aprovadas em 11 roteiros.</p><ul>' + d.revisaoEditorCodex.correcoes.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul><p>' + d.revisaoEditorCodex.ressalvas.map(esc).join(' · ') + '</p><p><a href="feedback-2026-11-08/revisao-1312/RELATORIO.md">Relatório e provas vigentes</a> · commit ' + esc(d.revisaoEditorCodex.head.slice(0,7)) + '</p></section>' : ''}
'''
s=s.replace(marker,marker+section,1).replace('Correções do editor — D179 / 08-11-2026','Entrega D179 — histórica, substituída pela revisão acima');p.write_text(s,encoding='utf-8')
marker='<script>\nconst $ = (s) => document.querySelector(s);';assert marker in s;j=json.dumps(d,ensure_ascii=False,separators=(',',':')).replace('</script','<\\/script');s=s.replace(marker,'<script type="application/json" id="status-embutido">'+j+'</script>\n<script>window.__DADOS__=JSON.parse(document.getElementById("status-embutido").textContent);</script>\n'+marker,1);(op/'dashboard-offline.html').write_text(s,encoding='utf-8')
print(json.dumps({'head':head,'tree':tree,'commits':d['gitIntegridade']['commits'],'browserChecks':76}))
