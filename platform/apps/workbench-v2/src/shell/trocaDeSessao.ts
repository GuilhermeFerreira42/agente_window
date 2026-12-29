// Fronteira de navegação de sessão/conversa no shell (T1/T2 da "Continuação do
// saneamento"). Só a DECISÃO e a leitura compartilhada da edição pendente vivem
// aqui — o App apresenta os avisos e compõe a renderização.
//
// Regra preservada do App (antes da extração): a troca de sessão/retorno de rota
// só é barrada pela edição não salva quando a LANDING está visível; nova sessão,
// escolher/trocar pasta, primeiro envio e mudança de contexto da landing
// bloqueiam sempre; o aviso é o mesmo texto único já exibido.

/** Texto único do aviso — preservado byte a byte do App antes da extração. */
export const AVISO_EDICAO_PENDENTE = 'Salve as alterações abertas no editor antes de mudar de sessão ou de pasta.'

export type AcaoComEdicaoPendente =
  | 'trocar-sessao' | 'retorno-historico'
  | 'nova-sessao' | 'escolher-pasta' | 'trocar-pasta'
  | 'primeiro-envio' | 'contexto-landing'

const SO_COM_LANDING: ReadonlySet<AcaoComEdicaoPendente> = new Set(['trocar-sessao', 'retorno-historico', 'trocar-pasta'])

export interface ContextoEdicaoPendente {
  /** A landing de sessão nova está visível (regra histórica da troca de sessão). */
  landingVisivel: boolean
}

export interface AcaoAvaliada {
  autorizado: boolean
  aviso?: string
}

/** Decisão pouca falsificável: suja + ação bloqueante (com a landing, se aplicável). */
export function avaliarAcaoComEdicaoPendente(
  acao: AcaoComEdicaoPendente,
  contexto: ContextoEdicaoPendente,
  porta: { temEdicaoPendente: () => boolean },
): AcaoAvaliada {
  if (!porta.temEdicaoPendente()) return { autorizado: true }
  if (SO_COM_LANDING.has(acao) && !contexto.landingVisivel) return { autorizado: true }
  return { autorizado: false, aviso: AVISO_EDICAO_PENDENTE }
}

/** API pública mínima do módulo para leitura do dirty (grupos e abas). */
export interface PortaAnexos {
  groupIds?: (entrada: { sessionId: string }) => string[]
  getTabs: (entrada: { sessionId: string }) => ReadonlyArray<{ dirty?: boolean }>
}

/** Lê o dirty pela API pública do módulo do Explorer — blocos, abas e grupos. */
export function temEdicaoPendenteNaSessao(attach: PortaAnexos, sessionId: string): boolean {
  const grupos = attach.groupIds?.({ sessionId }) ?? [sessionId]
  return grupos.some((id) => attach.getTabs({ sessionId: id }).some((tab) => tab.dirty === true))
}
