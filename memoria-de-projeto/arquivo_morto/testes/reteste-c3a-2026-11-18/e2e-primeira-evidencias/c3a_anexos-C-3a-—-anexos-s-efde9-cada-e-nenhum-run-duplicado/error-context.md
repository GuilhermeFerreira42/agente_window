# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: c3a_anexos.spec.ts >> C-3a — anexos (servidor real + navegador) >> E05 — ACK perdido/duplo clique: uma única mensagem publicada e nenhum run duplicado
- Location: e2e\c3a_anexos.spec.ts:317:3

# Error details

```
TimeoutError: locator.waitFor: Timeout 20000ms exceeded.
Call log:
  - waiting for getByRole('list', { name: 'Anexos enviados' }) to be visible

```

# Test source

```ts
  230 |     const projeto = join(raiz, 'projeto-e02')
  231 |     mkdirSync(projeto, { recursive: true })
  232 |     await criarSessaoDePasta(page, projeto, 'jornada e02 pasta sem codec')
  233 |     const pasta = await sessaoAtiva(page)
  234 |     const permissaoAntes = await page.request.get(`${BASE}/api/sessions/${pasta.sessionId}`, { headers: headersApi })
  235 |     const grantsAntes = JSON.stringify((await permissaoAntes.json()).grants ?? [])
  236 |     const postsAgir: string[] = []
  237 |     page.on('request', (req) => { if (req.url().endsWith('/api/agir') && req.method() === 'POST') postsAgir.push(req.url()) })
  238 |     await anexarNoChat(page, 'e02-pasta.txt', 'arquivo em Pasta sem executar nada')
  239 |     const anexosLista = page.getByRole('group', { name: /e02-pasta\.txt/ })
  240 |     await expect(anexosLista).toBeVisible()
  241 |     await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  242 |     // Sem texto: nenhum run nasce do envio de arquivo sozinho.
  243 |     await expect(page.getByRole('list', { name: 'Anexos enviados' })).toBeVisible({ timeout: 20_000 })
  244 |     expect(postsAgir, 'arquivo sozinho não dispara /api/agir').toEqual([])
  245 |     const permissaoDepois = await page.request.get(`${BASE}/api/sessions/${pasta.sessionId}`, { headers: headersApi })
  246 |     expect(JSON.stringify((await permissaoDepois.json()).grants ?? []), 'sem autorização de codec implícita').toBe(grantsAntes)
  247 |     const listaPasta = await page.request.get(`${BASE}/api/sessions/${pasta.sessionId}/chats/${pasta.chatId}/attachments`, { headers: headersApi })
  248 |     const corpoPasta = await listaPasta.json()
  249 |     expect(corpoPasta.attachments).toHaveLength(1)
  250 |     expect(corpoPasta.attachments[0]).toMatchObject({ name: 'e02-pasta.txt', estado: 'pronto' })
  251 |   })
  252 | 
  253 |   test('E03 — múltiplos arquivos (2) por seleção + remoção de um chip antes de enviar', async ({ page }) => {
  254 |     await criarSessaoDeTexto(page, 'jornada e03 multiplos arquivos')
  255 |     const entrada = page.locator('.chat-input-container input[type="file"]').first()
  256 |     await entrada.setInputFiles([
  257 |       { name: 'e03-a.txt', mimeType: 'text/plain', buffer: Buffer.from('primeiro arquivo E03') },
  258 |       { name: 'e03-b.txt', mimeType: 'text/plain', buffer: Buffer.from('segundo arquivo E03 — maior') },
  259 |     ])
  260 |     await expect(page.getByRole('group', { name: /e03-a\.txt/ })).toBeVisible()
  261 |     await expect(page.getByRole('group', { name: /e03-b\.txt/ })).toBeVisible()
  262 | 
  263 |     // Remover o PRIMEIRO chip: o segundo permanece e o envio continua válido.
  264 |     await page.getByRole('button', { name: 'Remover e03-a.txt' }).click()
  265 |     await expect(page.getByRole('group', { name: /e03-a\.txt/ })).toHaveCount(0)
  266 |     await expect(page.getByRole('group', { name: /e03-b\.txt/ })).toBeVisible()
  267 | 
  268 |     await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  269 |     const lista = page.getByRole('list', { name: 'Anexos enviados' })
  270 |     await lista.waitFor({ timeout: 20_000 })
  271 |     await expect(lista.getByRole('listitem')).toHaveCount(1)
  272 |     await expect(lista.getByRole('listitem').first()).toContainText('e03-b.txt')
  273 |     const artifactId = await lista.getByRole('listitem').first().getAttribute('data-artifact-id')
  274 |     expect((await bytesDoArtefato(page, artifactId!)).toString('utf8')).toBe('segundo arquivo E03 — maior')
  275 |     await shot(page, 'c3a_e03_multiplos')
  276 |   })
  277 | 
  278 |   test('E04 — falha no 2º arquivo: nenhuma mensagem publicada, rascunho retido e retry conclui com os MESMOS IDs', async ({ page }) => {
  279 |     await criarSessaoDeTexto(page, 'jornada e04 falha parcial')
  280 |     let interceptados = 0
  281 |     // Falha controlada SÓ no segundo conteúdo (1º upload passa).
  282 |     await page.route('**/attachments/uploads/*/content', async (route) => {
  283 |       interceptados += 1
  284 |       if (interceptados === 2) {
  285 |         await route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ code: 'upload_failed', message: 'falha sintética do E04' }) })
  286 |         return
  287 |       }
  288 |       await route.continue()
  289 |     })
  290 |     const entrada = page.locator('.chat-input-container input[type="file"]').first()
  291 |     await entrada.setInputFiles([
  292 |       { name: 'e04-a.txt', mimeType: 'text/plain', buffer: Buffer.from('primeiro intacto E04') },
  293 |       { name: 'e04-b.txt', mimeType: 'text/plain', buffer: Buffer.from('segundo falha E04') },
  294 |     ])
  295 |     await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  296 | 
  297 |     // Sem mensagem publicada; o rascunho continua com os DOIS chips (IDs retidos).
  298 |     await expect(page.getByText(/Falha ao transferir|não foi possível|falhou/i).first()).toBeVisible({ timeout: 20_000 })
  299 |     await expect(page.getByRole('list', { name: 'Anexos enviados' })).toHaveCount(0)
  300 |     const chipsDoRascunho = page.locator('.chat-input-container .attachment-chip')
  301 |     await expect(chipsDoRascunho).toHaveCount(2)
  302 | 
  303 |     // Retry: o MESMO uploadId do 1º é reaproveitado (nenhuma admissão nova para ele).
  304 |     const admissoes: string[] = []
  305 |     page.on('request', async (req) => {
  306 |       if (req.method() === 'POST' && /attachments\/uploads$/.test(req.url())) admissoes.push(req.url())
  307 |     })
  308 |     await page.unroute('**/attachments/uploads/*/content')
  309 |     await page.getByRole('button', { name: 'Enviar mensagem' }).click()
  310 |     const lista = page.getByRole('list', { name: 'Anexos enviados' })
  311 |     await lista.waitFor({ timeout: 30_000 })
  312 |     await expect(lista.getByRole('listitem')).toHaveCount(2)
  313 |     expect(admissoes.length, 'retry NÃO re-admite o arquivo que já tinha uploadId').toBeLessThanOrEqual(1)
  314 |     await shot(page, 'c3a_e04_retry')
  315 |   })
  316 | 
  317 |   test('E05 — ACK perdido/duplo clique: uma única mensagem publicada e nenhum run duplicado', async ({ page }) => {
  318 |     await criarSessaoDeTexto(page, 'jornada e05 ack unico')
  319 |     await anexarNoChat(page, 'e05.txt', 'conteúdo do E05')
  320 |     let posts = 0
  321 |     page.on('request', (req) => {
  322 |       if (req.method() === 'POST' && /\/api\/sessions\/[^/]+$/.test(req.url())) posts += 1
  323 |     })
  324 |     const enviar = page.getByRole('button', { name: 'Enviar mensagem' })
  325 |     await enviar.click()
  326 |     // O composer bloqueia o segundo clique (botão desabilitado durante o envio).
  327 |     await expect(enviar).toBeDisabled()
  328 |     await enviar.click({ force: true }).catch(() => undefined)
  329 |     const lista = page.getByRole('list', { name: 'Anexos enviados' })
> 330 |     await lista.waitFor({ timeout: 20_000 })
      |                 ^ TimeoutError: locator.waitFor: Timeout 20000ms exceeded.
  331 |     await expect(lista.getByRole('listitem')).toHaveCount(1)
  332 |     // Exatamente uma mensagem com anexo na conversa (sem duplicação).
  333 |     const mensagens = page.locator('.chat-message').filter({ has: page.getByRole('list', { name: 'Anexos enviados' }) })
  334 |     await expect(mensagens).toHaveCount(1)
  335 |     expect(posts, 'um único POST de publicação').toBeLessThanOrEqual(1)
  336 | 
  337 |     // --- ACK PERDIDO no protocolo: a MESMA mutação é reenviada (o cliente não
  338 |     // recebeu a confirmação). O servidor precisa devolver o MESMO ACK e não
  339 |     // duplicar mensagem. Aqui a perda de ACK é simulada no nível do protocolo
  340 |     // (reenvio literal), não com o estado interno de uma falha de rede. ---
  341 |     const sessaoAck = await sessaoAtiva(page)
  342 |     const detalhe = await (await page.request.get(`${BASE}/api/sessions/${sessaoAck.sessionId}`, { headers: headersApi })).json() as {
  343 |       session: Record<string, unknown> & { chats: Array<{ id: string; messages: Array<{ id: string }> }> }
  344 |       ack?: { revision: number }
  345 |     }
  346 |     const revision = Number(detalhe.ack?.revision ?? 0)
  347 |     const sessaoMutada = JSON.parse(JSON.stringify(detalhe.session)) as typeof detalhe.session & { chats: Array<{ id: string; messages: Array<{ id: string }> }> }
  348 |     const chatMutado = sessaoMutada.chats.find((c) => c.id === sessaoAck.chatId)!
  349 |     const mensagemId = randomUUID()
  350 |     chatMutado.messages.push({
  351 |       id: mensagemId, role: 'user', content: 'mensagem cujo ACK se perdeu (E05)', time: '10:00',
  352 |     } as never)
  353 |     const mutationId = randomUUID()
  354 |     const primeira = await page.request.put(`${BASE}/api/sessions`, {
  355 |       headers: { ...headersApi, 'Content-Type': 'application/json' },
  356 |       data: { session: sessaoMutada, expectedRevision: revision, mutationId },
  357 |     })
  358 |     expect(primeira.status(), `primeira escrita: ${await primeira.text()}`).toBe(200)
  359 |     const ackPrimeiro = await primeira.json()
  360 |     // Reenvio idêntico (o cliente não viu o ACK): mesmo mutationId, mesma revisão esperada.
  361 |     const reenvio = await page.request.put(`${BASE}/api/sessions`, {
  362 |       headers: { ...headersApi, 'Content-Type': 'application/json' },
  363 |       data: { session: sessaoMutada, expectedRevision: revision, mutationId },
  364 |     })
  365 |     expect(reenvio.status(), 'replay da mesma mutação é idempotente').toBe(200)
  366 |     const ackReenvio = await reenvio.json()
  367 |     expect(ackReenvio.revision, 'mesmo ACK, mesma revisão').toBe(ackPrimeiro.revision)
  368 |     expect(ackReenvio.mutationId).toBe(mutationId)
  369 | 
  370 |     const final = await (await page.request.get(`${BASE}/api/sessions/${sessaoAck.sessionId}`, { headers: headersApi })).json() as {
  371 |       session: { chats: Array<{ id: string; messages: Array<{ id: string }> }> }
  372 |     }
  373 |     const chatFinal = final.session.chats.find((c) => c.id === sessaoAck.chatId)!
  374 |     expect(chatFinal.messages.filter((m) => m.id === mensagemId), 'replay NÃO duplica a mensagem').toHaveLength(1)
  375 |     const idsUnicos = new Set(chatFinal.messages.map((m) => m.id))
  376 |     expect(idsUnicos.size, 'nenhum id de mensagem repetido').toBe(chatFinal.messages.length)
  377 |     await page.reload()
  378 |     await page.waitForSelector('.agent-sessions-workbench', { state: 'visible' })
  379 |     await shot(page, 'c3a_e05_ack_perdido')
  380 |   })
  381 | 
  382 |   test('E06 — excluir a sessão remove o vínculo e PRESERVA os bytes do projeto (cópia em uploads/)', async ({ page }) => {
  383 |     // Pasta de projeto real: a cópia explícita grava em <raiz>/uploads/<nome>.
  384 |     const projeto = join(raiz, 'projeto-e06')
  385 |     mkdirSync(projeto, { recursive: true })
  386 |     // A raiz é a da SESSÃO: enviá-la no corpo é recusado (B01).
  387 |     await criarSessaoDePasta(page, projeto, 'jornada e06 exclusao preserva projeto')
  388 |     const { sessionId, chatId, revision } = await sessaoAtiva(page)
  389 | 
  390 |     const conteudo = 'bytes do projeto que nunca podem sumir (E06)'
  391 |     const admissao = await page.request.post(`${BASE}/api/sessions/${sessionId}/chats/${chatId}/attachments/uploads`, {
  392 |       headers: { ...headersApi, 'Content-Type': 'application/json' },
  393 |       data: { name: 'nota-do-projeto.txt', bytes: Buffer.byteLength(conteudo), mime: 'text/plain', mode: 'copy', scope: 'workspace' },
  394 |     })
  395 |     expect(admissao.status(), 'admissão com cópia em projeto').toBe(201)
  396 |     const recibo = await admissao.json()
  397 |     const envio = await page.request.put(`${BASE}/api/sessions/${sessionId}/chats/${chatId}/attachments/uploads/${recibo.uploadId}/content`, {
  398 |       headers: { ...headersApi, 'Content-Type': 'application/octet-stream' },
  399 |       data: Buffer.from(conteudo),
  400 |     })
  401 |     expect(envio.status()).toBe(200)
  402 |     expect((await envio.json()).state).toBe('pronto')
  403 | 
  404 |     // A cópia FINAL vive no projeto, fora do diretório privado do app, no
  405 |     // formato do contrato R03: <workspaceRoot>/uploads/<artifactId>-<nome>.
  406 |     const copiaNoProjeto = join(projeto, 'uploads', `${recibo.artifactId}-nota-do-projeto.txt`)
  407 |     expect(existsSync(copiaNoProjeto), 'cópia explícita gravada no projeto').toBe(true)
  408 |     expect(readFileSync(copiaNoProjeto, 'utf8')).toBe(conteudo)
  409 | 
  410 |     // Excluir a sessão pelo contrato real (deletionId + expectedRevision).
  411 |     const exclusao = await page.request.delete(`${BASE}/api/sessions/${sessionId}`, {
  412 |       headers: { ...headersApi, 'Content-Type': 'application/json' },
  413 |       data: { deletionId: randomUUID(), expectedRevision: revision },
  414 |     })
  415 |     expect([200, 202], `DELETE da sessão: ${await exclusao.text()}`).toContain(exclusao.status())
  416 | 
  417 |     // A sessão sumiu (410/404), mas o projeto e o arquivo continuam intactos.
  418 |     const depois = await page.request.get(`${BASE}/api/sessions/${sessionId}`, { headers: headersApi })
  419 |     expect([404, 410]).toContain(depois.status())
  420 |     expect(readFileSync(copiaNoProjeto, 'utf8'), 'excluir a sessão NUNCA apaga o arquivo do projeto').toBe(conteudo)
  421 |     expect(existsSync(join(projeto, 'uploads'))).toBe(true)
  422 |     await shot(page, 'c3a_e06_exclusao_preserva')
  423 |   })
  424 | 
  425 |   test('E07 — referência alterada/alheia no projeto: revalidação recusa (ausente) sem retarget silencioso', async ({ page }) => {
  426 |     const projeto = join(raiz, 'projeto-e07')
  427 |     mkdirSync(projeto, { recursive: true })
  428 |     const alvo = join(projeto, 'plano.txt')
  429 |     writeFileSync(alvo, 'versão original do plano E07')
  430 |     // Referência interna só existe em sessão de Pasta: a raiz vem da SESSÃO.
```