from pathlib import Path
import subprocess,json
b=Path(r'C:\Users\Usuario\Desktop\agente_window\arena\arena-operacional\feedback-2026-11-08\revisao-1436');node=r'C:\Users\Usuario\Desktop\agente_window\arena\agente_window\platform\.runtime\node-v26.13.0-win-x64\node.exe'
runs=json.loads((b/'regressao/resumo.json').read_text());(b/'regressao/resumo-anterior.json').write_text(json.dumps(runs,indent=2))
for name in ['atalhos-funcionais.mjs','fluxo4.mjs']:
 p=b/'regressao'/name;(p.parent/(name+'.anterior.log')).write_text((p.parent/(name+'.log')).read_text(encoding='utf-8'),encoding='utf-8');r=subprocess.run([node,str(p)],stdout=subprocess.PIPE,stderr=subprocess.STDOUT,encoding='utf-8',errors='replace');(p.parent/(name+'.log')).write_text(r.stdout,encoding='utf-8');item=dict(name=name,exit=r.returncode,passChecks=sum(x.startswith('PASS ') for x in r.stdout.splitlines()));runs=[item if x['name']==name else x for x in runs];print(item,flush=True);(b/'regressao/resumo.json').write_text(json.dumps(runs,indent=2))
 if r.returncode:print(r.stdout[-1800:],flush=True)
