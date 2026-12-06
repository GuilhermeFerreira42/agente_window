from pathlib import Path
import subprocess,json
b=Path(r'C:\Users\Usuario\Desktop\agente_window\arena\arena-operacional\feedback-2026-11-08\spec-14-15');node=r'C:\Users\Usuario\Desktop\agente_window\arena\agente_window\platform\.runtime\node-v26.13.0-win-x64\node.exe';runs=json.loads((b/'regressao/resumo.json').read_text(encoding='utf-8'));(b/'regressao/resumo-anterior.json').write_text(json.dumps(runs,indent=2),encoding='utf-8')
for p in [b/'d181-complementar.mjs',b/'regressao/fluxo3.mjs',b/'regressao/fluxo5.mjs',b/'navegador.mjs',b/'pastas.mjs']:
 log=p.parent/(p.name+'.log')
 if log.exists():(p.parent/(p.name+'.anterior.log')).write_bytes(log.read_bytes())
 r=subprocess.run([node,str(p)],stdout=subprocess.PIPE,stderr=subprocess.STDOUT,encoding='utf-8',errors='replace');log.write_text(r.stdout,encoding='utf-8');item=dict(name=p.name,exit=r.returncode,passChecks=sum(x.startswith('PASS ') for x in r.stdout.splitlines()));print(item,flush=True)
 if p.name in [x['name'] for x in runs]:runs=[item if x['name']==p.name else x for x in runs]
 else:runs.append(item)
 (b/'regressao/resumo.json').write_text(json.dumps(runs,indent=2),encoding='utf-8')
 if r.returncode:print(r.stdout[-1500:],flush=True)
