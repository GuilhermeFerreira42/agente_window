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
const id = (info: { dev: bigint; ino: bigint }) => [String(info.dev), String(info.ino)] as const

export type MotivoLimpezaExplorer = 'lixeira-recusou' | 'lixeira-permissao' | 'lixeira-outro-volume' | 'lixeira-indisponivel' | 'efeito-incerto' | 'origem-inacessivel'

// Classes fechadas, nunca armazenar stderr, caminhos, nomes ou exceções.
function motivoDaRecusa(motivo?: string): MotivoLimpezaExplorer {
  // O motivo pode vir embrulhado em mensagem genérica do moverWindows:
  // "O Windows não confirmou a operação... (Detalhe: <erro real>)".
  // Extrai o detalhe real se presente.
  const detalhe = (motivo ?? '').match(/\(Detalhe:\s*([^)]+)\)/)?.[1]
  const alvo = detalhe ?? motivo ?? ''
  if (/acesso negado|access (?:is )?denied|permission denied|permiss[aã]o/i.test(alvo)) return 'lixeira-permissao'
  if (/outro disco|outra parti[cç][aã]o|cross.device|exdev/i.test(alvo)) return 'lixeira-outro-volume'
  if (/n[aã]o tem lixeira conhecida|no trash|lixeira indispon[ií]vel/i.test(alvo)) return 'lixeira-indisponivel'
  if (/não existe nada|the system cannot find|arquivo não encontrado|file not found/i.test(alvo)) return 'origem-inacessivel'
  return 'lixeira-recusou'
}
/** Marca o motivo de falha na tabela do escopo certo (nunca toca o vizinho). */
function atualizarMotivo(db: ReturnType<typeof getDatabase>, chatId: string | undefined, sessionId: string, motivo: MotivoLimpezaExplorer): void {
  if (chatId) {
    db.prepare('UPDATE explorer_cleanup_chat SET motivo = ? WHERE session_id = ? AND chat_id = ?').run(motivo, sessionId, chatId)
    return
  }
  db.prepare('UPDATE explorer_cleanup SET motivo = ? WHERE session_id = ?').run(motivo, sessionId)
}

export function diagnosticoLimpezaExplorer(sessionId: string): MotivoLimpezaExplorer | undefined {
  const linha = getDatabase().prepare('SELECT state, motivo FROM explorer_cleanup WHERE session_id = ?').get(sessionId) as { state: string; motivo: string | null } | undefined
  if (!linha || linha.state === 'concluido') {
    // Planos de anexos antigos ou com efeito desconhecido também são
    // pendências: a ausência de plano da árvore não autoriza retry cego.
    const incerto = getDatabase().prepare("SELECT 1 FROM attachment_cleanup_plan WHERE session_id = ? AND state = 'falhou' AND (motivo IS NULL OR motivo <> 'recusa-comprovada') LIMIT 1").get(sessionId)
    return incerto ? 'efeito-incerto' : undefined
  }
  return motivoDoPlano(linha)
}

/** Diagnóstico da varredura privada de UM chat (mesma disciplina da sessão). */
export function diagnosticoLimpezaExplorerDoChat(sessionId: string, chatId: string): MotivoLimpezaExplorer | undefined {
  const linha = getDatabase().prepare('SELECT state, motivo FROM explorer_cleanup_chat WHERE session_id = ? AND chat_id = ?').get(sessionId, chatId) as { state: string; motivo: string | null } | undefined
  if (!linha || linha.state === 'concluido') {
    const incerto = getDatabase().prepare("SELECT 1 FROM attachment_cleanup_plan WHERE session_id = ? AND chat_id = ? AND state = 'falhou' AND (motivo IS NULL OR motivo <> 'recusa-comprovada') LIMIT 1").get(sessionId, chatId)
    return incerto ? 'efeito-incerto' : undefined
  }
  return motivoDoPlano(linha)
}

