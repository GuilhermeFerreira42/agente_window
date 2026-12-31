// Executar em página Playwright com perfil descartável e dados sintéticos.
// Abrir a primeira de duas guias com quatro perguntas e o Explorer à direita.
// Não executa ações de permissão, exclusão, envio ou confirmação.
export async function auditar(page) {
  const results = []
  async function check(id, condition, observed) {
    results.push({id, status:condition?'PASSOU':'FALHOU',observed})
  }
  const key = k => page.keyboard.press(k)
  const wait = () => page.waitForTimeout(500)
  const dot = page.locator('.chat-history-markers button, .prompt-timeline-gutter-rest').first()
  const rows = page.locator('.chat-questions-row')
  const tabs = page.locator('.chat-group-tab[role="tab"]')
  if (await tabs.count()<2 || !await dot.isVisible() || await tabs.first().getAttribute('aria-selected')!=='true')
    throw Error('NÃO VERIFICADO — preparar primeira guia ativa com histórico e segunda guia.')
  await page.mouse.move(5,5)
  await dot.focus()
  await key('Enter')
  await wait()
  await check('N03',await rows.evaluateAll(a=>a.includes(document.activeElement)),await rows.count())
  if (await rows.count()) {
    await rows.first().focus()
    await key('ArrowUp')
    await check('N04',await rows.first().evaluate(e=>e===document.activeElement),'sem histórico anterior')
    await key('Escape')
    await check('N05',await dot.evaluate(e=>e===document.activeElement),await page.evaluate(()=>document.activeElement.tagName))
  }
  await dot.click()
  await page.mouse.move(5,5)
  await wait()
  if (!await rows.count()) throw Error('NÃO VERIFICADO — clique no marcador não fixou a lista.')
  await page.locator('.permission-mode-button').first().click()
  await wait()
  await check('N02',!await rows.first().isVisible(),await rows.count())
  await key('Escape')
  await dot.focus()
  await key('Escape')
  for (const width of [1440,1024,850,720,610]) {
    await page.setViewportSize({width,height:width===1440?900:600})
    await wait()
    for(const [trigger,selector] of [[page.locator('.permission-mode-button').first(),'.unified-modo-permissoes'],[dot,'.chat-questions-panel']]) {
      const id = 'N01 '+width+' '+selector
      if(!await trigger.isVisible()){results.push({id,status:'NÃO VERIFICADO'});continue}
      await trigger.click()
      await wait()
      const probe = await page.evaluate(q=>{
        const el=document.querySelector(q)
        if (!el) return null
        const r=el.getBoundingClientRect()
        let missing=0
        for(let x=r.left+5;x<r.right;x+=10)
          if(!el.contains(document.elementFromPoint(x,r.top+r.height/2)))missing++
        return {missing,bounds:r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight}
      },selector)
      await check(id,probe?.bounds&&probe.missing===0,probe)
      await key('Escape')
      await page.mouse.move(5,5)
      await wait()
    }
  }
  await page.setViewportSize({width:1440,height:900})
  await wait()
  await tabs.first().focus()
  await key('ArrowRight')
  await wait()
  await check('N06',await tabs.nth(1).evaluate(e=>e.ariaSelected==='true'&&e===document.activeElement),'seta direita')
  await key('Home')
  await wait()
  await key('ArrowLeft')
  await check('N07',await tabs.first().evaluate(e=>e.ariaSelected==='true'&&e===document.activeElement),'limite esquerdo')
  return results
}
