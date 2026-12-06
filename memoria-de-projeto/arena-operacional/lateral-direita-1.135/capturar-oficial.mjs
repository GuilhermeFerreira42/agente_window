import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const {chromium}=createRequire('C:/Users/Usuario/Desktop/agente_window/arena/agente_window/platform/package.json')('playwright');
const browser=await chromium.connectOverCDP('http://127.0.0.1:9334');
const p=browser.contexts().flatMap(c=>c.pages()).find(p=>p.url().includes('/workbench/'));
try {
 await p.setViewportSize({width:1440,height:900});
 if (process.argv.includes('--reload')) {
   await p.keyboard.press('Control+Shift+P');
   const box=p.locator('.quick-input-widget input:visible');
   await box.fill('>Developer: Reload Window');
   await p.keyboard.press('Enter');
   await p.locator('.part.sidebar:visible').waitFor({timeout:16000});
 }
 for (const [name, key, id] of [['Explorer','E','explorer'],['Search','F','search'],['Source Control','G','scm']]) {
   await p.keyboard.press('Control+Shift+'+key);
   const panel=p.locator('.part.sidebar:visible');
   await panel.getByText(name,{exact:true}).first().waitFor();
   if(id==='search'){
     const input=panel.locator('.search-widget textarea').first();
     await input.fill('Agent Window');
     await input.press('Enter');
     await panel.getByText('example.txt',{exact:true}).first().waitFor({timeout:10000});
   }
   if (id==='scm') await panel.getByText('Changes',{exact:true}).first().waitFor({timeout:18000});
   console.log(id,await panel.boundingBox(),(await panel.innerText()).slice(0,650));
   const metrics=await panel.locator('.composite-title,.pane-header,.monaco-list-row,.search-widget textarea,.title-actions,.scm-editor textarea').evaluateAll(els=>els.filter(e=>e.getClientRects().length).slice(0,14).map(e=>{const r=e.getBoundingClientRect(); const c=getComputedStyle(e); return [e.className,e.innerText?.slice(0,40),r.width,r.height,c.paddingLeft,c.fontSize,c.borderRadius];}));
   console.log('metrics',JSON.stringify(metrics));
   await panel.screenshot({path:fileURLToPath(new URL('oficial-'+id+'.png',import.meta.url))});
 }
} finally { await browser.close(); }

