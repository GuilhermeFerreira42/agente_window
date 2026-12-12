import type { ChatMessage } from '../types'

/**
 * Mensagem simplificada para o transporte do modelo — mesma forma que o contrato da casa Agir.
 * Definida localmente para não violar a fronteira da casa (domain não importa de casas).
 */
interface MensagemSimples {
  id?: string
  role: 'user' | 'assistant'
  content: string
}

/**
 * Projeção pura do histórico de mensagens para o transporte do modelo.
 *
 * Regras (preservadas de `App.tsx:montarHistorico`):
 * - Mantém a ordem de entrada.
 * - Preserva `id`, `role` e `content` originais (incluindo espaços).
 * - Usa `trim()` apenas para verificar se há texto.
 * - Exclui mensagens em andamento (`running`), canceladas (`cancelled`) ou com erro (`erro`).
 * - Entre mensagens sem texto, mantém a exceção para resposta do assistente
 *   com cartão de ferramenta (`ferramentas?.length > 0`).
 * - A projeção conserva a mensagem e omite os metadados do cartão.
 */
export function projetarHistoricoDoModelo(mensagens: ChatMessage[]): MensagemSimples[] {
  return mensagens
    .filter((mensagem) => !mensagem.running && !mensagem.cancelled && !mensagem.erro &&
      (mensagem.content.trim().length > 0 || (mensagem.role === 'assistant' && Boolean(mensagem.ferramentas?.length))))
    .map((mensagem) => ({ id: mensagem.id, role: mensagem.role, content: mensagem.content }))
}