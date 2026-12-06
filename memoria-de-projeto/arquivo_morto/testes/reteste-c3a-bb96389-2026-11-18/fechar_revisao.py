from pathlib import Path
import json,subprocess,shutil,hashlib,zipfile,datetime
ROOT=Path('C:/Users/Usuario/Desktop/arena');REPO=ROOT/'agente_window';P=Path(__file__).resolve().parent
def read(p):return json.loads(p.read_text(encoding='utf-8-sig'))
def dump(p,x):p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
def git(*args):return subprocess.run(['git','-C',str(REPO),*args],capture_output=True,text=True,check=True).stdout.strip()
head=git('rev-parse','HEAD');assert head.startswith('bb96389');assert not git('status','--short')
(P/'foco').mkdir(exist_ok=True)
for n in ['vitest.json','vitest.log','criterios.json','execucao.json','nominais.json']:shutil.copyfile(Path('C:/Users/Usuario/c3a-bb96389-foco-20261118')/n,P/'foco'/n)
for label,origin in [('template13-original','c3a-bb96389-template13-20261118'),('template13-v2','c3a-bb96389-template13-v2-20261118'),('sondas5-anteriores','c3a-bb96389-sondas-20261118'),('sondas-novas-portaveis','c3a-bb96389-novas-portaveis-20261118')]:
 shutil.copyfile(Path('C:/Users/Usuario')/origin/'sondas.json',P/(label+'.json'))
focus=read(P/'foco/vitest.json');attachments=read(P/'attachments.json');e2e=read(P/'e2e.json');legacy=read(P/'template13-original.json');v2=read(P/'template13-v2.json');old5=read(P/'sondas5-anteriores.json');new=read(P/'sondas-novas.json');portable=read(P/'sondas-novas-portaveis.json')
assert (focus['numPassedTests'],focus['numFailedTests'])==(202,0)
assert (attachments['numPassedTests'],attachments['numFailedTests'])==(81,0)
assert e2e['stats']['expected']==10 and not e2e['stats']['unexpected'] and not e2e['stats']['skipped']
assert (legacy['numPassedTests'],legacy['numFailedTests'])==(10,3)
assert (v2['numPassedTests'],v2['numFailedTests'])==(13,0)
assert (old5['numPassedTests'],old5['numFailedTests'])==(5,0)
assert (new['numPassedTests'],new['numFailedTests'])==(5,3)
assert (portable['numPassedTests'],portable['numFailedTests'])==(5,3)
sources=[]
for name in git('diff','--name-only','554f400..HEAD').splitlines():
 f=REPO/name
 if f.is_file():sources.append({'path':name,'sha256':hashlib.sha256(f.read_bytes()).hexdigest()})
