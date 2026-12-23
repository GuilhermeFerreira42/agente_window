import { createSessionWorktree as criarWorktreePersistida, persistSession } from '../services/sessions/sessionsClient'
// ============================================================================
// shell/useCriacaoDeSessao.ts — S7/R2: criação de sessão e primeiro envio a
// partir da tela inicial (landing). Extraído do síndico (`App.tsx`) SEM mudar
// comportamento:
//   - o "+" GLOBAL (`handleNewSession`): abre o mesmo SessionLanding
//     validado, mexe só em navegação (contexto, landing, pane mobile, aviso);
//   - a abertura pós-criação (`abrirSessaoCriada`): semeia o layout, remove os
//     recursos do BOOT, mescla a sessão na lista via espelho vivo (o primeiro
//     envio já está em voo quando o React ainda não renderizou), ativa a sessão
//     e registra o recurso anterior;
//   - as pré-condições VISÍVEIS do primeiro envio: fatos e avisos ficam aqui; a
//     AVALIAÇÃO (recusa antes de qualquer efeito) é do hook da landing
//     (`useLandingSubmission`), que já descarta a identidade confirmada;
//   - o envio (`handleLandingSubmit`): o controlador de fases é o domínio
//     (`domain/primeiroEnvio.executarPrimeiroEnvio`) — este hook só monta as
//     PORTAS (worktree/persistência/publicação) e o ACK permanece antes de
//     qualquer efeito remoto. A recuperação de rascunho e de anexos segue
//     intacta: em falha, o rascunho e os anexos transferidos são preservados.
//
// Retentativa do MESMO rascunho (geração igual) NÃO cria outra sessão nem
// duplica mensagem — a identidade confirmada é reaproveitada pelo domínio.
//
// Regras reaproveitadas, não reimplementadas:
//   domain/primeiroEnvio.ts (construirSessaoChat/Workspace, executarPrimeiroEnvio),
//   domain/landingDraft.ts (snapshot), domain/newSessionViewState.ts
//   (seedCreatedFromNewSession), hooks/useFusaoAnexos.ts (reconciliação F5),
//   domain/sessionsManagement.ts (mergeCreatedSession), services/…/prepararAnexosDaLanding.
// ============================================================================
import { chaveDePermissaoDoChat } from '../domain/permissaoDoChat'
import { flushSync } from 'react-dom'
import { type Dispatch, type MutableRefObject, type SetStateAction } from 'react'
import type { Attachment, Session } from '../types'
import type { WorkspaceDescriptor } from '../services/sessions/sessionsClient'
import type { EscolhaAnexos } from '../services/sessions/envioVisao'
import type { SelecaoModelo } from '../bairros/2-inteligencia/casas/conversa'
import type { ModoAgir, NivelPermissaoAgir } from '../bairros/2-inteligencia/casas/agir'
import { tokenDaSelecao } from '../domain/selecaoModelo'
import { executarPrimeiroEnvio } from '../domain/primeiroEnvio'
import { seedCreatedFromNewSession, type NewSessionViewState } from '../domain/newSessionViewState'
import { mergeCreatedSession } from '../domain/sessionsManagement'
import type { AcaoComEdicaoPendente } from './trocaDeSessao'
import type { EntradaSubmitLanding } from '../hooks/useLandingSubmission'
import type { ResultadoEnvio } from '../services/sessions/enviarComAnexos'
import { useFusaoAnexos } from '../hooks/useFusaoAnexos'

/** O mesmo espelho de época que o síndico mantém para o cancelamento de envios. */
/** O mesmo BOOT_SESSION_ID do síndico: sessão 'rascunho' da landing sem sessões. */
const BOOT_SESSION_ID = 'draft-empty'

export interface EspelhoNavegacaoEnvio {
  assinatura: string
  epoca: number
  landing: boolean
}

/** Preferências por chat GRAVÁVEIS (o par/modo/permissão do snapshot). */
export interface PreferenciasPorChatGravavel {
  definirModelo: (chatKey: string, modelo: string) => void
  definirModo: (chatKey: string, modo: ModoAgir) => void
  definirPermissao: (chatKey: string, permissao: NivelPermissaoAgir) => void
}

