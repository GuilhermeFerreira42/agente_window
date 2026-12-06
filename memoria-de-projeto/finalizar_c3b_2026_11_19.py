from pathlib import Path
import json, re, subprocess, hashlib, zipfile

base=Path('C:/Users/Usuario/Desktop/arena')
repo=base/'agente_window'
mem=base/'memoria-de-projeto'
pkg=mem/'especificacoes/C-3b'
node=repo/'platform/.runtime/node-v26.13.0-win-x64/node.exe'
p=pkg/'VALIDAR_E2E_C3B.mjs'
s=p.read_text(encoding='utf-8')
s=re.sub(r"\.replaceAll\([^\n]*?\)",".split(path.sep).join('/')",s,count=1)
s=re.sub(r"passed\.some\(n=>new RegExp\([^\n]*?\.test\(n\)\)","passed.some(n=>n.split(/[^A-Za-z0-9_-]+/).includes(id))",s,count=1)
s=re.sub(r"JSON\.stringify\(meta,null,2\)\+[^\n]*?\);","JSON.stringify(meta,null,2)+String.fromCharCode(10));",s,count=1)
p.write_text(s,encoding='utf-8')
p=pkg/'VALIDAR_C3B.mjs'
s=p.read_text(encoding='utf-8')
s=re.sub(r"new RegExp\('[^\n]*?\.test\(a\.name\)","a.name.split(/[^A-Za-z0-9_-]+/).includes(id)",s,count=1)
# Critérios novos não podem ser pulados; regressões têm skips legítimos que
# precisam ser identificados e comparados na ampla, sem fingir novo verde.
s=s.replace('current.skipped.length || result.status !== 0',"report.testResults.some(s => plan.newTests.includes(path.relative(app, s.name).split(path.sep).join('/')) && (s.assertionResults ?? []).some(a => a.status !== 'passed')) || result.status !== 0")
p.write_text(s,encoding='utf-8')
p=pkg/'05_VALIDACAO_DEBIAN_WINDOWS.md'
s=p.read_text(encoding='utf-8').replace('nenhum skip no foco','nenhum skip nas suítes novas; skips legítimos das regressões devem ser nominais, declarados e comparados na ampla')
p.write_text(s,encoding='utf-8')
results={}
for name in ['VALIDAR_C3B.mjs','VALIDAR_E2E_C3B.mjs','VERIFICAR_PACOTE.mjs']:
    r=subprocess.run([str(node),'--check',str(pkg/name)],capture_output=True,text=True)
    results[name]={'syntaxExit':r.returncode,'stderr':r.stderr}
    assert r.returncode==0,r.stderr
for name,mode in [('VALIDAR_C3B.mjs','preflight'),('VALIDAR_E2E_C3B.mjs',None)]:
    args=[str(node),str(pkg/name),'--repo',str(repo),'--out',str(base/('c3b-preflight-ausente-'+('foco' if mode else 'e2e')))]
    if mode:args+=['--mode',mode]
    r=subprocess.run(args,capture_output=True,text=True)
    assert r.returncode==1,(r.returncode,r.stdout,r.stderr)
    assert 'ausente' in r.stderr,r.stderr
    results[name]['refusaSemImplementacao']={'exit':r.returncode,'stdout':r.stdout,'stderr':r.stderr}
    assert not Path(args[args.index('--out')+1]).exists()

# Conferência documental: links locais, critérios únicos e caminhos existentes.
broken=[]
for p in pkg.glob('*.md'):
    text=p.read_text(encoding='utf-8')
    for link in re.findall(r'\]\(([^)]+)\)',text):
        if '://' not in link and not (pkg/link.split('#')[0]).exists():broken.append([p.name,link])
assert not broken,broken
plan=json.loads((pkg/'PLANO_DE_VALIDACAO.json').read_text(encoding='utf-8'))
assert len(plan['requiredCriteria'])==32 and len(set(sum(plan['criteriaByFile'].values(),[])))==32
assert len(plan['requiredJourneys'])==12
assert all((repo/'platform/apps/workbench-v2'/p).exists() for p in plan['regressions'])
assert all(not (repo/'platform/apps/workbench-v2'/p).exists() for p in plan['newTests'])
assert not subprocess.check_output(['git','status','--porcelain'],cwd=repo,text=True).strip()
report={'date':'2026-11-19','base':plan['base'],'status':'pacote preparado; implementação C-3b não iniciada','checks':results,'localLinksBroken':broken,'criteria':32,'journeys':12,'sourceUnchanged':True,'implementationTestsExecuted':False,'homologation':False,'linuxRunnerExecution':'não executado neste Windows; wrappers usam mesmo Node runner','powershellSyntax':'verificação separada antes da entrega'}
(pkg/'VERIFICACAO_DOCUMENTAL.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps(report,ensure_ascii=False,indent=2))
