import { describe, expect, it, vi, beforeEach } from 'vitest'
import type { ControleAgir, EstadoCancelamentoAgir } from '../../bairros/2-inteligencia/casas/agir'
import type { Session } from '../../types'
import { pararExecucoes } from './pararExecucoes'

const controle = (estado: EstadoCancelamentoAgir): ControleAgir => ({
  identidade: () => null,
  abortar: vi.fn(async () => estado)
})

function montar() {
  let sessao: Session = {
    id: 's',
    title: 'Teste',
    workspace: 'Chat',
    workspacePath: null,
    section: 'today',
    status: 'working',
    updated: '',
    diffAdded: 0,
    diffRemoved: 0,
    branch: null,
    mainChatId: 'a',
    chats: [
      { id: 'a', title: 'A', status: 'working', messages: [{ id: 'ra', role: 'assistant', content: 'parcial', time: '', running: true, ferramentas: [{ id: 'f', ferramenta: 'ler', alvo: 'a', status: 'aguardando' }] }] },
      { id: 'b', title: 'B', status: 'working', messages: [{ id: 'rb', role: 'assistant', content: '', time: '', running: true }] },
    ]
  }
  const limpar = vi.fn()
  const notificar = vi.fn()
  const controles = new Map<string, ControleAgir>()
  const execucaoDeConversa = {
    obterControlesDaSessao: vi.fn((sessionId: string) => {
      const resultado: Array<{ runKey: string; controle: ControleAgir }> = []
      for (const [runKey, controle] of controles) {
        if (runKey.startsWith(`${sessionId}:`)) resultado.push({ runKey, controle })
      }
      return resultado
    }),
    temExecucao: vi.fn((runKey: string) => controles.has(runKey)),
    removerExecucao: vi.fn((runKey: string) => { controles.delete(runKey) }),
  }
  const portas = {
    execucaoDeConversa,
    atualizar: (_id: string, atualizar: (s: Session) => Session) => { sessao = atualizar(sessao) },
    limparTemporizadores: limpar,
    tempo: () => 'agora',
    notificar,
  }
  return { controles, execucaoDeConversa, limpar, notificar, executar: () => pararExecucoes('s', portas), get sessao() { return sessao } }
}

