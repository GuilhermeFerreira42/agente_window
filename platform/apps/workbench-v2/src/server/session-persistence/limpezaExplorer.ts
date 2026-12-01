// Exclusão retomável da árvore privada inteira, incluindo arquivos criados
// diretamente no Explorer. Nunca remove arquivos permanentemente.
import { lstat } from 'node:fs/promises'
import path from 'node:path'
import { getDatabase } from './database'
import { raizPrivadaDaConversa } from './raizPrivadaChat'
import { garantirDiretorioReal } from './attachments/contencao'
import { lixeiraDoSistema } from './attachments/lixeira'
import type { OpcoesLimpeza } from './attachments/limpeza'

interface Plano { state: 'preparado' | 'movendo' | 'concluido'; dev: string; ino: string; destino: string | null; motivo: string | null }
const id = (info: { dev: number; ino: number }) => [String(info.dev), String(info.ino)] as const

export type MotivoLimpezaExplorer = 'lixeira-recusou' | 'lixeira-permissao' | 'lixeira-outro-volume' | 'lixeira-indisponivel' | 'efeito-incerto' | 'origem-inacessivel'

// Classes fechadas, nunca armazenar stderr, caminhos, nomes ou exceções.
function motivoDaRecusa(motivo?: string): MotivoLimpezaExplorer {
  if (/acesso negado|access (?:is )?denied|permission denied|permiss[aã]o/i.test(motivo ?? '')) return 'lixeira-permissao'
  if (/outro disco|outra parti[cç][aã]o|cross.device|exdev/i.test(motivo ?? '')) return 'lixeira-outro-volume'
  if (/n[aã]o tem lixeira conhecida|no trash|lixeira indispon[ií]vel/i.test(motivo ?? '')) return 'lixeira-indisponivel'
  return 'lixeira-recusou'
}
export function diagnosticoLimpezaExplorer(sessionId: string): MotivoLimpezaExplorer | undefined {
  const linha = getDatabase().prepare('SELECT state, motivo FROM explorer_cleanup WHERE session_id = ?').get(sessionId) as { state: string; motivo: string | null } | undefined
  if (!linha || linha.state === 'concluido') return undefined
  if (linha.motivo === 'lixeira-recusou' || linha.motivo === 'lixeira-permissao' || linha.motivo === 'lixeira-outro-volume' ||
      linha.motivo === 'lixeira-indisponivel' || linha.motivo === 'efeito-incerto' || linha.motivo === 'origem-inacessivel') return linha.motivo
  // Registros antigos em movimentação não podem ser considerados concluídos.
  return linha.state === 'movendo' ? 'efeito-incerto' : 'lixeira-recusou'
}

