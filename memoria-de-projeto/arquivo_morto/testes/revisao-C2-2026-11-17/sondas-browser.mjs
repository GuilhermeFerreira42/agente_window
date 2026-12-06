import { chromium } from 'file:///C:/Users/Usuario/Desktop/arena/agente_window/platform/node_modules/playwright/index.mjs';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdir, writeFile } from 'node:fs/promises';
import { createWriteStream } from 'node:fs';
import { once } from 'node:events';
const repo='C:/Users/Usuario/Desktop/arena/agente_window';
const ev='C:/Users/Usuario/Desktop/arena/memoria-de-projeto/arquivo_morto/testes/revisao-C2-2026-11-17';
const root=process.env.AGENTE_WINDOW_TEST_HOME;
if(!root||!root.replaceAll('\\','/').startsWith('C:/Users/Usuario/awc2probe-'))throw Error('perfil isolado ausente');
const base='http://127.0.0.1:5213';
const providers=[];const resultados={};let vite,browser,fixture;
try{
 fixture=createServer((req,res)=>{let raw='';req.on('data',x=>raw+=x);req.on('end',()=>{
  if(req.url!=='/v1/chat/completions'||req.method!=='POST'){res.writeHead(404).end();return}
  const body=JSON.parse(raw);providers.push(body);
  if(!['modelo-a','modelo-b'].includes(body.model)){res.writeHead(400).end('modelo nao autorizado na fixture');return}
  res.writeHead(200,{'Content-Type':'text/event-stream'});res.end(`data: ${JSON.stringify({choices:[{delta:{content:'Resposta estrita '+providers.length}}]})}\n\ndata: [DONE]\n\n`);
 })});fixture.listen(0,'127.0.0.1');await once(fixture,'listening');
 const logs=createWriteStream(ev+'/browser-vite.log');
 vite=spawn(process.execPath,[repo+'/platform/node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5213','--strictPort'],{cwd:repo+'/platform/apps/workbench-v2',windowsHide:true,stdio:['ignore','pipe','pipe'],env:{...process.env,AGENTE_WINDOW_DATA_DIR:root+'/data',AGENTE_WINDOW_PROVIDERS_PATH:root+'/providers.json',AGENTE_WINDOW_SETTINGS_PATH:root+'/settings.json',AGENTE_WINDOW_PERSONALIZACOES_PATH:root+'/personalizacoes.json',FS_TEST_ROOT:root}});
 vite.stdout.pipe(logs);vite.stderr.pipe(logs);
 let ready=false;for(let i=0;i<150;i++){try{if((await fetch(base)).ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,200))}if(!ready)throw Error('Vite indisponivel');
 browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--disable-gpu']});
 const context=await browser.newContext({viewport:{width:1400,height:900}});const page=await context.newPage();
 const requests=[];page.on('request',req=>{if(req.url().endsWith('/api/agir')&&req.method()==='POST')requests.push(req.postDataJSON())});
 await page.goto(base);await page.getByRole('textbox',{name:'Mensagem para a nova sessão'}).waitFor();
 const put=await page.request.put(base+'/api/providers',{headers:{Origin:base,'Sec-Fetch-Site':'same-origin'},data:{ativo:'openai-compat',provedores:{'openai-compat':{nome:'Sonda local',baseUrl:`http://127.0.0.1:${fixture.address().port}/v1`,modelo:'modelo-b',modelosHabilitados:['modelo-a','modelo-b'],apiKey:'fixture'}}}});
 if(!put.ok())throw Error('config fixture '+await put.text());
 await page.getByTestId('landing-modelo-topo').click();await page.getByRole('menuitemradio',{name:/modelo-a/}).click();
 await page.getByRole('textbox',{name:'Mensagem para a nova sessão'}).fill('primeiro envio sonda independente');
 await page.getByRole('button',{name:'Enviar mensagem',exact:true}).click();
 await page.getByText('Resposta estrita 1',{exact:true}).waitFor();
 const prefs=await page.evaluate(()=>({modelos:localStorage.getItem('agente-window:model-by-chat:v3'),modos:localStorage.getItem('agente-window:mode-by-chat:v1')}));
 const estado1=await page.locator('.chat-input-stack').innerText();
 const editor=page.locator('.chat-input-stack textarea');await editor.fill('segundo envio deve manter o modelo escolhido');await editor.press('Enter');
 await page.getByText('Resposta estrita 2',{exact:true}).waitFor();
 resultados.selecao={modelosRemotos:providers.slice(0,2).map(x=>x.model),selecoesEnviadas:requests.slice(0,2).map(x=>x.modelSelection),preferencias:prefs,composerAposPrimeiro:estado1,criterio:'modelo-a nos dois envios, selecao persistida no chat'};
 await page.screenshot({path:ev+'/sonda-selecao-apos-segundo.png'});
 await page.reload();await page.locator('.chat-input-stack textarea').waitFor();
 resultados.selecao.composerDepoisF5=await page.locator('.chat-input-stack').innerText();
 // Nova conversa com gate na publicacao de mensagens do CLIENTE.
 await page.locator('.sessions-sidebar').getByRole('button',{name:'Nova sessão',exact:true}).click();
 let release;const gate=new Promise(r=>release=r);let held;const sawHold=new Promise(r=>held=r);const postUser=[];
 await page.route('**/api/sessions',async route=>{const req=route.request();let b;try{b=req.postDataJSON()}catch{};
  if(req.method()==='PUT'&&b?.session?.chats?.some(c=>c.messages?.some(m=>m.role==='user'&&m.content.includes('mensagem com ACK retido')))){postUser.push(b);held();await gate;await route.continue();return}await route.continue();});
 const before=providers.length;await page.getByRole('textbox',{name:'Mensagem para a nova sessão'}).fill('mensagem com ACK retido');await page.getByRole('button',{name:'Enviar mensagem',exact:true}).click();
 await sawHold;
 // Aguarda a chegada EFETIVA de resposta de provedor, nao sleep como prova.
 let respondeu=false;try{await page.getByText('Resposta estrita '+(before+1),{exact:true}).waitFor({timeout:8000});respondeu=true}catch{}
 const list=await page.request.get(base+'/api/sessions',{headers:{Origin:base,'Sec-Fetch-Site':'same-origin'}});const persisted=await list.json();
 resultados.ack={providerRespondeuAntesDeLiberarACK:respondeu,chamadasDuranteGate:providers.length-before,putsRetidos:postUser.length,listagemStatus:list.status(),listagemChaves:Object.keys(persisted),conversasServidor:persisted.sessions?.map(s=>({id:s.id,conteudo:s.chats?.flatMap(c=>c.messages?.map(m=>m.content))})),criterio:'nao admitir/limpar rascunho antes de mensagem confirmada; verificar persistencia server-side'};
 await page.screenshot({path:ev+'/sonda-ack-retido.png'});await writeFile(ev+'/sondas-browser.json',JSON.stringify(resultados,null,2));release();await page.unrouteAll({behavior:'wait'});
 const antesWorkspace=providers.length;const antesRun=requests.length;
 const projeto=root+'/projeto-local';await mkdir(projeto,{recursive:true});
 await page.locator('.sessions-sidebar').getByRole('button',{name:'Nova sessão',exact:true}).click();
 await page.getByTestId('contexto-workspace').click();await page.getByRole('button',{name:'Digitar caminho',exact:true}).click();
 await page.getByRole('combobox',{name:'Caminho manual do workspace'}).fill(projeto);
 await page.getByRole('button',{name:'Usar pasta',exact:true}).click();
 await page.getByRole('button',{name:/Workspace atual:/}).filter({hasText:'projeto-local'}).waitFor();
 await page.getByRole('button',{name:'Modo: Agente',exact:true}).click();await page.getByRole('menuitemradio',{name:'Planejar',exact:true}).click();
 await page.getByRole('textbox',{name:'Mensagem para a nova sessão'}).fill('workspace escolhido Planejar');
 await page.getByRole('button',{name:'Enviar mensagem',exact:true}).click();
 await page.getByText('Resposta estrita '+(antesWorkspace+1),{exact:true}).waitFor();
 const composerPlanejar=await page.locator('.chat-input-stack').innerText();
 await page.locator('.chat-input-stack textarea').fill('segundo envio deve continuar Planejar');await page.locator('.chat-input-stack textarea').press('Enter');
 await page.getByText('Resposta estrita '+(antesWorkspace+2),{exact:true}).waitFor();
 resultados.modoWorkspace={modosPedidos:requests.slice(antesRun).map(x=>x.mode),composerAposPrimeiro:composerPlanejar,criterio:'plan continua plan no chat e no segundo run'};
 await page.screenshot({path:ev+'/sonda-modo-planejar-perdido.png'});
 await writeFile(ev+'/sondas-browser.json',JSON.stringify(resultados,null,2));
 console.log(JSON.stringify(resultados,null,2));
}catch(error){resultados.erro=String(error.stack||error);await writeFile(ev+'/sondas-browser.json',JSON.stringify(resultados,null,2));throw error}
finally{if(browser)await browser.close();if(vite&&vite.exitCode===null){const stopped=once(vite,'exit');vite.kill('SIGKILL');await stopped}if(fixture)await new Promise(r=>fixture.close(r))}




