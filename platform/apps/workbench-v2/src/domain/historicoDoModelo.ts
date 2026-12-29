import type { ChatMessage } from '../types'
import type { MensagemSimples } from '../bairros/2-inteligencia/casas/agir/contract'

/**
 * Projeção pura das bolhas do chat para o transporte do modelo.
 *
 * Só mensagens concluídas entram no histórico: correntes (`running`),
 * canceladas e com erro ficam de fora. Uma resposta de assistente vazia entra
 * quando carrega cartão de ferramenta — o transporte precisa desses turnos.
 * O texto original é preservado; `trim()` só decide se há texto.
 */
export function projetarHistoricoDoModelo(mensagens: readonly ChatMessage[]): MensagemSimples[] {
  return mensagens
    .filter((mensagem) => !mensagem.running && !mensagem.cancelled && !mensagem.erro &&
      (mensagem.content.trim().length > 0 || (mensagem.role === 'assistant' && Boolean(mensagem.ferramentas?.length))))
    .map((mensagem) => ({ id: mensagem.id, role: mensagem.role, content: mensagem.content }))
}
