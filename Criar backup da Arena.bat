@echo off
setlocal
set "PYTHONUTF8=1"
set "PYTHONIOENCODING=utf-8"
set "BACKUP_CMD=import sys; from pathlib import Path; p=Path(sys.argv[1]); exec(compile(p.read_text(encoding='utf-8-sig').split('\n:CODIGO_PYTHON\n',1)[1],str(p),'exec'))"

py -3 -c "import sys; sys.exit(sys.version_info < (3, 10))" >nul 2>&1
if not errorlevel 1 goto com_launcher

python -c "import sys; sys.exit(sys.version_info < (3, 10))" >nul 2>&1
if not errorlevel 1 goto com_python

echo Python 3.10 ou posterior precisa estar disponivel para criar o ZIP.
set "BACKUP_STATUS=1"
goto terminar

:com_launcher
py -3 -c "%BACKUP_CMD%" "%~f0"
set "BACKUP_STATUS=%ERRORLEVEL%"
goto terminar

:com_python
python -c "%BACKUP_CMD%" "%~f0"
set "BACKUP_STATUS=%ERRORLEVEL%"

:terminar
if /i not "%~1"=="--no-pause" pause
exit /b %BACKUP_STATUS%

:CODIGO_PYTHON
from datetime import datetime
from pathlib import Path
import os
import re
import stat
import sys
import zipfile


PASTAS_RECRIAVEIS = {
    "node_modules", ".runtime", ".cache", ".npm", ".pnpm-store", ".vite",
    ".turbo", "__pycache__", ".pytest_cache", ".mypy_cache", ".ruff_cache",
    ".venv", "venv", ".tmp", "tmp", "temp",
}
SAIDAS_DO_PROJETO = {
    "dist", "dist-backend", "dist-fs-server", "coverage", "test-results",
    "playwright-report", "blob-report",
}
RUNTIME_NODE = re.compile(r"^node-v\d+\.\d+\.\d+-(win|linux|darwin)")
INSTALADOR_NODE = re.compile(r"^node-v\d.*\.(zip|7z|msi|exe|tar\.gz|tar\.xz)$")
ENTRADAS_OBRIGATORIAS = (
    "agente_window/.git/HEAD",
    "memoria-de-projeto/.git/HEAD",
    "memoria-de-projeto/ESTADO_ATUAL.md",
    "agente_window/iniciar.cmd",
    "agente_window/platform/package-lock.json",
)


def excluir(relativo, pasta):
    partes = tuple(parte.lower() for parte in relativo.parts)
    nome = partes[-1]
    if ".git" in partes:
        return False
    if pasta:
        return (
            nome in PASTAS_RECRIAVEIS
            or bool(RUNTIME_NODE.match(nome))
            or (partes[:2] == ("agente_window", "platform") and nome in SAIDAS_DO_PROJETO)
        )
    return (
        partes == ("memoria-de-projeto", "memoria-de-projeto.zip")
        or nome in {"node.exe", "nodejs.exe", "thumbs.db", ".ds_store"}
        or bool(INSTALADOR_NODE.match(nome))
        or nome.endswith((".tmp", ".swp", ".swo", ".pyc", ".pyo"))
        or nome.startswith(("npm-debug.log", "yarn-debug.log", "yarn-error.log", "pnpm-debug.log"))
    )


def listar(raiz, pasta):
    with os.scandir(pasta) as entradas:
        for entrada in entradas:
            caminho = Path(entrada.path)
            relativo = caminho.relative_to(raiz)
            diretorio = entrada.is_dir(follow_symlinks=False)
            if excluir(relativo, diretorio):
                continue
            atributos = entrada.stat(follow_symlinks=False).st_file_attributes
            if atributos & stat.FILE_ATTRIBUTE_REPARSE_POINT:
                continue
            yield caminho, relativo, diretorio
            if diretorio:
                yield from listar(raiz, caminho)


def criar_backup(raiz):
    for relativo in ENTRADAS_OBRIGATORIAS:
        if not (raiz / relativo).is_file():
            raise FileNotFoundError(f"Falta {relativo}. Coloque este BAT na raiz da pasta arena.")

    data = datetime.now().strftime("%Y-%m-%d-%H%M%S-%f")
    destino = raiz.parent / f"arena-backup-{data}.zip"
    parcial = destino.with_suffix(".zip.part")
    print(f"Criando {destino}", flush=True)
    total = 0
    try:
        with zipfile.ZipFile(parcial, "x", compression=zipfile.ZIP_DEFLATED,
                             compresslevel=3, allowZip64=True, strict_timestamps=False) as pacote:
            pacote.write(raiz, raiz.name)
            for caminho, relativo, pasta in listar(raiz, raiz):
                pacote.write(caminho, f"{raiz.name}/{relativo.as_posix()}")
                if not pasta:
                    total += 1
                    if total % 10000 == 0:
                        print(f"{total} arquivos compactados.", flush=True)

        print(f"{total} arquivos compactados. Verificando o ZIP...", flush=True)
        with zipfile.ZipFile(parcial) as pacote:
            for relativo in ENTRADAS_OBRIGATORIAS:
                pacote.getinfo(f"{raiz.name}/{relativo}")
            for entrada in pacote.infolist():
                relativo = Path(entrada.filename).relative_to(raiz.name)
                if relativo.parts and excluir(relativo, entrada.is_dir()):
                    raise RuntimeError(f"Exclusao incorreta: {entrada.filename}")
            problema = pacote.testzip()
            if problema is not None:
                raise RuntimeError(f"Entrada com erro de integridade: {problema}")

        parcial.rename(destino)
    except BaseException:
        parcial.unlink(missing_ok=True)
        raise
    print(f"ZIP verificado: {destino}")
    print(f"Tamanho: {destino.stat().st_size / 1024**2:.1f} MiB")


try:
    criar_backup(Path(sys.argv[1]).resolve().parent)
except (OSError, RuntimeError, KeyError, zipfile.BadZipFile) as erro:
    print(f"Falha ao criar o backup: {erro}", file=sys.stderr)
    sys.exit(1)
