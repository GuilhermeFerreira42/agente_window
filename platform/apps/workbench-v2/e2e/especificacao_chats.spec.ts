// =============================================================================
// Especificação de Observação — Fluxos de Chat (Agentes Window)
// Base: VS Code 1.150.0 (referência principal)
// Candidato: Agente Window (checkout agente-window-entrada-chats-interface)
//
// Fluxos cobertos:
//   1. Criar dois chats na mesma sessão
//   2. Alternar entre lateral e guias
//   3. Fechar a última guia e reabrir o mesmo chat pela lateral
//   4. Verificar histórico, rascunho e persistência após F5
//   5. Modos de atividade: Compacto / Detalhado / Conversa
//
// Dados descartáveis: perfil tmp, provider falso, sessão sintética.
// =============================================================================
import { spawn, type ChildProcess } from 'node:child_process'
import { createHash, randomBytes, randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { shot } from './helpers'
import { E2E_PROFILE_PATH, e2eProfileProof } from '../src/server/session-persistence/e2eProfile'

const PORTA = 5240
const STUB_PORTA = 5241
const BASE = `http://127.0.0.1:${PORTA}`
const STUB = `http://127.0.0.1:${STUB_PORTA}/v1`
const headers = { Origin: BASE, 'Sec-Fetch-Site': 'same-origin', 'Content-Type': 'application/json' }

let app: ChildProcess | undefined
let stub: ChildProcess | undefined
let data: string
const token = createHash('sha256').update(randomUUID()).digest('hex')

async function atestarPerfil(page?: Page) {
  const challenge = randomBytes(16).toString('hex')
  const expected = await e2eProfileProof(token, data, challenge)
  const url = `${BASE}${E2E_PROFILE_PATH}?challenge=${challenge}`
  const prova: { proof?: string } = page
    ? await (await page.request.get(url, { headers, maxRedirects: 0 })).json()
    : await (await fetch(url, { headers, redirect: 'error' })).json()
  expect(expected).toBeTruthy()
  expect(prova.proof).toBe(expected)
}

test.setTimeout(180_000)

test.beforeAll(async () => {
  for (const porta of [PORTA, STUB_PORTA]) {
    await expect(fetch(`http://127.0.0.1:${porta}/`, { signal: AbortSignal.timeout(2000) })).rejects.toThrow()
  }
  data = mkdtempSync(join(tmpdir(), 'especificacao-chats-'))
  stub = spawn(process.execPath, [resolve('e2e/fixtures/provedorSseDoisChats.cjs'), String(STUB_PORTA)], { stdio: 'ignore' })
  await expect.poll(async () => { try { return (await fetch(`http://127.0.0.1:${STUB_PORTA}/healthz`)).status } catch { return 0 } }, { timeout: 15_000 }).toBe(200)
  app = spawn(process.execPath, [resolve('server.mjs')], {
    cwd: process.cwd(), stdio: 'ignore', env: {
      ...process.env, PORT: String(PORTA), HOST: '127.0.0.1', AGENTE_WINDOW_DATA_DIR: data, AGENTE_WINDOW_TEST_HOME: data,
      AGENTE_WINDOW_E2E_TOKEN: token, AGENTE_WINDOW_PROVIDERS_PATH: join(data, 'providers.json'),
      AGENTE_WINDOW_SETTINGS_PATH: join(data, 'settings.json'), AGENTE_WINDOW_PERSONALIZACOES_PATH: join(data, 'personalizacoes.json'),
      FS_TEST_ROOT: data, XDG_DATA_HOME: join(data, 'xdg'),
    },
  })
  await expect.poll(async () => { try { return (await fetch(`${BASE}/health`)).status } catch { return 0 } }, { timeout: 60_000 }).toBe(200)
  await atestarPerfil()
  const configurado = await fetch(`${BASE}/api/providers`, { method: 'PUT', headers, body: JSON.stringify({ ativo: 'openai-compat', provedores: {
    'openai-compat': { nome: 'Stub Local', baseUrl: STUB, modelo: 'stub-model', apiKey: 'nvapi-TESTE-valida-0001' },
  } }) })
  expect(configurado.ok, `PUT /api/providers deve escrever o estado válido: ${await configurado.text()}`).toBe(true)
})

test.afterAll(async () => {
  for (const proc of [app, stub]) {
    if (proc && proc.exitCode === null) { const terminou = once(proc, 'exit'); proc.kill('SIGKILL'); await terminou }
  }
  if (data) rmSync(data, { recursive: true, force: true })
})

test('Cria chat, troca a apresentação e reabre a última guia com histórico e rascunho', async ({ page }, info) => {
  await atestarPerfil(page)
  const sid = randomUUID()
  const session = {
    id: sid,
    title: 'Sessão Especificação',
    workspace: 'Chat',
    workspacePath: null,
    contexto: { tipo: 'chat' },
    section: 'today',
    status: 'completed',
    updated: 'agora',
    diffAdded: 0,
    diffRemoved: 0,
    branch: null,
    mainChatId: 'chat-alfa',
    chats: [
      { id: 'chat-alfa', title: 'Alfa', status: 'completed', messages: [{ id: 'm1', role: 'user', content: 'Mensagem Alfa inicial', time: '10:00' }] },
    ],
  }

  const criado = await fetch(`${BASE}/api/sessions`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ session, contexto: { tipo: 'chat' }, creationId: randomUUID() }),
  })
  expect(criado.status, await criado.text()).toBe(201)
  const outraSessao = await fetch(`${BASE}/api/sessions`, {
    method: 'POST', headers,
    body: JSON.stringify({
      session: {
        ...session, id: randomUUID(), title: 'Outra sessão de teste',
        mainChatId: 'chat-filtro', chats: [{ id: 'chat-filtro', title: 'Outro chat', status: 'completed', messages: [] }],
      },
      contexto: { tipo: 'chat' }, creationId: randomUUID(),
    }),
  })
  expect(outraSessao.status, await outraSessao.text()).toBe(201)
  await page.goto(BASE)

  const row = page.locator('.session-row').filter({ hasText: 'Sessão Especificação' })
  const guiaAlfa = page.getByRole('tab', { name: 'Alfa', exact: true })
  const guiaDois = page.getByRole('tab', { name: 'Chat 2', exact: true })
  const historico = page.getByText('Mensagem Alfa inicial', { exact: true })
  const compositor = page.getByRole('textbox', { name: 'Mensagem para o agente' })
  const maisAcoes = page.getByRole('button', { name: 'Mais ações do chat' })

  await row.click()
  const outraLinha = page.getByRole('button', { name: 'Sessão Outra sessão de teste', exact: true })
  await expect(outraLinha).toBeVisible()
  const buscaLateral = page.getByRole('button', { name: 'Buscar sessões' })
  await buscaLateral.click()
  const filtroLateral = page.getByRole('textbox', { name: 'Filtrar sessões' })
  await expect(filtroLateral).toBeFocused()
  await filtroLateral.fill('sem sessão correspondente')
  await expect(outraLinha).toBeHidden()
  await expect(row).toBeVisible()
  await filtroLateral.press('Escape')
  await expect(buscaLateral).toBeFocused()
  await expect(outraLinha).toBeVisible()

  await expect(historico).toBeVisible()
  await expect(page.getByRole('tablist', { name: 'Chats desta sessão' })).toHaveCount(0)
  await row.hover()
  const novoChat = row.getByRole('button', { name: 'Novo chat', exact: true })
  await expect(novoChat).toBeVisible()
  await novoChat.focus()
  await expect(novoChat).toBeFocused()
  await novoChat.press('Enter')
  await expect(guiaDois).toHaveAttribute('aria-selected', 'true')
  await expect(historico).toBeHidden()
  await expect(row.locator('..').locator('.nested-chat-row').filter({ hasText: 'Chat 2' })).toBeVisible()
  const chat = page.getByRole('region', { name: 'Chat da sessão' })
  const painel = await chat.boundingBox()
  const composerNovo = await compositor.boundingBox()
  if (!painel || !composerNovo) throw new Error('Painel e compositor precisam estar visíveis')
  expect(composerNovo.y).toBeGreaterThan(painel.y + painel.height * 0.3)
  expect(composerNovo.y).toBeLessThan(painel.y + painel.height * 0.65)
  await shot(page, 'especificacao_novo_chat_lateral')
  const faixaDeGuias = page.getByRole('tablist', { name: 'Chats desta sessão' })
  const capturarFaixa = async (estado: string) => {
    const medidas = await faixaDeGuias.boundingBox()
    expect(medidas).not.toBeNull()
    const estilo = await faixaDeGuias.evaluate(elemento => {
      const regras = getComputedStyle(elemento)
      return {
        fontSize: regras.fontSize,
        fontFamily: regras.fontFamily,
        padding: regras.padding,
        gap: regras.gap,
        borderBottomWidth: regras.borderBottomWidth,
      }
    })
    mkdirSync(info.outputPath(estado), { recursive: true })
    writeFileSync(info.outputPath(estado, 'medidas.json'), JSON.stringify({ ...medidas, estilo }))
    await chat.screenshot({ path: info.outputPath(estado, 'tela.png'), animations: 'disabled', caret: 'hide' })
  }
  await capturarFaixa('faixa-base')
  const deslocamento = await page.addStyleTag({ content: '.chat-group-tabs { transform: translateY(2px); }' })
  try {
    await capturarFaixa('faixa-controle-2px')
  } finally {
    await deslocamento.evaluate(elemento => elemento.remove())
  }
  await guiaDois.focus()
  await page.keyboard.press('Home')
  await expect(guiaAlfa).toBeFocused()
  // N06 (2ª auditoria): a seleção acompanha o foco ao navegar por setas/Home/End
  await expect(guiaAlfa).toHaveAttribute('aria-selected', 'true')
  await expect(guiaDois).toHaveAttribute('aria-selected', 'false')
  await page.keyboard.press('Enter')
  await expect(guiaAlfa).toHaveAttribute('aria-selected', 'true')
  await page.keyboard.press('ArrowRight')
  await expect(guiaDois).toBeFocused()
  await expect(guiaDois).toHaveAttribute('aria-selected', 'true')
  await page.keyboard.press('End')
  await expect(guiaDois).toBeFocused()
  await expect(historico).toBeVisible()
  await compositor.fill('Rascunho Alfa')

  await maisAcoes.click()
  await page.getByRole('menuitemradio', { name: 'Único', exact: true }).click()
  await expect(page.getByRole('tablist', { name: 'Chats desta sessão' })).toBeHidden()
  await expect(historico).toBeVisible()
  await maisAcoes.click()
  await page.getByRole('menuitemradio', { name: 'Múltiplos', exact: true }).click()
  await expect(guiaAlfa).toHaveAttribute('aria-selected', 'true')

  await page.getByRole('button', { name: 'Fechar chat Chat 2', exact: true }).click()
  await page.getByRole('button', { name: 'Fechar chat Alfa', exact: true }).click()
  await expect(chat).toBeEmpty()
  await expect(row.getByRole('button', { name: 'Novo chat', exact: true })).toBeVisible()

  // L02: o chat principal é a própria sessão — não se repete na árvore;
  // a sessão só tem guia quando há paralelos. Reabrir o principal é clicar na linha.
  const expandir = row.getByRole('button', { name: 'Expandir chats' })
  if (await expandir.isVisible()) await expandir.click()
  await row.click()
  await expect(guiaAlfa).toHaveAttribute('aria-selected', 'true')
  await expect(historico).toBeVisible()
  await expect(compositor).toHaveValue('Rascunho Alfa')

  await expect.poll(async () => {
    const resposta = await page.request.get(`${BASE}/api/sessions/${sid}`, { headers })
    if (!resposta.ok()) return false
    const { session: salva } = await resposta.json() as {
      session?: { chats?: { id: string; title: string }[]; closedChatIds?: string[] }
    }
    const segundoChat = salva?.chats?.find((chat) => chat.title === 'Chat 2')
    return Boolean(segundoChat && salva?.closedChatIds?.includes(segundoChat.id)
      && !salva.closedChatIds.includes('chat-alfa'))
  }).toBe(true)
  await page.reload()
  await row.click()
  await expect(guiaAlfa).toHaveAttribute('aria-selected', 'true')
  await expect(historico).toBeVisible()
  await expect(compositor).toHaveValue('Rascunho Alfa')
  await expect(page.getByText('Conversa não salva: Sessão Especificação')).toBeHidden()
  const faixa = await guiaAlfa.boundingBox()
  const cabecalho = await page.locator('.chat-pane-header').boundingBox()
  if (!faixa || !cabecalho) throw new Error('Cabeçalho e guia precisam estar visíveis')
  expect(Math.abs(faixa.x - cabecalho.x)).toBeLessThanOrEqual(1)
  expect(cabecalho.width).toBeGreaterThanOrEqual(painel.width - 2)
  await maisAcoes.click()
  const menuAcoes = page.getByRole('menu', { name: 'Mais ações do chat' })
  await expect(menuAcoes).toHaveCSS('position', 'absolute')
  await expect(menuAcoes.getByRole('menuitem', { name: 'Fechar chat' })).toBeVisible()
  await expect(menuAcoes.getByRole('menuitem', { name: 'Abrir navegador' })).toBeVisible()
  await expect(menuAcoes.getByRole('menuitem', { name: 'Fechar chat' })).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(menuAcoes.getByRole('menuitem', { name: 'Abrir navegador' })).toBeFocused()
  await page.keyboard.press('ArrowUp')
  await expect(menuAcoes.getByRole('menuitem', { name: 'Fechar chat' })).toBeFocused()
  await page.keyboard.press('End')
  await expect(menuAcoes.getByRole('menuitemradio', { name: 'Conversa' })).toBeFocused()
  await expect(menuAcoes.getByRole('menuitemradio', { name: 'Conversa' })).toHaveAttribute('aria-checked', 'true')
  await page.keyboard.press('Home')
  await expect(menuAcoes.getByRole('menuitem', { name: 'Fechar chat' })).toBeFocused()
  const menuBox = await menuAcoes.boundingBox()
  const gatilho = await maisAcoes.boundingBox()
  if (!menuBox || !gatilho) throw new Error('Menu de ações precisa estar visível')
  expect(menuBox.y).toBeGreaterThanOrEqual(gatilho.y + gatilho.height)
  await shot(page, 'especificacao_cabecalho_acoes')
  await page.keyboard.press('Escape')
  await expect(menuAcoes).toBeHidden()
  await expect(maisAcoes).toBeFocused()
  await maisAcoes.click()
  await compositor.click()
  await expect(menuAcoes).toBeHidden()
  await expect(compositor).toBeFocused()
  await shot(page, 'especificacao_apos_f5')

  const seletor = page.locator('button[title="Selecionar modelo"]')
  await seletor.click()
  const menuModelo = page.getByRole('menu', { name: 'Selecionar modelo' })
  const buscaModelo = menuModelo.getByRole('searchbox', { name: 'Buscar modelos' })
  await expect(buscaModelo).toBeFocused()
  const botao = await seletor.boundingBox()
  const popup = await menuModelo.boundingBox()
  const viewport = page.viewportSize()
  if (!botao || !popup || !viewport) throw new Error('Seletor de modelo fora do viewport')
  expect(popup.x).toBeGreaterThanOrEqual(0)
  expect(popup.x + popup.width).toBeLessThanOrEqual(viewport.width)
  expect(popup.y + popup.height).toBeLessThanOrEqual(botao.y)
  await shot(page, 'especificacao_seletor_modelo')
  await buscaModelo.press('Escape')
  await expect(menuModelo).toBeHidden()
  await expect(seletor).toBeFocused()
})

