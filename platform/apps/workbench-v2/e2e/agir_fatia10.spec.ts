// FATIA 10 — prova E2E do AGIR (SPEC PARTE 2D §6 — os critérios de aceite).
//
// Condições de execução (fora do repo, como as fatias 08/09):
//   · Vite num perfil descartável atestado por HMAC (platform/scripts/e2e-isolado.sh,
//     que exporta AGENTE_WINDOW_DATA_DIR/AGENTE_WINDOW_E2E_TOKEN e PLAYWRIGHT_BASE_URL)
//     com provedores zerados/repassados por /api/providers — nunca toca o arquivo do dono;
//   · stub 4610 (uploads/stub_agir.cjs): provedor OpenAI-compatível
//     COM tool_calls nativos — argumentos FRAGMENTADOS para provar a
//     remontagem; 401 para chave ≠ nvapi-TESTE-agir-0001;
//   · território REAL: PASTA exclusiva por execução DENTRO do perfil descartável
//     (mkdtempSync) — as provas de disco são de verdade (o arquivo existe /
//     não existe) e o rmSync recursivo só opera no próprio território criado.
//
// REGRA DA CASA: todo teste tem pelo menos um `expect` (e2eAssertionContract).
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { randomBytes } from 'node:crypto'
import { expect, test, type APIRequestContext, type Page } from '@playwright/test'
import { resetApp, shot } from './helpers'
import { E2E_PROFILE_PATH, e2eProfileProof } from '../src/server/session-persistence/e2eProfile'

const STUB = 'http://127.0.0.1:4610/v1'
const CHAVE_BOA = 'nvapi-TESTE-agir-0001'
const MODELO = 'stub-agir-1'

// Perfil descartável ATESTÁVEL antes de qualquer escrita: sem as variáveis ou
// sem a prova HMAC, o fixture não cria nem apaga nada.
let PASTA = ''
let FORA = ''

