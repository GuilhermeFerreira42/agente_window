$ErrorActionPreference='Stop'
$repo='C:/Users/Usuario/Desktop/arena/agente_window'
$ev=$PSScriptRoot
$nd=$repo+'/platform/.runtime/node-v26.13.0-win-x64'
$profile=Join-Path $env:USERPROFILE ('awc2e-'+[guid]::NewGuid().ToString('N').Substring(0,8))
New-Item -ItemType Directory -Path $profile|Out-Null
$env:AGENTE_WINDOW_TEST_HOME=$profile
$env:AGENTE_WINDOW_DATA_DIR=$profile+'/data'
$env:AGENTE_WINDOW_PROVIDERS_PATH=$profile+'/providers.json'
$env:AGENTE_WINDOW_SETTINGS_PATH=$profile+'/settings.json'
$env:AGENTE_WINDOW_PERSONALIZACOES_PATH=$profile+'/personalizacoes.json'
$env:TEMP=$profile;$env:TMP=$profile;$env:TMPDIR=$profile
$env:NODE_OPTIONS='--require="'+$repo+'/platform/scripts/test-profile.cjs"'
$env:PATH=$nd+';'+$env:PATH
$env:PLAYWRIGHT_CHROMIUM_EXECUTABLE='C:/Program Files/Google/Chrome/Application/chrome.exe'
$env:PLAYWRIGHT_JSON_OUTPUT_NAME=$ev+'/e2e-c2-original.json'
foreach($item in Get-ChildItem Env:){if($item.Name -match 'API[_-]?KEY|ACCESS_TOKEN|AUTH_TOKEN|SECRET_ACCESS_KEY|CLIENT_SECRET'){Remove-Item -LiteralPath ('Env:'+$item.Name)}}
if(Get-NetTCPConnection -State Listen -LocalPort 5212 -ErrorAction SilentlyContinue){throw 'Porta ocupada; nao parar outro processo'}
$ErrorActionPreference='Continue'
Set-Location ($repo+'/platform/apps/workbench-v2')
$env:PLAYWRIGHT_BASE_URL='http://127.0.0.1:5212'
& ($nd+'/node.exe') ($repo+'/platform/node_modules/@playwright/test/cli.js') test e2e/c2_centro.spec.ts --reporter=line --grep J16 *> ($ev+'/reproducao-red.log')
$rc=$LASTEXITCODE
Get-Content -LiteralPath ($ev+'/reproducao-red.log') -Tail 12
exit $rc
