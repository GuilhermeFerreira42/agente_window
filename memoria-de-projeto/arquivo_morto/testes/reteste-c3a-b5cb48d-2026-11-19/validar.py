from pathlib import Path
import os,re,json,subprocess
ROOT=Path('C:/Users/Usuario/Desktop/arena');REPO=ROOT/'agente_window';APP=REPO/'platform/apps/workbench-v2';EVD=Path(__file__).resolve().parent;NODE=REPO/'platform/.runtime/node-v26.13.0-win-x64/node.exe'
def profile(name):
 p=Path('C:/Users/Usuario')/name;p.mkdir(exist_ok=False)
 env={k:v for k,v in os.environ.items() if not re.search(r'AGENTE_WINDOW_|API.?KEY|TOKEN|SECRET|PASSWORD|CREDENTIAL|GOOGLE_APPLICATION|OPENAI_|ANTHROPIC_|GEMINI_|NVIDIA_|LITELLM_|AZURE_OPENAI_|AWS_|^NODE_OPTIONS$',k,re.I)}
 env.update(AGENTE_WINDOW_TEST_HOME=str(p),AGENTE_WINDOW_DATA_DIR=str(p/'data'),AGENTE_WINDOW_PROVIDERS_PATH=str(p/'providers.json'),AGENTE_WINDOW_SETTINGS_PATH=str(p/'settings.json'),AGENTE_WINDOW_PERSONALIZACOES_PATH=str(p/'personalizacoes.json'),TEMP=str(p),TMP=str(p),TMPDIR=str(p),NODE_OPTIONS='--require='+json.dumps((REPO/'platform/scripts/test-profile.cjs').as_posix()))
 return env
jobs=[]
for name,env,args in [
 ('sondas',profile('c3a-b5cb48d-u4-20261119'),[str(REPO/'platform/node_modules/vitest/vitest.mjs'),'run','--config',str(EVD/'vitest.sondas.config.mjs'),'--reporter=json','--outputFile='+str(EVD/'sondas.json')]),
 ('e2e',profile('c3a-b5cb48d-e2e-20261119'),[str(REPO/'platform/node_modules/@playwright/test/cli.js'),'test','e2e/c3a_anexos.spec.ts','--reporter=json','--output='+str(EVD/'e2e-resultados')]),
 ('attachments',profile('c3a-b5cb48d-attachments-20261119'),[str(REPO/'platform/node_modules/vitest/vitest.mjs'),'run','src/server/session-persistence/attachments','src/server/localBoundary.test.ts','--maxWorkers=1','--minWorkers=1','--reporter=json','--outputFile='+str(EVD/'attachments.json')])]:
 if name=='e2e':env.update(PLAYWRIGHT_CHROMIUM_EXECUTABLE='C:/Program Files/Google/Chrome/Application/chrome.exe',PLAYWRIGHT_BASE_URL='http://127.0.0.1:5214',PLAYWRIGHT_JSON_OUTPUT_FILE=str(EVD/'e2e.json'))
 log=(EVD/(name+'.log')).open('w',encoding='utf-8')
 process=subprocess.Popen([str(NODE),*args],cwd=APP,env=env,stdout=log,stderr=subprocess.STDOUT)
 jobs.append((name,process,log))
for name,process,log in jobs:
 code=process.wait(timeout=360);log.close();print(name,'exit',code,flush=True)
