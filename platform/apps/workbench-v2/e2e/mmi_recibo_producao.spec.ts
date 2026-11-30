import { spawn, type ChildProcess } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { appendFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { expect, test } from '@playwright/test'

// Exercita a restauração do recibo, não o envio: os eventos são fixtures
// sintéticas, pois a instância real ainda não dispõe de limites comprovados.
const port = 5237, base = `http://127.0.0.1:${port}`
const headers = { Origin: base, 'Sec-Fetch-Site': 'same-origin' }
let app: ChildProcess, data: string
async function iniciar() {
  app = spawn(process.execPath, [resolve('server.mjs')], { cwd: process.cwd(), stdio: 'ignore',
    env: {
      ...process.env, PORT: String(port), HOST: '127.0.0.1', AGENTE_WINDOW_DATA_DIR: data, AGENTE_WINDOW_TEST_HOME: data,
      AGENTE_WINDOW_PROVIDERS_PATH: join(data, 'providers.json'), AGENTE_WINDOW_SETTINGS_PATH: join(data, 'settings.json'),
      AGENTE_WINDOW_PERSONALIZACOES_PATH: join(data, 'personalizacoes.json'), FS_TEST_ROOT: data,
    } })
  await expect.poll(async () => { try { return (await fetch(`${base}/health`)).status } catch { return 0 } }, { timeout: 60_000 }).toBe(200)
}
async function parar() { if (app && app.exitCode === null) { const terminou = once(app, 'exit'); app.kill('SIGTERM'); await terminou } }
test.setTimeout(120_000)
test.beforeAll(async () => { data = mkdtempSync(join(tmpdir(), 'mmi-recibo-prod-')); await iniciar() })
test.afterAll(async () => { await parar(); rmSync(data, { recursive: true, force: true }) })

test('produção: recibos sintéticos no transcript sobrevivem F5 e reinício', async ({ page, request }) => {
  const sid = randomUUID(), chat = randomUUID(), tarefa = randomUUID(), slug = `recibo-${sid}`
  const session = { id: sid, slug, title: `Recibo ${sid}`, workspace: 'Chat', workspacePath: null, contexto: { tipo: 'chat' }, section: 'today', status: 'completed', updated: 'agora', diffAdded: 0, diffRemoved: 0, branch: null, mainChatId: chat,
    chats: [{ id: chat, title: 'Principal', status: 'completed', messages: [{ id: tarefa, role: 'user', content: 'Analise o anexo anterior.', time: '10:00' }] }] }
  const criado = await request.post(`${base}/api/sessions`, { headers, data: { session, contexto: { tipo: 'chat' }, creationId: randomUUID() } })
  expect(criado.status(), await criado.text()).toBe(201)
  const detalhes = { tarefaMessageId: tarefa, textoHash: createHash('sha256').update('Analise o anexo anterior.').digest('hex'), destinoHash: 'a'.repeat(64), fontes: [{ messageId: 'origem', artifactId: 'arquivo', sha256: 'b'.repeat(64), formato: 'mp4', audioVideo: 'nao-comprovado' }] }
  const registro = (runId: string, sequence: number, estado: string) => ({ type: 'agir_event', chatId: chat, uuid: `${runId}:1`, timestamp: Date.now(), sequence,
    message: { version: 1, runId, escopo: 'fixture', alvo: { providerId: 'p', modelId: 'm' }, evento: { tipo: 'originais', estado, detalhes } } })
  const texto = { ...detalhes, fontes: [{ messageId: 'origem', artifactId: 'pdf', sha256: 'c'.repeat(64), formato: 'texto-pdf' }] }
  const inicioTexto = registro('run-texto', 2, 'envio-possivel')
  inicioTexto.message.evento.detalhes = texto
  const fimTexto = registro('run-texto', 3, 'concluido')
  fimTexto.uuid = 'run-texto:2'; fimTexto.message.evento.detalhes = texto
  appendFileSync(join(data, 'projects', slug, `${sid}.jsonl`), `${[registro('run-incerto', 1, 'envio-possivel'), inicioTexto, fimTexto].map(r => JSON.stringify(r)).join('\n')}\n`)
  const conferir = async () => {
    await page.locator('.session-row').filter({ hasText: `Recibo ${sid}` }).first().click()
    const lista = page.getByRole('list', { name: 'Resultados do lote de anexos' })
    const recibo = lista.getByRole('listitem').filter({ hasText: 'compreensão do áudio não comprovada' })
    await expect(recibo).toContainText('o conteúdo pode ter sido transmitido')
    await expect(recibo).toContainText('p / m')
    const derivado = lista.getByRole('listitem').filter({ hasText: 'texto extraído de PDF, sem OCR ou conteúdo visual' })
    await expect(derivado).toContainText('lote enviado ao modelo')
    await expect(derivado).not.toContainText('original enviado ao modelo')
  }
  await page.goto(base); await conferir()
  await page.reload(); await conferir()
  await parar(); await iniciar(); await page.reload(); await conferir()
})
