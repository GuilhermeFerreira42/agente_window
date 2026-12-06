import fs from 'node:fs';
import {chromium,expect} from 'file:///C:/Users/Usuario/Desktop/arena/agente_window/platform/node_modules/@playwright/test/index.mjs';
const info=JSON.parse(fs.readFileSync(new URL('./servidor-ui-info.json',import.meta.url)));
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
const context=await browser.newContext(),page=await context.newPage(),errors=[],requests=[];
page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(r.url().includes('/fs/')||r.url().includes('/git/'))requests.push({url:r.url(),method:r.method(),body:r.postData()})});
const result={};const failed=[];page.on('response',r=>{if(r.status()>=400&&r.url().includes('/api/agir'))failed.push({url:r.url(),status:r.status()})});
try{
 await page.route('**/api/agir',route=>route.fulfill({status:200,headers:{'content-type':'text/event-stream','X-Agir-Run-Id':'c1-synthetic','X-Agir-Generation':'1'},body:'data: '+JSON.stringify({type:'chunk',text:'RESPOSTA_SINTETICA_C1'})+'\n\ndata: '+JSON.stringify({type:'done',model:'fixture'})+'\n\n'}));
 await page.goto(info.url);
 result.buttonsBefore=await page.getByRole('button').allTextContents();
 const inputs=page.locator('textarea');await expect(inputs.first()).toBeVisible();await inputs.first().fill('Chat sintetico sem pasta C1');
 await inputs.first().press('Enter');
 await expect(page.locator('.session-row').filter({hasText:'Chat sintetico sem pasta C1'})).toBeVisible({timeout:15000});
 await page.waitForTimeout(1500);result.visible=(await page.locator('body').innerText()).slice(-2800);const r=await fetch(info.url+'/api/sessions',{headers:{origin:info.url}}),body=await r.json();
 result.sessions=body.sessions.map(s=>({id:s.id,workspacePath:s.workspacePath,contexto:s.contexto,messages:s.chats.flatMap(c=>c.messages).map(m=>m.content)}));
 result.agirFailures=failed;result.fsGitRequests=requests.filter(r=>!r.url.includes('/src/'));result.errors=errors;
 console.log(JSON.stringify(result,null,2));
 await page.screenshot({path:new URL('./browser-chat.png',import.meta.url).pathname.replace(/^\/([A-Z]:)/i,'$1')});
}catch(e){result.error=String(e);result.errors=errors;result.body=(await page.locator('body').innerText()).slice(-6000);console.log(JSON.stringify(result,null,2));process.exitCode=1}
finally{fs.writeFileSync(new URL('./browser-resultado.json',import.meta.url),JSON.stringify(result,null,2));await browser.close()}


