import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const {chromium,expect}=createRequire('C:/Users/Usuario/Desktop/arena/agente_window/platform/package.json')('@playwright/test');
const browser=await chromium.launch();
const page=await browser.newPage({viewport:{width:1440,height:900}});
const root=fileURLToPath(new URL('../lateral-direita-1.135/fixture/',import.meta.url));
const side=page.getByTestId('side-bar');
const suffix=String(Date.now());
const folder='explorer-'+suffix;
const first='created-'+suffix+'.txt';
const renamed='renamed-'+suffix+'.txt';
const row=name=>side.getByRole('treeitem',{name,exact:true});
const input=side.getByTestId('explorer-inline-input');
async function create(control,name){
 await side.getByRole('button',{name:/^Explorer Section:/}).hover();
 await side.getByTestId(control).click();
 await input.fill(name); await input.press('Enter');
 await expect(row(name)).toBeVisible();
}
async function remove(target){
 await row(target).click();
 await page.keyboard.press('Delete');
 const dialog=page.getByTestId('explorer-delete-confirm');
 await expect(dialog).toBeVisible();
 await dialog.getByRole('button',{name:'Cancelar'}).click();
 await expect(row(target)).toBeVisible();
 await page.keyboard.press('Delete');
 await dialog.getByRole('button',{name:'Excluir permanentemente'}).click();
 await expect(row(target)).toHaveCount(0);
}
try {
 await page.goto('http://127.0.0.1:5198');
 await page.getByText('Sidebar fixture session',{exact:true}).first().click();
 await expect(row('example.txt')).toBeVisible({timeout:20000});
 const titleMenu=side.getByRole('button',{name:'Views and More Actions...'});
 await titleMenu.click();
 await page.getByRole('menuitemcheckbox',{name:'Open Editors'}).click();
 await expect(side.getByRole('button',{name:'Open Editors Section'})).toBeVisible();
 console.log('PASS menu do cabeçalho alterna Open Editors');
 await create('explorer-new-folder',folder);
 await row('example.txt').click();
 await create('explorer-new-file',first);
 await row(first).click();
 await page.keyboard.press('F2');
 await input.fill(renamed); await input.press('Enter');
 await expect(row(renamed)).toBeVisible();
 expect(await fs.stat(root+renamed).then(v=>v.isFile())).toBe(true);
 await row(renamed).click(); await page.keyboard.press('Control+c');
 await row(folder).click(); await page.keyboard.press('Control+v');
 await expect.poll(()=>fs.stat(root+folder+'/'+renamed).then(()=>true,()=>false)).toBe(true);
 await row('example.txt').click();
 const toMove='move-'+suffix+'.txt';
 await create('explorer-new-file',toMove);
 await row(toMove).click(); await page.keyboard.press('Control+x');
 await row(folder).click(); await page.keyboard.press('Control+v');
 await expect.poll(()=>fs.stat(root+folder+'/'+toMove).then(()=>true,()=>false)).toBe(true);
 expect(await fs.stat(root+toMove).then(()=>true,()=>false)).toBe(false);
 await remove(folder);
 expect(await fs.stat(root+folder).then(()=>true,()=>false)).toBe(false);
 await remove(renamed);
 console.log('PASS criar, renomear, copiar, mover e excluir arquivo/pasta pelo Explorer com efeito verificado no disco');
} catch (error) {
 console.error((await page.locator('body').innerText()).slice(0,2700));
 await page.screenshot({path:fileURLToPath(new URL('falha-explorer.png',import.meta.url))});
 throw error;
} finally {await browser.close();}
