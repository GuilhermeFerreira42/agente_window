from pathlib import Path
import os,re,subprocess,shutil,json
ROOT=Path('C:/Users/Usuario/Desktop/arena'); REPO=ROOT/'agente_window'; EVD=ROOT/'memoria-de-projeto/arquivo_morto/testes/reteste-c3a-2026-11-18'; APP=REPO/'platform/apps/workbench-v2'
NODE=REPO/'platform/.runtime/node-v26.13.0-win-x64/node.exe'
# Preservar as evidências da primeira rodada antes de outro Playwright.
src=APP/'test-results'
if src.exists() and not (EVD/'e2e-primeira-evidencias').exists():shutil.copytree(src,EVD/'e2e-primeira-evidencias')
def env_profile(name):
 p=Path('C:/Users/Usuario')/name;p.mkdir(exist_ok=False)
 env={k:v for k,v in os.environ.items() if not re.search(r'AGENTE_WINDOW_|API.?KEY|TOKEN|SECRET|PASSWORD|CREDENTIAL|GOOGLE_APPLICATION|OPENAI_|ANTHROPIC_|GEMINI_|NVIDIA_|LITELLM_|AZURE_OPENAI_|AWS_|^NODE_OPTIONS$',k,re.I)}
 env.update(AGENTE_WINDOW_TEST_HOME=str(p),AGENTE_WINDOW_DATA_DIR=str(p/'data'),AGENTE_WINDOW_PROVIDERS_PATH=str(p/'providers.json'),AGENTE_WINDOW_SETTINGS_PATH=str(p/'settings.json'),AGENTE_WINDOW_PERSONALIZACOES_PATH=str(p/'personalizacoes.json'),TEMP=str(p),TMP=str(p),TMPDIR=str(p),NODE_OPTIONS='--require='+json.dumps((REPO/'platform/scripts/test-profile.cjs').as_posix()))
 return env
commands=[('probes-originais',env_profile('c3a-reentrega-probes-20261118'),[str(REPO/'platform/node_modules/vitest/vitest.mjs'),'run','src/server/session-persistence/attachments/probes.test.ts','src/server/localBoundary.test.ts','--maxWorkers=1','--minWorkers=1','--reporter=json','--outputFile='+str(EVD/'probes-originais.json')]),('e2e-restantes',env_profile('c3a-reentrega-e2e-restantes-20261118'),[str(REPO/'platform/node_modules/@playwright/test/cli.js'),'test','e2e/c3a_anexos.spec.ts','--grep','E0[6-9]|E10','--reporter=json','--output='+str(EVD/'e2e-restantes-resultados')])]
for name,env,args in commands:
 if name.startswith('e2e'):
  env.update(PLAYWRIGHT_CHROMIUM_EXECUTABLE='C:/Program Files/Google/Chrome/Application/chrome.exe',PLAYWRIGHT_BASE_URL='http://127.0.0.1:5214',PLAYWRIGHT_JSON_OUTPUT_FILE=str(EVD/(name+'.json')))
 with (EVD/(name+'.log')).open('w',encoding='utf-8') as log:
  r=subprocess.run([str(NODE),*args],cwd=APP,env=env,stdout=log,stderr=subprocess.STDOUT,timeout=360)
 print(name,'exit',r.returncode,flush=True)
