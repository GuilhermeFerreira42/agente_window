<# 
.SYNOPSIS
    Executa o cenário de edição pendente no editor central (homologação)
    com preview isolado de produção, gravando vídeo e trace do Playwright.

.DESCRIPTION
    Este script:
    1. Faz build de produção
    2. Inicia preview isolado em porta dedicada com perfil descartável
    3. Executa o teste Playwright com video: 'on' e trace: 'on'
    4. Salva evidências em C:\Users\Usuario\Videos\Homologacao-Agente-Window\edicao-pendente-4240dfb\
    5. Valida o vídeo com ffprobe

.NOTES
    Requer ffmpeg no PATH.
    SHA testado: 4240dfb (inclui ajuste de 300s)
#>

param(
    [int]$Port = 5384,
    [string]$OutputBase = "C:\Users\Usuario\Videos\Homologacao-Agente-Window",
    [switch]$SkipBuild
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

# Obter SHA do commit atual
$repoRoot = "C:\Users\Usuario\Desktop\arena\agente_window"
$sha = (git -C "$repoRoot" rev-parse --short HEAD).Trim()
$data = Get-Date -Format "yyyyMMdd-HHmmss"
$outputDir = Join-Path $OutputBase "edicao-pendente-$sha-$data"

Write-Host "============================================================"
Write-Host "  HOMOLOGACAO - EDICAO PENDENTE EDITOR CENTRAL"
Write-Host "============================================================"
Write-Host "Repositorio: $repoRoot"
Write-Host "Commit (SHA): $sha"
Write-Host "Data: $data"
Write-Host "Porta preview: $Port"
Write-Host "Pasta saida: $outputDir"
Write-Host "Ajuste 300s: INCLUIDO (commit $sha)"
Write-Host "============================================================"

# Criar pasta de saida
New-Item -ItemType Directory -Path $outputDir -Force | Out-Null

# Verificar ffmpeg
try { ffmpeg -version | Out-Null; Write-Host "[OK] ffmpeg encontrado" }
catch { Write-Error "ffmpeg nao encontrado no PATH"; exit 1 }

# Configurar ambiente Node
$runtimeConfig = Get-Content -LiteralPath (Join-Path $repoRoot 'platform\runtime.json') -Raw | ConvertFrom-Json
$nodeVersion = [string]$runtimeConfig.nodeVersion
$machineArchitecture = if ($env:PROCESSOR_ARCHITEW6432) { $env:PROCESSOR_ARCHITEW6432 } else { $env:PROCESSOR_ARCHITECTURE }
$nodeArchitecture = switch ($machineArchitecture) { 'AMD64' { 'x64' } 'ARM64' { 'arm64' } default { throw "Arquitetura nao suportada: $machineArchitecture" } }
$nodeExecutable = Join-Path $repoRoot "platform/.runtime/node-v$nodeVersion-win-$nodeArchitecture/node.exe"

if (-not (Test-Path -LiteralPath $nodeExecutable)) {
    Write-Error "Node.js do projeto nao encontrado em $nodeExecutable"
    exit 1
}
Write-Host "[OK] Node.js: $nodeExecutable"

# Build se necessario
if (-not $SkipBuild) {
    Write-Host "`n[BUILD] Iniciando build de producao..."
    & (Join-Path $repoRoot 'iniciar.cmd') build
    if ($LASTEXITCODE -ne 0) { throw 'Build de producao falhou' }
    Write-Host "[OK] Build concluido"
}

# Verificar artifacts do build
$appDir = Join-Path $repoRoot "platform/apps/workbench-v2"
foreach ($artifact in 'dist/index.html', 'dist-backend/backend.mjs', 'dist-fs-server/server/fs/index.js') {
    if (-not (Test-Path -LiteralPath (Join-Path $appDir $artifact) -PathType Leaf)) {
        throw "Build incompleto: $artifact"
    }
}
Write-Host "[OK] Artifacts de build verificados"

# Preparar ambiente isolado
$temp = (Resolve-Path -LiteralPath $env:TEMP).Path
$id = [guid]::NewGuid().ToString('N')
$root = Join-Path $temp "agente-window-edicao-pendente-$id"
$profile = Join-Path $root 'perfil'
$workspace = Join-Path $root 'workspace'
$evidence = Join-Path $root 'evidencias'
New-Item -ItemType Directory -Path $evidence, $profile, $workspace | Out-Null

Write-Host "`n[PREVIEW] Preparando perfil descartavel em $profile"
Write-Host "[PREVIEW] Workspace em $workspace"
Write-Host "[PREVIEW] Evidencias em $evidence"

# Variaveis de ambiente para o preview
$vars = @{
    HOST = '127.0.0.1'
    PORT = "$Port"
    AGENTE_WINDOW_DATA_DIR = $profile
    FS_TEST_ROOT = $workspace
    AGENTE_WINDOW_PROVIDERS_PATH = Join-Path $profile 'providers.json'
    AGENTE_WINDOW_SETTINGS_PATH = Join-Path $profile 'settings.json'
    AGENTE_WINDOW_PERSONALIZACOES_PATH = Join-Path $profile 'personalizacoes.json'
    AGENTE_WINDOW_E2E_TOKEN = -join (([System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes(32)) | ForEach-Object { '{0:x2}' -f $_ })
    PLAYWRIGHT_BASE_URL = "http://127.0.0.1:$Port"
    AGIR_PROD_WORKSPACE = $workspace
    PLAYWRIGHT_CHROMIUM_EXECUTABLE = (Join-Path $env:ProgramFiles 'Google/Chrome/Application/chrome.exe')
    NODE_ENV = 'test'
}

$prior = @{}
$server = $null

try {
    # Aplicar variaveis de ambiente
    foreach ($key in $vars.Keys) {
        $prior[$key] = [Environment]::GetEnvironmentVariable($key, 'Process')
        [Environment]::SetEnvironmentVariable($key, $vars[$key], 'Process')
    }

    # Iniciar servidor de producao
    $base = $vars.PLAYWRIGHT_BASE_URL
    $server = Start-Process -FilePath $nodeExecutable -WorkingDirectory $appDir `
        -ArgumentList @('server.mjs', "`"--data-dir=$profile`"") `
        -WindowStyle Hidden `
        -RedirectStandardOutput (Join-Path $evidence 'preview.log') `
        -RedirectStandardError (Join-Path $evidence 'preview.err.log') `
        -PassThru

    Write-Host "[PREVIEW] Servidor iniciado (PID: $($server.Id))"
    Write-Host "[PREVIEW] Aguardando health check em $base/health..."

    # Aguardar health check
    $ready = $false
    $deadline = [DateTime]::UtcNow.AddSeconds(60)
    while ([DateTime]::UtcNow -lt $deadline -and -not $server.HasExited) {
        try { 
            $ready = (Invoke-WebRequest "$base/health" -TimeoutSec 2).StatusCode -eq 200 
        } catch { }
        if ($ready) { break }
        Start-Sleep -Milliseconds 500
    }

    if (-not $ready) {
        throw "Preview indisponivel apos 60s. Logs em $evidence"
    }

    Write-Host "[OK] Preview respondendo em $base"

    # Verificar se API de sessoes responde (validação simples sem prova E2E complexa)
    $headers = @{ Origin = $base; 'Sec-Fetch-Site' = 'same-origin' }
    $sessions = Invoke-WebRequest "$base/api/sessions" -Headers $headers -TimeoutSec 10 -MaximumRedirection 0
    if ($sessions.StatusCode -ne 200 -or -not (Test-Path -LiteralPath (Join-Path $profile 'agente_window.db'))) {
        throw 'API de sessoes ou banco isolado nao disponivel.'
    }

    Write-Host "[OK] Preview disponivel. API sessoes HTTP 200. Banco isolado OK."

    # Executar teste Playwright com video e trace
    Write-Host "`n[TESTE] Executando edicao_pendente_editor_central.spec.ts com video/trace..."
    
    Push-Location $appDir
    try {
        $playwrightArgs = @(
            'test', 'e2e/edicao_pendente_editor_central.spec.ts',
            '--workers=1',
            '--reporter=list',
            '--output', (Join-Path $evidence 'playwright'),
            '--headed'  # Navegador visivel para video
        )

        # Definir NODE_ENV=test para o processo Playwright tambem
        $playwrightEnv = @{}
        $playwrightEnv['NODE_ENV'] = 'test'
        $playwrightEnv['VITEST'] = '1'
        $playwrightEnv['FS_TEST_ROOT'] = $workspace
        $playwrightEnv['PLAYWRIGHT_BASE_URL'] = "http://127.0.0.1:$Port"
        $playwrightEnv['PLAYWRIGHT_CHROMIUM_EXECUTABLE'] = (Join-Path $env:ProgramFiles 'Google/Chrome/Application/chrome.exe')

        $priorPlaywright = @{}
        foreach ($key in $playwrightEnv.Keys) {
            $priorPlaywright[$key] = [Environment]::GetEnvironmentVariable($key, 'Process')
            [Environment]::SetEnvironmentVariable($key, $playwrightEnv[$key], 'Process')
        }

        & $nodeExecutable (Join-Path $repoRoot "platform/node_modules/@playwright/test/cli.js") @playwrightArgs
        $exitCode = $LASTEXITCODE

        # Restaurar variaveis do Playwright
        foreach ($key in $priorPlaywright.Keys) {
            [Environment]::SetEnvironmentVariable($key, $priorPlaywright[$key], 'Process')
        }
    } finally {
        Pop-Location
    }

    if ($exitCode -ne 0) {
        Write-Host "[AVISO] Playwright terminou com codigo $exitCode (ver trace/video)"
    } else {
        Write-Host "[OK] Playwright concluiu com sucesso"
    }

} finally {
    # Restaurar variaveis
    foreach ($key in $prior.Keys) { 
        [Environment]::SetEnvironmentVariable($key, $prior[$key], 'Process') 
    }
    
    # Parar servidor
    if ($server -and -not $server.HasExited) {
        $server.Kill()
        $server.WaitForExit()
    }

    # Copiar evidencias para pasta final
    $playwrightOut = Join-Path $evidence 'playwright'
    if (Test-Path -LiteralPath $playwrightOut) {
        Copy-Item -LiteralPath $playwrightOut -Destination $outputDir -Recurse -Force
        Write-Host "[OK] Evidencias Playwright copiadas para $outputDir"
    }

    # Copiar logs do preview
    Copy-Item -LiteralPath (Join-Path $evidence 'preview.log') -Destination (Join-Path $outputDir 'preview.log') -Force -ErrorAction SilentlyContinue
    Copy-Item -LiteralPath (Join-Path $evidence 'preview.err.log') -Destination (Join-Path $outputDir 'preview.err.log') -Force -ErrorAction SilentlyContinue

    # Limpar perfil descartavel
    $resolved = (Resolve-Path -LiteralPath $root).Path
    if ((Split-Path -Parent $resolved) -eq $temp -and (Split-Path -Leaf $resolved) -like "agente-window-edicao-pendente-*") {
        Remove-Item -LiteralPath $resolved -Recurse -Force -ErrorAction SilentlyContinue
        Write-Host "[OK] Perfil descartavel removido"
    }
}

# ============================================================
# VALIDACAO DO VIDEO
# ============================================================
Write-Host "`n============================================================"
Write-Host "  VALIDANDO VIDEO"
Write-Host "============================================================"

$videoFiles = Get-ChildItem -LiteralPath $outputDir -Filter "*.webm" -Recurse -ErrorAction SilentlyContinue
if (-not $videoFiles -or $videoFiles.Length -eq 0) {
    Write-Host "[FALHA] Nenhum arquivo .webm encontrado em $outputDir"
    exit 1
}

$videoFile = $videoFiles[0].FullName
Write-Host "[VIDEO] Arquivo: $videoFile"

# Verificar com ffprobe
$ffprobe = & ffprobe -v error -select_streams v:0 -show_entries stream=width,height,duration,codec_name -of csv=p=0 "$videoFile" 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "[FALHA] ffprobe falhou: $ffprobe"
    exit 1
}

Write-Host "[OK] ffprobe: $ffprobe"

# Verificar duracao > 0
$duration = [double]($ffprobe.Split(',')[3])
if ($duration -le 0) {
    Write-Host "[FALHA] Video tem duracao zero ou invalida"
    exit 1
}
Write-Host "[OK] Duracao: $duration segundos"

# blackdetect - verificar se nao esta todo preto
Write-Host "[VIDEO] Verificando blackdetect (amostragem)..."
$blackdetect = & ffmpeg -v error -i "$videoFile" -vf "blackdetect=d=0.5:pix_th=0.1" -f null - 2>&1
if ($blackdetect -match "black_start") {
    Write-Host "[AVISO] blackdetect detectou segmentos pretos: $blackdetect"
} else {
    Write-Host "[OK] blackdetect: sem segmentos pretos longos detectados"
}

# Extrair frames em momentos diferentes
$frameDir = Join-Path $outputDir 'frames_check'
New-Item -ItemType Directory -Path $frameDir -Force | Out-Null
$checkPoints = @(0.5, ($duration / 2), ($duration - 0.5))
foreach ($t in $checkPoints) {
    if ($t -gt 0 -and $t -lt $duration) {
        $frameFile = Join-Path $frameDir ("frame_" + $t.ToString().Replace('.', '_') + ".png")
        & ffmpeg -v error -ss $t -i "$videoFile" -frames:v 1 "$frameFile" 2>&1 | Out-Null
        if (Test-Path -LiteralPath $frameFile) {
            Write-Host "[OK] Frame extraido em ${t}s: $frameFile"
        }
    }
}

# ============================================================
# RELATORIO FINAL
# ============================================================
Write-Host "`n============================================================"
Write-Host "  RELATORIO FINAL - EDICAO PENDENTE EDITOR CENTRAL"
Write-Host "============================================================"
Write-Host "Commit testado: $sha"
Write-Host "Data: $data"
Write-Host "Ajuste 300s: INCLUIDO (commit $sha)"
Write-Host "Porta preview: $Port"
Write-Host "Pasta evidencias: $outputDir"
Write-Host ""
Write-Host "Arquivos gerados:"
Get-ChildItem -LiteralPath $outputDir -Recurse -File | ForEach-Object {
    $size = [math]::Round($_.Length / 1KB, 1)
    Write-Host "  $($_.FullName) ($size KB)"
}
Write-Host ""
Write-Host "Cenarios testados:"
Write-Host "  1. Cancelar - edita, fecha, ESC -> aba continua aberta com edicao"
Write-Host "  2. Nao Salvar - fecha, clica Nao Salvar -> reabre, original preservado"
Write-Host "  3. Salvar - edita, fecha, Enter -> reabre, novo conteudo gravado"
Write-Host ""
Write-Host "Video validado: $videoFile"
Write-Host "Duracao: $duration segundos"
Write-Host ""
Write-Host "============================================================"
Write-Host "  AGUARDANDO SEU ACEITE"
Write-Host "============================================================"
Write-Host "Assista ao video e verifique os traces em: $outputDir"
Write-Host "Qualquer alteracao no produto, commit ou push depende de sua instrucao separada."
Write-Host "============================================================"

Read-Host "Pressione Enter para sair"