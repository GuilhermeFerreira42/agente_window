// R3 — troca de pasta: caminhos normal, 409 imutável e compensação pós-falha.
import { describe, expect, it } from 'vitest'
import { criarTrocaDeWorkspace, type PortasTrocaDeWorkspace } from './trocaDeWorkspace'
import type { Session } from '../types'
import { SessionPersistenceError, type WorkspaceDescriptor } from '../services/sessions/sessionsClient'

const w = (path: string): WorkspaceDescriptor => ({ path, slug: 'slug', name: 'nome', isGit: false })
const sessao = (isDraft = false): Session => ({
  id: 's1', title: 'Sessão', workspace: 'w', workspacePath: '/old', section: 'today',
  createdSeq: 1, updatedSeq: 1, provider: 'p', status: 'completed', updated: 'agora',
  diffAdded: 0, diffRemoved: 0, branch: 'b', isDraft,
  chats: [{ id: 'c', title: 'Chat', status: 'completed', messages: [] }], mainChatId: 'c',
} as unknown as Session)

function mundo(overrides: Partial<PortasTrocaDeWorkspace> = {}) {
  const chamadas: string[] = []
  const base: PortasTrocaDeWorkspace = {
    landingVisivel: () => false,
    temSessoes: () => true,
    sessaoAtiva: () => sessao(),
    podeComAviso: () => true,
    selecionarPasta: async () => w('/nova'),
    validarPasta: async (path) => w(path),
    publicarWorkspaceNoExplorer: async () => { chamadas.push('publicar') },
    trocarPastaDaSessao: async (_id, path) => ({ session: { ...sessao(), workspacePath: path, worktreePath: path, updatedSeq: 2 } as unknown as Session }),
    persistirSessao: async () => { chamadas.push('persistir') },
    aplicarSessaoPersistida: (session) => { chamadas.push(`aplicada:${session.workspacePath}`) },
    definirWorkspaceSelecionado: () => { chamadas.push('selecionado') },
    definirContextoLanding: () => { chamadas.push('contexto') },
    definirTitulo: (t) => { chamadas.push(`titulo:${t}`) },
    notificar: (m) => { chamadas.push(`notificar:${m}`) },
    ehConflitoDeContextoImutavel: (error) => error instanceof SessionPersistenceError && error.status === 409 && error.code === 'session_context_immutable',
    pendenciaPicker: { atual: () => false, definir: () => undefined },
    pendenciaTroca: { atual: () => false, definir: () => undefined },
    nativePicker: { definir: () => undefined },
    ...overrides,
  }
  return { portas: base, chamadas }
}

describe('troca de pasta — landing', () => {
  it('publica no Explorer, seleciona a pasta e avisa', async () => {
    const { portas, chamadas } = mundo({ landingVisivel: () => true })
    let pendencia = false
    const via = criarTrocaDeWorkspace({ ...portas, pendenciaTroca: { atual: () => pendencia, definir: (v) => { pendencia = v } } })
    await via.trocarPastaAtiva('/nova')
    expect(chamadas).toEqual(['publicar', 'selecionado', 'contexto', 'titulo:/nova', 'notificar:Workspace selecionado: /nova'])
    expect(pendencia).toBe(false)
  })

  it('falha ao publicar: pendência destrava e o erro sobe', async () => {
    const { portas } = mundo({
      landingVisivel: () => true,
      publicarWorkspaceNoExplorer: async () => { throw new Error('Falha ao atualizar Explorer (503)') },
    })
    let pendencia = false
    const via = criarTrocaDeWorkspace({ ...portas, pendenciaTroca: { atual: () => pendencia, definir: (v) => { pendencia = v } } })
    await expect(via.trocarPastaAtiva('/nova')).rejects.toThrow('503')
    expect(pendencia).toBe(false)
  })

  it('guarda da edição pendente impede a troca na landing', async () => {
    const { portas } = mundo({ landingVisivel: () => true, podeComAviso: () => false })
    const via = criarTrocaDeWorkspace(portas)
    await expect(via.trocarPastaAtiva('/nova')).rejects.toThrow('Salve as alterações abertas no editor antes de trocar de pasta.')
  })
})

