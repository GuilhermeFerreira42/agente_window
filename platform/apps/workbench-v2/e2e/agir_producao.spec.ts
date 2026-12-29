import { randomBytes } from 'node:crypto'
import { existsSync, mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { E2E_PROFILE_PATH, e2eProfileProof } from '../src/server/session-persistence/e2eProfile'
import { BASE_URL, openApp } from './helpers'

const provider = 'http://127.0.0.1:4001/v1'
const model = 'meu-pool-4001'
const timeout = 105_000
let workspace: string

test.describe.configure({ timeout: 145_000 })

test.beforeEach(async ({ request }) => {
  const origin = new URL(BASE_URL)
  const profile = process.env.AGENTE_WINDOW_DATA_DIR?.trim()
  const root = process.env.AGIR_PROD_WORKSPACE?.trim()
  if (origin.protocol !== 'http:' || !['127.0.0.1', 'localhost', '[::1]'].includes(origin.hostname) ||
      !origin.port || ['4001', '5174'].includes(origin.port) || origin.username || origin.password || !profile || !root) {
    throw new Error('O spec exige uma origem local dedicada, perfil e workspace descartáveis. Use preview-isolado.ps1.')
  }
  const challenge = randomBytes(16).toString('hex')
  const expected = await e2eProfileProof(process.env.AGENTE_WINDOW_E2E_TOKEN, profile, challenge)
  if (!expected) throw new Error('O spec exige um token válido e um perfil existente.')
  const proof = new URL(E2E_PROFILE_PATH, origin)
  proof.searchParams.set('challenge', challenge)
  const headers = { Origin: origin.origin, 'Sec-Fetch-Site': 'same-origin' }
  const response = await request.get(proof.href, { headers, maxRedirects: 0 })
  if (!response.ok() || (await response.json().catch(() => undefined))?.proof !== expected) {
    throw new Error('Preview sem prova do perfil descartável. Nenhuma fixture foi gravada.')
  }
  if (relative(dirname(realpathSync(profile)), realpathSync(root)) !== 'workspace') {
    throw new Error('O workspace precisa estar ao lado do perfil descartável.')
  }
  workspace = mkdtempSync(join(root, 'caso-'))
  const configured = await request.put('/api/providers', {
    headers, maxRedirects: 0,
    data: { ativo: 'openai-compat', provedores: { 'openai-compat': {
      nome: 'Produção 4001', baseUrl: provider, modelo: model, apiKey: 'fixture-local',
    } } },
  })
  expect(configured.ok()).toBe(true)
})

test.afterEach(async ({ page }, info) => {
  await page.screenshot({ path: info.outputPath('chat.png') }).catch(() => undefined)
})

async function pedir(page: Page, mensagem: string): Promise<void> {
  await openApp(page)
  await page.getByRole('button', { name: 'Nova sessão', exact: true }).first().click()
  await page.getByTestId('landing-contexto').click()
  const pasta = page.getByLabel('Buscar ou digitar caminho da pasta')
  await pasta.fill(workspace)
  await pasta.press('Enter')
  await expect(page.getByTestId('landing-contexto')).toHaveAttribute('aria-label', `Workspace atual: ${workspace}. Escolher chat ou pasta`)
  await page.getByTestId('landing-modelo-topo').click()
  await page.getByRole('menuitemradio', { name: /meu-pool-4001/ }).click()
  await page.getByRole('textbox', { name: 'Mensagem para a nova sessão' }).fill(mensagem)
  await page.getByRole('button', { name: 'Enviar mensagem', exact: true }).click()
}

function cartao(page: Page, ferramenta: string, alvo?: string): Locator {
  const cards = page.getByRole('group', { name: 'Ferramenta: ' + ferramenta, exact: true })
  return alvo ? cards.filter({ hasText: alvo }) : cards
}

function resultado(cards: Locator, status: string): Locator {
  return cards.filter({ has: cards.page().getByText(status, { exact: true }) })
}

async function concluir(cards: Locator, prazo = timeout): Promise<void> {
  const feito = resultado(cards, 'Feito').first()
  const permitir = cards.getByRole('button', { name: 'Permitir esta mexida', exact: true }).first()
  const respostaVazia = cards.page().getByText(/O serviço terminou sem texto ou ferramenta válidos/)
  await expect(feito.or(permitir).or(respostaVazia).first()).toBeVisible({ timeout: prazo })
  if (await respostaVazia.first().isVisible()) throw new Error('O provedor terminou sem texto ou ferramenta válidos.')
  if (await permitir.isVisible()) await permitir.click()
  await expect(feito).toBeVisible({ timeout })
}

test('T1: listar pasta', async ({ page }) => {
  writeFileSync(join(workspace, 'arquivo-de-listagem.txt'), 'fixture')
  await pedir(page, 'Use a ferramenta Listar pasta para listar a pasta atual (caminho "."). Diga o nome do arquivo encontrado.')
  await concluir(cartao(page, 'Listar pasta'))
  await expect(page.locator('.chat-message').last()).toContainText('arquivo-de-listagem.txt', { timeout })
})
test('T2: criar arquivo simples', async ({ page }) => {
  const nome = 'teste-simples.txt'
  const esperado = 'Olá do Agir em produção'
  await pedir(page, 'Use Criar arquivo agora. Crie o arquivo relativo teste-simples.txt e grave exatamente: Olá do Agir em produção')
  await concluir(cartao(page, 'Criar arquivo', nome))
  expect(readFileSync(join(workspace, nome), 'utf8').trim()).toBe(esperado)
})

test('T3: criar inventário estruturado e observar recuperação', async ({ page }, info) => {
  // O modelo pode precisar de várias iterações de leitura antes de gravar o JSON.
  test.setTimeout(300_000)
  const nome = 'inventario.json'
  const componentes = Array.from({ length: 8 }, (_, i) => ({ id: i + 1, nome: 'Componente ' + (i + 1) }))
  writeFileSync(join(workspace, 'componentes.txt'), componentes.map(item => item.id + ' | ' + item.nome).join('\n'))
  await pedir(page, 'Use Ler arquivo no caminho relativo `./componentes.txt`. Depois use Criar arquivo para gravar `inventario.json`. Converta todas as oito linhas para este formato JSON: {"componentes":[{"id":1,"nome":"Componente 1"}]}. As chaves são literalmente `componentes`, `id` e `nome`. O primeiro objeto é só um exemplo de formato. Escreva os oito objetos no arquivo e envie o JSON completo no campo `conteudo` da ferramenta.')
  const cards = cartao(page, 'Criar arquivo', nome)
  await concluir(cards, 260_000)
  const gravado = readFileSync(join(workspace, nome), 'utf8')
  await info.attach('inventario.json', { body: gravado, contentType: 'application/json' })
  expect(JSON.parse(gravado).componentes).toEqual(componentes)
  const recuperou = (await cards.allTextContents()).some(text => /faltou conte[uú]do/i.test(text))
  const observacao = recuperou ? 'Omissão observada e arquivo recuperado.' : 'Nenhuma omissão de conteúdo apareceu nos cartões.'
  await info.attach('observação da recuperação', { body: observacao, contentType: 'text/plain' })
})

test('T4: ler arquivo', async ({ page }) => {
  writeFileSync(join(workspace, 'para-ler.txt'), 'MARCADOR_REAL_DE_LEITURA')
  await pedir(page, 'Use Ler arquivo com o caminho relativo para-ler.txt e informe o texto exato encontrado.')
  await concluir(cartao(page, 'Ler arquivo', 'para-ler.txt'))
  await expect(page.locator('.chat-message').last()).toContainText('MARCADOR_REAL_DE_LEITURA', { timeout })
})

test('T5: escrever arquivo', async ({ page }) => {
  const nome = 'para-escrever.txt'
  writeFileSync(join(workspace, nome), 'Conteúdo original')
  await pedir(page, 'Leia o arquivo relativo para-escrever.txt e depois use Escrever arquivo para atualizar seu conteúdo completo para: Conteúdo atualizado pelo Agir')
  await concluir(cartao(page, 'Escrever arquivo', nome))
  expect(readFileSync(join(workspace, nome), 'utf8').trim()).toBe('Conteúdo atualizado pelo Agir')
})

test('T6: buscar arquivos', async ({ page }) => {
  writeFileSync(join(workspace, 'encontrar-a.txt'), 'a')
  writeFileSync(join(workspace, 'encontrar-b.txt'), 'b')
  await pedir(page, 'Use Buscar arquivos na pasta atual com o trecho de nome encontrar-, sem curingas. Informe os nomes dos dois resultados.')
  await concluir(cartao(page, 'Buscar arquivos'))
  const resposta = page.locator('.chat-message').last()
  await expect(resposta).toContainText('encontrar-a.txt', { timeout })
  await expect(resposta).toContainText('encontrar-b.txt', { timeout })
})

test('T7: executar comando inofensivo', async ({ page }) => {
  await pedir(page, 'Use Executar comando para executar somente: echo teste-comando. Aguarde a aprovação e informe a saída.')
  await concluir(cartao(page, 'Executar comando', 'echo teste-comando'))
  await expect(page.locator('.chat-message').last()).toContainText('teste-comando', { timeout })
})

test('T8: excluir arquivo descartável na lixeira', async ({ page }) => {
  const nome = 'para-excluir.txt'
  const destino = join(workspace, nome)
  writeFileSync(destino, 'fixture descartável')
  await pedir(page, 'Use Excluir (lixeira) para mover somente o arquivo relativo para-excluir.txt para a lixeira. Aguarde a aprovação.')
  await concluir(cartao(page, 'Excluir (lixeira)', nome))
  expect(existsSync(destino)).toBe(false)
})
