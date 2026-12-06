param([string]$Name='regressao', [string[]]$Filters=@(), [string]$Config='vitest.pb.config.mjs')
$ErrorActionPreference='Stop'
$root='C:/Users/Usuario/Desktop/arena/memoria-de-projeto/arquivo_morto/testes/revisao-pb-branch-2026-11-14/base-pa'
$evidence=$PSScriptRoot
$profile=Join-Path $evidence ('perfil-'+$Name+'-'+[guid]::NewGuid().ToString())
New-Item -ItemType Directory -Path $profile | Out-Null
$env:TEMP=$profile; $env:TMP=$profile; $env:TMPDIR=$profile
$env:AGENTE_WINDOW_TEST_HOME=$profile
$env:AGENTE_WINDOW_DATA_DIR=Join-Path $profile '.agente_window'
$env:AGENTE_WINDOW_PROVIDERS_PATH=Join-Path $env:AGENTE_WINDOW_DATA_DIR 'providers.json'
$env:AGENTE_WINDOW_SETTINGS_PATH=Join-Path $env:AGENTE_WINDOW_DATA_DIR 'settings.json'
$env:AGENTE_WINDOW_PERSONALIZACOES_PATH=Join-Path $env:AGENTE_WINDOW_DATA_DIR 'personalizacoes.json'
$env:NODE_OPTIONS='--require="'+$root+'/platform/scripts/test-profile.cjs" --require="C:/Users/Usuario/Desktop/arena/memoria-de-projeto/arquivo_morto/testes/revisao-pb-branch-2026-11-14/sqlite-isolado.cjs"'
foreach($item in Get-ChildItem Env:){if($item.Name -match 'API[_-]?KEY|ACCESS_TOKEN|AUTH_TOKEN|SECRET_ACCESS_KEY|CLIENT_SECRET'){Remove-Item -LiteralPath ('Env:'+$item.Name)}}
$testArguments=@("$root/platform/node_modules/vitest/vitest.mjs",'run','--config',(Join-Path $evidence $Config))+$Filters+@('--reporter=default','--reporter=json',('--outputFile.json='+$evidence+'/'+$Name+'.json'))
$workbench=if($Config -eq 'vitest.base.config.mjs'){Join-Path $evidence 'base-6753cb6/platform/apps/workbench-v2'}else{"$root/platform/apps/workbench-v2"}
Push-Location $workbench
try {
  & ($root+'/platform/.runtime/node-v26.13.0-win-x64/node.exe') @testArguments *> (Join-Path $evidence ($Name+'.log'))
  $result=$LASTEXITCODE
} finally { Pop-Location }
Get-Content (Join-Path $evidence ($Name+'.log')) -Tail 65
exit $result




