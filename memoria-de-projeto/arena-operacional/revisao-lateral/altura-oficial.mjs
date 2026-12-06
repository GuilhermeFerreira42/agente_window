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
 '--new-window','--diff',output+'altura-original.txt',output+'altura-modificado.txt'],
});
try {
 const page=await app.firstWindow();
 await page.setViewportSize({width:1440,height:900});
 const diff=page.locator('.monaco-diff-editor:visible').first();
 await diff.waitFor({timeout:20000});
 console.log(await diff.evaluate(e=>[e,e.closest('.editor-instance'),e.closest('.part.editor')].map(n=>[n?.className,n?.getBoundingClientRect().height])));
 await diff.screenshot({path:output+'altura-oficial.png'});
} finally { await app.close(); }