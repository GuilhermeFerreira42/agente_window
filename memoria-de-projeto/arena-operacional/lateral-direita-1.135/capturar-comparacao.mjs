import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const {chromium,expect}=createRequire('C:/Users/Usuario/Desktop/agente_window/arena/agente_window/platform/package.json')('@playwright/test');
const path=name=>fileURLToPath(new URL(name,import.meta.url));
const official=await chromium.connectOverCDP('http://127.0.0.1:9334');
const real=official.contexts().flatMap(c=>c.pages()).find(page=>page.url().includes('/workbench/'));
const chromiumBrowser=await chromium.launch();
const app=await chromiumBrowser.newPage({viewport:{width:1440,height:900}});
const pane=app.getByTestId('side-bar');
const officialPane=real.locator('.part.sidebar:visible');
try {
 await real.setViewportSize({width:1440,height:900});
 await app.goto('http://127.0.0.1:5198');
 await app.getByText('Sidebar fixture session',{exact:true}).first().click();
 await expect(pane.getByRole('treeitem',{name:'example.txt',exact:true})).toBeVisible({timeout:20000});
 const sash=app.getByTestId('side-bar-sash');
 const before=await sash.boundingBox();
 const diff=296-(await pane.boundingBox()).width;
 await app.mouse.move(before.x+before.width/2,before.y+240);await app.mouse.down();
 await app.mouse.move(before.x+before.width/2-diff,before.y+240,{steps:4});await app.mouse.up();
 await expect.poll(async()=>Math.round((await pane.boundingBox()).width)).toBe(296);
 for (const [label,key,id] of [['Explorer','E','explorer'],['Search','F','search'],['Source Control','G','scm']]) {
  await real.keyboard.press('Control+Shift+'+key);
  await officialPane.getByText(label,{exact:true}).first().waitFor();
  if (await pane.getAttribute('data-active-view')!==id) await app.locator('[data-testid="activity-bar-item"][data-view-id="'+id+'"]').click();
  await expect(pane).toHaveAttribute('data-active-view',id);
  if(id==='search'){
   for (const [item,isApp] of [[pane,true],[officialPane,false]]) {
    const input=isApp?item.getByRole('textbox',{name:'Search',exact:true}):item.locator('.search-widget textarea').first();
    if(isApp){
     const replace=item.getByRole('button',{name:'Toggle Replace'});
     if(await replace.getAttribute('aria-expanded')==='true') await replace.click();
     const details=item.getByRole('button',{name:'Toggle Search Details'});
     if(await details.getAttribute('aria-expanded')==='true') await details.click();
    }
    await input.fill('Agent Window');await input.press('Enter');
    await item.getByText('example.txt',{exact:true}).filter({visible:true}).first().waitFor({timeout:10000});
   }
  }
  if(id==='scm'){
   await officialPane.getByText('Changes',{exact:true}).first().waitFor();
   await pane.getByTestId('scm-list').waitFor();
  }
  if(id==='explorer'){
   await real.mouse.move(1280,83);
   await app.mouse.move(1280,83);
  }
  console.log(label,JSON.stringify({official:await officialPane.boundingBox(),app:await pane.boundingBox()}));
  await officialPane.screenshot({path:path('oficial-'+id+'.png')});
  await pane.screenshot({path:path('candidato-'+id+'.png')});
 }
 await real.keyboard.press('Control+Shift+E');
 await app.locator('[data-testid="activity-bar-item"][data-view-id="explorer"]').click();
 for(const [page,locator,name] of [[real,officialPane,'oficial'],[app,pane,'candidato']]){
  await locator.getByText('example.txt',{exact:true}).filter({visible:true}).first().click({button:'right'});
  const menu=page.getByRole('menu').filter({visible:true}).last();
  await menu.screenshot({path:path(name+'-menu.png'),timeout:5000});
  await page.keyboard.press('Escape');
 }
 for(const [locator,name] of [[app.locator('.sidebar-resize-handle'),'esquerda'],[sash,'direita']]){
  const box=await locator.boundingBox();
  await app.mouse.move(box.x+box.width/2,box.y+175);
  await expect.poll(()=>locator.evaluate(el=>getComputedStyle(el).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)');
  await app.screenshot({path:path('candidato-sash-'+name+'.png'),clip:{x:Math.floor(box.x)-36,y:Math.floor(box.y)+135,width:74,height:116}});
  console.log('sash '+name,JSON.stringify({width:box.width,style:await locator.evaluate(el=>{const s=getComputedStyle(el);return {cursor:s.cursor,transition:s.transition,color:s.backgroundColor};})}));
 }
} finally {await chromiumBrowser.close(); await official.close();}