export interface PortasCriacaoDeSessao {
  // fatos das pré-condições visíveis (o aviso é exibido por estes fatos)
  readonly workspacePickerPending: boolean
  readonly workspaceChangePending: boolean
  readonly podeComAviso: (acao: AcaoComEdicaoPendente) => boolean
  readonly selectedWorkspace: WorkspaceDescriptor | undefined
  readonly setSelectedWorkspace: (desc: WorkspaceDescriptor | undefined) => void
  // navegação / destino
  readonly newSessionLanding: boolean
  readonly setNewSessionLanding: (visivel: boolean) => void
  readonly setLandingContexto: (contexto: 'chat' | 'workspace') => void
  readonly setMobilePane: (pane: 'chat' | 'editor' | 'details') => void
  readonly setAuxiliaryTab: (view: 'changes' | 'files') => void
  readonly newSessionState: NewSessionViewState
  // destino / identidade da sessão criada
  readonly sessions: Session[]
  readonly activeSessionId: string
  readonly sessionsRef: MutableRefObject<Session[]>
  readonly setSessions: Dispatch<SetStateAction<Session[]>>
  readonly openCreatedSession: (sessao: Session) => void
  readonly removeSessionResources: (sessionId: string) => void
  readonly layoutSyncRef: { readonly current: { setPreviousResource(sessionId: string): void } | null }
  // publicação do primeiro envio
  readonly navegacaoEnvio: MutableRefObject<EspelhoNavegacaoEnvio>
  readonly preferenciasPorChat: PreferenciasPorChatGravavel
  readonly createSessionWorktree: (workspacePath: string, slug: string, sessionId: string) => Promise<{ repoRoot: string; path: string | null; slug: string; branch: string | null }>
  readonly persistirSessao: (sessao: Session) => void | Promise<void>
  readonly prepararAnexos: (entrada: {
    sessionId: string
    chatId: string
    texto: string
    anexos: Attachment[]
    workspaceRoot: string | null
    escolhaJaFeita?: boolean
  }) => Promise<Attachment[]>
  readonly enviar: (
    texto: string,
    anexos: Attachment[],
    destino: { sessionId: string; chatId: string },
    selecao: SelecaoModelo,
    opcoes?: {
      modo?: ModoAgir
      permissao?: NivelPermissaoAgir
      sessao?: Session
      esperarPublicacao?: boolean
      escolhaJaFeita?: boolean
      escolhaVisao?: EscolhaAnexos
      epocaEnvio?: number
    },
  ) => void | 'abortado' | Promise<ResultadoEnvio>
  readonly notify: (mensagem: string) => void
}

type PortasDePersistencia = 'createSessionWorktree' | 'persistirSessao'
const persistirCriacao = async (sessao: Session) => { await persistSession(sessao) }

