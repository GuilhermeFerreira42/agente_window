param([string]$Name='regressao', [string[]]$Filters=@(), [string]$Config='vitest.pb.config.mjs')
$ErrorActionPreference='Stop'
$root='C:/Users/Usuario/Desktop/arena/agente_window'
$evidence=$PSScriptRoot
$profile=Join-Path 'C:/Users/Usuario' ('awpc-'+[guid]::NewGuid().ToString('N').Substring(0,8))
New-Item -ItemType Directory -Path $profile | Out-Null
$env:TEMP=$profile; $env:TMP=$profile; $env:TMPDIR=$profile
$env:AGENTE_WINDOW_TEST_HOME=$profile
$env:AGENTE_WINDOW_DATA_DIR=Join-Path $profile '.agente_window'
$env:AGENTE_WINDOW_PROVIDERS_PATH=Join-Path $env:AGENTE_WINDOW_DATA_DIR 'providers.json'
$env:AGENTE_WINDOW_SETTINGS_PATH=Join-Path $env:AGENTE_WINDOW_DATA_DIR 'settings.json'
$env:AGENTE_WINDOW_PERSONALIZACOES_PATH=Join-Path $env:AGENTE_WINDOW_DATA_DIR 'personalizacoes.json'
$env:NODE_OPTIONS='--require="'+$root+'/platform/scripts/test-profile.cjs" --require="C:/Users/Usuario/Desktop/arena/memoria-de-projeto/arquivo_morto/testes/reteste-c1-rodada2-2026-11-16/sqlite-isolado.cjs"'
foreach($item in Get-ChildItem Env:){if($item.Name -match 'API[_-]?KEY|ACCESS_TOKEN|AUTH_TOKEN|SECRET_ACCESS_KEY|CLIENT_SECRET'){Remove-Item -LiteralPath ('Env:'+$item.Name)}}
$env:PLAYWRIGHT_BASE_URL='http://127.0.0.1:5211'
New-Item -ItemType Directory -Force (Join-Path $evidence 'test-results') | Out-Null
Push-Location $evidence
try {
 & ($root+'/platform/.runtime/node-v26.13.0-win-x64/node.exe') ($root+'/platform/node_modules/@playwright/test/cli.js') test --config=playwright.config.mjs --grep="sonda independente" *> sonda-browser.log
 $result=$LASTEXITCODE
} finally {Pop-Location}
Get-Content (Join-Path $evidence 'sonda-browser.log') -Tail 90
exit $result


