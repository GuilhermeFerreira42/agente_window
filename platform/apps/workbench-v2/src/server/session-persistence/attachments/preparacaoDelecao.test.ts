// R1–R7 (proposta 2026-12-24) — atomicidade, cobertura e diagnóstico da
// exclusão de conversas com anexos.
//
// Cobre, com fixtures 100% sintéticas:
//  - T1: falha na preparação → rollback total do par tombstone+plano e código
//    estável (nunca o 500 genérico), com id de correlação e log sanitizado;
//  - T2: estado travado pré-correção (tombstone `preparado` sem plano) é
//    detectado e RECUPERADO: o anexo privado vai para a Lixeira (porta
//    injetada) antes de qualquer apagamento do ledger;
//  - T3: retomada idempotente na ausência de cobertura → recusa honesta
//    (503 deletion_plan_incomplete) sem tocar em artefato/ledger;
//  - T4: artefato vinculado depois do plano é RE-REGISTRADO (idempotente) e
//    concluído COM a Lixeira — nunca apagado do ledger sem ser movido;
//  - T5: exclusão normal conclui; o arquivo final NUNCA é apagado
//    permanentemente (sempre via porta da Lixeira);
//  - T6: o log local não contém caminhos, nomes de arquivo, títulos nem
//    conteúdo — só vocabulário fechado + id de correlação.
//  - T7: um anexo vinculado ao catálogo DURANTE a limpeza (janela da corrida)
//    é re-registrado e processado ANTES da deleção do ledger — nunca apagado
//    sem cobertura (correção da revisão do proprietário, rodada 2).
//
// As duas exclusões reais antigas do perfil do proprietário NÃO são tocadas por
// nenhum destes testes (fixtures sintéticas; porta da Lixeira injetada).
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, renameSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const falhaCatalogo = vi.hoisted(() => ({ modo: 'desligado' as 'desligado' | 'lancar' | 'ignorar' }))
vi.mock('./catalogo', async (importOriginal) => {
  const actual = await importOriginal<typeof CatalogoModule>()
  return {
    ...actual,
    inserirPlanoLimpeza: (...args: Parameters<typeof actual.inserirPlanoLimpeza>) => {
      if (falhaCatalogo.modo === 'lancar') {
        throw Object.assign(new Error('SEGREDO-CAMINHO-C:/perfil/usuario/segredo.txt conteudo-confidencial'), { code: 'SQLITE_BUSY' })
      }
      if (falhaCatalogo.modo === 'ignorar') return
      return actual.inserirPlanoLimpeza(...args)
    },
  }
})

import type { ViteDevServer } from 'vite'
import type * as CatalogoModule from './catalogo'
import { resetDatabase, upsertSessionRecord, getDatabase } from '../database'
import { iniciarOuConsultarDelecao, executarLimpezaDelecao, consultarDelecao } from '../deletions'
import { artefatosSemPlano, obterArtigo } from './catalogo'
import { publicarArtefatoGerenciado, artifactIdDeGeracao } from './gerados'
import { lerArtigo } from './estoque'
import { sessionPersistencePlugin } from '../index'

const SID = '99999999-9999-4999-8999-999999999999'
const CID = `${SID}-main`
let base = ''
let ws = ''

function seedSessao(id: string = SID, chatId: string = CID): void {
  upsertSessionRecord({
    id, slug: `r1r7-${id.slice(0, 4)}`, title: 'Sintética R1-R7', workspacePath: null,
    contextKind: 'chat', worktreePath: null, messageCount: 0,
    createdAt: Date.now(), updatedAt: Date.now(),
    sessionJson: JSON.stringify({ id, workspacePath: null, worktreePath: null, chats: [{ id: chatId, messages: [] }] }),
  })
}
const identidade = (extra: Record<string, unknown> = {}) => ({
  sessionId: SID, chatId: CID, runId: 'run', generation: 1,
  messageId: 'msg-1', partId: 'part-1', tentativa: 't1', name: 'anexo.txt', ...extra,
})
/** Porta de Lixeira injetada: renomeia para a pasta temporária do ensaio —
 * nunca apaga; o caminho de destino é informado de volta (contrato da porta). */
