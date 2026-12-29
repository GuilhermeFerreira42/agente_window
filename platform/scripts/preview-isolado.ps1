param(
    [switch]$SkipBuild,
    [string]$Grep,
    [ValidateRange(1024, 65535)][int]$Port = 5384
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
if ($env:E2E_PORT -and -not $PSBoundParameters.ContainsKey('Port')) { $Port = [int]$env:E2E_PORT }
if ($Port -in 4001, 5174 -or $Port -lt 1024 -or $Port -gt 65535) { throw 'Escolha uma porta de preview dedicada, diferente de 4001 e 5174.' }
if (Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue) { throw "A porta $Port está ocupada." }

$repo = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$app = Join-Path $repo 'platform/apps/workbench-v2'
if (-not $SkipBuild) {
    & (Join-Path $repo 'iniciar.cmd') build
    if ($LASTEXITCODE -ne 0) { throw 'O build de produção falhou.' }
}
$runtime = Get-Content (Join-Path $repo 'platform/runtime.json') -Raw | ConvertFrom-Json
$machine = if ($env:PROCESSOR_ARCHITEW6432) { $env:PROCESSOR_ARCHITEW6432 } else { $env:PROCESSOR_ARCHITECTURE }
$arch = switch ($machine) { 'AMD64' { 'x64' } 'ARM64' { 'arm64' } default { throw "Arquitetura não suportada: $machine" } }
$node = Join-Path $repo "platform/.runtime/node-v$($runtime.nodeVersion)-win-$arch/node.exe"
if ((& $node --version) -ne "v$($runtime.nodeVersion)") { throw 'O runtime fixado pelo projeto não está disponível.' }
foreach ($artifact in 'dist/index.html', 'dist-backend/backend.mjs', 'dist-fs-server/server/fs/index.js') {
    if (-not (Test-Path -LiteralPath (Join-Path $app $artifact) -PathType Leaf)) { throw "Build incompleto: $artifact" }
}

$temp = (Resolve-Path -LiteralPath $env:TEMP).Path
$id = [guid]::NewGuid().ToString('N')
$evidence = Join-Path $temp "agente-window-evidencias-$id"
$root = Join-Path $temp "agente-window-preview-$id"
$profile = Join-Path $root 'perfil'
$workspace = Join-Path $root 'workspace'
$realDb = Join-Path $env:USERPROFILE '.agente_window/agente_window.db'
function Get-DatabaseState {
    if (Test-Path -LiteralPath $realDb -PathType Leaf) {
        $file = Get-Item -LiteralPath $realDb
        $share = [IO.FileShare]::ReadWrite -bor [IO.FileShare]::Delete
        $stream = [IO.File]::Open($realDb, [IO.FileMode]::Open, [IO.FileAccess]::Read, $share)
        try { return "$((Get-FileHash -InputStream $stream).Hash):$($file.LastWriteTimeUtc.Ticks)" }
        finally { $stream.Dispose() }
    }
    return 'ausente'
}
$before = Get-DatabaseState
New-Item -ItemType Directory -Path $evidence, $profile, $workspace | Out-Null
$vars = @{
    HOST = '127.0.0.1'; PORT = "$Port"; AGENTE_WINDOW_DATA_DIR = $profile; FS_TEST_ROOT = $workspace;
    AGENTE_WINDOW_PROVIDERS_PATH = Join-Path $profile 'providers.json';
    AGENTE_WINDOW_SETTINGS_PATH = Join-Path $profile 'settings.json';
    AGENTE_WINDOW_PERSONALIZACOES_PATH = Join-Path $profile 'personalizacoes.json';
    AGENTE_WINDOW_E2E_TOKEN = [Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32)).ToLowerInvariant();
    PLAYWRIGHT_BASE_URL = "http://127.0.0.1:$Port"; AGIR_PROD_WORKSPACE = $workspace
}
$chrome = Join-Path $env:ProgramFiles 'Google/Chrome/Application/chrome.exe'
if (-not $env:PLAYWRIGHT_CHROMIUM_EXECUTABLE -and (Test-Path -LiteralPath $chrome)) { $vars.PLAYWRIGHT_CHROMIUM_EXECUTABLE = $chrome }
$prior = @{}
$server = $null
try {
    foreach ($key in $vars.Keys) {
        $prior[$key] = [Environment]::GetEnvironmentVariable($key, 'Process')
        [Environment]::SetEnvironmentVariable($key, $vars[$key], 'Process')
    }
    $base = $vars.PLAYWRIGHT_BASE_URL
    $server = Start-Process -FilePath $node -WorkingDirectory $app -ArgumentList @('server.mjs', "`"--data-dir=$profile`"") `
        -WindowStyle Hidden -RedirectStandardOutput (Join-Path $evidence 'preview.log') `
        -RedirectStandardError (Join-Path $evidence 'preview.err.log') -PassThru
    $ready = $false
    $deadline = [DateTime]::UtcNow.AddSeconds(60)
    while ([DateTime]::UtcNow -lt $deadline -and -not $server.HasExited) {
        try { $ready = (Invoke-WebRequest "$base/health" -TimeoutSec 2).StatusCode -eq 200 } catch { }
        if ($ready) { break }
        Start-Sleep -Milliseconds 500
    }
    if (-not $ready) { throw "Preview indisponível. Logs em $evidence" }
    Push-Location $app
    try {
        $challenge = [Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(16)).ToLowerInvariant()
        $expected = & $node --input-type=module -e "import { e2eProfileProof } from './src/server/session-persistence/e2eProfile.ts'; console.log(await e2eProfileProof(process.env.AGENTE_WINDOW_E2E_TOKEN, process.env.AGENTE_WINDOW_DATA_DIR, process.argv[1]))" $challenge
        if ($LASTEXITCODE -ne 0 -or $expected -notmatch '^[a-f0-9]{64}$') { throw 'Falha ao calcular a prova esperada.' }
        $headers = @{ Origin = $base; 'Sec-Fetch-Site' = 'same-origin' }
        $proof = Invoke-RestMethod "$base/api/e2e/profile?challenge=$challenge" -Headers $headers -TimeoutSec 5 -MaximumRedirection 0
        if ($proof.proof -cne $expected) { throw 'O preview não comprovou o perfil descartável.' }
        $sessions = Invoke-WebRequest "$base/api/sessions" -Headers $headers -TimeoutSec 10 -MaximumRedirection 0
        if ($sessions.StatusCode -ne 200 -or -not (Test-Path -LiteralPath (Join-Path $profile 'agente_window.db'))) {
            throw 'A API de sessões ou o banco isolado não está disponível.'
        }
        Write-Host "Perfil descartável comprovado. API de sessões HTTP 200. Evidências em $evidence"
        $argsPlaywright = @('test', 'e2e/agir_producao.spec.ts', '--workers=1', '--reporter=list', '--output', (Join-Path $evidence 'playwright'))
        if ($Grep) { $argsPlaywright += @('--grep', $Grep) }
        & $node (Join-Path $repo 'platform/node_modules/@playwright/test/cli.js') @argsPlaywright
        if ($LASTEXITCODE -ne 0) { throw "Playwright falhou. Evidências em $evidence" }
    } finally { Pop-Location }
} finally {
    foreach ($key in $prior.Keys) { [Environment]::SetEnvironmentVariable($key, $prior[$key], 'Process') }
    if ($server -and -not $server.HasExited) {
        $server.Kill()
        $server.WaitForExit()
    }
    $resolved = (Resolve-Path -LiteralPath $root).Path
    if ((Split-Path -Parent $resolved) -eq $temp -and (Split-Path -Leaf $resolved) -eq "agente-window-preview-$id") {
        Remove-Item -LiteralPath $resolved -Recurse -Force
        Write-Host 'Perfil descartável removido.'
    }
    if ((Get-DatabaseState) -cne $before) { throw 'O banco de uso normal mudou durante o teste. Confira outros processos antes de atribuir a mudança.' }
    Write-Host "Hash e data do banco de uso normal conferidos. Evidências em $evidence"
}
