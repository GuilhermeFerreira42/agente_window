// Teste E2E do Agir em PRODUÇÃO — usa o build real, porta 5174, provedor 4001
// Roda: npx playwright test e2e/agir_producao.spec.ts --project=chromium
import { expect, test, type APIRequestContext, type Page } from '@playwright/test'
import { resetApp, shot } from './helpers'

const PROVIDER_URL = 'http://127.0.0.1:4001/v1'
const MODELO = 'meu-pool-4001'
const PASTA_TESTE = 'C:\\Users\\Usuario\\Desktop\\arena\\agente_window\\test-workspace'

// Override base URL for production test
test.use({ baseURL: 'http://127.0.0.1:5174' })

interface ConfigProvedor {
  nome?: string
  baseUrl: string
  modelo: string
  apiKey?: string
}

async function salvar(request: APIRequestContext, ativo: string | null, provedores: Record<string, ConfigProvedor>): Promise<void> {
  const resposta = await request.put('/api/providers', { 
    data: { ativo, provedores },
    headers: {
      'Content-Type': 'application/json',
      'Origin': 'http://127.0.0.1:5174',
      'Sec-Fetch-Site': 'same-origin'
    }
  })
  expect(resposta.ok(), 'PUT /api/providers deve aceitar o estado de teste').toBe(true)
}

async function configurarProvedorReal(request: APIRequestContext): Promise<void> {
  await salvar(request, 'openai-compat', {
    'openai-compat': { nome: 'Produção 4001', baseUrl: PROVIDER_URL, modelo: MODELO, apiKey: 'dummy' },
  })
}

const ultimaBolha = (page: Page) => page.locator('.chat-message').last()
const cartoes = (page: Page) => ultimaBolha(page).locator('.chat-tool-card')

async function enviar(page: Page, texto: string): Promise<void> {
  await page.getByRole('textbox', { name: 'Mensagem para o agente' }).fill(texto)
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
}

async function prepararSessaoComPasta(page: Page, marca: string): Promise<void> {
  await resetApp(page)
  await page.getByRole('button', { name: 'Nova sessão' }).first().click()
  await page.getByLabel('Mensagem para a nova sessão').fill(`${marca} primeira`)
  await page.getByLabel('Mensagem para a nova sessão').press('Enter')
  const seletor = page.getByLabel('Workspace atual').first()
  await seletor.click()
  await seletor.fill(PASTA_TESTE)
  await seletor.press('Enter')
  await expect(seletor).toHaveValue(PASTA_TESTE, { timeout: 8000 })
  await expect(page.getByRole('textbox', { name: 'Mensagem para o agente' })).toBeVisible()
  const linha = page.locator('.session-row', { hasText: marca })
  await expect(linha.first()).toBeVisible({ timeout: 8000 })
  await enviar(page, 'oi sem ferramenta')
  await expect(ultimaBolha(page)).toContainText('Resposta simples sem ferramenta.', { timeout: 15000 })
}

test.beforeEach(async ({ request }) => {
  await configurarProvedorReal(request)
})

