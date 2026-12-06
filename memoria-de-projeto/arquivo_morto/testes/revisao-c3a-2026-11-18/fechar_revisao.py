from pathlib import Path
import json,subprocess,hashlib,zipfile,datetime
ROOT=Path('C:/Users/Usuario/Desktop/arena'); REPO=ROOT/'agente_window'; P=ROOT/'memoria-de-projeto/arquivo_morto/testes/revisao-c3a-2026-11-18'
def read(p):return json.loads(p.read_text(encoding='utf-8-sig'))
def dump(p,x):p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
def git(*argv):return subprocess.run(['git','-C',str(REPO),*argv],capture_output=True,text=True,check=True).stdout.strip()
head=git('rev-parse','HEAD');assert head.startswith('df86f6d')
assert not git('status','--short'),'Árvore mudou durante revisão; interromper fechamento.'
foco=read(P/'foco/vitest.json'); probes=read(P/'sondas.json'); portable=read(Path('C:/Users/Usuario/c3a-sondas-portaveis-20261118/sondas.json'))
assert (foco['numTotalTests'],foco['numPassedTests'],foco['numFailedTests'])==(194,189,5)
assert (probes['numTotalTests'],probes['numFailedTests'])==(13,13)
assert (portable['numTotalTests'],portable['numFailedTests'])==(13,13)
def failures(report):return [{'name':a['fullName'],'message':a.get('failureMessages',[''])[0].splitlines()[0]} for s in report['testResults'] for a in s['assertionResults'] if a['status']=='failed']
files=[]
for name in git('diff','--name-only','3a78ca0..HEAD').splitlines():
 f=REPO/name
 if f.is_file():files.append({'path':name,'sha256':hashlib.sha256(f.read_bytes()).hexdigest()})
dump(P/'RESULTADO.json',{'date':datetime.datetime.now(datetime.timezone.utc).isoformat(),'head':head,'branch':git('branch','--show-current'),'base':'3a78ca0500236752393ab822c72b03017b6cef11','decision':'reprovada para homologacao; corrigir antes de C-3b/merge','foco':{'total':194,'passed':189,'failed':5,'skipped':0,'failures':failures(foco)},'externalProbes':{'total':13,'failedExpectations':13,'meaning':'vermelho reproduz incompatibilidade com a SPEC, nao teste corrigido','failures':failures(probes)},'portableProbeRunnerRetested':True,'testedPlatform':'win32','node':'26.13.0','broadBaselineComparisonRun':False,'e2eRun':False,'buildTypecheckLintRepeated':False,'implementationChanged':False,'canonicalDocsChanged':False,'committedOrPushed':False,'sourceFiles':files})
state='''## Estado vigente — revisão C-3a reprovada, 18/11/2026

Proprietário trouxe pull da Arena, HEAD df86f6d na branch 0f2e5de2-agente-window (base3a78ca0), para análise independente. Parecer externo em `revisao-c3a-2026-11-18/PARECER_C3A.md`: REPROVADA para homologação, 11 grupos B01–B11; não avançar para C-3b/merge. Implementação/canônicos preservados, árvore limpa, sem commit/push.

Executado foco original no Windows/Node26.13.0/perfil isolado:194 coletados,189 aprovados,5 falhas (T14–T17: filhos Vitest sem mínimo compatível; T32: fixture SQLite aberta ao remover no Windows). Treze sondas externas reproduziram incompatibilidades: Chat aceitando raiz livre/chat inexistente; recovery lendo path externo e excedendo tamanho admitido; falso sucesso de limpeza com falha; hash de stage/final divergente aceito; replay com metadata diferente; upload em voo publicando após tombstone; download de referência alterada; ready sem ledger após falha SQL; junction pai escapando; retry parcial da landing quebrado; concorrência3 com limite2. Dados reais/provedores/servidor5174 não utilizados. Ampla/E2E/tipos/build/lint não repetidos; números Debian da Arena não confirmados aqui.

Evidências: `RESULTADO.json`, `OBSERVACOES.json`, `foco/`, `sondas.json`, template/runner de sondas portável (reexecutado Windows com as mesmas13 reproduções), mensagem para Arena. ZIP de revisão externo reúne material. Código usa rm permanente para final privado em vez de Lixeira; cópia/recuperação R13 não equivale à retomada de upload entregue; testes nomeados não provam todos cenários da SPEC. Documento extra docs/ENTREGA_C3A_ANEXOS.md viola regra dos9 e canônicos continuam desatualizados: correções documentais devem acompanhar reentrega autorizada, sem homologação automática.

Próxima ação: dono encaminhar parecer e autorizar correções na mesma C-3a; Arena corrigir autonomamente os bloqueios, manter regressões substantivas e provar gates/Windows antes da homologação. Análise não autoriza Codex implementar nem modifica aceites anteriores. Registros abaixo históricos.

'''
entry='''## Retomada — C-3a analisada e reprovada em df86f6d, 18/11/2026

Leia `revisao-c3a-2026-11-18/PARECER_C3A.md` e `RESULTADO.json` antes de continuar. Foco Windows189/5/0 de194;13 sondas externas reproduziram bloqueios. Código/canônicos intactos, sem commit/push. Há mensagem pronta e runner de sondas portátil para Arena corrigir a mesma C-3a; não homologar/mergar/iniciar C-3b antes de reentrega validada. Detalhes no estado vigente de ESTADO_ATUAL.

'''
for name,prefix in [('ESTADO_ATUAL.md',state),('COMECE_AQUI.md',entry)]:
 p=ROOT/'memoria-de-projeto'/name;s=p.read_text(encoding='utf-8-sig')
 if not s.startswith(prefix.splitlines()[0]):p.write_text(prefix+s,encoding='utf-8')
manifest=[]
for f in sorted(P.rglob('*')):
 if f.is_file() and f.name not in ['MANIFESTO.json','fechar_revisao.py']:
  b=f.read_bytes();manifest.append({'path':f.relative_to(P).as_posix(),'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest()})
dump(P/'MANIFESTO.json',{'head':head,'files':manifest})
zfile=P.parent/'REVISAO_C3A_2026-11-18.zip'
with zipfile.ZipFile(zfile,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
 for f in manifest:z.write(P/f['path'],'revisao-c3a/'+f['path'])
 z.write(P/'MANIFESTO.json','revisao-c3a/MANIFESTO.json')
with zipfile.ZipFile(zfile) as z:
 assert z.testzip() is None
 for f in manifest:assert hashlib.sha256(z.read('revisao-c3a/'+f['path'])).hexdigest()==f['sha256']
print(json.dumps({'head':head,'gitClean':True,'foco':'189/5/0','probes':'13 reproducoes','zip':str(zfile),'zipBytes':zfile.stat().st_size,'zipSha256':hashlib.sha256(zfile.read_bytes()).hexdigest()},ensure_ascii=True,indent=2))
