// R3 — dono React do estado da troca de pasta: flags de "em voo", oferta do
// seletor nativo e as portas reais injetadas na fábrica pura. O App só junta.
import { useCallback, useMemo, useRef, useState } from 'react'
import type { Session } from '../types'
import { SessionPersistenceError, type WorkspaceDescriptor } from '../services/sessions/sessionsClient'
import { criarTrocaDeWorkspace } from './trocaDeWorkspace'

export interface UseTrocaDeWorkspaceOptions {
  landingVisivel: boolean
  temSessoes: boolean
  sessaoAtiva: Session
  podeComAviso: (acao: 'escolher-pasta' | 'trocar-pasta') => boolean
  selecionarPasta: () => Promise<WorkspaceDescriptor | undefined>
  validarPasta: (path: string) => Promise<WorkspaceDescriptor>
  /** POST /fs/workspace — o App implementa com fetch (headers/body do contrato atual). */
  publicarWorkspaceNoExplorer: (path: string) => Promise<void>
  trocarPastaDaSessao: (sessionId: string, path: string) => Promise<{ session: Session }>
  persistirSessao: (session: Session) => Promise<unknown>
  aplicarSessaoPersistida: (session: Session) => void
  definirWorkspaceSelecionado: (workspace: WorkspaceDescriptor) => void
  definirContextoLanding: (contexto: 'workspace' | 'chat') => void
  definirTitulo: (titulo: string) => void
  notificar: (mensagem: string) => void
}

export function useTrocaDeWorkspace(o: UseTrocaDeWorkspaceOptions) {
  const [workspacePickerPending, setWorkspacePickerPending] = useState(false)
  const [workspaceChangePending, setWorkspaceChangePending] = useState(false)
  const [workspaceNativePickerAvailable, setWorkspaceNativePickerAvailable] = useState(true)

  // Portas vivas: a fábrica lê via funções, nunca via closures congeladas.
  const refs = useRef({ landingVisivel: o.landingVisivel, temSessoes: o.temSessoes, sessaoAtiva: o.sessaoAtiva, podeComAviso: o.podeComAviso })
  refs.current = { landingVisivel: o.landingVisivel, temSessoes: o.temSessoes, sessaoAtiva: o.sessaoAtiva, podeComAviso: o.podeComAviso }
  const pickerRef = useRef(false); pickerRef.current = workspacePickerPending
  const trocaRef = useRef(false); trocaRef.current = workspaceChangePending

  const troca = useMemo(() => criarTrocaDeWorkspace({
    landingVisivel: () => refs.current.landingVisivel,
    temSessoes: () => refs.current.temSessoes,
    sessaoAtiva: () => refs.current.sessaoAtiva,
    podeComAviso: (acao) => refs.current.podeComAviso(acao),
    selecionarPasta: () => o.selecionarPasta(),
    validarPasta: (path) => o.validarPasta(path),
    publicarWorkspaceNoExplorer: (path) => o.publicarWorkspaceNoExplorer(path),
    trocarPastaDaSessao: (sessionId, path) => o.trocarPastaDaSessao(sessionId, path),
    persistirSessao: (session) => o.persistirSessao(session),
    aplicarSessaoPersistida: (session) => o.aplicarSessaoPersistida(session),
    definirWorkspaceSelecionado: (workspace) => o.definirWorkspaceSelecionado(workspace),
    definirContextoLanding: (contexto) => o.definirContextoLanding(contexto),
    definirTitulo: (titulo) => o.definirTitulo(titulo),
    notificar: (mensagem) => o.notificar(mensagem),
    ehConflitoDeContextoImutavel: (error) => error instanceof SessionPersistenceError && error.status === 409 && error.code === 'session_context_immutable',
    pendenciaPicker: { atual: () => pickerRef.current, definir: (v) => { pickerRef.current = v; setWorkspacePickerPending(v) } },
    pendenciaTroca: { atual: () => trocaRef.current, definir: (v) => { trocaRef.current = v; setWorkspaceChangePending(v) } },
    nativePicker: { definir: setWorkspaceNativePickerAvailable },
    // A fábrica lê `error` via o próprio parâmetro; SessionPersistenceError vem do cliente real.
  }), [o.selecionarPasta, o.validarPasta, o.publicarWorkspaceNoExplorer, o.trocarPastaDaSessao, o.persistirSessao, o.aplicarSessaoPersistida, o.definirWorkspaceSelecionado, o.definirContextoLanding, o.definirTitulo, o.notificar])

  const handlePickWorkspace = useCallback(() => troca.escolherPasta(), [troca])
  const handleChangeActiveWorkspace = useCallback((path: string) => troca.trocarPastaAtiva(path), [troca])
  const handleBrowseActiveWorkspace = useCallback(() => troca.navegarPeloSeletor(), [troca])

  return { workspacePickerPending, workspaceChangePending, workspaceNativePickerAvailable, handlePickWorkspace, handleChangeActiveWorkspace, handleBrowseActiveWorkspace }
}