dump(P/'RESULTADO.json',{'date':datetime.datetime.now(datetime.timezone.utc).isoformat(),'head':head,'branch':git('branch','--show-current'),'pull':'fast-forward 554f400 -> bb96389','decision':'ainda nao aprovar para homologacao; dois bloqueios de dados U1/U3 e pendencia de W3/U2','focus':{'passed':202,'failed':0,'skipped':0},'attachments':{'passed':74,'boundaryPassed':7,'combined':81,'failed':0},'e2eComplete':e2e['stats'],'previous5Probes':{'passed':5,'failed':0},'template13Original':{'passed':10,'failed':3},'template13V2':{'passed':13,'failed':0,'productUnchanged':True},'additionalProbes':{'oldS01S05Passed':5,'U1U2U3Failed':3,'portableRunnerRetested':True,'expectations':['isolamento do mesmo uploadId em donos distintos','PUT sob journal de escrita viva na fila existente','retomada apos falha SQL entre materializacao e recibo']},'notRepeated':['full baseline/current','typecheck','build','lint','C1/C2 E2E'],'platform':'Windows','node':'26.13.0','syntheticDataOnly':True,'production5174Operated':False,'reviewerImplementationChanged':False,'reviewerCanonicalChanged':False,'committedOrPushed':False,'sourceFiles':sources})
state='''## Estado vigente — reteste bb96389: gates Windows verdes, dois bloqueios de dados restantes, 18/11/2026

Retorno completo da Arena recebido e lido; pull --ff-only executado 554f400→bb96389 na mesma branch0f2e5de2-agente-window, árvore limpa. Sem correção de implementação/canônico, commit ou push pelo revisor. Parecer em `reteste-c3a-bb96389-2026-11-18/PARECER_BB96389.md`.

Verificação Windows/Node26.13.0: foco202/202; attachments74/74+borda7/7=81/81; E2E C3a completo10/10 sem retry; S01–S05 anteriores5/5. Ampla/tipos/build/lint/C1/C2 não repetidos. Original13 reproduziu10/13: fixture H1b sem workspacePath/worktreePath, H3/H4 rejeições corretas não capturadas. Versão v2 do instrumento externo corrigida sem mudar produto/expectativas e confirmou13/13; template e ZIP históricos preservados.

Sondas novas U1–U3 reproduzidas: U1 mesmo uploadId em dois donos gera mesmo artifactId, upsert mantém ownerA mas locator/hashB, leitura de A retorna BBB; U3 falhaSQL depois de materializar antes do recibo deixa cópia pronta, retry INSERTdup termina com mapa vazio/indisponível; U2 PUT de upload sob escrita ativa com gate na fila continua503 antes de aguardar. A correção GET é tecnicamente válida, mas não demonstra resolver o PUT capturado anteriormente. S03b atual conclui tudo antes do retry, não injeta falha intermediária. Resultado adicional8casos:5 anteriores verdes,3 novas expectativas vermelhas, runner portátil reexecutado com mesmo resultado.

Conclusão: ainda não homologar/merge/C3b, por dois defeitos de dados U1/U3 e pendênciaPUT/W3. Não pede arquitetura/fase/regras adicionais. Próximo passo, se dono autorizar Arena: isolar identidade por owner e impedir upsert alheio; reaproveitar cópia própria já materializada no retry; fechar sincronização PUT sem desligar journal órfão; atualizar relato/gates. ZIP com parecer, fontes de reprodução, instrumentos v2 e mensagem pronto para envio. Só dados sintéticos/perfis externos, servidor5174 não operado, E2E5214 encerrado. Registros abaixo históricos.

'''
entry='''## Retomada — revisão bb96389 concluída, 18/11/2026

Leia `reteste-c3a-bb96389-2026-11-18/PARECER_BB96389.md` e RESULTADO.json. Pull feito, código intacto após pull; foco202/202, anexos+borda81/81,E2E10/10Windows, cinco sondas antigas verdes. Ainda dois bloqueios de dados U1/U3 e PUT/W3 não fechado (U2). Template13v2 corrigido pelo revisor fora do produto:13/13. Semcommit/push/merge/aceite. Pacote/mensagem paraArena disponíveis; detalhes em ESTADO_ATUAL.

'''
for name,prefix in [('ESTADO_ATUAL.md',state),('COMECE_AQUI.md',entry)]:
 p=ROOT/'memoria-de-projeto'/name;t=p.read_text(encoding='utf-8-sig')
 if not t.startswith(prefix.splitlines()[0]):p.write_text(prefix+t,encoding='utf-8')
manifest=[]
for f in sorted(P.rglob('*')):
 if f.is_file() and f.name not in ['MANIFESTO.json','fechar_revisao.py','preparar_e_validar.py','atualizar_instrumentos.py']:
  b=f.read_bytes();manifest.append({'path':f.relative_to(P).as_posix(),'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest()})
dump(P/'MANIFESTO.json',{'head':head,'files':manifest})
Z=P.parent/'RETESTE_C3A_bb96389_2026-11-18.zip'
with zipfile.ZipFile(Z,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
 for f in manifest:z.write(P/f['path'],'reteste-bb96389/'+f['path'])
 z.write(P/'MANIFESTO.json','reteste-bb96389/MANIFESTO.json')
with zipfile.ZipFile(Z) as z:
 assert z.testzip() is None
 for f in manifest:assert hashlib.sha256(z.read('reteste-bb96389/'+f['path'])).hexdigest()==f['sha256']
print(json.dumps({'head':head,'gitClean':True,'zip':str(Z),'bytes':Z.stat().st_size,'files':len(manifest)+1,'sha256':hashlib.sha256(Z.read_bytes()).hexdigest()},ensure_ascii=True,indent=2))
