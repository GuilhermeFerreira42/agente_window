// R2 — criação de sessão pela landing: primeiro envio e "nova sessão".
// A AVALIAÇÃO das pré-condições e o controlador de fases do primeiro envio
// já moram em domain/primeiroEnvio.ts e hooks/useLandingSubmission.ts; este
// módulo fica com a ORQUESTRAÇÃO: montar as portas, semear a época de
// navegação, publicar o envio e abrir a sessão criada. Nenhum efeito de
// produto é decidido aqui — só a sequência.
import { useCallback, useMemo, useRef, type MutableRefObject } from 'react'
import { executarPrimeiroEnvio, type PortasPrimeiroEnvio } from '../domain/primeiroEnvio'
import { tokenDaSelecao } from '../domain/selecaoModelo'
import type { EntradaSubmitLanding } from '../hooks/useLandingSubmission'
import type { Attachment, Session } from '../types'
import type { NewSessionViewState } from '../domain/newSessionViewState'
import type { SelecaoModelo } from '../bairros/2-inteligencia/casas/conversa'
import type { ModoAgir, NivelPermissaoAgir } from '../bairros/2-inteligencia/casas/agir'
import type { WorkspaceDescriptor } from '../services/sessions/sessionsClient'
import type { prepararAnexosDaLanding } from '../services/sessions/enviarComAnexos'
import type { EscolhaAnexos } from '../services/sessions/envioVisao'
import { seedCreatedFromNewSession } from '../domain/newSessionViewState'

export interface PortasCriacaoDeSessao {
  workspacePickerPending: () => boolean
  workspaceChangePending: () => boolean
  selectedWorkspace: () => WorkspaceDescriptor | undefined
  newSessionState: () => NewSessionViewState
  podeComAviso: (acao: 'nova-sessao' | 'primeiro-envio') => boolean
  notificar: (mensagem: string) => void

  /** Remove os recursos do BOOT (a sessão fantasma da landing). */
  removerRecursosDoBoot: () => void
  /** Troca a aba auxiliar para a da nova sessão (layout semeado pela landing). */
  aplicarAbaAuxiliar: (viewContainerId: 'changes' | 'files') => void
  /** Espelha a sessão recém-criada sem esperar o render (o envio pode começar no mesmo tick). */
  espelharSessaoCriada: (sessao: Session) => void
  /** Abertura registrada pelo coordenador (openCreatedSession). */
  abrirSessao: (sessao: Session) => void
  definirLandingVisivel: (visivel: boolean) => void
  definirPainelMobile: (pane: 'chat' | 'editor' | 'details') => void
  limparWorkspaceSelecionado: () => void
  definirContextoLanding: (contexto: 'chat' | 'workspace') => void
  definirRecursoAnteriorNoLayout: (sessionId: string) => void

  definirModeloDoChat: (runKey: string, token: string) => void
  definirModoDoChat: (runKey: string, modo: ModoAgir) => void
  definirPermissaoDoChat: (runKeyPermissao: string, permissao: NivelPermissaoAgir) => void

  prepararAnexosDaLanding: typeof prepararAnexosDaLanding
  criarWorktree: (caminhoRaiz: string, slug: string, id: string) => Promise<{ repoRoot: string; path: string | null; slug: string; branch: string | null }>
  persistirSessao: (sessao: Session) => Promise<unknown>
  /** Envolve handleSend; devolve 'abortado' quando o envio morre por navegação. */
  enviarMensagem: (texto: string, anexos: Attachment[], alvo: { sessionId: string; chatId: string }, selecaoModelo: SelecaoModelo, opcoes?: { modo?: ModoAgir; permissao?: NivelPermissaoAgir; sessao?: Session; esperarPublicacao?: boolean; escolhaJaFeita?: boolean; escolhaVisao?: EscolhaAnexos }) => Promise<unknown>
  /** O App mantém a época; este módulo a semeia ao abrir a sessão criada. */
  navegacaoEnvio: MutableRefObject<{ assinatura: string; epoca: number; landing: boolean }>
}

