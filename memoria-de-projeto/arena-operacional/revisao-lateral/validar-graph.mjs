import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root = fileURLToPath(new URL('../lateral-direita-1.135/fixture/graph-'+Date.now()+'/',import.meta.url));
await fs.mkdir(root,{recursive:true});
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
const {chromium,expect}=createRequire('C:/Users/Usuario/Desktop/arena/agente_window/platform/package.json')('@playwright/test');
git('init','-q','-b','main');
git('config','user.name','Fixture');
git('config','user.email','fixture@example.invalid');
await fs.writeFile(root+'graph.txt','baseline\n');
git('add','graph.txt');
git('commit','-qm','Graph baseline');
git('checkout','-qb','feature');
await fs.writeFile(root+'feature.txt','branch\n');
git('add','feature.txt');
git('commit','-qm','Graph feature');
git('checkout','-q','main');
await fs.writeFile(root+'main.txt','main\n');
git('add','main.txt');
git('commit','-qm','Graph main');
const browser=await chromium.launch();
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[];
page.on('pageerror', error=>errors.push(error.message));
try{
 const base='http://127.0.0.1:5198';
 const id='graph-fixture-'+Date.now();
 const session=await page.request.put(base+'/api/sessions',{
  headers:{Origin:base,'Sec-Fetch-Site':'same-origin'},
  data:{session:{id,title:id,workspace:'graph fixture',workspacePath:root.replace(/[\\/]$/,''),worktreePath:null,section:'today',status:'completed',updated:'agora',diffAdded:0,diffRemoved:0,branch:null,mainChatId:id+'-chat',persistenceRevision:Date.now(),chats:[{id:id+'-chat',title:'Main',status:'completed',messages:[]}]}}
 });
 expect(session.status()).toBe(200);
 await page.goto(base);
 await page.getByText(id,{exact:true}).first().click();
 await page.locator('[data-testid="activity-bar-item"][data-view-id="scm"]').click();
 const side=page.getByTestId('side-bar');
 await expect(side.getByTestId('scm-empty')).toBeVisible();
 const graph=side.getByRole('region',{name:'Repository History'});
 await expect(graph.getByText('Graph main',{exact:true})).toBeVisible();
 git('merge','--no-ff','-m','Graph merge','feature');
 const merge=graph.locator('li[data-parent-count="2"]').filter({hasText:'Graph merge'});
 await expect(merge).toBeVisible({timeout:20000});
 expect(await merge.locator('svg path').count()).toBeGreaterThanOrEqual(2);
 await side.screenshot({path:fileURLToPath(new URL('candidato-graph-merge.png',import.meta.url))});
 await graph.getByRole('button',{name:'Graph',exact:true}).click();
 await expect(merge).toHaveCount(0);
 await graph.getByRole('button',{name:'Graph',exact:true}).click();
 await expect(merge).toBeVisible();
 expect(errors).toEqual([]);
 console.log('PASS SCM sem alterações e grafo de merge com dois pais após Git externo, sem F5');
}finally{await browser.close();}
