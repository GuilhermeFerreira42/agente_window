import fs from 'node:fs';
import {createServer} from 'file:///C:/Users/Usuario/Desktop/arena/agente_window/platform/node_modules/vite/dist/node/index.js';
const root='C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2';
if(!process.env.AGENTE_WINDOW_TEST_HOME || !process.env.AGENTE_WINDOW_DATA_DIR)throw new Error('Perfil descartável obrigatório. Use homologar-pa.ps1.');
const server=await createServer({root,configFile:root+'/vite.config.ts',cacheDir:process.env.AGENTE_WINDOW_TEST_HOME+'/vite-cache',server:{host:'127.0.0.1',port:Number(process.env.AGENTE_WINDOW_PA_PORT ?? '5177'),strictPort:true}});
await server.listen();
const url='http://127.0.0.1:'+server.httpServer.address().port;
fs.writeFileSync(new URL('./servidor-info.json',import.meta.url),JSON.stringify({url,pid:process.pid,profile:process.env.AGENTE_WINDOW_TEST_HOME}));
console.log('Servidor isolado',url);
if(process.env.AGENTE_WINDOW_PA_SEED==='1'){
 for(const label of ['A','B']){
  const id=crypto.randomUUID();
  const session={id,slug:id,title:'P-A · Conversa '+label,workspace:'Homologação P-A',workspacePath:process.env.FS_TEST_ROOT,worktreePath:null,section:'today',status:'completed',updated:'agora',diffAdded:0,diffRemoved:0,branch:null,mainChatId:'main',chats:[{id:'main',title:'Principal',status:'completed',messages:[{id:crypto.randomUUID(),role:'user',content:'Mensagem sintética '+label+' preservada para homologação.',time:'10:00'}]}]};
  const response=await fetch(url+'/api/sessions',{method:'POST',headers:{origin:url,'content-type':'application/json'},body:JSON.stringify({session,creationId:id})});
  if(!response.ok)throw new Error('Falha ao preparar fixture de homologação: '+response.status);
 }
 console.log('Duas conversas sintéticas preparadas. Abra '+url+' no navegador.');
}
process.on('SIGINT',async()=>{await server.close();process.exit(0)});
