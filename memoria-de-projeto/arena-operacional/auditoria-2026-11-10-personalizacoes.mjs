import {createRequire} from 'node:module';
const {chromium,expect}=createRequire('C:/Users/Usuario/Desktop/arena/agente_window/platform/package.json')('@playwright/test');
const browser=await chromium.launch();
const page=await browser.newPage({viewport:{width:1440,height:900}});
try {
 await page.goto('http://127.0.0.1:5198');
 await page.getByText(/Old session landing-test/).first().click();
 const shortcuts=page.getByRole('region',{name:'Atalhos de Personalizações'});
 const toggle=shortcuts.getByRole('button',{name:'Personalizações',exact:true});
 if(await toggle.getAttribute('aria-expanded')==='false') await toggle.click();
 await shortcuts.getByRole('button',{name:'Habilidades',exact:true}).click();
 const modal=page.getByRole('dialog',{name:'Personalizações do Agent Window'});
 await expect(modal.getByRole('button',{name:'Nova habilidade',exact:true})).toBeVisible();
 await modal.getByRole('button',{name:'Nova habilidade',exact:true}).click();
 await expect(modal.getByRole('form',{name:'Criar habilidade'})).toBeVisible();
 await modal.getByRole('navigation').getByRole('button',{name:/Ferramentas/}).click();
 await expect(modal.getByText('Ferramentas disponíveis',{exact:true})).toBeVisible();
 await modal.getByRole('button',{name:'Fechar Personalizações'}).click();
 await expect(modal).toBeHidden();
 console.log('PASS Fatia 14: navegação real em Personalizações, formulário de habilidades, catálogo de ferramentas e fechar modal');
} finally { await browser.close(); }
