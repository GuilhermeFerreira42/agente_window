from pathlib import Path
import os,re,json,subprocess
ROOT=Path('C:/Users/Usuario/Desktop/arena');REPO=ROOT/'agente_window';APP=REPO/'platform/apps/workbench-v2';EVD=Path(__file__).resolve().parent;NODE=REPO/'platform/.runtime/node-v26.13.0-win-x64/node.exe';NPM=NODE.parent/'node_modules/npm/bin/npm-cli.js'
def profile(name):
 p=Path('C:/Users/Usuario')/name;p.mkdir(exist_ok=False)
 env={k:v for k,v in os.environ.items() if not re.search(r'AGENTE_WINDOW_|API.?KEY|TOKEN|SECRET|PASSWORD|CREDENTIAL|GOOGLE_APPLICATION|OPENAI_|ANTHROPIC_|GEMINI_|NVIDIA_|LITELLM_|AZURE_OPENAI_|AWS_|^NODE_OPTIONS$',k,re.I)}
 env.update(AGENTE_WINDOW_TEST_HOME=str(p),AGENTE_WINDOW_DATA_DIR=str(p/'data'),AGENTE_WINDOW_PROVIDERS_PATH=str(p/'providers.json'),AGENTE_WINDOW_SETTINGS_PATH=str(p/'settings.json'),AGENTE_WINDOW_PERSONALIZACOES_PATH=str(p/'personalizacoes.json'),TEMP=str(p),TMP=str(p),TMPDIR=str(p),NODE_OPTIONS='--require='+json.dumps((REPO/'platform/scripts/test-profile.cjs').as_posix()))
 env['PATH']=str(NODE.parent)+os.pathsep+env.get('PATH','')
 return env
def run(name,env,args,timeout=360):
 with (EVD/(name+'.log')).open('w',encoding='utf-8') as log:
  r=subprocess.run([str(NODE),*map(str,args)],cwd=APP,env=env,stdout=log,stderr=subprocess.STDOUT,timeout=timeout)
 (EVD/(name+'-status.json')).write_text(json.dumps({'exit':r.returncode,'command':[str(NODE),*map(str,args)]},indent=2),encoding='utf-8')
 print(name,r.returncode,flush=True)
 return r.returncode
env=profile('c3a-8af269e-anexos-20261119')
run('anexos',env,[REPO/'platform/node_modules/vitest/vitest.mjs','run','src/server/session-persistence/attachments','src/server/localBoundary.test.ts','--maxWorkers=1','--minWorkers=1','--reporter=json','--outputFile='+str(EVD/'anexos.json')])
for name,spec,port in [('e2e-c3a','c3a_anexos.spec.ts',5214),('e2e-c1','c1_correcoes.spec.ts',5211),('e2e-c2','c2_centro.spec.ts',5212)]:
 env=profile('c3a-8af269e-'+name+'-20261119')
 env.update(PLAYWRIGHT_CHROMIUM_EXECUTABLE='C:/Program Files/Google/Chrome/Application/chrome.exe',PLAYWRIGHT_BASE_URL=f'http://127.0.0.1:{port}',PLAYWRIGHT_JSON_OUTPUT_FILE=str(EVD/(name+'.json')))
 run(name,env,[REPO/'platform/node_modules/@playwright/test/cli.js','test','e2e/'+spec,'--reporter=json','--output='+str(EVD/(name+'-resultados'))])
env=profile('c3a-8af269e-checks-20261119')
run('typecheck',env,[NPM,'run','typecheck'])
run('lint-alterados',env,[REPO/'platform/node_modules/eslint/bin/eslint.js','src/server/session-persistence/attachments/recuperacao.ts','src/server/session-persistence/attachments/reteste.test.ts','--format=json'])
run('build',env,[NPM,'run','build'])
