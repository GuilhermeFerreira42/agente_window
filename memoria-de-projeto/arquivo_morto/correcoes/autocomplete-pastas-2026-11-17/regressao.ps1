param([string[]]$Filters=@('src/__tests__/App.test.tsx','src/__tests__/workspaceDirectorySuggestions.test.tsx','src/__tests__/landingContextState.test.tsx','src/__tests__/LandingContextMenu.test.tsx','src/__tests__/SessionLanding.test.tsx','src/__tests__/c2Composer.test.tsx','src/__tests__/c2PrimeiroEnvio.test.ts','src/__tests__/c2Arquitetura.test.ts','src/__tests__/c2SessaoLateral.test.tsx'))
$ErrorActionPreference='Continue'
$root='C:/Users/Usuario/Desktop/arena/agente_window'
$profile=Join-Path 'C:/Users/Usuario' ('awland-'+[guid]::NewGuid().ToString('N').Substring(0,8))
New-Item -ItemType Directory -Path $profile | Out-Null
$env:TEMP=$profile; $env:TMP=$profile; $env:TMPDIR=$profile
$env:AGENTE_WINDOW_TEST_HOME=$profile
$env:AGENTE_WINDOW_DATA_DIR="$profile/data"
$env:AGENTE_WINDOW_PROVIDERS_PATH="$profile/data/providers.json"
$env:AGENTE_WINDOW_SETTINGS_PATH="$profile/data/settings.json"
$env:AGENTE_WINDOW_PERSONALIZACOES_PATH="$profile/data/personalizacoes.json"
$env:NODE_OPTIONS='--require="'+$root+'/platform/scripts/test-profile.cjs"'
foreach($item in Get-ChildItem Env:){if($item.Name -match 'API[_-]?KEY|ACCESS_TOKEN|AUTH_TOKEN|SECRET_ACCESS_KEY|CLIENT_SECRET'){Remove-Item -LiteralPath ('Env:'+$item.Name)}}
Set-Location "$root/platform/apps/workbench-v2"
& "$root/platform/.runtime/node-v26.13.0-win-x64/node.exe" "$root/platform/node_modules/vitest/vitest.mjs" run @Filters --maxWorkers=1 --minWorkers=1 --reporter=default *> "$PSScriptRoot/regressao.log"
$code=$LASTEXITCODE
Get-Content "$PSScriptRoot/regressao.log" -Tail 55
exit $code



