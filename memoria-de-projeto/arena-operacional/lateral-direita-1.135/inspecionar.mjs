import { createRequire } from 'node:module';
const { chromium } = createRequire('C:/Users/Usuario/Desktop/agente_window/arena/agente_window/platform/package.json')('playwright');
const browser = await chromium.connectOverCDP('http://127.0.0.1:9334');
const pages = browser.contexts().flatMap(c => c.pages());
for (const page of pages) {
  console.log(page.url());
  console.log((await page.locator('body').innerText()).slice(0,1500));
  console.log(await page.locator('[aria-label]').evaluateAll(els => els.filter(e => e.getClientRects().length).slice(0,80).map(e => e.getAttribute('aria-label'))));
}
await browser.close();
