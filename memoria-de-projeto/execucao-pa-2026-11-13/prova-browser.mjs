import fs from 'node:fs';
import {randomUUID} from 'node:crypto';
import {chromium,expect} from 'file:///C:/Users/Usuario/Desktop/arena/agente_window/platform/node_modules/@playwright/test/index.mjs';
const info=JSON.parse(fs.readFileSync(new URL('./servidor-info.json',import.meta.url)));
const api=async(path,method='GET',body)=>{
 const r=await fetch(info.url+path,{method,headers:{origin:info.url,'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
 if(!r.ok)throw new Error('HTTP '+r.status+' '+await r.text());return r.json();
};
const make=title=>{const id=randomUUID();return{id,slug:id,title,workspace:'fixture',workspacePath:info.profile+'/workspace',worktreePath:null,section:'today',status:'completed',updated:'agora',diffAdded:0,diffRemoved:0,branch:null,persistenceRevision:1,mainChatId:'main',chats:[{id:'main',title:'Main',status:'completed',messages:[{id:'m1',role:'user',content:'LOCAL_'+title,time:'10:00'}]}]}};
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-gpu']});
const results=[];
const allErrors=[];
async function open(local,kind,beforeGoto){
 const context=await browser.newContext({viewport:{width:1400,height:950}});
 await context.addInitScript(({local,kind})=>{if(!localStorage.getItem('pa-fixture-initialized')){localStorage.setItem('workbench.sessions.unsaved.v1',JSON.stringify([{session:local,message:'Fixture P-A',kind}]));localStorage.setItem('pa-fixture-initialized','yes')}},{local,kind});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>{errors.push(e.message);allErrors.push(e.message);fs.writeFileSync(new URL('./browser-erros.json',import.meta.url),JSON.stringify(allErrors,null,2))});
 await beforeGoto?.(page);await page.goto(info.url);await expect(page.getByRole('alert').first()).toBeVisible({timeout:30000});
 return{page,context,errors};
}
try{
 // Actual backend commits the copy; the browser loses only the response.
 const local=make('ACK perdido');await api('/api/sessions','POST',{session:local,creationId:local.id});
 await api('/api/sessions','PUT',{session:{...local,title:'REMOTO ACK',chats:[{...local.chats[0],messages:[{...local.chats[0].messages[0],content:'REMOTE_ACK'}]}]},expectedRevision:1,mutationId:randomUUID()});
 const {page,context,errors}=await open(local,'conflict');let creates=0;
 await page.route('**/api/sessions',async route=>{
  if(route.request().method()==='POST'){creates++;await route.fetch();await route.abort('failed')}else await route.continue();
 });
 await page.getByRole('button',{name:'Salvar uma cópia separada',exact:true}).click();
 await expect(page.getByRole('alert').first()).toContainText('Não foi possível confirmar',{timeout:15000});
 await page.reload();await expect(page.getByRole('alert').first()).toBeVisible();
 await page.getByRole('button',{name:'Salvar uma cópia separada',exact:true}).click();
 await expect(page.getByRole('alert')).toHaveCount(0,{timeout:15000});
 expect(creates).toBe(1);expect(errors).toEqual([]);
 const after=(await api('/api/sessions')).sessions;
 expect(after.filter(s=>s.slug===local.slug && s.title==='ACK perdido (cópia recuperada)')).toHaveLength(1);
 expect(after.find(s=>s.id===local.id).chats[0].messages[0].content).toBe('REMOTE_ACK');
 await page.screenshot({path:new URL('./browser-ack-perdido.png',import.meta.url).pathname.replace(/^\/([A-Z]:)/i,'$1')});
 results.push({scenario:'ACK perdido: cópia única, original remoto preservado, nenhum crash',passed:true,creates});await context.close();

 const quota=make('Falha local');await api('/api/sessions','POST',{session:quota,creationId:quota.id});
 await api('/api/sessions','PUT',{session:{...quota,title:'REMOTO quota'},expectedRevision:1,mutationId:randomUUID()});
 const second=await open(quota,'conflict');
 await second.page.route('**/api/sessions/'+quota.id,route=>route.fulfill({status:503,contentType:'application/json',body:'{}'}));
 await second.page.evaluate(()=>{Storage.prototype.setItem=function(){throw new Error('quota fixture')}});
 await second.page.getByRole('button',{name:'Salvar uma cópia separada',exact:true}).click();
 await expect(second.page.getByRole('alert').first()).toContainText('Cópia salva',{timeout:15000});
 expect((await api('/api/sessions')).sessions.filter(s=>s.slug===quota.slug && s.title==='Falha local (cópia recuperada)')).toHaveLength(1);
 expect(second.errors).toEqual([]);results.push({scenario:'ACK visível com falha de consulta da origem e localStorage',passed:true});await second.context.close();

 const transient=make('Rede restaurada');await api('/api/sessions','POST',{session:transient,creationId:transient.id});
 const third=await open({...transient,title:'Edição local posterior'},'unavailable');const puts=[];let fail=true;
 await third.page.route('**/api/sessions',async route=>{
  if(route.request().method()==='PUT'){puts.push(route.request().postDataJSON());if(fail){fail=false;return route.fulfill({status:500,contentType:'application/json',body:'{}'})}}
  await route.continue();
 });
 await third.page.getByRole('button',{name:'Tentar novamente',exact:true}).click();
 await expect(third.page.getByRole('alert').first()).toContainText('Não foi possível confirmar');
 await third.page.getByRole('button',{name:'Tentar novamente',exact:true}).click();
 await expect(third.page.getByRole('alert')).toHaveCount(0,{timeout:15000});
 expect(puts).toHaveLength(2);expect(puts[0].mutationId).toBe(puts[1].mutationId);
 expect((await api('/api/sessions/'+transient.id)).session.title).toBe('Edição local posterior');
 const count=puts.length;await third.page.reload();await third.page.waitForTimeout(700);
 expect(puts.length).toBe(count);await expect(third.page.getByRole('alert')).toHaveCount(0);expect(third.errors).toEqual([]);
 results.push({scenario:'500: retry na mesma conversa/chave, F5 sem reenvio de sessão limpa',passed:true,puts:puts.length});await third.context.close();

 const unavailable=make('Lista indisponível');await api('/api/sessions','POST',{session:unavailable,creationId:unavailable.id});let unavailableList=true;
 const fourth=await open({...unavailable,title:'Local preservado durante falha de carga'},'unavailable',async page=>{
   await page.route('**/api/sessions',route=>route.request().method()==='GET'&&unavailableList?route.fulfill({status:503,contentType:'application/json',body:'{}'}):route.continue());
 });
 await expect(fourth.page.getByRole('button',{name:'Tentar carregar conversas novamente'})).toBeVisible();
 await expect(fourth.page.getByRole('alert').filter({hasText:'Local preservado durante falha de carga'})).toBeVisible();
 unavailableList=false;await fourth.page.getByRole('button',{name:'Tentar carregar conversas novamente'}).click();
 await expect(fourth.page.getByRole('button',{name:'Tentar carregar conversas novamente'})).toHaveCount(0);
 await fourth.page.getByRole('button',{name:'Tentar novamente',exact:true}).click();
 await expect(fourth.page.getByRole('alert')).toHaveCount(0,{timeout:15000});
 expect((await api('/api/sessions/'+unavailable.id)).session.title).toBe('Local preservado durante falha de carga');expect(fourth.errors).toEqual([]);
 results.push({scenario:'Hidratação indisponível: aviso honesto, backup preservado e retomada na identidade original',passed:true});await fourth.context.close();
 fs.writeFileSync(new URL('./browser-resultados.json',import.meta.url),JSON.stringify({node:process.version,url:info.url,results},null,2));
 console.log(JSON.stringify(results,null,2));
}finally{await browser.close()}