function lixeiraTemporaria() {
  const pastaTrash = join(base, 'lixeira-xdg')
  mkdirSync(join(pastaTrash, 'files'), { recursive: true })
  mkdirSync(join(pastaTrash, 'info'), { recursive: true })
  const lixeira = {
    mover: async (absoluto: string) => {
      const alvo = join(pastaTrash, 'files', basename(absoluto))
      mkdirSync(join(pastaTrash, 'files'), { recursive: true })
      try {
        renameSync(absoluto, alvo)
        return { ok: true as const, destino: alvo }
      } catch {
        return { ok: false as const, motivo: 'fixture recusou a movimentação' }
      }
    },
  }
  return { pastaTrash, opcoes: { plataforma: 'linux' as NodeJS.Platform, pastaTrash }, lixeira }
}

beforeEach(() => {
  falhaCatalogo.modo = 'desligado'
  base = mkdtempSync(join(tmpdir(), 'r1r7-exclusao-'))
  process.env.AGENTE_WINDOW_DATA_DIR = join(base, 'data')
  mkdirSync(process.env.AGENTE_WINDOW_DATA_DIR, { recursive: true })
  ws = join(base, 'projeto')
  mkdirSync(ws, { recursive: true })
  resetDatabase()
  seedSessao()
})

afterEach(() => {
  falhaCatalogo.modo = 'desligado'
  resetDatabase()
  delete process.env.AGENTE_WINDOW_DATA_DIR
  rmSync(base, { recursive: true, force: true })
})

