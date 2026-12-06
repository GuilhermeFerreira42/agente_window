$ErrorActionPreference = 'Stop'
& node (Join-Path $PSScriptRoot 'VALIDAR_C3A.mjs') @args
exit $LASTEXITCODE