describe('troca de pasta — sessão ativa', () => {
  it('persiste antes de trocar (sessão não-rascunho) e mescla o resultado', async () => {
    const { portas, chamadas } = mundo()
    const via = criarTrocaDeWorkspace(portas)
    await via.trocarPastaAtiva('/nova')
    expect(chamadas).toEqual(['persistir', 'aplicada:/nova', 'titulo:/nova', 'notificar:Workspace alterado para /nova'])
  })

  it('rascunho não persiste antes de trocar', async () => {
    const { portas, chamadas } = mundo({ sessaoAtiva: () => sessao(true) })
    await criarTrocaDeWorkspace(portas).trocarPastaAtiva('/nova')
    expect(chamadas).toEqual(['aplicada:/nova', 'titulo:/nova', 'notificar:Workspace alterado para /nova'])
  })

  it('409 imutável: notifica a orientação e NÃO compensa', async () => {
    const { portas, chamadas } = mundo({
      trocarPastaDaSessao: async () => { throw new SessionPersistenceError('Conflito', 409, 'session_context_immutable') },
    })
    const via = criarTrocaDeWorkspace(portas)
    await expect(via.trocarPastaAtiva('/nova')).resolves.toBeUndefined()
    expect(chamadas.some((c) => c.startsWith('notificar:A pasta desta conversa é imutável'))).toBe(true)
  })

  it('falha DEPOIS do commit do Explorer: restaura a pasta anterior (compensação)', async () => {
    const chamadasTroca: string[] = []
    const { portas } = mundo({
      aplicarSessaoPersistida: () => { throw new Error('não aplicar') },
      trocarPastaDaSessao: async (_id, path) => {
        chamadasTroca.push(path)
        return { session: { ...sessao(), workspacePath: path, updatedSeq: 2 } as unknown as Session }
      },
    })
    await expect(criarTrocaDeWorkspace(portas).trocarPastaAtiva('/nova')).rejects.toThrow('não aplicar')
    expect(chamadasTroca).toEqual(['/nova', '/old'])
  })

  it('falha antes do commit: sem compensação, erro sobe', async () => {
    const chamadasTroca: string[] = []
    const { portas } = mundo({
      trocarPastaDaSessao: async (_id, path) => { chamadasTroca.push(path); throw new Error('servidor recusou') },
    })
    await expect(criarTrocaDeWorkspace(portas).trocarPastaAtiva('/nova')).rejects.toThrow('servidor recusou')
    expect(chamadasTroca).toEqual(['/nova'])
  })

  it('pendência de troca ativa: a segunda chamada é ignorada', async () => {
    const { portas } = mundo()
    let pendencia = true
    let chamou = false
    const via = criarTrocaDeWorkspace({
      ...portas,
      pendenciaTroca: { atual: () => pendencia, definir: (v) => { pendencia = v } },
      trocarPastaDaSessao: async () => { chamou = true; return { session: sessao() } },
    })
    await via.trocarPastaAtiva('/nova')
    expect(chamou).toBe(false)
  })
})

describe('troca de pasta — seletor nativo', () => {
  it('escolher pasta no seletor e delegar para a troca (se houver escolha)', async () => {
    const { portas, chamadas } = mundo({ landingVisivel: () => true })
    const via = criarTrocaDeWorkspace(portas)
    await via.navegarPeloSeletor()
    expect(chamadas).toContain('publicar')
  })

  it('falha do seletor nativo: oferta nativa desliga e o aviso chega', async () => {
    const { portas, chamadas } = mundo({
      selecionarPasta: async () => { throw new Error('sem seletor') },
    })
    let nativo: boolean | undefined
    const via = criarTrocaDeWorkspace({ ...portas, nativePicker: { definir: (v) => { nativo = v } } })
    await via.escolherPasta()
    expect(nativo).toBe(false)
    expect(chamadas.some((c) => c.startsWith('notificar:Seletor nativo indisponível'))).toBe(true)
  })

  it('falha dentro da troca delegada: o aviso chega sem derrubar a tela', async () => {
    const { portas, chamadas } = mundo({
      landingVisivel: () => false,
      temSessoes: () => true,
      trocarPastaDaSessao: async () => { throw new Error('falha de rede') },
    })
    const via = criarTrocaDeWorkspace(portas)
    await via.navegarPeloSeletor()
    expect(chamadas.some((c) => c === 'notificar:falha de rede')).toBe(true)
  })
})
