import fs from 'node:fs';
import path from 'node:path';
const root='C:/Users/Usuario/Desktop/arena/revisao-pc-2026-11-14/agente_window/platform/apps/workbench-v2';
const ev='C:/Users/Usuario/Desktop/arena/memoria-de-projeto/arquivo_morto/testes/revisao-pc-2026-11-14';
let s=fs.readFileSync(root+'/src/__tests__/App.test.tsx','utf8');
s=s.replace(/(['"])(\.{1,2}\/[^'"\r\n]+)\1/g,(full,q,p)=>q+path.resolve(root+'/src/__tests__',p).replaceAll('\\','/')+q);
s+=`
describe('Sonda independente P-C cancelamento',()=>{
 afterEach(()=>vi.restoreAllMocks());
 it('não deve excluir enquanto o cancelamento ainda está pending',async()=>{
  const user=userEvent.setup();
  const {removePersistedSession}=await import('${root}/src/services/sessions/sessionsClient');
  vi.mocked(removePersistedSession).mockReset();
  vi.mocked(removePersistedSession).mockResolvedValue('concluido');
  const fallback=vi.mocked(globalThis.fetch).getMockImplementation();
  let cancels=0;
  vi.spyOn(globalThis,'fetch').mockImplementation((input,init)=>{
   if(String(input).endsWith('/api/agir/cancel')){cancels++;return Promise.resolve(new Response(JSON.stringify({status:'pending'}),{status:200,headers:{'Content-Type':'application/json'}}));}
   return fallback(input,init);
  });
  render(<App initialSessionSnapshot={testSessions}/>);
  await user.click(sessionRow('Ajustar layout single-pane'));
  await user.type(screen.getByRole('textbox',{name:'Mensagem para o agente'}),'execucao sintetica longa');
  await user.click(screen.getByRole('button',{name:'Enviar mensagem'}));
  await waitFor(()=>expect(screen.getByRole('button',{name:'Parar execução'})).toBeInTheDocument());
  await user.click(within(sessionRow('Ajustar layout single-pane')).getByRole('button',{name:'Excluir sessão'}));
  await waitFor(()=>expect(cancels).toBeGreaterThan(0));
  await new Promise(r=>setTimeout(r,50));
  expect(vi.mocked(removePersistedSession),'DELETE não pode seguir após cancelamento pendente').not.toHaveBeenCalled();
 });
});
`;
fs.writeFileSync(ev+'/sonda-ui.test.tsx',s);
const base=`import {mergeConfig} from '${root}/../../node_modules/vitest/dist/config.js';\nimport base from '${root}/vitest.config.ts';\nconst config=mergeConfig(base,{root:'${ev}',cacheDir:'${ev}/cache-ui',resolve:{alias:{'better-sqlite3':'C:/Users/Usuario/Desktop/arena/memoria-de-projeto/execucao-pa-2026-11-13/native/node_modules/better-sqlite3/lib/index.js'}},test:{maxWorkers:1,minWorkers:1}});\nconfig.test.include=['${ev}/sonda-ui.test.tsx'];config.test.setupFiles=['${root}/src/__tests__/setup.ts'];export default config;`;
fs.writeFileSync(ev+'/vitest.ui.config.mjs',base);
