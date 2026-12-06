# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: c1_correcoes.spec.ts >> sonda independente — falha de criação preserva primeiro texto enquanto outro está sendo digitado
- Location: c1_correcoes.spec.ts:474:5

# Error details

```
Error: expect(received).toContain(expected) // indexOf

Expected substring: "PRIMEIRA mensagem sem publicacao"
Received string:    "Agent Sessions
C:\\Users\\Usuario\\awpc-c247c06d\\c1-e2e-ws-1794836513644
Sessões
Novo
Chats
Hoje
2
Synthetic
Para cascatas C1
Synthetic
·
+0
−0
·
agora
Preservada C1
Synthetic
·
+0
−0
·
agora
Personalizações
Visão geral
Agentes
Habilidades
Instruções
Hooks
Servidores MCP
Plugins
Ferramentas
Chat
Pasta
Nova sessão em
C:\\Users\\Usuario\\awpc-c247c06d\\c1-e2e-ws-1794836513644
com
Copilot·
Clique em C:\\Users\\Usuario\\awpc-c247c06d\\c1-e2e-ws-1794836513644 para escolher pasta real do discoDigitar caminho·
Agente
Auto
Interativo
Permissões manuais
Explorer
c1-e2e-ws-1794836513644
Outline
Timeline
FALHA SINTETICA DE CRIACAO SEGUNDA mensagem em edicao"
```

# Test source

```ts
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
  466 |     await resetApp(page)
  467 |     await expect(page.locator('.session-row', { hasText: 'Preservada C1' }).first()).toBeVisible()
  468 |     await expect(page.locator('.session-row', { hasText: marca }).first()).toBeVisible()
  469 |     await shot(page, 'c1_apos_reinicio')
  470 |   })
  471 | })
  472 | 
  473 | 
  474 | test('sonda independente — falha de criação preserva primeiro texto enquanto outro está sendo digitado', async ({page})=>{
  475 |  await configurarProvedor(page,(provedor!.address() as {port:number}).port)
  476 |  await resetApp(page)
  477 |  await page.getByRole('button',{name:'Nova sessão'}).first().click()
  478 |  await page.getByTestId('contexto-workspace').click()
  479 |  await page.getByRole('button',{name:'Digitar caminho'}).click()
  480 |  await page.getByLabel('Caminho manual do workspace').fill(PASTA)
  481 |  await page.getByLabel('Caminho manual do workspace').press('Enter')
  482 |  await expect(page.getByText(/Workspace selecionado/)).toBeVisible()
  483 |  await expect(page.getByRole('tree',{name:'Files Explorer'})).toBeVisible()
  484 |  let liberar!:()=>void
  485 |  let chegou!:()=>void
  486 |  const gate=new Promise<void>(r=>{liberar=r})
  487 |  const pedido=new Promise<void>(r=>{chegou=r})
  488 |  await page.route('**/api/worktrees',async rota=>{
  489 |   chegou();await gate
  490 |   await rota.fulfill({status:500,contentType:'application/json',body:JSON.stringify({code:'fixture_creation_failure',message:'FALHA SINTETICA DE CRIACAO'})})
  491 |  })
  492 |  const campo=page.getByLabel('Mensagem para a nova sessão')
  493 |  const original='PRIMEIRA mensagem sem publicacao'
  494 |  await campo.fill(original)
  495 |  await page.getByRole('button',{name:'Enviar mensagem'}).click()
  496 |  await pedido
  497 |  await campo.fill('SEGUNDA mensagem em edicao')
  498 |  liberar()
  499 |  await expect(page.getByText('FALHA SINTETICA DE CRIACAO')).toBeVisible()
  500 |  await expect(campo).toHaveValue('SEGUNDA mensagem em edicao')
  501 |  console.log('SONDA',JSON.stringify({campo:await campo.inputValue(),originalVisivel:(await page.locator('body').innerText()).includes(original),originalNoStorage:await page.evaluate(text=>JSON.stringify(localStorage).includes(text),original)}))
  502 |  await shot(page,'sonda_falha_criacao_novo_rascunho')
  503 |  // Requisito: o texto recusado deve continuar recuperável, sem sobrescrever o novo.
> 504 |  expect((await page.locator('body').innerText())+' '+await campo.inputValue()).toContain(original)
      |                                                                                ^ Error: expect(received).toContain(expected) // indexOf
  505 | })
  506 | 
```