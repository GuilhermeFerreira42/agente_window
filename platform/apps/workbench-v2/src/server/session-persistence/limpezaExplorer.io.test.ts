// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import path from 'node:path'
import { tmpdir } from 'node:os'
import { afterEach, expect, it, vi } from 'vitest'
import type * as FsPromises from 'node:fs/promises'

const falha = vi.hoisted(() => ({ caminho: '' }))
vi.mock('node:fs/promises', async importOriginal => {
  const original = await importOriginal<typeof FsPromises>()
  return { ...original, lstat: async (...args: Parameters<typeof original.lstat>) => {
    if (String(args[0]) === falha.caminho) throw Object.assign(new Error('detalhe privado'), { code: 'EACCES' })
    return original.lstat(...args)
  } }
})
import { resetDatabase, getDatabase } from './database'
import { raizPrivadaDaConversa } from './raizPrivadaChat'
import { limparRaizPrivadaDaSessao } from './limpezaExplorer'
let base = ''
afterEach(() => { falha.caminho = ''; resetDatabase(); delete process.env.AGENTE_WINDOW_DATA_DIR; if (base) rmSync(base, { recursive: true, force: true }) })
it('erro de leitura de ancestral não é ausência ou sucesso e não repete movimento', async () => {
  base = mkdtempSync(path.join(tmpdir(), 'mmi-io-'))
  process.env.AGENTE_WINDOW_DATA_DIR = path.join(base, 'dados'); mkdirSync(process.env.AGENTE_WINDOW_DATA_DIR)
  resetDatabase()
  const pasta = raizPrivadaDaConversa('sessao', 'chat'); mkdirSync(pasta, { recursive: true })
  const mover = vi.fn(async () => ({ ok: false, efeitoIniciado: false }))
  expect(await limparRaizPrivadaDaSessao('sessao', { lixeira: { mover } })).toBe(false)
  falha.caminho = path.dirname(pasta)
  expect(await limparRaizPrivadaDaSessao('sessao', { lixeira: { mover } })).toBe(false)
  expect(mover).toHaveBeenCalledOnce()
  expect(getDatabase().prepare('SELECT state, motivo FROM explorer_cleanup WHERE session_id = ?').get('sessao')).toEqual({ state: 'preparado', motivo: 'origem-inacessivel' })
})
