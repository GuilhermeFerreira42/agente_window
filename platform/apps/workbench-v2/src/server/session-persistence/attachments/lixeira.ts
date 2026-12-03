// C-3a — Lixeira para os blobs privados de anexo (R12/B06).
//
// Reutiliza a porta existente `moverParaLixeira` (Casa Agir, FATIA 12) tal como
// ela é — K1 recusa link, K2 confere identidade, K3 recusa EXDEV em vez de
// copiar+apagar. Nenhuma exclusão permanente de arquivo final é usada como
// fallback: se a Lixeira não aceitar, o plano fica `falhou` e o arquivo fica
// onde está.
//
// O adapter é injetável: os ensaios apontam `pastaTrash` para um diretório
// temporário e a plataforma é explícita, sem tocar a Lixeira real do usuário.
import { moverParaLixeira, type OpcoesLixeira, type ResultadoLixeira } from '../../../bairros/2-inteligencia/casas/agir/server/lixeira'
import { execFile } from 'node:child_process'
import { lstat, opendir } from 'node:fs/promises'
import path from 'node:path'
import { promisify } from 'node:util'
import { garantirDiretorioReal } from './contencao'

export type { OpcoesLixeira, ResultadoLixeira }

export interface PortaLixeira {
  mover(absoluto: string, opcoes?: OpcoesLixeira): Promise<ResultadoLixeira>
  localizarPasta?(origem: string, identidade: { dev: string; ino: string }): Promise<string | undefined>
}

const executar = promisify(execFile)

async function localizarPastaWindows(origem: string, identidade: { dev: string; ino: string }): Promise<string | undefined> {
  const disco = path.parse(origem).root
  if (process.platform !== 'win32' || !/^[a-z]:\\$/iu.test(disco) || identidade.ino === '0') return
  const { stdout } = await executar('powershell.exe', [
    '-NoProfile', '-NonInteractive', '-Command', '[System.Security.Principal.WindowsIdentity]::GetCurrent().User.Value',
  ], { windowsHide: true, timeout: 5000, maxBuffer: 4096 })
  const sid = stdout.trim()
  if (!/^S-1-(?:\d+-){1,14}\d+$/u.test(sid)) return
  const lixeira = path.join(disco, '$Recycle.Bin', sid)
  await garantirDiretorioReal(lixeira)
  let visitados = 0
  let achado: string | undefined
  const limite = Date.now() + 5000
  for await (const item of await opendir(lixeira)) {
    if (++visitados > 4096 || Date.now() > limite) return
    if (!item.isDirectory() || !/^\$R[a-z0-9]{6}(?:\..+)?$/iu.test(item.name)) continue
    const candidato = path.join(lixeira, item.name)
    const info = await lstat(candidato, { bigint: true }).catch(() => undefined)
    if (!info?.isDirectory() || info.isSymbolicLink() || String(info.dev) !== identidade.dev || String(info.ino) !== identidade.ino) continue
    if (achado) return
    achado = candidato
  }
  return achado
}

export const lixeiraDoSistema: PortaLixeira = {
  mover: (absoluto, opcoes) => moverParaLixeira(absoluto, opcoes),
  localizarPasta: localizarPastaWindows,
}

/**
 * Motivos em que a operação é definitivamente recusada (retentar não muda o
 * resultado) — o plano fica `falhou` e a exclusão NÃO é anunciada concluída.
 */
export function recusaDefinitiva(resultado: ResultadoLixeira): boolean {
  if (resultado.ok) return false
  if (resultado.efeitoIniciado) return false // pode ter movido: estado incerto exige retomada
  const motivo = resultado.motivo ?? ''
  return /link \(não um arquivo|outro disco|não tem lixeira conhecida|Não existe nada/i.test(motivo)
}
