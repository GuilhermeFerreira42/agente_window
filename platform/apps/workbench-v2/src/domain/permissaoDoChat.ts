import type { Session } from '../types'

export function chaveDePermissaoDoChat(
  sessao: Pick<Session, 'id' | 'worktreePath' | 'workspacePath'>,
  chatId: string,
): string {
  return `${sessao.id}:${chatId}:${sessao.worktreePath ?? sessao.workspacePath ?? null}`
}