/** Fábrica pura — os testes injetam portas controladas. */
export function criarCriacaoDeSessao(p: PortasCriacaoDeSessao) {
  /** "Nova sessão": abre o mesmo SessionLanding validado; nada existe antes da primeira mensagem. */
  const novaSessao = (): void => {
    // FATIA-06.2: o + GLOBAL abre sempre o mesmo SessionLanding validado.
    // O rascunho e o worktree só passam a existir após a primeira mensagem.
    if (p.workspacePickerPending() || p.workspaceChangePending() || !p.podeComAviso('nova-sessao')) return
    p.removerRecursosDoBoot()
    p.definirContextoLanding('chat')
    p.definirLandingVisivel(true)
    p.definirPainelMobile('chat')
    p.notificar('Nova sessão pronta para escolher contexto')
  }

  /** Aprendeu pela landing: semeia layout/aba, espelha e abre a sessão. */
  const abrirSessaoCriada = (sessao: Session): void => {
    const seededLayout = seedCreatedFromNewSession(p.newSessionState())
    p.aplicarAbaAuxiliar(seededLayout.activeViewContainerId)
    p.removerRecursosDoBoot()
    // A publicação do primeiro envio pode começar no mesmo tick, antes do
    // React renderizar. O espelho precisa conhecer a sessão criada sem usar
    // depois um fallback que ressuscite uma sessão removida durante o upload.
    p.espelharSessaoCriada(sessao)
    p.abrirSessao(sessao)
    p.definirLandingVisivel(false)
    p.limparWorkspaceSelecionado()
    p.definirContextoLanding('chat')
    p.definirRecursoAnteriorNoLayout(sessao.id)
    p.definirPainelMobile('chat')
  }

  /** T12 — pré-condições VISÍVEIS do primeiro envio: os fatos e os avisos ficam
   * aqui; a AVALIAÇÃO é do hook (useLandingSubmission), que recusa antes de qualquer
   * efeito da tentativa (sem lock/pending) e descarta a identidade confirmada. */
  const preCondicoesEnvio = (contexto: 'chat' | 'workspace'): boolean => {
    // Ressalva do reteste 16/11 — recusa VISÍVEL com texto devolvido.
    if (p.workspacePickerPending()) { p.notificar('A pasta ainda está sendo escolhida; envie a mensagem de novo.'); return false }
    if (p.workspaceChangePending()) { p.notificar('A pasta ainda está sendo validada; envie a mensagem de novo.'); return false }
    if (!p.podeComAviso('primeiro-envio')) return false // podeComAviso já avisa
    // C-1 — Pasta exige pasta escolhida (sem fallback 'workspace-local').
    if (contexto === 'workspace' && !p.selectedWorkspace()) {
      p.notificar('Escolha uma pasta real do disco para começar uma conversa workspace.')
      return false
    }
    return true
  }

  // C-2 — primeiro envio: o contexto de navegação + o controlador de fases (domain), sem timer pós-create.
  const publicarPrimeiroEnvio = async (entrada: EntradaSubmitLanding): Promise<boolean> => {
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
          const workspaceAtual = p.selectedWorkspace()
          const slug = workspaceAtual?.path === caminhoRaiz ? workspaceAtual.slug : caminhoRaiz.split(/[\\/]/).filter(Boolean).pop() ?? 'pasta'
          return p.criarWorktree(caminhoRaiz, slug, id)
        },
        persistir: async (sessao) => { await p.persistirSessao(sessao) },
        publicar: async (sessao, chatId, snap) => {
          if (!contextoLandingAtual()) throw new Error('A navegação mudou; o rascunho foi preservado e nada foi enviado ao modelo.')
          const anexosLanding = await p.prepararAnexosDaLanding({ sessionId: sessao.id, chatId, texto: snap.texto, anexos: [...(snap.anexos ?? [])], workspaceRoot: snap.contexto === 'workspace' ? snap.workspacePath : null, escolhaJaFeita: true }) // C-3a — escolha+transferência antes de abrir a conversa
          if (!contextoLandingAtual()) throw new Error('A navegação mudou; o rascunho e os anexos transferidos foram preservados. Nada foi enviado ao modelo.')
          abrirSessaoCriada(sessao)
          // C2-RV01 — admissão grava par/modo/permissão por runKey (composer+F5).
          const runKey = `${sessao.id}:${chatId}`
          p.definirModeloDoChat(runKey, tokenDaSelecao(snap.selecaoModelo))
          p.definirModoDoChat(runKey, snap.modo)
          // A sessão e suas escolhas ainda aguardam o render; semear a época
          // já com a navegação esperada para capturá-la antes do primeiro ACK.
          p.navegacaoEnvio.current = { assinatura: JSON.stringify([false, sessao.id, chatId, tokenDaSelecao(snap.selecaoModelo), snap.modo]),
            epoca: p.navegacaoEnvio.current.epoca + 1, landing: false }
          p.definirPermissaoDoChat(`${runKey}:${sessao.worktreePath ?? sessao.workspacePath ?? null}`, snap.permissao)
          // C2-RV02 — publicação DURÁVEL (ACK da fila P) antes do efeito remoto.
          const resultadoEnvio = await p.enviarMensagem(snap.texto, anexosLanding, { sessionId: sessao.id, chatId }, snap.selecaoModelo, { modo: snap.modo, permissao: snap.permissao, sessao, esperarPublicacao: true, escolhaJaFeita: true, escolhaVisao: entrada.escolhaVisao })
          if (resultadoEnvio === 'abortado') throw new Error('O envio não foi concluído; o rascunho foi preservado.')
        },
      } satisfies PortasPrimeiroEnvio,
    })
    if (!resultado.ok && resultado.motivo) p.notificar(resultado.motivo)
    return resultado.ok
  }

  return { novaSessao, abrirSessaoCriada, preCondicoesEnvio, publicarPrimeiroEnvio }
}