test('Especificação: modos de atividade Compacto/Detalhado/Conversa', async ({ page }) => {
  await atestarPerfil(page)

  const sid = randomUUID()
  const session = {
    id: sid,
    title: 'Sessão Atividade',
    workspace: 'Chat',
    workspacePath: null,
    contexto: { tipo: 'chat' },
    section: 'today',
    status: 'completed',
    updated: 'agora',
    diffAdded: 0,
    diffRemoved: 0,
    branch: null,
    mainChatId: 'chat-atividade',
    chats: [{
      id: 'chat-atividade', title: 'Atividade', status: 'completed', messages: [
        { id: 'm1', role: 'user', content: 'Mensagem de teste atividade', time: '10:00' },
        {
          id: 'm2', role: 'assistant', content: 'Comandos concluídos.', time: '10:01',
          ferramentas: [
            { id: 'f1', ferramenta: 'executar', alvo: 'echo ALFA', status: 'ok', ordem: 1 },
            { id: 'f2', ferramenta: 'executar', alvo: 'echo BETA', status: 'ok', ordem: 2 },
            { id: 'f3', ferramenta: 'executar', alvo: 'echo GAMMA', status: 'aguardando', ordem: 3 },
            { id: 'f4', ferramenta: 'listar', alvo: '.', status: 'ok', ordem: 4, resumo: '51 itens.' },
          ],
        },
      ],
    }],
  }

  const criado = await fetch(`${BASE}/api/sessions`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ session, contexto: { tipo: 'chat' }, creationId: randomUUID() }),
  })
  expect(criado.status, await criado.text()).toBe(201)

  await page.goto(BASE)
  await page.waitForSelector('.agent-sessions-workbench', { state: 'visible', timeout: 60_000 })

  const row = page.locator('.session-row', { hasText: 'Sessão Atividade' })
  await expect(row).toBeVisible({ timeout: 10_000 })
  await row.click()

  const expandir = row.getByRole('button', { name: 'Expandir chats' })
  if (await expandir.count()) await expandir.click()

  await expect(page.locator('.nested-chat-row', { hasText: 'Atividade' })).toBeVisible()
  await page.locator('.nested-chat-row', { hasText: 'Atividade' }).click()
  await expect(page.getByRole('textbox', { name: 'Mensagem para o agente' })).toBeVisible({ timeout: 10_000 })
  await expect(page.getByText('Mensagem de teste atividade', { exact: true })).toBeVisible()
  const resumo = page.locator('summary').filter({ hasText: /^Executou 2 comandos$/ })
  const comandos = page.getByRole('group', { name: 'Ferramenta: Executar comando', exact: true })
    .filter({ hasText: 'Feito' })
  const aprovacaoExpirada = page.getByText('Aprovação expirada ou não confirmada; confira a execução')
  const resumoPasta = page.locator('summary').filter({ hasText: /^Concluiu 1 etapa$/ })
  const listaPasta = page.getByRole('group', { name: 'Ferramenta: Listar pasta', exact: true })
  // Dados persistidos usam a projeção do servidor, que remove a saída temporária.
  const resumoPersistido = 'Conteúdo disponível somente durante a execução.'

  // Abrir menu Mais Ações e selecionar modos
  const maisAcoes = page.locator('.toolbar-button[title="Mais ações do chat"]')
  await expect(maisAcoes).toBeVisible()
  await maisAcoes.click()

  const menu = page.locator('.chat-mais-acoes-menu')
  await expect(menu).toBeVisible()

  // Testar Modo Compacto
  await page.locator('.chat-mais-acoes-item', { hasText: 'Compacto' }).click()
  await expect(page.locator('[data-modo-atividade="compacto"]')).toBeVisible()
  await expect(resumo).toBeVisible()
  await expect(comandos).toHaveCount(0)
  await expect(aprovacaoExpirada).toBeVisible()
  await expect(listaPasta).toBeHidden()
  await resumo.focus()
  await page.keyboard.press('Enter')
  await expect(comandos).toHaveCount(2)
  await expect(comandos.first()).toBeVisible()
  await expect(comandos.last()).toBeVisible()
  await resumoPasta.focus()
  await page.keyboard.press('Space')
  await expect(listaPasta.getByText(resumoPersistido)).toBeVisible()
  await page.keyboard.press('Space')
  await expect(listaPasta).toBeHidden()
  await expect(resumoPasta).toBeFocused()
  await shot(page, 'especificacao_comandos_expandidos')

  // Testar Modo Detalhado
  await maisAcoes.click()
  await expect(page.locator('.chat-mais-acoes-menu')).toBeVisible()
  await page.locator('.chat-mais-acoes-item', { hasText: 'Detalhado' }).click()
  await expect(page.locator('[data-modo-atividade="detalhado"]')).toBeVisible()
  await expect(resumo).toHaveCount(0)
  await expect(comandos).toHaveCount(2)
  await expect(comandos.first()).toBeVisible()
  await expect(comandos.last()).toBeVisible()
  await expect(listaPasta.getByText(resumoPersistido)).toBeVisible()

  // Testar Modo Conversa
  await maisAcoes.click()
  await expect(page.locator('.chat-mais-acoes-menu')).toBeVisible()
  await page.locator('.chat-mais-acoes-item', { hasText: 'Conversa' }).click()
  await expect(page.locator('[data-modo-atividade="conversa"]')).toBeVisible()
  await expect(resumo).toBeVisible()
  await expect(comandos).toHaveCount(0)
  await expect(aprovacaoExpirada).toBeVisible()

  const conversa = page.locator('[data-modo-atividade="conversa"]')
  const pedido = await conversa.locator('.is-request').boundingBox()
  const balao = await conversa.locator('.is-request .chat-message-body').boundingBox()
  if (!pedido || !balao) throw new Error('Mensagem do usuário não está visível')
  expect(balao.width).toBeLessThan(pedido.width)
  expect(balao.x).toBeGreaterThan(pedido.x + pedido.width / 2)
  await expect(conversa.locator('.is-response .chat-message-body')).toHaveCSS('border-top-width', '0px')
  await shot(page, 'especificacao_modos_atividade')
  await resumo.click()
  await expect(comandos).toHaveCount(2)
  await shot(page, 'especificacao_conversa_expandida')
  const cartaoPendente = aprovacaoExpirada.locator('xpath=ancestor::div[contains(@class,"chat-tool-card")][1]')
  const fundoEscuro = await cartaoPendente.evaluate(elemento => getComputedStyle(elemento).backgroundColor)
  await page.getByRole('button', { name: 'Mudar para tema claro' }).click()
  await expect(page.locator('html')).toHaveClass(/theme-light/)
  await expect(cartaoPendente).not.toHaveCSS('background-color', fundoEscuro)
  await expect(aprovacaoExpirada).toBeVisible()
  await shot(page, 'especificacao_atividade_tema_claro')
})

