// ============================================================================
// e2e/edicao_pendente_editor_central.spec.ts — Edição pendente no editor central
// Testa as três escolhas ao fechar aba suja: Cancelar, Não Salvar, Salvar
// Roda contra preview de produção isolado (porta dedicada, perfil descartável)
// 2026-12-10 (2ª fase): abertura do arquivo passa a ser feita PELA UI — um clique
// na árvore do Explorer, a mesma ação do usuário — sem depender de helper global.
// ============================================================================
import { expect, test, type Page } from '@playwright/test'
import { BASE_URL, resetAppWithSessionFixtures } from './helpers'

const SEL = {
  workbench: '.agent-sessions-workbench',
  editorTabs: '.editor-tabs',
  editorTab: '.editor-tab',
  editorTabClose: '.editor-tab-close',
  editorTabDirtyDot: '[data-testid="tab-dirty-dot"]',
  editorBody: '.editor-body',
  monacoEditor: '.monaco-editor',
  viewLines: '.view-lines',
  centerSaveDialog: '[data-testid="center-save-dialog"]',
  centerSaveDialogButtons: '[data-testid="center-save-dialog"] .monaco-button',
  explorerView: '[data-testid="explorer-view"]',
  explorerRow: '[role="treeitem"]',
  searchPanel: '[data-testid="explorer-search-panel"]',
  searchInput: '[data-testid="explorer-search-panel"] textarea',
  searchResult: '[data-testid="explorer-search-panel"] .results .monaco-list-row[aria-level="2"]',
} as const

const ORIGINAL_CONTENT = 'Conteúdo original para homologação\n'
const EDIT_CANCELAR = 'EDIT-CANCELAR '
const EDIT_NAO_SALVAR = 'EDIT-NAO-SALVAR '
const EDIT_SALVAR = 'EDIT-SALVAR '

/**
 * 2026-12-10: o arquivo de teste precisa existir DENTRO do workspace da sessão
 * ativa — o módulo Explorer lê/escreve pelo contexto `/api/explorer/<sessão>/
 * <chat>` (raiz = workspacePath da sessão ativa), não pelo host global /fs/*
 * (raiz = FS_TEST_ROOT). Criar em FS_TEST_ROOT produzia "URI fora da raiz do
 * workspace" ao abrir no centro. Aqui descobrimos a sessão ativa pela mesma
 * fonte que o app usa no boot limpo (localStorage limpo → `sessions[0]`,
 * ordenado por updated_at DESC) e usamos o workspacePath dela.
 */
async function activeExplorerContext(page: Page): Promise<{ sessionId: string; chatId: string; workspacePath: string }> {
  const response = await page.request.get(`${BASE_URL}/api/sessions`, {
    headers: { Origin: BASE_URL, 'Sec-Fetch-Site': 'same-origin' },
  })
  if (!response.ok()) throw new Error(`GET /api/sessions devolveu HTTP ${response.status()}`)
  const body = await response.json() as { sessions?: Array<{ id: string; mainChatId?: string; workspacePath?: string | null }> }
  const sessions = body.sessions ?? []
  const active = sessions.find((s) => s.workspacePath) ?? sessions[0]
  if (!active) throw new Error('Nenhuma sessão disponível no perfil descartável.')
  if (!active.workspacePath) throw new Error('A sessão ativa não tem workspacePath (esperava-se sessão de projeto).')
  const chatId = active.mainChatId ?? active.id
  return { sessionId: active.id, chatId, workspacePath: active.workspacePath }
}