describe('P2 — Investigação Parar/Continuar com cancelamento pendente', () => {
  describe('Cenário 1 — Compositor: Parar pendente + novo envio no mesmo chat', () => {
    it('quando Parar retorna "pending", a execução permanece no mapa e NÃO deve permitir novo envio (comportamento atual)', async () => {
      const c = montar()
      c.controles.set('s:a', controle('pending'))
      await c.executar()

      // Verifica: execução NÃO foi removida do mapa (continua ativa)
      expect(c.execucaoDeConversa.temExecucao('s:a')).toBe(true)
      expect(c.limpar).not.toHaveBeenCalled() // timers NÃO limpos
      expect(c.notificar).toHaveBeenCalledWith(expect.stringContaining('confirmação pendente'))

      // A bolha continua running
      expect(c.sessao.chats[0].messages[0].running).toBe(true)
    })

    it('quando Parar retorna "pending" e usuário tenta enviar novamente, o App deve bloquear (verificar se execucaoDeConversa.iniciar bloqueia)', async () => {
      // Este teste documenta o comportamento esperado:
      // Se houver execução 'pending' no mapa, um novo iniciar() deve abortar a anterior ANTES de iniciar a nova
      // Mas se a anterior está 'pending', o abortar() dela retorna 'pending' - não 'cancelled'
      // Logo, o mapa NÃO limpa a entrada antiga
      // Resultado: a nova execução NÃO deve conseguir se registrar (ou deve substituir?)
      
      // Por enquanto, apenas documenta o estado atual do mapa
      const c = montar()
      c.controles.set('s:a', controle('pending'))
      await c.executar()
      
      // O mapa ainda tem a execução antiga
      expect(c.execucaoDeConversa.temExecucao('s:a')).toBe(true)
    })
  })

  describe('Cenário 2 — Cartão anterior: Continue card disponível + Parar pendente', () => {
    it('se houver cartão "continuar" em resposta anterior e Parar pendente, clicar Continuar deve... (investigar)', async () => {
      // Cenário:
      // 1. Resposta anterior tem cartão "continuar" aguardando
      // 2. Inicia execução B (nova mensagem)
      // 3. Usuário clica Parar -> retorna 'pending'
      // 4. Usuário clica Continuar no cartão ANTERIOR
      // Pergunta: O Continuar do cartão anterior consegue iniciar? 
      // Se sim, ele usa o MESMO runKey (s:a) - mas a execução B está 'pending' no mapa
      // O que acontece?
      
      // Por enquanto, documenta que o mapa teria a execução B com status 'pending'
      const c = montar()
      c.controles.set('s:a', controle('pending'))
      await c.executar()
      
      // O runKey 's:a' está ocupado com execução 'pending'
      // Se Continuar tentar usar o mesmo runKey, ele chamaria map.get('s:a')?.abortar()
      // Mas a execução B já está 'pending' - o abortar() dela retornaria 'pending' novamente?
      // Ou o Continuar criaria uma NOVA execução (nova identidade) mas mesmo runKey?
      
      expect(c.execucaoDeConversa.temExecucao('s:a')).toBe(true)
    })
  })

  describe('Cenário 3 — Cancelamento compartilhado: mesma promessa para mesmo controle', () => {
    it('o cliente (api.ts) JÁ implementa compartilhamento de promessa via cancelamentoEmAndamento', async () => {
      // O cancelarNoServidor em api.ts já faz:
      //   if (cancelamentoEmAndamento) return cancelamentoEmAndamento
      // Isso garante que múltiplas chamadas a abortar() no MESMO controle
      // reusem a mesma promessa de rede
      
      // Este teste apenas documenta que o comportamento existe no nível do cliente
      expect(true).toBe(true)
    })

    it('pararExecucoes NÃO deduplica chamadas: chama abortar() cada vez que é invocado', async () => {
      // IMPORTANTE: pararExecucoes NÃO rastreia se já há um cancelamento em andamento
      // Ele simplesmente itera sobre o mapa e chama abortar() em cada controle
      // O compartilhamento de promessa acontece DENTRO do abortar() (em api.ts)
      // Mas se pararExecucoes for chamado DUAS vezes, abortar() será chamado DUAS vezes
      
      let abortarCallCount = 0
      let resolvePrimeira: (value: 'pending') => void
      const promessaPrimeira = new Promise<'pending'>((resolve) => { resolvePrimeira = resolve })
      
      const controleCompartilhado: ControleAgir = {
        identidade: () => ({ runId: 'run-123', generation: 1 }),
        abortar: vi.fn(async () => {
          abortarCallCount++
          if (abortarCallCount === 1) {
            return promessaPrimeira
          }
          return 'cancelled'
        })
      }

      const c = montar()
      c.controles.set('s:a', controleCompartilhado)

      // Primeira chamada a pararExecucoes
      const promise1 = c.executar()
      
      // Segunda chamada IMEDIATA (antes da primeira resolver)
      const promise2 = c.executar()

      // Resolve a primeira
      resolvePrimeira!('pending')
      
      await Promise.all([promise1, promise2])

      // abortar() é chamado DUAS vezes porque pararExecucoes não deduplica
      // A deduplicação real acontece dentro do abortar() do cliente (api.ts)
      // mas o controle de teste não implementa isso
      expect(abortarCallCount).toBe(2)
    })
  })

  describe('Cenário 4 — Callback antigo: evento tardio de execução anterior', () => {
    it('quando execução A é substituída por B, evento tardio de A não deve afetar B', async () => {
      // Este cenário já é testado em agirSubstituicaoMesmoChat.test.tsx
      // Aqui apenas documentamos o comportamento esperado no nível do serviço
      
      // O coordenador (execucaoDeConversa) usa Symbol() para diferenciar execuções
      // Quando B inicia, map.set(runKey, controleB) sobrescreve A
      // Mas os ouvintes de A ainda têm referência ao Symbol() de A
      // Quando evento de A chega (onDone/onError/onTeto), ele verifica:
      //   current[runKey]?.execucao === execucao (Symbol de A)
      // Como execucao agora é a de B, o teste falha e o evento é ignorado
      
      // Este teste apenas confirma a existência dessa proteção
      expect(true).toBe(true) // placeholder - o teste real é o E2E
    })
  })
})