function baseUrl(): URL {
  const raw = process.env.PLAYWRIGHT_BASE_URL
  if (!raw) throw new Error('PLAYWRIGHT_BASE_URL ausente: rode por platform/scripts/e2e-isolado.sh (perfil descartável atestado).')
  const url = new URL(raw)
  if (url.protocol !== 'http:' || !['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname) || !url.port || url.port === '5174') {
    throw new Error(`PLAYWRIGHT_BASE_URL recusada: ${raw}. Exige loopback com porta explícita diferente de 5174 (perfil descartável).`)
  }
  return url
}

function dadosDoPerfil(): string {
  const dir = process.env.AGENTE_WINDOW_DATA_DIR?.trim()
  if (!dir) throw new Error('AGENTE_WINDOW_DATA_DIR ausente: rode por platform/scripts/e2e-isolado.sh (perfil descartável atestado).')
  return dir
}
// Marcador único por teste: o título da sessão nasce do 1.º envio, então a
// linha da NOSSA sessão é achável com precisão — a lista pode ter sessões de
// outras pessoas/demonstração, e o teste nunca clica nelas nem as apaga.
const marcador = () => `AGIR-E2E-${Date.now()}-${Math.floor(Math.random() * 1e6)}`

interface ConfigProvedor {
  nome?: string
  baseUrl: string
  modelo: string
  apiKey?: string
}

async function salvar(request: APIRequestContext, ativo: string | null, provedores: Record<string, ConfigProvedor>): Promise<void> {
  const url = baseUrl()
  const resposta = await request.put('/api/providers', {
    data: { ativo, provedores },
    headers: {
      'Content-Type': 'application/json',
      'Origin': url.origin,
      'Sec-Fetch-Site': 'same-origin'
    }
  })
  expect(resposta.ok(), 'PUT /api/providers deve aceitar o estado de teste').toBe(true)
}

async function ligarStub(request: APIRequestContext): Promise<void> {
  await salvar(request, 'openai-compat', {
    'openai-compat': { nome: 'Stub Agir', baseUrl: STUB, modelo: MODELO, apiKey: CHAVE_BOA },
  })
}

/** Limpa SOMENTE as sessões deixadas por rodadas anteriores DESTA bateria
 * (marcador AGIR-E2E) — nunca toca nas sessões de outras pessoas. */
async function varrerMinhasSessoes(request: APIRequestContext): Promise<void> {
  const resposta = await request.get('/api/sessions')
  if (!resposta.ok()) return
  const corpo = (await resposta.json()) as { sessions?: Array<{ id: string; title?: string }> }
  for (const sessao of corpo.sessions ?? []) {
    if ((sessao.title ?? '').startsWith('AGIR-E2E-')) {
      await request.delete(`/api/sessions/${encodeURIComponent(sessao.id)}?force=true`)
    }
  }
}

const ultimaBolha = (page: Page) => page.locator('.chat-message').last()
const cartoes = (page: Page) => ultimaBolha(page).locator('.chat-tool-card')

async function enviar(page: Page, texto: string): Promise<void> {
  await page.getByRole('textbox', { name: 'Mensagem para o agente' }).fill(texto)
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
}

/** Sessão PRÓPRIA com território REAL — a jornada do dono pela UI: botão Nova
 * sessão → escolhe a pasta na landing (caminho manual validado) → 1.ª mensagem
 * com marcador único (batiza a linha da sessão). Zero API por baixo. */
async function prepararSessaoComPasta(page: Page, marca: string): Promise<void> {
  await resetApp(page)
  await page.getByRole('button', { name: 'Nova sessão' }).first().click()
  await page.getByTestId('landing-contexto').click()
  const seletor = page.getByLabel('Buscar ou digitar caminho da pasta')
  await seletor.fill(PASTA)
  await seletor.press('Enter')
  await expect(page.getByText(`Workspace selecionado: ${PASTA}`, { exact: true })).toBeVisible()
  await page.getByLabel('Mensagem para a nova sessão').fill(`${marca} primeira`)
  await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  await expect(page.getByRole('textbox', { name: 'Mensagem para o agente' })).toBeVisible()
  const linha = page.locator('.session-row', { hasText: marca })
  await expect(linha.first()).toBeVisible({ timeout: 8000 })
  await enviar(page, 'oi sem ferramenta')
  await expect(ultimaBolha(page)).toContainText('Resposta simples sem ferramenta.', { timeout: 8000 })
}

// Atesta o perfil ANTES de qualquer rmSync: o servidor precisa provar por HMAC
// que roda sobre o AGENTE_WINDOW_DATA_DIR descartável (mesma prova de helpers).
test.beforeAll(async ({ request }) => {
  const dir = dadosDoPerfil()
  baseUrl()
  const token = process.env.AGENTE_WINDOW_E2E_TOKEN
  if (!token) throw new Error('AGENTE_WINDOW_E2E_TOKEN ausente: o perfil não pode ser atestado; nada será criado ou apagado.')
  const challenge = randomBytes(16).toString('hex')
  const expected = await e2eProfileProof(token, dir, challenge)
  expect(expected, 'prova de perfil descartável disponível').toBeTruthy()
  const origem = baseUrl().origin
  const url = new URL(E2E_PROFILE_PATH, origem)
  url.searchParams.set('challenge', challenge)
  const headers = { Origin: origem, 'Sec-Fetch-Site': 'same-origin' }
  const prova = await (await request.get(url.href, { headers, maxRedirects: 0 })).json() as { proof?: string }
  expect(prova.proof, 'o servidor não comprovou o perfil descartável — nenhuma fixture será gravada').toBe(expected)
  // Território exclusivo desta execução, DENTRO do perfil comprovado.
  PASTA = mkdtempSync(join(dir, 'agir-e2e-ws-'))
  FORA = join(dir, `fora-do-territorio-${randomBytes(8).toString('hex')}.txt`)
  expect(existsSync(FORA)).toBe(false)
})

test.beforeEach(async ({ request }) => {
  rmSync(PASTA, { recursive: true, force: true })
  mkdirSync(PASTA, { recursive: true })
  await varrerMinhasSessoes(request)
  await ligarStub(request)
})

test.afterAll(() => {
  // Só o território desta execução — nunca o perfil inteiro (quem apaga o
  // perfil é o runner, ao sair).
  if (PASTA) rmSync(PASTA, { recursive: true, force: true })
})

test.describe('FATIA 10 — Agir (ferramentas + permissões)', () => {
  test('T1: conversa comum no fio do agir — idêntica à 09, rodapé com o modelo efetivo (§6.1)', async ({ page }) => {
    await prepararSessaoComPasta(page, marcador())
    await enviar(page, 'mais uma sem ferramenta')
    await expect(ultimaBolha(page)).toContainText('Resposta simples sem ferramenta.', { timeout: 8000 })
    await expect(ultimaBolha(page).locator('.chat-message-footer-details')).toContainText(MODELO)
    await expect(cartoes(page)).toHaveCount(0)
    await shot(page, 'f10_T1_conversa_comum')
  })

  test('T2 — o teste final do MVP: cartão aparece, NADA é escrito sem aprovar, e o disco é a régua (§6.2/3)', async ({ page }) => {
    await prepararSessaoComPasta(page, marcador())
    await enviar(page, 'CRIE_ARQUIVO ola.txt')
    const cartao = cartoes(page).first()
    await expect(cartao).toContainText('Criar arquivo', { timeout: 8000 })
    await expect(cartao).toContainText('ola.txt')
    await expect(cartao).toContainText('Esperando você permitir')
    await expect(cartao).toContainText('Conteúdo gravado pela FATIA 10') // prévia (Q3a)
    // ★ o critério de aceite do MVP: sem aprovação, NADA no disco:
    expect(existsSync(`${PASTA}/ola.txt`), 'nada pode ser escrito antes do Permitir').toBe(false)
    await page.getByRole('button', { name: 'Permitir esta mexida' }).click()
    await expect(cartao).toContainText('Feito', { timeout: 8000 })
    await expect(ultimaBolha(page)).toContainText('Rodada concluída', { timeout: 8000 })
    // o disco é a régua: conteúdo EXATO, escrito de fato:
    expect(readFileSync(`${PASTA}/ola.txt`, 'utf8')).toBe('Conteúdo gravado pela FATIA 10')
    await shot(page, 'f10_T2_aprovado_escrito')
  })

  test('T3: Negar devolve o "não" ao modelo e o arquivo nunca nasce (§6.4)', async ({ page }) => {
    await prepararSessaoComPasta(page, marcador())
    await enviar(page, 'NEGUE_ARQUIVO negado.txt')
    const cartao = cartoes(page).first()
    await expect(cartao).toContainText('Esperando você permitir', { timeout: 8000 })
    await page.getByRole('button', { name: 'Negar esta mexida' }).click()
    await expect(cartao).toContainText('Negado por você', { timeout: 8000 })
    await expect(cartao).toContainText('dono negou')
    await expect(ultimaBolha(page)).toContainText('Rodada concluída', { timeout: 8000 })
    expect(existsSync(`${PASTA}/negado.txt`), 'negado = arquivo não existe').toBe(false)
    await shot(page, 'f10_T3_negado')
  })

  test('T4: "Permitir na Sessão" — a 2.ª mexida no fluxo não pergunta; após F5, também não (§6.5/6 + Q2a)', async ({ page }) => {
    const marca = marcador()
    await prepararSessaoComPasta(page, marca)
    await enviar(page, 'SESSAO_ARQUIVO')
    // O fluxo pergunta SEQUENCIALMENTE: só a 1.ª mexida vira pergunta agora.
    const cartao1 = cartoes(page).first()
    await expect(cartao1).toContainText('Esperando você permitir', { timeout: 8000 })
    await page.getByRole('button', { name: 'Permitir nesta sessão' }).click()
    await expect(cartao1).toContainText('Feito', { timeout: 8000 })
    // A 2.ª mexida do MESMO fluxo herda a permissão da sessão — nem pergunta:
    const cartao2 = cartoes(page).nth(1)
    await expect(cartao2).toContainText('Feito', { timeout: 8000 })
    expect(await page.getByText('Esperando você permitir').count()).toBe(0)
    expect(readFileSync(`${PASTA}/s1.txt`, 'utf8')).toBe('primeiro da sessao')
    expect(readFileSync(`${PASTA}/s2.txt`, 'utf8')).toBe('segundo da sessao')
    await expect(ultimaBolha(page)).toContainText('Rodada concluída', { timeout: 8000 })
    const linha = page.locator('.session-row', { hasText: marca }).first()
    const sessaoId = await linha.getAttribute('data-session-id')
    expect(sessaoId).toBeTruthy()
    const origem = baseUrl().origin
    await expect.poll(async () => {
      const resposta = await page.request.get(new URL(`/api/sessions/${encodeURIComponent(sessaoId!)}`, origem).href, {
        headers: { Origin: origem, 'Sec-Fetch-Site': 'same-origin' },
      })
      if (!resposta.ok()) return false
      const { session } = await resposta.json() as {
        session?: { chats: Array<{ messages: Array<{ role: string; content: string }> }> }
      }
      return session?.chats.some(chat => chat.messages.some(
        mensagem => mensagem.role === 'assistant' && mensagem.content === 'Rodada concluída',
      )) ?? false
    }, { message: 'resposta concluída precisa estar gravada antes do F5' }).toBe(true)

    // F5: a permissão da sessão SOBREVIVE (Q2a) — nova mexida nem pergunta:
    await page.reload()
    await expect(page.locator('.agent-sessions-workbench')).toBeVisible()
    await page.locator('.session-row', { hasText: marca }).first().click()
    await enviar(page, 'CRIE_ARQUIVO ola.txt')
    const cartao = cartoes(page).filter({ hasText: 'ola.txt' })
    await expect(cartao).toContainText('Feito', { timeout: 8000 })
    await expect(page.getByText('Esperando você permitir')).toHaveCount(0)
    expect(readFileSync(`${PASTA}/ola.txt`, 'utf8')).toBe('Conteúdo gravado pela FATIA 10')
    await shot(page, 'f10_T4_sessao_pos_f5')
  })

  test('T5: criar em caminho externo explícito exige aprovação no modo Manual (D121)', async ({ page }) => {
    await prepararSessaoComPasta(page, marcador())
    await enviar(page, `FORA_DA_PASTA ${FORA}`)
    const cartao = cartoes(page).first()
    await expect(cartao).toContainText('Esperando você permitir', { timeout: 8000 })
    await expect(cartao).toContainText(FORA)
    expect(existsSync(FORA)).toBe(false)
    await page.getByRole('button', { name: 'Permitir esta mexida' }).click()
    await expect(cartao).toContainText('Feito', { timeout: 8000 })
    expect(readFileSync(FORA, 'utf8')).toBe('Sentinela de teste')
    await shot(page, 'f10_T5_territorio')
  })
})
