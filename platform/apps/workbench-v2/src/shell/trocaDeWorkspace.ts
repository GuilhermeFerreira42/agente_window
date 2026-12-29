// R3 — troca de pasta (landing e sessão ativa). Regra das três operações como
// fábrica pura, com os flags de "em voo" como portas explícitas; o hook dono
// do estado vivo fica em useTrocaDeWorkspace.ts. Nada aqui decide produto: o
// servidor responde 409 (imutável) e as guardas dizem se pode seguir — este
// módulo só orquestra a sequência e a compensação.
import type { Session } from '../types'
import type { WorkspaceDescriptor } from '../services/sessions/sessionsClient'

export interface PortasTrocaDeWorkspace {
  landingVisivel: () => boolean
  temSessoes: () => boolean
  sessaoAtiva: () => Session
  /** Guarda da edição pendente (T2). */
  podeComAviso: (acao: 'escolher-pasta' | 'trocar-pasta') => boolean
  selecionarPasta: () => Promise<WorkspaceDescriptor | undefined>
  validarPasta: (path: string) => Promise<WorkspaceDescriptor>
  /** POST /fs/workspace — o Explorer só enxerga a pasta depois que este publica. Lança em !ok. */
  publicarWorkspaceNoExplorer: (path: string) => Promise<void>
  trocarPastaDaSessao: (sessionId: string, path: string) => Promise<{ session: Session }>
  persistirSessao: (session: Session) => Promise<unknown>
  /** Mescla a sessão persistida no estado (workspace/worktree/branch/revision). */
  aplicarSessaoPersistida: (session: Session) => void
  definirWorkspaceSelecionado: (workspace: WorkspaceDescriptor) => void
  definirContextoLanding: (contexto: 'workspace' | 'chat') => void
  definirTitulo: (titulo: string) => void
  notificar: (mensagem: string) => void
  /** 409 da sessão pós-criação: a pasta é imutável; a orientação honesta é começar OUTRA conversa. */
  ehConflitoDeContextoImutavel: (error: unknown) => boolean
  /** Flags de "em voo" — o hook guarda o estado React; aqui a regra trava/destrava. */
  pendenciaPicker: { atual(): boolean; definir(valor: boolean): void }
  pendenciaTroca: { atual(): boolean; definir(valor: boolean): void }
  nativePicker: { definir(disponivel: boolean): void }
}

/** Fábrica pura — os testes injetam portas controladas; o hook injeta as reais. */
export function criarTrocaDeWorkspace(p: PortasTrocaDeWorkspace) {
  /** Botão "Abrir pasta" / seletor nativo: falha do seletor desliga a oferta nativa com aviso honesto. */
  const escolherPasta = async (): Promise<void> => {
    if (p.pendenciaPicker.atual() || !p.podeComAviso('escolher-pasta')) return
    p.pendenciaPicker.definir(true)
    try {
      const workspace = await p.selecionarPasta()
      if (workspace) { p.definirWorkspaceSelecionado(workspace); p.definirContextoLanding('workspace') }
      p.nativePicker.definir(true)
    } catch (error) {
      p.nativePicker.definir(false)
      p.notificar('Seletor nativo indisponível. Digite o caminho da pasta manualmente.')
    } finally {
      p.pendenciaPicker.definir(false)
    }
  }

  /** Troca a pasta alvo: landing publica no Explorer; sessão persiste, troca e compensa em falha. */
  const trocarPastaAtiva = async (path: string): Promise<void> => {
    if (p.pendenciaTroca.atual()) return
    if (p.landingVisivel() && !p.podeComAviso('trocar-pasta')) throw new Error('Salve as alterações abertas no editor antes de trocar de pasta.')
    p.pendenciaTroca.definir(true)
    if (p.landingVisivel()) {
      try {
        const workspace = await p.validarPasta(path)
        await p.publicarWorkspaceNoExplorer(workspace.path)
        p.definirWorkspaceSelecionado(workspace)
        p.definirContextoLanding('workspace')
        p.definirTitulo(workspace.path)
        p.notificar(`Workspace selecionado: ${workspace.path}`)
        return
      } finally { p.pendenciaTroca.definir(false) }
    }
    if (!p.temSessoes()) { p.pendenciaTroca.definir(false); return }
    const sessao = p.sessaoAtiva()
    const previousPath = sessao.worktreePath ?? sessao.workspacePath
    let workspaceCommitted = false
    try {
      // Sessão recém-criada pode ainda não existir no servidor (ela só vai em
      // bloco no pagehide) — persiste ANTES de trocar a pasta, senão a troca
      // morre no 404 silencioso (o caso do teste manual do dono na FATIA 10:
      // sessão nova → digita a pasta → agente seguia na pasta antiga).
      if (!sessao.isDraft) await p.persistirSessao(sessao)
      const { session } = await p.trocarPastaDaSessao(sessao.id, path)
      workspaceCommitted = true
      p.aplicarSessaoPersistida(session)
      p.definirTitulo(session.workspacePath ?? session.title)
      p.notificar(`Workspace alterado para ${session.workspacePath ?? session.title}`)
    } catch (error) {
      // C-1 (SPEC C §3) — pós-criação a modalidade/pasta são imutáveis: o
      // servidor recusa com 409 e a orientação honesta é começar OUTRA conversa.
      if (p.ehConflitoDeContextoImutavel(error)) {
        p.notificar('A pasta desta conversa é imutável. Use "Iniciar outra conversa nesta pasta" para começar uma nova conversa com esta pasta.')
        return
      }
      // Compensação: se a persistência já mudou antes de o Explorer falhar, restaura
      // o workspace anterior; terminais vivos não foram alterados nesta etapa.
      try {
        if (workspaceCommitted && previousPath != null) {
          await p.trocarPastaDaSessao(sessao.id, previousPath)
        }
      } catch { /* o erro original é o relevante para o usuário */ }
      throw error
    } finally { p.pendenciaTroca.definir(false) }
  }

  /** Botão de procurar pasta na sessão ativa: escolhe e delega para trocarPastaAtiva. */
  const navegarPeloSeletor = async (): Promise<void> => {
    p.pendenciaPicker.definir(true)
    try {
      const workspace = await p.selecionarPasta()
      if (workspace) await trocarPastaAtiva(workspace.path)
    } catch (error) {
      p.notificar(error instanceof Error ? error.message : 'Falha ao abrir o seletor de pastas')
    } finally { p.pendenciaPicker.definir(false) }
  }

  return { escolherPasta, trocarPastaAtiva, navegarPeloSeletor }
}
