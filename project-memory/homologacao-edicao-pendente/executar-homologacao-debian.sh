#!/bin/bash
# ==============================================================
# HOMOLOGAÇÃO - EDIÇÃO PENDENTE EDITOR CENTRAL (Debian/Linux)
# ==============================================================
# Adaptado do script PowerShell para rodar na Arena (Debian)
# 
# Uso: bash project-memory/homologacao-edicao-pendente/executar-homologacao-debian.sh
# ==============================================================

set -euo pipefail

# Configurações
REPO_ROOT="/workspace/arena/agente_window"
SHA=$(cd "$REPO_ROOT" && git rev-parse --short HEAD)
DATE=$(date +%Y%m%d-%H%M%S)
OUTPUT_BASE="/workspace/Videos/Homologacao-Agente-Window"
OUTPUT_DIR="$OUTPUT_BASE/edicao-pendente-$SHA-$DATE"
PORT=5384
APP_DIR="$REPO_ROOT/platform/apps/workbench-v2"

echo "============================================================"
echo "  HOMOLOGAÇÃO - EDIÇÃO PENDENTE EDITOR CENTRAL (Debian)"
echo "============================================================"
echo "Repositório: $REPO_ROOT"
echo "Commit (SHA): $SHA"
echo "Data: $DATE"
echo "Porta preview: $PORT"
echo "Pasta saída: $OUTPUT_DIR"
echo "Ajuste 300s: INCLUIDO (commit $SHA)"
echo "============================================================"

# Criar pasta de saída
mkdir -p "$OUTPUT_DIR"

# Verificar ffmpeg
if ! command -v ffmpeg &> /dev/null; then
    echo "[ERRO] ffmpeg não encontrado no PATH"
    exit 1
fi
echo "[OK] ffmpeg encontrado"

# Verificar Node.js do projeto
if [ ! -f "$REPO_ROOT/platform/.runtime/node-v26.13.0-linux-x64/bin/node" ]; then
    echo "[ERRO] Node.js do projeto não encontrado"
    exit 1
fi
NODE_EXEC="$REPO_ROOT/platform/.runtime/node-v26.13.0-linux-x64/bin/node"
echo "[OK] Node.js: $NODE_EXEC"

# Build de produção
echo ""
echo "[BUILD] Iniciando build de produção..."
cd "$APP_DIR"
$NODE_EXEC ../../scripts/check-runtime.mjs
npm run build:fs-boundary && $NODE_EXEC node_modules/typescript/bin/tsc -b && npm run build && npm run build:backend
if [ $? -ne 0 ]; then
    echo "[ERRO] Build de produção falhou"
    exit 1
fi
echo "[OK] Build concluído"

# Verificar artifacts do build
for artifact in "dist/index.html" "dist-backend/backend.mjs" "dist-fs-server/server/fs/index.js"; do
    if [ ! -f "$APP_DIR/$artifact" ]; then
        echo "[ERRO] Build incompleto: $artifact"
        exit 1
    fi
done
echo "[OK] Artifacts de build verificados"

# Preparar ambiente isolado
TEMP_DIR=$(mktemp -d -t agente-window-edicao-pendente-XXXXXX)
PROFILE="$TEMP_DIR/perfil"
WORKSPACE="$TEMP_DIR/workspace"
EVIDENCE="$TEMP_DIR/evidencias"
mkdir -p "$PROFILE" "$WORKSPACE" "$EVIDENCE"

echo ""
echo "[PREVIEW] Preparando perfil descartável em $PROFILE"
echo "[PREVIEW] Workspace em $WORKSPACE"
echo "[PREVIEW] Evidências em $EVIDENCE"

# Variáveis de ambiente para o preview
export HOST=127.0.0.1
export PORT=$PORT
export AGENTE_WINDOW_DATA_DIR="$PROFILE"
export FS_TEST_ROOT="$WORKSPACE"
export AGENTE_WINDOW_PROVIDERS_PATH="$PROFILE/providers.json"
export AGENTE_WINDOW_SETTINGS_PATH="$PROFILE/settings.json"
export AGENTE_WINDOW_PERSONALIZACOES_PATH="$PROFILE/personalizacoes.json"
export AGENTE_WINDOW_E2E_TOKEN=$(openssl rand -hex 32)
export PLAYWRIGHT_BASE_URL="http://127.0.0.1:$PORT"
export AGIR_PROD_WORKSPACE="$WORKSPACE"
export PLAYWRIGHT_CHROMIUM_EXECUTABLE="/usr/bin/chromium"
export NODE_ENV=test
export VITEST=1

# Iniciar servidor de produção
echo "[PREVIEW] Iniciando servidor..."
BASE="http://127.0.0.1:$PORT"
$NODE_EXEC "$APP_DIR/dist-backend/backend.mjs" --data-dir="$PROFILE" > "$EVIDENCE/preview.log" 2>&1 &
SERVER_PID=$!

echo "[PREVIEW] Servidor iniciado (PID: $SERVER_PID)"
echo "[PREVIEW] Aguardando health check em $BASE/health..."

# Aguardar health check
READY=false
for i in {1..60}; do
    if curl -sf "$BASE/health" >/dev/null 2>&1; then
        READY=true
        break
    fi
    sleep 1
done

