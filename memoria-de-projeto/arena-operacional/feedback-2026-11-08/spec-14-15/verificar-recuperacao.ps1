$ErrorActionPreference='Stop'
$arena='C:\Users\Usuario\Desktop\agente_window\arena'
$repo=Join-Path $arena 'agente_window'
$audit=Join-Path $arena 'arena-operacional\feedback-2026-11-08\spec-14-15'
$rec=Join-Path $arena 'recuperacao-2026-11-06'
$probe=Join-Path $audit 'restore-probe'
$bundleTmp=Join-Path $rec 'agente-window.bundle.tmp'
$tarTmp=Join-Path $rec 'operacional.tar.gz.tmp'
if ((Test-Path -LiteralPath $probe) -or (Test-Path -LiteralPath $bundleTmp) -or (Test-Path -LiteralPath $tarTmp)) {throw 'Destino temporário já existe; reconciliar antes de repetir.'}
$head=(& git -C $repo rev-parse HEAD).Trim()
$tree=(& git -C $repo rev-parse 'HEAD^{tree}').Trim()
& git -C $repo bundle create $bundleTmp --all
if ($LASTEXITCODE -ne 0) {throw 'bundle create falhou'}
& git -C $repo bundle verify $bundleTmp
if ($LASTEXITCODE -ne 0) {throw 'bundle verify falhou'}
& git clone --no-checkout $bundleTmp (Join-Path $probe 'codigo')
if ($LASTEXITCODE -ne 0) {throw 'clone falhou'}
$restoredHead=(& git -C (Join-Path $probe 'codigo') rev-parse HEAD).Trim()
$restoredTree=(& git -C (Join-Path $probe 'codigo') rev-parse 'HEAD^{tree}').Trim()
if (($restoredHead -ne $head) -or ($restoredTree -ne $tree)) {throw 'HEAD/tree restaurados divergem'}
& git -C (Join-Path $probe 'codigo') fsck --full
if ($LASTEXITCODE -ne 0) {throw 'fsck restauração falhou'}
Write-Output "PASS bundle completo restaurado: HEAD=$head tree=$tree"
& tar -czf $tarTmp --exclude='arena-operacional/auditoria-codex-2026-11-07/unitarios' --exclude='arena-operacional/auditoria-codex-2026-11-07/restore-probe' --exclude='arena-operacional/auditoria-codex-2026-11-07/inspecao/home' --exclude='arena-operacional/auditoria-codex-2026-11-07/inspecao/data' --exclude='arena-operacional/auditoria-codex-2026-11-07/testes/home' --exclude='arena-operacional/auditoria-codex-2026-11-07/testes/data' --exclude='arena-operacional/feedback-2026-11-08/unitarios' --exclude='arena-operacional/feedback-2026-11-08/restore-probe' --exclude='arena-operacional/feedback-2026-11-08/audio.wav' --exclude='arena-operacional/feedback-2026-11-08/frames' --exclude='arena-operacional/feedback-2026-11-08/referencia' --exclude='arena-operacional/feedback-2026-11-08/revisao-1312/restore-probe' --exclude='arena-operacional/feedback-2026-11-08/revisao-1312/frames' --exclude='arena-operacional/feedback-2026-11-08/revisao-1436/restore-probe' --exclude='arena-operacional/feedback-2026-11-08/revisao-1436/audio.wav' --exclude='arena-operacional/feedback-2026-11-08/revisao-1436/frames' --exclude='arena-operacional/feedback-2026-11-08/spec-14-15/restore-probe' -C $arena arena-operacional uploads
if ($LASTEXITCODE -ne 0) {throw 'tar create falhou'}
New-Item -ItemType Directory -Path (Join-Path $probe 'operacional') | Out-Null
& tar -xzf $tarTmp -C (Join-Path $probe 'operacional') 'arena-operacional/status.json' 'arena-operacional/dashboard-offline.html' 'arena-operacional/feedback-2026-11-08/spec-14-15/RELATORIO.md' 'arena-operacional/feedback-2026-11-08/spec-14-15/gate-final.json' 'arena-operacional/feedback-2026-11-08/spec-14-15/suplementar.json'
if ($LASTEXITCODE -ne 0) {throw 'tar restore falhou'}
foreach ($relative in @('status.json','dashboard-offline.html','feedback-2026-11-08/spec-14-15/RELATORIO.md','feedback-2026-11-08/spec-14-15/gate-final.json','feedback-2026-11-08/spec-14-15/suplementar.json')) {
 $original=Join-Path (Join-Path $arena 'arena-operacional') $relative
 $restored=Join-Path (Join-Path $probe 'operacional/arena-operacional') $relative
 if ((Get-FileHash -LiteralPath $original -Algorithm SHA256).Hash -ne (Get-FileHash -LiteralPath $restored -Algorithm SHA256).Hash) {throw "Hash divergente: $relative"}
}
Write-Output 'PASS tar restaurado: status, painel offline, relatório e gate focal idênticos por SHA256'
Move-Item -LiteralPath $bundleTmp -Destination (Join-Path $rec 'agente-window.bundle') -Force
Move-Item -LiteralPath $tarTmp -Destination (Join-Path $rec 'operacional.tar.gz') -Force
$resolvedProbe=(Resolve-Path -LiteralPath $probe).Path
$resolvedAudit=(Resolve-Path -LiteralPath $audit).Path
if (($resolvedProbe -ne (Join-Path $resolvedAudit 'restore-probe')) -or (-not $resolvedProbe.StartsWith($resolvedAudit+'\',[StringComparison]::OrdinalIgnoreCase))) {throw 'Probe fora do destino permitido'}
Remove-Item -LiteralPath $resolvedProbe -Recurse -Force
Get-FileHash -LiteralPath (Join-Path $rec 'agente-window.bundle'),(Join-Path $rec 'operacional.tar.gz') -Algorithm SHA256 | Format-Table -AutoSize
Write-Output 'PASS recuperação existente atualizada; probe temporário próprio removido; nenhum backup adicional criado'


