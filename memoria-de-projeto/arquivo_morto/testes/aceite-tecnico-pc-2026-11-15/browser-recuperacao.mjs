import fs from 'node:fs';
import {randomUUID} from 'node:crypto';
import {chromium,expect} from 'file:///C:/Users/Usuario/Desktop/arena/agente_window/platform/node_modules/@playwright/test/index.mjs';
const info=JSON.parse(fs.readFileSync(new URL('./servidor-ui-info.json',import.meta.url)));
const api=async(p,method='GET',body)=>{const r=await fetch(info.url+p,{method,headers:{origin:info.url,'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});return{status:r.status,body:await r.json()}};
const id=randomUUID();
const source={id,slug:id,title:'Recuperacao PC '+id,workspace:'fixture',workspacePath:info.profile+'/workspace',section:'today',status:'completed',updated:'agora',diffAdded:0,diffRemoved:0,branch:null,mainChatId:'main',chats:[{id:'main',title:'Principal',status:'completed',messages:[{id:'m1',role:'user',content:'BASE_SINTETICA',time:'10:00'}]}]};
const created=await api('/api/sessions','POST',{session:source,creationId:randomUUID()});if(created.status!==201)throw Error('fixture create');
const saved=created.body.session;
const local={...saved,chats:saved.chats.map(c=>({...c,messages:[...c.messages,{id:'local-extra',role:'user',content:'ADICIONAL_LOCAL_PRESERVAR_PC',time:'10:01'}]}))};
const deleted=await api('/api/sessions/'+id,'DELETE',{deletionId:randomUUID(),expectedRevision:saved.persistenceRevision});if(deleted.status!==200)throw Error('fixture delete');
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
const context=await browser.newContext();
await context.addInitScript(local=>{if(!localStorage.getItem('pc-seeded')){localStorage.setItem('workbench.sessions.unsaved.v1',JSON.stringify([{session:local,message:'Snapshot local adicional',kind:'unavailable'}]));localStorage.setItem('pc-seeded','1')}},local);
const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
const results={};
try{
 await page.goto(info.url);
 await expect(page.getByRole('alert').filter({hasText:'Conversa excluída:'})).toBeVisible({timeout:30000});
 results.backupPreservedBeforeCopy=(await page.evaluate(()=>localStorage.getItem('workbench.sessions.unsaved.v1'))).includes('ADICIONAL_LOCAL_PRESERVAR_PC');
 await page.getByRole('button',{name:'Salvar uma cópia separada',exact:true}).click();
 await expect(page.locator('.session-row').filter({hasText:source.title+' (cópia recuperada)'})).toBeVisible({timeout:15000});
 await expect(page.getByRole('alert').filter({hasText:'Cópia salva.'})).toBeVisible();results.confirmedCopyNotice=await page.getByRole('alert').allTextContents();
 let listed=(await api('/api/sessions')).body.sessions.filter(s=>s.slug===source.slug);
 results.copiesAfterFirst=listed.length;results.contentPreserved=listed[0]?.chats[0].messages.some(m=>m.content==='ADICIONAL_LOCAL_PRESERVAR_PC');
 results.originalStatus=(await api('/api/sessions/'+id)).status;
 await page.reload();await expect(page.getByRole('alert').filter({hasText:'Cópia salva.'})).toBeVisible();results.confirmationAfterReload=true;
 await page.getByRole('button',{name:'Salvar uma cópia separada',exact:true}).click();
 await expect(page.locator('.session-row').filter({hasText:source.title+' (cópia recuperada)'})).toBeVisible({timeout:15000});
 results.copiesAfterReloadRetry=(await api('/api/sessions')).body.sessions.filter(s=>s.slug===source.slug).length;
 results.errors=errors;
 expect(results).toMatchObject({backupPreservedBeforeCopy:true,copiesAfterFirst:1,contentPreserved:true,originalStatus:410,copiesAfterReloadRetry:1,errors:[]});
 console.log(JSON.stringify(results,null,2));
}catch(e){results.error=String(e);results.errors=errors;results.alerts=await page.getByRole('alert').allTextContents();results.server=await api('/api/sessions');results.backup=await page.evaluate(()=>localStorage.getItem('workbench.sessions.unsaved.v1'));console.log(JSON.stringify(results,null,2));process.exitCode=1}
finally{fs.writeFileSync(new URL('./browser-resultado.json',import.meta.url),JSON.stringify(results,null,2));await browser.close()}



