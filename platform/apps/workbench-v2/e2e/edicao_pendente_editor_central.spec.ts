// ============================================================================
// e2e/edicao_pendente_editor_central.spec.ts — Edição pendente no editor central
// Testa as três escolhas ao fechar aba suja: Cancelar, Não Salvar, Salvar
// Roda contra preview de produção isolado (porta dedicada, perfil descartável)
// ============================================================================
import { expect, test, type Page } from '@playwright/test'
import { BASE_URL, openApp } from './helpers'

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
  searchPanel: '[data-testid="explorer-search-panel"]',
  searchInput: '[data-testid="explorer-search-panel"] textarea',
  searchResult: '[data-testid="explorer-search-panel"] .results .monaco-list-row[aria-level="2"]',
} as const

const ORIGINAL_CONTENT = 'Conteúdo original para homologação\n'
const EDIT_CANCELAR = 'EDIT-CANCELAR '
const EDIT_NAO_SALVAR = 'EDIT-NAO-SALVAR '
const EDIT_SALVAR = 'EDIT-SALVAR '

async function createTempFile(page: Page, fileName: string, content: string) {
  // Cria o arquivo no workspace do teste (FS_TEST_ROOT)
  const workspaceRoot = process.env.FS_TEST_ROOT ?? '/tmp'
  const uri = `file://${workspaceRoot}/${fileName}`
  
  const response = await page.request.post(`${BASE_URL}/fs/createFile`, {
    data: { uri, content }
  })
  if (response.status() === 409) {
    await page.request.post(`${BASE_URL}/fs/write`, {
      data: { uri, content }
    })
  }
}

async function openFileInCentralEditorViaTestHelper(page: Page, fileName: string, content?: string) {
  // Aguarda o app estar totalmente carregado
  await page.waitForSelector(SEL.workbench, { state: 'visible', timeout: 15000 })
  await page.waitForTimeout(2000)
  
  // Usa o helper de teste exposto no App.tsx
  const workspaceRoot = process.env.FS_TEST_ROOT ?? '/tmp'
  const filePath = `file://${workspaceRoot}/${fileName}`
  await page.evaluate(async ({ filePath, fileName, content }) => {
    const helper = (window as any).__testOpenCentralFileTab
    if (!helper) {
      throw new Error('Test helper __testOpenCentralFileTab not available.')
    }
    await helper(filePath, fileName, content)
  }, { filePath, fileName, content })
  
  // Aguarda a aba aparecer no editor central
  const tab = page.locator(`${SEL.editorTab}[data-tab-type="file"]`).filter({ hasText: fileName }).first()
  await expect(tab).toBeVisible({ timeout: 25000 })
  await tab.click()
  await expect(tab).toHaveClass(/is-active/)
  
  // Aguarda o conteúdo carregar no Monaco (se content foi fornecido)
  if (content) {
    await expect(page.locator(SEL.viewLines).first()).toContainText(content.split('\n')[0], { timeout: 15000 })
    // Aguarda mais um pouco para o Monaco estabilizar
    await page.waitForTimeout(2000)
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
  
  // Seleciona tudo e digita o novo texto
  await page.keyboard.press('Control+A')
  await page.keyboard.press('Delete')
  await page.keyboard.type(text)
  
  // Aguarda o dirty state ser detectado
  await page.waitForTimeout(3000)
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
  await expect(dialog).toHaveAttribute('aria-modal', 'true')
  
  const buttons = page.locator(SEL.centerSaveDialogButtons)
  await expect(buttons).toHaveCount(expectedButtons.length)
  
  for (let i = 0; i < expectedButtons.length; i++) {
    await expect(buttons.nth(i)).toHaveText(expectedButtons[i])
  }
  
  // Botão Salvar deve estar focado por padrão
  await expect(buttons.first()).toBeFocused()
  
  return dialog
}

async function readDiskContent(page: Page, fileName: string): Promise<string> {
  const workspaceRoot = process.env.FS_TEST_ROOT ?? '/tmp'
  return await page.evaluate(async ({ name, root }) => {
    const response = await fetch(`/fs/read?uri=${encodeURIComponent(`file://${root}/${name}`)}`)
    if (!response.ok) return ''
    const data = await response.json()
    return data.content ?? ''
  }, { name: fileName, root: workspaceRoot })
}

test.describe('Edição pendente no editor central (homologação)', () => {
  test.beforeEach(async ({ page }) => {
    await openApp(page)
  })

  test('Cenário 1: Cancelar — edita, tenta fechar, clica Cancelar (ESC) → aba continua aberta com edição pendente', async ({ page }) => {
    const fileName = 'homologacao-edicao-pendente-cancelar.txt'
    
    // Cria arquivo temporário
    await createTempFile(page, fileName, ORIGINAL_CONTENT)
    
    // Abre no editor central via helper de teste
    const tab = await openFileInCentralEditorViaTestHelper(page, fileName, ORIGINAL_CONTENT)
    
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
    
    // Verifica que a aba continua aberta e suja
    await expect(tab).toHaveClass(/is-dirty/)
    await expect(page.locator(SEL.editorTabDirtyDot)).toBeVisible()
    await expect(page.locator(SEL.editorTab)).toHaveCount(1)
    
    // Verifica que a edição ainda está lá
    await expect(page.locator(SEL.viewLines).first()).toContainText(EDIT_CANCELAR)
  })

  test('Cenário 2: Não Salvar — tenta fechar, clica Não Salvar → reabre arquivo e conteúdo original preservado', async ({ page }) => {
    const fileName = 'homologacao-edicao-pendente-nao-salvar.txt'
    
    // Cria arquivo temporário
    await createTempFile(page, fileName, ORIGINAL_CONTENT)
    
    // Abre no editor central via helper de teste
    const tab = await openFileInCentralEditorViaTestHelper(page, fileName, ORIGINAL_CONTENT)
    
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
    
    // Verifica que o editor recolheu (sem abas ou aba fechada)
    // Reabre o arquivo via helper de teste
    const tab2 = await openFileInCentralEditorViaTestHelper(page, fileName, ORIGINAL_CONTENT)
    
    // Verifica que o conteúdo original foi preservado (edição descartada)
    const content = await readDiskContent(page, fileName)
    expect(content).toBe(ORIGINAL_CONTENT)
    
    // Verifica no editor
    await expect(page.locator(SEL.viewLines).first()).toContainText('Conteúdo original')
    await expect(page.locator(SEL.viewLines).first()).not.toContainText(EDIT_CANCELAR)
    await expect(page.locator(SEL.viewLines).first()).not.toContainText(EDIT_NAO_SALVAR)
  })

  test('Cenário 3: Salvar — faz edição, tenta fechar, clica Salvar (Enter) → reabre arquivo e novo conteúdo gravado', async ({ page }) => {
    const fileName = 'homologacao-edicao-pendente-salvar.txt'
    
    // Cria arquivo temporário
    await createTempFile(page, fileName, ORIGINAL_CONTENT)
    
    // Abre no editor central via helper de teste
    const tab = await openFileInCentralEditorViaTestHelper(page, fileName, ORIGINAL_CONTENT)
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
    
    // Verifica que o editor recolheu
    // Reabre o arquivo
    const tab2 = await openFileInCentralEditorViaTestHelper(page, fileName)
    
    // Verifica que o novo conteúdo foi gravado no disco
    const content = await readDiskContent(page, fileName)
    expect(content).toContain(EDIT_SALVAR)
    
    // Verifica no editor
    await expect(page.locator(SEL.viewLines).first()).toContainText(EDIT_SALVAR)
  })
})