from pathlib import Path
import json,subprocess,shutil,hashlib,zipfile,datetime
ROOT=Path('C:/Users/Usuario/Desktop/arena');REPO=ROOT/'agente_window';P=Path(__file__).resolve().parent
def read(p):return json.loads(p.read_text(encoding='utf-8-sig'))
def dump(p,x):p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
def git(*args):return subprocess.run(['git','-C',str(REPO),*args],capture_output=True,text=True,check=True).stdout.strip()
head=git('rev-parse','HEAD');assert head.startswith('b5cb48d');assert not git('status','--short')
(P/'foco').mkdir(exist_ok=True)
for n in ['vitest.json','vitest.log','criterios.json','execucao.json','nominais.json']:shutil.copyfile(Path('C:/Users/Usuario/c3a-b5cb48d-foco-20261119')/n,P/'foco'/n)
for label,origin in [('sondas8-anteriores','c3a-b5cb48d-u123-20261119'),('template13-v2','c3a-b5cb48d-13v2-20261119'),('sondas-portaveis','c3a-b5cb48d-u4-portavel-20261119')]:
 shutil.copyfile(Path('C:/Users/Usuario')/origin/'sondas.json',P/(label+'.json'))
f=read(P/'foco/vitest.json');a=read(P/'attachments.json');e=read(P/'e2e.json');s=read(P/'sondas.json');v=read(P/'template13-v2.json');old=read(P/'sondas8-anteriores.json');portable=read(P/'sondas-portaveis.json')
assert (f['numPassedTests'],f['numFailedTests'])==(204,0)
assert (a['numPassedTests'],a['numFailedTests'])==(85,0)
assert e['stats']['expected']==10 and not e['stats']['unexpected'] and not e['stats']['skipped']
assert (s['numPassedTests'],s['numFailedTests'])==(8,1)
assert (portable['numPassedTests'],portable['numFailedTests'])==(8,1)
assert v['numPassedTests']==13 and not v['numFailedTests']
assert old['numPassedTests']==8 and not old['numFailedTests']
sources=[]
for name in git('diff','--name-only','bb96389..HEAD').splitlines():
 p=REPO/name
 if p.is_file():sources.append({'path':name,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()})
dump(P/'RESULTADO.json',{'date':datetime.datetime.now(datetime.timezone.utc).isoformat(),'head':head,'branch':git('branch','--show-current'),'pullExecutedByReviewer':False,'userHadAlreadyPulled':True,'decision':'correcoes anteriores verificadas; resta bloqueio U4 antes de homologar','focus':{'passed':204,'failed':0,'skipped':0},'attachments':{'passed':78,'boundaryPassed':7,'combinedPassed':85},'e2eComplete':e['stats'],'previousS01S05U1U2U3':{'passed':8,'failed':0},'template13V2':{'passed':13,'failed':0},'additionalU4':{'failed':1,'portableRunnerVerified':True,'result':'falha no registro inicial da identidade foi ignorada; retry gerou segundo newId e duplicou arquivo'},'notRepeated':['full baseline/current','typecheck','build','lint','C1/C2 E2E'],'platform':'Windows','node':'26.13.0','syntheticDataOnly':True,'productionPort5174Operated':False,'reviewerProductChanged':False,'reviewerCanonicalChanged':False,'committedOrPushed':False,'sourceFiles':sources})
state='''## Estado vigente — b5cb48d validado no Windows, resta U4, 19/11/2026

Usuário já havia feito pull; HEADb5cb48d confirmado, mesma branch, árvore limpa. Retorno da Arena lido integralmente. Sem alteração de implementação/canônicos oucommit/push pelo revisor. Parecer em `reteste-c3a-b5cb48d-2026-11-19/PARECER_B5CB48D.md`.

Windows/Node26.13.0: foco204/204, anexos78/78+borda7/7=85/85, E2E C3a completo10/10 semretry, S01–S05+U1/U2/U3 oito/oito, template13v2 treze/treze. Ampla/tipos/build/lint/C1/C2 não repetidos. U1/U2/U3 anteriores e política de espera da escrita ativa passaram; pendência órfã continua recusada.

Único bloqueio encontrado neste recorte: U4, a checagem inicial de gravarProgresso(newId) é ignorada (recuperacao.ts155/477–482). Com erroSQL nessa gravação antes de copiar, plano fica preparado com mapaNULL, mas cópia é materializada/recibo devolvido; após retirar falha e reabrirSQLite retry sorteia novoID e cria segunda cópia. Prova determinística9casos:8 anteriores verdes/1U4vermelho, instrumento portátil reexecutado. Correção sugerida é localizada: não iniciar materialização sem identidade duravelmente associada; manter adoção pós-materialização que já passou emU3. Sem novas filas/tabelas/arquitetura.

Recomendação: corrigir sóU4, validar fronteiras antes/depois de copiar e gatesafetados antes de homologar/merge/C3b. Manterespera na fila para operação ativa é tecnicamente coerente; não há decisão adicional obrigatória para voltar à falha503. Perfil/dados sintéticos, servidor5174 não operado; E2E5214 encerrado. Pacote externo, evidências e mensagem paraArena disponíveis. Registros abaixo históricos.

'''
entry='''## Retomada — b5cb48d: gatesWindows verdes, falta U4, 19/11/2026

Leia `reteste-c3a-b5cb48d-2026-11-19/PARECER_B5CB48D.md` e RESULTADO.json. Foco204/204, anexos+borda85/85,E2E10/10, oito sondas anteriores e13v2 verdes. U4 reproduz duplicação no retry quando falha o registro inicial de newId antes de copiar. Correção localizada pendente; semcommit/push/aceite/códigoalterado pelo revisor. ZIP/mensagem paraArena no materialexterno; detalhes em ESTADO_ATUAL.

'''
for name,prefix in [('ESTADO_ATUAL.md',state),('COMECE_AQUI.md',entry)]:
 p=ROOT/'memoria-de-projeto'/name;t=p.read_text(encoding='utf-8-sig')
 if not t.startswith(prefix.splitlines()[0]):p.write_text(prefix+t,encoding='utf-8')
manifest=[]
for p in sorted(P.rglob('*')):
 if p.is_file() and p.name not in ['MANIFESTO.json','fechar_revisao.py','validar.py']:
  b=p.read_bytes();manifest.append({'path':p.relative_to(P).as_posix(),'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest()})
dump(P/'MANIFESTO.json',{'head':head,'files':manifest})
Z=P.parent/'RETESTE_C3A_b5cb48d_2026-11-19.zip'
with zipfile.ZipFile(Z,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
 for item in manifest:z.write(P/item['path'],'reteste-b5cb48d/'+item['path'])
 z.write(P/'MANIFESTO.json','reteste-b5cb48d/MANIFESTO.json')
with zipfile.ZipFile(Z) as z:
 assert z.testzip() is None
 for item in manifest:assert hashlib.sha256(z.read('reteste-b5cb48d/'+item['path'])).hexdigest()==item['sha256']
print(json.dumps({'head':head,'gitClean':True,'zip':str(Z),'bytes':Z.stat().st_size,'files':len(manifest)+1,'sha256':hashlib.sha256(Z.read_bytes()).hexdigest()},ensure_ascii=True,indent=2))
