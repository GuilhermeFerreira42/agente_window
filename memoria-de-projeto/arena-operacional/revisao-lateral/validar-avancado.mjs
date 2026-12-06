import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const {chromium,expect}=createRequire('C:/Users/Usuario/Desktop/arena/agente_window/platform/package.json')('@playwright/test');
const browser=await chromium.launch();
const page=await browser.newPage({viewport:{width:1440,height:900}});
const root=fileURLToPath(new URL('../lateral-direita-1.135/fixture/',import.meta.url));
const out=name=>fileURLToPath(new URL(name,import.meta.url));
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
const external=(path,value)=>execFileSync(process.execPath,['-e','require("node:fs").writeFileSync(process.argv[1],process.argv[2])',root+path,value]);
const pass=name=>console.log('PASS '+name);
const side=page.getByTestId('side-bar');
const activate=async id=>{
 if (await side.getAttribute('data-active-view')!==id) await page.locator('[data-testid="activity-bar-item"][data-view-id="'+id+'"]').click();
 await expect(side).toHaveAttribute('data-active-view',id);
};
const file= name => side.getByRole('treeitem',{name,exact:true});
const errors=[];
page.on('pageerror', e=>errors.push(e.message));
let currentSocket;
let connections=0;
await page.routeWebSocket('**/fs/watch', route=>{
 connections++; currentSocket=route; route.connectToServer();
});
try {
 const suffix=String(Date.now());
 const main=git('branch','--show-current');
 const conflictBranch='fixture-conflict-'+suffix;
 external('conflict.txt','base\n');
 git('add','--','conflict.txt');git('commit','-qm','Conflict base '+suffix);
 git('switch','-c',conflictBranch);
 external('conflict.txt','incoming\n');
 git('add','--','conflict.txt');git('commit','-qm','Conflict incoming');
 git('switch',main);
 external('conflict.txt','current\n');
 git('add','--','conflict.txt');git('commit','-qm','Conflict current');
 external('dirty.txt','guardtarget\n');
 external('.gitignore','ignored-fixture.txt\n');
 external('ignored-fixture.txt','hiddenneedle\n');
 const base='http://127.0.0.1:5198';
 const id='advanced-sidebar-fixture-'+suffix, chat=id+'-chat', title='Advanced Sidebar '+suffix;
 const session=await page.request.put(base+'/api/sessions',{
   headers:{Origin:base,'Sec-Fetch-Site':'same-origin'},
   data:{session:{id,title,workspace:'fixture',workspacePath:root.replace(/[\\/]$/,''),worktreePath:null,section:'today',status:'completed',updated:'agora',diffAdded:0,diffRemoved:0,branch:null,mainChatId:chat,persistenceRevision:Date.now(),chats:[{id:chat,title:'Main',status:'completed',messages:[]}]}}
 });
 expect(session.status()).toBe(200);
 await page.goto(base);
 await page.getByText(title,{exact:true}).first().click();
 await expect(file('dirty.txt')).toBeVisible({timeout:20000});
 const before=connections;
 expect(before).toBeGreaterThan(0);
 await currentSocket.close({code:1001,reason:'simulated disconnect'});
 external('reconnected-'+suffix+'.txt','write during disconnect');
 await expect.poll(()=>connections).toBeGreaterThan(before);
 await expect(file('reconnected-'+suffix+'.txt')).toBeVisible();
 pass('Explorer recupera a listagem após desconexão sem recarregar a página');
 await file('dirty.txt').dblclick();
 const code=page.locator('.monaco-editor:visible .view-lines').first();
 await expect(code).toContainText('guardtarget',{timeout:20000});
 await code.click();
 await page.keyboard.press('End');
 await page.keyboard.insertText(' unsaved draft');
 await expect(code).toContainText('unsaved draft');
 await activate('search');
 const search=side.getByRole('textbox',{name:'Search',exact:true});
 const results=side.getByTestId('explorer-search-results');
 await search.fill('hiddenneedle');
 await expect(side.getByText(/No results found/)).toBeVisible();
 await side.getByRole('button',{name:'Toggle Search Details'}).click();
 await side.getByRole('checkbox',{name:'Use Git Ignore Files'}).click();
 await expect(results.getByText('ignored-fixture.txt',{exact:true})).toBeVisible();
 await search.fill('guardtarget');
 await expect(results.getByText('dirty.txt',{exact:true})).toBeVisible();
 if (!(await side.getByRole('textbox',{name:'Replace',exact:true}).isVisible())) await side.getByRole('button',{name:'Toggle Replace'}).click();
 await side.getByRole('textbox',{name:'Replace',exact:true}).fill('overwrite');
 await side.getByRole('button',{name:'Replace All',exact:true}).click();
 await page.getByRole('dialog').getByRole('button',{name:/^Replace/}).click();
 await expect(side.getByText(/alterações não salvas/)).toBeVisible();
 expect(await fs.readFile(root+'dirty.txt','utf8')).toBe('guardtarget\n');
 await expect(code).toContainText('unsaved draft');
 await code.click();
 await page.keyboard.press('Control+a');
 await page.keyboard.insertText('guardtarget\n');
 await expect(code).not.toContainText('unsaved draft');
 const save = page.waitForResponse(response=>response.url().endsWith('/fs/write')&&response.request().method()==='POST');
 await page.keyboard.press('Control+s');
 expect((await save).status()).toBe(204);
 pass('Search respeita .gitignore e preserva rascunho do Monaco e arquivo em disco');

 await activate('scm');
 const scm=side.getByTestId('scm-list');
 const dirtyRow=scm.getByRole('treeitem',{name:/dirty.txt, Untracked/});
 await dirtyRow.hover();
 await dirtyRow.getByRole('button',{name:'Stage Changes'}).click();
 const staged=scm.getByRole('treeitem',{name:/dirty.txt, Index Added/});
 await staged.hover();
 await staged.getByRole('button',{name:'Unstage Changes'}).click();
 await dirtyRow.hover();
 await dirtyRow.getByRole('button',{name:'Discard Changes'}).click();
 await page.keyboard.press('Escape');
 expect(await fs.readFile(root+'dirty.txt','utf8')).toBe('guardtarget\n');
 pass('SCM stage e unstage pela interface, com cancelamento de descarte');
 await side.getByRole('button',{name:'Repository Actions'}).click();
 await side.getByRole('combobox',{name:'Branch',exact:true}).selectOption(conflictBranch);
 await side.getByRole('button',{name:'Merge',exact:true}).click();
 await expect(scm.getByRole('treeitem',{name:/conflict.txt, Conflict/})).toBeVisible({timeout:12000});
 await side.getByRole('button',{name:'Abort Merge'}).click();
 await page.getByRole('dialog').getByRole('button',{name:'Confirmar'}).click();
 await expect(side.getByRole('button',{name:'Abort Merge'})).toHaveCount(0);
 expect(await fs.readFile(root+'conflict.txt','utf8')).toMatch(/^current/);
 pass('SCM merge com conflito, identificação do arquivo e cancelamento confirmado do merge');

 const remoteName='sidebar-fixture-revision';
 try { git('remote','get-url',remoteName); } catch { git('remote','add',remoteName,'https://localhost:9448/sandbox.git'); }
 git('config','http.sslBackend','openssl');
 git('config','http.sslCAInfo',out('remote/cert.pem'));
 await side.getByRole('button',{name:'Refresh Source Control'}).click();
 if (!(await side.getByRole('combobox',{name:'Remote',exact:true}).isVisible())) await side.getByRole('button',{name:'Repository Actions'}).click();
 await side.getByRole('combobox',{name:'Remote',exact:true}).selectOption(remoteName);
 await side.getByRole('button',{name:'Push',exact:true}).click();
 await page.getByRole('dialog').getByRole('button',{name:'Confirmar'}).click();
 const bare=out('remote/sandbox.git');
 const remoteHead=()=>{ try{return git('--git-dir='+bare,'rev-parse','--verify','refs/heads/'+main);}catch{return '';} };
 await expect.poll(remoteHead,{timeout:15000}).toBe(git('rev-parse','HEAD'));
 const other=out('remote/other-'+suffix); const remoteFile='from-remote-'+suffix+'.txt';
 git('clone','-q','-b',main,bare,other);
 await fs.writeFile(other+'/'+remoteFile,'remote fixture\n');
 git('-C',other,'add','--',remoteFile);
 git('-C',other,'-c','user.name=Fixture','-c','user.email=fixture@example.invalid','commit','-qm','From remote');
 git('-C',other,'push','-q','origin',main);
 await side.getByRole('button',{name:'Fetch',exact:true}).click();
 await expect.poll(()=>git('rev-parse','refs/remotes/'+remoteName+'/'+main),{timeout:15000}).toBe(remoteHead());
 await side.getByRole('button',{name:'Pull',exact:true}).click();
 await expect.poll(()=>git('rev-parse','HEAD'),{timeout:15000}).toBe(remoteHead());
 expect(await fs.readFile(root+remoteFile,'utf8')).toMatch(/remote fixture/);
 pass('Push confirmado, Fetch e Pull fast-forward pelo Git do servidor via HTTPS descartável');
 expect(errors).toEqual([]);
 console.log('PASS zero page errors');
} catch (e) {
 await page.screenshot({path:out('falha-avancado.png')});
 console.error('ERRORS',errors, 'BODY', (await page.locator('body').innerText()).slice(0,2200));
 throw e;
} finally { await browser.close(); }





