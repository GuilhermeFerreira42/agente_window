import {createRequire} from 'node:module';
const {chromium}=createRequire('C:/Users/Usuario/Desktop/agente_window/arena/agente_window/platform/package.json')('playwright');
const browser=await chromium.launch();
const p=await browser.newPage({viewport:{width:1440,height:900}});
p.on('pageerror', e=>console.log('PAGEERROR',e.stack));
p.on('response', r=>{if (r.status()>=400) console.log('HTTP',r.status(),r.url());});
try {
 await p.goto('http://127.0.0.1:5198/');
 await p.getByText('example.txt',{exact:true}).first().waitFor({timeout:18000});
 console.log((await p.locator('body').innerText()).slice(0,1800));
 console.log(await p.locator('[aria-label]').evaluateAll(els=>els.filter(e=>e.getClientRects().length).slice(0,90).map(e=>e.getAttribute('aria-label'))));
} finally {await browser.close();}
