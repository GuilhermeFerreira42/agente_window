param(
  [Parameter(Mandatory=$true)][string]$Repositorio,
  [string]$Evidencias,
  [ValidateSet('Foco','Completo')][string]$Modo='Completo'
)
# Runner para a IMPLEMENTACAO FUTURA. Preparar dependencias oficiais antes.
# Executar em um processo PowerShell proprio; nunca usa perfil pessoal do app.
$ErrorActionPreference='Stop'
$repoPath=(Resolve-Path -LiteralPath $Repositorio).Path
$appPath=Join-Path $repoPath 'platform/apps/workbench-v2'
$testesNovos=@('mensagens','artefatos','capacidades','integracao') | ForEach-Object { 'src/domain/multimodal/__tests__/'+$_+'.test.ts' }
foreach($arquivo in $testesNovos){
  if(!(Test-Path -LiteralPath (Join-Path $appPath $arquivo))){throw "MM-0 ainda nao implementada ou mapa de testes divergente: $arquivo. Nenhum gate aprovado."}
}
$config=Get-Content -LiteralPath (Join-Path $repoPath 'platform/runtime.json') -Raw | ConvertFrom-Json
if([string]$config.nodeVersion -notmatch '^\d+\.\d+\.\d+$'){throw 'Runtime invalido'}
$arch=if($env:PROCESSOR_ARCHITEW6432){$env:PROCESSOR_ARCHITEW6432}else{$env:PROCESSOR_ARCHITECTURE}
$arch=switch($arch){'AMD64' {'x64'} 'ARM64' {'arm64'} default {throw 'Arquitetura Windows nao suportada'}}
$nodeDir=Join-Path $repoPath ('platform/.runtime/node-v'+$config.nodeVersion+'-win-'+$arch)
$nodeExe=Join-Path $nodeDir 'node.exe'
if(!(Test-Path -LiteralPath $nodeExe)){throw 'Preparar runtime pelo iniciar.cmd check/install antes de validar'}
if((& $nodeExe --version) -ne ('v'+$config.nodeVersion)){throw 'Node nao corresponde ao runtime fixado'}
$npmCli=Join-Path $nodeDir 'node_modules/npm/bin/npm-cli.js'
if(!(Test-Path -LiteralPath $npmCli)){throw 'npm do runtime ausente'}
if((& $nodeExe $npmCli --version) -ne [string]$config.npmVersion){throw 'npm nao corresponde ao runtime fixado'}
if(!$Evidencias){$Evidencias=Join-Path $env:USERPROFILE ('awmm0-'+[guid]::NewGuid().ToString('N'))}
$evidencePath=$ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Evidencias)
$canonicalRepo=[IO.Path]::GetFullPath($repoPath).TrimEnd([char[]]'\/')
$canonicalEvidence=[IO.Path]::GetFullPath($evidencePath).TrimEnd([char[]]'\/')
if($canonicalEvidence -eq $canonicalRepo -or $canonicalEvidence.StartsWith($canonicalRepo+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)){throw 'Evidencias/perfil precisam ficar fora do repositorio'}
New-Item -ItemType Directory -Force -Path $evidencePath | Out-Null
$profilePath=Join-Path $env:USERPROFILE ('awmm0p-'+[guid]::NewGuid().ToString('N').Substring(0,12))
New-Item -ItemType Directory -Path $profilePath | Out-Null
$results=[Collections.Generic.List[object]]::new()
$env:TEMP=$profilePath; $env:TMP=$profilePath; $env:TMPDIR=$profilePath
$env:AGENTE_WINDOW_TEST_HOME=$profilePath
$env:AGENTE_WINDOW_DATA_DIR=Join-Path $profilePath '.agente_window'
$env:AGENTE_WINDOW_PROVIDERS_PATH=Join-Path $env:AGENTE_WINDOW_DATA_DIR 'providers.json'
$env:AGENTE_WINDOW_SETTINGS_PATH=Join-Path $env:AGENTE_WINDOW_DATA_DIR 'settings.json'
$env:AGENTE_WINDOW_PERSONALIZACOES_PATH=Join-Path $env:AGENTE_WINDOW_DATA_DIR 'personalizacoes.json'
$env:NODE_OPTIONS='--require="'+((Join-Path $repoPath 'platform/scripts/test-profile.cjs').Replace('\','/'))+'"'
$env:PATH=$nodeDir+';'+$env:PATH
foreach($item in Get-ChildItem Env:){if($item.Name -match 'API[_-]?KEY|ACCESS_TOKEN|AUTH_TOKEN|SECRET_ACCESS_KEY|CLIENT_SECRET'){Remove-Item -LiteralPath ('Env:'+$item.Name)}}
function Invoke-Gate([string]$Nome,[string]$Pasta,[string[]]$Argumentos){
  Push-Location $Pasta
  $previousPreference=$ErrorActionPreference
  try {
    $ErrorActionPreference='Continue'
    & $nodeExe @Argumentos *> (Join-Path $evidencePath ($Nome+'.log'))
    $code=$LASTEXITCODE
  } finally { $ErrorActionPreference=$previousPreference; Pop-Location }
  $results.Add([pscustomobject]@{gate=$Nome;exitCode=$code})
  Write-Host "$Nome -> exit $code"
}
$platformPath=Join-Path $repoPath 'platform'
Invoke-Gate 'ambiente' $platformPath @('-e',"const D=require('better-sqlite3');const d=new D(':memory:');d.prepare('SELECT 1').get();d.close();require('node-pty')")
if($results[0].exitCode -ne 0){$results | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $evidencePath 'status.json');throw 'Ambiente nativo nao preparado; sem bypass ou alias externo. Consultar ambiente.log'}
$vitest=Join-Path $platformPath 'node_modules/vitest/vitest.mjs'
Invoke-Gate 'foco' $appPath (@($vitest,'run')+$testesNovos+@('--reporter=default','--reporter=json',('--outputFile.json='+$evidencePath+'/foco.json')))
$regressao=@('src/__tests__/SessionLanding.test.tsx','src/__tests__/App.test.tsx','src/services/sessions/sessionRecovery.test.ts','src/server/session-persistence/index.test.ts','src/server/session-persistence/publicacaoRecuperavel.test.ts','src/server/session-persistence/deletions.test.ts','src/server/session-persistence/__tests__/checkpoint.test.ts','src/bairros/2-inteligencia/casas/provedores/__tests__/capacidades.test.ts','src/bairros/2-inteligencia/casas/provedores/__tests__/frontier.test.ts','src/bairros/2-inteligencia/casas/conversa/__tests__/frontier.test.ts','src/bairros/2-inteligencia/casas/agir/__tests__/frontier.test.ts')
foreach($arquivo in $regressao){if(!(Test-Path -LiteralPath (Join-Path $appPath $arquivo))){throw "Teste de regressao nao encontrado: $arquivo"}}
Invoke-Gate 'regressao' $appPath (@($vitest,'run')+$regressao+@('--reporter=default','--reporter=json',('--outputFile.json='+$evidencePath+'/regressao.json')))
$npmCli=Join-Path $nodeDir 'node_modules/npm/bin/npm-cli.js'
Invoke-Gate 'typecheck' $platformPath @($npmCli,'run','typecheck','--workspace=agents-window-replica-v2')
Invoke-Gate 'build' $platformPath @($npmCli,'run','build','--workspace=agents-window-replica-v2')
$lintFiles=@('src/domain/multimodal','src/bairros/2-inteligencia/casas/conversa/contract.ts','src/bairros/2-inteligencia/casas/conversa/index.ts','src/bairros/2-inteligencia/casas/agir/contract.ts','src/bairros/2-inteligencia/casas/agir/index.ts','src/bairros/2-inteligencia/casas/provedores/contract.ts','src/bairros/2-inteligencia/casas/provedores/index.ts')
Invoke-Gate 'lint' $appPath (@((Join-Path $platformPath 'node_modules/eslint/bin/eslint.js'))+$lintFiles)
if($Modo -eq 'Completo'){Invoke-Gate 'ampla' $appPath @($vitest,'run','--reporter=default','--reporter=json',('--outputFile.json='+$evidencePath+'/ampla.json'))}
$results | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $evidencePath 'status.json')
Write-Host "Logs: $evidencePath"
Write-Host 'Este runner nao concede homologacao humana nem substitui comparacao nominal de baseline.'
if(@($results | Where-Object {$_.exitCode -ne 0}).Count){exit 1}
exit 0
