// ============================================================================
// server/session-persistence/chatDeletions.ts — exclusão INDIVIDUAL de um chat.
//
// Espelho disciplinado de deletions.ts (exclusão de sessão), escopado a UM
// chat dentro de uma sessão que continua VIVA:
//   · alvo validado ANTES de tudo; o chat PRINCIPAL nunca é excluído
//     individualmente (a exclusão da sessão é o comando próprio);
//   · identidade da tentativa + revisão esperada (a PRIMEIRA tentativa vence;
//     retomadas mantêm a identidade — nada é recriado nem substituído);
//   · tombstone durável em `chat_deletions` (mesmo SQLite, sobrevive ao
//     próprio registro — guardião permanente de saves tardios);
//   · raiz privada do chat e plano de anexos vão para a Lixeira com evidência;
//     vizinhos jamais entram em plano, destino ou exclusão;
//   · snapshot e transcript são publicados SEM o alvo pelo protocolo durável
//     existente (saveSession na MESMA fila); checkpoints do chat removidos;
//   · conclusão só depois de TODAS as fronteiras; falha mantém `limpeza_pendente`
//     e retomada explícita — nunca sucesso silencioso.
//
// A publicação (remoção do chat do registro + transcript) é uma PORTA injetada
// pelo dono da rota (index.ts): manter as regras de persistência num lugar só.
// ============================================================================
import { getDatabase, getSessionRecordRaw } from './database'
import { PersistenceProblem } from './persistenceErrors'
import type { Session } from '../../types'
import { type EtapaExclusao } from './diagnosticoDeExclusao'
import { executarPlanoAnexos, garantirCoberturaDoPlano, removerStagesDoChat, type OpcoesLimpeza } from './attachments/limpeza'
import { limparRaizPrivadaDoChat, diagnosticoLimpezaExplorerDoChat } from './limpezaExplorer'

export interface TombstoneChat {
  sessionId: string
  chatId: string
  deletionId: string
  revision: number
  requestedAt: number
  cleanupState: 'preparado' | 'limpeza_pendente' | 'concluido'
}

export interface ResultadoExclusaoDoChat {
  estado: TombstoneChat['cleanupState']
  deletionId: string
  /** Revisão da sessão após a publicação sem o chat (presente só quando a publicação acontece nesta chamada). */
  revision?: number
  /** Sessão committed pelo protocolo durável (presente só quando a publicação acontece nesta chamada). */
  session?: Session
}

const SELECT = `
  SELECT session_id AS sessionId, chat_id AS chatId, deletion_id AS deletionId, revision,
    requested_at AS requestedAt, cleanup_state AS cleanupState
  FROM chat_deletions WHERE session_id = ? AND chat_id = ?`

export function consultarExclusaoChat(sessionId: string, chatId: string): TombstoneChat | undefined {
  return getDatabase().prepare(SELECT).get(sessionId, chatId) as TombstoneChat | undefined
}

/** Exclusões de chat interrompidas (reinício em qualquer fronteira), sem o
 * dispensador de aviso (que só existe para sessões inteiras). */
export function chatDeletionsPendentes(): TombstoneChat[] {
  return getDatabase().prepare(`
    SELECT session_id AS sessionId, chat_id AS chatId, deletion_id AS deletionId, revision,
      requested_at AS requestedAt, cleanup_state AS cleanupState
    FROM chat_deletions WHERE cleanup_state != 'concluido'
    ORDER BY requested_at
  `).all() as TombstoneChat[]
}

/** Título do alvo vivo no registro (nunca conteúdo); undefined fora do registro. */
export function tituloDoChatNoRegistro(sessionId: string, chatId: string): string | undefined {
  const record = getSessionRecordRaw(sessionId)
  if (!record) return undefined
  try {
    const parsed = JSON.parse(record.sessionJson) as { chats?: Array<{ id: string; title?: string }> }
    return parsed.chats?.find((chat) => chat.id === chatId)?.title
  } catch {
    return undefined
  }
}

/** Guardião permanente de saves tardios: chats CONCLUIDAMENTE excluídos
 * desta sessão (a publicação removeu o chat do registro/transcript). Um
 * tombstone apenas `limpeza_pendente` significa que nada foi publicado — o
 * chat ainda existe e os saves precisam continuar funcionando; bloqueá-los
 * travaria a sessão inteira à espera de uma retomada. */
export function chatsExcluidosDaSessao(sessionId: string): string[] {
  const linhas = getDatabase().prepare("SELECT chat_id AS chatId FROM chat_deletions WHERE session_id = ? AND cleanup_state = 'concluido'").all(sessionId) as Array<{ chatId: string }>
  return linhas.map((linha) => linha.chatId)
}