function motivoDoPlano(linha: { state: string; motivo: string | null }): MotivoLimpezaExplorer {
  if (linha.state === 'movendo') return 'efeito-incerto'
  if (linha.motivo === 'lixeira-recusou' || linha.motivo === 'lixeira-permissao' || linha.motivo === 'lixeira-outro-volume' ||
      linha.motivo === 'lixeira-indisponivel' || linha.motivo === 'efeito-incerto' || linha.motivo === 'origem-inacessivel') return linha.motivo
  // Registros antigos em movimentação não podem ser considerados concluídos.
  return 'lixeira-recusou'
}

export async function limparRaizPrivadaDaSessao(sessionId: string, opcoes: OpcoesLimpeza = {}): Promise<boolean> {
  return limparRaizPrivada(sessionId, opcoes, undefined)
}

/** Varredura da raiz privada de UM chat — a árvore do vizinho nunca entra em
 * plano, destino ou exclusão. Mesma evidência e retomada da versão da sessão. */
export async function limparRaizPrivadaDoChat(sessionId: string, chatId: string, opcoes: OpcoesLimpeza = {}): Promise<boolean> {
  return limparRaizPrivada(sessionId, opcoes, chatId)
}

async function limparRaizPrivada(sessionId: string, opcoes: OpcoesLimpeza, chatId: string | undefined): Promise<boolean> {
  const db = getDatabase()
  const raiz = chatId
    ? raizPrivadaDaConversa(sessionId, chatId)
    : path.dirname(raizPrivadaDaConversa(sessionId, 'identidade-interna'))
  const obter = () => (chatId
    ? db.prepare('SELECT state, dev, ino, destino, motivo FROM explorer_cleanup_chat WHERE session_id = ? AND chat_id = ?').get(sessionId, chatId)
    : db.prepare('SELECT state, dev, ino, destino, motivo FROM explorer_cleanup WHERE session_id = ?').get(sessionId)) as Plano | undefined
  const concluir = db.transaction((destino: string | null) => {
    if (chatId) {
      db.prepare("UPDATE explorer_cleanup_chat SET state = 'concluido', destino = ?, motivo = NULL WHERE session_id = ? AND chat_id = ?").run(destino, sessionId, chatId)
      db.prepare('DELETE FROM attachment_working_files WHERE session_id = ? AND chat_id = ?').run(sessionId, chatId)
      db.prepare('DELETE FROM explorer_work_moves WHERE session_id = ? AND chat_id = ?').run(sessionId, chatId)
      db.prepare('DELETE FROM explorer_work_missing WHERE session_id = ? AND chat_id = ?').run(sessionId, chatId)
      return
    }
    db.prepare("UPDATE explorer_cleanup SET state = 'concluido', destino = ?, motivo = NULL WHERE session_id = ?").run(destino, sessionId)
    db.prepare('DELETE FROM attachment_working_files WHERE session_id = ?').run(sessionId)
    db.prepare('DELETE FROM explorer_work_moves WHERE session_id = ?').run(sessionId)
    db.prepare('DELETE FROM explorer_work_missing WHERE session_id = ?').run(sessionId)
  })
  let plano = obter()
  if (plano?.state === 'concluido') return true
  // Checa toda a cadeia; recusa link/junction em qualquer componente.
  try { await garantirDiretorioReal(raiz) } catch {
    atualizarMotivo(db, chatId, sessionId, 'origem-inacessivel')
    return false
  }
  let atual
  try { atual = await lstat(raiz, { bigint: true }) } catch (erro) {
    if ((erro as NodeJS.ErrnoException).code !== 'ENOENT') {
      atualizarMotivo(db, chatId, sessionId, 'origem-inacessivel')
      return false
    }
    atual = null
  }
  if (!plano) {
    if (!atual) return true
    if (!atual.isDirectory() || atual.isSymbolicLink() || atual.ino === 0n) return false
    const [dev, ino] = id(atual)
    if (chatId) db.prepare("INSERT INTO explorer_cleanup_chat (session_id, chat_id, state, dev, ino, destino) VALUES (?, ?, 'preparado', ?, ?, NULL)").run(sessionId, chatId, dev, ino)
    else db.prepare("INSERT INTO explorer_cleanup (session_id, state, dev, ino, destino) VALUES (?, 'preparado', ?, ?, NULL)").run(sessionId, dev, ino)
    plano = obter()!
  }
  if (!atual) {
    // Depois de falha no meio da movimentação, só fecha se o destino conhecido
    // comprova a mesma identidade. Sem prova, mantém exclusão pendente.
    const lixeira = opcoes.lixeira ?? lixeiraDoSistema
    const caminho = plano.state !== 'movendo' ? undefined
      : plano.destino ?? (opcoes.verificacaoExplicita
        ? await lixeira.localizarPasta?.(raiz, plano).catch(() => undefined)
        : undefined)
    if (!caminho || !path.isAbsolute(caminho)) {
      atualizarMotivo(db, chatId, sessionId, 'efeito-incerto')
      return false
    }
    const destino = await (async () => {
      await garantirDiretorioReal(path.dirname(caminho))
      return lstat(caminho, { bigint: true })
    })().catch(() => null)
    if (!destino?.isDirectory() || destino.isSymbolicLink() || destino.ino === 0n || id(destino)[0] !== plano.dev || id(destino)[1] !== plano.ino) return false
    // A busca pode aguardar o Windows. Reconfira que a origem segue ausente.
    try { await lstat(raiz); return false } catch (erro) {
      if ((erro as NodeJS.ErrnoException).code !== 'ENOENT') return false
    }
    concluir(caminho)
    return true
  }
  if (!atual.isDirectory() || atual.isSymbolicLink() || atual.ino === 0n || id(atual)[0] !== plano.dev || id(atual)[1] !== plano.ino) return false
  // A origem íntegra não prova que uma operação anterior não esteja em voo.
  // Sem confirmação de ausência de efeito, uma decisão humana não torna o
  // retry seguro; somente a reconciliação de destino acima pode concluir.
  if (plano.state === 'movendo') {
    atualizarMotivo(db, chatId, sessionId, 'efeito-incerto')
    return false
  }
  const validar = async () => {
    try {
      await garantirDiretorioReal(raiz)
      const info = await lstat(raiz, { bigint: true })
      return info.isDirectory() && !info.isSymbolicLink() && id(info)[0] === plano!.dev && id(info)[1] === plano!.ino &&
        (!opcoes.lixeiraOpcoes?.validar || await opcoes.lixeiraOpcoes.validar())
    } catch { return false }
  }
  if (chatId) db.prepare("UPDATE explorer_cleanup_chat SET state = 'movendo', motivo = NULL WHERE session_id = ? AND chat_id = ?").run(sessionId, chatId)
  else db.prepare("UPDATE explorer_cleanup SET state = 'movendo', motivo = NULL WHERE session_id = ?").run(sessionId)
  let resultado
  try { resultado = await (opcoes.lixeira ?? lixeiraDoSistema).mover(raiz, { ...opcoes.lixeiraOpcoes, validar }) }
  catch { resultado = { ok: false, efeitoIniciado: true } }
  if (resultado.ok) {
    concluir(resultado.destino ?? null)
    return true
  }
  const intacta = await validar()
  const incerto = resultado.efeitoIniciado !== false || !intacta || resultado.ok
  if (chatId) db.prepare('UPDATE explorer_cleanup_chat SET state = ?, destino = ?, motivo = ? WHERE session_id = ? AND chat_id = ?')
    .run(incerto ? 'movendo' : 'preparado', resultado.destino ?? plano.destino ?? null, incerto ? 'efeito-incerto' : motivoDaRecusa(resultado.motivo), sessionId, chatId)
  else db.prepare('UPDATE explorer_cleanup SET state = ?, destino = ?, motivo = ? WHERE session_id = ?')
    .run(incerto ? 'movendo' : 'preparado', resultado.destino ?? plano.destino ?? null, incerto ? 'efeito-incerto' : motivoDaRecusa(resultado.motivo), sessionId)
  return false
}