/** Hook React — guarda as portas vivas em refs e expõe callbacks estáveis. */
export function useCriacaoDeSessao(o: Omit<PortasCriacaoDeSessao, 'workspacePickerPending' | 'workspaceChangePending' | 'selectedWorkspace' | 'newSessionState' | 'podeComAviso'> & {
  workspacePickerPending: boolean
  workspaceChangePending: boolean
  selectedWorkspace: WorkspaceDescriptor | undefined
  newSessionState: NewSessionViewState
  podeComAviso: (acao: 'nova-sessao' | 'primeiro-envio') => boolean
}) {
  const refs = useRef({ workspacePickerPending: o.workspacePickerPending, workspaceChangePending: o.workspaceChangePending, selectedWorkspace: o.selectedWorkspace, newSessionState: o.newSessionState, podeComAviso: o.podeComAviso })
  refs.current = { workspacePickerPending: o.workspacePickerPending, workspaceChangePending: o.workspaceChangePending, selectedWorkspace: o.selectedWorkspace, newSessionState: o.newSessionState, podeComAviso: o.podeComAviso }
  const criacao = useMemo(() => criarCriacaoDeSessao({
    workspacePickerPending: () => refs.current.workspacePickerPending,
    workspaceChangePending: () => refs.current.workspaceChangePending,
    selectedWorkspace: () => refs.current.selectedWorkspace,
    newSessionState: () => refs.current.newSessionState,
    podeComAviso: (acao) => refs.current.podeComAviso(acao),
    notificar: o.notificar,
    removerRecursosDoBoot: o.removerRecursosDoBoot,
    aplicarAbaAuxiliar: o.aplicarAbaAuxiliar,
    espelharSessaoCriada: o.espelharSessaoCriada,
    abrirSessao: o.abrirSessao,
    definirLandingVisivel: o.definirLandingVisivel,
    definirPainelMobile: o.definirPainelMobile,
    limparWorkspaceSelecionado: o.limparWorkspaceSelecionado,
    definirContextoLanding: o.definirContextoLanding,
    definirRecursoAnteriorNoLayout: o.definirRecursoAnteriorNoLayout,
    definirModeloDoChat: o.definirModeloDoChat,
    definirModoDoChat: o.definirModoDoChat,
    definirPermissaoDoChat: o.definirPermissaoDoChat,
    prepararAnexosDaLanding: o.prepararAnexosDaLanding,
    criarWorktree: o.criarWorktree,
    persistirSessao: o.persistirSessao,
    enviarMensagem: o.enviarMensagem,
    navegacaoEnvio: o.navegacaoEnvio,
    // eslint-disable-next-line react-hooks/exhaustive-deps -- as portas injetadas são estáveis por contrato do App
  }), [o.notificar, o.removerRecursosDoBoot, o.aplicarAbaAuxiliar, o.espelharSessaoCriada, o.abrirSessao, o.definirLandingVisivel, o.definirPainelMobile, o.limparWorkspaceSelecionado, o.definirContextoLanding, o.definirRecursoAnteriorNoLayout, o.definirModeloDoChat, o.definirModoDoChat, o.definirPermissaoDoChat, o.prepararAnexosDaLanding, o.criarWorktree, o.persistirSessao, o.enviarMensagem, o.navegacaoEnvio])
  const handleNewSession = useCallback(() => criacao.novaSessao(), [criacao])
  const handleLandingSubmit = useCallback((entrada: EntradaSubmitLanding) => criacao.publicarPrimeiroEnvio(entrada), [criacao])
  const preCondicoesPrimeiroEnvio = useCallback((contexto: 'chat' | 'workspace') => criacao.preCondicoesEnvio(contexto), [criacao])
  return { handleNewSession, handleLandingSubmit, preCondicoesPrimeiroEnvio, abrirSessaoCriada: criacao.abrirSessaoCriada }
}
