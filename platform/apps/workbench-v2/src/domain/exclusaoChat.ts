// ============================================================================
// domain/exclusaoChat.ts — FLUXO de exclusão de UM chat (puro).
//
// Espelho de domain/exclusaoConversa.ts escopado ao chat:
//   · alvo e consequência confirmados ANTES de qualquer solicitação;
//   · execução viva do ALVO é cancelada antes do DELETE (ACK terminal ou
//     falha honesta; `pending` não é terminal);
//   · `limpeza_pendente` nunca vira sucesso: fica pendente (o retry conclui);
//   · o chat PRINCIPAL nunca chega aqui (a capacidade recusa antes).
//
// Quem desenha é DialogoConfirmacao.tsx; quem conecta as portas é o App.
// ============================================================================
import { pedidoDestrutivo, type PedidoDialogo } from './dialogoConfirmacao'
import type { ConfirmarDialogo } from './exclusaoConversa'

export type { ConfirmarDialogo }

export interface PortasExclusaoChat {
  /** Confirmação interna da aplicação (nunca `window.confirm`). */
  confirmar: ConfirmarDialogo
  /** Pede ao servidor a remoção; devolve o ciclo (`limpeza_pendente` ≠ sucesso). */
  solicitarRemocao: (opcoes: { expectedRevision: number; resumeCleanup?: boolean }) => Promise<'concluido' | 'limpeza_pendente'>
  /** Cancela as execuções vivas DO CHAT e devolve o estado terminal de cada uma. */
  cancelarExecucoes: () => Promise<ReadonlyArray<'cancelled' | 'cancelled_with_effects' | 'already_terminal' | 'pending'>>
  /** Exclusão concluída no servidor: hora de limpar o estado local. */
  concluir: () => void
  /** Falha honesta (visível e retomável); o alvo permanece na lista. */
  falhar: (erro: unknown) => void
  /** O dono aceitou: agora (e só agora) o alvo entra em `excluindo`. */
  comecar: () => void
}

export interface AlvoExclusaoChat {
  sessionId: string
  chatId: string
  titulo: string
  persistenciaRevisao: number
}

export type ResultadoExclusaoChat = 'excluida' | 'cancelada' | 'falhou' | 'limpeza_pendente'

/** Chave estável de exclusão (lista/suspensão por chat). */
export const chaveDeExclusaoChat = (sessionId: string, chatId: string): string => `${sessionId}:${chatId}`

/** Texto do pedido: alvo + consequência, sem caminhos nem nomes de arquivo. */
export function pedidoDeExclusaoDoChat(titulo: string): PedidoDialogo {
  return pedidoDestrutivo({
    mensagem: `Excluir o chat “${titulo}”?`,
    detalhe: 'As mensagens e o histórico deste chat serão removidos, e os arquivos privados dele seguirão para a Lixeira. Os outros chats e a sessão ficam intactos.',
    confirmar: 'Excluir chat',
    rotuloAcessivel: 'Confirmar exclusão do chat',
    testId: 'chat-delete-confirm',
  })
}

/** Estado terminal de uma execução cancelada — `pending` NÃO é terminal. */
const TERMINAIS = new Set(['cancelled', 'cancelled_with_effects', 'already_terminal'])

/**
 * Executa o fluxo completo. Nunca lança: devolve o resultado e deixa a
 * consequência visível pelas portas (`falhar`/`concluir`).
 */
export async function excluirChat(alvo: AlvoExclusaoChat, portas: PortasExclusaoChat): Promise<ResultadoExclusaoChat> {
  if (!(await portas.confirmar(pedidoDeExclusaoDoChat(alvo.titulo)))) return 'cancelada'
  // A interface só mostra “Excluindo” DEPOIS da escolha: fechar o diálogo não
  // deixa rastro algum.
  portas.comecar()

  const estados = await portas.cancelarExecucoes()
  if (estados.some((estado) => !TERMINAIS.has(estado))) {
    portas.falhar(new Error('A execução deste chat ainda não terminou. Aguarde a parada terminar e tente excluir novamente.'))
    return 'falhou'
  }

  // O servidor é a autoridade: `limpeza_pendente` nunca vira sucesso.
  try {
    if ((await portas.solicitarRemocao({ expectedRevision: alvo.persistenciaRevisao })) === 'limpeza_pendente') {
      portas.falhar(new Error('A exclusão foi registrada, mas a limpeza ainda não concluiu. Tente excluir novamente para retomar.'))
      return 'limpeza_pendente'
    }
  } catch (erro) {
    portas.falhar(erro)
    return 'falhou'
  }
  portas.concluir()
  return 'excluida'
}
