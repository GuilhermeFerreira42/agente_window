param([string]$Name='regressao', [string[]]$Filters=@(), [string]$Config='vitest.pb.config.mjs')
$ErrorActionPreference='Stop'
$root='C:/Users/Usuario/Desktop/arena/revisao-pb-arena-2026-11-14'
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
$env:PB_REVIEW_OUT="$evidence/sondas-resultado.json"
Push-Location "$root/platform/apps/workbench-v2"
try {
 & "$root/platform/.runtime/node-v26.13.0-win-x64/node.exe" "$root/platform/node_modules/vite-node/vite-node.mjs" --config "$evidence/vitest.pb.config.mjs" "$evidence/sondas.ts" *> "$evidence/sondas.log"
 Get-Content "$evidence/sondas.log" -Tail 55
 & "$root/platform/.runtime/node-v26.13.0-win-x64/node.exe" "$root/platform/node_modules/typescript/bin/tsc" -p tsconfig.app.json --noEmit --incremental false *> "$evidence/typecheck-app.log"
 Write-Output "typecheck app: $LASTEXITCODE"
 & "$root/platform/.runtime/node-v26.13.0-win-x64/node.exe" "$root/platform/node_modules/typescript/bin/tsc" -p tsconfig.node.json --noEmit --incremental false *> "$evidence/typecheck-node.log"
 Write-Output "typecheck node: $LASTEXITCODE"
 & "$root/platform/.runtime/node-v26.13.0-win-x64/node.exe" "$root/platform/node_modules/vite/bin/vite.js" build --outDir "$profile/dist" *> "$evidence/build.log"
 Write-Output "build: $LASTEXITCODE"
} finally {Pop-Location}
