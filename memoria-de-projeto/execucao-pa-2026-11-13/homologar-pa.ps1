$ErrorActionPreference='Stop'
$artifactRoot=$PSScriptRoot.Replace('\','/')
$root='C:/Users/Usuario/Desktop/arena/agente_window'
$profile=Join-Path $PSScriptRoot ('homologacao-'+[guid]::NewGuid().ToString())
New-Item -ItemType Directory -Path "$profile/workspace" -Force | Out-Null
$env:TEMP=$profile; $env:TMP=$profile; $env:TMPDIR=$profile
$env:AGENTE_WINDOW_TEST_HOME=$profile
$env:AGENTE_WINDOW_DATA_DIR="$profile/.agente_window"
$env:AGENTE_WINDOW_PROVIDERS_PATH="$profile/.agente_window/providers.json"
$env:AGENTE_WINDOW_SETTINGS_PATH="$profile/.agente_window/settings.json"
$env:AGENTE_WINDOW_PERSONALIZACOES_PATH="$profile/.agente_window/personalizacoes.json"
$env:FS_TEST_ROOT="$profile/workspace"
$env:AGENTE_WINDOW_PA_SEED='1'
$env:NODE_OPTIONS='--require="'+$root+'/platform/scripts/test-profile.cjs" --require="'+$artifactRoot+'/sqlite-isolado.cjs"'
foreach($item in Get-ChildItem Env:){if($item.Name -match 'API[_-]?KEY|ACCESS_TOKEN|AUTH_TOKEN|SECRET_ACCESS_KEY|CLIENT_SECRET'){Remove-Item -LiteralPath ('Env:'+$item.Name)}}
Write-Host "Perfil sintético: $profile"
Push-Location "$root/platform/apps/workbench-v2"
try {
  & "$root/platform/.runtime/node-v26.13.0-win-x64/node.exe" "$PSScriptRoot/servidor-e2e.mjs"
  if($LASTEXITCODE -ne 0){throw 'O servidor de homologação não iniciou. Confira a mensagem acima e preparar-native.ps1.'}
} finally { Pop-Location }
