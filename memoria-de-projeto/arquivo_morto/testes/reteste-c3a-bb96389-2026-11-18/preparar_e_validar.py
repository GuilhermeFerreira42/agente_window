from pathlib import Path
import os,re,json,subprocess
ROOT=Path('C:/Users/Usuario/Desktop/arena');REPO=ROOT/'agente_window';APP=REPO/'platform/apps/workbench-v2';EVD=ROOT/'memoria-de-projeto/arquivo_morto/testes/reteste-c3a-bb96389-2026-11-18';NODE=REPO/'platform/.runtime/node-v26.13.0-win-x64/node.exe'
def env_profile(name):
 p=Path('C:/Users/Usuario')/name;p.mkdir(exist_ok=False)
 env={k:v for k,v in os.environ.items() if not re.search(r'AGENTE_WINDOW_|API.?KEY|TOKEN|SECRET|PASSWORD|CREDENTIAL|GOOGLE_APPLICATION|OPENAI_|ANTHROPIC_|GEMINI_|NVIDIA_|LITELLM_|AZURE_OPENAI_|AWS_|^NODE_OPTIONS$',k,re.I)}
 env.update(AGENTE_WINDOW_TEST_HOME=str(p),AGENTE_WINDOW_DATA_DIR=str(p/'data'),AGENTE_WINDOW_PROVIDERS_PATH=str(p/'providers.json'),AGENTE_WINDOW_SETTINGS_PATH=str(p/'settings.json'),AGENTE_WINDOW_PERSONALIZACOES_PATH=str(p/'personalizacoes.json'),TEMP=str(p),TMP=str(p),TMPDIR=str(p),NODE_OPTIONS='--require='+json.dumps((REPO/'platform/scripts/test-profile.cjs').as_posix()))
 return env
env=env_profile('c3a-bb96389-e2e-20261118');env.update(PLAYWRIGHT_CHROMIUM_EXECUTABLE='C:/Program Files/Google/Chrome/Application/chrome.exe',PLAYWRIGHT_BASE_URL='http://127.0.0.1:5214',PLAYWRIGHT_JSON_OUTPUT_FILE=str(EVD/'e2e.json'))
with (EVD/'e2e.log').open('w',encoding='utf-8') as log:
 r=subprocess.run([str(NODE),str(REPO/'platform/node_modules/@playwright/test/cli.js'),'test','e2e/c3a_anexos.spec.ts','--reporter=json','--output='+str(EVD/'e2e-resultados')],cwd=APP,env=env,stdout=log,stderr=subprocess.STDOUT,timeout=360)
print('E2E',r.returncode,flush=True)
env=env_profile('c3a-bb96389-attachments-20261118')
with (EVD/'attachments.log').open('w',encoding='utf-8') as log:
 r=subprocess.run([str(NODE),str(REPO/'platform/node_modules/vitest/vitest.mjs'),'run','src/server/session-persistence/attachments','src/server/localBoundary.test.ts','--maxWorkers=1','--minWorkers=1','--reporter=json','--outputFile='+str(EVD/'attachments.json')],cwd=APP,env=env,stdout=log,stderr=subprocess.STDOUT,timeout=360)
print('Anexos e borda',r.returncode,flush=True)