describe('R3 — tombstone + plano de anexos são atômicos', () => {
  it('T1 — falha na captura do plano desfaz TUDO e devolve código estável com correlationId', async () => {
    const dados = Buffer.from('conteúdo privado sintético')
    await publicarArtefatoGerenciado(identidade(), dados)
    const artifactId = artifactIdDeGeracao(identidade())
    const caminho = (await lerArtigo(artifactId)).caminho

    falhaCatalogo.modo = 'lancar'
    let capturado: unknown
    try {
      iniciarOuConsultarDelecao({ sessionId: SID, deletionId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', expectedRevision: 0 })
    } catch (error) { capturado = error }
    expect(capturado).toMatchObject({ status: 503, code: 'deletion_prepare_failed' })
    expect((capturado as { correlationId?: string }).correlationId).toMatch(/^[0-9a-f-]{36}$/)
    // Rollback total: nem tombstone, nem plano, nem destruição de nada.
    expect(consultarDelecao(SID)).toBeUndefined()
    expect(getDatabase().prepare('SELECT COUNT(*) AS c FROM attachment_cleanup_plan WHERE session_id = ?').get(SID)).toEqual({ c: 0 })
    expect(existsSync(caminho)).toBe(true)
    // A mensagem NÃO carrega o caminho/nome/conteúdo injetados.
    expect((capturado as Error).message).not.toContain('SEGREDO')
    expect((capturado as Error).message).not.toContain('segredo.txt')

    // Com a falha resolvida, a mesma chamada conclui a preparação completa.
    falhaCatalogo.modo = 'desligado'
    const tombstone = iniciarOuConsultarDelecao({ sessionId: SID, deletionId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', expectedRevision: 0 })
    expect(tombstone.cleanupState).toBe('preparado')
    expect(artefatosSemPlano(SID)).toBe(0)
  })

  it('T2 — log local registra só vocabulário fechado + id; correlationId vincula aviso↔log', async () => {
    await publicarArtefatoGerenciado(identidade(), Buffer.from('dados'))
    falhaCatalogo.modo = 'lancar'
    let correlationId: string | undefined
    try {
      iniciarOuConsultarDelecao({ sessionId: SID, deletionId: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', expectedRevision: 0 })
    } catch (error) {
      correlationId = (error as { correlationId?: string }).correlationId
    }
    expect(correlationId).toBeTruthy()
    const logPath = join(process.env.AGENTE_WINDOW_DATA_DIR!, 'logs', 'exclusao.log')
    const linhas = readFileSync(logPath, 'utf8').trim().split('\n').map((linha) => JSON.parse(linha) as Record<string, unknown>)
    expect(linhas.length).toBeGreaterThan(0)
    for (const evento of linhas) {
      expect(Object.keys(evento).sort()).toEqual(['code', 'correlationId', 'etapa', 'resultado', 'ts'])
      expect(evento.etapa).toBe('registrar_plano_anexos')
      expect(evento.code).toBe('SQLITE_BUSY')
      expect(JSON.stringify(evento)).not.toContain('SEGREDO')
      expect(JSON.stringify(evento)).not.toContain('segredo.txt')
      expect(JSON.stringify(evento)).not.toContain('/perfil/')
    }
    expect(linhas.some((evento) => evento.correlationId === correlationId)).toBe(true)
  })
})

describe('R4/R5 — retomada com cobertura completa', () => {
  it('T2 — estado travado pré-correção (tombstone de preparação SEM plano) é recuperado sem tocar o ledger antes da hora', async () => {
    const lixeira = lixeiraTemporaria()
    const dados = Buffer.from('anexo privado órfão sintético')
    await publicarArtefatoGerenciado(identidade(), dados)
    const artifactId = artifactIdDeGeracao(identidade())
    const caminho = (await lerArtigo(artifactId)).caminho
    // Recria o estado da falha antiga: tombstone COMMITADO e plano AUSENTE.
    getDatabase().prepare(`INSERT INTO session_deletions (session_id, deletion_id, revision, requested_at, cleanup_state)
      VALUES (?, ?, ?, ?, 'preparado')`).run(SID, '11111111-1111-4111-8111-111111111111', 0, Date.now())
    getDatabase().prepare('DELETE FROM attachment_cleanup_plan WHERE session_id = ?').run(SID)
    expect(getDatabase().prepare('SELECT COUNT(*) AS c FROM attachment_cleanup_plan WHERE session_id = ?').get(SID)).toEqual({ c: 0 })

    const concluido = await executarLimpezaDelecao(SID, false, { lixeira: lixeira.lixeira, lixeiraOpcoes: lixeira.opcoes })
    expect(concluido.cleanupState).toBe('concluido')
    // O anexo foi para a LIXEIRA (porta injetada) — nunca ficou órfão em silêncio.
    expect(existsSync(caminho)).toBe(false)
    expect(readdirSync(join(lixeira.pastaTrash, 'files')).length).toBe(1)
    // Só depois do plano completo o ledger saiu.
    expect(obterArtigo(artifactId)).toBeUndefined()
  })

  it('T4 — artefato vinculado ao catálogo depois da captura é RE-REGISTRADO e concluído com a Lixeira — nunca apagado sem cobertura', async () => {
    const lixeira = lixeiraTemporaria()
    await publicarArtefatoGerenciado(identidade({ runId: 'run-a' }), Buffer.from('A'))
    const artifactA = artifactIdDeGeracao(identidade({ runId: 'run-a' }))
    const caminhoA = (await lerArtigo(artifactA)).caminho
    // Captura completa (tombstone + plano íntegro).
    iniciarOuConsultarDelecao({ sessionId: SID, deletionId: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', expectedRevision: 0 })
    expect(artefatosSemPlano(SID)).toBe(0)
    // Deriva: a linha do plano do artefato A some (como se o artefato tivesse
    // sido vinculado ao catálogo depois do plano).
    getDatabase().prepare('DELETE FROM attachment_cleanup_plan WHERE artifact_id = ?').run(artifactA)
    // O executor REFAZ a cobertura (idempotente) antes de qualquer destruição:
    // o órfão é adotado pelo plano e termina na Lixeira — nunca apagado do
    // ledger sem ser movido, nunca “órfão silencioso”.
    const concluido = await executarLimpezaDelecao(SID, false, { lixeira: lixeira.lixeira, lixeiraOpcoes: lixeira.opcoes })
    expect(concluido.cleanupState).toBe('concluido')
    expect(existsSync(caminhoA)).toBe(false)
    expect(readdirSync(join(lixeira.pastaTrash, 'files')).length).toBe(1)
    expect(obterArtigo(artifactA)).toBeUndefined()
  })

  it('T3 — sem cobertura possível, a exclusão falha com 503 deletion_plan_incomplete sem destruir nada', async () => {
    const lixeira = lixeiraTemporaria()
    await publicarArtefatoGerenciado(identidade(), Buffer.from('dados'))
    const artifactId = artifactIdDeGeracao(identidade())
    const caminho = (await lerArtigo(artifactId)).caminho
    getDatabase().prepare(`INSERT INTO session_deletions (session_id, deletion_id, revision, requested_at, cleanup_state)
      VALUES (?, ?, ?, ?, 'limpeza_pendente')`).run(SID, 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 0, Date.now())
    // Porta de catálogo quebrada: o plano NÃO pode ser refeito.
    falhaCatalogo.modo = 'ignorar'
    await expect(executarLimpezaDelecao(SID, false, { lixeira: lixeira.lixeira, lixeiraOpcoes: lixeira.opcoes }))
      .rejects.toMatchObject({ status: 503, code: 'deletion_plan_incomplete' })
    expect(existsSync(caminho)).toBe(true)
    expect(obterArtigo(artifactId)).toBeDefined()
    // A retomada automática não degrada para “concluída”: segue pendente.
    expect(consultarDelecao(SID)?.cleanupState).toBe('limpeza_pendente')
    // Reparada a porta, a mesma retomada conclui apenas com prova na Lixeira.
    falhaCatalogo.modo = 'desligado'
    const concluido = await executarLimpezaDelecao(SID, false, { lixeira: lixeira.lixeira, lixeiraOpcoes: lixeira.opcoes })
    expect(concluido.cleanupState).toBe('concluido')
    expect(readdirSync(join(lixeira.pastaTrash, 'files')).length).toBe(1)
  })
})

describe('T5 — exclusão normal e preservação', () => {
  it('fluxo completo move o privado para a Lixeira e conclui', async () => {
    const lixeira = lixeiraTemporaria()
    await publicarArtefatoGerenciado(identidade(), Buffer.from('normal'))
    const artifactId = artifactIdDeGeracao(identidade())
    const caminho = (await lerArtigo(artifactId)).caminho
    iniciarOuConsultarDelecao({ sessionId: SID, deletionId: 'ffffffff-ffff-4fff-8fff-ffffffffffff', expectedRevision: 0 })
    const concluido = await executarLimpezaDelecao(SID, false, { lixeira: lixeira.lixeira, lixeiraOpcoes: lixeira.opcoes })
    expect(concluido.cleanupState).toBe('concluido')
    expect(existsSync(caminho)).toBe(false)
    expect(readFileSync(join(lixeira.pastaTrash, 'files', 'anexo.txt'))).toEqual(Buffer.from('normal'))
    expect(obterArtigo(artifactId)).toBeUndefined()
  })
})

// Reinício (recarga) — o caminho de RETOMADA AUTOMÁTICA da listagem: quando a
// cobertura não pode ser refeita, a pendência aparece como `deletion_plan_incomplete`
// RETOMÁVEL — nunca uma conversa sumindo em silêncio nem um “concluído” falso.
type Middleware = (request: IncomingMessage, response: ServerResponse, next: (error?: Error) => void) => void
describe('R2/R4 — reinício com plano não refazível', () => {
  it('GET /api/sessions reporta deletion_plan_incomplete como pendência retomável; nada é destruído', async () => {
    const plugin = sessionPersistencePlugin({ repoRoot: process.cwd() })
    if (typeof plugin.configureServer !== 'function') throw new Error('plugin sem configureServer')
    let persistenceMiddleware: Middleware | undefined
    plugin.configureServer({
      middlewares: { use: (middleware: Middleware) => { persistenceMiddleware = middleware } },
    } as unknown as ViteDevServer)
    const server = await new Promise<{ baseUrl: string; close: () => Promise<void> }>((resolve, reject) => {
      const s = createServer((request, response) => {
        if (!persistenceMiddleware) { response.statusCode = 500; response.end('middleware unavailable'); return }
        persistenceMiddleware(request, response, () => { response.statusCode = 404; response.end('not found') })
      })
      s.once('error', reject)
      s.listen(0, '127.0.0.1', () => {
        const address = s.address()
        if (!address || typeof address === 'string') reject(new Error('sem porta'))
        else resolve({ baseUrl: `http://127.0.0.1:${address.port}`, close: () => new Promise((done, fail) => s.close((e) => e ? fail(e) : done())) })
      })
    })
    try {
      await publicarArtefatoGerenciado(identidade(), Buffer.from('reinicio'))
      const artifactId = artifactIdDeGeracao(identidade())
      const caminho = (await lerArtigo(artifactId)).caminho
      getDatabase().prepare(`INSERT INTO session_deletions (session_id, deletion_id, revision, requested_at, cleanup_state)
        VALUES (?, ?, ?, ?, 'limpeza_pendente')`).run(SID, '22222222-2222-4222-8222-222222222222', 0, Date.now())
      // Porta de catálogo quebrada: o plano não pode ser refeito na retomada.
      falhaCatalogo.modo = 'ignorar'
      const response = await fetch(`${server.baseUrl}/api/sessions`)
      expect(response.status).toBe(200) // catálogo saudável; pendência honesta, nunca 503 global
      const body = await response.json() as { sessions: Array<{ id: string }>; unavailable: Array<Record<string, unknown>> }
      expect(body.sessions.map((s) => s.id)).not.toContain(SID)
      expect(body.unavailable).toEqual([expect.objectContaining({
        sessionId: SID, code: 'deletion_plan_incomplete', deletionRevision: 0, titulo: 'Sintética R1-R7',
      })])
      expect(existsSync(caminho)).toBe(true)
      expect(obterArtigo(artifactId)).toBeDefined()
      expect(consultarDelecao(SID)?.cleanupState).toBe('limpeza_pendente')
    } finally {
      await server.close()
    }
  })
})

describe('R5 — corrida: anexo vinculado DURANTE a limpeza', () => {
  it('T7 — item que aparece no meio da execução é re-registrado e processado ANTES do ledger sair — nunca apagado sem cobertura', async () => {
    const lixeira = lixeiraTemporaria()
    // Anexo A (privado): captura completa no plano antes da exclusão.
    await publicarArtefatoGerenciado(identidade({ runId: 'run-a', name: 'anexo-a.txt' }), Buffer.from('A-conteudo'))
    const artifactA = artifactIdDeGeracao(identidade({ runId: 'run-a' }))
    const caminhoA = (await lerArtigo(artifactA)).caminho
    iniciarOuConsultarDelecao({ sessionId: SID, deletionId: '99999999-9999-4999-8999-999999999997', expectedRevision: 0 })
    // Porta da Lixeira que, no PRIMEIRO movimento (A), vincula um NOVO anexo B
    // ao catálogo — a janela exata da corrida (um escritor interno, ex.: o
    // reconciliador, insere o row e o blob durante a limpeza; o caminho
    // público de publicação recusa após o tombstone — PC-R2 —, por isso aqui
    // o insert é direto, como faria esse escritor). O B não participa do
    // plano inicial: só existe a partir de agora.
    const dadosB = Buffer.from('B-conteudo')
    const artifactB = artifactIdDeGeracao(identidade({ runId: 'run-b', name: 'anexo-b.txt' }))
    const nomeB = 'anexo-b.txt'
    const locatorB = `${SID}/${CID}/${artifactB}/${nomeB}`
    const caminhoB = join(process.env.AGENTE_WINDOW_DATA_DIR!, 'artifacts', locatorB)
    let publicouB = false
    const lixeiraDaCorrida = {
      mover: async (absoluto: string) => {
        const r = await lixeira.lixeira.mover(absoluto)
        if (!publicouB) {
          publicouB = true
          mkdirSync(join(process.env.AGENTE_WINDOW_DATA_DIR!, 'artifacts', SID, CID, artifactB), { recursive: true })
          const { writeFileSync } = await import('node:fs')
          writeFileSync(caminhoB, dadosB)
          const sha256 = createHash('sha256').update(dadosB).digest('hex')
          getDatabase().prepare(`INSERT INTO attachment_artifacts
            (artifact_id, session_id, chat_id, upload_id, name, modalidade, papel, mode, locator, root_kind, workspace_root, bytes, sha256, state, message_id, part_id, created_at)
            VALUES (?, ?, ?, ?, ?, 'arquivo', 'gerado-gerenciado', 'copy', ?, 'appdir', NULL, ?, ?, 'pronto', 'msg-b', 'part-b', ?)`)
            .run(artifactB, SID, CID, 'upload-b', nomeB, locatorB, dadosB.length, sha256, Date.now())
        }
        return r
      },
    }
    const concluido = await executarLimpezaDelecao(SID, false, { lixeira: lixeiraDaCorrida, lixeiraOpcoes: lixeira.opcoes })
    expect(publicouB).toBe(true)
    // A exclusão conclui — e B foi para a LIXEIRA ANTES da deleção do ledger.
    expect(concluido.cleanupState).toBe('concluido')
    expect(caminhoA && existsSync(caminhoA)).toBe(false)
    expect(caminhoB && existsSync(caminhoB)).toBe(false)
    expect(readdirSync(join(lixeira.pastaTrash, 'files')).sort()).toEqual(['anexo-a.txt', 'anexo-b.txt'])
    // O ledger do DONO só saiu depois de tudo ser movido — nada órfão.
    expect(obterArtigo(artifactA)).toBeUndefined()
    expect(obterArtigo(artifactB)).toBeUndefined()
    expect(getDatabase().prepare('SELECT COUNT(*) AS c FROM attachment_cleanup_plan WHERE session_id = ?').get(SID)).toEqual({ c: 0 })
  })
})