async function createTempFile(page: Page, fileName: string, content: string) {
  // Cria o arquivo DENTRO do workspace da sessão ativa, pela rota contextual
  // (mesma origem/host usado pela UI) — não pelo /fs/* global.
  const ctx = await activeExplorerContext(page)
  const uri = `file://${ctx.workspacePath}/${fileName}`
  const headers = { Origin: BASE_URL, 'Sec-Fetch-Site': 'same-origin' }

  const create = await page.request.post(`${BASE_URL}/api/explorer/${encodeURIComponent(ctx.sessionId)}/${encodeURIComponent(ctx.chatId)}/fs/createFile`, {
    headers,
    data: { uri, content },
  })
  if (create.status() === 409) {
    const write = await page.request.post(`${BASE_URL}/api/explorer/${encodeURIComponent(ctx.sessionId)}/${encodeURIComponent(ctx.chatId)}/fs/write`, {
      headers,
      data: { uri, content },
    })
    if (!write.ok() && write.status() !== 204) {
      throw new Error(`Falha ao sobrescrever ${fileName}: HTTP ${write.status()} ${await write.text()}`)
    }
    return
  }
  if (!create.ok() && create.status() !== 201 && create.status() !== 204) {
    throw new Error(`Falha ao criar ${fileName}: HTTP ${create.status()} ${await create.text()}`)
  }
}

/**
 * Abre o arquivo descartável PELA INTERFACE, como o usuário faz: um clique na
 * linha do arquivo na árvore do Explorer (`explorer.fileOpened` → `attach.open`
 * pinado → aba central projetada). Atualiza a árvore antes de procurar a linha,
 * porque o arquivo acabou de ser criado via API.
 * Se este caminho falhar, o primeiro erro fica registrado no trace/vídeo — é
 * exatamente ele que precisamos validar nesta fase.
 */
async function openFileInCentralEditorViaExplorer(page: Page, fileName: string, content?: string) {
  // Aguarda o app estar totalmente carregado
  await page.waitForSelector(SEL.workbench, { state: 'visible', timeout: 15000 })
  await page.waitForTimeout(1500)

  // O Explorer já lista o arquivo criado via API (o watcher do módulo atualiza a
  // árvore); o botão "Refresh Explorer" do cabeçalho não é acionável por Playwright
  // (renderiza sem área visível), então o teste simplesmente espera a linha aparecer.
  const explorer = page.locator(SEL.explorerView).first()
  await expect(explorer).toBeVisible({ timeout: 15000 })

  // Localiza a linha do arquivo na árvore e clica nela (ação do usuário)
  const row = explorer.locator(SEL.explorerRow, { hasText: fileName }).first()
  await expect(row).toBeVisible({ timeout: 20000 })
  await page.waitForTimeout(400)
  await row.click()

  // Aguarda a aba aparecer no editor central
  const tab = page.locator(`${SEL.editorTab}[data-tab-type="file"]`).filter({ hasText: fileName }).first()
  await expect(tab).toBeVisible({ timeout: 25000 })
  await tab.click()
  await expect(tab).toHaveClass(/is-active/)

  // Aguarda o conteúdo carregar no Monaco (se content foi fornecido)
  if (content) {
    await expect(page.locator(SEL.viewLines).first()).toContainText(content.split('\n')[0], { timeout: 15000 })
    // Mantém o resultado na tela tempo suficiente para leitura no vídeo
    await page.waitForTimeout(1500)
  }

  // Verifica que NÃO abriu no anexo lateral
  await expect(page.locator('.explorer-attach-area .tabs-container > .tab', { hasText: fileName })).toHaveCount(0)

  return tab
}

async function typeInCentralEditor(page: Page, text: string) {
  const monaco = page.locator(SEL.monacoEditor).first()
  await expect(monaco).toBeVisible({ timeout: 10000 })
  
  // Foca no editor
  await monaco.click({ position: { x: 100, y: 50 } })
  await page.waitForTimeout(500)
  
  // Seleciona tudo e digita o novo texto (digitação visível no vídeo)
  await page.keyboard.press('Control+A')
  await page.keyboard.press('Delete')
  await page.keyboard.type(text, { delay: 35 })

  // Aguarda o dirty state ser detectado
  await page.waitForTimeout(2500)
}

async function closeActiveTab(page: Page) {
  const activeTab = page.locator(`${SEL.editorTab}.is-active`).first()
  await activeTab.hover()
  const closeBtn = activeTab.locator(SEL.editorTabClose).first()
  await expect(closeBtn).toBeVisible()
  await closeBtn.click()
}

