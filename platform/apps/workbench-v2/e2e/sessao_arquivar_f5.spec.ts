// =============================================================================
// T12 — e2e/sessao_arquivar_f5.spec.ts — lacuna (b) da SPEC §T12:
//   "cenário e2e de arquivar/desarquivar + F5 com histórico e anexo"
//   (a cobertura unitária vive em sessionsManagement.test.ts:124 —
//    "arquiva e desarquiva sem alterar histórico ou anexo do chat").
//
// FLUXO: cria a sessão pela landing REAL com texto + arquivo (o envio com anexo
// não exige provedor — E01 prova), recarrega (F5), ARQUIVA a sessão ATIVA pela
// lateral, F5 de novo, restaura e F5 outra vez — e prova que histórico e anexo
// continuam no disco em todos os pontos. Toda a conversa é descartável
// (AGENTE_WINDOW_DATA_DIR próprio via tmpdir; servidor Vite na porta 5216).
//
// NÃO EXECUTADO NESTA MÁQUINA: Linux sem navegador Playwright instalado (o
// download de browsers não está nas fontes permitidas). Executar no runner
// isolado do proprietário, junto de sessao_01 e excluir_fatia12.
//
// REGRA DA CASA: todo teste tem pelo menos um `expect` (e2eAssertionContract).
// =============================================================================
import { spawn, type ChildProcess } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test, type Page } from '@playwright/test'
import { shot } from './helpers'

const PORTA = 5216
const BASE = `http://127.0.0.1:${PORTA}`
const app = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const TEXTO = 'sessao arquivar f5 marcador'
const ARQUIVO = 'arquivar-f5.txt'
const CONTEUDO = 'conteúdo do AR01 — arquivar/desarquivar + F5'

test.setTimeout(240_000)

let processo: ChildProcess | undefined
let raiz: string

async function iniciarServidor(): Promise<void> {
  processo = spawn(process.execPath, [resolve(app, '../../node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', String(PORTA), '--strictPort'], {
    cwd: app,
    windowsHide: true,
    stdio: 'ignore',
    env: {
      ...process.env,
      AGENTE_WINDOW_DATA_DIR: join(raiz, 'data'),
      AGENTE_WINDOW_PROVIDERS_PATH: join(raiz, 'providers.json'),
      AGENTE_WINDOW_PERSONALIZACOES_PATH: join(raiz, 'personalizacoes.json'),
      AGENTE_WINDOW_SETTINGS_PATH: join(raiz, 'settings.json'),
      FS_TEST_ROOT: raiz,
    },
  })
  await expect.poll(async () => {
    try { return (await fetch(BASE)).status } catch { return 0 }
  }, { timeout: 40_000 }).toBe(200)
}

async function pararServidor(): Promise<void> {
  if (!processo || processo.exitCode !== null) return
  const terminou = new Promise<void>((ok) => processo!.once('exit', () => ok()))
  processo.kill('SIGKILL')
  await terminou
}

async function abrirApp(page: Page): Promise<void> {
  await page.goto(BASE)
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.waitForSelector('.agent-sessions-workbench', { state: 'visible' })
  // Diretório descartável: pode não haver `.session-row` (zero sessões) — o estado vazio é válido.
  await page.waitForTimeout(400)
}

/** Garante a LANDING real (uma sessão prévia pode reabrir no chat). */
async function irParaLanding(page: Page): Promise<void> {
  await abrirApp(page)
  if (await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).count() === 0) {
    await page.locator('.sessions-sidebar').getByRole('button', { name: 'Nova sessão' }).first().click()
  }
  await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).waitFor({ timeout: 20_000 })
}

const linhasSessao = (page: Page) => page.locator('.session-row')
const chipsDaConversa = (page: Page) => page.getByRole('list', { name: 'Anexos enviados' })
const cabecalhoArquivadas = (page: Page) => page.locator('button.session-section-header', { hasText: 'Arquivadas' })

async function expandirArquivadasSePreciso(page: Page): Promise<void> {
  if ((await cabecalhoArquivadas(page).getAttribute('aria-expanded')) === 'false') {
    await cabecalhoArquivadas(page).click()
  }
}

