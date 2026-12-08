<#
.SYNOPSIS
    Mostra o mapa macro do projeto (diretórios, contagens, hubs).

.DESCRIPTION
    Wrapper para `trail map` usando o Trail CLI global.

.EXAMPLE
    .\trail-map.ps1
#>

param()

$ErrorActionPreference = "Stop"

$repoRoot = "C:\Users\Usuario\Desktop\arena\agente_window"
$workbenchPath = Join-Path $repoRoot "platform\apps\workbench-v2"

$trailCheck = Get-Command trail -ErrorAction SilentlyContinue
if (-not $trailCheck) {
    Write-Error "Trail CLI não encontrado. Instale com: npm install -g @trailhq/trail-code"
    exit 1
}

Set-Location $workbenchPath
trail map