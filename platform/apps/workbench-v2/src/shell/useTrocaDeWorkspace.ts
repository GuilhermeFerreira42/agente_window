// Troca de workspace (R3 do saneamento).
// Extrai do App.tsx: workspacePickerPending, workspaceChangePending, workspaceNativePickerAvailable,
// handlePickWorkspace, handleChangeActiveWorkspace, handleBrowseActiveWorkspace.

import { useState, useCallback, useRef, useEffect } from 'react'
import type { WorkspaceDescriptor } from '../services/sessions/sessionsClient'
import type { Session } from '../types'
import type { AcaoComEdicaoPendente } from './trocaDeSessao'

interface TrocaDeWorkspacePortas {
  /** Seletor nativo de pastas. */
  pickSessionWorkspace: () => Promise<WorkspaceDescriptor | undefined>
  /** Valida e normaliza o caminho da pasta. */
  validateSessionWorkspace: (path: string) => Promise<WorkspaceDescriptor>
  /** Troca o workspace da sessão no servidor. */
  changeSessionWorkspace: (sessionId: string, path: string) => Promise<{ session: Session }>
  /** Persiste a sessão no servidor. */
  persistirSessao: (sessao: Session) => Promise<Session>
  /** Notificação para o usuário (pode ser definida depois via ref). */
  notificar?: (mensagem: string) => void
  /** Verifica se pode prosseguir (ex: avisos não lidos). */
  podeComAviso?: (acao: AcaoComEdicaoPendente) => boolean
  /** Sessão ativa atual. */
  sessaoAtiva?: () => Session | undefined
  /** Se há sessões. */
  temSessoes?: () => boolean
  /** Se o landing está visível. */
  landingVisivel?: () => boolean
  /** Atualiza o workspace selecionado no landing. */
  setWorkspaceSelecionado?: (workspace: WorkspaceDescriptor | undefined) => void
  /** Atualiza o contexto do landing. */
  setLandingContexto?: (contexto: 'chat' | 'workspace') => void
  /** Atualiza as sessões no estado (para troca em sessão ativa). */
  atualizarSessaoNoEstado?: (sessionId: string, atualizacao: Partial<Session>) => void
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

interface TrocaDeWorkspaceSetters {
  setNotificar: (fn: (mensagem: string) => void) => void
  setPodeComAviso: (fn: (acao: AcaoComEdicaoPendente) => boolean) => void
  setSessaoAtiva: (fn: () => Session | undefined) => void
  setTemSessoes: (fn: () => boolean) => void
  setLandingVisivel: (fn: () => boolean) => void
  setWorkspaceSelecionado: (fn: (workspace: WorkspaceDescriptor | undefined) => void) => void
  setLandingContexto: (fn: (contexto: 'chat' | 'workspace') => void) => void
  setAtualizarSessaoNoEstado: (fn: (sessionId: string, atualizacao: Partial<Session>) => void) => void
}

/**
 * Hook para gerenciar a troca de workspace.
 * Recebe as portas (dependências) e expõe estado e ações.
 * As funções que são definidas depois no componente podem ser configuradas via setters
 * (útil quando o hook é chamado antes das funções existirem no componente).
 */
export function useTrocaDeWorkspace(
  portas: TrocaDeWorkspacePortas
): TrocaDeWorkspaceEstado & TrocaDeWorkspaceAcoes & TrocaDeWorkspaceSetters {
  const [workspacePickerPending, setWorkspacePickerPending] = useState(false)
  const [workspaceChangePending, setWorkspaceChangePending] = useState(false)
  const [workspaceNativePickerAvailable, setWorkspaceNativePickerAvailable] = useState(true)

  // Refs para funções que podem ser definidas depois (após o render inicial).
  const notificarRef = useRef<((mensagem: string) => void) | undefined>(portas.notificar)
  const podeComAvisoRef = useRef<((acao: AcaoComEdicaoPendente) => boolean) | undefined>(portas.podeComAviso)
  const sessaoAtivaRef = useRef<(() => Session | undefined) | undefined>(portas.sessaoAtiva)
  const temSessoesRef = useRef<(() => boolean) | undefined>(portas.temSessoes)
  const landingVisivelRef = useRef<(() => boolean) | undefined>(portas.landingVisivel)
  const setWorkspaceSelecionadoRef = useRef<((workspace: WorkspaceDescriptor | undefined) => void) | undefined>(portas.setWorkspaceSelecionado)
  const setLandingContextoRef = useRef<((contexto: 'chat' | 'workspace') => void) | undefined>(portas.setLandingContexto)
  const atualizarSessaoNoEstadoRef = useRef<((sessionId: string, atualizacao: Partial<Session>) => void) | undefined>(portas.atualizarSessaoNoEstado)

  const setNotificar = useCallback((fn: (mensagem: string) => void) => {
    notificarRef.current = fn
  }, [])

  const setPodeComAviso = useCallback((fn: (acao: AcaoComEdicaoPendente) => boolean) => {
    podeComAvisoRef.current = fn
  }, [])

  const setSessaoAtiva = useCallback((fn: () => Session | undefined) => {
    sessaoAtivaRef.current = fn
  }, [])

  const setTemSessoes = useCallback((fn: () => boolean) => {
    temSessoesRef.current = fn
  }, [])

  const setLandingVisivel = useCallback((fn: () => boolean) => {
    landingVisivelRef.current = fn
  }, [])

  const setWorkspaceSelecionado = useCallback((fn: (workspace: WorkspaceDescriptor | undefined) => void) => {
    setWorkspaceSelecionadoRef.current = fn
  }, [])

  const setLandingContexto = useCallback((fn: (contexto: 'chat' | 'workspace') => void) => {
    setLandingContextoRef.current = fn
  }, [])

  const setAtualizarSessaoNoEstado = useCallback((fn: (sessionId: string, atualizacao: Partial<Session>) => void) => {
    atualizarSessaoNoEstadoRef.current = fn
  }, [])

  const notificar = useCallback((mensagem: string) => {
    notificarRef.current?.(mensagem)
  }, [])

  const podeComAviso = useCallback((acao: AcaoComEdicaoPendente) => {
    return podeComAvisoRef.current?.(acao) ?? false
  }, [])

  const sessaoAtiva = useCallback(() => {
    return sessaoAtivaRef.current?.()
  }, [])

  const temSessoes = useCallback(() => {
    return temSessoesRef.current?.() ?? false
  }, [])

  const landingVisivel = useCallback(() => {
    return landingVisivelRef.current?.() ?? false
  }, [])

  const handlePickWorkspace = useCallback(async () => {
    if (workspacePickerPending || !podeComAviso('escolher-pasta')) return
    setWorkspacePickerPending(true)
    try {
      const workspace = await portas.pickSessionWorkspace()
      if (workspace) {
        setWorkspaceSelecionadoRef.current?.(workspace)
        setLandingContextoRef.current?.('workspace')
      }
      setWorkspaceNativePickerAvailable(true)
    } catch (error) {
      setWorkspaceNativePickerAvailable(false)
      notificar('Seletor nativo indisponível. Digite o caminho da pasta manualmente.')
    } finally {
      setWorkspacePickerPending(false)
    }
  }, [workspacePickerPending, portas, podeComAviso, notificar])

  const handleChangeActiveWorkspace = useCallback(async (path: string) => {
    if (workspaceChangePending) return
    if (landingVisivel() && !podeComAviso('trocar-pasta')) {
      throw new Error('Salve as alterações abertas no editor antes de trocar de pasta.')
    }
    setWorkspaceChangePending(true)
    try {
      if (landingVisivel()) {
        const workspace = await portas.validateSessionWorkspace(path)
        const response = await fetch('/fs/workspace', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ path: workspace.path })
        })
        if (!response.ok) throw new Error(`Falha ao atualizar Explorer (${response.status})`)
        setWorkspaceSelecionadoRef.current?.(workspace)
        setLandingContextoRef.current?.('workspace')
        document.title = workspace.path
        notificar(`Workspace selecionado: ${workspace.path}`)
        return
      }
      if (!temSessoes()) {
        return
      }
      const sessao = sessaoAtiva()
      if (!sessao) return
      const previousPath = sessao.worktreePath ?? sessao.workspacePath
      let workspaceCommitted = false
      try {
        if (!sessao.isDraft) await portas.persistirSessao(sessao)
        const { session } = await portas.changeSessionWorkspace(sessao.id, path)
        workspaceCommitted = true
        atualizarSessaoNoEstadoRef.current?.(session.id, {
          workspace: session.workspace,
          workspacePath: session.workspacePath,
          worktreePath: session.worktreePath,
          branch: session.branch,
          persistenceRevision: session.persistenceRevision,
        })
        document.title = session.workspacePath ?? session.title
        notificar(`Workspace alterado para ${session.workspacePath ?? session.title}`)
      } catch (error) {
        // C-1 (SPEC C §3) — pós-criação a modalidade/pasta são imutáveis.
        if (error instanceof Error && 'status' in error && 'code' in error) {
          const sessionError = error as { status: number; code: string }
          if (sessionError.status === 409 && sessionError.code === 'session_context_immutable') {
            notificar('A pasta desta conversa é imutável. Use "Iniciar outra conversa nesta pasta" para começar uma nova conversa com esta pasta.')
            return
          }
        }
        // Compensação: se a persistência já mudou antes de o Explorer falhar, restaura
        // o workspace anterior; terminais vivos não foram alterados nesta etapa.
        try {
          if (workspaceCommitted && previousPath !== null) {
            await portas.changeSessionWorkspace(sessao.id, previousPath)
          }
        } catch { /* o erro original é o relevante para o usuário */ }
        throw error
      }
    } finally {
      setWorkspaceChangePending(false)
    }
  }, [workspaceChangePending, portas, podeComAviso, notificar, landingVisivel, temSessoes, sessaoAtiva])

  const handleBrowseActiveWorkspace = useCallback(async () => {
    setWorkspacePickerPending(true)
    try {
      const workspace = await portas.pickSessionWorkspace()
      if (workspace) await handleChangeActiveWorkspace(workspace.path)
    } catch (error) {
      notificar(error instanceof Error ? error.message : 'Falha ao abrir o seletor de pastas')
    } finally {
      setWorkspacePickerPending(false)
    }
  }, [portas, handleChangeActiveWorkspace, notificar])

  return {
    workspacePickerPending,
    workspaceChangePending,
    workspaceNativePickerAvailable,
    handlePickWorkspace,
    handleChangeActiveWorkspace,
    handleBrowseActiveWorkspace,
    setNotificar,
    setPodeComAviso,
    setSessaoAtiva,
    setTemSessoes,
    setLandingVisivel,
    setWorkspaceSelecionado,
    setLandingContexto,
    setAtualizarSessaoNoEstado,
  }
}