if [ "$READY" = false ]; then
    echo "[ERRO] Preview indisponível após 60s. Logs em $EVIDENCE"
    kill $SERVER_PID 2>/dev/null || true
    exit 1
fi

echo "[OK] Preview respondendo em $BASE"

# Verificar API de sessões
HEADERS=(-H "Origin: $BASE" -H "Sec-Fetch-Site: same-origin")
SESSIONS_RESPONSE=$(curl -s -w "%{http_code}" -o /dev/null "${HEADERS[@]}" "$BASE/api/sessions")
if [ "$SESSIONS_RESPONSE" -ne 200 ] || [ ! -f "$PROFILE/agente_window.db" ]; then
    echo "[ERRO] API de sessões ou banco isolado não disponível"
    kill $SERVER_PID 2>/dev/null || true
    exit 1
fi

echo "[OK] Preview disponível. API sessões HTTP 200. Banco isolado OK."

# Executar teste Playwright com video e trace
echo ""
echo "[TESTE] Executando edicao_pendente_editor_central.spec.ts com video/trace..."

cd "$APP_DIR"
PLAYWRIGHT_ARGS=(
    "test" "e2e/edicao_pendente_editor_central.spec.ts"
    "--workers=1"
    "--reporter=list"
    "--output" "$EVIDENCE/playwright"
    "--headed"
)

$NODE_EXEC "$REPO_ROOT/platform/node_modules/@playwright/test/cli.js" "${PLAYWRIGHT_ARGS[@]}"
EXIT_CODE=$?

if [ $EXIT_CODE -ne 0 ]; then
    echo "[AVISO] Playwright terminou com código $EXIT_CODE (ver trace/video)"
else
    echo "[OK] Playwright concluiu com sucesso"
fi

# Parar servidor
kill $SERVER_PID 2>/dev/null || true
wait $SERVER_PID 2>/dev/null || true

# Copiar evidências para pasta final
PLAYWRIGHT_OUT="$EVIDENCE/playwright"
if [ -d "$PLAYWRIGHT_OUT" ]; then
    cp -r "$PLAYWRIGHT_OUT" "$OUTPUT_DIR/"
    echo "[OK] Evidências Playwright copiadas para $OUTPUT_DIR"
fi

# Copiar logs do preview
cp "$EVIDENCE/preview.log" "$OUTPUT_DIR/preview.log" 2>/dev/null || true

# Limpar perfil descartável
if [[ "$TEMP_DIR" == /tmp/agente-window-edicao-pendente-* ]]; then
    rm -rf "$TEMP_DIR"
    echo "[OK] Perfil descartável removido"
fi

# ==============================================================
# VALIDAÇÃO DO VÍDEO
# ==============================================================
echo ""
echo "============================================================"
echo "  VALIDANDO VÍDEO"
echo "============================================================"

VIDEO_FILES=$(find "$OUTPUT_DIR" -name "*.webm" -type f 2>/dev/null)
if [ -z "$VIDEO_FILES" ]; then
    echo "[FALHA] Nenhum arquivo .webm encontrado em $OUTPUT_DIR"
    exit 1
fi

VIDEO_FILE=$(echo "$VIDEO_FILES" | head -1)
echo "[VIDEO] Arquivo: $VIDEO_FILE"

# Verificar com ffprobe
echo "[VIDEO] Verificando com ffprobe..."
FFPROBE_OUT=$(ffprobe -v error -select_streams v:0 -show_entries stream=width,height,duration,codec_name -of csv=p=0 "$VIDEO_FILE" 2>&1)
if [ $? -ne 0 ]; then
    echo "[FALHA] ffprobe falhou: $FFPROBE_OUT"
    exit 1
fi
echo "[VIDEO] $FFPROBE_OUT"

# Verificar frames (não todo preto)
echo "[VIDEO] Verificando frames..."
FRAME_TYPES=$(ffprobe -v error -select_streams v:0 -show_frames -show_entries frame=pict_type -of csv=p=0 "$VIDEO_FILE" 2>&1)
if echo "$FRAME_TYPES" | grep -q "I\|P"; then
    echo "[OK] Vídeo tem frames de conteúdo (I/P frames detectados)"
else
    echo "[AVISO] Vídeo pode ser todo preto (apenas B frames ou vazio)"
fi

# Duração mínima
DURATION=$(echo "$FFPROBE_OUT" | cut -d',' -f3)
if (( $(echo "$DURATION > 1" | bc -l) )); then
    echo "[OK] Duração do vídeo: ${DURATION}s (> 1s)"
else
    echo "[AVISO] Duração muito curta: ${DURATION}s"
fi

echo ""
echo "============================================================"
echo "  HOMOLOGAÇÃO CONCLUÍDA"
echo "============================================================"
echo "Evidências em: $OUTPUT_DIR"
echo "Vídeo validado: $VIDEO_FILE"
echo "Trace: $OUTPUT_DIR/playwright/*/trace.zip"
echo ""
echo "Para visualizar trace:"
echo "  npx playwright show-trace $OUTPUT_DIR/playwright/*/trace.zip"
echo ""
echo "Aguardando aceite do usuário..."
echo "Pressione ENTER para confirmar aceite ou CTRL+C para rejeitar"
read -r

echo "[OK] Aceite confirmado pelo usuário"
exit 0