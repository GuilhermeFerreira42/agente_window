import {createRequire} from 'node:module';
const {chromium,expect}=createRequire('C:/Users/Usuario/Desktop/arena/agente_window/platform/package.json')('@playwright/test');
const browser=await chromium.launch();
const page=await browser.newPage({viewport:{width:1440,height:900}});
try{
 await page.goto('http://127.0.0.1:5198/');
 await page.getByText('Sidebar fixture session',{exact:true}).first().click();
 const side=page.getByTestId('side-bar');
 if(await side.getAttribute('data-active-view')!=='explorer') await page.locator('[data-testid="activity-bar-item"][data-view-id="explorer"]').click();
 await side.getByRole('treeitem',{name:'example.txt',exact:true}).click();
 const editor=page.getByTestId('center-code-editor');
 await expect(editor.locator('.view-lines').first()).toContainText('Agent Window');
 await page.getByRole('button',{name:'Dividir editor',exact:true}).click();
 const other=editor.locator('.center-split-pane');
 await expect(other).toBeVisible();
 await expect(other.locator('.view-lines')).toContainText('Agent Window');
 const sash=page.locator('.panel-resize-handle');
 const box=await sash.boundingBox();
 await page.mouse.move(box.x+1,box.y+100);
 await page.mouse.down(); await page.mouse.move(box.x+73,box.y+100,{steps:8}); await page.mouse.up();
 await expect.poll(async()=>Math.abs((await sash.boundingBox()).x-box.x)).toBeGreaterThan(40);
 await sash.dblclick();
 await expect.poll(()=>page.locator('[data-panel-size]').evaluateAll(panels=>panels.slice(0,2).map(panel=>Math.round(Number(panel.getAttribute('data-panel-size')))))).toEqual([50,50]);
 await expect(other.locator('.view-lines')).toContainText('Agent Window');
 await expect(editor.locator('.monaco-editor:visible')).toHaveCount(2);
 console.log('PASS Split Editor preserva os dois grupos e o conteúdo após arraste e restauração do Monaco');
}finally{await browser.close();}
