$ErrorActionPreference='Stop'
$artifactRoot=$PSScriptRoot.Replace('\','/')
$root='C:/Users/Usuario/Desktop/arena/agente_window/platform'
$node="$root/.runtime/node-v26.13.0-win-x64/node.exe"
$npm="$root/.runtime/node-v26.13.0-win-x64/node_modules/npm/bin/npm-cli.js"
$env:PATH=(Split-Path $node)+';'+$env:PATH
$env:npm_config_cache="$PSScriptRoot/npm-cache"
New-Item -ItemType Directory -Path "$PSScriptRoot/native" -Force | Out-Null
@{private=$true;dependencies=@{'better-sqlite3'='12.11.1'};allowScripts=@{'better-sqlite3@12.11.1'=$true}} | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath "$PSScriptRoot/native/package.json"
& $node $npm install --prefix "$PSScriptRoot/native" --no-audit --no-fund
if($LASTEXITCODE -ne 0){throw 'Falha preparando dependência nativa isolada.'}
& $node -e "const D=require('$artifactRoot/native/node_modules/better-sqlite3');const db=new D(':memory:');console.log(process.version,process.versions.modules,db.prepare('select 1 as ok').get());db.close()"
if($LASTEXITCODE -ne 0){throw 'A verificação nativa não passou.'}
