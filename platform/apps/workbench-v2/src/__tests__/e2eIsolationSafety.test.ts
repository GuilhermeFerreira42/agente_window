import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const helpers = readFileSync(join(process.cwd(), 'e2e', 'helpers.ts'), 'utf8')
const app = readFileSync(join(process.cwd(), 'src', 'App.tsx'), 'utf8')
const stopService = readFileSync(join(process.cwd(), 'src', 'services', 'sessions', 'pararExecucoes.ts'), 'utf8')

describe('isolamento do seed Playwright', () => {
  it('não lista nem exclui sessões e exige um perfil descartável autorizado', () => {
    expect(helpers).not.toMatch(/\.request\.delete\b|\/api\/sessions\b.*DELETE|method:\s*["']DELETE["']/)
    expect(helpers).not.toMatch(/\.request\.get\([^\n]*\/api\/sessions/)
    expect(helpers).toContain("process.env.PLAYWRIGHT_ISOLATED_PROFILE !== '1'")
    expect(helpers).toContain('process.env.AGENTE_WINDOW_DATA_DIR')
  })

  it('liga Parar à origem session/chat e limpa só o timer desse chat', () => {
    expect(app).toContain('onStop={() => handleStop(session.id, sessionChatId)}')
    expect(app).toContain('const key = `${sessionId}:${chatId}`')
    expect(stopService).toContain('portas.limparTemporizadores(sessionId, chatId)')
  })
})