test.beforeAll(async () => {
  raiz = await mkdtemp(join(tmpdir(), 'arq-f5-e2e-'))
  mkdirSync(join(raiz, 'data'), { recursive: true })
  await iniciarServidor()
})

test.afterAll(async () => {
  await pararServidor()
  if (raiz) await rm(raiz, { recursive: true, force: true })
})

test('AR01 — arquivar a sessão ativa com histórico e anexo; F5; restaurar; F5: nada se perde', async ({ page }) => {
  await irParaLanding(page)

  // 1) Cria a sessão pela LANDING com texto + arquivo (histórico + anexo num envio).
  const campoLanding = page.getByRole('textbox', { name: 'Mensagem para a nova sessão' })
  await campoLanding.fill(TEXTO)
  const entrada = page.locator('input[aria-label="Selecionar arquivos para anexar"]')
  await entrada.setInputFiles({ name: ARQUIVO, mimeType: 'text/plain', buffer: Buffer.from(CONTEUDO) })
  await expect(page.locator('.attachment-chip', { hasText: ARQUIVO }).first()).toBeVisible()
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await page.waitForSelector('.chat-input-textarea', { state: 'visible' })

  // Anexo publicado no primeiro envio: chip do servidor na conversa.
  const lista = chipsDaConversa(page)
  await lista.waitFor({ timeout: 20_000 })
  const artifactId = await lista.getByRole('listitem').first().getAttribute('data-artifact-id')
  expect(artifactId, 'chip publicado carrega o artifactId do ledger').toBeTruthy()

  // 2) F5: histórico e anexo voltam do disco.
  await page.reload()
  await page.waitForSelector('.agent-sessions-workbench', { state: 'visible' })
  await expect(page.getByText(TEXTO).first()).toBeVisible({ timeout: 20_000 })
  const listaAposF5 = chipsDaConversa(page)
  await listaAposF5.waitFor({ timeout: 20_000 })
  expect(await listaAposF5.getByRole('listitem').first().getAttribute('data-artifact-id')).toBe(artifactId)

  // 3) Arquiva a sessão ATIVA pela lateral (hover → Arquivar).
  const linha = linhasSessao(page).filter({ hasText: TEXTO.slice(0, 20) }).first()
  await expect(linha).toBeVisible()
  await linha.hover()
  await linha.getByRole('button', { name: 'Arquivar' }).click()
  await expect(cabecalhoArquivadas(page)).toBeVisible()
  await expandirArquivadasSePreciso(page)
  const arquivada = page.locator('.session-row.is-archived', { hasText: TEXTO.slice(0, 20) })
  await expect(arquivada).toBeVisible()

  // 4) F5: o arquivamento PERSISTE; a sessão continua na seção Arquivadas.
  await page.reload()
  await page.waitForSelector('.agent-sessions-workbench', { state: 'visible' })
  await expandirArquivadasSePreciso(page)
  await expect(page.locator('.session-row.is-archived', { hasText: TEXTO.slice(0, 20) })).toBeVisible({ timeout: 20_000 })

  // 5) Restaura pela lateral; a seção Arquivadas some.
  const arquivadaParaRestaurar = page.locator('.session-row.is-archived', { hasText: TEXTO.slice(0, 20) })
  await arquivadaParaRestaurar.hover()
  await arquivadaParaRestaurar.getByRole('button', { name: 'Restaurar' }).click()
  await expect(page.getByText('Arquivadas')).toHaveCount(0)

  // 6) F5 final: sessão de volta à lista principal; histórico e anexo intactos.
  await page.reload()
  await page.waitForSelector('.agent-sessions-workbench', { state: 'visible' })
  const linhaRestaurada = linhasSessao(page).filter({ hasText: TEXTO.slice(0, 20) }).first()
  await expect(linhaRestaurada).toBeVisible({ timeout: 20_000 })
  await expect(linhaRestaurada).not.toHaveClass(/is-archived/)
  await linhaRestaurada.click()
  await expect(page.getByText(TEXTO).first()).toBeVisible({ timeout: 20_000 })
  const listaRestaurada = chipsDaConversa(page)
  await listaRestaurada.waitFor({ timeout: 20_000 })
  expect(await listaRestaurada.getByRole('listitem').first().getAttribute('data-artifact-id')).toBe(artifactId)
  await shot(page, 'sessao_arquivar_f5_restaurada')
})
