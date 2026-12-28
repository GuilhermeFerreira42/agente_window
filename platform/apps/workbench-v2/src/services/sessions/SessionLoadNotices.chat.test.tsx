import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SessionLoadNotices } from './SessionPersistenceNotice'
import type { SessaoIndisponivel } from './sessionWriteQueue'

afterEach(() => cleanup())

const chatPendente: SessaoIndisponivel = {
  sessionId: 'sess-1',
  code: 'chat_cleanup_pending',
  chatId: 'chat-xyz',
  chatDeletionRevision: 7,
  titulo: 'Pesquisa rara',
}

describe('SessionLoadNotices — exclusão de UM chat pendente (C-CHATS)', () => {
  it('renderiza a pendência do chat com o título do alvo e pede a retomada explícita', async () => {
    const onResumeChatDeletion = vi.fn(async () => {})
    render(<SessionLoadNotices
      items={[chatPendente]}
      deleting={new Set()}
      failures={new Map()}
      onResumeDeletion={vi.fn()}
      onResumeChatDeletion={onResumeChatDeletion}
      onReload={vi.fn()}
    />)
    expect(screen.getByText('Exclusões de conversas pendentes (1)')).toBeInTheDocument()
    expect(screen.getByText(/Pesquisa rara/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Retomar exclusão' }))
    expect(onResumeChatDeletion).toHaveBeenCalledWith('sess-1', 'chat-xyz', 7)
  })

  it('entrada de chat NÃO vira aviso de sessão indisponível e NÃO conta como exclusão de sessão', () => {
    render(<SessionLoadNotices
      items={[chatPendente]}
      deleting={new Set()}
      failures={new Map()}
      onResumeDeletion={vi.fn()}
      onResumeChatDeletion={vi.fn()}
      onReload={vi.fn()}
    />)
    expect(screen.queryByText(/Não foi possível carregar/)).not.toBeInTheDocument()
    expect(screen.queryByText('Exclusões pendentes (1)')).not.toBeInTheDocument()
  })

  it('motivo efeito-incerto troca o rótulo para “Verificar exclusão”', () => {
    render(<SessionLoadNotices
      items={[{ ...chatPendente, motivoLimpeza: 'efeito-incerto' }]}
      deleting={new Set()}
      failures={new Map()}
      onResumeDeletion={vi.fn()}
      onResumeChatDeletion={vi.fn()}
      onReload={vi.fn()}
    />)
    expect(screen.getByRole('button', { name: 'Verificar exclusão' })).toBeInTheDocument()
  })

  it('sem a porta de retomada o chat pendente não é renderizado (nenhuma ação implícita)', () => {
    render(<SessionLoadNotices
      items={[chatPendente]}
      deleting={new Set()}
      failures={new Map()}
      onResumeDeletion={vi.fn()}
      onReload={vi.fn()}
    />)
    expect(screen.queryByText('Exclusões de conversas pendentes (1)')).not.toBeInTheDocument()
  })
})
