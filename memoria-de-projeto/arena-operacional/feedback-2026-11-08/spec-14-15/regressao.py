from pathlib import Path
import subprocess,json
base=Path(r'C:\Users\Usuario\Desktop\agente_window\arena\arena-operacional\feedback-2026-11-08\spec-14-15')
node=r'C:\Users\Usuario\Desktop\agente_window\arena\agente_window\platform\.runtime\node-v26.13.0-win-x64\node.exe'
p=base/'editor-regressao.mjs';s=p.read_text(encoding='utf-8-sig').replace("base+'/navegador-resultado.json'","base+'/editor-regressao-resultado.json'");p.write_text(s,encoding='utf-8')
runs=[]
for p in [base/'d181-navegador.mjs',base/'d181-complementar.mjs',base/'editor-regressao.mjs',*sorted((base/'regressao').glob('*.mjs'))]:
 r=subprocess.run([node,str(p)],stdout=subprocess.PIPE,stderr=subprocess.STDOUT,encoding='utf-8',errors='replace');(p.parent/(p.name+'.log')).write_text(r.stdout,encoding='utf-8');item=dict(name=p.name,exit=r.returncode,passChecks=sum(x.startswith('PASS ') for x in r.stdout.splitlines()));runs.append(item);print(item,flush=True);(base/'regressao/resumo.json').write_text(json.dumps(runs,indent=2),encoding='utf-8')
 if r.returncode: print(r.stdout[-2300:],flush=True)
