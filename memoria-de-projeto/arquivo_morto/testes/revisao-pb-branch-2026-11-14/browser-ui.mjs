import fs from 'node:fs';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {chromium,expect} from 'file:///C:/Users/Usuario/Desktop/arena/revisao-pb-arena-2026-11-14/platform/node_modules/@playwright/test/index.mjs';
const info=JSON.parse(fs.readFileSync(new URL('./servidor-ui-info.json',import.meta.url)));
if(!info.profile.replaceAll('\\','/').includes('/revisao-pb-branch-2026-11-14/perfil-ui-'))throw Error('Somente fixture desta revisão');
const existing=await (await fetch(info.url+'/api/sessions',{headers:{origin:info.url}})).json();
for(const id of [...existing.sessions.map(s=>s.id),...existing.unavailable.map(s=>s.sessionId)]) {const r=await fetch(info.url+'/api/sessions/'+encodeURIComponent(id),{method:'DELETE',headers:{origin:info.url,'content-type':'application/json'},body:'{}'});if(!r.ok)throw Error('fixture cleanup '+r.status+' '+await r.text())}
const make=title=>{const id=randomUUID();return{id,slug:id,title,workspace:'Homologacao',workspacePath:info.profile+'/workspace',section:'today',status:'completed',updated:'agora',diffAdded:0,diffRemoved:0,branch:null,mainChatId:'main',chats:[{id:'main',title:'Principal',status:'completed',messages:[{id:'msg1',role:'user',content:title,time:'10:00'}]}]}};
const good=make('PB saudavel sintética'),bad=make('PB indisponivel sintética');
for(const session of [good,bad]){const r=await fetch(info.url+'/api/sessions',{method:'POST',headers:{origin:info.url,'content-type':'application/json'},body:JSON.stringify({session,creationId:session.id})});if(!r.ok)throw Error('create '+r.status)}
function find(dir,name){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isFile()&&e.name===name)return p;if(e.isDirectory()){const v=find(p,name);if(v)return v}}}
const badPath=find(info.data,bad.id+'.jsonl');if(!badPath)throw Error('fixture não encontrada');
const original=fs.readFileSync(badPath);fs.writeFileSync(badPath,'CORROMPIDO SINTETICO\n');
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-gpu']});
const page=await browser.newPage({viewport:{width:1450,height:950}}),errors=[],failed=[];
page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)failed.push({url:r.url(),status:r.status()})});
const result={};
try{
 await page.goto(info.url);
 await expect(page.getByRole('button',{name:'Tentar carregar conversas novamente'})).toBeVisible({timeout:30000});
 result.partialBanner=await page.getByRole('alert').allTextContents();
 result.healthyVisible=await page.getByText(good.title,{exact:true}).count();
 result.unavailableTitleVisible=await page.getByText(bad.title,{exact:true}).count();
 result.unavailableIdVisible=(await page.locator('body').innerText()).includes(bad.id);
 await page.screenshot({path:new URL('./browser-parcial.png',import.meta.url).pathname.replace(/^\/([A-Z]:)/i,'$1')});
 fs.writeFileSync(badPath,original);
 await page.getByRole('button',{name:'Tentar carregar conversas novamente'}).click();
 await expect(page.getByRole('button',{name:'Tentar carregar conversas novamente'})).toHaveCount(0);
 result.recoveredTitleVisible=await page.getByText(bad.title,{exact:true}).count();
 await page.route('**/api/sessions',route=>route.request().method()==='GET'?route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({code:'sessions_unavailable'})}):route.continue());
 await page.reload();
 await expect(page.getByRole('alert').filter({hasText:'a lista do servidor está indisponível'})).toBeVisible();
 result.totalFailureBanner=true;
 result.errors=errors;result.failed=failed;
 console.log(JSON.stringify(result,null,2));
}catch(e){result.error=String(e);result.errors=errors;result.failed=failed;console.log(JSON.stringify(result,null,2));process.exitCode=1}
finally{fs.writeFileSync(new URL('./browser-resultado.json',import.meta.url),JSON.stringify(result,null,2));await browser.close()}

