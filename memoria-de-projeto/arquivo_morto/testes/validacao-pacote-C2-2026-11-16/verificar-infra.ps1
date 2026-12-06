param([string]$Pacote,[string]$Evidencias)
$ErrorActionPreference='Stop'
$tokens=$null;$errors=$null
$ast=[System.Management.Automation.Language.Parser]::ParseFile(($Pacote+'/VALIDAR_C2_WINDOWS.ps1'),[ref]$tokens,[ref]$errors)
if($errors.Count){throw ($errors|Out-String)}
foreach($nome in @('Rel','Assertions','LintIssues','NovosItens')){
  $f=$ast.FindAll({param($n) $n -is [System.Management.Automation.Language.FunctionDefinitionAst]},$true)|Where-Object Name -eq $nome
  if(@($f).Count -ne 1){throw "Funcao $nome ausente/duplicada"}
  . ([scriptblock]::Create($f.Extent.Text))
}
if((Rel 'C:\clone\src\pasta\teste.ts') -ne 'src/pasta/teste.ts'){throw 'Falha normalizacao Windows'}
if((Rel '/home/clone/src/pasta/teste.ts') -ne 'src/pasta/teste.ts'){throw 'Falha normalizacao POSIX'}
if(@(NovosItens @('a','a') @('a','a')).Count -ne 0){throw 'Comparador inventa ocorrencia'}
if(@(NovosItens @('a') @('a','a','b')).Count -ne 2){throw 'Comparador perde duplicata'}
if(@(NovosItens @() @('novo')).Count -ne 1){throw 'Comparador vazio falhou'}
if(@(NovosItens @('a') @()).Count -ne 0){throw 'Comparador remoção falhou'}
'Parser PowerShell 5.1 e seis verificacoes de helpers: OK'
$ErrorActionPreference='Continue'
& powershell.exe -NoProfile -ExecutionPolicy Bypass -File ($Pacote+'/VALIDAR_C2_WINDOWS.ps1') -Repositorio 'C:/Users/Usuario/Desktop/arena/agente_window' -Modo Foco -Evidencias ($Evidencias+'/negativo-preflight') *> ($Evidencias+'/preflight.log')
$rc=$LASTEXITCODE
$ErrorActionPreference='Stop'
$log=Get-Content -LiteralPath ($Evidencias+'/preflight.log') -Raw
if($rc -eq 0 -or $log -notmatch 'Teste C-2 obrigatorio ausente: src/__tests__/c2Composer.test.tsx'){throw 'Preflight nao recusou implementacao ausente como esperado'}
'Negativo real: C-2 ausente recusada antes de rodar testes: OK'
'Nenhum teste ou implementacao C-2 foi executado.'
