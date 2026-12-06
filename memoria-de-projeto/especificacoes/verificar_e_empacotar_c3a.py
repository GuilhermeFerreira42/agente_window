from pathlib import Path
import hashlib,json,re,subprocess,zipfile,datetime
R=Path('C:/Users/Usuario/Desktop/arena'); P=R/'memoria-de-projeto/especificacoes/C-3a'; REPO=R/'agente_window'
NODE=REPO/'platform/.runtime/node-v26.13.0-win-x64/node.exe'
def read(p):return json.loads(p.read_text(encoding='utf-8-sig'))
def dump(p,v):p.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
def run(args):
 r=subprocess.run([str(x) for x in args],capture_output=True,text=True,encoding='utf-8',errors='replace')
 return {'exit':r.returncode,'stdout':r.stdout.strip(),'stderr':r.stderr.strip()}
checks={}
for name in ['VALIDAR_C3A.mjs','VERIFICAR_PACOTE.mjs']:
 checks[name+'_syntax']=run([NODE,'--check',P/name]);assert checks[name+'_syntax']['exit']==0
checks['sh_syntax']=run(['C:/Program Files/Git/bin/bash.exe','--noprofile','--norc','-n',P/'VALIDAR_C3A.sh']);assert checks['sh_syntax']['exit']==0
cmd="$parseErrors=$null;$parseTokens=$null;[System.Management.Automation.Language.Parser]::ParseFile('"+str(P/'VALIDAR_C3A.ps1')+"',[ref]$parseTokens,[ref]$parseErrors)|Out-Null;if($parseErrors.Count){$parseErrors|Out-String;exit 1}"
checks['powershell_syntax']=run(['pwsh','-NoProfile','-Command',cmd]);assert checks['powershell_syntax']['exit']==0
checks['negative_missing_implementation']=run([NODE,P/'VALIDAR_C3A.mjs','--repo',REPO,'--mode','preflight','--out','C:/Users/Usuario/c3a-preflight-preparacao-20261118'])
assert checks['negative_missing_implementation']['exit']==1 and 'Implementação/testes C-3a ausentes' in checks['negative_missing_implementation']['stderr']
checks['negative_invalid_mode']=run([NODE,P/'VALIDAR_C3A.mjs','--repo',REPO,'--mode','nao-existe','--out','C:/Users/Usuario/c3a-preflight-preparacao-20261118'])
assert checks['negative_invalid_mode']['exit']==1 and 'Uso:' in checks['negative_invalid_mode']['stderr']
checks['negative_output_in_repo']=run([NODE,P/'VALIDAR_C3A.mjs','--repo',REPO,'--mode','preflight','--out',REPO/'c3a-recusado'])
assert checks['negative_output_in_repo']['exit']==1 and 'fora do repositório' in checks['negative_output_in_repo']['stderr']
plan=read(P/'PLANO_DE_VALIDACAO.json')
assert len(plan['requiredCriteria'])==36 and len(set(plan['requiredCriteria']))==36
matrix=(P/'04_MATRIZ_DE_ACEITE.md').read_text(encoding='utf-8')
assert all(re.search(r'\b'+i+r'\b',matrix) for i in plan['requiredCriteria']+plan['requiredJourneys'])
assert len(plan['requiredJourneys'])==10
for name in plan['regressions']:assert (REPO/'platform/apps/workbench-v2'/name).is_file(),name
for f in read(P/'BASE_CODIGO.json')['files']:
 assert hashlib.sha256((REPO/f['path']).read_bytes()).hexdigest()==f['sha256'],f['path']
 assert all(a['lines'] for a in f['anchors'])
broken=[]
for p in P.glob('*.md'):
 for link in re.findall(r'(?<!!)\[[^\]]+\]\(([^\s)]+)\)',p.read_text(encoding='utf-8')):
  if '://' in link or link.startswith('#'):continue
  if not (p.parent/link.split('#')[0]).exists():broken.append((p.name,link))
assert not broken,broken
checks['documentary']={'criteria':36,'journeys':10,'regressionFilesPresent':len(plan['regressions']),'newTestFilesPlanned':len(plan['newTests']),'rootRelativeLinksBroken':broken,'sourceFingerprintsVerified':True}
checks['source_git_status']=run(['git','-C',REPO,'status','--short']);assert checks['source_git_status']['exit']==0 and not checks['source_git_status']['stdout']
head=run(['git','-C',REPO,'rev-parse','HEAD'])['stdout'];assert head==plan['base']
dump(P/'VERIFICACAO_DOCUMENTAL.json',{'date':datetime.datetime.now(datetime.timezone.utc).isoformat(),'status':'pacote conferido; implementação não iniciada','checkedOn':'Windows; bash do Git somente para sintaxe sh, sem execução Debian','futureProductTestsExecuted':False,'base':head,'checks':checks})
files=[]
for f in sorted(P.rglob('*')):
 if f.is_file() and f.name!='MANIFESTO.json':
  raw=f.read_bytes();files.append({'path':f.relative_to(P).as_posix(),'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest()})
dump(P/'MANIFESTO.json',{'version':1,'date':'2026-11-18','base':head,'note':'O próprio manifesto não é auto-hasheado. Conferência de integridade, não assinatura/autenticidade.','files':files})
verifier=run([NODE,P/'VERIFICAR_PACOTE.mjs']);assert verifier['exit']==0,verifier
Z=P.parent/'C-3a_PACOTE_ARENA_2026-11-18.zip'
with zipfile.ZipFile(Z,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
 for f in sorted(P.rglob('*')):
  if f.is_file():z.write(f,'C-3a/'+f.relative_to(P).as_posix())
with zipfile.ZipFile(Z) as z:
 assert z.testzip() is None
 assert len(z.namelist())==len(files)+1
 for f in files:assert hashlib.sha256(z.read('C-3a/'+f['path'])).hexdigest()==f['sha256']
digest=hashlib.sha256(Z.read_bytes()).hexdigest()
(Z.parent/(Z.name+'.sha256')).write_text(digest+'  '+Z.name+'\n',encoding='utf-8')
print(json.dumps({'zip':str(Z),'bytes':Z.stat().st_size,'files':len(files)+1,'sha256':digest,'integrity':verifier['stdout'],'gitHeadUnchanged':head,'productTestsExecuted':False},ensure_ascii=False,indent=2))
