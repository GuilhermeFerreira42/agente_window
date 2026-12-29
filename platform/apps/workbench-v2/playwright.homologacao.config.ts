// ============================================================================
// playwright.homologacao.config.ts — override TEMPORÁRIO só para a homologação
// "edição pendente" (2026-12-10). NÃO é parte do produto: criado para gravar
// vídeo e trace dos 3 cenários. Deriva do playwright.config.ts e só muda
// vídeo/trace/timeout. O spec executado é o commitado (3826f18).
// Uso: PLAYWRIGHT_BASE_URL=http://127.0.0.1:5384 node_modules/.bin/playwright test \
//        --config playwright.homologacao.config.ts e2e/edicao_pendente_editor_central.spec.ts
// ============================================================================
import { defineConfig } from '@playwright/test'
import base from './playwright.config'

export default defineConfig({
  ...base,
  timeout: 120000,
  retries: 0,
  workers: 1,
  use: {
    ...base.use,
    headless: true,
    video: 'on',
    trace: 'on',
  },
})