export function useCriacaoDeSessao(portas: Omit<PortasCriacaoDeSessao, PortasDePersistencia> & Partial<Pick<PortasCriacaoDeSessao, PortasDePersistencia>>) {
  const {
    workspacePickerPending, workspaceChangePending, podeComAviso, selectedWorkspace, setSelectedWorkspace,
    newSessionLanding, setNewSessionLanding, setLandingContexto, setMobilePane, setAuxiliaryTab, newSessionState,
    sessions, activeSessionId, sessionsRef, setSessions, openCreatedSession, removeSessionResources, layoutSyncRef,
    navegacaoEnvio, preferenciasPorChat, createSessionWorktree = criarWorktreePersistida,
    persistirSessao = persistirCriacao, prepararAnexos, enviar, notify,
  } = portas

  const handleNewSession = () => {
    // FATIA-06.2: o + GLOBAL abre sempre o mesmo SessionLanding validado.
    // O rascunho e o worktree só passam a existir após a primeira mensagem.
    if (workspacePickerPending || workspaceChangePending || !podeComAviso('nova-sessao')) return
    removeSessionResources(BOOT_SESSION_ID)
    setLandingContexto('chat')
    setNewSessionLanding(true)
    setMobilePane('chat')
    notify('Nova sessão pronta para escolher contexto')
  }

  // C-2 — abertura pós-criação: mesmas atualizações do fluxo da C-1 (seed+BOOT).
  const abrirSessaoCriada = (sessao: Session) => {
    const seededLayout = seedCreatedFromNewSession(newSessionState)
    setAuxiliaryTab(seededLayout.activeViewContainerId)
    removeSessionResources(BOOT_SESSION_ID)
    // A publicação do primeiro envio pode começar no mesmo tick, antes do
    // React renderizar. O espelho precisa conhecer a sessão criada sem usar
    // depois um fallback que ressuscite uma sessão removida durante o upload.
    sessionsRef.current = mergeCreatedSession(sessionsRef.current, sessao)
    openCreatedSession(sessao)
    setNewSessionLanding(false)
    setSelectedWorkspace(undefined)
    setLandingContexto('chat')
    layoutSyncRef.current?.setPreviousResource(sessao.id)
    setMobilePane('chat')
  }

  useFusaoAnexos({ sessions, activeSessionId, newSessionLanding, setSessions }) // C-3a F5/offline

  // T12 — pré-condições VISÍVEIS do primeiro envio: os fatos e os avisos ficam
  // aqui; a AVALIAÇÃO é do hook (useLandingSubmission), que recusa antes de qualquer
  // efeito da tentativa (sem lock/pending) e descarta a identidade confirmada.
  const preCondicoesPrimeiroEnvio = (contexto: 'chat' | 'workspace'): boolean => {
    // Ressalva do reteste 16/11 — recusa VISÍVEL com texto devolvido.
    if (workspacePickerPending) { notify('A pasta ainda está sendo escolhida; envie a mensagem de novo.'); return false }
    if (workspaceChangePending) { notify('A pasta ainda está sendo validada; envie a mensagem de novo.'); return false }
    if (!podeComAviso('primeiro-envio')) return false // podeComAviso já avisa
    // C-1 — Pasta exige pasta escolhida (sem fallback 'workspace-local').
    if (contexto === 'workspace' && !selectedWorkspace) {
      notify('Escolha uma pasta real do disco para começar uma conversa workspace.')
      return false
    }
    return true
  }

  // C-2 — primeiro envio: o contexto de navegação + o controlador de fases (domain), sem timer pós-create.
  const handleLandingSubmit = async (entrada: EntradaSubmitLanding): Promise<boolean> => {
    const { snapshot, confirmada, aoConfirmar, aoEncerrar } = entrada
    const contextoLandingAtual = entrada.contextoAtual ?? (() => true)
    if (!contextoLandingAtual()) return false
    const resultado = await executarPrimeiroEnvio({
      snapshot,
      confirmada,
      aoConfirmar,
      aoEncerrar,
      gerarId: () => crypto.randomUUID(),
      portas: {
        // A mesma validação/criação de worktree de sempre (slug do dono).
        criarWorktree: async (caminhoRaiz, id) => {
          const slug = selectedWorkspace?.path === caminhoRaiz ? selectedWorkspace.slug : caminhoRaiz.split(/[\\/]/).filter(Boolean).pop() ?? 'pasta'
          const worktree = await createSessionWorktree(caminhoRaiz, slug, id)
          return { repoRoot: worktree.repoRoot, path: worktree.path, slug: worktree.slug, branch: worktree.branch }
        },
        persistir: async (sessao) => { await persistirSessao(sessao) },
        publicar: async (sessao, chatId, snap) => {
          if (!contextoLandingAtual()) throw new Error('A navegação mudou; o rascunho foi preservado e nada foi enviado ao modelo.')
          const anexosLanding = await prepararAnexos({ sessionId: sessao.id, chatId, texto: snap.texto, anexos: [...(snap.anexos ?? [])], workspaceRoot: snap.contexto === 'workspace' ? snap.workspacePath : null, escolhaJaFeita: true }) // C-3a — escolha+transferência antes de abrir a conversa
          if (!contextoLandingAtual()) throw new Error('A navegação mudou; o rascunho e os anexos transferidos foram preservados. Nada foi enviado ao modelo.')
          const runKey = `${sessao.id}:${chatId}`
          const modelo = tokenDaSelecao(snap.selecaoModelo)
          const assinatura = JSON.stringify([false, sessao.id, chatId, modelo, snap.modo])
          const epocaEnvioPrimeiroEnvio = navegacaoEnvio.current.epoca + 1
          // A abertura e as preferências devem ficar visíveis no mesmo commit
          // React antes que o envio consulte as guardas do chat recém-criado.
          flushSync(() => {
            abrirSessaoCriada(sessao)
            preferenciasPorChat.definirModelo(runKey, modelo)
            preferenciasPorChat.definirModo(runKey, snap.modo)
            navegacaoEnvio.current = { assinatura, epoca: epocaEnvioPrimeiroEnvio, landing: false }
            const permissionKey = chaveDePermissaoDoChat(sessao, chatId)
            preferenciasPorChat.definirPermissao(permissionKey, snap.permissao)
          })
          if (navegacaoEnvio.current.assinatura !== assinatura ||
              navegacaoEnvio.current.epoca !== epocaEnvioPrimeiroEnvio) {
            throw new Error('A navegação mudou; o rascunho e os anexos transferidos foram preservados. Nada foi enviado ao modelo.')
          }
          // C2-RV02 - publicação DURÁVEL (ACK da fila P) antes do efeito remoto.
          const resultadoEnvio = await enviar(snap.texto, anexosLanding, { sessionId: sessao.id, chatId }, snap.selecaoModelo, { modo: snap.modo, permissao: snap.permissao, sessao, esperarPublicacao: true, escolhaJaFeita: true, escolhaVisao: entrada.escolhaVisao, epocaEnvio: epocaEnvioPrimeiroEnvio })
          if (resultadoEnvio === 'abortado') throw new Error('O envio não foi concluído; o rascunho foi preservado.')
        },
      },
    })
    if (!resultado.ok && resultado.motivo) notify(resultado.motivo)
    return resultado.ok
  }

  const capturarContextoDaLanding = () => {
    const epoca = navegacaoEnvio.current.epoca
    return () => navegacaoEnvio.current.landing && navegacaoEnvio.current.epoca === epoca
  }

  return {
    capturarContextoDaLanding,
    handleNewSession,
    handleLandingSubmit,
    preCondicoesPrimeiroEnvio,
  }
}
