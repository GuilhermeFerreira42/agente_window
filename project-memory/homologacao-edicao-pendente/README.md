# Homologação - Edição Pendente no Editor Central

## Objetivo
Executar teste de homologação do cenário "edição pendente" no editor central (não no anexo lateral) usando build de produção isolado, gravando vídeo e trace do Playwright para aceite do usuário.

## Contexto
- **Commit SHA**: `4240dfb` (branch `arena`) - inclui ajuste de timeout de 60s para 300s no modo Agente
- **Teste**: 3 cenários - Cancelar (ESC), Não Salvar (clique), Salvar (Enter)
- **Evidências**: `C:\Users\Usuario\Videos\Homologacao-Agente-Window\edicao-pendente-4240dfb-{timestamp}\`
- **Validação**: ffprobe (duração, frames, não todo preto)

## Arquivos Principais

### 1. Test Spec (Playwright)
`platform/apps/workbench-v2/e2e/edicao_pendente_editor_central.spec.ts`
- Testa as 3 escolhas do diálogo ao fechar aba suja no editor central
- Usa helper de teste exposto no App.tsx (`__testOpenCentralFileTab`)
- Cria arquivos temporários únicos por cenário no workspace isolado (`FS_TEST_ROOT`)

### 2. Runner Script (Windows PowerShell)
`executar-homologacao-edicao-pendente.ps1`
- Build de produção
- Preview isolado (porta dedicada, perfil descartável)
- Executa Playwright com `video: 'on'` e `trace: 'on'`
- Copia evidências para pasta final
- Valida vídeo com ffprobe

### 3. App.tsx - Test Helper
`platform/apps/workbench-v2/src/App.tsx` (linhas ~1093-1111)
```typescript
// TEST-ONLY: Expor helper para abrir arquivo no editor central (homologação)
useEffect(() => {
  ;(window as any).__testOpenCentralFileTab = async (filePath: string, fileName: string, content?: string) => {
    return openEditorTab('file', { title: fileName, path: filePath, content, isRealFile: true })
  }
  return () => { delete (window as any).__testOpenCentralFileTab }
}, [openEditorTab])
```

## Estado Atual (2026-12-10)

### ✅ Funcionando
- Build de produção passa
- Preview isolado inicia corretamente
- Test helper `__testOpenCentralFileTab` disponível no browser
- Arquivos criados no workspace isolado via API `/fs/createFile`
- Abas abertas no editor central (não no anexo lateral)

### ⚠️ Pendente - Dirty State não detectado
**Problema**: Após digitar no Monaco, a aba não recebe classe `is-dirty` nem mostra o dirty dot.

**Possíveis causas**:
1. Conteúdo não carregado completamente no Monaco antes da digitação
2. Debounce do dirty state maior que o wait do teste
3. `isRealFile: true` não propagando corretamente para o hook de abas nativas
4. Monaco editor não focado corretamente

**Tentativas feitas**:
- Aumentar waits (2000ms → 3000ms)
- `Control+A` + `Delete` + digitar (vs `Control+Home` + digitar)
- Verificar conteúdo carregado antes de digitar (`await expect(viewLines).toContainText()`)
- `await page.waitForTimeout(2000)` após abrir arquivo

### 🔍 Próximos Passos para Debug
1. Verificar trace.zip do Playwright para ver estado real do Monaco
2. Adicionar `console.log` no hook `useFaixaDeAbasNativas` para ver dirty state
3. Verificar se `EditorTab` tem campo `dirty` sendo setado
4. Testar se `page.keyboard.press('Control+S')` força save/dirty

## Como Executar na Arena (Debian)

O ambiente Arena roda em **Debian/Linux**, não Windows. Adaptações necessárias:

### Script Adaptado para Debian (`executar-homologacao-debian.sh`)
```bash
#!/bin/bash
set -euo pipefail

REPO_ROOT="/workspace/arena/agente_window"
SHA=$(cd "$REPO_ROOT" && git rev-parse --short HEAD)
DATE=$(date +%Y%m%d-%H%M%S)
OUTPUT_DIR="/workspace/Videos/Homologacao-Agente-Window/edicao-pendente-$SHA-$DATE"
PORT=5384

