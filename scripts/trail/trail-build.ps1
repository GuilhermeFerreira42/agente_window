<#
.SYNOPSIS
    Constrói o grafo de contexto Trail para o Agents Window (workbench-v2).
    Usa o Trail CLI global (@trailhq/trail-code).

.DESCRIPTION
    Executa `trail build` na pasta platform/apps/workbench-v2.
    O grafo fica em ~/.trail/ (local, não versionado).

.EXAMPLE
    .\trail-build.ps1
#>

param()

$ErrorActionPreference = "Stop"

# Caminhos do projeto
$repoRoot = "C:\Users\Usuario\Desktop\arena\agente_window"
$workbenchPath = Join-Path $repoRoot "platform\apps\workbench-v2"

Write-Host "Trail Build - Agents Window" -ForegroundColor Cyan
Write-Host "Repo: $repoRoot" -ForegroundColor Gray
Write-Host "Workbench: $workbenchPath" -ForegroundColor Gray
Write-Host ""

# Verifica se trail está disponível
$trailCheck = Get-Command trail -ErrorAction SilentlyContinue
if (-not $trailCheck) {
    Write-Error "Trail CLI não encontrado. Instale com: npm install -g @trailhq/trail-code"
    exit 1
}

Write-Host "Trail encontrado: $($trailCheck.Source)" -ForegroundColor Gray
Write-Host ""

# Executa trail build
Write-Host "Executando: trail build" -ForegroundColor Green
Write-Host ""

Set-Location $workbenchPath
trail build

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "Trail build concluído com sucesso!" -ForegroundColor Green
    Write-Host "Grafo salvo em: ~/.trail/" -ForegroundColor Gray
} else {
    Write-Error "Falha no trail build"
    exit 1
}