async function verifyDialogVisible(page: Page, expectedButtons: string[]) {
  const dialog = page.locator(SEL.centerSaveDialog).first()
  await expect(dialog).toBeVisible({ timeout: 5000 })
  // 2026-12-10: o `aria-modal` vive na caixa interna (`.monaco-dialog-box`), não
  // no invólucro com data-testid — é o padrão do AttachDialog da casa.
  await expect(page.locator(`${SEL.centerSaveDialog} .monaco-dialog-box`).first()).toHaveAttribute('aria-modal', 'true')
  await expect(page.locator(`${SEL.centerSaveDialog} .monaco-dialog-box`).first()).toHaveAttribute('role', 'dialog')
  
  const buttons = page.locator(SEL.centerSaveDialogButtons)
  await expect(buttons).toHaveCount(expectedButtons.length)
  
  for (let i = 0; i < expectedButtons.length; i++) {
    await expect(buttons.nth(i)).toHaveText(expectedButtons[i])
  }
  
  // Botão Salvar deve estar focado por padrão
  await expect(buttons.first()).toBeFocused()

  // Mantém o diálogo na tela tempo suficiente para leitura no vídeo
  await page.waitForTimeout(1500)

  return dialog
}

async function readDiskContent(page: Page, fileName: string): Promise<string> {
  const ctx = await activeExplorerContext(page)
  const response = await page.request.get(`${BASE_URL}/api/explorer/${encodeURIComponent(ctx.sessionId)}/${encodeURIComponent(ctx.chatId)}/fs/read?uri=${encodeURIComponent(`file://${ctx.workspacePath}/${fileName}`)}`, {
    headers: { Origin: BASE_URL, 'Sec-Fetch-Site': 'same-origin' },
  })
  if (!response.ok()) return ''
  const data = await response.json() as { content?: string }
  return data.content ?? ''
}

