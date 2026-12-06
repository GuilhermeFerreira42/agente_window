$ErrorActionPreference = 'Stop'
& node (Join-Path $PSScriptRoot 'VALIDAR_C3B.mjs') @args
exit $LASTEXITCODE