export async function limparRaizPrivadaDaSessao(sessionId: string, opcoes: OpcoesLimpeza = {}): Promise<boolean> {
  const db = getDatabase()
  const raiz = path.dirname(raizPrivadaDaConversa(sessionId, 'identidade-interna'))
  const obter = () => db.prepare('SELECT state, dev, ino, destino, motivo FROM explorer_cleanup WHERE session_id = ?').get(sessionId) as Plano | undefined
  const concluir = db.transaction((destino: string | null) => {
    db.prepare("UPDATE explorer_cleanup SET state = 'concluido', destino = ?, motivo = NULL WHERE session_id = ?").run(destino, sessionId)
    db.prepare('DELETE FROM attachment_working_files WHERE session_id = ?').run(sessionId)
    db.prepare('DELETE FROM explorer_work_moves WHERE session_id = ?').run(sessionId)
    db.prepare('DELETE FROM explorer_work_missing WHERE session_id = ?').run(sessionId)
  })
  let plano = obter()
  if (plano?.state === 'concluido') return true
  // Checa toda a cadeia; recusa link/junction em qualquer componente.
  try { await garantirDiretorioReal(raiz) } catch {
    if (plano) db.prepare("UPDATE explorer_cleanup SET motivo = 'origem-inacessivel' WHERE session_id = ?").run(sessionId)
    return false
  }
  let atual
  try { atual = await lstat(raiz) } catch (erro) {
    if ((erro as NodeJS.ErrnoException).code !== 'ENOENT') {
      if (plano) db.prepare("UPDATE explorer_cleanup SET motivo = 'origem-inacessivel' WHERE session_id = ?").run(sessionId)
      return false
    }
    atual = null
  }
  if (!plano) {
    if (!atual) return true
    if (!atual.isDirectory() || atual.isSymbolicLink()) return false
    const [dev, ino] = id(atual)
    db.prepare("INSERT INTO explorer_cleanup (session_id, state, dev, ino, destino) VALUES (?, 'preparado', ?, ?, NULL)").run(sessionId, dev, ino)
    plano = obter()!
  }
  if (!atual) {
    // Depois de falha no meio da movimentação, só fecha se o destino conhecido
    // comprova a mesma identidade. Sem prova, mantém exclusão pendente.
    if (!plano.destino) {
      db.prepare("UPDATE explorer_cleanup SET motivo = 'efeito-incerto' WHERE session_id = ?").run(sessionId)
      return false
    }
    const destino = await lstat(plano.destino).catch(() => null)
    if (!destino || id(destino)[0] !== plano.dev || id(destino)[1] !== plano.ino) return false
    concluir(plano.destino)
    return true
  }
  if (!atual.isDirectory() || atual.isSymbolicLink() || id(atual)[0] !== plano.dev || id(atual)[1] !== plano.ino) return false
  // Só uma retomada explícita pode tentar novamente um registro interrompido.
  // A origem precisa ser a mesma e a conclusão exige destino comprovado.
  const retomandoIncerto = plano.state === 'movendo'
  if (retomandoIncerto && !opcoes.retomarOrigemIntegra) {
    db.prepare("UPDATE explorer_cleanup SET motivo = 'efeito-incerto' WHERE session_id = ?").run(sessionId)
    return false
  }
  const validar = async () => {
    try {
      await garantirDiretorioReal(raiz)
      const info = await lstat(raiz)
      return info.isDirectory() && !info.isSymbolicLink() && id(info)[0] === plano!.dev && id(info)[1] === plano!.ino &&
        (!opcoes.lixeiraOpcoes?.validar || await opcoes.lixeiraOpcoes.validar())
    } catch { return false }
  }
  db.prepare("UPDATE explorer_cleanup SET state = 'movendo', motivo = NULL WHERE session_id = ?").run(sessionId)
  let resultado
  try { resultado = await (opcoes.lixeira ?? lixeiraDoSistema).mover(raiz, { ...opcoes.lixeiraOpcoes, validar }) }
  catch { resultado = { ok: false, efeitoIniciado: true } }
  if (resultado.ok && !retomandoIncerto) {
    concluir(resultado.destino ?? null)
    return true
  }
  if (resultado.ok && retomandoIncerto && resultado.destino) {
    // Não confiar apenas no ACK de uma retomada que já era incerta: exige a
    // identidade no destino e ENOENT na origem; erro I/O nunca é ausência.
    try {
      const destino = await lstat(resultado.destino)
      let ausente = false
      try { await lstat(raiz) } catch (erro) { ausente = (erro as NodeJS.ErrnoException).code === 'ENOENT' }
      if (ausente && destino.isDirectory() && !destino.isSymbolicLink() && id(destino)[0] === plano.dev && id(destino)[1] === plano.ino) {
        concluir(resultado.destino); return true
      }
    } catch { /* Ainda não há prova suficiente da movimentação. */ }
  }
  const intacta = await validar()
  const incerto = retomandoIncerto || resultado.efeitoIniciado || !intacta || resultado.ok
  db.prepare('UPDATE explorer_cleanup SET state = ?, destino = ?, motivo = ? WHERE session_id = ?')
    .run(incerto ? 'movendo' : 'preparado', resultado.destino ?? plano.destino ?? null, incerto ? 'efeito-incerto' : motivoDaRecusa(resultado.motivo), sessionId)
  return false
}
