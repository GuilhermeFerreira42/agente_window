import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const {chromium}=createRequire('C:/Users/Usuario/Desktop/agente_window/arena/agente_window/platform/package.json')('playwright');
const browser=await chromium.connectOverCDP('http://127.0.0.1:9334');
const p=browser.contexts().flatMap(c=>c.pages()).find(p=>p.url().includes('/workbench/'));
try {
 await p.keyboard.press('Control+Shift+E');
 const panel=await p.locator('.part.sidebar:visible').boundingBox();
 const all=await p.locator('.monaco-sash.vertical').evaluateAll(els=>els.map(el=>{
  const r=el.getBoundingClientRect();
  return {x:r.x,y:r.y,width:r.width,height:r.height};
 }));
 const sash=all.filter(box=>box.height>500).sort((a,b)=>Math.abs(a.x+a.width/2-panel.x)-Math.abs(b.x+b.width/2-panel.x))[0];
 if(!sash || Math.abs(sash.x-panel.x)>10) throw Error('Divisória oficial não localizada');
 await p.mouse.move(sash.x+sash.width/2,sash.y+175);
 await p.waitForTimeout(420);
 await p.screenshot({path:fileURLToPath(new URL('oficial-sash.png',import.meta.url)),clip:{x:Math.floor(sash.x)-36,y:Math.floor(sash.y)+135,width:74,height:116}});
 console.log(JSON.stringify(sash));
} finally {await browser.close();}
