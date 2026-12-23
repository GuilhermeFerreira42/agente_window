import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { e2eProfileProof } from '../server/session-persistence/e2eProfile'

const helpers = readFileSync(join(process.cwd(), 'e2e', 'helpers.ts'), 'utf8')
// O cartão de chat do usuário mora em components/ChatDaSessao.tsx (dono do
// destino session/chat); o App só renderiza. O wiring de Parar migrou junto —
// mesma realocação de asserção de origem do caso layoutDensity.
const chatDaSessao = readFileSync(join(process.cwd(), 'src', 'components', 'ChatDaSessao.tsx'), 'utf8')
// As portas de execução vivem no shell; o mapeamento limparTemporizadores →
// coordenador é feito lá (useComandosDeExecucao).
const comandosDeExecucao = readFileSync(join(process.cwd(), 'src', 'shell', 'useComandosDeExecucao.ts'), 'utf8')
const stopService = readFileSync(join(process.cwd(), 'src', 'services', 'sessions', 'pararExecucoes.ts'), 'utf8')
const coordenador = readFileSync(join(process.cwd(), 'src', 'services', 'sessions', 'execucaoDeConversa.ts'), 'utf8')

describe('isolamento do seed Playwright', () => {
  it('não lista nem exclui sessões e exige um perfil descartável autorizado', () => {
    expect(helpers).not.toMatch(/\.request\.delete\b|\/api\/sessions\b.*DELETE|method:\s*["']DELETE["']/)
    expect(helpers).not.toMatch(/\.request\.get\([^\n]*\/api\/sessions/)
    expect(helpers).toContain('process.env.AGENTE_WINDOW_DATA_DIR')
    expect(helpers.indexOf('attested?.proof !== expected')).toBeLessThan(helpers.indexOf('page.request.post'))
    expect(helpers).toContain('attested?.proof !== expected')
  })

  it('vincula a prova ao token, ao desafio e ao diretório real do servidor', async () => {
    const token = '1'.repeat(64)
    const challenge = 'a'.repeat(32)
    const proof = await e2eProfileProof(token, process.cwd(), challenge)
    expect(proof).toMatch(/^[a-f0-9]{64}$/)
    expect(await e2eProfileProof(token, join(process.cwd(), '.'), challenge)).toBe(proof)
    expect(await e2eProfileProof(token, join(process.cwd(), 'e2e'), challenge)).not.toBe(proof)
    expect(await e2eProfileProof(token, process.cwd(), 'b'.repeat(32))).not.toBe(proof)
    expect(await e2eProfileProof('2'.repeat(64), process.cwd(), challenge)).not.toBe(proof)
    expect(await e2eProfileProof(token, undefined, challenge)).toBeUndefined()
    expect(await e2eProfileProof(undefined, process.cwd(), challenge)).toBeUndefined()
  })

  it('liga Parar à origem session/chat e limpa só o timer desse chat', () => {
    expect(chatDaSessao).toContain('onStop={() => handleStop(session.id, sessionChatId)}')
    // T12 — a regra do timer por chat vive no coordenador (execucaoDeConversa); o shell só o liga.
    expect(comandosDeExecucao).toContain('limparTemporizadores: execucao.limparTimersDoChat')
    expect(coordenador).toContain('const limparTimersDoChat = (sessionId: string, chatId: string): void => {')
    expect(coordenador).toContain('portas.timers.get(chave)')
    expect(stopService).toContain('portas.limparTemporizadores(sessionId, chatId)')
  })
})
