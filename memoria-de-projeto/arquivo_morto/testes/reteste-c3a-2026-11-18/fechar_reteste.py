from pathlib import Path
import json,subprocess,hashlib,zipfile,datetime
ROOT=Path('C:/Users/Usuario/Desktop/arena'); REPO=ROOT/'agente_window'; P=ROOT/'memoria-de-projeto/arquivo_morto/testes/reteste-c3a-2026-11-18'
def read(p):return json.loads(p.read_text(encoding='utf-8-sig'))
def dump(p,x):p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
def git(*args):return subprocess.run(['git','-C',str(REPO),*args],capture_output=True,text=True,check=True).stdout.strip()
head=git('rev-parse','HEAD');assert head.startswith('554f400');assert not git('status','--short')
foco=read(P/'foco/vitest.json');probes=read(P/'sondas.json');old=read(P/'probes-originais.json');remaining=read(P/'e2e-restantes.json');e05=read(P/'e2e-e05-isolado.json');portable=read(Path('C:/Users/Usuario/c3a-reentrega-portavel-20261118/sondas.json'))
assert (foco['numPassedTests'],foco['numFailedTests'],foco['numTotalTests'])==(177,2,179)
assert (probes['numFailedTests'],probes['numTotalTests'])==(5,5)
assert (portable['numFailedTests'],portable['numTotalTests'])==(5,5)
assert old['numPassedTests']==26 and not old['numFailedTests']
assert remaining['stats']['expected']==5 and not remaining['stats']['unexpected']
assert e05['stats']['expected']==1 and not e05['stats']['unexpected']
collect=[{'file':s['name'],'message':s.get('message')} for s in foco['testResults'] if not s['assertionResults']]
files=[]
for name in git('diff','--name-only','df86f6d..HEAD').splitlines():
 f=REPO/name
 if f.is_file():files.append({'path':name,'sha256':hashlib.sha256(f.read_bytes()).hexdigest()})
dump(P/'RESULTADO.json',{'date':datetime.datetime.now(datetime.timezone.utc).isoformat(),'head':head,'branch':git('branch','--show-current'),'pull':'fast-forward df86f6d -> 554f400; origin/0f2e5de2-agente-window','decision':'ainda reprovada para homologacao','foco':{'collected':179,'passed':177,'failedTests':2,'skipped':0,'uncollectedSuites':collect,'missingCriteria':read(P/'foco/criterios.json')['missing']},'previousProbes':{'passed':19,'boundaryPassed':7,'failed':0},'newProbes':{'normativeExpectationsFailed':5,'portableRunnerRetested':True,'meaning':'falhas reproduzidas, nao testes aprovados do produto'},'browser':{'completeSuite':{'passed':4,'failed':1,'notRun':5,'failure':'E05 upload PUT 503 session_publication_pending'},'E06toE10Separate':remaining['stats'],'E05Isolated':e05['stats'],'complete10of10Proven':False},'environment':{'platform':'Windows','node':'26.13.0','syntheticDataOnly':True,'productionPort5174Operated':False},'notRepeated':['full baseline/current','typecheck','build','lint','C1/C2 E2E'], 'sourceUnchangedAfterPull':True,'committedOrPushed':False,'canonicalDocsChangedByReviewer':False,'sourceFiles':files})
state='''## Estado vigente — reteste da reentrega C-3a 554f400, ainda reprovada, 18/11/2026

Proprietário pediu pull/análise. Pull --ff-only efetuado df86f6d→554f400, mesma branch0f2e5de2-agente-window, árvore limpa. Sem correção, commit/push ou canônico alterado pelo revisor. Parecer em `reteste-c3a-2026-11-18/PARECER_REENTREGA_C3A.md`.

Avanço confirmado Windows/Node26.13.0:19 regressões do parecer +7 testes de borda HTTP verdes. Foco original:177 aprovados/2 falhos/0 pulados,179 coletados; store.test.ts não coleta20 testes por URL de drive Windows convertida incorretamente. T27/T28 falham por esperar destino XDG na Lixeira nativa Windows; T32 passou. E2E completo:4 passam,E05 falha comPUT503 session_publication_pending,5 não rodam por série. E06–E10 executados depois passam5/5; E05 isolada passa1/1. Não afirmar bateria10/10 única verde nem causa do503 resolvida. Ampla/tipos/build/lint/C1/C2 não repetidos.

Cinco sondas novas reproduzidas: S01 arquivos de mesmo nome/tamanho com bytes distintos recebem mesmo artifactId e o segundo download devolve primeiro; S02 limpeza de um chat deixa blob órfão e apaga tentativas do vizinho; S03 confirm simultâneo do mesmo plano cria2 cópias; S04 origem tombstoned entreprepare/confirm ainda fornecebytes; S05 doisPUTs entramjuntos, perdedorEEXIST remove stage do vencedor, ambos falham. Script/template portátil reexecutado com mesmas5 reproduções. Evidências/logs/trace/JSON/observações e mensagem paraArena no diretório do reteste, ZIP externo.

Recomendação: corrigir esses fluxos existentes, sem arquitetura nova/regras de segurança extras, completar gatesWindows e investigar intermitência antes de homologar/merge/C3b. Originais/datareais não foram alvo; apenasfixtures sintéticas, algumas movidas à LixeiraWindows pelos testes da Arena que não desviam pastaTrash nesse SO. Servidor5174 não operado; servidoresE2E próprios na5214 encerrados. Registros abaixo históricos.

'''
entry='''## Retomada — reentrega C-3a 554f400 revisada, 18/11/2026

Leia `reteste-c3a-2026-11-18/PARECER_REENTREGA_C3A.md` e RESULTADO.json. Pull executado, código intacto após pull, semcommit/push.19 regressões+7bordas verdes; focoWindows177pass/2fail+storesemcoleta;5 novasreproduções de dados/concorrrência. E2E completafalhou E05, depoisparciais passaram; não tratar como10/10 único. Próximaação é corrigir mesmaC3a se donoautorizar, semC3b/merge/aceite automático. ZIPe mensagem paraArena no materialexterno; detalhesem ESTADO_ATUAL.

'''
for name,prefix in [('ESTADO_ATUAL.md',state),('COMECE_AQUI.md',entry)]:
 p=ROOT/'memoria-de-projeto'/name;text=p.read_text(encoding='utf-8-sig')
 if not text.startswith(prefix.splitlines()[0]):p.write_text(prefix+text,encoding='utf-8')
manifest=[]
for f in sorted(P.rglob('*')):
 if f.is_file() and f.name not in ['MANIFESTO.json','fechar_reteste.py','validar_adicional.py']:
  raw=f.read_bytes();manifest.append({'path':f.relative_to(P).as_posix(),'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest()})
dump(P/'MANIFESTO.json',{'head':head,'files':manifest})
Z=P.parent/'RETESTE_C3A_554f400_2026-11-18.zip'
with zipfile.ZipFile(Z,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
 for f in manifest:z.write(P/f['path'],'reteste-c3a/'+f['path'])
 z.write(P/'MANIFESTO.json','reteste-c3a/MANIFESTO.json')
with zipfile.ZipFile(Z) as z:
 assert z.testzip() is None
 for f in manifest:assert hashlib.sha256(z.read('reteste-c3a/'+f['path'])).hexdigest()==f['sha256']
print(json.dumps({'head':head,'gitClean':True,'zip':str(Z),'bytes':Z.stat().st_size,'files':len(manifest)+1,'sha256':hashlib.sha256(Z.read_bytes()).hexdigest()},ensure_ascii=True,indent=2))