mkdir -p "$OUTPUT_DIR"

# Build
cd "$REPO_ROOT/platform/apps/workbench-v2"
npm run build

# Preview isolado
TEMP_DIR=$(mktemp -d -t agente-window-edicao-pendente-XXXXXX)
PROFILE="$TEMP_DIR/perfil"
WORKSPACE="$TEMP_DIR/workspace"
EVIDENCE="$TEMP_DIR/evidencias"
mkdir -p "$PROFILE" "$WORKSPACE" "$EVIDENCE"

export HOST=127.0.0.1
export PORT=$PORT
export AGENTE_WINDOW_DATA_DIR="$PROFILE"
export FS_TEST_ROOT="$WORKSPACE"
export NODE_ENV=test
export VITEST=1
export PLAYWRIGHT_BASE_URL="http://127.0.0.1:$PORT"
export PLAYWRIGHT_CHROMIUM_EXECUTABLE="/usr/bin/chromium"

# Start server
node dist-backend/backend.mjs --data-dir="$PROFILE" > "$EVIDENCE/preview.log" 2>&1 &
SERVER_PID=$!

# Wait for health
for i in {1..60}; do
  if curl -sf "http://127.0.0.1:$PORT/health" >/dev/null; then break; fi
  sleep 1
done

# Run Playwright
cd "$REPO_ROOT/platform/apps/workbench-v2"
npx playwright test e2e/edicao_pendente_editor_central.spec.ts \
  --workers=1 \
  --reporter=list \
  --output="$EVIDENCE/playwright" \
  --headed

EXIT_CODE=$?

# Cleanup
kill $SERVER_PID 2>/dev/null || true

# Copy evidence
cp -r "$EVIDENCE/playwright" "$OUTPUT_DIR/"
cp "$EVIDENCE/preview.log" "$OUTPUT_DIR/" 2>/dev/null || true

# Validate video
VIDEO=$(find "$OUTPUT_DIR" -name "*.webm" | head -1)
if [ -n "$VIDEO" ]; then
  ffprobe -v error -select_streams v:0 -show_entries stream=width,height,duration,codec_name -of csv=p=0 "$VIDEO"
  # Check not all black
  ffprobe -v error -select_streams v:0 -show_frames -show_entries frame=pict_type -of csv=p=0 "$VIDEO" | grep -q "I\|P" && echo "OK: Video has content" || echo "WARN: Video may be all black"
else
  echo "ERROR: No video file found"
  exit 1
fi

exit $EXIT_CODE
```

### Comando para a Arena
```bash
cd /workspace/arena/agente_window && bash project-memory/homologacao-edicao-pendente/executar-homologacao-debian.sh
```

## Automatização de Respostas IA (Sem API Key)

Como a Arena não tem chave de API, use **Playwright para automatizar interações** com a IA:

```typescript
// No test spec, ao invés de chamar API de IA:
// await page.getByRole('button', { name: 'Enviar para IA' }).click()
// await page.locator('[data-testid="ai-response"]').waitFor()

// Use fixtures/mocks ou respostas pré-gravadas:
// test.use({ 
//   aiResponse: { action: 'save', reason: 'User pressed Enter' } 
// })
```

## Estrutura de Pastas
```
project-memory/homologacao-edicao-pendente/
├── README.md                    # Este arquivo
├── edicao_pendente_editor_central.spec.ts
├── executar-homologacao-edicao-pendente.ps1   # Windows original
├── executar-homologacao-debian.sh             # Linux/Debian (criar)
├── App.tsx                      # Snapshot das mudanças
└── traces/                      # Traces do Playwright (opcional)
```

## Referências
- `docs/03 - Arquitetura.md` - Arquitetura do editor central vs anexo lateral
- `docs/08 - Testes.md` - Padrões de teste E2E
- `docs/09 - Build e Deploy.md` - Build de produção e preview isolado
- `platform/scripts/preview-isolado.ps1` - Referência de preview isolado