// C-3a — idempotência da REFERÊNCIA DE PROJETO (retry/ACK perdido).
// Um cliente que gera `referenceId` na seleção e reenvia a MESMA tentativa
// depois de perder a resposta recebe o recibo existente; um id
// reaproveitado por alvo diferente é conflito explícito, nunca duplicação
// silenciosa.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { resetDatabase, upsertSessionRecord, getDatabase } from '../database'
import { registrarReferencia } from './referencias'

const SID = '11111111-1111-4111-8111-111111111111'
const CID = '22222222-2222-4222-8222-222222222222'
const REF_ID = '55555555-5555-4555-8555-555555555555'

let base: string
let ws: string

beforeEach(() => {
  base = mkdtempSync(join(tmpdir(), 'c3a-referencias-'))
  process.env.AGENTE_WINDOW_DATA_DIR = join(base, 'data')
  mkdirSync(process.env.AGENTE_WINDOW_DATA_DIR, { recursive: true })
  resetDatabase()
  ws = join(base, 'workspace')
  mkdirSync(join(ws, 'docs'), { recursive: true })
  writeFileSync(join(ws, 'docs', 'alvo.txt'), 'conteúdo de referência', 'utf8')
  upsertSessionRecord({
    id: SID, slug: 'c3a-ref', title: 'Sessão ref', workspacePath: ws, contextKind: 'workspace',
    worktreePath: null, messageCount: 0, createdAt: Date.now(), updatedAt: Date.now(),
    sessionJson: JSON.stringify({ id: SID, workspacePath: ws, chats: [{ id: CID, messages: [] }] }),
  })
})

afterEach(() => {
  resetDatabase()
  delete process.env.AGENTE_WINDOW_DATA_DIR
  rmSync(base, { recursive: true, force: true })
})

describe('referência de projeto — identidade idempotente', () => {
  it('mesma tentativa reenviada devolve o MESMO recibo sem duplicar artefatos', async () => {
    const primeira = await registrarReferencia({ sessionId: SID, chatId: CID, workspaceRoot: ws, sourcePath: 'docs/alvo.txt', referenceId: REF_ID })
    const segunda = await registrarReferencia({ sessionId: SID, chatId: CID, workspaceRoot: ws, sourcePath: 'docs/alvo.txt', referenceId: REF_ID })
    expect(segunda).toEqual(primeira)
    const linhas = getDatabase().prepare('SELECT COUNT(*) AS n FROM attachment_artifacts WHERE session_id = ? AND chat_id = ?').get(SID, CID) as { n: number }
    expect(linhas.n).toBe(1)
  })

  it('a tentativa sem id explícito segue criando identidades novas (legado preservado)', async () => {
    const a = await registrarReferencia({ sessionId: SID, chatId: CID, workspaceRoot: ws, sourcePath: 'docs/alvo.txt' })
    const b = await registrarReferencia({ sessionId: SID, chatId: CID, workspaceRoot: ws, sourcePath: 'docs/alvo.txt' })
    expect(a.uploadId).not.toBe(b.uploadId)
  })

  it('mesmo referenceId para alvo DIFERENTE é conflito explícito — nada é reescrito', async () => {
    writeFileSync(join(ws, 'docs', 'outro.txt'), 'outro conteúdo', 'utf8')
    await registrarReferencia({ sessionId: SID, chatId: CID, workspaceRoot: ws, sourcePath: 'docs/alvo.txt', referenceId: REF_ID })
    await expect(
      registrarReferencia({ sessionId: SID, chatId: CID, workspaceRoot: ws, sourcePath: 'docs/outro.txt', referenceId: REF_ID }),
    ).rejects.toMatchObject({ status: 409, code: 'attachment_conflict' })
  })

  it('id fora do formato UUID é recusado — nada é gravado', async () => {
    await expect(
      registrarReferencia({ sessionId: SID, chatId: CID, workspaceRoot: ws, sourcePath: 'docs/alvo.txt', referenceId: '../../etc' }),
    ).rejects.toMatchObject({ status: 400, code: 'invalid_reference_id' })
    const linhas = getDatabase().prepare('SELECT COUNT(*) AS n FROM attachment_uploads WHERE session_id = ?').get(SID) as { n: number }
    expect(linhas.n).toBe(0)
  })

  it('tentativa interrompida entre upload e artefato é completada pelo mesmo id', async () => {
    // Simula o corte: só a linha de upload existe (estado pronto, sem artefato).
    getDatabase().prepare(`
      INSERT INTO attachment_uploads (session_id, chat_id, upload_id, artifact_id, name, declared_bytes, mime,
        received_bytes, digest, state, stage_path, final_path, mode, scope, workspace_root, created_at, updated_at, error_code)
      VALUES (?, ?, ?, NULL, 'alvo.txt', 1, '', 0, 'digest-parcial', 'pronto', NULL, NULL, 'reference', 'workspace', ?, ?, ?, NULL)
    `).run(SID, CID, REF_ID, ws, Date.now(), Date.now())
    const recibo = await registrarReferencia({ sessionId: SID, chatId: CID, workspaceRoot: ws, sourcePath: 'docs/alvo.txt', referenceId: REF_ID })
    expect(recibo.uploadId).toBe(REF_ID)
    expect(recibo.mode).toBe('reference')
    const artigo = getDatabase().prepare('SELECT artifact_id, locator FROM attachment_artifacts WHERE artifact_id = ?').get(REF_ID) as { artifact_id: string, locator: string } | undefined
    expect(artigo?.locator).toBe('docs/alvo.txt')
  })
})