/** 409 estável: snapshot que carrega um chat excluído nunca é aceito. */
export function problemaChatExcluido(): PersistenceProblem {
  return new PersistenceProblem(409, 'chat_deleted',
    'Uma conversa desta sessão foi excluída e não pode ser gravada. Suas alterações locais foram preservadas; recarregue a conversa.')
}

function revisaoDoRegistro(record: { sessionJson: string }): number {
  try {
    const parsed = JSON.parse(record.sessionJson) as { persistenceRevision?: number }
    return typeof parsed.persistenceRevision === 'number' && Number.isSafeInteger(parsed.persistenceRevision)
      ? parsed.persistenceRevision : 0
  } catch {
    return 0
  }
}

/** Registra (ou consulta) a identidade da tentativa — espelha iniciarOuConsultarDelecao. */
export function iniciarOuConsultarExclusaoChat(input: { sessionId: string; chatId: string; deletionId: string; expectedRevision: number }): TombstoneChat {
  const divergente = () => new PersistenceProblem(409, 'deletion_revision_mismatch',
    'A revisão desta conversa mudou durante a exclusão. Recarregue e tente novamente.')
  const record = getSessionRecordRaw(input.sessionId)
  if (!record) throw new PersistenceProblem(404, 'session_not_found', 'A conversa não existe.')
  let armazenado: Session
  try {
    armazenado = JSON.parse(record.sessionJson) as Session
  } catch {
    throw new PersistenceProblem(503, 'session_record_unreadable', 'O registro desta conversa não pôde ser lido. Nada foi excluído; tente recarregar a aplicação.')
  }
  // Retomada de tombstone já registrado (crash entre etapas): a CAS vale
  // contra o TOMBSTONE (o registro pode ter avançado por saves de outros
  // chats) e a publicação pode já ter ocorrido (chat ausente do registro).
  // Nenhuma das duas condições impede a retomada idempotente.
  const existente = consultarExclusaoChat(input.sessionId, input.chatId)
  if (existente) {
    if (existente.revision !== input.expectedRevision) throw divergente()
    garantirCoberturaDoPlano(input.sessionId, input.chatId, 'preparar_exclusao')
    return existente
  }
  const chat = Array.isArray(armazenado.chats) ? armazenado.chats.find((item) => item && item.id === input.chatId) : undefined
  if (!chat) throw new PersistenceProblem(404, 'chat_not_found', 'Esta conversa não existe na sessão.')
  if (armazenado.mainChatId === input.chatId) {
    throw new PersistenceProblem(409, 'principal_exclusao',
      'O chat principal não é excluído individualmente. Use “Excluir conversa” para remover a sessão.')
  }
  const revisao = revisaoDoRegistro(record)
  if (revisao !== input.expectedRevision) throw divergente()
  const db = getDatabase()
  const transacao = db.transaction(() => {
    // Releitura sob a transação: outra instância pode ter registrado neste meio.
    const atual = consultarExclusaoChat(input.sessionId, input.chatId)
    if (atual) {
      if (atual.revision !== input.expectedRevision) throw divergente()
      return
    }
    db.prepare('INSERT INTO chat_deletions (session_id, chat_id, deletion_id, revision, requested_at, cleanup_state) VALUES (?, ?, ?, ?, ?, ?)')
      .run(input.sessionId, input.chatId, input.deletionId, revisao, Date.now(), 'preparado')
    garantirCoberturaDoPlano(input.sessionId, input.chatId, 'preparar_exclusao')
  })
  transacao.immediate()
  return consultarExclusaoChat(input.sessionId, input.chatId)!
}

/** Limpeza pendente gravada ANTES das operações destrutivas (fronteira de reinício). */
export function marcarLimpezaPendenteChat(sessionId: string, chatId: string): void {
  getDatabase().prepare(`
    UPDATE chat_deletions SET cleanup_state = 'limpeza_pendente'
    WHERE session_id = ? AND chat_id = ? AND cleanup_state = 'preparado'
  `).run(sessionId, chatId)
}

/** Conclusão honesta: só depois que o escopo prometido terminou. */
export function concluirExclusaoChat(sessionId: string, chatId: string): void {
  getDatabase().prepare(`
    UPDATE chat_deletions SET cleanup_state = 'concluido'
    WHERE session_id = ? AND chat_id = ? AND cleanup_state != 'concluido'
  `).run(sessionId, chatId)
}

