import { createRequire } from 'node:module';
const { chromium } = createRequire('C:/Users/Usuario/Desktop/agente_window/arena/agente_window/platform/package.json')('playwright');
const browser = await chromium.connectOverCDP('http://127.0.0.1:9334');
const pages = browser.contexts().flatMap(c => c.pages());
for (const page of pages) {
  console.log(page.url()); await page.keyboard.press('Control+Shift+E'); console.log(await page.locator('.part').evaluateAll(els=>els.map(e=>[e.className,e.getBoundingClientRect().width,e.getBoundingClientRect().height,(e.innerText||'').slice(0,50)])));
  console.log((await page.locator('body').innerText()).slice(0,1500));
  console.log(await page.locator('[aria-label]').evaluateAll(els => els.filter(e => e.getClientRects().length).slice(0,80).map(e => e.getAttribute('aria-label'))));
}
await browser.close();

