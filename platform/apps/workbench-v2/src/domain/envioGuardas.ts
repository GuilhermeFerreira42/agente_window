// ============================================================================
// domain/envioGuardas.ts — T10 da "Continuação do saneamento".
//
// As GUARDAS puras de envio/regeneração: quem pode ser barrado antes de
// chamar o transporte e as comparações de contexto que invalidam uma tentativa
// quando a navegação/modelo/modo/execução mudaram entre a intenção e o efeito.
// Os efeitos (persistir, dialogo, transporte) ficam nas bordas; aqui só decide.
// ============================================================================
import type { Session } from '../types'

export type ResultadoGuardaEnvio = { ok: true } | { ok: false; motivo: string; aviso: string }

/** Barra envio quando a conversa está em exclusão ou com salvamento pendente. */
export function podeEnviar(entrada: { excluindo: boolean; temPendencia: boolean }): ResultadoGuardaEnvio {
  if (entrada.excluindo) return { ok: false, motivo: 'excluindo', aviso: 'A conversa está sendo excluída; envio de mensagens suspenso até a conclusão.' }
  if (entrada.temPendencia) return { ok: false, motivo: 'pendencia', aviso: 'Resolva o salvamento pendente desta conversa antes de enviar outra mensagem.' }
  return { ok: true }
}

export interface EntradaContextoDeEnvio {
  /** A landing está visível no momento da checagem? */
  landing: boolean
  /** Época capturada no início da tentativa. */
  epocaEnvio: number
  epocaAtual: number
  /** Id que a hidratação acha ativa AGORA. */
  sessaoAtivaHidratacao: string | undefined
  sessaoAlvo: string
  /** Chat ativo resolvido AGORA pelo resolvedor atual. */
  chatAtivoAtual: string | undefined
  chatAlvo: string
  modeloEscolhido: string
  modeloEsperado: string
  modoEscolhido: string
  modoEsperado: string
  /** Há execução em voo para a chave `sessao:chat`? */
  temExecucaoEmVoo: boolean
}

/** Chave de comparação comum (modelo/modo/época/landing/execução). */
export function contextoAntesPublicarBate(e: EntradaContextoDeEnvio): boolean {
  return !!e.sessaoAlvo && !e.landing && e.epocaEnvio === e.epocaAtual &&
    e.sessaoAtivaHidratacao === e.sessaoAlvo && e.chatAtivoAtual === e.chatAlvo &&
    e.modeloEscolhido === e.modeloEsperado && e.modoEscolhido === e.modoEsperado && !e.temExecucaoEmVoo
}

export interface EntradaContextoOriginais extends EntradaContextoDeEnvio {
  sessaoAtual: Session | undefined
  sessaoPublicada: Session
}

/**
 * O contexto da publicação bate com o que a execução vai usar?
 * Requer a sessão publicada e a sessão ATUAL no mesmo estado de workspace,
 * contexto e histórico — senão o reenvio aconteceria contra outro passado.
 */
export function contextoOriginaisBate(e: EntradaContextoOriginais): boolean {
  if (!contextoAntesPublicarBate(e)) return false
  const atual = e.sessaoAtual
  if (!atual) return false
  const esperado = e.sessaoPublicada.chats.find((chat) => chat.id === e.chatAlvo)
  const chat = atual.chats.find((candidate) => candidate.id === e.chatAlvo)
  if (!chat || !esperado) return false
  return atual.workspacePath === e.sessaoPublicada.workspacePath
    && atual.worktreePath === e.sessaoPublicada.worktreePath
    && JSON.stringify(atual.contexto ?? null) === JSON.stringify(e.sessaoPublicada.contexto ?? null)
    && JSON.stringify(chat.messages) === JSON.stringify(esperado.messages)
}
