$ErrorActionPreference='Stop'
$repo='C:/Users/Usuario/Desktop/arena/agente_window';$ev=$PSScriptRoot
$profile=Join-Path $env:USERPROFILE ('awc2probe-'+[guid]::NewGuid().ToString('N').Substring(0,8))
New-Item -ItemType Directory -Path $profile|Out-Null
$env:AGENTE_WINDOW_TEST_HOME=$profile;$env:TEMP=$profile;$env:TMP=$profile;$env:TMPDIR=$profile
$env:NODE_OPTIONS='--require="'+$repo+'/platform/scripts/test-profile.cjs"'
foreach($item in Get-ChildItem Env:){if($item.Name -match 'API[_-]?KEY|ACCESS_TOKEN|AUTH_TOKEN|SECRET_ACCESS_KEY|CLIENT_SECRET'){Remove-Item -LiteralPath ('Env:'+$item.Name)}}
if(Get-NetTCPConnection -State Listen -LocalPort 5213 -ErrorAction SilentlyContinue){throw 'Porta 5213 ocupada; processo alheio preservado'}
$ErrorActionPreference='Continue'
& ($repo+'/platform/.runtime/node-v26.13.0-win-x64/node.exe') ($ev+'/sondas-browser.mjs') *> ($ev+'/sondas-browser.log')
$rc=$LASTEXITCODE;Get-Content -LiteralPath ($ev+'/sondas-browser.log') -Tail 65;exit $rc
