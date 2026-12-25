import Database from 'better-sqlite3'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { existsSync, mkdirSync, writeFileSync, unlinkSync } from 'node:fs'
import { randomUUID } from 'node:crypto'

const profile = process.env.AGENTE_WINDOW_DATA_DIR?.trim()
  ? resolve(process.env.AGENTE_WINDOW_DATA_DIR.trim()) : join(homedir(), '.agente_window')
let database
let probe
try {
  mkdirSync(profile, { recursive: true })
  probe = join(profile, '.verificacao-' + randomUUID())
  writeFileSync(probe, '', { flag: 'wx' })
  unlinkSync(probe)
  probe = undefined
  const filename = join(profile, 'agente_window.db')
  if (existsSync(filename)) {
    database = new Database(filename, { fileMustExist: true, timeout: 3000 })
    database.exec('BEGIN IMMEDIATE')
    database.prepare('UPDATE sessions SET title = title WHERE 0').run()
    database.exec('ROLLBACK')
  }
  console.log('[perfil] Acesso de gravacao confirmado.')
} catch (error) {
  const code = typeof error?.code === 'string' ? error.code : 'perfil_indisponivel'
  console.error('[perfil] Nao foi possivel gravar no perfil (' + code + ').')
  console.error('Abra este inicializador diretamente pelo Explorador de Arquivos do Windows.')
  console.error('O aplicativo nao sera iniciado com um banco sem acesso de gravacao.')
  process.exitCode = 1
} finally {
  if (database?.inTransaction) database.exec('ROLLBACK')
  database?.close()
  if (probe) { try { unlinkSync(probe) } catch {} }
}
