// ============================================================================
// domain/chatsCicloVida.ts — ciclo de vida dos chats individuais (puro).
//
// Quem faz o quê:
//   · FECHAR   oculta da faixa e registra a identidade (persistida na sessão);
//              mensagens, anexos, execução e preferências NÃO mudam;
//   · REABRIR  restaura a MESMA identidade — nada é recriado;
//   · EXCLUIR  remove os dados do chat: decisão exclusiva do protocolo de
//              exclusão individual (servidor) — este módulo NÃO apaga dados;
//   · PRINCIPAL (mainChatId) nunca é excluído individualmente: a exclusão da
//              sessão é o comando próprio (SPEC-CHATS). Pode ser fechado.
//
// Legado: ausência de `closedChatIds` ⇒ todos os chats abertos, como sempre.
// App/coordenador chamam estes helpers; a UI recebe capacidades prontas.
// ============================================================================
import type { NestedChat, Session } from '../types'

export function fechadosDaSessao(session: Session): string[] {
  return (session.closedChatIds ?? []).filter((id) => session.chats.some((chat) => chat.id === id))
}

export function chatEstaFechado(session: Session, chatId: string): boolean {
  return closedSet(session).has(chatId)
}

function closedSet(session: Session): Set<string> {
  return new Set(fechadosDaSessao(session))
}

/** Chats abertos, na ordem original da sessão. */
export function chatsVisiveis(session: Session): NestedChat[] {
  const fechados = closedSet(session)
  return session.chats.filter((chat) => !fechados.has(chat.id))
}

/** Nenhum chat aberto? (A sessão continua existindo; a UI mostra o vazio.) */
export function todosOsChatsFechados(session: Session): boolean {
  return chatsVisiveis(session).length === 0
}

export interface CapacidadesDoChat {
  /** Há ação de fechar disponível (chat já fechado ⇒ botão de reabrir). */
  podeFechar: boolean
  /** Exclusão individual: NUNCA para o principal (mainChatId). */
  podeExcluir: boolean
  /** Motivo TEXTO da recusa de exclusão (vazio quando podeExcluir). */
  motivoExclusao: string
}

export function capacidadesDoChat(session: Session, chatId: string): CapacidadesDoChat {
  const chat = session.chats.find((item) => item.id === chatId)
  if (!chat) return { podeFechar: false, podeExcluir: false, motivoExclusao: 'Este chat não existe mais.' }
  const principal = session.mainChatId === chatId
  return {
    podeFechar: !chatEstaFechado(session, chatId),
    podeExcluir: !principal,
    motivoExclusao: principal
      ? 'O chat principal não é excluído individualmente — use “Excluir conversa” na lista de sessões.'
      : '',
  }
}

/** Fecha SEM tocar em mais nada: só registra a identidade como fechada. */
export function fecharChat(session: Session, chatId: string): Session {
  if (!session.chats.some((chat) => chat.id === chatId)) return session
  const atuais = fechadosDaSessao(session)
  if (atuais.includes(chatId)) return session
  return { ...session, closedChatIds: [...atuais, chatId] }
}

/** Reabre a MESMA identidade — nunca recria chat/ids. */
export function reabrirChat(session: Session, chatId: string): Session {
  const atuais = fechadosDaSessao(session)
  if (!atuais.includes(chatId)) return session
  return { ...session, closedChatIds: atuais.filter((id) => id !== chatId) }
}

/**
 * Decide a seleção depois que `fechandoId` some da faixa (fechar ou excluir):
 * vizinho preferido do MESMO predicado (aberto) — o seguinte; senão o anterior;
 * senão o primeiro aberto; senão undefined (estado vazio — nunca fecha a sessão).
 */
export function proximoChatVisivel(session: Session, saindoId: string): string | undefined {
  const abertos = chatsVisiveis(session).map((chat) => chat.id)
  const idx = session.chats.findIndex((chat) => chat.id === saindoId)
  const preferido: Array<string | undefined> = []
  for (let i = idx + 1; i < session.chats.length; i += 1) preferido.push(session.chats[i]?.id)
  for (let i = idx - 1; i >= 0; i -= 1) preferido.push(session.chats[i]?.id)
  for (const id of preferido) {
    if (id && abertos.includes(id)) return id
  }
  return abertos[0]
}

/**
 * Remove o chat da LISTA local (o servidor já confirmou no caso de exclusão).
 * Limpa a marca de fechado correspondente. NÃO toca em preferências — o dono
 * das preferências é quem chama limparChavesDoChat depois da confirmação.
 */
export function removerChatLocal(session: Session, chatId: string): Session {
  const chats = session.chats.filter((chat) => chat.id !== chatId)
  const closedChatIds = fechadosDaSessao(session).filter((id) => id !== chatId)
  const leftover = closedChatIds.length > 0 ? { closedChatIds } : { closedChatIds: undefined }
  return { ...session, chats, ...leftover }
}

/** Chats FECHADOS (na ordem original da sessão) — para o menu de reabertura. */
export function chatsFechados(session: Session): NestedChat[] {
  const fechados = closedSet(session)
  return session.chats.filter((chat) => fechados.has(chat.id))
}

/**
 * Resolução de seleção C-CHATS: a seleção pedida só vale se o chat estiver
 * ABERTO; senão, o primeiro chat aberto (na ordem da sessão); senão undefined
 * (nenhum chat aberto — a UI decide o estado vazio). Ignorar a seleção aqui
 * impede que um chat excluído/fechado fique "selecionado" e acabe recebendo
 * envio,Explorer ou personalizações.
 */
export function resolveChatAtivoVisivel(session: Session, selection: Readonly<Record<string, string>>): string | undefined {
  const visiveis = chatsVisiveis(session)
  const pedido = selection[session.id]
  if (pedido && visiveis.some((chat) => chat.id === pedido)) return pedido
  return visiveis[0]?.id
}
