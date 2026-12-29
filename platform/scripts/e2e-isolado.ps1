#!/usr/bin/env pwsh
# ============================================================================
# platform/scripts/e2e-isolado.ps1 — roda E2E SEM tocar no estado do app real.
#
# POR QUE EXISTE (defeito medido, D167):
#   Os specs E2E rodam contra o MESMO servidor do app (`baseURL 127.0.0.1:5174`)
#   e gravavam em `~/.agente_window/agente_window.db`, que é o banco do produto.
#   Medido antes deste script: rodei `e2e/diff_sem_travar.spec.ts` com 2 sessões
#   no banco e saí com 3 — a nova, "DIFF-TRAVA reclick", apontando para
#   `/tmp/diff-travar-ws`, pasta que o spec cria e APAGA no fim.
#   Efeito no app do usuário, reproduzido: árvore vazia (0 nós), `400
#   invalid_workspace: ENOENT ... /tmp/diff-travar-ws` e o agente recusando com
#   "A pasta de trabalho da sessão não está acessível. Escolha a pasta de novo."
#   Ou seja: um teste antigo deixava o produto quebrado para quem abrisse depois.
#
# O QUE FAZ:
#   Sobe o Vite com `AGENTE_WINDOW_DATA_DIR` apontando para uma pasta descartável
#   em $env:TEMP, roda os specs pedidos e apaga a pasta ao final. Não encosta em
#   `~/.agente_window`.
#
# USO:
#   pwsh platform/scripts/e2e-isolado.ps1 e2e/sessao_14d_commit_input.spec.ts
#   pwsh platform/scripts/e2e-isolado.ps1              # suíte inteira (pesada)
# ============================================================================
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$projectRoot = Resolve-Path (Join-Path (Split-Path $PSScriptRoot -Parent) '..')
$nodeBin = Join-Path $projectRoot 'platform\.runtime\node-v26.13.0-win-x64'
$env:PATH = "$nodeBin;$env:PATH"

$pasta = [IO.Path]::Combine($env:TEMP, "agente-window-e2e-$(Get-Random)")
New-Item -ItemType Directory -Path $pasta | Out-Null
$porta = if ($env:E2E_PORT) { $env:E2E_PORT } else { 5199 }
$env:AGENTE_WINDOW_DATA_DIR = $pasta
$env:AGENTE_WINDOW_E2E_TOKEN = -join ((1..32) | ForEach-Object { '{0:X2}' -f (Get-Random -Maximum 256) })
$env:AGENTE_WINDOW_PROVIDERS_PATH = if ($env:AGENTE_WINDOW_PROVIDERS_PATH) { $env:AGENTE_WINDOW_PROVIDERS_PATH } else { Join-Path $pasta 'providers.json' }
$env:TMPDIR = if ($env:TMPDIR) { $env:TMPDIR } else { $env:TEMP }

$script:vitePid = $null

function Limpar {
    if ($script:vitePid) { Stop-Process -Id $script:vitePid -Force -ErrorAction SilentlyContinue }
    if (Test-Path $pasta) { Remove-Item -Recurse -Force -Path $pasta -ErrorAction SilentlyContinue }
    Write-Host "[e2e-isolado] estado descartável apagado: $pasta"
}

try {
    Write-Host "[e2e-isolado] pasta de dados do teste: $pasta"
    Write-Host "[e2e-isolado] o banco real (~/.agente_window) NÃO será tocado."

    Set-Location (Join-Path $projectRoot 'platform\apps\workbench-v2')
    $viteLog = Join-Path $env:TEMP 'e2e-isolado-vite.log'
    $viteErrLog = Join-Path $env:TEMP 'e2e-isolado-vite-err.log'
    $viteProcess = Start-Process -FilePath (Join-Path $projectRoot 'platform\node_modules\.bin\vite.cmd') `
        -ArgumentList "--host 127.0.0.1 --port $porta --strictPort" `
        -RedirectStandardOutput $viteLog -RedirectStandardError $viteErrLog `
        -PassThru -WindowStyle Hidden
    $script:vitePid = $viteProcess.Id

    # espera o servidor responder (máx. 60 s)
    $i = 0
    while ($i -lt 60) {
        try {
            $response = Invoke-WebRequest -Uri "http://127.0.0.1:$porta/" -UseBasicParsing -TimeoutSec 2
            if ($response.StatusCode -eq 200) { break }
        } catch { }
        Start-Sleep -Seconds 1
        $i++
    }
    if ($i -ge 60) {
        Write-Error "[e2e-isolado] o servidor não subiu; log em $viteLog"
        exit 1
    }

    $env:PLAYWRIGHT_BASE_URL = "http://127.0.0.1:$porta"
    $env:PLAYWRIGHT_BROWSERS_PATH = if ($env:PLAYWRIGHT_BROWSERS_PATH) { $env:PLAYWRIGHT_BROWSERS_PATH } else { Join-Path $env:USERPROFILE '.cache\ms-playwright' }

    $playwrightArgs = @('test') + $args
    & (Join-Path $projectRoot 'platform\node_modules\.bin\playwright.cmd') @playwrightArgs
}
finally {
    Limpar
}