"""Runner externo de revisão. Usa fonte real do repo; não a altera.
As sondas devem reprovar antes da correção e aprovar depois.
"""
from pathlib import Path
import argparse, json, os, re, subprocess, sys

p=argparse.ArgumentParser()
p.add_argument('--repo',required=True)
p.add_argument('--node',required=True)
p.add_argument('--out',required=True,help='Diretório NOVO, absoluto, externo ao checkout e sem segmentos ignorados pelo watcher')
a=p.parse_args()
repo=Path(a.repo).resolve(); target=Path(a.out).resolve(); node=Path(a.node).resolve()
if not target.is_absolute() or target==repo or repo in target.parents: p.error('--out deve ser externo ao checkout')
if target.exists():p.error('--out já existe; não será apagado/sobrescrito')
runtime=json.loads((repo/'platform/runtime.json').read_text(encoding='utf-8-sig'))
v=subprocess.run([str(node),'-p','process.versions.node'],capture_output=True,text=True,check=True).stdout.strip()
if v!=runtime['nodeVersion']:p.error('Ative o Node canônico '+runtime['nodeVersion'])
target.mkdir(parents=True)
here=Path(__file__).resolve().parent
source=(here/'sondas-reentrega.portaveis.test.ts.template').read_text(encoding='utf-8')
source=source.replace('__APP__',(repo/'platform/apps/workbench-v2').as_posix())
(target/'sondas.test.ts').write_text(source,encoding='utf-8')
config="import { defineConfig } from "+json.dumps((repo/'platform/node_modules/vitest/dist/config.js').as_posix())+";\nexport default defineConfig({test:{root:"+json.dumps(target.as_posix())+",include:['sondas.test.ts'],environment:'node',maxWorkers:1,minWorkers:1,testTimeout:20000}});\n"
(target/'vitest.config.mjs').write_text(config,encoding='utf-8')
profile=target/'perfil';profile.mkdir()
env={k:v for k,v in os.environ.items() if not re.search(r'AGENTE_WINDOW_|API.?KEY|TOKEN|SECRET|PASSWORD|CREDENTIAL|GOOGLE_APPLICATION|OPENAI_|ANTHROPIC_|GEMINI_|NVIDIA_|LITELLM_|AZURE_OPENAI_|AWS_|^NODE_OPTIONS$',k,re.I)}
env.update(AGENTE_WINDOW_TEST_HOME=str(profile),AGENTE_WINDOW_DATA_DIR=str(profile/'data'),AGENTE_WINDOW_PROVIDERS_PATH=str(profile/'providers.json'),AGENTE_WINDOW_SETTINGS_PATH=str(profile/'settings.json'),AGENTE_WINDOW_PERSONALIZACOES_PATH=str(profile/'personalizacoes.json'),TEMP=str(profile),TMP=str(profile),TMPDIR=str(profile),NODE_OPTIONS='--require='+json.dumps((repo/'platform/scripts/test-profile.cjs').as_posix()))
args=[str(node),str(repo/'platform/node_modules/vitest/vitest.mjs'),'run','--config',str(target/'vitest.config.mjs'),'--reporter=json','--outputFile='+str(target/'sondas.json')]
with (target/'sondas.log').open('w',encoding='utf-8') as log:
 result=subprocess.run(args,cwd=repo/'platform/apps/workbench-v2',env=env,stdout=log,stderr=subprocess.STDOUT,timeout=180)
print('exit',result.returncode,'relatório',target/'sondas.json')
print('Fixtures são sintéticas e ficam no perfil; nada é apagado pelo runner.')
sys.exit(result.returncode)