test('Histórico longo mostra a pergunta do trecho e permite ir ao fim', async ({ page }) => {
  await atestarPerfil(page)
  const sid = randomUUID()
  const mensagens = [1, 2, 3].flatMap(n => [
    { id: `pergunta-${n}`, role: 'user', content: `Pergunta de teste ${n}`, time: '10:00' },
    { id: `resposta-${n}`, role: 'assistant', content: Array.from({ length: 25 }, (_, i) => `Parágrafo ${i + 1} da resposta ${n}.`).join('\n\n'), time: '10:01' },
  ])
  const session = {
    id: sid,
    title: 'Sessão de navegação',
    workspace: 'Chat',
    workspacePath: null,
    contexto: { tipo: 'chat' },
    section: 'today',
    status: 'completed',
    updated: 'agora',
    diffAdded: 0,
    diffRemoved: 0,
    branch: null,
    mainChatId: 'chat-navegacao',
    chats: [{ id: 'chat-navegacao', title: 'Navegação', status: 'completed', messages: mensagens }],
  }
  const criado = await fetch(`${BASE}/api/sessions`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ session, contexto: { tipo: 'chat' }, creationId: randomUUID() }),
  })
  expect(criado.status, await criado.text()).toBe(201)
  await page.goto(BASE)
  await page.locator('.session-row').filter({ hasText: session.title }).click()

  const marcadores = page.getByRole('navigation', { name: 'Perguntas da conversa' })
  // P01: o ponto abre o painel; a linha do painel salta e foca a pergunta.
  await marcadores.getByRole('button', { name: 'Ir à pergunta 1 de 3' }).click()
  const painelPerguntas = page.getByRole('dialog', { name: 'Perguntas desta conversa' })
  await expect(painelPerguntas).toBeVisible()
  await painelPerguntas.getByRole('button', { name: /Pergunta 1 de 3/ }).click()
  await expect(page.locator('[data-message-id="pergunta-1"]')).toBeFocused()
  const lista = page.locator('.chat-messages')
  await lista.evaluate((el) => { el.scrollTop = 200 })
  const previa = page.locator('.chat-history-preview')
  await expect(previa).toContainText('Pergunta de teste 1')
  await expect(marcadores.getByRole('button', { name: 'Ir à pergunta 1 de 3' })).toHaveAttribute('aria-current', 'step')
  const irAoFim = page.getByRole('button', { name: 'Ir para o fim da conversa' })
  await expect(irAoFim).toBeVisible()
  await shot(page, 'especificacao_navegacao_historico')
  await irAoFim.click()
  await expect(irAoFim).toBeHidden()
  await expect.poll(() => lista.evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight)).toBeLessThanOrEqual(1)
})
