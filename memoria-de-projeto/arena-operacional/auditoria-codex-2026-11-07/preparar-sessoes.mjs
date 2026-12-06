import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const require=createRequire('C:/Users/Usuario/Desktop/agente_window/arena/agente_window/platform/package.json');
const {chromium,expect}=require('@playwright/test');
const root=path.dirname(fileURLToPath(import.meta.url));
for(const [profile,port] of [['inspecao',5174],['testes',5199]]){
 const base=`http://127.0.0.1:${port}`;
 const ws=path.join(root,profile,'workspace');
 const sessions=[1,2].map(i=>({id:`codex-f15-${i}`,title:`Auditoria ${i}`,workspace:'Fixture Fatia 15',workspacePath:ws,section:'today',status:'completed',updated:'agora',diffAdded:0,diffRemoved:0,branch:'master',chats:[{id:`chat-${i}`,title:'Teste local',status:'completed',messages:[]}],mainChatId:`chat-${i}`,createdSeq:Date.now()+i,updatedSeq:Date.now()+i}));
 for(const session of sessions){const r=await fetch(base+'/api/sessions',{method:'PUT',headers:{'Content-Type':'application/json','Origin':base},body:JSON.stringify({session})}); console.log(profile,session.id,r.status,await r.text());if(!r.ok)process.exitCode=1}
}