/** Mensagens PT-BR sem caminhos/nomes; a classe segue a fronteira que falhou. */
function mensagemDeLimpezaChat(sessionId: string, chatId: string, etapa: EtapaExclusao, revision?: number): PersistenceProblem {
  const motivo = etapa === 'limpeza_privada' ? diagnosticoLimpezaExplorerDoChat(sessionId, chatId) : undefined
  const detalhe = motivo === 'lixeira-permissao' ? 'A Lixeira indicou uma recusa de permissão; a origem foi preservada. Confira o acesso antes de retomar.'
    : motivo === 'lixeira-outro-volume' ? 'A Lixeira está em outro volume; a origem foi preservada sem cópia e exclusão.'
    : motivo === 'lixeira-indisponivel' ? 'A Lixeira não está disponível; a origem foi preservada.'
    : motivo === 'lixeira-recusou' ? 'A Lixeira recusou a pasta privada desta conversa; a origem foi preservada. Verifique a Lixeira e tente novamente.'
    : motivo === 'origem-inacessivel' ? 'Não foi possível verificar a pasta privada desta conversa. Confira as permissões antes de retomar.'
    : motivo === 'efeito-incerto' ? 'O resultado da movimentação de um anexo não foi confirmado. Confira a origem e a Lixeira; a operação não será repetida sem prova.'
    : 'Nem todos os arquivos privados desta conversa puderam ir para a Lixeira. A exclusão continua registrada; tente novamente para retomar.'
  return new PersistenceProblem(503, 'chat_cleanup_pending', detalhe, undefined, revision)
}

/**
 * Executa a exclusão do chat de forma idempotente e devolve o resultado.
 * `publicar` REMOVE o chat do registro/transcript pelo protocolo durável
 * (roda DENTRO da mesma fila — injetado pelo dono da rota); devolve a sessão
 * committed e a nova revisão. Nunca é chamado se a limpeza destrutiva falhar.
 */
export async function executarLimpezaExclusaoChat(
  sessionId: string,
  chatId: string,
  limpeza: OpcoesLimpeza,
  publicar: () => Promise<{ session: Session; revision: number }>,
): Promise<ResultadoExclusaoDoChat> {
  const tombstone = consultarExclusaoChat(sessionId, chatId)
  if (!tombstone) throw new PersistenceProblem(409, 'chat_deletion_missing',
    'Esta conversa não tem exclusão registrada. Recarregue e tente novamente.')
  if (tombstone.cleanupState === 'concluido') {
    // Retomada depois de publicação+conclusão: nada destrutivo resta fazer.
    // NÃO re-publicar (uma gravação silenciosa aqui corromperia a revisão).
    return { estado: 'concluido', deletionId: tombstone.deletionId }
  }
  garantirCoberturaDoPlano(sessionId, chatId, 'preparar_exclusao')
  marcarLimpezaPendenteChat(sessionId, chatId)
  let etapa: EtapaExclusao = 'limpeza_privada'
  try {
    // 1) Raiz privada DO CHAT → Lixeira (vizinhos jamais entram em plano).
    if (!await limparRaizPrivadaDoChat(sessionId, chatId, limpeza)) {
      throw mensagemDeLimpezaChat(sessionId, chatId, 'limpeza_privada', tombstone.revision)
    }
    // 2) Anexos por plano do dono (evidência; cópias de projeto e referências
    //    ficam; privados vão para a Lixeira).
    etapa = 'plano_anexos'
    const anexosCompletos = await executarPlanoAnexos(sessionId, { ...limpeza, chatId })
    if (!anexosCompletos) throw mensagemDeLimpezaChat(sessionId, chatId, 'plano_anexos', tombstone.revision)
    // 3) Stages temporários daquele chat (descartados por identidade).
    await removerStagesDoChat(sessionId, chatId, limpeza.appDir)
    // 4) Publicação durável do snapshot/transcript SEM o chat (checkpoints e
    //    origens do plano tratado dentro dela).
    etapa = 'transcript'
    const publicado = await publicar()
    // 5) Conclusão honesta — só depois de todas as fronteiras.
    etapa = 'conclusao'
    concluirExclusaoChat(sessionId, chatId)
    return { estado: 'concluido', deletionId: tombstone.deletionId, revision: publicado.revision, session: publicado.session }
  } catch (error) {
    if (error instanceof PersistenceProblem) throw error
    throw new PersistenceProblem(503, 'chat_cleanup_failed',
      'Não foi possível concluir a exclusão desta conversa. A exclusão continua registrada e será retomada.',
      undefined, tombstone.revision)
  }
}
