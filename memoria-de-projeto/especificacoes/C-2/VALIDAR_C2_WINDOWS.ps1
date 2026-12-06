param(
  [Parameter(Mandatory=$true)][string]$Repositorio,
  [ValidateSet('Baseline','Foco','Completo')][string]$Modo='Completo',
  [string]$Evidencias,
  [string]$BaselineEvidencias
)
# Infraestrutura da SPEC. Nao executada contra a implementacao futura.
# PowerShell 5.1+, runtime oficial, dados sinteticos, zero bypass de producao.
$ErrorActionPreference='Stop'
$base='b4785872b87e3fe63ece4f2cb16954013d56a543'
$repo=(Resolve-Path -LiteralPath $Repositorio).Path
$app=Join-Path $repo 'platform/apps/workbench-v2'
$platform=Join-Path $repo 'platform'
$head=(& git -C $repo rev-parse HEAD)
if($LASTEXITCODE -ne 0){throw 'Repositorio Git invalido'}
if($Modo -eq 'Baseline' -and $head -ne $base){throw 'Baseline exige HEAD exatamente na base b478587, antes da implementacao'}
if($Modo -eq 'Baseline' -and @(& git -C $repo status --porcelain --untracked-files=no).Count){throw 'Baseline exige fontes rastreados limpos'}
& git -C $repo merge-base --is-ancestor $base HEAD
if($LASTEXITCODE -ne 0){throw 'Base C-2 nao e ancestral deste checkout; reavaliar pacote'}
$cfg=Get-Content -LiteralPath (Join-Path $platform 'runtime.json') -Raw -Encoding UTF8|ConvertFrom-Json
if([string]$cfg.nodeVersion -notmatch '^\d+\.\d+\.\d+$'){throw 'runtime.json invalido'}
$arch=if($env:PROCESSOR_ARCHITEW6432){$env:PROCESSOR_ARCHITEW6432}else{$env:PROCESSOR_ARCHITECTURE}
$arch=switch($arch){'AMD64' {'x64'} 'ARM64' {'arm64'} default {throw 'Arquitetura nao suportada'}}
$nodeDir=Join-Path $platform ('.runtime/node-v'+$cfg.nodeVersion+'-win-'+$arch)
$node=Join-Path $nodeDir 'node.exe'
$npm=Join-Path $nodeDir 'node_modules/npm/bin/npm-cli.js'
if(!(Test-Path -LiteralPath $node) -or !(Test-Path -LiteralPath $npm)){throw 'Preparar runtime/dependencias pelo launcher oficial antes de validar'}
if((& $node --version) -ne ('v'+$cfg.nodeVersion)){throw 'Node divergente do runtime.json'}
if((& $node $npm --version) -ne [string]$cfg.npmVersion){throw 'npm divergente do runtime.json'}
if(!$Evidencias){$Evidencias=Join-Path $env:USERPROFILE ('awc2ev-'+[guid]::NewGuid().ToString('N').Substring(0,8))}
$ev=$ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Evidencias)
$r=[IO.Path]::GetFullPath($repo).TrimEnd([char[]]'\/')
$e=[IO.Path]::GetFullPath($ev).TrimEnd([char[]]'\/')
if($e -eq $r -or $e.StartsWith($r+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)){throw 'Evidencias precisam ficar fora do repositorio'}
if(Test-Path -LiteralPath (Join-Path $ev 'metadata.json')){throw 'Diretorio de evidencia ja utilizado; escolha outro para preservar resultados'}
New-Item -ItemType Directory -Force -Path $ev|Out-Null
$profile=Join-Path $env:USERPROFILE ('awc2p-'+[guid]::NewGuid().ToString('N').Substring(0,8))
New-Item -ItemType Directory -Path $profile|Out-Null
$env:AGENTE_WINDOW_TEST_HOME=$profile
$env:AGENTE_WINDOW_DATA_DIR=Join-Path $profile 'data'
$env:AGENTE_WINDOW_PROVIDERS_PATH=Join-Path $profile 'providers.json'
$env:AGENTE_WINDOW_SETTINGS_PATH=Join-Path $profile 'settings.json'
$env:AGENTE_WINDOW_PERSONALIZACOES_PATH=Join-Path $profile 'personalizacoes.json'
$env:TEMP=$profile; $env:TMP=$profile; $env:TMPDIR=$profile
$env:NODE_OPTIONS='--require="'+((Join-Path $repo 'platform/scripts/test-profile.cjs').Replace('\','/'))+'"'
$env:PATH=$nodeDir+';'+$env:PATH
foreach($item in Get-ChildItem Env:){if($item.Name -match 'API[_-]?KEY|ACCESS_TOKEN|AUTH_TOKEN|SECRET_ACCESS_KEY|CLIENT_SECRET'){Remove-Item -LiteralPath ('Env:'+$item.Name)}}
$meta=[pscustomobject]@{base=$base;head=$head;modo=$Modo;os=$env:OS;node=[string]$cfg.nodeVersion;npm=[string]$cfg.npmVersion;workers=1;perfil=$profile;data=(Get-Date -Format o)}
$meta|ConvertTo-Json|Set-Content -LiteralPath (Join-Path $ev 'metadata.json') -Encoding UTF8
if($Modo -eq 'Completo'){
  if(!$BaselineEvidencias){throw 'Completo exige -BaselineEvidencias da base no mesmo ambiente'}
  $be=(Resolve-Path -LiteralPath $BaselineEvidencias).Path
  foreach($f in @('metadata.json','ampla.json','lint.json')){if(!(Test-Path -LiteralPath (Join-Path $be $f))){throw "Baseline incompleta: $f"}}
  $bm=Get-Content -LiteralPath (Join-Path $be 'metadata.json') -Raw -Encoding UTF8|ConvertFrom-Json
  if($bm.modo -ne 'Baseline' -or $bm.head -ne $base -or $bm.os -ne $meta.os -or $bm.node -ne $meta.node -or $bm.npm -ne $meta.npm -or $bm.workers -ne 1){throw 'Baseline nao corresponde a base/SO/runtime/workers desta execucao'}
}
$novos=@('src/__tests__/c2Composer.test.tsx','src/__tests__/c2PrimeiroEnvio.test.tsx','src/__tests__/c2Arquitetura.test.ts','src/__tests__/c2SessaoLateral.test.tsx')
if($Modo -ne 'Baseline'){
  foreach($f in $novos){if(!(Test-Path -LiteralPath (Join-Path $app $f))){throw "Teste C-2 obrigatorio ausente: $f. Sem gate aprovado."}}
  if($Modo -eq 'Completo'){
    foreach($f in @('e2e/c2_centro.spec.ts')){if(!(Test-Path -LiteralPath (Join-Path $app $f))){throw "E2E obrigatoria ausente: $f"}}
    foreach($f in @('e2e-c1.ps1','e2e-c2.ps1')){if(!(Test-Path -LiteralPath (Join-Path $platform ('scripts/'+$f)))){throw "Runner obrigatorio ausente: $f"}}
  }
}
$results=[Collections.Generic.List[object]]::new()
function Gate([string]$Nome,[string]$Pasta,[string]$Exe,[string[]]$Argumentos){
  Push-Location $Pasta
  $old=$ErrorActionPreference
  try {
    $ErrorActionPreference='Continue'
    & $Exe @Argumentos *> (Join-Path $ev ($Nome+'.log'))
    $rc=$LASTEXITCODE
  } finally {$ErrorActionPreference=$old;Pop-Location}
  $results.Add([pscustomobject]@{gate=$Nome;exitCode=$rc})
  $results|ConvertTo-Json|Set-Content -LiteralPath (Join-Path $ev 'status.json') -Encoding UTF8
  Write-Host "$Nome -> exit $rc"
}
Gate 'ambiente' $platform $node @('-e',"const D=require('better-sqlite3');const d=new D(':memory:');d.prepare('select 1').get();d.close();require('node-pty')")
if($results[0].exitCode -ne 0){throw 'ABI/ambiente nativo invalido; sem alias ou bypass. Ver ambiente.log'}
$vitest=Join-Path $platform 'node_modules/vitest/vitest.mjs'
function Unit([string]$Nome,[string[]]$Filtros){
  Gate $Nome $app $node (@($vitest,'run','--maxWorkers=1','--minWorkers=1')+$Filtros+@('--reporter=default','--reporter=json',('--outputFile.json='+$ev+'/'+$Nome+'.json')))
  $file=Join-Path $ev ($Nome+'.json')
  if(!(Test-Path -LiteralPath $file)){throw "JSON de $Nome ausente; coleta/ambiente falhou"}
  $j=Get-Content -LiteralPath $file -Raw -Encoding UTF8|ConvertFrom-Json
  if($j.numTotalTests -lt 1){throw "Coleta zero em $Nome"}
}
if($Modo -ne 'Baseline'){
  $reg=@('src/__tests__/SessionLanding.test.tsx','src/__tests__/ChatInput.test.tsx','src/__tests__/App.test.tsx','src/__tests__/WorkspaceSwitcher.test.tsx','src/__tests__/SessionSidebar.test.tsx','src/__tests__/sessionsList.test.ts','src/__tests__/sessionsManagement.test.ts','src/__tests__/sectionOrder.test.ts','src/services/sessions/sessionsClient.test.ts','src/services/sessions/sessionRecovery.test.ts','src/server/session-persistence/index.test.ts','src/server/session-persistence/publicacaoRecuperavel.test.ts','src/server/session-persistence/deletions.test.ts','src/server/session-persistence/reinicioProcessoPb.test.ts','src/server/session-persistence/sessionContext.test.ts','src/bairros/2-inteligencia/casas/agir/__tests__/vizinho.test.ts','src/bairros/2-inteligencia/casas/agir/__tests__/chatExecucao.test.ts')
  foreach($f in $reg){if(!(Test-Path -LiteralPath (Join-Path $app $f))){throw "Teste de regressao ausente: $f"}}
  Unit 'foco' ($novos+$reg+@('src/domain/multimodal/__tests__'))
  $fj=Get-Content -LiteralPath (Join-Path $ev 'foco.json') -Raw -Encoding UTF8|ConvertFrom-Json
  foreach($f in $novos){
    $match=@($fj.testResults|Where-Object {$_.name.Replace('\','/').EndsWith('/'+$f)})
    if($match.Count -ne 1 -or @($match[0].assertionResults).Count -lt 1 -or @($match[0].assertionResults|Where-Object status -ne 'passed').Count){throw "C-2 nao coletada/incompleta ou com skip/falha: $f"}
  }
  Gate 'typecheck' $platform $node @($npm,'run','typecheck','--workspace=agents-window-replica-v2')
  Gate 'build' $platform $node @($npm,'run','build','--workspace=agents-window-replica-v2')
}
Gate 'lint' $app $node @((Join-Path $platform 'node_modules/eslint/bin/eslint.js'),'src','--format','json','--output-file',(Join-Path $ev 'lint.json'))
if($Modo -ne 'Foco'){Unit 'ampla' @()}
if($Modo -eq 'Completo'){
  foreach($port in @(5211,5212)){
    if(Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue){throw "Porta de teste $port ocupada; nao encerrar processo alheio"}
  }
  $ps=(Get-Command powershell.exe -ErrorAction Stop).Source
  foreach($tag in @('c1','c2')){
    $env:PLAYWRIGHT_JSON_OUTPUT_NAME=Join-Path $ev ('e2e-'+$tag+'.json')
    Gate ('e2e-'+$tag) $repo $ps @('-NoProfile','-ExecutionPolicy','Bypass','-File',(Join-Path $platform ('scripts/e2e-'+$tag+'.ps1')),'--reporter=line,json')
    $ef=Join-Path $ev ('e2e-'+$tag+'.json')
    if(!(Test-Path -LiteralPath $ef)){throw "Relatorio E2E $tag ausente"}
    $ej=Get-Content -LiteralPath $ef -Raw -Encoding UTF8|ConvertFrom-Json
    if($ej.stats.expected -lt 1 -or $ej.stats.unexpected -gt 0 -or $ej.stats.skipped -gt 0 -or $ej.stats.flaky -gt 0){throw "E2E $tag vazia, pulada ou instavel"}
    if($tag -eq 'c2' -and $ej.stats.expected -lt 8){throw 'C-2 exige pelo menos oito jornadas E2E aprovadas'}
  }
  function Rel([string]$file){$v=$file.Replace('\','/');$i=$v.IndexOf('/src/');if($i -ge 0){return $v.Substring($i+1)};return $v}
  function Assertions($j,[string]$Status){
    @($j.testResults|ForEach-Object {$file=Rel $_.name; $_.assertionResults|Where-Object status -eq $Status|ForEach-Object {$file+' | '+$_.fullName}}|Sort-Object)
  }
  function LintIssues($j){
    @($j|ForEach-Object {$file=Rel $_.filePath; $_.messages|ForEach-Object {$file+' | '+$_.severity+' | '+$_.ruleId+' | '+$_.message}}|Sort-Object)
  }
  function NovosItens($antigos,$atuais){
    $counts=@{}
    foreach($v in @($antigos)){if($null -ne $v){$counts[$v]=1+$counts[$v]}}
    foreach($v in @($atuais)){if($null -ne $v){if($counts[$v] -gt 0){$counts[$v]--}else{Write-Output $v}}}
  }
  $bj=Get-Content -LiteralPath (Join-Path $be 'ampla.json') -Raw -Encoding UTF8|ConvertFrom-Json
  $aj=Get-Content -LiteralPath (Join-Path $ev 'ampla.json') -Raw -Encoding UTF8|ConvertFrom-Json
  $bl=Get-Content -LiteralPath (Join-Path $be 'lint.json') -Raw -Encoding UTF8|ConvertFrom-Json
  $al=Get-Content -LiteralPath (Join-Path $ev 'lint.json') -Raw -Encoding UTF8|ConvertFrom-Json
  $comparacao=[pscustomobject]@{base=$base;head=$head;falhasNovas=@(NovosItens (Assertions $bj 'failed') (Assertions $aj 'failed'));falhasResolvidas=@(NovosItens (Assertions $aj 'failed') (Assertions $bj 'failed'));skipsNovos=@(NovosItens (Assertions $bj 'pending') (Assertions $aj 'pending'));lintNovo=@(NovosItens (LintIssues $bl) (LintIssues $al))}
  $comparacao|ConvertTo-Json -Depth 8|Set-Content -LiteralPath (Join-Path $ev 'comparacao.json') -Encoding UTF8
  if($comparacao.falhasNovas.Count -or $comparacao.skipsNovos.Count -or $comparacao.lintNovo.Count){$results.Add([pscustomobject]@{gate='comparacao';exitCode=1})}
  else{$results.Add([pscustomobject]@{gate='comparacao';exitCode=0})}
}
$results|ConvertTo-Json|Set-Content -LiteralPath (Join-Path $ev 'status.json') -Encoding UTF8
Write-Host "Logs e metadata: $ev. Perfil retido: $profile. Nao houve homologacao automatica."
if(@($results|Where-Object exitCode -ne 0).Count){exit 1}
exit 0
