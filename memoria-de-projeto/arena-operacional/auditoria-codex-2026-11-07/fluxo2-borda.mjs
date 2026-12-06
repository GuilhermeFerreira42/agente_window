import { createRequire } from 'node:module';
import {fileURLToPath} from 'node:url';import path from 'node:path';import {readFileSync,writeFileSync} from 'node:fs';
const require=createRequire('C:/Users/Usuario/Desktop/agente_window/arena/agente_window/platform/package.json');const {chromium,expect}=require('@playwright/test');
const root=path.dirname(fileURLToPath(import.meta.url));const file=path.join(root,'testes/workspace/codigo.ts');const b=await chromium.launch({headless:true});const p=await b.newPage({viewport:{width:1600,height:1000}});p.setDefaultTimeout(30000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
try{
await p.goto('http://127.0.0.1:5199');await p.locator('.session-row').filter({hasText:'Auditoria 1'}).click();
for(const mode of ['anexo','maximizado'])for(const choice of ['Salvar','Não Salvar','Cancelar']){
await p.getByText('codigo.ts',{exact:true}).dblclick();
await expect(p.locator('[data-testid="center-code-editor"] .monaco-editor textarea').first()).toBeVisible();
if(mode==='maximizado' && await p.getByRole('button',{name:'Maximizar editor',exact:true}).count())await p.getByRole('button',{name:'Maximizar editor',exact:true}).click();
if(mode==='anexo' && await p.getByRole('button',{name:'Restaurar editor',exact:true}).count())await p.getByRole('button',{name:'Restaurar editor',exact:true}).click();
const before=readFileSync(file,'utf8');const marker=`// ${mode}-${choice}-${Date.now()}`;
await p.locator('[data-testid="center-code-editor"] .monaco-editor textarea').first().focus();await p.keyboard.press('Control+End');await p.keyboard.insertText('\n'+marker);
await expect(p.getByRole('tab',{name:'codigo.ts (alterações não salvas)',exact:true})).toBeVisible();
await p.getByRole('button',{name:'Close (unsaved) codigo.ts',exact:true}).click();await expect(p.getByTestId('center-save-dialog')).toBeVisible();
await p.getByTestId('center-save-dialog').getByRole('button',{name:choice,exact:true}).click();
await expect(p.getByTestId('center-save-dialog')).toHaveCount(0);
if(choice==='Cancelar'){
await expect(p.getByRole('tab',{name:'codigo.ts (alterações não salvas)',exact:true})).toBeVisible();expect(readFileSync(file,'utf8')).toBe(before);
await expect(p.locator('.monaco-editor .view-lines').first()).toContainText(marker);
await p.getByRole('button',{name:'Close (unsaved) codigo.ts',exact:true}).click();await p.getByTestId('center-save-dialog').getByRole('button',{name:'Não Salvar',exact:true}).click();
}else{
await expect(p.getByRole('tab',{name:/^codigo.ts/})).toHaveCount(0);
if(choice==='Salvar')expect(readFileSync(file,'utf8')).toContain(marker);else expect(readFileSync(file,'utf8')).toBe(before);
}
console.log('PASS',mode,choice,'aba/modelo/disco');
}
await p.getByText('codigo.ts',{exact:true}).dblclick();await p.getByRole('button',{name:'Dividir editor',exact:true}).click();await expect(p.getByTestId('center-split-pane')).toBeVisible();await p.getByTestId('center-split-pane').click();await p.getByText('segundo.ts',{exact:true}).dblclick();await expect(p.getByTestId('center-split-pane').locator('.monaco-editor textarea')).toBeVisible();
console.log('PASS Split: segundo arquivo abre no painel ativo independente');
await p.getByTestId('center-split-pane').locator('.monaco-editor textarea').focus();await p.keyboard.press('Control+End');await p.keyboard.insertText('\n// split dirty');await p.getByRole('button',{name:'Fechar editor dividido',exact:true}).click();await expect(p.getByTestId('center-save-dialog')).toBeVisible();await p.getByTestId('center-save-dialog').getByRole('button',{name:'Cancelar',exact:true}).click();await expect(p.getByTestId('center-split-pane')).toBeVisible();
console.log('PASS fechar split dirty -> Cancelar preserva painel');
await p.getByTestId('center-split-pane').locator('.monaco-editor textarea').focus();await p.keyboard.press('Control+s');await expect.poll(()=>readFileSync(path.join(root,'testes/workspace/segundo.ts'),'utf8')).toContain('// split dirty');
await p.reload();await expect(p.getByTestId('center-split-pane')).toBeVisible();await expect(p.getByTestId('center-split-pane').locator('.monaco-editor .view-lines')).toContainText('// split dirty');await expect(p.getByRole('tab',{name:'codigo.ts',exact:true})).toHaveCount(1);await expect(p.getByRole('tab',{name:'segundo.ts',exact:true})).toHaveCount(1);
console.log('PASS Split + Ctrl+S + F5: dois arquivos sem duplicacao e disco persistido');
await p.getByRole('button',{name:'Fechar codigo.ts',exact:true}).click();await expect(p.getByTestId('center-split-pane')).toBeVisible();await expect(p.getByRole('tab',{name:'segundo.ts',exact:true})).toBeVisible();console.log('PASS fechar ultima aba principal nao esconde segundo grupo');await p.screenshot({path:path.join(root,'evidencias/split-f5.png')});await p.getByRole('button',{name:'Conta',exact:true}).click();console.log('CONTA',await p.locator('[role="menu"]').innerText());console.log('ERRORS',errors);
}catch(e){console.log('FAIL',e.stack);await p.screenshot({path:path.join(root,'evidencias/fluxo2-falha.png')});process.exitCode=1}finally{writeFileSync(path.join(root,'evidencias/fluxo2-body.txt'),await p.locator('body').innerText());await b.close()}

