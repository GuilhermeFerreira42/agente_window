# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: c1_correcoes.spec.ts >> C-1 — correções integradas (servidor real + navegador + backend controlado) >> B3+F4 — Pasta preservada: envio completo, Explorer com /fs/workspace da raiz real e terminal com cwd real
- Location: e2e\c1_correcoes.spec.ts:339:3

# Error details

```
Error: expect(received).toBeGreaterThanOrEqual(expected)

Expected: >= 1
Received:    0
```

# Test source

```ts
  265 |     const cascade = (lista.sessions as Array<{ id: string; title: string; persistenceRevision?: number }>).find((sessao) => sessao.id === 'c1-cascade')
  266 |     expect(cascade, 'c1-cascade deve estar na lista antes da exclusão').toBeDefined()
  267 |     const detalhe = await (await page.request.get(`${BASE}/api/sessions/c1-cascade`, { headers: headersApi })).json() as {
  268 |       ack?: { revision?: number }; session?: { persistenceRevision?: number }
  269 |     }
  270 |     // Registro legado sem receipt de mutação gravado → revisão armazenada 0.
  271 |     const revisao = detalhe.ack?.revision ?? detalhe.session?.persistenceRevision ?? cascade?.persistenceRevision ?? 0
  272 |     expect(typeof revisao).toBe('number')
  273 |     const del = await page.request.delete(`${BASE}/api/sessions/c1-cascade?force=true`, {
  274 |       headers: { ...headersApi, 'Content-Type': 'application/json' },
  275 |       data: { deletionId: randomUUID(), expectedRevision: revisao },
  276 |     })
  277 |     expect([200, 201, 204], `DELETE status ${del.status()} corpo: ${(await del.text()).slice(0, 300)}`).toContain(del.status())
  278 |     const bancoDepois = abrirBanco()
  279 |     try {
  280 |       bancoDepois.pragma('foreign_keys = ON')
  281 |       expect(bancoDepois.prepare('PRAGMA foreign_key_check').all()).toEqual([])
  282 |       expect(bancoDepois.prepare('SELECT COUNT(*) AS n FROM sessions WHERE id=?').get('c1-cascade')).toEqual({ n: 0 })
  283 |       expect(bancoDepois.prepare('SELECT COUNT(*) AS n FROM session_checkpoints WHERE session_id=?').get('c1-cascade')).toEqual({ n: 0 })
  284 |       expect(bancoDepois.prepare('SELECT COUNT(*) AS n FROM session_tool_grants WHERE session_id=?').get('c1-keep')).toEqual({ n: 1 })
  285 |     } finally { bancoDepois.close() }
  286 |   })
  287 | 
  288 |   test('B2+B3+F4 — 1º envio em Chat: completa no modelo sem 409, sem permission/instruction, sem /fs nem /git e terminal sem raiz', async ({ page }) => {
  289 |     const coletor = await coletar(page)
  290 |     await configurarProvedor(page, (provedor!.address() as { port: number }).port)
  291 |     await resetApp(page)
  292 | 
  293 |     // Landing padrão = Chat (chip "Chat sem pasta"), sem seletor de pasta.
  294 |     await page.getByRole('button', { name: 'Nova sessão' }).first().click()
  295 |     await expect(page.getByTestId('landing-chat-chip')).toBeVisible()
  296 |     const envio = `${marca} Chat primeira mensagem`
  297 |     const marcas = coletor.marcar()
  298 |     await page.getByLabel('Mensagem para a nova sessão').fill(envio)
  299 |     await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  300 | 
  301 |     // ★ O fluxo do modelo COMPLETA — sem o 409 de permissão/instrução que
  302 |     //   existia antes da correção (a rota real está no ar; o409 viria dela).
  303 |     await expect(ultimaBolha(page)).toContainText('Resposta C-1 em Chat.', { timeout: 20_000 })
  304 |     // A fixture local FOI CHAMADA — o backend controlado recebeu o request do
  305 |     // servidor real (prova de que o run saiu do servidor até o modelo).
  306 |     expect(chamadasProvedor).toBeGreaterThanOrEqual(1)
  307 | 
  308 |     const depois = coletor.requisicoes.slice(marcas)
  309 |     const urls = depois.map((r) => r.url)
  310 |     // Ausência de chamadas de permissão/instrução de pasta no envio em Chat.
  311 |     expect(urls.filter((u) => u.startsWith('/api/agir/permission'))).toEqual([])
  312 |     expect(urls.filter((u) => u.startsWith('/api/agir/instruction'))).toEqual([])
  313 |     // O modo registrado é o efetivo `ask`.
  314 |     const envioAgir = depois.find((r) => r.url === '/api/agir' && r.metodo === 'POST')
  315 |     expect(envioAgir, 'o run /api/agir precisa ter sido chamado').toBeDefined()
  316 |     expect(JSON.parse(envioAgir!.corpo!)).toMatchObject({ mode: 'ask' })
  317 |     // Nenhum 409 em toda a jornada.
  318 |     expect(coletor.naoDuzentos.filter((r) => r.status === 409)).toEqual([])
  319 | 
  320 |     // Explorer em Chat: sem descoberta de raiz, sem leitura de arquivos, sem Git.
  321 |     expect(coletor.urlsDepois(marcas, (u) => u.startsWith('/fs/'))).toEqual([])
  322 |     expect(coletor.urlsDepois(marcas, (u) => u.includes('/git/'))).toEqual([])
  323 |     // Estado vazio do Explorer (view padrão) e SEM botão "Abrir pasta" em sessão.
  324 |     await expect(page.getByText('Nenhuma pasta aberta.')).toBeVisible()
  325 |     await expect(page.getByRole('button', { name: 'Abrir pasta' })).toHaveCount(0)
  326 | 
  327 |     // F4 — terminal em Chat: painel indisponível e NENHUM open de PTY
  328 |     // (sem shell implícito na raiz global).
  329 |     await page.getByRole('button', { name: 'Alternar terminal' }).click()
  330 |     const painel = page.locator('.terminal-panel')
  331 |     await expect(painel).toBeVisible()
  332 |     await expect(painel).toHaveAttribute('data-pty-status', 'sem-workspace')
  333 |     await expect(painel).toContainText('Terminal indisponível nesta sessão')
  334 |     await page.waitForTimeout(1500)
  335 |     expect(coletor.quadrosPty.filter((q) => q.includes('"type":"open"'))).toEqual([])
  336 |     await shot(page, 'c1_chat_sem_raiz')
  337 |   })
  338 | 
  339 |   test('B3+F4 — Pasta preservada: envio completo, Explorer com /fs/workspace da raiz real e terminal com cwd real', async ({ page }) => {
  340 |     const coletor = await coletar(page)
  341 |     await configurarProvedor(page, (provedor!.address() as { port: number }).port)
  342 |     await resetApp(page)
  343 | 
  344 |     // Jornada Pasta na landing: modalidade Pasta → caminho manual validado.
  345 |     await page.getByRole('button', { name: 'Nova sessão' }).first().click()
  346 |     await page.getByTestId('contexto-workspace').click()
  347 |     await page.getByRole('button', { name: 'Digitar caminho' }).click()
  348 |     await page.getByLabel('Caminho manual do workspace').fill(PASTA)
  349 |     await page.getByLabel('Caminho manual do workspace').press('Enter')
  350 |     // Pasta escolhida (pendência da landing): a landing segue visível com o
  351 |     // caminho validado no cabeçalho — o 1º envio cria a sessão workspace.
  352 |     await expect(page.getByRole('button', { name: 'Workspace atual' })).toBeVisible({ timeout: 15_000 })
  353 | 
  354 |     const marcas = coletor.marcar()
  355 |     await page.getByLabel('Mensagem para a nova sessão').fill(`${marca} Pasta primeira mensagem`)
  356 |     await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  357 |     await expect(ultimaBolha(page)).toContainText('Resposta C-1 em Pasta.', { timeout: 20_000 })
  358 | 
  359 |     // Em Pasta a preparação de permissão acontece (simetria: o chamado que
  360 |     // NÃO existe em Chat existe aqui).
  361 |     expect(coletor.urlsDepois(marcas, (u) => u.startsWith('/api/agir/permission')).length).toBeGreaterThanOrEqual(1)
  362 | 
  363 |     // Explorer ligado com a raiz REAL da sessão.
  364 |     const chamadasWorkspace = coletor.requisicoes.filter((r) => r.url.startsWith('/fs/workspace') && norm(r.corpo ?? '').includes(norm(PASTA)))
> 365 |     expect(chamadasWorkspace.length).toBeGreaterThanOrEqual(1)
      |                                      ^ Error: expect(received).toBeGreaterThanOrEqual(expected)
  366 |     await expect(page.getByText('Nenhuma pasta aberta.')).toHaveCount(0, { timeout: 15_000 })
  367 |     await shot(page, 'c1_pasta_explorer')
  368 | 
  369 |     // Terminal em Pasta: instância nasce e o `open` sai com cwd da raiz real.
  370 |     await page.getByRole('button', { name: 'Alternar terminal' }).click()
  371 |     await expect(page.locator('.terminal-panel')).toBeVisible()
  372 |     await expect.poll(() => coletor.quadrosPty.some((q) => q.includes('"type":"open"') && norm(q).includes(norm(PASTA))), { timeout: 15_000 })
  373 |       .toBe(true)
  374 |     await shot(page, 'c1_pasta_terminal')
  375 |   })
  376 | 
  377 |   test('rodada2 — envio durante a validação da pasta: bloqueio visível com texto mantido e conclusão após liberar', async ({ page }) => {
  378 |     // Ressalva do reteste 16/11 ("tentativa de envio antecipado em Pasta"):
  379 |     // causa isolada no cliente (limpeza sem handshake + guarda em silêncio).
  380 |     // Cenário DETERMINÍSTICO: o teste segura a resposta REAL da validação e
  381 |     // envia durante a espera — sem qualquer espera arbitrária.
  382 |     const coletor = await coletar(page)
  383 |     await configurarProvedor(page, (provedor!.address() as { port: number }).port)
  384 |     await resetApp(page)
  385 | 
  386 |     let liberarValidacao = (): void => {}
  387 |     const validacaoLiberada = new Promise<void>((liberar) => { liberarValidacao = liberar })
  388 |     await page.route('**/api/workspaces/validate', async (rota) => {
  389 |       await validacaoLiberada
  390 |       await rota.continue()
  391 |     })
  392 | 
  393 |     await page.getByRole('button', { name: 'Nova sessão' }).first().click()
  394 |     await page.getByTestId('contexto-workspace').click()
  395 |     await page.getByRole('button', { name: 'Digitar caminho' }).click()
  396 |     await page.getByLabel('Caminho manual do workspace').fill(PASTA)
  397 |     await page.getByLabel('Caminho manual do workspace').press('Enter')
  398 | 
  399 |     // Validação em voo (segurada pelo gate) → envia ENQUANTO carrega.
  400 |     const rascunho = `${marca} Pasta durante validacao`
  401 |     await page.getByLabel('Mensagem para a nova sessão').fill(rascunho)
  402 |     await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  403 | 
  404 |     // ★ Garantia: bloqueio VISÍVEL e texto MANTIDO.
  405 |     await expect(page.getByText(/ainda está sendo validada/)).toBeVisible({ timeout: 10_000 })
  406 |     await expect(page.getByLabel('Mensagem para a nova sessão')).toHaveValue(rascunho)
  407 |     // Nada criado durante o bloqueio (o sintoma relatado: sem /api/worktrees).
  408 |     expect(coletor.requisicoes.filter((r) => r.url.includes('/api/worktrees'))).toEqual([])
  409 | 
  410 |     // Libera a validação → workspace selecionado → reenvio ACEITO E CONCLUÍDO.
  411 |     liberarValidacao()
  412 |     await expect(page.getByText(/Workspace selecionado/)).toBeVisible({ timeout: 15_000 })
  413 |     const antes = coletor.marcar()
  414 |     await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  415 |     await expect(ultimaBolha(page)).toContainText('Resposta C-1 em Pasta.', { timeout: 20_000 })
  416 |     expect(coletor.urlsDepois(antes, (u) => u.includes('/api/worktrees')).length).toBeGreaterThanOrEqual(1)
  417 |     await shot(page, 'c1_rodada2_envio_durante_validacao')
  418 |   })
  419 | 
  420 |   test('B1 — reinicialização: dados migrados persistem e a modalidade é imutável (409 session_context_immutable)', async ({ page }) => {
  421 |     // Reinício REAL do servidor no mesmo perfil descartável.
  422 |     await page.goto('about:blank')
  423 |     await pararServidor()
  424 |     await iniciarServidor()
  425 | 
  426 |     const lista = await (await page.request.get(`${BASE}/api/sessions`, { headers: headersApi })).json() as {
  427 |       sessions: Array<{ id: string; title: string; workspacePath: string | null; persistenceRevision?: number; contexto?: { tipo: string }; chats: unknown[] }>
  428 |     }
  429 |     const titulos = lista.sessions.map((s) => s.title)
  430 |     expect(titulos).toContain('Preservada C1')
  431 |     expect(titulos.some((t) => t.startsWith(marca))).toBe(true)
  432 | 
  433 |     // Imutabilidade: tentativa de converter a sessão Chat em workspace → 409.
  434 |     const chat = lista.sessions.find((s) => (s.title ?? '').includes('Chat primeira')) ?? lista.sessions.find((s) => (s.title ?? '').startsWith(marca))
  435 |     expect(chat, 'a sessão Chat criada no teste B2 deve existir após o reinício').toBeDefined()
  436 |     const detalhe = await page.request.get(`${BASE}/api/sessions/${encodeURIComponent(chat!.id)}`, { headers: headersApi })
  437 |     expect(detalhe.ok(), `GET da sessão Chat falhou: ${detalhe.status()}`).toBe(true)
  438 |     const { session: chatDetalhe, ack } = await detalhe.json() as { session: Record<string, unknown>; ack?: { revision?: number } }
  439 |     const revisao = ack?.revision ?? (chatDetalhe as { persistenceRevision?: number }).persistenceRevision ?? 0
  440 |     const tentativa = await page.request.put(`${BASE}/api/sessions`, {
  441 |       headers: { ...headersApi, 'Content-Type': 'application/json' },
  442 |       data: {
  443 |         session: { ...chatDetalhe, workspacePath: PASTA, worktreePath: null, contexto: { tipo: 'workspace', path: PASTA } },
  444 |         expectedRevision: revisao,
  445 |         mutationId: randomUUID(),
  446 |         contexto: { tipo: 'workspace', path: PASTA },
  447 |       },
  448 |     })
  449 |     expect(tentativa.status(), `PUT imutável respondeu ${tentativa.status()}: ${(await tentativa.text()).slice(0, 300)}`).toBe(409)
  450 |     expect(await tentativa.json()).toMatchObject({ code: 'session_context_immutable' })
  451 | 
  452 |     // O registro segue Chat de verdade.
  453 |     const registro = await (await page.request.get(`${BASE}/api/sessions/${encodeURIComponent(chat!.id)}`, { headers: headersApi })).json() as { session?: { workspacePath?: string | null; contexto?: { tipo: string } } }
  454 |     const sessionRecuperada = registro.session ?? (registro as unknown as { workspacePath?: string | null })
  455 |     expect(sessionRecuperada.workspacePath ?? null).toBeNull()
  456 | 
  457 |     // Integridade referencial após o reinício (idempotência da migração).
  458 |     const banco = abrirBanco()
  459 |     try {
  460 |       banco.pragma('foreign_keys = ON')
  461 |       expect(banco.prepare('PRAGMA foreign_key_check').all()).toEqual([])
  462 |       expect(banco.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE name LIKE 'sessions_legacy%'").get()).toEqual({ n: 0 })
  463 |     } finally { banco.close() }
  464 | 
  465 |     // UI após F5: as sessões continuam lá.
```