test.describe('Agir em PRODUÇÃO — ferramentas reais com provedor 4001', () => {
  test('T1: listar pasta', async ({ page }) => {
    const marca = `AGIR-PROD-LISTAR-${Date.now()}`
    await prepararSessaoComPasta(page, marca)
    await enviar(page, 'Liste os arquivos da pasta de trabalho')
    await expect(ultimaBolha(page)).toContainText('test-workspace', { timeout: 30000 })
    await shot(page, 'agir_prod_T1_listar')
  })

  test('T2: criar arquivo simples', async ({ page }) => {
    const marca = `AGIR-PROD-CRIAR-${Date.now()}`
    await prepararSessaoComPasta(page, marca)
    await enviar(page, 'Crie um arquivo chamado teste-simples.txt com o conteúdo "Olá do Agir em produção"')
    // Aguardar cartão de aprovação
    const cartao = cartoes(page).first()
    await expect(cartao).toContainText('Criar arquivo', { timeout: 30000 })
    await expect(cartao).toContainText('teste-simples.txt')
    await page.getByRole('button', { name: 'Permitir esta mexida' }).click()
    await expect(cartao).toContainText('Feito', { timeout: 30000 })
    // Verificar no disco
    const fs = require('fs')
    const conteudo = fs.readFileSync(`${PASTA_TESTE}\\teste-simples.txt`, 'utf8')
    expect(conteudo).toBe('Olá do Agir em produção')
    await shot(page, 'agir_prod_T2_criar_simples')
  })

  test('T3: criar arquivo sem conteúdo (recuperação)', async ({ page }) => {
    const marca = `AGIR-PROD-CRIAR-SEM-CONTEUDO-${Date.now()}`
    await prepararSessaoComPasta(page, marca)
    await enviar(page, 'Crie um arquivo chamado sem-conteudo.txt')
    // Aguardar cartão de aprovação
    const cartao = cartoes(page).first()
    await expect(cartao).toContainText('Criar arquivo', { timeout: 30000 })
    await expect(cartao).toContainText('sem-conteudo.txt')
    await page.getByRole('button', { name: 'Permitir esta mexida' }).click()
    // O modelo deve tentar recuperar o conteúdo
    await expect(cartao).toContainText('Feito', { timeout: 60000 })
    // Verificar se arquivo foi criado (mesmo que vazio ou com conteúdo padrão)
    const fs = require('fs')
    expect(fs.existsSync(`${PASTA_TESTE}\\sem-conteudo.txt`)).toBe(true)
    await shot(page, 'agir_prod_T3_criar_sem_conteudo')
  })

  test('T4: ler arquivo', async ({ page }) => {
    const marca = `AGIR-PROD-LER-${Date.now()}`
    await prepararSessaoComPasta(page, marca)
    // Primeiro criar um arquivo para ler
    const fs = require('fs')
    fs.writeFileSync(`${PASTA_TESTE}\\para-ler.txt`, 'Conteúdo para leitura')
    await enviar(page, 'Leia o arquivo para-ler.txt')
    await expect(ultimaBolha(page)).toContainText('Conteúdo para leitura', { timeout: 30000 })
    await shot(page, 'agir_prod_T4_ler')
  })

  test('T5: escrever arquivo (atualizar)', async ({ page }) => {
    const marca = `AGIR-PROD-ESCREVER-${Date.now()}`
    await prepararSessaoComPasta(page, marca)
    const fs = require('fs')
    fs.writeFileSync(`${PASTA_TESTE}\\para-escrever.txt`, 'Conteúdo original')
    await enviar(page, 'Atualize o arquivo para-escrever.txt para "Conteúdo atualizado pelo Agir"')
    const cartao = cartoes(page).first()
    await expect(cartao).toContainText('Escrever arquivo', { timeout: 30000 })
    await page.getByRole('button', { name: 'Permitir esta mexida' }).click()
    await expect(cartao).toContainText('Feito', { timeout: 30000 })
    const conteudo = fs.readFileSync(`${PASTA_TESTE}\\para-escrever.txt`, 'utf8')
    expect(conteudo).toBe('Conteúdo atualizado pelo Agir')
    await shot(page, 'agir_prod_T5_escrever')
  })

  test('T6: buscar arquivos', async ({ page }) => {
    const marca = `AGIR-PROD-BUSCAR-${Date.now()}`
    await prepararSessaoComPasta(page, marca)
    const fs = require('fs')
    fs.writeFileSync(`${PASTA_TESTE}\\encontrar-a.txt`, 'a')
    fs.writeFileSync(`${PASTA_TESTE}\\encontrar-b.txt`, 'b')
    await enviar(page, 'Busque arquivos com padrão "encontrar-*.txt"')
    await expect(ultimaBolha(page)).toContainText('encontrar-a.txt', { timeout: 30000 })
    await expect(ultimaBolha(page)).toContainText('encontrar-b.txt', { timeout: 30000 })
    await shot(page, 'agir_prod_T6_buscar')
  })

  test('T7: executar comando inofensivo', async ({ page }) => {
    const marca = `AGIR-PROD-EXECUTAR-${Date.now()}`
    await prepararSessaoComPasta(page, marca)
    await enviar(page, 'Execute o comando "echo teste-comando"')
    const cartao = cartoes(page).first()
    await expect(cartao).toContainText('Executar comando', { timeout: 30000 })
    await page.getByRole('button', { name: 'Permitir esta mexida' }).click()
    await expect(cartao).toContainText('Feito', { timeout: 30000 })
    await expect(ultimaBolha(page)).toContainText('teste-comando', { timeout: 30000 })
    await shot(page, 'agir_prod_T7_executar')
  })

  test('T8: excluir arquivo (lixeira)', async ({ page }) => {
    const marca = `AGIR-PROD-EXCLUIR-${Date.now()}`
    await prepararSessaoComPasta(page, marca)
    const fs = require('fs')
    fs.writeFileSync(`${PASTA_TESTE}\\para-excluir.txt`, 'vai para lixeira')
    await enviar(page, 'Exclua o arquivo para-excluir.txt')
    const cartao = cartoes(page).first()
    await expect(cartao).toContainText('Excluir', { timeout: 30000 })
    await page.getByRole('button', { name: 'Permitir esta mexida' }).click()
    await expect(cartao).toContainText('Feito', { timeout: 30000 })
    expect(fs.existsSync(`${PASTA_TESTE}\\para-excluir.txt`)).toBe(false)
    await shot(page, 'agir_prod_T8_excluir')
  })
})