import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
const home = 'C:/Users/Usuario/Desktop/arena/';
const {_electron} = createRequire(home+'agente_window/platform/package.json')('playwright');
const output = home+'arena-operacional/revisao-lateral/';
const portable = output+'official-isolated';
const profile = portable+'/user-data';
await fs.mkdir(profile+'/User',{recursive:true});
await fs.writeFile(profile+'/User/settings.json', JSON.stringify({
 'workbench.sideBar.location':'right','workbench.colorTheme':'Dark Modern',
 'workbench.startupEditor':'none','workbench.secondarySideBar.defaultVisibility':'hidden',
 'security.workspace.trust.enabled':false,'window.restoreWindows':'none',
 'chat.disableAIFeatures':true,'update.mode':'none','telemetry.telemetryLevel':'off'
}));
const app = await _electron.launch({
 executablePath: home+'arena-operacional/referencia-1.135/portable/Code.exe',
 env: {...process.env,VSCODE_PORTABLE:portable},
 args: ['--user-data-dir',profile,'--extensions-dir',output+'official-extensions',
 '--new-window',home+'arena-operacional/lateral-direita-1.135/fixture'],
});
try {
 const page=await app.firstWindow();
 await page.setViewportSize({width:1440,height:900});
 const panel=page.locator('.part.sidebar:visible');
 await panel.waitFor({timeout:15000});
 const modal=page.getByRole('button',{name:'Close',exact:true}).filter({visible:true});
 if(await page.getByText('Continue without Signing In',{exact:true}).isVisible()) {
   if(await modal.count()) await modal.last().click();
   else await page.keyboard.press('Escape');
 }
 const box=await panel.boundingBox();
 const x=box.x, y=box.y+120;
 if(box.x>720) {
   const sash=await page.locator('.monaco-sash.vertical').evaluateAll((nodes,x)=>nodes.map(node=>node.getBoundingClientRect()).filter(r=>r.height>200).sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x))[0]?.x,x);
   if(sash!==undefined) {
     await page.mouse.move(sash+2,y); await page.mouse.down(); await page.mouse.move(sash+2+box.width-289,y,{steps:12}); await page.mouse.up();
   }
 }
 for(const [name,key,id] of [['Explorer','E','explorer'],['Search','F','search'],['Source Control','G','scm']]){
   await page.keyboard.press('Control+Shift+'+key);
   await panel.getByText(name,{exact:true}).first().waitFor({timeout:10000});
   if(id==='explorer'){
     const nested=panel.getByText('nested',{exact:true}).first();
     const row=nested.locator('xpath=ancestor::*[@role="treeitem"][1]');
     if(await row.getAttribute('aria-expanded')==='false') await row.locator('.monaco-tl-twistie').click();
     await nested.hover({timeout:4000}).catch(()=>{});
   }
   if(id==='search'){
     await panel.locator('.search-widget textarea').first().fill('needle');
     await panel.locator('.search-widget textarea').first().press('Enter');
   }
   if(id==='scm') await panel.getByText('Graph',{exact:true}).first().waitFor({timeout:15000});
   const dimensions=await panel.boundingBox();
   const metrics=await panel.locator('.pane-header,.monaco-list-row,.search-widget textarea,.monaco-tl-indent,.scm-editor textarea').evaluateAll(rows=>rows.filter(r=>r.getClientRects().length).slice(0,10).map(r=>[r.className,r.getBoundingClientRect().height]));
   console.log(id,dimensions,JSON.stringify(metrics));
   await panel.screenshot({path:output+'oficial-'+id+'.png'});
   if(id==='explorer'){
     await panel.getByText('example.txt',{exact:true}).first().click({button:'right'});
     await page.getByRole('menu').filter({visible:true}).last().screenshot({path:output+'oficial-menu.png',timeout:3000}).catch(()=>{});
     await page.keyboard.press('Escape');
   }
 }
} finally {
 await app.close();
}
