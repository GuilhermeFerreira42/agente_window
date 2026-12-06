param([ValidateSet('inspecao','testes')][string]$Perfil='inspecao',[int]$Porta=5174)
$ErrorActionPreference='Stop'
$repo='C:\Users\Usuario\Desktop\agente_window\arena\agente_window'
$base=Join-Path $PSScriptRoot $Perfil
$env:AGENTE_WINDOW_TEST_HOME=Join-Path $base 'home'
$env:AGENTE_WINDOW_DATA_DIR=Join-Path $base 'data'
$env:AGENTE_WINDOW_PROVIDERS_PATH=Join-Path $base 'home\.agente_window\providers.json'
$env:AGENTE_WINDOW_SETTINGS_PATH=Join-Path $base 'home\.agente_window\settings.json'
$env:AGENTE_WINDOW_PERSONALIZACOES_PATH=Join-Path $base 'home\.agente_window\personalizacoes.json'
$env:FS_TEST_ROOT=([uri](Join-Path $base 'workspace')).AbsoluteUri
$env:NODE_OPTIONS='--require="'+((Join-Path $repo 'platform\scripts\test-profile.cjs').Replace('\','/'))+'"'
$env:PATH=(Join-Path $repo 'platform\.runtime\node-v26.13.0-win-x64')+';'+$env:PATH
Get-ChildItem Env: | Where-Object {$_.Name -match 'API[_-]?KEY|ACCESS_TOKEN|AUTH_TOKEN|SECRET_ACCESS_KEY|CLIENT_SECRET'} | ForEach-Object {Remove-Item -LiteralPath ('Env:'+ $_.Name)}
New-Item -ItemType Directory -Force -Path $env:AGENTE_WINDOW_TEST_HOME,$env:AGENTE_WINDOW_DATA_DIR | Out-Null
Set-Location -LiteralPath $repo
& platform/.runtime/node-v26.13.0-win-x64/node.exe platform/scripts/project.mjs dev --port $Porta --strictPort
exit $LASTEXITCODE


