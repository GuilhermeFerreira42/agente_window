<#
.SYNOPSIS
    Busca quem chama um símbolo no grafo Trail (callers).

.DESCRIPTION
    Wrapper para `trail callers <symbol>` usando o Trail CLI global.
    Use --direction out para ver o que a função chama.

.PARAMETER Symbol
    Nome do símbolo para buscar (função, classe, tipo, etc.)

.PARAMETER Direction
    Direção: "in" (quem chama, padrão) ou "out" (o que chama)

.EXAMPLE
    .\trail-find.ps1 getDatabase
    .\trail-find.ps1 "isWorking"
    .\trail-find.ps1 onStop -Direction out
#>

param(
    [Parameter(Mandatory=$true, Position=0)]
    [string]$Symbol,
    [Parameter(Position=1)]
    [ValidateSet("in", "out")]
    [string]$Direction = "in"
)

$ErrorActionPreference = "Stop"

$repoRoot = "C:\Users\Usuario\Desktop\arena\agente_window"
$workbenchPath = Join-Path $repoRoot "platform\apps\workbench-v2"

$trailCheck = Get-Command trail -ErrorAction SilentlyContinue
if (-not $trailCheck) {
    Write-Error "Trail CLI não encontrado. Instale com: npm install -g @trailhq/trail-code"
    exit 1
}

Set-Location $workbenchPath
trail callers $Symbol --direction $Direction