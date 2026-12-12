#requires -Version 7.0
# Verificação local do piloto. Nunca altera o índice nem cria commits.
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $false
Push-Location -LiteralPath $PSScriptRoot -StackName piloto
try {
    function Read-PilotGit {
        $out = & git @args
        if ($LASTEXITCODE -ne 0) { throw "Falha em git $args" }
        $out
    }
    $sha = Read-PilotGit rev-parse HEAD
    $id = [guid]::NewGuid().ToString('N')
    $dir = (New-Item -ItemType Directory -Path "platform/.cache/piloto/$id" -Force).FullName
    Write-Host "Evidências em $dir"
    $before = @(Read-PilotGit status --porcelain)
    @($sha) + $before | Set-Content "$dir/revisao.txt"
    $failures = [Collections.Generic.List[string]]::new()
    function Invoke-PilotStage([string]$stage, [string[]]$options = @()) {
        Write-Host "Executando $stage"
        & pwsh -NoProfile -File platform/scripts/project.ps1 $stage @options *> "$dir/$stage.log"
        $code = $LASTEXITCODE
        "$stage $code" | Add-Content "$dir/resultado.txt"
        if ($code -ne 0) {
            $failures.Add("$stage retornou $code")
            Get-Content "$dir/$stage.log" -Tail 8
        }
    }
    $matrix = Get-Content -Raw -Encoding utf8 'platform/scripts/piloto-suites.json' | ConvertFrom-Json -AsHashtable
    Invoke-PilotStage typecheck
    $options = @('--reporter=json', "--outputFile=../../.cache/piloto/$id/vitest.json") + @($matrix.suites.Keys)
    Invoke-PilotStage test $options
    $report = Get-Content "$dir/vitest.json" -Raw -Encoding utf8 | ConvertFrom-Json
    "$($report.numPassedTests) passaram, $($report.numFailedTests) falharam, $($report.numPendingTests) omitidos" | Tee-Object -FilePath "$dir/resultado.txt" -Append
    if ($report.success -ne $true -or $report.numFailedTests -ne 0 -or $report.numFailedTestSuites -ne 0) {
        $failures.Add('Vitest não aprovou a execução')
    }
    foreach ($file in $matrix.suites.Keys) {
        $suite = @($report.testResults | Where-Object { $_.name.Replace('\','/').EndsWith("/$file") })
        if ($suite.Count -ne 1) { $failures.Add("Suíte ausente ou duplicada em $file"); continue }
        $cases = $suite[0].assertionResults
        if (@($cases | Where-Object status -eq 'passed').Count -lt $matrix.suites[$file]) {
            $failures.Add("Quantidade de casos aprovados abaixo da referência em $file")
        }
        foreach ($case in $cases) {
            if ($case.status -eq 'passed') { continue }
            if ($case.status -eq 'skipped' -and $file -eq 'src/__tests__/App.test.tsx' -and $case.title -cin $matrix.omissoesApp) { continue }
            $failures.Add("$file — $($case.status) — $($case.title)")
        }
    }
    Invoke-PilotStage build
    foreach ($file in 'dist/index.html','dist-backend/backend.mjs') {
        if (!(Test-Path "platform/apps/workbench-v2/$file" -PathType Leaf)) { $failures.Add("Falta $file") }
    }
    Read-PilotGit diff --check HEAD
    $paths = @(Read-PilotGit diff --name-only 1fd9662 HEAD) + @(Read-PilotGit diff --cached --name-only)
    if ($paths -match '(^|/)graft/|(^|/)\.ignore$|^package-lock\.json$') { $failures.Add('Artefatos incidentais no índice ou no histórico do piloto') }
    if ($before.Count -or @(Read-PilotGit status --porcelain).Count -or (Read-PilotGit rev-parse HEAD) -ne $sha) {
        $failures.Add('Repita no commit candidato com árvore limpa para concluir.')
    }
    if ($failures.Count) {
        $failures | Tee-Object -FilePath "$dir/resultado.txt" -Append | Write-Host
        throw 'Piloto incompleto. Consulte os logs e a matriz em GOAL.md.'
    }
    "Verificação automatizada aprovada em $sha. Conferir a matriz funcional em GOAL.md." | Tee-Object -FilePath "$dir/resultado.txt" -Append
} finally {
    Pop-Location -StackName piloto
}
