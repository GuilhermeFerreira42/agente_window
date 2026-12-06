$ErrorActionPreference = 'Stop'
& node (Join-Path $PSScriptRoot 'VALIDAR_U1.mjs') @args
exit $LASTEXITCODE