test.describe('Edição pendente no editor central (homologação)', () => {
  test.beforeEach(async ({ page }) => {
    // 2026-12-10: o perfil descartável precisa de sessões sintéticas — sem elas
    // o app abre na landing, `explorerEnabled` fica falso e o módulo Explorer
    // nunca carrega (o erro "Módulo Explorer não disponível" era este, não timing).
    // `resetAppWithSessionFixtures` semeia as sessões sintéticas no perfil
    // descartável e recarrega com localStorage limpo, como nos specs c5/sessao_*.
    await resetAppWithSessionFixtures(page)
  })

  test('Cenário 1: Cancelar — edita, tenta fechar, clica Cancelar (ESC) → aba continua aberta com edição pendente', async ({ page }) => {
    const fileName = 'homologacao-edicao-pendente-cancelar.txt'
    
    // Cria arquivo temporário
    await createTempFile(page, fileName, ORIGINAL_CONTENT)
    
    // Abre o arquivo pela UI: clique na árvore do Explorer
    const tab = await openFileInCentralEditorViaExplorer(page, fileName, ORIGINAL_CONTENT)
    
    // Verifica conteúdo original
    await expect(page.locator(SEL.viewLines).first()).toContainText('Conteúdo original')
    
    // Faz edição
    await typeInCentralEditor(page, EDIT_CANCELAR)
    
    // Verifica que a aba ficou suja (dirty)
    await expect(tab).toHaveClass(/is-dirty/)
    await expect(page.locator(SEL.editorTabDirtyDot)).toBeVisible()
    
    // Tenta fechar a aba
    await closeActiveTab(page)
    
    // Verifica diálogo Salvar/Não Salvar/Cancelar
    await verifyDialogVisible(page, ['Salvar', 'Não Salvar', 'Cancelar'])
    
    // Pressiona ESC (Cancelar)
    await page.keyboard.press('Escape')
    await expect(page.locator(SEL.centerSaveDialog)).toHaveCount(0)
    await page.waitForTimeout(1500)

    // Verifica que a aba continua aberta e suja
    await expect(tab).toHaveClass(/is-dirty/)
    await expect(page.locator(SEL.editorTabDirtyDot)).toBeVisible()
    await expect(page.locator(SEL.editorTab)).toHaveCount(1)
    
    // Verifica que a edição ainda está lá
    await expect(page.locator(SEL.viewLines).first()).toContainText(EDIT_CANCELAR)
    await page.waitForTimeout(2000)
  })

  test('Cenário 2: Não Salvar — tenta fechar, clica Não Salvar → reabre arquivo e conteúdo original preservado', async ({ page }) => {
    const fileName = 'homologacao-edicao-pendente-nao-salvar.txt'
    
    // Cria arquivo temporário
    await createTempFile(page, fileName, ORIGINAL_CONTENT)
    
    // Abre o arquivo pela UI: clique na árvore do Explorer
    const tab = await openFileInCentralEditorViaExplorer(page, fileName, ORIGINAL_CONTENT)
    
    // Verifica conteúdo original
    await expect(page.locator(SEL.viewLines).first()).toContainText('Conteúdo original')
    
    // Faz edição
    await typeInCentralEditor(page, EDIT_NAO_SALVAR)
    
    // Verifica que a aba ficou suja (dirty)
    await expect(tab).toHaveClass(/is-dirty/)
    await expect(page.locator(SEL.editorTabDirtyDot)).toBeVisible()
    
    // Tenta fechar a aba
    await closeActiveTab(page)
    
    // Verifica diálogo
    await verifyDialogVisible(page, ['Salvar', 'Não Salvar', 'Cancelar'])
    
    // Clica em "Não Salvar"
    await page.locator(SEL.centerSaveDialogButtons).filter({ hasText: 'Não Salvar' }).click()
    await expect(page.locator(SEL.centerSaveDialog)).toHaveCount(0)
    await page.waitForTimeout(1500)

    // Verifica que o editor recolheu (sem abas ou aba fechada)
    // Reabre o arquivo pela UI: clique na árvore do Explorer
    const tab2 = await openFileInCentralEditorViaExplorer(page, fileName, ORIGINAL_CONTENT)
    
    // Verifica que o conteúdo original foi preservado (edição descartada)
    const content = await readDiskContent(page, fileName)
    expect(content).toBe(ORIGINAL_CONTENT)
    
    // Verifica no editor
    await expect(page.locator(SEL.viewLines).first()).toContainText('Conteúdo original')
    await expect(page.locator(SEL.viewLines).first()).not.toContainText(EDIT_CANCELAR)
    await expect(page.locator(SEL.viewLines).first()).not.toContainText(EDIT_NAO_SALVAR)
    await page.waitForTimeout(2000)
  })

  test('Cenário 3: Salvar — faz edição, tenta fechar, clica Salvar (Enter) → reabre arquivo e novo conteúdo gravado', async ({ page }) => {
    const fileName = 'homologacao-edicao-pendente-salvar.txt'
    
    // Cria arquivo temporário
    await createTempFile(page, fileName, ORIGINAL_CONTENT)
    
    // Abre o arquivo pela UI: clique na árvore do Explorer
    const tab = await openFileInCentralEditorViaExplorer(page, fileName, ORIGINAL_CONTENT)
    await expect(tab).not.toHaveClass(/is-dirty/)
    
    // Faz nova edição
    await typeInCentralEditor(page, EDIT_SALVAR)
    
    // Verifica que ficou suja
    await expect(tab).toHaveClass(/is-dirty/)
    
    // Tenta fechar
    await closeActiveTab(page)
    
    // Verifica diálogo
    await verifyDialogVisible(page, ['Salvar', 'Não Salvar', 'Cancelar'])
    
    // Pressiona Enter (Salvar - botão primário focado)
    await page.keyboard.press('Enter')
    await expect(page.locator(SEL.centerSaveDialog)).toHaveCount(0)
    await page.waitForTimeout(1500)

    // Verifica que o editor recolheu
    // Reabre o arquivo
    // Reabre o arquivo pela UI: clique na árvore do Explorer
    const tab2 = await openFileInCentralEditorViaExplorer(page, fileName, EDIT_SALVAR)
    
    // Verifica que o novo conteúdo foi gravado no disco
    const content = await readDiskContent(page, fileName)
    expect(content).toContain(EDIT_SALVAR)
    
    // Verifica no editor
    await expect(page.locator(SEL.viewLines).first()).toContainText(EDIT_SALVAR)
    await page.waitForTimeout(2000)
  })
})