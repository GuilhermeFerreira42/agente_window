// Helpers para testes E2E — Agents Window réplica
//
// REGRA DA CASA (anti-trapaça): todo teste deste diretório precisa de pelo
// menos um `expect`. Screenshot e console.log NÃO são prova: um teste sem
// assert passa mesmo com a tela em branco. O contrato é verificado
// automaticamente por `src/__tests__/e2eAssertionContract.test.ts`.
import { expect, type Locator, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'

/** Porta única de toda a suíte. Nenhuma spec deve hardcodar host/porta.
 *  Casa Nova (workbench-v2) roda no Vite 5174 (playwright.config.ts baseURL).
 *  Override por ambiente: PLAYWRIGHT_BASE_URL.
 *  (2026-09-20: estava fixo em 5173 — resquício da Casa Velha; alinhado.) */
export const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:5174'

export const LAYOUT_KEY = 'workbench.sessions.layout.v1'
export const SESSION_LAYOUTS_KEY = 'workbench.sessions.layouts.v1'

export const SEL = {
  workbench: '.agent-sessions-workbench',
  titlebar: '.titlebar',
  sidebar: '.sessions-sidebar',
  sidebarHandle: '.sidebar-resize-handle',
  surfaceGroup: '.desktop-surface-group',
  chatPane: '.chat-pane',
  editorPane: '.editor-pane',
  editorTabs: '.editor-tabs',
  editorBody: '.editor-body',
  auxiliaryBar: '.auxiliary-bar',
  terminalPanel: '.terminal-panel',
  sessionRow: '.session-row',
  activeRow: '.session-row.is-selected',
  sessionSection: '.session-section-block',
  sectionHeader: '.session-section-header',
  workspaceHeader: '.workspace-section-header',
  nestedChat: '.nested-chat-row',
  contextMenu: '[role="menu"]',
  filterInput: '.sessions-filter input',
} as const

export const BTN = {
  novaSessao: 'Nova sessão',
  toggleSidebar: 'Alternar lista de sessões',
  toggleAux: 'Alternar barra auxiliar',
  toggleTerminal: 'Alternar terminal',
  abrirNavegador: 'Abrir navegador no editor',
  abrirBusca: 'Abrir busca no editor',
  abrirAlteracoes: 'Abrir alterações no editor',
} as const

/** Abre o app do zero, com localStorage limpo e estado determinístico. */
async function seedDisposableSessions(page: Page) {
  const port = new URL(BASE_URL).port
  if (!port || port === '5174') return
  const headers = { Origin: BASE_URL, 'Sec-Fetch-Site': 'same-origin' }
  const listed = await page.request.get(`${BASE_URL}/api/sessions`, { headers })
  if (listed.ok()) {
    const payload = await listed.json() as { sessions?: Array<{ id: string; persistenceRevision?: number }> }
    for (const session of payload.sessions ?? []) {
      if (session.id.startsWith('52940000-')) continue
      await page.request.delete(`${BASE_URL}/api/sessions/${encodeURIComponent(session.id)}`, {
        headers,
        data: { deletionId: randomUUID(), expectedRevision: session.persistenceRevision ?? 0 },
      })
    }
  }
  const projectRoot = 'C:\\Users\\Usuario\\Desktop\\arena\\agente_window'
  const configs = [
    { title: 'Fixada sintética', workspace: 'fixture-workspace-a', pinned: true, section: 'today' as const, status: 'completed' as const, isProject: false, nested: true },
    { title: 'Quick sintético', workspace: 'Chat', isQuickChat: true, section: 'today' as const, status: 'completed' as const, isProject: false },
    { title: 'Chat A sintético', workspace: 'Chat', section: 'today' as const, status: 'completed' as const, isProject: false },
    { title: 'Projeto B sintético', workspace: 'fixture-workspace-b', section: 'today' as const, status: 'working' as const, isProject: true },
    { title: 'Projeto C sintético', workspace: 'fixture-workspace-c', section: 'older' as const, status: 'completed' as const, isProject: true },
    { title: 'Projeto D sintético', workspace: 'fixture-workspace-d', section: 'today' as const, status: 'completed' as const, isProject: true },
    { title: 'Projeto E sintético', workspace: 'fixture-workspace-e', section: 'today' as const, status: 'completed' as const, isProject: true },
    { title: 'Projeto F sintético', workspace: 'fixture-workspace-f', section: 'today' as const, status: 'completed' as const, isProject: true },
  ]
  const fixtureIds = [
    '52940000-0000-4000-8000-000000000001',
    '52940000-0000-4000-8000-000000000002',
    '52940000-0000-4000-8000-000000000003',
    '52940000-0000-4000-8000-000000000004',
    '52940000-0000-4000-8000-000000000005',
    '52940000-0000-4000-8000-000000000006',
    '52940000-0000-4000-8000-000000000007',
    '52940000-0000-4000-8000-000000000008',
  ]
  for (const [index, config] of configs.entries()) {
    const sessionId = fixtureIds[index]
    const mainChatId = `52940000-0000-4000-8001-${String(index + 1).padStart(12, '0')}`
    const nestedChatId = `52940000-0000-4000-8002-${String(index + 1).padStart(12, '0')}`
    const chats = [{ id: mainChatId, title: config.title, status: config.status, messages: [] }]
    if (config.nested) chats.push({ id: nestedChatId, title: 'Chat secundário', status: 'completed', messages: [] })
    const workspacePath = config.isProject ? projectRoot : null
    const contexto = config.isProject ? { tipo: 'workspace', path: projectRoot } : { tipo: 'chat' }
    const session = {
      id: sessionId, title: config.title, workspace: config.workspace, workspacePath,
      contexto, pinned: config.pinned, isQuickChat: config.isQuickChat,
      section: config.section, status: config.status, updated: 'agora', diffAdded: config.status === 'working' ? 1 : 0,
      diffRemoved: 0, branch: config.isProject ? 'fixture' : null, mainChatId, chats,
    }
    await page.request.post(`${BASE_URL}/api/sessions`, {
      headers,
      data: { session, contexto, creationId: `52940000-0000-4000-9000-${String(index + 1).padStart(12, '0')}` },
    })
  }
}

export async function resetApp(page: Page) {
  await page.goto(BASE_URL)
  await page.evaluate(() => localStorage.clear())
  await seedDisposableSessions(page)
  await page.reload()
  await page.waitForSelector(SEL.workbench, { state: 'visible' })
  // 'attached' e não 'visible': no phone single-pane a lista de sessões é um
  // drawer fechado — as linhas existem no DOM mas não estão na tela.
  await page.waitForSelector(SEL.sessionRow, { state: 'attached' })
  // Deixa o autorun de layout assentar antes de medir qualquer coisa.
  await page.waitForTimeout(400)
}

/** Abre o app preservando o localStorage já existente (para testes de F5). */
export async function openApp(page: Page) {
  await page.goto(BASE_URL)
  await page.waitForSelector(SEL.workbench, { state: 'visible' })
  await page.waitForTimeout(400)
}

export async function shot(page: Page, name: string) {
  await page.screenshot({ path: `test-results/${name}.png`, fullPage: false })
}

/** Largura renderizada (px) de um seletor. Falha se o elemento não existir. */
export async function widthOf(page: Page, selector: string): Promise<number> {
  const box = await page.locator(selector).first().boundingBox()
  expect(box, `elemento ${selector} deveria estar renderizado`).not.toBeNull()
  return Math.round(box!.width)
}

export async function isRendered(page: Page, selector: string): Promise<boolean> {
  return (await page.locator(selector).count()) > 0
}

export async function readLayoutState(page: Page) {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null'), LAYOUT_KEY)
}

export async function readSessionLayouts(page: Page) {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null'), SESSION_LAYOUTS_KEY)
}

/** id da sessão ativa (linha com is-active na sidebar). */
export async function activeSessionId(page: Page): Promise<string | null> {
  return page.locator(SEL.activeRow).first().getAttribute('data-session-id')
}

export function sessionRowByTitle(page: Page, title: string): Locator {
  return page.locator(SEL.sessionRow).filter({ hasText: title }).first()
}

/** Clica numa linha de sessão e espera a troca efetiva de sessão ativa. */
export async function selectSession(page: Page, row: Locator) {
  const id = await row.getAttribute('data-session-id')
  await row.click()
  await expect(page.locator(`${SEL.sessionRow}[data-session-id="${id}"]`)).toHaveClass(/is-selected/)
  await page.waitForTimeout(250)
  return id
}

/** Arrasta o sash da sidebar em `delta` px no eixo X. */
export async function dragSidebar(page: Page, delta: number) {
  const handle = page.locator(SEL.sidebarHandle).first()
  const box = await handle.boundingBox()
  expect(box, 'sash da sidebar deveria existir').not.toBeNull()
  const y = box!.y + box!.height / 2
  await page.mouse.move(box!.x + box!.width / 2, y)
  await page.mouse.down()
  await page.mouse.move(box!.x + box!.width / 2 + delta, y, { steps: 12 })
  await page.mouse.up()
  await page.waitForTimeout(350)
}

/** Erros de console capturados durante o teste (para provar "sem crash"). */
export function collectConsoleErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(String(error)))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  return errors
}
