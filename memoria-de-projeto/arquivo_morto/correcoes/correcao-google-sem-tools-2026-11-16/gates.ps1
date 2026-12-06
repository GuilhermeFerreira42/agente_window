$ErrorActionPreference='Stop'
$root='C:/Users/Usuario/Desktop/arena/agente_window'
$ev=$PSScriptRoot
$nodeDir=$root+'/platform/.runtime/node-v26.13.0-win-x64'
$node=$nodeDir+'/node.exe'
$env:PATH=$nodeDir+';'+$env:PATH
$profile=Join-Path $env:USERPROFILE ('awgoogle-'+[guid]::NewGuid().ToString('N').Substring(0,8))
New-Item -ItemType Directory -Path $profile|Out-Null
$env:AGENTE_WINDOW_TEST_HOME=$profile
$env:AGENTE_WINDOW_DATA_DIR=$profile+'/.agente_window'
$env:NODE_OPTIONS='--require="'+$root+'/platform/scripts/test-profile.cjs"'
foreach($item in Get-ChildItem Env:){if($item.Name -match 'API[_-]?KEY|ACCESS_TOKEN|AUTH_TOKEN|SECRET_ACCESS_KEY|CLIENT_SECRET'){Remove-Item -LiteralPath ('Env:'+$item.Name)}}
Set-Location ($root+'/platform')
$ErrorActionPreference='Continue'
& $node ($nodeDir+'/node_modules/npm/bin/npm-cli.js') run typecheck --workspace=agents-window-replica-v2 *> ($ev+'/typecheck.log')
Write-Output "typecheck: $LASTEXITCODE"
Set-Location ($root+'/platform/apps/workbench-v2')
& $node ($root+'/platform/node_modules/eslint/bin/eslint.js') src/bairros/2-inteligencia/casas/agir/server/anuncio.ts src/bairros/2-inteligencia/casas/agir/server/vizinho.ts src/bairros/2-inteligencia/casas/agir/__tests__/vizinho.test.ts *> ($ev+'/lint.log')
Write-Output "lint: $LASTEXITCODE"
