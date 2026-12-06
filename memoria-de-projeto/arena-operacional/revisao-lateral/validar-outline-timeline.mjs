import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const {chromium,expect}=createRequire('C:/Users/Usuario/Desktop/arena/agente_window/platform/package.json')('@playwright/test');
const browser=await chromium.launch();
const page=await browser.newPage({viewport:{width:1440,height:900}});
const name='outline-review-'+Date.now()+'.ts';
const path=fileURLToPath(new URL('../lateral-direita-1.135/fixture/'+name,import.meta.url));
await fs.writeFile(path,'export function reviewSidebar() { return 1; }\n');
try{
 await page.goto('http://127.0.0.1:5198/');
 await page.getByText('Sidebar fixture session',{exact:true}).first().click();
 const side=page.getByTestId('side-bar');
 if(await side.getAttribute('data-active-view')!=='explorer') await page.locator('[data-testid="activity-bar-item"][data-view-id="explorer"]').click();
 await side.getByRole('treeitem',{name:name,exact:true}).click();
 const outline=side.getByRole('button',{name:'Outline Section'});
 if(await outline.getAttribute('aria-expanded')==='false') await outline.click();
 await expect(side.getByText('reviewSidebar',{exact:true})).toBeVisible({timeout:20000});
 await side.getByText('reviewSidebar',{exact:true}).click();
 await side.getByRole('treeitem',{name:'example.txt',exact:true}).click();
 const timeline=side.getByRole('button',{name:'Timeline Section'});
 if(await timeline.getAttribute('aria-expanded')==='false') await timeline.click();
 await expect(side.getByText('Commit from Agent Window',{exact:true}).first()).toBeVisible({timeout:15000});
 console.log('PASS Outline revela símbolo TypeScript e Timeline lista commits reais do arquivo ativo');
}finally{await browser.close();await fs.unlink(path);}
