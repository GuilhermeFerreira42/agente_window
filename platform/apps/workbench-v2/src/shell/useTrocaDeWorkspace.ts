// Troca de workspace (R3 do saneamento).
// Extrai do App.tsx: workspacePickerPending, workspaceChangePending, workspaceNativePickerAvailable,
// handlePickWorkspace, handleChangeActiveWorkspace, handleBrowseActiveWorkspace.

import { useState, useCallback, useRef, useLayoutEffect } from 'react'
import { changeSessionWorkspace, persistSession, pickSessionWorkspace, validateSessionWorkspace, type WorkspaceDescriptor } from '../services/sessions/sessionsClient'
import type { Session } from '../types'
import type { AcaoComEdicaoPendente } from './trocaDeSessao'

interface TrocaDeWorkspacePortas {
  /** Notificação para o usuário. */
  notificar: (mensagem: string) => void
  /** Verifica se pode prosseguir (ex: avisos não lidos). */
  podeComAviso: (acao: AcaoComEdicaoPendente) => boolean
  /** Sessão ativa atual. */
  sessaoAtiva: () => Session | undefined
  /** Se há sessões. */
  temSessoes: () => boolean
  /** Se o landing está visível. */
  landingVisivel: () => boolean
  /** Atualiza o workspace selecionado no landing. */
  setWorkspaceSelecionado: (workspace: WorkspaceDescriptor | undefined) => void
  /** Atualiza o contexto do landing. */
  setLandingContexto: (contexto: 'chat' | 'workspace') => void
  /** Atualiza as sessões no estado (para troca em sessão ativa). */
  atualizarSessaoNoEstado: (sessionId: string, atualizacao: Partial<Session>) => void
}

interface TrocaDeWorkspaceEstado {
  workspacePickerPending: boolean
  workspaceChangePending: boolean
  workspaceNativePickerAvailable: boolean
}

interface TrocaDeWorkspaceAcoes {
  handlePickWorkspace: () => Promise<void>
  handleChangeActiveWorkspace: (path: string) => Promise<void>
  handleBrowseActiveWorkspace: () => Promise<void>
}

export function useTrocaDeWorkspace(portas: TrocaDeWorkspacePortas): TrocaDeWorkspaceEstado & TrocaDeWorkspaceAcoes {
  const [workspacePickerPending, setWorkspacePickerPending] = useState(false)
  const [workspaceChangePending, setWorkspaceChangePending] = useState(false)
  const [workspaceNativePickerAvailable, setWorkspaceNativePickerAvailable] = useState(true)

  const atuais = useRef(portas)
  useLayoutEffect(() => { atuais.current = portas }, [portas])

  const handlePickWorkspace = useCallback(async () => {
    if (workspacePickerPending || !atuais.current.podeComAviso('escolher-pasta')) return
    setWorkspacePickerPending(true)
    try {
      const workspace = await pickSessionWorkspace()
      if (workspace) {
        atuais.current.setWorkspaceSelecionado(workspace)
        atuais.current.setLandingContexto('workspace')
      }
      setWorkspaceNativePickerAvailable(true)
    } catch (error) {
      setWorkspaceNativePickerAvailable(false)
      atuais.current.notificar('Seletor nativo indisponível. Digite o caminho da pasta manualmente.')
    } finally {
      setWorkspacePickerPending(false)
    }
  }, [workspacePickerPending])

  const handleChangeActiveWorkspace = useCallback(async (path: string) => {
    if (workspaceChangePending) return
    if (atuais.current.landingVisivel() && !atuais.current.podeComAviso('trocar-pasta')) {
      throw new Error('Salve as alterações abertas no editor antes de trocar de pasta.')
    }
    setWorkspaceChangePending(true)
    try {
      if (atuais.current.landingVisivel()) {
        const workspace = await validateSessionWorkspace(path)
        const response = await fetch('/fs/workspace', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ path: workspace.path })
        })
        if (!response.ok) throw new Error(`Falha ao atualizar Explorer (${response.status})`)
        atuais.current.setWorkspaceSelecionado(workspace)
        atuais.current.setLandingContexto('workspace')
        document.title = workspace.path
        atuais.current.notificar(`Workspace selecionado: ${workspace.path}`)
        return
      }
      if (!atuais.current.temSessoes()) {
        return
      }
      const sessao = atuais.current.sessaoAtiva()
      if (!sessao) return
      const previousPath = sessao.worktreePath ?? sessao.workspacePath
      let workspaceCommitted = false
      try {
        if (!sessao.isDraft) await persistSession(sessao)
        const { session } = await changeSessionWorkspace(sessao.id, path)
        workspaceCommitted = true
        atuais.current.atualizarSessaoNoEstado(session.id, {
          workspace: session.workspace,
          workspacePath: session.workspacePath,
          worktreePath: session.worktreePath,
          branch: session.branch,
          persistenceRevision: session.persistenceRevision,
        })
        document.title = session.workspacePath ?? session.title
        atuais.current.notificar(`Workspace alterado para ${session.workspacePath ?? session.title}`)
      } catch (error) {
        // C-1 (SPEC C §3) — pós-criação a modalidade/pasta são imutáveis.
        if (error instanceof Error && 'status' in error && 'code' in error) {
          const sessionError = error as { status: number; code: string }
          if (sessionError.status === 409 && sessionError.code === 'session_context_immutable') {
            atuais.current.notificar('A pasta desta conversa é imutável. Use "Iniciar outra conversa nesta pasta" para começar uma nova conversa com esta pasta.')
            return
          }
        }
        // Compensação: se a persistência já mudou antes de o Explorer falhar, restaura
        // o workspace anterior; terminais vivos não foram alterados nesta etapa.
        try {
          if (workspaceCommitted && previousPath !== null) {
            await changeSessionWorkspace(sessao.id, previousPath)
          }
        } catch { /* o erro original é o relevante para o usuário */ }
        throw error
      }
    } finally {
      setWorkspaceChangePending(false)
    }
  }, [workspaceChangePending])

  const handleBrowseActiveWorkspace = useCallback(async () => {
    setWorkspacePickerPending(true)
    try {
      const workspace = await pickSessionWorkspace()
      if (workspace) await handleChangeActiveWorkspace(workspace.path)
    } catch (error) {
      atuais.current.notificar(error instanceof Error ? error.message : 'Falha ao abrir o seletor de pastas')
    } finally {
      setWorkspacePickerPending(false)
    }
  }, [handleChangeActiveWorkspace])

  return {
    workspacePickerPending,
    workspaceChangePending,
    workspaceNativePickerAvailable,
    handlePickWorkspace,
    handleChangeActiveWorkspace,
    handleBrowseActiveWorkspace,
  }
}