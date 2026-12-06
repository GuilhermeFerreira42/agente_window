$ErrorActionPreference='Stop'
$p=$PSScriptRoot
$b=Get-Content -LiteralPath ($p+'/ampla-baseline.json') -Raw -Encoding UTF8|ConvertFrom-Json
$r=Get-Content -LiteralPath ($p+'/gates/ampla.json') -Raw -Encoding UTF8|ConvertFrom-Json
function Falhas($j){
  @($j.testResults|ForEach-Object {
    $f=$_.name.Replace('\','/') -replace '^.*?/src/','src/'
    $_.assertionResults|Where-Object status -eq 'failed'|ForEach-Object { $f+' | '+$_.fullName }
  }|Sort-Object)
}
$bf=Falhas $b
$rf=Falhas $r
$delta=@(Compare-Object $bf $rf)
$o=[pscustomobject]@{
  baseline=[pscustomobject]@{revisao='775e4a6';total=$b.numTotalTests;aprovados=$b.numPassedTests;falhas=$b.numFailedTests;pulados=$b.numPendingTests;nomesFalhas=$bf}
  atual=[pscustomobject]@{revisao='d1dd69d';total=$r.numTotalTests;aprovados=$r.numPassedTests;falhas=$r.numFailedTests;pulados=$r.numPendingTests;nomesFalhas=$rf}
  falhasNovas=@($delta|Where-Object SideIndicator -eq '=>'|ForEach-Object InputObject)
  falhasResolvidas=@($delta|Where-Object SideIndicator -eq '<='|ForEach-Object InputObject)
}
$o|ConvertTo-Json -Depth 8|Set-Content -LiteralPath ($p+'/comparacao-ampla.json') -Encoding UTF8
$o|Select-Object baseline,atual,@{n='novas';e={$_.falhasNovas.Count}},@{n='resolvidas';e={$_.falhasResolvidas.Count}}|ConvertTo-Json -Depth 3

